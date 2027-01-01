import type { Story } from "../types";

export const rebecca: Story = {
  id: "rebecca",
  name: "Rebecca",
  who: "Studuje každý půlrok v\u00a0jiné zemi",
  where: "Marseille a\u00a0Brusel",
  when: "2021",
  hello: "Salut",
  note: "Od studia přes Marseille až do Bruselu",
  film: { focus: 0.52 },
  sound: true,
  quiz: "dobrodruh",
  thing: { is: "key", line: "Půl roku v\u00a0Marseille otevřelo dveře k\u00a0*práci*.", photo: ["ph-hills", "Dvě kamarádky jdou po kopcích nad mořem", "46% 70%"] },
  turns: [
    {
      ground: "orange",
      line: "Každý půlrok zase *od začátku*.",
      text: "Rebecca studuje magisterský program Erasmus Mundus. S\u00a0každým semestrem přichází jiná země, nová univerzita, noví lidé a\u00a0někdy i\u00a0nový jazyk.",
      note: "Nové město každý semestr",
      beside: { photo: ["ph-lookout", "Přátelé sedí na skále nad mořem", "42% 60%"] },
    },
    {
      ground: "teal",
      line: "Pak přijde covid a\u00a0všude je *zavřeno*.",
      text: "Cestovat skoro nejde, poznávat lidi taky ne. Právě tehdy se objeví Evropský sbor solidarity, který dobrovolníkům hradí bydlení a\u00a0dává kapesné.",
      note: "Ale jedna cesta zůstala",
      beside: { play: { toy: "plate", ask: "Na dveřích visí cedule. Otoč ji.", end: "Otevřeno. Jede se do Marseille.", sign: ["Zavřeno", "Otevřeno"] } },
    },
    {
      ground: "sun",
      line: "Půl roku *v\u00a0Marseille*.",
      word: "Marseille",
      text: "V\u00a0roce 2021 pomáhá v\u00a0organizaci Eurocircle s\u00a0projekty o\u00a0evropském občanství. Učí se je vést, domluvit se s\u00a0lidmi odevšad a\u00a0zlepšuje si francouzštinu.",
      note: "Šest měsíců dobrovolnictví",
      beside: { film: ["films/marseille", "30%"] },
    },
    {
      ground: "coral",
      line: "Z\u00a0toho všeho je dnes *práce*.",
      text: "Rebecca se v\u00a0Bruselu věnuje evropským záležitostem. Přecházet mezi zeměmi, kulturami a\u00a0jazyky patří ke každému dni.",
      note: "V\u00a0Bruselu, napříč zeměmi",
      beside: { map: ["fr", "be"] },
    },
  ],
  end: "violet",
  source: "https://morewitherasmus.eu/stories/building-my-european-path-from-study-abroad-to-a-career-in-brussels/",
};
