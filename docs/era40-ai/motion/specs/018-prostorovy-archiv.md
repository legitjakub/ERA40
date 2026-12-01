# 018 · Prostorový archiv: let po Trase a otevření příběhu

> **Odmítnuto po nasazení (D-031).** Archiv v nové verzi nahradila okna, viz [spec 020](020-okna-a-kolo-casu.md).

**Stav: V PRODUKČNÍM KÓDU.** Jakub integraci i výjimky schválil 1. 12. 2026 („Ano, přímo do webu“). Kód: `web/src/components/archive/SpatialArchive.tsx`, `web/src/scenes/archiveScene.js` a `archiveWorld.js`. Prototyp byl po převodu smazán a zůstává v historii (`7b3515a`).

**Změny při převodu (platí místo popisu níže):** vlastní okno detailu odpadlo. Fotka doletí na místo, kde ji má stránka `/pribehy/[id]`, a ta na ni naváže. Při návratu se fotka vrátí na svou zastávku. Místo plochých kopců tvoří krajinu rozostřené světlo z otevřené fotky, fotky mají okraj a stín. §6 popisuje původní prototyp; aktuální testy jsou v `web/scripts/qa-site.mjs`.

## 1. Koncept

Archiv není katalog, ale cesta. Kamera letí po Trase, která je skutečnou 3D stuhou, a každý příběh je zastávka. Krajina i barva se mění podle místa. Otevřením příběhu fotografie vyroste ze své zastávky do detailu a po zavření se na ni vrátí.

## 2. Prohlédnuté reference (1. 12. 2026, Chrome, desktop 1459–1512 px)

