---
name: Awaaz
description: Voice-first civic complaints, drawn as one kolam line that closes only when the citizen confirms the fix.
colors:
  oxide: "#7a2a1d"
  oxide-deep: "#5c1e14"
  oxide-soft: "#a65a4b"
  rice: "#f6f1e7"
  lime: "#f4f0e8"
  lime-sunk: "#e9e2d4"
  paper: "#fffdf8"
  rule: "#d9cfbd"
  ink: "#2a1a14"
  ink-soft: "#5a4136"
  ink-faint: "#7d6558"
  turmeric: "#e9a21a"
  turmeric-soft: "#f7e2b0"
  turmeric-ink: "#7a5000"
  indigo: "#22306e"
  indigo-soft: "#dfe3f2"
  leaf: "#2f7a4b"
  leaf-soft: "#dcecdf"
  kumkum: "#b42f1c"
  kumkum-soft: "#f6dcd6"
typography:
  display:
    fontFamily: "Anek Latin, Anek Devanagari, Anek Kannada, system-ui, sans-serif"
    fontSize: "56px"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "-0.01em"
    fontFeature: "tnum"
    fontVariation: "'wdth' 78"
  numeral-40:
    fontFamily: "Anek Latin, Anek Devanagari, Anek Kannada, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.01em"
    fontFeature: "tnum"
    fontVariation: "'wdth' 78"
  numeral-34:
    fontFamily: "Anek Latin, Anek Devanagari, Anek Kannada, system-ui, sans-serif"
    fontSize: "34px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.01em"
    fontFeature: "tnum"
    fontVariation: "'wdth' 78"
  numeral-30:
    fontFamily: "Anek Latin, Anek Devanagari, Anek Kannada, system-ui, sans-serif"
    fontSize: "30px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.01em"
    fontFeature: "tnum"
    fontVariation: "'wdth' 78"
  numeral-26:
    fontFamily: "Anek Latin, Anek Devanagari, Anek Kannada, system-ui, sans-serif"
    fontSize: "26px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.01em"
    fontFeature: "tnum"
    fontVariation: "'wdth' 78"
  numeral-24:
    fontFamily: "Anek Latin, Anek Devanagari, Anek Kannada, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.01em"
    fontFeature: "tnum"
    fontVariation: "'wdth' 78"
  headline:
    fontFamily: "Anek Latin, Anek Devanagari, Anek Kannada, system-ui, sans-serif"
    fontSize: "38px"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.025em"
  page-title:
    fontFamily: "Anek Latin, Anek Devanagari, Anek Kannada, system-ui, sans-serif"
    fontSize: "30px"
    fontWeight: 800
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Anek Latin, Anek Devanagari, Anek Kannada, system-ui, sans-serif"
    fontSize: "26px"
    fontWeight: 800
    lineHeight: 1.25
  title-sm:
    fontFamily: "Anek Latin, Anek Devanagari, Anek Kannada, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 800
    lineHeight: 1.25
  lead:
    fontFamily: "Anek Latin, Anek Devanagari, Anek Kannada, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.4
  button:
    fontFamily: "Anek Latin, Anek Devanagari, Anek Kannada, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1.25
  body:
    fontFamily: "Anek Latin, Anek Devanagari, Anek Kannada, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.375
  body-sm:
    fontFamily: "Anek Latin, Anek Devanagari, Anek Kannada, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.375
  body-xs:
    fontFamily: "Anek Latin, Anek Devanagari, Anek Kannada, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  caption:
    fontFamily: "Anek Latin, Anek Devanagari, Anek Kannada, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.43
  label:
    fontFamily: "Anek Latin, Anek Devanagari, Anek Kannada, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.25
  label-sm:
    fontFamily: "Anek Latin, Anek Devanagari, Anek Kannada, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1.25
  micro:
    fontFamily: "Anek Latin, Anek Devanagari, Anek Kannada, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 600
    lineHeight: 1.25
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
  xl: "12px"
  full: "9999px"
spacing:
  gutter: "16px"
  row: "14px"
  section: "20px"
  header: "56px"
