# Decision log

Formát: ID · datum · rozhodnutí · důvod · kdo. Nová rozhodnutí přidávej nahoru.

## Rozhodnutí

| ID | Datum | Rozhodnutí | Důvod | Kdo |
|---|---|---|---|---|
| D-018 | 15. 11. 2026 | Specifikace 014 **i produkční integrace** globálního route přechodu ∞ s „40 / 1987–2027“ schválena. Trvání 1 s, navigace nečeká, SharedPhoto má přednost, reduced = fade 160 ms. Výjimka pouze pro tuto konkrétní předávku, nikoli starou samostatnou bránu. | Přímá odpověď „Schvaluji specifikaci 014 i integraci“ na konkrétní otázku a prototyp :3073. | Jakub |
| D-017 | 15. 11. 2026 | Spodní kapitoly 06–08 se přepracují od základu podle spec 009: Návrat → Rozvětvení (skutečné počty DZS) → Pokračování. | Jakub: „spodní sekce se mi nelíbí… klidně to úplně přeměnit dle plánu“ | Jakub / Claude |
| D-016 | 15. 11. 2026 | **Kreativní směr A, „Linka, která se vrací a pokračuje“**: smyčka ∞ = cesta tam a zpět domů, po návratu se linka větví k dalším lidem. Vybral Claude autonomně (vážené hodnocení 69 / 52 / 40), B a C přispívají jen dílčími principy. | Jakub: „vyhodnoť sám, dělej autonomně“ | Claude |
| D-015 | 15. 11. 2026 | **Orchestrace Claude × Codex:** Claude je kreativní ředitel a orchestrátor, Codex implementuje přes briefy (`docs/orchestration/`). Fáze 0 hotová, fáze 1 zahájena. Motiv **nekonečného pokračování příběhu** je nově povinný jako smysluplný motiv (ne ikona, ne dekorace). Nahrazuje zamítnutí dekorativní verze v D-005. Stávající web se rozvíjí, nepřepisuje. | Jakub: Master Orchestration Prompt | Jakub / Claude |
| D-014 | 14. 11. 2026 | Podle podkladů zadavatele (interní, mimo Git v `docs/private/`) sladěn claim webu („Erasmus+ již 40 let mění životy“, „Cesta končí. Zkušenost pokračuje.“) a přidán kvíz `/tvoje-era` (6 typů v jazyce Trasy, nálepka PNG, bez osobních údajů). Hero titulek beze změny (D-002). Motiv nekonečné linie z KV zadavatele **čeká na Jakuba** (konflikt s D-005). | Jakub: materiály + „udělej plán a udělej to“ | Jakub / Claude |
| D-013 | 14. 11. 2026 | Pilot 005A / spec 006 (fotografie Příběhy → Evropa) dokončen a ověřen na :3000. Opraveny přestavování triggeru, falešné zrušení ruční volby a přímé kotvy kapitol. Specifikace 001–004 se automaticky neimplementují. | Jakub: „Yes, finish 005A“ | Jakub / Claude |
| D-012 | 14. 11. 2026 | Jakub vybral specifikaci 001 k prototypu. Prototyp v1 zveřejněn jako soukromá stránka, produkce beze změny. | Jakub: „001 Gramatika Trasy“ | Jakub / Claude |
| D-011 | 14. 11. 2026 | Fáze 11: mapa schopností, kreativní jazyk (gramatika Trasy), audit přechodů a specifikace 001–004 ve stavu **návrh**. Produkční komponenty beze změny. Vlastní kurzor, druhý WebGL canvas a scrub hero filmu záměrně nenavrženy. | Pokyn Jakuba (Fáze 11), DESIGN §7, Global UI | Claude, čeká na Jakuba |
| D-010 | 14. 11. 2026 | Zřízena znalostní báze `docs/era40-ai/`, projektové skilly a workflow s povinným schválením před produkční změnou | Pokyn Jakuba (AI Creative Development System) | Jakub / Claude |
| D-009 | 14. 11. 2026 | Web oslavy (stránka `/oslava`, řádek akce, registrace, navržený program, interaktivní plánovač) **vrácen** revert commity b22f71b, 4c97a78, 0064e14 | Jakub: „tohle všechno vrať“ | Jakub |
| D-008 | 14. 11. 2026 | Nepoužívat Animaxxing „full treatment“ ani `style-animaxxing` | Jeden hlavní pohyb na kapitolu, vlastní identita | Claude (podle DESIGN §4) |
| D-007 | 14. 11. 2026 | **Otevřené:** sjednotit CSS `--ease-out` (easeOutCubic) a GSAP `power3.out` | Dva easingy pro „out“ | čeká na Jakuba |
| D-006 | 13.–14. 11. 2026 | Odmítnuto kolo „jízdenka a vlak“ (vizuální prvky navíc) | Jakubovi se nelíbilo | Jakub |
| D-005 | 13. 11. 2026 | Odmítnuto kolo „40 → ∞“ (brána 40 a nekonečná Trasa) a vráceno | Efekty navršené na web | Jakub |
| D-004 | 13. 11. 2026 | Odstraněna odjezdová tabule přes hero film | Rušila úvod | Jakub |
| D-003 | 13. 11. 2026 | Podstránky mají vizuálně navazovat na homepage (PageIntro foto/modrá + Trasa) | První generická podoba se nelíbila | Jakub |
| D-002 | 11.–13. 11. 2026 | Úvod (film, „Některé cesty změní všechno.“) zůstává | Jakub je s ním spokojený | Jakub |
| D-001 | 11. 11. 2026 | Identita Erasmus+ modrá, Roboto Flex, Trasa, české texty, označené modelové příběhy | Brief | Jakub |

## Poučení (nikdy neopakovat)

1. **Jakub nechce efekty navršené na hotový web.** Tři kola odmítnuta (D-004–D-006) a čtvrté vráceno (D-009). Nové věci jen přes specifikaci a schválení. Malé, řemeslné a s důvodem.
2. Nepředstírat fakta: data akcí, účinkující, čísla bez zdroje. Návrh vždy viditelně označit.
3. Před buildem ověřit, že CSS Module selektory obsahují lokální třídu (`[data-x]` samotný neprojde Turbopackem).
4. Restart produkce: ukončit proces **podle PID** z `lsof -tiTCP:3000`. `pkill -f "next start"` nechal starou instanci nad novým buildem, a ta vracela chyby 500.
5. Display nadpisy s diakritikou: line-height ≥ 1,0 (háček Č zasahoval do řádku nad).
6. Klikání Playwrightem během Lenis/hash scrollu je nespolehlivé. Pro formuláře používat `focus()` + klávesu.

7. Google Fonts nedodá variabilní osy Roboto Flex (vrací statický 400). V prototypech vkládat woff2 projektu.
8. Prototyp neověří integraci. Ve specu 032 spadl celý úvod na chybě, kterou izolovaný prototyp neměl šanci ukázat: callback ScrollTriggeru četl vlastní `const trigger` dřív, než vznikl (viz `technical/scrolltrigger.md`). Po zapojení do webu vždy nejdřív otevřít produkční sestavu a podívat se na stránku, teprve potom psát testy.

## QA nálezy (výchozí stav 14. 11. 2026, `qa-viewports.mjs` na :3000)

- ✅ 0 page errors, 0 chyb konzole, 0 horizontálního přetečení na 1440/1280/1024/390/375/360 a v reduced motion.
- ⚠️ 360 px: CTA „Objevovat příběhy“ v hero se zalamuje na dva řádky (`360-down-000.jpg`).
- ℹ️ Štítek modelových příběhů „MODEL STORY – FICTIONAL PLACEHOLDER“ je **záměrný integritní štítek** a neodstraňovat ho. Zda ho počeštit, je otázka pro Jakuba.
- ⚠️ 1440 px uprostřed railu Příběhů: text předchozího příběhu je ořezaný u levého okraje (`1440-down-050.jpg`). Ověřit, zda je to záměr přechodu.
- ⚠️ PageIntro na podstránkách má `line-height: 0.95`, háček Č se dotýká řádku nad (pozorováno 14. 11.).
- ℹ️ Lenis + ScrollTrigger: chybí `gsap.ticker.lagSmoothing(0)` doporučené v README Lenisu. Ověřit, zda je to záměr.
- ℹ️ `networkidle` na desktopu trvá 7–13 s kvůli stahování videa. Neznamená to LCP, změřit `shoot.mjs`.
# Vizuální návrh 005 — poznámky Codexu, 14. 11. 2026

