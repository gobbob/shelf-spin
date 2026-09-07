"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import CoverPlaceholder from "@/components/CoverPlaceholder";
import type { CoverSize } from "@/lib/preload";

interface BookCoverProps {
  coverUrl?: string;
  title: string;
  box: CoverSize;
}

export default function BookCover({ coverUrl, title, box }: BookCoverProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [coverUrl]);

  if (!coverUrl || failed) {
    return <CoverPlaceholder box={box} fill />;
  }

  return (
    <div className="flex h-full w-full items-center justify-center">
      <Image
        src={coverUrl}
        alt={`Cover of ${title}`}
        width={box.width}
        height={box.height}
        referrerPolicy="no-referrer"
        unoptimized
        onError={() => setFailed(true)}
        className="max-h-full max-w-full rounded-lg object-contain shadow-md"
      />
    </div>
  );
}
