# CDX-020 — Topografie Trasy v zastávce Odjezd (BLOKOVÁNO)

Zadal: Claude · Datum: 29. 11. 2026 · Režim: worktree · Specifikace: `docs/era40-ai/motion/specs/017-topografie-trasy.md`
Základní commit: po přijetí CDX-019 · Vlastník buildu a QA serveru: Codex

> **Nespouštět, dokud Jakub výslovně neschválí spec 017 a místo použití (§5) a dokud není přijato CDX-019.** Obě úlohy mění `TravelingMemories`; nesmí běžet souběžně.

## Kontext
Prototyp 017 (`docs/era40-ai/prototypes/017-topografie-trasy/`) ukazuje vrstevnice, které se srovnají podél Trasy jen v ujeté části. Doporučené místo: modrá zastávka Odjezd v Traveling Memories, řízená stejnou měřenou křivkou a progressem jako Sprint 06.1/06.2.

## Cíl
Zastávka Odjezd má pod obsahem tichou krajinu vrstevnic, do které Trasa při scrollu vyhloubí údolí; nic jiného se nemění.

## Co přesně vytvořit
1. Port `topo-field.js` do TS (`web/src/lib/motion/topoField.ts`) a tenký klient `web/src/components/memories/TopoField.tsx`.
2. Napojení v `TravelingMemories.tsx`: `setRoute()` z bodů existující měřené křivky (jen při refreshi), `setProgress()` ze stávající scény. Žádný nový ScrollTrigger ani pin.
3. Desktop: kurzor. Telefon: jen dotyk, `touch-action: pan-y`. Reduced: statický snímek.
4. Vyřešit QA R2 (kontrast textu nad vrstevnicemi) na skutečném copy.

## Smíš měnit
- `web/src/lib/motion/topoField.ts` (nový), `web/src/components/memories/TopoField.tsx` (nový)
- `web/src/components/memories/TravelingMemories.{tsx,module.css}` jen v rozsahu napojení
- nový `web/scripts/qa-topo-field.mjs`, report CDX-020

## Nesmíš měnit
- geometrii Trasy, Historii, ostatní kapitoly, tokeny (žádná nová barva)
- žádné nové runtime závislosti, žádný WebGL

## Akceptační kritéria
- [ ] údolí vzniká jen za žlutým bodem a při scrollu zpět se vrací (přesná inverze)
- [ ] kreslení ≤ 4 ms/snímek desktop, scroll 60 fps při 4× CPU throttlingu na 390 × 844
- [ ] canvas se zastaví mimo viewport a při skryté záložce
- [ ] reduced = jeden statický snímek, bez driftu a kurzoru
- [ ] kontrast textu zastávky beze změny (axe 0 porušení)

## Povinné testy
- `npm run typecheck`, `npm run lint`, `npm run build`, `qa-living-route.mjs`, `qa-viewports.mjs`, nový `qa-topo-field.mjs`
- screenshoty 1440 × 900 a 390 × 844, klávesnice, reduced

## Report
Podle `docs/agent-reports/_TEMPLATE.md`, s MP4 záznamem zastávky Odjezd (desktop a mobil).
