// Copies the game into www/, the folder the phone apps are built from.
// The website is served straight from the repo root, so this only matters for the apps.
import { cpSync, rmSync, mkdirSync } from "node:fs";

rmSync("www", { recursive: true, force: true });
mkdirSync("www");
for (const path of ["index.html", "css", "js", "fonts"]) cpSync(path, `www/${path}`, { recursive: true });
console.log("www/ ready");
