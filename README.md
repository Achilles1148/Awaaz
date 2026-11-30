# Awaaz: speak your problem, we handle the rest

**Track:** Public infrastructure and civic services · *India Runs on Voice* hackathon (Scaler × Wispr Flow)

Filing a civic complaint in India means finding the right portal, the right department and a long form, usually in English. Most people give up. Awaaz turns a spoken complaint, in any Indian language or a mix of languages, into a verified, structured complaint that is merged with neighbours' reports and routed to the right department.

## The one core flow

1. **Speak.** Tap the mic and talk naturally: *"Gali number 4 mein teen din se water supply band hai."*
2. **Understand.** Awaaz pulls out the problem, category, location, duration and urgency, and works out the department.
3. **Fill gaps by voice.** If something is missing, it asks one short question in your language: *"यह किस जगह की बात है?"*
4. **Read back and correct by voice.** *"तो, Gali 4, Shivaji Nagar में… क्या यह सही है?"* Say *"haan"*, or fix only the wrong part: *"nahi, Gali 6"*.
5. **Merge and count.** If neighbours reported the same problem within 500 m, your voice joins theirs: *"4 लोग पहले ही बता चुके हैं… अब 5 लोग।"*
6. **Registered.** You get a complaint number (read aloud), a reliability score with its breakdown, and a formal complaint ready for CPGRAMS. Your identity is never shown to officials or the public.

Also built: an **impact map** (circle size = people affected, "Me too" button, listen to a spoken summary), an **officer dashboard** ranked by people × reliability × urgency, and the **"Was it really fixed?"** check: when an officer marks an issue resolved, the citizen confirms, and *"kaam nahi hua"* reopens and escalates it.

## Run it (one command)

```bash
docker compose up --build
```

Open http://localhost:3000. **No API keys are needed.** Without keys Awaaz uses the browser's own speech recognition and voice plus rule-based understanding, and shows "key not set" for the AI services.

For better Indian-language quality, copy `.env.example` to `.env` and add any of:

| Key | What it adds |
|---|---|
| `SARVAM_API_KEY` | Sarvam AI speech-to-text (code-mixed, 22 Indian languages, auto language detection) and natural Indian voices |
| `GEMINI_API_KEY` | Gemini understands complaints in any language and writes questions and read-backs in the user's own language |

Then run `docker compose up --build` again.

### Without Docker

```bash
npm install
npm run dev
```

### Testing on a phone

Phones only allow the microphone on HTTPS pages. Run the app, then `ngrok http 3000`, and open the `https://…ngrok-free.app` link on your phone. Use Safari on iPhone or Chrome on Android.

## How it handles things going wrong

| Situation | What Awaaz does |
|---|---|
| Nothing heard / noise | Asks again; after two failures suggests moving the phone closer and offers typing |
| Missing details | Asks one question at a time, location first, at most 3 questions |
| Misheard words | The read-back is mandatory; any field can be corrected by voice without starting over |
| Mixed languages | Keeps the original words, replies in the same language |
| Off-topic or abusive | Politely redirects and does not file it |
| Speech service fails | Falls back to the browser's recogniser automatically |
| Microphone blocked or unsupported browser | Shows a text box so the person can still file |

## Finding the same problem (hybrid search)

Before filing, Awaaz looks for an open issue of the same category nearby (within 500 m, or the same named place) and ranks them with a hybrid score:

- **Keywords (BM25)** over each issue's summary, place and everything residents said. Words are also reduced to a spelling-free key, so "kachra", "कचरा" and "ಕಸ"-style spellings of places and problems still match across scripts.
- **Meaning:** Gemini embeddings when `GEMINI_API_KEY` is set; without a key, a built-in concept match on the specific problem type ("garbage vehicle not arrived" vs "garbage dump").
- **Combined** = 0.55 × keywords + 0.45 × meaning; below 0.3 nothing is offered. The citizen sees the score and decides: "हाँ, इसी में जोड़ो" or "नहीं, यह अलग है".

## Reliability score (0–100)

Clear location +15 · GPS matches the place +20 · others nearby reported it +5 each (max 20) · consistent answers +10 · enough detail +15 · phone OTP +20 (planned) · spam or abuse −40. A low score never blocks a complaint; it only asks for more proof.

## Tech

Next.js 16 (React 19, TypeScript, Tailwind) · Leaflet + OpenStreetMap (no key) · JSON-file storage in a Docker volume · optional Sarvam AI and Gemini APIs.

```
src/lib/understand.ts   rule-based + Gemini understanding of spoken complaints
src/lib/voice.ts        listening (browser or Sarvam) with silence detection, speaking back
src/lib/phrases.ts      replies in Hindi, Marathi, English; yes / no / correction detection
src/lib/store.ts        merging nearby reports, escalation, formal complaint
src/lib/search.ts       hybrid search for duplicates: BM25 + embeddings (Gemini) or problem-type concepts
src/lib/ingest.ts       validator + merger for complaints from outside sources
src/lib/sources/        source adapters (BBMP Sahaaya)
scripts/import-bbmp.mjs downloads real BBMP complaints into data-sources/
src/lib/score.ts        reliability score
src/components/         conversation screen, mic, score card, my complaints
src/app/map, officer    impact map and officer dashboard
```

## Real data: BBMP Sahaaya complaints, Bengaluru

**Demo data (default).** The app starts with illustrative Bengaluru problems, each with a full trail: residents speaking Hindi, Kannada, English and Tamil, "Me too"s, officer actions, a "kaam nahi hua" reopen and photos. The people are invented and every photo is a generated illustration marked "DEMO IMAGE" (`public/demo/`). "Reset demo data" on the Officer page restores it.

**Real data (optional).** Start with `AWAAZ_DATA=bbmp` to load real grievances that citizens filed with BBMP (Bengaluru's municipal corporation) through its helpline, the Namma Bengaluru app, WhatsApp, email, newspapers and social media, instead of the demo.

Pipeline: **source adapter → validator → merger**

1. **Source:** `npm run import:bbmp` downloads the public [BBMP citizen grievances dataset](https://github.com/Vonter/bbmp-citizen-grievances) (12 lakh+ grievances since 2020, also on [data.opencity.in](https://data.opencity.in/dataset/bbmp-grievances-data)) and keeps the newest 14 days in `data-sources/bbmp-sahaaya.json`. Add `-- --days 30` for a longer window.
2. **Validator** (`src/lib/ingest.ts`): keeps only open complaints (Registered, Reopened, In progress) with a known ward and a sane date; sets aside duplicates, closed or "not relevant" ones, disease case records and wards that cannot be placed, and counts each reason.
3. **Merger:** the same problem type in the same ward becomes one issue with a people count. Citizens' new voice reports are offered the matching issue ("This problem is already reported, add yours?") before a new one is created.

In real-data mode the Officer page shows exactly what was read, kept and set aside, and the reset button re-runs the pipeline while keeping everything citizens filed in Awaaz.

Limits, stated plainly: the public dataset currently ends on **21 August 2026**, so the map shows that fortnight; BBMP records only the ward, so circles sit at the ward centre; about a quarter of open complaints are in wards missing from the public ward maps and are not shown. Facebook and Reddit are not used: they do not allow this kind of collection, and BBMP's "Social Network" channel already brings social-media complaints into this data.

Ward locations: [datameet Municipal Spatial Data](https://github.com/datameet/Municipal_Spatial_Data) (CC BY-SA 2.5 IN).

Built hands-free with Wispr Flow during the hackathon.
