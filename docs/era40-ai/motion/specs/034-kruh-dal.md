# Spec 034 · Čtvrtá zastávka: Dál

**Stav:** schváleno 28. 12. 2026 („Ano, do webu“) a zapojeno na větvi `creative/032-kruh-linka-sektory`. Na `main` zatím není, push potřebuje Jakubův souhlas.

**Prototyp:** `docs/era40-ai/prototypes/034-kruh-dal/index.html`. Vychází z prototypu 033, který je na webu.

**Reference:** rytmus je stejný jako ve spec 033 (Reva Prasetya, before/after ring reveal, rozbor `references/reference-analysis/2026-12-28-reva-ring-reveal.md`). Nový druh pohybu nepřibývá, jen třetí otevření, takže novou referenci nehledám.

## Proč

Příběh na webu zatím končí u člověka, který vyjel: „Učí venku. Každý pátek.“ Projekt ale klade důraz na předání zkušenosti dalším lidem, včetně těch, kdo nikam nevyjeli. Proto má mít každý příběh čtyři kroky:

1. **Předtím:** jak to vypadalo před výjezdem.
2. **Zkušenost:** co se stalo venku, zlom.
3. **Po návratu:** co člověk změnil.
4. **Dál:** co se díky tomu dostalo k dalším lidem, do školy, firmy nebo komunity.

Čtvrtý krok na webu chybí. Popis dopadu v `story-impact.ts` je u většiny příběhů osobní, například „Získala odvahu…“.

## Co se mění

### 1. Kruh na úvodu (`components/circle/BeforeAfter`)

| | 033 (teď na webu) | 034 (prototyp) |
|---|---|---|
| Kroky | Předtím · Týden v Tampere · Teď | Předtím · Týden v Tampere · **Po návratu** · **Dál** |
| Otevření kruhu | dvě | tři, každé má rytmus klid, objevení, otevření `power2.inOut`, klid |
| Délka scény | 330svh | **440svh**, aby jedno otevření trvalo zhruba stejný kus scrollu jako dnes (asi 65svh) |
| Časy (podíl scrollu scény) | otevření 18–44 % a 64–88 % | objevení 2–8 %, 38–43 % a 70–75 %; otevření 12–31 %, 46–64 % a 78–94 % |
| Popisky | přepínají v polovině otevření | stejně: při 21,5 %, 55 % a 86 % |
| Trasa | 3 zastávky na 0, 50 a 100 % | 4 zastávky na 0, 30, 60 a 88 %. Za poslední pokračuje **tečkovaně až k okraji**, protože předávání nekončí. Gramatika Trasy se nemění: plná linka je minulost, žlutý bod přítomnost, tečkovaná to, co přijde |
| Tablety na výšku (768–1023 px) | Trasa vedle karty | Trasa nahoře pod hlavičkou jako na telefonu, čtyři názvy se vedle karty nevejdou (doplněno při QA) |
| Nejužší telefony (pod 360 px) | – | na Trase svítí jen název aktuální zastávky, čtyři názvy se vedle sebe nevejdou |
| Bez pohybu | fotka s kruhem, tři kroky na kartě přes fotku | fotka s kruhem nahoře, **čtyři kroky pod ní** (přes fotku se nevejdou) |
| Ozvěny, měkký okraj, čočka, tah prstem | podle 033 | beze změny |

Texty modelového příběhu Jany (jsou fiktivní a karta to říká):

| Krok | Nadpis | Poznámka |
|---|---|---|
| Předtím | Tábor. Hodina ve třídě. | Jana učí na základní škole. |
| Týden v Tampere | „Proč děti u nás tolik sedí?“ | Job shadowing ve finské škole, 2023. |
| Po návratu | Učí venku. Každý pátek. | Začala jednou třídou a jednou hodinou. |
| Dál | Ven teď chodí i další třídy. | Hodiny venku plánuje s kolegy. Modelový příběh, fotografie jsou ilustrační. |

Fotka ke kroku Dál: `media/placeholders/ph-team-table.jpg` (kolegové plánují nad papíry), ilustrační.

### 2. Každý příběh má krok Dál (`content/story-impact.ts`, `components/archive/StoryImpact`)

Typ `Impact` dostane pole `onward`: jednu větu o tom, co se díky zkušenosti dostalo k dalším lidem. Na konci detailu příběhu, v bloku „Co pokračuje dál“, bude pod dosavadním shrnutím řádek **Dál:** s touto větou.

Návrh vět pro osm modelových příběhů. Jsou fiktivní jako příběhy samy a vycházejí z textu, který na webu už je:

| Příběh | Dál |
|---|---|
| valencie | Prvákům v ateliéru teď pomáhá připravit první kritiku. |
| lipsko | Nové kolegy v kanceláři teď zaučuje sám. |
| praha-in | Novým zahraničním studentům pomáhá s prvním týdnem v Praze. |
| porto-sos | Spolužákům před první praxí ukazuje, jak se domluvit nákresem. |
| ucitelka | Ven teď chodí i další třídy z její školy. |
| vymena | Než někdo z nich pošle zprávu kamarádům, ověří si zdroj. |
| kariera | Svůj postup při nedorozumění předává kolegům v mezinárodním týmu. |
| pratelstvi | Z přátelství dvou studentek se stalo přátelství dvou rodin. |

Dvě úpravy textu při zapojení: věta u `vymena` měla třikrát „dál“ vedle sebe, a shrnutí u `praha-in` říkalo totéž co nový řádek Dál. Shrnutí teď zní „Z pobytu se postupně stalo rozhodnutí pokračovat ve studiu.“ a vychází z textu příběhu.

U skutečného příběhu musí krok Dál vzejít z rozhovoru a nikdy se nepřebírá z modelového příběhu se stejným ID. Pojistka v `storyImpact()` už existuje a zůstane.

## Výjimky z DESIGN.md (schváleno 28. 12. 2026)

1. **Délka scény Kruh 440svh** místo 330svh. Pořád jde o CSS sticky s nativním scrollem, bez GSAP pinu.
2. **Třetí otevření kruhu** ve stejné scéně.

Žádná nová závislost, žádné WebGL, žádný nový druh pohybu.

## Ověřeno v prototypu (28. 12. 2026, Playwright, Chrome)

- **1440 × 900 a 390 × 844**, průchod scrollem v 11 bodech:
  - vždy svítí jeden popisek a karta je celá na obrazovce,
  - Trasa se nepřekrývá s kartou a žlutý bod stojí na 0, 30, 60 a 88 %,
  - ozvěny jsou vidět jen během otevírání.
- **360 × 740 a 320 × 640:** popisky Trasy se nepřekrývají a nevyjíždějí z obrazovky.
- **Bez pohybu** na počítači i telefonu: všechny čtyři kroky pod fotkou, karta pod hlavičkou.
- Konzole bez chyb.

## Neověřeno

- Tah prstem na skutečném telefonu, stejně jako u 033.
- Jestli 440svh nepůsobí na telefonu zdlouhavě. To musí posoudit Jakub na svém telefonu.

## Soubory po schválení

- `web/src/components/circle/BeforeAfter.tsx` a `.module.css`: čtyři kroky, tři otevření, Trasa s pokračováním, verze bez pohybu,
- `web/src/content/story-impact.ts`: pole `onward` a osm vět,
- `web/src/components/archive/StoryImpact.tsx` a `.module.css`: řádek Dál,
- `web/scripts/qa-site.mjs`: kontroly Kruhu na čtyři kroky a řádek Dál v detailu příběhu,
- DESIGN.md (odstavec 033) a decision log.
