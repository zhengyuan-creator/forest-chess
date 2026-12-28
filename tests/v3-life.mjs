import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "msedge" });
try {
  const context = await b.newContext({
    viewport: { width: 320, height: 568 },
    hasTouch: true,
  });
  const p = await context.newPage();
  p.setDefaultTimeout(7000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(String(e));
    console.error(e);
  });
  await p.context().setOffline(true);
  await p.goto(pathToFileURL("森林斗兽棋.html").href);
  const tap = (t) => p.getByText(t, { exact: true }).first().tap();
  const pt = (i) => p.locator(".pt").nth(i).tap();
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
  await p.evaluate(
    () =>
      new Promise((resolve) => {
        const o = indexedDB.open("forest-v1");
        o.onsuccess = () => {
          const db = o.result,
            t = db.transaction("profile", "readwrite"),
            s = t.objectStore("profile"),
            r = s.get(1);
          r.onsuccess = () =>
            s.put(
              {
                ...r.result,
                continuous: 1198,
                sound: false,
                music: false,
                animation: false,
              },
              1,
            );
          t.oncomplete = () => {
            db.close();
            resolve(true);
          };
        };
      }),
  );
  await p.reload();
  await tap("围棋乐园");
  await tap("启蒙课堂");
  await tap("认识黑白");
  await p.getByText(/休息一下/).waitFor();
  await tap("知道了");
  await tap("试一试");
  await pt(39);
  await tap("自己试试");
  await pt(41);
  await tap("回课堂");
  await tap("返回");
  await tap("正式围棋");
  await tap("开始对局");
  await pt(40);
  await p.setViewportSize({ width: 844, height: 390 });
  assert.equal(await p.locator(".pt").nth(40).locator(".preview").count(), 1);
  await pt(40);
  await p.locator(".pt .black").waitFor();
  const hide = (hidden) =>
    p.evaluate((hidden) => {
      Object.defineProperty(document, "hidden", {
        value: hidden,
        configurable: true,
      });
      document.dispatchEvent(new Event("visibilitychange"));
    }, hidden);
  await hide(true);
  await p.waitForTimeout(950);
  assert.equal((await data()).go.m.history.length, 1);
  await hide(false);
  await p.locator(".pt .white").waitFor();
  await tap("返回");
  await tap("吃子挑战");
  await tap("开始对局");
  await tap("取消");
  assert.equal((await data()).go.m.target, 0);
  const other = await p.context().newPage();
  await other.goto(p.url());
  await other.locator(".jade").waitFor();
  await tap("开始对局");
  await tap("确认");
  await p.locator(".board").waitFor();
  const snap = await data();
  assert.equal(snap.go.cash, 101);
  assert.equal(snap.go.games.length, 1);
  await other.getByText("围棋乐园", { exact: true }).click();
  await other.getByText("围棋设置", { exact: true }).click();
  await other.getByText(/落子方式/).click();
  await other.getByText(/另一窗口/).waitFor({ timeout: 4000 });
  assert.deepEqual((await data()).go, snap.go);
  assert.deepEqual(errors, []);
  console.log("静音、无动效、休息、旋转、模拟后台、覆盖取消与旧窗口冲突通过");
} finally {
  await b.close();
}
