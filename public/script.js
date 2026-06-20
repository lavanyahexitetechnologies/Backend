// script.js — fetches anime from the backend API (/api/anime) and renders the catalog grid.
// Same-origin by default; if you serve the frontend separately, change API_BASE below.
const API_BASE = "";

const GENRE_LABELS = {
  action: "Action",
  fantasy: "Fantasy",
  slice: "Slice of Life",
  romance: "Romance",
  mystery: "Mystery",
};

function cardTemplate(anime) {
  const genreLabel = GENRE_LABELS[anime.genre] || anime.genre;
  return `
    <article class="koma-card" data-genre="${anime.genre}">
      <div class="koma-art">
        <img src="${anime.image}" alt="${anime.title} cover art">
        <div class="halftone"></div>
      </div>
      <span class="koma-tag">${genreLabel}</span>
      <div class="koma-body">
        <h3>${anime.title}</h3>
        <div class="koma-meta">
          <span>${anime.episodes} EP</span>
          <span class="rating">★ ${Number(anime.rating).toFixed(1)}</span>
        </div>
      </div>
    </article>
  `;
}

async function loadCatalog() {
  const grid = document.getElementById("catalogGrid");
  if (!grid) return; // not on the catalog page

  try {
    const res = await fetch(`${API_BASE}/api/anime`);
    if (!res.ok) throw new Error(`API error ${res.status}`);
    const { results } = await res.json();

    grid.innerHTML = results.map(cardTemplate).join("");
    setupFilters();
  } catch (err) {
    grid.innerHTML = `<p style="color:var(--seal); font-family:var(--mono); font-size:13px;">
      Couldn't load catalog from the API (${err.message}). Make sure the backend server is running.
    </p>`;
  }
}

function setupFilters() {
  const chips = document.querySelectorAll(".filter-chip");
  const cards = document.querySelectorAll(".koma-card");

  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      chips.forEach((c) => c.classList.remove("is-active"));
      chip.classList.add("is-active");

      const filter = chip.dataset.filter;
      cards.forEach((card) => {
        const match = filter === "all" || card.dataset.genre === filter;
        card.style.display = match ? "" : "none";
      });
    });
  });
}

document.addEventListener("DOMContentLoaded", loadCatalog);
