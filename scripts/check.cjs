const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const root = path.resolve(__dirname, "..");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
assert.equal(manifest.manifest_version, 3);
assert.equal(manifest.version, pkg.version);
assert.deepEqual(manifest.host_permissions, ["https://vrchat.com/*", "https://api.vrchat.cloud/*"]);
const policy = manifest.content_security_policy.extension_pages;
const connectSources = policy.match(/(?:^|;)\s*connect-src\s+([^;]+)/)[1].split(/\s+/);
assert.ok(connectSources.includes("https://vrchat.com"));
assert.ok(connectSources.includes("https://api.vrchat.cloud"));
assert.ok(!connectSources.includes("*"));
const files = [];
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (["node_modules", "dist", ".test-artifacts", ".browser-profile", ".git"].includes(entry.name)) continue;
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(file);
    else files.push(file);
  }
};
walk(root);
for (const file of files.filter((f) => /\.(c?js)$/.test(f))) {
  const checked = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
  assert.equal(checked.status, 0, `${file}: ${checked.stderr}`);
}
for (const file of files.filter((f) => f.endsWith(".html"))) {
  const html = fs.readFileSync(file, "utf8");
  assert.ok(!/<script\b[^>]*src=["']https?:/i.test(html), "No remote executable scripts");
  for (const match of html.matchAll(/<script\b[^>]*src="([^"]+)"/g)) assert.ok(fs.existsSync(path.resolve(path.dirname(file), match[1])));
}
for (const [size, filename] of Object.entries(manifest.icons)) {
  const png = fs.readFileSync(path.join(root, filename));
  assert.equal(png.subarray(1, 4).toString(), "PNG");
  assert.equal(png.readUInt32BE(16), Number(size)); assert.equal(png.readUInt32BE(20), Number(size));
}
for (const name of ["README.md", "LICENSE", "PRIVACY.md", "privacy.html", "CHANGELOG.md"]) assert.ok(fs.existsSync(path.join(root, name)), name);
console.log("Syntax, manifest, local script references, privacy documents and icon dimensions verified.");
