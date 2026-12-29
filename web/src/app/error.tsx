"use client";

import Link from "next/link";
import { PageIntro } from "@/components/pages/PageIntro";
import s from "./lost.module.css";

/* Blueprint v0.2 copy C11: no technical detail and no promise of contact. */
export default function RouteError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main id="main">
      <PageIntro
        title="Tady se cesta přerušila."
        lines={["Tady se cesta", "přerušila."]}
        ground="orange"
        people={{ src: "batoh", w: 619, h: 1608 }}
        lead="Stránku se nepodařilo zobrazit."
      >
        <div className={s.actions}>
          <button type="button" className="pill" onClick={() => reset()}>
            Načíst znovu
          </button>
          <Link className="pill pill--ghost" href="/">
            Zpět na výstavu
          </Link>
        </div>
      </PageIntro>
    </main>
  );
}
