import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: process.argv[2] || "msedge" });
try {
  const p = await b.newPage({ offline: true });
  p.setDefaultTimeout(3500);
  await p.addInitScript(() => {
    window.contexts = [];
    window.AudioContext = class extends AudioContext {
      constructor() {
        super();
        window.contexts.push(this);
        this.notes = 0;
      }
      createOscillator() {
        this.notes++;
        return super.createOscillator();
      }
    };
  });
  await p.goto(pathToFileURL("森林斗兽棋.html").href);
  const click = (t) => p.getByText(t, { exact: true }).first().click();
  await click("设置");
  await p.getByText("背景音乐", { exact: true }).waitFor();
  await p.waitForFunction(() => window.contexts[0]?.notes > 2);
  assert.equal(await p.evaluate(() => window.contexts.length), 1);
  await p.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await p.waitForFunction(() => window.contexts[0].state === "suspended");
  await p.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await p.waitForFunction(() => window.contexts[0].state === "running");
  await p.getByLabel("背景音乐", { exact: true }).uncheck();
  await click("保存设置");
  await p.getByText(/开始挑战/).waitFor();
  await p.reload();
  await click("设置");
  assert.equal(
    await p.getByLabel("背景音乐", { exact: true }).isChecked(),
    false,
  );
  assert(await p.getByLabel("音效", { exact: true }).isChecked());
  await click("返回");
  await p.getByText(/开始挑战/).click();
  await click("小兔兔");
  const notes = () => p.evaluate(() => window.contexts[0].notes);
  const n = await notes();
  await p.locator(".cell").nth(56).click();
  assert((await notes()) > n);
  console.log(
    "audio activation, pause, resume, settings, independent effects passed",
  );
} finally {
  await b.close();
}
