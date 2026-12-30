import type { Story } from "../types";

export const baterie: Story = {
  id: "baterie",
  name: "Baterie",
  where: "Česko a\u00a0dalších deset zemí",
  hello: "Ahoj",
  note: "Povolání, která teprve vznikají",
  film: { focus: 0.42 },
  sound: true,
  thing: { is: "battery", line: "Školy už vědí, jak učit práci s\u00a0*bateriemi*.", photo: ["ph-team-table", "Kolegové se sklánějí nad společnou prací", "50% 30%"] },
  turns: [
    {
      ground: "green",
      line: "Práce, na kterou ještě není *škola*.",
      text: "Baterie mění auta i\u00a0energetiku a\u00a0vznikají nová povolání. Projekt ALBATTS zjišťuje, co v\u00a0nich budou lidé potřebovat umět.",
      note: "Musí stihnout to, co už mění průmysl",
      beside: { photo: ["ph-team-table", "Kolegové se sklánějí nad společným stolem", "50% 40%"] },
    },
    {
      ground: "violet",
      line: "Nejdřív se musí *nabít* hlavy.",
      text: "Čtyři roky se u\u00a0jednoho stolu scházejí firmy, školy a\u00a0další partneři z\u00a0jedenácti zemí. Skládají přehled povolání a\u00a0dovedností.",
      note: "Hlavy, ne jen auta",
      beside: { play: { toy: "battery", ask: "Drž baterii, dokud nebude plná.", end: "Sto procent. Hlavy jsou nabité." } },
    },
    {
      ground: "orange",
      line: "Z\u00a0povolání jsou *karty*.",
      text: "Každá popisuje, co je potřeba umět. K\u00a0nim vznikají osnovy a\u00a0výukové materiály, které si škola vezme a\u00a0upraví podle sebe.",
      note: "Na každé je, co je potřeba umět",
      beside: { film: ["films/nabijeni", "66%"] },
    },
    {
      ground: "sun",
      line: "U\u00a0toho stolu sedí i\u00a0*Česko*.",
      text: "Je jednou z\u00a0jedenácti zemí projektu. Výsledky používají i\u00a0ve Francii, Německu a\u00a0Španělsku, které v\u00a0něm nebyly.",
      note: "Jedna z\u00a0jedenácti zemí",
      beside: { map: ["cz", "at", "be", "fi", "ie", "it", "no", "pt", "ro", "si", "se"] },
    },
  ],
  end: "azure",
  source: "https://morewitherasmus.eu/stories/albatts-battery-skills/",
};
