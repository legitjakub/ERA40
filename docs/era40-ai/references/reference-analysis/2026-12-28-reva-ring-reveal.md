# Reference: Reva Prasetya · Headstart Australia · „Before and after ring reveal“

- **Odkaz:** https://revaprasetya.com/works/headstart-au/, sekce „02 Before and after“.
- **Awwwards element:** https://www.awwwards.com/inspiration/before-and-after-ring-reveal-reva-prasetya (6. 11. 2026). Štítky: before after, mask reveal, scroll.
- **Prohlédnuto:** 28. 12. 2026 v Chrome na 1440 × 900 a v Playwrightu na 1440 × 900 a 390 × 844. Jen čtení, žádný formulář.
- **Snímky:** `references/screenshots/reva-ring-reveal/` (d-32, d-45, d-78, m-32, m-45, m-78 a `sheet.jpg`).
- **Kapitola ERA40:** úvod, Kruh (spec 032). Reference je ze stejného typu scény: jeden „před“ a jeden „po“ v kruhu.

## Ověřeno (měřeno v prohlížeči)

**Stavba.**
- Sekce `.case-shift` je na počítači vysoká 2 340 až 2 475 px. Uvnitř je `position: sticky` scéna na výšku okna.
- Scrub tak trvá zhruba 1,6 až 1,7 výšky okna. Pin ScrollTriggeru ani globální `gsap` na stránce nejsou. Je tam Lenis (třída `lenis` na `<html>`).
- Scéna má dvě vrstvy stejné velikosti (1 056 × 660 na 1440 px):
  - „před“ je obrázek,
  - „po“ je video.
- Vrstva „po“ má `mask-image: radial-gradient(circle, #000 r−36px, transparent r)`. Poloměr nese proměnná `--r` na scéně.

**Křivka poloměru** (progress sekce → `--r`, 1634 px okno):

| progress | 0–0,15 | 0,20 | 0,25 | 0,30 | 0,35 | 0,40 | 0,45 | 0,50 | 0,55 | 0,60 | 0,65 | 0,70 | ≥ 0,75 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `--r` (px) | 0 | 1 | 11 | 38 | 91 | 177 | 306 | 459 | 570 | 642 | 683 | 702 | 708 |

- Prvních zhruba 18 % stojí, pak jde ease-in-out (pomalý start, rychlý střed, dlouhé dojetí) a od 75 % zase stojí.
- Konečný poloměr je polovina úhlopříčky obrazovky plus 36 px okraje.
- Poloměr přímo kopíruje scroll. Při stojícím scrollu se nemění (vzorky po 80 ms ukázaly stejnou hodnotu).

**Měkký okraj.** Přechod z plné vrstvy do průhledna je 36 px široký. Okraj tak vypadá jako sklo nebo čočka, ne jako ostrý výřez (snímek `d-45`).

**Ozvěny.**
- Tři soustředné kruhy kolem obrazovky (198, 396 a 594 px). Jejich průhlednost je zvon podle průběhu otevírání, `--echo`:
  - 0 na 20 %,
  - 0,71 na 40 %,
  - 0,98 na 45 %,
  - 0,57 na 55 %,
  - 0 na 75 %.
- Vnitřní kruh má plnou hodnotu, druhý 2/3 a třetí 1/3.

**Stopa průběhu.** Pod obrazovkou je řádek „BEFORE ——— AFTER“. Aktivní popisek se přepne zhruba v polovině, na 48 %, a linka se vyplňuje.

**Konec.** Po plném otevření („After“, 75 %) se od středu rozejdou dvě vlny (`case-shift__wave`). Rostou s časem (1 302 → 3 061 px) a mizí. Jsou to jediné části řízené časem, ne scrollem.

**Kurzor.** Kruh na kurzor nereaguje: střed `case-shift__ring` zůstal na x = 696 px při kurzoru na 300 i 1100.

**Mobil 390 × 844.** Stejná choreografie, jen zmenšená:
- obrazovka 358 × 223,
- konečný poloměr 247 px,
- křivka a klidová místa beze změny,
- scroll nativní, scéna sticky.

## Předpoklad

- Křivka odpovídá zhruba `power2.inOut` nebo `sine.inOut` na úseku 0,18–0,75 (odhad z tabulky).
- Vlny na konci nejspíš spouští překročení prahu, ne scrub. Usuzuji to z toho, že rostou i při stojícím scrollu.

## Co si ERA40 bere (princip)

1. **Klid, otevření, klid.** Kruh nezačne hned a na konci chvíli stojí. Divák má čas vidět „předtím“ a pak „teď“.
2. **Ease-in-out poloměru** místo lineárního růstu. Otevírání nabírá rychlost uprostřed, ne na začátku.
3. **Měkký okraj masky** místo ostrého `clip-path`. Kruh vypadá jako čočka a lépe sedí ke Kruhu z manuálu Erasmus+.
4. **Ozvěny jako zvon.** Tři slabé kruhy, které se objeví jen při otevírání a pak zmizí. Dávají hloubku bez trvalé dekorace.
5. **Stopa průběhu pod scénou.** U nás to bude Trasa podle gramatiky 032 a creative-language: plná linka je minulost, žlutý bod přítomnost. Popisky jsou kroky příběhu: Předtím · Týden v Tampere · Teď.

## Co nebereme

- Layout „okno prohlížeče s webem“, video ve vrstvě „po“, modro-bílý vzhled studia, písmo ani texty.
- Vlny na konci, protože jsou řízené časem. Na konci kroku „teď“ by soupeřily s kartou a odkazem „Celý příběh“. Případně jen jako jedno zpětné potvrzení, o kterém rozhodne Jakub.
- Kód. Nic se nekopíruje, vše se staví v `BeforeAfter.tsx`.

## Co reference nepokrývá

Pohyb kruhu kurzorem a prstem. ERA40 ho už má (čočka přes `quickTo`, 0,6 s `expo.out`). Na telefonu ale tah prstem soupeří s nativním scrollem a prohlížeč pohyb ukončí `pointercancel`. Návrh pro ERA40:
- `touch-action: pan-y` na scéně, takže svislý tah dál scrolluje a vodorovný tah posouvá čočku,
- po puštění se čočka vrátí na místo.

Je to vlastní řešení, ne převzaté. Musí se ověřit na skutečném telefonu.