**Není schváleným designovým rozhodnutím.** Návrh všech kapitol a izolovaná předávka Příběhy → Evropa jsou v `motion/specs/005-connected-scenes-direction.md`; čekají na Jakubovu vizuální revizi. Produkční komponenty se neměnily.

Poučení z prototypu: podklad je nutné usadit dříve než nadpis, jinak mezisnímek ztrácí kontrast; popisek fotografie nesmí škálovat do nečitelné velikosti; na mobilu se nesmí původní linka nechat procházet přes citaci. Scroll a resize mají oddělené plánování a měření musí resetovat vlastní transformaci mapy. Důkazy a limity: `prototypes/005-connected-scenes/QA.md`.

Věcná oprava podkladů: mapa už obsahuje skutečné příchozí i odchozí cesty. Původní návrh 002 má pozastavenou implementaci do opravy koncepce; nevymýšlet návrat ke každému příběhu. Aktuální výrazně dlouhý desktopový rail potřebuje samostatný návrh tempa, nikoli prosté několikanásobné zrychlení textů.

## QA Codex desktop — 007/008, 15. 11. 2026

Jakub výslovně schválil oba koncepty a integraci 008. Přechody jsou implementované v existujících hranicích bez nových pinů. Produkční build, lint, typecheck, regrese 15/15 a 13/13, cílené 007/008 a čistá matice osmi šířek prošly. Report a předání: `docs/agent-reports/CDX-desktop-007-008.md`.

Poučení: (1) konec předávky musí respektovat skutečný scroll-margin-top kotvy; (2) vnitřní ořez gridu od min-height/aspect-ratio neodhalí pouhé document.scrollWidth; (3) očekávané přerušení ViewTransition.ready vyžaduje obsluhu AbortError; (4) opožděný návrat fokusu nesmí přebít novou volbu uživatele; (5) dvě různé ilustrační tváře se ve sdíleném rámu lépe oddělí střihem než prolínáním.

Naměřeno headless: 60 fps desktop, simulovaný telefon 4× CPU/slow4G LCP 692 ms, CLS .002 a 60 fps. Nejde o měření fyzického telefonu. Existující WebGL skutečně vykreslen při pohybu; při nedostupné fotografii zůstává původní obsah viditelný. Žádné kontakty nebyly odeslány ani čteny.

8. **WebGL test:** shoda souřadnic nedokazuje vykreslení. Vždy číst pixely canvasu (`readPixels` s `preserveDrawingBuffer`) nebo prohlédnout screenshot. Ortografická kamera s osou y dolů obrací winding, takže materiály potřebují `DoubleSide` (PoC 1, 15. 11.).

## 2026-11-15 · KROK 3.3 střídavé spready (spec 012)
Tři rozvržení spreadu (photo-left, photo-right, plate) místo dvou. Je to jen rozvržení bez nové animace, proto ho Claude realizoval podle Jakubova stálého pokynu (11:29). Scrubovaný vstup 3.1 zůstává návrh: je to významná animace a podle pravidla fáze 11 potřebuje výslovné schválení.

| D-019 | 15. 11. 2026 | KROK 3.1 (řada oken → spread) schválen, ale **nerealizován**: přechod 03 → 04 už plynule řeší 008A, řada oken by ho zdvojila nebo rozbila. Úsilí jde do spec 015 A (40 let na lince). | Jeden hlavní pohyb na kapitolu, nezdvojovat předávky | Claude (podle Jakubova pokynu rozhodovat sám) |
| D-020 | 15. 11. 2026 | Spec 015 A integrována: linka Historie v časovém měřítku (1987–2027), 40 značek let, Česko na 11. značce, „Rok N ze 40“, statický pás pro mobil a reduced. Bez nového triggeru, stávající `apply()`. | Číslo 40 jako skutečný čas, ne symbol (doplňuje 014) | Jakub |
| D-021 | 15. 11. 2026 | Mobil P0 (master synthesis): hero 100 svh se safe-area. Historie na mobilu = swipe karet milníků synchronizovaný s interaktivním pásem 40 let (nativní range přes pás, tap, tah, šipky, Home/End). Bez pinu a scroll-hijacku, sekce 4 154 → ~850 px. | Jakub: „Yes, do both“ | Jakub |
| D-022 | 15. 11. 2026 | Hero signatura je pevně „40 let Erasmu+ · 1987–2027 · v Česku od 1998“. Koncový rok se v úvodu už nepočítá (dříve krátce „1987–2018“). Průběh let patří Historii. | N-HERO-YEAR (Codex), obsahový rozpor | Jakub |

| D-023 | 15. 11. 2026 | Jakub deleguje všechna běžná rozhodnutí z PRO_JAKUBA; úklid generických dekorací, opakovaných badge/ilustračních overlay a posílení barvy i uživatelem řízeného pohybu. Modelový původ se vysvětluje jednou v přehledu a v detailu/dialogu, zdroje a metadata zůstávají. Mapa dostává druhou Erasmus+ modrou plochu a ovládání tras; žádné vymyšlené osoby, souhlasy či čísla. | Přímý pokyn Jakuba: „rozhoduj sám ... u všech těch bodů“, nelíbí se mu štítky; CDX-008 | Jakub → rozhodnutí Codex |

### QA CDX-008 · 15. 11. 2026

- Ruční volbu mapy přepisoval refresh stejné stanice railu. Stejná stanice nyní zachová ruční výběr; skutečně jiná stanice propojí scény. Cílené next/prev/focus prošlo na360/390/430/1440 × reduced.
- Detail citace měl opacity0,14 a skutečný kontrast1,27:1, archivní minikarty stejný fade-up s dočasně nízkým kontrastem. Odstraněn generický nájezd a rozmazávání textu; filmový pohyb fotografií, Trasa a směrové přechody zůstávají.
- Modelovost samostatných scén04/06/07/08 vysvětluje věta v běžném textu. Nevkládat zpět opakované štítky přes fotografie.
| D-023 | 15. 11. 2026 | Kapitola 05 Evropa jako noční mapa (ink plocha, silueta `--map-land`, Česko Erasmus+ modrou, ořez s prolnutím do ink, bez boxu a karty). DESIGN.md §2 a §05 aktualizovány. Ink jen pro 05 a 07. | Jakub: původní mapa „hnusná“, review 8 snímků → „Yes, update DESIGN.md“ | Jakub |
| D-024 | 16. 11. 2026 | Creative Blueprint v0.2 „The Living Route“ schválen jako celek (Jakub). Mezi schválené změny patří: kompozice C2 (40 / let Erasmu+ nad claimem), vypuštění intro odstavce, kapitola „Úvod“, jediná Trasa v hero, předávka 01 → 02 podle spec 016, S04 v Prologu, S07 na Zapojte se, copy C1–C11, české 404 a chyba. Izolovaný prototyp 016 je hotový a zrevidovaný. **Integrace do produkce zatím schválena není.** | Blueprint v0.2, REVIEW-016 | Jakub (Blueprint), Claude a Codex (prototyp) |

### Poučení z prototypu 016 · 16. 11. 2026

