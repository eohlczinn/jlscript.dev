const { spawn } = require("child_process");
const { StringDecoder } = require("string_decoder");

function processResult(
  executable,
  args,
  options,
  onData,
  spawnProcess = spawn,
  onSpawn,
  filterData,
) {
  return new Promise((resolve) => {
    let stdout = "";
    let stderr = "";
    let settled = false;
    const stdoutDecoder = new StringDecoder("utf8");
    const stderrDecoder = new StringDecoder("utf8");
    const child = spawnProcess(executable, args, { ...options, shell: false });
    onSpawn?.(child);

    function append(raw, isStderr) {
      const text = filterData ? filterData(raw, isStderr) : raw;
      if (!text) return;
      if (isStderr) stderr += text;
      else stdout += text;
      onData?.(text, isStderr);
    }

    child.stdout?.on("data", (data) => {
      const raw = stdoutDecoder.write(
        Buffer.isBuffer(data) ? data : Buffer.from(data),
      );
      append(raw, false);
    });
    child.stderr?.on("data", (data) => {
      const raw = stderrDecoder.write(
        Buffer.isBuffer(data) ? data : Buffer.from(data),
      );
      append(raw, true);
    });
    child.on("error", (error) => {
      if (settled) return;
      settled = true;
      resolve({ exitCode: null, stdout, stderr, error });
    });
    child.on("close", (exitCode) => {
      if (settled) return;
      append(stdoutDecoder.end(), false);
      append(stderrDecoder.end(), true);
      settled = true;
      resolve({ exitCode, stdout, stderr, error: null });
    });
  });
}

module.exports = { processResult };
