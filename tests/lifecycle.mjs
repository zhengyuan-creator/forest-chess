import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const b = await chromium.launch({ channel: process.argv[2] || "chrome" });
try {
  const page = await b.newPage({
    offline: true,
    viewport: { width: 390, height: 844 },
  });
  page.setDefaultTimeout(5000);
  await page.clock.install();
  const click = (t) => page.getByText(t, { exact: true }).first().click();
  const before = Date.now();
  await page.goto(pathToFileURL("森林斗兽棋.html").href);
  await page.getByText(/开始挑战/).waitFor();
  console.log("home ms", Date.now() - before);
  await page.getByText(/开始挑战/).click();
  await click("小狐狸");
  const cell = (i) => page.locator(".cell").nth(i);
  await cell(56).click();
  await page.setViewportSize({ width: 844, height: 390 });
  await cell(49).locator("..").waitFor();
  assert.match(await cell(49).getAttribute("class"), /can/);
  await cell(49).click();
  await page.getByText("思考中").waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByText(/第 2 回合/).waitFor();
  await page.waitForTimeout(650);
  assert.equal(await page.locator(".last").count(), 2);
  await page.clock.runFor(1201000);
  await page.getByText(/休息一下/).waitFor();
  await click("知道了");
  await click("返回");
  await click("设置");
  await page.locator("input[type=password]").fill("1254");
  await click("首次设置");
  await click("知道了");
  await click("清空游戏数据");
  await click("确认");
  await click("取消");
  await click("返回");
  await click("继续对局");
  await page.getByText(/第 2 回合/).waitFor();
  await click("认输");
  await click("确认");
  await page.getByText(/100 → 97/).waitFor();
  await page.reload();
  await click("我的成绩");
  assert.match(await page.locator(".sheet").innerText(), /共 1 局/);
  await click("黄钻明细");
  await click("返回");
  await click("怎么玩");
  console.log("PASS rotation reminder cancel ledger");
} finally {
  await b.close();
}
