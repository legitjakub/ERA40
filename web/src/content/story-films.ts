/** The film of each story: file names follow the story id, `focus` is the
 * horizontal point that stays visible through a narrow window (0–1). */
const focus: Record<string, number> = {
  sergio: 0.42, ostrov: 0.6, anne: 0.48, hlasy: 0.78, rebecca: 0.52, baterie: 0.42, inzenyri: 0.74, zpravy: 0.55, jana: 0.7,
};

export const storyFilm = (id: string) => ({
  small: `/media/story-films/${id}-s.mp4`,
  large: `/media/story-films/${id}.mp4`,
  poster: `/media/story-films/${id}.jpg`,
  focus: focus[id] ?? 0.5,
});
