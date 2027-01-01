"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { storyFilm } from "@/content/story-films";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { takeFilm } from "@/lib/filmHandover";
import { setPlace } from "@/lib/sound";
import { PlayMark } from "@/components/ui/PlayMark";
import s from "./StoryFilm.module.css";

/** The story's film fills the opening and then keeps the reader company. */
export function StoryFilm({ id, alt, sound = false, covered = false }: { id: string; alt: string; sound?: boolean; covered?: boolean }) {
  const film = storyFilm(id);
  const reduced = usePrefersReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [stopped, setStopped] = useState(false);

  // Before the first paint: the very frame the visitor just left.
  useLayoutEffect(() => {
    const taken = takeFilm(id);
    const element = video.current;
    if (!taken || !element || !box.current) return;
    const { frame, time } = taken;
    box.current.firstElementChild?.append(frame);
    const seek = () => {
      element.currentTime = time % (element.duration || 1);
    };
    const show = () => {
      if (element.currentTime > 0) frame.remove();
    };
    if (element.readyState) seek();
    else element.addEventListener("loadedmetadata", seek, { once: true });
    element.addEventListener("timeupdate", show);
    return () => {
      element.removeEventListener("loadedmetadata", seek);
      element.removeEventListener("timeupdate", show);
      frame.remove();
    };
  }, [id]);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    let seen = false;
    const update = () => {
      if (seen && !reduced && !stopped && !covered && !document.hidden) void element.play().catch(() => {});
      else element.pause();
    };
    const observer = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      update();
    });
    observer.observe(element);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [reduced, stopped, covered]);

  // The place sounds only with its opening film (Jakub, 2 Dec 2026): once
  // the opening scrolls away, or the film is stopped, the page goes quiet.
  useEffect(() => {
    const opening = box.current?.closest("[data-story-inside]")?.querySelector("[data-story-hero]");
    if (!opening || !sound || stopped || covered) {
      setPlace(null);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => setPlace(entry.intersectionRatio >= 0.4 ? id : null),
      { threshold: [0, 0.4, 1] },
    );
    observer.observe(opening);
    return () => {
      observer.disconnect();
      setPlace(null);
    };
  }, [id, sound, stopped, covered]);

  return (
    <div className={s.stage} style={{ "--focus": film.focus } as CSSProperties} data-story-stage>
      <div ref={box} className={s.film} data-story-film>
        <div className={s.view}>
        <Image src={film.poster} alt={alt} fill priority sizes="(max-aspect-ratio: 5/6) 140vw, 100vw" />
        {film.large && (
          <video ref={video} muted loop playsInline preload="auto" aria-hidden="true" tabIndex={-1}>
            <source src={film.small} media="(max-width: 767px)" type="video/mp4" />
            <source src={film.large} type="video/mp4" />
          </video>
        )}
        </div>
      </div>
      <button
        type="button"
        className={s.toggle}
        hidden={reduced || !film.large}
        aria-label={stopped ? "Pustit video" : "Zastavit video"}
        data-say={stopped ? "Pustit" : "Pauza"}
        onClick={() => setStopped(!stopped)}
      >
        <PlayMark playing={!stopped} />
      </button>
    </div>
  );
}
