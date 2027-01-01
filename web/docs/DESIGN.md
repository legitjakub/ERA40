# DESIGN.md — ERA40 / Erasmus v Česku

> Binding art direction and motion spec. Where this document conflicts with older research docs, this document wins.

## 1. Concept

**Working title:** *Erasmus v Česku — příběhy, které překračují hranice*
**Context line:** *40 let evropského programu. Česko je u toho od roku 1998.*

**Idea:** a documentary journey, not a tech demo. The site should feel like a contemporary European cultural institution's digital exhibition: confident typography, real photography, restrained colour and precise motion.

**Signature motif — Trasa (The Route).** A single line, like a train line on a European rail map, runs through the whole site and changes role in each chapter:

| Section | What the line becomes |
|---|---|
| Hero | Draws across the video's lower edge, like a departure board ticker |
| Prolog | Underlines the key sentence and then leads down the page |
| Historie | Turns into the timeline axis, with stations = milestones |
| Příběhy | Connects the story chapters as a horizontal track |
| Evropa | Splits into routes from Prague to destination cities |
| Tehdy / Teď | Becomes the draggable divider of the comparison |
| Čísla | Becomes the data lines and bar baselines |
| Budoucnost | Leaves the frame as an open, unfinished line |

Implementation: SVG `path` + DrawSVGPlugin (or `stroke-dashoffset`), 2 px stroke (1.5 px mobile) in `--c-eu-blue` or `--c-yellow` on dark. Stations are 10 px circles. Never make it glow.

## 2. Tokens

### Colour (Erasmus+ visual guidelines 2021–27)
```css
--c-eu-blue:   #004494; /* EU emblem blue — links, buttons, focus, the Trasa */
--c-eplus:     #007FC7; /* Erasmus+ blue — large text ≥24px, graphics, fills. NOT small text on white (4.3:1) */
--c-eplus-ink: #006BA8; /* darker Erasmus+ blue for links/small text on white (5.7:1) */
--c-yellow:    #FFED00; /* EU yellow — "you are here" + text highlights on blue/ink backgrounds (7.7:1 on #004494). Never text on white */
--c-ink:       #0B1B33; /* body text, darkest surface */
--c-paper:     #FFFFFF; /* main light surface: clean white (warm cream is a known AI-default tell — avoid) */
--c-sky:       #EAF1F7; /* alternate light surface, a 8 % tint of Erasmus+ blue */
--f-sun:       #FFE36E; /* illustration colours only since spec 028 (src/content/fields.ts) */
--f-mint:      #B5E2CD;
--f-coral:     #FFBFA8;
--f-sky:       #CFE4F5; /* spec 028: the one ground of every page */
--c-white:     #FFFFFF;
--c-mute:      #3A475D; /* secondary text on white/sky (≥6:1) */
--c-line:      #C9D6E3; /* hairlines, used sparingly */
```
**Specs 020–022 (approved 2 Dec 2026; they replace the spec 019 look Jakub rejected as too AI):** the homepage follows one experience from the trip to its impact and then shows, chapter by chapter, what each subpage holds (spec 022). The homepage is one place (spec 023): one fixed field behind the chapters, the Trasa with a station per chapter in the left margin, and every chapter opening with `.chapter-kicker` and `.chapter-title`. Spec 024 (2 Dec 2026): below the map the homepage is "Wrapped": one scene per screen, cut by a flat colour wipe; `/40-let` is a stack of year covers with captioned archival photos; O výročí opens through the "40" gate. Buttons use one `.pill` system (fully round, arrow in a circle). Menu and footer are ink rooms. No dotted lines: the future is a faint solid line. every scene is one straight photo or film, one flat field colour, a condensed blue title and the thin Trasa. A story or year keeps its field colour across the site. No decorative gradients, shadows, paper texture, blurred photo light, waves, or tilted or framed photos. Allowed: ink scrims under text and the header on film, and the map's edge mask. The map is a white Europe on sky. Text contrast must hold on the worst frame.

**Spec 028 · Systém listů (20 Dec 2026, replaces "a story or year keeps its field colour"; since 29 Dec 2026 no page uses it any more: `/credits` and `/placeholders` are gone and `/ochrana-osobnich-udaju` opens as a coloured scene and reads on ink):** every page stands on one ground, `--f-sky`; only `/pribehy` is ink. Sun, mint and coral live only inside illustrations. The ground changes only when a sheet arrives over it (`.sheet` in `globals.css`): a round top (`--sheet-r`) overlapping the end of the band before it. White sheets carry reading, lists and forms of record; ink sheets carry the next film and the footer. Every subpage section is a `.band` (`--side`, `--band-y`) whose head `.band-head` holds a `.chapter-title` and, beside it, one lead. A page ends once: on its own invitation or on the footer's call, never both.

