"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type CSSProperties } from "react";
import { Fit } from "@/components/type/Fit";
import { firstYear, stats, yearByYear } from "@/content/stats";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { gsap, ScrollTrigger } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { clamp, format } from "@/lib/motion/math";
import { Sectors } from "./Sectors";
import s from "./Numbers.module.css";

const stat = (id: string) => stats.find((item) => item.id === id)!;
const outgoing = stat("outgoing-cz"), incoming = stat("incoming-cz"), satisfaction = stat("satisfaction");
const most = Math.max(...yearByYear.flatMap((one) => [one.out, one.in]));

type Line = { text: string; h: number; digits?: boolean; only?: "wide" | "tall" };
type Shot = { id: string; alt: string; aim: string };
type Figure = { id: string; ground: string; title: string; lines: Line[]; note: string; wide: Shot; tall: Shot };

const figures: Figure[] = [
  {
    id: "first", ground: "orange", title: `${format(firstYear.value)} prvních studentů`,
    lines: [
      { text: `prvních ${format(firstYear.value)}`, h: 25, only: "wide" }, { text: "studentů", h: 24, only: "wide" },
      { text: format(firstYear.value), h: 40, digits: true, only: "tall" }, { text: "prvních studentů", h: 17, only: "tall" },
    ],
    note: "Vyjeli z\u00a0Česka v\u00a0akademickém roce 1998/1999. Do vstupu do Evropské unie zbývalo šest let.",
    wide: { id: "ph-fountain", alt: "Čtyři kamarádky se smějí u kašny", aim: "50% 44%" },
    tall: { id: "ph-campus-group", alt: "Studenti s batohy se zdraví v parku", aim: "50% 28%" },
  },
  {
    id: "outgoing", ground: "coral", title: `${format(outgoing.value)} lidí už vyjelo`,
    lines: [{ text: format(outgoing.value), h: 34, digits: true }, { text: "lidí už vyjelo", h: 20 }],
    note: "Od roku 1998 z\u00a0Česka vyrazili studenti, učni, učitelé i\u00a0lidé, kteří pracují s\u00a0mládeží.",
    wide: { id: "ph-balcony", alt: "Čtyři přátelé na balkoně", aim: "50% 26%" },
    tall: { id: "ph-bridge-friends", alt: "Skupina mladých lidí s batohy na mostě", aim: "50% 41%" },
  },
  {
    id: "incoming", ground: "azure", title: `${format(incoming.value)} lidí přijelo k nám`,
    lines: [{ text: format(incoming.value), h: 34, digits: true }, { text: "přijelo k nám", h: 20 }],
    note: "Víc, než kolik jich odsud vyjelo. Evropa jezdí i\u00a0k\u00a0nám.",
    wide: { id: "ph-charles-bridge", alt: "Karlův most a Staroměstská mostecká věž", aim: "50% 48%" },
    tall: { id: "ph-charles-bridge", alt: "Karlův most a Staroměstská mostecká věž", aim: "50% 48%" },
  },
  {
    id: "share", ground: "violet", title: `${satisfaction.value} ze 100 je spokojenějších`,
    lines: [{ text: `${satisfaction.value} ze 100`, h: 33, digits: true }, { text: "je spokojenějších", h: 20 }],
    note: "Tolik účastníků říká, že výjezd přispěl k\u00a0jejich spokojenosti se životem.",
    wide: { id: "ph-arms-up", alt: "Dva kamarádi s rukama nahoře", aim: "50% 20%" },
    tall: { id: "ph-celebration", alt: "Přátelé s rukama nad hlavou na oslavě", aim: "50% 56%" },
  },
];
const last = figures.length - 1;

/*
 * Spec 035 · every figure is one colour from edge to edge, its number and its
 * sentence fill the width and the photograph takes the rest. The scroll throws
 * the sheet on top away and the next colour lies under it (spec 036). After AI in Design Report 2026.
 * Who travelled is Sectors; the years are bars that open under the pointer.
 */
