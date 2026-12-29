# Spec 036 · Cesta se otevírá

**Stav:** Jakub si o změnu řekl 29. 12. 2026 („přechodama se mi líbí třeba tento web, zkus to tvoje řešení nějak přiblížit tomuhle, ty prvky vymyslet“). Zveřejněno na `main` 29. 12. 2026 spolu se specem 035 (`739ac71`, Jakubovo „Ano, pushni“). Úprava pro pomalou síť (oddíl „Pomalá síť“) je zatím jen na větvi `creative/032-kruh-linka-sektory` a na `main` čeká na samostatný souhlas.

**Reference:** Maxima Therapy, rozbor `references/reference-analysis/2026-12-29-maxima-therapy.md`.

## Myšlenka

Mezi kapitolami vyběhne Trasa k obzoru a cesta za ní se rozevře v barvě kapitoly, která přichází. Přes předěl letí jedna věc, kterou si člověk na cestu bere nebo z ní veze. Stejné gesto spojuje i stránky mezi sebou.

## Předěly na úvodu

| Předěl | Co se stane | Věc |
|---|---|---|
| Kufr → Kruh | fotka přijíždí šikmo (17 % výšky) a srovná se, když vyplní obrazovku | papírová vlaštovka přeletí obloukem |
| Kruh → Roky | korálová, za ní tyrkysová cesta, žlutá Trasa uprostřed | glóbus |
| Roky → Příběhy | osm oken vyroste jako panorama města, každé jinou rychlostí | žádná |
| Příběhy → Čísla | fialová, za ní oranžová cesta | batoh |
| mezi čísly | horní list odletí nahoru a pootočí se o 17°, střídavě doleva a doprava; další leží pod ním | žádná |
| Čísla → Obory | pět pruhů se střídavě zasune z obou stran | žádná |
| graf → Tvoje cesta | korálová, za ní fialová cesta | tužka, která kreslí Trasu |
| Tvoje cesta → patička | nic se nezakrývá | kufr na kolečkách jede po nápisu „Erasmus+ navždy“ |

Kurzor věci odstrčí. Přechod nepřidává ani pixel scrollu, nic nepřipíná a na scroll nečeká: poloha se počítá přímo z místa předělu. První 2 % cesty nic nekreslí, takže scéna, která stojí, neukazuje nic z té další.

## Mezi stránkami (`RouteTransition`, 1 s jako dosud)

| Čas | Co se děje |
|---|---|
| 0–0,31 s | cesta se rozevře zdola: žlutá vrstva napřed (na žlutou úvodní stránku korálová), pak barva stránky |
| 0,08–0,40 s | přiletí věc stránky a vyjede její název |
| 0,40–0,56 s | klid, název jde přečíst; **pod zavřenou cestou se vymění stránka** |
| 0,56–1 s | plachta se uprostřed rozpůlí a obě půlky se vykývnou do stran; věc odletí nahoru |

Barvy a věci: úvod žlutá a kufr, Příběhy tmavá a vlaštovka, 40 let tyrkysová a glóbus, Jaký jsi Erasmák korálová a batoh, Sdílet příběh fialová a tužka, O výročí oranžová a glóbus. Mezi příběhy zůstává předání filmu. Po kliknutí na odkaz se nová stránka hned načítá, ale ukáže se až pod zavřenou cestou. Dřív probleskla asi 0,1 s předtím, než ji cesta zakryla, a skládání úvodu trhalo začátek přechodu. Když se stránka skládá déle než 0,16 s, cesta na ni počká (viz „Pomalá síť“). Zpět a vpřed v prohlížeči mění stránku okamžitě, protože prohlížeč zároveň vrací posun stránky.

### Pomalá síť

- Cesta zůstane zavřená, dokud nová stránka nedorazí, nejdéle 4 s. Název stojí a věc se pohupuje o 7° na obě strany (1,6 s na jeden kyv tam a zpět), takže je vidět, že se něco děje.
- Po tu dobu vrstva zachytí klepnutí, aby prst netrefil starou stránku pod ní. Posouvat stránku jde dál.
- Když stránka nedorazí ani za 4 s, cesta se otevře zpátky na starou. Opožděná stránka se pak prolne, neskočí.
- Hlavní stránky se načtou dopředu 0,6 s po načtení té první (`ahead` v `SiteNav.tsx`, na telefonu asi 100 kB). Při zapnutém šetření dat v prohlížeči ne.

## Výjimky z DESIGN.md

1. **Pohyb navíc na předělu.** Scéna má svůj pohyb a předěl k němu přidává druhý.
2. **`clip-path` počítaný při scrollu** u tří cest a jedné fotky. Žádné WebGL ani nová závislost.
3. **Šikmé hrany a pootočené listy.** Dosud platilo „žádné nakloněné fotky“ (spec 020). Nakloněné jsou jen během přechodu, v klidu stojí všechno rovně.
4. **Výměna stránky počká 0,4 s na zavřenou cestu** a na pomalé síti cesta čeká na stránku, nejdéle 4 s. Spec 014 čekání zakazoval. `preventDefault` ani vlastní router se dál nepoužívá, výměnu podrží React (`Gate` v `RouteTransition.tsx`).
5. **Barva hlavičky je samostatná vrstva**, aby cesta mohla jet přes barvu a pod slovy.

## Omezený pohyb, klávesnice, telefon

- Omezený pohyb: žádná cesta ani věc, listy a pruhy leží pod sebou, mezi stránkami jen krátké prolnutí.
- Vrstva přechodu je `aria-hidden` a nebere kliknutí, kromě čekání na pomalou stránku.
- Telefon má stejnou choreografii. Cesta je užší a vyšší, protože se počítá z rozměrů obrazovky.

## Soubory

`components/passage/*` (nové), `lib/motion/arrive.ts` (nové), `components/transitions/RouteTransition.*`, `app/page.tsx`, `components/circle/BeforeAfter.*`, `components/archive/StoryWindows.*`, `components/numbers/Numbers.*`, `components/numbers/Sectors.*`, `components/layout/SiteNav.*`.
