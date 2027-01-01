# 052 · Telefon: přechody bez probliknutí, tah dolů a do stran

**Stav:** HOTOVO ve větvi 1. 1. 2027, čeká na Jakubovo schválení před pushem.
**Zadání (Jakub, 31. 12. 2026):** „Projdi celej web … hlavně na mobilu, protože tam jsem viděl pár chyb při přechodech sekcí. Zároveň promysli, jestli by nešlo u některých sekcí při swipu jít jakoby do boku … i v rámci té sekce swipovat dolů.“

## Pravidlo
- **Dolů** = vyprávění pokračuje. Další obrazovka nebo další část téže scény.
- **Do stran** = výběr mezi rovnocennými věcmi (příběh, člověk). Nikdy není jedinou cestou, tlačítka zůstávají.
- Uvnitř scény se nikdy nescrolluje stejným směrem jako stránka.

Opora: doporučení NN/g k vodorovnému posouvání a Apple HIG ke gestům.

## Co se opravilo
| Chyba | Oprava |
|---|---|
| Než se cesta mezi kapitolami otevřela, probleskla další kapitola | Barva cesty stoupá s okrajem od prvního okamžiku, i zpátky |
| Tmavé probliknutí hlavičky | Barva hlavičky se neprolíná, mění se naráz |
| Cesta zakryla „Odeslat“ na stránce Zapojte se | Čeká, dokud je tlačítko na obrazovce (`data-keep`) |
| Tmavý pruh pod lištou Safari na barevných scénách | Safari 26 bere barvu z toho, co je připevněné k okraji. Dva okraje (`.edge`) mu říkají správnou, i v menu |
| Jména u lidí se ukázala dřív než lidé | Přicházejí po nich |

## Co je nové
- **Čísla (879 → 452 900 → 86 ze 100):** na telefonu se obracejí tahem dolů, jeden tah = jedno číslo. „Další číslo“ funguje dál.
- **Kufr a „Koho z nich znáš?“:** na otevřené kartě se tahem do strany přejde na další nebo předchozí příběh či člověka. Viditelná nápověda k tahu zatím není.

## Soubory
`passage/Passage.tsx`, `numbers/Numbers.*`, `numbers/People.*`, `suitcase/Suitcase.*`, `layout/SiteNav.*`, `layout/Menu.tsx`, `join/JoinRoad.tsx`, nový `lib/motion/sideways.ts`.
