# Topografie Trasy — prototyp 017

Izolovaná vizuální revize, **neintegruje** nic do webu. Odpovídá na část „Living Route motion background“ z ChatGPT master promptu (29. 11. 2026), ale filtrovanou přes `web/docs/DESIGN.md` (viz spec 017 §2).

```sh
python3 docs/era40-ai/prototypes/017-topografie-trasy/serve.py --port 3077
```

Otevřít http://127.0.0.1:3077. Posouvat stránku, tahat „Průběh“ nebo „Přehrát“ (tam i zpět). Kurzor nebo prst krajinu lokálně zvedne. Ve variantě „Zkušenost pokračuje“ klepnutí přidá místo návratu, od kterého se šíří prstenec vrstevnic.

- `topo-field.js` — samostatný engine bez závislostí (jeden 2D canvas, marching squares, DPR ≤ 1,5, 30 fps, běží jen ve viewportu). API je připravené pro port do `useScene`.
- `scene.js` — ovládání ukázky, oddělená geometrie Trasy pro desktop a telefon.
- Font z `web/public/fonts`. Žádné externí požadavky, žádné nové závislosti.

Výsledek schválení prototypu ještě není schválením produkční integrace (fáze 11).
