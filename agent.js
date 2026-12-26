/* =========================================================
   CineAgent — AI film news agent (news.html)
   1. Retrieves the most recently updated articles about
      current-year films from the public Wikipedia API.
   2. Analyses the texts: genre detection, keyword frequency.
   3. Writes an automatic news digest and draws a chart.
   4. Looks up any film on request.
   Falls back to a bundled offline sample if the API is
   unreachable, so the page always works during a demo.
   ========================================================= */
(function () {
  "use strict";
  const API = "https://en.wikipedia.org/w/api.php";
  const REST = "https://en.wikipedia.org/api/rest_v1/page/summary/";
  const YEAR = new Date().getFullYear();

  const log = document.getElementById("agent-log");
  const dot = document.querySelector(".agent-dot");
  const list = document.getElementById("news-list");
  const digest = document.getElementById("digest");
  const runBtn = document.getElementById("run-agent");
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  function say(t) { const d = document.createElement("div"); d.textContent = t; log.appendChild(d); log.scrollTop = log.scrollHeight; }

  const OFFLINE = [
    { title: "Inside Out 2", ts: "2024-06-14", text: "Pixar's animated sequel was released in June 2024 and became the highest-grossing film of the year worldwide, continuing the story of Riley's emotions." },
    { title: "Dune: Part Two", ts: "2024-03-01", text: "Denis Villeneuve's science fiction epic continued the adaptation of Frank Herbert's novel, starring Timothée Chalamet and Zendaya, and won Academy Awards for sound and visual effects." },
    { title: "Anora", ts: "2024-05-21", text: "Sean Baker's comedy drama premiered at the Cannes Film Festival, where it won the Palme d'Or, and later won the Academy Award for Best Picture." },
    { title: "Wicked", ts: "2024-11-22", text: "The musical fantasy film directed by Jon M. Chu adapts the first act of the stage musical, starring Cynthia Erivo and Ariana Grande." },
    { title: "Gladiator II", ts: "2024-11-22", text: "Ridley Scott returned to ancient Rome with this historical action drama, a sequel to his 2000 film Gladiator, starring Paul Mescal." },
    { title: "Deadpool & Wolverine", ts: "2024-07-26", text: "The superhero action comedy starring Ryan Reynolds and Hugh Jackman became one of the highest-grossing R-rated films of all time." }
  ];

  const GENRE_WORDS = {
    "Drama": ["drama"], "Comedy": ["comedy", "comedic"], "Action": ["action", "superhero"], "Horror": ["horror"],
    "Thriller": ["thriller"], "Sci-Fi": ["science fiction", "sci-fi"], "Animation": ["animated", "animation"],
    "Musical": ["musical"], "Documentary": ["documentary"], "Fantasy": ["fantasy"], "Romance": ["romantic", "romance"]
  };
  const STOP = new Set("the a an and or of to in on for with by is was are be as at from that this it its his her their film films movie directed written starring stars produced release released upcoming american british which who has have also will into based year after first second third new one two became sequel follows following set during where when while been were they them than more most about over under such other part upcoming premiered".split(" "));

  async function fetchJSON(url) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 7000);
    try { const r = await fetch(url, { signal: ctrl.signal }); if (!r.ok) throw new Error(r.status); return await r.json(); }
    finally { clearTimeout(t); }
  }

  async function retrieveLive() {
    const s = new URLSearchParams({ action: "query", list: "search", srsearch: `incategory:"${YEAR} films"`, srsort: "last_edit_desc", srlimit: "8", srprop: "timestamp", format: "json", origin: "*" });
    const res = await fetchJSON(`${API}?${s}`);
    const hits = (res.query && res.query.search) || [];
    if (!hits.length) throw new Error("empty");
    const e = new URLSearchParams({ action: "query", prop: "extracts", exintro: "1", explaintext: "1", exsentences: "2", exlimit: "max", titles: hits.map(h => h.title).join("|"), format: "json", origin: "*" });
    const ex = await fetchJSON(`${API}?${e}`);
    const pages = Object.values((ex.query && ex.query.pages) || {});
    return hits.map(h => {
      const p = pages.find(p => p.title === h.title);
      return { title: h.title.replace(/ \((\d{4} )?film\)$/, ""), ts: h.timestamp.slice(0, 10), text: (p && p.extract) || "", url: "https://en.wikipedia.org/wiki/" + encodeURIComponent(h.title.replace(/ /g, "_")) };
    });
  }

  function analyse(items) {
    const genreCount = {};
    Object.keys(GENRE_WORDS).forEach(g => genreCount[g] = 0);
    const words = {};
    items.forEach(it => {
      const t = it.text.toLowerCase();
      it.genres = Object.entries(GENRE_WORDS).filter(([, ws]) => ws.some(w => t.includes(w))).map(([g]) => g);
      it.genres.forEach(g => genreCount[g]++);
      (t.match(/[a-z][a-z'-]{3,}/g) || []).forEach(w => { if (!STOP.has(w)) words[w] = (words[w] || 0) + 1; });
    });
    const topWords = Object.entries(words).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([w]) => w);
    const genres = Object.entries(genreCount).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
    return { genres, topWords };
  }

  function writeDigest(items, a, live) {
    const lead = a.genres[0];
    const parts = [];
    parts.push(`<b>Agent digest${live ? "" : " (offline sample)"}:</b> I analysed ${items.length} ${live ? "recently updated articles about " + YEAR + " films" : "articles from the bundled sample"}.`);
    if (lead) parts.push(`The most frequent genre is <b>${esc(lead[0])}</b> (${lead[1]} of ${items.length} items)${a.genres[1] ? `, followed by <b>${esc(a.genres[1][0])}</b>` : ""}.`);
    if (a.topWords.length) parts.push(`Key topics: ${a.topWords.map(w => `<span class="tag teal">${esc(w)}</span>`).join(" ")}`);
    const newest = items.slice().sort((x, y) => y.ts.localeCompare(x.ts))[0];
    if (newest) parts.push(`Most recent update: <b>${esc(newest.title)}</b> (${newest.ts}).`);
    digest.innerHTML = parts.join(" ");
    digest.hidden = false;
  }

  function renderNews(items) {
    list.innerHTML = items.map(it => `
      <article class="news-item">
        <div class="news-meta">${esc(it.ts)} ${it.genres && it.genres.length ? "· " + it.genres.map(esc).join(", ") : ""}</div>
        <h4>${it.url ? `<a href="${it.url}" target="_blank" rel="noopener">${esc(it.title)}</a>` : esc(it.title)}</h4>
        <p>${esc(it.text || "No summary available yet.")}</p>
      </article>`).join("");
  }

  function bars(canvas, data, color) {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    const c = canvas.getContext("2d"); c.scale(dpr, dpr); c.clearRect(0, 0, w, h);
    if (!data.length) return;
    const max = Math.max(...data.map(d => d[1]));
    const left = 96, right = 40, rowH = Math.min(30, (h - 10) / data.length);
    c.font = "13px Inter, system-ui, sans-serif"; c.textBaseline = "middle";
    data.forEach(([label, v], i) => {
      const y = 6 + i * rowH, bw = (w - left - right) * (v / max);
      c.fillStyle = "#a49db3"; c.textAlign = "right"; c.fillText(label, left - 10, y + rowH / 2);
      c.fillStyle = color; c.beginPath(); (c.roundRect ? c.roundRect(left, y + 5, Math.max(bw, 2), rowH - 10, 4) : c.rect(left, y + 5, Math.max(bw, 2), rowH - 10)); c.fill();
      c.fillStyle = "#ece9f2"; c.textAlign = "left"; c.fillText(Number.isInteger(v) ? v : v.toFixed(2), left + bw + 6, y + rowH / 2);
    });
  }

  async function run() {
    runBtn.disabled = true; log.innerHTML = ""; dot.classList.add("on"); digest.hidden = true;
    say("CineAgent started.");
    await wait(300);
    say(`Task: collect the latest news about ${YEAR} films.`);
    let items, live = true;
    try {
      say("Querying Wikipedia API (recently edited film articles)…");
      items = await retrieveLive();
      say(`Received ${items.length} articles.`);
    } catch (err) {
      live = false;
      say("API unreachable — switching to the offline sample dataset.");
      items = OFFLINE.map(o => ({ ...o }));
    }
    await wait(300);
    say("Analysing texts: genre detection and keyword frequency…");
    const a = analyse(items);
    await wait(300);
    renderNews(items);
    writeDigest(items, a, live);
    bars(document.getElementById("genre-chart"), a.genres.slice(0, 7), "#2ec4b6");
    say("Digest written. Done ✓");
    runBtn.disabled = false; runBtn.textContent = "Run again";
  }

  /* ---------- Film lookup ---------- */
  const lookForm = document.getElementById("lookup-form");
  const lookOut = document.getElementById("lookup-result");
  lookForm.addEventListener("submit", async e => {
    e.preventDefault();
    const q = lookForm.q.value.trim();
    if (!q) return;
    lookOut.innerHTML = '<p class="muted">Searching…</p>';
    const local = FILMS.find(f => f.title.toLowerCase() === q.toLowerCase() || f.title.toLowerCase().includes(q.toLowerCase()));
    let data = null;
    for (const t of [q + " (film)", q]) {
      try {
        const d = await fetchJSON(REST + encodeURIComponent(t.replace(/ /g, "_")));
        if (d && d.extract && d.type !== "disambiguation") { data = d; break; }
      } catch (err) { /* try next */ }
    }
    if (data) {
      lookOut.innerHTML = `<div class="lookup-result">${data.thumbnail ? `<img src="${data.thumbnail.source}" alt="">` : ""}
        <div><h4 style="margin:0 0 6px">${esc(data.title)}</h4><p class="muted" style="margin:0 0 8px">${esc(data.description || "")}</p>
        <p style="margin:0">${esc(data.extract)}</p>${local ? `<p class="tag" style="margin-top:8px">In our catalogue · ★ ${local.rating}</p>` : ""}</div></div>`;
    } else if (local) {
      lookOut.innerHTML = `<div class="news-item"><h4>${esc(local.title)} (${local.year})</h4><p>${esc(local.genre)} film directed by ${esc(local.director)}, starring ${esc(local.stars)}. Runtime ${local.runtime} min, rating ★ ${local.rating}. <em>(from local catalogue)</em></p></div>`;
    } else {
      lookOut.innerHTML = '<p class="muted">Nothing found. Check the title or your internet connection.</p>';
    }
  });

  /* ---------- Catalogue statistics ---------- */
  const byGenre = {};
  FILMS.forEach(f => { (byGenre[f.genre] = byGenre[f.genre] || []).push(f.rating); });
  const avgData = Object.entries(byGenre).map(([g, r]) => [g, r.reduce((a, b) => a + b, 0) / r.length]).sort((a, b) => b[1] - a[1]);
  const statCanvas = document.getElementById("stats-chart");
  const drawStats = () => bars(statCanvas, avgData, "#f5c542");
  drawStats();
  window.addEventListener("resize", drawStats);

  runBtn.addEventListener("click", run);
  run();
})();
