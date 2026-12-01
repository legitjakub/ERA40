# 019 · Společná hlavička, výročí, kvíz a dopis

> **Odmítnuto po nasazení (D-031).** Vzhled, roky a zvuk v nové verzi nahrazuje spec 020, viz [spec 020](020-okna-a-kolo-casu.md).

**Stav: V PRODUKČNÍM KÓDU.** Jakub integraci i výjimky z §5 schválil 1. 12. 2026 („Ano, přímo do webu“). Navazuje na spec 018. Původní prototyp je v historii (`7b3515a`).

## 0. Co se po schválení změnilo
Jakub potom napsal, že prototyp působí ploše „jak nějaká omalovánka“ a má být modernější, s lepšími fotkami a zvukem. Nemusí to být celé ve 3D. Má to fungovat jako reference a plnit cíle projektu. Tam, kde se §1–§6 liší, platí tohle:

- **Materiál a světlo:** papír má zrno, osvětlení a měkké stíny. Každý rok a příběh svítí rozostřenými barvami své fotky. Postavy jsou z vrstveného papíru a stejný vzhled má i samolepka. Používáme CSS, SVG a stávající WebGL, **žádnou novou závislost**.
- **Fotky:** 25 nových z Pexels. 1. 12. 2026 byla zkontrolovaná licence a stránky vybraných snímků. Zdroje jsou v `media.json` a na `/credits`. Milníky mají nové fotky i na úvodní stránce. Pořád jsou současné a ilustrační.
- **Zvuk:** `web/src/lib/sound.ts` ho vytváří přímo v prohlížeči, bez nahrávek. Je vypnutý, dokud ho návštěvník nezapne v hlavičce. Volba se pamatuje v prohlížeči a ve skrytém panelu se zvuk pozastaví.
- **Písmo:** nadpisy jsou klidnější, téměř normálně široké a tmavě inkoustové. Pravidla jsou v DESIGN.md.
- **Úvodní stránka:** film, obsah, kotvy a pohyb kapitol zůstaly. Změnily se barvy, písmo a fotky milníků.
- **Hlavička a menu:** web už vlastní hlavičku s „40“ a Trasou měl, proto jsme ji rozšířili. Její Trasa nemá 40 dílků. Menu vede na pět stránek a kapitoly úvodu.
- **Změna stránky:** dva listy papíru s Trasou nahradily modrou plochu. Navazují na stávající `RouteTransition` (spec 014), takže se v Next.js nepoužívá přechod View Transitions mezi HTML dokumenty z prototypu. Mezi Archivem a příběhem se místo listů přenáší fotka.
- **Dopis** je skutečný formulář (`/api/kontakty`). Odletí až po kladné odpovědi serveru. Při chybě zůstane na místě i s textem.
- **O výročí, 404, chyba a ochrana údajů** mají světlý úvod. Na O výročí jde procházet hromádku fotek. Zmizel slib, že každý příběh přečte redakce, protože takový postup zatím neexistuje.
- **Adresy:** `/40-let` je nová. Kvíz „Jaký jsi Erasmák?“ nahradil na `/tvoje-era` původní „Jaké je tvoje ERA?“.
- „40“ jako výřez do fotky (výjimka 6) se nakonec nepoužilo.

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
- Formulář používá dosavadní lokální úložiště náhledu, není to CRM ani rozesílka. Před odesláním i po něm říká, co se s údaji stane.
- Oficiální značka Erasmus+ je beze změny. „40 let, 1987–2027“ stojí vedle ní za dělicí čarou. Není to schválené logo výročí, **umístění musí potvrdit DZS**.

## 5. Výjimky z DESIGN.md (Jakub schválil 1. 12. 2026, kromě čtyř ve spec 018)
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
- DZS: oficiální podoba výročí a umístění „40“ vedle značky, program oslav, partneři, informace o ochraně údajů, postup schvalování příběhů, texty kvízu a podoba samolepky, skutečné úložiště formuláře.
- Jakub: poslech zvuků. Testy ověřují jen zapnutí a vypnutí, ne jak zvuky znějí.
- Technika: skutečný telefon, Safari, Firefox, čtečka obrazovky a sdílení na telefonu.
