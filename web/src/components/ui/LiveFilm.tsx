"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

/** A story's film in place of its photograph: silent, and only while it can be seen. */
export function LiveFilm({ poster, src, sizes }: { poster: string; src: string; sizes: string }) {
  const film = useRef<HTMLVideoElement>(null);
  const reduced = usePrefersReducedMotion();
  useEffect(() => {
    const video = film.current;
    if (!video || reduced) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) void video.play().catch(() => {});
      else video.pause();
    }, { threshold: 0.25 });
    observer.observe(video);
    return () => { observer.disconnect(); video.pause(); };
  }, [reduced]);
  return (
    <>
      <Image src={poster} alt="" fill sizes={sizes} />
      {!reduced && <video ref={film} src={src} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} />}
    </>
  );
}
