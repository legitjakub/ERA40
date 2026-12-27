# Spec 032 · Kruh, Sektory, Linka (místo teček)

Stav: **schváleno a na webu**. Na `main` je od 27. 12. 2026 jako `310eb6c` (Jakub: „Ano, do webu“, push „dodělej to a pak pushni na main“). Následná oprava řeší přístupnost grafu let a nízké obrazovky (1280 × 640, 360 × 740 a 320 × 568).

## Proč
Jakub 27. 12. 2026: animační prvky s tečkami jsou mimo brand a k tématu divné, nejvíc úvod od „Změny“. Oficiální manuál Erasmus+ 2021–27 tečky nepoužívá. Jeho prvek je **kruh s fotkou Erasmus+ momentu vsazený do fotky „předtím“** (str. 4), sedm barev témat (str. 7, výslovně jen návrh, bez vazby na sektor), obtažená pilulka zvoleného sektoru (str. 8) a přechod bílá → modrá (str. 9).

Interní podklady k vizuálu kampaně jsou jen v `docs/private/`, sem nepatří.

Jeden systém místo deseti míst s tečkami: **kruh** (člověk a jeho moment), **linka** (cesta, která pokračuje), **barvy témat** (kdo všechno jel).

## Reference (prohlédnuté živě 27. 12. 2026)

