/*
 * Spec 032 · Linka. One line from a to b that makes one loop halfway: the
 * journey that goes on. The loop lies on the side `toward` points to. Every
 * joint keeps its tangent, so the line has no corner.
 */
export function loopPath(ax: number, ay: number, bx: number, by: number, radius: number, toward: [number, number]): string {
  const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1;
  const ux = dx / L, uy = dy / L;
  // Across the way, on the side of `toward`.
  const side = -uy * toward[0] + ux * toward[1] >= 0 ? 1 : -1, vx = -uy * side, vy = ux * side;
  const r = Math.min(radius, L / 5), k = 0.5523 * r;
  const mx = ax + dx / 2, my = ay + dy / 2, cx = mx + vx * r, cy = my + vy * r;
  const at = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  // The loop in four quarters: start, ahead, across, behind, start; each with its tangent.
  const q: [number, number, number, number][] = [
    [mx, my, ux, uy],
    [cx + ux * r, cy + uy * r, vx, vy],
    [cx + vx * r, cy + vy * r, -ux, -uy],
    [cx - ux * r, cy - uy * r, -vx, -vy],
    [mx, my, ux, uy],
  ];
  let d = `M${at(ax, ay)} C${at(ax + ux * L * 0.22 - vx * L * 0.05, ay + uy * L * 0.22 - vy * L * 0.05)} ${at(mx - ux * L * 0.18, my - uy * L * 0.18)} ${at(mx, my)}`;
  for (let i = 0; i < 4; i++) {
    const [x0, y0, tx0, ty0] = q[i], [x1, y1, tx1, ty1] = q[i + 1];
    d += ` C${at(x0 + tx0 * k, y0 + ty0 * k)} ${at(x1 - tx1 * k, y1 - ty1 * k)} ${at(x1, y1)}`;
  }
  return `${d} C${at(mx + ux * L * 0.18, my + uy * L * 0.18)} ${at(bx - ux * L * 0.22 + vx * L * 0.05, by - uy * L * 0.22 + vy * L * 0.05)} ${at(bx, by)}`;
}
