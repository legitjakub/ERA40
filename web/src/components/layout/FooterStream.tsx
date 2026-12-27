import type { ReactNode } from "react";
import { LoopLine } from "@/components/line/LoopLine";
import s from "./SiteFooter.module.css";

/*
 * Spec 032 · the end of the pages. Spec 030 had the crowd of the numbers walk
 * through here; now it is the line with one loop, and it ends at the yellow
 * button: the next story is yours.
 */
export function FooterStream({ children }: { children: ReactNode }) {
  return (
    <div className={s.stream}>
      <LoopLine kind="footer" />
      {children}
    </div>
  );
}
