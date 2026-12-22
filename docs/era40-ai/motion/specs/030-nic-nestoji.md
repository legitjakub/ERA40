# 030 · Nic nestojí: scroll řídí obraz, obraz žije i bez scrollu

**Stav: POSTAVENO 22. 12. 2026.** Jakubův pokyn po nasazení spec 029: „Lepší, ale furt mi to nestačí, furt moc statický, podívej se na preference atd. a udělej.“ Podklady: jeho zadání („hodně scroll-animovaný web na úrovni referencí z Awwwards“), `web/MOTION-REFERENCE-ANALYSIS.md` (*scrub > fade, scroll progress owns the shot*; Persepolis = vedená kamera, Inkwell = jeden film, ne osm bloků), decision-log. Skilly: `era40-motion-director`, `era40-visual-qa`, `era40-creative-refinement`.

**Myšlenka jednou větou:** kamera jede s prstem, a když se prst zastaví, lidé jdou dál.

## Proč to působilo staticky (změřeno na `0690ab9`)
Podíl obrazovky, která se v klidu změní za 0,7 s (počítač / telefon): Mapa 0–4 % / 0–1 %, Čísla 0–1 % / 0 %, `/40-let` 0 / 0, kvíz 0 / 0, `/zapojte-se` 0 / 0, `/placeholders` 0 / 0, patička 0 / 0. Druhá příčina: scroll jen vybíral krok, přechod pak běžel sám. Mezi kroky se na prst nic nehýbalo.

## Pravidlo pohybu
`lib/motion/follow.ts` nahrazuje `lib/motion/steps.ts`. Dokud se scrolluje, obraz jde za prstem v každém bodě. Po 130 ms klidu dojede do nejbližší celé scény. Platí tak obojí: scroll vlastní záběr a příběh se nikdy nezastaví napůl (Jakub 17. 12.).

## Scény
| Místo | Se scrollem | Bez scrollu | Ruka |
|---|---|---|---|
| Historie a Mapa | Evropa jako 3D reliéf (`lib/gl/relief.ts`): kamera letí nad devíti místy, rok běží, země vyskočí v roce vstupu. **Výška = počet let v programu**, Británie v roce 2021 klesne a v roce 2027 se vrátí | Kamera se kolébá, lidé jezdí mezi zapojenými zeměmi | tah mapu otočí, klepnutí řekne zemi a rok, posuvník roku |
| Kam Češi jezdí | Trasy jako oblouky nad mapou | Lidé jezdí tam a zpátky | přepínač posune scroll |
| Čísla | Dav letí mezi scénami v hloubce (`lib/gl/crowd.ts`) | Každá scéna jinak: devět lidí přešlapuje, číslem jde vlna, **86 ze 100 skáče a 14 stojí**, do Česka stále někdo přilétá, poslední proud teče ke žluté tečce | dav se rozestoupí před prstem i myší, vybraná skupina se vlní |
| Řetěz | Okno filmu se zavírá přímo pod prstem | film a vlna | |
| `/40-let` | Obálka padá pod prstem | Hromádka se otáčí, kamera jede po fotografii vpředu | myš naklání |
| Patička | | Proud lidí jde ke žlutému tlačítku „Sdílet příběh“ | rozestoupí se |
| Kvíz | | Figurka se vrstvu po vrstvě mění a přešlapuje | |
| `/zapojte-se` | | Dopis se vznáší a ukazuje modelové trasy, dokud nikdo nepíše | |
| `/placeholders`, `/credits` | Titulky vyjíždějí, okna se otevírají (CSS scroll timeline) | Fotky v hromádce se střídají, osm postav má místo fotek filmy | |

Tečky na mapě ukazují pohyb, ne počet. Věta „Čím výš, tím déle v programu“ je u roku.

## Technika
- Vlastní WebGL2 bez nové závislosti (`lib/gl/core.ts`). Data mapy `public/media/europe-mesh.json` (155 kB, po kompresi 56 kB) staví `scripts/build-erasmus-map.mjs` (triangulace `earcut` jen při stavbě).
- Plátno vzniká až blízko scény, mimo obrazovku se nekreslí, při ztrátě kontextu nebo bez WebGL2 naskočí původní kresba (SVG mapa, statické tečky).
- Omezený pohyb (systém i přepínač v patičce): stojící stavy, žádné plátno WebGL.
- Slova: reliéf se před sloupcem textu rozplyne maskou, v Číslech text čeká, až dav přistane.

## Poučení
- Velká tečka složená ze 45 lidí za letu zakryla celou obrazovku. Za letu jsou všichni malí, velká tečka vzniká až na místě.
- Popisky měst se musí přichytit k okraji obrazovky, kamera se hýbe.
- V klidu měřit podíl měnících se bodů, ne odhadovat ze snímku.

## Ověření 22. 12. 2026
`scripts/qa-site.mjs` na finální sestavě: 538 z 540. Obě chyby jsou měření plynulosti (`/pribehy`, `/40-let`) na stroji bez grafické karty, kde obraz skládá procesor. Vlastní práce skriptu a stylů je 0,8–4,4 ms na snímek. Když telefon zůstane pod 25 snímky za sekundu, plátno samo sníží ostrost (`sharpness` v `lib/gl/core.ts`).

## Neověřeno
Skutečný iPhone (Safari): plynulost a teplo při dvou plátnech WebGL. V sandboxu není grafická karta, počítá ji procesor.