**Spec 029 · Tečka je člověk (22 Dec 2026, replaces the "Wrapped" scenes of spec 024 and the photo flight of spec 023; its dots were replaced by spec 032 on 27 Dec 2026, only the map keeps them):** a blue dot is people, always with its scale in words (1 dot = 100 people, 1 of 100), and the yellow dot is now, or you. Dots carry data (a count, a share, a journey, the people around one person); they are never decoration, texture or a loading effect. The same crowd runs through the homepage: the wave of Dopad, the journeys on the map, the numbers, and the ending of every story. Countries on the map are blue once they take part, white before; a joining country flashes yellow and turns blue through white. On the homepage the stories are an ink sheet over the sky and the numbers a sky sheet over the stories, so the ground never changes for the whole screen at once.

**Spec 032 · Kruh, Sektory, Linka (27 Dec 2026, approved by Jakub; replaces the dots of spec 029 outside the map):** three elements of the Erasmus+ visual guidelines carry the homepage, the story endings and the footer. **Kruh:** a round photo of one Erasmus+ moment set into the photo from before; the circle grows with the scroll until the moment fills the screen (`components/circle/BeforeAfter`). **Sektory:** the topic colours of the guidelines, at 16 % on white, are allowed only as the light ground of the sector scene, with the outlined pill of the chosen sector and its photo in a circle ringed in the full colour (`components/numbers/Sectors`); the other number scenes are type on sky. **Linka:** one solid line with a single loop, the way that goes on: through three stories to the empty circle „Tvůj příběh“, from the picture at the end of every story, and through the footer to the yellow button (`components/line/*`, `lib/line.ts`). No dots, waves or crowds anywhere else. Lengths: Kruh 330 svh, Sektory 450 svh (420 on phones), Linka 280 svh (260 on phones), all CSS sticky with the native scroll, never a GSAP pin. Without motion each scene is a still: the circle in the photo with its three steps as a list, every sector with its number, the whole line with its call.

**Spec 033 · Kruh jako čočka (28 Dec 2026, approved by Jakub, refines the Kruh of 032):**
- **Rhythm:** each opening holds, opens with `power2.inOut`, then holds again (18–44 % and 64–88 % of the scene). The captions change halfway through each opening.
- **Approved exceptions:**
  - a soft 36 px mask edge (14 px on phones), drawn with `mask-image` instead of `clip-path`;
  - three faint echo rings that show only while the circle opens;
  - the Trasa under the scene (Předtím · Týden v Tampere · Teď), with a solid line for the past, the yellow dot for now and a dotted line for what comes next;
  - a dark scrim at the edge of the photo, so the Trasa stays readable.
- **Input:** the lens follows the mouse. On touch, a sideways drag moves it and `pan-y` keeps the page scrolling.
- **Reference:** Reva Prasetya, "Before and after ring reveal" (`references/reference-analysis/2026-12-28-reva-ring-reveal.md`).

**Spec 034 · Dál (28 Dec 2026, approved by Jakub, extends 033):**
- **Four steps:** every story runs before, the experience, after the return, and what reached other people. In the Kruh they are Předtím · Týden v Tampere · Po návratu · Dál.
- **Approved exceptions:** the Kruh is 440 svh long (was 330) and the circle opens three times (12–31 %, 46–64 % and 78–94 % of the scene), each time with the rhythm of 033.
- **Trasa:** the stops sit at 0, 30, 60 and 88 %; past the last one the line goes on, dotted. Under 1024 px it runs under the header, because there is no room for four names beside the card. Under 360 px, and on small phones on their side, only the current stop is named.
- **Stories:** the ending of each story has a line „Dál:“ (`onward` in `content/story-impact.ts`). For a real story it comes from the interview, never from the model story.

**Spec 035 · Cesta rozšiřuje (29 Dec 2026, approved by Jakub in full colours; replaces the look of the homepage under the film):**
- **Type:** a display line is as large as the screen lets it be. `components/type/Fit` sets its size from the box, and a hand near the letters spreads them. **One headline, one cut (spec 043):** letters widen to `wdth` 84 at most (figures 108); a line too short for that ends sooner, it is never stretched to the edge. The width moves in steps of about a pixel, because every new value is a new font for the browser. The tables of widths are in `lib/motion/advances.json`.
- **Colour:** every scene stands on one full colour, given by `data-ground` (`--g` ground, `--t` text in `globals.css`): sun, teal, orange, coral, violet, azure, green, ink. Azure is the Erasmus+ blue one shade deeper (`#007AC0`), so white passes 4.5:1 on it even in the header. The scenes touch; there are no gaps and no white cards between them.
- **One thing to touch in every scene:** things from the suitcase, the circle, the year, the windows, the figures, the sector bands, the two towns.
- **Header:** on the homepage it takes the colour of the scene under it (`data-head`). Over a photo it is clear with an ink shade.
- **Copy on photos** always has an ink scrim under it.
- The dots, the crowd, the relief map and all WebGL are gone from the site.

