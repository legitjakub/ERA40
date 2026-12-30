import type { Story } from "../types";

export const zpravy: Story = {
  id: "zpravy",
  name: "Zprávy",
  where: "Bulharsko a\u00a0další tři země",
  hello: "Servus",
  note: "Kurz, ve kterém se učí nevěřit všemu",
  film: { focus: 0.55 },
  sound: true,
  thing: { is: "camera", line: "Čtyři sta lidí se učí poznat *falešnou zprávu*.", photo: ["ph-study-group", "Lidé v\u00a0hovoru u\u00a0dlouhého stolu", "40% 60%"] },
  turns: [
    {
      ground: "sun",
      line: "Do kurzu až od *pětapadesáti*.",
      word: "55+",
      text: "Zprávy, úřady i\u00a0debaty se stěhují na internet. Information Matters učí starší lidi vyznat se v\u00a0tom, co tam čtou.",
      note: "Kurz je pro lidi od 55\u00a0let",
      beside: { photo: ["ph-map-pins", "Mapa na stole", "50% 50%"] },
    },
    {
      ground: "violet",
      line: "Věřit, nebo *ověřit*?",
      text: "Účastníci trénují, jak posoudit zdroj, poznat zavádějící obsah a\u00a0pochopit, proč jim telefon ukazuje právě tohle.",
      note: "Nejdřív zdroj, potom závěr",
      beside: { play: { toy: "loupe", ask: "Posviť si na titulek.", end: "A\u00a0hned to zní jinak.", loud: ["Zítra", "bez", "internetu!"], small: ["Jen v\u00a0jedné", "ulici. Na", "deset minut."] } },
    },
    {
      ground: "orange",
      line: "Zkouší to přes *čtyři sta* lidí.",
      word: "400 lidí",
      text: "V\u00a0roce 2024 se kurz rozjíždí v\u00a0Bulharsku, Rakousku a\u00a0Rumunsku. Zapojuje se do něj víc než 170 lektorů.",
      note: "Tolik jich prošlo kurzem",
      beside: { film: ["films/tablety", "22%"] },
    },
    {
      ground: "teal",
      line: "Kurz skončí. Zvyk ptát se *zůstane*.",
      text: "Materiály jsou v\u00a0angličtině, bulharštině, němčině a\u00a0rumunštině. Učit podle nich můžou lektoři i\u00a0knihovníci dál.",
      note: "Zvyk ptát se, odkud to je",
      beside: { map: ["bg", "at", "ro", "be"] },
    },
  ],
  end: "coral",
  source: "https://morewitherasmus.eu/stories/information-matters-preparing-citizens-to-navigate-europes-information-landscape/",
};
