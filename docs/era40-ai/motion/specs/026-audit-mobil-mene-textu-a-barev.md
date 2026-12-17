# 026 · Audit všech sekcí: méně textu, méně barev, žádné duchy

**Stav: POSTAVENO 17. 12. 2026 večer.** Jakub poslal 8 screenshotů ze Safari na iPhonu (verze `310691e`). Pokyn: „Udělej kompletní audit všech sekcí… nejdřív udělej audit a pak opravuj a pushni vše sám.“ K menu: „je tam toho moc, vyvaruj se moc textu, moc barev.“ Použité skilly: `frontend-design` (typografie, šablonové prvky), `improve-animations` (kategorie auditu pohybu), `era40-visual-qa`.

## Audit

| # | Kde | Co je špatně | Proč | Oprava |
|---|---|---|---|---|
| 1 | Prolog na iPhonu (IMG 5942, 5943) | Pod aktuálním krokem prosvítají texty předchozích kroků, třeba „Změna“ přes proužky. | Safari nechal slova s průhledností 0 dál vykreslená. Okno navíc sedělo na levé hraně, takže fotka vypadala useknutá. | Slova mimo krok mají `visibility: hidden`, ne jen průhlednost. Okno drží okraje stránky (0,06–0,94). |
| 2 | Čísla „86 %“ (IMG 5944) | Nad číslem světlý „duch“, horní hrany číslic useknuté. | Efekt plnění přes `background-clip: text` maloval jen do boxu s line-height 0,92. | Efekt plnění je pryč, „86 %“ je plné modré číslo jako ostatní. |
| 3 | Čísla, konec (IMG 5949) | Bílé čáry jako škrábance a pod textem prázdná barevná plocha. | Dekorativní „cesty“ ve scénách. | Čáry odstraněny ze všech scén. |
| 4 | `/40-let` (IMG 5948) | Název milníku dvakrát, popisek fotky slepený s textem, sedm barev obálek, těžké šipky. | Selektor `.words p:not(.year)` přebil `.note`. | Hřbet obálky ukazuje jen rok. Popisek má vlastní odstup a menší písmo. Všechny obálky mají jednu barvu (sky) a vlasovou linku. Šipky jsou obrysové. |
| 5 | „Oslavte to s námi“ (IMG 5949) | Žlutá karta se zaoblením na bílé ploše, štítek „• 2027“, dlouhý text. | Pátá barva a šablonová karta. | Prostá sekce na bílé, jedna věta a jedno tlačítko. |
| 6 | `/pribehy` (IMG 5947) | Pod příběhem vykukuje další příběh, asi 130 pt. | Položky byly `100svh`, Safari po schování lišty ukáže `lvh`. | Obrazovka je `100lvh`. Text sleduje lištu přes `100lvh − 100dvh`. |
| 7 | Menu (IMG 5946) | Moc textu, tři barvy, 4 + 7 odkazů, žlutý rámeček na „Zavřít“ hned po otevření, useknutá žlutá stanice. | Fokus `autoFocus` na tlačítku v Safari ukazuje `:focus-visible`. Ořez `clip-path` byl animovaný. | Bílý list v barvách hlavičky: šest míst jedním písmem (Příběhy, 40 let v pohybu, Mapa Evropy, Erasmus v číslech, Jaký jsi Erasmák?, O výročí) a jedno modré tlačítko. Kde jsi, ukazuje žlutá tečka za slovem. Fokus dostane seznam, ne tlačítko. „Omezit pohyb“ se přesunulo do patičky. |
| 8 | Pokračování (IMG 5945) | Mini-trasa „Tvoje cesta“ nic neříká, čára přejíždí přes „Kam“, korálové a žluté bloky. | SVG v dopise neměl šířku. | Mini-trasa je na telefonu skrytá. Dveře stojí na barvě kapitoly s vlasovou linkou mezi sebou. Čára v dopise je omezená na svůj sloupec. |
| 9 | Celý web | Na každém tlačítku šipka v kolečku. Nad každým nadpisem kapitoly štítek „02 · Prolog“ s tečkou. | Šablonové prvky, které skill `frontend-design` jmenuje jako typické znaky generovaného webu. DESIGN §9 je také zakazuje. | Šipky z tlačítek pryč. Číslované štítky kapitol pryč, každá kapitola začíná jen nadpisem. |
| 10 | Úvod, barvy | Prolog mátová → korálová → modrá, Historie 7 barev, Čísla 4 barvy. | Barva se měnila každou chvíli. | Celý úvod stojí na jedné ploše (sky) s inkoustovými filmy. Barvu nese film a žlutý akcent. Graf „Kdo všechno jel?“ používá odstíny jedné modré. Na počítači to platí stejně. |
| 11 | Historie | Malé „1987“ pod velkým počítadlem „1987“. | Rok se opakoval. | V živé scéně je malý rok skrytý. |
| 12 | Patička | CTA se dvěma tlačítky, běžící pás tras, druhý seznam stránek a „O modelovém obsahu“ dvakrát. | Moc textu, protože menu už stránky nabízí. | Jedno CTA, informace, partneři, přepínač pohybu. |
| 13 | `/o-projektu` | Karty s fakty v modré, korálové a žluté na mátové. | Čtyři barvy na jedné stránce. | Všechny karty jsou bílé. |

Bez nálezu: `/zapojte-se`, `/tvoje-era`, stránka příběhu po předchozí úpravě a mapa.

## Neověřeno
Duchy v Prologu vznikají jen v Safari na skutečném iPhonu a tady se nedají vyvolat. Oprava (`visibility: hidden`) je preventivní a Jakub ji musí potvrdit na telefonu. Stejně tak `lvh`/`dvh` ve feedu Příběhů.
