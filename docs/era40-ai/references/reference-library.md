# Knihovna referencí

Hlavní zdroje pravdy jsou v repozitáři a tady se **neduplikují**:
- `docs/04-top-10-references.md`: žebříček 10 referencí se skóre (story fit, výročí, motion craft, proveditelnost, emoce, evidence),
- [`creative-tools.md`](creative-tools.md): samostatný katalog nástrojů a zdrojů pro React/GSAP, design discovery, WebGL/GLSL a UX; včetně MCP přístupových podmínek,
- `docs/03-reference-library.md`: širší knihovna,
- `web/MOTION-REFERENCE-ANALYSIS.md`: živě ověřené techniky (tabulka web → technika → použití v ERA40), včetně mrtvých odkazů,
- `web/docs/REFERENCE-NOTES.md` a `web/docs/DESIGN.md` §5: matice reference → technika.

## Význam hlavních referencí (CLAUDE.md)

| Reference | Co z ní bereme | Co ne |
|---|---|---|
| Getty Tracing Art | orientace (kapitoly, progres), redakční rytmus, data → lidský příběh | akademická hustota |
| Getty Persepolis Reimagined | filmový vstup, kapitolové otvíráky, ritual „scroll to continue“ | těžké 3D, estetika |
| Inkwell | návaznost scén, jedna dramaturgie, restrikce | zákaz skákání mezi kapitolami (my potřebujeme deep linky) |
| Paper Planes | propojení lidí a míst, kreslení trasy | multiplayer, canvas svět |
| Lando Norris | laťka řemesla (easing, maskování) | vizuální identita (lime/F1) |

## Nové analýzy

Každá nová reference od Jakuba dostane soubor `reference-analysis/<slug>.md` podle šablony ve `workflows/reference-analysis.md` a řádek níže.

| Datum | Reference | Analýza | Stav překladu do ERA40 |
|---|---|---|---|
| 14. 11. 2026 | ChatGPT reference + živá revize Extrafazant, Floema, Inkwell, Getty a dalších | [Syntéza a míra ověření](reference-analysis/2026-11-14-chatgpt-motion-synthesis.md) | [Návrh 005](../motion/specs/005-connected-scenes-direction.md), izolovaný prototyp; bez schválené produkční integrace |
| 28. 12. 2026 | Reva Prasetya, before/after ring reveal | [Rozbor](reference-analysis/2026-12-28-reva-ring-reveal.md) | [Spec 033](../motion/specs/033-kruh-cocka.md) a [034](../motion/specs/034-kruh-dal.md), na webu |
| 29. 12. 2026 | Maxima Therapy (od Jakuba, líbí se mu přechody) | [Rozbor](reference-analysis/2026-12-29-maxima-therapy.md) | [Spec 036](../motion/specs/036-cesta-se-otevira.md), na větvi |
