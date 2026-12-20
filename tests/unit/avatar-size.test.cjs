const test = require("node:test");
const assert = require("node:assert/strict");
const S = require("../../shared.js");
const { createBackground } = require("../background-harness.cjs");
const { avatar, avatarId, userId } = require("../helpers.cjs");

const id = avatarId(1);
const fileId = (n) => `file_00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const otherUser = "usr_00000000-0000-4000-8000-000000000002";
const initial = { [S.KEYS.cache]: { ownerId: userId, fetchedAt: "2026-12-20T00:00:00Z",
  avatars: [S.fromApiAvatar(avatar(1))] } };
const pkg = (platform, file, version, extra = {}) => ({
  platform, unityVersion: "2022.3.22f1", variant: "standard",
  assetUrl: `https://api.vrchat.cloud/api/1/file/${file}/${version}/file`, ...extra
});
const version = (number, sizeInBytes) => ({
  version: number, status: "complete", file: { status: "complete", sizeInBytes }
});
const response = (body, status = 200, retryAfter = null) => ({
  ok: status === 200, status, headers: { get: () => retryAfter }, json: async () => body
});
const fixture = async ({ unityPackages, ownerId = userId, authorId = userId, avatarStatus = 200, readFile }) => {
  const paths = [];
  const bg = await createBackground({ initial, fetchImpl: async (url, options) => {
    assert.equal(options.method, "GET");
    assert.ok(url.startsWith(S.API_BASE + "/"));
    const path = url.slice(S.API_BASE.length);
    paths.push(path);
    if (path === "/auth/user") return response({ id: ownerId });
    if (path === `/avatars/${id}`) return response({ ...avatar(1), authorId, unityPackages }, avatarStatus);
    return readFile(path);
  } });
  return { ...bg, paths, check: () => bg.dispatch({ type: "CHECK_AVATAR_SIZE", id }) };
};

test("size checks use the referenced upload version and cache per avatar list", async () => {
  const pc = fileId(1), android = fileId(2);
  const bg = await fixture({ unityPackages: [
    pkg("standalonewindows", fileId(3), 9, { unityVersion: "2022.3.9f1" }),
    pkg("standalonewindows", pc, 4),
    pkg("standalonewindows", fileId(4), 1, { unityVersion: "6000.0.1f1", variant: "impostor" }),
    pkg("android", android, 2),
    pkg("ios", fileId(5), 1, { assetUrl: `https://other.invalid/api/1/file/${fileId(5)}/1/file` })
  ], readFile: (path) => {
    if (path === `/file/${pc}`) return response({ id: pc, ownerId: userId, versions: [version(4, 24000000), version(5, 39000000)] });
    assert.equal(path, `/file/${android}`);
    return response({ id: android, ownerId: userId, versions: [version(2, 6350000)] });
  } });
  const first = await bg.check();
  assert.equal(first.ok, true, first.error);
  assert.deepEqual(Array.from(first.value.sizes, (row) => [row.platform, row.bytes]),
    [["PC", 24000000], ["Android", 6350000], ["iOS", null]]);
  const expected = ["/auth/user", `/avatars/${id}`, `/file/${pc}`, `/file/${android}`];
  assert.deepEqual(bg.paths, expected);
  assert.equal((await bg.check()).ok, true);
  assert.deepEqual(bg.paths, expected);
  assert.deepEqual(bg.storage.data[S.KEYS.cache], initial[S.KEYS.cache]);
  await bg.storage.set({ [S.KEYS.cache]: { ...initial[S.KEYS.cache], fetchedAt: "2026-12-20T01:00:00Z" } });
  assert.equal((await bg.check()).ok, true);
  assert.deepEqual(bg.paths, [...expected, ...expected]);
});

test("an imported avatar list cannot authorize metadata reads for another account's upload", async () => {
  for (const scenario of [{ ownerId: otherUser, paths: ["/auth/user"] },
    { authorId: otherUser, paths: ["/auth/user", `/avatars/${id}`] }]) {
    const bg = await fixture({ ...scenario, unityPackages: [pkg("standalonewindows", fileId(1), 2)],
      readFile: () => { throw Error("Unexpected file request"); } });
    assert.equal((await bg.check()).ok, false);
    assert.deepEqual(bg.paths, scenario.paths);
    assert.equal(bg.storage.data[S.KEYS.downloadSizes], undefined);
  }
});

test("an avatar removed since the list was fetched is recorded as unavailable", async () => {
  const bg = await fixture({ avatarStatus: 404, readFile: () => { throw Error("Unexpected file request"); } });
  const lookup = await bg.check();
  assert.equal(lookup.ok, true);
  assert.equal(lookup.value.sizes.length, 0);
  assert.equal((await bg.check()).ok, true);
  assert.deepEqual(bg.paths, ["/auth/user", `/avatars/${id}`]);
});

test("a metadata rate limit stops remaining size reads and repeated clicks honor the cooldown", async () => {
  const pc = fileId(1);
  const bg = await fixture({ unityPackages: [pkg("standalonewindows", pc, 1), pkg("android", fileId(2), 1)],
    readFile: (path) => {
      assert.equal(path, `/file/${pc}`);
      return response({}, 429, "90");
    } });
  assert.match((await bg.check()).error, /Rate limited/);
  assert.match((await bg.check()).error, /cooldown/);
  assert.deepEqual(bg.paths, ["/auth/user", `/avatars/${id}`, `/file/${pc}`]);
  assert.equal(bg.storage.data[S.KEYS.downloadSizes], undefined);
});

test("clearing local data during a lookup discards the pending result", async () => {
  const file = fileId(1);
  let release, started;
  const reading = new Promise((resolve) => { started = resolve; });
  const responseReady = new Promise((resolve) => { release = resolve; });
  const bg = await fixture({ unityPackages: [pkg("standalonewindows", file, 1)], readFile: () => {
    started();
    return responseReady;
  } });
  const checking = bg.check();
  await reading;
  assert.equal((await bg.dispatch({ type: "CLEAR_DATA" })).ok, true);
  release(response({ id: file, ownerId: userId, versions: [version(1, 5000000)] }));
  assert.match((await checking).error, /list changed/);
  assert.equal(bg.storage.data[S.KEYS.downloadSizes], undefined);
});
