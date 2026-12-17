# Motion patterns (rozhodovací vzory)

Krátké vzory, které se opakují. Každý má zdroj.

| Vzor | Pravidlo | Zdroj |
|---|---|---|
| Gate „animovat vůbec?“ | 100+×/den → nic. Desítky×/den → skoro neznatelné. Občas → standard. Vzácně → prostor pro „delight“. | Emil `animate`, `find-animation-opportunities` |
| Pojmenuj účel | feedback / prostorová návaznost / indikace stavu / zabránit skoku / vysvětlení / radost (jen vzácné momenty) | Emil `animate` |
| Lead–support–decoration–static | Před časováním rozdělit role. Dekorace jen fade, nebo nic. | Emil `choreograph` |
| Jedna entrance na kontejner | Když vjíždí panel, jeho obsah už je uvnitř. | Emil `choreograph` |
| Nerovnoměrný stagger | Stejné zpoždění působí jako metronom. Zkracující se mezery působí organicky. | Emil `choreograph` |
| Odchod je kratší a současný | Žádný obrácený stagger při zavírání. | Emil `choreograph` |
| Životní cyklus | mount → initial → intro → settled → outro → end → unmount. Back/forward bez outra. | Animaxxing `gsap-nextjs` |
| Deadline proti prázdné stránce | Skrytý obsah se po krátkém limitu ukáže, i když JS selže. | Animaxxing |
| Jeden vlastník transformace | Dva tweeny nesmí psát stejný transform. Před outrem zastavit pointer a ambient efekty. | Animaxxing recipe contract |
| Proxy + timeline + render | Kamera nebo cokoli mimo DOM: GSAP tweenuje proxy, render loop jen čte. | Codrops Cinematic 3D |
| quickTo v loopu | Nikdy nové tweeny v rAF. `quickTo` / `quickSetter`. | Codrops Blender path, gsap-performance |
| Scrub s dojezdem | `scrub: 0.45–1` pro filmové scény. Velké hodnoty (2+) jen pro dekorativní masky. | ScrollTrigger docs, Codrops SVG mask |
| DOM je zdroj pravdy | WebGL/canvas jen kreslí přes `<img>`. Fallback = obrázek. | Animaxxing WebGL, Codrops WebGL gallery |
| Fonty před split | `document.fonts.ready` → SplitText → animace. | Animaxxing, Codrops gallery |
| SVG délka při neškálovaném tahu | V ověřeném Chromiu kombinace `pathLength=1000` a `non-scaling-stroke` poslala animovaný dash mimo mobilní křivku. Pro `stroke-dashoffset` měřit jednou na začátku `getTotalLength() × hypot(CTM.a, CTM.b)` a nepoužít současně normalizovaný pathLength. Při změně šířky efekt uklidit; změna výšky mobilního adresního řádku jej neruší. Ověřit skutečné barevné pixely, ne jen computed opacity. | P3 / 014, vlastní experiment a `qa-route-transition.mjs`, 15. 11. 2026 |
| Okno mezi pruhy na telefonu | Fotka, která projíždí za neprůhlednými pruhy, nechá u hrany pruhu tenký proužek a ten působí jako chyba vykreslení. Fotka se musí vynořit a zase zmizet podle toho, kolik z ní okno ukazuje: od 35 % do 65 % viditelnosti plynule zesílí. Když je okno nižší než 18 % výšky obrazovky, fotky radši vůbec neukazovat. | ERA40 Historie, 12. 12. 2026 |
| Průlet číslem do filmu | Když film prosvítá jen tahy číslice, kamera musí mířit do tahu, ne do díry. Díra patří ploše, takže let do ní skončí prázdnou obrazovkou. Bod se měří z pixelů, ne z `getBoundingClientRect` textu (ten obsahuje i dotažnice a mezery). | ERA40 O výročí, 12. 12. 2026 |
| Rychlejší průhlednost odhalí mezistavy | Když se zkrátí fáze průhlednosti, je najednou plně vidět i to, co se dřív ztrácelo v polovičním fadu (přijíždějící sloupec přes nehybný zdroj). Po každém zrychlení fade projít snímky po 0,08 obrazovky. | ERA40 Čísla, 12. 12. 2026 |
| Telefon: scroll vybírá, čas hraje | Na telefonu se scrubovaná scéna dá zastavit v libovolném mezistavu: počítadlo v půli otočení, prázdná barva, text přes text. Snap typu `proximity` chytí jen okolí scény (v Chromu asi 0,3 obrazovky), ne její střed. Proto `lib/motion/steps.ts`: scroll určí celou scénu a stejná funkce `draw` se k ní dopřehrává tweenem. Choreografie se nepřepisuje. Na počítači zůstává scrub. | spec 025 |
| Feed jako Reels | `scroll-snap-type: y mandatory` na `html` jen pro feed. Položky `100svh`, `scroll-snap-stop: always`. Obsah pod feedem (poznámka, patička) potřebuje vlastní body (`start` / `end`), jinak se k němu nedá dojet. | spec 025 |
| Kolečko jako krok | Jedno gesto = jeden krok. Gesto začíná po pauze nad 180 ms nebo prudkým nárůstem `deltaY` během doběhu trackpadu. Doběh po posledním kroku se 700 ms polyká. Poslouchat na `window`, protože hlavička leží přes scénu. | spec 025 |
| Skrýt, ne zprůhlednit | Slova, která scéna střídá, dostanou mimo svůj krok `visibility: hidden`. Safari na iPhonu nechávalo slova s `opacity: 0` vykreslená a prosvítala pod dalším krokem. | spec 026 |
| Jedna plocha, barvu nese obraz | Barevná změna u každé scény působila na telefonu chaoticky. Úvod má jednu plochu (sky), kontrast dávají inkoustové filmy a žlutá je jen „tady“. | spec 026 |
