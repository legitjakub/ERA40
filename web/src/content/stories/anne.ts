import type { Story } from "../types";

export const anne: Story = {
  id: "anne",
  name: "Anne",
  who: "Učí matematiku na střední škole v\u00a0Bruselu",
  where: "Brusel, Finsko, Německo a\u00a0Itálie",
  when: "od roku 2002",
  hello: "Moi",
  note: "Matematika, která otevřela hranice",
  film: { focus: 0.27 },
  sound: true,
  quiz: "spojovatel",
  thing: { is: "triangle", line: "Hodiny matematiky přivedly do třídy *Evropu*.", photo: ["ph-group", "Parta mladých lidí se směje na schodech", "52% 40%"] },
  turns: [
    {
      ground: "coral",
      line: "Do třídy v\u00a0Bruselu přichází *Evropa*.",
      text: "Anne učí matematiku na střední škole, kde pro řadu žáků cestování není samozřejmost. Od roku 2002 je propojuje se školami ve Finsku, Německu a\u00a0Itálii.",
      note: "Přichází rovnou do třídy",
      beside: { photo: ["ph-study-group", "Studenti u\u00a0jednoho stolu", "50% 50%"] },
    },
    {
      ground: "sun",
      line: "Parlament *bez tlumočníků*.",
      text: "Žáci si zkoušejí Evropský parlament. Ve škole mluví francouzsky a\u00a0doma často ještě jinak. Tady musí svůj názor obhájit anglicky.",
      note: "Každý mluví sám za sebe",
      beside: { play: { toy: "votes", ask: "Přejeď po lavicích a\u00a0získej pro návrh většinu.", end: "Většina je pro. Teď ještě přesvědčit ostatní." } },
    },
    {
      ground: "violet",
      line: "Nejdřív tréma. Nakonec *dohoda*.",
      text: "Někteří se zpočátku bojí mluvit i\u00a0potkat cizí lidi. Na konci debatují, smějí se a\u00a0hledají kompromis. Demokracie už není jen slovo v\u00a0učebnici.",
      note: "Najdou ji žáci sami",
      beside: { film: ["films/debata", "24%"] },
    },
    {
      ground: "teal",
      line: "Z\u00a0kolegů jsou *přátelé*.",
      text: "Anne je dnes v\u00a0důchodu. Zůstala přátelství i\u00a0vzpomínka na Vánoce ve Finsku a\u00a0na žáky, kteří se vraceli hrdí na to, co dokázali.",
      note: "Jedny Vánoce jsou i\u00a0ve Finsku",
      beside: { map: ["be", "fi", "de", "it"] },
    },
  ],
  end: "green",
  source: "https://morewitherasmus.eu/stories/bringing-europe-into-my-classroom/",
};
