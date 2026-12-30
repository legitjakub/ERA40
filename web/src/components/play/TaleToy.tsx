"use client";

import { useState, type ComponentType, type ReactNode } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { Battery } from "./Battery";
import { Island } from "./Island";
import { Lathe } from "./Lathe";
import { Loupe } from "./Loupe";
import { Plate } from "./Plate";
import { Speak } from "./Speak";
import { Votes } from "./Votes";
import { Words } from "./Words";
import s from "./TaleToy.module.css";

/** `help`: the visitor asked to be shown; the toy then finishes by itself, also from the keyboard. `on`: its part is on the screen. */
export type Toy = { on: boolean; done: boolean; help: boolean; reduced: boolean; finish: () => void; say: (text: string) => void };

const toys: Record<string, ComponentType<Toy>> = { sergio: Words, ostrov: Island, anne: Votes, hlasy: Speak, rebecca: Plate, baterie: Battery, inzenyri: Lathe, zpravy: Loupe };

/** Spec 044 · the hard part of a story is something to do: the text and what to do on the left, the toy beside it. */
export function TaleToy({ id, ask, end, on, children }: { id: string; ask: string; end: string; on: boolean; children: ReactNode }) {
  const reduced = usePrefersReducedMotion();
  const [round, setRound] = useState({ n: 0, help: false, done: false, said: "" });
  const Toy = toys[id];
  const again = () => setRound(({ n }) => ({ n: n + 1, help: false, done: false, said: "" }));
  return (
    <div className={s.play} data-story-play={id} data-done={round.done || undefined}>
      <div className={s.side}>
        {children}
        <div className={s.ask} data-in="bottom">
          <p aria-live="polite" data-say>{round.done ? end : round.said || ask}</p>
          <button type="button" className="pill pill--ghost" onClick={() => (round.done ? again() : setRound((now) => ({ ...now, help: true })))}>{round.done ? "Ještě jednou" : "Ukaž mi to"}</button>
        </div>
      </div>
      <div className={s.room} data-in="right">
        <div className={s.stage}>
          {Toy && <Toy key={round.n} on={on} done={round.done} help={round.help} reduced={reduced}
            finish={() => setRound((now) => (now.done ? now : { ...now, done: true }))}
            say={(said) => setRound((now) => (now.done || now.said === said ? now : { ...now, said }))} />}
        </div>
      </div>
    </div>
  );
}
