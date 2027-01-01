import type { Story } from "../types";

export const juliane: Story = {
  id: "juliane",
  name: "Juliane",
  who: "Vyučená kominice z\u00a0Německa",
  where: "Anglie, Skotsko a\u00a0Wales",
  when: "podzim 2017",
  hello: "Hello",
  note: "Řemeslo, které vidí shora",
  film: { focus: 0.5 },
  sound: true,
  thing: { is: "brush", line: "Teď posílá do světa *další* učně.", photo: ["ph-komin", "Cihlový komín na střeše anglického domu", "40% 20%"] },
  turns: [
    {
      ground: "azure",
      line: "Z\u00a0učiliště rovnou na cizí *střechy*.",
      word: "střechy",
      text: "V\u00a0létě 2017 má Juliane výuční list. V\u00a0říjnu už pracuje v\u00a0Británii: v\u00a0Yorkshiru, v\u00a0Londýně a\u00a0v\u00a0Aberdeenu.",
      note: "Yorkshire, Londýn a\u00a0Aberdeen",
      beside: { photo: ["ph-komin", "Cihlový komín na střeše anglického domu", "40% 20%"] },
    },
    {
      ground: "sun",
      line: "Bydlí se u\u00a0*kominíků*.",
      word: "kominíci",
      text: "Dva měsíce tráví v\u00a0rodině, která dělá stejné řemeslo. Společně jedou i\u00a0do Walesu, kde centrum pro alternativní technologie ukazuje, jak topit jinak.",
      note: "Stejné řemeslo, jiná země",
      beside: { film: ["films/kominy", "40%"] },
    },
    {
      ground: "violet",
      line: "Komín je teprve *začátek*.",
      text: "Doma přichází mistrovská zkouška a\u00a0po ní další, na poradkyni přes energii.",
      note: "Potom mistrovská zkouška",
      beside: { play: { toy: "loupe", ask: "Co se říká o\u00a0kominících? Posviť si na to.", end: "Štěstí je k\u00a0tomu navíc.", loud: ["Kominice", "nosí hlavně", "štěstí!"], small: ["A\u00a0ví taky,", "kudy z\u00a0domu", "utíká teplo."] } },
    },
    {
      ground: "coral",
      line: "Teď posílá do světa *další*.",
      text: "Jako ambasadorka Erasmu+ povzbuzuje mladé lidi z\u00a0učilišť, ať zkusí práci mimo svou firmu i\u00a0mimo to, na co jsou zvyklí. V\u00a0roce 2026 vyrazila na cestu kolem světa.",
      note: "Mladé lidi z\u00a0učilišť",
      beside: { map: ["de", "gb"] },
    },
  ],
  end: "green",
  source: "https://www.na-bibb.de/service/unser-netzwerk/euroapprentices/detail/juliane-schroeder",
};
