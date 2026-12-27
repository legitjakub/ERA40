"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getStory } from "@/content/stories";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { gsap, ScrollTrigger } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { scrollToPosition } from "@/lib/motion/scroll";
import s from "./OnwardLine.module.css";

type Stop = { id: string; x: number; y: number; r: number; side?: 1 | -1; place?: "route" | "to" };
type Layout = { box: [number, number, number, number]; d: string; stops: Stop[]; end: { x: number; y: number; r: number }; zoom: number };
/** One line, one loop, the stories on the way and the empty circle at the end. */
const LAYOUTS: Record<"wide" | "tall", Layout> = {
  wide: {
    box: [0, 0, 1600, 900],
    d: "M180 470 C330 470 480 580 650 510 C711 485 760 461 760 400 C760 339 711 290 650 290 C589 290 540 339 540 400 C540 490 600 550 720 580 C800 600 860 640 930 640 C1010 640 1080 580 1150 560 C1210 545 1260 470 1305 448",
    stops: [{ id: "ucitelka", x: 180, y: 470, r: 82 }, { id: "valencie", x: 930, y: 640, r: 58 }, { id: "porto-sos", x: 1150, y: 560, r: 58 }],
    end: { x: 1410, y: 410, r: 112 },
    zoom: 0.35,
  },
  tall: {
    box: [0, 0, 400, 1420],
    d: "M110 330 C110 450 120 560 210 560 C260 560 300 600 300 650 C300 700 260 740 210 740 C160 740 120 700 120 650 C120 590 200 540 260 570 C340 610 330 760 300 850 C280 920 110 900 110 960 C110 1030 200 1040 200 1068",
    stops: [{ id: "ucitelka", x: 110, y: 330, r: 62, side: 1 }, { id: "valencie", x: 300, y: 850, r: 44, side: -1, place: "to" }, { id: "porto-sos", x: 110, y: 960, r: 44, side: 1, place: "to" }],
    end: { x: 200, y: 1150, r: 82 },
    zoom: 0.12,
  },
};
// The year from the 39th to the 40th birthday: 87/327/EEC was adopted on 15 June 1987.
const FROM = Date.UTC(2026, 5, 15), BORN = Date.UTC(2027, 5, 15), DAY = 864e5;
const say = (n: number) => (n === 1 ? "den" : n > 1 && n < 5 ? "dny" : "dní");
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));

/*
 * Spec 032 · Linka, in place of "Další tečka je tvoje" and the countdown of
 * dots. Reference Tom Miller, Codrops ScrollMap: the line draws and its head
 * runs linearly with the scroll, the camera follows the head (quickTo 1 s
 * expo) and zooms in and out again. Here the line leaves Jana's circle, makes
 * one loop, passes two more stories and ends at the empty circle "Tvůj
 * příběh"; its ring is the year to the fortieth birthday, a day more each night.
 */
