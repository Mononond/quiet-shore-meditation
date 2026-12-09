import { initTheme } from "../modules/theme.js";
import { initNavigation } from "../modules/navigation.js";
import { getPractices } from "../modules/dataService.js";
import { getFavorites, toggleFavorite } from "../modules/storage.js";
import { createModalController } from "../modules/modal.js";

let allPractices = [];
let modalCtrl = null;

function getDurationMatch(minutes, filterValue) {
  if (filterValue === "all") return true;
  if (filterValue === "short") return minutes <= 5;
  if (filterValue === "medium") return minutes > 5 && minutes <= 10;
  if (filterValue === "long") return minutes > 10;
  return true;
}

function openPracticeModal(practice, triggerEl) {
  const modalEl = document.querySelector("#practice-modal");
  if (!modalEl || !modalCtrl) {
    return;
  }

  modalEl.querySelector("[data-modal-category]").textContent = `${practice.category} · ${practice.durationMin} мин`;
  modalEl.querySelector("[data-modal-title]").textContent = practice.title;
  modalEl.querySelector("[data-modal-desc]").textContent = practice.fullDesc;

  const stepsList = modalEl.querySelector("[data-modal-steps]");
  stepsList.innerHTML = practice.steps.map((step) => `<li>${step}</li>`).join("");

  const benefitsEl = modalEl.querySelector("[data-modal-benefits]");
  benefitsEl.innerHTML = practice.benefits.map((b) => `<span class="badge">${b}</span>`).join(" ");

  const startLink = modalEl.querySelector("[data-modal-start]");
  startLink.href = `session.html?id=${encodeURIComponent(practice.id)}`;

  modalCtrl.open(triggerEl);
}

function renderCatalog() {
  const listEl = document.querySelector("[data-catalog-grid]");
  const countEl = document.querySelector("[data-catalog-count]");
  if (!listEl) {
    return;
  }

  const search = document.querySelector("#filter-search").value.trim().toLowerCase();
  const category = document.querySelector("#filter-category").value;
  const duration = document.querySelector("#filter-duration").value;
  const level = document.querySelector("#filter-level").value;
  const onlyFav = document.querySelector("#filter-favorites").checked;
  const favs = new Set(getFavorites());

  const filtered = allPractices.filter((item) => {
    const matchText =
      !search ||
      item.title.toLowerCase().includes(search) ||
      item.shortDesc.toLowerCase().includes(search) ||
      item.category.toLowerCase().includes(search);
    const matchCat = category === "all" || item.category === category;
    const matchDur = getDurationMatch(item.durationMin, duration);
    const matchLvl = level === "all" || item.level === level;
    const matchFav = !onlyFav || favs.has(item.id);
    return matchText && matchCat && matchDur && matchLvl && matchFav;
  });

  if (countEl) {
    countEl.textContent = `Найдено практик: ${filtered.length}`;
  }

  if (filtered.length === 0) {
    listEl.innerHTML = `<div class="panel">По выбранным параметрам практики не найдены. Попробуйте сбросить фильтры.</div>`;
    return;
  }

  listEl.innerHTML = filtered
    .map((item) => {
      const isFav = favs.has(item.id);
      return `
      <article class="card">
        <div class="card__media">
          <img class="card__img" src="${item.image}" alt="${item.title}">
        </div>
        <div class="card__body">
          <div class="card__meta">
            <span class="badge">${item.category}</span>
            <span class="badge badge--warm">${item.durationMin} мин · ${item.breathPattern}</span>
          </div>
          <h2 class="card__title">${item.title}</h2>
          <p class="card__desc">${item.shortDesc}</p>
          <div class="card__footer">
            <button
              type="button"
              class="fav-btn ${isFav ? "fav-btn--active" : ""}"
              data-fav-id="${item.id}"
              aria-pressed="${isFav}"
            >
              ${isFav ? "★ В избранном" : "☆ В избранное"}
            </button>
            <div style="display:flex; gap:8px;">
              <button type="button" class="btn btn--secondary btn--sm" data-detail-id="${item.id}">Подробнее</button>
              <a class="btn btn--primary btn--sm" href="session.html?id=${encodeURIComponent(item.id)}">Сессия</a>
            </div>
          </div>
        </div>
      </article>`;
    })
    .join("");
}

async function initCatalogPage() {
  initTheme();
  initNavigation();
  modalCtrl = createModalController(document.querySelector("#practice-modal"));

  const listEl = document.querySelector("[data-catalog-grid]");
  try {
    allPractices = await getPractices();
    renderCatalog();
  } catch (err) {
    if (listEl) {
      listEl.innerHTML = `<p class="form__status form__status--error">Ошибка загрузки каталога: ${err.message}</p>`;
    }
    return;
  }

  ["#filter-search", "#filter-category", "#filter-duration", "#filter-level", "#filter-favorites"].forEach(
    (selector) => {
      const el = document.querySelector(selector);
      if (el) {
        el.addEventListener("input", renderCatalog);
        el.addEventListener("change", renderCatalog);
      }
    }
  );

  const resetBtn = document.querySelector("[data-reset-filters]");
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      document.querySelector("#filter-search").value = "";
      document.querySelector("#filter-category").value = "all";
      document.querySelector("#filter-duration").value = "all";
      document.querySelector("#filter-level").value = "all";
      document.querySelector("#filter-favorites").checked = false;
      renderCatalog();
    });
  }

  if (listEl) {
    listEl.addEventListener("click", (event) => {
      const favBtn = event.target.closest("[data-fav-id]");
      if (favBtn) {
        toggleFavorite(favBtn.dataset.favId);
        renderCatalog();
        return;
      }

      const detailBtn = event.target.closest("[data-detail-id]");
      if (detailBtn) {
        const found = allPractices.find((p) => p.id === detailBtn.dataset.detailId);
        if (found) {
          openPracticeModal(found, detailBtn);
        }
      }
    });
  }
}

initCatalogPage();
