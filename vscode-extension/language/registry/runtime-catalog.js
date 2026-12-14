"use strict";

const fs = require("fs");
const path = require("path");
const { execFile } = require("child_process");
const registry = require("./library-registry");

function absoluteRuntime(command) {
  if (path.isAbsolute(command)) return command;
  if (!/^(?:jls|jls\.exe)$/i.test(command)) return undefined;
  for (const dir of (process.env.PATH || "").split(path.delimiter)) {
    if (!path.isAbsolute(dir)) continue;
    const candidate = path.join(dir, command);
    try {
      fs.accessSync(candidate, fs.constants.X_OK);
      if (fs.statSync(candidate).isFile()) return candidate;
    } catch {}
  }
}

function createRuntimeCatalog({ executable, trusted, onChange, trace }) {
  let generation = 0;
  let loaded;
  let disposed = false;
  let child;
  function fallback() {
    if (registry.useRuntimeCatalog(null)) onChange();
  }
  function refresh(force = false) {
    if (disposed) return;
    const file = trusted() ? absoluteRuntime(executable()) : undefined;
    let identity;
    try {
      if (file) {
        const stat = fs.statSync(file);
        if (stat.isFile()) identity = [file, stat.dev, stat.ino, stat.size, stat.mtimeMs, stat.ctimeMs].join("\0");
      }
    } catch {}
    if (!force && identity === loaded) return;
    if (identity !== loaded) fallback();
    loaded = identity;
    const request = ++generation;
    child?.kill();
    child = undefined;
    if (!identity) return fallback();
    child = execFile(file, ["--no-color", "metadata", "--json"], {
      cwd: path.dirname(file), windowsHide: true, timeout: 20000, maxBuffer: 8 * 1024 * 1024,
      env: { ...process.env, JLS_NO_UPDATE_CHECK: "1" },
    }, (error, stdout) => {
      if (disposed || request !== generation) return;
      child = undefined;
      try {
        if (error) throw new Error("runtime indisponivel ou sem API metadata");
        if (registry.useRuntimeCatalog(JSON.parse(stdout))) onChange();
      } catch (failure) {
        trace("Metadados locais: " + failure.message);
        // Retry a transient timeout on a later open/save. Unsupported schema
        // remains on the bundled fallback until the binary changes.
        if (error?.killed) loaded = undefined;
        fallback();
      }
    });
  }
  return { refresh, dispose() {
    disposed = true;
    ++generation;
    child?.kill();
    registry.useRuntimeCatalog(null);
  } };
}

module.exports = { createRuntimeCatalog };
