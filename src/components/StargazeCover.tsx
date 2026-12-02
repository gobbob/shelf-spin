import Image from "next/image";
import { useEffect, useState, type Ref } from "react";
import styles from "./Stargaze.module.css";

type StargazeCoverProps = {
  url?: string;
  artworkRef: Ref<HTMLDivElement>;
};

type CoverFrames = {
  displayed?: string;
  fading: string[];
  failed?: string;
};

function changeFrame(current: CoverFrames, displayed?: string, failed?: string): CoverFrames {
  if (displayed === current.displayed && failed === current.failed) return current;

  const fading = current.fading.filter((source) => source !== displayed);
  if (current.displayed && current.displayed !== displayed) fading.push(current.displayed);
  return { displayed, fading, failed };
}

export default function StargazeCover({ url, artworkRef }: StargazeCoverProps) {
  const [frames, setFrames] = useState<CoverFrames>({ fading: [] });
  const ready = Boolean(url && frames.displayed === url);

  useEffect(() => {
    setFrames((current) => {
      if (!url || current.fading.includes(url)) return changeFrame(current, url);
      return current;
    });
  }, [url]);

  useEffect(() => {
    if (!url || ready || frames.failed === url) return;

    const timeout = window.setTimeout(() => {
      setFrames((current) => current.displayed === url ? current : changeFrame(current));
    }, 2000);
    return () => window.clearTimeout(timeout);
  }, [url, ready, frames.failed]);

  useEffect(() => {
    if (frames.fading.length === 0) return;

    const timeout = window.setTimeout(() => {
      setFrames((current) => ({ ...current, fading: [] }));
    }, 600);
    return () => window.clearTimeout(timeout);
  }, [frames.fading]);

  function settleCover(source: string, valid: boolean) {
    if (source !== url) return;

    setFrames((current) => {
      if (current.displayed === source) return current;
      return valid ? changeFrame(current, source) : changeFrame(current, undefined, source);
    });
  }

  const layers = new Set([...frames.fading, frames.displayed, url === frames.failed ? undefined : url]);
  return (
    <div className={styles.coverNebula} aria-hidden="true">
      <div className={styles.coverArtwork} ref={artworkRef}>
        {[...layers].map((source) => source && (
          <Image
            key={source}
            src={source}
            width={256}
            height={384}
            loading="eager"
            referrerPolicy="no-referrer"
            unoptimized
            alt=""
            data-visible={source === frames.displayed}
            data-current={source === url}
            onLoad={({ currentTarget }) => {
              const valid = currentTarget.naturalWidth > 1 && currentTarget.naturalHeight > 1;
              // A preloaded image can finish before its transparent layer has been painted.
              if (source === url && valid) void getComputedStyle(currentTarget).opacity;
              settleCover(source, valid);
            }}
            onError={() => settleCover(source, false)}
          />
        ))}
      </div>
    </div>
  );
}
