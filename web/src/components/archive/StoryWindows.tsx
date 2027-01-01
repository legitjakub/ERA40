"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent } from "react";
import { Fit } from "@/components/type/Fit";
import { Key } from "@/components/type/Key";
import { firstLine, onWall as stories, stories as all } from "@/content/stories";
import { storyFilm } from "@/content/story-films";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { gsap } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { counted } from "@/lib/czech";
import { leaveFilm } from "@/lib/filmHandover";
import { arrive } from "@/lib/motion/arrive";
import { setPlace, setSound, useSound } from "@/lib/sound";
import { StoryList } from "./StoryList";
import s from "./StoryWindows.module.css";

/** A story without its own sound is quiet. */
const heard = (k: number) => (stories[k]?.sound ? stories[k].id : null);

const OPEN = 900; // same as --open in the stylesheet
const last = stories.length - 1;
const [tales, windows] = [counted(all.length, "příběhy", "příběhů"), counted(stories.length, "okna", "oken")];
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
 * the homepage a strip of eight screens; one tap goes in, the story in view
 * is the one that plays.
 * Spec 048: the wall holds the first eight; StoryList offers all of them.
 * Spec 035: on the homepage each place says hello in its own language: a greeting fills every window from edge to edge
 * and one window is always open, so the wall needs no title over it.
 */
