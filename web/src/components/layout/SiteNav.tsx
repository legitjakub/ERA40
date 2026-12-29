"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { chapters } from "@/content/chapters";
import { useMotionReady } from "@/lib/gsap/useScene";
import { ScrollTrigger } from "@/lib/gsap/setup";
import { scrollToPosition } from "@/lib/motion/scroll";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { setPlace, setSound, soundState, useSound, watchSound } from "@/lib/sound";
import styles from "./SiteNav.module.css";

// The header links on wide screens.
const pages = [
  { href: "/pribehy", label: "Příběhy" },
  { href: "/40-let", label: "40 let v\u00a0pohybu" },
  { href: "/tvoje-era", label: "Jaký jsi Erasmák?" },
] as const;

// The menu: the pages and the two homepage chapters no page repeats.
const places: { href: string; label: string; section?: string }[] = [
  { href: "/pribehy", label: "Příběhy" },
  { href: "/40-let", label: "40 let v\u00a0pohybu" },
  { href: "/#mapa", label: "Mapa Evropy", section: "mapa" },
  { href: "/#cisla", label: "Erasmus v\u00a0číslech", section: "cisla" },
  { href: "/tvoje-era", label: "Jaký jsi Erasmák?" },
  { href: "/o-projektu", label: "O\u00a0výročí" },
];

// On a phone these links are in the closed menu, so nothing would load them before the click.
const ahead = ["/", "/pribehy", "/40-let", "/tvoje-era", "/zapojte-se", "/o-projektu"];

export function SiteNav() {
  const dialog = useRef<HTMLDialogElement>(null);
  const header = useRef<HTMLElement>(null);
  const ground = useRef<HTMLDivElement>(null);
  const positions = useRef<number[]>([]);
  const [active, setActive] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const reduced = usePrefersReducedMotion();
  const ready = useMotionReady();
  const pathname = usePathname();
  const router = useRouter();
  const home = pathname === "/";
  // Every page but the ones you only read stands in scenes: the header takes their ground (spec 037).
  const scenic = !["/credits", "/placeholders", "/ochrana-osobnich-udaju"].includes(pathname);
  const sound = useSound();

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
    let viewport = innerHeight;
    // Spec 035: the header takes the ground of the scene under it.
    let scenes: HTMLElement[] = [];
    // A scene of several grounds says which one is on top.
    const watch = new MutationObserver(() => schedule());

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
      if (!scenic) return;
      const line = bar.offsetHeight / 2;
      const under = scenes.findLast((scene) => {
        if (!scene.dataset.head) return false; // a passage that does not reach the header yet
        const { top, bottom } = scene.getBoundingClientRect();
        return top <= line && bottom > line;
      })?.dataset.head;
      // A road between two chapters is wide enough for the links before it is for the name.
      const road = scenes.find((scene) => scene.hasAttribute("data-right"))?.dataset.next ?? "";
      if (road !== (links.dataset.ground ?? "")) { if (road) links.dataset.ground = road; else delete links.dataset.ground; }
      if (under && under !== bar.dataset.ground) bar.dataset.ground = ground.current!.dataset.ground = under;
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
      scenes = scenic ? [...document.querySelectorAll<HTMLElement>("[data-head]")] : [];
      watch.disconnect();
      for (const scene of scenes) watch.observe(scene, { attributeFilter: ["data-head", "data-right"] });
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
      watch.disconnect();
      delete bar.dataset.light;
      delete bar.dataset.ground;
      delete field?.dataset.ground;
      delete links.dataset.ground;
    };
  }, [pathname, home, scenic, film, ready]);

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
      <header className={styles.header} ref={header} data-other={!film} data-film={film} data-home={scenic} data-hero={home && active === 0}>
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
      </header>
      <div ref={ground} className={styles.ground} aria-hidden="true" />
      <dialog id="chapter-menu" ref={dialog} className={styles.dialog} aria-labelledby="index-title" data-lenis-prevent onClose={() => setMenuOpen(false)}>
        {/* Jakub 17. 12. (second pass): less text, fewer colours. One white
            sheet, six places in one type size, one button. The only accent is
            the yellow behind the word where you are. */}
        <div className={styles.dialogInner}>
          <div className={styles.dialogTop}>
            <h2 id="index-title" className={styles.dialogTitle}>
              <span className={styles.wordmark} aria-hidden="true" />
              <span className="visually-hidden">Erasmus+ · 40 let · menu</span>
            </h2>
            <button className={styles.close} onClick={close} aria-label="Zavřít menu">
              <span className={styles.closeText}>Zavřít</span><span className={styles.cross} aria-hidden="true" />
            </button>
          </div>
          <nav aria-label="Menu" className={styles.panel} tabIndex={-1} autoFocus>
            <ul className={styles.places}>
              {places.map(({ href, label, section }) => {
                const here = section ? home && chapters[active]?.id === section : pathname === href || pathname.startsWith(href + "/");
                return (
                  <li key={href}>
                    <Link
                      href={section ? prefix + "#" + section : href}
                      onClick={section ? (event) => jump(event, chapters.findIndex(({ id }) => id === section)) : close}
                      aria-current={here ? (section ? "location" : "page") : undefined}
                    >
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <Link href="/zapojte-se" onClick={close} className={styles.share} aria-current={pathname === "/zapojte-se" ? "page" : undefined}>Sdílet svůj příběh</Link>
          </nav>
        </div>
      </dialog>
    </>
  );
}
