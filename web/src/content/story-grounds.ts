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
