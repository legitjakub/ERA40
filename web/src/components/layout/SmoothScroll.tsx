"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useMotionReady } from "@/lib/gsap/useScene";
import { gsap, registerGsap, ScrollTrigger } from "@/lib/gsap/setup";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { keepPlace } from "@/lib/motion/place";
import { attachSmoothScroller } from "@/lib/motion/scroll";

/** What the address points at. A broken one (/#%) points at nothing. */
function named() {
  try {
    return document.getElementById(decodeURIComponent(location.hash.slice(1)));
  } catch {
    return null;
  }
}

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  const ready = useMotionReady();
  const reduced = usePrefersReducedMotion();
  const pathname = usePathname();
  useEffect(() => {
    document.documentElement.dataset.reducedMotion = String(reduced);
  }, [reduced]);
  useEffect(() => (ready ? keepPlace() : undefined), [ready, pathname]);
  useEffect(() => {
    // The exhibition needs a scroll clock; reading pages and forms use the
    // browser's native scroll, without an idle Lenis ticker or stale inertia.
    if (!ready || pathname !== "/") return;
    registerGsap();
    let alive = true;
    // The browser jumps to a chapter anchor (/#cisla) before the scenes above it
    // take their full height, one after another. Keep the chapter in place until
    // the reader scrolls on their own.
    const chapter = named()?.closest<HTMLElement>("[data-section]");
    const settle = new ResizeObserver(() => {
      const top = chapter!.getBoundingClientRect().top + scrollY;
      if (Math.abs(top - scrollY) > 2) window.scrollTo({ top, behavior: "instant" });
    });
    const intents = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    const release = () => {
      settle.disconnect();
      intents.forEach((type) => removeEventListener(type, release));
    };
    if (chapter) {
      intents.forEach((type) => addEventListener(type, release, { passive: true }));
      settle.observe(document.body);
    }
    document.fonts.ready.then(() => {
      if (alive)
        requestAnimationFrame(() => {
          if (alive) {
            ScrollTrigger.sort();
            ScrollTrigger.refresh();
          }
        });
    });
    if (reduced)
      return () => {
        alive = false;
        release();
      };
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px) and (pointer: fine)", () => {
      let disposed = false;
      let cleanup: (() => void) | undefined;
      void import("lenis").then(({ default: Lenis }) => {
        if (disposed) return;
        const lenis = new Lenis({
          lerp: 0.1,
          smoothWheel: true,
          anchors: true,
          prevent: (el) => el.closest("dialog") !== null,
        });
        const detach = attachSmoothScroller(lenis);
        const onScroll = () => ScrollTrigger.update();
        lenis.on("scroll", onScroll);
        const tick = (time: number) => lenis.raf(time * 1000);
        gsap.ticker.add(tick);
        cleanup = () => {
          gsap.ticker.remove(tick);
          detach();
          lenis.off("scroll", onScroll);
          lenis.destroy();
        };
      });
      return () => {
        disposed = true;
        cleanup?.();
      };
    });
    return () => {
      alive = false;
      release();
      mm.revert();
    };
  }, [reduced, ready, pathname]);
  return children;
}
