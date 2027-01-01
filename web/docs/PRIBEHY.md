# Jak přidat nebo vyměnit příběh

**Každý příběh je o jednom člověku, který vyjel, a o tom, co to změnilo.** Nejlíp funguje toto pořadí vět:

1. Kdo to je a proč se vydal(a) na cestu.
2. Co se tam dělo. Jeden konkrétní zážitek je víc než výčet.
3. Co to změnilo. Hodí se vlastní slova člověka jako citát (`by`).
4. Komu to pomohlo dál: dětem ve třídě, kolegům, obci, dalším lidem.

Od člověka je potřeba: krátké představení, jeden portrét nebo krátké video na úvodní obrazovku, jedna až dvě fotky z cesty, dvě až pět vět s klíčovým slovem a souhlas.

Jeden příběh je jeden soubor v `web/src/content/stories/`. Všechno ostatní se dopočítá samo: počty („Osm oken do Evropy“, „07 / 08“), stěna na úvodu i na `/pribehy`, kufr, seznam příběhů, stránka příběhu, její délka a zastávky na telefonu, odkazy na další příběh i popis pro vyhledávače.

## Postup

1. **Zkopíruj soubor**, který se nejvíc podobá, třeba `sergio.ts`, a přejmenuj ho podle nového příběhu.
2. **Přepiš obsah** podle tabulky níž.
3. **Přidej ho do `index.ts`**: jeden `import` a jméno do pole `stories`. Pořadí v poli je pořadí na webu. Prvních osm je na stěně, další jsou v seznamu „Vybrat příběh“.
4. **Nahraj soubory** do `web/public/media/`.
5. **Spusť `npm run build`.** Když něco chybí, sestavení se zastaví a česky napíše, u kterého příběhu a co.

Výměna je totéž, jen se starý soubor smaže a jeho řádek v `index.ts` zmizí.

## Co příběh obsahuje

| Pole | Co to je | Povinné |
|---|---|---|
| `id` | konec adresy, malá písmena bez háčků | ano |
| `name`, `who` | jméno a krátké představení: „Učí se tesařem v Německu“ | ano |
| `where`, `when` | kam cesta vedla a kdy: „podzim 2017“ | `where` ano |
| `hello` | pozdrav na stěně | ano |
| `note` | krátká věta ke jménu na poslední obrazovce | ano |
| `film` | `focus`: kde v obraze je ten člověk (0 vlevo, 1 vpravo). Na telefonu a v úzkém okně bude uprostřed. Bez filmu přidej `still: "název-fotky"` | ano |
| `sound` | `true`, když má příběh vlastní zvuk | ne |
| `quiz` | ke kterému výsledku kvízu patří | ne |
| `thing` | věc v kufru: `is` (která), `line`, `photo` (název z `placeholders/`, nebo záběr z filmu, třeba `films/trida`). Aspoň jeden příběh ji mít musí | ne |
| `turns` | dvě až pět vět příběhu | ano |
| `end` | barva konce | ano |
| `source` | odkud jsou fakta, na webu se neukazuje | ano |

**Jedna věta (`turns`)**

- `line`: velká věta s jedním klíčovým slovem mezi hvězdičkami, `"Nestačí, že to *funguje*."` Vedle fotky a mapy má slovo nejvýš 11 písmen.
- `by`: kdo to říká. Věta se pak ukáže jako citát v uvozovkách se jménem pod ní.
- `word`: tvar klíčového slova pro poslední obrazovku, když se liší od věty.
- `text`: dvě až tři věty.
- `note`: krátká věta k tomuto slovu na poslední obrazovce.
- `ground`: barva (`sun`, `teal`, `orange`, `coral`, `violet`, `azure`, `green`). Sousední věty a první věty sousedních příběhů mají mít každá jinou.
- `beside`: co stojí vedle věty, právě jedno z těchto:
  - `{ photo: ["název", "co je na fotce", "50% 40%"] }`
  - `{ film: ["films/název", "50%"] }`. Když v něm člověk mluví, přidej `voice: true`: objeví se tlačítko „Pustit se zvukem“ a video se přehraje od začátku s titulky
  - `{ map: ["cz", "pt"] }`
  - `{ play: { toy: … } }`, interaktivní prvek

**Interaktivní prvky.** `words` (slovíčka), `speak` (velké slovo), `plate` (cedule na dveřích), `loupe` (lupa) a `grow` (z jednoho jich je `to`) se nastaví podle příběhu a hodí se kamkoli. `votes` (hlasování) a `lathe` (soustruh) jsou nakreslené pro jeden konkrétní příběh.

## Krátká podoba

Příběh nemusí mít film, zvuk, hru ani věc do kufru. Stačí úvodní fotka a dvě věty:

```ts
film: { focus: 0.5, still: "ph-youth" },
turns: [
  { ground: "coral", line: "Doma tehdy skoro nikdo *nevyjel*.", text: "…", note: "Tehdy", beside: { photo: ["…", "…", "50% 40%"] } },
  { ground: "teal", line: "Dnes jezdí *celá škola*.", by: "Jméno, role", text: "…", note: "A dnes", beside: { map: ["pt", "cz"] } },
],
```

## Soubory

| Co | Kam | Jak velké |
|---|---|---|
| úvodní film | `story-films/{id}.mp4`, menší `{id}-s.mp4` (1280 × 720) pro telefon, první snímek `{id}.jpg` | asi 3 MB a 1 MB, bez zvuku, obličej v horní polovině (naležato se odřízne spodek) |
| film uvnitř příběhu | `films/{název}.mp4`, `-s.mp4`, `.jpg` | stejně |
| video, ve kterém člověk mluví | totéž se zvukem a k tomu titulky `films/{název}.vtt` | nejlíp do minuty |
| fotka | `placeholders/{název}.jpg` | delší strana kolem 2000 px |
| zvuk | `sound/{id}.m4a` | asi 0,4 MB |

Než příběh vyjde, musí mít souhlas člověka, o kterém je, a práva k fotkám, filmu i zvuku. Fakta piš jen ze zdroje v `source`.
