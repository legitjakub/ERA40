import type { Stat } from "./types";

export const participationSource = {
  label: "DZS, 20 let vzdělávání se s\u00a0EU (PDF)",
  url: "https://www.dzs.cz/sites/default/files/2024-03/Infografika_20let_finalA4.pdf",
};

/** Newer totals, published 31. 3. 2026 (checked twice against the PDF, 22. 12. 2026). */
export const totalsSource = {
  label: "DZS, Mezinárodní vzdělávání v\u00a0číslech a\u00a0obrazech\u00a0II (PDF)",
  url: "https://www.dzs.cz/sites/default/files/2026-03/DZS-v-cislech-a-obrazech-II_0.pdf",
};
export const totalsPeriod = "Od roku 1998, údaj zveřejněný v\u00a0březnu 2026.";
/** The split by sector is older than the totals and says so. */
export const sectorSource = {
  label: "DZS, Mozaika, jaro 2025 (PDF)",
  url: "https://www.dzs.cz/sites/default/files/mosaic/2025-03/Mozaika_2025-JARO.pdf",
};
export const sectorPeriod = "Výzvy 1998–\u20602024, stav k\u00a024.\u00a02.\u00a02025.";

export const stats: Stat[] = [
  {
    id: "outgoing-cz",
    label: "vyjelo z\u00a0Česka",
    value: 452900,
    period: totalsPeriod,
    status: "verified",
    checkedAt: "2026-12-22",
    sources: [totalsSource],
  },
  {
    id: "incoming-cz",
    label: "přijelo do Česka",
    value: 489700,
    period: totalsPeriod,
    status: "verified",
    checkedAt: "2026-12-22",
    sources: [totalsSource],
  },
  {
    id: "satisfaction",
    label: "výjezd přispěl ke spokojenosti",
    value: 86,
    suffix: " %",
    period:
      "Podle účastníků výjezd přispěl k\u00a0jejich spokojenosti se životem. Šetření DZS a\u00a0STEM/MARK, 2022.",
    status: "verified",
    checkedAt: "2026-11-13",
    sources: [participationSource],
  },
  {
    id: "budget-2026",
    label: "rozpočet pro Česko",
    value: 103,
    prefix: "Téměř",
    suffix: " mil. €",
    period: "Výzva pro rok 2026.",
    status: "verified",
    checkedAt: "2026-11-13",
    sources: [
      {
        label: "DZS, rozpočet výzvy 2026 (PDF)",
        url: "https://www.dzs.cz/sites/default/files/press_release/2025-11/TZ_V%C3%BDzva_Rozpo%C4%8Det_Erasmus_26_DZS.pdf",
      },
    ],
  },
];

/** First Czech year in Erasmus; the same figure in Charles University's yearly tables. */
export const firstYear = {
  value: 879,
  status: "verified",
  checkedAt: "2026-12-22",
  source: { label: "Univerzita Karlova, iForum", url: "https://iforum.cuni.cz/IFORUMENG-631.html" },
};

export const sectorBreakdown = [
  { id: "he", label: "Vysoké školy", value: 192400, detail: "117\u00a0000 studentů, 22\u00a0200 stážistů a\u00a053\u00a0200 zaměstnanců vysokých škol." },
  { id: "youth", label: "Neformální vzdělávání mládeže", value: 115500, detail: "Mladí lidé, pracovníci s\u00a0mládeží a\u00a0dobrovolníci." },
  { id: "vet", label: "Odborné vzdělávání", value: 75200, detail: "61\u00a0200 žáků a\u00a014\u00a0000 zaměstnanců odborných škol." },
  { id: "school", label: "Školní vzdělávání", value: 52900, detail: "Žáci a\u00a0jejich učitelé." },
  { id: "adult", label: "Vzdělávání dospělých", value: 10000, detail: "Zaměstnanci organizací, které učí dospělé." },
];

/** Higher education, students and staff: out of Czechia and into Czechia, year by year (same PDF, pp. 22–27). */
export const yearByYear = [
  [2014, 10940, 10858], [2015, 11280, 10796], [2016, 10762, 12071], [2017, 10820, 13759], [2018, 11358, 14716], [2019, 12127, 15242],
  [2020, 6618, 9985], [2021, 5710, 7638], [2022, 11433, 15056], [2023, 13501, 16790], [2024, 14003, 17353],
].map(([year, out, back]) => ({ year, out, in: back }));
