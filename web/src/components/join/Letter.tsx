"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { stories } from "@/content/stories";
import { useBeat } from "@/hooks/useBeat";
import { gsap } from "@/lib/gsap/setup";
import s from "./Letter.module.css";

export type LetterText = { from: string; to: string; year: string; body: string; name: string; ask: string };
export type LetterHandle = { send: () => Promise<void> };

/** A picture of what the form already says, so it is hidden from screen readers. */
export const Letter = forwardRef<LetterHandle, { text: LetterText; still: boolean; turn: string; waiting: boolean }>(
  function Letter({ text, still, turn, waiting }, ref) {
    const post = useRef<HTMLDivElement>(null);
    const sheet = useRef<HTMLDivElement>(null);
    const wake = useRef<SVGSVGElement>(null);
    const leaving = useRef(false);
    const shown = useRef(turn);
    // Until someone writes, one route after another shows what belongs here.
    const beat = useBeat(post, 3000, waiting), sample = waiting && beat ? stories[(beat - 1) % stories.length] : null;
    const content = Object.values(text).join("\n") + (sample?.id ?? "");

    useEffect(() => {
      const letter = sheet.current!;
      const [first, , third] = [...letter.children];
      leaving.current = false;
      if (still) return;
      const context = gsap.context(() => {
        gsap.set(first, { rotationX: -14 });
        gsap.set(third, { rotationX: 18 });
      });
      const lean = { x: 50, y: 50 };
      const apply = () => {
        if (post.current) post.current.style.perspectiveOrigin = `${lean.x}% ${lean.y}%`;
      };
      const x = gsap.quickTo(lean, "x", { duration: 0.8, ease: "power3", onUpdate: apply });
      const y = gsap.quickTo(lean, "y", { duration: 0.8, ease: "power3", onUpdate: apply });
      const move = (event: PointerEvent) => {
        if (leaving.current) return;
        x(50 + (event.clientX / innerWidth - 0.5) * 90);
        y(50 + (event.clientY / innerHeight - 0.5) * 90);
      };
      addEventListener("pointermove", move);
      return () => {
        removeEventListener("pointermove", move);
        gsap.killTweensOf(lean);
        context.revert();
      };
    }, [still]);

    // Each keystroke presses the paper a little; another path turns it over.
    useEffect(() => {
      if (still || leaving.current || !sheet.current) return;
      if (shown.current !== turn) {
        shown.current = turn;
        gsap.fromTo(sheet.current, { rotationY: 0 }, { rotationY: 360, duration: 1.1, ease: "power3.inOut", onComplete: () => { if (sheet.current) gsap.set(sheet.current, { rotationY: 0 }); } });
      } else gsap.fromTo(sheet.current, { z: -22 }, { z: 0, duration: 0.5, ease: "power3.out", overwrite: "auto" });
    }, [content, turn, still]);

    useImperativeHandle(ref, () => ({
      async send() {
        const letter = sheet.current, line = wake.current?.querySelector("path");
        if (still || !letter || !line || !wake.current || !post.current) return;
        leaving.current = true;
        // On a phone the letter sits above the button, possibly out of view.
        const box = letter.getBoundingClientRect();
        if (box.top < 60 || box.bottom > innerHeight) {
          letter.scrollIntoView({ block: "center", behavior: "smooth" });
          await new Promise((done) => setTimeout(done, 650));
        }
        if (!letter.isConnected) return;
        const r = letter.getBoundingClientRect();
        const x0 = r.left + r.width / 2, y0 = r.top + r.height / 2;
        const W = document.documentElement.clientWidth, H = innerHeight;
        wake.current.setAttribute("viewBox", `0 0 ${W} ${H}`);
        line.setAttribute("d", `M${x0} ${y0}C${x0 - W * 0.1} ${y0 + H * 0.34} ${x0 - W * 0.5} ${y0 + H * 0.16} ${W * 0.34} ${H * 0.52}S${W * 0.62} ${H * 0.1} ${W + 260} ${H * 0.16}`);
        const length = line.getTotalLength();
        post.current.dataset.leaving = "";
        const [first, , third] = [...letter.children];
        const trip = { t: 0, gone: 0 };
        gsap.killTweensOf(letter);
        await gsap.timeline({ defaults: { ease: "power2.inOut" } })
          .to(letter, { z: 40, rotationX: 18, rotationY: 0, rotation: 0, duration: 0.45 })
          .to(third, { rotationX: 179, duration: 0.6 }, 0.25)
          .to(first, { rotationX: -178, z: 2, duration: 0.6 }, 0.62)
          .to(letter, { scale: 0.42, duration: 0.9 }, 1.15)
          .to(trip, {
            t: 1, duration: 1.7, ease: "power2.in",
            onUpdate() {
              const p = line.getPointAtLength(length * trip.t), q = line.getPointAtLength(Math.min(length, length * trip.t + 4));
              const angle = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
              gsap.set(letter, { x: p.x - x0, y: p.y - y0, rotation: Math.abs(angle) > 90 ? angle - Math.sign(angle) * 180 : angle, rotationY: Math.sin(trip.t * Math.PI * 2) * 38 });
              line.style.visibility = "visible";
              line.style.strokeDasharray = `${length * trip.t} ${length}`;
            },
          }, 1.3)
          .to(trip, {
            gone: 1, duration: 0.6, ease: "power1.in",
            onUpdate() {
              // A dash of zero length would still paint a round dot.
              line.style.strokeDasharray = `${length * (1 - trip.gone)} ${length}`;
              line.style.strokeDashoffset = `${-length * trip.gone}`;
              if (trip.gone > 0.99) line.style.visibility = "hidden";
            },
          });
      },
    }), [still]);

    const line = (value: string, empty: string) => ({
      children: value || empty,
      "data-empty": value ? undefined : "",
    });
    return (
      <>
      {/* Outside the perspective box, which would capture a fixed child. */}
      <svg ref={wake} className={s.wake} aria-hidden="true"><path /></svg>
      <div ref={post} className={s.post} data-lively={!still || undefined} aria-hidden="true">
        <div className={s.stage}>
          <div ref={sheet} className={s.letter}>
            <div className={s.fold}>
              <div className={s.face}>
                <p className={s.route}>
                  <span {...line(text.from, sample?.from ?? "Odkud")} />
                  <svg viewBox="0 0 120 40" preserveAspectRatio="none"><path d="M2 26C40 26 44 10 70 10S100 20 118 14" /></svg>
                  <span {...line(text.to, sample?.to ?? "Kam")} />
                </p>
                <p className={s.year} {...line(text.year, sample?.year ?? "Rok")} />
              </div>
              <div className={s.back}><b className={s.stamp}>40</b></div>
            </div>
            <div className={s.fold}>
              <div className={s.face}><p className={s.text} {...line(text.body, text.ask)} /></div>
            </div>
            <div className={s.fold}>
              <div className={s.face}>
                <p className={s.name} {...line(text.name, "Jméno")} />
                <b className={s.stamp}>40</b>
              </div>
              <div className={s.back} />
            </div>
          </div>
        </div>
      </div>
      </>
    );
  },
);
