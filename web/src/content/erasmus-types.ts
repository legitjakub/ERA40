/* Original ERA40 paper figures (spec 019). Every figure shares one 600 × 640
   sheet, so a piece from any figure fits any other. Skin colours are
   deliberately unreal. The texts are ours and wait for the publisher's OK. */
import type { Look } from "@/scenes/landscape";

export type TypeId = "dobrodruh" | "spojovatel" | "snilek" | "menic" | "kuchyn" | "slova";
export type Layer = "back" | "body" | "head" | "hair" | "face" | "prop";
export type ErasmusType = Record<Layer, string> & {
  name: string;
  tag: string;
  text: string;
  look: Look;
};

const BODY = "M92 640C92 486 176 436 258 420C270 452 330 452 342 420C424 436 508 486 508 640Z";
const head = (c: string, d: string) => `<path fill="${d}" d="M258 340h84v84c-12 30-72 30-84 0z"/><circle fill="${d}" cx="204" cy="282" r="20"/><circle fill="${d}" cx="396" cy="282" r="20"/><path fill="${c}" d="M204 262c0-74 40-112 96-112s96 38 96 112c0 78-42 124-96 124s-96-46-96-124z"/>`;
const eyes = (x = "") => `<circle fill="#0b1b33" cx="264" cy="276" r="9"/><circle fill="#0b1b33" cx="336" cy="276" r="9"/>${x}`;
const line = (d: string, w = 8, c = "#0b1b33") => `<path fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`;

export const LAYERS: Layer[] = ["back", "body", "head", "hair", "face", "prop"];
export const blank = `<path fill="#fff" d="${BODY}"/>${head("#fff", "#fff")}`;

