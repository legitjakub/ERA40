"use client";

import Image from "next/image";
import { useRef, type CSSProperties } from "react";
import { sectorBreakdown, sectorPeriod, sectorSource } from "@/content/stats";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { gsap, ScrollTrigger } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { scrollToPosition } from "@/lib/motion/scroll";
import s from "./Sectors.module.css";

/** Topic colours from the Erasmus+ manual (p. 7), only suggestions there, so none belongs to a sector. */
const look: Record<string, { color: string; photo: string; alt: string }> = {
  he: { color: "#007fc7", photo: "/media/placeholders/ph-study-group.jpg", alt: "Studenti pracují společně v knihovně" },
  youth: { color: "#f59d2d", photo: "/media/placeholders/ph-youth.jpg", alt: "Skupina mladých lidí při diskusi" },
  vet: { color: "#689f38", photo: "/media/placeholders/ph-workshop.jpg", alt: "Mistr ukazuje učni postup v dílně" },
  school: { color: "#5dbfbe", photo: "/media/stories/ucitelka.jpg", alt: "Učitelka s dětmi při výuce venku" },
  adult: { color: "#e86f6f", photo: "/media/placeholders/ph-painting-class.jpg", alt: "Lidé malují na společném kurzu" },
};
const format = (n: number) => new Intl.NumberFormat("cs-CZ").format(n);
/** The light ground of a topic: 16 % of its colour in white. */
const tint = (hex: string) => {
  const c = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
  return `rgb(${c.map((v) => Math.round(255 + (v - 255) * 0.16)).join(" ")})`;
};
const N = sectorBreakdown.length;
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/*
 * Spec 032 · Sektory, in place of the crowd of dots. The manual marks the
 * chosen sector with an outlined pill (p. 8); the pill travels down the list.
 * Reference gridmorphic "pinned image mask reveal": the picture stands, the
 * next one rises from below with the scroll, every item has its own light
 * ground. Here the picture is a circle and the ground the topic colour.
 */
