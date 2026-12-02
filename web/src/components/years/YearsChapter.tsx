import { YearsWheel } from "./YearsWheel";
import s from "./YearsWheel.module.css";

export function YearsChapter() {
  return (
    <div id="historie" data-section="historie" data-chapter="03" data-wheel-track className={s.track}>
      <YearsWheel chapter />
    </div>
  );
}
