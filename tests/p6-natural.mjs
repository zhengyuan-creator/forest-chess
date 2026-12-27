import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "msedge" });
try {
  const p = await b.newPage({
    offline: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  p.setDefaultTimeout(6000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  let workers = 0;
  p.on("worker", () => workers++);
  await p.goto(pathToFileURL("森林斗兽棋.html").href);
  await p.locator(".sky .action").tap();
  await p.getByText("小兔兔", { exact: true }).tap();
  for (let n = 0; n < 140; n++) {
    await p.waitForFunction(
      () =>
        document.querySelector(".result") ||
        document.querySelector("#grid button:not(:disabled)"),
    );
    if (await p.locator(".result").count()) break;
    if (n === 3) await p.setViewportSize({ width: 1024, height: 768 });
    if (n === 9) await p.setViewportSize({ width: 390, height: 844 });
    await p.locator(".arena footer button").nth(1).tap();
    await p.waitForFunction(() => document.querySelector("#grid .chosen"));
    const from = await p
      .locator("#grid .chosen")
      .evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")));
    const own = await p.locator(".status").innerText();
    const dest = from.find(
      (x) =>
        x.includes("暗棋") ||
        x.includes("空格") ||
        x.includes("杀") ||
        x.includes("拼"),
    );
    assert(dest, JSON.stringify({ from, own }));
    await p.locator('[aria-label="' + dest + '"]').tap();
    if (dest.includes("拼")) await p.getByText("确认", { exact: true }).tap();
    await p.waitForFunction(() => !document.querySelector("#grid .chosen"));
  }
  const result = await p.locator(".result").innerText();
  assert(workers > 1);
  await p.reload();
  await p.getByText("翻棋成绩", { exact: true }).tap();
  await p.getByText(/共 1 局/).waitFor();
  assert.deepEqual(errors, []);
  console.log("PASS", workers, result);
} finally {
  await b.close();
}
