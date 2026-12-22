"use client";

import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import s from "./Countdown.module.css";

/*
 * Spec 031 · the days until Erasmus is forty. The Council adopted it on
 * 15 June 1987 (87/327/EEC). One dot is one day and every month has its own
 * orbit round the number, half of it in front and half behind. The yellow dot
 * is today, on the inner orbit; the white one on the outer orbit is the day.
 * Every midnight one dot goes, every new month one orbit.
 */
const BORN = Date.UTC(2027, 5, 15), DAY = 864e5;
const daysLeft = () => { const now = new Date(); return Math.max(0, Math.round((BORN - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / DAY)); };
const say = (n: number) => (n === 1 ? "den" : n > 1 && n < 5 ? "dny" : "dní");

export function Countdown() {
  const root = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const [days, setDays] = useState<number | null>(null);

  // The date belongs to the visitor, so it is read in the browser, and again past midnight.
  useEffect(() => {
    const read = () => setDays(daysLeft());
    const first = requestAnimationFrame(read), timer = setInterval(read, 60_000);
    return () => { cancelAnimationFrame(first); clearInterval(timer); };
  }, []);

  useEffect(() => {
    const host = root.current;
    if (!host || days === null) return;
    const [behind, before] = [...host.querySelectorAll("canvas")], back = behind.getContext("2d"), front = before.getContext("2d");
    if (!back || !front) return;
    // Today, then every day up to the anniversary, month by month. On the day itself: forty years.
    const orbits: number[] = [];
    if (days) {
      const start = new Date();
      for (let k = 0, month = -1; k <= days; k++) {
        const now = new Date(start.getFullYear(), start.getMonth(), start.getDate() + k).getMonth();
        if (now === month) orbits[orbits.length - 1]++; else { orbits.push(1); month = now; }
      }
    } else orbits.push(8, 14, 18);
    const count = orbits.reduce((sum, n) => sum + n, 0), number = host.querySelector("p")!;
    let frame = 0, last = 0, turn = 0, seen = false, lean = 0, toLean = 0, push = 0;
    const draw = () => {
      const W = host.clientWidth, H = host.clientHeight, ratio = Math.min(2, devicePixelRatio || 1);
      for (const [canvas, context] of [[behind, back], [before, front]] as const) {
        if (canvas.width !== Math.round(W * ratio) || canvas.height !== Math.round(H * ratio)) { canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio); }
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        context.clearRect(0, 0, W, H);
      }
      const size = Math.max(4.2, Math.min(9, W * 0.0062)), clock = Date.now(), hop = Math.floor(clock / 1000) % count, second = (clock % 1000) / 1000;
      // The first orbit passes just outside the words, the last one just inside the stage.
      const inX = number.offsetWidth * 0.6 + size * 3, inY = number.offsetHeight * 0.74 + size * 2, outX = Math.max(inX, W * 0.5 - size * 3), outY = Math.max(inY, H * 0.5 - size * 4);
      let day = 0;
      orbits.forEach((people, o) => {
        const k = orbits.length > 1 ? o / (orbits.length - 1) : 1, wide = inX + (outX - inX) * k, high = inY + (outY - inY) * k;
        for (let i = 0; i < people; i++, day++) {
          const a = (i / people) * Math.PI * 2 + turn * (1.5 - k * 0.8) + o * 0.9, depth = Math.sin(a), near = 1 + depth * 0.36;
          // Every second one day jumps: time does not stand still.
          const up = !reduced && day === hop ? Math.sin(second * Math.PI) * 40 : 0, today = Boolean(days) && day === 0, goal = day === count - 1;
          const x = W / 2 + Math.cos(a) * wide + depth * lean * 60, y = H / 2 + depth * high - up, r = size * near * (today || goal ? 1.7 : 1), context = depth > 0 ? front : back;
          context.beginPath();
          context.arc(x, y, r, 0, Math.PI * 2);
          context.fillStyle = today ? "#ffed00" : goal ? "#ffffff" : "#004494";
          context.fill();
          if (today || goal) { context.lineWidth = Math.max(2.4, r * 0.24); context.strokeStyle = "#004494"; context.stroke(); }
        }
      });
    };
    const loop = (now: number) => {
      const dt = Math.min(0.06, last ? (now - last) / 1000 : 0.016);
      last = now;
      push *= Math.exp(-dt * 1.4);
      turn += dt * (0.16 + push);
      lean += (toLean - lean) * Math.min(1, dt * 3);
      draw();
      frame = seen ? requestAnimationFrame(loop) : 0;
    };
    const view = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting && !reduced;
      if (entry.isIntersecting && reduced) draw();
      if (seen && !frame) { last = 0; frame = requestAnimationFrame(loop); }
    }, { rootMargin: "-1px 0px" });
    const size = new ResizeObserver(draw);
    view.observe(host); size.observe(host);
    // The scroll and the hand turn the ring.
    let from = scrollY;
    const rolled = () => { push = Math.max(-2.4, Math.min(2.4, push + (scrollY - from) * 0.0035)); from = scrollY; };
    const hand = (event: PointerEvent) => { toLean = event.clientX / innerWidth - 0.5; if (event.buttons || event.pointerType !== "mouse") push += event.movementX * -0.012; };
    addEventListener("scroll", rolled, { passive: true });
    host.addEventListener("pointermove", hand, { passive: true });
    return () => { cancelAnimationFrame(frame); view.disconnect(); size.disconnect(); removeEventListener("scroll", rolled); host.removeEventListener("pointermove", hand); };
  }, [days, reduced]);

  return (
    <div className={s.countdown} data-countdown>
      <div ref={root} className={s.ring}>
        <canvas className={s.behind} aria-hidden="true" />
        <p className={s.number}>
          <span>{days === 0 ? "Erasmu je" : days !== null && days > 1 && days < 5 ? "Do čtyřicátin zbývají" : "Do čtyřicátin zbývá"}</span>
          <b data-days>{days === null ? "15. 6." : days === 0 ? "40 let" : `${days} ${say(days)}`}</b>
        </p>
        <canvas className={s.before} aria-hidden="true" />
      </div>
      <p className={s.why}>
        Rada Evropských společenství schválila Erasmus 15.&nbsp;června 1987. Naposledy se slavilo v&nbsp;říjnu 2026:
        250&nbsp;českých organizací připravilo na Erasmus Days 280&nbsp;akcí.
      </p>
      <p className={s.source}>
        1 tečka = 1 den, dráha je měsíc. Žlutá je dnešek, bílá výročí. Zdroje: <a href="https://eur-lex.europa.eu/eli/dec/1987/327/oj">rozhodnutí 87/327/EHS</a>,{" "}
        <a href="https://www.dzs.cz/sites/default/files/press_release/2026-10/TZ_Erasmus_Days_2026.pdf">DZS o&nbsp;Erasmus Days (PDF)</a>
      </p>
    </div>
  );
}
