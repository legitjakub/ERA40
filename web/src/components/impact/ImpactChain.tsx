"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, type CSSProperties } from "react";
import { fields } from "@/content/fields";
import { getStory } from "@/content/stories";
import { storyFilm } from "@/content/story-films";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { gsap, ScrollTrigger } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { scrollToPosition } from "@/lib/motion/scroll";
import { sceneSteps } from "@/lib/motion/steps";
import s from "./ImpactChain.module.css";

const story = getStory("ucitelka")!;
const film = storyFilm(story.id);
// Every sentence comes from this model story (stories, story-details, story-impact).
const steps = [
  { word: "Zážitek", text: "Týden ve finské škole. Počítalo se, diskutovalo a hledala se slova pro věci venku.", field: fields.sky },
  { word: "Zkušenost", text: `„${story.quote}“`, field: fields.sky },
  { word: "Změna", text: "Doma vzala jednu třídu na hodinu ven. Další pátek to zkusila znovu.", field: fields.sky },
  { word: "Dopad", text: "Dnes učí venku každý pátek. Jedna cesta tak změnila i dny dětem, které nikam nejely.", field: fields.sky },
];
const COLUMNS = 8;
const FACE = 0.38; // how high in the film the faces are

type Frame = [left: number, top: number, right: number, bottom: number, gap: number];
/** The film's window in each step, as parts of the screen. The last one splits. */
const wide: Frame[] = [[0, 0, 1, 1, 0], [0.06, 0.15, 0.44, 0.94, 0], [0.56, 0.15, 0.94, 0.94, 0], [0.06, 0.56, 0.94, 0.94, 0.02]];
// Phones: the window keeps the page's margins (Jakub 17. 12.: flush to one edge looked cut off).
const tall: Frame[] = [[0, 0, 1, 1, 0], [0.06, 0.12, 0.78, 0.52, 0], [0.22, 0.12, 0.94, 0.52, 0], [0.05, 0.6, 0.95, 0.94, 0.02]];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/*
 * Spec 022: one experience in four steps, because the value of a journey
 * starts after the return. One film, one window: it narrows, moves and in
 * the end becomes eight, the same eight windows as the stories.
 */
