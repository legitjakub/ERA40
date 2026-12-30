"use client";

import { useEffect } from "react";

/**
 * Pictures of a long page ask for themselves some screens before their scene.
 * The browser alone asks about one screen ahead, when the films of the same
 * place are on their way too: whoever scrolled fast met an empty stage.
 */
export function Ahead() {
  useEffect(() => {
    const near = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        (target as HTMLImageElement).loading = "eager";
        near.unobserve(target);
      }
    }, { rootMargin: "0px 0px 500% 0px" });
    document.querySelectorAll('#main img[loading="lazy"]').forEach((image) => near.observe(image));
    return () => near.disconnect();
  }, []);
  return null;
}
