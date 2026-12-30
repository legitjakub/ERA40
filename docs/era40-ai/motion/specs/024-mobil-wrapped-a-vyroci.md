# 024 · Mobil jako Wrapped, nové 40 let, O výročí a společné ovládání

**Stav: POSTAVENO 2. 12. 2026, ČEKÁ NA JAKUBOVO SCHVÁLENÍ PUSHE.** Jakub zadal práci („analyzuj… zacni nasledne na tom pracovat… pojd na to“), push v tomto požadavku nezadal.

## 1. Proč
Jakub o živé verzi `33297bf` (2. 12. 2026), s označenými prvky:
- patička má být „hezci“, menu „spliva vse se sebou“,
- úvodní film má na mobilu „mezery po okrajich“,
- tečkované čáry „1987…“ jsou „hrozne ai prvek“,
- mobilní úvod „nic moc“, chce víc vtáhnout, i „motion bg prvky“,
- pod mapou to celé nově, „takovej ten effekt jako je shopify wrapped“,
- dál „realne snimky historicke, neres ted licence“,
- čísla „hnusny odflakle“ napříč podstránkami,
- kvíz „cool“, ale hranatá tlačítka jsou zastaralá,
- příběhy „tiktok vibe“ dobrý, lepší tlačítka a úvod s videem,
- O výročí „masakr hrozny“, celé znovu,
- přechody mezi stránkami hezčí a modernější.

Priorita: mobil. Desktop nesmí utrpět. Žádné generické fade-iny, jeden jazyk, zachovat, co funguje.

## 2. Reference
- **[Shopify Editions](https://www.shopify.com/editions)**, prohlédnuto živě 2. 12. 2026. Ověřeno: kapitoly jako stoh obálek; další obálka přijede zdola, předchozí se nakloní dozadu a odjede. Každá scéna má jednu myšlenku, plnou barvu a velké písmo.
- **[Codrops: Engineering the web experience behind Shopify's Spring '26 Edition](https://tympanus.net/codrops/2026/06/26/engineering-the-web-experience-behind-shopifys-spring-26-edition-everywhere/)**: vrstvení, přechody mezi scénami a výkon na mobilu.
- **Princip „Wrapped“** (Spotify, Shopify): na obrazovce vždy jedna scéna, jedno číslo nebo jedna věta, střih plochou barvou.
- **Nepřebíráme:** barvy, písmo, rozložení ani kód Shopify.

## 3. Co se změnilo
| Místo | Teď |
|---|---|
| Úvodní film | Na mobilu přes celou obrazovku bez bílých okrajů. Na počítači se při scrollu dál přivírá do zaobleného okna. Pozadí pod filmem je mátové, ne bílé. |
| Tečkované čáry | Všude jsou slabé plné linky. |
| Menu | Tmavá místnost s očíslovanými řádky (číslo, název, poznámka, šipka). Kapitoly úvodu jsou vodorovný pás čipů. „Omezit pohyb“ je přepínač. |
| Patička | Tmavá: výzva „Co z tvé cesty pokračuje?“, pás cest z příběhů, značka „Erasmus+ forever“, odkazy velkým písmem, loga na bílých štítcích. Na úvodní stránce výzva chybí, protože tam končí kapitola Budoucnost. |
| Tlačítka | Společný systém `.pill`: plně zaoblené, se šipkou v kroužku, který se při najetí pootočí. Varianty žlutá, světlá, inkoustová, obrysová a bez šipky. Použito ve filmu, příbězích, kvízu, mapě, formuláři, 404 a O výročí. |
| 06 Návrat a 07 Čísla v úvodu | Nový „Wrapped“: připnutá scéna, jedna obrazovka na myšlenku, střih plochou barvou a v pozadí pomalu kreslené linky cest. Návrat: „Pobyt skončil. Zkušenost ne.“ a „Komu se to vrátilo?“ (tři karty). Čísla: počítadlo do 411 400, pásy sektorů podle podílu, 86 % vyplněné textem, dvojice 450 000 a 103 mil. €. Zdroje u každého čísla. |
| `/40-let` | Stoh obálek: každý rok je obálka s hřbetem, dobovou nebo ilustrační fotkou, velkým rokem a textem. Další obálka přijede zdola, předchozí se nakloní a odjede. Šipky ↑/↓ a počitadlo „01 / 07“. Pod tím stejná Wrapped čísla „Erasmus z Česka v číslech“. Kolo a pruhy sektorů jsou smazané. |
| Historické snímky | Pět dobových fotek z Wikimedia Commons (EC Audiovisual Service CC BY 4.0, Bundesarchiv CC BY-SA 3.0) s autorem, licencí a odkazem v `media.json`. Popisek odliší dobovou fotku od ilustrační. |
| O výročí | Brána „40“: film za maskou s vyříznutým číslem. Scrollem se proletí nulou do filmu a objeví se nadpis. Pod tím barevné karty faktů a obsah v kartách ve dvou sloupcích. Text stránky beze změny. |
| `/pribehy` na mobilu | Úvod je plakátový pás osmi příběhů, prolínání po 2 s, se jménem města a čipem „Posuň dolů“. |
| Přechody | Plocha v barvě cílové stránky přijede zdola se zaoblenou hranou a z masky vyjede název stránky. Pak odjede nahoru. Pro `/pribehy` je plocha inkoustová. |

**Omezený pohyb:** Wrapped scény jsou pod sebou, obálky stojí v seznamu, brána ukáže film bez zvětšení a video nehraje, plakátový pás ukáže jen první plakát a pás cest v patičce stojí.

## 4. Výjimky z DESIGN.md
1. Připnuté Wrapped scény: 2 a 4 obrazovky v úvodu, 4 na `/40-let`, s nativním scrollem.
2. Stoh obálek: 7 × 90 svh na počítači a 7 × 80 svh na mobilu.
3. Brána O výročí: 260 svh.
4. Pomalu kreslené linky cest v pozadí Wrapped (CSS, vypnuté při omezeném pohybu) a pás cest v patičce.
5. Dobové fotografie vedle ilustračních, vždy s popiskem.

Žádná nová závislost.

## 5. Ověření
`qa-site.mjs` kontroluje:
- že ve Wrapped není nikdy vidět víc než jedna scéna a počítadlo skončí na 411 400,
- obálky na `/40-let`: přední obálka, text uvnitř, pod hlavičkou, počítadlo, šipky o jednu obálku a popisek „Dobová fotografie“,
- bránu O výročí: na konci zmizí maska a je vidět bílý nadpis,
- plynulost listování roky.

Dál běží `qa-route-transition.mjs` (390 a 1440) a `qa-living-route.mjs`.
