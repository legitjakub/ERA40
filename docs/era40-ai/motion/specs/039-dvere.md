# Spec 039 · Čtyři dveře (dopad na školy a organizace)

**Stav:** VYŘAZENO, 29. 12. 2026 večer (Jakub: „ta sekce s těma dveřma a ta tematika je zbytečná … vrátil zpět jak to bylo předtím“). Na `main` ani na živý web nikdy nešlo. Kód a filmy jsou jen v místní záloze `refs/zaloha/dvere-039`. Téma dveří znovu nenavrhovat.

**Zadání (Jakub, 29. 12. 2026):** „Navrhni ji“, tedy část o dopadu na školy a organizace.

**Věta:** Jeden projekt nezůstane v jedné třídě. Projdeš čtyřmi dveřmi a za každými je místo, kam se Erasmus+ dostal.

**Účel pohybu:** odhaluje. **Reference:** `references/reference-analysis/2026-12-29-velux-dum.md` (jde se dovnitř a dál, v každé místnosti jedna věc).

## Obsah (jen skutečné projekty)

| Dveře | Co je za nimi | Ověřeno |
|---|---|---|
| **Třída** | Osmáci a deváťáci z Kutné Hory se s vrstevníky z Francie a Itálie učili poznat falešnou zprávu. | článek DZS o cenách EITA, 23. 10. 2026 |
| **Tělocvik** | Pak se přidala celá škola. I v tělocviku se řešily výmysly, třeba o doplňcích stravy pro sportovce. | web ZŠ T. G. Masaryka, den 17. 10. 2024 |
| **Školka** | Malá technika připravila programování pro předškoláky a školení pro jejich učitele. | článek DZS, web Malé techniky |
| **Vězení** | RUBIKON Centrum učí lidi ve vězení digitální dovednosti, které budou venku potřebovat. | článek DZS, web RUBIKON Centra |
| **Tvoje škola** | Zavřené žluté dveře. Otevře je návštěvník a vedou na `/zapojte-se#pribeh`. | – |

- Všechny tři projekty dostaly v roce 2026 Evropskou cenu za inovativní výuku (EITA).
- U posledních dveří údaj „74 %“: odborné školy označily za nejvýznamnější dopad na výuku to, že se zkušenosti z cest předají ostatním učitelům. Šetření DZS, podzim 2023, 188 škol, projekty 2014–2020. **Před stavbou ověřit přímo v grafu, co přesně procento měří, a podle toho napsat větu.** Bez ověření se nepoužije.
- Zdroje jsou jen v kódu, na webu se neukazují (rozhodnutí Jakuba z 29. 12.).
- Jana před tím je modelový příběh. První dveře proto řeknou „Tohle se opravdu stalo.“

## Místo na homepage

Film → kufr → příběhy → Jana → **čtyři dveře** → mapa → čísla → tvoje cesta. Jana končí větou „Ven chodí i další třídy.“, dveře na ni navazují.

Aby homepage nenarostla, z čísel odejde list s rozpočtem (téměř 103 mil. €). Zůstanou tři listy. Odhad: dveře asi 4,5 obrazovky, čísla o jednu kratší. Změří se na hotové scéně.

## Obrazovka

- **Počítač:** vlevo stěna v syté barvě a na ní věta. Vpravo dveře od podlahy ke stropu v jiné barvě a na nich přes celou šířku jedno obří slovo. Slovo je součást dveří a odjede s nimi, takže nikdy neleží na fotce.
- **Telefon:** obrazovka má sama tvar dveří. Nahoře stěna s větou, pod ní dveře přes celou šířku.
- Každé dveře mají jinou barvu stěny i křídla. Žádné kreslené domečky, stíny, tečky ani linky.

## Choreografie (na jedny dveře, podíl scrollu)

| Prvek | Role | Kdy | Pohyb |
|---|---|---|---|
| Křídlo dveří | hlavní | 0,15–0,50 | otočení kolem levého pantu 0 → 100°, `power2.inOut` |
| Fotka za nimi | podpora | 0,15–0,55 | měřítko 1,14 → 1 |
| Věta na stěně | podpora | 0,40–0,55 | řádky vyjedou zpod hrany |
| Klid | – | 0,55–0,72 | zastávka, nic se nehýbe |
| Krok dovnitř | předání | 0,72–1 | stěna s větou odjede do strany, fotka vyplní obrazovku, zprava přijede další stěna |

