# 018 + 019 · Prostorový archiv a podstránky (izolovaný prototyp)

Specifikace: `docs/era40-ai/motion/specs/018-prostorovy-archiv.md` a `019-spolecna-vrstva-a-podstranky.md`. Není součástí webu a integrace není schválená.

- **Spuštění:** `python3 docs/era40-ai/prototypes/018-prostorovy-archiv/serve.py 3081`, potom <http://127.0.0.1:3081/>
- **Stránky:** `index.html` (Archiv), `vyroci.html`, `kviz.html`, `zapojte-se.html`
- **Testy:** `qa.mjs` (Archiv, výstup v `/private/tmp/era40-018-qa`) a `qa-pages.mjs` (hlavička a podstránky, výstup v `/private/tmp/era40-019-qa`). Spouští se přes `node` a potřebují Google Chrome.
- **Přepínače:** `?reduced` (omezený pohyb, nemění přechod mezi stránkami), `?nogl` (Archiv bez WebGL)

| Soubor | Obsah |
|---|---|
| `world.js` | WebGL2 scéna bez knihovny: fotky, papír, Trasa, krajina |
| `app.js` | scroll, tah, filtry, texty, přechod do detailu a historie prohlížeče |
| `shell.*` | hlavička, menu, Trasa se 40 dílky, barevné krajiny a přechod mezi stránkami |
| `vyroci.*` | 40 listů a milníky, čísla, program oslav, O výročí |
| `kviz.*`, `quiz-data.js` | kvíz, původní avatary, vyhodnocení a PNG samolepka |
| `zapojte-se.*` | formulář a živý dopis, nic neukládá ani neodesílá |
| `data.js`, `facts.js` | vygenerováno z `web/src/content`, texty zde neupravovat |
| `serve.py` | lokální server jen pro čtení: prototyp, veřejná média, písma, značka a GSAP |

Kód je vlastní. Z referencí jsou převzaté jen principy choreografie (viz specifikace §2).
