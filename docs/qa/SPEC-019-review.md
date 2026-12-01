# Review specs 018 + 019 · integrace do webu

Reviewer: Claude (autor změn, nejde o nezávislé review) · Datum: 1. 12. 2026 · Verdikt: PŘIJATO

## Diff
- Výchozí stav: `origin/main` `7b3515a`, větev `feat/4d-web` ve vlastním worktree.
- Mimo rozsah zůstaly `web/data/`, interní podklady a soubory cizího projektu. Přidané řádky prošly vyhledáním interních cest, osobních e-mailů a klíčů bez nálezu.

## Akceptační kritéria
| Kritérium | Stav | Důkaz |
|---|---|---|
| Typecheck, lint, produkční build | prošlo | `tsc --noEmit`, `eslint`, `next build` |
| Stránky, interakce, kontrast, klávesnice, dotyk, omezený pohyb, zvuk (zapnutí a vypnutí) a formulář s falešným serverem | prošlo: 294 z 296 v posledním úplném běhu. Dva testy plynulosti selhaly, protože MacBook v úsporném režimu (10 % baterie) omezil na 30 snímků/s i prázdnou stránku. Test teď porovnává s prázdnou stránkou (2/2); znovu běžela jen tato část. V předchozím úplném běhu bez úsporného režimu bylo p95 17,2 a 18,3 ms | `web/scripts/qa-site.mjs`, místní Chrome |
| Film a Prolog | prošlo 46/46, před poslední opravou Archivu, která se filmu netýká | `qa-living-route.mjs` |
| Předávky mezi kapitolami | prošlo, před poslední opravou Archivu, která se předávek netýká | `qa-handoffs.mjs` |
| Změna stránky | prošlo (1440 a 390 px) | `qa-route-transition.mjs`, upravený pro nový Archiv a menu |
| Licence 25 nových fotek | prošlo 25/25 | stránky na Pexels, 1. 12. 2026 |

## Nálezy opravené během review
1. Fotka z Archivu byla při příchodu na stránku příběhu krátce prázdná. Skrytý seznam spouštěl druhý přechod téže fotky. Po opravě nebyl prázdný snímek v žádném z osmi měření a kontrola je v testech natrvalo.
2. Archiv spadl, když Next stránku skryl (dělení nulovou výškou).
3. Na telefonu 320 × 568 zasahovala fotka v Archivu do textu.
4. Bílé texty na nově světlých plochách úvodní stránky a nepravdivý slib o čtení příběhů na stránce O výročí.

## Neověřeno
Skutečný telefon, Safari, Firefox, čtečka obrazovky, sdílení na telefonu a to, jak zvuky znějí.
