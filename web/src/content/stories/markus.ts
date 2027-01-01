import type { Story } from "../types";

export const markus: Story = {
  id: "markus",
  name: "Markus",
  who: "Učí na škole v\u00a0Rakousku",
  where: "Šestnáct partnerských škol v\u00a0Evropě",
  hello: "Servus",
  note: "Jeden učitel, šestnáct škol",
  film: { focus: 0.56 },
  quiz: "menic",
  thing: { is: "globe", line: "Jeden vyjel. Evropa přišla do *celé školy*.", photo: ["ph-class-outside", "Děti kreslí s\u00a0učitelkou venku na trávě", "74% 50%"] },
  turns: [
    {
      ground: "green",
      line: "Nejdřív jeden *semestr* pryč.",
      text: "Na přelomu let 2009 a\u00a02010 studuje Markus semestr v\u00a0cizině. Tehdy ještě jen pro sebe.",
      note: "Tehdy ještě jen pro sebe",
      beside: { photo: ["ph-library", "Tři studenti s\u00a0knihami v\u00a0knihovně", "50% 40%"] },
    },
    {
      ground: "orange",
      line: "O\u00a0pár let později stačí jeden *kurz*.",
      text: "Po něm přicházejí další kurzy, hodiny u\u00a0kolegů v\u00a0cizích školách a\u00a0práce koordinátora Erasmu+. Učit se dá najednou úplně jinak.",
      note: "Rok 2017, od té chvíle pro třídu",
      beside: { film: ["films/trida", "34%"] },
    },
    {
      ground: "azure",
      line: "Jedna škola přivede *další*.",
      word: "další",
      text: "Nejdřív je partnerská škola jedna, potom druhá a\u00a0třetí. Dnes jich má Markus po Evropě šestnáct.",
      note: "Dnes jich je šestnáct",
      beside: { play: { toy: "grow", ask: "Klepni a\u00a0přidej školu. Nebo prst podrž.", end: "Šestnáct škol. Začalo to jednou.", to: 16 } },
    },
    {
      ground: "sun",
      line: "Erasmus je pro děti *klíč*.",
      text: "Tak o\u00a0něm Markus mluví: jako o\u00a0klíči, který dětem otevírá Evropu. Jeden člověk vyjel a\u00a0zkušenost má celá škola.",
      note: "Otevírá dětem Evropu",
      beside: { map: ["at"] },
    },
  ],
  end: "violet",
  source: "https://erasmus-plus.ec.europa.eu/opportunities/organisations/jean-monnet-actions/example-projects/markus-kraushofer",
};
