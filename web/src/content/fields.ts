/**
 * The colours of the illustrations (spec 020). Since spec 028 (Jakub
 * 20. 12. 2026) the ground of every page is the sky; sun, mint and coral
 * stay inside the drawings (the quiz figures), never as a page or a band.
 */
export const fields = {
  sun: "#ffe36e",
  mint: "#b5e2cd",
  coral: "#ffbfa8",
  sky: "#cfe4f5",
} as const;

/** The one ground of the site. */
export const field = fields.sky;
