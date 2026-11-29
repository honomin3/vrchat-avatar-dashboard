const test = require("node:test");
const assert = require("node:assert/strict");
const S = require("../../shared.js");
const { createBackground } = require("../background-harness.cjs");
const { avatar, avatarId } = require("../helpers.cjs");
const original = { [S.KEYS.cache]: { avatars: [S.fromApiAvatar(avatar(1))] },
  [S.KEYS.notes]: { [avatarId(1)]: { note: "before", tags: ["main"] } } };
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
test("local deletion removes private data and preserves the API cooldown", async () => {
  const rate = { blockedUntil: 123456789, nextAt: 123456789 };
  const bg = await createBackground({ initial: { ...original, [S.KEYS.rate]: rate } });
  assert.equal((await bg.dispatch({ type: "CLEAR_DATA" })).ok, true);
  assert.deepEqual(bg.storage.data, { [S.KEYS.rate]: rate });
});
