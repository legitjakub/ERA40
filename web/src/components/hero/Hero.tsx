"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Key } from "@/components/type/Key";
import { useScene } from "@/lib/gsap/useScene";
import { gsap } from "@/lib/gsap/setup";
import { useByParts } from "@/hooks/useByParts";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { DUR, EASE } from "@/lib/gsap/presets";
import { CALM, calm, opening } from "@/lib/motion/calm";
import { chase, clamp } from "@/lib/motion/math";
import { scrollToPosition } from "@/lib/motion/scroll";
import { PlayMark } from "@/components/ui/PlayMark";
import styles from "./Hero.module.css";

const base = "/media/hero/hero-";

function subscribeViewport(update: () => void) {
  const query = matchMedia("(max-width: 767px)");
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
}

const part = (p: number, a: number, b: number) => clamp((p - a) / (b - a));

/*
 * Spec 038 · the film opens like the suitcase it begins with. It stays over
 * the whole screen; the scroll stops it on the frame the reader sees, parts
 * that frame in the middle and swings both halves open, and the first scene
 * already stands behind them. A phone opens up and down.
 */
export function Hero() {
  const root = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const reduced = usePrefersReducedMotion();
  const parts = useByParts();
  const portrait = useSyncExternalStore(
    subscribeViewport,
    () => matchMedia("(max-width: 767px)").matches,
    () => true,
  );
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  // Playback rules shared by the observer, the button and the scroll scene.
  const film = useRef({ inView: true, manual: false, hold: false, sync: () => {} });
  const introDone = useRef(false);

  const previousVariant = useRef(portrait);
  useEffect(() => {
    const player = video.current;
    if (!player || previousVariant.current === portrait) return;
    previousVariant.current = portrait;
    const resume = !player.paused && !reduced;
    player.load();
    if (resume) void player.play().catch(() => {});
  }, [portrait, reduced]);

  useEffect(() => {
    const player = video.current;
    if (!player) return;
    const state = film.current;
    state.sync = () => {
      // Reduced motion: only the reader starts the film, and nothing here
      // ever starts it again (no revival from the observer).
      if (!state.inView || document.hidden || reduced || state.manual || state.hold) player.pause();
      else void player.play().catch(() => {});
    };
    const observer = new IntersectionObserver(([entry]) => {
      state.inView = entry.isIntersecting;
      state.sync();
    });
    const initial = requestAnimationFrame(() => {
      if (!player.paused && player.readyState > 2) {
        setPlaying(true);
      }
    });
    const sync = () => state.sync();
    observer.observe(player);
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelAnimationFrame(initial);
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      state.sync = () => {};
      player.pause();
    };
  }, [reduced]);

  useScene(
    () => {
      const section = root.current;
      if (reduced || !section) return;
      const one = <T extends Element = HTMLElement>(name: string) => section.querySelector<T>(`[data-${name}]`)!;
      const stage = one("stage"), frame = one("film"), copy = one("film-copy"), ui = one("film-ui"), scrims = [...section.querySelectorAll<HTMLElement>("[data-scrim]")];
      const player = one<HTMLVideoElement>("video"), poster = one<HTMLImageElement>("poster"), halves = [...section.querySelectorAll<HTMLCanvasElement>("[data-half]")];
      const upright = matchMedia("(max-width: 559px), (max-aspect-ratio: 5/6)"), swing = gsap.parseEase("power1.inOut"), state = film.current;
      section.dataset.live = "";
      const depth = parseFloat(getComputedStyle(halves[0].parentElement!).perspective) || 1100;
      let at = 0, last = -1, taken = false, intro: gsap.core.Timeline | undefined;

      /** The frame on the screen, cut in two exactly where it lies. */
      const take = () => {
        const moving = player.readyState >= 2 && player.videoWidth > 0 && getComputedStyle(player).visibility === "visible";
        const source = moving ? player : poster, sw = moving ? player.videoWidth : poster.naturalWidth, sh = moving ? player.videoHeight : poster.naturalHeight;
        const W = frame.clientWidth, H = frame.clientHeight, tall = upright.matches;
        if (!sw || !W) return false;
        const scale = Math.max(W / sw, H / sh), k = Math.min(devicePixelRatio, 2, Math.max(1, 1 / scale));
        halves.forEach((half, i) => {
          half.width = Math.ceil((tall ? W : W / 2) * k);
          half.height = Math.ceil((tall ? H / 2 : H) * k);
          half.getContext("2d")!.drawImage(source, ((W - sw * scale) * 0.5 - (tall ? 0 : (i * W) / 2)) * k, ((H - sh * scale) * 0.47 - (tall ? (i * H) / 2 : 0)) * k, sw * scale * k, sh * scale * k);
        });
        return true;
      };
      const draw = (p: number) => {
        const hold = p >= 0.14 || (state.hold && p > 0.1);
        if (hold !== state.hold) { state.hold = hold; state.sync(); }
        if (p > 0.001) intro?.progress(1);
        const gone = part(p, 0, 0.14);
        copy.style.opacity = String(1 - gone);
        copy.style.transform = gone ? `translateY(${(-6 * gone).toFixed(2)}%)` : "";
        ui.style.opacity = String(1 - part(p, 0.02, 0.14));
        for (const scrim of scrims) scrim.style.opacity = String(1 - part(p, 0.04, 0.19));
        copy.inert = ui.inert = p >= 0.14;
        if (p < 0.19) taken = false;
        else if (!taken) taken = take();
        const parted = taken && p >= 0.2;
        frame.style.opacity = parted ? "0" : ""; // the video sets its own visibility
        const axis = upright.matches ? "X" : "Y", way = axis === "X" ? -1 : 1;
        // They swing away from the reader and are gone once the eye looks along them.
        const full = 90 + (Math.atan((axis === "X" ? frame.clientHeight : frame.clientWidth) / 2 / depth) * 180) / Math.PI, angle = full * swing(part(p, 0.2, 0.98));
        halves.forEach((half, i) => {
          half.style.visibility = parted && angle < full - 0.1 ? "visible" : "hidden";
          half.style.transform = `rotate${axis}(${((i ? -way : way) * angle).toFixed(3)}deg)`;
        });
        section.toggleAttribute("data-open", p >= 0.14);
        section.toggleAttribute("data-parted", p >= 0.36); // the scene behind shows between the halves: the header stands on it
      };
      const goal = () => clamp(-section.getBoundingClientRect().top / Math.max(1, section.offsetHeight - stage.offsetHeight));
      const tick = (_: number, delta: number) => {
        const to = goal(), gap = to - at;
        const dt = Math.min(0.05, delta / 1000), next = Math.abs(gap) < 0.0006 ? to : at + gap * chase(13, dt);
        // A film that is out of sight has nothing to play; a swipe on a phone is slower than the finger.
        const away = section.getBoundingClientRect().bottom < stage.offsetHeight * 0.9;
        at = away || last < 0 ? to : parts ? calm(at, next, to, dt, CALM.film) : Math.abs(gap) > 0.9 ? to : next;
        opening.at = at;
        if (at !== last) draw((last = at));
      };
      const again = new ResizeObserver(() => { taken = false; last = -1; });
      again.observe(stage);
      // A key that reaches the words of the film brings the film back.
      const focus = () => { if (goal() > 0.1) scrollToPosition(section.getBoundingClientRect().top + scrollY, false); };
      copy.addEventListener("focusin", focus);
      ui.addEventListener("focusin", focus);

      // INTRO: once per mount, ≤ 1.85 s, after fonts (1 s timeout).
      let timeout = 0;
      if (!introDone.current && scrollY < 12 && !location.hash) {
        introDone.current = true;
        intro = gsap
          .timeline({ paused: true, defaults: { ease: EASE.out } })
          .fromTo(one("figure"), { yPercent: 105, fontVariationSettings: '"wght" 840, "wdth" 64' }, { yPercent: 0, fontVariationSettings: '"wght" 840, "wdth" 78', duration: DUR.m }, 0.05)
          .fromTo(section.querySelectorAll("[data-title-line]"), { yPercent: 115 }, { yPercent: 0, duration: DUR.m, stagger: 0.09 }, 0.18)
          .fromTo(one("label"), { opacity: 0 }, { opacity: 1, duration: DUR.s }, 0.45);
        const start = intro;
        let started = false;
        const go = (ready: boolean) => {
          if (started) return;
          started = true;
          if (ready) start.play();
          else start.progress(1);
        };
        void document.fonts?.ready.then(() => go(true));
        timeout = window.setTimeout(() => go(false), 1000);
      }
      tick(0, 16);
      gsap.ticker.add(tick);
      return () => {
        gsap.ticker.remove(tick);
        clearTimeout(timeout);
        again.disconnect();
        copy.removeEventListener("focusin", focus);
        ui.removeEventListener("focusin", focus);
        delete section.dataset.live;
        section.removeAttribute("data-open");
        section.removeAttribute("data-parted");
        opening.at = 0;
        copy.inert = ui.inert = false;
        for (const element of [copy, ui, frame, ...scrims, ...halves]) element.removeAttribute("style");
        if (state.hold) { state.hold = false; state.sync(); }
      };
    },
    { scope: root, dependencies: [reduced, parts] },
  );

  async function toggleFilm() {
    const player = video.current;
    if (!player) return;
    const state = film.current;
    if (!player.paused) {
      state.manual = true;
      player.pause();
      return;
    }
    state.manual = false;
    try {
      await player.play();
    } catch {
      // The browser may interrupt playback when visibility or motion preferences change.
    }
  }

  return (
    <section
      ref={root}
      id="hero"
      data-section="hero"
      aria-labelledby="hero-title"
      className={styles.hero}
    >
      <i data-snap data-part aria-hidden="true" />
      <div className={styles.stage} data-stage>
      <div className={styles.frame} data-film>
        <picture>
          <source media="(max-width:767px)" srcSet={base + "mobile.avif"} />
          <img
            src={base + "desktop.avif"}
            alt={
              portrait
                ? "Tři lidé při rozhovoru venku."
                : "Přátelé při večerním setkání."
            }
            fetchPriority="high"
            className={styles.media}
            data-poster
          />
        </picture>
        <video
          ref={video}
          className={styles.media}
          style={{
            visibility: (playing || !reduced) && !failed ? "visible" : "hidden",
          }}
          poster={base + (portrait ? "mobile" : "desktop") + ".avif"}
          muted
          playsInline
          loop
          autoPlay={!reduced}
          preload={reduced ? "none" : "metadata"}
          onPlaying={() => {
            setPlaying(true);
            setFailed(false);
          }}
          onPause={() => setPlaying(false)}
          onLoadedData={() => setFailed(false)}
          onError={(event) => {
            if (event.currentTarget.error) setFailed(true);
          }}
          aria-label="Film: cesta, učení a setkávání."
          aria-describedby="hero-film-description"
          data-video
        >
          <source media="(max-width:767px)" src={base + "mobile.mp4"} type="video/mp4" />
          <source media="(max-width:767px)" src={base + "mobile.webm"} type="video/webm" />
          <source src={base + "desktop.mp4"} type="video/mp4" />
          <source src={base + "desktop.webm"} type="video/webm" />
        </video>
        <div className={styles.scrim} data-scrim />
      </div>
      <div className={styles.halves} aria-hidden="true">
        <canvas data-half="a" />
        <canvas data-half="b" />
      </div>
      <div className={styles.copy} data-film-copy>
        <p className={styles.anniversary} aria-hidden="true">
          <span className={styles.figureMask}>
            <span className={styles.figure} data-figure>40</span>
          </span>
          <span className={styles.label} data-label>let Erasmu+</span>
        </p>
        <p className="visually-hidden">40 let Erasmu+</p>
        <h1 id="hero-title" className={styles.title}>
          <span>
            <span data-title-line>Některé cesty</span>
          </span>
          <span>
            <span data-title-line>změní <Key>všechno.</Key></span>
          </span>
        </h1>
        <div className={styles.actions}>
          <a className={`${styles.primary} pill pill--yellow`} href="#pribehy">
            Objev příběhy
          </a>
          <Link className={styles.history} href="/40-let">
            Jak to začalo
          </Link>
        </div>
      </div>
      <div className={styles.filmUi} data-film-ui>
        {!failed && (
          <button
            type="button"
            className={styles.toggle}
            onClick={toggleFilm}
            aria-label={playing ? "Pozastavit film" : "Přehrát film"}
            data-say={playing ? "Pauza" : "Pustit"}
            data-film-toggle
          >
            <PlayMark playing={playing} />
          </button>
        )}
      </div>
      </div>
      <p id="hero-film-description" className="visually-hidden">
        Film vypráví cestu od balení kufru přes učení a setkání až
        k předávání zkušenosti dalším lidem. Ukazuje výuku, společnou večeři, přátele, odpočinek na trávníku a ukázku
        postupu v laboratoři.
      </p>
    </section>
  );
}
