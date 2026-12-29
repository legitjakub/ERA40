import map from "./europe-countries.json";

/*
 * Spec 029. When each country first exchanged students in Erasmus. Checked
 * 22. 12. 2026:
 * - 1987 to 2009: European Commission, "From Erasmus to Erasmus+: 30 years";
 *   the same years at Sapienza University (link below).
 * - North Macedonia 2014: Commission, Erasmus Facts, Figures & Trends 2013–14.
 * - Serbia 2019: erasmusplus.rs. Switzerland out from 2014, back on 1. 1. 2027:
 *   Movetia. United Kingdom out from the 2021–2027 period, back in 2027:
 *   European Commission.
 * All 35 have never taken part at the same time before 2027: Switzerland left
 * before Serbia came.
 */
export type CountryCode = keyof typeof map.names;
type Country = { code: CountryCode; name: string; since: number; away?: number; back?: number };

const joined: [number, Partial<Record<CountryCode, string>>][] = [
  [1987, { be: "Belgie", dk: "Dánsko", de: "Německo", gr: "Řecko", fr: "Francie", ie: "Irsko", it: "Itálie", nl: "Nizozemsko", pt: "Portugalsko", es: "Španělsko", gb: "Velká Británie" }],
  [1988, { lu: "Lucembursko" }],
  [1992, { at: "Rakousko", fi: "Finsko", is: "Island", no: "Norsko", se: "Švédsko", ch: "Švýcarsko" }],
  [1994, { li: "Lichtenštejnsko" }],
  [1998, { cz: "Česko", cy: "Kypr", hu: "Maďarsko", pl: "Polsko", ro: "Rumunsko", sk: "Slovensko" }],
  [1999, { bg: "Bulharsko", ee: "Estonsko", lv: "Lotyšsko", lt: "Litva", si: "Slovinsko" }],
  [2000, { mt: "Malta" }],
  [2004, { tr: "Turecko" }],
  [2009, { hr: "Chorvatsko" }],
  [2014, { mk: "Severní Makedonie" }],
  [2019, { rs: "Srbsko" }],
];
const pauses: Partial<Record<CountryCode, { away: number; back: number }>> = { ch: { away: 2014, back: 2027 }, gb: { away: 2021, back: 2027 } };

export const countries: Country[] = joined.flatMap(([since, names]) =>
  Object.entries(names).map(([code, name]) => ({ code: code as CountryCode, name, since, ...pauses[code as CountryCode] })),
);
export const takesPart = (country: Country, year: number) =>
  year >= country.since && !(country.away !== undefined && year >= country.away && year < country.back!);
export const countIn = (year: number) => countries.filter((country) => takesPart(country, year)).length;
export const membership = ({ since, away, back }: Country) => (away ? `${since}–${away - 1} a\u00a0znovu od roku ${back}` : `od roku ${since}`);
/** How people greet each other there. One informal greeting in the country's main language (spec 035). */
export const hello: Record<CountryCode, string> = {
  at: "Servus", be: "Hallo", bg: "Zdravej", ch: "Grüezi", cy: "Geia", cz: "Ahoj", de: "Hallo", dk: "Hej", ee: "Tere", es: "Hola", fi: "Moi", fr: "Salut",
  gb: "Hello", gr: "Geia", hr: "Bok", hu: "Szia", ie: "Dia duit", is: "Halló", it: "Ciao", li: "Hoi", lt: "Labas", lu: "Moien", lv: "Čau", mk: "Zdravo",
  mt: "Bonġu", nl: "Hoi", no: "Hei", pl: "Cześć", pt: "Olá", ro: "Salut", rs: "Zdravo", se: "Hej", si: "Živjo", sk: "Ahoj", tr: "Merhaba",
};
export const cityAt = map.cities as unknown as Record<keyof typeof map.cities, [number, number]>;

