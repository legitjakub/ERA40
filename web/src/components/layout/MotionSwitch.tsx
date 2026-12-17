"use client";

import { setReduceMotionPreference, usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import s from "./SiteFooter.module.css";

/** The motion switch lives in the footer of every page (moved out of the menu on 17. 12. 2026). */
export function MotionSwitch() {
  const reduced = usePrefersReducedMotion();
  return (
    <label className={s.motion}>
      <input type="checkbox" role="switch" checked={reduced} onChange={(event) => setReduceMotionPreference(event.target.checked)} />
      Omezit pohyb
    </label>
  );
}
