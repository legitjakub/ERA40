# QA prototypu 017 · Claude · 29. 11. 2026

Headless Chrome (Playwright), lokální `serve.py`. Nejde o test fyzického telefonu.

| Kontrola | Výsledek |
|---|---|
| 1440 × 900, průběh 0 / 0,45 / 1 | ✅ údolí vzniká jen za žlutým bodem, při p = 1 vrstevnice souběžné s Trasou |
| 390 × 844, průběh 0 / 0,45 / 1 | ✅ vlastní svislá geometrie, Trasa neprochází textem, mřížka 18 px, 10 vrstevnic |
| `prefers-reduced-motion: reduce` (obě šířky) | ✅ jeden statický snímek s celou Trasou, ovládání průběhu vypnuté |
| Vodorovné přetečení | ✅ `scrollWidth` = šířka viewportu (1440 / 390) |
| Chyby konzole | ✅ žádné JS chyby (jediný 404 je chybějící favicon studijního serveru) |
| Klávesnice | ✅ volby, „Omezit pohyb“, průběh a „Přehrát“ dosažitelné Tabem, viditelný žlutý fokus |
| Výkon | rAF 60/s v headless při běžícím poli. Canvas kreslí 30 fps. Fyzický telefon neměřen. |

## Otevřené body k revizi

- **R1 — prstence „Zkušenost pokračuje“ jsou zatím málo čitelné.** Šíří se, ale v hustém šumu splývají. Před případnou integrací ztišit šum kolem zdroje nebo kreslit prstenec jako vlastní indexovou vrstevnici.
- **R2 — hustota čar pod textem.** Na desktopu jsou vrstevnice pod copy čitelné (alfa 0,11 / 0,24), ale při integraci pod fotografii a citaci ověřit kontrast skutečných textů.
- **R3 — místo použití** rozhoduje Jakub (spec 017 §5). Prototyp nemá sloužit jako globální pozadí celého webu.
