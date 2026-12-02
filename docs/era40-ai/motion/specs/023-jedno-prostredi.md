# 023 · Jedno prostředí, pohlcující historie, příběhy pro mobil

**Stav: SCHVÁLENO A NASAZOVÁNO 2. 12. 2026.** Jakub schválil plán i push („naplánuj změny a udělej pak push“).

## 1. Proč
Jakub o `7c5912a`:
- Úvod „není nějak stejnorodý“.
- Příběhy jsou na mobilu „nepraktické“.
- Historie má diváka „víc pohltit“.

Co bylo vidět:
- Každá kapitola měla vlastní systém, vlastní pozadí s ostrou hranou a nadpisy na jiných místech.
- Na mobilu bylo osm pruhů po 70 px a do příběhu se vstupovalo dvěma klepnutími.
- V historii byla vidět jen výseč fotky a text stál v rohu.

## 2. Reference
[FC Porto Memorial](https://memorial.fcporto.pt/) (Significa, Awwwards SOTD 22. 3. 2026). Prohlédnuto živě 2. 12. 2026, jen na počítači 1459 × 812.
- **Ověřeno:**
  - Celá stránka je jedno prostředí: jedno pozadí, jedno písmo a tenká svislá linka se svítícím bodem.
  - Kapitoly začínají stejně: velký název, datum a fotografie přes celou obrazovku.
  - Pevné číslo uprostřed („2594 Títulos“) a kolem něj proplouvající fotky.
  - Měření při scrollu o 200 px: fotka se posunula o 212 px (1,06×), obraz v ní o 204 px a text jen o 3 px.
  - Bez WebGL, plynulý scroll přes Lenis.
- **Neověřeno:** mobilní verze, protože zúžení okna nezměnilo šířku stránky.
- **Nepřebíráme:** tmavou paletu, patkové písmo ani kód.

## 3. Co se změnilo
| Místo | Teď |
|---|---|
| Úvod, celek | Jedna pevná plocha za kapitolami. Nová barva vyjede zdola, když další kapitola dosáhne 80 % výšky obrazovky. Trasa v levém okraji: plná, kudy jsi prošel, tečkovaná, kam jdeš, se žlutým bodem a sedmi zastávkami (odkazy na kapitoly). |
| Začátek kapitol | `.chapter-kicker` („03 · Historie“) a `.chapter-title` (`--fs-chapter`) ve všech kapitolách 02–08. |
| 03 Historie | `YearsFlight`: pevné počítadlo, každá číslice se točí zvlášť, 1987 → 2027. Fotky milníků proplouvají ve dvou pruzích vedle počítadla rychlostí 1,0×, 1,16× a 1,08×. Text milníku stojí pod počítadlem. Barva milníku vyjede zdola, na mobilu se plocha i pruhy pod textem změní najednou. Odkaz „Otoč všech 40 let“ vede na `/40-let`. |
| `/pribehy` na mobilu | Svislý přehled po celých obrazovkách s `scroll-snap`. Hraje jen film na obrazovce, karta ukazuje „05 / 08“ a malou Trasu. Do příběhu vede jedno klepnutí a film navazuje bez skoku. |
| 04 v úvodu na mobilu | Vodorovný pás osmi karet, který se posouvá prstem po jedné kartě. Do příběhu vede jedno klepnutí. |
| Počítač, okna | Beze změny. |

**Omezený pohyb:** milníky jsou pod sebou, Trasa stojí a plocha se mění bez animace.

## 4. Výjimky z DESIGN.md
1. Pevná plocha a pevná Trasa přes celý úvod.
2. Délka historie: 7 × 72 svh na počítači a 7 × 80 svh na mobilu, s CSS sticky a nativním scrollem.
3. `scroll-snap` na `/pribehy` na mobilu.

Žádná nová závislost.

## 5. Ověření
`qa-site.mjs` kontroluje:
- počítadlo, jeden milník naráz a fotky, které nezakrývají text,
- stejné začátky kapitol a Trasu se sedmi odkazy,
- mobilní přehled a pás: hraje jen film na obrazovce a do příběhu vede jedno klepnutí.

Dál běží `qa-route-transition.mjs`, `qa-handoffs.mjs` a `qa-living-route.mjs`.
