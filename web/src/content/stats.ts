import type { Stat } from "./types";

export const participationSource = {
  label: "DZS, 20 let vzdělávání se s\u00a0EU (PDF)",
  url: "https://www.dzs.cz/sites/default/files/2024-03/Infografika_20let_finalA4.pdf",
};

export const participationPeriod = "Výzvy 1998–\u20602023, stav k\u00a031.\u00a012.\u00a02023.";

export const stats: Stat[] = [
  {
    id: "outgoing-cz",
    label: "vyjelo z\u00a0Česka",
    value: 411400,
    period: participationPeriod,
    status: "verified",
    checkedAt: "2026-11-13",
    sources: [participationSource],
  },
  {
    id: "incoming-cz",
    label: "přijelo do Česka",
    value: 450000,
    prefix: "Přibližně",
    period: "Od roku 1998 do 31. 12. 2023.",
    status: "verified",
    checkedAt: "2026-11-13",
    sources: [participationSource],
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
  { id: "he", label: "Vysoké školy", value: 178700, detail: "110\u00a0000 studentů, 19\u00a0700 stážistů a\u00a049\u00a0000 zaměstnanců vysokých škol." },
  { id: "youth", label: "Neformální vzdělávání mládeže", value: 111000, detail: "Mladí lidé, pracovníci s\u00a0mládeží a\u00a0dobrovolníci." },
  { id: "vet", label: "Odborné vzdělávání", value: 68900, detail: "55\u00a0800 žáků a\u00a013\u00a0100 zaměstnanců odborných škol." },
  { id: "school", label: "Školní vzdělávání", value: 43800, detail: "Žáci a\u00a0jejich učitelé." },
  { id: "adult", label: "Vzdělávání dospělých", value: 9000, detail: "Zaměstnanci organizací, které učí dospělé." },
];
