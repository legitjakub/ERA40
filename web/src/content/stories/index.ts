import type { Story } from "../types";
import { anne } from "./anne";
import { baterie } from "./baterie";
import { hlasy } from "./hlasy";
import { inzenyri } from "./inzenyri";
import { ostrov } from "./ostrov";
import { rebecca } from "./rebecca";
import { sergio } from "./sergio";
import { zpravy } from "./zpravy";

/*
 * Spec 048 · one story, one file. This list is their order on the web; the
 * wall, the suitcase, the list, the map and every count follow from it. How to
 * add or replace one: docs/PRIBEHY.md.
 *
 * These eight are real stories retold in our own words from the public site
 * More with Erasmus+ (Jakub, 27 and 29 Dec 2026). A stand-in: they will be
 * replaced, and nothing here may be published without the consent of the
 * people and projects. Facts come only from the page in `source`; the present
 * tense keeps the telling alive and does not guess anyone's gender.
 */
export const stories: Story[] = [sergio, ostrov, anne, hlasy, rebecca, baterie, inzenyri, zpravy];

/** The wall and the suitcase hold eight; a longer list goes on in StoryList. */
export const onWall = stories.slice(0, 8);
export const getStory = (id: string) => stories.find((story) => story.id === id);
/** A sentence without the marks of its key word. */
export const plain = (line: string) => line.replaceAll("*", "");
/** The first sentence of a story, for the places that show only one. */
export const firstLine = (story: Story) => plain(story.turns[0].line);
/** The word between the asterisks, and the words of a whole story as they read alone. */
export const key = (line: string) => line.split("*")[1];
export const wordsOf = (story: Story) => [story.name, ...story.turns.map(({ line, word }) => word ?? key(line))];
