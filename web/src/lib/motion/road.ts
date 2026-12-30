/**
 * The next colour opens over the one before as a road from the floor to the
 * horizon (spec 036). `x` is where its foot stands, in widths of the host.
 * `done` comes once the last colour covers everything.
 */
export function openRoad(host: HTMLElement, ground: string, still: boolean, x = 0.5, { duration = 820, done }: { duration?: number; done?: () => void } = {}) {
  const sheet = document.createElement("i");
  sheet.dataset.ground = ground;
  sheet.style.cssText = "position:absolute;inset:0;background:var(--g)";
  host.append(sheet);
  const clear = () => { while (sheet.previousElementSibling) sheet.previousElementSibling.remove(); if (!sheet.nextElementSibling) done?.(); };
  if (still) return clear();
  const c = x * 100, at = (top: number, far: number, foot: number) => `polygon(${c - far}% ${top}%, ${c + far}% ${top}%, ${c + foot}% 100%, ${c - foot}% 100%)`;
  sheet
    .animate([{ clipPath: at(100, 1, 2), easing: "cubic-bezier(.3,.7,.3,1)" }, { clipPath: at(0, 9, 62), offset: 0.55, easing: "cubic-bezier(.5,0,.3,1)" }, { clipPath: at(0, 104, 120) }], { duration })
    .finished.then(clear, () => {});
}
