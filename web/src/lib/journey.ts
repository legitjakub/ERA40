/*
 * The two towns a visitor writes at the end of the homepage travel with them
 * to the form. They stay in this browser tab: never in the URL, never sent.
 */
const KEY = "era40-cesta";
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
