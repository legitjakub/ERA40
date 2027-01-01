import type { Story } from "../types";

export const sergio: Story = {
  id: "sergio",
  name: "Sergio",
  who: "Studuje v\u00a0Římě, vede projekty v\u00a0Bruselu",
  where: "Řím a\u00a0Brusel",
  when: "od roku 2017",
  hello: "Ciao",
  note: "Od prvních slov k\u00a0vlastní organizaci",
  film: { focus: 0.44 },
  sound: true,
  quiz: "slova",
  thing: { is: "dictionary", line: "Kdysi chyběla slova. Dnes otevírá cestu *ostatním*.", photo: ["ph-campus-group", "Studenti s\u00a0batohy se zdraví v\u00a0parku", "62% 40%"] },
  turns: [
    {
      ground: "sun",
      line: "V\u00a0Římě najednou chybí *slova*.",
      text: "Píše se rok 2017 a\u00a0Sergio začíná studovat v\u00a0Římě. Ví přesně, co chce říct. Jen to neumí říct anglicky.",
      note: "Chybějí hned první týden v\u00a0Římě",
      beside: { photo: ["ph-youth", "Mladí lidé na setkání", "50% 40%"] },
    },
    {
      ground: "teal",
      line: "Nemusíš mluvit dokonale. Stačí to *zkusit*.",
      word: "zkusit",
      text: "Pomáhá základní angličtina, ruce a\u00a0cokoliv, co člověka zrovna napadne. Strach z\u00a0chyb po čase zeslábne.",
      note: "Stačí, i\u00a0když to není dokonalé",
      beside: { play: { toy: "words", ask: "V\u00a0Římě je kolem tebe všechno italsky. Dotkni se slova a\u00a0přelož si ho.", end: "Šest slov a\u00a0už se domluvíš.", words: [["lezione", "přednáška"], ["biblioteca", "knihovna"], ["esame", "zkouška"], ["amici", "přátelé"], ["domani", "zítra"], ["andiamo", "jdeme"]] } },
    },
    {
      ground: "coral",
      line: "Celá Evropa je jedna velká *třída*.",
      text: "Přicházejí výměny mládeže a\u00a0kurzy v\u00a0dalších zemích, až po Gruzii a\u00a0Arménii. Pokaždé noví lidé a\u00a0společný úkol. K\u00a0angličtině přibývá italština.",
      note: "Od Itálie až po Arménii",
      beside: { film: ["films/studenti", "28%"] },
    },
    {
      ground: "violet",
      line: "Dnes otevírá cestu *ostatním*.",
      word: "ostatní",
      text: "V\u00a0Bruselu vede Brussels Nexo a\u00a0připravuje evropské projekty. Kdysi byla potřeba příležitost. Dnes je pomáhá vytvářet dalším.",
      note: "Pro ně teď připravuje projekty",
      beside: { map: ["it", "be"] },
    },
  ],
  end: "orange",
  source: "https://morewitherasmus.eu/stories/from-language-barriers-to-leading-projects-across-europe/",
};
