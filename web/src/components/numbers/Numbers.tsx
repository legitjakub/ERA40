"use client";

import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { firstYear, stats, totalsPeriod, totalsSource, yearByYear } from "@/content/stats";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { gsap, ScrollTrigger } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { Sectors } from "./Sectors";
import s from "./Numbers.module.css";

const stat = (id: string) => stats.find((item) => item.id === id)!;
const outgoing = stat("outgoing-cz"), incoming = stat("incoming-cz"), satisfaction = stat("satisfaction");
const format = (n: number) => new Intl.NumberFormat("cs-CZ").format(n);
const most = Math.max(...yearByYear.flatMap((one) => [one.out, one.in]));
const RING = 2 * Math.PI * 88;

function Source({ children, from }: { children?: ReactNode; from: { url: string; label: string } }) {
  return <p className={s.source}>{children} Zdroj: <a href={from.url}>{from.label}</a>.</p>;
}

/*
 * Spec 032 · Čísla without dots. Every figure is one screen of type; it counts
 * up once when it arrives. Who travelled is the Sektory scene; the years are
 * a chart whose bars grow with the scroll, year after year; 86 of 100 is a
 * ring that closes to 86 %. The story goes on in OnwardLine below.
 */
export function Numbers() {
  const root = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();
  const [when, setWhen] = useState<number | null>(null);

  useScene(
    () => {
      const host = root.current;
      if (!host || reduced) return;
      host.dataset.live = "";
      // Figures count up once, when they come; a figure already passed keeps its value.
      const counted: { v: number }[] = [];
      const counts = [...host.querySelectorAll<HTMLElement>("[data-count]")].map((element) => {
        const value = Number(element.dataset.count), shown = { v: 0 };
        counted.push(shown);
        if (element.getBoundingClientRect().top < innerHeight * 0.96) return null;
        element.textContent = "0";
        return ScrollTrigger.create({
          // As soon as the figure shows: a zero waiting at the bottom of the screen reads as a fault.
          trigger: element, start: "top 96%", once: true,
          onEnter: () => gsap.to(shown, { v: value, duration: 1.4, ease: "power3.out", onUpdate: () => { element.textContent = format(Math.round(shown.v)); } }),
        });
      });
      // The years: the bars grow one after another as the chart passes.
      const chart = host.querySelector<HTMLElement>("[data-years]")!, bars = [...chart.querySelectorAll<HTMLElement>("li")];
      const years = ScrollTrigger.create({
        trigger: chart, start: "top 85%", end: "bottom 60%",
        onUpdate: (self) => bars.forEach((bar, k) => bar.style.setProperty("--g", Math.min(1, Math.max(0, self.progress * (bars.length + 2) - k)).toFixed(3))),
        onRefresh: (self) => bars.forEach((bar, k) => bar.style.setProperty("--g", Math.min(1, Math.max(0, self.progress * (bars.length + 2) - k)).toFixed(3))),
      });
      // 86 of 100: the ring closes with the scroll.
      const arc = host.querySelector<SVGCircleElement>("[data-arc]")!;
      const close = (p: number) => { arc.style.strokeDasharray = `${(RING * (satisfaction.value / 100) * p).toFixed(1)} ${RING.toFixed(1)}`; };
      const ring = ScrollTrigger.create({
        trigger: arc.ownerSVGElement!, start: "top 85%", end: "center 55%",
        onUpdate: (self) => close(self.progress), onRefresh: (self) => close(self.progress),
      });
      return () => {
        for (const trigger of [...counts, years, ring]) trigger?.kill();
        gsap.killTweensOf(counted);
        delete host.dataset.live;
        for (const element of host.querySelectorAll<HTMLElement>("[data-count]")) element.textContent = format(Number(element.dataset.count));
        for (const bar of bars) bar.style.removeProperty("--g");
        arc.style.strokeDasharray = "";
      };
    },
    { dependencies: [reduced], scope: root },
  );

  const year = when === null ? null : yearByYear[when];
  return (
    <section ref={root} id="cisla" data-section="cisla" data-chapter="06" className={s.numbers} aria-labelledby="cisla-title">
      <header className={s.head}>
        <h2 id="cisla-title">Erasmus v&nbsp;číslech</h2>
      </header>

      <div className={s.figure} data-scene="first">
        <p className={s.big} data-count={firstYear.value}>{format(firstYear.value)}</p>
        <p className={s.say}>prvních českých studentů vyjelo v&nbsp;akademickém roce 1998/1999.</p>
        <Source from={firstYear.source} />
      </div>

      <div className={s.figure} data-scene="outgoing">
        <p className={s.big} data-count={outgoing.value}>{format(outgoing.value)}</p>
        <p className={s.say}>lidí z&nbsp;Česka už s&nbsp;Erasmem vyjelo.</p>
        <Source from={totalsSource}>{totalsPeriod}</Source>
      </div>

      <Sectors />

      <div className={s.years} data-scene="years">
        <h3 className={s.ask}>Pandemie je zastavila. Ne&nbsp;nadlouho.</h3>
        <p className={s.legend}>
          <span><i className={s.keyOut} aria-hidden="true" />Vyjeli z&nbsp;Česka</span>
          <span><i className={s.keyIn} aria-hidden="true" />Přijeli do Česka</span>
        </p>
        <ol className={s.chart} data-years onPointerLeave={() => setWhen(null)}>
          {yearByYear.map((one, y) => (
            <li key={one.year} style={{ "--out": one.out / most, "--in": one.in / most } as CSSProperties} data-on={when === y || undefined} data-off={(when !== null && when !== y) || undefined}>
              <button
                type="button"
                aria-pressed={when === y}
                aria-label={`${one.year}: vyjelo ${format(one.out)}, přijelo ${format(one.in)}`}
                onClick={() => setWhen(when === y ? null : y)}
                onPointerEnter={(event) => { if (event.pointerType === "mouse") setWhen(y); }}
              >
                <i className={s.up} aria-hidden="true" />
                <i className={s.down} aria-hidden="true" />
                <span className={s.year} aria-hidden="true">{`’${String(one.year).slice(2)}`}</span>
              </button>
            </li>
          ))}
        </ol>
        <p className={s.detail} aria-live="polite">
          {year ? <><b>{year.year}:</b> vyjelo {format(year.out)}, přijelo {format(year.in)} lidí z&nbsp;vysokých škol.</> : <>Studenti a&nbsp;zaměstnanci vysokých škol rok po roce. Klepni na rok.</>}
        </p>
        <Source from={totalsSource}>Studenti i&nbsp;zaměstnanci, 2014–{"\u2060"}2024.</Source>
      </div>

      <div className={s.share} data-scene="share">
        <div className={s.ring}>
          <svg viewBox="0 0 200 200" aria-hidden="true">
            <circle cx="100" cy="100" r="88" className={s.track} />
            <circle cx="100" cy="100" r="88" className={s.arc} data-arc transform="rotate(-90 100 100)" strokeDasharray={`${(RING * satisfaction.value) / 100} ${RING}`} />
          </svg>
          <p className={s.ringText}><b>{satisfaction.value}</b> ze&nbsp;100</p>
        </div>
        <div>
          <p className={s.say}>účastníků říká, že jim výjezd přidal ke spokojenosti se životem.</p>
          <p className={s.source}>Šetření DZS a&nbsp;STEM/MARK, 2022. Zdroj: <a href={satisfaction.sources[0].url}>{satisfaction.sources[0].label}</a>.</p>
        </div>
      </div>

      <div className={s.figure} data-scene="incoming">
        <p className={s.big} data-count={incoming.value}>{format(incoming.value)}</p>
        <p className={s.say}>lidí si za tu dobu vybralo Česko.</p>
        <Source from={totalsSource}>{totalsPeriod}</Source>
      </div>
    </section>
  );
}
