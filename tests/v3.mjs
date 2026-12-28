import { chromium } from "playwright-core";
import { createServer } from "vite";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const offline = process.argv.includes("--offline");
const server = offline
  ? null
  : await createServer({ server: { host: "127.0.0.1", port: 5230 } });
await server?.listen();
const browser = await chromium.launch({ channel: "msedge" });
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  p.setDefaultTimeout(4500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  if (offline) await p.context().setOffline(true);
  await p.goto(
    server
      ? server.resolvedUrls.local[0]
      : pathToFileURL("森林斗兽棋.html").href,
  );
  const tap = (t) => p.getByText(t, { exact: true }).first().click();
  const pt = (i) => p.locator(".pt").nth(i).click();
  const see = (t) => p.getByText(t, { exact: false }).first().waitFor();
  await tap("围棋乐园");
  await tap("启蒙课堂");
  await tap("数整块气");
  await tap("试一试");
  await pt(30);
  await tap("7 口");
  await tap("自己试试");
  await pt(50);
  await tap("7 口");
  await see("绿钻 +2");
  await tap("回课堂");
  await tap("返回");
  await tap("吃子挑战");
  await tap("开始对局");
  await p.locator(".board .pt").first().waitFor();
  assert.equal(await p.locator(".pt").count(), 81);
  await pt(40);
  await p.locator(".preview").waitFor();
  await pt(40);
  await p.waitForFunction(
    () => document.querySelectorAll(".pt .white").length === 1,
  );
  await tap("悔棋");
  await p.waitForFunction(() => !document.querySelector(".pt .white"));
  await pt(40);
  await pt(40);
  await tap("返回");
  await p.reload();
  await tap("围棋乐园");
  await tap("继续围棋");
  await p.locator(".pt .white").waitFor();
  await tap("返回");
  await tap("正式围棋");
  await tap("我执白 · 后手");
  await tap("开始对局");
  await tap("确认");
  await p.locator(".pt .black").waitFor();
  for (const [width, height] of [
    [320, 568],
    [360, 640],
    [640, 360],
    [768, 1024],
    [1024, 768],
    [1366, 768],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(120);
    const b = await p.locator(".board").boundingBox();
    assert(
      b.x >= 0 &&
        b.y >= 0 &&
        b.x + b.width <= width + 1 &&
        b.y + b.height <= height + 1,
      JSON.stringify({ width, height, b }),
    );
  }
  await tap("返回");
  await tap("启蒙课堂");
  await tap("第一盘棋");
  await pt(30);
  await pt(30);
  await p.locator(".pt .white").waitFor();
  await tap("返回");
  await tap("返回");
  await tap("继续围棋");
  assert.equal(await p.locator(".pt .black").count(), 1);
  assert.equal(await p.locator(".pt .white").count(), 0);
  // Seed a legal double pass after the existing black opening.
  await p.evaluate(
    async () =>
      new Promise((resolve, reject) => {
        const o = indexedDB.open("forest-v1");
        o.onsuccess = () => {
          const db = o.result,
            tx = db.transaction("profile", "readwrite"),
            store = tx.objectStore("profile"),
            r = store.get(1);
          r.onsuccess = () => {
            const s = r.result,
              x = s.go.m;
            for (let k = 0; k < 2; k++) {
              const { b, turn, last, passes, takes } = x;
              x.history.push({ b, turn, last, passes, takes });
              x.turn = 3 - turn;
              x.last = -1;
              x.passes++;
              x.revision++;
            }
            x.phase = "review";
            x.ever = true;
            s.rev++;
            store.put(s, 1);
          };
          tx.oncomplete = () => {
            db.close();
            resolve(true);
          };
          tx.onabort = () => reject(tx.error);
        };
      }),
  );
  await p.reload();
  await tap("围棋乐园");
  await tap("继续围棋");
  await p.locator(".pt .black").click();
  await p.locator(".pt sub").waitFor();
  assert(await p.getByText("同意数子").isDisabled());
  await p.locator(".pt .black").click();
  await tap("同意数子");
  await tap("怎么算");
  await tap("知道了");
  await tap("原盘");
  await tap("看数子");
  await tap("确认结算");
  await tap("回围棋乐园");
  await tap("我的成绩");
  await see("数子");
  assert.deepEqual(errors, []);
  console.log("go flows passed", offline);
} finally {
  await browser.close();
  await server?.close();
}
