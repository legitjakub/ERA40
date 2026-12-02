# 022 · Úvod jako cesta jedné zkušenosti

**Stav: SCHVÁLENO K NASAZENÍ 2. 12. 2026** (Jakub po náhledu: „Jo“). Jakub 2. 12. 2026: úvod má být „mnohem hezci“, vše má na sebe navazovat a plnit zadání.

## 1. Proč
Úvod měl na počítači 28,6 obrazovky. Skoro polovinu zabírala pomalá řada osmi příběhů a malá fotka vedle textu se opakovala asi dvacetkrát. Hlavní myšlenka, že hodnota cesty začíná po návratu, byla až dole. Nahoře byly obecné vzpomínky včetně fotky z vlaku.

## 2. Nápad
Jedna zkušenost ve čtyřech krocích: **zážitek → zkušenost → změna → dopad**. Pak každá kapitola ukáže to, co návštěvník najde i na podstránce. Osm kapitol, jejich pořadí, kotvy i úvodní film zůstávají. Úvod má 19 obrazovek.

## 3. Reference
Codrops, [Sticky Grid Scroll](https://tympanus.net/Tutorials/StickyGridScroll/) (živě 1. 12. 2026, jen počítač): scéna stojí, scroll mění velikost a polohu obrazu a uvolní místo textu. Stejná reference jako u specu 021. Kód ani vzhled nepřebíráme, časování je vlastní.

## 4. Choreografie
| Kapitola | Co se děje | Vede na |
|---|---|---|
| 02 Prolog + řetěz | film modelové Jany je přes celou obrazovku, zúží se do okna vlevo, přejede doprava a rozdělí se na osm oken; další barva vyjede jako rovná plocha; každý krok polovinu své dráhy stojí | její příběh |
| 03 Historie | kolo z `/40-let` se scrollem otáčí od milníku k milníku; jde s ním otáčet i rukou | `/40-let` |
| 04 Příběhy | stěna osmi filmových oken z `/pribehy`, bez zvuku | stránky příběhů |
| 05 Mapa | výběr města změní trasu a příběh | stránky příběhů (dřív vyskakovací okno) |
| 06 → 07 Návrat a Čísla | korálová a mátová plocha; dělicí čára dál přechází ve větvení (spec 008) | příběhy |
| 08 Pokračování | dvě velká okna, to pod kurzorem se rozšíří | formulář a kvíz |

Všechny věty v řetězu vycházejí z existujícího modelového příběhu a jsou tak označené. Nová čísla, akce ani partneři nepřibyli.

**Omezený pohyb:** film stojí, čtyři kroky jsou pod sebou a kolo se scrollem neotáčí.

## 5. Výjimky z DESIGN.md (schválené)
1. Délka scén, které při scrollu stojí: řetěz 430 svh na počítači a 360 na mobilu, kolo 330 a 280. Běžný limit posunu je 250 a 100 svh. Používají CSS sticky a nativní scroll.
2. Kolo v úvodu reaguje na scroll i na ruku.
3. Předávky fotky Historie → Příběhy (spec 008A) a Příběhy → Mapa a putující vzpomínky jsou zrušené, protože jejich kapitoly nahradily nové.

Žádná nová závislost.

## 6. Co ze zadání chybí
Přehled akcí a partneři čekají na potvrzené podklady. Redakční systém, měření a skutečné příběhy potřebují rozhodnutí DZS.
