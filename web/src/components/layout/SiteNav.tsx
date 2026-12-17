"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { chapters } from "@/content/chapters";
import { useMotionReady } from "@/lib/gsap/useScene";
import { ScrollTrigger } from "@/lib/gsap/setup";
import { scrollToPosition } from "@/lib/motion/scroll";
import {
  setReduceMotionPreference,
  usePrefersReducedMotion,
} from "@/hooks/usePrefersReducedMotion";
import { setPlace, setSound, soundState, useSound, watchSound } from "@/lib/sound";
import styles from "./SiteNav.module.css";

// The key pages only; "Sdílet příběh" is the button under them.
const pages = [
  { href: "/pribehy", label: "Příběhy" },
  { href: "/40-let", label: "40 let v\u00a0pohybu" },
  { href: "/tvoje-era", label: "Jaký jsi Erasmák?" },
  { href: "/o-projektu", label: "O\u00a0výročí" },
] as const;

export function SiteNav() {
  const dialog = useRef<HTMLDialogElement>(null);
  const header = useRef<HTMLElement>(null);
  const progress = useRef<HTMLDivElement>(null);
  const positions = useRef<number[]>([]);
  const [active, setActive] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const reduced = usePrefersReducedMotion();
  const ready = useMotionReady();
  const pathname = usePathname();
  const home = pathname === "/";
  const sound = useSound();

  useEffect(() => {
    if (process.env.NEXT_PUBLIC_ERA_QA === "1" || process.env.NODE_ENV === "development")
      Object.assign(window, { __sound: soundState });
    return watchSound();
  }, []);
  // A film fills the top of these pages; the header lies over it.
  const film = home || pathname.startsWith("/pribehy");
  // The stories set their own place (StoryWindows, StoryFilm); everywhere else is quiet.
  useEffect(() => {
    if (!pathname.startsWith("/pribehy")) setPlace(null);
  }, [pathname]);
  // Sound belongs to the stories only; history lost it (Jakub, 2 Dec 2026).
  const audible = pathname.startsWith("/pribehy");

  useEffect(() => {
    const bar = header.current;
    if (!bar) return;
    let frame = 0;
    let measureFrame = 0;
    let lastChapter = -1;
    let maxScroll = 1;
    let openingEnd = 0;
    let viewport = innerHeight;

    function update() {
      frame = 0;
      if (!bar) return;
      const y = Math.max(0, window.scrollY);
      if (home) {
        const next = Math.max(0, positions.current.findLastIndex(
          (top) => top <= y + viewport * 0.4,
        ));
        if (next !== lastChapter) {
          lastChapter = next;
          setActive(next);
        }
      }
      bar.dataset.light = String(!film || y > openingEnd);
      progress.current?.style.setProperty(
        "--progress", String(Math.min(1, y / maxScroll)),
      );
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    function measure() {
      measureFrame = 0;
      viewport = innerHeight;
      const y = window.scrollY;
      // A pinned section moves independently of the document. Its spacer
      // stays in normal flow and is the stable source for navigation.
      positions.current = home ? chapters.map(({ id }) => {
        const section = document.getElementById(id);
        const anchor = section?.parentElement?.classList.contains("pin-spacer")
          ? section.parentElement : section;
        return anchor ? anchor.getBoundingClientRect().top + y : Infinity;
      }) : [];
      // Over the film the header stays transparent only until the first line
      // of the opening reaches it.
      const copy = home
        ? document.querySelector<HTMLElement>("#hero [data-film-copy]") : null;
      const heroTop = positions.current[0];
      const textTop = copy && Number.isFinite(heroTop)
        ? heroTop + copy.offsetTop : Infinity;
      openingEnd = Math.max(0, Math.min(
        viewport * 0.5, textTop - bar!.offsetHeight,
      ));
      // The story feed is film from the first screen to the last (Jakub
      // 17. 12.: like Reels, nothing white across the top of a story).
      const feed = pathname === "/pribehy"
        ? [...document.querySelectorAll<HTMLElement>("section[data-story-feed]")].find((e) => e.checkVisibility())
        : undefined;
      if (feed) openingEnd = feed.getBoundingClientRect().bottom + y - bar!.offsetHeight;
      maxScroll = Math.max(1, document.documentElement.scrollHeight - viewport);
      schedule();
    }
    function scheduleMeasure() {
      if (!measureFrame) measureFrame = requestAnimationFrame(measure);
    }

    scheduleMeasure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", scheduleMeasure);
    if (ready) ScrollTrigger.addEventListener("refresh", scheduleMeasure);
    const main = document.querySelector("main");
    const observer = new ResizeObserver(scheduleMeasure);
    if (main) observer.observe(main);
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(measureFrame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", scheduleMeasure);
      if (ready) ScrollTrigger.removeEventListener("refresh", scheduleMeasure);
      observer.disconnect();
      delete bar.dataset.light;
    };
  }, [pathname, home, film, ready]);

  function close() {
    dialog.current?.close();
    setMenuOpen(false);
  }
  function open() {
    dialog.current?.showModal();
    setMenuOpen(true);
  }
  function jump(event: MouseEvent<HTMLAnchorElement>, index: number) {
    close();
    if (!home || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    const top = positions.current[index];
    if (!Number.isFinite(top)) return;
    event.preventDefault();
    // Lenis also handles anchors on window. Do not let it start a second
    // scroll from the pinned element's transformed bounding box.
    event.stopPropagation();
    history.pushState(null, "", "#" + chapters[index].id);
    const section = document.getElementById(chapters[index].id);
    const pinned = section?.parentElement?.classList.contains("pin-spacer") ||
      Boolean(section?.querySelector(".pin-spacer"));
    const margin = section && !pinned
      ? Number.parseFloat(getComputedStyle(section).scrollMarginTop) || 0 : 0;
    scrollToPosition(Math.max(0, top - margin), reduced);
  }

  function toTop(event: MouseEvent<HTMLAnchorElement>) {
    if (!home || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    event.preventDefault();
    if (location.hash) history.pushState(null, "", "/");
    scrollToPosition(0, reduced);
  }

  const prefix = home ? "" : "/";
  return (
    <>
      <header className={styles.header} ref={header} data-other={!film} data-film={film} data-hero={home && active === 0}>
        <div className={styles.lockup}>
          <Link className={styles.brand} href="/" aria-label="Erasmus+ navždy – domů" onClick={toTop}>
            <span className={styles.wordmark} />
          </Link>
          <p className={styles.forty}>
            <span className={styles.fortyNumber}>40</span>
            <span className={styles.fortyMeta}>
              <span>let</span>
              <span className={styles.years}>1987–2027</span>
            </span>
          </p>
        </div>
        <div className={styles.right}>
          <nav className={styles.links} aria-label="Hlavní">
            {pages.slice(0, 3).map(({ href, label }) => (
              <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>{label}</Link>
            ))}
          </nav>
          <Link href="/zapojte-se" className={styles.cta} aria-current={pathname === "/zapojte-se" ? "page" : undefined}>
            Sdílet příběh
          </Link>
          {audible && <button className={styles.sound} type="button" aria-pressed={sound} aria-label="Zvuk" title={sound ? "Vypnout zvuk" : "Zapnout zvuk"} onClick={() => setSound(!sound)}>
            <span aria-hidden="true"><i /><i /><i /><i /></span>
          </button>}
          <button className={styles.menu} type="button" aria-haspopup="dialog" aria-expanded={menuOpen} aria-controls="chapter-menu" onClick={open}>
            <span className={styles.menuLabel}>Menu</span>
            <span className={styles.menuIcon} aria-hidden="true" />
          </button>
        </div>
        <div className={styles.progress} ref={progress} aria-hidden="true">
          <span className={styles.travelled} />
          <span className={styles.here}><span /></span>
        </div>
      </header>
      <dialog id="chapter-menu" ref={dialog} className={styles.dialog} aria-labelledby="index-title" data-lenis-prevent onClose={() => setMenuOpen(false)}>
        {/* Jakub 17. 12.: no numbers, notes or arrows. The pages, then the
            homepage as the Trasa you travel: solid behind you, the yellow
            station where you are, dotted ahead. */}
        <div className={styles.dialogInner}>
          <div className={styles.dialogTop}>
            <h2 id="index-title" className={styles.dialogTitle}>
              <span className={styles.wordmark} aria-hidden="true" />
              <span className="visually-hidden">Erasmus+ · 40 let · menu</span>
            </h2>
            <button className={styles.close} onClick={close} aria-label="Zavřít menu" autoFocus>
              <span className={styles.closeText}>Zavřít</span><span className={styles.cross} aria-hidden="true" />
            </button>
          </div>
          <div className={styles.panel}>
            <nav aria-label="Stránky" className={styles.pagesNav}>
              <ul className={styles.pages}>
                {pages.map(({ href, label }) => (
                  <li key={href}>
                    <Link href={href} onClick={close} aria-current={pathname === href || pathname.startsWith(href + "/") ? "page" : undefined}>{label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
            <nav aria-labelledby="route-title" className={styles.route}>
              <p id="route-title" className={styles.routeTitle}>Úvodní stránka</p>
              <ol className={styles.stops} data-home={home || undefined}>
                {chapters.map(({ id, menu }, i) => (
                  <li key={id} data-state={!home ? undefined : i < active ? "past" : i === active ? "now" : "next"}>
                    <Link href={prefix + "#" + id} onClick={(event) => jump(event, i)} aria-current={home && i === active ? "location" : undefined}>{menu}</Link>
                  </li>
                ))}
              </ol>
            </nav>
          </div>
          <div className={styles.dialogBottom}>
            <Link href="/zapojte-se" onClick={close} className={styles.share} aria-current={pathname === "/zapojte-se" ? "page" : undefined}>Sdílet svůj příběh</Link>
            <label className={styles.pref}>
              <input type="checkbox" role="switch" checked={reduced} onChange={(event) => setReduceMotionPreference(event.target.checked)} />
              Omezit pohyb
            </label>
          </div>
        </div>
      </dialog>
    </>
  );
}
