import type { CSSProperties, Ref } from "react";
import { CaseFront, CaseLid } from "@/components/suitcase/Case";
import { LAYERS, blank, types, type Layer, type TypeId } from "@/content/erasmus-types";
import s from "./Figure.module.css";

export type Pieces = Partial<Record<Layer, TypeId>>;
const DEPTH: Record<Layer, number> = { back: -26, body: -8, head: 0, hair: 9, face: 6, prop: 20 };

/** Who stands in the suitcase first. */
const INTRO: TypeId = "spojovatel";
/** Before anybody plays, the figure turns into the next person piece by piece, one with every beat. */
export const lineup = (beat: number): Pieces => {
  const cast = Object.keys(types) as TypeId[], from = cast.indexOf(INTRO), n = LAYERS.length;
  return Object.fromEntries(LAYERS.map((layer, i) => [layer, cast[(from + Math.floor((beat + n - 1 - i) / n)) % cast.length]]));
};

/** The Erasmák who stands in the suitcase, put together from the pieces of six people. `turns`: a new piece jumps in. */
export function Figure({ ref, pieces, turns = true, className = "" }: { ref?: Ref<HTMLDivElement>; pieces: Pieces; turns?: boolean; className?: string }) {
  return (
    <div ref={ref} className={`${s.case} ${className}`} aria-hidden="true">
      <CaseLid className={s.lid} />
      <div className={s.sheet} data-sheet>
        {LAYERS.some((layer) => !pieces[layer]) && <svg viewBox="0 0 600 640" dangerouslySetInnerHTML={{ __html: blank.replaceAll("#fff", "#cfe4f5") }} />}
        {LAYERS.map((layer) => {
          const id = pieces[layer];
          return id && <svg key={layer + id} viewBox="0 0 600 640" className={turns ? s.turned : undefined} style={{ "--d": DEPTH[layer] } as CSSProperties} dangerouslySetInnerHTML={{ __html: types[id][layer] }} />;
        })}
      </div>
      <CaseFront />
    </div>
  );
}
