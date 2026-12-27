import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "msedge" });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(6000);
  const url = "https://localhost/index.html",
    html = readFileSync("森林斗兽棋.html", "utf8");
  let legacy = false;
  await page.route("https://localhost/**", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: legacy ? "<title>fixture</title>" : html,
    }),
  );
  await page.goto(url);
  await page.locator(".tile").first().waitFor();
  const snapshot = () =>
    page.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const r = indexedDB.open("forest-v1");
          r.onerror = () => reject(r.error);
          r.onsuccess = () => {
            const db = r.result;
            const req = db.transaction("profile").objectStore("profile").get(1);
            req.onsuccess = () => {
              db.close();
              resolve(req.result);
            };
          };
        }),
    );
  const sample = await snapshot();
  legacy = true;
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  p.setDefaultTimeout(6000);
  await p.route("https://localhost/**", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: legacy ? "<title>fixture</title>" : html,
    }),
  );
  await p.goto(url);
  await p.evaluate(
    (s) =>
      new Promise((resolve, reject) => {
        delete s.banqi;
        delete s.continuous;
        delete s.schemaVersion;
        delete s.g.id;
        s.rev = 4001;
        s.active = true;
        s.cash = 137;
        s.musicVolume = 11;
        s.animation = false;
        s.sound = false;
        s.music = false;
        s.games = Array.from({ length: 2000 }, (_, i) => ({
          before: 137,
          amount: 0,
          result: 0,
          steps: 60,
          time: i,
          seconds: 300,
          level: 1,
          reason: "和棋",
        }));
        s.log = Array.from({ length: 2000 }, (_, i) => ({
          time: i,
          text: "家长调整",
          amount: i % 2 ? 1 : -1,
          balance: i % 2 ? 137 : 136,
        }));
        const req = indexedDB.open("forest-v1", 1);
        req.onupgradeneeded = () =>
          req.result.createObjectStore("profile").put(s, 1);
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          req.result.close();
          resolve(true);
        };
      }),
    sample,
  );
  legacy = false;
  const t = Date.now();
  await p.reload();
  await p.getByText("继续对局").waitFor();
  console.log("2000 records upgrade ms", Date.now() - t);
  await p.locator(".sky .action").click();
  await p.getByText("狮子王").click();
  await p.locator("#grid").waitFor();
  const feedback = await p.evaluate(
    () =>
      new Promise((resolve) => {
        const start = performance.now(),
          grid = document.querySelector("#grid");
        const o = new MutationObserver(() => {
          if (grid.querySelectorAll(".backpiece").length === 31) {
            o.disconnect();
            resolve(performance.now() - start);
          }
        });
        o.observe(grid, { subtree: true, childList: true, attributes: true });
        grid.querySelector("button").click();
      }),
  );
  console.log("first flip ms", feedback);
  await p.getByText(/暗子 30/).waitFor();
  await p.getByText("大厅").click();
  await p.reload();
  await p.locator(".sky").waitFor();
  const data = await p.evaluate(
    () =>
      new Promise((resolve) => {
        const r = indexedDB.open("forest-v1", 2);
        r.onsuccess = () => {
          const d = r.result,
            q = d.transaction("profile").objectStore("profile").get(1);
          q.onsuccess = () => {
            d.close();
            resolve(q.result);
          };
        };
      }),
  );
  assert.deepEqual(
    [
      data.cash,
      data.games.length,
      data.log.length,
      data.musicVolume,
      data.active,
      data.banqi.cash,
      data.banqi.g.history.length,
    ],
    [137, 2000, 2000, 11, true, 100, 2],
  );
  assert.equal(data.banqi.log.length, 1);
  console.log("PASS V1→V2 history and dual saves");
} finally {
  await browser.close();
}
