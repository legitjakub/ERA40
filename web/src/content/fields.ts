/**
 * The one colour system of the whole site (spec 020): a straight photograph,
 * one flat field, a blue title and the Trasa. A story or a year keeps its
 * field everywhere, on the homepage and on its own page.
 */
export const fields = {
  sun: "#ffe36e",
  mint: "#b5e2cd",
  coral: "#ffbfa8",
  sky: "#cfe4f5",
} as const;

/** Ends on the colour of the next homepage chapter: 2027 → stories, stories → map. */
const years = [fields.sky, fields.coral, fields.mint, fields.sky, fields.coral, fields.mint, fields.sun];
const stories = [fields.sun, fields.mint, fields.coral, fields.sky];

export const yearField = (index: number) => years[index % years.length];
export const storyField = (index: number) => stories[index % stories.length];
