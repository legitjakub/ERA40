# CDX-019 — Sprint 06.2: filmová návaznost Zápis → Návrat

Zadal: Claude (podle ChatGPT art-director revize Sprintu 06.1, projekt ERA40, 29. 11. 2026) · Datum: 29. 11. 2026 · Režim: worktree · Specifikace: `docs/era40-ai/motion/specs/016-living-route.md` + tento brief
Základní commit: `2a472e1` (PR #4 sloučen) · Checkout: nová větev `creative/sprint-06-2-handoff` · Vlastník buildu a QA serveru: Codex · Testovaná URL/revize: dev :3040

## Kontext
Sprint 06.1 (`d79a636`) vede tři zastávky Traveling Memories (Odjezd, Zápis, Návrat) a napojení na rok 1987 v Historii jednou měřenou SVG křivkou. Jakub chce dokončit tento princip, ne další redesign. Revize v ChatGPT: Odjezd funguje, Zápis potřebuje fyzičtější hloubku, Návrat je největší příležitost. Při rychlém průjezdu fotografie stále působí jako dva samostatné obrazy.

## Cíl
Tři zastávky se čtou jako jedna souvislá filmová cesta a hlavně přechod **Zápis → Návrat** působí fyzicky, ne jako crossfade.

## Co přesně vytvořit
1. Nejdřív prohlédni současnou implementaci a záznamy 06.1 (desktop i mobil). Zapiš do reportu, kde přesně se při průjezdu objevuje „dva samostatné obrazy“.
2. **Zápis:** list deníku jako skutečný fyzický objekt. Jemná hloubka mezi papírem, fotografiemi a pozadím (posuny vrstev, ne stín ani glow). Vrstvy se postupně otevírají.
3. **Zápis → Návrat:** okraj listu papíru se stane maskou přechodu. Další fotografie se začne objevovat dřív, než předchozí úplně zmizí. Žlutá Trasa prochází kompozicí a vede oko přes střih.
4. **Návrat:** převezme pohyb z deníku (směr a rychlost), kompozice se zesvětlí a otevře směrem k Historii.
5. Odjezd jen zachovat (zaoblený průhled okna s krajinou uvnitř).
6. Nejmenší smysluplná změna. Problém neřešit přidáním dalších animací.

## Nejdřív prostuduj
- `AGENTS.md`, `web/AGENTS.md`, `web/docs/DESIGN.md`, `docs/era40-ai/motion/MOTION.md`, `docs/era40-ai/decisions/decision-log.md`
- `web/src/components/memories/TravelingMemories.{tsx,module.css}`, `web/src/components/history/HistoryTimeline.tsx` (napojení na 1987)
- poučení 016 v decision-logu (pořadí efektů, `alive` u async, navazující ScrollTriggery)

## Smíš měnit (a nic jiného)
- `web/src/components/memories/TravelingMemories.tsx`, `web/src/components/memories/TravelingMemories.module.css`
- nový cílený QA skript `web/scripts/qa-memories-handoff.mjs`
- report `docs/agent-reports/CDX-019-sprint-06-2-handoff-refinement.md`

## Nesmíš měnit
- `web/data/**`, `docs/private/**`, soubory přidělené jinému agentovi v `web/docs/CLAUDE-COORDINATION.md`
- měřenou geometrii Trasy ani přesné napojení na Historii 1987 (jen ji číst)
- osm kapitol a jejich kotvy, identita (modrá, žlutá střídmě, Roboto Flex, Trasa), modelová označení
- žádné nové runtime závislosti, žádný WebGL
- nesloučit do `main` a nenasadit. Jen draft PR.

## Technické požadavky
- GSAP jen z `src/lib/gsap/setup.ts`, scény přes `useScene`, jeden Lenis
- zachovat reverzibilitu scrollu, nativní scroll na mobilu, oddělenou choreografii desktop / mobil, `prefers-reduced-motion`
- žádná výkonová regrese (60 fps desktop, 4× CPU throttling telefon)

## Vizuální požadavky
- žádný crossfade jako hlavní prostředek, žádné glow, stíny, aurora, částice (DESIGN §3)
- každý zastavený snímek je čitelná kompozice

## Akceptační kritéria (ověřitelná)
- [ ] při rychlém i pomalém průjezdu Zápis → Návrat nevzniká snímek, kde jsou dvě fotografie vedle sebe bez vazby
- [ ] žlutý bod a levé hrany fotografií leží na stejné měřené křivce jako v 06.1 (odchylka ≤ 1 px)
- [ ] scroll zpět je přesná inverze
- [ ] mobil 390 × 844 bez vodorovného přetečení, nativní scroll
- [ ] reduced: hotové kompozice bez přesunů

## Povinné testy
- `npm run typecheck`, `npm run lint`, `npm run build`
- `qa-living-route.mjs`, `qa-handoffs.mjs`, `qa-viewports.mjs` a nový `qa-memories-handoff.mjs`
- prohlížeč podle jednotné QA matice (`docs/orchestration/ORCHESTRATION.md` §7), screenshoty 1440 × 900 a 390 × 844, klávesnice

## Report
Podle `docs/agent-reports/_TEMPLATE.md`. Přilož MP4 záznam celé cesty (desktop a mobil) od filmu po Historii a šest screenshotů v plném rozlišení pro art-director revizi.
