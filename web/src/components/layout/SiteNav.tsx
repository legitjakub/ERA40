"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { chapters } from "@/content/chapters";
import { useMotionReady } from "@/lib/gsap/useScene";
import { ScrollTrigger } from "@/lib/gsap/setup";
import { placeAt, scrollToPosition } from "@/lib/motion/scroll";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { setPlace, setSound, soundState, useSound, useSoundHere, watchSound } from "@/lib/sound";
import { Menu } from "./Menu";
import styles from "./SiteNav.module.css";

// The header links on wide screens.
const pages = [
  { href: "/pribehy", label: "Příběhy" },
  { href: "/40-let", label: "40 let v\u00a0pohybu" },
  { href: "/tvoje-era", label: "Jaký jsi Erasmák?" },
] as const;

// On a phone these links are in the closed menu, so nothing would load them before the click.
const ahead = ["/", "/pribehy", "/40-let", "/tvoje-era", "/zapojte-se", "/o-projektu"];

export function SiteNav() {
  const dialog = useRef<HTMLDialogElement>(null);
  const header = useRef<HTMLElement>(null);
  const ground = useRef<HTMLDivElement>(null);
  const roof = useRef<HTMLElement>(null), floor = useRef<HTMLElement>(null);
  const positions = useRef<number[]>([]);
  const [active, setActive] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const reduced = usePrefersReducedMotion();
  const ready = useMotionReady();
  const pathname = usePathname();
  const router = useRouter();
  const home = pathname === "/";
  const sound = useSound(), heard = useSoundHere();

  useEffect(() => {
    if (process.env.NEXT_PUBLIC_ERA_QA === "1" || process.env.NODE_ENV === "development")
      Object.assign(window, { __sound: soundState });
    return watchSound();
  }, []);
  useEffect(() => {
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    let wait = 0;
    const load = () => { wait = window.setTimeout(() => ahead.forEach((href) => router.prefetch(href)), 600); };
    if (document.readyState === "complete") load();
    else addEventListener("load", load, { once: true });
    return () => { clearTimeout(wait); removeEventListener("load", load); };
  }, [router]);
  // A film fills the top of these pages; the header lies over it.
  const film = home || pathname.startsWith("/pribehy");
  // The stories set their own place (StoryWindows, StoryFilm); everywhere else is quiet.
  useEffect(() => {
    if (!pathname.startsWith("/pribehy")) setPlace(null);
  }, [pathname]);
  // Sound belongs to the stories only; history lost it (Jakub, 2 Dec 2026).
  const audible = pathname.startsWith("/pribehy");

  useEffect(() => {
    const bar = header.current, field = ground.current;
    if (!bar) return;
    const links = bar.lastElementChild as HTMLElement;
    let frame = 0;
    let measureFrame = 0;
    let lastChapter = -1;
    let openingEnd = 0;
    /** The film that opens takes its words away first and gives the header up as it parts (spec 038). */
    let parting: HTMLElement | null = null;
    let viewport = innerHeight;
    // Spec 035: the header takes the ground of the scene under it.
    let scenes: HTMLElement[] = [];
    // A scene of several grounds says which one is on top.
    const watch = new MutationObserver(() => schedule());

    let settle = 0;
    /** Safari on an iPhone paints the strips around the page after whatever is fixed to the edges of the
     * screen, and keeps the first colour of a scene that holds still: these two tell it the right one. */
    const edges = () => {
      if (document.querySelector("dialog[open]")) return; // the page is under it
      let low = "var(--c-ink)"; // under a film and a photo
      for (let e = document.elementFromPoint(6, innerHeight - 16) as HTMLElement | null; e && e.dataset?.head !== "photo"; e = e.parentElement) {
        const { backgroundColor } = getComputedStyle(e);
        if (backgroundColor.startsWith("rgb(")) { low = backgroundColor; break; }
      }
      roof.current!.dataset.ground = bar.dataset.ground ?? "";
      floor.current!.style.backgroundColor = low;
    };

    function update() {
      frame = 0;
      clearTimeout(settle);
      settle = window.setTimeout(edges, 160);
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
      bar.dataset.light = String(!film || (parting?.hasAttribute("data-live") ? parting.hasAttribute("data-parted") : y > openingEnd));
      bar.toggleAttribute("data-sheet", !!parting?.hasAttribute("data-open")); // the folding sheet lies over the header: nothing under it needs a shade
      const line = (bar.offsetTop + bar.offsetHeight) / 2;
      const under = scenes.findLast((scene) => {
        if (!scene.dataset.head) return false; // a passage that does not reach the header yet
        const { top, bottom } = scene.getBoundingClientRect();
        return top <= line && bottom > line;
      })?.dataset.head;
      // A road between two chapters is wide enough for the links before it is for the name.
      const road = scenes.find((scene) => scene.hasAttribute("data-right"))?.dataset.next ?? "";
      if (road !== (links.dataset.ground ?? "")) { if (road) links.dataset.ground = road; else delete links.dataset.ground; }
      if (under && under !== bar.dataset.ground) {
        bar.dataset.ground = ground.current!.dataset.ground = under;
        // Safari shows the body for a moment under a quick swipe: it has the colour of the scene, not white.
        document.body.style.backgroundColor = getComputedStyle(bar).getPropertyValue("--g");
        edges();
      }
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
      positions.current = home ? chapters.map((id) => {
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
      parting = document.querySelector<HTMLElement>("#hero[data-live]");
      openingEnd = Math.max(0, Math.min(
        viewport * 0.5, textTop - bar!.offsetTop - bar!.offsetHeight,
      ));
      // The story feed is film from the first screen to the last (Jakub
      // 17. 12.: like Reels, nothing white across the top of a story).
      const feed = pathname === "/pribehy"
        ? [...document.querySelectorAll<HTMLElement>("section[data-story-feed]")].find((e) => e.checkVisibility())
        : undefined;
      if (feed) openingEnd = feed.getBoundingClientRect().bottom + y - bar!.offsetTop - bar!.offsetHeight;
      scenes = [...document.querySelectorAll<HTMLElement>("[data-head]")];
      watch.disconnect();
      for (const scene of scenes) watch.observe(scene, { attributeFilter: ["data-head", "data-right"] });
      if (parting) watch.observe(parting, { attributeFilter: ["data-parted", "data-open"] });
      schedule();
    }
    function scheduleMeasure() {
      if (!measureFrame) measureFrame = requestAnimationFrame(measure);
    }

    scheduleMeasure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", scheduleMeasure);
    document.addEventListener("close", schedule, true); // of a dialog
    if (ready) ScrollTrigger.addEventListener("refresh", scheduleMeasure);
    const main = document.querySelector("main");
    const observer = new ResizeObserver(scheduleMeasure);
    if (main) observer.observe(main);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(settle);
      cancelAnimationFrame(measureFrame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", scheduleMeasure);
      document.removeEventListener("close", schedule, true);
      if (ready) ScrollTrigger.removeEventListener("refresh", scheduleMeasure);
      observer.disconnect();
      watch.disconnect();
      delete bar.dataset.light;
      delete bar.dataset.ground;
      document.body.style.backgroundColor = "";
      delete field?.dataset.ground;
      delete links.dataset.ground;
    };
  }, [pathname, home, film, ready]);

  function open() {
    dialog.current?.showModal();
    setMenuOpen(true);
  }
  /** To a chapter of the homepage, while the colour of the menu still covers it. */
  function jump(id: string) {
    const top = positions.current[chapters.findIndex((one) => one === id)];
    if (!Number.isFinite(top)) return;
    history.pushState(null, "", "#" + id);
    const section = document.getElementById(id);
    const pinned = section?.parentElement?.classList.contains("pin-spacer") ||
      Boolean(section?.querySelector(".pin-spacer"));
    const margin = section && !pinned
      ? Number.parseFloat(getComputedStyle(section).scrollMarginTop) || 0 : 0;
    placeAt(Math.max(0, top - margin));
  }

  function toTop(event: MouseEvent<HTMLAnchorElement>) {
    if (!home || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    event.preventDefault();
    if (location.hash) history.pushState(null, "", "/");
    scrollToPosition(0, reduced);
  }

  return (
    <>
      <header className={styles.header} ref={header} data-other={!film} data-film={film} data-hero={home && active === 0}>
        <div className={styles.lockup}>
          <Link className={styles.brand} href="/" aria-label="Erasmus+ forever – domů" onClick={toTop}>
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
            Zapojit se
          </Link>
          {audible && <button className={styles.sound} type="button" data-away={(pathname !== "/pribehy" && !heard) || undefined} aria-pressed={sound} aria-label="Zvuk" title={sound ? "Vypnout zvuk" : "Zapnout zvuk"} onClick={() => setSound(!sound)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l6-5v16l-6-5H3z" />{sound ? <path d="M16.5 8.5a5 5 0 0 1 0 7M19 5.5a9 9 0 0 1 0 13" /> : <path d="M17 9.5l5 5M22 9.5l-5 5" />}</svg>
          </button>}
          <button className={styles.menu} type="button" aria-haspopup="dialog" aria-expanded={menuOpen} aria-controls="chapter-menu" onClick={open}>
            <span className={styles.menuLabel}>Menu</span>
            <span className={styles.menuIcon} aria-hidden="true" />
          </button>
        </div>
      </header>
      <div ref={ground} className={styles.ground} aria-hidden="true" />
      <i ref={roof} className={styles.edge} aria-hidden="true" />
      <i ref={floor} className={styles.edge} aria-hidden="true" />
      <Menu dialog={dialog} open={menuOpen} home={home} at={chapters[active]} pathname={pathname} jump={jump} onClose={() => setMenuOpen(false)} />
    </>
  );
}
