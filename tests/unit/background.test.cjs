const test = require("node:test");
const assert = require("node:assert/strict");
const S = require("../../shared.js");
const { createBackground } = require("../background-harness.cjs");
const { avatar, avatarId, userId } = require("../helpers.cjs");
const original = { [S.KEYS.cache]: { avatars: [S.fromApiAvatar(avatar(1))] },
  [S.KEYS.notes]: { [avatarId(1)]: { note: "before", tags: ["main"] } } };
test("avatar switching validates ownership and updates cached state through the background handler", async () => {
  const calls = []; let current = "";
  const bg = await createBackground({ initial: { ...original, [S.KEYS.cache]: { ...original[S.KEYS.cache], ownerId: userId } }, fetchImpl: async (url, options) => {
    calls.push({ url, method: options.method });
    if (options.method === "PUT") { current = avatarId(1); return { ok: true, status: 204, headers: { get: () => null } }; }
    const value = url.endsWith("/auth/user") ? { id: userId, currentAvatar: current } : { ...avatar(1), authorId: userId };
    return { ok: true, status: 200, headers: { get: () => null }, json: async () => value };
  } });
  const result = await bg.dispatch({ type: "WEAR_AVATAR", id: avatarId(1) });
  assert.equal(result.ok, true); assert.equal(result.value.verified, true);
  assert.equal(calls.filter((c) => c.method === "PUT").length, 1);
  assert.equal(bg.storage.data[S.KEYS.cache].currentAvatarId, avatarId(1));
});
test("invalid restore never reaches persistent storage", async () => {
  const bg = await createBackground({ initial: original });
  const before = structuredClone(bg.storage.data);
  const result = await bg.dispatch({ type: "RESTORE_BACKUP", payload: { version: 2, cache: { avatars: [null] } } });
  assert.equal(result.ok, false); assert.deepEqual(bg.storage.data, before);
});
test("restore creates a pre-restore snapshot and rollback restores notes", async () => {
  const bg = await createBackground({ initial: original });
  const result = await bg.dispatch({ type: "RESTORE_BACKUP", payload: { version: 2, notes: { [avatarId(1)]: { note: "after", tags: [] } } } });
  assert.equal(result.ok, true); assert.equal(bg.storage.data[S.KEYS.notes][avatarId(1)].note, "after");
  assert.equal(bg.storage.data[S.KEYS.previous].notes[avatarId(1)].note, "before");
  assert.equal((await bg.dispatch({ type: "ROLLBACK_RESTORE" })).ok, true);
  assert.equal(bg.storage.data[S.KEYS.notes][avatarId(1)].note, "before");
});
test("insufficient space for a recovery snapshot aborts restoration", async () => {
  const bg = await createBackground({ initial: original });
  bg.storage.setHook((values) => { if (values[S.KEYS.previous]) throw Error("QUOTA_BYTES"); });
  const result = await bg.dispatch({ type: "RESTORE_BACKUP", payload: { version: 2, notes: {} } });
  assert.equal(result.ok, false); assert.equal(bg.storage.data[S.KEYS.notes][avatarId(1)].note, "before");
});
test("untrusted runtime senders cannot change local data", async () => {
  const bg = await createBackground({ initial: original }); let responded = false;
  assert.equal(bg.listener({ type: "CLEAR_DATA" }, { id: "other", url: "https://vrchat.com" }, () => { responded = true; }), false);
  assert.equal(responded, false); assert.equal(bg.storage.data[S.KEYS.notes][avatarId(1)].note, "before");
});
test("local deletion removes private data and preserves API and avatar-change cooldowns", async () => {
  const rate = { blockedUntil: 123456789, nextAt: 123456789 };
  const avatarChange = { nextAt: 123456789 };
  const bg = await createBackground({ initial: { ...original, [S.KEYS.rate]: rate, [S.KEYS.avatarChange]: avatarChange } });
  assert.equal((await bg.dispatch({ type: "CLEAR_DATA" })).ok, true);
  assert.deepEqual(bg.storage.data, { [S.KEYS.rate]: rate, [S.KEYS.avatarChange]: avatarChange });
});
