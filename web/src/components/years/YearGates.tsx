"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, type CSSProperties, type ReactNode } from "react";
import { Film, play } from "@/components/film/Film";
import { Fit } from "@/components/type/Fit";
import { Title } from "@/components/type/Title";
import images from "@/content/media-images.json";
import { milestones } from "@/content/milestones";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { gsap, ScrollTrigger } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { pointer } from "@/lib/motion/fit";
import { byParts, CALM } from "@/lib/motion/calm";
import { follower } from "@/lib/motion/follow";
import { chase, clamp, mix } from "@/lib/motion/math";
import { scrollToPosition } from "@/lib/motion/scroll";
import s from "./YearGates.module.css";

const photo = (id: string) => images.find((one) => one.id === id)!;
/** Period photographs stand whole, illustrative ones are cut out: anybody sees which is which. */
const Cut = ({ name, alt, w, h, sizes }: { name: string; alt: string; w: number; h: number; sizes: string }) => (
  <Image src={`/media/cut/${name}.webp`} alt={alt} width={w} height={h} sizes={sizes} draggable={false} />
);
const Whole = ({ id, sizes }: { id: string; sizes: string }) => <Image src={photo(id).file} alt={photo(id).alt} fill sizes={sizes} draggable={false} />;

type Look = { ground: string; lead: string; floor: string; note?: ReactNode; figure: ReactNode };
const looks: Record<number, Look> = {
  1987: { ground: "orange", lead: "sun", floor: "blue", note: <>Evropská rada v&nbsp;Bruselu, 30.&nbsp;června 1987. <a href="https://commons.wikimedia.org/wiki/File:Bundesarchiv_B_145_Bild-F075760-0010,_Br%C3%BCssel,_Sitzung_des_Europarates.jpg">Foto A.&nbsp;Schambeck, Bundesarchiv, CC&nbsp;BY-SA&nbsp;3.0&nbsp;DE</a></>, figure: <Whole id="ar-1987-rada" sizes="(max-aspect-ratio: 5/6) 100vw, 48vw" /> },
  1998: { ground: "azure", lead: "coral", floor: "blue", figure: <Cut name="karluv-most" alt="Karlův most a Staroměstská mostecká věž" w={1700} h={700} sizes="(max-aspect-ratio: 5/6) 200vw, 100vw" /> },
  2004: { ground: "sun", lead: "violet", floor: "blue", note: "Samolepka z\u00a0letáku vlády ČR k\u00a01. květnu 2004.", figure: <Whole id="ar-2004-vitejte" sizes="(max-aspect-ratio: 5/6) 90vw, 54vw" /> },
  2007: { ground: "violet", lead: "orange", floor: "ink", figure: <Cut name="dilna" alt="Mistr ukazuje učni postup v dílně" w={1543} h={1451} sizes="(max-aspect-ratio: 5/6) 100vw, 56vw" /> },
  2014: { ground: "teal", lead: "coral", floor: "blue", note: <>Studentka Erasmu na Svalbardu, duben 2017. <a href="https://commons.wikimedia.org/wiki/File:Erasmus_students_in_Svalbard,_Norway_(P-034304-00-33).jpg">Foto I.&nbsp;A.&nbsp;Mæhlum, EU, CC&nbsp;BY&nbsp;4.0</a></>, figure: <Whole id="ar-2017-svalbard" sizes="(max-aspect-ratio: 5/6) 60vw, 34vw" /> },
  2021: { ground: "green", lead: "sun", floor: "ink", figure: <Cut name="u-reky" alt="Mladí lidé si povídají u řeky v Lisabonu" w={1225} h={1071} sizes="(max-aspect-ratio: 5/6) 100vw, 56vw" /> },
  2027: { ground: "coral", lead: "teal", floor: "ink", figure: <Cut name="oslava" alt="Přátelé s rukama nad hlavou na oslavě" w={1573} h={1700} sizes="(max-aspect-ratio: 5/6) 100vw, 60vw" /> },
};
const count = milestones.length + 1;
const FULL = 0.4; // the part of the first step in which the window opens
const PASS = 0.8; // how much a figure grows while you walk past it

