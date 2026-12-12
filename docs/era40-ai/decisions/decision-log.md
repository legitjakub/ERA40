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

### Poučení z převodu 018 + 019 · 1. 12. 2026

1. **Plochá ilustrace bez materiálu působí jako omalovánka.** Pomohly skutečné vlastnosti papíru (zrno, světlo na hraně, stín mezi vrstvami) a barvy z fotek, ne další 3D knihovna.
2. **Filtr SVG nevykreslí tvar s nulovou výškou nebo šířkou.** Úplně rovné čáry musí mít nepatrný sklon.
3. **Next stránky skrývá a znovu oživuje.** Uvolněný WebGL kontext nejde použít znovu, proto si scéna vytváří plátno při každém spuštění sama.
4. **Z WebGL rovnou na skutečnou stránku:** když fotka skončí přesně tam, kde ji má cílová stránka, odpadne vlastní okno, historie i správa fokusu.
5. **Po změně barvy plochy projít celou kapitolu kontrolou kontrastu.** Bílé texty na nově světlé ploše nejsou na malých snímcích vidět.
6. **Vývojový server Next 16 odmítá spojení z `127.0.0.1`, stránka se pak neprobudí.** Při vývoji testovat přes `localhost`.

### QA nálezy · průchod všech stránek 2. 12. 2026 (spec 024)
Každá stránka nasnímaná po 0,6 obrazovky na 390 × 844 a 1440 × 900, k tomu přechody mezi stránkami. Opraveno:
1. Na mobilním pásu příběhů v úvodu zakrývalo „Zastavit záběry“ tlačítko „Vstoupit do příběhu“. Teď je to kulatá ikona.
2. Fotky v historii v úvodu přejížděly přes odkaz „Otoč všech 40 let“. Odkaz má vlastní barevný pruh.
3. Ve Wrapped se popisek kapitoly překrýval s velkým textem na počítači a na mobilu byl malý. Teď mají scény pruhy postupu, čitelný název a místo pod hlavičkou (`justify-content: safe center`).
4. Trasa v okraji úvodu vedla i přes patičku. Teď končí před ní.
5. Obrysové tlačítko v patičce nemělo vidět šipku: `currentColor` v `::after` znamená barvu pseudoprvku, ne tlačítka.
6. Na mobilu na `/40-let` zakrývala fotka obálky velký rok. Na telefonu teď rok nese jen hřbet a fotka se smí zmenšit. Velký rok měl kvůli `.words p` malé písmo.
7. Obálky v barvě nebe splývaly s pozadím `/40-let`. Pozadí je bílé, pod kartou oslav nezbývá bílý pruh (`flow-root`).
8. Bílé karty na O výročí splývaly s pozadím, protože `Prose.page` přebíjelo mátovou. Opraveno zdvojenou třídou.
9. Název v přechodu se zalamoval a druhý řádek se uřízl. Teď je na jeden řádek.
10. U dalšího příběhu bylo chvíli vidět jen prázdnou plochu, než se objevilo jméno. Popisek teď přímo předává jménu.
11. Výzva v patičce se opakovala na formuláři a na stránkách příběhů. Teď se tam skrývá.
12. Karty v kvízu a volby ve formuláři byly hranaté. Teď jsou zaoblené a vybraná karta má modrý okraj.

Ponecháno: malé odkazy uvnitř odstavců (výjimka WCAG pro odkazy v textu) a body Trasy u levého okraje na mobilu.


### QA nálezy · mobil 11. 12. 2026 (D-036)
Živá verze `e2ee6a8` sestavená lokálně a nasnímaná po 0,8 obrazovky na 390 × 844, 375 × 667, 360 × 740, 768 × 1024 a 1440 × 900. Opraveno:
1. **Boční Trasa úvodu na telefonu** ležela přes filmy a pás karet v 9 px od okraje a její zastávky měly 24 px. Pod 768 px skrytá, Trasa v hlavičce zůstává.
2. **Historie na výšku:** pruh za letopočtem byl jen tak široký jako číslice, takže fotky vedle něj vykukovaly jako bílé obdélníky. Pruhy jsou přes celou šířku (`justify-self: stretch`, ne `width: 100%` se záporným okrajem). Pruh s nadpisem sahá pod hlavičku a pruh s odkazem k dolnímu okraji, fotka je vidět jen v okně mezi nimi. Poznámka se zdrojem má aspoň 12 px.
3. **Karty „Komu se to vrátilo?“** začínaly na hraně displeje i s textem. Snap `start` bez `scroll-padding-inline` ignoruje vnitřní okraj posuvného pásu. Fotka na nízkém telefonu ustoupí (`max-height: 36svh`).
4. **Pauza pásu příběhů v úvodu** byla modrá elipsa 44 × 54 přes roh karty a dvě čárky splynuly v jednu. Příčiny: `.pill` přidává `min-height: 54px`, `gap` a `justify-content: space-between`; u `::before` s `box-sizing: border-box` šířka 4 px pohltila okraje. Teď kruh 44 px v řádku popisku kapitoly.
5. **Brána „40“ na O výročí** měla na výšku obě číslice uříznuté (`slice`). Na výšku `meet` a větší písmo, pole pod maskou pokrývá obrazovku dál.
6. Linky cest ve Wrapped jsou na telefonu tlumenější, aby nepůsobily jako škrábance přes velká čísla.

