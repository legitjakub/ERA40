import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { Fit } from "@/components/type/Fit";
import { keyed } from "@/lib/lines";
import s from "./PageIntro.module.css";

/** Opening of the pages you only read, and of the lost ones: a scene like all the others (29 Dec 2026). */
export function PageIntro({ lines, tall = lines, ground, lead, people, children }: {
  /** The title in lines from edge to edge, its key word between asterisks. */
  lines: string[];
  /** The same title on a phone, when it breaks elsewhere. */
  tall?: string[];
  ground: string;
  lead: ReactNode;
  /** A cut-out person stands beside the title. */
  people?: { src: string; w: number; h: number };
  children?: ReactNode;
}) {
  return (
    <header className={`scene ${s.intro}`} data-ground={ground} data-head={ground} data-beside={people ? "" : undefined} style={people && { "--ratio": people.w / people.h } as CSSProperties}>
      <h1 className="visually-hidden">{keyed(lines.join(" ")).plain}</h1>
      <div className={`${s.title} ${s.wide}`}>{lines.map((line) => <Fit key={line} text={line} h={30} />)}</div>
      <div className={`${s.title} ${s.tall}`}>{tall.map((line) => <Fit key={line} text={line} h={30} />)}</div>
      {people && <div className={s.people}><Image src={`/media/cut/${people.src}.webp`} alt="" width={people.w} height={people.h} sizes="40vw" priority /></div>}
      <div className={s.words}>
        <p>{lead}</p>
        {children}
      </div>
    </header>
  );
}
