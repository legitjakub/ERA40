# 029 · Tečka je člověk: méně sekcí, víc obrazu z dat

**Stav: POSTAVENO 22. 12. 2026.** Jakubův pokyn: „Udělej vše ještě jednou, co jsem ti zadal, a i klidně promaž sekce, pokud nebudou zajímavé a atraktivní. Pro nás chceme fakt hodně vizualizací, animací atd., ať to prostě splňuje zadání.“ Rozhodování delegoval (20. 12.: „posuzuj sám, měň ve velkém, dělej vše sám a pak na main“). Použité skilly: `era40-motion-director`, `frontend-design`, `dataviz`, `era40-visual-qa`, `era40-creative-refinement`.

**Myšlenka jednou větou:** jedna modrá tečka je sto lidí a žlutá jsi ty; stejný dav vyjede, vrátí se, změní okolí a nakonec v něm zbývá jedno místo.

Tečky jsou vždy data (počet, podíl, cesta), nikdy ozdoba. Zamítnuté věci se nevracejí: odjezdová tabule, jízdenky, dekorativní ∞, štítky přes fotky, číslované nadpisy, šipky v kolečkách, dekorativní částice.

## Audit proti zadání (verze `df2cbc7`)

| Zadání | Co chybělo | Co je teď |
|---|---|---|
| 40 let jako příběh, ne tabulka | Historie byly míjející se fotky, stejné jako `/40-let` | Evropa se rozsvěcí po zemích 1987–2027 |
| Data jako lidé | Čísla byly velké nápisy | 4 500 teček, 1 tečka = 100 lidí |
| Hodnota začíná po návratu (ZÁŽITEK → ZKUŠENOST → ZMĚNA → DOPAD) | Dopad byl čtvrtý výřez filmu | Dopad je vlna lidí okolo jednoho člověka |
| Kam lidé jezdí | Mapa měla osm modelových příběhů | Skutečné nejčastější cíle, dvě období |
| Zapojení návštěvníka | Dvě statické výzvy | Dopis a figurka, které žijí; sdílení |

## Scény úvodu

| Kapitola | INTRO / scény | AMBIENT | Ovládání | REDUCED |
|---|---|---|---|---|
| Řetěz (`[data-chain]`) | Film přes celou obrazovku → karta → kruh s prvními prstenci teček (Změna) → malý kruh a vlna přes celou obrazovku (Dopad) | Vlna běží, jen když je vidět | scroll | Čtyři kroky pod sebou, bez plátna |
| Historie a Mapa (`#historie`, kotva `#mapa` uvnitř) | Sedm let: 1987, 1992, 1998, 2004, 2014, 2021, 2027. Počítadlo roku a zemí běží, země blikne žlutě („teď“), přes bílou zmodrá. Potom „Kam Češi jezdí“: pět cest tam a zpátky | Lidé jezdí po trasách | scroll, posuvník roku, najetí nebo klepnutí na zemi, přepínač Dřív / V roce 2023 | Stavy bez přechodu |
| Příběhy | beze změny (osm oken / pás karet) | | | |
| Čísla (`#cisla`) | 879 prvních studentů (9 teček) → 411 400 jako číslice → pět skupin → 86 ze 100 → 450 000 jako obrys Česka → „Další tečka je tvoje.“ | Klid; plátno kreslí jen při pohybu | scroll, pět tlačítek skupin, myš tečky rozhrne | Stavy bez letu |
| Pokračování | Figurka z kvízu se po vrstvách mění v dalšího Erasmáka, dopis se vyplňuje osmi trasami | ano | odkazy, Sdílet | Stojí |

Každá scéna: scroll jen vybírá krok, přechod pak běží v čase. Na telefonu se scény přichytávají (`[data-snap]`).

**Plochy (oprava spec 028):** pozadí úvodu se dřív měnilo najednou pro celou obrazovku a slova mapy při odjezdu zmizela v tmavé. Teď jsou příběhy inkoustový list přes sky a čísla list sky přes příběhy.

## Podstránky
- **Příběh:** konec „Co pokračuje dál“ je celoobrazovková vlna okolo záběru, s tlačítky „Přidat svůj příběh“ a „Sdílet příběh“.
- **Smazáno:** karty faktů, „Proč tento web“ a „Jak pracujeme“ (O výročí); pás fotek a „Každé číslo má své datum“ (Modelový obsah); „Oslavte to s námi“ (`/40-let`). Výzva k vlastní oslavě zůstala jako jeden odkaz u roku 2027.
- **Hra „Fakt, nebo model?“** začíná novým faktem o 35 zemích.

## Technika
Jedno plátno 2D na scénu, 4 500 bodů, žádná nová závislost. Rozmístění se počítá jednou po načtení písma a po změně velikosti (`lib/dots.ts`). Mapa je jeden SVG soubor (60 kB), země jsou `<use>`. Data: `content/erasmus-countries.ts`, stavba mapy `scripts/build-erasmus-map.mjs`.

## Poučení
- `data-live` nastavovat před vytvořením ScrollTriggeru, jinak se změří stará výška a scény přeskakují.
- Žlutá, která se mění rovnou v modrou, je uprostřed špinavě zelená. Vést ji přes bílou.
- Přiblížení mapy nesmí zvětšit popisky (`--zoom` dělí velikost písma).
- Telefon na šířku (844 × 390) je vlastní rozměr. Rozhoduje poměr stran, ne šířka.
- Změna barvy celé obrazovky při scrollu bere text i kapitole, která teprve odjíždí. Barvu mění list.

## Ověření 22. 12. 2026
`scripts/qa-site.mjs`: 513 z 515. Jedna chyba byla špatná očekávaná hodnota v testu (1995 = 19 zemí), opraveno a na finální sestavě ověřeno zvlášť. Druhá je známé měření plynulosti `/pribehy`, které na stroji bez grafické karty neprojde. Po posledních úpravách odstupů a velikosti textu (hlava Čísel, konec příběhu) už celá sada znovu neběžela; všechny scény řetězu, mapy a čísel prošly na deseti rozměrech (1920 × 1080 až 320 × 568 a 844 × 390): slova na obrazovce, nic se nepřekrývá, konzole čistá.

## Neověřeno
Skutečný iPhone (Safari): plynulost plátna se 4 500 tečkami a přichytávání scén. Chybí podklady DZS: data za roky 2024–2026, skutečné příběhy a fotky se souhlasem, kalendář akcí, partneři, oficiální identita výročí.
