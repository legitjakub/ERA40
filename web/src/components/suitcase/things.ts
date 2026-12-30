/** Things out of a suitcase (spec 035); a story takes one in `thing.is`. Flat drawings in the manner of the quiz figures. */
export const things = {
  triangle: { name: "Trojúhelník", r: 1.1, art: '<path fill="#689f38" fill-rule="evenodd" d="M20 178V22l160 156zM56 142h62L56 82z"/><path stroke="#fff" stroke-width="6" d="M20 52h14M20 76h20M20 100h14M20 124h20M20 148h14"/>' },
  dictionary: { name: "Slovník", r: 0.92, art: '<path fill="#6434c8" d="M34 20h118a14 14 0 0 1 14 14v132a14 14 0 0 1-14 14H34z"/><path fill="#fff" d="M46 156h120v14H46z"/><path fill="#0b1b33" d="M34 20h20v160H34z"/><path fill="#ffed00" d="M74 48h74v46H74z"/><path fill="#fff" d="M74 108h74v9H74zM74 126h48v9H74z"/>' },
  key: { name: "Klíč od pokoje", r: 0.86, art: '<path fill="#004494" fill-rule="evenodd" d="M62 18a46 46 0 0 1 40 69l76 76-8 22-26-2-4-18-18-4-4-18-16-2-25-25A46 46 0 1 1 62 18zm-10 26a16 16 0 1 0 0 32 16 16 0 0 0 0-32z"/><path fill="none" stroke="#0b1b33" stroke-width="5" d="M42 68c-22 24-24 44-10 62"/><path fill="#f59d2d" d="M10 128l44-6 8 58-44 6z"/>' },
  hammer: { name: "Kladivo z\u00a0dílny", r: 1.04, art: '<path fill="#f59d2d" d="M88 74h28l6 112H82z"/><path fill="#0b1b33" d="M58 22h70c26 0 44 14 54 36-22-10-36-6-46 16H58zM22 18h32v60H22z"/>' },
  boot: { name: "Holínka", r: 1.16, art: '<path fill="#689f38" d="M62 14h66v88c0 14 52 14 54 58H62z"/><path fill="#0b1b33" d="M58 158h128v22H112l-6-8-8 8H58z"/><path fill="#fff" d="M62 14h66v16H62z"/>' },
  camera: { name: "Kamera", r: 0.96, art: '<path fill="#0b1b33" d="M16 62h38l12-24h56l12 24h50v114H16z"/><circle cx="96" cy="116" r="42" fill="#fff"/><circle cx="96" cy="116" r="30" fill="#5dbfbe"/><circle cx="96" cy="116" r="14" fill="#0b1b33"/><path fill="#e86f6f" d="M150 76h20v14h-20z"/>' },
  battery: { name: "Baterie", r: 1.0, art: '<path fill="#0b1b33" d="M78 12h44v20h30v156H48V32h30z"/><path fill="#fff" d="M60 44h80v132H60z"/><path fill="#689f38" d="M60 84l80-14v106H60z"/><path fill="#ffed00" d="M108 78l-34 52h22l-8 34 38-52h-22z"/>' },
  coffeepot: { name: "Konvička na kávu", r: 0.9, art: '<path fill="#007ac0" d="M58 100h74l16 84H42z"/><path fill="#5dbfbe" d="M48 32h84l-8 62H64L30 48z"/><path fill="#0b1b33" d="M52 92h86v12H52zM132 40h42v72h-14V56h-30zM82 12h20v16H82z"/>' },
};
export type Thing = keyof typeof things;
