const test = require("node:test");
const assert = require("node:assert/strict");
const S = require("../../shared.js");
const manifest = require("../../manifest.json");
const { avatar, avatarId } = require("../helpers.cjs");

test("Unity versions use numeric patches and release-channel order", () => {
  assert.ok(S.compareUnityVersions("2022.3.22f1", "2022.3.9f1") > 0);
  assert.ok(S.compareUnityVersions("2022.3.22f2", "2022.3.22f1") > 0);
  assert.ok(S.compareUnityVersions("2022.3.22f1", "2022.3.22b9") > 0);
  assert.deepEqual(S.extractPlatformSummary([...avatar(1).unityPackages, { platform: "android", unityVersion: "2022.3.9f1" }]),
    { platforms: "PC / Android", unityVersion: "2022.3.22f1" });
});
test("CSV neutralizes formulas, Unicode prefixes, whitespace and embedded quotes", () => {
  for (const value of ["=1+1", "+cmd", "-2", "@SUM(A1)", "  =2", "＝1+1", "\r=1", "\n=1", "\t=1"]) {
    assert.ok(S.escapeCsv(value).startsWith('"\t'), value);
  }
  assert.equal(S.escapeCsv('改変, "冬服"'), '"改変, ""冬服"""');
  assert.equal(S.escapeCsv("Shinano"), '"Shinano"');
});
test("legacy version 2 and version 3 backups round-trip", () => {
  const old = { version: 2, cache: { avatars: [S.fromApiAvatar(avatar(1))] }, keywords: [{ label: "冬", terms: ["冬", "winter"] }],
    notes: { [avatarId(1)]: { note: "memo", tags: ["main"] } }, state: { lang: "en", keywordFilters: ["冬"] },
    autoTagRules: { rules: [], autoRunOnRefresh: true } };
  const values = S.validateBackup(old);
  assert.deepEqual(S.validateBackup(S.createBackup(values)), values);
  assert.equal(values[S.KEYS.notes][avatarId(1)].note, "memo");
});
test("size limits match an inclusive range on the same platform and exclude unknown sizes", () => {
  const sizes = [
    { platform: "PC", bytes: 24 * S.BYTES_PER_MIB },
    { platform: "Android", bytes: 6.25 * S.BYTES_PER_MIB },
    { platform: "iOS", bytes: null }
  ];
  assert.equal(S.matchesDownloadSize(sizes, "all", 10, 20), false);
  assert.equal(S.matchesDownloadSize(sizes, "all", 6.25, 6.25), true);
  assert.equal(S.matchesDownloadSize(sizes, "PC", 6.25, 6.25), false);
  assert.equal(S.matchesDownloadSize(sizes, "Android", null, 6.25), true);
  assert.equal(S.matchesDownloadSize(sizes, "PC", 24, null), true);
  assert.equal(S.matchesDownloadSize(sizes, "iOS", 0, null), false);
  assert.equal(S.matchesDownloadSize(undefined, "all", null, 25), false);
});
test("size filter settings survive a backup round-trip", () => {
  const state = { sizeMinMiB: 6.25, sizeMaxMiB: 24, platform: "Android" };
  const values = S.validateBackup({ version: 2, state });
  assert.deepEqual(S.validateBackup(S.createBackup(values))[S.KEYS.state], state);
  assert.throws(() => S.validateBackup({ version: 2, state: { sizeMinMiB: 20, sizeMaxMiB: 10 } }));
  assert.throws(() => S.validateBackup({ version: 2, state: { sizeMinMiB: -1 } }));
});
test("bad backup versions and invalid records are rejected before persistence", () => {
  for (const value of [null, [], { version: 999, cache: { avatars: [] } }, { version: 2, cache: { avatars: [null] } },
    { version: 2, cache: { avatars: [{ id: "bad" }] } }, { version: 2, notes: { [avatarId(1)]: { note: 2, tags: [] } } },
    { version: 2, autoTagRules: { rules: [{ id: "r", enabled: true, keywords: [3], tags: [] }], autoRunOnRefresh: true } },
    JSON.parse('{"version":2,"notes":{"__proto__":{"note":"x","tags":[]}}}')]) {
    assert.throws(() => S.validateBackup(value));
  }
  assert.equal({}.note, undefined);
});
test("image URLs cannot carry credentials or executable schemes", () => {
  for (const imageUrl of ["javascript:alert(1)", "http://example.com/a.png", "https://token@example.com/a.png"]) {
    assert.throws(() => S.validateBackup({ version: 2, cache: { avatars: [{ ...S.fromApiAvatar(avatar(1)), imageUrl }] } }));
  }
});
test("storage failure is observable and retry writes the latest pending data", async () => {
  const errors = [], saved = []; let fail = true;
  const writer = S.createStorageWriter({ set: async (v) => { if (fail) throw Error("QUOTA_BYTES"); saved.push(v); }, onError: (e) => errors.push(e) });
  await assert.rejects(writer.save("notes", { a: "first" }), { name: "StorageWriteError" });
  assert.equal(errors.length, 1); assert.equal(writer.pending.size, 1);
  await assert.rejects(writer.save("notes", { a: "second" }));
  fail = false; await writer.retry();
  assert.deepEqual(saved, [{ notes: { a: "second" } }]); assert.equal(writer.pending.size, 0);
});
test("a slow older write cannot overwrite a newer note", async () => {
  let release, started;
  const gate = new Promise((r) => { release = r; }), began = new Promise((r) => { started = r; });
  const writes = [];
  const writer = S.createStorageWriter({ set: async (v) => { if (!writes.length) { started(); await gate; } writes.push(v); } });
  const first = writer.save("notes", { a: "old" }); await began;
  const second = writer.save("notes", { a: "new", b: "B" }); release();
  await Promise.all([first, second]);
  assert.deepEqual(writes.at(-1), { notes: { a: "new", b: "B" } });
});
test("User-Agent rule applies only to this extension and the VRChat API", () => {
  const rule = S.buildUserAgentRule("abcdefghijklmnopabcdefghijklmnop", manifest.version);
  assert.deepEqual(rule.condition.initiatorDomains, ["abcdefghijklmnopabcdefghijklmnop"]);
  const matches = new RegExp(rule.condition.regexFilter);
  assert.ok(matches.test("https://api.vrchat.cloud/api/1/auth/user"));
  assert.ok(matches.test("https://vrchat.com/api/1/auth/user"));
  assert.ok(!matches.test("https://api.vrchat.cloud.attacker.invalid/api/1/auth/user"));
  assert.ok(!matches.test("https://vrchat.com/home"));
  assert.equal(rule.action.requestHeaders[0].value, `VRChatAvatarDashboard/${manifest.version} https://github.com/honomin3`);
});
