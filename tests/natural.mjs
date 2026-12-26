import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "msedge" });
try {
  const page = await b.newPage({ offline: true });
  page.setDefaultTimeout(6000);
  let workers = 0;
  page.on("worker", () => workers++);
  await page.goto(pathToFileURL("森林斗兽棋.html").href);
  const click = (t) => page.getByText(t, { exact: true }).first().click();
  await page.getByText(/开始挑战/).click();
  await click("小兔兔");
  for (let i = 0; i < 60; i++) {
    await page.waitForFunction(
      () =>
        document.querySelector(".result") ||
        document.body.innerText.includes("轮到你"),
    );
    if (await page.locator(".result").count()) break;
    await page.locator("footer button").nth(1).click();
    await page.locator(".target").waitFor();
    await page.locator(".target").click();
    await page.waitForFunction(() => !document.querySelector(".target"));
  }
  const result = await page.locator(".result").innerText();
  assert(workers > 0);
  console.log(workers, result);
  await page.reload();
  await click("我的成绩");
  assert.match(await page.locator(".sheet").innerText(), /共 1 局/);
} finally {
  await b.close();
}
