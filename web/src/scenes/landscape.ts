/** Air, middle ground and foreground of one paper landscape. */
export type Look = [string, string, string];

export const looks = {
  sand: ["#f6f1e7", "#e7dac3", "#d5bf9b"],
  sky: ["#eaf1f7", "#cbdcea", "#a5c0d8"],
  clay: ["#f8ece5", "#edcfc0", "#dda88d"],
  sage: ["#ecf2eb", "#cbdccd", "#a0c0a7"],
  dusk: ["#eeecf5", "#d3cee6", "#aea5d1"],
  sun: ["#fdf6da", "#f6e195", "#efc94c"],
} satisfies Record<string, Look>;

export function makeSheet([a, b, c]: Look, photo?: string) {
  const sheet = document.createElement("div");
  sheet.className = "landscape-sheet";
  sheet.style.setProperty("--a", a);
  sheet.style.setProperty("--b", b);
  sheet.style.setProperty("--c", c);
  if (photo) {
    sheet.dataset.photo = "";
    sheet.style.setProperty("--photo", `url("${photo}")`);
    sheet.append(document.createElement("i"));
  }
  return sheet;
}

/** A new landscape rises over the current one; only two ever exist. */
export function rise(host: HTMLElement, look: Look, instant: boolean) {
  const sheet = makeSheet(look);
  host.append(sheet);
  const clear = () => {
    while (sheet.previousElementSibling) sheet.previousElementSibling.remove();
  };
  if (instant) return clear();
  sheet
    .animate([{ transform: "translateY(104%)" }, { transform: "none" }], {
      duration: 900,
      easing: "cubic-bezier(.65,0,.35,1)",
    })
    .finished.then(clear, () => {});
}

/** One of Next's own optimised sizes, for images drawn outside <Image>. */
export const sized = (src: string, width: 64 | 384 | 640 | 1080) =>
  `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=75`;
