import { CONSTELLATION_PRESETS } from "@/lib/genreSubjectMap";

type ConstellationPickerProps = {
  selected: string[];
  onChange: (slugs: string[]) => void;
};

export default function ConstellationPicker({
  selected,
  onChange,
}: ConstellationPickerProps) {
  const toggle = (slug: string) => {
    if (selected.includes(slug)) {
      onChange(selected.filter((s) => s !== slug));
    } else {
      onChange([...selected, slug]);
    }
  };

  return (
    <div className="flex flex-wrap justify-center gap-2">
      {CONSTELLATION_PRESETS.map(({ label, slug }) => {
        const active = selected.includes(slug);
        return (
          <button
            key={slug}
            type="button"
            aria-pressed={active}
            onClick={() => toggle(slug)}
            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
              active
                ? "border-accent bg-accent text-[var(--on-accent)]"
                : "border-border bg-card text-muted hover:border-accent/60"
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