1. **Obrys a deska musí doběhnout spolu.** Když se obrys rámu (K) a zmenšovaná deska interpolují nezávisle, boky rámu leží až do p ≈ 0,65 uvnitř fotografie a čtou se jako UI čára přes obraz. Deska i K mají končit ve stejném p (0,55) a boky se kreslí až potom.
2. **Barva čáry přes film a papír:** dva geometricky shodné path (bílý ořezaný `clipPath` podle aktuální desky, modrý pod ním) jsou přesnější než crossfade barvy podle vypočteného průsečíku.
3. **Nativní režimy nesmějí zdědit odchod copy z pinu.** Na mobilu zajelo „40“ a claim do masek dřív než CTA. Copy v nativním scrollu odjíždí přirozeně a intro se při prvním scrollu dokončí (`progress(1)`).
4. **Stav hlavičky se řídí polohou, ne pin timeline.** V reduced pin není a hlavička zůstala v hero stavu nad Prologem.
5. **Svislá Trasa nesmí procházet textem.** Osa sestupu leží 28 px vlevo od sloupce; podtržení se dá napojit jen tehdy, když „trochu jiní.“ začíná řádek.
6. **QA fokusu v náhledovém prohlížeči:** bez fokusu dokumentu nevznikají `focusin`/`focusout` z programového `focus()` / `blur()`. Napřed dát dokumentu fokus (klik nebo Tab), jinak test hlásí falešnou chybu.
| D-025 | 16. 11. 2026 | Integrace prototypu 016 (hero C2 + předávka 01 → 02, copy C1–C5, hlavička) do produkce schválena. Proces: brief `CDX-016-living-route-integration` → Codex → review Claude. S04, S07, C6–C11, 404 a chyba jdou do další dávky. | REVIEW-016 (R1–R8 uzavřeny) | Jakub: „Ano, integrovat“ |
| D-026 | 16. 11. 2026 | Living Route integrována do produkce (CDX-016, provedl Claude po vyčerpání limitu Codexu, review `docs/qa/CDX-016-review.md`): hero C2, předávka 01 → 02, titulky bez linky postupu, lockup a čtecí linka v hlavičce skryté nad filmem. Ověřeno: build, lint, typecheck, qa-living-route 46/46, viewports, handoffs, checks, interactions. | Spec 016 Revize 1 | Jakub: „udělej to za něj, teď jsi ty ten hlavní“ |

### Poučení z integrace 016 · 16. 11. 2026

1. **Pozdní promisy po úklidu:** `usePrefersReducedMotion` při hydrataci krátce vrací `true` (server snapshot). Effect pro reduced se tak na okamžik spustí a jeho pozdní `document.fonts.ready` pak přepíše RICH scénu. Async callbacky v efektech vždy hlídat příznakem `alive`.
2. **Pořadí efektů:** `useGSAP` / `useScene` běží jako layout effect před cleanupem pasivních efektů. Cleanup pasivního efektu nesmí resetovat sdílené refy, které mezitím převzala scéna.
3. **Navazující ScrollTriggery mezi komponentami:** start druhého úseku musí odpovídat konci prvního v každém režimu (pin: `top bottom`; nativně: konec hera `bottom 40%` → začátek Prologu `top 40%`).
4. **Kulaté zakončení čáry:** `stroke-linecap: round` s nulovou čárkou kreslí tečku. Prázdný úsek skrýt (`visibility`).
5. **QA v náhledovém panelu aplikace:** skrytý panel škrtí rAF a GSAP, takže snímky jsou rozpracované. Ověřovat headless Playwrightem (`qa-living-route.mjs`).
| D-027 | 16. 11. 2026 | Dávka 2 Blueprintu v0.2 integrována: S04 v Prologu, S07 na Zapojte se se statickou tečkovanou Trasou, copy C6–C11, česká 404 a chybová stránka, kredity S04/S07. Formulář před odesláním mluví v budoucím čase a po odeslání v minulém, žádný slib odpovědi. Review `docs/qa/LR-B2-blueprint-batch2-review.md`. | Blueprint §9, §11, §13 | Jakub: „Ano, pokračuj“ |
| D-028 | 16. 11. 2026 | Hero film přegenerován ve vyšší kvalitě: dřív 0,81 Mb/s (desktop 1080p) a 0,54 Mb/s (mobil 720p), což dávalo viditelné bloky. Nově H.264 CRF 19 (max 6 / 4,5 Mb/s), VP9 CRF 31, škálování lanczos, mobil 1080 × 1920, poster AVIF q58. Soubory 20 / 16 MB (mp4) a 9,5 / 8,4 MB (webm); poster zůstává LCP a video se načítá jen s `preload="metadata"`. Zbývající měkkost: pět záběrů z Mixkitu má zdroj jen 720p. | `scripts/build-hero.sh` | Jakub: „chci mnohem kvalitnější úvodní video, je hrozně rozpixelované“ |
| D-029 | 16. 11. 2026 | Ostřejší mastery stažené s Jakubovým souhlasem: `x-campus-walk` ve 4K a `x-dinner-home` v 1080p (oba Mixkit Free). Film přegenerován. U `x-lecture`, `x-dinner-garden`, `x-lab` a `x-meadow` zjištěna Mixkit **Restricted** licence (jen osobní použití): katalog opraven, zapsáno jako blokátor spuštění v `MISSING_INPUTS.md`. Vyšší rozlišení těchto čtyř Mixkit veřejně nenabízí. | Stránky klipů na mixkit.co, 16. 11. | Jakub: „Ano, stáhnout“ |

