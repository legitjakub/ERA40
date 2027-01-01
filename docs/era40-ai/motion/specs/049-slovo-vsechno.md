# 049 · Slovo „všechno“ převezme obrazovku

**Stav:** NEVYBRÁNO. Jakub 1. 1. 2027 zvolil Vlaštovku (spec 051, D-079). Prototyp zůstává jen v záznamech.
**Zadání (Jakub, 30. 12. 2026):** „To úvodní video, ten přechod se mi možná nelíbí. Navrhni něco lepšího než ty dveře nebo co to je.“

## Věta
Některé cesty změní všechno, a to slovo to opravdu udělá.

## Proč pryč s dveřmi (spec 038)
- Film zamrzne na jednom snímku právě ve chvíli, kdy má předat slovo dál.
- Řez vede uprostřed lidí.
- Křídla s kufrem nesouvisí. Téma dveří Jakub odmítl už u sekce „Čtyři dveře“ (D-063).

## Reference
Maxima Therapy, rozbor `references/reference-analysis/2026-12-29-maxima-therapy.md`: uprostřed přechodu roste barevný čtverec, až vyplní obrazovku. Plná barva v 1,15 s, nový obsah od 1,6 s. Bereme princip, že jedna barva vyroste z jednoho místa a stane se další scénou. Naším místem je klíčové slovo titulku, které na žlutém poli stojí už teď.

## Průběh (`p` = 0 až 1)
| p | Co se děje |
|---|---|
| 0–0,44 | Žluté pole pod slovem se rozlije do rohů obrazovky, pravý horní roh napřed. Slovo roste s ním. Film pod ním hraje dál. |
| 0,44–0,5 | Celá obrazovka žlutá, přes ni „všechno.“ |
| 0,5–0,91 | Písmena jedno po druhém, od tečky, skočí obloukem do kufru, který mezitím vyjede zdola (0,52–0,72). |
| 0,73–0,98 | Zleva přijedou řádky „Co se vrací spolu s lidmi?“ |
| od 0,88 | Z kufru vyskočí věci. |

- **Zpátky:** stejná cesta pozpátku.
- **Počítač:** 1,4 obrazovky scrollu (dřív 1).
- **Telefon:** jeden tah, přechod trvá 2,4 s (dřív 1,1 s). Scroll zůstává prohlížeče.
- **Omezený pohyb:** beze změny, film a pod ním scéna s kufrem.

## Výjimky z DESIGN.md ke schválení
- V jedné scéně se hýbe víc věcí po sobě (pole, slovo, písmena, kufr, věci).
- Úvod je na počítači o 0,4 obrazovky delší.
- Bez nové závislosti, bez WebGL.

## Ověřeno na prototypu
Devět velikostí od 320 × 568 do 1920 × 1080, tam i zpět, bez chyb v konzoli. Neověřeno: Safari, skutečný telefon, plynulost na slabém telefonu, omezený pohyb, klávesnice, sada `qa-site.mjs`.

## Dotčené soubory
`hero/Hero.*`, nový `hero/everything.ts`, `suitcase/Suitcase.*`, `layout/SiteNav.module.css`, `lib/motion/calm.ts`. Kód: `prototypes/049-vsechno/prototyp.patch`.
