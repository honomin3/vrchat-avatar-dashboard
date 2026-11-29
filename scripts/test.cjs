const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const directory = path.resolve(__dirname, "../tests/unit");
const files = fs.readdirSync(directory).filter((name) => name.endsWith(".test.cjs")).sort().map((name) => path.join(directory, name));
const result = spawnSync(process.execPath, ["--test", ...files], { stdio: "inherit", windowsHide: true });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