components:
  button-primary:
    backgroundColor: "{colors.oxide}"
    textColor: "{colors.rice}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    height: "56px"
  button-primary-hover:
    backgroundColor: "{colors.oxide-deep}"
  button-outline:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.oxide}"
    rounded: "{rounded.lg}"
    height: "56px"
  button-voice:
    backgroundColor: "{colors.turmeric}"
    textColor: "{colors.indigo}"
    rounded: "{rounded.full}"
    size: "176px"
  button-voice-listening:
    backgroundColor: "{colors.kumkum}"
    textColor: "{colors.rice}"
  button-voice-speaking:
    backgroundColor: "{colors.indigo}"
    textColor: "{colors.rice}"
  button-listen:
    textColor: "{colors.indigo}"
    rounded: "{rounded.lg}"
    height: "48px"
  button-confirm-fixed:
    backgroundColor: "{colors.leaf}"
    textColor: "{colors.rice}"
    rounded: "{rounded.md}"
    height: "48px"
  button-reopen:
    backgroundColor: "{colors.kumkum}"
    textColor: "{colors.rice}"
    rounded: "{rounded.md}"
    height: "48px"
  badge-open:
    backgroundColor: "{colors.kumkum-soft}"
    textColor: "{colors.kumkum}"
    rounded: "{rounded.full}"
    padding: "4px 10px"
  badge-escalated:
    backgroundColor: "{colors.turmeric-soft}"
    textColor: "{colors.turmeric-ink}"
    rounded: "{rounded.full}"
    padding: "4px 10px"
  badge-awaiting:
    backgroundColor: "{colors.indigo-soft}"
    textColor: "{colors.indigo}"
    rounded: "{rounded.full}"
    padding: "4px 10px"
  badge-fixed:
    backgroundColor: "{colors.leaf-soft}"
    textColor: "{colors.leaf}"
    rounded: "{rounded.full}"
    padding: "4px 10px"
  input-text:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "12px"
  nav-header:
    backgroundColor: "{colors.oxide}"
    textColor: "{colors.rice}"
    height: "56px"
  card-confirm:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.xl}"
    padding: "16px"
---

# Design System: Awaaz

## Overview

**Creative North Star: "The Kolam Line"**

Every complaint is one unbroken kolam line looping through five dots: Speak, Check, Registered, Department, Fixed. The line draws forward as the complaint travels and closes into a loop only when the citizen says it is really fixed. The same figure, at different sizes, is the journey band on the home screen, the status column in the officer queue, the people-dot row and the brand mark. The world is a red-oxide floor field with rice-white line work, laid over a limewash ground, with four flat pigments (turmeric, indigo, leaf, kumkum) that each carry one meaning.

The system is built for a low-literacy citizen on a cheap phone, so state is carried by colour, drawn icon, number and spoken line together, never by reading alone. Hierarchy comes from scale contrast: the complaint number and the people count are set huge in condensed numerals, and almost everything else stays small and quiet. Every surface is flat. Regions are flat fields of colour separated by hairline rules or a 2px oxide edge; nothing floats on a shadow and nothing is glass or gradient.

The category default it rejects is the grey civic screen with a blue stepper and white cards, and it must never read as a government portal.

**Key Characteristics:**
- Red-oxide header and journey band; limewash ground; paper for content containers.
- One drawn line (the kolam) as the signature, reused at every scale.
- Colour is semantic: each pigment means one family of states.
- Condensed, extra-bold display numerals for the numbers that matter.
- Bilingual labels: the citizen's language first, English beneath or beside.
- Authored 24px stroke icons, never emoji.

## Colors

Earth and pigment: a red-oxide floor, limewash and rice-white, and four flat ritual colours, each with a soft tint for fills and badges.

### Primary
- **Red Oxide** (oxide): the shell. The sticky header, the journey band, the 2px edges of primary containers and the docked bars, primary buttons (send, "haan, sahi hai", "mark resolved", "see on map"), the kolam line on light ground, people dots and category icons. It is the action colour for registering and confirming.
- **Deep Oxide** (oxide-deep): hover for every oxide fill and the inactive nav hover.
- **Soft Oxide** (oxide-soft): the alternating segment in the reliability bar and the scrollbar thumb.

