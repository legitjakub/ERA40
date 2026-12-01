import type { CSSProperties, ReactNode } from "react";
import { PrintStack, type Print } from "./PrintStack";
import s from "./PageIntro.module.css";

/** Opening of the reading pages: lit paper landscape, with a pile of prints if given. */
export function PageIntro({
  title,
  lead,
  children,
  prints,
}: {
  title: ReactNode;
  lead?: ReactNode;
  children?: ReactNode;
  prints?: Print[];
}) {
  const light = { "--a": "#f6f1e7", "--b": "#e7dac3", "--c": "#d5bf9b" } as CSSProperties;
  return (
    <header className={s.intro} data-tall={Boolean(prints) || undefined}>
      <div className="landscape" aria-hidden="true">
        <div className="landscape-sheet" style={light} />
      </div>
      <div className={s.words}>
        <h1 className={s.title}>{title}</h1>
        {lead && <p className={s.lead}>{lead}</p>}
        {children}
      </div>
      {prints && <PrintStack prints={prints} />}
    </header>
  );
}
