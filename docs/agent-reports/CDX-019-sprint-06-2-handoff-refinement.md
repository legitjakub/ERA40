# Report CDX-019

## Navazující revize · Pohyblivé pozadí

Na žádost Jakuba o výraznější změnu nyní všechny tři zastávky sdílejí jedno fotografické pozadí přes celou šířku. Nástupiště se posouvá do strany, v Zápisu se přes něj šikmo odkrývá mapa se špendlíky a v Návratu se otevírá světlá pražská ulice směrem k roku 1987. Všechny tři fotografie mají zdroj v katalogu médií projektu.

Pohyb fotografií řídí existující ScrollTrigger. Šikmé hrany papíru se pohybují přirozeně s kapitolami. Při zpětném průjezdu se skládají ve stejných polohách. Mobil zachovává nativní scroll, omezený pohyb statické kapitoly. Změna využívá CSS kompozici a stávající Next Image. Balíčky ani WebGL nepřibyly.

**Aktuální záznamy** · [ERA40-motion-desktop.mp4](https://chatgpt.com/library?file_id=libfile_0524ccb3d2688191a534041f14ee46b0&account_id=personal) · [ERA40-motion-mobil.mp4](https://chatgpt.com/library?file_id=libfile_047b44f35bcc81918647bbd48cce2d8a&account_id=personal) · [ERA40-motion-screenshoty.zip](https://chatgpt.com/library?file_id=libfile_2751fda0a9248191aa04299b0f1fcfea&account_id=personal)

| Ověření této revize | Výsledek |
|---|---|
| Build, typecheck, lint | Exit 0 u všech tří příkazů |
| Cílený test předávky na desktopu a mobilu | Exit 0. Geometrie do 1 px, přesný návrat fotografií i pozadí, rychlý skok, klávesnice a reduced motion. |
| Living Route a návaznosti | Exit 0. Living Route 46/46, kontrola předávek 6/6. |
| Matice osmi šířek × dva pohybové režimy | Exit 0. Čtyři kontrolní polohy, žádné přetečení, chyby stránky ani konzole. |
| Vizuální kontrola | Šest snímků ve 1440 × 900 a 390 × 844. Oba MP4 záznamy mají 12 s a končí u roku 1987. |

Orientační měření stejného průjezdu v Chromiu ukázalo na desktopu 58,5 a 60,0 FPS. Na emulovaném mobilu s CPU 4× vyšlo 49,3 a 58,5 FPS. Trvalých 60 FPS na telefonu nebylo ověřeno.

Následující část dokumentuje výchozí předávku Sprintu 06.2 před doplněním pozadí.

## Výchozí stav

Základ `2a472e1c3a74f988ea79fd7937415a3594b9bb9a` (PR #4). Izolovaný worktree `/workspace/scratch/10867fb8d564/era40`, větev `creative/sprint-06-2-handoff`. Brief je na `creative/017-topografie-trasy` v commitu `72dc750`; tato větev je cílem draft PR. Implementační větev vychází přímo ze zadaného SHA.

Ve videu Sprintu 06.1 je problém na desktopu kolem 00:05.5–00:06.0. Dole odjíždějícího deníku a nahoře přijíždějící dílny se potkají v jednom viewportu, ale dělí je samostatné rámy a ostrá hranice tmavé a světlé plochy. Na mobilu kolem 00:05.0–00:05.5 zůstává ještě nahoře text Zápisu, zatímco na světlé ploše už přijíždí celý nový snímek. V obou případech linka spojuje stránky, avšak fotografie si pohyb nepředávají.

## Změněné soubory

- `web/src/components/memories/TravelingMemories.tsx` přidává předávku do existujícího scrollového výpočtu a měří rozměry vrstev při refreshi.
- `web/src/components/memories/TravelingMemories.module.css` skládá list deníku, jeho podklad a jedinou pohyblivou fotografii dílny.
- `web/scripts/qa-memories-handoff.mjs` ověřuje geometrii proti volitelné referenční verzi, inverzi, rychlý návrat, klávesovou aktivaci odkazu, nativní mobilní scroll a reduced motion.
- `docs/agent-reports/CDX-019-sprint-06-2-handoff-refinement.md` zachycuje provedení a výsledky.

## Co je implementováno

- V Zápisu se list a podklad rozestupují o několik pixelů. Okraj předního listu při rolování diagonálně odkryje fotografii dílny pod sebou. Obě fotografie se během střihu vejdou do jednoho rámu.
- Tentýž snímek pokračuje po měřené Trasě do Návratu. Dosáhne cílové velikosti na světlé ploše před Historií. Žlutý bod zvýrazňuje krátký úsek původní křivky.
- Na mobilu je odkrytí kratší a během přejezdu zůstane viditelná jen jedna hrana fotografie, když projíždí za textem Zápisu. Při omezeném pohybu se všechny tři kompozice vykreslí rovnou v hotovém stavu.
- Odjezd používá původní zaoblené okno. SVG křivka, napojení na rok 1987 a kotvy kapitol vycházejí ze stejné geometrie jako v 06.1.

## Technická rozhodnutí

- Hranová maska a jeden element fotografie dílny zachovávají obraz přes oba úseky. Prolínání opacity nebo kopie fotografie ve dvou rámech by oslabilo vazbu mezi zastávkami.
- Střih a přesun používají stejný scrollový parametr jako Trasa. Samostatná časová animace by při rychlém otočení směru přidala stav, který by bylo potřeba dohánět.
- Rozměry se čtou při refreshi ScrollTriggeru. V průběhu scrollu se používají absolutní vrstvy, transformace a ořezy. Samostatný pin, nový canvas ani vykreslovací závislost nejsou součástí změny.

## Testy a výsledky

Testovaná implementace je `e8954a8` na GitHubu (lokální commit `a935bc9`, stejný strom `b1bc34f`). Lokální dev `http://127.0.0.1:3040`, produkční sestava `http://127.0.0.1:3042` a referenční produkční sestava 06.1 `http://127.0.0.1:3051`.

| Příkaz | Exit code | Stav | Poznámka |
|---|---:|---|---|
| `npm run build` | 0 | prošlo | S `NEXT_PUBLIC_ERA_QA=1`. |
| `npm run typecheck` | 0 | prošlo | TypeScript. |
| `npm run lint` | 0 | prošlo | ESLint. |
| `git diff --check` | 0 | prošlo | Změny omezené na čtyři povolené soubory. |
| `node scripts/qa-memories-handoff.mjs --url http://127.0.0.1:3042 --baseline http://127.0.0.1:3051` | 0 | prošlo | Dva viewporty, deset pozic v obou směrech, rychlý skok zpět, fokus a Enter na odkazu, statický režim. Shodné SVG `d` a kontrolní poloha bodu i obalů fotografií vůči 06.1. Odchylka levých hran a bodu od křivky ≤ 1 px. |
| `node scripts/qa-handoffs.mjs --url http://127.0.0.1:3040` | 0 | prošlo | 6/6, včetně přímých kotev, návratu, resize a změny reduced motion. |
| `node scripts/qa-living-route.mjs --url http://127.0.0.1:3056` | 0 | prošlo | 46/46 v čistém opakování finálního buildu, stejně jako na základu 06.1. První běh skončil kódem 1 při načtení dotykového tabletu. Při izolované kontrole tabletu i opakování celého skriptu se chyba nevrátila. |
| `node scripts/qa-viewports.mjs --url http://127.0.0.1:3040` | 0 | prošlo | Všech 16 kombinací, bez vodorovného přetečení, výjimek nebo chyb v konzoli. |
| `node scripts/qa-checks.mjs --url http://127.0.0.1:3043` | 0 | prošlo | 15/15, včetně klávesnice a axe v hlavních testovaných režimech. |

Desktop v produkčním sestavení dosáhl 59,2–60,0 FPS (06.1 59,2–59,6 FPS). Mobil s omezením CPU 4× ve čtyřech bězích dosáhl 56,9–60,0 FPS (06.1 55,9–59,2 FPS). P95 intervalu snímků zůstalo v obou verzích 16,7–16,8 ms. Jednotlivé průchody a LCP kolísaly. Měření je orientační a proběhlo v headless Chromiu, bez záznamu obrazovky.

## Screenshoty

Šest PNG zachycuje Zápis před odkrytím, společný rám ve střihu a dosednutí v Návratu. Desktop má 1440 × 900 px a mobil 390 × 844 px.

- [ERA40-062-screenshoty.zip](https://chatgpt.com/library?file_id=libfile_ecf90994d9b88191a687bb8fb33d889f&account_id=personal)
- [ERA40-062-desktop.mp4](https://chatgpt.com/library?file_id=libfile_5dfceb338c9c819197437018f54d914e&account_id=personal)
- [ERA40-062-mobil.mp4](https://chatgpt.com/library?file_id=libfile_3154a4103c6c81918176e568bedbd7f8&account_id=personal)

Obě videa mají 12 sekund a vedou od úvodního filmu po napojení do roku 1987 v Historii. Videa vznikla z postupně zachycených snímků skutečné stránky při scrollu. FPS se měřilo zvláštním průchodem bez snímání videa.

## Známé nedostatky

- Chromium bylo jediným zkoušeným prohlížečem. Mobilní průchod používá emulaci dotykového viewportu a omezení CPU. Safari, Firefox a skutečný telefon zůstávají neověřené.

## Doporučený další krok

V draft PR zhodnotit zastavený okamžik na papírové hraně a rychlý průjezd vrstvou textu na mobilu. CDX-020 čeká na Jakubovo schválení spec 017.