| Prvek | Reference | Naměřeno ze zdrojového kódu / snímků |
|---|---|---|
| Kruh | [GSAP Circle Mask](https://gsap-circle-mask.webflow.io/) (Ivan Mayorov, Webflow) | `clip-path: circle(100px at 50% 50vh)` → `circle(hypot(vw/2, vh/2))`, `ease: none`, `scrub: true`, 1× výška okna (768 → 1536 px), sticky prvek, na konci `clip-path: none`. |
| Sektory | [Pinned image mask reveal](https://codepen.io/gridmorphic/full/WbQPRwv) (gridmorphic, Codrops hub 5. 9. 2025) | Obraz vpravo stojí, další se odkrývá zdola (výřez `inset`), každá položka má vlastní světlé pozadí (limetková → světle modrá → růžová), nadpis vlevo se mění. Zdroj blokuje Cloudflare, časování je **odhad** ze 4 snímků: jedna položka ≈ 1 výška okna. |
| Linka | [Scroll-Driven SVG Map Animation](https://tympanus.net/Tutorials/ScrollMap/) (Tom Miller, Codrops 21. 5. 2026) | Jedna osa `scrub: 1` přes celou sekci, pin. Linka se kreslí a bod jede po ní lineárně (`ease: none`). Kamera sleduje bod `quickTo` 1 s `expo`. Přiblížení 2× → 4× za 15 % osy (`sine.inOut`), 20 % drží, zpět. Tah ~4 px, kulaté konce, dutý kroužek na začátku i na hlavě. |

**Nepřebíráme:** černou barvu, nápis Portfolio, mapu Charlestonu, pastelové AI obrázky ani jejich písma. Přebíráme jen časování a princip.

## 1 · Kruh (místo řetězu Zážitek → Zkušenost → Změna → Dopad)

Hlavní pohyb: kruh s momentem roste přes fotku „předtím“. Účel: **odhaluje**. Vidí se jednou za návštěvu.

| Fáze scény (p) | Co | Pohyb |
|---|---|---|
| 0–0,12 | Fotka **Předtím** přes celou obrazovku (třída, děti v lavicích). Popisek „Předtím. Tábor, třída.“ | stojí, kruh roste z 0 na 15 vmin vpravo od středu (`EASE.out`) |
| 0,12–0,45 | V kruhu **Týden v Tampere** (výuka venku). Citát Jany. | kruh roste lineárně se scrollem z 15 vmin na úhlopříčku, jako reference |
| 0,45–0,55 | Celá obrazovka je Tampere | stojí |
| 0,55–0,88 | Nový kruh **Teď**: učí svou třídu venku. „Každý pátek.“ | stejný růst |
| 0,9–1 | Teď drží přes celou obrazovku. V produkci odtud vyjede linka do další kapitoly. | stojí |

- **Reakce:** kruh sleduje kurzor jako lupa (`quickTo` 0,6 s `expo.out`, max ±18 % šířky). Na dotyku se střed kruhu tahá prstem do stran (`touch-action: pan-y`, svislý scroll zůstává nativní).
- **Mobil:** stejný děj, kruh začíná pod nadpisem, sticky 100 svh, stopa 330 svh. Žádné převzetí scrollu.
- **Omezený pohyb:** jedna statická kompozice z manuálu: fotka Předtím, v ní kruh Tampere, pod ní tři krátké věty.
- **Poctivost:** Jana je modelový příběh. Fotky jsou ilustrační (fotobanka). Kruh „Předtím“ potřebuje záběr třídy, v knihovně je `ph-classroom`.

## 2 · Sektory (místo davu teček v Číslech)

Hlavní pohyb: obtažená pilulka jede seznamem sektorů a pozadí přebírá barvu tématu. Účel: **srovnává**.

- Vlevo seznam pěti oblastí velkým písmem, jako str. 8 manuálu. Aktivní řádek obtáhne **pilulka 2 px v barvě inkoustu**, která mezi řádky přejede (`EASE.inOut`, `DUR.m`).
- Vpravo kruh s fotkou oboru. Další fotka se odkrývá zdola uvnitř kruhu **plynule se scrollem** v poslední třetině každého sektoru (`inset(100% 0 0 0)` → `inset(0)`), jako reference. Pilulka, barva a číslo se přepnou, když je nová fotka z poloviny venku.
- Pozadí sekce: světlý odstín barvy tématu (88 % bílé + 12 % barvy), barva v plné síle jen na prstenci kruhu. Text zůstává inkoust, kontrast AA.
- Číslo se dopočítá (`counter`), pod ním věta ze stávajícího `sectorBreakdown.detail` a zdroj s obdobím **Výzvy 1998–2024**.
- Barvy (jen návrh z manuálu, bez vazby na sektor): Vysoké školy #007fc7, Mládež #f59d2d, Odborné #689f38, Školy #5dbfbe, Dospělí #e86f6f.
- **Reakce:** klepnutí nebo klávesa na řádku skočí na sektor. Kruh se lehce nakloní ke kurzoru (±6°, perspektiva).
- **Mobil:** seznam nahoře jako pilulky v řadě, kruh pod ním, stejné barvy. Stopa 5 × 80 svh.
- **Omezený pohyb:** statický seznam s čísly, barevné prstence bez pohybu.
- **Ostatní číselné scény** (879, 452 900, 86 ze 100, 489 700) dostanou čistou typografii; 86 ze 100 jako prstenec vyplněný z 86 %. Pandemie: čistý sloupcový graf. Mimo tento prototyp.

## 3 · Linka (místo vln teček na konci příběhů, „Další tečka je tvoje“ a odpočtu)

Hlavní pohyb: jedna modrá linka se kreslí scrollem, udělá jednu smyčku a vede dál. Účel: **spojuje**.

- Linka vyjde z kruhu Jany, projde jednou smyčkou (cesta, která pokračuje), mine kruhy dalších příběhů a skončí u **prázdného kruhu „Tvůj příběh“** s výzvou Zapoj se.
- Kreslení a hlava linky lineárně se scrollem (`ease: none`), jako reference. Kamera (celé SVG) sleduje hlavu `quickTo` 1 s `expo`. Přiblížení 1 → 1,35 → 1 (`sine.inOut`).
- Tah 4 px `--c-eu-blue`, kulaté konce, hlava je dutý kroužek. Žlutá jen jeden bod: „jsi tady“ (gramatika Trasy).
- **Reakce:** prázdný kruh na konci se magneticky natáčí ke kurzoru nebo prstu (pružina). Linka se kurzoru nevyhýbá, kamera se k němu mírně nakloní (±2 %).
- **Odpočet:** prstenec kolem prázdného kruhu je rok od 39. do 40. narozenin (15. 6. 2026 → 15. 6. 2027). Uzavřená část = uplynulé dny, každou půlnoc o den víc. Text zůstává ze specu 031.
- **Mobil:** linka svisle, smyčka uprostřed, kruhy střídavě vlevo a vpravo, popisky vedle kruhů. Kresba je vyšší než telefon, proto kamera sleduje hlavu linky celou dobu.
- **Text:** „Co pokračuje dál“ a „Další příběh je tvůj.“ (místo „Další tečka je tvoje.“). Výzva Zapoj se a odpočet přijedou s linkou na konci.
- **Omezený pohyb:** linka celá nakreslená, bez kamery.

## Výjimky z DESIGN.md (schválené 27. 12. 2026)
1. **Odstranění teček** ze specu 029 (D-042) na všech deseti místech. Mapa a příběhy beze změny.
2. **Barvy témat z manuálu** jako světlé pozadí sekce Sektory. Dosud jen modrá a žlutá.
3. **Kruhová fotografie** jako hlavní motiv úvodu (kruh z manuálu, ne efekt).
4. Délky stop: Kruh 330 svh, Sektory 450 svh (telefon 420 svh), Linka 280 svh (telefon 260 svh). Žádný pin GSAP, jen CSS sticky a nativní scroll. Sektory a Linka jsou proti návrhu delší o 50 svh a 20 svh, aby poslední sektor a výzva měly čas na čtení.

Bez nové závislosti. Kreslení přes `stroke-dashoffset` a `getPointAtLength`, ne placený plugin.

## Soubory v produkci
- Kruh: `components/circle/BeforeAfter.*` místo `components/impact/ImpactChain.*`.
- Čísla: `components/numbers/Numbers.*` (879, 452 900, graf 2014–2024, 86 ze 100, 489 700) a `components/numbers/Sectors.*` místo `components/dots/DotNumbers.*`.
- Linka: `components/line/OnwardLine.*` (úvod, místo „Další tečka je tvoje“ a `future/Countdown.*`), `components/line/LoopLine.*` (konec příběhu místo `dots/Ripple.*`, patička místo davu v `layout/FooterStream.tsx`), geometrie smyčky `lib/line.ts`.
- Smazáno: `components/dots/`, `components/impact/`, `future/Countdown.*`, `lib/dots.ts`, `lib/gl/crowd.ts`. `lib/gl/core.ts` zůstává pro mapu.
- QA: `scripts/qa-site.mjs` (Kruh, Čísla, Sektory, Linka, konec příběhu, patička), 8 velikostí, omezený pohyb, klávesnice.

## Prototyp
`docs/era40-ai/prototypes/032-kruh-sektory-linka/index.html` (statický server z kořene repozitáře, GSAP z `web/node_modules`). Parametr `?reduced=1`.

Ověřeno 27. 12. 2026 v Chrome (Playwright), 1440 × 900 a 390 × 844, normální i omezený pohyb:
- 0 chyb konzole, 0 vodorovného přetečení,
- Kruh: lupa sleduje kurzor, rychlý scroll přes celou stránku a zpět skončí v úplném koncovém stavu,
- Sektory: klik i klávesa Enter skočí na sektor, odkrytí fotky jde se scrollem tam i zpět,
- Linka: kamera, odpočet (170 dní k 27. 12.), výzva na konci.

Neověřeno: skutečný telefon (dotyková lupa, výkon), Lenis a integrace do webu.
