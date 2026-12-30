const infographic = {
  label: "Infografika DZS (PDF)",
  url: "https://www.dzs.cz/sites/default/files/2024-03/Infografika_20let_finalA4.pdf",
};
const anniversary = {
  label: "DZS o\u00a0historii Erasmu (PDF)",
  url: "https://www.dzs.cz/sites/default/files/press_release/2022-10/Erasmus%2B%20slav%C3%AD%2035.%20narozeniny.pdf",
};

interface TimelineMilestone {
  year: number;
  endYear?: number;
  line: "eu" | "cz";
  /** The title in lines; the words between asterisks stand on the tile (spec 040, 045). */
  title: string[];
  text: string;
  status: "verified" | "proposal";
  source: typeof infographic;
  mediaId: string;
  action?: { label: string; href: string };
}

export const milestones: TimelineMilestone[] = [
  {
    year: 1987,
    line: "eu",
    title: ["Začíná", "*Erasmus*"],
    text: "Na zahraniční pobyt mohou poprvé vyjet vysokoškoláci s\u00a0programem Erasmus. Na začátku se zapojuje jedenáct evropských zemí.",
    source: anniversary,
    mediaId: "ar-1987-rada",
    status: "verified",
  },
  {
    year: 1998,
    line: "cz",
    title: ["Česko se", "*připojuje*"],
    text: "Česko se zapojuje do evropských vzdělávacích programů včetně Erasmu. První čeští studenti vyjíždějí v\u00a0akademickém roce 1998/1999. Do vstupu země do Evropské unie zbývá šest let.",
    source: infographic,
    mediaId: "ph-charles-bridge",
    status: "verified",
  },
  {
    year: 2004,
    line: "cz",
    title: ["Vstup do", "*Evropské unie*"],
    text: "Česko se stává členem Evropské unie. Studenti z\u00a0českých vysokých škol už mají za sebou první roky zahraničních pobytů.",
    source: infographic,
    mediaId: "ar-2004-vitejte",
    status: "verified",
  },
  {
    year: 2007,
    line: "eu",
    title: ["Školy, učni", "i\u00a0*dospělí*"],
    text: "Erasmus se stává součástí jednoho programu na celý život. Vedle studentů v\u00a0něm jezdí školáci, učni i\u00a0dospělí.",
    source: infographic,
    mediaId: "ph-team-table",
    status: "verified",
  },
  {
    year: 2014,
    line: "eu",
    title: ["Jeden program", "*pro všechny*"],
    text: "Vzniká Erasmus+ a\u00a0spojuje všechno dohromady. Přidat se můžou školy, učni, lidé, kteří pracují s\u00a0mládeží, i\u00a0sportovní kluby.",
    source: anniversary,
    mediaId: "ar-2017-svalbard",
    status: "verified",
  },
  {
    year: 2021,
    endYear: 2027,
    line: "eu",
    title: ["Víc peněz", "*na cesty*"],
    text: "Program na roky 2021 až 2027 má 26,2\u00a0miliardy eur. Je to skoro dvakrát víc než v\u00a0předchozích sedmi letech.",
    source: anniversary,
    mediaId: "ph-lisbon-river",
    status: "verified",
  },
  {
    year: 2027,
    line: "eu",
    title: ["Čtyřicet let", "*Erasmu*"],
    text: "Do programu se vracejí Británie a\u00a0Švýcarsko a\u00a0všech 35 zemí je poprvé pohromadě. Pro Česko je to dvacátý devátý rok.",
    source: {
      label: "Evropská komise",
      url: "https://erasmus-plus.ec.europa.eu/whats-new/news/european-union-and-united-kingdom-take-decisive-step-towards-erasmus-association-in-2027",
    },
    action: { label: "Chystáš vlastní oslavu? Napiš nám", href: "/zapojte-se#organizace" },
    mediaId: "ph-celebration",
    status: "verified",
  },
];
