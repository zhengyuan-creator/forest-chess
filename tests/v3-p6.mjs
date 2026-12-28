import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import { join } from "node:path";
const b = await chromium.launch({ channel: "msedge" });
try {
  const p = await b.newPage({
    viewport: { width: 320, height: 568 },
    hasTouch: true,
  });
  p.setDefaultTimeout(7000);
  const errors = [],
    overflow = [];
  p.on("pageerror", (e) => {
    errors.push(String(e));
    console.error(e);
  });
  await p.context().setOffline(true);
  await p.goto(pathToFileURL("森林斗兽棋.html").href);
  const tap = (t) => p.getByText(t, { exact: true }).first().tap();
  const pt = (i) => p.locator(".pt").nth(i).tap();
  const shot = async (label) => {
    await p.waitForTimeout(100);
    const outside = await p.evaluate(() =>
      Array.from(document.querySelectorAll(".table button,.hall button"))
        .filter((e) => {
          const r = e.getBoundingClientRect();
          return (
            r.x < 0 ||
            r.y < 0 ||
            r.right > innerWidth + 1 ||
            r.bottom > innerHeight + 1
          );
        })
        .map((x) => x.textContent.trim()),
    );
    if (outside.length) overflow.push([label, outside]);
    if (["home", "air", "score", "class"].includes(label))
      await p.screenshot({ path: join(tmpdir(), "go-p6-" + label + ".png") });
  };
  const data = () =>
    p.evaluate(
      async () =>
        new Promise((resolve) => {
          const o = indexedDB.open("forest-v1");
          o.onsuccess = () => {
            const db = o.result,
              r = db.transaction("profile").objectStore("profile").get(1);
            r.onsuccess = () => {
              db.close();
              resolve(r.result);
            };
          };
        }),
    );
  await p.locator(".jade").waitFor();
  await shot("home");
  await tap("围棋乐园");
  await tap("启蒙课堂");
  await tap("认识黑白");
  const a = [39, 40, 49, 30, 49, 49, 40, 40, 20, 40, 39, 10, 37];
  for (let j = 0; j < 13; j++) {
    await tap("试一试");
    for (const alt of [false, true]) {
      const i = alt ? 80 - a[j] : a[j];
      await pt(i);
      if ([1, 4, 5, 6].includes(j)) await pt(i);
      if (j === 3) {
        await shot("air");
        await tap("7 口");
      }
      if (j === 10) await pt(80 - i);
      if (!alt) await tap("自己试试");
    }
    await p.getByText("绿钻 +2", { exact: true }).waitFor();
    if (j === 4) await shot("class");
    await tap("下一关");
  }
  console.log("13 lessons", overflow);
  await p.locator(".pt").first().waitFor();
  assert.equal((await data()).go.cash, 126);
  const waitTurn = () =>
    p.waitForFunction(
      () =>
        document.querySelector(".tools") &&
        !document.querySelector("main[inert]") &&
        Array.from(document.querySelectorAll(".tools button")).some(
          (e) =>
            ["停一手", "同意数子"].includes(e.textContent.trim()) &&
            !e.disabled,
        ),
    );
  for (let k = 0; k < 110; k++) {
    await waitTurn();
    if (await p.getByText("同意数子", { exact: true }).count()) break;
    if (k === 0) {
      await pt(40);
      await pt(40);
    } else await tap("停一手");
  }
  await p.getByText("同意数子", { exact: true }).waitFor();
  console.log("natural review", (await data()).go.study.history.length);
  await p.reload();
  await tap("围棋乐园");
  await tap("启蒙课堂");
  await tap("第一盘棋");
  await tap("实战收完");
  await tap("确认");
  await tap("停一手");
  await tap("同意数子");
  await shot("score");
  await tap("确认结算");
  await tap("回课堂");
  const s = await data();
  assert.equal(s.go.cash, 128);
  assert.equal(s.go.done.length, 14);
  assert.equal(s.go.games.length, 0);
  assert.equal(s.cash + s.banqi.cash, 200);
  console.log("14 lessons passed", overflow, tmpdir());
  await tap("返回");
  await tap("正式围棋");
  await tap("开始对局");
  await pt(40);
  await pt(40);
  await tap("悔棋");
  await p.waitForTimeout(700);
  assert.equal((await data()).go.m.history.length, 0);
  await tap("提示");
  await p.locator(".pt mark").waitFor();
  await tap("返回");
  await p.reload();
  await tap("围棋乐园");
  await tap("继续围棋");
  await p.locator(".pt mark").waitFor();
  assert.equal((await data()).go.m.hint, 1);
  assert.deepEqual(errors, []);
  assert.deepEqual(overflow, []);
  console.log("P6 OK");
} finally {
  await b.close();
}
