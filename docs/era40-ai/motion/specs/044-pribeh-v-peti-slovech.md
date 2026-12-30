# 044 · Příběh v pěti slovech

**Stav:** HOTOVO. Na `main` 30. 12. 2026 (Jakub: „pak vše pushni“). Příběhy jsou dočasné; než se web začne šířit, musí souhlasit lidé a projekty, nebo se příběhy vymění.
**Zadání (29. 12. 2026):** „příběhy tam dej ty reálný z toho webu … pak je vymažeme, nahradíme později. Příběhy podstránky se mi nelíbí, není to tam nějaký systematický, hezký, ty texty, prvky bych tam dal nějak zajímavěji … je to klíčové pro nás!! promysli to hodně, analyzuj všechny preferované weby.“

## Co bylo špatně
Stránka střídala osamocená velká slova a prázdné plochy (citát, hesla hraček, dvě jména měst, tři přelety mezi scénami). Samotný příběh byl dvouodstavcový blok v rohu. Každá scéna měla jiné okraje a jinou velikost písma.

## Co dělají reference (projité 29. 12. 2026, počítač, celý průchod)
| Web | Zjištění | Bereme |
|---|---|---|
| Maxima Therapy `/our-story`, `/programs/*` | velká věta vlevo, krátký text vpravo, k tomu jeden obraz se šikmou hranou; stejné okraje a písmo od začátku do konce; na konci „Next stop“ | dvojice věta + krátký text, šikmá hrana obrazu |
| Every day is a gift | příběh po jedné velké větě, pak obraz přes celou obrazovku; barva se mění po částech | rytmus věta → obraz |
| Dropbox Brand | barevná dlaždice zaplní obrazovku a je z ní vstup do části | dlaždice, která se otevře |
| Exat, Slosh | jedno slovo přes celou obrazovku na syté barvě | slovo uprostřed otevření |
| Colonia Zacamil | celý příběh je vidět jako řada dílů, mezi kterými se dá skočit | pět slov na konci jsou odkazy zpět |
| Trois Pas de Côté | cesta má pár zastávek, mapa a čísla vedle textu | mapa se zeměmi vedle textu |

Bez použití: tenké proužky dílů (dřív odmítnuté), bento dlaždice s mnoha drobnostmi, nakloněné fotky, 3D mapa. Expedia, Yokochu a Hotaru automatický prohlížeč nepustily, projité nejsou.

## Nápad
**Každý příběh má pět slov.** Jméno a čtyři klíčová slova. Klíčové slovo ve větě stojí na barevné dlaždici (už to na webu máme). Při scrollu se dlaždice otevře jako okno: zaplaví obrazovku svou barvou, slovo vyroste přes celou šířku, odjede nahoru a je z něj další část příběhu. Na konci stojí všech pět slov pod sebou přes celou obrazovku; dotykem se dá vrátit k jejich části.

## Systém (stejný pro všech osm)
| Část | Obraz | Kompozice na počítači | Na mobilu |
|---|---|---|---|
| 0 Jméno | film | jméno na dlaždici dole vlevo | stejně |
| 1 Začátek | fotka vlevo, 44 % šířky, šikmá hrana | věta vpravo nahoře, text pod ní | fotka nahoře, věta, text |
| 2 Co je těžké | hračka vpravo dole | věta přes šířku, text a pokyn vlevo dole | věta, text, hračka |
| 3 Zlom | film přes celou obrazovku | šikmý barevný pás dole: věta vlevo, text vpravo | film nahoře, pás dole |
| 4 Kam to vedlo | mapa vpravo, vybarvené země | věta a text vlevo | mapa nahoře, věta, text |
| 5 Pět slov | pět barevných pásů | slovo vlevo, jedna krátká věta vpravo; v posledním Přidat svůj příběh a Sdílet | stejně |

Všude: okraj `--pad`, věta jednou velikostí v rámci celé stránky, text `--fs-lead`, max. asi 30 slov na část. Děj v přítomném čase (živější a nemusí určovat rod skutečných lidí).

## Pohyb
Otevření trvá asi 110 svh scrollu, klid 60 svh. Pořadí: 0–0,55 okno roste z dlaždice (clip-path ze čtyř rohů dlaždice do rohů obrazovky), slovo roste s ním a míří na střed; 0,55–1 slovo odjede nahoru, obraz přijede od své hrany, věta zespodu. Scroll je nativní, kapitoly stojí v lepivém jevišti. Omezený pohyb a bez skriptu: části prostě stojí pod sebou.
Výjimky z DESIGN.md: během otevření se hýbe okno, slovo a obraz najednou (jeden pohyb z jednoho průběhu).

