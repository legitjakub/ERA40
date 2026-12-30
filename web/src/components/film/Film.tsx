import Image from "next/image";
import s from "./Film.module.css";

/** The scene that shows a film says when it runs: only while somebody can see it. */
export function play(film: HTMLVideoElement | null, on: boolean) {
  if (!film || film.paused !== on) return;
  if (on) void film.play().catch(() => {});
  else film.pause();
}

/** Spec 040 · a short silent 16:9 film (cut by scripts/film.swift, `-s` is the one for a phone) over its first frame. `still` leaves the frame alone, `first` loads it before anything else. */
export function Film({ id, alt, aim = "50% 50%", still, first, sizes = "(max-aspect-ratio: 5/6) 200vw, 100vw" }: { id: string; alt: string; aim?: string; still: boolean; first?: boolean; sizes?: string }) {
  return (
    <>
      <Image className={s.film} src={`/media/films/${id}.jpg`} alt={alt} fill sizes={sizes} style={{ objectPosition: aim }} draggable={false} {...(first && { loading: "eager", fetchPriority: "high" })} />
      {!still && (
        <video className={s.film} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} style={{ objectPosition: aim }}>
          <source src={`/media/films/${id}-s.mp4`} media="(max-width: 767px)" type="video/mp4" />
          <source src={`/media/films/${id}.mp4`} type="video/mp4" />
        </video>
      )}
    </>
  );
}
