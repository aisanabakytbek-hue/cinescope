/* =========================================================
   CineScope — shared scripts (every page)
   1) Navigation + active page indicator
   2) Soundtrack player (background audio with controls)
   3) "Back to top" button + reveal-on-scroll
   4) CineBot chatbot
   ========================================================= */
(function () {
  "use strict";

  const store = {
    get(k, d) { try { const v = localStorage.getItem("cinescope." + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("cinescope." + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
  };
  window.CineStore = store;

  /* ---------- 1. Navigation ---------- */
  const page = document.body.dataset.page;
  document.querySelectorAll(".main-nav a").forEach(a => {
    if (a.dataset.page === page) { a.classList.add("active"); a.setAttribute("aria-current", "page"); }
  });
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector(".main-nav");
  if (toggle) toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open);
  });

  /* ---------- 2. Soundtrack ---------- */
  const audio = document.getElementById("bg-audio");
  const music = document.querySelector(".music");
  if (audio && music) {
    const playBtn = music.querySelector(".music-btn");
    const vol = music.querySelector("input[type=range]");
    const mute = music.querySelector(".music-mute");
    audio.volume = store.get("volume", 0.35);
    vol.value = audio.volume;
    const resumeAt = store.get("time", 0);
    if (resumeAt) audio.currentTime = resumeAt;

    const render = () => {
      const playing = !audio.paused;
      music.classList.toggle("playing", playing);
      playBtn.textContent = playing ? "❚❚" : "▶";
      playBtn.setAttribute("aria-label", playing ? "Pause soundtrack" : "Play soundtrack");
      mute.textContent = audio.muted || audio.volume === 0 ? "🔇" : "🔊";
    };
    playBtn.addEventListener("click", () => {
      if (audio.paused) { audio.play().catch(() => {}); } else { audio.pause(); }
    });
    vol.addEventListener("input", () => { audio.volume = +vol.value; audio.muted = false; store.set("volume", audio.volume); render(); });
    mute.addEventListener("click", () => { audio.muted = !audio.muted; render(); });
    audio.addEventListener("play", () => { store.set("playing", true); render(); });
    audio.addEventListener("pause", () => { store.set("playing", false); render(); });
    window.addEventListener("beforeunload", () => store.set("time", audio.currentTime));
    // Pause the soundtrack while the trailer plays
    document.querySelectorAll("video").forEach(v => v.addEventListener("play", () => audio.pause()));
    render();
  }

  /* ---------- 3. Back to top + reveal ---------- */
  const toTop = document.querySelector(".to-top");
  if (toTop) {
    window.addEventListener("scroll", () => toTop.classList.toggle("show", window.scrollY > 500));
    toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  }
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); }
    }), { threshold: 0.12 });
    reveals.forEach(el => io.observe(el));
  } else { reveals.forEach(el => el.classList.add("visible")); }

  // Animated counters
  document.querySelectorAll("[data-count]").forEach(el => {
    const target = +el.dataset.count; let n = 0;
    const step = () => { n += Math.max(1, Math.ceil(target / 40)); el.textContent = Math.min(n, target); if (n < target) requestAnimationFrame(step); };
    step();
  });

  /* ---------- 4. CineBot chatbot ---------- */
  const launcher = document.querySelector(".chat-launcher");
  const win = document.querySelector(".chat-window");
  if (!launcher || !win || typeof FILMS === "undefined") return;
  const body = win.querySelector(".chat-body");
  const form = win.querySelector(".chat-form");
  const input = form.querySelector("input");
  let state = { step: null, genre: null };
  let greeted = false;

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const scroll = () => { body.scrollTop = body.scrollHeight; };
  function add(text, who) {
    const d = document.createElement("div");
    d.className = "msg " + who;
    d.innerHTML = text;
    body.appendChild(d); scroll();
    return d;
  }
  function chips(list) {
    const wrap = document.createElement("div");
    wrap.className = "chips";
    list.forEach(label => {
      const b = document.createElement("button");
      b.className = "chip"; b.type = "button"; b.textContent = label;
      b.addEventListener("click", () => { wrap.remove(); handle(label); });
      wrap.appendChild(b);
    });
    body.appendChild(wrap); scroll();
  }
  function bot(text, options) {
    const t = add("CineBot is typing…", "bot typing");
    setTimeout(() => {
      t.classList.remove("typing"); t.innerHTML = text;
      if (options) chips(options);
      scroll();
    }, 450 + Math.min(text.length * 4, 700));
  }
  const filmLine = f => `🎬 <b>${esc(f.title)}</b> (${f.year}) — ${esc(f.genre)}, ${f.runtime} min, ★ ${f.rating}`;
  const top = (list, n) => list.slice().sort((a, b) => b.rating - a.rating).slice(0, n);
  const MENU = ["Recommend a film", "Top rated", "Surprise me", "What can you do?"];

  function greet() {
    bot("Hi! I'm <b>CineBot</b> 🍿 — your film assistant. I can help you choose a film by genre, mood or length, or tell you about any title in our catalogue.", MENU);
  }

  function handle(raw) {
    const text = raw.trim();
    if (!text) return;
    add(esc(text), "user");
    const q = text.toLowerCase();

    // Guided recommendation flow
    if (state.step === "genre") {
      const g = GENRES.find(x => q.includes(x.toLowerCase())) || (q.includes("any") ? "Any" : null);
      if (g) {
        state.genre = g; state.step = "length";
        return bot(`Great choice — ${g === "Any" ? "any genre" : esc(g)}. How much time do you have?`, ["Under 2 hours", "2–2.5 hours", "I have all evening"]);
      }
    }
    if (state.step === "length") {
      let list = state.genre === "Any" ? FILMS : FILMS.filter(f => f.genre === state.genre);
      if (q.includes("under")) list = list.filter(f => f.runtime < 120);
      else if (q.includes("2–2.5") || q.includes("2-2.5")) list = list.filter(f => f.runtime >= 120 && f.runtime <= 150);
      state.step = null;
      const picks = top(list, 3);
      if (!picks.length) return bot("Hmm, nothing in that exact range. Here are the best films of that genre instead:<br>" + top(state.genre === "Any" ? FILMS : FILMS.filter(f => f.genre === state.genre), 3).map(filmLine).join("<br>"), MENU);
      return bot("Here is what I recommend:<br>" + picks.map(filmLine).join("<br>") + "<br><br>Want another recommendation?", MENU);
    }

    if (/recommend|suggest|choose|pick|what should i watch|advice/.test(q)) {
      state.step = "genre";
      return bot("Let's find your film! Which genre are you in the mood for?", [...GENRES, "Any"]);
    }
    if (/top|best|highest/.test(q)) {
      return bot("The highest-rated films in our catalogue:<br>" + top(FILMS, 5).map(filmLine).join("<br>"), MENU);
    }
    if (/surprise|random/.test(q)) {
      const f = FILMS[Math.floor(Math.random() * FILMS.length)];
      return bot("Tonight's surprise pick:<br>" + filmLine(f) + `<br>Starring ${esc(f.stars)}. Directed by ${esc(f.director)}.`, ["Surprise me", "Recommend a film"]);
    }
    if (/what can you do|help|commands/.test(q)) {
      return bot("I can:<br>• recommend a film step by step<br>• show top-rated films<br>• find films by genre (\"sci-fi\"), mood (\"something fun\") or director (\"Nolan\")<br>• tell you about a title (\"Tell me about Inception\")<br>• suggest short films (\"under 2 hours\")", MENU);
    }
    if (/^(hi|hello|hey|salam|привет|сәлем)/.test(q)) return bot("Hello! 👋 What would you like to watch today?", MENU);
    if (/thank|спасибо|рахмет/.test(q)) return bot("You're welcome! Enjoy the film 🍿", MENU);

    // Title lookup
    const byTitle = FILMS.find(f => q.includes(f.title.toLowerCase()) || q.includes(f.title.toLowerCase().split(":")[0]));
    if (byTitle) {
      const f = byTitle;
      return bot(`<b>${esc(f.title)}</b> (${f.year})<br>Director: ${esc(f.director)}<br>Genre: ${esc(f.genre)} · ${f.runtime} min · ${esc(f.country)}<br>Starring: ${esc(f.stars)}<br>Rating: ★ ${f.rating}/10`, ["Similar films", "Recommend a film"]);
    }
    if (/similar/.test(q)) {
      return bot("Films that viewers often enjoy together:<br>" + top(FILMS.filter(f => f.mood.includes("mind-bending")), 3).map(filmLine).join("<br>"), MENU);
    }
    // Director lookup
    const dir = FILMS.find(f => f.director.toLowerCase().split(/[ &]+/).some(p => p.length > 3 && q.includes(p)));
    if (dir) {
      const surname = dir.director.split(" ").pop();
      const list = FILMS.filter(f => f.director === dir.director);
      return bot(`Films by ${esc(dir.director)} in our catalogue:<br>` + list.map(filmLine).join("<br>"), MENU);
    }
    // Genre lookup
    const genreMap = { "sci": "Sci-Fi", "science": "Sci-Fi", "cartoon": "Animation", "anime": "Animation", "funny": "Comedy", "scary": "Horror", "music": "Musical" };
    let genre = GENRES.find(g => q.includes(g.toLowerCase()));
    if (!genre) { const k = Object.keys(genreMap).find(k => q.includes(k)); if (k) genre = genreMap[k]; }
    if (genre) return bot(`Top ${esc(genre)} films:<br>` + top(FILMS.filter(f => f.genre === genre), 3).map(filmLine).join("<br>"), MENU);
    // Mood lookup
    const moods = ["fun", "dark", "inspiring", "emotional", "exciting", "romantic", "family", "scary", "mind-bending", "serious", "magical"];
    const mood = moods.find(m => q.includes(m));
    if (mood) return bot(`Something ${mood}? Try these:<br>` + top(FILMS.filter(f => f.mood.includes(mood)), 3).map(filmLine).join("<br>"), MENU);
    if (/short|quick|under 2/.test(q)) return bot("Short but great (under 2 hours):<br>" + top(FILMS.filter(f => f.runtime < 120), 3).map(filmLine).join("<br>"), MENU);
    const year = q.match(/(19|20)\d0s/);
    if (year) {
      const start = parseInt(year[0], 10);
      const list = FILMS.filter(f => f.year >= start && f.year < start + 10);
      if (list.length) return bot(`Best of the ${year[0]}:<br>` + top(list, 3).map(filmLine).join("<br>"), MENU);
    }
    bot("I'm not sure I understood 🤔. Try asking for a genre (\"comedy\"), a mood (\"something emotional\"), a director (\"Nolan\") or a title.", MENU);
  }

  launcher.addEventListener("click", () => {
    const open = win.classList.toggle("open");
    const badge = launcher.querySelector(".badge");
    if (badge) badge.remove();
    if (open && !greeted) { greeted = true; greet(); }
    if (open) input.focus();
  });
  win.querySelector(".chat-close").addEventListener("click", () => win.classList.remove("open"));
  form.addEventListener("submit", e => { e.preventDefault(); const v = input.value; input.value = ""; handle(v); });
})();
