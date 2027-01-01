import type { Thing } from "@/components/suitcase/things";
import type { CountryCode } from "./erasmus-countries";
import type { TypeId } from "./erasmus-types";

export type ContentStatus =
  | "verified"
  | "unverified"
  | "fictional"
  | "illustrative";

export type SourceRef = {
  label: string;
  url?: string;
  period?: string;
};

/** A picture under /media/placeholders/ (or a still with its folder, `films/trida`): its file, what it shows, and which part of it stays when the screen cuts it. */
export type Photo = [src: string, alt: string, aim: string];
/** Something to do with the hand. The first five take their words from the story. */
export type Play = { ask: string; end: string } & (
  | { toy: "words"; words: [foreign: string, czech: string][] }
  | { toy: "speak"; word: string }
  | { toy: "plate"; sign: [before: string, after: string] }
  | { toy: "loupe"; loud: string[]; small: string[] }
  | { toy: "grow"; to: number }
  | { toy: "votes" | "lathe" }
);
/** What stands beside a sentence: always one of these. `voice`: somebody speaks in the film, so it can be played aloud, with captions. */
export type Beside = { photo: Photo } | { play: Play } | { film: [src: string, aim: string]; voice?: true } | { map: CountryCode[] };
/** One sentence of a story, its key word between asterisks, and the text beside it. `by`: who says it, when the sentence is a quote. */
export type Turn = { ground: string; line: string; by?: string; word?: string; text: string; note: string; beside: Beside };
/** How to add or replace a story: docs/PRIBEHY.md. */
export type Story = {
  id: string;
  name: string;
  /** Who it is, in a few words. */
  who: string;
  where: string;
  when?: string;
  hello: string;
  note: string;
  /** The film of the first screen (/media/story-films/{id}), or only a photograph. */
  film: { focus: number; still?: string };
  sound?: boolean;
  quiz?: TypeId;
  /** What of it reached other people, behind a thing in the suitcase. `first`: the one the scroll opens. */
  thing?: { is: Thing; line: string; photo: Photo; first?: true };
  turns: Turn[];
  /** The colour of the last screen. */
  end: string;
  source: string;
};

export type Stat = {
  checkedAt: string;
  id: string;
  label: string;
  value: number;
  display?: string;
  prefix?: string;
  suffix?: string;
  approx?: boolean;
  unit?: string;
  period: string;
  status: ContentStatus;
  sources: SourceRef[];
  note?: string;
};
