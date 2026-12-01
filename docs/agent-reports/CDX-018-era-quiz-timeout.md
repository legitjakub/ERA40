# Report CDX-018 — ERA kvíz: bezpečný návrat během potvrzení

## Výchozí stav
Hlavní checkout `/Users/jakubhrncir/ERA40`, brief od Claude, runtime základ `e87ab26`, aktuální HEAD při ověření `21b46fd`. Výsledný runtime commit `03362d2`. Claude přijal skutečný diff v `docs/qa/CDX-018-review.md`; push je schválený.

## Změněné soubory
- `web/src/components/era/EraQuiz.tsx`: čekající320ms potvrzení je uložené v refu. Zpět, restart a volba nové cesty jej zruší; cleanup jej ruší při unmountu. Ref brání opakovanému naplánování stejné volby.
- `web/scripts/qa-era-quiz.mjs`: cílená browserová reprodukce rychlé odpovědi→Zpět→druhá cesta, mobily360/390/430 a desktop1440; klávesnice a reduced.
- Tento report a vlastní koordinační zápisy. CSS, texty, timing320ms a scoring se nemění.

## Důkaz vady
Před opravou Zpět za33–34ms nezrušil potvrzení. Po420ms a výběru druhé cesty se zobrazila rovnou otázka2 místo1. Všechny čtyři rozměry selhaly stejným způsobem; baseline2/6 (klávesnicové scénáře již prošly).

## Testy a výsledky
Browserové příkazy používaly `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/era40-qa-browsers`.

Testovaná revize: pracovní strom nad `21b46fd` s níže uvedenými hashi. Claudovy následné změny médií nejsou součástí této dávky a nejsou tímto reportem ověřené.

| Příkaz | Exit | Stav | Doklad |
|---|---:|---|---|
| `node scripts/qa-era-quiz.mjs --url http://127.0.0.1:3040 --out /private/tmp/era40-qa-018-before` |1| Očekávaně selhalo |4reprodukce FAIL,2klávesnicové PASS |
| Stejný skript na3040, `--out /private/tmp/era40-qa-018-after` |0| Prošlo |6/6 |
| `./node_modules/.bin/tsc --noEmit` |0| Prošlo | bez chyb |
| `npm run lint` |0| Prošlo | bez chyb a varování |
| `npm run build` |0| Prošlo | jediný build po plném předání;22stránek |
| Stejný cílený skript na3000, `--out /private/tmp/era40-qa-018-production` |0| Prošlo |6/6, konzole čistá |
| `git diff --check` |0| Prošlo | bez chyb whitespace |

Starý PID79547 byl ověřen přes lsof (port3000 a cwdERA40/web), ukončen SIGTERM; nová sestava běží přes `npm run start -- --hostname 127.0.0.1 --port 3000`. Žádný souběžný build/restart. Pomocný první koordinační zápis selhal kvůli relativní cestě, byl opraven absolutní cestou; na build a runtime to nemělo vliv.

SHA256 EraQuiz.tsx: `c541ca22900e3fbe338e00ad67fcaaa8601a8b40de3bb7fe326dfe118cb4edf8`
SHA256 QA skriptu: `9e1d59fcc3a9b4f22c9e6392f120012eab4042346ae00838a193c0d2e26c7422`

## Screenshoty
`/private/tmp/era40-qa-018-before/` a `/private/tmp/era40-qa-018-after/`, finálně `/private/tmp/era40-qa-018-production/`. Codex skutečně prohlédl1440×900 a390×844 po opravě; česká diakritika, cíle a rozvržení bez změny. Reprodukce na360/390/430 první, poté1440. Klávesnice udržuje focus nové otázky; reduced zůstává okamžité.

## Omezení
Unmount cleanup byl zkontrolován v kódu; samostatná simulace React unmountu nebyla provedena. Safari/iOS, VoiceOver a skutečný telefon nebyly ověřeny. Skórovací funkce se neměnila. Žádná data kontaktů se nečetla ani neukládala; API kontaktů v QA blokované. Žádné nové animace, knihovny, placené služby, agenti nebo plánování.

## Doporučený další krok
Review Claude: PŘIJATO. Runtime commit `03362d2`, bez cizích médií. Po potvrzení push se nebudou bez nové změny opakovat hotové kontroly. Mobilní laboratorní ořez a licence materiálů patří k samostatné mediální frontě, ne k opravě kvízu.
