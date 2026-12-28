export const point = (s: string) => s.charCodeAt(0) - 65 + (+s[1] - 1) * 9;
export const coord = (i: number) =>
  String.fromCharCode(65 + (i % 9)) + (1 + Math.floor(i / 9));
export function board(black = "", white = ""): number[] {
  const b = Array(81).fill(0);
  [black, white].forEach(
    (s, j) => s && s.split(" ").forEach((p) => (b[point(p)] = j + 1)),
  );
  return b;
}
export const near = board().map((_, i) =>
  [i - 9, i + 9, i - 1, i + 1].filter(
    (j) => j >= 0 && j < 81 && Math.abs((j % 9) - (i % 9)) <= 1,
  ),
);
export function group(b: number[], i: number) {
  const stones = [i],
    seen = new Set(stones),
    air = new Set<number>(),
    border = new Set<number>();
  for (const p of stones)
    for (const q of near[p]) {
      if (b[p] === b[q]) {
        if (!seen.has(q)) {
          seen.add(q);
          stones.push(q);
        }
      } else if (!b[q]) air.add(q);
      else border.add(b[q]);
    }
  return { stones, air, border };
}
export function play(
  old: number[],
  color: number,
  i: number,
  h = new Set<string>(),
) {
  const fail = (error: string) => ({ error, b: old, taken: 0 });
  if (!Number.isInteger(i) || i < 0 || i >= 81)
    return fail("请点棋盘上的交叉点");
  if (old[i]) return fail("这里已经有棋子");
  const b = old.slice();
  b[i] = color;
  let taken = 0;
  for (const j of near[i])
    if (b[j] === 3 - color) {
      const g = group(b, j);
      if (!g.air.size)
        for (const p of g.stones) {
          b[p] = 0;
          taken++;
        }
    }
  if (!group(b, i).air.size) return fail("下在这里会没有气");
  if (h.has(b.join(""))) return fail("这一步会回到以前的棋形");
  return { error: "", b, taken };
}
export function score(original: number[], dead: number[]) {
  const b = original.slice();
  for (const i of dead) b[i] = 0;
  const owner = b.slice(),
    seen = new Set<number>();
  b.forEach((v, i) => {
    if (v || seen.has(i)) return;
    const { stones, border } = group(b, i);
    for (const j of stones) {
      seen.add(j);
      owner[j] = border.size === 1 ? [...border][0] : 0;
    }
  });
  const live = [0, 1, 2].map((c) => b.filter((x) => x === c).length);
  const count = [0, 1, 2].map((c) => owner.filter((x) => x === c).length);
  const black = 4 * count[1] + 2 * count[0] - 15;
  return { owner, live, count, black, white: 324 - black };
}
