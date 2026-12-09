const KEYS = {
  theme: "tb_theme",
  favorites: "tb_favorites",
  journal: "tb_journal_entries",
  program: "tb_personal_program"
};

const DEFAULT_ENTRIES = [
  {
    id: "seed-3",
    date: "2026-12-08",
    practiceTitle: "Вечернее сканирование тела",
    durationMin: 12,
    mood: "Расслабленно",
    stressBefore: 5,
    stressAfter: 2,
    note: "Удалось быстрее переключиться от экрана и уснуть без лишних прокруток."
  },
  {
    id: "seed-2",
    date: "2026-12-07",
    practiceTitle: "Квадратное дыхание от стресса",
    durationMin: 8,
    mood: "Спокойно",
    stressBefore: 7,
    stressAfter: 3,
    note: "Делал в перерыве после лабораторной работы, напряжение в плечах заметно снизилось."
  },
  {
    id: "seed-1",
    date: "2026-12-06",
    practiceTitle: "Утренняя настройка на день",
    durationMin: 5,
    mood: "Сосредоточенно",
    stressBefore: 6,
    stressAfter: 3,
    note: "С утра было тяжело включиться в пары, пять минут спокойного дыхания помогли собраться."
  }
];

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      return fallback;
    }
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or privacy-mode errors gracefully.
  }
}

export function getStoredTheme() {
  try {
    return localStorage.getItem(KEYS.theme);
  } catch {
    return null;
  }
}

export function saveStoredTheme(theme) {
  try {
    localStorage.setItem(KEYS.theme, theme);
  } catch {
    // Ignore storage errors.
  }
}

export function getFavorites() {
  const data = readJson(KEYS.favorites, []);
  return Array.isArray(data) ? data : [];
}

export function toggleFavorite(id) {
  const current = new Set(getFavorites());
  if (current.has(id)) {
    current.delete(id);
  } else {
    current.add(id);
  }
  const updated = Array.from(current);
  writeJson(KEYS.favorites, updated);
  return updated;
}

export function getJournalEntries() {
  const existing = readJson(KEYS.journal, null);
  if (Array.isArray(existing)) {
    return existing;
  }
  writeJson(KEYS.journal, DEFAULT_ENTRIES);
  return [...DEFAULT_ENTRIES];
}

export function addJournalEntry(entry) {
  const entries = getJournalEntries();
  const updated = [entry, ...entries];
  writeJson(KEYS.journal, updated);
  return updated;
}

export function deleteJournalEntry(id) {
  const updated = getJournalEntries().filter((item) => item.id !== id);
  writeJson(KEYS.journal, updated);
  return updated;
}

export function resetJournalEntries() {
  writeJson(KEYS.journal, DEFAULT_ENTRIES);
  return [...DEFAULT_ENTRIES];
}

export function savePersonalProgram(program) {
  writeJson(KEYS.program, program);
}

export function getPersonalProgram() {
  return readJson(KEYS.program, null);
}
