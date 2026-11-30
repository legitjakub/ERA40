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
    background: "ph-prague-station",
    alt: "Cestující u okna vlaku",
    copy: "Krajina za sklem se mění. Který okamžik si budeš pamatovat ještě za rok?",
  },
  {
    label: "Zápis",
    title: "Mezi stránkami.",
    file: "diary",
    background: "ph-map-pins",
    alt: "Otevřený deník s fotografiemi a mapou",
    copy: "Jízdenka, fotografie, poznámka na okraji mapy. Co sis schoval, aby ses k té chvíli mohl vrátit?",
  },
  {
    label: "Návrat",
    title: "Z ruky do ruky.",
    file: "workshop",
    background: "ph-prague-street",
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
      const handoffPath = host.querySelector<SVGPathElement>("[data-handoff-path]")!;
      const trail = host.querySelector<SVGRectElement>("[data-handoff-trail]")!;
      const print = host.querySelector<HTMLElement>("[data-return-print]")!;
      const dot = host.querySelector("circle")!;
      const cards = Array.from(host.querySelectorAll("article"));
      const figures = cards.map((card) => card.querySelector("figure")!);
      const plates = cards.map((card) => card.querySelector<HTMLElement>("[data-background-print]")!);
      const diary = figures[1];
      const diaryCopy = cards[1].querySelector<HTMLElement>(`.${s.copy}`)!;
      let copyCenter = 0;
      let copyHeight = 0;
      let heights: number[] = [];
      let durations: number[] = [];
      let widthRatio = 1;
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
        heights = figures.map((el) => el.offsetHeight);
        durations = cards.map((el) => el.offsetHeight * 0.56);
        widthRatio = diary.offsetWidth / figures[2].offsetWidth;
        copyHeight = diaryCopy.offsetHeight;
        copyCenter = cards[1].offsetTop + diaryCopy.offsetTop + copyHeight / 2;
        origins = figures.map((el) => el.offsetLeft);
        centers = figures.map(
          (el, i) => cards[i].offsetTop + el.offsetTop + heights[i] / 2,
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
        handoffPath.setAttribute("d", d);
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
      function drawHandoff(
        y: number,
        departure: ReturnType<typeof atY>,
        arrival: ReturnType<typeof atY>,
      ) {
        const span = centers[2] - centers[1];
        const phase = (y - centers[1]) / span;
        // The photograph first sits under the diary leaf, then travels as
        // the same print. All stages share the main trigger's scroll position.
        const turnEnd = mobile ? 0.26 : 0.36;
        const arrivalPhase = mobile ? 0.84 : 0.88;
        const turn = bounded((phase - 0.05) / (turnEnd - 0.05));
        const flight = bounded((phase - turnEnd) / (arrivalPhase - turnEnd));
        const transfer = flight * flight * (3 - 2 * flight);
        const edge = turn * 114;
        diary.style.setProperty("--paper-cut", edge + "%");
        print.style.visibility = phase > 0.05 ? "visible" : "hidden";
        if (transfer < 1) {
          const pin = atY(gsap.utils.interpolate(departure.y, arrival.y, transfer));
          const scaleX = gsap.utils.interpolate(widthRatio, 1, transfer);
          const scaleY = gsap.utils.interpolate(heights[1] / heights[2], 1, transfer);
          print.style.transform = `translate(${pin.x - arrival.x}px, ${pin.y - arrival.y}px) scale(${scaleX}, ${scaleY})`;
          if (mobile && flight > 0) {
            // A single edge slips behind the copy on narrow screens.
            const height = heights[2] * scaleY;
            const offset = pin.y - copyCenter;
            const cover = Math.max(copyHeight, height) / 2;
            const crop = bounded((cover + height / 2 - Math.abs(offset)) / height) * 100;
            print.style.clipPath = offset < 0 ? `inset(0 0 ${crop}% 0)` : `inset(${crop}% 0 0 0)`;
          } else {
            print.style.removeProperty("clip-path");
          }
        } else {
          print.style.removeProperty("transform");
          print.style.removeProperty("clip-path");
        }
        const trailEnd = Math.min(y, centers[2]);
        const trailStart = Math.max(centers[1], y - (mobile ? 56 : 100));
        trail.setAttribute("y", String(trailStart));
        trail.setAttribute("height", String(Math.max(0, trailEnd - trailStart)));
      }

      function draw(progress: number) {
        if (!samples.length) return;
        const y = finish * progress;
        const point = atY(y);
        dot.setAttribute("cx", String(point.x));
        dot.setAttribute("cy", String(point.y));
        let diaryPin = point;
        figures.forEach((el, i) => {
          const range = heights[i] * (mobile ? 0.1 : 0.19);
          const t = Math.max(
            -1,
            Math.min(1, (y - centers[i]) / durations[i]),
          );
          const pin = atY(centers[i] + range * t);
          el.style.transform =
            "translate(" +
            (pin.x - origins[i]) +
            "px," +
            (pin.y - centers[i]) +
            "px)";
          el.style.setProperty("--travel", String(t));
          // Only the print moves. The paper edge and tint ride with the chapter.
          const drift = (mobile ? 4 : 8) * t;
          const backgroundTransform = i === 0
            ? `translateX(${-drift}%) scale(1.2)`
            : i === 1
              ? `translateY(${drift}%) scale(1.2)`
              : `scale(${1.1 - drift / 100})`;
          if (plates[i].style.transform !== backgroundTransform) {
            plates[i].style.transform = backgroundTransform;
          }
          if (i === 1) diaryPin = pin;
          if (i === 2) drawHandoff(y, diaryPin, pin);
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
        plates.forEach((plate) => plate.style.removeProperty("transform"));
        year?.style.removeProperty("transform");
        diary.style.removeProperty("--paper-cut");
        print.style.removeProperty("transform");
        print.style.removeProperty("visibility");
        print.style.removeProperty("clip-path");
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
          <clipPath id="memory-handoff-trail">
            <rect data-handoff-trail width="100%" height="0" />
          </clipPath>
          <linearGradient
            id="memory-ink"
            gradientUnits="userSpaceOnUse"
            x1="0"
            x2="0"
            y1="0"
            y2="1"
          >
            <stop offset=".999" stopColor="white" />
            <stop offset="1" stopColor="var(--c-eu-blue)" />
          </linearGradient>
        </defs>
        <path fill="none" stroke="url(#memory-ink)" strokeWidth="2" />
        <path
          data-handoff-path
          clipPath="url(#memory-handoff-trail)"
          fill="none"
          stroke="var(--c-yellow)"
          strokeWidth="2"
        />
        <circle
          r="5"
          fill="var(--c-yellow)"
          stroke="var(--c-eu-blue)"
          strokeWidth="2"
        />
      </svg>
      {stops.map((stop, i) => {
        const photo = (
          <Image
            src={"/media/placeholders/ph-" + stop.file + ".jpg"}
            alt={stop.alt}
            fill
            sizes="(max-width:767px) 94vw, 48vw"
          />
        );
        return (
          <article key={stop.label} className={s.stop} data-stop={i}>
            <div className={s.plate} aria-hidden="true">
              <div className={s.backgroundPrint} data-background-print>
                <Image src={`/media/placeholders/${stop.background}.jpg`} alt="" fill sizes="100vw" />
              </div>
            </div>
            <figure>
              {i === 0 && photo}
              {i === 1 && (
                <>
                  <div className={s.paperBacking} aria-hidden="true" />
                  <div className={s.paper}>{photo}</div>
                </>
              )}
              {i === 2 && (
                <div className={s.returnPrint} data-return-print>
                  {photo}
                </div>
              )}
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
        );
      })}
    </div>
  );
}
