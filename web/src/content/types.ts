import type { CountryCode } from "./erasmus-countries";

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

/** One sentence of a story, its key word between asterisks, and the text beside it (spec 044). */
export type Turn = { line: string; word?: string; text: string; note: string };
export type Story = {
  id: string;
  name: string;
  where: string;
  year: string;
  note: string;
  countries: CountryCode[];
  /** The colours of the five words. */
  grounds: [string, string, string, string, string];
  photo: [src: string, alt: string, aim: string];
  /** The film of the third part, under /media/, and what of its width an upright screen keeps. */
  wide: [src: string, aim: string];
  turns: [Turn, Turn, Turn, Turn];
  play: { ask: string; end: string };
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
