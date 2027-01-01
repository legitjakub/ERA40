import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/pages/PageIntro";
import s from "./lost.module.css";

export const metadata: Metadata = {
  title: "Stránka nenalezena",
};

/* Blueprint v0.2 copy C10. */
export default function NotFound() {
  return (
    <main id="main">
      <PageIntro
        lines={["Sem žádná", "cesta *nevede.*"]}
        ground="coral"
        people={{ src: "dvojice", w: 978, h: 1700 }}
        lead="Adresa neexistuje, nebo se změnila."
      >
        <div className={s.actions}>
          <Link className="pill" href="/">
            Na úvod
          </Link>
          <Link className="pill pill--ghost" href="/pribehy">
            Všechny příběhy
          </Link>
        </div>
      </PageIntro>
    </main>
  );
}