type Step = { year: number; title: string; text: string; source: { label: string; url: string } };
const history = { label: "Univerzita Sapienza", url: "https://coris.web.uniroma1.it/en/what-erasmus" };
export const yearSteps: Step[] = [
  { year: 1987, title: "Začíná jedenáct zemí", text: "Za první rok vyjede 3\u00a0244 studentů.", source: history },
  { year: 1992, title: "Přidává se sever a\u00a0Alpy", text: "Rakousko, Švýcarsko, Finsko, Švédsko, Norsko a\u00a0Island. Do Evropské unie tehdy nepatří ani jedna z\u00a0nich.", source: history },
  { year: 1998, title: "Česko je uvnitř", text: "První čeští studenti vyjíždějí šest let před vstupem do Evropské unie.", source: { label: "Infografika DZS (PDF)", url: "https://www.dzs.cz/sites/default/files/2024-03/Infografika_20let_finalA4.pdf" } },
  { year: 2004, title: "Česko vstupuje do Unie", text: "Na mapě už svítí i\u00a0Pobaltí, Slovinsko, Bulharsko, Malta a\u00a0Turecko.", source: history },
  { year: 2014, title: "Z\u00a0Erasmu je Erasmus+", text: "Nejezdí jen vysokoškoláci. Zapojují se školy, učni, pracovníci s\u00a0mládeží i\u00a0sportovní organizace. Švýcarsko odchází.", source: { label: "DZS o\u00a0historii Erasmu (PDF)", url: "https://www.dzs.cz/sites/default/files/press_release/2022-10/Erasmus%2B%20slav%C3%AD%2035.%20narozeniny.pdf" } },
  { year: 2021, title: "Británie chybí", text: "V\u00a0roce 2019 tam z\u00a0českých vysokých a\u00a0odborných škol vyjelo 1\u00a0441 lidí. V\u00a0roce 2024 už jen 224.", source: { label: "DZS o\u00a0návratu Británie", url: "https://www.dzs.cz/clanek/navrat-spojeneho-kralovstvi-do-erasmus-otevre-nove-moznosti-pro-ceske-skoly-organizace" } },
  { year: 2027, title: "Všech 35 poprvé pohromadě", text: "Británie i\u00a0Švýcarsko se vracejí právě v\u00a0roce, kdy je Erasmu čtyřicet.", source: { label: "Evropská komise", url: "https://erasmus-plus.ec.europa.eu/whats-new/news/european-union-and-united-kingdom-take-decisive-step-towards-erasmus-association-in-2027" } },
];

/** Most frequent destinations from Czechia (DZS infographic, no order claimed). */
export type City = keyof typeof map.cities;
type Trip = { code: CountryCode; city: City; name: string; label: [dx: number, dy: number, anchor: "start" | "middle" | "end"] };
const trip = {
  it: { code: "it", city: "rim", name: "Itálie", label: [13, 6, "start"] },
  pt: { code: "pt", city: "lisabon", name: "Portugalsko", label: [-22, 62, "start"] },
  de: { code: "de", city: "berlin", name: "Německo", label: [-4, -15, "middle"] },
  es: { code: "es", city: "madrid", name: "Španělsko", label: [10, -18, "middle"] },
  sk: { code: "sk", city: "bratislava", name: "Slovensko", label: [16, 14, "start"] },
  gb: { code: "gb", city: "londyn", name: "Británie", label: [-6, -16, "end"] },
  fr: { code: "fr", city: "pariz", name: "Francie", label: [-8, 28, "middle"] },
} satisfies Record<string, Trip>;
export const destinations: { id: string; label: string; text: string; trips: Trip[] }[] = [
  { id: "driv", label: "Dřív", text: "V\u00a0předchozí dekádě vedly nejčastější cesty do Velké Británie, Německa, Francie, Španělska a\u00a0na Slovensko.", trips: [trip.gb, trip.de, trip.fr, trip.es, trip.sk] },
  { id: "2023", label: "V\u00a0roce 2023", text: "Británie a\u00a0Francie z\u00a0první pětky vypadly. Nahradily je Itálie a\u00a0Portugalsko.", trips: [trip.it, trip.pt, trip.de, trip.es, trip.sk] },
];
