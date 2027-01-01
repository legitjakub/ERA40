# 051 · Tři další přechody z úvodního filmu

**Stav:** VYBRÁNA VLAŠTOVKA (Jakub, 1. 1. 2027: „1.“, D-079). Zabudovaná ve větvi, nahradila dveře ze specu 038. Na živém webu zatím není, push čeká na Jakubův souhlas.
**Zadání (Jakub, 31. 12. 2026):** „Přechod úvodní sekce (navrhnout další 3 formáty animace)“. Dřív: „navrhni něco lepšího než ty dveře“ (spec 049).

Všechny čtyři končí ve stejné žluté scéně s kufrem, jdou stejnou cestou zpátky a na telefonu stačí jeden tah.

| | Nápad | Co je vidět |
|---|---|---|
| **Slovo** (049) | „Všechno“ to opravdu udělá | Žluté pole slova zalije obrazovku a písmena naskáčou do kufru |
| **Vlaštovka** | Film se složí a odletí | Obraz se přehne v papírovou vlaštovku, stejnou jako mezi kapitolami a jako kurzor, a odletí přes okraj |
| **Nula** | Výročím se projde dovnitř | Kamera proletí nulou ze „40“, za ní už čeká otevřený kufr |
| **Kufr** | Cesta přijede | Kufr na kolečkách přejede přes film, táhne za sebou žlutou scénu, zabrzdí na svém místě a otevře se |

## Reference
Maxima Therapy (rozbor `references/reference-analysis/2026-12-29-maxima-therapy.md`): jeden prvek, který už na scéně je, převezme obrazovku a stane se další scénou. Každá varianta má jiný prvek z ERA40, tvary z reference nepřebíráme.

## Doporučení
**Vlaštovka.** Spojuje film s cestami mezi kapitolami i s novým kurzorem, takže má celý web jeden motiv. Film je v ní vidět nejdéle.

## Výjimky z DESIGN.md (schválené výběrem)
- V jedné scéně se hýbe víc věcí po sobě.
- Úvod je na počítači o 0,4 obrazovky delší, na telefonu trvá přechod 2,4 s (dnes 1,1 s).
- Bez nové závislosti, bez WebGL.

## Ověřeno na prototypech
Průjezd na 402 × 714 a 1440 × 900 natočený po snímcích: 60 snímků za sekundu (medián 16,7 ms, p95 nejvýš 16,8 ms), bez chyb v konzoli. **Neověřeno:** Safari, skutečný a slabý telefon, klávesnice, sada `qa-site.mjs`.

## Soubory prototypů
`prototypes/051-prechody-z-filmu/prototyp.patch` (adresa `?prechod=slovo|vlastovka|nula|kufr`). Ve webu zůstala jen Vlaštovka, přepínač ani ostatní varianty v něm nejsou.

## Vlaštovka ve webu
| Část cesty | Co se děje |
|---|---|
| 0–7 % | Zmizí text, film hraje přes celou obrazovku |
| 7–50 % | Film se zmenší na list a přeloží se: dva rohy, pak dvě křídla |
| 50–72 % | List se složí napůl, natočí se a obraz na něm vybledne do bílé |
| 66–86 % | Vyjede kufr, zleva přijede otázka |
| 88–98 % | Vlaštovka odletí vpravo nahoru a z kufru vyskočí věci |

Zpátky jde všechno stejnou cestou, věci přitom zůstanou v kufru a klesnou s ním. Omezený pohyb ukáže rovnou otevřený kufr, bez vlaštovky.

**Soubory:** `web/src/components/hero/plane.ts` (kreslení listu), `Hero.tsx`, `Hero.module.css`, `people/Suitcase.tsx`, `layout/SiteNav.tsx`, `lib/motion/calm.ts` (`CALM.film` 2,4 s).

**Proti prototypu přibylo:** věci v kufru jsou dosažitelné klávesnicí, spoje mezi díly listu neprosvítají, hlavička mění barvu až ve chvíli, kdy z ní list odjede, stín pod hlavičkou při skládání mizí a kufr je schovaný i bez lišt Safari.

**Ověřeno 1. 1. 2027:** průchod tam i zpátky na 390 × 844, 844 × 390 a 1440 × 900, Safari na simulovaném iPhonu 17 Pro, klávesnice, omezený pohyb, přímý odkaz na kufr. Celá sada `qa-site.mjs` bez chyby (dva testy se musely naučit počkat na konec odletu), 60 snímků za sekundu, na telefonu i při šestinásobném zpomalení procesoru medián 16,7 ms. **Neověřeno:** skutečný telefon.
