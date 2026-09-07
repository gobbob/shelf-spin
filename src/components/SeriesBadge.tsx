"use client";

interface SeriesBadgeProps {
  seriesName: string;
  seriesPosition: number;
}

export default function SeriesBadge({
  seriesName,
  seriesPosition,
}: SeriesBadgeProps) {
  const label = `${seriesName} · #${seriesPosition}`;

  return (
    <div className="group/badge absolute top-2 right-2">
      <div
        tabIndex={0}
        className="flex size-10 cursor-default items-center justify-center rounded-sm bg-foreground text-sm font-extrabold tracking-tight text-white shadow-lg ring-2 ring-white/25 transition-transform duration-150 ease-out group-hover/badge:scale-105 group-focus-within/badge:scale-105"
        aria-label={label}
      >
        #{seriesPosition}
      </div>

      <div
        role="tooltip"
        className="pointer-events-none absolute top-1/2 right-full z-10 mr-2.5 w-max max-w-[min(20rem,calc(100vw-3rem))] -translate-y-1/2 translate-x-1 rounded-sm bg-foreground px-3 py-2 text-left text-xs leading-snug font-medium text-white opacity-0 shadow-xl transition-all duration-200 ease-out group-hover/badge:translate-x-0 group-hover/badge:opacity-100 group-focus-within/badge:translate-x-0 group-focus-within/badge:opacity-100"
      >
        <span className="block text-[10px] font-semibold tracking-wide text-white/70 uppercase">
          Series
        </span>
        <span className="mt-0.5 block whitespace-normal">{seriesName}</span>
        <span
          className="absolute top-1/2 -right-1 size-2 -translate-y-1/2 rotate-45 bg-foreground"
          aria-hidden
        />
      </div>
    </div>
  );
}
