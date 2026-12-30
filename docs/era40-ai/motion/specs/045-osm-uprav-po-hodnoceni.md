# 045 · Osm úprav po hodnocení celého webu

**Stav:** HOTOVO. Schváleno Jakubem 30. 12. 2026 („Všech osm“), na `main` tentýž den („pak vše pushni“).
**Zadání (30. 12. 2026):** „Projdi celý web sekci po sekci a kriticky ho ohodnoť.“ K tomu: „ještě se podívej na menu, ať je nějak hezčí a také interaktivní“ a „u příběhů jsou ty staré zvuky, ty dej pryč a zvol jiné, lepší, ať to vtáhne ty lidi“.

## Co se mění
| Místo | Bylo | Je | Jediný pohyb |
|---|---|---|---|
| Menu (`layout/Menu`) | bílá stránka, šest názvů, nic nereagovalo | plná barva a obří názvy; pod rukou si menu vezme barvu cílové stránky a vyběhnou její lidé, u názvu její věc | barva se rozjede po cestě od názvu (`ui/Field`) |
| Kufr (`suitcase/`) | věci stály pod otázkou, kufr nebyl vidět | otevřený kufr, věci do něj padají; vyndaná věc otevře obrazovku s fotkou a příběhem, „Zpátky do kufru“ ji vrátí | věc vyletí z kufru a zvětší se |
| Hodina ve třídě (`circle/BeforeAfter`) | prázdná police, půl plochy prázdné | „Proč děti u nás tolik sedí?“ a vystřižené děti; „Pustit je ven“ otevře louku | děti vyběhnou ven |
| Čísla, 452 900 (`numbers/Numbers`) | film s ubíhající krajinou | dva hloučky vystřižených lidí | hloučky odjedou do stran s listem |
| Kdo všechno jel a Najdi svůj rok | dvě datové scény za sebou, začínaly vysokými školami | „Koho z nich znáš?“ (`numbers/People`): pět lidí stojí vedle sebe, ťuknutí ukáže číslo jeho skupiny | vybraný člověk vyjde dopředu, ostatní ustoupí |
| Konec stránek (`next/NextPage`) | malí lidé u spodního okraje | lidé přes půl obrazovky, u kvízu kreslený Erasmák (`QuizFigure`) | lidé vstanou zpod okraje |
| 40 let v pohybu: 2007, 2014, 2021, 2027 | úřední názvy programů, fotka v pásu | lidské titulky („Školy, učni i dospělí“) a vystřižení lidé před letopočtem | po ťuknutí poskočí |
| O výročí (`pages/Who`) | čtyři rozbalovací pruhy | „Kdo za tím stojí?“: jedna obrazovka, dvě jména, tlačítko a lidé na kašně | lidé přijedou zespodu |

Proč zrovna „Koho z nich znáš?“: web dosud neměl nic pro člověka, který nikdy nevyjel. Otázka se ho ptá na lidi, které zná, a odpovídá číslem jejich skupiny. Čísla jsou ta, která na webu byla (52 900, 75 200, 192 400, 115 500, 10 000), nic nového.

## Pravidla, která z toho plynou
- **Jedno gesto na scénu.** Vzor je Maxima Therapy: jedna plocha, jedna věc, která se hýbe, jeden dotyk.
- **Pruhy pod sebou** se na webu opakovaly čtyřikrát. Zůstávají jen na konci příběhu a ve formuláři.
- **Barva scény** je v `ui/Field` jedna cesta, která plochu otevře od místa dotyku. Používá ji menu, lidé a kvíz.
- **Dlouhý nadpis** jde přes `type/Title`: jiné zalomení na šířku a na výšku, text pro čtečku jen jednou.

## Drobné chyby z hodnocení (opravené)
404 na telefonu, vlajka přes lidi na nízké obrazovce, zvětšený text ve Zprávách mimo žluté pole, šest prázdných karet u Sergia, letopočty rozdělené mezerou, uříznuté hlavy u „86 ze 100“, kousky písmen při přechodu stránek, drobný text na 1920, bílý proužek pod stránkou při rychlém tahu v Safari, slovo „navždy“ v pracovních dokumentech.

Při závěrečné kontrole navíc: ruce davu u 452 900 sahaly na 320 px do textu, nad číslem zůstávala linka barvy z předchozího přechodu (`Passage` se teď po příjezdu kapitoly skryje celý), háček velkého písmene koukal z dlaždice klíčového slova, tmavé tlačítko splývalo se svetrem a kvíz měl na tabletu drobný text.

## Zvuky příběhů
Každý příběh má složenou scénu z jeho prostředí, ne jednu nahrávku. Nejvýraznější zvuk zazní do dvou vteřin (zvony, vlna s rackem, školní zvonek, kávovar, vrtačka, tužka, psací stroj), další přijdou v průběhu. Zvuk hraje jen u úvodního filmu příběhu a je vypnutý, dokud ho člověk nezapne. Zdroje: volné dílo ze sbírky PDsounds na Wikimedia Commons, seznam 25 nahrávek podle příběhů je v `web/docs/MEDIA-CREDITS.md`. BigSoundBank stahování pro AI odmítá, proto se nepoužívá.

## Safari na iPhonu (nálezy a pravidla)
- **Horní pruh za hodinami** bere Safari podle pevného prvku u horního okraje. Průhledná hlavička ho zmrazí na první barvě. Hlavička proto začíná 8 px pod okrajem a barvu nese vrstva `.ground`, i nad filmem (plná tmavá barva s maskou místo přechodu).
- **Spodních asi 40 px** (mezi `svh` a `lvh`) Safari u scén, které drží na místě, překryje barvou, dokud je lišta vidět. Co se čte, musí ležet nad `--bars`. Týká se `/40-let`, kvízu a O výročí.
- **Pruh pod sbalenou lištou** si Safari u připnutých scén zamkne na barvě z načtení stránky. Zkoušeno s barvou scény i s pevným prvkem dole, neposlouchá. Nechává se.
- **Pod `lvh`** ukazuje Safari ještě asi 57 px další scény. Písmena tam nesmějí být (kvíz, formulář).
- **Písmeno přečnívající vlevo** (j) za sebou při vyjetí nadpisu nechalo stopu. Řádek má vlevo vlastní místo.
- **Skok z menu na kapitolu** plynulým posunem Safari zahodí, když se zavírá dialog. Stránka se nastaví naráz pod barvou menu (`placeAt`) a menu pak odjede do strany.
- **Znaky ▶ a Ⅱ** kreslí iPhone jako modré emoji. Přehrávač má vlastní tvar (`ui/PlayMark`).
- Kapitola otevřená z adresy stojí od samého vršku. Dřívějších 64 px místa pro hlavičku ukazovalo pruh předchozí scény.

## Výjimky z DESIGN.md
Lidé vystřižení i ze záběrů filmů (`ucitel`, `deda`), ne jen z fotek. Kreslená postava na konci stránky mimo kvíz.

## Omezený pohyb, klávesnice, telefon
Bez pohybu stojí všechno v konečném stavu, tlačítka mění obraz naráz. Menu, kufr i lidé jdou ovládat z klávesnice, po výběru dostane zaměření další tlačítko, Escape vrací zpátky. Na telefonu platí spec 044: jeden tah, jedna hotová část; kufr i lidé čekají na ťuknutí.