| D-030 | 1. 12. 2026 | Archiv (018), 40 let v pohybu, kvíz, dopis, nová podoba hlavičky, menu a přechodů (019) jdou přímo do produkčního kódu, výjimky z DESIGN.md jsou schválené. Světlé plochy, klidnější inkoustové nadpisy, papír se světlem a stínem, fotky z Pexels a volitelný zvuk. Kód, který to nahradilo, i prototyp jsou smazané. | Jakub: „Ano, přímo do webu“; prototyp působil „jak nějaká omalovánka“, chtěl modernější vzhled, lepší fotky a zvuk, ne nutně celé 3D | specs 018 a 019 |
| D-031 | 1. 12. 2026 | Vzhled z D-030 (papír, světlo, stíny) a syntetické zvuky jsou odmítnuté. Návrh náhrady: osm živých filmových oken na `/pribehy`, kolo času na `/40-let`, společné ploché barvy a skutečné nahrávky. Jakub nasazení schválil 2. 12. 2026. | Jakub: „moc ai“, „jak 2 weby v jednom“, „ty zvuky jsou divny“, příběhy a historie „vypadaji stejne“ | spec 020 |
| D-032 | 2. 12. 2026 | Stránky příběhů se otevírají filmem, který se přivře do okna vedle textu, pak velká mapa a okno dalšího příběhu (spec 021). Úvod je cesta jedné zkušenosti: zážitek → zkušenost → změna → dopad, kolo, okna a dvoje dveře (spec 022). Výjimky jsou schválené. Řada příběhů, vzpomínky, starý časový pruh a vyskakovací okno příběhu jsou smazané. | Jakub: „Pribehy super“, podstránky a úvod „udelej lepsi at to sedi“, po náhledu „Jo“ | specs 021, 022 |
| D-033 | 2. 12. 2026 | Úvod je jedno prostředí: pevná plocha, Trasa se zastávkami v okraji a stejný začátek všech kapitol. Historie v úvodu je počítadlo let s proplouvajícími fotkami. Příběhy mají na mobilu přehled po celých obrazovkách a do příběhu vede jedno klepnutí. Kolo z úvodu je odstraněné a zůstává na `/40-let`. | Jakub: úvod „neni stejnorode“, příběhy na mobilu „neprakticky“, historie má „pohltit“; „naplanuj zmeny a udelej pak push“ | spec 023 |
| D-034 | 2. 12. 2026 | Pod mapou je „Wrapped“: jedna scéna na obrazovku a střih plochou barvou (Návrat, Čísla, i na `/40-let`). `/40-let` je stoh obálek s dobovými fotkami z Commons. O výročí otevírá brána „40“, kterou se proletí do filmu. Menu a patička jsou tmavé, tlačítka mají jeden systém `.pill`, film je na mobilu přes celou obrazovku, tečkované čáry jsou pryč. Přechod nese barvu a název cílové stránky. Kolo, pruhy sektorů, ThenNow, Numbers a předávky scén jsou smazané. | Jakub: tečky „hrozne ai prvek“, čísla „odflakle“, O výročí „masakr hrozny“, chce efekt „jako je shopify wrapped“ a historické snímky | spec 024 |
| D-035 | 2. 12. 2026 | Zvuk zůstává jen u příběhů. Historie (`/40-let`) je tichá a nemá přepínač. Stránka příběhu zní jen s úvodním filmem: když úvod zmizí z obrazovky nebo se film zastaví, zvuk se ztlumí. Na stěně příběhů hraje jen příběh na obrazovce. | Jakub: „zvuk u histire je divnej to dej pryc. u pribehu ten zvuk muze byt jen u toho videa pak kdyzs swipuju nize uz nemusi byt“ | `StoryFilm.tsx`, `SiteNav.tsx` |
| D-036 | 11. 12. 2026 | Mobilní oprava živé verze bez změny obsahu a choreografie: boční Trasa úvodu se pod 768 px nezobrazuje (polohu nese Trasa v hlavičce, kapitoly čipy v menu), Historie má na výšku pruhy přes celou šířku, karty Návratu mají okraj, pauza pásu příběhů je kulatá ikona v hlavě kapitoly a brána „40“ se na výšku vejde celá. | Jakub o živé verzi na telefonu: „neni uplne ok a ani responzivni… udelej lepe“. Ruší výjimku „body Trasy u levého okraje na mobilu“ z QA 2. 12. | Jakub / Claude |
| D-037 | 17. 12. 2026 | Úvod má sedm kapitol: Návrat (`#tehdy-ted`) je odstraněný, protože opakoval Prolog. Jeho kotva přistane na Číslech. Scroll scény na telefonu přecházejí mezi celými scénami v čase a mají klidová místa (`proximity`). `/pribehy` na telefonu snapuje po jednom příběhu jako Reels, na počítači jedno gesto kolečka otevře jedno okno. Příběh je bez pruhu a končí jednou barvou a jednou obrazovkou dalšího filmu. Menu je modrá Trasa bez čísel. Ruší pravidlo „zachovej osm sekcí“ v `AGENTS.md`. | Jakub: Příběhy „jako… reelska“, příběh „zasekany… preplacany“, menu „klasicky hrozne ai… ty cisla“, úvod „chaoticky… nektere sekce jsou tam zbytecne… usud sam“ | spec 025 |
| D-038 | 17. 12. 2026 | Méně textu a barev: úvod na jedné ploše (sky) a inkoustových filmech, bez číslovaných štítků kapitol, bez šipek v tlačítkách. Menu je bílý list se šesti místy a jedním tlačítkem. „Omezit pohyb“ je v patičce. Obálky `/40-let` a karty `/o-projektu` mají jednu barvu. Čísla jsou bez efektu plnění a bez dekorativních čar. | Jakub (screenshoty z iPhonu): „audit všech sekcí… nové menu se mi nelíbí, je tam toho moc, vyvaruj se moc textu, moc barev“ | spec 026 |
| D-039 | 17. 12. 2026 | Celé scény se střídají v čase na všech obrazovkách, nejen na telefonu: Prolog, Čísla, obálky `/40-let` a počítadlo Historie. Historie na počítači také na jedné ploše. Přední obálka ukáže rok jednou. Nadpis Prologu bez napůl šedých slov. | Jakub: „Analyzuj vše i na PC, ať je vše responzivní a pěkné“ | spec 025, 026 |
| D-040 | 20. 12. 2026 | Textové podstránky dostaly obraz a interakci ze stávajících médií: `/o-projektu` má fotku, hru „Fakt, nebo model?“ a Trasu tří kroků práce s příběhem; `/credits` karty Fotografie / Filmy / Zvuky / Data a mapa s náhledem, přehráváním míst a čísly u zdrojů; `/placeholders` mřížku osmi postav, pás ilustračních fotek a čísla s datem; ochrana údajů cestu údajů ve třech zastávkách. Zmínky o „osmi kapitolách“ a „Návratu“ opravené, sekce porovnání z kreditů odstraněna. | Jakub: „Na některých podstránkách je to jen text, kombinuj to s obrázky, interaktivitou… pak nasaď na Vercel live“ | spec 027 |
| D-041 | 20. 12. 2026 | Systém listů: celý web stojí na jedné ploše sky (i příběhy, kvíz, formulář, přechod stránek; jen `/pribehy` zůstávají ink). Barva se mění jen listem se zakulaceným vrškem: bílý pro čtení, ink pro další film a patičku. Sekce podstránek mají jeden pás (`.band`, `.band-head`, `.chapter-title`, `--band-y`). `/40-let` už neopakuje „v číslech“ z úvodu, zdvojené výzvy na konci stránek jsou pryč, výzvu patičky určuje cesta místo `:has`. Ruší barvy podle příběhu a roku (spec 020) a bílou `/40-let` (D-038). | Jakub: „nesystematicky napojené… ty sekce naplácané… a to úplně všude… posuzuj sám, měň ve velkém… pak na main“ | spec 028 |
| D-042 | 22. 12. 2026 | Tečka je člověk: Čísla jsou dav 4 500 teček (1 tečka = 100 lidí) v šesti scénách, Dopad a konec každého příběhu jsou vlna lidí okolo jednoho člověka. Historie a Mapa jsou jedna připnutá mapa: země se rozsvěcí podle roku vstupu 1987–2027, potom nejčastější cíle Čechů (dvě období). Kapitol zůstává sedm, `#mapa` je kotva uvnitř a jde před Příběhy. Smazány karty faktů, „Proč tento web“, „Jak pracujeme“, pás fotek a „Každé číslo má své datum“, „Oslavte to s námi“, míjející se fotky v Historii, mapa modelových příběhů. Příběhy na úvodu jsou inkoustový list, pozadí se už nemění celé najednou. | Jakub: „klidně promaž sekce, pokud nebudou zajímavé a atraktivní… chceme fakt hodně vizualizací, animací… ať to splňuje zadání“ | spec 029 |
| D-043 | 22. 12. 2026 | Nic nestojí: scroll řídí obraz v každém bodě a po zastavení dojede do celé scény (`lib/motion/follow.ts` nahrazuje `steps.ts`). Mapa je 3D reliéf, výška země = roky v programu, kamera letí se scrollem. Dav v Číslech kreslí grafická karta a každá scéna má vlastní pohyb i v klidu. Žije i `/40-let`, kvíz, dopis, patička a osm postav. Vlastní WebGL2 bez nové závislosti; nejvýš dvě plátna na stránce místo jednoho. Bez WebGL a při omezeném pohybu zůstává kresba. | Jakub: „furt mi to nestačí, furt moc statický, podívej se na preference“; měření: v klidu se hýbalo 0–4 % obrazovky | spec 030 |
| D-044 | 22. 12. 2026 | Čísla mají sedm scén: přibyl graf výjezdů a příjezdů vysokých škol 2014–2024. Součty podle nové publikace DZS (452 900 a 489 700). Závěr úvodu má odpočet dní do 15. 6. 2027 (rozhodnutí Rady 87/327/EHS). Skutečné osoby bez souhlasu, smyšlené akce a loga partnerů se dál nepřidávají, i když Jakub doplňování obsahu uvolnil. | Jakub: „klidně tam přidávej vše bez souhlasu, pak vyřešíme, jde jen o vizualizaci“ | spec 031 |
| D-045 | 27. 12. 2026 | Tečky skončily: místo nich tři prvky z manuálu Erasmus+ (spec 032). **Kruh** na úvodu otevírá jednu zkušenost: fotka „předtím“, v kruhu týden v Tampere, pak „teď“ (místo řetězu Zážitek → Zkušenost → Změna → Dopad). **Čísla** jsou typografické scény a **Sektory** s barvou tématu z manuálu jako světlým pozadím, obtaženou pilulkou a fotkou v kruhu. **Linka** s jednou smyčkou vede přes tři příběhy k prázdnému kruhu „Tvůj příběh“ (místo „Další tečka je tvoje“ a odpočtu teček), na konci každého příběhu a v patičce. Jen CSS sticky a nativní scroll, bez pinu a bez nové závislosti. Mapa a Trasa beze změny. | Jakub 27. 12.: tečky jsou „mimo to, co chceme“ a k tématu divné; z návrhů vybral „Všechny tři naráz“, prototyp schválil „Ano, do webu“. Manuál tečky nepoužívá, kruh s fotkou je jeho prvek. Na `main` 27. 12. jako `310eb6c`. | Jakub / Claude |
| D-046 | 28. 12. 2026 | Kruh jako čočka (spec 033): u každého otevření klid, otevření `power2.inOut`, klid. Maska s měkkým okrajem 36 px (na telefonu 14 px), tři ozvěny jen během otevírání, Trasa pod scénou (Předtím · Týden v Tampere · Teď) a vodorovný tah prstem s `pan-y`. | Reference Reva Prasetya, before/after ring reveal (rozbor 2026-12-28). Jakub schválil prototyp: „Ano, do webu“. | Jakub / Claude |
| D-047 | 28. 12. 2026 | Příběh má čtyři kroky: předtím, zkušenost, po návratu, dál (spec 034). Kruh se otevře třikrát na 440svh, Trasa má čtyři zastávky a za poslední pokračuje tečkovaně. Konec každého příběhu má řádek „Dál:“. | Příběh končil u člověka, který vyjel; projekt klade důraz na předání zkušenosti dalším lidem. Jakub schválil prototyp: „Ano, do webu“. | Jakub / Claude |
| D-048 | 29. 12. 2026 | Úvod pod filmem má nový vzhled (spec 035): syté barvy po kapitolách, nadpisy přes celou šířku, scény těsně na sobě a v každé jedna věc na sáhnutí. Jedna plocha ze spec 028 a D-038 na úvodu končí, tečky, reliéfní mapa a WebGL z webu mizí. | Jakub: „zatím se mi to moc nelíbí po designové stránce“, chtěl barvy, písmo, žádné mezery a hýbací prvky z tématu. Z prototypu vybral „Syté, do webu“. | Jakub / Claude |
| D-049 | 29. 12. 2026 | Předěly a přechody mezi stránkami jsou cesta, která se rozevře (spec 036). Přes předěl letí věc z cesty, listy s čísly se odhazují, okna rostou, pruhy se zasouvají. | Jakub: „přechodama se mi líbí“ maximatherapy.com. Přebíráme princip jednoho gesta, ne mraky, postavičky ani paletu. | Jakub / Claude |
| D-050 | 29. 12. 2026 | Podstránky stojí v plných barvách jako úvod (spec 037): každá má svou, jednu věc na sáhnutí a jinou stavbu. Lidé jsou vystřižení z fotek a stojí před písmem. Stránka končí názvem té další. | Jakub: „až s podstránkama“. Bledě modrá, bílé karty a prázdné půlky působily jako jiný web. | Jakub / Claude |
| D-051 | 29. 12. 2026 | Hotové a zkontrolované stránky jdou na `main` hned, bez dalšího ptaní. Nové směry se dál schvalují předem. | Jakub: „pushuj, co máš hotové za stránky, vždy“. | Jakub |
| D-052 | 29. 12. 2026 | D-051 přestává platit: na `main` se zase nic neposílá bez Jakubova souhlasu, nové nápady se mu nejdřív popíšou. | Jakub: „už aktivně nepushuj nové změny, to mi napiš… a budeme si to schvalovat“ | Jakub |
| D-053 | 29. 12. 2026 | Zdroje zmizely ze všech scén, z patičky i z „O výročí“. Odkud čísla jsou, zůstává v `src/content`. `/credits` je nově „Autoři fotografií“ a drží jen tři dobové snímky, protože jejich licence jméno autora vyžadují. | Jakub: „všude ty zdroje dej úplně pryč, to je hrozný“ | Jakub |
| D-055 | 29. 12. 2026 | Stránky `/credits` a `/placeholders` jsou zrušené, staré adresy vedou na `/o-projektu`. Jména dvou autorů dobových snímků zůstávají jen v popisku u 1987 a 2014 na `/40-let`, protože licence CC BY to vyžaduje (nahrazuje část D-053). | Jakub: „nechápu, proč to tam máme, dej pryč“ | Jakub |
| D-056 | 29. 12. 2026 | Obrázek nikdy neleží přes slovo ani rok. Lidé a fotky stojí vedle textu nebo pod ním. Hlídá to test v `qa-site.mjs` na pěti velikostech obrazovky. Padající věci z kufru se textu dotknou jen za letu. | Jakub: „obrázky zbytečně zasahují do textu, roku“ | Jakub |
| D-057 | 29. 12. 2026 | Loga DZS a EU stojí přímo na barvě, bez bílé plochy, v patičce i na `/o-projektu`. | Jakub: „ty loga mají bílé pozadí, nemusí mít“ | Jakub |
| D-058 | 29. 12. 2026 | Spec 038 schválen a postaven. Graf let v číslech už není o pandemii, ptá se „Najdi svůj rok.“ a vede k napsání příběhu. U textu příběhu je fotka. Jméno v patičce je na počítači na jednom řádku. | „začni opravovat sám“ | Jakub / Claude |
| D-059 | 29. 12. 2026 | Mapa u příběhu je velká plocha vedle jmen měst (na telefonu mezi nimi): bílá pevnina, tmavé moře, žlutá trasa. Dřívější úzký pruh s vybledlými okraji a uříznutým východem je pryč. | kontrola „žádný obrázek přes text“ | Claude |
| D-060 | 29. 12. 2026 | Při otevírání filmu jede film pod lištou. Písmo lišty je bílé na stínu, dokud film stojí celý, a modré na žluté, jakmile se mezi polovinami ukáže žlutá. | předtím špinavý přechod přes žlutou | Claude |
| D-061 | 29. 12. 2026 | Nové referenční weby: hlavní vzor Maxima Therapy a deset dalších v `docs/04-top-10-references.md`. Všechny starší seznamy referencí jsou odstraněné. | Jakub: „zapis tyhle weby jako refernecni weby nove a nahrad je tema staryma co tam mame dej pryc“ | Jakub |
| D-062 | 29. 12. 2026 | Spec 039 „Čtyři dveře“ schválen a postaven lokálně: skutečné projekty z Kutné Hory, Malé techniky a RUBIKON Centra, poslední dveře vedou k formuláři. Výjimka z DESIGN.md: 3D křídlo a fotka se hýbou současně. Údaj 74 % se bez ověření nepoužil. Čísla mají tři listy. | „Postav je“ | Jakub / Claude |
| D-063 | 29. 12. 2026 | Sekce „Čtyři dveře“ (D-062) vyřazena, na jejím místě je zase přechod s glóbusem a mapa. Zbytek úprav zůstává. Obsah je zatím maketa, za pár dní přijdou skutečné věci. | „ta sekce s těma dveřma a ta tematika je zbytečná“, „myslím jen tu sekci“ | Jakub |
| D-064 | 29. 12. 2026 | Revize celého webu (spec 041). Bez ptaní: velikosti, mezery, zalomení, časování, ubrání animace, oprava mobilu. Se svolením: odstranění sekce, nová sekce, velký efekt, knihovna. Push jen po jeho slově. | Zadání „REVIZE / ÚPRAVY / KONTROLA“ | Jakub / Claude |
| D-065 | 29. 12. 2026 | K referencím přibylo deset webů z roku 2026 jako další inspirace (č. 11–20 v `docs/04-top-10-references.md`). Hlavní vzor a prvních deset se nemění. | Jakub: „dej tyhle referencni weby k tem ostatnim referencnim webum“ | Jakub |
| D-066 | 29. 12. 2026 | K další inspiraci přibyly Slosh Seltzer, Crav Burgers a Hotaru Group (č. 21–23 v `docs/04-top-10-references.md`). Starý seznam z listopadu se nevrací. | Jakub: „Přidej je“; ke starému seznamu „hodne blby reference vsak jsou to uplne jiny weby“ | Jakub |
| D-067 | 29. 12. 2026 | Web se jmenuje **Erasmus+ forever**, všude místo „Erasmus+ navždy“. | „místo Erasmus navždy všude dej Erasmus+ forever“ | Jakub |
| D-068 | 29. 12. 2026 | Osm nových filmů příběhů a na každé stránce příběhu jedna hračka z jeho děje (spec 042). | „vyměnit ty příběhové videa a promysli ty příběhové podstránky … interaktivní, zábavné, poutavé“ | Jakub / Claude |
| D-069 | 29. 12. 2026 | Typografie podle hlavní reference: jeden nadpis má jeden řez, věty se lámou po smyslu, méně velikostí (spec 043). Zpřesňuje spec 035: krátký řádek už se neroztahuje až k okraji. | „promysli typografii … podívej se, jak to dělá naše původní hlavní reference“ | Jakub / Claude |
| D-070 | 30. 12. 2026 | Stránky příběhů jsou „příběh v pěti slovech“: osm skutečných příběhů z More with Erasmus+ jako dočasná náhrada, všechny ve stejných šesti částech (spec 044). Na mobilu platí všude: jeden tah prstem = jedna hotová část. Před zveřejněním je potřeba souhlas lidí a projektů. | „příběhy tam dej ty reálný z toho webu … je to klíčové pro nás“, „na mobilu ať je to jednodušší scroll down … ať je takové, že je vyložené po partech“ | Jakub / Claude |
| D-071 | 30. 12. 2026 | Web nikde nepíše, že jsou záběry ilustrační nebo příběhy modelové. Obsah je dočasný a před spuštěním se celý vymění, do té doby má web `noindex`. Hra na O výročí je „Fakt, nebo omyl?“ (šest vět o Erasmu z ověřených údajů webu). Nahrazuje dřívější pravidlo o viditelném označení. | „nic nepiš takového, že jsou záběry ilustrační atd., vykašli se na takové informace, my to pak vše budeme nahrazovat“ | Jakub |
| D-072 | 30. 12. 2026 | Po hodnocení celého webu (7,5 z 10) schválil Jakub všech osm návrhů: menu, kufr, hodina ve třídě, dav u 452 900, „Koho z nich znáš?“ místo pruhů a grafu, konce stránek, pozdní roky na /40-let, „Kdo za tím stojí?“ (spec 045). K tomu drobné chyby, nové zvuky příběhů z 25 volných nahrávek a opravy pro Safari na iPhonu (barva horního pruhu, místo pod lištou, skok z menu). | „Všech osm“, „zvol jiné, lepší, ať to vtáhne ty lidi“ | Jakub / Claude |
| D-073 | 30. 12. 2026 | Vlastní kurzor (spec 046): plochá žlutooranžová střelka a ruka v modrém rukávu, nad obrázky z něj vyskočí klíčové slovo („Pojď dál“, „Vytáhni“, „Znám!“). Ruší pravidlo „Cursor: native“ v DESIGN.md. Z úvodního filmu zmizel řádek „1987–2027. V Česku od roku 1998.“ s tečkou, tenká čára a popisky záběrů. Specy 040–046 jdou na `main`. | „změnil cursor na něco zajímavého, ať to k tomu sedí“, „to tak nějak taky vyčisti, pak vše pushni“ | Jakub |
| D-074 | 30. 12. 2026 | Na telefonu má každý přechod vlastní nejkratší čas (0,85–1,7 s) a cesta mezi kapitolami se otevírá přes celou obrazovku (spec 047). Scroll zůstává prohlížeči a nezpomaluje se, další tah přechod zrychlí. Patička je celá obrazovka a „Jaký jsi Erasmák“ zastavuje po částech. | „na mobilu ty přechodové věci mezi sekcema zpomal trochu, ať to vynikne“ | Jakub / Claude |
| D-075 | 30. 12. 2026 | Příběh je jeden soubor a web se z něj dopočítá (spec 048, návod `web/docs/PRIBEHY.md`). Film, zvuk, hra i věc v kufru jsou nepovinné, věta může být citát. Podle auditu opraveny formulář, názvy tlačítek, mapa, roky, čísla a patička naležato. Zdroje na web nepatří dál a stěna pozdravů zůstává. | „příkladové věci zatím … tam pak dáme ty reálné věci, tedy ať je to modulární“ | Jakub / Claude |
| D-076 | 31. 12. 2026 | Příběhy jsou o lidech: osm konkrétních lidí, každý s krátkým představením, časem a místem (Sergio, Philipp, Anne, Alar, Rebecca, Juliane, Veronika, Markus). Pořád dočasná náhrada z More with Erasmus+, skutečné texty, fotky a videa dodá klient. Před zveřejněním je potřeba souhlas lidí a projektů. Vystřižené fotky se přestaly opakovat, přibylo jich sedmnáct. | „Příběhy budou spíš o lidech … konkrétní případy a texty, videa, fotky budou dodány“, „najít další fotky (jen ty které jsou oříznuté), ať se stále neopakují dokola“ | Jakub / Claude |
| D-077 | 31. 12. 2026 | Kurzor je papírová vlaštovka z přechodů mezi kapitolami a kreslí za sebou cestu (spec 050). Nahrazuje střelku ze specu 046 a zákaz stopy za kurzorem. | „hezší cursor, něco více v tom formátu projektu“ | Jakub / Claude |
| D-078 | 31. 12. 2026 | Na telefonu platí: dolů pokračuje vyprávění, do stran se vybírá mezi rovnocennými věcmi, tlačítka vždy zůstávají (spec 052). Čísla se obracejí tahem dolů, příběhy v kufru a lidé i tahem do strany. | „jestli by nešlo u některých sekcí při swipu jít jakoby do boku … v rámci té sekce swipovat dolů“ | Jakub / Claude |
| D-079 | 1. 1. 2027 | Úvodní film se složí v papírovou vlaštovku a odletí, za ní čeká kufr (spec 051). Nahrazuje dveře ze specu 038. Slovo, Nula a Kufr na kolečkách se nestaví. Výjimka z DESIGN.md: víc pohybů po sobě v jedné scéně, úvod na počítači o 0,4 obrazovky delší, na telefonu 2,4 s. | „1.“ (Vlaštovka) po zhlédnutí čtyř prototypů | Jakub |
| D-054 | 29. 12. 2026 | Homepage od oken příběhů dál a podstránky se Jakubovi líbí a nepřestavují se. Slabé jsou první sekce, návrh je ve spec 038. | Jakub: „to ostatní je úplně zuuuzo“ | Jakub |

