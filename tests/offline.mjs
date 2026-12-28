import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

let b;
try {
  b = await chromium.launch({ channel: "msedge", headless: true });
  const page = await b.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(4000);
  page.on("pageerror", console.error);
  await page.context().setOffline(true);
  await page.goto(pathToFileURL("森林斗兽棋.html").href);
  const click = (t) => page.getByText(t, { exact: true }).first().click();
  await page.getByText(/开始挑战/).click();
  await click("小熊猫");
  await page.locator("#board").waitFor();
  await page.waitForTimeout(500);
  await page.screenshot({ path: "mobile-check.png" });
  assert.equal(await page.locator(".cell").count(), 63);
  for (const [width, height] of [
    [360, 640],
    [844, 390],
    [768, 1024],
    [1024, 768],
    [1366, 768],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(150);
    assert(
      await page.locator("footer button").evaluateAll((els) =>
        els.every((el) => {
          const r = el.getBoundingClientRect();
          return (
            r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth
          );
        }),
      ),
      width + " tools",
    );
    const box = await page.locator("#board").boundingBox();
    assert(
      box.x >= 0 &&
        box.y >= 0 &&
        box.y + box.height <= height &&
        box.x + box.width <= width,
      JSON.stringify(box),
    );
  }
  const cell = (i) => page.locator(".cell").nth(i).click();
  await cell(56);
  await cell(49);
  await page.getByText("悔棋", { exact: false }).first().click();
  await page.waitForTimeout(750);
  assert.equal(
    await page.locator(".cell").nth(56).getAttribute("aria-label"),
    "红虎",
  );
  for (let n = 0; n < 2; n++) {
    await page.locator("footer button").nth(1).click();
    await page.locator(".target").waitFor();
    await page.waitForTimeout(560);
  }
  assert.match(await page.locator("header").innerText(), /99/);
  await cell(56);
  await cell(49);
  await page.getByText("第 2 回合", { exact: false }).waitFor();
  await page.reload();
  await click("继续对局");
  await page.getByText("悔棋", { exact: false }).first().click();
  await page.getByText("第 1 回合", { exact: false }).waitFor();
  await cell(56);
  await cell(49);
  await click("认输");
  await click("确认");
  await page.getByText("98 → 96", { exact: false }).waitFor();
  await click("返回首页");
  await click("我的成绩");
  await click("黄钻明细");
  await click("返回");
  await click("怎么玩");
  await click("返回");
  await click("设置");
  await page.locator("input[type=password]").fill("7321");
  await click("首次设置");
  await page.getByText(/请家长保存/).waitFor();
  await click("知道了");
  await page.locator("input[placeholder=原因]").fill("亲子奖励");
  await page.locator("label").filter({has:page.locator("select")}).locator("input[type=number]").fill("5");
  await click("调整");
  await click("确认");
  await page.waitForFunction(() =>
    document.querySelector("header").innerText.includes("101"),
  );
  await page.reload();
  await click("设置");
  await page.locator("input[type=password]").fill("1111");
  await click("验证");
  await click("知道了");
  await page.locator("input[type=password]").fill("7321");
  await click("验证");
  await click("恢复默认参数");
  console.log("8 views + 5 sizes + AI + restore + undo + settlement passed");
} finally {
  await b?.close();
}
