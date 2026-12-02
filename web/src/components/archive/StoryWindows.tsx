"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { stories } from "@/content/stories";
import { storyFilm } from "@/content/story-films";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { leaveFilm } from "@/lib/filmHandover";
import { setPlace, setSound, useSound } from "@/lib/sound";
import s from "./StoryWindows.module.css";

const OPEN = 900; // same as --open in the stylesheet
const last = stories.length - 1;

/*
 * Spec 020: eight places at once, side by side. Every window looks onto a
 * film that never changes size, so opening one uncovers more of it. The
 * place under the pointer, finger or focus is the one you hear.
 */
export function StoryWindows({ chapter = false }: { chapter?: boolean }) {
  const Title = chapter ? "h2" : "h1";
  const router = useRouter();
  const reduced = usePrefersReducedMotion();
  const sound = useSound();
  const wall = useRef<HTMLOListElement>(null);
  const closing = useRef(false);
  const [active, setActive] = useState(-1);
  const [entering, setEntering] = useState(-1);
  const [stopped, setStopped] = useState(false);
  const still = reduced || stopped;

  // Reopened by the router from its cache: the wall starts closed again.
  useEffect(() => {
    return () => {
      setEntering(-1);
      setActive(-1);
    };
  }, []);

  useEffect(() => {
    // The homepage has no sound (Jakub, 1 Dec 2026).
    if (!chapter && entering < 0) setPlace(active < 0 ? null : stories[active].id);
  }, [active, chapter, entering]);

  // Films play only while the wall is on screen. The closed wall plays all
  // eight; an open window plays alone, because eight films at once hold the
  // browser at 30 fps and the opening has to be smooth. Phones play the open one.
  useEffect(() => {
    const element = wall.current;
    if (!element) return;
    const phone = matchMedia("(max-width: 1023px), (max-aspect-ratio: 1/1)");
    let seen = false;
    // Only after closing do the others wait until the windows stop moving.
    let settled = !closing.current;
    closing.current = active >= 0;
    const timer = setTimeout(() => {
      closing.current = active >= 0;
      settled = true;
      update();
    }, OPEN);
    const update = () => {
      element.querySelectorAll("video").forEach((video, i) => {
        const turn = active >= 0 ? i === active : settled && !phone.matches;
        if (seen && !still && !document.hidden && turn) {
          video.preload = "auto";
          void video.play().catch(() => {});
        } else video.pause();
      });
    };
    const observer = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      update();
    });
    observer.observe(element);
    phone.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
      phone.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, [active, still]);

  // The view through the windows shifts a little, like leaning to one side.
  useEffect(() => {
    const element = wall.current;
    if (!element || still || !matchMedia("(hover: hover)").matches) return;
    // Set on each view: a variable on the wall restyles every word in it.
    const views = [...element.querySelectorAll<HTMLElement>("li > a > span:first-child")];
    let frame = 0, target = 0, now = 0;
    const step = () => {
      now += (target - now) * 0.08;
      for (const view of views) view.style.setProperty("--lean", now.toFixed(4));
      frame = Math.abs(target - now) > 0.001 ? requestAnimationFrame(step) : 0;
    };
    const move = (event: PointerEvent) => {
      target = event.clientX / innerWidth - 0.5;
      frame ||= requestAnimationFrame(step);
    };
    element.addEventListener("pointermove", move);
    return () => {
      element.removeEventListener("pointermove", move);
      cancelAnimationFrame(frame);
      for (const view of views) view.style.removeProperty("--lean");
    };
  }, [still]);

  function enter(event: MouseEvent<HTMLAnchorElement>, index: number) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (entering >= 0) return event.preventDefault();
    // The first tap on a closed window opens it, the second one goes in.
    if (index !== active) {
      event.preventDefault();
      setActive(index);
      return;
    }
    const { id } = stories[index];
    const video = event.currentTarget.querySelector("video");
    if (reduced) return;
    event.preventDefault();
    setEntering(index);
    setTimeout(() => {
      if (video) leaveFilm(id, video);
      router.push(`/pribehy/${id}`);
    }, OPEN);
  }

  const columns = stories
    .map((_, i) => (entering >= 0 ? (i === entering ? "1fr" : "0fr") : i === active ? "var(--wide)" : "1fr"))
    .join(" ");

  return (
    <section
      id={chapter ? "pribehy" : undefined}
      data-section={chapter ? "lide" : undefined}
      data-chapter={chapter ? "04" : undefined}
      className={s.windows}
      aria-labelledby="windows-title"
      data-active={active >= 0 || undefined}
      data-entering={entering >= 0 || undefined}
      onPointerLeave={(event) => event.pointerType === "mouse" && entering < 0 && setActive(-1)}
    >
      <ol ref={wall} className={s.wall} style={{ "--tracks": columns } as CSSProperties}>
        {stories.map((story, i) => {
          const film = storyFilm(story.id);
          const open = i === active;
          return (
            <li key={story.id} data-open={open || undefined} data-full={i === entering || undefined}>
              <Link
                href={`/pribehy/${story.id}`}
                prefetch={open ? true : undefined}
                className={s.window}
                style={{ "--focus": film.focus } as CSSProperties}
                onPointerEnter={(event) => event.pointerType === "mouse" && entering < 0 && setActive(i)}
                onFocus={(event) => event.currentTarget.matches(":focus-visible") && entering < 0 && setActive(i)}
                onKeyDown={(event) => {
                  const next = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: last }[event.key];
                  if (next === undefined || next < 0 || next > last) return;
                  event.preventDefault();
                  wall.current?.querySelectorAll("a")[next].focus();
                }}
                onClick={(event) => enter(event, i)}
              >
                <span className={s.view}>
                  <Image src={film.poster} alt="" fill priority={!chapter && i < 4} sizes="100vw" />
                  <video src={film.small} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} />
                </span>
                <span className={s.city} aria-hidden="true">{story.to}</span>
                <span className={s.story}>
                  <span className={s.route}>{story.from} → {story.to}, {story.year}</span>
                  <strong>{story.name}</strong>
                  <span className={s.quote}>„{story.quote}“</span>
                  <span className={s.enter}>Vstoupit do příběhu</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
      <div className={s.intro}>
        <Title id="windows-title">{chapter ? <>Osm cest.<br />Spousta začátků.</> : <>Osm oken<br />do&nbsp;Evropy</>}</Title>
        <p>{chapter ? <>Osm modelových příběhů. Otevři okno a&nbsp;vejdi dovnitř.</> : <>Otevři okno a&nbsp;poslouchej, jak to místo zní.</>}</p>
        {!chapter && !sound && (
          <button type="button" onClick={() => setSound(true)}>
            Zapnout zvuk
          </button>
        )}
      </div>
      <button type="button" className={s.pause} aria-pressed={stopped} onClick={() => setStopped(!stopped)} hidden={reduced}>
        {stopped ? "Pustit záběry" : "Zastavit záběry"}
      </button>
    </section>
  );
}
