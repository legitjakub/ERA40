import type { Story } from "./types";

export const impactThemes = [
  { id: "uceni", label: "Učení a\u00a0výuka" },
  { id: "prace", label: "Práce a\u00a0dovednosti" },
  { id: "vztahy", label: "Vztahy a\u00a0komunita" },
  { id: "odvaha", label: "Odvaha a\u00a0samostatnost" },
] as const;
export type ImpactTheme = (typeof impactThemes)[number]["id"];
/** summary = what the person took home; onward = what reached other people (spec 034). */
type Impact = { themes: ImpactTheme[]; summary: string; onward: string };

// Editorial summaries of the existing fictional stories, never evidence of measured impact.
const modelImpacts: Record<string, Impact> = {
  valencie: { themes: ["odvaha", "uceni"], summary: "Získala odvahu říct vlastní názor i\u00a0v\u00a0cizím jazyce.", onward: "Prvákům v\u00a0ateliéru teď pomáhá připravit první kritiku." },
  lipsko: { themes: ["prace", "odvaha"], summary: "Ze stáže si odvezl němčinu pro pracovní porady a\u00a0první zahraniční reference.", onward: "Nové kolegy v\u00a0kanceláři teď zaučuje sám." },
  "praha-in": { themes: ["vztahy", "uceni"], summary: "Z\u00a0pobytu se postupně stalo rozhodnutí pokračovat ve studiu.", onward: "Novým zahraničním studentům pomáhá s\u00a0prvním týdnem v\u00a0Praze." },
  "porto-sos": { themes: ["prace", "odvaha"], summary: "První zakázka pro skutečného zákazníka a\u00a0zkušenost, že se lidé domluví i\u00a0při společné práci.", onward: "Spolužákům před první praxí ukazuje, jak se domluvit nákresem." },
  ucitelka: { themes: ["uceni"], summary: "Po návratu z\u00a0finské školy učí svou třídu venku každý pátek.", onward: "Ven teď chodí i\u00a0další třídy z\u00a0její školy." },
  vymena: { themes: ["uceni", "vztahy"], summary: "Ze společného workshopu vznikl film a\u00a0skupina, která si píše i\u00a0po skončení výměny.", onward: "Než někdo z\u00a0nich pošle zprávu kamarádům, ověří si zdroj." },
  kariera: { themes: ["prace", "odvaha"], summary: "Zkušenost z\u00a0Lyonu pokračuje v\u00a0práci s\u00a0mezinárodním týmem.", onward: "Svůj postup při nedorozumění předává kolegům v\u00a0mezinárodním týmu." },
  pratelstvi: { themes: ["vztahy"], summary: "Z\u00a0jednoho pobytu vyrostlo přátelství, které pokračuje o\u00a0deset let později.", onward: "Z\u00a0přátelství dvou studentek se stalo přátelství dvou rodin." },
};

/** A real replacement story must not inherit a fictional outcome merely by reusing its ID. */
export function storyImpact(story: Story): Impact | undefined {
  return story.status === "model-story" ? modelImpacts[story.id] : undefined;
}