export function Numbers() {
  const root = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();
  const [when, setWhen] = useState<number | null>(null);

  useScene(
    () => {
      const host = root.current;
      if (!host || reduced) return;
      const stack = host.querySelector<HTMLElement>("[data-stack]")!, sheets = [...stack.querySelectorAll<HTMLElement>("[data-scene]")];
      stack.dataset.live = "";
      const rise = gsap.parseEase("power2.inOut");
      const draw = ({ progress }: { progress: number }) => {
        let top = 0, under = 0;
        sheets.forEach((sheet, i) => {
          const q = i < last ? rise(clamp((progress * last - i - 0.3) / 0.6)) : 0;
          if (q === 1) under = i + 1;
          // The header lies over the sheet until the sheet has left it.
          if (q > 0.72) top = i + 1;
          const turn = q * (i % 2 ? 17 : -17), w = sheet.offsetWidth, h = sheet.offsetHeight, a = (Math.abs(turn) * Math.PI) / 180;
          const far = (h + h * Math.cos(a) + w * Math.sin(a)) / 2 + 4;
          sheet.style.transform = q > 0 ? `translate3d(0, ${(-far * q).toFixed(1)}px, 0) rotate(${turn.toFixed(2)}deg)` : "";
        });
        // Only the sheet on top and the one under it are drawn.
        sheets.forEach((sheet, i) => { sheet.style.visibility = i === under || i === under + 1 ? "visible" : "hidden"; });
        if (stack.dataset.head !== figures[top].ground) stack.dataset.head = figures[top].ground;
      };
      const pile = ScrollTrigger.create({ trigger: stack, start: "top top", end: "bottom bottom", onUpdate: draw, onRefresh: draw });
      // The years: the bars grow one after another as the chart arrives.
      const chart = host.querySelector<HTMLElement>("[data-years]")!, bars = [...chart.querySelectorAll<HTMLElement>("li")];
      const grow = ({ progress }: { progress: number }) => bars.forEach((bar, k) => bar.style.setProperty("--grow", clamp(progress * (bars.length + 2) - k).toFixed(3)));
      const years = ScrollTrigger.create({ trigger: chart, start: "top 90%", end: "bottom bottom", onUpdate: grow, onRefresh: grow });
      return () => {
        pile.kill();
        years.kill();
        delete stack.dataset.live;
        stack.dataset.head = figures[0].ground;
        for (const sheet of sheets) { sheet.style.transform = ""; sheet.style.visibility = ""; }
        for (const bar of bars) bar.style.removeProperty("--grow");
      };
    },
    { dependencies: [reduced], scope: root },
  );

  const year = when === null ? null : yearByYear[when];
  return (
    <section ref={root} id="cisla" data-section="cisla" data-chapter="06" className={s.numbers} aria-labelledby="cisla-title">
      <h2 id="cisla-title" className="visually-hidden">Erasmus v&nbsp;číslech</h2>

      <div className={s.stack} data-stack data-head={figures[0].ground} style={{ "--sheets": figures.length } as CSSProperties}>
        <div className={s.pile}>
          {figures.map((one, i) => (
            <div key={one.id} className={`scene ${s.figure}`} data-scene={one.id} data-ground={one.ground} data-head={reduced ? one.ground : ""} style={{ "--z": figures.length - i } as CSSProperties}>
              <h3 className="visually-hidden">{one.title}</h3>
              {one.lines.map(({ only, ...line }) => <Fit key={line.text} {...line} className={only ? s[only] : ""} />)}
              <p>{one.note}</p>
              <div className={s.photo}>
                {(["wide", "tall"] as const).map((size) => <Image key={size} className={s[size]} src={`/media/placeholders/${one[size].id}.jpg`} alt={one[size].alt} fill sizes="100vw" style={{ objectPosition: one[size].aim }} />)}
              </div>
            </div>
          ))}
        </div>
        {figures.map((one, k) => <i key={one.id} className={s.stop} data-snap aria-hidden="true" style={{ "--k": k } as CSSProperties} />)}
      </div>

      <Sectors />

      <div className={`scene ${s.years}`} data-scene="years" data-ground="sun" data-head="sun">
        <h3 className="visually-hidden">Najdi svůj rok</h3>
        <Fit text="Najdi svůj rok." h={24} className={s.wide} />
        <Fit text="Najdi" h={20} className={s.tall} />
        <Fit text="svůj rok." h={16} className={s.tall} />
        <div className={s.found}>
          <p className={s.detail} aria-live="polite">
            {year ? <><b>{year.year}</b> vyjelo {format(year.out)}, přijelo {format(year.in)} lidí z&nbsp;vysokých škol</> : <>Kolik lidí z&nbsp;vysokých škol vyjelo s&nbsp;tebou? Ťukni na rok.</>}
          </p>
          <Link href="/zapojte-se#pribeh">Vyjel jsi taky? Napiš nám to</Link>
        </div>
        <ol className={s.chart} data-years onPointerLeave={(event) => event.pointerType === "mouse" && setWhen(null)}>
          {yearByYear.map((one, y) => (
            <li key={one.year} style={{ "--out": one.out / most, "--in": one.in / most } as CSSProperties} data-on={when === y || undefined}>
              <button
                type="button"
                aria-pressed={when === y}
                aria-label={`${one.year}: vyjelo ${format(one.out)}, přijelo ${format(one.in)}`}
                onClick={() => setWhen(when === y ? null : y)}
                onPointerEnter={(event) => { if (event.pointerType === "mouse") setWhen(y); }}
              >
                <i className={s.out} aria-hidden="true" />
                <i className={s.in} aria-hidden="true" />
              </button>
              <span aria-hidden="true"><b>{String(one.year).slice(0, 2)}</b>{String(one.year).slice(2)}</span>
            </li>
          ))}
        </ol>
        <p className={s.legend}>
          <span><i className={s.keyOut} aria-hidden="true" />Vyjeli z&nbsp;Česka</span>
          <span><i className={s.keyIn} aria-hidden="true" />Přijeli do Česka</span>
          <span>Studenti i&nbsp;zaměstnanci vysokých škol, 2014–{"\u2060"}2024</span>
        </p>
      </div>
    </section>
  );
}
