"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, type CSSProperties, type MouseEvent } from "react";
import { storyFilm } from "@/content/story-films";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { leaveFilm } from "@/lib/filmHandover";
import { gsap } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import s from "./NextStory.module.css";

type Props = { id: string; name: string; from: string; to: string; field: string };

/** Spec 021: the next window opens as you reach it, and you walk in. */
export function NextStory({ id, name, from, to, field }: Props) {
  const film = storyFilm(id);
  const href = `/pribehy/${id}`;
  const router = useRouter();
  const reduced = usePrefersReducedMotion();
  const root = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const leaving = useRef(false);

  useScene(
    () => {
      if (reduced || !root.current) return;
      leaving.current = false;
      gsap.fromTo(root.current, { "--p": 0 }, {
        "--p": 1,
        ease: "none",
        scrollTrigger: { trigger: root.current, start: "top 55%", end: "bottom bottom", scrub: 0.3 },
      });
    },
    { dependencies: [reduced], scope: root },
  );

  useEffect(() => {
    const element = video.current;
    if (!element || reduced) return;
    let seen = false;
    const update = () => {
      if (seen && !document.hidden) void element.play().catch(() => {});
      else element.pause();
    };
    const observer = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      update();
    });
    observer.observe(element);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
      element.pause();
    };
  }, [reduced]);

  function enter(event: MouseEvent<HTMLAnchorElement>) {
    if (reduced || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const element = root.current;
    if (leaving.current || !element) return;
    leaving.current = true;
    // Open the rest of the way, line the window up with the screen, go in.
    const start = { y: scrollY };
    const end = scrollY + element.getBoundingClientRect().bottom - innerHeight;
    gsap.to(start, {
      y: end,
      duration: Math.min(0.9, Math.abs(end - start.y) / 900),
      ease: "power2.inOut",
      onUpdate: () => scrollTo({ top: start.y, behavior: "instant" }),
      onComplete: () => {
        gsap.to(element, {
          "--p": 1, duration: 0.25, overwrite: true,
          onComplete: () => {
            if (video.current) leaveFilm(id, video.current);
            router.push(href);
          },
        });
      },
    });
  }

  return (
    <section ref={root} className={s.next} style={{ "--field": field, "--focus": film.focus } as CSSProperties} aria-label="Další příběh" data-next-story>
      <Link href={href} className={s.link} onClick={enter}>
        <span className={s.film}>
          <span className={s.view}>
            <Image src={film.poster} alt="" fill sizes="100vw" />
            <video ref={video} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1}>
              <source src={film.small} media="(max-width: 767px)" type="video/mp4" />
              <source src={film.large} type="video/mp4" />
            </video>
          </span>
        </span>
        <span className={s.label}>Další příběh</span>
        <span className={s.words}>
          <span className={s.route}>
            {from} <span aria-hidden="true">⟶</span>
            <span className="visually-hidden"> – </span> {to}
          </span>
          <span className={s.name}>{name}</span>
        </span>
      </Link>
    </section>
  );
}