export const types: Record<TypeId, ErasmusType> = {
  dobrodruh: {
    name: "Dobrodruh",
    tag: "Cesta začíná tam, kde končí mapa.",
    text: "Jízdní řád bereš jako doporučení. Tvoje nejlepší historky začínají slovy „a pak jsme se ztratili“.",
    look: ["#f8ece5", "#edcfc0", "#dda88d"],
    back: `<circle fill="#ffed00" cx="400" cy="190" r="150"/><path fill="#2f8f88" d="M30 560L190 210L300 430L392 290L574 560Z"/>`,
    body: `<path fill="#d9663f" d="${BODY}"/><path fill="#0b1b33" d="M176 452l40-16 26 204h-44zM424 452l-40-16-26 204h44z"/><path fill="#e8bd4d" d="M258 420c12 32 72 32 84 0l20 8c-14 58-110 58-124 0z"/>`,
    head: head("#86b8da", "#5596c4"),
    hair: `<circle fill="#fff" cx="300" cy="84" r="30"/><path fill="#8c2f39" d="M196 232C186 136 238 96 300 96s114 40 104 136z"/><path fill="#d9663f" d="M186 206c70-22 158-22 228 0v46c-70-20-158-20-228 0z"/>`,
    face: eyes(line("M248 256q16-12 30 0M322 256q16-12 30 0", 7) + line("M300 290l-10 26h16", 6) + `<path fill="#fff" d="M262 334q38 8 76 0q-8 36-38 36t-38-36z"/>`),
    prop: `<path fill="#fff" d="M150 500l100 26v112l-100-26z"/><path fill="#bfe0d4" d="M250 526l100-26v112l-100 26z"/><path fill="#fff" d="M350 500l100 26v112l-100-26z"/>${line("M172 586q40-50 78-20t70-14 100 26", 8, "#004494")}<circle fill="#ffed00" stroke="#004494" stroke-width="7" cx="420" cy="574" r="14"/>`,
  },
  spojovatel: {
    name: "Spojovatel lidí",
    tag: "Stačí pět minut a z cizích lidí je parta.",
    text: "Na kolej přijdeš sólo, odcházíš se skupinovým chatem o padesáti lidech. A všechny znáš jménem.",
    look: ["#fdf6da", "#f6e195", "#efc94c"],
    back: `<circle fill="#e9998d" cx="186" cy="250" r="164"/><circle fill="#5596c4" cx="418" cy="214" r="146"/><circle fill="#ffed00" cx="318" cy="446" r="150"/>`,
    body: `<path fill="#004494" d="${BODY}"/><path fill="#e9998d" d="M101 560h398q9 36 9 46H92q0-18 9-46zM124 500h352l14 26H110z"/><path fill="#fff" d="M258 420c12 32 72 32 84 0l-42 92z"/>`,
    head: head("#e8bd4d", "#d9a83a"),
    hair: `<path fill="#2b2a6b" d="M196 290c-58 6-86-52-52-92c-26-52 18-96 62-88c14-58 92-70 122-32c46-22 104 14 98 64c46 16 50 78 14 104c10 30-12 48-40 44c4-66-28-102-100-102s-108 36-104 102z"/>`,
    face: eyes(line("M250 254l26-2M324 252l26 2", 7) + line("M300 288q-12 22 4 26", 6) + `<circle fill="#d9663f" cx="240" cy="316" r="16"/><circle fill="#d9663f" cx="360" cy="316" r="16"/>` + line("M264 336q36 34 72 0", 8)),
    prop: [0, 1, 2, 3].map((i) => `<g transform="translate(${96 + i * 102} 500)"><circle fill="${["#d9663f", "#fff", "#6fae9d", "#ffed00"][i]}" cx="51" cy="22" r="22"/><path fill="${["#d9663f", "#fff", "#6fae9d", "#ffed00"][i]}" d="M0 58q51-24 102 0v20q-18-6-30-4l14 64H56l-5-30-5 30H16l14-64q-12-2-30 4z"/></g>`).join(""),
  },
  snilek: {
    name: "Věčný snílek",
    tag: "Hlava v oblacích, kufr napůl sbalený.",
    text: "Ujel ti autobus, protože bylo krásné nebe. Nevadí. Právě tam tě napadlo, co chceš v životě dělat.",
    look: ["#eeecf5", "#d3cee6", "#aea5d1"],
    back: `<circle fill="#2b3f8c" cx="300" cy="300" r="262"/><path fill="#ffed00" d="M438 92a92 92 0 1 0 60 140a76 76 0 1 1-60-140z"/><path fill="#fff" d="M128 170l10 26 26 10-26 10-10 26-10-26-26-10 26-10zM92 330l7 18 18 7-18 7-7 18-7-18-18-7 18-7zM232 70l7 18 18 7-18 7-7 18-7-18-18-7 18-7z"/>`,
    body: `<path fill="#aaa2d8" d="${BODY}"/><path fill="#fff" d="M150 560l9 22 22 9-22 9-9 22-9-22-22-9 22-9zM440 500l9 22 22 9-22 9-9 22-9-22-22-9 22-9z"/><path fill="#e9998d" d="M258 420c12 32 72 32 84 0l28 10c-20 76-120 76-140 0z"/>`,
    head: head("#e9998d", "#e08880"),
    hair: `<path fill="#d9663f" d="M300 118c-84 0-128 54-122 132c4 54-26 76-14 128c8 40-20 60-4 102c40 14 74-8 70-46c-4-42-22-58-18-104c4-54 20-92 74-112c62 22 100 46 104 112c4 46-14 62-18 104c-4 38 30 60 70 46c16-42-12-62-4-102c12-52-18-74-14-128c6-78-40-132-124-132z"/>`,
    face: line("M246 278q18 14 34 0M320 278q18 14 34 0", 8) + line("M300 290q10 20-4 24", 6) + `<circle fill="#fff" opacity=".7" cx="240" cy="314" r="15"/><circle fill="#fff" opacity=".7" cx="360" cy="314" r="15"/>` + line("M280 344q20 14 40 0", 8),
    prop: `<path fill="#fff" d="M96 622c-40-4-40-62 4-64c4-54 76-64 98-24c40-28 92 0 88 40c38 6 34 48 0 48z"/><path fill="#ffed00" d="M330 560l190-78-70 146-36-42z"/><path fill="#e8bd4d" d="M520 482l-106 104-4 50 26-26z"/>`,
  },
  menic: {
    name: "Měnič světa",
    tag: "Doma už na tom nápadu pracují další.",
    text: "Z ciziny vozíš hlavně plány. Než se doma stihnou zeptat, jaké to bylo, už je máš zapsané v projektu.",
    look: ["#ecf2eb", "#cbdccd", "#a0c0a7"],
    back: `<path fill="#e8bd4d" d="M300 20l44 96 88-60-6 106 106-6-60 88 96 44-96 44 60 88-106-6 6 106-88-60-44 96-44-96-88 60 6-106-106 6 60-88-96-44 96-44-60-88 106 6-6-106 88 60z"/>`,
    body: `<path fill="#2f8f88" d="${BODY}"/><path fill="#ffed00" d="M198 438l60-18 42 70-30 150h-66zM402 438l-60-18-42 70 30 150h66z"/><path fill="#fff" d="M258 420c12 32 72 32 84 0l-42 70z"/>`,
    head: head("#aaa2d8", "#948ddb"),
    hair: `<path fill="#0b1b33" d="M300 112c-92 0-128 60-122 148c2 40-4 66-12 96c30 14 62 8 74-18c-20-30-26-62-20-96c50 0 96-12 126-44c4 24 20 38 34 46c6 34 0 64-20 94c12 26 44 32 74 18c-8-30-14-56-12-96c6-88-30-148-122-148z"/>`,
    face: eyes(line("M246 256l30-8M354 256l-30-8", 8) + line("M302 290l-10 26h16", 6) + line("M268 344q30 18 66-8", 9)),
    prop: `<path fill="#6fae9d" d="M296 552c-10-76-70-100-124-84c8 60 60 92 124 84z"/><path fill="#fff" d="M304 528c6-86 64-118 128-104c-2 70-56 112-128 104z"/>${line("M300 580l2-80", 10, "#0b1b33")}<path fill="#d9663f" d="M214 560h172l-14 80H228z"/><path fill="#8c2f39" d="M200 544h200v30H200z"/>`,
  },
  kuchyn: {
    name: "Šéf společné kuchyně",
    tag: "Recept má jednu porci. Ty vaříš pro patro.",
    text: "Domů vozíš koření a recepty, které nikdo neumí vyslovit. Přátelství se podle tebe dělá u sporáku.",
    look: ["#f6f1e7", "#e7dac3", "#d5bf9b"],
    back: `<circle fill="#6fae9d" cx="300" cy="290" r="252"/>${line("M110 250q-40-50 0-100t0-100M490 250q40-50 0-100t0-100", 24, "#fff")}`,
    body: `<path fill="#5596c4" d="${BODY}"/><path fill="#fff" d="M208 470q92 40 184 0l26 170H182z"/><path fill="#fff" d="M208 474l20-46 18-4-14 64zM392 474l-20-46-18-4 14 64z"/><path fill="#d9663f" d="M244 560h112v80H244z"/>`,
    head: head("#e8875c", "#c9663a"),
    hair: `<circle fill="#4a1d3a" cx="300" cy="84" r="46"/><path fill="#4a1d3a" d="M196 262C186 156 238 112 300 112s114 44 104 150c-16-20-22-40-24-56H220c-2 16-8 36-24 56z"/><path fill="#ffed00" d="M196 186c60-34 148-34 208 0l4 40c-64-28-152-28-216 0z"/><path fill="#ffed00" d="M398 196l62-22-14 34 24 28-70-8z"/>`,
    face: eyes(line("M250 256q14-10 28 0M322 256q14-10 28 0", 7) + line("M300 290q-12 22 4 26", 6) + line("M262 330q38 42 76 0z", 8) + `<path fill="#e9998d" d="M312 350q14 34 28-10z"/>`),
    prop: `${line("M196 486q-16-20 0-40M404 486q-16-20 0-40", 12, "#fff")}<path fill="#8c2f39" d="M166 528h268v60q0 52-52 52H218q-52 0-52-52z"/><path fill="#e8bd4d" d="M142 500h316v34H142z"/><path fill="#0b1b33" d="M118 546h48v24h-48zM434 546h48v24h-48z"/>`,
  },
  slova: {
    name: "Sběratel slov",
    tag: "Osmkrát dobrý den. Pokaždé jinak.",
    text: "V každém jazyce umíš pozdravit, poděkovat a jedno slovo, které nikdo nečekal. Domů vozíš plný zápisník.",
    look: ["#eaf1f7", "#cbdcea", "#a5c0d8"],
    back: `<path fill="#e9998d" d="M70 60h300q40 0 40 40v190q0 40-40 40H180l-80 70v-70H70q-40 0-40-40V100q0-40 40-40z"/><path fill="#ffed00" d="M300 190h230q40 0 40 40v180q0 40-40 40h-10v60l-70-60H300q-40 0-40-40V230q0-40 40-40z"/>`,
    body: `<path fill="#8c2f39" d="${BODY}"/><path fill="#e9998d" d="M258 420c12 32 72 32 84 0l24 8-66 108-66-108z"/><path fill="#fff" d="M258 420c12 32 72 32 84 0l-42 74z"/>`,
    head: head("#6fae9d", "#539f8d"),
    hair: `<path fill="#004494" d="M198 268c-22-60-18-112 28-130c14-48 92-58 132-22c52-4 82 64 44 152c-10-18-16-36-18-58c-40 4-72-6-96-28c-14 24-40 34-70 32c-2 20-8 38-20 54z"/>`,
    face: `${eyes()}<circle fill="none" stroke="#0b1b33" stroke-width="8" cx="262" cy="276" r="32"/><circle fill="none" stroke="#0b1b33" stroke-width="8" cx="338" cy="276" r="32"/>${line("M294 272q6-6 12 0", 8)}${line("M300 300l-8 20h14", 6)}${line("M276 348q24 14 48 0", 8)}`,
    prop: `<path fill="#fff" d="M150 486q80-18 150 18v136q-70-30-150-12z"/><path fill="#c9e1f2" d="M450 486q-80-18-150 18v136q70-30 150-12z"/>${line("M180 526q50-8 90 10M180 560q50-8 90 10M180 594q40-8 70 6", 8, "#d9663f")}${line("M330 536q40-18 90-10M330 570q40-18 90-10M330 604q30-12 60-10", 8, "#004494")}`,
  },
};