export function OnwardLine() {
  const root = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();
  const [tall, setTall] = useState(false);
  const [days, setDays] = useState<number | null>(null);
  const layout = LAYOUTS[tall ? "tall" : "wide"], [, , bw, bh] = layout.box, end = layout.end, ringR = end.r + 16, ringLen = 2 * Math.PI * ringR;
  const done = days === null ? 0 : clamp01(1 - days / Math.round((BORN - FROM) / DAY));

  // The phone and the date belong to the visitor, so both are read in the browser.
  useEffect(() => {
    const phone = matchMedia("(max-width: 767px)");
    const read = () => {
      setTall(phone.matches);
      const now = new Date();
      setDays(Math.max(0, Math.round((BORN - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / DAY)));
    };
    read();
    const timer = setInterval(read, 60_000);
    phone.addEventListener("change", read);
    return () => { clearInterval(timer); phone.removeEventListener("change", read); };
  }, []);

  useScene(
    () => {
      const host = root.current;
      if (!host || reduced) return;
      host.dataset.live = "";
      const stage = host.querySelector<HTMLElement>("[data-line-stage]")!, svg = stage.querySelector("svg")!;
      const cam = svg.querySelector<SVGGElement>("[data-cam]")!, path = svg.querySelector<SVGPathElement>("[data-route]")!;
      const head = svg.querySelector<SVGCircleElement>("[data-head]")!, goal = svg.querySelector<SVGGElement>("[data-goal]")!;
      const words = host.querySelector<HTMLElement>("[data-line-words]")!, call = host.querySelector<HTMLElement>("[data-line-call]")!;
      const L = path.getTotalLength(), centre = { x: bw / 2, y: bh / 2 };
      path.style.strokeDasharray = `${L} ${L}`;
      const sine = gsap.parseEase("sine.inOut");
      const camera = { x: centre.x, y: centre.y }, lean = { x: 0, y: 0 }, pull = { x: 0, y: 0 };
      const toX = gsap.quickTo(camera, "x", { duration: 1, ease: "expo" }), toY = gsap.quickTo(camera, "y", { duration: 1, ease: "expo" });
      const leanX = gsap.quickTo(lean, "x", { duration: 1.2, ease: "power3.out" }), leanY = gsap.quickTo(lean, "y", { duration: 1.2, ease: "power3.out" });
      const pullX = gsap.quickTo(pull, "x", { duration: 0.9, ease: "elastic.out(1, 0.5)" }), pullY = gsap.quickTo(pull, "y", { duration: 0.9, ease: "elastic.out(1, 0.5)" });
      // On the phone the drawing is taller than the screen: the camera starts at its top.
      const half = (scale: number) => { const m = svg.getScreenCTM(); return m ? stage.clientHeight / 2 / m.d / scale : centre.y; };
      if (tall) camera.y = half(1);
      let arrived = false, opening = true;
      const draw = (p: number) => {
        const d = seg(p, 0.04, 0.9), at = path.getPointAtLength(L * d);
        path.style.strokeDashoffset = `${(L * (1 - d)).toFixed(1)}`;
        head.setAttribute("cx", at.x.toFixed(1));
        head.setAttribute("cy", at.y.toFixed(1));
        head.style.opacity = d > 0.995 ? "0" : "1";
        // In over 15 % of the scene, hold, out again before the end, as the reference.
        const scale = 1 + layout.zoom * (sine(seg(p, 0, 0.15)) - sine(seg(p, 0.74, 0.9)));
        if (tall) { toX(centre.x); toY(gsap.utils.clamp(half(scale), bh - half(scale), at.y)); }
        else { const f = (scale - 1) / layout.zoom; toX(centre.x + (at.x - centre.x) * f); toY(centre.y + (at.y - centre.y) * f); }
        const k = centre.x * 0.04;
        cam.setAttribute("transform", `translate(${(centre.x - lean.x * k).toFixed(2)} ${(centre.y - lean.y * k).toFixed(2)}) scale(${scale.toFixed(4)}) translate(${(-camera.x).toFixed(2)} ${(-camera.y).toFixed(2)})`);
        goal.setAttribute("transform", `translate(${pull.x.toFixed(2)} ${pull.y.toFixed(2)})`);
        const arrive = p > 0.84, open = p < 0.12 || (!tall && arrive);
        if (arrive !== arrived) { arrived = arrive; call.toggleAttribute("data-on", arrive); }
        if (open !== opening) { opening = open; words.toggleAttribute("data-off", !open); }
        host.dataset.drawn = d.toFixed(3);
      };
      const trigger = ScrollTrigger.create({ trigger: host.querySelector("[data-line-track]"), start: "top top", end: "bottom bottom" });
      // scrub: 1, as the reference: the drawing catches up with the scroll in about a second.
      const smooth = { p: trigger.progress };
      const tick = () => {
        const gap = trigger.progress - smooth.p;
        if (!trigger.isActive && Math.abs(gap) < 1e-4) return;
        smooth.p += gap * Math.min(1, gsap.ticker.deltaRatio() * 0.05);
        draw(smooth.p);
      };
      gsap.ticker.add(tick);
      const move = (event: PointerEvent) => {
        const r = stage.getBoundingClientRect();
        leanX((event.clientX - r.left) / r.width - 0.5);
        leanY((event.clientY - r.top) / r.height - 0.5);
        // The empty circle turns to the visitor: a spring, at most 16 units.
        const m = svg.getScreenCTM();
        if (!m) return;
        const dx = event.clientX - (m.a * end.x + m.e), dy = event.clientY - (m.d * end.y + m.f), far = Math.hypot(dx, dy) || 1, by = Math.min(16, far * 0.06);
        pullX((dx / far) * by); pullY((dy / far) * by);
      };
      const rest = () => { leanX(0); leanY(0); pullX(0); pullY(0); };
      stage.addEventListener("pointermove", move, { passive: true });
      stage.addEventListener("pointerleave", rest);
      draw(smooth.p);
      return () => {
        gsap.ticker.remove(tick);
        stage.removeEventListener("pointermove", move);
        stage.removeEventListener("pointerleave", rest);
        delete host.dataset.live;
        delete host.dataset.drawn;
        path.removeAttribute("style");
        head.removeAttribute("style");
        for (const element of [cam, goal]) element.removeAttribute("transform");
        call.removeAttribute("data-on");
        words.removeAttribute("data-off");
      };
    },
    { dependencies: [reduced, tall], scope: root },
  );

  // A keyboard must never land on a link it cannot see: focusing the call scrolls to the end.
  function reveal() {
    const track = root.current?.querySelector("[data-line-track]");
    if (!root.current?.hasAttribute("data-live") || !track || root.current.querySelector("[data-line-call][data-on]")) return;
    scrollToPosition(track.getBoundingClientRect().bottom + scrollY - innerHeight, reduced);
  }

  const count = days === null ? "Erasmu bude 15. června 2027 čtyřicet let." : days ? `Do čtyřicátin zbývá ${days} ${say(days)}. Kruh se každý den o kousek uzavře.` : "Erasmu je 40 let.";
  return (
    <section ref={root} className={s.line} aria-labelledby="line-title" data-line>
      <div className={s.track} data-line-track>
      <div className={s.stage} data-line-stage>
        <div className={s.words} data-line-words>
          <span className={s.kicker}>Co pokračuje dál</span>
          <h2 id="line-title" className={s.title}>Další příběh je tvůj.</h2>
        </div>
        <svg className={s.drawing} viewBox={layout.box.join(" ")} preserveAspectRatio={tall && !reduced ? "xMidYMid slice" : "xMidYMid meet"} style={{ aspectRatio: `${bw} / ${bh}` }} aria-hidden="true">
          <defs>
            {layout.stops.map((stop) => <clipPath key={stop.id} id={`line-${stop.id}`}><circle cx={stop.x} cy={stop.y} r={stop.r} /></clipPath>)}
          </defs>
          <g data-cam>
            <path className={s.route} d={layout.d} data-route />
            {layout.stops.map((stop) => {
              const story = getStory(stop.id)!, name = story.name.split(" ").at(-1), lx = stop.side ? stop.x + stop.side * (stop.r + 14) : stop.x, ly = stop.side ? stop.y - 4 : stop.y + stop.r + 30;
              const anchor = stop.side ? (stop.side > 0 ? "start" : "end") : "middle";
              return (
                <g key={stop.id}>
                  <circle className={s.halo} cx={stop.x} cy={stop.y} r={stop.r + 4} />
                  <image href={`/media/stories/${story.id}.jpg`} x={stop.x - stop.r * 1.8} y={stop.y - stop.r} width={stop.r * 3.6} height={stop.r * 2} preserveAspectRatio="xMidYMid slice" clipPath={`url(#line-${stop.id})`} />
                  <text className={s.label} x={lx} y={ly} textAnchor={anchor}>{name}</text>
                  <text className={s.place} x={lx} y={ly + 22} textAnchor={anchor}>{stop.place === "to" ? story.to : `${story.from} → ${story.to}`}</text>
                </g>
              );
            })}
            <g data-goal>
              <circle className={s.year} cx={end.x} cy={end.y} r={ringR} />
              <circle className={s.done} cx={end.x} cy={end.y} r={ringR} transform={`rotate(-90 ${end.x} ${end.y})`} strokeDasharray={`${(ringLen * done).toFixed(1)} ${ringLen.toFixed(1)}`} data-year-done={done.toFixed(3)} />
              <circle className={s.empty} cx={end.x} cy={end.y} r={end.r} />
              <text className={s.your} x={end.x} y={end.y - 2}>Tvůj</text>
              <text className={s.your} x={end.x} y={end.y + 38}>příběh</text>
            </g>
            <circle className={s.head} r="10" cx={-40} cy={-40} data-head />
          </g>
        </svg>
        <div className={s.call} data-line-call>
          <p className={s.count} data-days={days ?? ""}>{count}</p>
          <Link className="pill" href="/zapojte-se" onFocus={reveal}>Zapoj se</Link>
        </div>
      </div>
      </div>
      <p className={s.why}>
        Rada Evropských společenství schválila Erasmus 15.&nbsp;června 1987 (<a href="https://eur-lex.europa.eu/eli/dec/1987/327/oj">rozhodnutí 87/327/EHS</a>).
        Naposledy se slavilo v&nbsp;říjnu 2026: 250&nbsp;českých organizací připravilo na Erasmus Days 280&nbsp;akcí (<a href="https://www.dzs.cz/sites/default/files/press_release/2026-10/TZ_Erasmus_Days_2026.pdf">DZS, PDF</a>).
      </p>
    </section>
  );
}