export function Sectors() {
  const root = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();

  useScene(
    () => {
      const host = root.current;
      if (!host) return;
      const stage = host.querySelector<HTMLElement>("[data-sectors-stage]")!;
      const buttons = [...host.querySelectorAll<HTMLButtonElement>("[data-sector]")];
      const photos = [...host.querySelectorAll<HTMLElement>("[data-sector-photo]")];
      const pill = host.querySelector<HTMLElement>("[data-pill]")!, disc = host.querySelector<HTMLElement>("[data-disc]")!;
      const figure = host.querySelector<HTMLElement>("[data-figure]")!, detail = host.querySelector<HTMLElement>("[data-detail]")!;
      const count = { v: sectorBreakdown[0].value };
      let at = -1, trigger: ScrollTrigger | null = null;
      const fit = (instant: boolean) => {
        const b = buttons[Math.max(0, at)];
        pill.toggleAttribute("data-instant", instant);
        pill.style.transform = `translate(${b.offsetLeft}px, ${b.offsetTop}px)`;
        pill.style.width = `${b.offsetWidth}px`;
        pill.style.height = `${b.offsetHeight}px`;
      };
      const go = (i: number, instant = false) => {
        if (i === at) return;
        at = i;
        const sector = sectorBreakdown[i], { color } = look[sector.id];
        buttons.forEach((b, k) => (k === i ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current")));
        fit(instant);
        stage.style.setProperty("--ground", tint(color));
        stage.style.setProperty("--sector", color);
        if (!trigger) photos.forEach((p, k) => (p.style.clipPath = k <= i ? "inset(0% 0% 0% 0%)" : "inset(100% 0% 0% 0%)"));
        gsap.to(count, {
          v: sector.value, duration: instant || reduced ? 0 : 0.9, ease: "power2.out", overwrite: true,
          onUpdate: () => { figure.textContent = format(Math.round(count.v)); },
        });
        detail.textContent = sector.detail;
        host.dataset.at = String(i);
      };
      // The scroll owns the picture at every pixel: in the last 38 % of a sector the next one rises.
      const scrub = (self: ScrollTrigger) => {
        const f = Math.min(N - 0.0001, self.progress * N), i = Math.floor(f), t = f - i;
        const rise = i < N - 1 ? clamp01((t - 0.62) / 0.38) : 0;
        photos.forEach((p, k) => {
          p.style.clipPath = k <= i ? "inset(0% 0% 0% 0%)" : k === i + 1 ? `inset(${((1 - rise) * 100).toFixed(2)}% 0% 0% 0%)` : "inset(100% 0% 0% 0%)";
        });
        go(rise > 0.5 ? i + 1 : i);
      };
      if (!reduced) {
        host.dataset.live = "";
        trigger = ScrollTrigger.create({ trigger: host, start: "top top", end: "bottom bottom", onUpdate: scrub, onRefresh: scrub });
      }
      if (at < 0) go(0, true);
      const press = (event: Event) => {
        const i = buttons.indexOf(event.currentTarget as HTMLButtonElement);
        if (!trigger) return go(i);
        scrollToPosition(trigger.start + ((i + 0.3) / N) * (trigger.end - trigger.start), reduced);
      };
      for (const b of buttons) b.addEventListener("click", press);
      const resize = new ResizeObserver(() => fit(true));
      resize.observe(stage);
      void document.fonts.ready.then(() => fit(true));
      // The circle leans toward the pointer a little, like a coin under a finger.
      const rx = gsap.quickTo(disc, "rotationX", { duration: 0.8, ease: "power3.out" });
      const ry = gsap.quickTo(disc, "rotationY", { duration: 0.8, ease: "power3.out" });
      const lean = (event: PointerEvent) => {
        if (reduced || event.pointerType !== "mouse") return;
        const r = disc.getBoundingClientRect();
        ry(gsap.utils.clamp(-6, 6, ((event.clientX - (r.left + r.width / 2)) / r.width) * 10));
        rx(gsap.utils.clamp(-6, 6, (-(event.clientY - (r.top + r.height / 2)) / r.height) * 10));
      };
      const rest = () => { rx(0); ry(0); };
      stage.addEventListener("pointermove", lean, { passive: true });
      stage.addEventListener("pointerleave", rest);
      return () => {
        gsap.killTweensOf(count);
        resize.disconnect();
        for (const b of buttons) b.removeEventListener("click", press);
        stage.removeEventListener("pointermove", lean);
        stage.removeEventListener("pointerleave", rest);
        delete host.dataset.live;
        delete host.dataset.at;
        photos.forEach((p, k) => (p.style.clipPath = k ? "inset(100% 0% 0% 0%)" : ""));
        pill.removeAttribute("style");
        stage.style.setProperty("--ground", tint(look[sectorBreakdown[0].id].color));
        stage.style.setProperty("--sector", look[sectorBreakdown[0].id].color);
      };
    },
    { dependencies: [reduced], scope: root },
  );

  const first = sectorBreakdown[0];
  return (
    <div ref={root} className={s.sectors} data-scene="sectors">
      <div className={s.stage} data-sectors-stage style={{ "--ground": tint(look[first.id].color), "--sector": look[first.id].color } as CSSProperties}>
        <div className={s.left}>
          <h3 className={s.ask}>Kdo všechno jel?</h3>
          <div className={s.listwrap}>
            <i className={s.pill} data-pill aria-hidden="true" />
            <ul className={s.list}>
              {sectorBreakdown.map((sector, i) => (
                <li key={sector.id}>
                  <button type="button" data-sector aria-current={i === 0 ? "true" : undefined}>
                    {/* One flex item, so a wrapped name keeps its number after it. */}
                    <span>{sector.label}<span className={s.n}>{"\u00a0"}{format(sector.value)}</span></span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className={s.figure}>
            <b data-figure>{format(first.value)}</b>
            <p data-detail>{first.detail}</p>
            <p className={s.source}>{sectorPeriod} Zdroj: <a href={sectorSource.url}>{sectorSource.label}</a>.</p>
          </div>
        </div>
        <div className={s.right}>
          <div className={s.disc} data-disc>
            {sectorBreakdown.map((sector, i) => (
              <div key={sector.id} className={s.photo} data-sector-photo style={{ zIndex: i, clipPath: i ? "inset(100% 0% 0% 0%)" : undefined }}>
                <Image src={look[sector.id].photo} alt={look[sector.id].alt} fill sizes="(max-width: 767px) 68vw, 40vw" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