const a = (text: string, main: TypeId, also: TypeId) => ({ text, main, also });
export const questions = [
  { q: "První hodina v cizím městě. Co uděláš?", a: [a("Jdu, dokud mě něco nezastaví.", "dobrodruh", "snilek"), a("Zeptám se lidí na jejich oblíbené místo.", "spojovatel", "slova"), a("Najdu, kde to nejlíp voní.", "kuchyn", "dobrodruh"), a("Sednu si a chvíli se jen dívám.", "snilek", "slova")] },
  { q: "Co si sbalíš navíc?", a: [a("Zápisník na nová slova.", "slova", "snilek"), a("Koření z domova.", "kuchyn", "spojovatel"), a("Nic. Nechám místo na náhodu.", "dobrodruh", "snilek"), a("Nápad, který tam rozjedu.", "menic", "spojovatel")] },
  { q: "Na koleji nikoho neznáš. Co teď?", a: [a("Navrhnu výlet hned zítra.", "dobrodruh", "menic"), a("Otevřu dveře a začnu vařit.", "kuchyn", "spojovatel"), a("Naučím se pozdravit všemi jazyky.", "slova", "spojovatel"), a("Seznámím všechny navzájem.", "spojovatel", "menic")] },
  { q: "Ujel ti poslední autobus.", a: [a("Paráda, jde se pěšky.", "dobrodruh", "menic"), a("Zjistím, kdo tu zůstal se mnou.", "spojovatel", "slova"), a("Konečně je čas na hvězdy.", "snilek", "dobrodruh"), a("Vymyslím, jak spojení zlepšit.", "menic", "slova")] },
  { q: "Neděle a venku leje.", a: [a("Plánuju příštích deset let.", "snilek", "menic"), a("Vařím pro celé patro.", "kuchyn", "spojovatel"), a("Luštím místní noviny.", "slova", "snilek"), a("Domlouvám dobrovolnický projekt.", "menic", "spojovatel")] },
  { q: "Co si z cesty přivezeš?", a: [a("Recept, který chce celá rodina.", "kuchyn", "spojovatel"), a("Slovo, které nejde přeložit.", "slova", "snilek"), a("Projekt, který pokračuje doma.", "menic", "dobrodruh"), a("Sen větší než kufr.", "snilek", "kuchyn")] },
];

