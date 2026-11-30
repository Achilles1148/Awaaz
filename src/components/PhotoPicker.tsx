"use client";

import { useRef, useState } from "react";
import type { UiStrings } from "@/lib/ui";
import { uploadPhoto, type UploadedPhoto } from "@/lib/upload";
import Icon from "./Icon";

export const MAX_PHOTOS = 3;

/** Lets a citizen attach up to three photos as proof. Opens the camera or gallery on phones. */
export default function PhotoPicker({
  photos,
  onChange,
  t,
}: {
  photos: UploadedPhoto[];
  onChange: (photos: UploadedPhoto[]) => void;
  t: UiStrings;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState(false);

  async function pick(files: FileList | null) {
    if (!files?.length) return;
    setError(false);
    const room = MAX_PHOTOS - photos.length;
    const chosen = Array.from(files).filter((f) => f.type.startsWith("image/")).slice(0, room);
    setBusy(chosen.length);
    const added: UploadedPhoto[] = [];
    for (const file of chosen) {
      try {
        added.push(await uploadPhoto(file));
      } catch {
        setError(true);
      }
      setBusy((b) => b - 1);
    }
    if (added.length) onChange([...photos, ...added]);
    if (input.current) input.current.value = "";
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {photos.map((p) => (
          <div key={p.url} className="relative h-20 w-20 overflow-hidden rounded-lg border-2 border-rule bg-lime-sunk">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} alt="" className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => onChange(photos.filter((x) => x.url !== p.url))}
              className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full bg-ink/75 text-rice"
              aria-label="Remove photo"
            >
              <Icon name="cross" className="h-3.5 w-3.5" strokeWidth={2.6} />
            </button>
          </div>
        ))}
        {Array.from({ length: busy }, (_, i) => (
          <div key={`busy-${i}`} className="flex h-20 w-20 items-center justify-center rounded-lg border-2 border-dashed border-rule">
            <span className="h-6 w-6 animate-spin rounded-full border-[3px] border-oxide border-t-transparent" />
          </div>
        ))}
        {photos.length + busy < MAX_PHOTOS && (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="flex h-20 items-center gap-2 rounded-lg border-2 border-dashed border-oxide px-4 text-[16px] font-bold text-oxide hover:bg-oxide/5"
          >
            <Icon name="camera" className="h-6 w-6" />
            {t.addPhoto}
          </button>
        )}
      </div>
      <p className="mt-1.5 text-[14px] text-ink-soft" aria-live="polite">
        {busy ? t.uploading : error ? t.photoFailed : t.photoHint}
      </p>
      <input ref={input} type="file" accept="image/*" multiple className="sr-only" onChange={(e) => pick(e.target.files)} tabIndex={-1} />
    </div>
  );
}
