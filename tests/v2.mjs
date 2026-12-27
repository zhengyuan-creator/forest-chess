import { chromium } from "playwright-core";
import { createServer } from "vite";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const offline = process.argv.includes("--offline");
const server = offline
  ? null
  : await createServer({ server: { host: "127.0.0.1", port: 5200 } });
await server?.listen();
const browser = await chromium.launch({ channel: "msedge" });
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(5000);
  p.on("pageerror", console.error);
  if (offline) await p.context().setOffline(true);
  await p.goto(
    server
      ? server.resolvedUrls.local[0]
      : pathToFileURL("森林斗兽棋.html").href,
  );
  const click = (t) => p.getByText(t, { exact: true }).first().click();
  await p.locator(".sky .action").click();
  await click("小熊猫");
  await p.locator("#grid").waitFor();
  assert.equal(await p.locator("#grid button").count(), 32);
  await p.locator("#grid button").first().click();
  await p.getByText(/暗子 30/).waitFor();
  for (const [width, height] of [
    [390, 844],
    [360, 640],
    [640, 360],
    [844, 390],
    [768, 1024],
    [1024, 768],
    [1366, 768],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(180);
    assert.deepEqual(
      await p.locator(".arena button").evaluateAll((els) =>
        els
          .filter((e) => {
            const r = e.getBoundingClientRect();
            return (
              r.top < 0 ||
              r.left < 0 ||
              r.bottom > innerHeight + 1 ||
              r.right > innerWidth + 1
            );
          })
          .map((e) => e.innerText),
      ),
      [],
      String(width),
    );
  }
  await p.getByText(/悔棋/).first().click();
  await p.getByText(/翻过棋/).waitFor();
  await click("知道了");
  await click("大厅");
  await p.locator(".tile .action").first().click();
  await click("小兔兔");
  await click("返回");
  await p.reload();
  await p.locator(".sky .action").click();
  await p.getByText(/暗子 30/).waitFor();
  await click("认输");
  await click("确认");
  await p.getByText(/100 → 98/).waitFor();
  await click("返回首页");
  assert.match(await p.locator(".tile").first().innerText(), /100/);
  await click("继续对局");
  await p.locator("#board").waitFor();
  console.log("双局恢复、翻棋、AI、禁悔、蓝钻与七种尺寸通过");
} finally {
  await browser.close();
  await server?.close();
}
