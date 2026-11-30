---
version: 1
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: ["src/app/map/page.tsx","src/app/officer/page.tsx"]
---

# Awaaz app surfaces: citizen flow, impact map, officer dashboard

Mode: Operate (all three routes: `/`, `/map`, `/officer`).

Audience and job: a low-literacy citizen on a cheap Android phone files a civic complaint by voice and later confirms whether it was fixed. Neighbours add "Me too" on the map. An officer works through a ranked queue. Hackathon judges must follow the whole story (speak → merged → officer → "was it fixed?") within about 2 minutes.

Constraints: voice carries every step. Every state is readable without reading (colour, icon, number, spoken line). The interface is bilingual (Devanagari + Latin; Kannada must render). It must never look like a government portal. Demo data is set in Bengaluru and is labelled demo.

Memorable moment: the kolam line closes into a loop only when the citizen says "haan, ho gaya".

## Direction contract

THESIS: Every complaint is one unbroken kolam line that loops through five dots (Speak, Check, Registered, Department, Fixed) and closes only when the citizen confirms the fix. The design refuses the category default: a grey screen, a blue stepper and white cards.

OWN-WORLD: The shell is a red-oxide floor field (#7A2A1D) with rice-white line work. The ground is limewash. Flat turmeric marks the one primary action (the mic). Indigo is Awaaz's own voice. Leaf green means fixed, and kumkum red means open and urgent. There are no gradients, glass or shadows-as-depth; regions are flat fields and hairline rules. Type is Anek (Ek Type) in Latin, Devanagari and Kannada, used on a scale-contrast hierarchy: the complaint number and the people count are huge, and everything else stays small.

STORY: The citizen sees the five-dot path before speaking, speaks, and hears and sees the read-back with a "haan / nahi" choice. They get a huge complaint number and see their dot join the neighbours' dots. Later they confirm the fix and the loop closes. The officer sees a dense ranked queue in which pending time is drawn as line length.

FIRST VIEWPORT: (Phone, `/`.) The red-oxide header holds the brand, nav and language pill, then the 5-dot kolam with the line drawn to the current step and bilingual step labels. On limewash below: the spoken prompt in large Devanagari, a 176px turmeric mic with an indigo glyph, and "Tap and speak". "My complaints" docks at the bottom with the code at display size and a people-dot row.

FORM: Kolam Line, position 5 of my ordered list (rolled). seed:f78b9cc187d304b8. Signature move: the journey kolam (a dot per step, a line drawn to progress, closed on confirmation), reused as the people-dot row and the officer status column.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Unresolved

- Kannada phrase set for spoken replies (they currently fall back to English).
