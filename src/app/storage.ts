const HINT_KEY = "node-defense-hint-unlocks";

export function loadHintUnlocks(): string[] {
  try {
    const raw = localStorage.getItem(HINT_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter((value): value is string => typeof value === "string");
  } catch {
    return [];
  }
}

export function saveHintUnlocks(levelIds: readonly string[]): void {
  localStorage.setItem(HINT_KEY, JSON.stringify([...levelIds]));
}