### Secondary
- **Turmeric** (turmeric): the mic, the primary voice action, and the other ways a person adds their voice ("Me too", the turmeric "you" dot in the people row). The kolam line on the dark oxide band. It is also the escalated status, the focus ring and the text selection.
- **Turmeric Tint / Turmeric Ink** (turmeric-soft, turmeric-ink): escalated badges, the demo-data tag and gentle notices (low score, browser cannot listen). Turmeric Ink is the legible text colour on turmeric tint; never set text in raw turmeric on light ground.

### Tertiary
- **Indigo** (indigo): Awaaz's own voice. Its chat bubbles, the mic while thinking or speaking, the mic glyph and label, "Listen" and "Hear the number" buttons, and the awaiting-confirmation state ("Was it really fixed?" panel and badge).
- **Leaf** (leaf, leaf-soft): verified fixed, confirmed by the citizen. The closed kolam loop, the "haan, ho gaya" button, the fixed badge and count.
- **Kumkum** (kumkum, kumkum-soft): open, urgent and recording. The open badge, urgency dots, the mic while listening, the "kaam nahi hua" reopen button, pending time past the escalation tick and negative score points.

### Neutral
- **Limewash** (lime): the page ground, and the docked mic bar; also inset quote and formal-complaint blocks.
- **Sunk Limewash** (lime-sunk): empty urgency dots, empty score track, the docked "My complaints" bar, the map canvas behind tiles.
- **Paper** (paper): content containers (confirm card, registered card, map detail panel), user chat bubbles and text inputs.
- **Rice** (rice): text and line work on oxide and indigo fields.
- **Rule** (rule): every 1px hairline divider and neutral border.
- **Ink / Soft Ink / Faint Ink** (ink, ink-soft, ink-faint): primary text, secondary text, and labels, ghost kolam dots and English sub-lines.

### Named Rules
**The Earned Green Rule.** Leaf means the citizen has confirmed the fix. It does not mean "good", "safe" or "high score". If the citizen has not said "haan, ho gaya", nothing on the screen is leaf.

**The One Meaning Per Pigment Rule.** Oxide registers and confirms; turmeric is your voice (and escalation); indigo is Awaaz's voice (and waiting on you); kumkum is open, urgent, recording. A new use of a pigment must fit its existing meaning.

**The Flat Field Rule.** Colour is applied as flat fields and solid strokes. No gradients, no glass, no translucent overlays as surfaces.

## Typography

**Display Font:** Anek (Ek Type), Latin and Devanagari cuts with the width axis
**Body Font:** Anek, same family; Anek Kannada for Kannada script (no width axis)
**Label Font:** Anek

**Character:** One family across three scripts, so Devanagari, Kannada and Latin sit at the same weight and colour on one line. Extra-bold condensed numerals give the complaint number the weight of a stamp; the rest is plain and sturdy.

### Hierarchy
Every text size in the build is one of these steps; nothing sits between them.

- **Display numerals** (800, condensed to 78% width, tabular, 0.95 to 1 line-height): numbers only. 56px (display) for the complaint number on the registered card and the people count in the map panel; 40px for the people count beside the people dots and the officer totals; 34px for the reliability score; 30px for complaint codes in "My complaints"; 26px for the docked people count, queue rank and queue people count; 24px for counts in the map list.
- **Headline** (800, 38px, 1.05, tight tracking): the spoken prompt on the home screen.
- **Page title** (800, 30px, tight tracking): the map and officer page titles.
- **Title** (800, 26px): the "Is this right?" card. **Title small** (800, 22px): the map detail title and the nav wordmark.
- **Lead** (700, 20px): the full-size mic label and the map panel stat values.
- **Button** (700, 18px): the 56px confirm buttons and the oxide header bar of the registered card.
- **Body** (400 to 600, 17px, about 1.375): chat bubbles, field values, inputs, the send button, the "see on map" bar and the compact mic label.
- **Body small** (600 to 700, 16px): list item titles, 48px buttons (Listen, Me too, the verdict pair) and the "Was it really fixed?" question. **Body extra-small** (15px): supporting copy, the language pill, the type-instead link, the full-size mic sub-line and the score label.
- **Caption** (14px): meta lines (location, department), example and "or say" hints, and the English sub-line under body text.
- **Label** (600, 13px): field labels, stat captions, the compact mic sub-line and the English sub-line under a 15 to 17px label. **Label small** (600 to 700, 12px): status badges, the demo tag, column heads, the step English sub-line and the "people" caption under a numeral.
- **Micro** (500 to 700, 11px): the smallest captions only: the English nav word on phones, the status line under the officer kolam, and "people" under map list counts.

