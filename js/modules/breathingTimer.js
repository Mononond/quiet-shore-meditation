export const BREATH_PATTERNS = {
  "4-4-6": [
    { key: "inhale", label: "Вдох", sec: 4 },
    { key: "hold", label: "Задержка", sec: 4 },
    { key: "exhale", label: "Выдох", sec: 6 }
  ],
  "4-4-4-4": [
    { key: "inhale", label: "Вдох", sec: 4 },
    { key: "hold", label: "Пауза", sec: 4 },
    { key: "exhale", label: "Выдох", sec: 4 },
    { key: "hold", label: "Пауза", sec: 4 }
  ],
  "4-7-8": [
    { key: "inhale", label: "Вдох", sec: 4 },
    { key: "hold", label: "Задержка", sec: 7 },
    { key: "exhale", label: "Выдох", sec: 8 }
  ],
  "5-5": [
    { key: "inhale", label: "Вдох", sec: 5 },
    { key: "exhale", label: "Выдох", sec: 5 }
  ]
};

export function formatSeconds(totalSec) {
  const safe = Math.max(0, Math.floor(totalSec));
  const mins = String(Math.floor(safe / 60)).padStart(2, "0");
  const secs = String(safe % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

export class BreathingTimer {
  constructor({ onTick, onPhaseChange, onComplete }) {
    this.onTick = onTick;
    this.onPhaseChange = onPhaseChange;
    this.onComplete = onComplete;

    this.totalSec = 300;
    this.remainingSec = 300;
    this.patternKey = "4-4-6";
    this.phaseIndex = 0;
    this.phaseRemaining = 4;
    this.timerId = null;
    this.isRunning = false;
  }

  configure(durationMin, patternKey) {
    this.stop();
    this.totalSec = Math.max(60, Math.round(durationMin * 60));
    this.remainingSec = this.totalSec;
    this.setPattern(patternKey);
    this.emitTick();
  }

  setPattern(patternKey) {
    if (BREATH_PATTERNS[patternKey]) {
      this.patternKey = patternKey;
    }
    this.phaseIndex = 0;
    const first = BREATH_PATTERNS[this.patternKey][0];
    this.phaseRemaining = first.sec;
    this.onPhaseChange(first, this.phaseRemaining);
  }

  start() {
    if (this.isRunning) {
      return;
    }
    if (this.remainingSec <= 0) {
      this.remainingSec = this.totalSec;
    }
    this.isRunning = true;
    const phases = BREATH_PATTERNS[this.patternKey];
    this.onPhaseChange(phases[this.phaseIndex], this.phaseRemaining);

    this.timerId = window.setInterval(() => {
      this.remainingSec -= 1;
      this.phaseRemaining -= 1;

      if (this.phaseRemaining <= 0) {
        const list = BREATH_PATTERNS[this.patternKey];
        this.phaseIndex = (this.phaseIndex + 1) % list.length;
        this.phaseRemaining = list[this.phaseIndex].sec;
      }

      const activePhase = BREATH_PATTERNS[this.patternKey][this.phaseIndex];
      this.onPhaseChange(activePhase, this.phaseRemaining);
      this.emitTick();

      if (this.remainingSec <= 0) {
        this.stop();
        this.onComplete(Math.round(this.totalSec / 60));
      }
    }, 1000);
  }

  pause() {
    if (this.timerId) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    this.isRunning = false;
  }

  stop() {
    this.pause();
    this.remainingSec = this.totalSec;
    this.phaseIndex = 0;
    const first = BREATH_PATTERNS[this.patternKey][0];
    this.phaseRemaining = first.sec;
    this.emitTick();
    this.onPhaseChange(first, this.phaseRemaining);
  }

  emitTick() {
    const progress =
      this.totalSec > 0 ? ((this.totalSec - this.remainingSec) / this.totalSec) * 100 : 0;
    this.onTick({
      remainingSec: this.remainingSec,
      totalSec: this.totalSec,
      progressPercent: Math.min(100, Math.max(0, progress))
    });
  }
}