### Audit počítače a tabletu · 17. 12. 2026 noc (D-039)
Všech 7 typů stránek nasnímáno po 0,9–1,1 obrazovky na 1920 × 1080, 1440 × 900, 1280 × 800, 1024 × 768 a 768 × 1024 (dotyk). Nálezy:
1. Na počítači se scrubované scény zastavovaly mezi stavy. Prolog bez slov mezi kroky, Čísla na 1440 prázdná ve 3 ze 4 vzorků, počítadlo „19|90“ v půli otočení, obálky v půli pádu, „103 mil. €“ přes zdroj. Oprava: `lib/motion/steps.ts` platí pro všechny šířky. Po resize se scéna překreslí na místě (`update(p, true)` z `onRefresh`).
2. Historie na počítači měnila barvu u každého roku (mátová, korálová, žlutá). Teď má jednu plochu jako telefon.
3. `/40-let` na počítači: rok na hřbetu i velký rok na přední obálce. Hřbet přední obálky je teď skrytý (`data-front`), telefon si ho nechává, protože velký rok nemá.
4. Nadpis Prologu se odkrýval po slovech z 58 % průhlednosti. Zastavený mezistav vypadal jako slovo zvýrazněné jinou barvou (šablonový znak podle `frontend-design`). Nadpis teď stojí celý.
5. Bez nálezu: hlavička a menu na všech šířkách, tablet na výšku (telefonní kompozice), stránka příběhu, formulář, kvíz, O výročí, patička.

