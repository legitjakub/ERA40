"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { siteName } from "@/components/layout/SiteFooter";
import { Fit } from "@/components/type/Fit";
import { ShareButton } from "@/components/ui/ShareButton";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { gsap } from "@/lib/gsap/setup";
import { packJourney, TOWN } from "@/lib/journey";
import { uncovered } from "@/lib/motion/calm";
import { settle, type FitLine } from "@/lib/motion/fit";
import s from "./YourWay.module.css";

// 87/327/EEC was adopted on 15 June 1987.
const BORN = Date.UTC(2027, 5, 15), DAY = 864e5;
const say = (n: number) => (n === 1 ? "zbývá 1 den" : n > 1 && n < 5 ? `zbývají ${n} dny` : `zbývá ${n} dní`);
const start = { from: "Olomouc", to: "Valencie" };

/*
 * Spec 035 · the visitor writes their own way: both towns fill the width as
 * they are typed and the line with one loop (spec 032) draws itself from one
 * to the other again. The towns then wait in the form.
 */
export function YourWay() {
  const root = useRef<HTMLElement>(null);
  const lineFrom = useRef<FitLine>(null), lineTo = useRef<FitLine>(null);
  const redraw = useRef<(again: boolean) => void>(() => {});
  const reduced = usePrefersReducedMotion();
  const router = useRouter();
  const [towns, setTowns] = useState(start);
  const [days, setDays] = useState<number | null>(null);
  /** Only a town the visitor wrote is theirs; the other one is our example. */
  const [mine, setMine] = useState({ from: false, to: false });

  // The date belongs to the visitor, so it is read in the browser.
  useEffect(() => {
    const read = () => {
      const now = new Date();
      setDays(Math.max(0, Math.round((BORN - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / DAY)));
    };
    read();
    const timer = setInterval(read, 60_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const host = root.current!, svg = host.querySelector<SVGSVGElement>("[data-route]")!, path = svg.querySelector("path")!;
    const find = (name: string) => host.querySelector<HTMLElement>(`[data-town="${name}"]`)!;
    const upright = matchMedia("(max-width: 559px), (max-aspect-ratio: 5/6)");
    const pen = { drawn: reduced ? 1 : 0 };
    let length = 1, seen = false, off: (() => void) | undefined;
    const ink = () => { path.style.strokeDashoffset = (length * (1 - pen.drawn)).toFixed(1); };
    const route = (again: boolean) => {
      const from = lineFrom.current, to = lineTo.current;
      if (!from?.width || !to?.width) return;
      const h = host.getBoundingClientRect(), a = find("from").getBoundingClientRect(), b = find("to").getBoundingClientRect(), W = h.width, tall = upright.matches;
      svg.setAttribute("width", String(W));
      svg.setAttribute("height", String(h.height));
      const top = a.bottom - h.top, bottom = b.top - h.top, clear = host.querySelector(`[data-label="to"]`)!.getBoundingClientRect().top - h.top - 10;
      const m = (top + clear) / 2, g = Math.min((clear - top) * 0.52, W * 0.17), c = W * 0.5, e = Math.max(14, W * 0.022);
      // Drawn as if running from right to left; an upright screen mirrors it.
      const X = (x: number) => (tall ? W - x : x).toFixed(1), P = (x: number, y: number) => `${X(x)} ${y.toFixed(1)}`;
      const ax = tall ? W - e : a.left - h.left + from.end + e, ay = tall ? top + 4 : a.top - h.top + a.height * 0.5;
      const bx = tall ? e : b.left - h.left - e * 0.7, by = tall ? bottom + 2 : b.top - h.top + b.height * 0.5;
      const low = m + g * 0.75, high = m - g * 0.95;
      path.setAttribute("d", `M${P(ax, ay)}C${tall ? P(W - e, low) : P(Math.max(W + g * 0.6, ax + 60), ay)} ${P(W - e, low)} ${P(c + g * 0.4, low)}C${P(c - g * 1.5, low)} ${P(c - g * 1.5, high)} ${P(c, high)}C${P(c + g * 1.5, high)} ${P(c + g * 1.3, low)} ${P(c - g * 0.6, low)}C${P(e, low)} ${tall ? P(e, low) : P(-g * 0.5, by)} ${P(bx, by)}`);
      length = path.getTotalLength();
      path.style.strokeDasharray = `${length} ${length}`;
      for (const [name, line] of [["from", from], ["to", to]] as const) find(name).style.setProperty("--caret", `${Math.min(line.end + 4, line.width - 5).toFixed(0)}px`);
      if (again && seen && !reduced) gsap.fromTo(pen, { drawn: 0 }, { drawn: 1, duration: 1.5, ease: "power3.out", overwrite: true, onUpdate: ink });
      ink();
    };
    redraw.current = route;
    const size = new ResizeObserver(() => route(false));
    size.observe(host);
    const view = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen = true;
      view.disconnect();
      off = uncovered(() => route(true)); // the pencil of the passage first, then its line
    }, { rootMargin: "0px 0px -50% 0px" });
    view.observe(host);
    return () => {
      size.disconnect();
      view.disconnect();
      off?.();
      gsap.killTweensOf(pen);
      redraw.current = () => {};
      path.removeAttribute("style");
    };
  }, [reduced]);

  useEffect(() => { settle(); redraw.current(true); }, [towns]);

  const pack = () => { if (mine.from || mine.to) packJourney({ from: mine.from ? towns.from.trim() : "", to: mine.to ? towns.to.trim() : "" }); };
  const go = (event: FormEvent) => {
    event.preventDefault();
    pack();
    router.push("/zapojte-se#pribeh");
  };
  const town = (key: keyof typeof start, label: string) => (
    <>
      <label className={s.label} data-label={key} htmlFor={`way-${key}`}>{label}{key === "from" && <small> Přepiš města na svoje</small>}</label>
      <div className={s.town} data-town={key}>
        <Fit text={towns[key] || "\u00a0"} h={19} cap lineRef={key === "from" ? lineFrom : lineTo} />
        <input
          id={`way-${key}`} value={towns[key]} maxLength={TOWN} autoComplete="off" spellCheck={false}
          onFocus={(event) => event.target.select()}
          onChange={(event) => { setTowns((current) => ({ ...current, [key]: event.target.value })); setMine((now) => ({ ...now, [key]: true })); }}
        />
        <i className={s.caret} aria-hidden="true" />
      </div>
    </>
  );

  return (
    <section ref={root} id="budoucnost" data-section="budoucnost" data-part data-ground="violet" data-head="violet" className={`scene ${s.way}`} aria-labelledby="way-title">
      <h2 id="way-title" className="visually-hidden">Další příběh je tvůj</h2>
      <Fit text="Další příběh je *tvůj*" h={12} className={`${s.title} ${s.wide}`} />
      <Fit text="Další příběh" h={17} className={`${s.title} ${s.tall}`} />
      <Fit text="je *tvůj*" h={22} className={`${s.title} ${s.tall}`} />
      <form className={s.form} onSubmit={go}>
        <div className={s.here}>{town("from", "Odkud")}</div>
        <div className={s.gap} />
        <div className={s.there}>{town("to", "Kam")}</div>
        <div className={s.go}>
          <Link className="pill pill--yellow" href="/zapojte-se#pribeh" onClick={pack}>Dopsat příběh</Link>
          <Link className="pill pill--ghost" href="/tvoje-era">Jaký jsi Erasmák?</Link>
        </div>
        <button type="submit" hidden tabIndex={-1}>Dopsat příběh</button>
      </form>
      <svg className={s.route} data-route aria-hidden="true"><path /></svg>
      <div className={s.more}>
        <p data-days={days ?? ""}>
          {days === null ? "Erasmu bude 15. června 2027 čtyřicet let." : days ? `Do čtyřicátin Erasmu ${say(days)}.` : "Erasmu je 40 let."}{" "}
          Tvůj příběh k&nbsp;nim patří.
        </p>
        <div>
          <a href="https://www.dzs.cz/program/erasmus">Vyrazit s&nbsp;Erasmus+</a>
          <a href="https://erasmus-plus.ec.europa.eu/">O&nbsp;programu</a>
          <ShareButton title={siteName} label="Sdílet odkaz" />
        </div>
      </div>
    </section>
  );
}
