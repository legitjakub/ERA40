const names: Record<number, string> = { 1: "jeden", 2: "dva", 3: "tři", 4: "čtyři", 5: "pět", 6: "šest", 7: "sedm", 8: "osm", 9: "devět", 10: "deset", 11: "jedenáct", 12: "dvanáct" };
const inNames: Record<number, string> = { 3: "ve\u00a0třech", 4: "ve\u00a0čtyřech", 5: "v\u00a0pěti", 6: "v\u00a0šesti" };

/** „Osm oken“, „Čtyři okna“: the number in words up to twelve and the noun in the form that goes with it. */
export function counted(n: number, few: string, many: string) {
  const word = names[n] ?? String(n);
  return { number: word[0].toUpperCase() + word.slice(1), noun: n > 1 && n < 5 ? few : many };
}
/** „v pěti slovech“ */
export const inWords = (n: number) => `${inNames[n] ?? `v\u00a0${n}`} slovech`;