## 2026-12-27 · QA po spec 032 (`qa-site.mjs`, 565/575 → oprava)

1. Graf let v Číslech: tlačítka měla `aria-label` „2014: vyjelo …“. Viditelný text „’14“ ale ležel uvnitř tlačítka, takže axe hlásil `label-content-name-mismatch`. Popisek roku je teď vedle tlačítka (`aria-hidden`) a tlačítko si nechává jen `aria-label`.
2. Nízké obrazovky (1280 × 640, 360 × 740, 320 × 568):
   - Výška grafu je teď `calc(100svh - 25rem)`, na telefonu `26.5rem`.
   - Sticky Sektory mají shora 84 px, aby nadpis nebyl pod hlavičkou.
   - Na nízkém počítači se zmenšilo písmo.
   - Na nejnižším telefonu je pět sektorů ve dvou sloupcích.
3. Kontrola `tidy` měřila velká čísla (line-height pod 1) rozsahem textu, který je vyšší než samotné číslice. Hlásila tak překryv, který na snímku není. Písmo nad 64 px se teď měří řádkovým boxem.

## 2026-12-28 · QA po spec 033

1. Kontrola omezeného pohybu hledala kroky Kruhu přes `[data-circle] ol li` a po přidání Trasy (taky `ol`) našla 6 místo 3. Selektor je teď `[data-circle] > ol > li`.
2. Napravo ve scéně Kruhu byl už od spec 032 tmavý pruh: 57 px na 1440 a 15 px na 390. Globální `img { max-width: 100% }` přebilo `width: 108%`, takže fotka posunutá o 4 % doleva nedosáhla k pravému okraji. Oprava: `max-width: none` u fotek ve vrstvách. **Poučení:** při přesahu fotky přes okraj (inset −4 %) vždy zrušit `max-width` z globálního resetu a ověřit levý i pravý okraj v `getBoundingClientRect`.
3. Plynulost při průchodu Kruhem (scroll 6 s): na 1440 je medián 16,7 ms a p95 16,8 ms. Na 390 se 4× zpomaleným CPU je p95 16,8 ms a nejhorší snímek 50 ms. Maska s měkkým okrajem tedy na telefonu `clip-path` jako zálohu nepotřebuje. Skutečný telefon jsem neměřil.