**Low windows (29 Dec 2026):** type that fills the width grows with it, so every scene of spec 035 sets `--most`, the largest size that still leaves room for its text. "Upright" means `(max-width: 559px), (max-aspect-ratio: 5/6)`; a phone on its side is a low window, not a phone. Look at 1366 × 657 and 844 × 390 before a scene is called done.

**Spec 036 · Cesta se otevírá (29 Dec 2026, asked for by Jakub after maximatherapy.com):**
- **Between two chapters** the Trasa runs ahead and a road opens in the colour of the chapter that comes, with one more colour ahead of it (`components/passage/Passage`). One flat thing people carry flies over the seam. The layer has no height, takes no scroll and no clicks.
- **Other seams:** the first photo of the Kruh comes at a slant, the eight windows rise like a skyline, the number sheets are thrown up one by one, the sector bands slide in from both sides (`lib/motion/arrive.ts`).
- **Between pages** the same road covers the old page, shows the name and the thing of the new one, and opens again (`RouteTransition`, still 1 s). After a click the pages change under the closed road, never in sight; a slow page keeps it closed, with the thing rocking on it, for 4 s at most; a page later than that fades in. The main pages load ahead, 0.6 s after the first one. Back and forward change at once. Every page has its ground there: home sun, stories ink, 40 let teal, quiz coral, share violet, about orange.
- **Slanted edges and turned sheets exist only while something is on its way.** At rest everything stands straight.

**Spec 037 · Podstránky v barvách (29 Dec 2026, direction approved by Jakub with spec 035):**
- **Every page has its colour,** the one the road between pages brings: 40 let teal and then a colour for every year, quiz coral and a colour for every question, share violet / teal / orange by path, about orange, stories ink, each story its own (`content/story-grounds.ts`).
- **People are cut out of the illustrative photos** (`public/media/cut`) and stand on the colour in front of the type. No shadow, no outline, no frame. A photograph from the archive is never cut: it stays whole, with its credit.
- **One thing to touch on every page:** the halves of the year open like a gate, answers are thrown into the suitcase, a statement is thrown to Fakt or Model, towns are written from edge to edge, the thing from the suitcase gives way. A tap or a key always does the same as a throw.
- **A page ends with the name of the next one** (`components/next/NextPage`); the whole scene is the link. The footer with its call stays on the three quiet pages only.
- **Between two towns** the line of the journey has a white edge, so it shows over blue Czechia.

**Spec 030 · Nic nestojí (22 Dec 2026; its relief map and WebGL were removed by spec 035, replaces "one shared WebGL canvas" and the timed steps):** the scroll moves the picture at every pixel and, once it rests, the scene finishes by itself (`lib/motion/follow.ts`). A pinned scene also lives without scroll, and its movement says something: who jumps, who arrives, who is on the way. The map of the homepage is a relief in which height is the number of years in the programme. WebGL2 is our own small code (`lib/gl`), at most two canvases a page, drawn only while in sight, always with a flat drawing for reduced motion and for browsers without it. No glow, no shadows, no texture: flat Erasmus+ blue, white and yellow. Forms and long text stay calm.

### Typography
- **Identity = Erasmus+ (not DZS).** DZS appears only as the publisher: its logo is in the footer and in the "Vydává DZS" line. The type follows the Erasmus+ visual guidelines, which allow EC Square Sans Pro inside the Commission charter and Roboto outside it. **No serif fonts.**
- **Roboto Flex** (variable, self-hosted via `@fontsource-variable/roboto-flex`) is used for everything. It belongs to the Roboto family, so it stays within the guidelines, and its `wght` (100–1000) and `wdth` (25–151) axes give us kinetic typography without needing another typeface:
  - Display (spec 020): `--wght-display` 820, `--wdth-display` 58, `--ls-display` −0.018em, in `--c-heading` (EU blue), white on film. Always use the tokens. Condensed type makes `ch` widths very narrow, so set line breaks by hand.
  - Text: `wght 400`, `wdth 100`.
  - Kinetic moves animate `font-variation-settings` (e.g. a year widens from `wdth 25` to `100` as it activates). This is cheap and does not reflow if the element is fixed-width.
- If the EC Square Sans Pro licence and files are supplied, put them in `public/fonts/` and switch only the `--font-brand` token. Fallback stack: `"Roboto Flex", Roboto, Arial, sans-serif`.
- Scale (fluid `clamp`):
  - Display XL: 96–220 px, 700, line-height .9, tracking −0.03em. Hero and chapter openers only.
  - Display: 56–112 px, 700, 0.95.
  - H2: 36–64 px, 700, 1.0.
  - Lead: 22–30 px, 400, 1.3.
  - Body: 17–19 px, 400, 1.55, max 62ch.
  - Meta/labels: 14–15 px, 600, **sentence case** (no all-caps eyebrows, no "A · B · C" middle-dot strings, no "WORD — fragment" labels). Use them only where they carry information: place, year, source.
