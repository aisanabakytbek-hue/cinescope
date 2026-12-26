/* =========================================================
   CineScope — dynamic film table (films.html)
   Sorting, search, genre filter, inline editing, adding,
   deleting, "watched" marks, live statistics, CSV export.
   ========================================================= */
(function () {
  "use strict";
  const KEY = "films.v1";
  let rows = CineStore.get(KEY, null) || FILMS.map(f => ({ ...f, watched: false }));
  let sort = { key: "rating", dir: -1 };
  let editingId = null;

  const tbody = document.querySelector("#film-table tbody");
  const heads = document.querySelectorAll("#film-table th[data-key]");
  const search = document.getElementById("search");
  const genreSel = document.getElementById("genre-filter");
  const stats = document.getElementById("table-stats");
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const allGenres = () => [...new Set(rows.map(r => r.genre))].sort();
  function fillGenres() {
    const cur = genreSel.value;
    genreSel.innerHTML = '<option value="">All genres</option>' + allGenres().map(g => `<option>${esc(g)}</option>`).join("");
    genreSel.value = cur;
  }
  const save = () => CineStore.set(KEY, rows);
  const stars = r => "★".repeat(Math.round(r / 2)) + "☆".repeat(5 - Math.round(r / 2));

  function render() {
    const q = search.value.trim().toLowerCase();
    const g = genreSel.value;
    let list = rows.filter(r =>
      (!g || r.genre === g) &&
      (!q || [r.title, r.director, r.genre, String(r.year)].some(v => v.toLowerCase().includes(q))));
    list.sort((a, b) => {
      const x = a[sort.key], y = b[sort.key];
      return (typeof x === "number" ? x - y : String(x).localeCompare(String(y))) * sort.dir;
    });
    heads.forEach(h => {
      const on = h.dataset.key === sort.key;
      h.classList.toggle("sorted", on);
      h.querySelector(".arrow").textContent = on ? (sort.dir === 1 ? " ▲" : " ▼") : " ⇅";
    });
    tbody.innerHTML = list.map((r, i) => r.id === editingId ? `
      <tr data-id="${r.id}">
        <td>${i + 1}</td>
        <td><input name="title" value="${esc(r.title)}"></td>
        <td><input name="year" type="number" min="1888" max="2030" value="${r.year}"></td>
        <td><input name="director" value="${esc(r.director)}"></td>
        <td><input name="genre" value="${esc(r.genre)}"></td>
        <td><input name="runtime" type="number" min="1" max="600" value="${r.runtime}"></td>
        <td><input name="rating" type="number" min="0" max="10" step="0.1" value="${r.rating}"></td>
        <td><input type="checkbox" class="watch-cb" ${r.watched ? "checked" : ""} disabled></td>
        <td><button class="btn btn-sm btn-primary" data-act="save">Save</button> <button class="btn btn-sm btn-ghost" data-act="cancel">Cancel</button></td>
      </tr>` : `
      <tr data-id="${r.id}">
        <td>${i + 1}</td>
        <td><b>${esc(r.title)}</b></td>
        <td>${r.year}</td>
        <td>${esc(r.director)}</td>
        <td><span class="tag">${esc(r.genre)}</span></td>
        <td>${r.runtime} min</td>
        <td><span class="rating-num">${Number(r.rating).toFixed(1)}</span> <span class="stars">${stars(r.rating)}</span></td>
        <td><input type="checkbox" class="watch-cb" data-act="watch" ${r.watched ? "checked" : ""} aria-label="Watched"></td>
        <td><button class="btn btn-sm btn-ghost" data-act="edit">Edit</button> <button class="btn btn-sm btn-danger" data-act="del" aria-label="Delete">✕</button></td>
      </tr>`).join("") || `<tr><td colspan="9" class="muted center">No films match your filters.</td></tr>`;

    const avg = list.length ? (list.reduce((s, r) => s + Number(r.rating), 0) / list.length).toFixed(2) : "—";
    const watched = rows.filter(r => r.watched).length;
    const best = list.slice().sort((a, b) => b.rating - a.rating)[0];
    stats.innerHTML = `<span>Showing <b>${list.length}</b> of ${rows.length} films</span>
      <span>Average rating: <b>${avg}</b></span>
      <span>Watched: <b>${watched}</b></span>
      <span>Top pick: <b>${best ? esc(best.title) : "—"}</b></span>`;
  }

  heads.forEach(h => h.addEventListener("click", () => {
    const k = h.dataset.key;
    sort = { key: k, dir: sort.key === k ? -sort.dir : (["rating", "year", "runtime"].includes(k) ? -1 : 1) };
    render();
  }));
  search.addEventListener("input", render);
  genreSel.addEventListener("change", render);

  tbody.addEventListener("click", e => {
    const btn = e.target.closest("[data-act]");
    if (!btn) return;
    const tr = btn.closest("tr");
    const id = +tr.dataset.id;
    const row = rows.find(r => r.id === id);
    const act = btn.dataset.act;
    if (act === "edit") { editingId = id; render(); }
    if (act === "cancel") { editingId = null; render(); }
    if (act === "del" && confirmDelete(row)) { rows = rows.filter(r => r.id !== id); save(); fillGenres(); render(); }
    if (act === "watch") { row.watched = btn.checked; save(); render(); }
    if (act === "save") {
      const v = n => tr.querySelector(`[name=${n}]`).value.trim();
      const rating = parseFloat(v("rating")), year = parseInt(v("year"), 10), runtime = parseInt(v("runtime"), 10);
      if (!v("title") || isNaN(rating) || rating < 0 || rating > 10 || isNaN(year) || isNaN(runtime)) {
        tr.querySelectorAll("input").forEach(i => { i.style.borderColor = i.checkValidity() && i.value ? "" : "var(--red)"; });
        return;
      }
      Object.assign(row, { title: v("title"), year, director: v("director"), genre: v("genre") || "Other", runtime, rating });
      editingId = null; save(); fillGenres(); render();
    }
  });

  // Inline deletion confirmation without browser dialogs
  let pendingDelete = null;
  function confirmDelete(row) {
    if (pendingDelete === row.id) { pendingDelete = null; return true; }
    pendingDelete = row.id;
    const btn = tbody.querySelector(`tr[data-id="${row.id}"] [data-act=del]`);
    btn.textContent = "Sure?";
    setTimeout(() => { if (pendingDelete === row.id) { pendingDelete = null; render(); } }, 2500);
    return false;
  }

  document.getElementById("add-form").addEventListener("submit", e => {
    e.preventDefault();
    const f = e.target;
    const rating = parseFloat(f.rating.value);
    const row = {
      id: Math.max(0, ...rows.map(r => r.id)) + 1,
      title: f.title.value.trim(), year: parseInt(f.year.value, 10), director: f.director.value.trim() || "Unknown",
      genre: f.genre.value, runtime: parseInt(f.runtime.value, 10) || 100, rating: isNaN(rating) ? 0 : rating,
      stars: "", mood: [], watched: false
    };
    if (!row.title || isNaN(row.year)) return;
    rows.push(row); save(); fillGenres(); f.reset(); render();
    const tr = tbody.querySelector(`tr[data-id="${row.id}"]`);
    if (tr) { tr.style.background = "rgba(245,197,66,.15)"; tr.scrollIntoView({ block: "center", behavior: "smooth" }); }
  });

  document.getElementById("reset-table").addEventListener("click", () => {
    rows = FILMS.map(f => ({ ...f, watched: false })); editingId = null; save(); fillGenres(); render();
  });
  document.getElementById("export-csv").addEventListener("click", () => {
    const cols = ["title", "year", "director", "genre", "runtime", "rating", "watched"];
    const csv = [cols.join(",")].concat(rows.map(r => cols.map(c => `"${String(r[c]).replace(/"/g, '""')}"`).join(","))).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "cinescope-films.csv"; a.click();
  });

  // Genre options for the add form
  document.querySelector("#add-form select[name=genre]").innerHTML = GENRES.concat(["Documentary", "Other"]).map(g => `<option>${g}</option>`).join("");
  fillGenres();
  render();
})();
