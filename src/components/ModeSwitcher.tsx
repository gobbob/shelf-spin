import type { AppMode } from "@/lib/mode";

type ModeSwitcherProps = {
  mode: AppMode;
  onChange: (mode: AppMode) => void;
};

export default function ModeSwitcher({ mode, onChange }: ModeSwitcherProps) {
  return (
    <div
      className="mx-auto mb-4 flex w-full max-w-xs rounded-xl border border-border bg-card p-1"
      role="tablist"
      aria-label="App mode"
    >
      <button
        type="button"
        role="tab"
        aria-selected={mode === "shelf-spin"}
        aria-pressed={mode === "shelf-spin"}
        onClick={() => onChange("shelf-spin")}
        className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
          mode === "shelf-spin"
            ? "bg-accent text-[var(--on-accent)]"
            : "text-muted hover:text-foreground"
        }`}
      >
        Shelf Spin
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={mode === "stargaze"}
        aria-pressed={mode === "stargaze"}
        onClick={() => onChange("stargaze")}
        className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
          mode === "stargaze"
            ? "bg-accent text-[var(--on-accent)]"
            : "text-muted hover:text-foreground"
        }`}
      >
        Stargaze
      </button>
    </div>
  );
}
