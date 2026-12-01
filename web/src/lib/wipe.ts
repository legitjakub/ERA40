/** A flat field rises over the current one; only two ever exist. */
export function wipe(host: HTMLElement, colour: string, instant: boolean) {
  const sheet = document.createElement("div");
  sheet.style.cssText = `position:absolute;inset:0;background:${colour}`;
  host.append(sheet);
  const clear = () => {
    while (sheet.previousElementSibling) sheet.previousElementSibling.remove();
  };
  if (instant) return clear();
  sheet
    .animate([{ transform: "translateY(100%)" }, { transform: "none" }], {
      duration: 750,
      easing: "cubic-bezier(.65,0,.35,1)",
    })
    .finished.then(clear, () => {});
}
