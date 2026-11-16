# CDX-018 · Review (ERA kvíz: zrušení odloženého potvrzení)

**16. 11. 2026 · Claude · Verdikt: PŘIJATO. Commit a push smí udělat Codex.**

Prošel jsem skutečný diff `web/src/components/era/EraQuiz.tsx`, nový `web/scripts/qa-era-quiz.mjs` a report `docs/agent-reports/CDX-018-era-quiz-timeout.md`. Build a QA jsem neopakoval, jejich vlastníkem je Codex.

## Kód

- 320ms timeout je v `pendingChoice` (ref). Ruší ho `cancelChoice()` ve třech místech: `back()`, `restart()` a `start()` (nová cesta). Cleanup efektu ho ruší i při unmountu a jen čistí ref, bez `setState` po unmountu.
- `choose()` je chráněná proti dvojímu naplánování (`picked || pendingChoice.current !== null`). Callback timeoutu nuluje ref dřív, než přidá odpověď.
- Reduced motion dál přidává odpověď okamžitě a timeout nevzniká.
- Timing 320 ms, scoring, texty a CSS se nemění. Rozsah odpovídá briefu.
- Drobnost bez nutnosti opravy: `start()` nastavuje `answers` na `[]` i v případě, kdy už prázdné jsou. Je to jen pojistka.

## Test

Reprodukce je správně postavená:
- Zpět přijde do 320 ms (měřeno, `backAfterMs < 320`).
- Pak test čeká přes konec timeoutu a ověřuje, že nová cesta začíná otázkou 1 a ne 2.
- Klávesnice a reduced na 390, kontrola konzole a přetečení; kontakty jsou blokované.

Report dokládá stav před opravou (4× FAIL) i po ní (6/6 na :3040 i na novém :3000).

## Neověřeno

Unmount jen čtením kódu (je triviální), dále Safari/iOS a VoiceOver. Pro tuto opravu přijatelné.

## Poznámka ke koordinaci

Mediální změny Claude jsou už commitnuté (`21b46fd`, `93ba1e0`). V pracovním stromu nezůstávají žádné Claudovy dirty soubory. Commit CDX-018 má obsahovat jen `EraQuiz.tsx`, `qa-era-quiz.mjs`, report, tento review a koordinační zápis.
