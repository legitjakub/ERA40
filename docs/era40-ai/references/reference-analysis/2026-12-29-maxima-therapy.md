# Reference: Maxima Therapy

- **Odkaz:** https://maximatherapy.com/
- **Od koho:** Jakub 29. 12. 2026: „přechodama se mi líbí třeba tento web, zkus to tvoje řešení nějak přiblížit tomuhle, ty prvky vymyslet“.
- **Prohlédnuto:** 29. 12. 2026 v Chrome a snímek po snímku v Playwrightu na 1200 × 675 a 390 × 844. Jen čtení, žádný formulář.
- **Snímky:** cizí obrázky do veřejného repozitáře neukládám. Časy a popisy jsou níže.
- **Kapitola ERA40:** všechny předěly na úvodu a přechod mezi stránkami.

## Ověřeno (viděno na snímcích)

**Gesto celého webu je klín.** Titulek úvodu je „See life from a different angle“ a každý přechod je doslova úhel, který se otevře z jednoho bodu dole uprostřed.
- Klín má dvě barevné vrstvy. První jde napřed, druhá je barva místa, kam se jde.
- Uprostřed roste pootočený čtverec, až vyplní obrazovku.
- Mezi stránkami (měřeno při zatíženém počítači): klín asi v 0,55 s po kliknutí, čtverec v 0,7–0,8 s, celá barva v 1,15 s, nový obsah od 1,6 s.

**Programy** se točí jako kolo kolem spodního bodu. Hrana ve tvaru V zůstává a scéna pod ní odjíždí.

**Karty.** Oranžová karta se ve 3D otočí v hromádku nakloněných karet. Scroll je odhazuje nahoru jednu po druhé s rotací a pod každou leží další.

**Předěly.** Fotky mají šikmé hrany. Ploché kresby (slon, strom, písmena, tužka, kniha) leží přes fotky i přes předěly. Mraky plují vlastní rychlostí. Velké řádky titulků začínají přes sebe a rozjedou se.

**Barva.** Sekce „Next stop“ přebírá barvu další stránky. Logo a menu mění barvu se scénou.

**Telefon 390 px.** Stejná choreografie, nativní scroll, stránka vysoká 9 236 px.

**Technika.** Lenis, několik pláten `canvas`.

## Předpoklad

- Klín kreslí nejspíš `clip-path` nebo plátno. Neověřeno.
- Jestli web používá nativní View Transitions, jsem neověřil.

## Co si ERA40 bere (princip)

1. **Jedno gesto, které znamená větu webu.** U nich úhel, u nás „cesta rozšiřuje“: cesta, která se rozevře.
2. **Dvě barevné vrstvy**, první napřed, druhá patří další kapitole.
3. **Věci z tématu přelétají předěl**, takže kapitola nekončí hranou.
4. **Odhozené listy** místo listů, které se překryjí.
5. **Šikmá hrana fotky**, která se cestou srovná.
6. **Hlavička patří barvě pod sebou** i uprostřed přechodu.

## Co nebereme

Mraky, postavičky, kreslený styl, pastelovou paletu, písmo, texty, kolo programů ani kód.

## Podstránky (prohlédnuto 29. 12. 2026, 1200 × 675 a 390 × 844)

**Ověřeno**
- Každá stránka stojí na vlastní syté barvě: příběh firmy krémová se žlutou, program 3–18 světle zelená s tmavší zelenou, kontakt jiná. Logo a klín přechodu mají barvu stránky.
- První věta je pár velkých úzkých řádků v barvě stránky. Řádky začínají přes sebe a při scrollu se rozestoupí.
- Fotka přijede se šikmou hranou a vyplní šířku. Ploché kresby stojí **před fotkou** a přes předěl, takže obraz má dvě vrstvy.
- Program: karty služeb vyletí jedna po druhé nad barvou, pak dva velké řádky titulku s předmětem mezi písmeny, malá nakloněná fotka vpravo.
- Citát stojí vedle kulatého portrétu, na telefonu pod ním.
- Konec stránky přebírá barvu další stránky: „Next stop“ a její název přes šířku.
- Kontakt a FAQ jsou krátké: barva a jeden bílý list.
- Telefon má stejné pořadí, jen v jednom sloupci.

**Co si ERA40 bere:** jednu barvu na stránku, vrstvu před fotkou, řádky, které se rozestoupí, a název další stránky na konci.

**Co nebereme:** mraky, postavičky, bílé zaoblené listy, úvod opakovaný na každé stránce, nápis „Next stop“.

**Ten Years Away** (`ten.375.studio`) jsem chtěl prohlédnout pro přechod mezi roky, ale v automatickém prohlížeči zůstal na načítání. Nic z něj nepřebírám.
