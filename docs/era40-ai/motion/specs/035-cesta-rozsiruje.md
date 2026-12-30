# Spec 035 · Cesta rozšiřuje

**Stav:** schváleno 29. 12. 2026 v sytých barvách („Syté, do webu“), včetně pěti výjimek z DESIGN.md níže. Zveřejněno na `main` 29. 12. 2026 (`739ac71`, Jakubovo „Ano, pushni“). Prototyp: `docs/era40-ai/prototypes/035-cesta-rozsiruje/` (`index.src.html` je zdroj, `python3 build.py` z něj složí `index.html`).

## Proč

Jakub o živém webu po specu 034: po designové stránce se mu moc nelíbí. Chce hýbací prvky z našeho tématu, zajímavější barvy, písmo a texty, žádné velké mezery a inspiraci ze skutečných webů pro různé sekce. Nejdřív plány.

Co je na webu slabé: pořád stejná kompozice (modrý nadpis vlevo nahoře, bledě modrá plocha, půlka prázdná), jeden řez písma, zbylé tečky a tři ukazatele postupu na jedné obrazovce, bílé zaoblené karty.

## Myšlenka

Cesta člověka rozšíří. Písmo to dělá doslova: každý nadpis vyplní celou šířku a písmena se roztáhnou tam, kam sáhneš. V každé kapitole je jedna věc na sáhnutí.

## Sekce

| Sekce | Nahrazuje | Na co se sahá | Reference (prohlédnutá živě 28. 12.) |
|---|---|---|---|
| Co se vrací spolu s lidmi? | Prolog | Osm věcí z kufru: zvednout, hodit, ťuknout. Každá patří jednomu modelovému příběhu a ukáže jeho „Dál“ | Decathlon Yestalgia: předměty z tématu přes nadpisy |
| Hodina ve třídě. Hodina venku. | bílá karta, Trasa a tečky v Kruhu | kruh mění fotku i slova, podržení ho otevře | manuál Erasmus+, str. 4 |
| 1987 až 2027 | reliéfní mapa s pravítkem | tah do strany mění rok, země zdraví svým jazykem | World Cup 2026, simplified: předmět před obřím slovem |
| Hola, Hallo, Ahoj | jména měst v osmi oknech | okno se rozevře a pozdrav se roztáhne | Extrafazant: jméno přes fotku |
| 879, 452 900, 86 ze 100 | číslo vlevo, prázdno vpravo, kruhový graf | číslice pod prstem | AI in Design Report 2026: jedna barva na kapitolu |
| Kdo všechno jel? | Sektory s kruhovou fotkou | pět pruhů, otevřený ukáže fotku a počet | AI in Design Report 2026: barevné pásy těsně na sobě |
| Další příběh je tvůj | OnwardLine a dvě dveře Future | návštěvník přepíše Odkud a Kam, linka se nakreslí znovu | vlastní návrh, navazuje na Linku (spec 032) |
| Erasmus+ forever | drobná patička | písmena | AI in Design Report 2026: název jako patička |

Úvodní film zůstává. Podstránky jsou popsané na konci prototypu, zatím bez vlastního prototypu.

## Výjimky z DESIGN.md, které schválení potřebují

1. **Barva pozadí podle kapitoly.** Spec 028 (jedna plocha `--f-sky`) a D-038 (méně barev) přestanou na úvodu platit. Barvy: žlutá EU a barvy témat z manuálu (str. 7). Manuál je tam uvádí jako návrh. Jakub vybral syté.
2. **Žlutá a tematické barvy na celou plochu.** Dosud žlutá jen střídmě a tematické barvy jen v ilustracích.
3. **Proměnná šířka písma.** Nadpis používá celou osu `wdth` 25–151, ne jeden řez 58.
4. **Text přímo na fotce** místo bílé karty, vždy s tmavým přechodem pod textem.
5. **Víc pohybu v sekci:** písmo i jeden předmět. Žádná nová závislost, fyzika kufru je vlastní.

## Omezený pohyb, klávesnice, telefon

- Omezený pohyb: písmo stojí, věci leží na místě, kruh otevře tlačítko, rok jezdec.
- Klávesnice: věci, okna, pruhy, jezdec i obě pole jsou skutečné ovládací prvky.
- Telefon má vlastní sazbu (víc řádků, větší věci). Svislý tah vždy scrolluje, věci reagují na ťuknutí a vodorovný tah.

## Ověřeno na prototypu

1440 × 900, 1920 × 1080 (světlá verze), 768 × 1024 a 390 × 844 v emulaci: žádný přetok, žádná chyba v konzoli, 13 kontrol ovládání v pořádku, průjezd stránkou 60 snímků za sekundu na počítači.

**Neověřeno na prototypu:** skutečný telefon, klávesnice krok za krokem a čtečka obrazovky.

## Při zapojení do webu

- **Nízké okno a telefon na šířku:** scéna má na nízké obrazovce nejmenší výšku 320 px místo 560 px. Velké písmo má strop, aby se pod něj vešel text. Věci z kufru leží v jedné řadě, když nad nimi není místo na dvě.
- **Fyzika kufru** má tření a po 3,5 s bez doteku se zpomalí do klidu.
- **Kruh** má na telefonu mezi nadpisem a poznámkou větší mezeru, aby ocásek písmene „y“ nezakryl slova „fotografie jsou ilustrační“.
- **Přechody mezi scénami** popisuje spec 036.

## Otevřené

- Kresby osmi věcí jsou moje, ve stylu postav z kvízu.
- „Je spokojenějších“ zkracuje výrok ze šetření. Celá věta a zdroj jsou hned pod číslem.
