# 019 · Společná hlavička, výročí, kvíz a dopis

**Stav:** prototyp k Jakubově revizi (1. 12. 2026). Integrace **není schválená**. Prototyp: `docs/era40-ai/prototypes/018-prostorovy-archiv/`. Navazuje na spec 018.

## 1. Nápad
Papír a Trasa. Čtyřicet listů složí „40“ a změní se v roky. Papírové díly složí postavu, papír se složí v dopis. Trasa v hlavičce má 40 dílků a žlutý bod na ní ukazuje, kde na stránce právě jsi.

## 2. Reference (prohlédnuté živě 1. 12. 2026, jen na počítači)

| Scéna | Reference | Ověřeno | Přebíráme | Nepřebíráme |
|---|---|---|---|---|
| Roky | Codrops, [On-Scroll Layout Formations](https://tympanus.net/Development/OnScrollLayoutFormations/) | jednotlivé fotky se při scrollu složí do celku s textem a pak odejdou | rozptyl → celek → odchod, střed pro text | mřížku, tmavou plochu, písmo |
| Kvíz | [The Best You](https://www.experiencethebestyou.com/en/), SOTD 11. 6. 2025 | vepředu jedna karta, dvě natočené po stranách, výběr tahem, potom tlačítko; po volbě se změní celá scéna (vyzkoušena jen první otázka) | vějíř, tah, změna scény | pas, jízdenky, barevné přechody, 3D objekty |
| Dopis | [Letter Fold](https://framer.university/resources/letter-fold-interaction-in-framer) | jen náhled napůl složeného dopisu; stránka popisuje tři díly | tři samostatně otáčené díly | vzhled. **Předpoklad:** časování skládání je naše |

Časování v §3 je vlastní, nebylo naměřené na referencích. Cizí kód není použitý.

## 3. Choreografie

| Scéna | Vstup | Interakce | Odchod |
|---|---|---|---|
| **Hlavička** | stojí, při změně stránky zůstává | podtržení se kreslí zleva 0,4 s | žlutý bod se přesune na místo nové stránky, 0,85 s |
| **Menu** | zespodu vyroste kopec, 0,75 s | položka se posune o 0,22 em | 0,22 s |
| **Roky** | 40 listů přiletí z hloubky a složí „40“, 2 s | kurzor nebo prst listy nadzvedne; scroll i tlačítka listují, u každého ze 7 milníků je klid (44 % úseku) | starý list odletí dopředu doleva, přes krajinu vystoupá nová barva; při scrollu zpět se vše vrátí |
| **Kolem nás** | pět tras se jednou nakreslí od společné nuly, 1,3 s | po najetí zesílí čára a zvětší se bod | – |
| **Kvíz** | papírové díly se otočí čelem k divákovi, 0,62 s | vějíř se otáčí tahem, klepnutím nebo šipkami, 0,65 s; postava se naklání podle kurzoru nebo prstu | zvolený díl přeletí z karty na postavu 0,82 s, pak vystoupá nová barva 0,9 s |
| **Dopis** | stojí mírně zohýbaný | při psaní se text objevuje na dopisu a papír se krátce prohne; jiná cesta ho jednou otočí, 1,1 s | spodní díl, horní díl, zmenšení a odlet po Trase, celkem asi 3,6 s; stopa odletí za dopisem |
| **Změna stránky** | nová stránka vystoupá jako kopec, 0,85 s | – | stará se posune o 9 % nahoru |

**Mobil:** stejné scény a nativní scroll. Text je pod listem, v kvízu je postava vlevo dole a vějíř se otáčí prstem. Dopis leží mezi poli a souhlasy; před odletem na něj stránka v případě potřeby najede.

**Omezený pohyb:** roky jsou obyčejný seznam se stejnými fotkami a zdroji, kvíz i formulář fungují bez přeletů a stránky se mění bez přechodu.

## 4. Pravdivost
- Fakta, čísla a zdroje jsou z `web/src/content` (přes `facts.js`). Délky tras odpovídají hodnotám a mají jednu barvu. Procenta jsou dopočítaná ze součtu 411 400.
- Fotografie jsou současné a ilustrační a stránka to říká. Na listu s fotkou není rok. Nádraží, vlaky a tramvaj jsou vynechané.
- Program oslav a partneři nejsou potvrzení. Stránka to říká a nic nedoplňuje.
- Kvíz nic neukládá ani neodesílá. Samolepka vzniká v prohlížeči. Měření spuštění, dokončení a výsledků chybí.
- Formulář v prototypu nic neukládá ani neodesílá a říká to před odesláním i po něm.
- Oficiální značka Erasmus+ je beze změny. „40 let, 1987–2027“ stojí vedle ní za dělicí čarou. Není to schválené logo výročí, **umístění musí potvrdit DZS**.

## 5. Výjimky z DESIGN.md ke schválení (kromě čtyř ve spec 018)
1. Na všech podstránkách světlé barevné krajiny, které se při změně scény překryjí. Patří sem i sytější žlutá plocha v závěru roků, na začátku kvízu a po odletu dopisu.
2. Barevný papír a šest původních ilustrovaných postav s nereálnou barvou pleti.
3. CSS 3D scéna roků přes 9 výšek obrazovky (na mobilu 8,2). Překračuje limit připnuté scény 250 vh / 100 vh. Scroll zůstává nativní a jde přeskočit na kterýkoli milník.
4. Více pohybů v jedné scéně (list, krajina a text; karta, díl a postava).
5. Přechod mezi stránkami přes View Transitions (v prototypu mezi samostatnými HTML stránkami). V Next.js se musí navrhnout a ověřit znovu. Bez podpory se stránka změní běžně.
6. Číslo 40 jako výřez do fotografie (menu a O výročí).

Žádná nová závislost.

## 6. Poučení
- Povolení přechodu (`@view-transition`) musí být přímo v HTML. Z externího CSS ho nová stránka někdy nestihla načíst a přechod vypadl. Po změně proběhl ve 40 ze 40 pokusů. Aby hlavička nezmizela, čeká první vykreslení na obsah (`rel="expect"`).
- Přetečení na mobilu se měří proti šířce zařízení. `innerWidth` se v mobilním režimu roztáhne spolu se stránkou a chybu skryje.
- `position: fixed` uvnitř prvku s `perspective` se nevztahuje k obrazovce.
- Listy se podle hloubky řadí jen tehdy, když má jejich rodič `transform-style: preserve-3d`.

## 7. Otevřené
- Jakub: celkový směr, výjimky v §5 a místo kvízu v první verzi webu.
- DZS: oficiální podoba výročí a umístění „40“ vedle značky, program oslav, partneři, informace o ochraně údajů, postup schvalování příběhů, texty kvízu a podoba samolepky.
- Technika: skutečný telefon, Safari, Firefox, čtečka obrazovky, sdílení na telefonu, návrh převodu do Next.js.
