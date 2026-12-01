# 020 · Osm oken do Evropy, kolo času a společný vzhled

**Stav: SCHVÁLENO K NASAZENÍ 2. 12. 2026.** Jakub po náhledu: příběhy „super“, historie „docela ok“, „Dej na main uz co nejdrive“. Stránky jednotlivých příběhů a ostatní podstránky chce ještě lepší, proto na nich práce pokračuje. Nahrazuje Archiv (018) a vzhled, roky a zvuk ze specu 019.

## 1. Proč
Jakub po zhlédnutí `da9784a`: papír se světlem a stínem je „moc ai“, úvod a zbytek webu působí jako dva weby, příběhy a historie vypadají stejně a zvuky jsou divné. Chce jiný druh zobrazení a klidně videa.

- **Vzhled:** jedna rovná fotka nebo film, jedna plochá barva, úzký modrý nadpis a tenká Trasa.
- **Příběhy = místa, do kterých se díváš.** Osm filmů vedle sebe. Otevřené okno odkryje větší kus filmu a ukáže, jak to místo může znít.
- **Historie = čas, kterým otáčíš.** Jeden obrovský kotouč, 41 značek let, sedm milníků.

## 2. Reference (prohlédnuté živě 1. 12. 2026)
| Reference | Co z ní přebíráme |
|---|---|
| Motion, Radial Slider (Kaiyu Hsu) | obsah na kružnici se otáčí tahem |
| Webflow, Circle Timeline (Timothy Ricks) | roky na velké kružnici, z níž je vidět jen část |
| Framer, Split Nav (placená šablona, jen ukázka) | úzké sloupce, z nichž se jeden rozšíří |

Cizí kód ani vzhled jsme nepoužili. Časování je vlastní, na referencích měřené nebylo. U „Infinite GSAP Scroll Gallery“ (Codrops) jsme viděli jen článek, ukázku ne.

## 3. Choreografie
| Scéna | V klidu | Interakce | Odchod |
|---|---|---|---|
| **Okna** (`/pribehy`) | na počítači hraje osm filmů (po otevření jen ten otevřený, osm najednou drželo Chrome na 30 snímcích za sekundu), na mobilu jen otevřený | najetí, fokus nebo první klepnutí otevře okno, 0,9 s; film přitom nemění velikost; šipky přecházejí mezi okny | klik nebo druhé klepnutí: okno vyplní obrazovku a film pokračuje na stránce příběhu |
| **Kolo** (`/40-let`) | stojí na roce | tah se setrvačností a dojetím na rok, klepnutí na okraj, tlačítka, klávesnice; krok 4,4°; fotku vymění rovná otáčející se hrana | stránka scrolluje nativně |
| **Změna stránky** | – | bílá plocha a barva cílové stránky, bez zvuku | – |

Barvu příběhů a let určuje `web/src/content/fields.ts`, takže úvod a podstránky používají stejné.

**Omezený pohyb:** filmy stojí, kolo reaguje hned. Filmy jde zastavit tlačítkem.

## 4. Filmy a zvuk
- Osm záběrů z Pexels, 7–8 s, bez zvuku. Přečtená je obecná licence Pexels. **Stránky jednotlivých videí ověřené nejsou:** 1. 12. 2026 je zakryla kontrola Cloudflare, kterou neobcházíme. Pořád je má projít člověk, adresy jsou v `web/src/content/media.json` u položek `st-*`. Na mobil jde menší verze. Příběhy jsou modelové, záběry i zvuky ilustrační a stránka to říká běžným textem.
- Zvuky jsou skutečné nahrávky, 14 zdrojů s licencí CC0 uvedených na `/credits`. Jakub 1. 12. 2026: zvuk jen tam, kde se hodí. Hraje u příběhů a na `/40-let`, jinde není ani tlačítko. Dokud je návštěvník nezapne, nic nehraje ani se nestahuje. Hlasitost jsme změřili, **poslechem je zatím nikdo nezkontroloval**.

## 5. Výjimky z DESIGN.md
1. Na stránce s okny hraje na počítači osm filmů najednou.
2. Plochy `--f-sun`, `--f-mint`, `--f-coral` a `--f-sky` přes celou obrazovku.
3. Kolo reaguje na tah, klepnutí, tlačítka i klávesnici, takže má v jedné sekci víc pohybů.
4. Volitelný zvuk na pozadí.

Žádná nová závislost.

## 6. Ověření
`web/scripts/qa-site.mjs` a `qa-route-transition.mjs` jsou přepsané na novou verzi. Úplný běh `qa-site.mjs` skončil 328/331. Dvě chyby na tabletu a plynulost oken (30 → 60 snímků za sekundu) jsou opravené a znovu ověřené. Opakovaný běh prošel stránky, okna a kolo. Našel jen pozdní spuštění filmů po pauze, které je opravené a ověřené zvlášť. Během kvízu byl kvůli nasazení zastaven. `qa-route-transition.mjs` prošel při 390 a 1440 px. `qa-handoffs.mjs` a `qa-living-route.mjs` na téhle verzi neběžely. Neověřeno: skutečné telefony, Safari, Firefox a čtečky obrazovky.