- Numerals: tabular figures for statistics. **Years are typographic heroes**, set solid and full colour, and **never as outlined/transparent giant numbers**.

### Layout & spacing
- 12-col grid, max 1440 px, gutters 24 px (desktop) / 16 px (mobile). Section padding: clamp(96 px, 14vh, 200 px).
- Compositions are editorial: asymmetric, with large images bleeding off-grid, text blocks of 5–6 columns and generous negative space.
- Radius: images 0, controls 2 px, story overlay/media frames may use 4 px. No shadows (spec 020). Hairline rules only where they separate information (not newspaper-style everywhere).

### Photography & video
Documentary, natural light, real places: nádraží, vlak, kampus, knihovna, kolej, evropské ulice, Praha. Real people and moments, slightly desaturated with a fine grain.
Avoid: stock "students laughing at laptop", over-smooth AI faces, wrong signage, flags as decoration.
**Sources (Jakub, 29 Dec 2026; supersedes every older line that asks for a source next to a figure):** no source labels or links in the scenes, the footer or the pages. The origin of every figure stays in `src/content`. Two period photographs on `/40-let` (1987 and 2014) name their author in the caption, because CC BY asks for it.

**Pictures and words (Jakub, 29 Dec 2026):** a picture never lies over a word or a year. People and photographs stand beside the text or under it; only a full-screen photograph or film may lie behind it. Things in flight may cross a line for a moment, at rest they never do. `scripts/qa-site.mjs` checks it at every resting place of every page.

**Marks (Jakub, 29 Dec 2026):** the logos of DZS and the EU stand on the ground as they are, without a white field.

**Spec 038 · the beginning of the homepage (29 Dec 2026):** the film folds into the paper plane of the passages and flies off (spec 051, 1 Jan 2027, replaces the two halves), eight things leap out of the suitcase behind it and each opens its story over the whole screen; the story windows follow at once, then Jana's lesson in a circle, then Europe in three years.

**Key words and films (specs 040 and 041, 29 Dec 2026):** a word that carries the sentence may stand on a solid yellow tile (blue on a yellow ground). The tile opens once from the left, then stands. At most two on a screen, none on every line. `*slovo*` in `Fit`, `<Key>` in running text. Four short silent films (`Film`, `public/media/films/`) run only while they are seen; on /40-let the first one is a train window that opens to the whole screen before the road to 1987 opens in it.

**The sentence under a giant line (spec 041):** `--fs-note`, 17 to 28 px, tied to the width and the height of the screen. No scene sets its own size for it, except on low screens.

**One small scale (spec 043):** under the giant lines there are `--fs-lead` (21 to 37 px), `--fs-note`, `--fs-strong` (19 px), body and `--fs-meta`. Do not add neighbours. Sentences set large are broken by `evenLines`: after a comma or a full stop, never after a preposition.

**Story toys (spec 042):** every story page has one thing to do, taken from what happened in it, always in the same scene (giant line, toy, one sentence). It can be finished by hand, by finger and by „Ukaž mi to“ from the keyboard. Sizes inside a toy come from its stage (`cqh`).

**Drawings and the menu (spec 041):** a drawing that flies between two chapters comes out from under the header, it never crosses the menu.

**Eight changes after the review (spec 045, 30 Dec 2026, approved by Jakub):** one gesture a scene. The menu takes the colour of the place under the hand and its people run in. The suitcase is seen open and the things lie in it. Five people somebody may know answer with the number of their part of the programme (`numbers/People`, in place of the sector bands and the chart of years). Strips under each other stay only at the end of a story and in the form. A new colour of a scene opens from the touched place (`ui/Field`). Long headings go through `type/Title`. People may be cut out of a frame of a film too.

**Safari on a phone (spec 045):** the strip behind the clock takes the colour of what is fixed at the very top, so the header starts 8 px lower and its colour is the layer `.ground`. In a scene that holds still the last `--bars` pixels are covered while the browser shows its bar: a ground reaches there, words never do.

**Calm phone (spec 047, 30 Dec 2026, Jakub: „zpomal trochu, ať to vynikne“):** one swipe still lands in the browser's own time and is never slowed or caught. Only the picture is limited: a whole change takes at least the seconds in `CALM` (`lib/motion/calm.ts`, 0.85–1.7 s). New scenes that follow the scroll use `calm()`, `arrive(host, draw, CALM.come)` or `follower(count, time)`; what starts by itself waits for `uncovered()`. A further swipe hurries it, a jump skips it. The footer is a whole screen like every other part.

