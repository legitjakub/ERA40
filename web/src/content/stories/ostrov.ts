import type { Story } from "../types";

export const ostrov: Story = {
  id: "ostrov",
  name: "Ostrov",
  where: "Švédsko a\u00a0dalších pět zemí",
  hello: "Hej",
  note: "Hra, ve které žáci vedou firmu",
  film: { focus: 0.6 },
  sound: true,
  quiz: "snilek",
  thing: { is: "boot", line: "Hru o\u00a0zeleném ostrově může hrát *každá škola*.", photo: ["ph-class-outside", "Děti kreslí s\u00a0učitelkou venku na trávě", "74% 50%"] },
  turns: [
    {
      ground: "teal",
      line: "Škola dostává vlastní *ostrov*.",
      word: "Eco-Isle",
      text: "Jmenuje se Eco-Isle a\u00a0existuje jen na obrazovce. Žáci odborných škol na něm vedou firmu. Vymyslelo ho sedm organizací ze šesti zemí.",
      note: "Tak se ten ostrov jmenuje",
      beside: { photo: ["ph-workshop", "Mistr ukazuje učni postup v\u00a0dílně", "42% 50%"] },
    },
    {
      ground: "orange",
      line: "Jak vydělat a\u00a0nic *nezničit*?",
      text: "Stavba, výroba, doprava, turismus, pohostinství. Každé rozhodnutí něco vydělá a\u00a0něco si vezme od přírody.",
      note: "Vydělat, a\u00a0přitom myslet na přírodu",
      beside: { play: { toy: "island", ask: "Rozmísti pět firem tak, aby se ostrov nepřevrhl.", end: "Ostrov drží. Firma i\u00a0příroda taky." } },
    },
    {
      ground: "green",
      line: "Z\u00a0cvičení je *elektřina*.",
      text: "V\u00a0soutěžích v\u00a0roce 2026 žáci představují vlastní nápady: elektřinu z\u00a0cvičení, dopravu s\u00a0menšími emisemi nebo chytřejší zemědělství.",
      note: "Jeden z\u00a0nápadů, které vymysleli žáci",
      beside: { film: ["films/rotoped", "62%"] },
    },
    {
      ground: "sun",
      line: "Hrát teď může každá *škola*.",
      text: "Hra i\u00a0příručka pro učitele jsou volně dostupné. Můžou s\u00a0nimi učit i\u00a0školy, které v\u00a0projektu nebyly.",
      note: "Hra i\u00a0příručka jsou volně dostupné",
      beside: { map: ["se", "nl", "es", "ro", "gr", "tr"] },
    },
  ],
  end: "violet",
  source: "https://morewitherasmus.eu/stories/turning-green-challenges-into-businessopportunities/",
};