Ponecháno: přechod mezi Návratem a Čísly sdílí žlutou plochu (dva připnuté úseky za sebou), film Zkušenosti a Změny na telefonu záměrně sahá k jedné hraně.
Znovu potvrzeno poučení 4: restartovat server podle PID, `pkill -f "next start"` proces `next-server` nenajde.

### QA nálezy · iPhone a Safari engine 12. 12. 2026
Živý web `954506f` ve WebKitu (engine Safari, Playwright 1.65 ve Vercel Sandboxu) jako iPhone 15 a iPhone SE proti Chromu se stejným výřezem: 17 stránek včetně všech osmi příběhů a 404, posun po 0,6 obrazovky. K tomu lokální průchod v Chromu s výřezem iPhonu 15 i s lištami Safari (393 × 659).
1. Ve WebKitu žádná chyba v konzoli, nic mimo obrazovku, žádné ořezané texty, výška stránek shodná do pár pixelů. Rozdíly jsou jen v zalomení řádků (WebKit měří variabilní Roboto Flex o pár pixelů jinak).
2. **Opraveno:** v patičce se „Dům zahraniční spolupráce“ v Safari lámalo na dva řádky (flex položka o 2 px užší než tučný text). `white-space: nowrap`, na 320 px pořád končí 41 px před okrajem.
3. Ovládání ve WebKitu na iPhonu 15 i SE prošlo 18/18: tlačítko v úvodu, připnutá hlavička, posun pásu příběhů, menu a jeho odkazy, kvíz až k samolepce, formulář (při výpadku hláška, údaje zůstanou), šipky na `/40-let`, omezený pohyb.

Neověřeno: skutečný iPhone (dynamické lišty Safari, úsporný režim blokující autoplay, přehrávání H.264 – linuxový WebKit kodeky nemá), plynulost scrollu na telefonu.

### Řemeslná revize mobilu · 12. 12. 2026
Úvod, `/40-let`, O výročí a příběh nasnímané po 0,3 obrazovky na 393 × 659 (iPhone 15 i s lištami Safari) a 375 × 553 (iPhone SE). Test plakátu: každý zastavený snímek má být čitelná kompozice. Opraveno:
1. **Historie:** fotky nechávaly u pruhu s letopočtem a u pruhu s textem tenké proužky (zhruba 40 % snímků kapitoly). Teď se v okně plynule vynoří a zmizí. Na iPhonu SE je okno tak nízké, že fotky vynechává. Text kapitoly má na nízkých telefonech aspoň 13 px.
2. **O výročí:** průlet „40“ míjel film a končil na prázdné mátové obrazovce (díra nuly je plocha, film prosvítá jen tahy). Kamera teď míří do levého tahu nuly (22 % / 49 % jejího rámečku, změřeno z pixelů na 393, 768 a 1440 px). Prázdný snímek zmizel i na počítači.
3. **`/40-let` na telefonu:** spodek obálky vyčníval pod obrazovku. Výška stohu teď počítá s místem pro čekající obálky. Text obálek má aspoň 13 px, zdroj aspoň 12 px.
4. **Čísla:** podíly v „Kdo všechno jel?“ měly desetinnou tečku (43.4 %). Teď je tam česká čárka (43,4 %).

Tři návrhy Jakub nechal na Claudovi („poraď si s tím“) a jsou provedené:
5. **Hranice Návrat → Čísla:** Čísla začínají nebesky modrou (411 400) a 86 % je žluté. Kapitoly se teď potkávají střihem barvy a čtyři scény Čísel mají čtyři různé plochy (sky, mint, sun, coral). Na mátové zůstává „Kdo všechno jel?“, kde se s plochou kryje jen nejmenší pruh (2,2 %).
6. **Výměna scén ve Wrapped:** průhlednost se mění jen v první a poslední třetině kroku a odcházející scéna se zvedne o 5vh. Nová barva projede v 0,25–0,55 kroku, tedy po odchodu starého textu a před příjezdem nového. Šedý průsvitný text je vidět zhruba třikrát kratší dobu. U 450 000 / 103 mil. € se na telefonu posouvá zdroj spolu s přijíždějící částkou, jinak se na chvíli překrývaly.
7. **Otevření příběhu:** jméno a cesta odejdou za 22 % výšky obrazovky (dřív 40 %) s posunem nahoru, takže jsou pryč dřív, než se film znatelně zmenší.

### Průchod všech stránek · 12. 12. 2026 večer
Jakub: „scroluj dolů u každé podstránky… co nám vadí, opravuj“. Všechny stránky po 0,3–0,6 obrazovky na 393 × 659 a 1440 × 900. Opraveno:
1. **Příběh na telefonu:** film se zavřel do pruhu pod hlavičkou (34svh) a zůstal tam po celou dobu čtení. Zakrýval asi 45 % obrazovky iPhonu a citát i odstavce pod ním podjížděly. Na telefonu se teď okno zavře do 0,6 výšky obrazovky (dřív 0,85). Jakmile k pruhu dojede citát, pruh odjede nahoru s textem 1:1, takže čtení má celou obrazovku. Při posunu zpět se pruh vrátí. Na počítači beze změny.
2. **Zapojte se:** náhled dopisu dělil souhlasy. Souhlas se zveřejněním byl nad dopisem, ostatní dva pod ním. Všechny souhlasy jsou teď pohromadě nad Odeslat, i na počítači.

Zkontrolováno bez nálezu: `/pribehy`, ostatní příběhy, `/40-let` (obálky se vejdou i na počítači 1280–1920), O výročí, kvíz, ochrana údajů (poznámka o návrhu je jen jednou), kredity, 404.
