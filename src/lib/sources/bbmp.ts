import type { Category } from "../types";

/** One grievance from the BBMP Sahaaya snapshot (see scripts/import-bbmp.mjs). */
export interface BbmpRow {
  id: string;
  category: string;
  subCategory: string;
  date: string;
  ward: string;
  channel: string;
  status: string;
}

export interface BbmpSnapshot {
  source: { id: string; name: string; description: string; url: string; license: string };
  importedAt: string;
  window: { from: string; to: string; days: number };
  datasetRows: number;
  skippedFutureDated?: number;
  columns: string[];
  rows: string[][];
}

export const BBMP_SOURCE = { id: "bbmp-sahaaya", name: "BBMP Sahaaya" } as const;

export function rowsOf(snapshot: BbmpSnapshot): BbmpRow[] {
  return snapshot.rows.map(([id, category, subCategory, date, ward, channel, status]) => ({
    id: (id ?? "").trim(),
    category: (category ?? "").trim(),
    subCategory: (subCategory ?? "").trim(),
    date: (date ?? "").trim(),
    ward: (ward ?? "").trim(),
    channel: (channel ?? "").trim(),
    status: (status ?? "").trim(),
  }));
}

/** BBMP's departments, mapped onto Awaaz's categories. */
export function mapCategory(row: BbmpRow): Category {
  const c = row.category.toLowerCase();
  const sub = row.subCategory.toLowerCase();
  if (sub.includes("drain") || c.includes("storm") || c.includes("sanitation") || c.includes("solid waste") || c.includes("plastic")) return "sanitation";
  if (c.includes("electrical")) return "electricity";
  if (c.includes("road")) return "roads";
  if (c.includes("health")) return "health";
  if (c.includes("water")) return "water";
  return "other";
}

/** Channel names as BBMP records them, made readable. "-Select-" means the operator left it blank. */
export function channelName(raw: string): string {
  const c = raw.trim();
  if (!c || c === "-Select-") return "Not recorded";
  const known: Record<string, string> = {
    "Nammabengaluru App": "Namma Bengaluru app",
    "Sahaaya Helpline": "Sahaaya helpline (1533)",
    "BSWML Control Room": "Waste control room",
    Whatsapp: "WhatsApp",
    "Social Network": "Social media",
    "CC EMail": "Email",
    "LMS&PMS": "BBMP field system",
  };
  return known[c] ?? c;
}

/** "Street Light Not Working" → "Street light not working". */
export function tidySubCategory(sub: string): string {
  const s = sub.replace(/\s+/g, " ").replace(/[.\s]+$/, "").trim();
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}
