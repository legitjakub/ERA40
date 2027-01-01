import type { Story } from "../types";

export const veronika: Story = {
  id: "veronika",
  name: "Veronika",
  who: "Dobrovolnice ze Slovenska",
  where: "Polsko, Finsko a\u00a0Island",
  when: "od roku 2015",
  hello: "Ahoj",
  note: "Z\u00a0jedné výměny třicet projektů",
  film: { focus: 0.83 },
  quiz: "snilek",
  thing: { is: "mitten", line: "Přes tisíc mladých lidí potkalo *Veroniku*.", photo: ["ph-dorm", "Mladí lidé spolu sedí v\u00a0pokoji na koleji", "24% 60%"] },
  turns: [
    {
      ground: "sun",
      line: "Čtrnáct hodin v\u00a0autě s\u00a0*cizími* lidmi.",
      word: "cizí lidé",
      text: "V\u00a0jednadvaceti jede Veronika na svou první výměnu mládeže, na sever Polska. Vedle ní sedí pět neznámých lidí a\u00a0s\u00a0angličtinou pomáhá překladač.",
      note: "Na konci cesty už cizí nejsou",
      beside: { photo: ["ph-dorm", "Mladí lidé spolu sedí v\u00a0pokoji na koleji", "24% 60%"] },
    },
    {
      ground: "azure",
      line: "Pod mostem led. Tak *skočí*.",
      word: "skok",
      text: "V\u00a0březnu 2018 je Veronika na školení ve Finsku a\u00a0skáče na laně ze čtrnáctimetrového mostu nad zamrzlou řekou. Za pár měsíců se do Finska vrací na celý rok.",
      note: "Z\u00a0mostu i\u00a0do nové země",
      beside: { film: ["films/snih", "46%"] },
    },
    {
      ground: "coral",
      line: "Za rok mluví *finsky*.",
      text: "Dobrovolničí v\u00a0centru pro mládež v\u00a0městečku Virrat. Nový jazyk zvládne tak, že v\u00a0něm začne i\u00a0studovat.",
      note: "Naučí se to za rok",
      beside: { play: { toy: "words", ask: "Zkus to taky. Dotkni se slova a\u00a0přelož si ho.", end: "Poslední slovo je domov.", words: [["lumi", "sníh"], ["metsä", "les"], ["järvi", "jezero"], ["ystävä", "přítel"], ["kiitos", "děkuji"], ["koti", "domov"]] } },
    },
    {
      ground: "violet",
      line: "Z\u00a0ciziny je *domov*.",
      text: "Přes třicet projektů v\u00a0deseti zemích. Nejdřív jako účastnice, potom vede skupiny a\u00a0nakonec sama školí ostatní. Potkala při tom víc než tisíc mladých lidí.",
      note: "Je ve Finsku",
      beside: { map: ["sk", "pl", "fi", "is"] },
    },
  ],
  end: "teal",
  source: "https://youth.europa.eu/stories/slovak-girl-lost-world-or-how-erasmus-changed-my-life_en",
};
