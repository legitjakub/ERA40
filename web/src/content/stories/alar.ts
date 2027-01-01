import type { Story } from "../types";

export const alar: Story = {
  id: "alar",
  name: "Alar",
  who: "Učí se kuchařem v\u00a0Estonsku",
  where: "Itálie",
  hello: "Tere",
  note: "Od stáže k\u00a0vlastnímu podniku",
  film: { focus: 0.55 },
  sound: true,
  quiz: "kuchyn",
  thing: { is: "coffeepot", line: "Z\u00a0jedné stáže je *restaurace*.", photo: ["ph-kuchar", "Kuchař v\u00a0kuchyni krájí zeleninu", "60% 30%"] },
  turns: [
    {
      ground: "violet",
      line: "Z\u00a0Estonska do italské *kuchyně*.",
      word: "kuchyně",
      text: "Alar se učí vařit a\u00a0na stáž míří do restaurace Il Casale. Cestu platí Leonardo da Vinci, program pro učně, který je dnes součástí Erasmu+.",
      note: "Vaří se v\u00a0ní italsky",
      beside: { photo: ["ph-kuchar", "Kuchař v\u00a0kuchyni krájí zeleninu", "60% 30%"] },
    },
    {
      ground: "coral",
      line: "Buď všemu otevřený a\u00a0neboj se *chyb*.",
      by: "Alar",
      word: "chyby",
      text: "Tohle Alar radí každému, kdo pojede do Itálie. A\u00a0ještě jedno: buď na Italy tak milý, jako jsou oni na tebe.",
      note: "Není třeba se jich bát",
      beside: { play: { toy: "speak", ask: "Podrž slovo. Začíná se potichu.", end: "A\u00a0už to jde nahlas.", word: "Ciao!" } },
    },
    {
      ground: "sun",
      line: "Nechtějí Alara *pustit*.",
      text: "Stáž končí a\u00a0v\u00a0Il Casale by si přáli, aby trvala déle. Pro někoho, kdo se přijel učit, je to ta nejlepší známka.",
      note: "V\u00a0Il Casale chtějí, ať stáž trvá déle",
      beside: { film: ["films/restaurace", "62%"] },
    },
    {
      ground: "azure",
      line: "Další kuchyně je *vlastní*.",
      text: "Stáž se povedla tak, že si Alar může otevřít svou restauraci s\u00a0těstovinami. Co se naučil jeden člověk, ochutnají další.",
      note: "Restaurace s\u00a0těstovinami",
      beside: { map: ["ee", "it"] },
    },
  ],
  end: "orange",
  source: "https://ec.europa.eu/youthonthemove/about/personal-experiences/index_en.htm",
};
