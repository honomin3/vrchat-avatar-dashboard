const fs = require("node:fs");
const path = require("node:path");
const { deflateRawSync } = require("node:zlib");
const { createHash } = require("node:crypto");
const root = path.resolve(__dirname, "..");
const version = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8")).version;
const crc32 = (buffer) => {
  let crc = 0xffffffff;
  for (const byte of buffer) { crc ^= byte; for (let n = 0; n < 8; n++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0); }
  return (crc ^ 0xffffffff) >>> 0;
};
// Allowlisting keeps test profiles, demo data and user exports out of the release ZIP.
const files = ["manifest.json", "background.js", "shared.js", "api.js", "session-transport.js", "fetch-job.js", "avatar-action.js", "avatar-size.js", "job-ui.js", "popup.html", "popup.js",
  "dashboard.html", "dashboard.js", "privacy.html", "LICENSE", "README.md", "README.en.md", "PRIVACY.md", "CHANGELOG.md",
  "docs/DEVELOPMENT.md", "docs/DEVELOPMENT.en.md", "docs/TESTING.md", "docs/images/dashboard-dark.png", "docs/images/dashboard-light.png", "docs/images/popup.png",
  ...[16, 32, 48, 128].map((size) => `icons/icon${size}.png`)];
const locals = [], central = []; let offset = 0;
for (const filename of files.sort()) {
  const name = Buffer.from(filename), raw = fs.readFileSync(path.join(root, filename)), packed = deflateRawSync(raw, { level: 9 });
  const crc = crc32(raw), header = Buffer.alloc(30), entry = Buffer.alloc(46);
  header.writeUInt32LE(0x04034b50, 0); header.writeUInt16LE(20, 4); header.writeUInt16LE(0x800, 6);
  header.writeUInt16LE(8, 8); header.writeUInt16LE(0x21, 12); header.writeUInt32LE(crc, 14);
  header.writeUInt32LE(packed.length, 18); header.writeUInt32LE(raw.length, 22); header.writeUInt16LE(name.length, 26);
  entry.writeUInt32LE(0x02014b50, 0); entry.writeUInt16LE(20, 4); entry.writeUInt16LE(20, 6);
  entry.writeUInt16LE(0x800, 8); entry.writeUInt16LE(8, 10); entry.writeUInt16LE(0x21, 14);
  entry.writeUInt32LE(crc, 16); entry.writeUInt32LE(packed.length, 20); entry.writeUInt32LE(raw.length, 24);
  entry.writeUInt16LE(name.length, 28); entry.writeUInt32LE(offset, 42);
  locals.push(header, name, packed); central.push(entry, name); offset += header.length + name.length + packed.length;
}
const directory = Buffer.concat(central), end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
end.writeUInt32LE(directory.length, 12); end.writeUInt32LE(offset, 16);
const archive = Buffer.concat([...locals, directory, end]);
const outputDir = path.join(root, "dist"); fs.mkdirSync(outputDir, { recursive: true });
const filename = `vrchat-avatar-dashboard-${version}.zip`;
fs.writeFileSync(path.join(outputDir, filename), archive);
fs.writeFileSync(path.join(outputDir, "SHA256SUMS.txt"), `${createHash("sha256").update(archive).digest("hex")}  ${filename}\n`);
console.log(`${filename}: ${files.length} files, ${archive.length} bytes`);