export function StoryWindows({ chapter = false }: { chapter?: boolean }) {
  const Title = chapter ? "h2" : "h1";
  const router = useRouter();
  const reduced = usePrefersReducedMotion();
  const sound = useSound();
  const wall = useRef<HTMLOListElement>(null);
  const section = useRef<HTMLElement>(null);
  const closing = useRef(false);
  const current = useRef(-1);
  const closed = chapter ? 0 : -1;
  const [active, setActive] = useState(closed);
  const [entering, setEntering] = useState(-1);
  const [stopped, setStopped] = useState(false);
  const still = reduced || stopped;
  const phone = useSyncExternalStore(subscribe, () => matchMedia(PHONE).matches, () => false);

  useEffect(() => {
    current.current = active;
  }, [active]);

  // The phone feed snaps like Reels (StoryWindows.module.css). The page is
  // marked from here, not with :has(): Next keeps a left page hidden in the
  // document, and its feed must not make the next page snap.
  // The mark goes before any way out of the page: if the snap outlived the
  // feed for one frame, the next page would snap to its own footer.
  useEffect(() => {
    if (chapter) return;
    const root = document.documentElement;
    const leave = (event: Event) => {
      const link = (event.target as Element | null)?.closest?.("a[href]");
      if (event.type === "popstate" || (link && new URL((link as HTMLAnchorElement).href).pathname !== location.pathname))
        root.removeAttribute("data-story-feed");
    };
    root.setAttribute("data-story-feed", "");
    document.addEventListener("click", leave, true);
    addEventListener("popstate", leave);
    return () => {
      document.removeEventListener("click", leave, true);
      removeEventListener("popstate", leave);
      root.removeAttribute("data-story-feed");
    };
  }, [chapter]);

  // Jakub 17. 12.: on a computer the wheel goes through the windows one by
  // one, the way a finger goes through the phone feed. One gesture, one
  // window; past the first or the last one the page scrolls on as usual.
  useEffect(() => {
    const element = section.current;
    if (!element || phone || chapter) return;
    let lastEvent = 0, lastStep = -Infinity, before = 0, armed = true;
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || element.hasAttribute("data-entering") || Math.abs(event.deltaY) < Math.abs(event.deltaX)) return;
      // Anywhere on the screen (the header lies over the wall), while the wall fills it.
      if ((event.target as Element | null)?.closest?.("dialog") || element.getBoundingClientRect().top < -2) return;
      const now = performance.now(), size = Math.abs(event.deltaY);
      // A pause, or a fresh push during a trackpad's glide, starts a gesture.
      if (now - lastEvent > 180 || (size > before * 1.6 + 4 && now - lastStep > 320)) armed = true;
      lastEvent = now;
      before = size;
      const next = current.current + Math.sign(event.deltaY);
      if (next < -1 || next > last) {
        // The glide of the step that reached the end must not scroll the page.
        if (now - lastStep < 700) event.preventDefault();
        return;
      }
      event.preventDefault();
      if (!armed || now - lastStep < 420) return;
      armed = false;
      lastStep = now;
      current.current = next;
      setActive(next);
    };
    addEventListener("wheel", wheel, { passive: false });
    return () => removeEventListener("wheel", wheel);
  }, [chapter, phone]);

  // Reopened by the router from its cache: the wall starts closed again.
  useEffect(() => {
    return () => {
      setEntering(-1);
      setActive(closed);
    };
  }, [closed]);

  useEffect(() => {
    // The homepage has no sound (Jakub, 1 Dec 2026).
    if (!chapter && entering < 0) setPlace(heard(active));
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

  // Spec 036: on the homepage the windows grow like a skyline, each at its own
  // speed, and stand level when they arrive. Spec 038: they rise over the
  // things from the suitcase, which stand still behind them.
  useScene(
    () => {
      const element = wall.current;
      if (!chapter || !element || reduced) return;
      // The window moves inside its own column: a column that moved itself would
      // give the strip on a phone a second, vertical scroll (Jakub, 29 Dec 2026).
      const items = [...element.querySelectorAll<HTMLElement>("li > a")], ease = gsap.parseEase("power1.in");
      const chapterOf = section.current!;
      chapterOf.dataset.over = "";
      const lag = [0.1, 0.62, 0.34, 0.82, 0.48, 0.94, 0.26, 0.7];
      const settle = arrive(element, (p) => {
        section.current?.toggleAttribute("data-rising", p < 1);
        items.forEach((item, i) => { item.style.translate = p < 1 ? `0 ${(lag[i % 8] * (1 - ease(p)) * 100).toFixed(2)}%` : ""; });
      });
      return () => {
        settle();
        chapterOf.removeAttribute("data-rising");
        delete chapterOf.dataset.over;
        for (const item of items) item.style.translate = "";
      };
    },
    { dependencies: [chapter, reduced], scope: section },
  );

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
      if (!chapter) setPlace(heard(current));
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
      ref={section}
      id={chapter ? "pribehy" : undefined}
      data-section={chapter ? "lide" : undefined}
      data-part={chapter || undefined}
      data-head={chapter ? "photo" : undefined}
      data-chapter={chapter ? "03" : undefined}
      data-story-feed={chapter ? undefined : ""}
      className={s.windows}
      aria-labelledby="windows-title"
      data-skyline={chapter || undefined}
      data-active={(!phone && active >= 0) || undefined}
      data-entering={entering >= 0 || undefined}
      onPointerLeave={(event) => event.pointerType === "mouse" && entering < 0 && setActive(closed)}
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
                data-say="Pojď dál"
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
                  <Image src={film.poster} alt="" fill priority={!chapter && i < 4} sizes="(max-aspect-ratio: 5/6) 140vw, 100vw" />
                  <video src={film.small} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} />
                </span>
                {chapter
                  ? <span className={s.hello}><Fit text={story.hello} h={0} cap /></span>
                  : <span className={s.city} aria-hidden="true">{story.name}</span>}
                <span className={s.count} aria-hidden="true">{two(i + 1)} / {two(stories.length)}</span>
                <span className={s.story}>
                  {chapter && <Fit text={story.hello} h={34} cap />}
                  {!chapter && <span className={s.route}>{story.where}</span>}
                  {!chapter && <strong>{story.name}</strong>}
                  <span className={s.quote}>{chapter ? firstLine(story) : story.who}</span>
                  {chapter && <span className={s.who}><b>{story.name}</b>, {story.where}</span>}
                  <span className={`${s.enter} pill pill--yellow`}>Vstoupit do příběhu</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
      <div className={chapter ? "visually-hidden" : s.intro}>
        {!chapter && (
          // Phones: the eight places cut one after another behind the title.
          <span className={s.reel} aria-hidden="true">
            {stories.map((story, i) => (
              <span key={story.id} style={{ "--i": i } as CSSProperties}>
                <Image src={storyFilm(story.id).poster} alt="" fill sizes="(max-aspect-ratio: 5/6) 140vw, 100vw" priority={i === 0} />
                <b>{story.name}</b>
              </span>
            ))}
          </span>
        )}
        <Title id="windows-title">{chapter ? <>{tales.number} {tales.noun} z&nbsp;Evropy</> : <>{windows.number} {windows.noun}<br />do&nbsp;<Key>Evropy</Key></>}</Title>
        {!chapter && <p>{phone ? <>Posouvej dolů a&nbsp;poslouchej</> : <>Posouvej kolečkem a&nbsp;poslouchej</>}, jak to místo zní.</p>}
        {!chapter && phone && <p className={s.down} aria-hidden="true">Posuň dolů</p>}
        {!chapter && (phone || all.length > stories.length) && <StoryList />}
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
