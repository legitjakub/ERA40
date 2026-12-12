"use client";

import { gsap } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

/*
 * Spec 021: the film closes back into a window and the text passes it, then
 * the Trasa draws across the map. Native scroll, no pin; the window is
 * sticky. Without motion the film simply scrolls away with the opening.
 */
export function StoryDetailScene() {
  const reduced = usePrefersReducedMotion();

  useScene(
    () => {
      if (reduced) return;
      // Next keeps left pages hidden in the document: take the visible one.
      const main = [...document.querySelectorAll<HTMLElement>("main")].find((m) => m.checkVisibility());
      const inside = main?.querySelector<HTMLElement>("[data-story-inside]");
      const stage = main?.querySelector<HTMLElement>("[data-story-stage]");
      if (!main || !inside || !stage) return;
      inside.dataset.live = "";
      gsap.fromTo(stage, { "--p": 0 }, {
        "--p": 1,
        ease: "power1.inOut",
        scrollTrigger: { trigger: inside, start: "top top", end: () => `+=${innerHeight * 0.85}`, scrub: true, invalidateOnRefresh: true },
      });

      // White words leave, lifting a little, before the window starts to close
      // (it eases in), so the name never hangs half-faded over a shrinking film.
      gsap.fromTo("[data-story-words]", { opacity: 1, y: 0 }, {
        opacity: 0,
        y: () => -innerHeight * 0.04,
        ease: "power1.in",
        scrollTrigger: { trigger: inside, start: "top top", end: () => `+=${innerHeight * 0.22}`, scrub: true, invalidateOnRefresh: true },
      });

      const route = main.querySelector<SVGPathElement>("[data-route-draw]");
      if (route) {
        gsap.fromTo(route, { drawSVG: "0%" }, {
          drawSVG: "100%",
          ease: "none",
          scrollTrigger: { trigger: route.closest("figure"), start: "top 60%", end: "bottom 75%", scrub: 0.4 },
        });
      }
      return () => {
        delete inside.dataset.live;
      };
    },
    { dependencies: [reduced] },
  );

  return null;
}
