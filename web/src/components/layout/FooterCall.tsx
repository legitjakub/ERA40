"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FooterStream } from "./FooterStream";
import s from "./SiteFooter.module.css";

/*
 * Every page in scenes ends on the way to the next one (spec 037); only the
 * pages you read still ask. Decided from the path: pages visited before stay
 * hidden in the document.
 */
const asks = ["/credits", "/placeholders", "/ochrana-osobnich-udaju"];

export function FooterCall() {
  const path = usePathname();
  if (!asks.includes(path)) return null;
  return (
    <div className={s.call}>
      <p className={s.ask}>Co z&nbsp;tvé cesty pokračuje?</p>
      <FooterStream>
        <Link className="pill pill--yellow" href="/zapojte-se">Sdílet příběh</Link>
      </FooterStream>
    </div>
  );
}
