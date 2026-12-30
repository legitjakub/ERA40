# 046 · Kurzor a čistší úvod

**Stav:** HOTOVO, na `main` 30. 12. 2026.
**Zadání (Jakub, 30. 12. 2026):** „ještě bych změnil cursor na něco zajímavého, ať to k tomu sedí“ a k úvodnímu videu, řádku „1987–2027. V Česku od roku 1998.“: „to se mi tam nelíbí, tam to tak nějak taky vyčisti, pak vše pushni“.

## Kurzor
**Věta:** Šipka z mapy, která ti řekne, co s věcí jde udělat.

| Kdy | Co je vidět |
|---|---|
| Všude | střelka z mapy ve dvou půlkách, žluté a oranžové, s tmavým obrysem |
| Odkaz, tlačítko | ukazující ruka v modrém rukávu |
| Věc, která se dá vzít | otevřená ruka, při tahu pěst |
| Mapa a její osa let | dvě šipky do stran |
| Obrázek, který na ruku odpovídá | k tomu dlaždice klíčového slova: „Pojď dál“, „Vytáhni“, „Znám!“, „Projdi“, „Hoď“, „Beru“, „Pauza“ |

- **Kresba** má dvě půlky jako hlavy v kvízu a obrys, takže je vidět na všech barvách webu. Zdroj je `web/scripts/cursors.mjs`, výstup `web/public/cursors/` (32 × 32 a dvojnásobek). Větší kurzor Chrome u okraje okna nahradí systémovým.
- **Kurzor je nativní** (`cursor: image-set(…)`), nikdy se nezpožďuje za myší. Skript hýbe jen slovem.
- **Slovo** visí za kurzorem na pružině (tuhost 190, tlumení 11, náklon nejvýš 26°), otevře se za 0,32 s a zmizí za 0,14 s. Zmizí při kliknutí a po dobu scrollu, u pravého a spodního okraje se překlopí. Na tlačítku s nápisem se neukazuje.
- **Barva slova** se řídí plochou pod rukou: žlutá, na žluté modrá.
- **Bez kurzoru zůstává:** dotyk, vynucené barvy a vyšší kontrast (tam platí systémový). Při omezeném pohybu slovo jen naskočí.

Nové slovo se přidá atributem `data-say` na prvek, žádný další kód není potřeba.

## Úvod
Pryč je řádek s roky a tečkou, tenká bílá čára, popisky záběrů a jejich ztmavení. Zůstává „40 let Erasmu+“, věta, dvě tlačítka a pauza, vše v jedné řadě u spodního okraje. Na 320 px se „všechno.“ nevešlo na šířku, písmo se teď zmenší podle displeje.

## Kontrola
`qa-site.mjs`: kresby se načtou ve správné velikosti, slovo přijde nad oknem příběhu, zakývá se, neopustí obrazovku, při scrollu zmizí a prst ho nikdy neuvidí.

## Oprava po nasazení (30. 12. 2026)

- **Tlačítka na filmu nešla stisknout.** Řada s pauzou ležela přes „Objev příběhy“ i „Jak to začalo“. Řada teď ruku pouští a bere ji jen pauza. Našel Jakub na živém webu.
- **Obrázky úvodní stránky** si řeknou o načtení pět obrazovek předem (`ui/Ahead.tsx`). Na živém webu jinak rychlý návštěvník potkal prázdnou scénu. Hlídá se celá sekce, ne obrázek: postava schovaná pod okrajem scény se jinak nikdy nepočítá jako blízká.
- **Poučení:** vrstva přes celou řádku potřebuje `pointer-events: none`. Kontrola „je tlačítko vidět“ nestačí, `qa-site.mjs` na úvodu opravdu klikne a ověří, kam to vedlo.
