import { initTheme } from "../modules/theme.js";
import { initNavigation } from "../modules/navigation.js";
import { getFaq } from "../modules/dataService.js";
import { getPersonalProgram, savePersonalProgram } from "../modules/storage.js";

const WEEKLY_PLANS = {
  stress: [
    "Дни 1–2: Квадратное дыхание 4-4-4-4 по 4 минуты днём.",
    "Дни 3–5: Отпускание напряжения (8 минут) после учебных или рабочих задач.",
    "Дни 6–7: Практика принятия (10–15 минут) и запись ощущений в дневник."
  ],
  sleep: [
    "Дни 1–3: Дыхание 4-7-8 за 20 минут до сна.",
    "Дни 4–5: Вечернее сканирование тела лёжа (12 минут).",
    "Дни 6–7: Оценка качества отдыха в дневнике и закрепление режима."
  ],
  focus: [
    "Дни 1–2: Утренняя настройка на день (5 минут) перед открытием задач.",
    "Дни 3–5: Якорь внимания для учёбы (10 минут) без уведомлений.",
    "Дни 6–7: Комбинация дыхания 5-5 и утренней практики."
  ]
};

async function renderFaq() {
  const container = document.querySelector("[data-faq-list]");
  if (!container) return;

  try {
    const items = await getFaq();
    container.innerHTML = items
      .map(
        (faq, idx) => `
      <div class="accordion__item">
        <button
          type="button"
          class="accordion__trigger"
          aria-expanded="${idx === 0 ? "true" : "false"}"
          data-accordion-trigger
        >
          <span>${faq.question}</span>
          <span class="accordion__icon" aria-hidden="true">+</span>
        </button>
        <div class="accordion__panel ${idx === 0 ? "" : "u-hidden"}">
          ${faq.answer}
        </div>
      </div>`
      )
      .join("");

    container.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-accordion-trigger]");
      if (!btn) return;
      const expanded = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!expanded));
      btn.nextElementSibling?.classList.toggle("u-hidden", expanded);
    });
  } catch (err) {
    container.innerHTML = `<p class="form__status form__status--error">Не удалось загрузить FAQ: ${err.message}</p>`;
  }
}

function renderSavedPlan(plan) {
  const box = document.querySelector("[data-plan-result]");
  if (!box || !plan) return;
  box.innerHTML = `
    <h3>План на 7 дней для ${plan.name}</h3>
    <p class="u-mt-sm">Цель: <strong>${plan.goalLabel}</strong> · Удобное время: <strong>${plan.timeLabel}</strong></p>
    <ul class="modal__list">
      ${plan.steps.map((s) => `<li>${s}</li>`).join("")}
    </ul>
    <a class="btn btn--primary btn--sm" href="session.html">Перейти к первой сессии</a>
  `;
  box.classList.remove("u-hidden");
}

function initProgramForm() {
  const form = document.querySelector("#program-form");
  if (!form) return;

  const existing = getPersonalProgram();
  if (existing) {
    renderSavedPlan(existing);
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const nameEl = document.querySelector("#user-name");
    const emailEl = document.querySelector("#user-email");
    const goalEl = document.querySelector("#user-goal");
    const timeEl = document.querySelector("#user-time");
    const agreeEl = document.querySelector("#user-agree");

    const nameErr = document.querySelector("[data-err-name]");
    const emailErr = document.querySelector("[data-err-email]");
    const agreeErr = document.querySelector("[data-err-agree]");

    let valid = true;

    if (nameEl.value.trim().length < 2) {
      nameEl.classList.add("form__control--error");
      nameErr.textContent = "Введите имя (не короче 2 символов).";
      valid = false;
    } else {
      nameEl.classList.remove("form__control--error");
      nameErr.textContent = "";
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!emailPattern.test(emailEl.value.trim())) {
      emailEl.classList.add("form__control--error");
      emailErr.textContent = "Укажите корректный адрес электронной почты.";
      valid = false;
    } else {
      emailEl.classList.remove("form__control--error");
      emailErr.textContent = "";
    }

    if (!agreeEl.checked) {
      agreeErr.textContent = "Подтвердите сохранение настроек плана в браузере.";
      valid = false;
    } else {
      agreeErr.textContent = "";
    }

    if (!valid) {
      return;
    }

    const goalKey = goalEl.value;
    const plan = {
      name: nameEl.value.trim(),
      email: emailEl.value.trim(),
      goalLabel: goalEl.options[goalEl.selectedIndex].textContent,
      timeLabel: timeEl.options[timeEl.selectedIndex].textContent,
      steps: WEEKLY_PLANS[goalKey] || WEEKLY_PLANS.stress
    };

    savePersonalProgram(plan);
    renderSavedPlan(plan);
  });
}

initTheme();
initNavigation();
renderFaq();
initProgramForm();