/*
 * Spec 037 · the history is walked through. Every year is a gate of two
 * halves: the scroll opens it, the people beside it pass you by and the next
 * year comes from the horizon. The scene in front has a road cut in its
 * ground; the year behind it is seen through the road. The opening is a train
 * window (spec 040): it grows over the whole screen, then the road is cut in it.
 */
export function YearGates() {
  const root = useRef<HTMLElement>(null);
  /** The scene the keyboard goes to: its button takes the focus once it stands there. */
  const want = useRef(-1);
  const reduced = usePrefersReducedMotion();

  useScene(
    () => {
      const host = root.current;
      if (!host || reduced) return;
      host.dataset.live = "";
      const stage = host.querySelector<HTMLElement>("[data-stage]")!;
      const gates = [...host.querySelectorAll<HTMLElement>("[data-gate]")].map((gate) => {
        const one = (name: string) => gate.querySelector<HTMLElement>(`[data-${name}]`)!;
        return { gate, ground: gate.dataset.ground!, side: Number(gate.dataset.side), left: one("half=\"a\""), right: one("half=\"b\""), figure: gate.querySelector<HTMLElement>("[data-figure]"), film: gate.querySelector<HTMLElement>("[data-film]"), floor: one("floor"), words: one("words"), cover: one("cover"), lead: one("lead"), away: 0, rows: gate.dataset.gate === "open", outA: 0, outB: 0, mid: 0 };
      });
      const [out, both, wide, back] = ["power2.out", "power2.inOut", "power1.inOut", "back.out(1.5)"].map((name) => gsap.parseEase(name));
      const part = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
      const phone = matchMedia(byParts), way = follower(count, () => (phone.matches ? CALM.gate : 0)), lean = { x: 0, y: 0 };
      const film = host.querySelector("video");
      let W = 0, H = 0, seen = false, last = "";

      /** The ground with a road cut out of it: narrow at the horizon, as wide as the screen under your feet. */
      const road = (p: number) => {
        if (p <= 0) return "none";
        const top = H * (1 - 1.06 * out(part(p, 0, 0.55))), far = W * (0.015 + 0.66 * wide(part(p, 0.08, 1))), foot = W * 0.56, c = W / 2;
        const at = (x: number, y: number) => `${x.toFixed(1)}px ${y.toFixed(1)}px`;
        return `polygon(evenodd, 0px 0px, ${at(W, 0)}, ${at(W, H)}, ${at(0, H)}, 0px 0px, ${at(c - far, top)}, ${at(c + far, top)}, ${at(c + foot, H + 2)}, ${at(c - foot, H + 2)}, ${at(c - far, top)})`;
      };
      const place = (at: number) => {
        const i = Math.min(count - 1, Math.floor(at + 1e-4)), f = at - i, p = part(f, 0.06, 0.96);
        const state = `${at.toFixed(4)} ${lean.x.toFixed(4)} ${lean.y.toFixed(4)} ${W} ${H}`;
        play(film, seen && i === 0);
        if (state === last) return;
        last = state;
        gates.forEach((one, k) => {
          const shown = k === i || (k === i + 1 && p > 0);
          if ((one.gate.style.visibility !== "hidden") !== shown) one.gate.style.visibility = shown ? "" : "hidden";
          if (!shown) { one.words.dataset.quiet = ""; one.gate.inert = true; return; }
          const q = k === i ? p : 0, come = k === i ? 1 : p; // how far it is behind you, how near it has come
          const near = out(part(come, 0.12, 0.94)), size = mix(0.42, 1, near) * (1 + 0.3 * q), open = both(part(q, 0, 0.86));
          const far = (1 - near) * H * 0.06, dx = lean.x * -W * 0.012, dy = lean.y * -H * 0.012;
          // A year that stands beside its people comes from the middle of the horizon all the same.
          const x = dx + one.mid * (1 - near);
          one.left.style.transform = `translate3d(${(x - one.outA * open).toFixed(1)}px, ${(dy + far).toFixed(1)}px, 0) scale(${size.toFixed(4)})`;
          one.right.style.transform = `translate3d(${(x + one.outB * open).toFixed(1)}px, ${(dy + far).toFixed(1)}px, 0) scale(${size.toFixed(4)})`;
          // People jump up in front of the year; later you walk past them.
          const up = come < 1 ? 1 - back(part(come, 0.42, 0.92)) : 0, past = both(part(q, 0.02, 0.9));
          if (one.figure) one.figure.style.transform = `translate3d(${(lean.x * W * 0.024 + one.side * past * one.away).toFixed(1)}px, ${(lean.y * H * 0.012 + up * H * 0.95 + past * H * 0.34).toFixed(1)}px, 0) scale(${(1 + past * PASS).toFixed(4)})`;
          const down = 1 - out(part(come, 0.5, 0.88)) + both(part(q, 0, 0.42));
          one.floor.style.transform = `translate3d(0, ${(down * 102).toFixed(2)}%, 0)`;
          const read = out(part(come, 0.72, 1)) * (1 - part(q, 0, 0.2));
          one.words.style.opacity = read.toFixed(3);
          one.words.toggleAttribute("data-quiet", read < 0.9); // the tile of the key word waits for its words
          one.words.style.transform = `translate3d(0, ${((1 - part(come, 0.72, 1)) * 40 + part(q, 0, 0.3) * 60).toFixed(1)}px, 0)`;
          const cut = one.film ? part(q, FULL, 1) : q;
          if (one.film) {
            one.film.style.setProperty("--go", both(part(q, 0, FULL)).toFixed(4));
            one.film.style.clipPath = cut > 0 ? road(cut) : "";
          }
          one.cover.style.clipPath = one.film && cut > 0 ? "inset(100%)" : road(cut);
          one.lead.style.clipPath = road(part(cut, 0.07, 1));
          one.gate.inert = come < 0.6 || q > 0.4;
          if (want.current === k && come === 1 && q < 0.1) { want.current = -1; one.gate.querySelector("button")!.focus({ preventScroll: true }); }
        });
        const top = p > 0.56 ? gates[i + 1].ground : gates[i].film && p > FULL * 0.6 ? "photo" : gates[i].ground;
        if (stage.dataset.head !== top) stage.dataset.head = top;
      };
      const tick = (_: number, delta: number) => {
        if (!seen) return play(film, false);
        const dt = Math.min(0.05, delta / 1000), k = chase(5, dt);
        lean.x = mix(lean.x, pointer.on ? pointer.x / W - 0.5 : 0, k);
        lean.y = mix(lean.y, pointer.on ? pointer.y / H - 0.5 : 0, k);
        place(way.tick(dt));
      };
      const measure = () => {
        W = stage.clientWidth;
        H = stage.clientHeight;
        // How far a figure has to go to be out of the screen, grown as it is by then.
        for (const one of gates) {
          const { offsetLeft: x, offsetWidth: w } = one.figure ?? one.gate, grown = (w * PASS) / 2;
          one.away = (one.side > 0 ? W - x : x + w) + grown + 8;
          // The same for the two halves of the year, wherever it stands.
          const from = one.left.offsetLeft, to = one.right.offsetLeft + one.right.offsetWidth, mid = (from + to) / 2, wider = one.rows ? (to - from) * 0.65 : 0;
          one.mid = W / 2 - mid;
          one.outA = (mid + wider) * (one.rows ? 1.18 : 1.4);
          one.outB = (W - mid + wider) * (one.rows ? 1.18 : 1.4);
        }
        last = "";
        place(way.at);
      };
      const walk = ScrollTrigger.create({ trigger: host, start: "top top", end: "bottom bottom", onUpdate: ({ progress }) => way.update(progress), onRefresh: ({ progress }) => way.update(progress) });
      const size = new ResizeObserver(measure), view = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; });
      measure();
      size.observe(stage);
      view.observe(host);
      gsap.ticker.add(tick);
      return () => {
        walk.kill();
        size.disconnect();
        view.disconnect();
        gsap.ticker.remove(tick);
        delete host.dataset.live;
        stage.dataset.head = "";
        for (const { gate, left, right, figure, film, floor, words, cover, lead } of gates) {
          gate.inert = false;
          delete words.dataset.quiet;
          for (const one of [gate, left, right, figure, film, floor, words, cover, lead]) one?.removeAttribute("style");
          gate.style.setProperty("--z", String(count - gates.findIndex((other) => other.gate === gate)));
        }
      };
    },
    { dependencies: [reduced], scope: root },
  );

  const go = (index: number) => {
    const host = root.current!, live = host.dataset.live !== undefined, top = host.getBoundingClientRect().top + scrollY;
    want.current = live && index < count && host.contains(document.activeElement) ? index : -1;
    if (live) scrollToPosition(top + (index * (host.offsetHeight - innerHeight)) / (count - 1), reduced);
    else host.querySelectorAll("[data-gate]")[index]?.scrollIntoView({ behavior: "smooth" });
  };
  /** A tap makes the people jump. */
  const hop = (event: React.PointerEvent<HTMLElement>) => {
    if (reduced) return;
    event.currentTarget.firstElementChild?.animate(
      [{ transform: "none" }, { transform: "translateY(2.5%) scale(1.03, .97)", offset: 0.18 }, { transform: "translateY(-9%) scale(.985, 1.02)", offset: 0.5 }, { transform: "translateY(1.2%) scale(1.02, .98)", offset: 0.82 }, { transform: "none" }],
      { duration: 620, easing: "ease-out" },
    );
  };

  return (
    <section ref={root} className={s.years} style={{ "--steps": count } as CSSProperties}>
      <div className={s.stage} data-stage data-head="teal">
        <div className={`scene ${s.gate}`} data-gate="open" data-ground="teal" data-side="1" data-head={reduced ? "teal" : ""} style={{ "--z": count } as CSSProperties}>
          <i className={s.lead} data-lead data-ground="coral" /><i className={s.cover} data-cover />
          <h1 className="visually-hidden">40 let v&nbsp;pohybu</h1>
          <button type="button" className={s.year} onClick={() => go(1)} data-say="Projdi">
            <span className="visually-hidden">Vejít do roku 1987</span>
            <span className={s.half} data-half="a"><Fit text="40 let" h={50} /></span>
            <span className={s.half} data-half="b"><Fit text="v *pohybu*" h={46} /></span>
          </button>
          <div className={s.window} data-film="vlak"><div><Film first id="vlak" alt="Červený vlak projíždí údolím ve Švýcarsku, pohled z&nbsp;okna" aim="100% 50%" still={reduced} /></div></div>
          <i className={s.floor} data-floor data-tone="blue" />
          <div className={s.words} data-words data-tone="blue"><p>Sedm roků, které Erasmus změnily. Každý je brána, projdi jí.</p><p className={s.pick} role="group" aria-label="Vybrat rok">{milestones.map((one, k) => <button key={one.year} type="button" onClick={() => go(k + 1)}>{one.year}</button>)}</p></div>
        </div>
        {milestones.map((one, k) => {
          const look = looks[one.year], year = String(one.year), next = milestones[k + 1];
          return (
            <article key={one.year} className={`scene ${s.gate}`} data-gate={one.year} data-late={one.year > 2004 || undefined} data-ground={look.ground} data-side={[1, 1, 1, -1, -1, 1, 1][k]} data-head={reduced ? look.ground : ""} style={{ "--z": count - k - 1 } as CSSProperties}>
              <i className={s.lead} data-lead data-ground={look.lead} /><i className={s.cover} data-cover />
              <button type="button" className={s.year} onClick={() => go(k + 2)} data-say="Projdi">
                <span className="visually-hidden">{next ? `Projít do roku ${next.year}` : "Pokračovat"}</span>
                <span className={s.half} data-half="a"><Fit text={year.slice(0, 2)} h={62} digits /></span>
                <span className={s.half} data-half="b"><Fit text={year.slice(2)} h={62} digits /></span>
              </button>
              <div className={s.figure} data-figure onPointerDown={hop}><div>{look.figure}</div></div>
              <i className={s.floor} data-floor data-tone={look.floor} />
              <div className={s.words} data-words data-tone={look.floor}>
                <p className="visually-hidden">{one.year}{one.endYear ? `–${one.endYear}` : ""}</p>
                <Title wide={one.title} />
                <div className={s.note}>
                  <p>{one.text}</p>
                  {one.action && <Link className="pill" href={one.action.href}>{one.action.label}</Link>}
                  {look.note && <p className={s.credit}>{look.note}</p>}
                </div>
              </div>
            </article>
          );
        })}
      </div>
      {Array.from({ length: count }, (_, k) => <i key={k} className={s.stop} data-snap aria-hidden="true" style={{ "--k": k } as CSSProperties} />)}
    </section>
  );
}