| Reference | Ověřená choreografie | Co nepřebíráme |
|---|---|---|
| [Atmospheric Depth Gallery](https://tympanus.net/Tutorials/DepthGallery/) (Codrops, Houmahani Kane, repozitář MIT) | Scroll posouvá kameru do hloubky. Ostrá je jedna fotka a další čeká na opačné straně. Předchozí proletí kolem kamery a zprůhlední. Pozadí se přelije do palety snímku. Po zastavení je kompozice v klidu. Zpětný scroll cestu vrátí. | Kód, rozmazané barevné gradienty, stopa kurzoru a částice, vzorník barev |
| [Hollywood Exhibit 2026](https://www.hollywoodexhibit2026.com/) (OSMOS, SOTD 2. 8. 2026) | Obálka se při najetí ohýbá jako papír. Po kliknutí se okolí rozmaže a vybledne, fotka vyroste ze svého místa (odhad do 1,5 s) a panel s textem přijede zprava (odhad do 2 s). Escape ji vrátí na stejné místo. | Dlouhé intro, černé plochy, mřížka, vlastní kurzor, levý pruh náhledů |

Mobilní chování referencí jsme neprohlíželi. Mobilní choreografie je vlastní návrh.

## 3. Obsazení

| Prvek | Role |
|---|---|
| Fotografie na zastávkách (ohebné 3D plochy) | **Lead** |
| Trasa: ujetá část plná, žlutý bod = teď, budoucí část tečkovaná | Support, vede kameru |
| Barevný list papíru za každou fotkou | Support, dává hloubku |
| Krajina: ploché vrstvy kopců v barvě příběhu | Support, mění se s cestou |
| Jméno, trasa, citace a tlačítko | Text v DOM, čitelný v klidu |

## 4. Stavy

| Stav | Chování |
|---|---|
| **INITIAL** | Nadpis archivu a vějíř všech fotek. Bez loaderu a bez vstupní brány. |
| **INTRO** | Při načtení se balíček do 1,6 s rozevře do vějíře. Scroll pak fotky z vějíře rozmístí na zastávky, vratně. |
| **AMBIENT** | Fotky se lehce vznášejí, jde vypnout tlačítkem. Kurzor nakloní prostor (max. 3°). |
| **SCROLL** | Nativní scroll. Mezi zastávkami let, u každé klidová část dráhy. Rychlost ohne fotky. Barva dalšího příběhu vystoupá jako vrstva krajiny, plné barvy se nemíchají. Další fotky čekají nad aktivní a za ní, ne za textem. Tečky ukazují jen nejbližší kus Trasy. |
| **TAH** | Myš: tah posouvá po Trase se setrvačností. Dotyk: vodorovný tah otočí fotku a po puštění se vrátí, svislý zůstává scroll stránky. |
| **FILTR** | Fotky se přeskládají na nové zastávky, ostatní klesnou pod krajinu. |
| **OTEVŘENÍ** | 1,15 s: fotka vyroste ze své 3D polohy přesně do obrazu detailu, okolí vybledne, pak nastoupí text. |
| **REVERSE** | Zavření (tlačítko, Escape, Zpět v prohlížeči) vrátí fotku na zastávku a fokus na tlačítko. |
| **DALŠÍ** | Z detailu na další příběh: návrat, let o zastávku dál, otevření. |
| **MOBILE** | Fotka nahoře, text dole. Scroll letí, tah do strany otáčí, klepnutí otevře. |
| **REDUCED / bez WebGL** | Přehledný seznam s filtry. Detail se jen prolne, bez prostorového pohybu. |

## 5. Výjimky z DESIGN.md (Jakub schválil 1. 12. 2026)

1. **Světlé barvy podle příběhu** mimo paletu značky (plochy, ne gradienty). Text a Trasa zůstávají v barvách Erasmus+, žlutá jen jako bod.
2. **Samostatné WebGL plátno na `/pribehy`.** Pravidlo jednoho plátna na stránku zůstává.
3. **Více pohybů v jedné scéně** (kamera, fotky, Trasa, krajina) místo jednoho hlavního a dvou vedlejších.
4. **Vlastní trvalý pohyb** (vznášení) s tlačítkem pro vypnutí.

Nová závislost není potřeba: vlastní WebGL2 a stávající GSAP. Žádné rozmazané světelné plochy, částice ani skleněné panely.

## 6. Ověření prototypu (1. 12. 2026)

`node docs/era40-ai/prototypes/018-prostorovy-archiv/qa.mjs`, lokální Chrome s čistým profilem, Apple M4: **79/79**.

- [x] Osm velikostí od 1920 × 1080 po 360 × 740, všech devět zastavení: text nezakrývá fotka, ovládání ani žlutý bod, nic není oříznuté a stránka nepřetéká.
- [x] Výměna WebGL fotky za obrázek v detailu: ve třech ze čtyř měření 0 px, v jednom (mobil, Praha) 0,5 CSS px. Překryto prolnutím 0,2 s. Měřeno na otevření; návrat fotky na zastávku byl zkontrolován na snímcích.
- [x] Zpětný scroll vrátí stejnou polohu fotek (do 2 px). Šipky a tah myší, dotykový tah do strany a klepnutí fungují.
- [x] Otevření, Escape, Zpět i Vpřed v prohlížeči, Zpět během otevírání, další příběh, přímý odkaz, návrat fokusu.
- [x] Filtr, seznam, omezený pohyb (i přepnutí za běhu), stav bez WebGL a ztráta WebGL.
- [x] Pětisekundový průlet celou cestou: medián 16,7 ms, 95 % snímků do 17,6 ms, nejhorší 17,9 ms. Platí jen pro tento Mac.

**Neověřeno:** skutečný telefon (výkon, teplota, baterie), Safari a iOS, Firefox, čtečka obrazovky, kompletní kontrola kontrastu. Bez JavaScriptu prototyp jen oznámí, že ho potřebuje.

## 7. Poučení z prototypu

1. Prolnutí dvou světlých barev dávalo šedou. Nástup nové barvy jako další vrstvy krajiny zůstane čistý a patří k cestě.
2. Čekající fotka musí mít vlastní místo mimo textový sloupec. Do své strany přejde až během letu.
3. Kontrola přetečení stránky neodhalí text oříznutý uvnitř `overflow: clip`. Test musí měřit i řádek samotný.
4. Po filtru je kamera chvíli dál než nová, kratší trasa. Index zastávky se musí omezit, jinak se zastaví vykreslovací smyčka.

## 8. Co by zbývalo pro web (po schválení)

React komponenta s úklidem přes `useScene`, napojení na stávající URL filtry a `/pribehy/[id]` včetně serverového obsahu a SharedPhoto, menší textury pro mobil, zkouška na skutečných telefonech a návrat stávajících témat, směrů a řazení, které prototyp nemá.
