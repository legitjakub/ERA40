# 027 · Podstránky s obrazem a interakcí místo samotného textu

**Stav: POSTAVENO 20. 12. 2026.** Jakubův pokyn: „Na některých podstránkách je to jen text, kombinuj to s obrázky, interaktivitou… pak nasaď na Vercel live zase.“ Použité skilly: `frontend-design` (jedna výrazná věc na stránku, žádné šablonové štítky), `era40-visual-qa`, `era40-creative-refinement`. Všechny fotky a zvuky už jsou na webu a v `media.json`. Nic nového se nestahovalo.

## Audit (verze `0717198`, 1440 × 900 a 393 × 852)

| Stránka | Co bylo | Oprava |
|---|---|---|
| `/o-projektu` pod čísly | Čtyři bílé karty s odstavci. Text pořád mluvil o „osmi kapitolách“ a „návratu“. | **Proč tento web**: fotka a dva odstavce o sedmi kapitolách. **Fakt, nebo model?**: hra o šesti výrocích s obrázkem a zdrojem. **Jak pracujeme s tvými příběhy**: tři zastávky Trasy s fotkami. **Kdo za webem stojí**: logo DZS a EU, „čekají na potvrzení“ zůstává. |
| `/credits` | Jeden seznam 68 médií, 14 zvuků a sekce „Porovnání… v kapitole Návrat“, která už na webu není. | Úvod s hromádkou pěti dobových fotek. Pak čtyři karty: **Fotografie** (velký náhled a kontaktní arch všech 49 snímků), **Filmy** (seznam 19 záběrů), **Zvuky** (osm míst z příběhů, každé jde přehrát, a seznam BigSoundBank), **Data a mapa** (čtyři čísla webu u svého zdroje a obrys mapy). `#zvuky` a další kotvy otevřou kartu. Sekce o Návratu je pryč. |
| `/placeholders` | Čtyři odstavce, zmínka o „kapitole Návrat“. | Úvod s hromádkou plakátů osmi postav. **Osm modelových postav** jako mřížka plakátů s krátkou Trasou odkud → kam (vede na příběh). **Fotografie jsou ilustrační** jako pás pěti snímků (na telefonu se posouvá). **Každé číslo má své datum**: 411 400 a 103 mil. € s obdobím. Na konci fotka a tlačítko Sdílet svůj příběh. |
| `/ochrana-osobnich-udaju` | Jen právní text. | Nad textem cesta údajů ve třech zastávkách (formulář → redakce → smazání; začátek žlutý, konec tečkovaný) a odkazy na části textu. Právní text se nemění. |

## Hra „Fakt, nebo model?“
- Šest výroků (tři ověřené, tři modelové), každý se svou fotkou. Dvě tlačítka, po odpovědi verdikt, vysvětlení a zdroj nebo odkaz. Postup ukazuje Trasa: prošlé zastávky plné, aktuální žlutá, další prázdné na tečkované čáře.
- Na konci skóre, „Zkusit znovu“ a odkaz „Co všechno je modelové“.
- Fokus po odpovědi skočí na „Další“, verdikt se ohlásí (`aria-live`). Karta vjede 0,32 s, při omezeném pohybu nic.
- Fakta: rok 1987 a 1998 ze zdrojů `milestones.ts`, 411 400 z `stats.ts` s obdobím 1998–2023. Modelové postavy, ilustrační fotky.

## Pravidla, která drží
- Žádné štítky přes fotky (Jakub 15. 11.). Jména, trasy a kredity jsou pod obrázkem. Jediný prvek na fotce je kulaté tlačítko přehrání.
- Žlutá jen jako „jsi tady“ (aktuální otázka, začátek cesty údajů, cíl trasy postavy, přehrávané místo).
- Zvuk hraje jen po klepnutí, vždy jen jedno místo. Přepnutí karty nebo odchod ze stránky ho zastaví.
- Nic neslibuje neexistující službu: schvalování příběhů „vydavatel teprve potvrdí“, formulář „zatím zprávy jen ukládá“.

## Neověřeno
Přehrávání zvuku a sticky náhled na skutečném iPhonu v Safari.
