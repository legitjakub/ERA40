# 050 · Kurzor je papírová vlaštovka

**Stav:** HOTOVO ve větvi 1. 1. 2027, čeká na Jakubovo schválení před pushem.
**Zadání (Jakub, 31. 12. 2026):** „hezší cursor, něco více v tom formátu projektu“
**Navazuje na:** spec 046 (střelka a ruka).

## Věta
Kurzor je ta samá papírová vlaštovka, která létá mezi kapitolami, a kreslí za sebou cestu.

## Jak funguje
- **Vlaštovka** je nativní CSS kurzor, takže se nikdy neopozdí. Nos má přesně v místě kliknutí.
- **Nad vším, co jde otevřít,** zežloutne.
- **Nad obrázkem** zůstává klíčové slovo ze specu 046 („Pojď dál“, „Vytáhni“, „Znám!“).
- **Cesta za ní** je stejná čára jako mezi dvěma městy v „Další příběh je tvůj“. Čím rychlejší ruka, tím delší cesta. Když ruka stojí, cesta vjede pod vlaštovku a nic se nepočítá.
- Barva cesty se řídí barvou scény pod ní (`data-ground`).
- **Nezobrazí se:** na dotyku, s omezeným pohybem (zůstane jen kurzor) a s vynucenými barvami nebo vyšším kontrastem.

## Výjimka z DESIGN.md
Stálý pohyb za rukou. DESIGN.md dosud zakazoval stopu za kurzorem; tahle je z projektu a v klidu zmizí.

## Soubory
`scripts/cursors.mjs`, `public/cursors/`, `styles/tokens.css`, `components/cursor/CursorRoad.*`. Bez nové závislosti.
