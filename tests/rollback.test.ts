import "fake-indexeddb/auto";
import { it, expect } from "vitest";
import { openDB } from "idb";
import { read } from "../src/state";
it("损坏旧档升级中止且保留原记录", async () => {
  const d = await openDB("forest-v1", 1, {
    upgrade(x) {
      x.createObjectStore("profile");
    },
  });
  const bad = { rev: 7, cash: 137 };
  await d.put("profile", bad, 1);
  d.close();
  await expect(read()).rejects.toThrow();
  const before = await openDB("forest-v1", 1);
  expect(await before.get("profile", 1)).toEqual(bad);
  before.close();
});
