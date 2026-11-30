#!/usr/bin/env node
/**
 * Source adapter: BBMP Sahaaya citizen grievances (real, public data).
 *
 * Downloads the public dataset of grievances filed with BBMP (Bengaluru's municipal
 * corporation) through its helpline, the Namma Bengaluru app, WhatsApp and other
 * channels, keeps the most recent window, and writes a small snapshot that Awaaz's
 * validator and merger load (src/lib/ingest.ts).
 *
 * Dataset: https://github.com/Vonter/bbmp-citizen-grievances (also on data.opencity.in)
 *
 * Usage:
 *   npm run import:bbmp                 # download and keep the last 14 days of the data
 *   npm run import:bbmp -- --days 30
 *   npm run import:bbmp -- --file ./citizen-grievances.csv.gz   # use a file you downloaded
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { Readable } from "node:stream";

const SOURCE_URL = "https://github.com/Vonter/bbmp-citizen-grievances/raw/refs/heads/main/data/citizen-grievances.csv.gz";
const OUT = path.join(process.cwd(), "data-sources", "bbmp-sahaaya.json");

const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
};
const DAYS = Number(arg("days", 14));
const FILE = arg("file", null);

/** A small streaming CSV parser: handles quoted fields, escaped quotes and line breaks inside quotes. */
async function* parseCsv(stream) {
  let field = "";
  let row = [];
  let inQuotes = false;
  let pendingQuote = false;
  for await (const chunk of stream) {
    const text = chunk.toString("utf8");
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (inQuotes) {
        if (pendingQuote) {
          pendingQuote = false;
          if (c === '"') {
            field += '"';
            continue;
          }
          inQuotes = false;
        } else if (c === '"') {
          pendingQuote = true;
          continue;
        } else {
          field += c;
          continue;
        }
      }
      if (c === '"' && field === "") inQuotes = true;
      else if (c === ",") {
        row.push(field);
        field = "";
      } else if (c === "\n") {
        row.push(field.replace(/\r$/, ""));
        yield row;
        row = [];
        field = "";
      } else field += c;
    }
  }
  if (pendingQuote) inQuotes = false;
  if (field || row.length) {
    row.push(field);
    yield row;
  }
}

async function openSource() {
  if (FILE) {
    console.log(`Reading ${FILE}`);
    return fs.createReadStream(FILE).pipe(zlib.createGunzip());
  }
  console.log(`Downloading ${SOURCE_URL}`);
  const res = await fetch(SOURCE_URL);
  if (!res.ok || !res.body) throw new Error(`Download failed: HTTP ${res.status}`);
  return Readable.fromWeb(res.body).pipe(zlib.createGunzip());
}

async function main() {
  const stream = await openSource();
  let header = null;
  let total = 0;
  let latest = "";
  let futureDated = 0;
  const recent = [];
  // Some rows carry mistyped dates (for example in 2048); never let those define "latest".
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  // Keep a generous slice in memory, then cut to the window once we know the latest date.
  const keepAfter = new Date(Date.now() - 400 * 86400000).toISOString().slice(0, 10);

  for await (const row of parseCsv(stream)) {
    if (!header) {
      header = Object.fromEntries(row.map((h, i) => [h.trim(), i]));
      for (const need of ["Complaint ID", "Category", "Sub Category", "Grievance Date", "Ward Name", "Grievance Mode", "Grievance Status"]) {
        if (!(need in header)) throw new Error(`Column missing in dataset: ${need}`);
      }
      continue;
    }
    total++;
    const date = (row[header["Grievance Date"]] || "").trim();
    if (date.slice(0, 10) > tomorrow) {
      futureDated++;
      continue;
    }
    if (date > latest) latest = date;
    if (date.slice(0, 10) < keepAfter) continue;
    recent.push([
      row[header["Complaint ID"]],
      row[header["Category"]],
      row[header["Sub Category"]],
      date,
      row[header["Ward Name"]],
      (row[header["Grievance Mode"]] || "").trim(),
      row[header["Grievance Status"]],
    ]);
    if (total % 200000 === 0) console.log(`  read ${total.toLocaleString("en-IN")} rows…`);
  }

  const windowEnd = latest.slice(0, 10);
  const windowStart = new Date(new Date(windowEnd).getTime() - (DAYS - 1) * 86400000).toISOString().slice(0, 10);
  const rows = recent.filter((r) => r[3].slice(0, 10) >= windowStart);

  const snapshot = {
    source: {
      id: "bbmp-sahaaya",
      name: "BBMP Sahaaya",
      description: "Grievances filed with BBMP through its helpline, Namma Bengaluru app, WhatsApp and other channels",
      url: "https://github.com/Vonter/bbmp-citizen-grievances",
      license: "Public data published by BBMP; compiled by Vivek Matthew (also on data.opencity.in)",
    },
    importedAt: new Date().toISOString(),
    window: { from: windowStart, to: windowEnd, days: DAYS },
    datasetRows: total,
    skippedFutureDated: futureDated,
    columns: ["id", "category", "subCategory", "date", "ward", "channel", "status"],
    rows,
  };
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(snapshot));
  console.log(
    `Done. ${total.toLocaleString("en-IN")} grievances in the dataset; latest is ${windowEnd}.\n` +
      `Skipped ${futureDated} rows with impossible future dates.\n` +
      `Kept ${rows.length.toLocaleString("en-IN")} from ${windowStart} to ${windowEnd} in ${path.relative(process.cwd(), OUT)}.\n` +
      `Restart Awaaz, or press "Reload real data" on the Officer page, to validate and merge them.`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
