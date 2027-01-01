import { getStory } from "./stories";

/** The film of the first screen of a story, or the photograph that stands for it. `focus` is the
 * horizontal point where the person is (0–1): the middle of a narrow window and of a phone. */
export function storyFilm(id: string): { poster: string; small?: string; large?: string; focus: number } {
  const { focus, still } = getStory(id)!.film;
  if (still) return { poster: `/media/placeholders/${still}.jpg`, focus };
  return { small: `/media/story-films/${id}-s.mp4`, large: `/media/story-films/${id}.mp4`, poster: `/media/story-films/${id}.jpg`, focus };
}