**Down and sideways (spec 052, 31 Dec 2026):** down goes on with the telling, the next screen or the next part of a scene that holds still. Sideways chooses among equals (`lib/motion/sideways.ts`) and is never the only way: the buttons stay. Nothing scrolls inside a scene in the direction of the page. What must not go under a passage carries `data-keep`. Safari paints the strips around the page after the two `.edge` layers in `SiteNav`; a dialog over the whole page brings its own.

**Stories are files (spec 048, 30 Dec 2026):** one story is one file in `src/content/stories/`; counts, titles, the wall, the suitcase, the list and the length of its page follow from it, so no component may name a story or write its number. Film, sound, toy and thing are optional. The build stops on a mistake. Guide: `docs/PRIBEHY.md`. Labels: “Zapojit se” is the form, “Přidat svůj příběh” the form from a story, “Sdílet odkaz” copies the address.

Spec 039 (four doors) was withdrawn by Jakub on 29 Dec 2026 and is not on the web.

Provenance (D-071, Jakub 30 Dec 2026, replaces 15 Nov): the site carries no notes that footage is illustrative or stories are models. All content is a stand-in and is replaced before launch; until then the site stays `noindex`. Keep metadata and licences in `media.json`; legally required photo credits stay by the photo. **No picture on letters:** a cut-out figure or a card never covers a heading at rest, at any size.

## 3. Anti-AI-look rules (hard bans)
1. Giant outline/transparent numerals or words in the background.
2. Glows, neon, light leaks, lens flares, bokeh orbs, "aurora" blobs.
3. Purple/blue/cyan gradients and gradient text.
4. Glassmorphism, frosted panels, cards nested in cards, three equal feature cards in a row.
5. Rounded icon tiles above headings; emoji; decorative sparkle/star icons. The EU stars are not decoration.
6. Infinity loops, particle "networks", floating 3D blobs that carry no meaning.
7. Generic English micro-labels ("Discover more", "Our Journey") on a Czech site.
8. Fake quotes, fake names presented as real, fake archival photos.
9. Uniform fade-up on every element.
10. Grey text on coloured background with low contrast.

Self-check before finishing a section: *Would the Erasmus+ / European Commission comms team recognise this as their programme, or as "an AI landing page"?*

## 4. Motion system

### Principles
- Motion explains: something travels, connects, reveals or compares. If it does none of these, cut it.
- **One hero move per section**, plus at most two supporting moves.
- Scrub where the user explores (timeline, map, comparison). Play once for reveals of text.

### Shared presets (`src/motion/`)
| Name | Spec |
|---|---|
| `ease.out` | `power3.out`; `ease.inOut` = `power2.inOut`; `ease.expo` = `expo.out` (only for large reveals) |
| `dur` | xs .3s · s .6s · m .9s · l 1.4s |
| `splitReveal` | SplitText lines with mask:"lines"; yPercent 100→0, stagger .08, dur m, ease.out |
| `maskReveal` | clip-path `inset(100% 0 0 0)` → `inset(0)`, dur l, ease.expo. Image scale 1.15→1 inside |
| `routeDraw` | DrawSVG 0→100 %, scrub true (or dur l when not scrubbed), ease none when scrubbed |
| `counter` | number tween with `snap: 1` and Czech thousands separator (non-breaking space), dur l |
| `parallax` | yPercent ±8 max, scrub 0.5. Desktop only |

Lenis: `lerp: 0.1`, smoothWheel on, smoothTouch off. Disabled under reduced motion.

### Per-breakpoint
- Desktop ≥1024: pins and horizontal rails allowed. Max pin length 250 vh.
- **Phones, one swipe = one finished part** (D-070, Jakub 30. 12. 2026): nothing rests half way and no screen repeats only for an animation. What is not the next part comes by itself, by a tap or sideways. Forms and the quiz scroll freely.
- Mobile <1024: no pins longer than 100 vh, no horizontal scroll-hijack (use native swipe carousels with snap), shorter text splits (lines only).
- Reduced motion: everything visible statically, route lines pre-drawn, video replaced by poster with a play button.

## 5. Reference → technique matrix (agent: open each live site before using it; if it is unreachable, say so)
| Reference | Take exactly this | Use in |
|---|---|---|
| Getty – Tracing Art (getty.edu/tracingart) | Chapter progress indicator + editorial pacing | Global nav, Historie |
| Getty – Persepolis Reimagined (persepolis.getty.edu) | Cinematic chapter openers, captioned hotspots | Section openers, Evropa |
| Leica – Witness to a Century | Archive photography sequences driven by scroll | Historie, Tehdy/Teď |
| Studio375 – Ten Years Away (Codrops case study) | Anniversary as chaptered horizontal journey | Příběhy |
| Paper Planes (paperplanes.world) | Metaphor of connecting places/people | Evropa |
| UTB – Je nám 25 | Czech institutional tone done ambitiously | Overall tone check |
| Inkwell (inkwell.tech) | Seamless scene-to-scene transitions | Section transitions |
| Lando Norris (landonorris.com) | Polish benchmark: easing, type motion detail | Quality bar only, not style |

