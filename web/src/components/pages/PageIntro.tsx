import type { ReactNode } from "react";
import { PrintStack, type Print } from "./PrintStack";
import s from "./PageIntro.module.css";

/** Opening of the reading pages: one flat field, with a pile of photographs if given. */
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
  return (
    <header className={s.intro} data-tall={Boolean(prints) || undefined}>
      <div className={s.words}>
        <h1 className={s.title}>{title}</h1>
        {lead && <p className={s.lead}>{lead}</p>}
        {children}
      </div>
      {prints && <PrintStack prints={prints} />}
    </header>
  );
}
