"use strict";
importScripts("shared.js", "api.js", "session-transport.js", "fetch-job.js", "avatar-action.js", "avatar-size.js");

const S = VrcDashboard;
const storage = chrome.storage.local;
const ALARM = "vrcAvatarFetchResume";
let rulesReady;
const prepareHeaders = () => {
  if (!rulesReady) rulesReady = chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: [1, 2], addRules: [S.buildUserAgentRule(chrome.runtime.id, chrome.runtime.getManifest().version),
      S.buildWebsiteUserAgentRule(chrome.runtime.id, chrome.runtime.getManifest().version)]
  }).catch((error) => { rulesReady = null; throw error; });
  return rulesReady;
};
const sessionFetch = VrcSessionTransport.createFetch({ storage, tabs: chrome.tabs, scripting: chrome.scripting, extensionId: chrome.runtime.id });
const client = VrcApi.createClient({ storage, prepare: prepareHeaders, fetchImpl: sessionFetch });
const jobs = VrcFetchJobs.createFetchJobs({ storage, client,
  schedule: async (when) => {
    const target = when || Date.now() + 30000;
    const alarm = await chrome.alarms.get(ALARM);
    if (!alarm || Math.abs(alarm.scheduledTime - target) > 1000) await chrome.alarms.create(ALARM, { when: target });
  }, clearSchedule: () => chrome.alarms.clear(ALARM)
});
const report = (error) => console.error("VRChat Avatar Dashboard:", error.message);
const runJob = () => jobs.run().catch(report);
const updateBadge = async (cache) => {
  const count = Array.isArray(cache?.avatars) ? cache.avatars.length : 0;
  await chrome.action.setBadgeBackgroundColor({ color: "#1a73e8" });
  await chrome.action.setBadgeText({ text: count ? String(count) : "" });
};
const initialize = async () => {
  await prepareHeaders();
  await storage.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });
  const stored = await storage.get(S.KEYS.cache);
  await updateBadge(stored[S.KEYS.cache]);
  await runJob();
};
const currentAvatar = async () => {
  const user = await client.request("/auth/user");
  const old = (await storage.get(S.KEYS.cache))[S.KEYS.cache];
  if (old?.ownerId && old.ownerId !== user.id) throw new Error("アカウントが変わりました。「最新を取得」を実行してください / Account changed; fetch latest first");
  const id = user.currentAvatar || "";
  S.check(!id || S.AVATAR_ID.test(id), "current avatar ID");
  let info = null;
  if (id) {
    let avatar = old?.avatars?.find((a) => a.id === id);
    if (!avatar) avatar = S.fromApiAvatar(await client.request(`/avatars/${id}`));
    info = { id, name: avatar.name || id, description: avatar.description || "", releaseStatus: avatar.releaseStatus || "",
      thumbnailUrl: avatar.thumbnailUrl || avatar.imageUrl || "" };
  }
  // Re-read after network awaits to avoid replacing a newly completed full fetch with an old cache.
  const latest = (await storage.get(S.KEYS.cache))[S.KEYS.cache];
  if (latest?.ownerId && latest.ownerId !== user.id) throw new Error("Account changed during sync");
  const cache = { ...(latest || { avatars: [], fetchedAt: "" }), ownerId: user.id, currentAvatarId: id, currentAvatarInfo: info };
  await storage.set({ [S.KEYS.cache]: cache });
  return cache;
};
const avatarActions = VrcAvatarActions.createAvatarActions({ storage, client, refreshCurrent: currentAvatar });
const avatarSizes = VrcAvatarSizes.createAvatarSizeLookup({ storage, client });
let restoreQueue = Promise.resolve();
const restoreBackup = (payload, rollback = false) => {
  const task = restoreQueue.catch(() => {}).then(async () => {
    if (avatarActions.isChanging()) throw new Error("着替えが完了してから復元してください。 / Wait for the avatar change before restoring.");
    const toSave = S.validateBackup(payload);
    await jobs.pause();
    const previous = await storage.get(S.DATA_KEYS);
    if (!rollback) await storage.set({ [S.KEYS.previous]: S.createBackup(previous) });
    if (Object.hasOwn(toSave, S.KEYS.cache)) await avatarSizes.invalidate();
    try { await storage.set(toSave); }
    catch (error) {
      await storage.set(Object.fromEntries(S.DATA_KEYS.map((key) => [key, previous[key] ?? null])));
      throw error;
    }
    return { restoredKeys: Object.keys(toSave).length };
  });
  restoreQueue = task;
  return task;
};
const handleMessage = async (message) => {
  switch (message.type) {
    case "START_FETCH": { const job = await jobs.start(); void runJob(); return job; }
    case "PAUSE_FETCH": return jobs.pause();
    case "RESUME_FETCH": { const job = await jobs.resume(); void runJob(); return job; }
    case "SYNC_CURRENT": return currentAvatar();
    case "WEAR_AVATAR": return avatarActions.change(message.id);
    case "CHECK_AVATAR_SIZE": return avatarSizes.lookup(message.id);
    case "RESTORE_BACKUP": return restoreBackup(message.payload);
    case "ROLLBACK_RESTORE": {
      const stored = await storage.get(S.KEYS.previous);
      if (!stored[S.KEYS.previous]) throw new Error("復元前データがありません / No restore snapshot");
      return restoreBackup(stored[S.KEYS.previous], true);
    }
    case "CLEAR_DATA": {
      if (avatarActions.isChanging()) throw new Error("着替えが完了してから削除してください。 / Wait for the avatar change before deleting local data.");
      await jobs.pause();
      const cooldowns = await storage.get([S.KEYS.rate, S.KEYS.avatarChange]);
      await avatarSizes.invalidate();
      await storage.clear();
      // Keep server cooldowns even when the user deletes their local data.
      if (Object.keys(cooldowns).length) await storage.set(cooldowns);
      return true;
    }
    default: throw new Error("Unsupported background message");
  }
};
chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id !== chrome.runtime.id || !sender.url?.startsWith(chrome.runtime.getURL(""))) return false;
  handleMessage(message).then((value) => respond({ ok: true, value }), (error) => respond({ ok: false, error: error.message }));
  return true;
});
chrome.runtime.onInstalled.addListener(() => { void initialize().catch(report); });
chrome.runtime.onStartup.addListener(() => { void initialize().catch(report); });
chrome.alarms.onAlarm.addListener((alarm) => { if (alarm.name === ALARM) void runJob(); });
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "local" && changes[S.KEYS.cache]) void updateBadge(changes[S.KEYS.cache].newValue).catch(report);
});
// A worker may be restarted without onStartup. Restore the pending checkpoint and alarm then too.
void initialize().catch(report);
