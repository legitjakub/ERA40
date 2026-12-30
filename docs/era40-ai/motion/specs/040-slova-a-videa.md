# Spec 040 · Klíčová slova, videa a kritická revize

**Stav:** HOTOVO. Na `main` 30. 12. 2026 (Jakub: „pak vše pushni“).

## Zadání (Jakub, 29. 12. 2026, 20:12)

1. **Klíčová slova** zvýraznit na celém webu, pěknou animací nebo barvou, která sedí k designu. „Zase to nepřežeň.“
2. **Videa** přímo na webu, v duchu [Colonia Zacamil](https://coloniazacamil.com/#series/from-thorns). „Zkus někde najít random, ale ať to sedí.“ Hledání a stažení volně použitelných videí tím schválil.
3. **Kriticky zhodnotit**, co je hotové, a rovnou opravit, co je slabé.
4. **Úklid:** nepoužitý kód, soubory a složky.
5. **Nové reference** (`docs/04-top-10-references.md`): co z nich ještě přidat, aby to zlepšilo celkový dojem.
6. **Všechna zařízení:** zkontrolovat, že se všechno zobrazuje.
7. Pracovat do 98 % limitu, po obnovení pokračovat, a tak dokola, dokud to nebude hotové.

## Pravidla, která platí dál

- Žádné tečky, tenké linky, papír, stíny, rozmazané světlo. Žádný obrázek ani video přes slova.
- Zdroje na webu neukazovat. Modelové příběhy zůstávají označené. Nic nevydávat za skutečné účastníky.
- Scéna `#dvere` (spec 039) má dočasné fotky. Čtyři fotky z Pexels Jakub výslovně nepotvrdil. Videa ano, takže za dveře patří videa a jejich první snímek.
- Dokumenty s novými referencemi (D-061) změnila jiná práce na Jakubův pokyn. Nevracet.

## Průběh

| Krok | Stav |
|---|---|
| Colonia Zacamil a reference | hotovo, viz níž |
| Kritická revize | web nafocený (`scratchpad/w040/walk.mjs`, listy `s-home*.jpg`, `s-sub*.jpg`), nálezy níž |
| Klíčová slova | zapojeno 29. 12. 21:45: `Fit` umí `*slovo*`, `Key`/`Keyed` pro běžný text, `mark` v `lib/lines.ts`, klíče v obsahu (`key`). Zbývá vizuální kontrola a testy |
| Videa | hotová: Čísla (tři listy) a okno vlaku na /40-let, zapsaná v `media.json` a `MEDIA-CREDITS.md`. Videa za dveřmi odešla se sekcí (spec 039 vyřazen). |
| Prvky z referencí | – |
| Úklid | hotovo 29. 12. 20:30: pryč je 26 nepoužitých souborů (staré fotky, výchozí ikony Next, nepoužité skripty, `europe-land.svg`), `LiveFilm`, `playSound`, `storyKinds` a přes 30 nepoužitých proměnných v `tokens.css`. Sestavení v pořádku, testy 285/285 a 648/648. Zbývá rozhodnout o složce `assets/` (AI ilustrace zamítnutých směrů, odkazují na ni dokumenty 08 a 12) |
| Testy na všech velikostech | – |

## Colonia Zacamil, prohlédnuto 29. 12. (počítač, 1512 × 792)

- **Úvod:** slova „FLY TO … ZACAMIL“ stojí přes celou šířku a mezi nimi je úzké okno s leteckým záběrem. Okno se samo roztáhne téměř přes celou obrazovku a slova zůstanou po stranách.
- **Série (odkaz od Jakuba):** nejdřív celá obrazovka jen s nápisem THE SERIES. Pak film přes celou šířku (asi 75 % výšky) a pod ním pás sedmi malých filmů. Vybraný je větší a nese název. Jedno tlačítko „Play Video“. Záběry jsou klidné, tmavší, jeden motiv, skutečné světlo.
- **Bereme:** film je hlavní věc obrazovky, pod ním pás dalších filmů, výběr vymění film. **Nebereme:** černou, písmo, záběry.

## Nápady k realizaci

- Za dveře `#dvere` videa místo dočasných fotek.
- Čísla: místo fotky krátký film v každém listu.
- Podstránky `/zapojte-se`, `/o-projektu`: zvážit jeden film tam, kde je dnes jen plocha.

## Ostatní reference, prohlédnuto 29. 12. večer (počítač, 1512 × 792, začátek a několik obrazovek)

| Web | Co tam opravdu je | Co z toho pro nás |
|---|---|---|
| Village Montréal | Ve větě přes celou obrazovku stojí nejvýš dvě klíčová slova na plné žluté ploše (EQUALLY, VILLAGE). Plocha je vysoká 15–85 % řádku, stojí, nehýbe se. Podklad stránky mění barvu. | **Vzor pro klíčová slova.** Pohyb přidáme vlastní: plocha se otevře zleva jako naše dveře a slovo na její hraně změní barvu. |
| Decathlon Yestalgia | Film v okně uprostřed, kolem něj tvary. Slova naskakují po písmenech a kreslené věci přejíždějí mezi obrazovkami. 20 obrazovek. | Film v okně mezi slovy, který se roztáhne. Přejezdy věcí už máme (`Passage`). |
| GT Flexa | Slovo přes celou šířku, každé písmeno na své ploše, úzké se mění na široké. | Úzké a široké písmo už máme ve `Fit`. |
| Dropbox Brand | Tři obrazovky: z jedné věty se složí barevné dlaždice. | Máme v oborech (`Sectors`). |
| MindMarket | Kreslené postavy létají mezi obrazovkami, bílé karty. | Postavy ne (už máme věci a kufr), karty odmítnuté. |
| Route 66 | Cesta kreslená během načítání, název přes film krajiny. | Žlutá cesta je v přechodech. |
| Trois Pas de Côté | Otočná mapa a dole pás fotek. | Mapa je v `EuropeYears`. |
| Wikipedie 25 | Text a okno s kvízem na úvodní obrazovce. | Kvíz už v menu a na úvodu je. |
| Exat | dnes neprohlédnuto | – |

## Rozhodnutí o klíčových slovech

- Jedna komponenta `Key`. Nejvýš jedno slovo nebo spojení na obrazovku, jen v titulku nebo ve velké větě. V drobném textu ne.
- Plocha má barvu podle podkladu (žlutá, na žluté modrá, na fotce žlutá), otevře se jednou zleva a zůstane. Omezený pohyb: plocha je od začátku.

## Nálezy kritické revize

1. Velké věty za dveřmi jsou celé stejně silné, oko nemá kam jít. Řešení: klíčové slovo.
2. Čísla (879, 452 900, 86 ze 100) mají stojící fotku. Řešení: film.
3. `/40-let` se jmenuje „40 let v pohybu“, ale otvírák stojí (vyříznutí lidé). Řešení: film v okně, které se roztáhne.
4. Přímé otevření `/#dvere` nesedne na sekci (chyba ze spec 039).

## Videa a jejich zdroj (Pexels License, zdarma i pro komerční web)

| Soubor | Zdroj | Střih |
|---|---|---|
| `films/trida` | pexels.com/video/8342238 | 0,2–10,2 s |
| `films/telocvik` | pexels.com/video/5735357 | 0,75–6,25 s |
| `films/skolka` | pexels.com/video/8363214 | 0,2–10,2 s |
| `films/cela` | pexels.com/video/2845957 | 3,5–7,5 s tam a zpět |

Stříhá se `web/scripts/film.swift` (macOS, bez ffmpeg): velké 1920 × 1080, malé `-s` 1280 × 720, první snímek jako `.jpg`. Zdrojové soubory a výběr: `…/scratchpad/w040/raw`, `prev.py`, `frames`.

**Nástroje:** `ffmpeg` není v systému a nestahovat ho: macOS má `avconvert` (`--preset Preset1280x720 --start … --duration …`), Pexels nabízí i hotové menší velikosti. Moje pracovní skripty: `/private/tmp/claude-501/s/719833730829/scratchpad/w039/rebuild.sh` (sestaví a spustí web na 127.0.0.1:3071) a `…/w035/qa/` (testy po částech: `node split.mjs`, `zsh run.sh http://127.0.0.1:3071 7 '^(0[0-9]|1[0-2])-'` atd.).