export function ImpactChain() {
  const root = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const reduced = usePrefersReducedMotion();

  useScene(
    () => {
      const host = root.current;
      if (reduced || !host) return;
      host.dataset.live = "";
      const stage = host.querySelector<HTMLElement>("[data-chain-stage]")!;
      const box = host.querySelector<HTMLElement>("[data-chain-film]")!;
      const view = box.firstElementChild as HTMLElement;
      const words = [...host.querySelectorAll<HTMLElement>("li")];
      const smooth = gsap.parseEase("power2.inOut");
      const draw = (progress: number) => {
        const W = stage.clientWidth, H = stage.clientHeight;
        const frames = W >= 1024 && W > H ? wide : tall;
        // Each step rests for half of its scroll.
        const at = progress * (steps.length - 1), i = Math.min(steps.length - 2, Math.floor(at));
        const t = smooth(gsap.utils.clamp(0, 1, (at - i - 0.25) / 0.5)), now = i + t;
        const [l, top, r, b, g] = frames[i].map((value, k) => mix(value, frames[i + 1][k], t));
        const width = ((r - l - g * (COLUMNS - 1)) / COLUMNS) * W;
        let path = "";
        for (let c = 0; c < COLUMNS; c++) {
          // Half a pixel of overlap hides the seams while the window is whole.
          const x = l * W + c * (width + g * W), end = x + width + (g * W < 1 ? 0.5 : 0);
          path += `M${x.toFixed(1)} ${(top * H).toFixed(1)}H${end.toFixed(1)}V${(b * H).toFixed(1)}H${x.toFixed(1)}Z`;
        }
        box.style.clipPath = `path("${path}")`;
        // What matters in the picture stays in the middle of the window.
        const filmWidth = Math.max(view.offsetWidth, (H * 16) / 9); // the sides may be cut off
        const room = (view.offsetWidth - W) / 2;
        const aim = (index: number) => {
          const [fl, , fr] = frames[index];
          return index === 0 || index === 3 ? 0 : ((fl + fr) / 2 - 0.5) * W - (film.focus - 0.5) * filmWidth;
        };
        const x = mix(aim(i), aim(i + 1), t);
        const limitLeft = l * W + room, limitRight = (r - 1) * W - room;
        const lift = (index: number) => (index === 0 ? 0 : (frames[index][1] + frames[index][3]) / 2 - FACE);
        const y = mix(lift(i), lift(i + 1), t) * H;
        const roomY = [(b - 1) * H, top * H];
        view.style.transform = `translate(calc(-50% + ${gsap.utils.clamp(limitRight, limitLeft, x).toFixed(1)}px), ${gsap.utils.clamp(roomY[0], roomY[1], y).toFixed(1)}px)`;
        // The next colour rises as one flat plane; the two never mix.
        const edge = `${(t * 100).toFixed(2)}%`;
        stage.style.background = `linear-gradient(to top, ${steps[i + 1].field} ${edge}, ${steps[i].field} ${edge})`;
        box.style.setProperty("--shade", String(Math.max(0, 1 - now * 2)));
        words.forEach((word, k) => {
          // Words come only once the window has cleared their place.
          const seen = gsap.utils.clamp(0, 1, 1 - (Math.abs(now - k) - 0.02) * 14);
          word.style.opacity = seen.toFixed(3);
          word.toggleAttribute("data-on", seen > 0.5);
          // Hidden, not only transparent: Safari on the iPhone kept faded
          // words of earlier steps painted under the current one.
          word.style.visibility = seen > 0 ? "visible" : "hidden";
          if (seen > 0) word.style.transform = `translateY(${((k - now) * 60).toFixed(1)}px)`;
        });
      };
      // Phones: the scroll picks the step, the window then moves in time (lib/motion/steps).
      const chain = sceneSteps(steps.length, draw, 1.4);
      const trigger = ScrollTrigger.create({
        trigger: host, start: "top top", end: "bottom bottom", scrub: true,
        onUpdate: (self) => chain.update(self.progress),
        onRefresh: (self) => chain.update(self.progress),
      });
      chain.update(trigger.progress);
      return () => {
        chain.kill();
        trigger.kill();
        delete host.dataset.live;
        for (const element of [stage, box, view, ...words]) element.removeAttribute("style");
        for (const word of words) word.removeAttribute("data-on");
      };
    },
    { dependencies: [reduced], scope: root },
  );

  useEffect(() => {
    const element = video.current;
    if (!element || reduced) return;
    let seen = false;
    const update = () => {
      if (seen && !document.hidden) void element.play().catch(() => {});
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
      element.pause();
    };
  }, [reduced]);

  // A keyboard must never land on a link that cannot be seen.
  function reveal() {
    const host = root.current;
    if (!host?.hasAttribute("data-live") || host.querySelector("li:last-child[data-on]")) return;
    scrollToPosition(host.getBoundingClientRect().bottom + scrollY - innerHeight, reduced);
  }

  return (
    <section ref={root} className={s.chain} aria-label="Jedna zkušenost ve čtyřech krocích" data-chain>
      <div className={s.stage} data-chain-stage>
        <div className={s.film} data-chain-film>
          <div className={s.view}>
            <Image src={film.poster} alt="" fill sizes="100vw" />
            <video ref={video} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1}>
              <source src={film.small} media="(max-width: 767px)" type="video/mp4" />
              <source src={film.large} type="video/mp4" />
            </video>
          </div>
        </div>
        <ol className={s.steps}>
          {steps.map(({ word, text }, i) => (
            <li key={word}>
              <h3>{word}</h3>
              <p>{text}</p>
              {i === 0 && <p className={s.model}>{story.name}, {story.from} – {story.to}. Modelový příběh, ilustrační záběr.</p>}
              {i === 3 && <Link href={`/pribehy/${story.id}`} onFocus={reveal}>Celý příběh</Link>}
            </li>
          ))}
        </ol>
      </div>
      {steps.map((step, k) => <i key={step.word} className={s.snap} data-snap aria-hidden="true" style={{ "--k": k } as CSSProperties} />)}
    </section>
  );
}
