# 017 · Topografie Trasy

**Stav: NÁVRH, čeká na Jakubovo schválení.** Prototyp: `docs/era40-ai/prototypes/017-topografie-trasy/` (QA v `QA.md`). Produkční integrace schválena není (fáze 11).
Claude (era40-motion-director) · 29. 11. 2026 · zdroj: ChatGPT projekt ERA40, chat „Framer a Webflow výhody“ (doporučení Wensity Topographic Contour + master prompt „Living Route Experience“).

Účel: **spojuje a odhaluje**. Frekvence: ambientní vrstva jedné kapitoly, REVERSE přesnou inverzí scrollu.
Technika: jeden 2D canvas, vlastní engine bez knihovny (`topo-field.js`), GSAP jen pro průběh ze stávající scény. Bez WebGL, shaderu a nové závislosti.

## 1. Koncept

Vrstevnice jsou krajina, kterou Trasa projíždí. Krajina se mění jen tam, kudy už čtenář projel: za žlutým bodem vznikne údolí a vrstevnice se srovnají souběžně s Trasou. Zastavený snímek je čitelná mapa ujeté cesty („klidový stav je plakát“). Kurzor nebo prst krajinu lokálně a pomalu zvedne. Nejde o dekoraci, ale o to, že cesta po sobě zanechá stopu.

Varianta B **Zkušenost pokračuje**: z míst návratu se šíří prstence vrstevnic (škola, firma, rodina). Navazuje na spec 007 a obsah DZS o předávání zkušenosti dalším lidem.

## 2. Co z ChatGPT master promptu přebíráme a co ne

DESIGN.md je závazný a při rozporu má přednost (MOTION.md úvod).

| Požadavek promptu | Rozhodnutí | Důvod |
|---|---|---|
| A. Topografické vrstevnice tvořící cestu, reakce na kurzor, vývoj se scrollem | **Ano, jako 017** | Pohyb vysvětluje: cesta se otiskne do krajiny |
| B. Modré světelné plochy, svítící částice, aurora gradienty | **Ne** | DESIGN §3.2 a §3.6: glows, aurora, částice zakázané |
| C. ∞ linka jako navigace a přechod mezi stránkami | **Už existuje** | 014 / D-018 je jediný doslovný ∞ na webu, nezdvojovat |
| Film grain | Jen na fotografii a videu | DESIGN §2 Photography, ne jako plošný overlay |
| Anglický headline „40 YEARS OF MOVING THE WORLD“ | **Ne** | D-022 a C2 hero jsou schválené, web je česky |
| Kinetická typografie, variabilní Roboto Flex | Už součástí 016 / Prologu | Neopakovat novým efektem |
| Tři fotografické scény Odjezd / Zápis / Návrat | Už je Sprint 06.1 | Další krok je CDX-019 (Sprint 06.2), ne nová scéna |
| Next.js, GSAP, SVG, reduced, klávesnice | Ano | Stávající stack |

## 3. Obsazení

| Prvek | Role |
|---|---|
| Trasa + žlutý bod (stávající, měřená geometrie scény) | **Lead** |
| Vrstevnice (canvas pod obsahem, `--z-canvas`) | Support: reaguje na polohu bodu |
| Fotografie, copy, CTA | Static vůči 017 |

## 4. Stavy

| Stav | Chování |
|---|---|
| **INITIAL** | SSR bez canvasu, obsah čitelný. Canvas se vykreslí po prvním měření, žádné skrývání obsahu |
| **INTRO** | žádné vlastní odhalení, pole se objeví s plochou kapitoly |
| **AMBIENT** | drift šumu 0,018 jedn./s, 30 fps, jen ve viewportu a při viditelné záložce |
| **SCROLL** | `setProgress(p)` ze stávající scény. Údolí jen pro `s ≤ p`, měkký náběh 3,5 % délky |
| **INTERACTION** | desktop: kurzor zvedne pole (σ 110 px, náběh ~250 ms). Telefon: jen při doteku, `touch-action: pan-y` zachová nativní scroll |
| **REVERSE** | přesná inverze: s menším p se údolí vrací do šumu |
| **MOBILE** | vlastní geometrie Trasy, mřížka 18 px, 10 vrstevnic, užší údolí 46 px |
| **REDUCED** | jeden statický snímek při p = 1, bez driftu a kurzoru |

Vrstevnice: bílá alfa 0,11, každá čtvrtá 0,24 a 1,25 px (indexové vrstevnice jako na mapě). Na `--c-ink` stejné hodnoty. Žádná nová barva mimo `tokens.css`.

## 5. Navržená místa použití (rozhoduje Jakub)

1. **Doporučeno: Traveling Memories, zastávka Odjezd** (modrá plocha). Pole čte stávající měřenou křivku Sprintu 06.1 jako `route` a progress ze stejné scény. Žádný nový pin ani trigger.
2. **Varianta B v závěru nebo na `/zapojte-se`** (ink / modrá) jako interaktivní „Zkušenost pokračuje“, až po vyřešení QA R1.
3. **Nepoužívat** jako globální pozadí celého webu ani pod mapou 05 (ta má schválenou vlastní kompozici D-023).

## 6. Technické požadavky pro integraci

- Port `topo-field.js` do `web/src/components/scenes/TopoField.tsx` (nebo `lib/motion/topoField.ts` + tenký React wrapper). Instance přes `useScene`, úklid v cleanupu, hlídat `alive` u async (poučení 016/1).
- Měření Trasy jen v `onRefresh`, nikdy ve snímku. `setRoute()` převezme body stejné SVG křivky, kterou měří Sprint 06.1, aby se poloha údolí a žlutého bodu nikdy nerozešla.
- Výkon: kreslení ≤ 4 ms na snímek na desktopu, na telefonu se 4× CPU throttlingem ověřit, že scroll zůstane 60 fps. Jinak snížit mřížku nebo počet vrstevnic.
- Přístupnost: canvas `aria-hidden`, žádný obsah v canvasu.
