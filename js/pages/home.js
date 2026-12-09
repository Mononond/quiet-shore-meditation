import { initTheme } from "../modules/theme.js";
import { initNavigation } from "../modules/navigation.js";
import { getPractices } from "../modules/dataService.js";

function initQuickBreath() {
  const btn = document.querySelector("[data-quick-breath-btn]");
  const orb = document.querySelector("[data-quick-orb]");
  const hint = document.querySelector("[data-quick-hint]");
  if (!btn || !orb || !hint) {
    return;
  }

  let running = false;
  let timer = null;
  let stepIndex = 0;
  const steps = [
    { text: "Вдох 4с", expand: true, hint: "Медленный спокойный вдох носом..." },
    { text: "Пауза 2с", expand: true, hint: "Мягкая задержка без напряжения..." },
    { text: "Выдох 6с", expand: false, hint: "Длинный плавный выдох..." }
  ];

  function tick() {
    const step = steps[stepIndex];
    orb.textContent = step.text;
    orb.classList.toggle("quick-breath__orb--expand", step.expand);
    hint.textContent = step.hint;
    stepIndex = (stepIndex + 1) % steps.length;
  }

  btn.addEventListener("click", () => {
    running = !running;
    if (running) {
      btn.textContent = "Остановить";
      stepIndex = 0;
      tick();
      timer = window.setInterval(tick, 4000);
    } else {
      window.clearInterval(timer);
      timer = null;
      orb.classList.remove("quick-breath__orb--expand");
      orb.textContent = "Старт";
      hint.textContent = "Нажмите кнопку справа, чтобы сделать один спокойный дыхательный цикл.";
      btn.textContent = "Попробовать цикл";
    }
  });
}

async function renderFeaturedPractices() {
  const container = document.querySelector("[data-featured-list]");
  if (!container) {
    return;
  }

  try {
    const practices = await getPractices();
    const featured = practices.slice(0, 3);
    container.innerHTML = featured
      .map(
        (item) => `
      <article class="card">
        <div class="card__media">
          <img class="card__img" src="${item.image}" alt="${item.title}">
        </div>
        <div class="card__body">
          <div class="card__meta">
            <span class="badge">${item.category}</span>
            <span class="badge badge--warm">${item.durationMin} мин</span>
          </div>
          <h3 class="card__title">${item.title}</h3>
          <p class="card__desc">${item.shortDesc}</p>
          <div class="card__footer">
            <span>Уровень: ${item.level}</span>
            <a class="btn btn--primary btn--sm" href="session.html?id=${encodeURIComponent(item.id)}">Начать</a>
          </div>
        </div>
      </article>`
      )
      .join("");
  } catch (err) {
    container.innerHTML = `<p class="form__status form__status--error">Не удалось загрузить рекомендации: ${err.message}</p>`;
  }
}

initTheme();
initNavigation();
initQuickBreath();
renderFeaturedPractices();
