# Spec 043 · Typografie podle hlavní reference

**Stav:** HOTOVO 29. 12. 2026. Na `main` 30. 12. 2026.

## Zadání (Jakub, 29. 12. 2026)

„Promysli typografii, jestli dává všude smysl tak, jak je ten text a jeho vizuální zobrazení, jestli je to moderně pojaté, když jedeme tento styl. Podívej se, jak to dělá naše původní hlavní reference.“

## Co dělá maximatherapy.com (změřeno na webu, 1710 × 952 a 390 × 844)

- **Jeden řez.** Nadpisové písmo má pořád stejnou šířku. Krátký řádek prostě skončí dřív, písmena se neroztahují.
- **Málo velikostí.** Zhruba šest, dvě tloušťky.
- **Velký rozdíl.** Obří slovo je proti běžnému textu asi 11 : 1 na počítači a 5 : 1 na telefonu.
- **Klid kolem.** Obří slovo má kolem sebe volno, sloupec textu má kolem 36 znaků.

## Co bylo u nás špatně

Každý řádek se roztahoval přes celou šířku. V jednom nadpisu tak stála vedle sebe úzká písmena (šířka 30) a přetažená (až 151). Vypadalo to jako dva různé fonty. Pod nadpisy bylo přes dvacet blízkých velikostí textu.

## Změny

1. **Jeden nadpis, jeden řez.** Písmena se roztáhnou nejvýš na 84, číslice na 108. Krátký řádek skončí dřív.
2. **Věty se lámou po smyslu.** `evenLines` končí řádky za čárkou a tečkou a nenechá na konci předložku. Předtím „Deset dní, šest / zemí, jeden / společný film.“, teď „Deset dní, / šest zemí, jeden / společný film.“
3. **Méně velikostí.** Pod obřími řádky zůstaly `--fs-lead`, `--fs-note`, `--fs-strong`, běžný text a `--fs-meta`.
4. **Letopočty** 1987 a 2004 stojí jako jedno číslo, ne jako dvě poloviny s mezerou.
5. **Telefon:** „spolu / s lidmi?“ místo „spolu s / lidmi?“.

Zůstává: Roboto Flex, obří řádky přes celou šířku tam, kde je text vyplní, a písmena, která uhýbají ruce.

| Nadpis (1440 × 900) | Šířka písmen před | Po |
|---|---|---|
| Co se vrací / spolu s lidmi? | 93 / 30 | 81 / 30 |
| 452 900 / lidí už vyjelo | 142 / 74 | 104 / 66 |
| 86 ze 100 / je spokojenějších | 142 / 30 | 104 / 30 |
| Deset dní… (výměna) | 142 / 151 / 151 | 84 / 84 / 84 |
| Další příběh je tvůj | 134 | 66 |
