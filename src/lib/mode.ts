export type AppMode = "shelf-spin" | "stargaze";

export const MODE_STORAGE_KEY = "shelf-spin-mode";

export function loadMode(): AppMode {
  if (typeof window === "undefined") return "shelf-spin";
  try {
    const raw = localStorage.getItem(MODE_STORAGE_KEY);
    if (raw === "stargaze") return "stargaze";
  } catch {
    // ignore
  }
  return "shelf-spin";
}

export function saveMode(mode: AppMode): void {
  try {
    localStorage.setItem(MODE_STORAGE_KEY, mode);
  } catch {
    // ignore
  }
}

export function applyModeToDocument(mode: AppMode): void {
  if (typeof document === "undefined") return;
  if (mode === "stargaze") {
    document.documentElement.dataset.mode = "stargaze";
  } else {
    delete document.documentElement.dataset.mode;
  }
}