Labels at every size are sentence case, never uppercase and never letter-spaced.

### Named Rules
**The Scale Contrast Rule.** The numbers a citizen must hold on to (their complaint code, how many people are with them) are huge; everything around them is small. Do not add mid-sized headings to bridge the gap.

**The Bilingual Label Rule.** A visible label pairs the local language (first, heavier) with English (after a middle dot, or beneath, lighter and fainter). When the UI language is English, the English line is dropped, not duplicated.

## Layout

Mobile-first. The citizen flow is a single centred column (max 512px) with a 16px side gutter; map and officer views widen to 1152px. A 56px sticky oxide header carries the bilingual brand, the three-item nav and, on the home route, flows straight into the oxide journey band with the language pill and the kolam. On the home screen the prompt, the mic (152px on phones, 176px from 640px up) and the example line sit centred on limewash; "My complaints" docks to the bottom of the viewport behind a 2px oxide top edge until it is scrolled into its list. Once a conversation starts, the mic moves into a docked bottom bar in its 76px compact form, padded for the safe-area inset.

The map is a two-column grid from 1024px (map plus a 400px detail column, the map sticky); below that, the map stacks above its list at about half the viewport height. The officer queue is an eight-column grid from 768px and collapses to rank plus a stacked row on phones. Rhythm is set by 14px row padding inside hairline-divided lists and 16px container padding; sections separate with a rule and 16 to 20px of space.

## Elevation & Depth

Flat. Depth comes from field colour (oxide over limewash, paper over limewash) and edges (1px rule hairlines, 2px oxide for primary containers and docked bars), never from shadow. The one shadow in the build belongs to the Leaflet map tooltip (`0 2px 8px rgb(42 26 20 / 0.15)`), a third-party overlay, not a pattern to reuse. The street map tiles are desaturated and warmed (`saturate(0.3) sepia(0.12) contrast(0.92) brightness(1.04)`) so the status circles carry the colour.

### Named Rules
**The Hairline Rule.** Separate with a 1px rule or a 2px oxide edge. If a surface needs to stand out, change its field colour, not its elevation.

## Shapes

