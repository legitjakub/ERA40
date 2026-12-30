"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap/setup";
import { chase, clamp } from "@/lib/motion/math";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import s from "./CursorWord.module.css";

/**
 * Spec 046 · a picture has no label that says what the hand can do with it.
 * Over a thing with `data-say` the word swings out from under the cursor,
 * leans against its way and settles. The cursor itself is a native one
 * (styles/tokens.css): it never waits for a script. A finger sees no word,
 * and a button that already says it needs none.
 */
export function CursorWord() {
  const root = useRef<HTMLSpanElement>(null), reduced = usePrefersReducedMotion();
  useEffect(() => {
    const tag = root.current, mouse = matchMedia("(hover: hover) and (pointer: fine)");
    if (!tag) return;
    const text = tag.firstElementChild as HTMLElement;
    const at = { x: 0, y: 0 }, to = { x: 0, y: 0 };
    let over: HTMLElement | null = null, done: HTMLElement | null = null, lean = 0, turn = 0, left = 0, wide = 0, high = 0, runs = false, still = 0;

    const tick = (_: number, delta: number) => {
      const dt = Math.min(0.034, delta / 1000);
      if (over && !over.isConnected) look(null);
      const back = to.x + 14 + wide + 10 > innerWidth, up = to.y + 24 + high + 10 > innerHeight;
      const x = to.x + (back ? -wide - 4 : 14), y = to.y + (up ? -high - 8 : 24), k = reduced ? 1 : chase(24, dt), from = at.x;
      at.x += (x - at.x) * k;
      at.y += (y - at.y) * k;
      if (tag.dataset.side !== (back ? "left" : "right")) tag.dataset.side = back ? "left" : "right";
      // It hangs: the faster the hand goes, the more it stays behind, then it swings out.
      if (!reduced) {
        turn += ((clamp((at.x - from) / dt * 0.02, -26, 26) - lean) * 190 - turn * 11) * dt;
        lean += turn * dt;
      }
      tag.style.transform = `translate3d(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px, 0) rotate(${lean.toFixed(2)}deg)`;
      if (!over && (left -= dt) <= 0) stop();
    };
    const stop = () => { runs = false; gsap.ticker.remove(tick); tag.removeAttribute("data-live"); };
    const look = (next: HTMLElement | null) => {
      if (next !== done) done = null;
      if (next === done && next) next = null;
      if (next === over) return;
      over = next;
      tag.toggleAttribute("data-open", Boolean(over));
      if (!over) { left = 0.2; return; }
      text.textContent = over.dataset.say!;
      const ground = over.closest<HTMLElement>("[data-ground]")?.dataset.ground;
      if (ground) tag.dataset.ground = ground; else delete tag.dataset.ground;
      wide = text.offsetWidth;
      high = text.offsetHeight;
      if (runs) return;
      runs = true;
      at.x = to.x + 14; at.y = to.y + 24; lean = turn = 0;
      tag.dataset.live = "";
      gsap.ticker.add(tick);
    };
    const find = (target: EventTarget | null) => (target instanceof Element && mouse.matches && !target.closest(".pill") ? target.closest<HTMLElement>("[data-say]") : null);
    const enter = (event: PointerEvent) => { if (event.pointerType !== "mouse") return look(null); to.x = event.clientX; to.y = event.clientY; look(find(event.target)); };
    const move = (event: PointerEvent) => { to.x = event.clientX; to.y = event.clientY; };
    // Taken: the word has done its work until the hand comes to another thing.
    const press = () => { const thing = over; look(null); done = thing; };
    const leave = () => look(null);
    // While the page moves the word is away; then it asks again what lies under the hand.
    const scrolled = () => {
      if (over) look(null);
      clearTimeout(still);
      still = window.setTimeout(() => look(find(document.elementFromPoint(to.x, to.y))), 160);
    };
    document.addEventListener("pointerover", enter, { passive: true });
    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerdown", press, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    addEventListener("scroll", scrolled, { passive: true });
    return () => {
      document.removeEventListener("pointerover", enter);
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerdown", press);
      document.documentElement.removeEventListener("pointerleave", leave);
      removeEventListener("scroll", scrolled);
      clearTimeout(still);
      stop();
    };
  }, [reduced]);
  return <span ref={root} className={s.word} data-cursor-word aria-hidden="true"><b /></span>;
}
