# 021 · Uvnitř příběhu a sladění ostatních podstránek

**Stav: SCHVÁLENO K NASAZENÍ 2. 12. 2026** (Jakub po náhledu: „Jo“). Jakub 1. 12. 2026: okna „super“, historie „docela ok“, stránky jednotlivých příběhů a ostatní podstránky mají být lepší, „at to sedi k tomu vsemu“. Výsledek se mu ukáže před dalším nasazením.

## 1. Proč
Po úvodním filmu zbude bílý dokument s tabulkou. Zmizí barva příběhu, film i okna. Na O výročí se po prvním obrazu stane totéž a patička vypadá jako z jiného webu.

## 2. Nápad
Na `/pribehy` se okno otevře do celé obrazovky. Uvnitř příběhu se zase přivře, ale zůstane s tebou: film hraje dál a vedle něj čteš. Na konci se otevře okno dalšího člověka.

## 3. Reference
| Reference | Ověřeno | Co přebíráme |
|---|---|---|
| Codrops, [Sticky Grid Scroll](https://tympanus.net/Tutorials/StickyGridScroll/) (živě 1. 12. 2026, jen počítač, scroll dolů) | obrazy přijedou, scéna se zastaví, scroll je zvětšuje a rozestupuje, nakonec se mezi nimi objeví text | scéna stojí a scroll mění velikost obrazu, text dostane uvolněné místo |

Mřížku, písmo ani kód nepřebíráme. Přesné časy a easing jsme neměřili, časování je vlastní. Zpětný scroll a mobil reference jsme nezkoušeli.

## 4. Choreografie
| Část | Počítač | Mobil |
|---|---|---|
| **Přivření okna** | film se při scrollu z celé obrazovky přivře do svislého okna vlevo, stejně velký, jen z něj je vidět méně; odkryje se barva příběhu | film se přivře do vodorovného pásu nahoře |
| **Citát a příběh** | film stojí a hraje, text jede vedle něj nativním scrollem | pás zůstane nahoře, text jede pod ním |
| **Cesta** | mapa na celou šířku v barvě příběhu, Trasa se kreslí scrollem; fakta jsou jedna věta, ne tabulka | stejně, mapa na výšku |
| **Co pokračuje dál** | dopad jako velká věta | stejně |
| **Další příběh** | úzké okno dalšího filmu se scrollem otevře, klik do něj vstoupí a film pokračuje | stejně, klepnutím |

Zpětný scroll vše vrátí. Při omezeném pohybu film stojí a všechno je vidět hned.

## 5. Ostatní podstránky
- **O výročí:** tři celoobrazovkové barevné plochy se při scrollu překrývají a na každé je jedno obří číslo. Texty pod nimi mají velké nadpisy. Fakta a zdroje se nemění.
- **Formulář, kvíz, 404, zdroje a ochrana údajů:** stejné nadpisy, odkazy a plochy. Fungování formuláře se nemění.
- **Patička:** modrý nápis, velké odkazy na hlavní stránky a světle modrá z konce úvodu.
- **Související příběhy:** odkazy na témata vedly na filtr, který stěna oken nemá. Teď vedou rovnou na příběhy.

Každá stránka si nechá vlastní zobrazení. Žádná nová závislost a žádný nový zvuk.

## 6. Výjimky z DESIGN.md ke schválení
1. Film hraje i vedle textu, jde ale zastavit.
2. Stránka příběhu má tři pohyby řízené scrollem: přivření okna, Trasu a další okno.
