import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: process.argv[2] || "chrome" });
try {
  const p = await b.newPage({
    offline: true,
    hasTouch: true,
    viewport: { width: 360, height: 640 },
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(5000);
  await p.addInitScript(() => {
    const real = window.setInterval;
    window.setInterval = (fn, ms, ...args) => {
      if (ms === 1000) {
        window.tickGame = fn;
        return 0;
      }
      return real(fn, ms, ...args);
    };
  });
  const tap = (t) => p.getByText(t, { exact: true }).first().tap();
  const start = Date.now();
  await p.goto(pathToFileURL("森林斗兽棋.html").href);
  await p.locator(".sky .action").waitFor();
  console.log("home ms", Date.now() - start);
  const bad = [];
  const sizes = [
    [320, 568],
    [360, 640],
    [390, 844],
    [640, 360],
    [844, 390],
    [768, 1024],
    [1024, 768],
    [1366, 768],
  ];
  async function bounds(name, selector) {
    for (const [width, height] of sizes) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(120);
      const clipped = await p.locator(selector).evaluateAll((els) =>
        els
          .filter((el) => {
            let r = el.getBoundingClientRect();
            return (
              r.left < 0 ||
              r.top < 0 ||
              r.bottom > innerHeight + 1 ||
              r.right > innerWidth + 1 ||
              !el.contains(
                document.elementFromPoint(
                  r.x + r.width / 2,
                  r.y + r.height / 2,
                ),
              )
            );
          })
          .map((el) => el.innerText.slice(0, 6)),
      );
      if (clipped.length) bad.push([name, width, clipped.slice(0, 4)]);
    }
  }
  await bounds("大厅", "button");
  await p.locator(".sky .action").tap();
  await bounds("对手", "button");
  await tap("小狐狸");
  await p.locator("#grid").waitFor();
  await bounds("翻棋", "button");
  console.log("clipping", JSON.stringify(bad));
  assert.equal(await p.locator('#grid [aria-label$="暗棋"]').count(), 32);
  await p.locator("#grid button").first().tap();
  await p.getByText("对手思考中…").waitFor();
  await p.evaluate(() => {
    for (let i = 0; i < 1200; i++) window.tickGame();
  });
  await p.getByText(/休息一下/).waitFor();
  await p.waitForTimeout(2100);
  await tap("知道了");
  await p.getByText(/暗子 30/).waitFor();
  await p.waitForTimeout(800);
  assert.equal(await p.locator("#grid .backpiece").count(), 30);
  const face = await p.locator("#grid .previous").getAttribute("aria-label");
  assert.ok(
    face &&
      (await p.locator(".arena footer .pad").innerText()).includes(
        face.slice(2),
      ),
    "上一步应告诉孩子翻到的颜色和棋名",
  );
  await p.locator(".arena footer button").nth(1).tap();
  await p.locator("#grid .chosen").first().waitFor();
  const own = (await p.locator(".status").innerText()).includes("我红方")
    ? "红"
    : "黑";
  const mine = p.locator('#grid button[aria-label*="' + own + '"]').first();
  await mine.tap();
  assert.equal(
    await p.locator("#grid .chosen").count(),
    1,
    "自己选子后不再保留无关提示亮格",
  );
  assert.deepEqual(errors, []);
  assert.deepEqual(bad, []);
  console.log("PASS 休息恢复、暗棋标签和触控");
} finally {
  await b.close();
}
