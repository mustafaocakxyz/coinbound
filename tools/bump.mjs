// Stamps one version on every local import and on index.html, so phones fetch the new files after a deploy.
// node tools/bump.mjs 201
import { readFileSync, writeFileSync, readdirSync } from "node:fs";

const v = process.argv[2] || String(Date.now()).slice(-6);
const files = ["index.html", ...readdirSync("js").filter((f) => f.endsWith(".js")).map((f) => `js/${f}`)];
for (const file of files) {
  const src = readFileSync(file, "utf8");
  const out = src
    .replace(/(from\s+"\.\/[\w-]+\.js)(\?v=[\w.]+)?"/g, `$1?v=${v}"`)
    .replace(/(import\(\s*"\.\/[\w-]+\.js)(\?v=[\w.]+)?"/g, `$1?v=${v}"`)
    .replace(/(src="js\/main\.js)(\?v=[\w.]+)?"/g, `$1?v=${v}"`)
    .replace(/(href="css\/(?:app|pixel|wide)\.css)(\?v=[\w.]+)?"/g, `$1?v=${v}"`);
  if (out !== src) writeFileSync(file, out);
}
console.log(`version ${v}`);
