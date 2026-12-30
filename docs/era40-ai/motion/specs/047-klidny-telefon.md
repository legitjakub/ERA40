# 047 · Klidný telefon

**Stav:** HOTOVO 30. 12. 2026, push na main schválil Jakub týž den („Ano, pushni“).
**Zadání (Jakub, 30. 12. 2026):** „Na mobilu ty přechodové věci mezi sekcema zpomal trochu, ať to vynikne. Jak tam máme ten scroll na mobilu automatickej jednodušší, tak to nevynikne. Zároveň si udělej analýzu, jestli všude se na mobilu zobrazuje při scrollech a nejen to dobře.“

## Věta
Prst listuje stejně rychle jako dřív, obraz si vezme vteřinu pro sebe.

## Příčina (změřeno, 390 × 844)
Jeden tah je jedna obrazovka (spec 044) a prohlížeč ji dosadí asi za 0,7 s včetně tahu. Všechno, co bylo navázané na polohu stránky, se do toho muselo vejít: cesta byla vidět 0,2–0,35 s, předmět na 2–3 snímky, papírová vlaštovka na jeden.

## Řešení
- **Scroll zůstává prohlížeči.** Nezpomaluje se, nezachytává a nic se nezamyká.
- **Obraz má nejvyšší rychlost** (`lib/motion/calm.ts`). Scéna jde za prstem, ale celá změna trvá aspoň tolik:

| Co | s |
|---|---|
| film se rozevírá na dvě půlky | 1,1 |
| louka se otevírá přes obrazovku | 1,15 |
| číslo 40 jako okno | 1,3 |
| brány let | 1,3 |
| slovo příběhu přes obrazovku | 1,25 |
| cesta mezi kapitolami | 1,45 |
| předmět, který jen přeletí | 1,2 |
| kufr nad názvem webu | 1,7 |

- **Cesta mezi kapitolami** se na telefonu otevírá přes celou obrazovku: žlutá čára, první barva, barva další kapitoly, přes ně velký předmět (52 % šířky). Uprostřed letu zpomalí. Kapitola se pak odkryje shora šikmou hranou.
- **Co se spouští samo, počká** (`covered()` / `uncovered()`): klíčová slova, mapa let, příjezd lidí i kresba čáry začnou, až když je čtenář vidí.
- **Kdo pospíchá, nečeká.** Další tah rozjetý přechod pětkrát zrychlí, skok z menu ho vynechá.
- **Počítač a omezený pohyb** se nemění.

## Co našla kontrola telefonu
| Kde | Chyba | Oprava |
|---|---|---|
| Patička všude | nad názvem zůstával pruh předchozí sekce, na nízkém telefonu se nevešla na výšku a na 320 px přetékala do strany | je to celá obrazovka jako každá jiná |
| Poslední kapitola úvodu | na nízkém telefonu byly odkazy pod okrajem a další tah je přeskočil | dvě tlačítka v jedné řadě, menší mezery |
| „Jaký jsi Erasmák“ | stránka nezastavovala po částech, další sekce uvízla v půlce | zastavuje jako zbytek webu |
| Výsledek kvízu | na 360 × 640 text přetékal přes kufr a poznámka byla uříznutá | vejde se ve všech výsledcích od 320 px |
| Mapy v příbězích | názvy zemí se ztrácely na obrysech, pod mapou zbýval prázdný pás | název stojí na barevné dlaždici, mapa sahá až dolů |
| Konec příběhu | hlavička zůstávala barevná přes tmavý film | řídí se filmem pod ní |
| Konec přechodu | v levém dolním rohu zůstal úzký barevný klín (`visibility` mají i jednotlivé plochy, nestačí schovat vrstvu) | schovají se všechny |
| Telefon, který nestíhá snímky | tah se spletl se skokem stránky a přechod se vynechal; v Safari to nastalo hned v kvízu | skok se pozná podle skutečné délky snímku |
| Odchod z kvízu na `/zapojte-se` | nová stránka začala až u patičky, protože Next nechává starou stránku schovanou i s jejími zarážkami | zarážku nasazuje a odebírá efekt |
| Načtení úvodu na pomalém telefonu | stránka stála 3,5 s (procesor 6× pomalejší): každý velký nadpis se změřil a hned zapsal, takže prohlížeč počítal rozvržení 283× | nadpisy se změří najednou a pak se zapisuje (`settle` v `lib/motion/fit.ts`); blokování asi 1 s |
| Adresa `/#%` | poškozená kotva shodila celý úvod na anglickou chybovou stránku | čtení kotvy je chráněné, úvod se otevře nahoře |
| Obnovení stránky | čtenář někdy skončil v jiné kapitole (bylo i na živém webu) | `lib/motion/place.ts` drží místo, než scény dorostou |

## Kontrola
- `qa-site.mjs`: celá sada včetně nového bloku „Spec 047“ (čtyři velikosti telefonu, zahozené snímky, obnovení stránky). Výsledek 30. 12. 2026: samostatně 991 z 991 kontrol, plynulost 4 ze 4. Po specu 048 celá sada znovu, 1 003 z 1 003.
- Safari v simulátoru iPhonu 17e, skutečné tahy: celý úvod, kvíz tam i zpět, celý příběh, patička.
- Neověřeno na skutečném telefonu.

## Poučení
1. Animaci navázanou na scroll měř na telefonu skutečným tahem. Programový posun ukáže jinou rychlost.
2. Zarážka `[data-snap]` bez `top` se posadí pod vnitřní okraj scény a stránka zastaví vedle.
3. Obnovení stránky zkoušej víckrát. Závod mezi prohlížečem a scénami se ukáže jen někdy.
4. Kontrola „vrstva je schovaná“ nic neříká o jejím obsahu. Test se ptá i na potomky.
5. Rychlost za snímek se nesmí počítat z oříznutého času, jinak se pomalý snímek tváří jako skok.
6. Chrome s vypnutou lištou neukáže, co dělá Safari s krátkou výškou (390 × 664). Měř i tu.
7. Komponenta, která se na stránce opakuje, nesmí při startu střídat čtení a zápis. Test počítá vynucená rozvržení (`load …: headlines are measured together`), protože čas na vytíženém počítači kolísá.
8. Kdo kreslí podle nadpisu hned po změně textu, zavolá nejdřív `settle()`. Jinak kreslí podle starého slova.
