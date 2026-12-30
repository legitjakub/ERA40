/** A small word leads to the next one; another leans on the one before it. */
const hold = /^(pro|než|při|jak|že|do|na|od|po|za|ze|ve|ke|nad|pod|před|první|dvou|tolik)$/i, lean = /^(se|si|jsem|jsme|byly)$/;

/**
 * Breaks a sentence into at most `count` lines. The longest line sets the size
 * of the type, so it stays short; it may be a third longer when the lines then
 * end where the thought does: after a comma or a full stop, and rather not
 * after "pro" or before "se" (spec 043). A hard space holds its words together.
 */
export function evenLines(text: string, count: number): string[] {
  const words = text.split(" "), n = words.length, all: { cuts: number[]; longest: number; rest: number }[] = [];
  const long = (a: number, b: number) => words.slice(a, b).join(" ").replaceAll("*", "").length;
  let least = Infinity;
  const walk = (cuts: number[], from: number, longest: number, torn: number) => {
    if (longest > least * 1.4) return;
    if (from === n) {
      least = Math.min(least, longest);
      const slack = cuts.reduce((sum, end, i) => sum + 1 - long(cuts[i - 1] ?? 0, end) / longest, 0);
      all.push({ cuts, longest, rest: torn * 0.2 + slack * 0.3 });
      return;
    }
    if (cuts.length < count) for (let end = from + 1; end <= n; end++)
      walk([...cuts, end], end, Math.max(longest, long(from, end)), torn + (end === n || /[.,?!:]\*?$/.test(words[end - 1]) ? 0 : hold.test(words[end - 1]) || lean.test(words[end]) ? 1.7 : 1));
  };
  walk([], 0, 0, 0);
  const cost = (one: (typeof all)[number]) => (1.5 * one.longest) / least + one.rest, { cuts } = all.reduce((best, one) => (cost(one) < cost(best) ? one : best));
  return cuts.map((end, i) => words.slice(cuts[i - 1] ?? 0, end).join(" "));
}

/*
 * Spec 040 · the key word of a line. A pair of asterisks says which letters
 * stand on the coloured tile: "Každý pátek *ven.*". `mark` puts them into a
 * sentence whose text has to stay clean elsewhere, and keeps the words of the
 * key together on one line.
 */
export const mark = (text: string, key?: string) => (key ? text.replace(key, `*${key.replaceAll(" ", "\u00a0")}*`) : text);
export function keyed(text: string) {
  const plain = text.replaceAll("*", ""), marks = text.length - plain.length;
  return { plain, from: marks ? text.indexOf("*") : -1, to: marks ? text.lastIndexOf("*") - marks + 1 : -1 };
}