/* Paper light: fibre, a lit upper-left edge and a short shadow on every cut
   shape. It lives inside the SVG, so the downloaded sticker has it too. */
export const PAPER = `<defs><filter id="cut" x="-12%" y="-12%" width="124%" height="128%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".55 .7" numOctaves="3" seed="4" result="fibre"/><feDiffuseLighting in="fibre" surfaceScale=".75" diffuseConstant="1.04" lighting-color="#fff" result="rough"><feDistantLight azimuth="235" elevation="62"/></feDiffuseLighting><feComposite in="SourceGraphic" in2="rough" operator="arithmetic" k1="1.06" result="sheet"/><feComposite in="sheet" in2="SourceAlpha" operator="in" result="sheet"/><feGaussianBlur in="SourceAlpha" stdDeviation="2.2" result="soft"/><feSpecularLighting in="soft" surfaceScale="3.2" specularConstant=".55" specularExponent="16" lighting-color="#fff" result="shine"><feDistantLight azimuth="235" elevation="48"/></feSpecularLighting><feComposite in="shine" in2="SourceAlpha" operator="in" result="edge"/><feComposite in="sheet" in2="edge" operator="arithmetic" k2="1" k3=".5" result="lit"/><feComposite in="lit" in2="SourceAlpha" operator="in" result="lit"/><feDropShadow in="SourceAlpha" dx="3" dy="7" stdDeviation="5" flood-color="#0b1b33" flood-opacity=".3" result="shadow"/><feMerge><feMergeNode in="shadow"/><feMergeNode in="lit"/></feMerge></filter></defs>`;
/** Every top-level shape becomes its own piece of cut paper. */
export const cut = (shapes: string) =>
  shapes.replace(/<(path|circle|g)(?=[ >])/g, (match, _tag, at: number) =>
    inGroup(shapes, at) ? match : `${match} filter="url(#cut)"`);
const inGroup = (markup: string, at: number) =>
  (markup.slice(0, at).match(/<g[ >]/g)?.length ?? 0) > (markup.slice(0, at).match(/<\/g>/g)?.length ?? 0);

/* Main type 2 points, the related one 1. A tie goes to the latest main choice. */
export function result(picks: number[]): TypeId {
  const ids = Object.keys(types) as TypeId[];
  const score = Object.fromEntries(ids.map((k) => [k, 0])) as Record<TypeId, number>;
  picks.forEach((i, n) => { const x = questions[n].a[i]; score[x.main] += 2; score[x.also] += 1; });
  const best = Math.max(...Object.values(score));
  const tied = ids.filter((k) => score[k] === best);
  for (let n = picks.length - 1; n >= 0; n--) {
    const { main } = questions[n].a[picks[n]];
    if (tied.includes(main)) return main;
  }
  return tied[0];
}
