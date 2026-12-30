/*
 * Spec 047 · a reload keeps the reader's place. The browser returns to the old
 * position before the scenes take their full height, so now and then it landed
 * in another chapter. The place is kept for the tab only.
 */
const KEY = "era:place";
let place: number | undefined;

/** The position before the reload of this very page, once per load; 0 when there is none. */
function before() {
  if (place !== undefined) return place;
  const [entry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  place = 0;
  try {
    const [path, y] = (sessionStorage.getItem(KEY) ?? "").split(" ");
    if (entry?.type === "reload" && path === location.pathname && !location.hash) place = Number(y) || 0;
  } catch {
    /* Without storage the page starts where the browser puts it. */
  }
  return place;
}

/** Call once the scenes run; holds the old place while they grow, or until the reader moves. */
export function keepPlace() {
  const top = before();
  const intents = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
  const hold = new ResizeObserver(() => {
    if (Math.abs(top - scrollY) > 2) window.scrollTo({ top, behavior: "instant" });
  });
  const release = () => {
    hold.disconnect();
    intents.forEach((type) => removeEventListener(type, letGo));
  };
  const letGo = () => {
    place = 0;
    release();
  };
  const note = () => {
    try {
      sessionStorage.setItem(KEY, `${location.pathname} ${Math.round(scrollY)}`);
    } catch {
      /* The reload then starts where the browser puts it. */
    }
  };
  if (top) {
    intents.forEach((type) => addEventListener(type, letGo, { passive: true }));
    hold.observe(document.body);
  }
  const settled = setTimeout(letGo, 2500);
  addEventListener("pagehide", note);
  return () => {
    clearTimeout(settled);
    removeEventListener("pagehide", note);
    release();
  };
}
