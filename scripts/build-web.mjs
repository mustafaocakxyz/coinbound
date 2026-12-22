// Copies the game into www/, the folder the phone apps are built from.
// The website is served straight from the repo root, so this only matters for the apps.
// A plain file-by-file copy, because it works on every file system.
import { readdirSync, statSync, readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";

function copy(from, to) {
  if (statSync(from).isDirectory()) {
    mkdirSync(to, { recursive: true });
    for (const name of readdirSync(from)) copy(join(from, name), join(to, name));
  } else writeFileSync(to, readFileSync(from));
}

rmSync("www", { recursive: true, force: true });
mkdirSync("www");
for (const path of ["index.html", "css", "js", "fonts"]) copy(path, join("www", path));
console.log("www/ ready");
