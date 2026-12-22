"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FooterStream } from "./FooterStream";
import s from "./SiteFooter.module.css";

/*
 * No second call where the page itself ends on one: the homepage doors, the
 * form and the invitation at the end of every story. Decided from the path,
 * not with main:has(...), because pages visited before stay hidden in the
 * document and would still match.
 */
const ends = (path: string) => path === "/" || path.startsWith("/zapojte-se") || /^\/pribehy\/[^/]+/.test(path);

export function FooterCall() {
  const path = usePathname();
  if (ends(path)) return null;
  return (
    <div className={s.call}>
      <p className={s.ask}>Co z&nbsp;tvé cesty pokračuje?</p>
      <FooterStream>
        <Link className="pill pill--yellow" href="/zapojte-se">Sdílet příběh</Link>
      </FooterStream>
    </div>
  );
}
