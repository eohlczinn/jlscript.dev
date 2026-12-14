const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");
const root = path.resolve(__dirname, "..");
const manifest = JSON.parse(
  fs.readFileSync(path.join(root, "package.json"), "utf8"),
);
const lock = JSON.parse(
  fs.readFileSync(path.join(root, "package-lock.json"), "utf8"),
);
if (
  manifest.version !== lock.version ||
  manifest.version !== lock.packages[""].version
) {
  throw new Error(
    "A versao da extensao diverge do package-lock.json. Sincronize a release antes de empacotar.",
  );
}
const releasePath = path.resolve(root, "..", "installer", "version.json");
if (fs.existsSync(releasePath)) {
  const release = JSON.parse(fs.readFileSync(releasePath, "utf8"));
  if (manifest.version !== release.version) {
    throw new Error(
      "A versao da extensao diverge de installer/version.json. Sincronize a release antes de empacotar.",
    );
  }
}
let count = 0;
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (
      entry.isDirectory() &&
      ![
        "node_modules",
        ".git",
        ".vscode",
        "dist",
        "build",
        ".jls-cache",
        "artifacts",
      ].includes(entry.name)
    )
      walk(path.join(dir, entry.name));
    if (entry.isFile() && entry.name.endsWith(".js")) {
      const result = spawnSync(
        process.execPath,
        ["--check", path.join(dir, entry.name)],
        { encoding: "utf8" },
      );
      if (result.status) throw new Error(result.stderr);
      count++;
    }
    if (
      entry.isFile() &&
      entry.name.endsWith(".json") &&
      entry.name !== "package-lock.json"
    )
      JSON.parse(fs.readFileSync(path.join(dir, entry.name), "utf8"));
  }
}
walk(root);
walk(path.resolve(root, "../tests_oficioal/editor"));
const toolsRoot = path.resolve(root, "../vscode-extension-tools");
if (fs.existsSync(toolsRoot)) walk(toolsRoot);
console.log("JavaScript/JSON validation PASS: " + count + " JS files");
