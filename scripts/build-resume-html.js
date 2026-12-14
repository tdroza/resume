const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const root = path.resolve(__dirname, "..");
const themePath = path.join(root, "themes/developer-theme");
const outputPath = path.join(root, "out");
const htmlPath = path.join(outputPath, "index.html");
const theme = require(path.join(themePath, "theme.json"));

// The PDF has already been printed; remove its intermediate HTML so a failed
// theme render cannot leave a stale page that passes the artifact checks.
fs.rmSync(htmlPath, { force: true });

const result = spawnSync(process.execPath, [
  require.resolve("hackmyresume/dist/cli/index.js"),
  "build", "cv.json", "to", htmlPath, "-t", themePath
], { cwd: root, stdio: "inherit" });

if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status || 1);
if (!fs.existsSync(htmlPath) || fs.statSync(htmlPath).size === 0) {
  throw new Error("Developer theme did not generate out/index.html");
}

for (const asset of theme.assets) {
  const destination = path.join(outputPath, asset);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(path.join(themePath, asset), destination);
}

console.log(`Published Developer HTML and ${theme.assets.length} theme assets.`);
