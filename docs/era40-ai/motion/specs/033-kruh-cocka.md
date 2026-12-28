# Spec 033 · Kruh jako čočka (zpřesnění Kruhu ze spec 032)

**Stav:** schváleno 28. 12. 2026 („Ano, do webu“) a zapojeno do `BeforeAfter` na větvi `creative/032-kruh-linka-sektory`. Na `main` zatím není, push potřebuje Jakubův souhlas.

**Prototyp:** `docs/era40-ai/prototypes/033-kruh-cocka/index.html`. Srovnání s referencí jsou ve stejné složce (`033-desktop-ref-vs-proto.jpg`, `033-phone-ref-vs-proto.jpg`).

**Reference:** Reva Prasetya, Headstart AU, „Before and after ring reveal“ (Awwwards element, 11/2026). Rozbor je v `references/reference-analysis/2026-12-28-reva-ring-reveal.md`.

## Koncept v jedné větě

Kruh na úvodu se otevírá jako čočka: chvíli stojí, rozjede se, dojede a zase stojí. Divák ho má v ruce a pod scénou vidí na Trase, kde v příběhu je.

## Co se proti spec 032 mění

| | 032 (teď na webu) | 033 (prototyp) | Odkud |
|---|---|---|---|
| Křivka otevření | otevírání bez klidových míst (14–46 % a 62–90 %) | klid, `power2.inOut`, klid. Otevření 18–44 % a 64–88 %, klid 44–54 % a 88–100 % | reference: 0–18 % klid, 18–75 % otevření, pak klid |
| Okraj | ostrý `clip-path: circle()` | `mask-image: radial-gradient`, měkký okraj 36 px (na telefonu 14 px) | reference: 36 px |
| Bílý obrys | mizí podle velikosti | stejné, sedí uprostřed měkkého okraje | 032 |
| Ozvěny | nejsou | tři slabé obrysy (1 px) za kruhem, odstup 46 px (22 px na telefonu). Průhlednost je zvon po dobu otevírání, nejvýš 0,42 / 0,28 / 0,14 | reference: tři ozvěny, zvon, váhy 1 · 2/3 · 1/3 |
| Popisky | přepínají při 20 % a 58 % | přepínají v polovině otevírání (31 % a 76 %) | reference: přepnutí v půlce |
| Průběh | není | **Trasa** pod scénou: Předtím · Týden v Tampere · Teď. Plná linka je minulost, žlutý bod přítomnost, tečkovaná budoucnost. Na počítači je vpravo od karty, na telefonu nahoře pod hlavičkou | princip „before ——— after“ z reference, gramatika Trasy z creative-language |
| Čitelnost | – | tmavý přechod u spodního okraje (na telefonu i nahoře), aby Trasa byla čitelná i na světlé fotce | QA prototypu |
| Pohyb myší | čočka jde za kurzorem (`quickTo` 0,6 s `expo.out`) | stejné | 032 (vlastní, reference to nemá) |
| Pohyb prstem | prohlížeč tah ukončí `pointercancel` | `touch-action: pan-y`: svislý tah scrolluje, vodorovný posouvá čočku. Po puštění se vrátí | vlastní řešení ERA40 |

## Stavy

- **INITIAL:** fotka „předtím“, karta „Předtím“, Trasa se žlutým bodem na první zastávce.
- **INTRO (3–11 %):** objeví se malý kruh (moment z manuálu) s bílým obrysem.
- **OPEN 1 (18–44 %):** kruh se otevře přes celou obrazovku, projdou ozvěny a žlutý bod dojede na „Týden v Tampere“.
- **HOLD (44–54 %):** celá fotka z Tampere.
- **OPEN 2 (54–88 %):** nový malý kruh, pak otevření „Teď“ a bod dojede na konec.
- **HOLD (88–100 %):** „Teď“ celé, odkaz „Celý příběh“.
- **REVERSE:** stejná cesta zpět, všechno je řízené scrollem.
- **MOBILE:** stejná choreografie, kruh uprostřed, Trasa nahoře, karta dole. Scroll zůstává nativní.
- **REDUCED:** statická fotka s kruhem a karta se všemi třemi kroky pod sebou. Bez ozvěn a bez Trasy.

## Výjimky z DESIGN.md (schváleno 28. 12. 2026)

1. **Víc pohybu v jedné sekci.** Ve scéně se kromě kruhu hýbou ozvěny (doprovod jen při otevírání) a bod na Trase (průběh).
2. **`mask-image` místo `clip-path`** pro měkký okraj. Měří se výkon, viz níže.
3. **Tmavý přechod přes fotku** u okraje scény.

Žádná nová závislost, žádné WebGL. Délka scény zůstává 330svh.

## Ověřeno v prototypu (28. 12. 2026, Playwright, Chrome)

- 1440 × 900 a 390 × 844, průchod scrollem v devíti bodech:
  - karta je vždy celá na obrazovce,
  - Trasa ani nápověda se s kartou nepřekrývají,
  - na stránce svítí vždy jen jeden popisek.
- Čočka se posune myší, na telefonu syntetickým vodorovným tahem (snímky `d-lens` a `m-drag`).
- Omezený pohyb na obou šířkách: tři kroky pod sebou, bez chyb.
- Konzole: jediná chyba je 404 na favicon prototypu.

## Neověřeno

- **Tah skutečným prstem na telefonu** (`pan-y` a vodorovný tah). Musí to zkusit Jakub na svém telefonu.
- **Výkon masky s měkkým okrajem** na slabším telefonu (`mask-image` se přepočítává každý snímek). Před integrací změřit FPS. Když klesne pod 55, použít na telefonu `clip-path` s bílým obrysem.

## Soubory po schválení

- `web/src/components/circle/BeforeAfter.tsx` a `BeforeAfter.module.css`,
- QA kroky Kruhu v `web/scripts/qa-site.mjs`: časy kroků, Trasa a čitelnost,
- DESIGN.md (odstavec spec 032) a decision log.
