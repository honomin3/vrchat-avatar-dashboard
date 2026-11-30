const test = require("node:test");
const assert = require("node:assert/strict");
const S = require("../../shared.js");
const { createAvatarActions, CHANGE_INTERVAL } = require("../../avatar-action.js");
const { memoryStorage, avatar, avatarId, userId } = require("../helpers.cjs");

const fixture = () => {
  const storage = memoryStorage({ [S.KEYS.cache]: { ownerId: userId, avatars: [S.fromApiAvatar(avatar(1))], currentAvatarId: avatarId(2) } });
  const calls = []; let clock = 100000, current = avatarId(2);
  const controls = { owner: userId, user: userId, failWrite: false, failReadback: false, secondUser: null };
  let userReads = 0;
  const client = { request: async (path, options = {}) => {
    const method = options.method || "GET";
    calls.push({ path, method });
    if (method === "PUT") {
      if (controls.failWrite) throw Error("write result unknown");
      current = avatarId(1); return null;
    }
    if (path === "/auth/user") return { id: userReads++ && controls.secondUser ? controls.secondUser : controls.user, currentAvatar: current };
    if (path === `/avatars/${avatarId(1)}`) return { ...avatar(1), authorId: controls.owner };
    throw Error("Unexpected request");
  } };
  const config = { storage, client, now: () => clock, refreshCurrent: async () => {
    if (controls.failReadback) throw Error("readback unavailable");
    const cache = { ...storage.data[S.KEYS.cache], currentAvatarId: current };
    await storage.set({ [S.KEYS.cache]: cache }); return cache;
  } };
  return { storage, calls, controls, config, actions: createAvatarActions(config),
    advance: () => { clock += CHANGE_INTERVAL + 1; }, setCurrent: (id) => { current = id; },
    writes: () => calls.filter((c) => c.method === "PUT") };
};

test("avatar selection checks live ownership and current account, writes once and verifies the result", async () => {
  const f = fixture();
  const result = await f.actions.change(avatarId(1));
  assert.equal(result.changed, true); assert.equal(result.verified, true);
  assert.equal(result.cache.currentAvatarId, avatarId(1));
  assert.deepEqual(f.calls.map((c) => `${c.method} ${c.path}`), ["GET /auth/user", `GET /avatars/${avatarId(1)}`, "GET /auth/user", `PUT /avatars/${avatarId(1)}/select`]);
  assert.equal(f.storage.data[S.KEYS.avatarChange].nextAt, 100000 + CHANGE_INTERVAL);
});

test("invalid IDs and avatars outside the uploaded list do not reach the network", async () => {
  const f = fixture();
  for (const id of ["bad", avatarId(99), null]) await assert.rejects(f.actions.change(id));
  assert.equal(f.calls.length, 0);
});

test("an imported cache cannot authorize selection of somebody else's avatar", async () => {
  const f = fixture(); f.controls.owner = userId.replace(/1$/, "9");
  await assert.rejects(f.actions.change(avatarId(1)), /own uploaded avatars/);
  assert.equal(f.writes().length, 0);
});

test("account mismatch before validation and account changes before the write both stop selection", async () => {
  for (const field of ["user", "secondUser"]) {
    const f = fixture(); f.controls[field] = userId.replace(/1$/, "9");
    await assert.rejects(f.actions.change(avatarId(1)), /Account/);
    assert.equal(f.writes().length, 0);
  }
});

test("an already selected avatar is read back without sending another PUT", async () => {
  const f = fixture(); f.setCurrent(avatarId(1));
  const result = await f.actions.change(avatarId(1));
  assert.equal(result.changed, false); assert.equal(result.verified, true); assert.equal(f.writes().length, 0);
});

test("overlapping avatar changes are rejected instead of being queued", async () => {
  const f = fixture(); const first = f.actions.change(avatarId(1));
  await assert.rejects(f.actions.change(avatarId(1)), /already in progress/);
  await first; assert.equal(f.writes().length, 1);
});

test("a failed write is never retried and its cooldown survives recreation of the action handler", async () => {
  const f = fixture(); f.controls.failWrite = true;
  await assert.rejects(f.actions.change(avatarId(1)), /unknown/);
  const restarted = createAvatarActions(f.config);
  await assert.rejects(restarted.change(avatarId(1)), /Please wait/);
  assert.equal(f.writes().length, 1);
  assert.equal(restarted.isChanging(), false);
});

test("successful selection with an unavailable readback stays unverified without repeating the write", async () => {
  const f = fixture(); f.controls.failReadback = true;
  const result = await f.actions.change(avatarId(1));
  assert.equal(result.changed, true); assert.equal(result.verified, false);
  assert.equal(result.cache.currentAvatarId, avatarId(2)); assert.equal(f.writes().length, 1);
});

test("failure to persist a cooldown prevents the write", async () => {
  const f = fixture(); f.storage.setHook((values) => { if (values[S.KEYS.avatarChange]) throw Error("storage unavailable"); });
  await assert.rejects(f.actions.change(avatarId(1)), /storage unavailable/);
  assert.equal(f.writes().length, 0);
});
