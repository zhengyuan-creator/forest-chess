import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const b = await chromium.launch({ channel: process.argv[2] || "chrome" });
try {
  const page = await b.newPage({
    offline: true,
    hasTouch: true,
    viewport: { width: 360, height: 640 },
  });
  page.setDefaultTimeout(3500);
  const open = (t) => page.getByText(t, { exact: true }).first().tap();
  await page.goto(pathToFileURL("森林斗兽棋.html").href);
  await page.getByText(/开始挑战/).tap();
  await open("狮子王");
  await page.locator("#board").waitFor();
  for (const [width, height] of [
    [360, 640],
    [640, 360],
    [768, 1024],
    [1024, 768],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(120);
    const hidden = await page
      .locator("#board,footer button,header button")
      .evaluateAll((els) =>
        els
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return (
              r.bottom > innerHeight ||
              r.top < 0 ||
              r.right > innerWidth ||
              r.left < 0 ||
              !el.contains(
                document.elementFromPoint(
                  r.x + r.width / 2,
                  r.y + r.height / 2,
                ),
              )
            );
          })
          .map((el) => el.id || el.innerText),
      );
    console.log(width, hidden);
    assert.deepEqual(hidden, []);
  }
  const tap = (i) => page.locator(".cell").nth(i).tap();
  await tap(56);
  await tap(49);
  await page.getByText("思考中").waitFor();
  await page.reload();
  await open("继续对局");
  await page.getByText(/第 2 回合/).waitFor();
  await open("重开");
  await open("取消");
  await open("返回");
  await open("设置");
  const pin = page.locator("input[type=password]");
  await pin.fill("1246");
  await open("首次设置");
  const code = async () =>
    (await page.locator(".veil p").innerText()).split("：").at(-1);
  const first = await code();
  await open("知道了");
  await page.reload();
  await open("设置");
  const recover = page.locator("input[placeholder*=恢复码]");
  await recover.fill(first);
  await pin.fill("6432");
  await open("重置密码");
  const second = await code();
  assert.notEqual(second, first);
  await open("知道了");
  await page.reload();
  await open("设置");
  await recover.fill(first);
  await pin.fill("7777");
  await open("重置密码");
  await page.getByText("恢复码不正确").waitFor();
  await open("知道了");
  await recover.fill("");
  await pin.fill("6432");
  await open("验证");
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      value: true,
      configurable: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.waitForTimeout(900);
  assert.equal(
    await page.getByText("清空游戏数据").count(),
    0,
    "后台仍需重新验证",
  );
  console.log("PASS");
} finally {
  await b.close();
}
