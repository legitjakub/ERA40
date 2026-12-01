/* Parser-blocking on purpose: the header exists in the first painted frame,
   so a cross-document view transition can keep it in place. */
(() => {
  const here = location.pathname.split("/").pop() || "index.html";
  const cur = (file) => (file === here ? ' aria-current="page"' : "");
  const forty = '<p class="forty"><b>40</b><span>let<br>1987–2027</span></p>';
  const brand = '<a class="brand" href="index.html" aria-label="Erasmus+, začátek prototypu"><span class="wordmark"></span></a>';
  const menu = [
    ["index.html", "Příběhy, které pokračují"],
    ["vyroci.html", "40 let v pohybu"],
    ["vyroci.html#kolem-nas", "Erasmus+ kolem nás"],
    ["vyroci.html#oslavte", "Oslavte to s námi"],
    ["zapojte-se.html", "Staňte se součástí příběhu"],
    ["kviz.html", "Jaký jsi Erasmák?"],
    ["vyroci.html#o-vyroci", "O výročí a partneři"],
  ];
  document.currentScript.insertAdjacentHTML("beforebegin", `
<a class="skip" href="#obsah">Přejít na obsah</a>
<header class="shell" id="shell">
  <div class="lockup">${brand}${forty}</div>
  <nav aria-label="Hlavní">
    <a href="index.html"${cur("index.html")}>Příběhy</a>
    <a href="vyroci.html"${cur("vyroci.html")}>40 let v pohybu</a>
    <a href="kviz.html"${cur("kviz.html")}>Jaký jsi Erasmák?</a>
  </nav>
  <a class="join" href="zapojte-se.html"${cur("zapojte-se.html")}>Sdílet příběh</a>
  <button type="button" class="menu-open" id="menu-open" aria-haspopup="dialog" aria-controls="menu">Menu <i aria-hidden="true"></i></button>
  <div class="years" id="years" aria-hidden="true"><i class="gone"></i><div class="track"><b class="here"></b></div></div>
</header>
<dialog class="menu" id="menu" aria-label="Menu">
  <div class="menu-in">
    <div class="menu-bar"><div class="lockup">${brand}</div><button type="button" class="menu-close" id="menu-close">Zavřít</button></div>
    <ul>${menu.map(([href, label]) => `<li><a href="${href}"${cur(href)}>${label}</a></li>`).join("")}</ul>
    <p class="window40" aria-hidden="true">40</p>
  </div>
</dialog>`);
  const dialog = document.getElementById("menu");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const close = () => {
    if (!dialog.open || dialog.classList.contains("is-closing")) return;
    dialog.classList.add("is-closing");
    setTimeout(() => { dialog.close(); dialog.classList.remove("is-closing"); }, reduced.matches ? 0 : 220);
  };
  document.getElementById("menu-open").addEventListener("click", () => dialog.showModal());
  document.getElementById("menu-close").addEventListener("click", close);
  dialog.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
  // Same page: let the browser jump to the anchor after the dialog is gone.
  dialog.querySelectorAll("a").forEach((a) => a.addEventListener("click", (e) => {
    if (new URL(a.href).pathname !== location.pathname) return;
    if (a.getAttribute("href").endsWith(here) || (here === "index.html" && a.pathname === "/")) e.preventDefault();
    dialog.close();
  }));
  const years = document.getElementById("years");
  let frame = 0, manual = null;
  const update = () => {
    frame = 0;
    const max = document.documentElement.scrollHeight - innerHeight;
    years.style.setProperty("--p", String(manual !== null ? manual : max > 4 ? Math.min(1, Math.max(0, scrollY / max)) : 0));
  };
  const schedule = () => { frame ||= requestAnimationFrame(update); };
  // Pages that do not scroll (the quiz) move the point themselves.
  window.eraProgress = (v) => { manual = v; years.classList.add("eases"); schedule(); };
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule);
  addEventListener("load", schedule);
})();
/* A new landscape layer rises over the current one; only two ever exist. */
window.eraRise = (host, [a, b, c], instant) => {
  const layer = document.createElement("div");
  layer.className = "layer";
  layer.style.cssText = `--a:${a};--b:${b};--c:${c};--cx:${30 + Math.random() * 40}%`;
  host.append(layer);
  const clear = () => { while (layer.previousElementSibling) layer.previousElementSibling.remove(); };
  if (instant || matchMedia("(prefers-reduced-motion: reduce)").matches) return clear();
  layer.animate([{ transform: "translateY(104%)" }, { transform: "none" }], { duration: 900, easing: "cubic-bezier(.65,0,.35,1)" }).finished.then(clear, () => {});
};
