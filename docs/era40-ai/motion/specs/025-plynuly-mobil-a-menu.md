# 025 · Plynulý mobil: Příběhy jako Reels, klidný příběh, menu jako Trasa a úvod bez Návratu

**Stav: POSTAVENO 17. 12. 2026.** Jakub zadal realizaci i nasazení („Chci aby to bylo perfektni!!! / Pak pushni na vercel“) a o rušení sekcí rozhodnutí delegoval („analyzuj projekt a usud sam“). Proto tato specifikace nečekala na samostatné schválení. Zapsáno dodatečně jako záznam rozhodnutí.

## 1. Proč
Jakub o živé verzi `9d0f151` na telefonu (17. 12. 2026):
- `/pribehy` má při scrollu jet „smooth… jako kdyz scrolujes reelska“, na počítači „nejak porad“,
- stránka příběhu je „zasekana“ mezi sekcemi, „neladi to k sobe… preplacane“ (platí i jinde),
- menu na mobilu „klasicky hrozne ai, treba ty cisla“; jen klíčové podstránky a odkazy na sekce, inspirace Notionem a podklady projektu,
- úvod je při scrollu „nekdy chaoticky… efekty negunguji jak maji“, některé sekce jsou zbytečné.

Notion: k ERA40 tam je jen stránka „ERA40 — kontrola mobilu a iPhonu“. Použitelné principy z Jakubovy specifikace pro jiný web (Mužíček v1.1, § Anti-AI a § Navigace): jedno čisté menu, žádná čísla ani karty jako výchozí volba, motion jen s účelem, pro každou připnutou scénu jednodušší mobilní ekvivalent.

## 2. Diagnóza (filmstrip 393 × 659 po 0,5–0,75 obrazovky)
1. **Zastavené mezistavy.** Scrubované scény se daly zastavit v půlce: počítadlo Historie ukazovalo „1999“ a „2000“ zároveň přes nadpis, Čísla měla prázdnou dvoubarevnou plochu, „86 %“ v půli výplně a text přes text, okno Prologu v půli přesunu.
2. **Barevný kolotoč.** Historie měnila barvu u každého milníku. S kapitolami a scénami to bylo přes 20 změn plné barvy na jedné stránce.
3. **Návrat duplikoval Prolog.** „Pobyt skončil. Zkušenost ne.“ a „Komu se to vrátilo?“ říkají totéž co Zážitek → Zkušenost → Změna → Dopad, jen podruhé a s jinými lidmi.
4. **Příběh:** film se zavíral do pruhu, pruh se pak odlepoval s textem (dva pohyby za sebou), pak žlutá, bílý pás s nadpisem velikosti citátu, mátový pás a scrubované otevírání dalšího filmu. To jsou čtyři barvy a čtyři obří titulky na konci.
5. **Menu:** očíslované řádky, podtitulky, kruhové šipky, čipy kapitol, stock fotka v náhledu.
6. **/pribehy:** stránka se zastavovala mezi dvěma příběhy a přes film ležel bílý pruh hlavičky.

## 3. Rozhodnutí
| Místo | Teď |
|---|---|
| **Scroll scény na telefonu** (`lib/motion/steps.ts`) | Scroll vybere scénu, přechod mezi dvěma celými scénami pak dohraje v čase (Wrapped 1,1 s, okno Prologu 1,4 s, obálky `/40-let` 0,8 s). Choreografie zůstává stejná, mění se jen hodiny. Na počítači dál scrub. Rychlé švihnutí přes několik scén přehraje jen poslední změnu. |
| **Klidová místa** | Scény mají značky `[data-snap]`. Na telefonu je kořenový scroll `proximity`, takže se scroll u scény usadí. Jinde lze zastavit kdekoli. |
| **Historie** | Počítadlo na telefonu nikdy nezůstane v půli otočení: dojede samo na rok milníku (0,9 s). Celá kapitola má jednu barvu, mění se jen rok. Na počítači beze změny. |
| **Návrat (06) odstraněn** | Kapitol je sedm. Čísla jsou 06, Pokračování 07. Kotva `#tehdy-ted` zůstává jako prázdný bod na začátku Čísel, staré odkazy tedy fungují. |
| **Pokračování** | Obě dveře (Zapsat svůj příběh, Jaký jsi Erasmák?) se na telefonu vejdou na jednu obrazovku, dřív zabíraly 130svh. |
| **/pribehy na telefonu** | Snap `y mandatory` a `scroll-snap-stop: always`: jedno švihnutí posune o jeden příběh, nic se nepřeskočí. Hlavička zůstává průhledná přes celý feed, pruh postupu se nad filmem nekreslí. Feed končí tichou poznámkou na inkoustové ploše. Tlačítko „Přidat svůj příběh“ je pryč, protože to samé nabízí patička hned pod ním. |
| **/pribehy na počítači** | Jedno gesto kolečkem nebo trackpadem otevře další okno, opačné gesto předchozí. Za prvním a za posledním oknem stránka scrolluje normálně. Doběh trackpadu po posledním kroku stránku neposune. Myš a klávesnice fungují dál. |
| **Příběh na telefonu** | Žádný pruh. Úvodní film odjede se stránkou. Pak jedna barva příběhu od citátu přes mapu po „Co pokračuje dál“ a pozvánku. Pak jedna obrazovka dalšího filmu na inkoustu (bez scrubovaného otevírání) a patička. |
| **Příběh na počítači** | Okno se zavře do 0,55 výšky obrazovky (dřív 0,85), takže citát už nepodjíždí pod zavírající se film. Konec je stejný jako na telefonu. „Co pokračuje dál“ má velikost úvodního odstavce, ne titulku. |
| **Menu** | Erasmus+ modrá. Nahoře čtyři stránky velkým písmem (Příběhy, 40 let v pohybu, Jaký jsi Erasmák?, O výročí), aktuální je žlutá. Pod nimi úvodní stránka jako Trasa: sedm stanic na svislé lince, za čtenářem plná, žlutá stanice tam, kde je, a před ním tečkovaná (gramatika z `creative-language.md`). Žádná čísla, podtitulky, šipky ani fotky. Dole žluté „Sdílet svůj příběh“ a Omezit pohyb. Otevření je krátké prolnutí (0,22 s) a Trasa se vykreslí shora (0,5 s). |

## 4. Stavy
- **REDUCED:** scény nejsou živé, takže nevznikají značky ani časové přechody. Menu se otevře bez animace. Feed `/pribehy` se přichytává dál, protože přichycení není pohyb.
- **Klávesnice:** menu má na všech odkazech viditelné zaměření a Escape vrací fokus. Okna `/pribehy` se dál ovládají šipkami.

## 5. Neověřeno
Skutečný iPhone: chování `mandatory` snapu s dynamickou lištou Safari (položky jsou 100svh, při skryté liště může vykouknout okraj dalšího příběhu) a pocit z proximity snapu při setrvačném scrollu.
