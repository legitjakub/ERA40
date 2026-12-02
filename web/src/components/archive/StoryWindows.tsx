"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent } from "react";
import { stories } from "@/content/stories";
import { storyFilm } from "@/content/story-films";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { leaveFilm } from "@/lib/filmHandover";
import { setPlace, setSound, useSound } from "@/lib/sound";
import s from "./StoryWindows.module.css";

const OPEN = 900; // same as --open in the stylesheet
const last = stories.length - 1;
const PHONE = "(max-width: 1023px), (max-aspect-ratio: 1/1)";
const subscribe = (change: () => void) => {
  const query = matchMedia(PHONE);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
};
const two = (n: number) => String(n).padStart(2, "0");

/*
 * Spec 020: eight places at once, side by side. Every window looks onto a
 * film that never changes size, so opening one uncovers more of it. The
 * place under the pointer, finger or focus is the one you hear.
 * Spec 023: phones get no windows. /pribehy is a feed of eight screens,
 * the homepage a strip of eight cards; one tap goes in, the story in view
 * is the one that plays.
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
  const phone = useSyncExternalStore(subscribe, () => matchMedia(PHONE).matches, () => false);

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
    if (!element || phone) return;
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
        const turn = active >= 0 ? i === active : settled;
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
    document.addEventListener("visibilitychange", update);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [active, phone, still]);

  // Phones: the story that fills the screen is the one that plays and sounds.
  useEffect(() => {
    const element = wall.current;
    if (!element || !phone) return;
    const items = [...element.children] as HTMLElement[];
    const seen = new Map<Element, number>();
    let current = -1;
    const update = () => {
      let best = -1, most = 0.55;
      items.forEach((item, i) => {
        const part = seen.get(item) ?? 0;
        if (part > most) [best, most] = [i, part];
      });
      current = best;
      items.forEach((item, i) => {
        item.toggleAttribute("data-open", i === current);
        const video = item.querySelector("video")!;
        if (i === current && !still && !document.hidden) {
          video.preload = "auto";
          void video.play().catch(() => {});
        } else video.pause();
      });
      if (!chapter) setPlace(current < 0 ? null : stories[current].id);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) seen.set(entry.target, entry.intersectionRatio);
        update();
      },
      { threshold: [0, 0.3, 0.55, 0.75, 1] },
    );
    items.forEach((item) => observer.observe(item));
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
      items.forEach((item) => {
        item.removeAttribute("data-open");
        item.querySelector("video")?.pause();
      });
    };
  }, [chapter, phone, still]);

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
    const { id } = stories[index];
    // Phones: one tap goes in, from the very frame on screen.
    if (phone) {
      const video = event.currentTarget.querySelector("video");
      if (reduced) return;
      event.preventDefault();
      if (video) leaveFilm(id, video);
      router.push(`/pribehy/${id}`);
      return;
    }
    // The first click on a closed window opens it, the second one goes in.
    if (index !== active) {
      event.preventDefault();
      setActive(index);
      return;
    }
    const video = event.currentTarget.querySelector("video");
    if (reduced) return;
    event.preventDefault();
    setEntering(index);
    setTimeout(() => {
      if (video) leaveFilm(id, video);
      router.push(`/pribehy/${id}`);
    }, OPEN);
  }

  const columns = phone ? "" : stories
    .map((_, i) => (entering >= 0 ? (i === entering ? "1fr" : "0fr") : i === active ? "var(--wide)" : "1fr"))
    .join(" ");

  return (
    <section
      id={chapter ? "pribehy" : undefined}
      data-section={chapter ? "lide" : undefined}
      data-chapter={chapter ? "04" : undefined}
      data-story-feed={chapter ? undefined : ""}
      className={s.windows}
      aria-labelledby="windows-title"
      data-active={(!phone && active >= 0) || undefined}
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
                onPointerEnter={(event) => !phone && event.pointerType === "mouse" && entering < 0 && setActive(i)}
                onFocus={(event) => !phone && event.currentTarget.matches(":focus-visible") && entering < 0 && setActive(i)}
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
                <span className={s.count} aria-hidden="true">
                  {two(i + 1)} / {two(stories.length)}
                  <i>{stories.map((other, k) => <b key={other.id} data-here={k === i || undefined} />)}</i>
                </span>
                <span className={s.story}>
                  <span className={s.route}>{story.from} → {story.to}, {story.year}</span>
                  <strong>{story.name}</strong>
                  <span className={s.quote}>„{story.quote}“</span>
                  <span className={`${s.enter} pill pill--yellow`}>Vstoupit do příběhu</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
      <div className={s.intro}>
        {!chapter && (
          // Phones: the eight places cut one after another behind the title.
          <span className={s.reel} aria-hidden="true">
            {stories.map((story, i) => (
              <span key={story.id} style={{ "--i": i } as CSSProperties}>
                <Image src={storyFilm(story.id).poster} alt="" fill sizes="100vw" priority={i === 0} />
                <b>{story.to}</b>
              </span>
            ))}
          </span>
        )}
        {chapter && <p className={`chapter-kicker ${s.kicker}`}>04 · Příběhy</p>}
        <Title id="windows-title" className={chapter ? "chapter-title" : undefined}>{chapter ? <>Osm cest.<br />Spousta začátků.</> : <>Osm oken<br />do&nbsp;Evropy</>}</Title>
        <p>{chapter ? <>Osm modelových příběhů. {phone ? <>Posuň prstem a&nbsp;klepni na příběh.</> : <>Otevři okno a&nbsp;vejdi dovnitř.</>}</> : <>{phone ? <>Posouvej dolů a&nbsp;poslouchej</> : <>Otevři okno a&nbsp;poslouchej</>}, jak to místo zní.</>}</p>
        {!chapter && phone && <p className={s.down} aria-hidden="true">Posuň dolů</p>}
        {!chapter && !sound && (
          <button type="button" className="pill pill--yellow pill--plain" onClick={() => setSound(true)}>
            Zapnout zvuk
          </button>
        )}
      </div>
      <button type="button" className={`${s.pause} pill pill--plain`} aria-pressed={stopped} onClick={() => setStopped(!stopped)} hidden={reduced}>
        {stopped ? "Pustit záběry" : "Zastavit záběry"}
      </button>
    </section>
  );
}
