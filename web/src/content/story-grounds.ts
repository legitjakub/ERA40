/** Spec 037: the colour of a story and the colour of its way on the map. */
const grounds: Record<string, [story: string, way: string]> = {
  valencie: ["sun", "teal"],
  lipsko: ["green", "sun"],
  "praha-in": ["teal", "orange"],
  "porto-sos": ["violet", "teal"],
  ucitelka: ["orange", "sun"],
  vymena: ["sun", "coral"],
  kariera: ["coral", "teal"],
  pratelstvi: ["violet", "sun"],
};
export const storyGrounds = (id: string) => grounds[id] ?? ["sun", "teal"];

/** The photograph beside the text of a story. */
const scenes: Record<string, [src: string, alt: string, aim: string]> = {
  valencie: ["ph-dorm", "Spolubydlící sedí na koleji a povídají si", "38% 50%"],
  lipsko: ["ph-team-table", "Kolegové se sklánějí nad společným stolem", "50% 40%"],
  "praha-in": ["ph-prague-roofs", "Střechy Prahy při západu slunce", "78% 50%"],
  "porto-sos": ["ph-workshop", "Mistr ukazuje učni postup v dílně", "42% 50%"],
  ucitelka: ["ph-pottery", "Žena drží hliněnou nádobu při společném tvoření", "45% 40%"],
  vymena: ["ph-group", "Spolužáci se smějí na schodech", "45% 50%"],
  kariera: ["ph-library", "Tři studenti s knihami v knihovně", "50% 40%"],
  pratelstvi: ["ph-lookout", "Přátelé sedí na skále nad mořem", "42% 60%"],
};
export const storyScene = (id: string) => scenes[id] ?? scenes.valencie;
