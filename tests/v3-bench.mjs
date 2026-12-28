import { createServer } from "vite";
import assert from "node:assert/strict";
const v = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
});
try {
  const { choose } = await v.ssrLoadModule("/src/go/ai.ts");
  const { create, act, agree, validate } =
    await v.ssrLoadModule("/src/go/match.ts");
  const { fresh } = await v.ssrLoadModule("/src/state.ts");
  const s = fresh();
  for (let j = 0; j < 4; j++) {
    let seed = 100;
    const r = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const m = create(s.cfg, 0, j, 1);
    for (const i of [20, 60, 24, 56, 40, 49]) act(m, i);
    const t = performance.now();
    const i = choose(m, j, 1200, r);
    console.log("level", j, "move", i, "ms", Math.round(performance.now() - t));
    act(m, i);
  }
  for (let j = 1; j <= 3; j++) {
    let wins = 0,
      draw = 0;
    for (let n = 0; n < 8; n++) {
      let seed = 450 + (n >> 1);
      const random = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      const color = (n % 2) + 1,
        m = create(s.cfg, 3, j, color);
      for (let k = 0; k < 200 && m.phase === "play"; k++)
        act(m, choose(m, m.turn === color ? j : j - 1, 40, random));
      assert.equal(m.phase, "end");
      if (m.winner === color) wins++;
      if (!m.winner) draw++;
      s.go.m = m;
      validate(s.go);
    }
    console.log(
      "3 captures",
      j,
      "vs",
      j - 1,
      "wins",
      wins,
      "draw",
      draw,
      "loss",
      8 - wins - draw,
    );
  }
  for (const color of [1, 2]) {
    let seed = 345;
    const rand = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const m = create(s.cfg, 0, 1, color);
    for (let k = 0; k < 360 && m.phase === "play"; k++)
      act(m, choose(m, m.turn === color ? 1 : 0, 40, rand));
    console.log("formal", color, m.phase, m.history.length);
    assert.equal(m.phase, "review");
    agree(m);
    s.go.m = m;
    validate(s.go);
  }
} finally {
  await v.close();
}
