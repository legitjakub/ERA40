# Spec 038 · Začátek homepage

**Stav:** SCHVÁLENO 29. 12. 2026 („pokračuj určitě s tím původním plánem … nenech se přerušit“) a postaveno. Push na živý web schválil Jakub pro chvíli, kdy je všechno hotové a zkontrolované („až tohle vše budeš mít splněno … začni opravovat sám a pushovat potom na live“).

**Zadání (Jakub, 29. 12. 2026):** „co se týče těch prvních sekcí na homepage, proto jsem byl kritickej, to ostatní je úplně zuuuzo“. Týká se jen míst od filmu po mapu. Okna příběhů, čísla, „Další příběh je tvůj“, přechody i podstránky zůstávají.

## Co je na začátku slabé (změřeno na 1440 × 900 a 390 × 844)

| Místo | Nález |
|---|---|
| Film → žlutá | Na počítači se film zmenší do zaobleného rámečku a asi obrazovku a půl jen stojí na prázdné žluté. Ostatní předěly se otevírají jako cesta, tenhle jediný ne. |
| Co se vrací spolu s lidmi? | Hravé, ale po filmu první obrazovka bez jediného člověka. Odpověď na otázku je v nejmenším písmu dole v liště. |
| Kruh s Janou | Kufr začíná holínkou, tedy Janou, a rovnou prozradí konec, který má kruh teprve vyprávět. Janu hrají na fotkách tři různé ženy a u věty „Ven i další třídy“ jsou lidé v kanceláři. Čtyři kroky na 4,4 obrazovky. Tlačítko „Otevřít kruh“ nic neříká. |
| Mapa | Nejdelší část celé homepage: 5,6 obrazovky a devět zastávek, které vypadají skoro stejně. Bez lidí. Roky podrobně ukazuje `/40-let`. |
| Pořadí | První příběh přijde až po 13,5 obrazovky (na telefonu po 12). |

## Návrh

Nové pořadí: **film → co se vrací → příběhy → Jana → mapa → čísla**.

1. **Film se otevře jako kufr.** Zůstane přes celou obrazovku, uprostřed se rozevře na dvě poloviny a vyletí z něj osm věcí. Rámeček i prázdná žlutá zmizí. Telefon: poloviny jdou nahoru a dolů.
2. **Věc odpoví přes celou obrazovku.** Věci se dál házejí. Po ťuknutí se za věcí otevře fotka jejího příběhu a obří věta, co se dostalo k dalším lidem (třeba kladivo: „Spolužákům před první praxí ukazuje, jak se domluvit nákresem.“). Začíná se jiným příběhem než Janiným.
3. **Příběhy hned potom.** Hola, Hallo, Ahoj beze změny vzhledu.
4. **Jana na dva obrazy.** Třída s mapou na zdi a v ní kruh. Ten se otevře do jejího filmu na trávě, který se rozjede. Přes něj se vystřídají tři věty: „Hodina ve třídě.“, „Každý pátek ven.“ a „Ven chodí i další třídy.“ Učitelka je na obraze jen jedna, z třídy se použije výřez bez lidí. Tlačítko „Co bylo dál?“. Její film je jediný záběr, proto se venku nestřídají dva obrazy.
5. **Mapa na tři zastávky.** 1987 jedenáct zemí, 1998 Česko, 2027 všech 35 poprvé pohromadě. „Kam Češi jezdí“ zmizí. Posuvník a pozdravy zemí zůstanou, celá historie je o klik dál.

Odhad: začátek bude asi o třetinu kratší a první příběh přijde kolem čtvrté obrazovky. Změří se až na hotové scéně.

## Stavy

| | |
|---|---|
| Zpátky | Všechno jde stejnou cestou zpět, nic se nepřehrává znovu. |
| Telefon | Stejné scény, ťuknutí místo házení, nativní scroll. |
| Omezený pohyb | Film bez rozevření, věty a fotky vedle sebe pod nadpisem, mapa s tlačítky roků. |
| Klávesnice | Osm věcí jsou tlačítka, odpověď se přečte. |

## Co se při stavbě změnilo proti návrhu

- **Poloviny filmu se vyklápějí směrem od diváka**, ne k němu. Jinak není vidět, že mají hloubku, a vypadá to jako obyčejné rozjetí do stran.
- **První věc (kladivo) odpoví sama při scrollu**, jakmile na ni člověk sáhne, rozhoduje jen ruka.
- **Okna příběhů vyjedou přes stojící scénu s kufrem**, bez předělu mezi nimi.
- **Třída je vedle věty, ne za ní.** Je to jiný výřez bez lidí a bez mapy na zdi. Jakub: „obrázky zbytečně zasahují do textu“.
- **Rok a počet zemí jsou v levém sloupci, mapa vpravo.** Na telefonu rok, mapa, text pod sebou.
- První příběh přijde po 2,7 obrazovky (dřív 13,5).

## Dotčené soubory

`app/page.tsx`, `hero/Hero.tsx`, `suitcase/*`, `circle/BeforeAfter.*`, `map/EuropeYears.*`, `content/erasmus-countries.ts`, `scripts/qa-site.mjs`. Žádná nová závislost, žádné stahování fotek. Film ani jeho titulek se nemění.
