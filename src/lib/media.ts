import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";

/** Photos and voice notes are saved as files next to the database, in the same Docker volume. */
const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");
export const MEDIA_DIR = path.join(DATA_DIR, "media");

export const MEDIA_TYPES: Record<string, { ext: string; maxBytes: number }> = {
  "image/jpeg": { ext: "jpg", maxBytes: 6 * 1024 * 1024 },
  "image/png": { ext: "png", maxBytes: 6 * 1024 * 1024 },
  "image/webp": { ext: "webp", maxBytes: 6 * 1024 * 1024 },
  "audio/webm": { ext: "webm", maxBytes: 4 * 1024 * 1024 },
  "audio/mp4": { ext: "m4a", maxBytes: 4 * 1024 * 1024 },
  "audio/ogg": { ext: "ogg", maxBytes: 4 * 1024 * 1024 },
  "audio/wav": { ext: "wav", maxBytes: 4 * 1024 * 1024 },
};

const CONTENT_TYPE: Record<string, string> = Object.fromEntries(
  Object.entries(MEDIA_TYPES).map(([type, { ext }]) => [ext, type]),
);

/** Only names we created ourselves can be read back: a UUID plus a known extension. */
const SAFE_NAME = /^[0-9a-f-]{36}\.(jpg|png|webp|webm|m4a|ogg|wav)$/;

export function baseType(mime: string): string {
  return mime.split(";")[0].trim().toLowerCase();
}

export async function saveMedia(file: Blob): Promise<{ url: string } | { error: string; status: number }> {
  const type = baseType(file.type || "");
  const rule = MEDIA_TYPES[type];
  if (!rule) return { error: `file type not allowed: ${type || "unknown"}`, status: 415 };
  if (file.size > rule.maxBytes) return { error: "file too large", status: 413 };
  fs.mkdirSync(MEDIA_DIR, { recursive: true });
  const name = `${randomUUID()}.${rule.ext}`;
  fs.writeFileSync(path.join(MEDIA_DIR, name), Buffer.from(await file.arrayBuffer()));
  return { url: `/api/media/${name}` };
}

export function readMedia(name: string): { data: Buffer; type: string } | null {
  if (!SAFE_NAME.test(name)) return null;
  const file = path.join(MEDIA_DIR, name);
  if (!fs.existsSync(file)) return null;
  return { data: fs.readFileSync(file), type: CONTENT_TYPE[name.split(".").pop()!] };
}

/** Accept only links that point at files we stored. */
export function isMediaUrl(url: unknown): url is string {
  return typeof url === "string" && /^\/api\/media\//.test(url) && SAFE_NAME.test(url.replace("/api/media/", ""));
}
