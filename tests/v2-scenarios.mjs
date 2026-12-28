import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "msedge" });
try {
  const p = await browser.newPage({
    offline: true,
    viewport: { width: 390, height: 844 },
  });
  p.setDefaultTimeout(6000);
  const errors = [];
  p.on("pageerror", (err) => errors.push(err.message));
  const click = (t) => p.getByText(t, { exact: true }).first().click();
  await p.goto(pathToFileURL("森林斗兽棋.html").href);
  await p.locator(".sky .action").click();
  await click("小狐狸");
  await p.locator("#grid").waitFor();
  async function scenario(pieces) {
    await p.evaluate(
      async (pieces) =>
        new Promise((resolve, reject) => {
          const req = indexedDB.open("forest-v1", 3);
          req.onsuccess = () => {
            const db = req.result,
              t = db.transaction("profile", "readwrite"),
              store = t.objectStore("profile"),
              r = store.get(1);
            r.onsuccess = () => {
              const s = r.result,
                x = s.banqi.g;
              x.p.b.fill(0);
              Object.assign(x.p.b, pieces);
              x.p.turn = 1;
              x.p.color = 1;
              x.p.counts = {};
              x.p.quiet = 0;
              x.p.winner = null;
              x.history = [];
              x.ever = true;
              x.suggestion = null;
              s.banqi.active = true;
              store.put(s, 1);
            };
            t.oncomplete = () => {
              db.close();
              resolve(true);
            };
            t.onabort = reject;
          };
        }),
      pieces,
    );
    await p.reload();
    await p.locator(".sky .action").click();
    await p.locator("#grid").waitFor();
  }
  const tap = (coord) =>
    p.locator('#grid [aria-label^="' + coord + '"]').click();
  await scenario({ 0: 2, 1: -2 });
  await tap("A1");
  await tap("B1");
  await click("取消");
  assert.equal(await p.locator(".coin").count(), 2);
  await tap("B1");
  await click("确认");
  await p.getByText(/最后两子相拼/).waitFor();
  await scenario({ 0: 6, 3: 8, 7: -6 });
  await tap("A1");
  await tap("D1");
  await click("取消");
  await tap("H1");
  await p.getByText(/对手思考中/).waitFor();
  assert.equal(await p.locator("#grid .jump").count(), 1);
  await p.getByText(/悔棋/).first().click();
  await p.waitForTimeout(1000);
  assert.equal(await p.locator("#grid button[aria-label*=暗棋]").count(), 1);
  assert.equal(await p.locator("#grid .coin").count(), 3);
  await scenario({ 0: 2, 1: -2, 6: 4, 31: -3 });
  await tap("A1");
  await tap("B1");
  await click("确认");
  await p.getByText(/对手思考中/).waitFor();
  assert.equal(await p.locator("#grid .trade").count(), 1);
  await scenario({ 0: 4, 31: -3 });
  await tap("A1");
  await tap("H1");
  await p.getByText(/对手思考中/).waitFor();
  assert.equal(await p.locator("#grid .straight").count(), 1);
  await scenario({ 0: 4, 7: -1 });
  await p.getByText(/提示/).first().click();
  await p.getByText(/吃掉目标/).waitFor();
  await tap("H1");
  await p.getByText(/100 → 112/).waitFor();
  await p.reload();
  await click("翻棋成绩");
  await p.getByText(/共 2 局/).waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "相拼取消和确认、禁止盲打、炮架、思考中撤销、提示、自然胜和回执通过",
  );
} finally {
  await browser.close();
}
