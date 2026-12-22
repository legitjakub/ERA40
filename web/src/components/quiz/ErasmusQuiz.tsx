"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as Pointer } from "react";
import { LAYERS, questions, result, types, type Layer, type TypeId } from "@/content/erasmus-types";
import { useBeat } from "@/hooks/useBeat";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { gsap } from "@/lib/gsap/setup";
import { drawSticker } from "@/lib/sticker";
import { field } from "@/content/fields";
import { wipe } from "@/lib/wipe";
import { PaperFigure, wholeFigure, type Pieces } from "./PaperFigure";
import s from "./ErasmusQuiz.module.css";

type Box = { x: number; y: number; w: number; h: number };
type Step = "intro" | "ask" | "result";

// Spec 028: every question stands on the one ground of the site; the colour lives in the figure.
const SCENES = [field, field, field, field, field, field];
const INTRO: TypeId = "spojovatel";
const READY = "PNG s průhledným pozadím. Obrázek vzniká jen ve tvém prohlížeči.";
const bounds = new Map<string, Box>();

/** Where a piece sits on the shared 600 × 640 sheet, measured once. */
function measure(id: TypeId, layer: Layer): Box {
  const key = id + layer;
  let box = bounds.get(key);
  if (!box) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("style", "position:absolute;visibility:hidden;width:600px;height:640px");
    svg.innerHTML = `<g>${types[id][layer]}</g>`;
    document.body.append(svg);
    const { x, y, width, height } = (svg.firstChild as SVGGElement).getBBox();
    svg.remove();
    box = { x: x - 12, y: y - 12, w: width + 24, h: height + 28 };
    bounds.set(key, box);
  }
  return box;
}

function Piece({ id, layer }: { id: TypeId; layer: Layer }) {
  const svg = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    const { x, y, w, h } = measure(id, layer);
    svg.current?.setAttribute("viewBox", `${x} ${y} ${w} ${h}`);
  }, [id, layer]);
  return <svg ref={svg} dangerouslySetInnerHTML={{ __html: types[id][layer] }} />;
}

/*
 * Six questions, each answer adds one paper piece. Native radios carry the
 * choice, so keyboard and screen readers work; dragging only turns the fan.
 * Nothing is stored or sent.
 */
