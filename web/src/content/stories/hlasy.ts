import type { Story } from "../types";

export const hlasy: Story = {
  id: "hlasy",
  name: "Hlasy",
  where: "Španělsko a\u00a0dalších pět zemí",
  hello: "Hola",
  note: "Příběhy žen, které začínaly znovu",
  film: { focus: 0.78 },
  sound: true,
  quiz: "kuchyn",
  thing: { is: "coffeepot", line: "Z\u00a0vyprávění 67\u00a0žen se dnes učí *univerzity*.", photo: ["ph-library", "Tři studenti s\u00a0knihami v\u00a0knihovně", "50% 40%"] },
  turns: [
    {
      ground: "violet",
      line: "Šedesát sedm žen *vypráví*.",
      text: "Každá se přestěhovala do nové země. Osm organizací ze šesti zemí se jich ptá, co jim pomohlo a\u00a0co je brzdilo.",
      note: "Šedesát sedm žen o\u00a0nové zemi",
      beside: { photo: ["ph-friends-evening", "Lidé si večer povídají", "50% 50%"] },
    },
    {
      ground: "coral",
      line: "Na to se musí umět *poslouchat*.",
      text: "Do cesty se staví jazyk, úřední status i\u00a0to, jestli člověk v\u00a0nové zemi někoho zná. Dohromady je to víc než každá překážka zvlášť.",
      note: "Začíná tím každá pomoc",
      beside: { play: { toy: "speak", ask: "Podrž slovo. Čím déle posloucháš, tím víc je slyšet.", end: "Stačilo chvíli poslouchat.", word: "slyším" } },
    },
    {
      ground: "sun",
      line: "Z\u00a0vyprávění je *mapa*.",
      text: "Jejich zkušenosti jsou na interaktivní mapě. Procházet ji můžou studenti, učitelé i\u00a0lidé, kteří s\u00a0migranty pracují.",
      note: "Projít si ji může každý",
      beside: { film: ["films/pratele", "50%"] },
    },
    {
      ground: "azure",
      line: "Teď se z\u00a0ní učí *univerzity*.",
      text: "Vznikl on-line kurz o\u00a0osmi částech a\u00a0doporučení pro školy i\u00a0úřady. Budoucí profesionálové díky nim víc rozumějí tomu, čím nově příchozí procházejí.",
      note: "Kurz má osm částí",
      beside: { map: ["es", "fr", "gr", "it", "pt", "si"] },
    },
  ],
  end: "teal",
  source: "https://morewitherasmus.eu/stories/voices-of-immigrant-women-bringing-lived-experiences-into-more-inclusive-education/",
};
