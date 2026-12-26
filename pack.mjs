import { readFileSync, writeFileSync } from "node:fs";
const load = (f) => readFileSync("dist/" + f, "utf8");
let page = load("index.html");
const css = load(page.match(/href="\.\/([^"]+\.css)"/)[1]).replace(
  /url\((?:\.\.\/|\.\/|\/)?(animals|forest)\.png\)/g,
  (_, name) =>
    "url(data:image/png;base64," +
    readFileSync("dist/" + name + ".png").toString("base64") +
    ")",
);
const js = load(page.match(/src="\.\/([^"]+\.js)"/)[1]);
if (!css.includes("data:image")) throw Error("image missing");
page = page
  .replace(/<link[^>]+>/, () => "<style>" + css + "</style>")
  .replace(
    /<script[^>]+><\/script>/,
    () =>
      '<script type="module">' +
      js.replaceAll("</script", "<\\/script") +
      "</script>",
  );
writeFileSync("森林斗兽棋.html", page);
