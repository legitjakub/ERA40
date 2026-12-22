/**
 * Shared exhibition index. IDs match the existing homepage deep links.
 * `menu` is what a reader is looking for (the menu's route), `label` the
 * chapter's own name on the page.
 * Jakub 17. 12. 2026: Návrat (#tehdy-ted) is gone; it said what the Prolog
 * already says. Its anchor still lands on the numbers that followed it.
 */
export const chapters = [
  { id: "hero", label: "Úvod", menu: "Začátek", photo: "ph-friends-evening" },
  { id: "pribehy-intro", label: "Prolog", menu: "Co se vrací s\u00a0lidmi", photo: "ph-youth" },
  { id: "historie", label: "Historie", menu: "40 let historie", photo: "ph-diary" },
  { id: "mapa", label: "Mapa Evropy", menu: "Mapa Evropy", photo: "ph-prague-street" },
  { id: "pribehy", label: "Příběhy", menu: "Osm příběhů", photo: "ph-dorm" },
  { id: "cisla", label: "Čísla", menu: "Erasmus v\u00a0číslech", photo: "ph-group" },
  { id: "budoucnost", label: "Pokračování", menu: "Tvoje cesta", photo: "ph-friends-evening" },
] as const;
