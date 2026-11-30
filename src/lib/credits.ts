"use client";

import { useEffect, useState } from "react";

export interface PhotoCredit {
  author: string;
  license: string;
  source: string;
  title: string;
}

let cache: Record<string, PhotoCredit> | null = null;

/** Credits for the representative demo photos (from public/demo/credits.json, written by `npm run fetch:photos`). */
export function usePhotoCredits(): Record<string, PhotoCredit> {
  const [credits, setCredits] = useState<Record<string, PhotoCredit>>(cache ?? {});
  useEffect(() => {
    if (cache) return;
    fetch("/demo/credits.json")
      .then((r) => (r.ok ? r.json() : {}))
      .then((c: Record<string, PhotoCredit>) => {
        cache = c;
        setCredits(c);
      })
      .catch(() => null);
  }, []);
  return credits;
}

export function creditLine(c: PhotoCredit | undefined): string | null {
  return c ? `Representative photo: ${c.author}, ${c.license}, Wikimedia Commons` : null;
}
