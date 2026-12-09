import { initTheme } from "../modules/theme.js";
import { initNavigation } from "../modules/navigation.js";
import {
  addJournalEntry,
  deleteJournalEntry,
  getJournalEntries,
  resetJournalEntries
} from "../modules/storage.js";

function drawChart(entries) {
  const canvas = document.querySelector("#journal-chart");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const dpr = window.devicePixelRatio || 1;
  const width = canvas.clientWidth || 520;
  const height = 220;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const styles = getComputedStyle(document.documentElement);
  const textColor = styles.getPropertyValue("--color-text-muted").trim() || "#59635d";
  const accentColor = styles.getPropertyValue("--color-accent").trim() || "#356654";
  const warmColor = styles.getPropertyValue("--color-warm").trim() || "#b57b52";
  const borderColor = styles.getPropertyValue("--color-border").trim() || "#dcd4c6";

  ctx.clearRect(0, 0, width, height);

  const recent = [...entries]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-7);
  if (recent.length === 0) {
    ctx.fillStyle = textColor;
    ctx.font = "14px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Добавьте хотя бы одну запись для отображения графика.", width / 2, height / 2);
    return;
  }

  const padLeft = 36;
  const padRight = 18;
  const padTop = 20;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const maxMin = Math.max(20, ...recent.map((e) => Number(e.durationMin) || 0));

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1;
  [0, 0.5, 1].forEach((ratio) => {
    const y = padTop + plotH * (1 - ratio);
    ctx.beginPath();
    ctx.moveTo(padLeft, y);
    ctx.lineTo(width - padRight, y);
    ctx.stroke();

    ctx.fillStyle = textColor;
    ctx.font = "11px Segoe UI, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(String(Math.round(maxMin * ratio)), padLeft - 8, y + 4);
  });

  const barSlot = plotW / recent.length;
  const barWidth = Math.min(42, barSlot * 0.56);

  recent.forEach((entry, idx) => {
    const val = Number(entry.durationMin) || 0;
    const barH = (val / maxMin) * plotH;
    const x = padLeft + idx * barSlot + (barSlot - barWidth) / 2;
    const y = padTop + plotH - barH;

    ctx.fillStyle = idx === recent.length - 1 ? warmColor : accentColor;
    ctx.beginPath();
    ctx.roundRect(x, y, barWidth, Math.max(4, barH), [6, 6, 0, 0]);
    ctx.fill();

    ctx.fillStyle = textColor;
    ctx.font = "11px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`${val}м`, x + barWidth / 2, y - 5);
    ctx.fillText(entry.date.slice(5), x + barWidth / 2, height - 12);
  });
}

function renderJournal() {
  const entries = getJournalEntries();
  const totalCountEl = document.querySelector("[data-stat-count]");
  const totalMinutesEl = document.querySelector("[data-stat-minutes]");
  const avgDropEl = document.querySelector("[data-stat-drop]");
  const listEl = document.querySelector("[data-journal-list]");

  const totalMinutes = entries.reduce((sum, item) => sum + (Number(item.durationMin) || 0), 0);
  const avgDrop = entries.length
    ? (
        entries.reduce(
          (sum, item) => sum + ((Number(item.stressBefore) || 0) - (Number(item.stressAfter) || 0)),
          0
        ) / entries.length
      ).toFixed(1)
    : "0.0";

  if (totalCountEl) totalCountEl.textContent = String(entries.length);
  if (totalMinutesEl) totalMinutesEl.textContent = `${totalMinutes} мин`;
  if (avgDropEl) avgDropEl.textContent = `-${avgDrop} б.`;

  drawChart(entries);

  if (!listEl) return;
  if (entries.length === 0) {
    listEl.innerHTML = `<div class="panel">Записей пока нет. Заполните форму слева после практики.</div>`;
    return;
  }

  listEl.innerHTML = entries
    .map(
      (item) => `
    <article class="entry-item">
      <div class="entry-item__top">
        <strong>${item.practiceTitle}</strong>
        <span class="entry-item__date">${item.date}</span>
      </div>
      <div class="entry-item__metrics">
        <span class="badge">${item.mood}</span>
        <span>Длительность: ${item.durationMin} мин</span>
        <span>Напряжение: ${item.stressBefore} → ${item.stressAfter}</span>
      </div>
      <p>${item.note}</p>
      <div class="u-mt-sm">
        <button type="button" class="btn btn--secondary btn--sm" data-delete-entry="${item.id}">Удалить</button>
      </div>
    </article>`
    )
    .join("");
}

function initJournalPage() {
  initTheme();
  initNavigation();
  renderJournal();

  const form = document.querySelector("#journal-form");
  const dateInput = document.querySelector("#entry-date");
  if (dateInput && !dateInput.value) {
    dateInput.value = new Date().toISOString().slice(0, 10);
  }

  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const titleEl = document.querySelector("#entry-practice");
    const durationEl = document.querySelector("#entry-duration");
    const moodEl = document.querySelector("#entry-mood");
    const beforeEl = document.querySelector("#entry-before");
    const afterEl = document.querySelector("#entry-after");
    const noteEl = document.querySelector("#entry-note");
    const errorEl = document.querySelector("[data-journal-error]");

    const title = titleEl.value.trim();
    const duration = Number(durationEl.value);
    const note = noteEl.value.trim();

    if (!title || duration < 1 || duration > 180 || !note) {
      if (errorEl) {
        errorEl.textContent = "Укажите название практики, длительность (1–180 мин) и короткую заметку.";
        errorEl.classList.remove("u-hidden");
      }
      return;
    }

    errorEl?.classList.add("u-hidden");
    addJournalEntry({
      id: `entry-${Date.now()}`,
      date: dateInput.value || new Date().toISOString().slice(0, 10),
      practiceTitle: title,
      durationMin: duration,
      mood: moodEl.value,
      stressBefore: Number(beforeEl.value),
      stressAfter: Number(afterEl.value),
      note
    });

    titleEl.value = "";
    noteEl.value = "";
    renderJournal();
  });

  document.querySelector("[data-journal-list]")?.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-delete-entry]");
    if (btn) {
      deleteJournalEntry(btn.dataset.deleteEntry);
      renderJournal();
    }
  });

  document.querySelector("[data-reset-journal]")?.addEventListener("click", () => {
    resetJournalEntries();
    renderJournal();
  });

  document.addEventListener("themechange", () => drawChart(getJournalEntries()));
  window.addEventListener("resize", () => drawChart(getJournalEntries()));
}

initJournalPage();
