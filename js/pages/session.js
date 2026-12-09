import { initTheme } from "../modules/theme.js";
import { initNavigation } from "../modules/navigation.js";
import { getPractices } from "../modules/dataService.js";
import { AmbientAudioEngine } from "../modules/audioEngine.js";
import { BreathingTimer, formatSeconds } from "../modules/breathingTimer.js";
import { addJournalEntry } from "../modules/storage.js";

const audio = new AmbientAudioEngine();
let practicesList = [];
let selectedPracticeTitle = "Свободная практика";
let currentDuration = 5;
let currentPattern = "4-4-6";
let currentSound = "rain";

function setActiveChip(containerSelector, attrName, value) {
  const container = document.querySelector(containerSelector);
  if (!container) return;
  container.querySelectorAll(`[${attrName}]`).forEach((btn) => {
    btn.classList.toggle("chip--active", btn.getAttribute(attrName) === String(value));
  });
}

async function initSessionPage() {
  initTheme();
  initNavigation();

  const timerText = document.querySelector("[data-timer-display]");
  const progressFill = document.querySelector("[data-progress-fill]");
  const circleEl = document.querySelector("[data-breath-circle]");
  const phaseLabelEl = document.querySelector("[data-phase-label]");
  const phaseSecEl = document.querySelector("[data-phase-sec]");
  const startBtn = document.querySelector("[data-session-start]");
  const resetBtn = document.querySelector("[data-session-reset]");
  const soundToggleBtn = document.querySelector("[data-sound-toggle]");
  const volumeSlider = document.querySelector("#sound-volume");
  const statusBox = document.querySelector("[data-session-status]");
  const practiceSelect = document.querySelector("#session-practice");
  const saveSessionBtn = document.querySelector("[data-save-session]");

  const timer = new BreathingTimer({
    onTick: ({ remainingSec, progressPercent }) => {
      if (timerText) timerText.textContent = formatSeconds(remainingSec);
      if (progressFill) progressFill.style.width = `${progressPercent}%`;
    },
    onPhaseChange: (phase, sec) => {
      if (phaseLabelEl) phaseLabelEl.textContent = phase.label;
      if (phaseSecEl) phaseSecEl.textContent = `${sec} с`;
      if (circleEl) {
        circleEl.classList.remove(
          "breathing-guide__circle--inhale",
          "breathing-guide__circle--hold",
          "breathing-guide__circle--exhale"
        );
        circleEl.classList.add(`breathing-guide__circle--${phase.key}`);
      }
    },
    onComplete: (minutesDone) => {
      audio.stopSound();
      audio.playBell();
      if (startBtn) startBtn.textContent = "Начать снова";
      if (soundToggleBtn) soundToggleBtn.textContent = "Включить звук";
      if (statusBox) {
        statusBox.textContent = `Сессия «${selectedPracticeTitle}» (${minutesDone} мин) завершена. Можете сохранить её в дневник.`;
        statusBox.classList.remove("u-hidden");
      }
      if (saveSessionBtn) saveSessionBtn.classList.remove("u-hidden");
    }
  });

  try {
    practicesList = await getPractices();
    if (practiceSelect) {
      practiceSelect.innerHTML =
        `<option value="">Свободная практика (ручная настройка)</option>` +
        practicesList
          .map((p) => `<option value="${p.id}">${p.title} (${p.durationMin} мин)</option>`)
          .join("");

      const params = new URLSearchParams(window.location.search);
      const urlId = params.get("id");
      if (urlId) {
        const match = practicesList.find((p) => p.id === urlId);
        if (match) {
          practiceSelect.value = match.id;
          selectedPracticeTitle = match.title;
          currentDuration = match.durationMin;
          currentPattern = match.breathPattern;
          currentSound = match.soundPreset;
        }
      }
    }
  } catch {
    // Allow timer to function offline/fallback even if practice list fails.
  }

  timer.configure(currentDuration, currentPattern);
  setActiveChip("[data-duration-chips]", "data-duration", currentDuration);
  setActiveChip("[data-pattern-chips]", "data-pattern", currentPattern);
  setActiveChip("[data-sound-chips]", "data-sound", currentSound);

  if (practiceSelect) {
    practiceSelect.addEventListener("change", () => {
      const found = practicesList.find((p) => p.id === practiceSelect.value);
      if (found) {
        selectedPracticeTitle = found.title;
        currentDuration = found.durationMin;
        currentPattern = found.breathPattern;
        currentSound = found.soundPreset;
      } else {
        selectedPracticeTitle = "Свободная практика";
      }
      timer.configure(currentDuration, currentPattern);
      setActiveChip("[data-duration-chips]", "data-duration", currentDuration);
      setActiveChip("[data-pattern-chips]", "data-pattern", currentPattern);
      setActiveChip("[data-sound-chips]", "data-sound", currentSound);
      if (startBtn) startBtn.textContent = "Запустить сессию";
      if (audio.isPlaying) {
        audio.startSound(currentSound);
      }
    });
  }

  document.querySelector("[data-duration-chips]")?.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-duration]");
    if (!btn) return;
    currentDuration = Number(btn.dataset.duration);
    setActiveChip("[data-duration-chips]", "data-duration", currentDuration);
    timer.configure(currentDuration, currentPattern);
    if (startBtn) startBtn.textContent = "Запустить сессию";
  });

  document.querySelector("[data-pattern-chips]")?.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-pattern]");
    if (!btn) return;
    currentPattern = btn.dataset.pattern;
    setActiveChip("[data-pattern-chips]", "data-pattern", currentPattern);
    timer.setPattern(currentPattern);
  });

  document.querySelector("[data-sound-chips]")?.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-sound]");
    if (!btn) return;
    currentSound = btn.dataset.sound;
    setActiveChip("[data-sound-chips]", "data-sound", currentSound);
    if (audio.isPlaying) {
      audio.startSound(currentSound);
      if (soundToggleBtn) {
        soundToggleBtn.textContent = currentSound === "none" ? "Включить звук" : "Выключить звук";
      }
    }
  });

  startBtn?.addEventListener("click", () => {
    if (timer.isRunning) {
      timer.pause();
      audio.stopSound();
      startBtn.textContent = "Продолжить";
      if (soundToggleBtn) soundToggleBtn.textContent = "Включить звук";
    } else {
      statusBox?.classList.add("u-hidden");
      saveSessionBtn?.classList.add("u-hidden");
      audio.playBell();
      if (currentSound !== "none") {
        audio.startSound(currentSound);
        if (soundToggleBtn) soundToggleBtn.textContent = "Выключить звук";
      }
      timer.start();
      startBtn.textContent = "Пауза";
    }
  });

  resetBtn?.addEventListener("click", () => {
    timer.stop();
    audio.stopSound();
    if (startBtn) startBtn.textContent = "Запустить сессию";
    if (soundToggleBtn) soundToggleBtn.textContent = "Включить звук";
    statusBox?.classList.add("u-hidden");
    saveSessionBtn?.classList.add("u-hidden");
  });

  soundToggleBtn?.addEventListener("click", () => {
    if (audio.isPlaying) {
      audio.stopSound();
      soundToggleBtn.textContent = "Включить звук";
    } else {
      if (currentSound === "none") {
        currentSound = "rain";
        setActiveChip("[data-sound-chips]", "data-sound", currentSound);
      }
      audio.startSound(currentSound);
      soundToggleBtn.textContent = "Выключить звук";
    }
  });

  volumeSlider?.addEventListener("input", () => {
    audio.setVolume(volumeSlider.value);
  });

  saveSessionBtn?.addEventListener("click", () => {
    const today = new Date().toISOString().slice(0, 10);
    addJournalEntry({
      id: `session-${Date.now()}`,
      date: today,
      practiceTitle: selectedPracticeTitle,
      durationMin: currentDuration,
      mood: "Спокойно",
      stressBefore: 6,
      stressAfter: 3,
      note: "Завершено через интерактивный таймер сессии."
    });
    saveSessionBtn.classList.add("u-hidden");
    if (statusBox) {
      statusBox.textContent = "Запись добавлена в дневник практик.";
    }
  });
}

initSessionPage();
