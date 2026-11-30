"use client";

const MAX_SIDE = 1600;
const FRESH_MS = 7 * 24 * 60 * 60 * 1000;

export interface UploadedPhoto {
  url: string;
  /** True when the photo file was created in the last week (a simple proof it is current). */
  fresh: boolean;
}

/** Shrinks a phone photo to a sensible size and turns it into JPEG, so uploads are fast on mobile data. */
export async function compressImage(file: File): Promise<Blob> {
  const src = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("not an image"));
      i.src = src;
    });
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("could not encode"))), "image/jpeg", 0.78),
    );
  } finally {
    URL.revokeObjectURL(src);
  }
}

export async function uploadMedia(blob: Blob, filename: string): Promise<string> {
  const form = new FormData();
  form.append("file", blob, filename);
  const res = await fetch("/api/media", { method: "POST", body: form });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "upload failed");
  return ((await res.json()) as { url: string }).url;
}

export async function uploadPhoto(file: File): Promise<UploadedPhoto> {
  const jpeg = await compressImage(file);
  const url = await uploadMedia(jpeg, "photo.jpg");
  return { url, fresh: Date.now() - file.lastModified < FRESH_MS };
}

/** Uploads a voice recording; returns null instead of failing, because the complaint matters more than the clip. */
export async function uploadVoice(audio: Blob | undefined): Promise<string | null> {
  if (!audio || audio.size < 2000) return null;
  const type = audio.type.split(";")[0] || "audio/webm";
  const ext = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : type.includes("wav") ? "wav" : "webm";
  try {
    return await uploadMedia(new Blob([audio], { type }), `voice.${ext}`);
  } catch {
    return null;
  }
}
