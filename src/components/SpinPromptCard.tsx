import { DEFAULT_COVER_BOX, type CoverSize } from "@/lib/preload";
import CoverPlaceholder from "@/components/CoverPlaceholder";

interface SpinPromptCardProps {
  coverBox?: CoverSize | null;
}

export default function SpinPromptCard({ coverBox }: SpinPromptCardProps) {
  const box = coverBox ?? DEFAULT_COVER_BOX;

  return (
    <article className="w-full rounded-2xl border border-border bg-card p-4 text-center shadow-sm sm:p-5">
      <div
        className="mx-auto mb-3 sm:mb-4"
        style={{ width: box.width, height: box.height }}
      >
        <CoverPlaceholder box={box} fill />
      </div>
      <div className="flex min-h-[5.5rem] items-center justify-center sm:min-h-[6rem]">
        <h2 className="text-xl font-semibold leading-snug text-muted">
          Press the button to spin!
        </h2>
      </div>
    </article>
  );
}
