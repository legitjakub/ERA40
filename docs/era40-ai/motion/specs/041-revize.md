# 041 · Revize celého webu (29. 12. 2026)

**Zadání (Jakub, 29. 12. 2026 večer):** projít každou sekci jako art director na 1440 × 900 i 390 × 844, pak udělat 5–8 viditelných změn, nejdřív ubírat. Bez ptaní: velikosti, mezery, zalomení, časování, zjednodušení animace, oprava mobilu. Zeptat se předem: odstranění celé sekce, nová sekce, nový velký efekt, nová knihovna. Úvodní film, směr a homepage od oken příběhů dál se nechávají, tam jen chyby. Nic nepushovat.

**Dveře (039):** „ta sekce s těma dveřma a ta tematika je zbytečná … vrátil zpět jak to bylo předtím“, upřesnění „myslím jen tu sekci“. Sekce odstraněna, na jejím místě je zase přechod s glóbusem. Kód a čtyři filmy leží jen lokálně v `refs/zaloha/dvere-039`.

**Obsah je maketa:** za pár dní přijdou skutečné příběhy, fotky a údaje. Návrh proto musí unést výměnu obsahu.

## Hodnocení

### Homepage

| Sekce | Verdikt | Proč |
|---|---|---|
| Úvodní film | nechat | silný začátek, jeden nadpis, jedno tlačítko |
| Co se vrací spolu s lidmi (kufr) | nechat | kreslené předměty jsou naše a je jasné, co udělat; zvětšena jen věta pod nadpisem |
| Okna příběhů | nechat | nejsilnější místo webu |
| Hodina ve třídě → Každý pátek ven | zvýraznit | chyběla fotka prázdné třídy, takže nebyl vidět rozdíl uvnitř a venku |
| Čtyři dveře | odstranit | pět scén navíc a cizí téma (rozhodl Jakub) |
| 40 let na mapě | nechat | jeden rok, jedna mapa; zvětšen vysvětlující text |
| Čísla | zjednodušit | zvýrazněné bylo slovo „prvních“, ne číslo 879 |
| Kdo všechno jel | nechat | jasné pruhy, jeden dotek |
| Najdi svůj rok | nechat | žlutá plocha se dotýkala popisku, opraveno |
| Další příběh je tvůj | nechat | tužka letěla přes menu a popisek „Odkud“ se dotýkal plochy, opraveno |

### Podstránky, menu a patička

| Místo | Verdikt | Proč |
|---|---|---|
| Příběhy | nechat | každý příběh má celou obrazovku a jeden dotek |
| Stránka příběhu | nechat | film, věta, mapa, další příběh; pořadí drží |
| 40 let v pohybu | nechat | okno vlaku se otevře do roku 1987; každý rok má jinou kompozici |
| Jaký jsi Erasmák? | nechat | jedna otázka na obrazovku, odpověď se skládá v kufru |
| Sdílet příběh | nechat | tři volby, velká pole, chyba stojí u svého pole |
| O výročí | nechat | krátké, bez zbytečných textů |
| Ochrana údajů, 404 | nechat | stejný jazyk jako zbytek webu |
| Menu | zvýraznit | malé písmo na z poloviny prázdném listu; list zůstává bílý (Jakubovo rozhodnutí ze 17. 12.) |
| Patička | nechat | jeden nadpis, tři odkazy, dvě loga |

## Změny

1. **Dveře pryč**, na jejich místě je zase přechod s glóbusem a mapa.
2. **Prázdná třída je vidět.** Pravidlu `.room img` chybělo tělo, a tak spadlo pod `visibility: hidden` dalšího pravidla. Chyba je i na živém webu. Teď je uvnitř prázdná učebna a v kruhu pohled ven.
3. **Věty pod obřími nadpisy** mají jednu společnou velikost `--fs-note` (17–28 px podle šířky i výšky obrazovky). Dřív měla každá scéna svou a na velké obrazovce i na tabletu byly drobné.
4. **Menu:** šest míst zaplní výšku obrazovky (na 1440 × 900 86 px místo 45 px, na telefonu 43 px místo 31 px).
5. **Méně zvýraznění:** u Čísel je zvýrazněné číslo 879, ve třetím kroku třídy zvýraznění není.
6. **Kreslené předměty už nelétají přes menu**, vyjíždějí zpod lišty.
7. **Mezery u žlutých ploch:** „Najdi svůj rok“ a „Další příběh je tvůj“ se nedotýkají popisků.

Vlastní animace, nová sekce ani knihovna nepřibyla.

## Kontrola
30. 12. 2026. Celý web prošel znovu na osmi velikostech obrazovky, spolu se specem 044: slova celá, žádný obraz přes text, odkazy, formulář (odeslání jen naoko, nic se neuložilo), kvíz, klávesnice, omezený pohyb a přechody mezi stránkami. Výsledky a co se cestou opravilo jsou ve specu 044.
