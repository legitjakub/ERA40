/*
 * Spec 052 · among things that are equal a finger goes sideways, in a story
 * that goes on it goes down. Calls `go` with 1 for the next and −1 for the one
 * before; a page that is being scrolled is left alone (`touch-action: pan-y`).
 */
export function sideways(host: HTMLElement, go: (step: 1 | -1) => void) {
  let start: { id: number; x: number; y: number } | null = null;
  const off = new AbortController(), { signal } = off;
  host.addEventListener("pointerdown", (event) => { start = event.pointerType === "touch" && event.isPrimary ? { id: event.pointerId, x: event.clientX, y: event.clientY } : null; }, { signal });
  host.addEventListener("pointermove", (event) => {
    if (start?.id !== event.pointerId) return;
    const dx = event.clientX - start.x, dy = event.clientY - start.y;
    if (Math.abs(dx) < 44 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    start = null;
    go(dx < 0 ? 1 : -1);
  }, { signal });
  host.addEventListener("pointercancel", () => { start = null; }, { signal });
  return () => off.abort();
}