export function ErasmusQuiz() {
  const reduced = usePrefersReducedMotion();
  const air = useRef<HTMLDivElement>(null);
  const figure = useRef<HTMLDivElement>(null);
  const fan = useRef<HTMLDivElement>(null);
  const focus = useRef<HTMLElement | null>(null);
  const turn = useRef({ v: 0 });
  const drag = useRef<{ id: number; x: number; v: number; moved: boolean } | null>(null);
  const dragged = useRef(false);
  const busy = useRef(false);
  const [step, setStep] = useState<Step>("intro");
  const [at, setAt] = useState(0);
  const [picks, setPicks] = useState<number[]>([]);
  const [active, setActive] = useState(0);
  const [winner, setWinner] = useState<TypeId | null>(null);
  const [sticker, setSticker] = useState<File | null>(null);
  const [message, setMessage] = useState(READY);

  // Before the first question the figure keeps turning into someone else, piece by piece.
  const beat = useBeat(figure, 900, step === "intro");
  const cast = Object.keys(types) as TypeId[], from = cast.indexOf(INTRO);
  const pieces: Pieces =
    step === "intro"
      ? Object.fromEntries(LAYERS.map((layer, i) => [layer, cast[(from + Math.floor((beat + LAYERS.length - 1 - i) / LAYERS.length)) % cast.length]]))
      : winner
        ? wholeFigure(winner)
        : Object.fromEntries(picks.slice(0, at).map((pick, i) => [LAYERS[i], questions[i].a[pick].main]));

  const scene = useCallback(
    (colour: string) => air.current && wipe(air.current, colour, reduced),
    [reduced],
  );
  useEffect(() => {
    const host = air.current!;
    wipe(host, field, true);
    return () => host.replaceChildren();
  }, []);
  useEffect(() => {
    focus.current?.focus({ preventScroll: true });
  }, [step, at]);

  const lay = useCallback(() => {
    const cards = [...(fan.current?.children ?? [])] as HTMLElement[];
    const n = cards.length, w = cards[0]?.offsetWidth ?? 0;
    cards.forEach((card, i) => {
      let d = (((i - turn.current.v) % n) + n) % n;
      if (d > n / 2) d -= n;
      const away = Math.abs(d), near = Math.min(away, 1), swing = Math.sin((d / n) * Math.PI * 2);
      card.style.transform = `translate3d(${(swing * w * 0.66).toFixed(1)}px,${(near * w * 0.07).toFixed(1)}px,${(-near * 130 - Math.max(0, away - 1) * 200).toFixed(1)}px) rotateY(${(-d * 16).toFixed(2)}deg) `;
      card.style.zIndex = String(10 - Math.round(away * 4));
    });
  }, []);
  const select = useCallback(
    (index: number) => {
      const n = questions[0].a.length;
      const next = ((index % n) + n) % n;
      let d = (((next - turn.current.v) % n) + n) % n;
      if (d > n / 2) d -= n; // the short way round
      setActive(next);
      gsap.killTweensOf(turn.current);
      if (reduced) {
        turn.current.v += d;
        lay();
      } else gsap.to(turn.current, { v: turn.current.v + d, duration: 0.65, ease: "power3.out", onUpdate: lay });
    },
    [lay, reduced],
  );
  useLayoutEffect(() => {
    if (step !== "ask" || !fan.current) return;
    lay();
    const resized = new ResizeObserver(lay);
    resized.observe(fan.current);
    return () => resized.disconnect();
  }, [step, at, lay]);
  useEffect(() => {
    const position = turn.current;
    return () => gsap.killTweensOf(position);
  }, []);

  function show(index: number, chosen: number[]) {
    const pick = chosen[index] ?? 0;
    turn.current.v = pick;
    setActive(pick);
    setAt(index);
    setPicks(chosen);
    setWinner(null);
    setStep("ask");
    scene(SCENES[index]);
  }

  /** The chosen piece leaves its card and lands on the figure. */
  async function fly(id: TypeId, layer: Layer) {
    const card = fan.current?.children[active].querySelector("svg");
    const target = figure.current?.getBoundingClientRect();
    if (!card || !target) return;
    const box = measure(id, layer), k = target.width / 600, from = card.getBoundingClientRect();
    const scale = Math.min(from.width / box.w, from.height / box.h);
    const piece = card.cloneNode(true) as SVGSVGElement;
    piece.classList.add(s.flying);
    piece.style.width = `${box.w}px`;
    piece.style.height = `${box.h}px`;
    document.body.append(piece);
    card.style.visibility = "hidden";
    const a = { x: from.left + (from.width - box.w * scale) / 2, y: from.top + (from.height - box.h * scale) / 2 };
    const z = { x: target.left + box.x * k, y: target.top + box.y * k };
    const place = (p: typeof a, size: number, angle: number) => `translate(${p.x}px,${p.y}px) scale(${size}) rotate(${angle}deg)`;
    await piece
      .animate(
        [
          { transform: place(a, scale, 0) },
          { transform: place({ x: (a.x + z.x) / 2, y: Math.min(a.y, z.y) - 60 }, Math.min(Math.max(scale, k), 1.1), -10), offset: 0.5 },
          { transform: place(z, k, 0) },
        ],
        { duration: 820, easing: "cubic-bezier(.65,0,.35,1)", fill: "forwards" },
      )
      .finished.catch(() => {});
    piece.remove();
  }

  async function answer(event: React.FormEvent) {
    event.preventDefault();
    if (busy.current) return;
    busy.current = true;
    const chosen = [...picks.slice(0, at), active];
    if (!reduced) {
      await fly(questions[at].a[active].main, LAYERS[at]);
    }
    busy.current = false;
    if (chosen.length < questions.length) show(chosen.length, chosen);
    else finish(result(chosen), chosen);
  }
  const finish = useCallback((id: TypeId, chosen: number[]) => {
    setPicks(chosen);
    setWinner(id);
    setStep("result");
    setSticker(null);
    setMessage(READY);
    scene(field);
  }, [scene]);

  useEffect(() => {
    if (!winner) return;
    let current = true;
    drawSticker(winner).then(
      (file) => current && setSticker(file),
      () => current && setMessage("Samolepku se nepovedlo připravit. Zkus kvíz projít znovu."),
    );
    return () => {
      current = false;
    };
  }, [winner]);
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_ERA_QA === "1" || process.env.NODE_ENV === "development")
      Object.assign(window, { __quiz: { select, finish: (id: TypeId) => finish(id, []) } });
  }, [select, finish]);

  function save() {
    if (!sticker) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(sticker);
    link.download = sticker.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    setMessage("Samolepka se stahuje.");
  }
  async function share() {
    if (!sticker || !winner) return;
    try {
      await navigator.share({ files: [sticker], title: types[winner].name, text: `Jsem ${types[winner].name}. Jaký jsi Erasmák?` });
    } catch (error) {
      if ((error as Error).name !== "AbortError") setMessage("Sdílení se nepovedlo. Samolepku si můžeš stáhnout.");
    }
  }

  function down(event: Pointer) {
    dragged.current = false;
    if (busy.current || event.button) return;
    gsap.killTweensOf(turn.current);
    drag.current = { id: event.pointerId, x: event.clientX, v: turn.current.v, moved: false };
  }
  useEffect(() => {
    const move = (event: PointerEvent) => {
      const d = drag.current;
      if (!d || d.id !== event.pointerId) return;
      const dx = event.clientX - d.x;
      if (Math.abs(dx) > 6) d.moved = dragged.current = true;
      if (!d.moved) return;
      turn.current.v = d.v - dx / (((fan.current?.firstElementChild as HTMLElement)?.offsetWidth ?? 300) * 0.9);
      lay();
    };
    const up = (event: PointerEvent) => {
      const d = drag.current;
      if (!d || d.id !== event.pointerId) return;
      drag.current = null;
      const delta = turn.current.v - d.v;
      const steps = Math.abs(delta) > 0.18 ? Math.sign(delta) * Math.max(1, Math.round(Math.abs(delta))) : 0;
      if (d.moved) select(Math.round(d.v) + steps);
      else select(Math.round(d.v));
    };
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
    return () => {
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
    };
  }, [lay, select]);

  const type = winner ? types[winner] : null;
  const canShare = sticker !== null && Boolean(navigator.canShare?.({ files: [sticker] }));
  return (
    <div className={s.quiz} data-step={step}>
      <div ref={air} className={s.field} aria-hidden="true" />
      <PaperFigure ref={figure} pieces={pieces} still={reduced} reveal={step === "ask" ? "" : winner ?? "intro"} changing={step === "intro" && beat > 0} />

      {step === "intro" && (
        <section className={s.intro}>
          <h1>Jaký jsi Erasmák?</h1>
          <p className={s.lead}>Šest otázek složí tvého dvojníka. Nakonec si ho stáhneš jako samolepku.</p>
          <button type="button" className={`${s.primary} pill`} onClick={() => show(0, [])}>Začít skládat</button>
          <p className={s.note}>Bez registrace. Odpovědi se neukládají ani neodesílají.</p>
        </section>
      )}

      {step === "ask" && (
        <form className={s.ask} onSubmit={answer}>
          <h1 className="visually-hidden">Jaký jsi Erasmák?</h1>
          <fieldset key={at}>
            <legend>
              <span data-count>{at + 1} ze {questions.length}</span>
              <strong ref={(el) => { focus.current = el; }} tabIndex={-1}>{questions[at].q}</strong>
            </legend>
            <div
              ref={fan}
              className={s.fan}
              onPointerDown={down}
              onClickCapture={(event) => {
                // The click that ends a drag must not choose another card.
                if (!dragged.current) return;
                dragged.current = false;
                event.preventDefault();
                event.stopPropagation();
              }}
            >
              {questions[at].a.map(({ text, main }, i) => (
                <label key={text} className={s.card}>
                  <input type="radio" name="answer" checked={i === active} onChange={() => select(i)} />
                  <span className={s.art} aria-hidden="true"><Piece id={main} layer={LAYERS[at]} /></span>
                  <span className={s.say}>{text}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className={s.steps}>
            <button
              type="button"
              className={s.plain}
              onClick={() => {
                if (busy.current) return;
                if (at) return show(at - 1, picks);
                focus.current = null;
                setStep("intro");
                scene(field);
              }}
            >
              {at ? "Zpět" : "Na úvod"}
            </button>
            <button type="submit" className={`${s.primary} pill`}>To jsem já</button>
          </div>
        </form>
      )}

      {step === "result" && type && (
        <section className={s.result}>
          <h1 ref={(el) => { focus.current = el; }} tabIndex={-1}><span className={s.kicker}>Jsi </span>{type.name}</h1>
          <p className={s.lead}>{type.tag}</p>
          <p className={s.text}>{type.text}</p>
          <div className={s.steps}>
            <button type="button" className={`${s.primary} pill`} disabled={!sticker} onClick={save}>Stáhnout samolepku</button>
            {canShare && <button type="button" className={s.plain} onClick={share}>Sdílet</button>}
            <button type="button" className={s.plain} onClick={() => show(0, [])}>Znovu</button>
          </div>
          <p className={s.note} role="status">{message}</p>
        </section>
      )}
    </div>
  );
}
