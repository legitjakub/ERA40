# Spec 037 · Podstránky v barvách

**Stav:** hotovo na ostrých stránkách, 29. 12. 2026. Směr je z plánu 035 (oddíl „Podstránky ve stejném duchu“), který Jakub schválil („Syté, do webu“). O podstránky si řekl 29. 12. („až s podstránkama“) a zveřejnění povolil předem („pak hned pushuj, co budeš mít“, „pushuj, co máš hotové za stránky, vždy“). Samostatné schvalování prototypu tím odpadlo.

**Reference:** Maxima Therapy, podstránky `/our-story`, `/programs/3-to-18`, `/faq`, `/contact`. Rozbor je v `references/reference-analysis/2026-12-29-maxima-therapy.md`, oddíl „Podstránky“.

## Myšlenka

Do každé podstránky se vchází její barvou a ta v ní zůstane. Lidé jsou z fotek vystřižení a stojí před písmem přes celou šířku, takže stránka má hloubku. Na každé stránce je jedna věc, na kterou se dá sáhnout, a každá stránka je postavená jinak.

## Stránky

| Stránka | Barva | Na co sáhneš | Co zmizí |
|---|---|---|---|
| `/40-let` | tyrkysová, pak každý rok svou | **letopočet**: rozevře se jako brána a projdeš jím do dalšího roku; lidé po ťuknutí poskočí | hromádka bílých karet, šipky, „01 / 07“ |
| `/tvoje-era` | korálová, pak každá otázka svou | **odpověď**: hodíš ji do kufru a z kufru roste tvoje postava | bledě modrá, vějíř bílých karet, dvojí potvrzování |
| `/zapojte-se` | fialová, tyrkysová, oranžová podle cesty | **písmena měst**: vyplní šířku, jak je píšeš; tužka kreslí čáru pod řádkem | papírový dopis, bílá políčka |
| `/o-projektu` | oranžová | **tvrzení**: hodíš ho na stranu Fakt, nebo Model | tečkovaná čára, bílá karta, bílý list s logy |
| `/pribehy/[id]` | každý příběh svou | **věc z kufru**: přiletí s barvou a dá se odstrčit | bledě modrá, prázdná levá půlka, kruhová fotka |
| `/pribehy` | tmavá | beze změny, Jakubovi se líbí; na konci je nově název další stránky | patička s výzvou |

Každá stránka končí barvou a názvem té další přes celou šířku. Celá plocha je odkaz.

## 40 let: projdeš letopočtem

Sedm roků, sedm barev. Letopočet má dvě půlky (19 | 98), na telefonu pod sebou.

| Průběh | Co se děje |
|---|---|
| 0–0,22 | rok stojí; půlky, lidé a text se podle kurzoru posouvají každý jinak |
| 0,22–0,45 | text zmizí, půlky letopočtu se rozjedou do stran, mezi nimi se zdola otevře cesta (první vrstva napřed, druhá v barvě dalšího roku) |
| 0,3–0,75 | lidé rostou a odcházejí kolem tebe; další letopočet přijíždí z dálky z 0,5 na 1 |
| 0,6–1 | další lidé vyskočí zdola, pak vyjede text |

Každý rok má jinou kompozici: 1987 celá dobová fotka v pravém rohu, 1998 Karlův most přes celou šířku a pod ním řeka s textem, 2004 samolepka CZ, 2007 dvě dílny z obou stran, 2014 celá fotka ze Svalbardu na výšku, 2021 trojice zprava, 2027 oslava uprostřed.

**Dobová fotka zůstává celá, ilustrační je vystřižená.** Je to vidět na první pohled a drží to licence: fotky z Pexels se upravovat smějí, u snímku z Bundesarchivu (CC BY-SA) by úprava měnila licenci výsledku.

## Výjimky z DESIGN.md

1. **Spec 028 „Systém listů“ přestane platit i na podstránkách.** Zůstává jen na `/credits`, `/placeholders` a `/ochrana-osobnich-udaju`, kde se čte dlouhý text.
2. **Výřezy lidí z fotek** na barevné ploše, bez stínu, obrysu a rámečku. Jen ilustrační fotky, dětí se to netýká.
3. **Víc pohybů v jedné scéně:** půlky letopočtu, lidé a text jedou každý jinak rychle.
4. **`clip-path` počítaný při scrollu** u cesty mezi roky, stejně jako ve specu 036.
5. **Barva mimo stránku:** rok, otázka a příběh mění podklad celé obrazovky.

Žádné WebGL, žádná nová závislost. Výřezy vznikly lokálně nástrojem macOS, nic se nikam neposílalo.

## Omezený pohyb, klávesnice, telefon

- Omezený pohyb: scény stojí pod sebou, všechno je vidět hned, nic neletí.
- Letopočty, odpovědi, strany hry i pole jdou ovládat klávesnicí. Házení je navíc, stačí klepnout.
- Telefon má vlastní kompozici: letopočet ve dvou řádcích, lidé stojí za barevným pruhem s textem. Scroll je nativní.
- Údaje z formuláře se dál neposílají nikam jinam než dosud a zůstává jejich kontrola.

## Detail příběhu

1. Film přes celou obrazovku zůstává, jen se už nezavírá do okna.
2. Citát ve třech řádcích přes celou šířku (na telefonu v pěti). Řádky přijedou na hromádce a rozestoupí se. Pod nimi leží věc z kufru: dá se odstrčit a po ťuknutí se otočí.
3. Text ve dvou sloupcích a věta, že jde o modelovou postavu.
4. Trasa: severnější město nahoře, druhé dole, mezi nimi mapa a čára cesty. Čára má bílý okraj, aby byla vidět i přes modré Česko.
5. „Co pokračuje dál“ na fotce příběhu, pak film dalšího příběhu.

## Písmo a nízké obrazovky

Velké nadpisy mají strop `--most` stejně jako na úvodu: na nízkém okně se zmenší, aby se pod ně vešel text a tlačítko. Platí pro kvíz, formulář, citát, první scénu 40 let i konec každé stránky.

## Soubory

- `components/next/NextPage`: konec každé stránky.
- `components/years/YearGates`, `components/quiz/PackQuiz`, `components/join/JoinRoad`.
- `components/pages/{FortyRoad,FactThrow,WhoBands}`, `components/story/{StoryWords,StoryWay,StoryOnward}`.
- `content/story-grounds.ts`, `lib/lines.ts`, `lib/motion/road.ts`, `public/media/cut/*`.
- Mapa příběhu `public/media/europe-land-home.svg` má větší výřez, aby pevnina na širokém okně nekončila rovnou hranou.
- Zmizely komponenty, které tím ztratily použití: hromádka let, papírová postava, dopis, brána 40, kruhová fotka u příběhu a stará mapa trasy.

Ověření 29. 12. 2026: `qa-site.mjs` 861/861, `qa-living-route.mjs` 45/45, `qa-route-transition.mjs` bez chyby. Plynulost jen v porovnání s prázdnou stránkou na tomto počítači. Skutečný telefon a čtečka obrazovky ověřené nejsou.

Výřezy: `prototypes/037-podstranky/cut.swift` a `cut.py`. Zdrojem jsou fotky z `media/placeholders`, které už stránka zdrojů uvádí.