## Na sáhnutí

- Myš u dveří je pootevře asi na 14° a křídlo jde za ní. Je vidět proužek fotky.
- Dveře jdou otevřít tahem nebo ťuknutím. Když je člověk pustí před třetinou, přivřou se.
- Scroll je otevře i sám, nikdo se nezasekne.

## Stavy

| | |
|---|---|
| Zpátky | Stejnou cestou zpět, dveře se zavřou. |
| Telefon | Stejná scéna, tah prstem do strany, svislý scroll zůstává nativní. |
| Omezený pohyb | Dveře otevřené, fotky a věty pod sebou. |
| Klávesnice | Dveře jsou tlačítka „Otevřít: Třída“, věta se přečte. |

## Technika

Jen CSS 3D transformace a stávající GSAP (`useScene`, `ScrollTrigger`, `arrive`, `Fit`, `data-snap`, `data-head`). Žádné WebGL, žádná nová závislost, žádný zvuk.

Výjimky z DESIGN.md ke schválení: 3D křídlo a dva současné pohyby (křídlo a fotka).

## Co je k tomu potřeba

1. **Fotky.** V projektu chybí tělocvična, školka a vězení. Na stavbu tři volně použitelné fotky, stažení musí schválit Jakub. Nebudou se vydávat za snímky z těch škol.
2. **Před oficiálním spuštěním** dát vědět zmíněné škole a organizacím, ideálně od nich získat vlastní fotky.

## Dotčené soubory

Nové: `components/doors/Doors.tsx`, `Doors.module.css`, `content/doors.ts`. Úpravy: `app/page.tsx`, `numbers/Numbers.tsx`, `content/stats.ts`, `scripts/qa-site.mjs`, `docs/DESIGN.md`.

## Co se při stavbě změnilo

1. **Věta spojuje stěnu a dveře.** Stěna větu začne a slovo na křídle ji dokončí: „Pak se přidal i“ + **Tělocvik**. Po otevření větu vystřídá to, co se za dveřmi stalo.
2. **Školka:** „Malá technika učí předškoláky základy programování. Na koberci a bez monitoru.“ Podle veřejného příspěvku organizace o ceně.
3. **74 % se nepoužilo.** Nepodařilo se ověřit, co přesně procento měří.
4. **List s rozpočtem v číslech na homepage nebyl.** Zkrátilo se jinak: list „přijelo k nám“ se připojil jednou větou k listu „lidí už vyjelo“. Listy jsou tři.
5. **Poslední dveře** scroll neotevře, čekají na návštěvníka. Tlačítko pod nimi je „Otevři dveře“ a po otevření „Napiš nám svůj příběh“.
6. **Čísla choreografie** (podíl scrollu na jedny dveře): otevření 0,05–0,40, klid 0,50, průchod 0,60–0,88, další stěna 0,78–1. Křídlo se otočí o 104,7°, v tom úhlu je z místa kamery vidět přesně z hrany. V klidu ho pohybuje průvan (asi 6°), u myši 14–21°.
7. **Průchod:** stěna neodjíždí do strany, ale roste kolem dveří, takže se jimi opravdu projde. Slova přitom zmizí dřív, než by zajela pod lištu.
8. **Předěl:** před dveřmi letí klíč (`Passage`, kresba `key`).

## Fotky k výměně (Pexels, volná licence, stažení čeká na Jakubův souhlas)

| Dveře | Fotka | Autor |
|---|---|---|
| Třída | [5212695](https://www.pexels.com/photo/a-two-girls-using-laptop-with-classmates-5212695/), školáci a učitel u notebooků | Max Fischer |
| Tělocvik | [7207355](https://www.pexels.com/photo/children-having-fun-playing-inside-the-sports-hall-7207355/), děti v tělocvičně se žebřinami | cottonbro studio |
| Školka | 8612970, dva kluci staví z kostek na koberci | Yan Krukau |
| Vězení | [38253321](https://www.pexels.com/photo/sunlight-through-prison-cell-window-bars-38253321/), světlo za zamřížovaným oknem | Magda Ehlers |

Nejsou to snímky z těch škol a nesmějí se tak popsat.
