import { useState } from "react";
import { partitionShelfChoices, shelfLabel } from "@/lib/settings";

interface ShelfMultiSelectProps {
  shelves: string[];
  selected: string[];
  onChange: (selected: string[]) => void;
  minSelected?: number;
}

function ShelfChip({
  shelf,
  active,
  onToggle,
}: {
  shelf: string;
  active: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={active}
      className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
        active
          ? "border-accent bg-accent text-white"
          : "border-border bg-card text-muted hover:border-accent/60"
      }`}
    >
      {shelfLabel(shelf)}
    </button>
  );
}

export default function ShelfMultiSelect({
  shelves,
  selected,
  onChange,
  minSelected = 1,
}: ShelfMultiSelectProps) {
  const [showMore, setShowMore] = useState(false);

  const toggle = (shelf: string) => {
    if (selected.includes(shelf)) {
      if (selected.length <= minSelected) return;
      onChange(selected.filter((s) => s !== shelf));
    } else {
      onChange([...selected, shelf]);
    }
  };

  if (shelves.length === 0) {
    return (
      <p className="text-xs text-muted">Loading your shelves…</p>
    );
  }

  const { primary, extra } = partitionShelfChoices(shelves, selected);
  const visibleExtra = showMore ? extra : [];

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {primary.map((shelf) => (
          <ShelfChip
            key={shelf}
            shelf={shelf}
            active={selected.includes(shelf)}
            onToggle={() => toggle(shelf)}
          />
        ))}
        {visibleExtra.map((shelf) => (
          <ShelfChip
            key={shelf}
            shelf={shelf}
            active={selected.includes(shelf)}
            onToggle={() => toggle(shelf)}
          />
        ))}
      </div>
      {extra.length > 0 && (
        <button
          type="button"
          onClick={() => setShowMore((open) => !open)}
          className="text-xs text-accent underline-offset-2 hover:underline"
        >
          {showMore
            ? "Show fewer shelves"
            : `Show ${extra.length} more shelf${extra.length === 1 ? "" : "es"}`}
        </button>
      )}
    </div>
  );
}