Do not copy layouts or identities. Extract the technique, then rebuild it in our tokens.

## 6. Sections — storyboards

Each spec lists: **Start → Scroll → End → Reverse → Mobile → Reduced**.

### 01 HERO — „Odjezd“
- Layout: fullscreen video (100svh desktop and mobile, safe-area aware; D-021), ink scrim 40 %. Bottom-left headline (Display XL, white): **„Některé cesty změní všechno.“** Context line (Lead, sentence case): „40 let Erasmu. Česko je u toho od roku 1998.“. Two CTAs: „Objev příběhy“ (primary: yellow bg + ink text) and „Jak to začalo“ (text link with underline drawn by Trasa). Sound toggle and pause button bottom-right.
- Start: poster → video fades in (.6s). The headline uses splitReveal by lines (delay .3). The Trasa draws across the bottom edge, left→right (dur l).
- Scroll (0–100 % of a 150 vh pin, desktop): video container scales from 1 to 0.86 and its clip-path insets 0→4 vw, turning the video into a framed photograph on a white background. Headline yPercent −30, opacity →0 in the last 30 %. The Trasa continues down into section 02.
- End: framed video still visible above the fold of section 02.
- Reverse: exact inverse (scrubbed).
- Mobile: no pin. Video 88svh, headline static after its reveal, the Trasa drawn on load.
- Reduced: poster image, no autoplay, all text visible.
- Video: 30–45 s documentary cut (shot list in `CONTENT-FACTS.md` §5). `muted autoplay playsinline loop`, MP4 H.264 + WebM, 1080p desktop / 720p mobile, poster AVIF. Captions file if speech is present.

> **Integrated 16. 11. 2026 (Creative Blueprint v0.2, D-024–D-026; CDX-016). This block supersedes the text above wherever they differ:**
> - Chapter name **„Úvod“** (not „Odjezd“).
> - Composition C2: anniversary row „40 / let Erasmu+“ above the two-line claim; context sentence „1987–2027. V Česku od roku 1998.“; the intro paragraph is removed; ink scrim only behind the left ~55 % and under the captions.
> - Display sizes (explicit exceptions to Display XL 96–220 px): claim 90 px at 1440 × 900, `min(6.25vw, 10vh)`; compact hero below 680 px height 80 px; „40“ 200 px at 1440 × 900, 80 px compact. Mobile: 360 → 88/44, 390 → 96/48, 430 → 96/54. Weight 840; `wdth` 78 for the figure, 56 for the claim.
> - Since 30 Dec 2026 (spec 046, Jakub: „to tam tak nějak taky vyčisti“) the sentence with the years, its dot, the captions of the film and the white line are gone. What stands on the film: „40 let Erasmu+“, the claim, two buttons and the pause.
> - One horizontal Trasa in the desktop hero (white line with a yellow station). The caption progress line is removed. Mobile has no horizontal Trasa at rest. The header „40“ lockup is hidden over the hero.
> - Motion: spec `docs/era40-ai/motion/specs/016-living-route.md`. The film pauses without seeking and becomes a photograph; the Trasa becomes its frame and descends into the Prolog.

### 02 PROLOG — „Proč na tom záleží“
- Layout: white background. A large statement (Display) across 9 cols: **„Od roku 1998 vyjelo s Erasmem do zahraničí přes 411 000 lidí z Česka. Každý se vrátil trochu jiný.“** The number comes from `CONTENT-FACTS` and shows its period in a footnote.
- Start → Scroll: words go from 15 % to 100 % ink opacity, scrubbed word-by-word with scroll (reading-highlight effect). The Trasa underlines „trochu jiný“ when that word activates.
- End: a footnote with source fades in. Then the Trasa bends downward into the timeline.
- Mobile: same effect, scrub over a shorter distance.
- Reduced: full ink text.

> **Integrated 16. 11. 2026 (spec 016; D-026):**
> - Desktop ≥ 1024 px: „trochu jiní.“ sits on its own last line.
> - The underline is the end of the hero Trasa: it descends in the left margin and turns into the underline with a 16 px bend.
> - Mobile: a short vertical Trasa stops above the heading; the underline stays as it is today.
> - Jakub removed the S04 stock photograph from the Prologue on 22. 11. 2026. The source note leads directly into the existing people row.

