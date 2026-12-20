# 028 · Systém listů: jedna plocha, jeden pás, změna barvy jen listem

**Stav: POSTAVENO 20. 12. 2026 večer.** Jakubův pokyn: „Je to takové nesystematicky napojené mezi sebou, ty sekce naplácané, a to úplně všude. Projeď to, analyzuj vše, posuzuj sám, měň ve velkém, dělej vše sám a pak na main.“ Použité skilly: `frontend-design` (jedna výrazná věc, struktura nese informaci), `era40-visual-qa`, `era40-creative-refinement`.

## Audit (verze `6d4b541`, 1440 × 900 a 390 × 844, všechny stránky)

| # | Co nesedí | Kde | Proč to působí naplácaně |
|---|---|---|---|
| 1 | Každá stránka má jinou barvu podkladu. | Úvod sky, Příběhy ink, příběh Terezy žlutá (další příběhy mátová a korálová), `/40-let` bílá, kvíz žlutá, formulář korálová, O výročí mátová, kredity a modelový obsah mátový úvod a bílé tělo. | Šest „světů“. Přechod mezi stránkami mění celé prostředí, takže stránky nevypadají jako jedna výstava. Uvnitř kvízu a formuláře se barva měnila s každou otázkou. |
| 2 | Barva se mění na rovném řezu. | Mátová → bílá → ink na O výročí, bílá → sky → bílá → ink na `/40-let`. | Pásy jsou na sebe jen položené, nic je nespojuje. |
| 3 | Každá sekce má vlastní hlavu. | Nadpisy 2,3–7 rem, jednou nad textem, jindy vedle, jindy v jednom sloupci. Odstupy 40–140 px podle stránky. | Žádný rytmus, každá sekce je „jiný web“. |
| 4 | Stejný obsah dvakrát. | `/40-let` končila stejnými pěti scénami „v číslech“ jako úvod (#cisla). | Kopie sekce na druhé stránce. |
| 5 | Dvě výzvy za sebou. | O výročí: „Sdílet příběh“ v sekci a hned znovu v patičce. Modelový obsah: „Tvůj příběh by byl skutečný“ a hned „Co z tvé cesty pokračuje?“. | Konec stránky se opakuje. |
| 6 | Skrytá chyba. | Pravidlo `main:has(#budoucnost) ~ .footer .call` | Next nechává navštívené stránky skryté v dokumentu. Po návštěvě úvodu proto výzva v patičce zmizela i na dalších stránkách. |

## Systém

1. **Jedna plocha.** Celý web stojí na sky (`--f-sky`). Platí to pro úvod, všechny podstránky, příběhy, kvíz, formulář, 404 a barvu přechodu mezi stránkami. Výjimkou je `/pribehy`, které zůstávají na ink. Sun, mint a coral zůstávají jen uvnitř ilustrací (postavy kvízu). `content/fields.ts` exportuje jedno `field`.
2. **List.** Plocha se mění jen tak, že přes ni přijede list (`.sheet`, `globals.css`) se zakulaceným horním okrajem (`--sheet-r`) přes konec předchozího pásu. Bílý list nese čtení a seznamy: právní text, kredity, fotky a čísla v modelovém obsahu, „Kdo za webem stojí“. Inkoustový list je další film na konci příběhu a patička. Úvod už to tak dělal (barva kapitoly „vyjede zespodu“, spec 023), teď to platí všude. Na bílém je bílá karta, na sky bílá karta (obálky `/40-let`, hra, fakta).
3. **Jeden pás.** Každá sekce podstránky je `.band`: stejný okraj (`--side`), stejný odstup nahoře i dole (`--band-y`). Hlava `.band-head` má vlevo nadpis `.chapter-title` (stejný styl jako kapitoly úvodu) a vpravo lead. Na telefonu je pod sebou. Nadpisy uvnitř bílého listu jsou o stupeň menší (`--fs-h2`).
4. **Jeden konec.** Každou stránku zavírá inkoustový list patičky. Výzvu „Co z tvé cesty pokračuje?“ nemá úvod, formulář ani příběh, které končí vlastní výzvou. Rozhoduje cesta (`FooterCall`, `usePathname`), ne `:has`.

## Změny po stránkách
- `/40-let`: obálky jsou bílé listy na sky. „V číslech“ je pryč (zůstává jednou v úvodu, `#cisla`). Po roce 2027 následuje „Oslavte to s námi“ v pásu s odkazem „Erasmus v číslech“.
- O výročí: brána „40“ a karty jsou na sky. Proč, hra a Jak pracujeme jsou v pásech. „Kdo za webem stojí“ je bílý list. Druhé tlačítko „Sdílet příběh“ je pryč a věta o souhlasu je lead v hlavě sekce.
- Modelový obsah: postavy na sky, fotky a čísla na jednom bílém listu. Závěrečná sekce o sdílení je pryč, její věta je v hlavě postav.
- Kredity a ochrana údajů: úvod na sky, obsah na bílém listu.
- Příběh: sky místo barvy podle příběhu. Další příběh přijede jako inkoustový list.
- Kvíz a formulář: všechny otázky a cesty na sky (stírání barev zůstalo v kódu, jen na stejné barvě).
- Patička: inkoustový list se zakulaceným vrškem. Konce stránek mají místo na `--sheet-r`.

## Bez změny
Choreografie úvodu (jedna plocha už od spec 023 a 026), feed `/pribehy`, menu (bílý list od spec 026).

## Neověřeno
Skutečný iPhone (Safari): zakulacený vršek patičky a další film při `100svh`.
