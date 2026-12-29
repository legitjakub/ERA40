/** Breaks a sentence into `count` lines as even as its words allow (a hard space holds its words together). */
export function evenLines(text: string, count: number): string[] {
  const words = text.split(" "), n = words.length, most = Math.min(count, n);
  const long = (a: number, b: number) => words.slice(a, b).join(" ").length;
  let best = words.map((_, end) => ({ worst: long(0, end + 1), cuts: [] as number[] }));
  for (let line = 1; line < most; line++)
    best = words.map((_, end) => {
      let top = { worst: Infinity, cuts: [] as number[] };
      for (let cut = line; cut <= end; cut++) {
        const worst = Math.max(best[cut - 1].worst, long(cut, end + 1));
        if (worst < top.worst) top = { worst, cuts: [...best[cut - 1].cuts, cut] };
      }
      return top;
    });
  const cuts = [0, ...best[n - 1].cuts, n];
  return cuts.slice(1).map((end, i) => words.slice(cuts[i], end).join(" "));
}
