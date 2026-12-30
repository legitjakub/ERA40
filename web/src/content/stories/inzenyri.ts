import type { Story } from "../types";

export const inzenyri: Story = {
  id: "inzenyri",
  name: "Inženýři",
  where: "Irsko a\u00a0další čtyři země",
  hello: "Hello",
  note: "Technika, která myslí dál",
  film: { focus: 0.74 },
  sound: true,
  quiz: "menic",
  thing: { is: "hammer", first: true, line: "Dvě stě budoucích inženýrů se učí *neplýtvat*.", photo: ["ph-workshop", "Dva mladí muži u\u00a0stroje v\u00a0dílně", "38% 30%"] },
  turns: [
    {
      ground: "azure",
      line: "Nestačí, že to *funguje*.",
      text: "Budoucí inženýři se učí ptát i\u00a0na další věci: co řešení udělá s\u00a0přírodou, jestli se vyplatí a\u00a0komu pomůže.",
      note: "To je teprve začátek",
      beside: { photo: ["ph-library", "Tři studenti s\u00a0knihami v\u00a0knihovně", "50% 40%"] },
    },
    {
      ground: "sun",
      line: "Neplýtvej. Drž se *nákresu*.",
      word: "nákres",
      text: "Udržitelnost tu není předmět navíc. Patří do každého úkolu, od výběru materiálu až po rozhodnutí, jestli se to má vůbec stavět.",
      note: "Ani o\u00a0kousek materiálu víc",
      beside: { play: { toy: "lathe", ask: "Jezdi nožem po kusu, až sedne na obrys.", end: "Sedí. Kdo plánuje předem, spotřebuje méně." } },
    },
    {
      ground: "teal",
      line: "Do školy jdou nejdřív *učitelé*.",
      text: "Školením jich projde čtyřicet. Nový přístup si pak vyzkouší přes dvě stě studentů v\u00a0Irsku, Španělsku, Portugalsku a\u00a0Francii.",
      note: "Čtyřicet jich prošlo školením",
      beside: { film: ["films/poslucharna", "38%"] },
    },
    {
      ground: "coral",
      line: "Vejde se to do každého *předmětu*.",
      word: "předmět",
      text: "Čtyři moduly a\u00a0cvičení ve čtyřech jazycích se dají vložit do hotové výuky. Studium kvůli nim nikdo nemusí stavět znovu.",
      note: "Čtyři moduly ve čtyřech jazycích",
      beside: { map: ["ie", "es", "pt", "fr", "dk"] },
    },
  ],
  end: "green",
  source: "https://morewitherasmus.eu/stories/engineering-education-for-a-greener-more-competitiveeurope/",
};
