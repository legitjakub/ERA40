/** Play and pause as a drawing: iPhones turn the character ▶ into a blue emoji. */
export function PlayMark({ playing }: { playing: boolean }) {
  return (
    <svg viewBox="0 0 16 16" width="1em" height="1em" fill="currentColor" aria-hidden="true">
      <path d={playing ? "M4 2h2.6v12H4zM9.4 2H12v12H9.4z" : "M4 2l10 6-10 6z"} />
    </svg>
  );
}