## 2026-12-28 · QA po spec 034

1. Na 768 px zbývalo Trase vedle karty asi 165 px a čtyři názvy se překrývaly. Prototyp jsem zkoušel jen na 1440, 390, 360 a 320 px, takže to našla až celá sada. Oprava: do 1023 px je Trasa pod hlavičkou. **Poučení:** prototyp s textem v řadě zkoušet i na 768 a 1024 px.
2. Telefon na šířku: hlavička zakrývala štítek kroku na kartě (už od spec 032) a na 844 px zajížděla Trasa za kartu. Karta teď začíná pod hlavičkou a Trasa se počítá od jejího pravého okraje. Sada `qa-site.mjs` telefon na šířku nezkouší, ověřeno zvlášť na 844 × 390, 667 × 375 a 568 × 320.
3. Test filmu na 1440 px selhal, když běžel souběžně s dalšími částmi (13 snímků). Testy závislé na čase pouštět samostatně.

## 2026-12-29 · QA po spec 035 a 036

1. **Nízké okno na počítači.** Na 1280 × 640 a 1366 × 657 (běžný notebook s lištami prohlížeče) ležel letopočet v historii přes text a věci z kufru přes nadpis. Automatické kontroly to neviděly, našla to až prohlídka snímků. Velké písmo má teď strop `--most`: velikost, při které se pod něj ještě vejde text scény. Sada `qa-site.mjs` má nový blok „Low windows“ (1366 × 657, 1280 × 640, 844 × 390, 667 × 375). **Poučení:** písmo na celou šířku se musí ověřit i na nízkém okně, protože jeho výška roste se šířkou.
2. **Telefon na šířku.** Podmínka `max-width: 767px` brala 667 × 375 jako telefon na výšku. Teď platí `(max-width: 559px), (max-aspect-ratio: 5/6)`. Úvodní film má na nízké obrazovce vlastní sazbu, dřív „40 let Erasmu+“ zajíždělo pod hlavičku.
3. **Závěrečný název přes hlavičku.** Na konci stránky byla bílá slova hlavičky na bílém „Erasmus+ navždy“. Pořadí vrstev je teď: patička 2, barva hlavičky 3, přechod mezi kapitolami 4, slova hlavičky 50.
4. **Hromada z kufru se nikdy nezastavila.** Věci se na telefonu chvěly donekonečna, protože je plné odsunutí v každém kroku znovu rozhýbalo. Odsunutí je teď částečné, co na něčem leží, se tře, a čas hromady se 3,5 s po posledním doteku zpomalí do klidu. Ověřeno v simulaci na 280 velikostech při 30, 60 a 120 snímcích za sekundu: nic nezůstane viset ve vzduchu.
5. **Pruhy oborů zůstávaly na telefonu zasunuté bokem.** Měřil je ScrollTrigger dřív, než scény nad nimi dorostly do své výšky. `lib/motion/arrive.ts` čte polohu přímo z obrazovky.
6. **Klid na předělu.** První 2 % cesty mezi kapitolami nic nekreslí a tužka čeká pod okrajem, takže scéna, která stojí, neukazuje nic z té další.
7. Bez pohybu bere hlavička barvu každého listu s čísly zvlášť. Dřív zůstávala oranžová.
8. `qa-route-transition.mjs` hledal odkazy, které z patičky zmizely už ve specu 024. Teď je bere z menu a navíc ověřuje, že cesta uprostřed přechodu zakryje celou stránku.
9. **Probliknutí nové stránky.** Snímky přechodu po 100 ms ukázaly, že nová stránka je vidět dřív, než ji cesta zakryje. Stránka se teď mění až pod zavřenou cestou (spec 036). **Poučení:** přechod mezi stránkami prohlížet snímek po snímku od kliknutí, ne jen v půlce a na konci.
10. **Konec úvodu na zpomaleném telefonu.** Na 390 px se 4× zpomaleným procesorem klesal konec stránky na 35 snímků za sekundu. Každá nová hodnota osy `wdth` je pro prohlížeč nové písmo a nadpisy jich při posouvání tvořily tisíce. Šířka se teď mění v krocích po 2, 1 nebo 0,5 podle velikosti písma (asi jeden pixel) a písma se používají znovu. Celý úvod pak jede 60 snímků za sekundu, p95 16,8 ms, nejhorší snímek 33 ms. **Poučení:** osy proměnného písma animovat jen v krocích a plynulost měřit se zpomaleným procesorem, ne jen na rychlém počítači.
11. **Přechod na skutečné síti.** Po nasazení `739ac71` selhal na živém webu test, který lokálně prošel. První přechod trval na síti i 2–3 s, protože na telefonu se stránky začaly načítat až po otevření menu, a cesta čekala jen 0,6 s. Otevřela se tedy na staré stránce a nová pak skočila. Oprava: cesta počká na stránku nejdéle 4 s, věc na ní se pohupuje, opožděná stránka se prolne a hlavní stránky se načítají dopředu. Měření první návštěvy v emulaci telefonu proti místní sestavě (bez omezení, 4G, pomalé 4G, 24 přechodů z menu): stránka se pokaždé vyměnila pod zavřenou cestou za 0,41–0,45 s. **Poučení:** lokální server odpovídá hned, takže přechody testovat i se zpomalenou sítí a po nasazení na živé adrese.

## 2026-12-29 · QA po spec 037 (podstránky v barvách)

1. **Konec `/pribehy` na mobilu.** Přehled příběhů má povinné zastavování (`scroll-snap: y mandatory`) a nová scéna s názvem další stránky v něm neměla své místo. Stránka se zastavila 114 px pod jejím začátkem a tlačítko „Pokračovat“ zůstalo pod okrajem. Oprava: `scroll-snap-align: start` i pro `main > nav`. **Poučení:** každá nová scéna na `/pribehy` potřebuje vlastní zastávku.
2. **Letopočet přes text.** Na 1280 × 640 a 1920 × 1080 zasahoval nadpis roku do číslic. Letopočet teď nechává textu místo (`--text` a `--most` v `YearGates.module.css`).
3. **Nejmenší telefon (320 × 568).** Popisek fotky a poznámka u výsledku kvízu končily pod okrajem. Barevný pruh u roků má nejmenší výšku 246 px a kvíz tam vynechá delší text.
4. **Klávesnice ve hře Fakt, nebo model.** Po „Další“ tlačítko zmizelo a zaměření spadlo na začátek stránky. Teď přejde na nové tvrzení.
5. **Bílá na světle modré.** Malá slova hlavičky měla na `#007FC7` kontrast 4,3 : 1. Plocha je o odstín tmavší (`#007AC0`, 4,6 : 1). Kresby si nechávají modrou Erasmus+.
6. **axe nevidí `clip-path`.** Cesta, která čeká pod okrajem, se mu počítala jako podklad hlavičky. `Passage` ji v klidu skrývá a kontrola ji při měření vynechává.
7. Mapa v detailu příběhu končila na širokém okně rovnou hranou, protože výřez obrázku byl menší než data v něm. Výřez je teď větší.
8. **Prázdný další příběh na síti.** Po nasazení `e470f1d` ukázal živý web po kliknutí na další příběh chvíli prázdnou obrazovku. Odkaz si dopředu načítal jen společnou kostru stránky. Odkazy na sousední příběhy mají teď `prefetch`, takže je obsah připravený. Při zpoždění každého požadavku o 0,5 s se nadpis ukáže za 0,03 s místo 0,6–1,9 s. Při 1,5 s zpoždění se dopředné načtení nestihne a mezera zůstane.

## 2026-12-29 večer · Chyba na telefonu: film se při scrollu posouval dolů