### 03 HISTORIE — „Dvě linie, jedna cesta“
- Concept: two parallel lines. The EU line starts at 1987 and the CZ line joins at 1998, so visually the Czech track merges into the European one.
- Desktop: pinned 250 vh. Left side shows the year as a typographic hero (Display XL, eu-blue) that **counts/morphs** between milestones. Right side shows a photo stack with maskReveal per milestone, plus a caption of 2–3 sentences. Stations are the milestones from `CONTENT-FACTS` §2. The CZ line draws in from the right edge and joins at 1998, and the scene background changes from white to EU-blue at 2004 (EU accession), with type inverting to white.
- Scrub: progress drives the line length and which station is active. Station labels use splitReveal.
- Reverse: scrubbed inverse.
- Mobile (D-021): native swipe cards, synchronised with the interactive forty-year timeline; tap, drag and keyboard range controls. No pin. Reduced motion retains the complete readable content.
- Reduced: static vertical list.

### 04 PŘÍBĚHY — „Lidé“
- Content: 6–8 stories (real first; explain model stories in ordinary introductory text and in their detail/dialog, without repeated badges or photo overlays). Each story = portrait or situational photo + name + route („Olomouc → Valencie“) + mobility type + year + quote (Lead size) + 120-word text + „Číst celý příběh“.
- Desktop: horizontal rail inside a pin (length = number of stories × 70 vh). Each story is a full-height editorial spread with alternating compositions (photo left/right/bleed). The Trasa runs through all spreads at a fixed height, with a station per story. Between stories the photo maskReveals in from the direction of travel. Quote uses splitReveal.
- Story detail: opens as a full-screen overlay using a Flip transition from the photo. Esc closes it, focus is trapped while it is open and returned on close, and the URL hash updates.
- Mobile: native horizontal swipe carousel (scroll-snap) with a progress dots line. Detail opens as a full page.
- Reduced: vertical list of spreads.

### 05 EVROPA — „Kam to vede“
- **Night map (D-023, Jakub 15. 11. 2026; replaces the Erasmus+ blue boxed map):** ink chapter surface, Europe as one silhouette in `--map-land` with borders only as faint ink gaps, Czechia in Erasmus+ blue with a white edge. Cropped to the area of the stories (Lisbon–Tampere); the crop edges fade into ink (desktop right and top, mobile top only). No frame, no card: the selected story is white type on ink (photo, route, quote, „Celý příběh“), destinations are a station list (dot + name, selected = yellow dot). Real origin/destination coordinates per story. Previous/next route controls sit under the map and select a story without opening it; clicking a destination opens the detail.
- Trasa grammar: all routes faint white, the selected route solid white, the yellow dot only for the active station and the traveller. Labels near the right crop edge anchor left.
- Start: routes draw with scroll (scrub, no pin), destination dots appear with their labels; the selected route draws with a travelling dot.
- Interaction: hover/focus on a destination selects it and updates the story beside the map. Click/Enter opens the related story overlay from §04. All destinations also exist as a list of buttons, so it works by keyboard and screen reader. Keyboard focus is white (dashed ring on cities), yellow only marks the selected station. During the 04 → 05 photo handoff the heading stays above the travelling photo and the lead fades in after it lands (CDX-011).
- Data layer (optional toggle): top destinations from `CONTENT-FACTS` §3, shown as route thickness. Show the period.
- Mobile: no pin, map at full width, route controls under the map, destination stations as a horizontal swipe strip, then the story.
- 3D: not part of the base build. It is a possible P2 upgrade (see §7) and needs approval first.

### 06 TEHDY / TEĎ — „Co se změnilo“
- 3–4 pairs (e.g. *hledání informací: brožura → aplikace; cesta: noční vlak → … ; komunikace: dopis/telefonní karta → video hovor*). Pairs must use real or labelled images.
- Desktop: a pinned split-screen. Scroll moves the divider (the Trasa as a vertical line) from right to left, revealing „Teď“ over „Tehdy“. Captions swap with a crossfade of ≤.3s.
- The slider is also draggable and keyboard operable (←/→, role="slider", aria-valuenow).
- Mobile: a stacked pair with a draggable slider and no scroll coupling.

### 07 ČÍSLA — „Erasmus v číslech“
- Ink background. 4–5 statistics max, each as a large tabular numeral (Display, white) with a one-line meaning and a small source/period label.
- Counter runs on enter (play once). A sector breakdown appears as horizontal bars whose baselines are the Trasa, growing with a scrubbed width.
- Every number comes from `CONTENT-FACTS` §3 with its period. Never show "aktuálně" for 2023 data.
- Mobile: same, stacked. Reduced: final values shown immediately.

### 08 BUDOUCNOST — „Kam dál“
- Sky background. Display statement: **„Další cesta začíná teď.“** The Trasa runs off the right edge, unfinished.
- CTAs: „Sdílej svůj příběh“ (form or mailto placeholder, not functional yet), „Erasmus+ na dzs.cz“, „Program Erasmus+ (EK)“.
- Footer: "Vydává Dům zahraniční spolupráce" + DZS logo, EU emblem with „Spolufinancováno Evropskou unií“, contact, accessibility statement, privacy, credits and image sources, and a link to the list of placeholders.

