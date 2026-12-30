# 048 · Výměnné příběhy a opravy podle auditu

**Stav:** HOTOVO 30. 12. 2026, push na main schválil Jakub týž den („Ano, pushni“).
**Zadání (Jakub, 30. 12. 2026):** „Analyzuj audit, promysli, jestli je to pravda, nebo ne, a zahaj nějaké úpravy. Nezapomeň, že máme příkladové věci zatím, ty příběhy. Tam pak dáme ty reálné věci, tedy ať je to modulární.“

## Věta
Příběh je jeden soubor a web kolem něj se dopočítá sám.

## Příběhy
- `content/stories/{id}.ts`, pořadí v `index.ts`, kontrola při sestavení v `check.ts`. Návod: `web/docs/PRIBEHY.md`.
- Dvě až pět vět. Vedle každé fotka, film, mapa, nebo interaktivní prvek. Film, zvuk, prvek i věc v kufru jsou nepovinné.
- Věta může být citát (`by`).
- První věta příběhu stojí už na jeho úvodní obrazovce, aby bylo hned jasné, o čem je.
- Na telefonu je na `/pribehy` seznam „Vybrat příběh“: poslední příběh je na dvě klepnutí, ne na osm tahů. Na počítači se ukáže, až bude příběhů víc než osm.
- Ověřeno v kopii webu: devátý příběh o dvou větách, jen s fotkou a citátem. Chybný soubor sestavení zastavil.

## Co audit našel a co se změnilo
| Místo | Pravda? | Změna |
|---|---|---|
| Formulář: souhlas zůstal zaškrtnutý po změně volby | ano | každá volba se ptá znovu |
| Formulář: odesílala se i pole z jiné volby | ano | odejdou jen pole té zvolené |
| Formulář: ukázková Valencie se předvyplnila jako skutečná | ano | přenese se jen město, které člověk napsal |
| Formulář: různé texty slibovaly každý něco jiného | ano | jedno znění: bez schválení nic nezveřejníme |
| Úvod: „Jak to začalo“ vedlo na mapu, která hned odjela do roku 2027 | ano | vede na `/40-let` |
| Názvy: „Sdílet příběh“ znamenalo jednou odkaz, jednou formulář | ano | „Zapojit se“, „Přidat svůj příběh“, „Sdílet odkaz“ |
| Menu: glóbus u „40 let v pohybu“, batoh u mapy | ano | prohozeno, mapa má glóbus a obrázky sedí s přechody |
| Mapa: žlutá bez vysvětlení, bílá se ztrácela, země jen myší | ano | štítek „6 přibylo“, tmavý obrys, roky pod posuvníkem, výběr země |
| 40 let: roky nešly z klávesnice | ano | výběr roku na začátku, brány jdou projít klávesnicí |
| Čísla: chybělo období | ano | období je ve větě, bez odkazu na zdroj |
| Karty pozdravů na telefonu: soused s useknutým textem | ano | soused ukazuje jen fotku |
| Patička na telefonu naležato pod hlavičkou | ano | vejde se celá |
| Cedule u Rebeccy chtěla trefit správnou chvíli | ano | stačí jedno klepnutí |
| Zvuk přes hranici zkreslení (až +1,4 dB) | ano | hlasitost 0,8 |
| Stejné záběry ve více sekcích | ano | nechává se, zmizí se skutečnými příběhy |
| Kratší zobrazení, méně barev, tišší pozdravy | názor | nechává se, stěna a barvy jsou schválené |
| Zdroje a poznámky o náhledu na webu | proti rozhodnutí | nedělá se |

## Co našla kontrola
1. **Seznam příběhů nešel použít.** Byl uvnitř bloku, který propouští dotyky, takže odkazy nereagovaly. A pozice z téhož bloku ho přilepila ke stránce místo k obrazovce. `<dialog>` dědí od rodiče i v nejvyšší vrstvě.
2. **Štítek přes číslo.** Na 1440 × 900 potřebuje text pod rokem 261 px, počítalo se s 206. Místo se teď počítá z velikosti písma.
3. **Nízká obrazovka** (pod 800 px) nemá místo na druhý obří řádek. Počet zemí tam stojí u textu.

4. **Rámeček po dotyku.** Safari kreslí zaměření kolem prvního tlačítka otevřeného `<dialog>` i po klepnutí prstem. Zaměří se proto celý seznam, ne tlačítko.

## Kontrola
- `qa-site.mjs`: nové části pro formulář, seznam příběhů, mapu, roky a patičku naležato.
- Šestnáct velikostí od 320 × 568 do 1920 × 1080 pro mapu, roky, poslední kapitolu a seznam.
- Výsledek 30. 12. 2026: 1 003 z 1 003 kontrol ve 214 částech, plynulost 4 ze 4 (společně se specem 047).
- Safari v simulátoru iPhonu 17e: seznam, příběh, roky, mapa na výšku i naležato.
- Neověřeno na skutečném telefonu. Uložení formuláře na živém webu neověřeno, formulář se při testech neodesílá.
