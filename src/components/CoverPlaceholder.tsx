import type { CoverSize } from "@/lib/preload";

interface CoverPlaceholderProps {
  box: CoverSize;
  /** Fill a parent that already has the cover dimensions. */
  fill?: boolean;
}

export default function CoverPlaceholder({
  box,
  fill = false,
}: CoverPlaceholderProps) {
  return (
    <div
      className="flex items-center justify-center rounded-lg border border-dashed border-border/80 bg-border/30 shadow-inner"
      style={
        fill
          ? { width: "100%", height: "100%" }
          : { width: box.width, height: box.height }
      }
      aria-hidden
    >
      <span className="text-6xl font-light leading-none text-muted/45 select-none sm:text-7xl">
        ?
      </span>
    </div>
  );
}
