#!/usr/bin/env node
/**
 * Downloads real, freely licensed photos from Wikimedia Commons for the demo trails,
 * and records author + licence for each in public/demo/credits.json (shown under the photos).
 *
 * Usage: npm run fetch:photos
 * Re-run is safe; it overwrites public/demo/*.jpg. Only CC BY, CC BY-SA, CC0 and public-domain files are used.
 */
import fs from "node:fs";
import path from "node:path";

const OUT = path.join(process.cwd(), "public", "demo");
const UA = "AwaazHackathonDemo/1.0 (voice grievance prototype; contact via GitHub)";
const API = "https://commons.wikimedia.org/w/api.php";

/** Each demo photo with search queries, best first. */
const PHOTOS = [
  { name: "garbage-1", queries: ["garbage dump roadside Bangalore", "garbage pile street Bengaluru", "garbage dump street India"] },
  { name: "garbage-2", queries: ["garbage on footpath India", "garbage heap road India", "waste dump street India"] },
  { name: "garbage-cleared", queries: ["garbage burning roadside India", "open garbage India road", "plastic waste street India"] },
  { name: "pothole-1", queries: ["pothole road Bangalore", "pothole road Bengaluru", "pothole road India"] },
  { name: "pothole-2", queries: ["pothole water rain road India", "waterlogged pothole India", "damaged road India monsoon"] },
  { name: "streetlight-1", queries: ["street light night Bangalore road", "street lamp night road India", "dark street night India"] },
  { name: "water-1", queries: ["water pots queue India", "empty water pots India", "water tanker India residents"] },
  { name: "drain-1", queries: ["open drain garbage Bangalore", "clogged drain India street", "open drain India street"] },
  { name: "leak-1", queries: ["water pipe leak road India", "burst water pipeline India", "water leakage pipeline road"] },
  { name: "transformer-1", queries: ["electrical transformer pole Bangalore", "transformer street India", "distribution transformer India"] },
  { name: "ration-1", queries: ["ration shop India", "fair price shop India", "public distribution system shop India"] },
  { name: "phc-1", queries: ["primary health centre Karnataka", "primary health centre India", "government hospital India building"] },
];

const FREE = /^(cc0|cc[- ]by(-sa)?[- ]?\d|public domain|pd)/i;

function stripHtml(s = "") {
  return s.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
}

async function search(query) {
  const url = new URL(API);
  Object.entries({
    action: "query",
    format: "json",
    generator: "search",
    gsrnamespace: "6",
    gsrsearch: `${query} filetype:bitmap`,
    gsrlimit: "15",
    prop: "imageinfo",
    iiprop: "url|extmetadata|mime|size",
    iiurlwidth: "1280",
  }).forEach(([k, v]) => url.searchParams.set(k, v));
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`Commons search failed: HTTP ${res.status}`);
  const data = await res.json();
  const pages = Object.values(data?.query?.pages ?? {}).sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
  return pages
    .map((p) => ({ title: p.title, info: p.imageinfo?.[0] }))
    .filter(({ info }) => info && info.mime === "image/jpeg" && info.width >= 800 && info.width >= info.height)
    .map(({ title, info }) => {
      const m = info.extmetadata ?? {};
      return {
        title,
        thumb: info.thumburl,
        page: info.descriptionurl,
        license: stripHtml(m.LicenseShortName?.value),
        author: stripHtml(m.Artist?.value) || "Unknown author",
      };
    })
    .filter((c) => FREE.test(c.license));
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const credits = {};
  const used = new Set();
  for (const photo of PHOTOS) {
    let chosen = null;
    for (const q of photo.queries) {
      try {
        const found = (await search(q)).find((c) => !used.has(c.title));
        if (found) {
          chosen = { ...found, query: q };
          break;
        }
      } catch (err) {
        console.warn(`  search "${q}" failed: ${err.message}`);
      }
    }
    if (!chosen) {
      console.warn(`✗ ${photo.name}: no freely licensed photo found; keeping the existing image`);
      continue;
    }
    const img = await fetch(chosen.thumb, { headers: { "User-Agent": UA } });
    if (!img.ok) {
      console.warn(`✗ ${photo.name}: download failed (HTTP ${img.status})`);
      continue;
    }
    fs.writeFileSync(path.join(OUT, `${photo.name}.jpg`), Buffer.from(await img.arrayBuffer()));
    used.add(chosen.title);
    credits[`/demo/${photo.name}.jpg`] = {
      author: chosen.author.slice(0, 80),
      license: chosen.license,
      source: chosen.page,
      title: chosen.title.replace(/^File:/, ""),
    };
    console.log(`✓ ${photo.name}: ${chosen.title} (${chosen.license}, ${chosen.author.slice(0, 40)})`);
    await new Promise((r) => setTimeout(r, 300)); // be gentle with Wikimedia
  }
  fs.writeFileSync(path.join(OUT, "credits.json"), JSON.stringify(credits, null, 2));
  console.log(`\nSaved ${Object.keys(credits).length} photos and credits to public/demo/. Restart the app to see them.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
