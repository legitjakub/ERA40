"use client";

import Image from "next/image";
import { useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import s from "./TravelingMemories.module.css";

const stops = [
  {
    label: "Odjezd",
    title: "Pohled z okna.",
    file: "train-window-woman",
    alt: "Cestující u okna vlaku",
    copy: "Krajina za sklem se mění. Který okamžik si budeš pamatovat ještě za rok?",
  },
  {
    label: "Zápis",
    title: "Mezi stránkami.",
    file: "diary",
    alt: "Otevřený deník s fotografiemi a mapou",
    copy: "Jízdenka, fotografie, poznámka na okraji mapy. Co sis schoval, aby ses k té chvíli mohl vrátit?",
  },
  {
    label: "Návrat",
    title: "Z ruky do ruky.",
    file: "workshop",
    alt: "Dva lidé při práci v dílně",
    copy: "V dílně ti někdo ukázal nový postup. Doma ho poprvé ukážeš dalšímu člověku.",
  },
];

/** One measured path in CSS pixels. The point touching each print is its left
 * edge midpoint. All positions are pure functions of scroll, including rewind. */
export function TravelingMemories({ historyId }: { historyId: string }) {
  const root = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  useScene(
    () => {
      const host = root.current;
      const history = document.getElementById(historyId);
      if (!host || !history || reduced) return;
      const path = host.querySelector("path")!;
      const dot = host.querySelector("circle")!;
      const cards = Array.from(host.querySelectorAll("article"));
      const figures = cards.map((card) => card.querySelector("figure")!);
      const words = cards.map((card) =>
        Array.from(card.querySelectorAll<HTMLElement>("[data-word]")),
      );
      let centers: number[] = [];
      let origins: number[] = [];
      let samples: DOMPoint[] = [];
      let finish = 0;
      let mobile = false;
      let year: HTMLElement | null = null;
      const bounded = gsap.utils.clamp(0, 1);

      function measure() {
        if (!host || !history) return;
        mobile = matchMedia("(max-width:767px)").matches;
        const box = host.getBoundingClientRect();
        const rail = Array.from(
          history.querySelectorAll<SVGPathElement>("[data-memory-rail]"),
        ).find((el) => el.ownerSVGElement?.getBoundingClientRect().width);
        const matrix = rail?.getScreenCTM();
        if (!rail || !matrix) return;
        const target = rail.getPointAtLength(0).matrixTransform(matrix);
        const endX = target.x - box.left;
        finish = target.y - box.top;
        year =
          Array.from(
            history.querySelectorAll<HTMLElement>("[data-memory-year]"),
          ).find((el) => el.offsetWidth) ?? null;
        const w = box.width;
        origins = figures.map((el) => el.offsetLeft);
        centers = figures.map(
          (el, i) => cards[i].offsetTop + el.offsetTop + el.offsetHeight / 2,
        );
        const third = centers[2];
        const stations = mobile ? [0.073, 0.12, 0.065] : [0.52, 0.565, 0.49];
        let d = "M " + (mobile ? 0.035 : 0.59) * w + " 0";
        let previous = 0;
        stations.forEach((x, i) => {
          const y = centers[i];
          const span = y - previous;
          d +=
            " C " +
            (x + (mobile ? 0.042 : 0.075)) * w +
            " " +
            (previous + span * 0.36) +
            " " +
            (x - (mobile ? 0.032 : 0.048)) * w +
            " " +
            (y - span * 0.22) +
            " " +
            x * w +
            " " +
            y;
          previous = y;
        });
        const edge = mobile ? 7 : Math.min(endX * 0.45, 34);
        d +=
          " C " +
          stations[2] * w +
          " " +
          (third + (host.offsetHeight - third) * 0.85) +
          " " +
          edge +
          " " +
          (host.offsetHeight - 18) +
          " " +
          edge +
          " " +
          host.offsetHeight;
        d +=
          " C " +
          edge +
          " " +
          (host.offsetHeight + (finish - host.offsetHeight) * 0.4) +
          " " +
          edge +
          " " +
          finish +
          " " +
          endX +
          " " +
          finish;
        path.setAttribute("d", d);
        const length = path.getTotalLength();
        samples = Array.from({ length: 513 }, (_, i) =>
          path.getPointAtLength((length * i) / 512),
        );
        const colorBreak = cards[2].offsetTop;
        host
          .querySelector("linearGradient")
          ?.setAttribute("y2", String(colorBreak));
        host.dataset.ready = "true";
      }
      // Lookup by height, not by elapsed time: short mobile scenes and long
      // desktop arcs both keep the moving dot beside the reading position.
      function atY(y: number) {
        let low = 0,
          high = samples.length - 1;
        while (high - low > 1) {
          const mid = (low + high) >> 1;
          if (samples[mid].y < y) low = mid;
          else high = mid;
        }
        const a = samples[low],
          b = samples[high];
        const f = bounded((y - a.y) / (b.y - a.y || 1));
        return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
      }
      function draw(progress: number) {
        if (!samples.length) return;
        const y = finish * progress;
        const point = atY(y);
        dot.setAttribute("cx", String(point.x));
        dot.setAttribute("cy", String(point.y));
        figures.forEach((el, i) => {
          const range = el.offsetHeight * (mobile ? 0.1 : 0.19);
          const t = Math.max(
            -1,
            Math.min(1, (y - centers[i]) / (cards[i].offsetHeight * 0.56)),
          );
          const pin = atY(centers[i] + range * t);
          el.style.transform =
            "translate(" +
            (pin.x - origins[i]) +
            "px," +
            (pin.y - centers[i]) +
            "px)";
          el.style.setProperty("--travel", String(t));
          words[i].forEach((word, j) => {
            const reveal = 1 - bounded((t + 1.12 - j * 0.055) / 0.55);
            word.style.transform =
              i === 0
                ? "translateY(" + reveal * 108 + "%)"
                : i === 1
                  ? "rotate(" +
                    -9 * reveal +
                    "deg) translateY(" +
                    reveal * 98 +
                    "%)"
                  : "translateX(" + reveal * (j % 2 ? -108 : 108) + "%)";
          });
        });
        if (year) {
          const approach = bounded((y - (finish - 110)) / 110);
          const end = samples[samples.length - 1];
          year.style.transform =
            "translate(" +
            (point.x - end.x) * approach +
            "px," +
            (point.y - end.y) * approach +
            "px)";
        }
      }
      measure();
      const trigger = ScrollTrigger.create({
        trigger: host,
        start: "top 55%",
        end: () => "+=" + Math.max(1, finish),
        invalidateOnRefresh: true,
        onRefreshInit: measure,
        onRefresh: (self) => draw(self.progress),
        onUpdate: (self) => draw(self.progress),
      });
      draw(trigger.progress);
      return () => {
        trigger.kill();
        delete host.dataset.ready;
        year?.style.removeProperty("transform");
        figures.forEach((el) => {
          el.style.removeProperty("transform");
          el.style.removeProperty("--travel");
        });
        words.flat().forEach((word) => word.style.removeProperty("transform"));
      };
    },
    { scope: root, dependencies: [reduced, historyId] },
  );
  return (
    <div ref={root} className={s.sequence} aria-label="Cestovní vzpomínky">
      <svg className={s.route} aria-hidden="true">
        <defs>
          <linearGradient
            id="memory-ink"
            gradientUnits="userSpaceOnUse"
            x1="0"
            x2="0"
            y1="0"
            y2="1"
          >
            <stop offset=".999" stopColor="var(--c-eu-blue)" />
            <stop offset="1" stopColor="var(--c-eu-blue)" />
          </linearGradient>
        </defs>
        <path fill="none" stroke="url(#memory-ink)" strokeWidth="2" />
        <circle
          r="5"
          fill="var(--c-yellow)"
          stroke="var(--c-eu-blue)"
          strokeWidth="2"
        />
      </svg>
      {stops.map((stop, i) => (
        <article key={stop.label} className={s.stop} data-stop={i}>
          <figure>
            <Image
              src={"/media/placeholders/ph-" + stop.file + ".jpg"}
              alt={stop.alt}
              fill
              sizes="(max-width:767px) 94vw, 48vw"
            />
          </figure>
          <div className={s.copy}>
            <small>{stop.label}</small>
            <h2 aria-label={stop.title}>
              {stop.title.split(" ").map((word, j) => (
                <span key={j} aria-hidden="true">
                  <i data-word>{word}</i>
                </span>
              ))}
            </h2>
            <p>{stop.copy}</p>
          </div>
          {i === 2 && <a href="#historie">K historii Erasmu ↓</a>}
        </article>
      ))}
    </div>
  );
}
