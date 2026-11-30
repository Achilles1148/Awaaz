# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

Mobile-first web app (installable as a home-screen web app). Citizens use it on phones; officers likely use it on desktop.

## Users

**Citizens (primary design target).** Low-literacy residents on cheap Android phones with patchy data. They speak Hindi, Marathi, Kannada or a mix, and may not read well in any script. They have a civic problem (water, electricity, roads, sanitation, ration and so on) and no realistic way to file it through the official portals, which expect the right department, a long form and usually English. Voice has to carry the whole job: anything that only works if you can read is a barrier.

**Officers (equal priority).** Municipal and department officials who receive merged, scored complaints, decide what to fix first, mark issues resolved and handle reopened ones. The officer dashboard is a first-class product, not a demo extra.

**Public / neighbours.** People who browse the impact map, add "Me too" to an existing issue and listen to spoken summaries.

## Product Purpose

Awaaz turns a spoken complaint, in any Indian language or a mix, into a verified, structured complaint. It merges the complaint with neighbours' reports and sends it to the right department. Success for a citizen: they file a real complaint without reading or typing, hear it read back correctly, and later confirm whether the issue was actually fixed. Success for an officer: a ranked, de-duplicated queue they can trust and act on.

## Positioning

Voice in, structured complaint out, with collective weight. Awaaz does not just transcribe. It extracts the problem, category, location, duration and urgency. It asks for missing details one short spoken question at a time, in the user's language, and requires a spoken read-back that can be corrected field by field. It merges nearby reports so "4 people already reported this, now 5." It closes the loop with a "Was it really fixed?" check, where the citizen can reopen and escalate a complaint by voice ("kaam nahi hua").

## Operating Context

- Core citizen flow: Speak → Understand → Fill gaps by voice (at most 3 questions, location first) → Spoken read-back and correction → Merge with reports within 500 m → Registered (complaint number read aloud, reliability score, formal complaint ready for CPGRAMS).
- Impact map: circle size = people affected, "Me too", spoken summary.
- Officer dashboard: ranked by people × reliability × urgency. Officers mark issues resolved; the citizen confirms or reopens.
- Phones allow the microphone only over HTTPS; phone testing goes through ngrok.
- Hackathon context: *India Runs on Voice* (Scaler × Wispr Flow), track "Public infrastructure and civic services". Built hands-free with Wispr Flow.

## Capabilities and Constraints

- Works with no API keys: browser speech recognition and TTS plus rule-based understanding. The UI shows "key not set" for the AI services when keys are missing.
- Optional Sarvam AI (code-mixed STT across 22 Indian languages, Indian voices) and Gemini (understanding and replies in the user's language).
- Hand-written replies exist for Hindi, Marathi and English. Other languages currently fall back to English or Hindi.
- Failure handling is part of the product: re-prompt on silence, suggest typing after two failures, fall back to the browser recogniser, show a text box if the mic is blocked, and politely refuse to file off-topic or abusive input.
- Reliability score 0–100 with a visible breakdown. A low score never blocks a complaint; it only asks for more proof. Phone OTP is planned, not built.
- Privacy: the citizen's identity is never shown to officials or the public.
- Storage is a JSON file (Docker volume). Stack: Next.js 16, React 19, Tailwind 4, Leaflet + OpenStreetMap.
- Terminology: "complaint", "issue" (merged complaints), "reliability score", "Me too", "kaam nahi hua" (reopen).

**Open decisions**
- ~~Demo city is moving from Pune to Bengaluru.~~ Done: the seeded demo data in `src/lib/store.ts` is now Bengaluru-based.
- Bengaluru implies Kannada speakers. Kannada currently falls back to English replies; whether to hand-write a Kannada phrase set is undecided.
- The Kannada on-screen labels in `src/lib/ui.ts` are hand-written and need review by a native speaker.

## Brand Commitments

- Name: **Awaaz** ("voice"). Tagline in use: "Speak your problem, we handle the rest."
- Awaaz is **not a government service**. It must never look like, or claim to be, an official government portal. Its only stated government link is producing a complaint "ready for CPGRAMS".
- It replies in the citizen's own language and register, including code-mixed speech; it keeps the user's original words.
- Public escalation drafts are posted from the Awaaz account **@AwaazIndia** (confirmed by the user as real or planned), never from a citizen's account.

## Evidence on Hand

- Working end-to-end implementation (citizen flow, impact map, officer dashboard, reopen flow).
- Demo data only, set in Bengaluru. There are no real users, complaints, partner cities or resolution outcomes. Never present demo counts as real impact, and never invent testimonials or government partnerships.

## Product Principles

1. **Voice carries the whole job.** Every step a citizen must complete works by speaking and listening. Text is a fallback, never a requirement.
2. **Never lose the person.** Correct one field without starting over, fall back gracefully, and don't block a complaint over a low score.
3. **Many voices outweigh one.** Merging and counting neighbours' reports is the core value, for citizens and officers alike.
4. **The loop isn't closed until the citizen says so.** "Resolved" means confirmed by the person who reported it.
5. **Protect the reporter.** Identity stays hidden from officials and the public.

## Accessibility & Inclusion

Design for low literacy and low-end Android on slow networks. Spoken output must accompany every key status (questions, read-back, complaint number, counts). Don't rely on reading alone, on English, or on fine motor precision. Interfaces in Devanagari and Latin script must both render well. No formal standard (WCAG/GIGW) has been committed to.