Gentle corners on a flat world: 6px on compact buttons, 8px on primary buttons and inputs, 12px on cards, the map frame and chat bubbles (with a 4px corner on the speaker's side as the tail). Status badges, the language pill, the mic and every dot are full circles. The kolam itself is the recurring geometry: round-capped strokes, dots on a row, a ghost of the whole path drawn faint and dashed so the way ahead is always visible.

## Components

### Buttons
Large, solid and bilingual; a press target is at least 48px tall.
- **Shape:** 8px corners for 56px and 48px buttons; 6px for compact officer and confirmation buttons.
- **Primary:** oxide fill, rice text, 17 to 18px bold, often with a leading stroke icon. Hover deepens to deep oxide.
- **Outline:** 2px oxide border, oxide text on paper; hover is a 5% oxide wash. Used for "nahi, badlo" beside the primary.
- **Listen:** 2px indigo border, indigo text, speaker icon; hover fills indigo tint. Anything that makes Awaaz speak is indigo.
- **Verdict pair:** leaf "haan, ho gaya" and kumkum "kaam nahi hua", side by side, equal width, rice text; hover brightens 10%.
- **Me too:** turmeric fill with indigo text and the hand icon.
- **Focus:** a 3px turmeric outline at 2px offset on every focusable element.

### Mic (signature control)
A 176px circle (152px below 640px wide so the docked "My complaints" strip clears the type-instead link; 76px compact) with a 3px ring that swells with the microphone level. Turmeric with an indigo mic glyph at rest, breathing gently (scale 1.06 over 2.4s); kumkum with rice glyph while listening; indigo while thinking (a spinner) or speaking (speaker glyph). The fill change eases over 300ms. Its bold indigo label and soft English sub-line sit below (or beside, when compact) and are announced politely.

### Chips and Badges
- **Status badge:** full-round, 12px bold, tint field with full-strength text: kumkum tint for open, turmeric tint with turmeric ink for escalated, indigo tint for awaiting confirmation, leaf tint for verified fixed.
- **Demo tag:** 4px corners, turmeric tint, turmeric ink, 12px bold.
- **Language pill:** full-round, 1.5px rice outline on oxide, globe and chevron icons; the border turns turmeric on focus.

### Cards / Containers
- **Corner Style:** 12px.
- **Background:** paper on limewash.
- **Shadow Strategy:** none (see Elevation & Depth).
- **Border:** 2px oxide for the card that asks for a decision ("Is this right?"); 1px rule for result and detail cards. The registered card opens with an oxide header bar and closes with an oxide "see on map" bar.
- **Internal Padding:** 16px; sections inside are divided by rule hairlines with 16 to 20px of space.

### Inputs / Fields
- **Style:** paper field, 2px rule border, 8px corners, 17px text, faint-ink placeholder.
- **Focus:** the border turns oxide; no glow.

### Navigation
Sticky 56px oxide header with the kolam mark and "आवाज़ Awaaz" in 22px extra-bold. Three items, each a local word over an English word (बोलें Report, नक्शा Map, अधिकारी Officer); the icon appears from 640px. Active is a rice field with oxide text; inactive is rice at 85% and fills deep oxide on hover. The browser chrome is themed oxide to match.

### Journey Kolam (signature)
Five dots on a row and one round-capped line woven through them as a sine-like pass. The outward pass draws to the current step (1.1s, expo ease-out) with a ring around the current dot; the return pass and end caps draw only when the citizen confirms the fix (1.6s, 0.15s delay), and the whole line turns leaf. The full path is always drawn faint and dashed underneath. On the oxide band the line is turmeric and the dots rice; on light ground the line and dots are oxide. Five bilingual step labels sit below on the home band. Sizes: 60px tall on the home band, 34px in lists and the map panel, 22px in the officer column. Reduced motion shows the finished line with no draw.

### People Dots
One 9px oxide dot per person affected, wrapping, capped at 30 with a "+N" count; the newest voice (yours) is a turmeric dot with a soft turmeric ring. Always paired with a display numeral.

### Icons
One authored family on a 24px grid: 2px round-capped, round-joined strokes in currentColor (2.2 to 2.6px for check and cross inside buttons). Covers actions (mic, speaker, keyboard, check, cross, refresh, arrow, chevron) and the eight complaint categories.

## Do's and Don'ts

### Do:
- **Do** keep leaf for citizen-verified fixed only: the closed loop, the fixed badge and count, and the "haan, ho gaya" button.
- **Do** use oxide for the actions that register and confirm, with deep oxide on hover.
- **Do** make turmeric the mic and the voice-adding actions, and the escalated state; set text on turmeric tint in turmeric ink.
- **Do** use indigo whenever Awaaz speaks or is waiting on the citizen.
- **Do** use kumkum for open, urgent, recording and reopen.
- **Do** set the complaint number and people count as condensed extra-bold tabular numerals, much larger than anything around them.
- **Do** pair every visible label with English: local language first and heavier, English after a middle dot or on the line below in faint ink.
- **Do** show progress with the journey kolam, at whatever size the surface needs, and close it only on the citizen's confirmation.
- **Do** separate regions with flat fields, 1px rule hairlines and 2px oxide edges.
- **Do** draw icons from the 24px stroke family and give every state an icon or colour as well as words.

### Don't:
- **Don't** use leaf for "good", "safe", "high score" or "officer marked resolved".
- **Don't** use gradients, glass, blur or shadow as depth.
- **Don't** use emoji as icons, or mix in a second icon set.
- **Don't** introduce a grey ground, a blue stepper or white floating cards; the category default and the government-portal look are what this world refuses.
- **Don't** uppercase or letter-space labels; they stay in sentence case at 11 to 13px.
- **Don't** set body or label text in raw turmeric on a light ground.