## 7. Immersive layer — the "wow" effects (required; this is what the site is about)

The rules above define the restraint: no AI decoration. Within that restraint, the site must still feel like an Awwwards-level, cinematic, scroll-driven experience. **Every section is animated end-to-end. No section is allowed to be a static block with a fade-in.** On top of §6, implement the following:

| Priority | Effect | Where | How | Reference (see `docs/creative/03-reference-library.md` + `04-top-10-references.md`) |
|---|---|---|---|---|
| P0 | Video → frame transition (hero video shrinks into a framed "photograph", the page continues "inside the film") | 01→02 | GSAP scrub on scale + clip-path | Lando Norris (polish), Inkwell (seamless scenes) |
| P0 | Kinetic typography: line/word splits, scrubbed reading highlight, years that count/morph | 01, 02, 03, 08 | SplitText + scrub | Grids/Obys, Utopia Tokyo |
| P0 | Pinned storytelling with scene changes (background, photos, year) | 03 | pin + labelled timeline | Tracing Art, Leica Witness to a Century, Tabasco |
| P0 | Horizontal story rail driven by vertical scroll | 04 | pin + `x` tween with `containerAnimation` for inner reveals | Studio375 Ten Years Away |
| P0 | Image mask reveals / directional wipes between stories | 04, 06 | clip-path, Flip | Leica, Noomo |
| P0 | Animated route drawing on map | 05 | DrawSVG / MorphSVG | Paper Planes, UTB Je nám 25 |
| P1 | **WebGL image-distortion transition** between story photos (subtle displacement driven by scroll velocity; off on mobile and reduced motion) | 04 | one shared lightweight canvas (OGL or Three.js), lazy-loaded; DOM images remain the accessible source | Zentry, Floema, Hubtown/Unseen |
| P1 | Scroll-scrubbed image sequence (≈80–120 frames, e.g. a train window passing, which becomes the transition into Historie) | 02→03 | canvas frame sequence, AVIF/WebP sprites, preloaded progressively | Spyker, Prometheus (case study) |
| P1 | Smooth inertia scroll + velocity-aware skew on large type (max 3°) | global | Lenis velocity → gsap.quickTo | Inkwell |
| P1 | Meaningful CTA feedback + hover image preview in the chapter index | 01, 08, nav | native focus/hover, no magnetic pointer chase (CDX008) | Active Theory, Unseen |
| P1 | Page/overlay transition for story detail (Flip from photo to full-screen) | 04 | Flip plugin | Savor |
| P2 | One 3D moment, only if it helps the story: e.g. Europe map tilt with depth on routes in the Future finale | 05 or 08 | R3F, lazy-loaded, static SVG fallback | Noomo, Messenger/abeto |

Rules for this layer:
- Every effect must also work when scrolling backwards. It must have a mobile variant (simplified, not just removed) and a reduced-motion static state.
- WebGL is capped at one shared canvas on the page. Pause it when off-screen and dispose of it on unmount.
- The agent must build the P0 effects first, then the P1 effects, and only then propose P2.

## 8. Content model (headless-ready)
Content (stories, milestones, stats, image credits) lives in typed files under `src/content/` and is shaped like CMS documents. A later switch to a headless CMS (e.g. Sanity) must require no changes to components, only a new data loader.

## 9. Known AI-default tells to steer away from (from the frontend-design skill, adapted)
Warm cream background + serif display + terracotta accent; near-black + acid accent; newspaper hairline layouts everywhere; the SaaS card kit; ALL-CAPS eyebrow above every heading; middle-dot meta strings; "→" appended to every link; one accent word coloured in a headline; numbered markers 01/02/03 where content is not a sequence (our chapter index IS a sequence, so numbers are allowed there only).

### Global UI
- Header: Erasmus+ logo left (official file from the EC logo download centre, unmodified, with clear space), a minimal chapter index (01–08) with a progress Trasa along the top, and a menu button. It hides on scroll down and shows on scroll up.
- Chapter index opens an overlay with chapter names. Every chapter is reachable by keyboard.
- Cursor (spec 046, 30 Dec 2026, Jakub's wish; replaces „native only“): five flat drawings in two halves, yellow and orange with an ink outline, set as native CSS cursors (`--cur-*` in `tokens.css`, drawn by `scripts/cursors.mjs`), so they never lag. Over a picture that answers the hand, `data-say` swings one key word tile out from under it. Since spec 050 (31 Dec 2026) the arrow is the paper plane of the passages, yellow over what can be opened, and it draws its road behind it (`cursor/CursorRoad`); at rest nothing is drawn. No hidden system cursor, nothing on touch, and the system's own cursors with forced colours or higher contrast.
- Loader: none. The poster appears instantly.