**Příznak (Jakub):** na telefonu se při scrollování přes pás příběhů obraz ve videu odsouval dolů.
**Příčina:** příjezd oken posouval celé `li` (`translate: 0 …%`). Pás je na telefonu scrollovací box, takže byl uvnitř vyšší než obrazovka a prst posouval pás místo stránky.
**Oprava:** posouvá se jen obsah (`li > a`) uvnitř svého sloupce a pás má `overflow: auto hidden`.
**Poučení:** v boxu, který se scrolluje jedním směrem, neposouvat jeho přímé děti druhým směrem. Hlídá to test „the strip never scrolls up or down inside“.

## 2026-12-29 večer · QA po spec 038

1. **Věta schovaná pod filmem.** Třída s Janou zůstávala vykreslená pod otevřeným filmem, takže čtečka i kontrast počítaly s neviditelným textem. Scéna pod filmem má teď `visibility: hidden` (`data-whole`).
2. **Telefon zastavil 64 px před koncem otevření.** Příčina: obecné `[id] { scroll-margin-top: 64px }` platí i pro neviditelné zarážky. Zarážky s `id` potřebují `scroll-margin-top: 0`.
3. **Kontrola překryvu** porovnává tři snímky zastavené stránky: celý, bez obrázků a bez textu. Najde i dotyk ruky s písmenem (1,2 % plochy slova).

## 2026-12-29 noc · QA po spec 039 (dveře)

1. **Zastávky bez pohybu.** S omezeným pohybem jsou scény nižší, ale neviditelné zastávky předchozí scény zůstávaly dole a na telefonu táhly stránku do sousední sekce (naměřeno 149 px). Zastavuje se teď jen u živé scény (`[data-live] > [data-snap]` v `globals.css`). Chyba byla i na živém webu.
2. **Slova pod lištou.** Scéna, která leží nad barvou lišty, si musí lištu hlídat sama. Zvětšená stěna jinak provezla svá slova pod textem menu.
3. **Scroll o pixel vedle.** Na 320 px skončila zastávka o pixel dřív a scéna si myslela, že stojí v předchozí místnosti. Blízko celého čísla se poloha zaokrouhlí.
4. **Tlačítko, které se změní v odkaz,** ztratí zaměření klávesnice. Scéna ho vrátí na nový prvek.

## 2027-01-01 · QA po specích 050 a 052

1. **Pruh pod lištou Safari.** Safari 26 nebere `theme-color`. Barví pruh podle prvku, který je připevněný k hornímu nebo dolnímu okraji, a u scény přes celou obrazovku si nechá první barvu. Řeší to dva proužky `.edge` (12 px, průhlednost 0,1). Méně než 11 px nebo 0,1 Safari přeskočí. Barva dole se čte z toho, co je pod ním opravdu vidět, ne z `data-ground`, protože kvíz a fotka s dětmi mají dole jinou barvu než scéna. **Poučení:** pruhy kolem stránky kontrolovat v simulátoru na každé barevné scéně a po zavření menu, emulace v Chromu je neukáže.
2. **Tlačítko pod cestou.** Cesta mezi kapitolami v klidu zakrývala „Odeslat“. Co musí zůstat vidět, nese `data-keep`.
3. **Přejmenovaný příběh ukazoval starou fotku.** Byla to mezipaměť obrázků v testovací kopii, ne chyba webu.
4. **Dočasná složka nepřežije restart počítače.** Videa a prototypy ukládat do projektu (`web/qa`, `prototypes/`).
5. **Film na telefonu ukazoval jiného člověka.** Výřez počítal s jinou šířkou, než film opravdu má, takže `focus` neznamenal místo v obraze a u dvou příběhů zbyla půlka obličeje. Teď se počítá z celé šířky filmu a `focus` je skutečný bod, kde člověk je. **Poučení:** u každého nového příběhu se podívat na úvod na telefonu.
6. **Věc z kufru zakrývala otevřený příběh.** Kdo ji vytáhl, pustil zpátky nad kufr a otevřel jinou, viděl ji přes fotku. Zůstala ve vrstvě „v ruce“. Po puštění nad kufrem i při otevření příběhu se teď vrací do kufru. **Poučení:** test hlídal náhodu (o kolik se věc skutálí doprava), ne to, co měl v názvu. Teď kontroluje, že věc leží v kufru a nic neleží přes příběh.

## 2027-01-01 · QA po zabudování Vlaštovky (spec 051)

1. **Kufr vykukoval zespodu v Safari.** Scéna se měří s lištami prohlížeče, po prvním tahu ale lišty zmizí a obrazovka je vyšší. Co má být schované pod okrajem, se počítá z `lvh`, ne z výšky scény. Chrome v rozměru telefonu to neukázal.
2. **Světlá linka ve spojích listu.** Dva kusy plátna vedle sebe prosvítají, i když mají stejnou hranu. Každý kus se kreslí o pixel větší.
3. **Posunutý kufr zakryl věci uvnitř.** Jakmile vrstva dostane `transform`, tvoří vlastní pořadí. Věci pak potřebují `z-index` mezi víkem a předkem.
4. **Test si chybu vyrobil sám.** Opakované čtení barvy z plátna vypíše v Chromu varování a test ho bral jako chybu stránky. Číst se má z kopie.

## 2027-01-01 · Kontrola všech fotek (telefon nastojato, naležato, tablet, počítač)

1. **Uříznutý okraj výřezu nesmí viset ve vzduchu.** Skoro každý vystřižený člověk má aspoň jednu stranu rovně uříznutou fotografií. Patří za okraj obrazovky, na podlahu scény, nebo za člověka, který stojí před ním. Skupina se proto zarovnává k sobě navzájem (levá trojice, pravá dvojice), ne ke středu obrazovky: na nižším telefonu se jinak rozjede a okraje odkryje.
2. **Hlavy pod lištou.** Film širší než vyšší se na telefonu naležato ořezával na středu a hlavy zmizely pod lištou. Filmy příběhů se teď drží horního okraje (`object-position: 50% 0`). Výjimka s pevným výřezem musí padnout, když se vymění film.
3. **Telefon naležato má rozvržení počítače.** Hranice 767 px dávala malému telefonu naležato rozvržení pro telefon nastojato: postava na `/zapojte-se` měla 127 px, texty příběhů 9 až 11 px. Nové rozvržení na výšku začíná pod 560 px šířky. Písmo naležato nejmíň 13 px.
4. **Tlačítko s `autoFocus` posune stránku.** Po odpovědi ve Fakt/Omyl odskočila o 41 až 225 px. Zaměření se předává s `preventScroll`.
5. **Ostrost filmu na telefonu** se řídí výškou obrazovky, ne šířkou: film je tu široký přes 1500 px. Telefonní verze mají všechny 1280 × 720, plakáty se načítají pro 140 % šířky.
6. **Stejná fotka dvakrát pod sebou.** Věc v kufru a sekce hned pod ní měly tutéž fotku. Hlídá to test „the homepage shows no photograph twice“.

7. **Pod lištou Safari fotka nepokračuje.** Po schování lišty zůstane dole asi 58 bodů, které do `lvh` nepatří a které Safari vybarví jednou barvou. Lidé uříznutí v pase tam viseli nad pruhem pozadí. Stojí proto za tmavou podlahou (`.floor` v `globals.css`, jen telefon a tablet na výšku): „Koho z nich znáš?“, „Kdo za tím stojí?“, odkaz na /o-projektu a menu. Postavy celé i s botami podlahu nepotřebují.
8. **Popisek přes lidi.** „2 ze 3“ na barevném podkladu přeřízlo člověku nohy. Dav u 452 900 stojí celý mezi větou a tlačítkem, jeho velikost se počítá z volného místa.
9. **Tlačítko pod vysunutou lištou.** „Vstoupit do příběhu“ na úvodu končilo 12 bodů pod okrajem, protože pravidlo pro otevřený příběh přebilo to s `--bars`. Chrome tenhle stav nemá. Test ho napodobí: v načtených stylech zamění `100lvh` za `100svh + 40px` (`open(…, { bar: 40 })`).
10. **Kresba v barvě podkladu je díra.** Kniha a batoh na fialové, foťák a glóbus na tmavé. V menu si takový díl vezme azurovou.

Testy: čtyři bloky „photographs …“ a blok „bar of Safari …“ v `qa-site.mjs`. Na předchozí živé verzi našly přes 20 chyb.