## Obsah
Osm skutečných příběhů z More with Erasmus+ (web poslal Jakub 27. 12.): tři lidé (Sergio, Rebecca, Anne) a pět projektů (ECOPRENEURS → Ostrov, Voices of Immigrant Women → Hlasy, Information Matters → Zprávy, Engineering Education for Sustainable Futures → Inženýři, ALBATTS → Baterie). Převyprávěno vlastními slovy, jen z údajů na tom webu, bez jejich fotek a bez citací. Je to dočasná náhrada: před zveřejněním je potřeba souhlas lidí a projektů, nebo vlastní příběhy. Záběry jsou ilustrační a je to na stránce napsané.

Hračky: Sergio slova v italštině, Rebecca cedule Zavřeno/Otevřeno, Anne většina v parlamentu, Ostrov rovnováha, Hlasy podrž a poslouchej, Zprávy lupa na titulek, Inženýři drž se nákresu, Baterie nabij ji.

Filmy: osm nových střihů z Pexels a převzaté záběry z předchozích příběhů. Každý příběh má dva, jeden pod jménem a jeden ve zlomu. Zdroje a licence jsou v `web/src/content/media.json`.

## Mobil: jeden tah, jedna část
**Zadání (30. 12. 2026):** „Na mobilu ať je to jednodušší scroll down, páč jinak se ten uživatel uscrolluje k smrti. Zkus se zamyslet, co vše se tam zobrazuje, a to scrollování ať je takové jednodušší, že je vyložené po partech.“

Pravidlo pro celý web na mobilu: **jeden tah prstem = jedna hotová obrazovka**, nic se nezastaví napůl a žádná obrazovka se neopakuje jen kvůli animaci.

Naměřeno 390 × 844 před zkrácením (počet obrazovek): úvod 16,3 (film 2,0 · kufr 3,7 · příběhy 1,0 · hodina ve třídě 3,1 · historie 2,8 · čísla 4,7 · budoucnost 1,1 · patička 0,9), `/pribehy` 11,1, `/40-let` 9,4, `/o-projektu` 6,5, `/zapojte-se` 5,1, `/tvoje-era` 2,9.

### Co se na mobilu děje samo, co ťuknutím a co do strany
| Místo | Dřív | Teď |
|---|---|---|
| Kufr | scroll nechal odpovědět první věc | po 2,4 s odpoví sama, další věci ťuknutím |
| Hodina ve třídě | tři zastávky | dvě, třetí věta ťuknutím na „Co bylo dál?“ |
| Historie | tři zastávky | roky 1987 → 1998 → 2027 proběhnou samy za 3,4 s, prst nebo posuvník je převezme |
| Čísla | tři listy nad sebou | jedna obrazovka, listy se hází prstem do strany nebo tlačítkem „Další číslo“ |
| O výročí, úvodní 40 | průlet v několika tazích | jeden tah |
| Příběh | volný scroll přes přechody | šest částí, šest tahů |

Technicky: `<main data-parts>` zapne pravidlo v `globals.css`, `[data-part]` je celá sekce jako jedna zastávka, `[data-snap]` neviditelná značka uvnitř delší scény, `useByParts()` totéž pro skript (`(max-aspect-ratio: 5/6) and (min-height: 560px)`). Lišta Safari při scrollu zmizí a obrazovka povyroste asi o 40 px, proto mají scény výšku `--full` a spodní ovládání se zvedá o `--bars`. Formulář a kvíz zůstávají s volným scrollem, protože se v nich píše a vybírá.

## Kontrola
30. 12. 2026, produkční sestavení, Chrome a Safari v simulátoru iPhonu 17.

| Tahů prstem | Dřív | Teď |
|---|---|---|
| Úvod | 17 (některé skončily napůl) | 10 |
| O výročí | 7 | 5 |
| Příběh i s dalším příběhem a patičkou | volný scroll, neměřeno | 7 |
| 40 let v pohybu | 9 | 9 (sedm let a dva obrazy, nic navíc) |

- Každý tah skončí přesně na celé části: 390 × 844, 390 × 664 i 768 × 1024. V Safari bez proužku další části.
- Osm příběhů × šest částí: slova celá, nic se nekryje, hlavička v barvě části. Osm velikostí obrazovky od 320 × 568 do 1920 × 1080.
- Osm hraček: dokončit je jde myší, prstem i z klávesnice, s pohybem i bez něj.
- Plynulost úvodu a otevírání slov: 95 % snímků do 19 ms, stejně jako prázdná stránka.
- Test našel a opravilo se: s omezeným pohybem se na mobilu nedalo zastavit na hodině ve třídě a na číslech; skryté listy čísel braly klávesnici; na tabletu ležel popisek přes číslici 40; ikona zvuku byly čtyři tečky a svítila i tam, kde zvuk není.
- Neověřeno: skutečný telefon v ruce (jen simulátor) a Android.
- Druhá prohlídka všech sekcí 30. 12.: na tabletu zasahovala ruka na fotce do slov „pokračuje?“ a „příběh“, batoh do „táhlo?“, na počítači karta ve hře do slov Fakt a Omyl. Opraveno a změřeno po pixelech: 136 vyříznutých postav na 11 velikostech, žádná na písmenech. Slova ve hře se už nenatahují do výšky.
