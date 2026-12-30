/*
 * The two towns a visitor writes at the end of the homepage travel with them
 * to the form; one nobody touched stays behind as an empty text. They stay in this browser tab: never in the URL, never sent.
 */
const KEY = "era40-cesta";
/** How long a town or a school may be, on both pages. */
export const TOWN = 60;
export type Journey = { from: string; to: string };

export function packJourney(journey: Journey) {
  try { sessionStorage.setItem(KEY, JSON.stringify(journey)); } catch { /* storage is blocked: the form starts empty */ }
}
export function unpackJourney(): Journey | null {
  try {
    const saved = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    const { from, to } = JSON.parse(saved ?? "null") ?? {};
    return typeof from === "string" && typeof to === "string" ? { from, to } : null;
  } catch { return null; }
}
