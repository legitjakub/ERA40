"use client";

import { useEffect } from "react";

/**
 * Pictures of a long page ask for themselves some screens before their scene.
 * The browser alone asks about one screen ahead, when the films of the same
 * place are on their way too: whoever scrolled fast met an empty stage. The
 * scene is watched, not the picture: one that waits under the edge of its scene
 * is cut off there and never counts as near.
 */
export function Ahead() {
  useEffect(() => {
    const scenes = new Map<Element, HTMLImageElement[]>();
    document.querySelectorAll<HTMLImageElement>('#main img[loading="lazy"]').forEach((image) => {
      const scene = image.closest("section") ?? image;
      scenes.set(scene, [...(scenes.get(scene) ?? []), image]);
    });
    const near = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        for (const image of scenes.get(target) ?? []) image.loading = "eager";
        near.unobserve(target);
      }
    }, { rootMargin: "0px 0px 500% 0px" });
    for (const scene of scenes.keys()) near.observe(scene);
    return () => near.disconnect();
  }, []);
  return null;
}
