import type { Story } from "../types";

export const philipp: Story = {
  id: "philipp",
  name: "Philipp",
  who: "Učí se tesařem v\u00a0Německu",
  where: "Finsko",
  hello: "Hei",
  note: "Za dřevem až na sever",
  film: { focus: 0.7 },
  sound: true,
  thing: { is: "hammer", first: true, line: "Dům, který postavili učni, škola *prodá*.", photo: ["ph-stavba", "Dva mladí tesaři na dřevěné konstrukci domu", "74% 50%"] },
  turns: [
    {
      ground: "teal",
      line: "Za *dřevem* až do Finska.",
      word: "dřevo",
      text: "Philipp se učí tesařem a\u00a0na stáž míří do Finska. Lesy tu pokrývají většinu země a\u00a0ze dřeva se staví odjakživa.",
      note: "Ve Finsku roste skoro všude",
      beside: { photo: ["ph-workshop", "Mistr ukazuje učni postup v\u00a0dílně", "42% 50%"] },
    },
    {
      ground: "orange",
      line: "Učni tu stavějí skutečný *dům*.",
      text: "Škola ho potom prodá. Teorii zná Philipp z\u00a0německého učiliště, tady ji vidí růst před očima. Pracuje se ve dvojicích.",
      note: "Postaví ho učni a\u00a0škola ho prodá",
      beside: { photo: ["ph-stavba", "Dva mladí tesaři na dřevěné konstrukci domu", "70% 50%"] },
    },
    {
      ground: "sun",
      line: "Mistr neumí anglicky. Stačí *ruce*.",
      text: "Co řekne finsky, to Philippovi přeloží ostatní. Zbytek se dá ukázat.",
      note: "Domluví se i\u00a0beze slov",
      beside: { play: { toy: "lathe", ask: "Zkus to taky beze slov: jezdi nožem po dřevě, až sedne na obrys.", end: "Sedí. A\u00a0nikdo nemusel nic říkat." } },
    },
    {
      ground: "violet",
      line: "Sauna, Helsinky a\u00a0hodně *odvahy*.",
      word: "odvaha",
      text: "Philipp cestuje bez doprovodu, bydlí u\u00a0hostitelské rodiny a\u00a0všechno si musí domluvit. Hned první večer se jde do sauny, potom do Helsinek a\u00a0do národního parku Nuuksio.",
      note: "Tu si veze domů",
      beside: { map: ["de", "fi"] },
    },
  ],
  end: "coral",
  source: "https://youth.europa.eu/stories/trainee-carpenter-finland_en",
};
