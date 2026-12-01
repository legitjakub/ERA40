/** The film of each story: file names follow the story id, `focus` is the
 * horizontal point that stays visible through a narrow window (0–1). */
const focus: Record<string, number> = {
  valencie: 0.62, lipsko: 0.78, "praha-in": 0.6, "porto-sos": 0.55,
  ucitelka: 0.62, vymena: 0.6, kariera: 0.45, pratelstvi: 0.34,
};

export const storyFilm = (id: string) => ({
  small: `/media/stories/${id}-s.mp4`,
  large: `/media/stories/${id}.mp4`,
  poster: `/media/stories/${id}.jpg`,
  focus: focus[id] ?? 0.5,
});
