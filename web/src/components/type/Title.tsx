import { Keyed } from "./Key";
import s from "./Title.module.css";

/**
 * Spec 045 · a title of a few short lines, all in one size (`--size` of the
 * scene). `tall` breaks it differently on an upright screen. The key word
 * stands between asterisks.
 */
export function Title({ id, wide, tall, as: Tag = "h2", className = "" }: { id?: string; wide: string[]; tall?: string[]; as?: "h1" | "h2" | "h3"; className?: string }) {
  const set = (lines: string[], name: string) => <span className={name}>{lines.map((line) => <span key={line}><Keyed text={line} />{" "}</span>)}</span>;
  return <Tag id={id} className={`${s.title} ${className}`} data-title>{set(wide, tall ? s.wide : "")}{tall && set(tall, s.tall)}</Tag>;
}
