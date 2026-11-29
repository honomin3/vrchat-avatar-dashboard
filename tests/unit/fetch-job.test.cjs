const test = require("node:test");
const assert = require("node:assert/strict");
const S = require("../../shared.js");
const { createFetchJobs } = require("../../fetch-job.js");
const { avatar, avatarId, userId, memoryStorage } = require("../helpers.cjs");
const create = (storage, request, extras = {}) => createFetchJobs({ storage, client: { request }, schedule: async () => {}, clearSchedule: async () => {}, ...extras });
const route = (path) => {
  if (path === "/auth/user") return { id: userId, currentAvatar: avatarId(1) };
  if (path.startsWith("/avatars?")) return Array.from({ length: path.endsWith("offset=0") ? 100 : 1 }, (_, n) => avatar(n + (path.endsWith("offset=0") ? 1 : 101)));
  return [];
};
test("fetch survives a worker restart and commits only a complete list", async () => {
  const storage = memoryStorage({ [S.KEYS.cache]: { avatars: [{ id: "original" }] } });
  const calls = []; const request = async (path) => { calls.push(path); return route(path); };
  const first = create(storage, request); await first.start(); await first.step(); await first.step();
  assert.equal(storage.data[S.KEYS.cache].avatars[0].id, "original");
  assert.equal(storage.data[S.KEYS.job].count, 100);
  await create(storage, request).run();
  assert.equal(storage.data[S.KEYS.job].status, "complete");
  assert.equal(storage.data[S.KEYS.cache].avatars.length, 101);
  assert.equal(storage.data[S.KEYS.cache].ownerId, userId);
  assert.equal(calls.filter((p) => p.startsWith("/avatars?") && p.endsWith("offset=0")).length, 1);
  assert.equal(storage.data[S.KEYS.staging], undefined);
});
test("pause and resume preserve the checkpoint", async () => {
  const storage = memoryStorage(), jobs = create(storage, async (p) => route(p));
  await jobs.start(); await jobs.step(); await jobs.step(); await jobs.pause();
  assert.equal(await jobs.step(), false); assert.equal(storage.data[S.KEYS.job].count, 100);
  await jobs.resume(); await jobs.run(); assert.equal(storage.data[S.KEYS.job].status, "complete");
});
test("a failed checkpoint cannot advance the offset and skip avatars on resume", async () => {
  const storage = memoryStorage();
  const jobs = create(storage, async (p) => route(p));
  storage.setHook((values) => { if (values[S.KEYS.staging]?.avatars.length === 100) throw Error("QUOTA_BYTES"); });
  await jobs.start(); await jobs.run();
  assert.equal(storage.data[S.KEYS.job].status, "error");
  assert.equal(storage.data[S.KEYS.job].offset, 0);
  assert.equal(storage.data[S.KEYS.staging].avatars.length, 0);
  storage.setHook(null);
  await jobs.resume(); await jobs.run();
  assert.equal(storage.data[S.KEYS.cache].avatars.length, 101);
});
test("malformed API arrays never overwrite the last successful cache", async () => {
  for (const bad of [{ error: "wrong shape" }, [null]]) {
    const storage = memoryStorage({ [S.KEYS.cache]: { avatars: [{ id: "original" }] } });
    const jobs = create(storage, async (path) => path === "/auth/user" ? { id: userId } : bad);
    await jobs.start(); await jobs.run();
    assert.equal(storage.data[S.KEYS.job].status, "error");
    assert.equal(storage.data[S.KEYS.cache].avatars[0].id, "original");
  }
});
test("rate-limited jobs wait durably and do not fetch again before the deadline", async () => {
  const storage = memoryStorage(); let clock = 1000, limited = true, calls = 0;
  const request = async (path) => {
    if (path === "/auth/user") return { id: userId, currentAvatar: "" };
    calls++;
    if (limited) throw Object.assign(Error("429"), { retryable: true, retryAt: 91000 });
    return [];
  };
  const jobs = create(storage, request, { now: () => clock }); await jobs.start(); await jobs.run();
  assert.equal(storage.data[S.KEYS.job].status, "waiting"); await jobs.run(); assert.equal(calls, 1);
  limited = false; clock = 91000; await create(storage, request, { now: () => clock }).run();
  assert.equal(storage.data[S.KEYS.job].status, "complete");
});
test("account changes during pagination cannot publish a mixed cache", async () => {
  const storage = memoryStorage(); let users = 0;
  const jobs = create(storage, async (path) => {
    if (path === "/auth/user") return { id: users++ ? userId.replace(/1$/, "2") : userId };
    return [];
  });
  await jobs.start(); await jobs.run();
  assert.equal(storage.data[S.KEYS.job].status, "error"); assert.equal(storage.data[S.KEYS.cache], undefined);
});
test("a repeated full page stops rather than looping forever", async () => {
  const storage = memoryStorage();
  const jobs = create(storage, async (path) => path === "/auth/user" ? { id: userId } : Array.from({ length: 100 }, (_, n) => avatar(n + 1)));
  await jobs.start(); await jobs.run();
  assert.equal(storage.data[S.KEYS.job].status, "error"); assert.match(storage.data[S.KEYS.job].error, /pagination/);
});
