import type { Story } from "../types";
import { alar } from "./alar";
import { anne } from "./anne";
import { juliane } from "./juliane";
import { markus } from "./markus";
import { philipp } from "./philipp";
import { rebecca } from "./rebecca";
import { sergio } from "./sergio";
import { veronika } from "./veronika";

/*
 * Spec 048 · one story, one file. This list is their order on the web; the
 * wall, the suitcase, the list, the map and every count follow from it. How to
 * add or replace one: docs/PRIBEHY.md.
 *
 * Every story is about one person who went away and what it changed (Jakub,
 * 31 Dec 2026). These eight are retold in our own words from public pages of
 * the programme and stand in until the real ones come: nothing here may be
 * published without the consent of the people. Facts come only from the page
 * in `source`; the present tense keeps the telling alive and does not guess
 * anyone's gender.
 */
export const stories: Story[] = [sergio, philipp, anne, alar, rebecca, juliane, veronika, markus];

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
