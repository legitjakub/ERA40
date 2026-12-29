"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as Pointer } from "react";
import { Fit } from "@/components/type/Fit";
import { LAYERS, blank, questions, result, types, type Layer, type TypeId } from "@/content/erasmus-types";
import { useBeat } from "@/hooks/useBeat";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { gsap } from "@/lib/gsap/setup";
import { openRoad } from "@/lib/motion/road";
import { drawSticker } from "@/lib/sticker";
import s from "./PackQuiz.module.css";

type Box = { x: number; y: number; w: number; h: number };
type Step = "intro" | "ask" | "result";
type Pieces = Partial<Record<Layer, TypeId>>;

const INTRO: TypeId = "spojovatel";
const READY = "PNG s průhledným pozadím. Obrázek vzniká jen ve tvém prohlížeči.";
const asks = ["sun", "teal", "orange", "violet", "green", "azure"];
const all = ["coral", "azure", "sun", "violet", "orange", "teal", "green"];
/** The questions as lines from edge to edge; the words themselves stand in the heading. */
const lines = [["První hodina", "v cizím městě.", "Co uděláš?"], ["Co si sbalíš", "navíc?"], ["Na koleji nikoho", "neznáš. Co teď?"], ["Ujel ti", "poslední autobus."], ["Neděle", "a venku leje."], ["Co si z cesty", "přivezeš?"]];
/** Four colours for four answers, never the one they lie on. */
const colours = (at: number) => { const rest = all.filter((one) => one !== asks[at]); return [0, 1, 2, 3].map((k) => rest[(k + at) % rest.length]); };
const own: Record<TypeId, { ground: string; lines: string[] }> = {
  dobrodruh: { ground: "coral", lines: ["Dobrodruh"] },
  spojovatel: { ground: "sun", lines: ["Spojovatel", "lidí"] },
  snilek: { ground: "violet", lines: ["Věčný", "snílek"] },
  menic: { ground: "green", lines: ["Měnič", "světa"] },
  kuchyn: { ground: "orange", lines: ["Šéf společné", "kuchyně"] },
  slova: { ground: "teal", lines: ["Sběratel", "slov"] },
};
const DEPTH: Record<Layer, number> = { back: -26, body: -8, head: 0, hair: 9, face: 6, prop: 20 };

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
    box = { x: x - 8, y: y - 8, w: width + 16, h: height + 16 };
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
 * Spec 037 · you pack yourself. Four answers lie in four colours over the
 * floor of the screen; you throw one into the suitcase (or tap it) and it
 * grows on the figure that stands in it. One step, not two. Every question
 * opens its own colour as a road. Nothing is stored or sent.
 */
