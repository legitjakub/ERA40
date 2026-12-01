/** Scene light for one story: air, ground, paper under the print and the crop. */
export type StoryLook = {
  sky: string;
  land: string;
  accent: string;
  focal: [number, number];
  portrait?: boolean;
};

export const storyLooks: Record<string, StoryLook> = {
  valencie: { sky: "#f4ede1", land: "#d3b68c", accent: "#d9663f", focal: [0.3, 0.5] },
  lipsko: { sky: "#f3e6e1", land: "#cf9c90", accent: "#2f7f7a", focal: [0.62, 0.4] },
  "praha-in": { sky: "#e6eef5", land: "#b9a377", accent: "#e8bd4d", focal: [0.5, 0.62], portrait: true },
  "porto-sos": { sky: "#e5ebf2", land: "#8fa7c4", accent: "#d9663f", focal: [0.42, 0.5] },
  ucitelka: { sky: "#e4efec", land: "#85b0a6", accent: "#dda33a", focal: [0.5, 0.6] },
  vymena: { sky: "#f3e7da", land: "#c08f6c", accent: "#8c2f39", focal: [0.6, 0.35], portrait: true },
  kariera: { sky: "#e9ede6", land: "#93a78b", accent: "#dda33a", focal: [0.5, 0.5], portrait: true },
  pratelstvi: { sky: "#f6e6da", land: "#d19478", accent: "#4f9996", focal: [0.5, 0.78], portrait: true },
};

export const focalPosition = ({ focal: [x, y] }: StoryLook) =>
  `${x * 100}% ${y * 100}%`;

/** Shared by the story page and the archive, which loads that picture ahead. */
export const storyPhotoSizes = "(min-width: 1024px) 52vw, 100vw";
