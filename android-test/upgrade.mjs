import { chromium } from "playwright-core";
import { readFile } from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "msedge" });
try {
  const p = await browser.newPage({
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  p.setDefaultTimeout(10000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  let root = process.env.OLD_ASSETS;
  await p.route("**/*", async (r) => {
    const url = new URL(r.request().url());
    assert.equal(url.origin, "https://localhost");
    const f = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
    if (f === "favicon.ico") return r.fulfill({ status: 404 });
    await r.fulfill({
      body: await readFile(path.join(root, f)),
      contentType: {
        ".js": "application/javascript",
        ".css": "text/css",
        ".png": "image/png",
        ".html": "text/html",
      }[path.extname(f)],
    });
  });
  async function snapshot() {
    return p.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const r = indexedDB.open("forest-v1");
          r.onerror = () => reject(r.error);
          r.onsuccess = () => {
            const d = r.result;
            const q = d.transaction("profile").objectStore("profile").get(1);
            q.onsuccess = () => {
              d.close();
              resolve(q.result);
            };
          };
        }),
    );
  }
  const tap = (t) => p.getByText(t, { exact: true }).first().tap();
  const play = async () => {
    await p.getByText(/开始挑战/).tap();
    await tap("小熊猫");
    const cells = p.locator(".cell");
    await cells.nth(56).tap();
    await cells.nth(49).tap();
    await p.getByText(/第 2 回合/).waitFor();
  };
  await p.goto("https://localhost/index.html");
  await play();
  await tap("认输");
  await tap("确认");
  await p.getByText(/100 → 98/).waitFor();
  await tap("返回首页");
  await play();
  await tap("返回");
  await p.getByText("继续对局").waitFor();
  const fromV2 = (await snapshot()).schemaVersion === 2;
  if (fromV2) {
    await p.locator(".sky .action").tap();
    await tap("小兔兔");
    await p.locator("#grid button").first().tap();
    await p.getByText(/暗子 30/).waitFor();
    await tap("大厅");
    await p.locator(".sky").waitFor();
    // 仅在测试上下文写入非默认设置，以区分保留旧值与重建默认档。
    await p.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const r = indexedDB.open("forest-v1");
          r.onsuccess = () => {
            const d = r.result,
              t = d.transaction("profile", "readwrite"),
              store = t.objectStore("profile"),
              q = store.get(1);
            q.onsuccess = () => {
              const x = q.result;
              x.banqi.cash = 119;
              x.banqi.log.unshift({
                time: Date.now(),
                amount: 19,
                balance: 119,
                text: "测试调整",
              });
              x.banqi.honor = 31;
              x.honor = 46;
              x.music = false;
              x.musicVolume = 19;
              x.effectVolume = 37;
              x.cfg.minutes = 24;
              x.cfg.win[1] = 9;
              x.pin = "fixture-pin";
              x.recovery = "fixture-recovery";
              x.rev++;
              store.put(x, 1);
            };
            t.oncomplete = () => {
              d.close();
              resolve(true);
            };
            t.onabort = () => reject(t.error);
          };
        }),
    );
  }
  const old = await snapshot();
  assert.equal(old.cash, 98);
  assert.equal(old.active, true);
  assert.equal(old.g.history.length, 2);
  root = process.env.STAGED;
  await p.goto("https://localhost/");
  await p.locator(".sky .action").waitFor();
  const next = await snapshot();
  assert.equal(next.schemaVersion, Number(process.env.TARGET_SCHEMA || 2));
  if (next.schemaVersion === 3) {
    assert.equal(next.go.cash, 100);
    assert.equal(next.go.log.length, 1);
    if (fromV2) {
      for (const [key, value] of Object.entries(old))
        if (!["rev", "schemaVersion"].includes(key))
          assert.deepEqual(next[key], value, key);
      assert.equal(next.banqi.active, true);
      assert.equal(next.banqi.g.history.length, 2);
    }
  }
  for (const field of [
    "cash",
    "honor",
    "games",
    "cfg",
    "pin",
    "recovery",
    "musicVolume",
    "effectVolume",
    "active",
  ])
    assert.deepEqual(next[field], old[field]);
  for (const [key, v] of Object.entries(old.g))
    assert.deepEqual(next.g[key], v);
  for (const [i, item] of old.log.entries())
    for (const [key, v] of Object.entries(item))
      assert.deepEqual(next.log[i][key], v);
  assert.equal(next.banqi.cash, fromV2 ? 119 : 100);
  await p.getByText("继续对局", { exact: true }).first().tap();
  await p.getByText(/第 2 回合/).waitFor();
  await tap("返回");
  await p.locator(".sky .action").tap();
  if (!fromV2) {
    await tap("小兔兔");
    await p.locator("#grid button").first().tap();
  }
  await p.getByText(/暗子 30/).waitFor();
  await tap("大厅");
  await p.locator(".sky").waitFor();
  await p.goto("https://localhost/index.html");
  await p.locator(".sky").waitFor();
  const saved = await snapshot();
  assert.equal(saved.cash, 98);
  assert.equal(saved.banqi.cash, fromV2 ? 119 : 100);
  assert.equal(saved.banqi.log.length, fromV2 ? 2 : 1);
  if (fromV2) assert.deepEqual(saved.banqi.g.p, old.banqi.g.p);
  if (next.schemaVersion === 3) {
    assert.deepEqual(saved.go, next.go);
    await tap("围棋乐园");
    await tap("吃子挑战");
    await tap("开始对局");
    const center = p.locator(".pt").nth(40);
    await center.tap();
    await center.tap();
    await p.locator(".pt .white").waitFor();
    await tap("返回");
    await p.reload();
    await p.locator(".jade").waitFor();
    const final = await snapshot();
    assert.equal(final.go.m.history.length, 2);
    assert.equal(final.go.cash, 100);
    assert.deepEqual(final.g.p, saved.g.p);
    assert.deepEqual(final.banqi.g.p, saved.banqi.g.p);
  }
  assert.deepEqual(saved.g.p, old.g.p);
  assert.equal(saved.banqi.g.history.length, 2);
  assert.deepEqual(errors, []);
  console.log(
    "PASS upgrade",
    old.schemaVersion || 1,
    "->",
    next.schemaVersion,
    "balances",
    saved.cash,
    saved.banqi.cash,
    saved.go?.cash,
    "history, settings, games and restart",
  );
} finally {
  await browser.close();
}