export function PackQuiz() {
  const reduced = usePrefersReducedMotion();
  const root = useRef<HTMLDivElement>(null), field = useRef<HTMLDivElement>(null), figure = useRef<HTMLDivElement>(null);
  const focus = useRef<HTMLElement | null>(null);
  const busy = useRef(false), dragged = useRef(false);
  const held = useRef<{ id: number; x: number; y: number; art: HTMLElement; far: number; vy: number; ly: number; lt: number } | null>(null);
  const [step, setStep] = useState<Step>("intro");
  const [at, setAt] = useState(0);
  const [picks, setPicks] = useState<number[]>([]);
  const [winner, setWinner] = useState<TypeId | null>(null);
  const [sticker, setSticker] = useState<File | null>(null);
  const [message, setMessage] = useState(READY);
  const ground = step === "ask" ? asks[at] : winner ? own[winner].ground : "coral";

  // Before the first question the figure keeps turning into someone else, piece by piece.
  const beat = useBeat(figure, 900, step === "intro");
  const cast = Object.keys(types) as TypeId[], from = cast.indexOf(INTRO);
  const pieces: Pieces =
    step === "intro"
      ? Object.fromEntries(LAYERS.map((layer, i) => [layer, cast[(from + Math.floor((beat + LAYERS.length - 1 - i) / LAYERS.length)) % cast.length]]))
      : winner
        ? Object.fromEntries(LAYERS.map((layer) => [layer, winner]))
        : Object.fromEntries(picks.slice(0, at).map((pick, i) => [LAYERS[i], questions[i].a[pick].main]));
  const bare = LAYERS.some((layer) => !pieces[layer]);

  const painted = useRef(false);
  useEffect(() => {
    openRoad(field.current!, ground, reduced || !painted.current, innerWidth > innerHeight && step === "ask" ? 0.78 : 0.5);
    painted.current = true;
  }, [ground, reduced]); // eslint-disable-line react-hooks/exhaustive-deps -- a new colour opens the road, a new step alone does not
  useEffect(() => { focus.current?.focus({ preventScroll: true }); }, [step, at]);

  // The layers of the figure lean apart after the pointer or a finger.
  useEffect(() => {
    const target = figure.current!;
    if (reduced) return;
    const x = gsap.quickTo(target, "--x", { duration: 0.6, ease: "power3" }), y = gsap.quickTo(target, "--y", { duration: 0.6, ease: "power3" });
    const lean = (event: PointerEvent) => { x((event.clientX / innerWidth - 0.5) * 2); y((event.clientY / innerHeight - 0.5) * 2); };
    addEventListener("pointermove", lean, { passive: true });
    return () => { removeEventListener("pointermove", lean); gsap.killTweensOf(target); target.style.removeProperty("--x"); target.style.removeProperty("--y"); };
  }, [reduced]);

  const show = (index: number, chosen: number[]) => {
    setAt(index);
    setPicks(chosen);
    setWinner(null);
    setStep("ask");
    root.current!.scrollIntoView({ block: "start", behavior: "instant" });
  };
  const finish = useCallback((id: TypeId, chosen: number[]) => {
    setPicks(chosen);
    setWinner(id);
    setStep("result");
    setSticker(null);
    setMessage(READY);
  }, []);

  /** The thrown piece turns over in the air and lands on the figure; the suitcase gives way under it. */
  async function fly(art: HTMLElement, id: TypeId, layer: Layer) {
    const svg = art.querySelector("svg")!, target = figure.current!.querySelector("[data-sheet]")!.getBoundingClientRect();
    const box = measure(id, layer), k = target.width / 600, start = svg.getBoundingClientRect();
    const scale = Math.min(start.width / box.w, start.height / box.h), piece = svg.cloneNode(true) as SVGSVGElement;
    piece.setAttribute("class", s.flying);
    piece.style.width = `${box.w}px`;
    piece.style.height = `${box.h}px`;
    document.body.append(piece);
    art.style.visibility = "hidden";
    const a = { x: start.left + (start.width - box.w * scale) / 2, y: start.top + (start.height - box.h * scale) / 2 }, z = { x: target.left + box.x * k, y: target.top + box.y * k };
    const place = (p: typeof a, size: number, angle: number) => `translate(${p.x}px,${p.y}px) scale(${size}) rotate(${angle}deg)`;
    await piece.animate(
      [{ transform: place(a, scale, 0), easing: "cubic-bezier(.2,.6,.5,1)" }, { transform: place({ x: (a.x + z.x * 2) / 3, y: Math.min(a.y, z.y) - innerHeight * 0.1 }, (scale + k) / 2, z.x > a.x ? 16 : -16), offset: 0.56, easing: "cubic-bezier(.6,0,.9,.6)" }, { transform: place(z, k, 0) }],
      { duration: 640, fill: "forwards" },
    ).finished.catch(() => {});
    piece.remove();
    figure.current?.animate([{ transform: "none" }, { transform: "scale(1.05,.93)", offset: 0.3 }, { transform: "scale(.98,1.03)", offset: 0.65 }, { transform: "none" }], { duration: 420, easing: "ease-out" });
  }
  async function answer(index: number, art: HTMLElement) {
    if (busy.current) return;
    busy.current = true;
    const chosen = [...picks.slice(0, at), index];
    if (!reduced) await fly(art, questions[at].a[index].main, LAYERS[at]);
    busy.current = false;
    if (chosen.length < questions.length) show(chosen.length, chosen);
    else finish(result(chosen), chosen);
  }

  const grab = (event: Pointer<HTMLElement>) => {
    dragged.current = false;
    if (busy.current || reduced || event.button) return;
    const art = event.currentTarget;
    art.setPointerCapture(event.pointerId);
    held.current = { id: event.pointerId, x: event.clientX, y: event.clientY, art, far: 0, vy: 0, ly: event.clientY, lt: event.timeStamp };
  };
  const drag = (event: Pointer<HTMLElement>) => {
    const h = held.current;
    if (!h || h.id !== event.pointerId) return;
    const dx = event.clientX - h.x, dy = event.clientY - h.y;
    h.far = Math.max(h.far, Math.hypot(dx, dy));
    if (h.far < 8) return;
    h.vy = (event.clientY - h.ly) / Math.max(1, event.timeStamp - h.lt);
    h.ly = event.clientY;
    h.lt = event.timeStamp;
    dragged.current = true;
    h.art.dataset.held = "";
    h.art.style.transform = `translate(${dx}px, ${dy}px) rotate(${Math.max(-24, Math.min(24, dx * 0.08))}deg)`;
  };
  const drop = (event: Pointer<HTMLElement>, index: number) => {
    const h = held.current;
    if (!h || h.id !== event.pointerId) return;
    held.current = null;
    if (!dragged.current) return;
    const thrown = event.type === "pointerup" && (h.vy < -0.45 || event.clientY - h.y < -innerHeight * 0.1);
    if (thrown) return void answer(index, h.art);
    delete h.art.dataset.held;
    h.art.animate([{ transform: h.art.style.transform }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.3,1.5,.5,1)" });
    h.art.style.transform = "";
  };

  useEffect(() => {
    if (!winner) return;
    let current = true;
    drawSticker(winner).then((file) => current && setSticker(file), () => current && setMessage("Samolepku se nepovedlo připravit. Zkus kvíz projít znovu."));
    return () => { current = false; };
  }, [winner]);
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_ERA_QA === "1" || process.env.NODE_ENV === "development") Object.assign(window, { __quiz: { finish: (id: TypeId) => finish(id, []) } });
  }, [finish]);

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
  const type = winner ? types[winner] : null;
  const canShare = sticker !== null && Boolean(navigator.canShare?.({ files: [sticker] }));

  return (
    <div ref={root} className={`scene ${s.quiz}`} data-step={step} data-ground={ground} data-head={ground}>
      <div ref={field} className={s.field} aria-hidden="true" />
      {step !== "ask" && (
        <div key={winner ?? "intro"} className={s.title} data-new={winner ?? undefined}>
          {(winner ? own[winner].lines : ["Jaký jsi", "Erasmák?"]).map((line, k, { length }) => <Fit key={line} text={line} h={length > 1 ? (winner ? (/[ŠČŘŽ]/.test(line) ? 25 : 32) : k ? 31 : 29) : 50} />)}
        </div>
      )}

      <div ref={figure} className={s.case} aria-hidden="true">
        <svg className={s.lid} viewBox="0 0 600 800"><path fill="#0b1b33" d="M62 236h476a30 30 0 0 1 30 30v394H32V266a30 30 0 0 1 30-30z" /><path fill="#fff" d="M64 268h472v380H64z" /><path fill="#ffed00" d="M150 268h26v380h-26zM424 268h26v380h-26z" /></svg>
        <div className={s.sheet} data-sheet>
          {bare && <svg viewBox="0 0 600 640" dangerouslySetInnerHTML={{ __html: blank.replaceAll("#fff", "#cfe4f5") }} />}
          {LAYERS.map((layer) => {
            const id = pieces[layer];
            return id && <svg key={layer + id} viewBox="0 0 600 640" className={step === "ask" ? undefined : s.turned} style={{ "--d": DEPTH[layer] } as React.CSSProperties} dangerouslySetInnerHTML={{ __html: types[id][layer] }} />;
          })}
        </div>
        <svg className={s.shell} viewBox="0 0 600 800"><path fill="#0b1b33" d="M12 612h576v156a32 32 0 0 1-32 32H44a32 32 0 0 1-32-32z" /><path fill="#ffed00" d="M0 600h600v28H0zM112 616h62v50h-62zM426 616h62v50h-62z" /><path fill="none" stroke="#ffed00" strokeWidth="18" strokeLinecap="round" d="M236 736v-22q0-22 22-22h84q22 0 22 22v22" /></svg>
      </div>

      {step === "intro" && (
        <section className={s.words}>
          <h1 className="visually-hidden">Jaký jsi Erasmák?</h1>
          <p className={s.lead}>Šest otázek složí tvého dvojníka. Odpovědi házej do kufru.</p>
          <button type="button" className="pill pill--yellow" onClick={() => show(0, [])}>Začít skládat</button>
          <p className={s.note}>Bez registrace. Odpovědi se neukládají ani neodesílají.</p>
        </section>
      )}

      {step === "ask" && (
        <section className={s.ask} aria-labelledby="ask-title">
          <h1 className="visually-hidden">Jaký jsi Erasmák?</h1>
          <div className={s.question} key={at}>
            <h2 id="ask-title" className="visually-hidden" ref={(el) => { focus.current = el; }} tabIndex={-1}>{questions[at].q}</h2>
            <div className={s.lines} data-lines={lines[at].length}>{lines[at].map((line) => <Fit key={line} text={line} h={0} />)}</div>
            <p>
              <span data-count>{at + 1} ze {questions.length}</span>
              <button type="button" onClick={() => { if (busy.current) return; if (at) return show(at - 1, picks); focus.current = null; setStep("intro"); }}>{at ? "Zpět" : "Na úvod"}</button>
            </p>
          </div>
          <ul className={s.answers} key={`a${at}`}>
            {questions[at].a.map(({ text, main }, i) => (
              <li key={text} style={{ "--k": i } as React.CSSProperties}>
                <button
                  type="button" data-answer data-ground={colours(at)[i]} aria-pressed={picks[at] === i || undefined}
                  onClickCapture={(event) => { if (dragged.current) { dragged.current = false; event.preventDefault(); event.stopPropagation(); } }}
                  onClick={(event) => void answer(i, event.currentTarget.querySelector<HTMLElement>("[data-art]")!)}
                >
                  <span className={s.art} data-art aria-hidden="true" onPointerDown={grab} onPointerMove={drag} onPointerUp={(event) => drop(event, i)} onPointerCancel={(event) => drop(event, i)}>
                    <Piece id={main} layer={LAYERS[at]} />
                  </span>
                  <span className={s.say}>{text}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {step === "result" && type && (
        <section className={s.words}>
          <h1 className="visually-hidden" ref={(el) => { focus.current = el; }} tabIndex={-1}>Jsi {type.name}</h1>
          <p className={s.lead}>{type.tag}</p>
          <p className={s.text}>{type.text}</p>
          <div className={s.steps}>
            <button type="button" className="pill" disabled={!sticker} onClick={save}>Stáhnout samolepku</button>
            {canShare && <button type="button" className={s.plain} onClick={share}>Sdílet</button>}
            <button type="button" className={s.plain} onClick={() => show(0, [])}>Znovu</button>
          </div>
          <p className={s.note} role="status">{message}</p>
        </section>
      )}
    </div>
  );
}
