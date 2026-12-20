/* Shared, dependency-free helpers. Also usable from Node's built-in test runner. */
(function (root) {
  "use strict";
  // Reuse the website's existing session. Its host-only cookies are not shared with api.vrchat.cloud.
  const API_BASE = "https://vrchat.com/api/1";
  const API_ORIGINS = Object.freeze(["https://vrchat.com", "https://api.vrchat.cloud"]);
  const KEYS = Object.freeze({
    cache: "vrcAvatarCache", keywords: "vrcAvatarKeywords", state: "vrcAvatarDashboardState",
    notes: "vrcAvatarNotes", rules: "vrcAvatarAutoTagRules", job: "vrcAvatarFetchJob",
    staging: "vrcAvatarFetchStaging", rate: "vrcAvatarApiRate", previous: "vrcAvatarBeforeRestore",
    avatarChange: "vrcAvatarChangeCooldown", downloadSizes: "vrcAvatarDownloadSizes"
  });
  const DATA_KEYS = [KEYS.cache, KEYS.keywords, KEYS.state, KEYS.notes, KEYS.rules];
  const AVATAR_ID = /^avtr_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const FILE_ID = /^file_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const PLATFORM_NAMES = Object.freeze({ standalonewindows: "PC", android: "Android", ios: "iOS" });
  const BYTES_PER_MIB = 1024 * 1024;
  const MAX_BACKUP_BYTES = 10 * BYTES_PER_MIB;
  const clone = (value) => JSON.parse(JSON.stringify(value));
  const record = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
  const check = (condition, label) => { if (!condition) throw new Error(`Invalid data: ${label}`); };
  const text = (value, label, max = 100000) => {
    check(typeof value === "string" && value.length <= max, label);
    return value;
  };
  const list = (value, label, max = 20000) => {
    check(Array.isArray(value) && value.length <= max, label);
    return value;
  };
  const safeKeys = (value) => {
    if (value && typeof value === "object") {
      for (const [key, child] of Object.entries(value)) {
        check(!["__proto__", "constructor", "prototype"].includes(key), "reserved property");
        safeKeys(child);
      }
    }
  };
  const imageUrl = (value) => {
    if (!value) return "";
    text(value, "image URL", 4096);
    const url = new URL(value);
    check(url.protocol === "https:" && !url.username && !url.password, "HTTPS image URL");
    return url.href;
  };
  const date = (value, label) => {
    text(value, label, 64);
    check(value === "" || Number.isFinite(Date.parse(value)), label);
    return value;
  };
  const compareUnityVersions = (left, right) => {
    const parts = (v) => String(v).match(/^(\d+)\.(\d+)\.(\d+)([abfp])(\d+)$/);
    const a = parts(left), b = parts(right);
    if (!a || !b) return String(left).localeCompare(String(right), "en", { numeric: true });
    const rank = { a: 0, b: 1, f: 2, p: 3 };
    const x = [Number(a[1]), Number(a[2]), Number(a[3]), rank[a[4]], Number(a[5])];
    const y = [Number(b[1]), Number(b[2]), Number(b[3]), rank[b[4]], Number(b[5])];
    for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i];
    return 0;
  };
  const extractPlatformSummary = (packages) => {
    const platforms = new Set();
    let unityVersion = "";
    for (const pkg of Array.isArray(packages) ? packages : []) {
      if (!record(pkg)) continue;
      const platform = String(pkg.platform || "");
      if (platform) {
        const key = platform.toLowerCase();
        platforms.add(Object.hasOwn(PLATFORM_NAMES, key) ? PLATFORM_NAMES[key] : platform);
      }
      if (typeof pkg.unityVersion === "string" && compareUnityVersions(pkg.unityVersion, unityVersion) > 0) {
        unityVersion = pkg.unityVersion;
      }
    }
    return { platforms: [...platforms].join(" / "), unityVersion };
  };
  const normalizeAvatar = (raw) => {
    check(record(raw) && AVATAR_ID.test(raw.id), "avatar ID");
    const result = { id: raw.id };
    for (const key of ["name", "description", "platforms", "unityVersion"]) {
      result[key] = text(raw[key] ?? "", `avatar.${key}`);
    }
    result.releaseStatus = text(raw.releaseStatus ?? "private", "releaseStatus", 64);
    for (const key of ["created_at", "updated_at"]) result[key] = date(raw[key] ?? "", key);
    for (const key of ["thumbnailUrl", "imageUrl"]) result[key] = imageUrl(raw[key] ?? "");
    return result;
  };
  const fromApiAvatar = (raw) => normalizeAvatar({
    ...raw, ...extractPlatformSummary(raw && raw.unityPackages),
    thumbnailUrl: raw && (raw.thumbnailImageUrl || raw.imageUrl || ""),
    imageUrl: raw && (raw.imageUrl || raw.thumbnailImageUrl || "")
  });
  const cachedDownloadSizes = (entry, ownerId, fetchedAt) =>
    ownerId && fetchedAt && entry?.ownerId === ownerId && entry.fetchedAt === fetchedAt && Array.isArray(entry.sizes)
      ? entry : null;
  const isSizeBound = (value) => Number.isFinite(value) && value >= 0;
  const matchesDownloadSize = (sizes, platform, minMiB, maxMiB) => (sizes || []).some((size) => {
    if (!Number.isSafeInteger(size?.bytes) || size.bytes <= 0) return false;
    if (platform !== "all" && size.platform !== platform) return false;
    const mib = size.bytes / BYTES_PER_MIB;
    return (minMiB === null || mib >= minMiB) && (maxMiB === null || mib <= maxMiB);
  });
  const validateCache = (raw) => {
    check(record(raw), "cache");
    const avatars = list(raw.avatars, "avatars").map(normalizeAvatar);
    check(new Set(avatars.map((a) => a.id)).size === avatars.length, "duplicate avatar IDs");
    const cache = { avatars, fetchedAt: date(raw.fetchedAt ?? "", "fetchedAt"), favoriteMap: {}, favoriteGroups: {},
      currentAvatarId: raw.currentAvatarId ?? "", currentAvatarInfo: null };
    check(cache.currentAvatarId === "" || AVATAR_ID.test(cache.currentAvatarId), "currentAvatarId");
    if (raw.ownerId !== undefined) {
      check(typeof raw.ownerId === "string" && /^usr_[0-9a-f-]{36}$/i.test(raw.ownerId), "ownerId");
      cache.ownerId = raw.ownerId;
    }
    for (const [id, tags] of Object.entries(raw.favoriteMap ?? {})) {
      check(AVATAR_ID.test(id), "favorite ID");
      cache.favoriteMap[id] = list(tags, "favorite tags", 100).map((tag) => text(tag, "favorite tag", 512));
    }
    check(record(raw.favoriteMap ?? {}) && record(raw.favoriteGroups ?? {}), "favorites");
    for (const [key, label] of Object.entries(raw.favoriteGroups ?? {})) {
      text(key, "favorite group", 512);
      cache.favoriteGroups[key] = text(label, "favorite group label", 512);
    }
    if (raw.currentAvatarInfo != null) {
      const info = raw.currentAvatarInfo;
      check(record(info) && info.id === cache.currentAvatarId, "current avatar info");
      cache.currentAvatarInfo = { id: info.id, name: text(info.name ?? "", "current name"),
        description: text(info.description ?? "", "current description"),
        releaseStatus: text(info.releaseStatus ?? "", "current status", 64), thumbnailUrl: imageUrl(info.thumbnailUrl ?? "") };
    }
    return cache;
  };
  const validateBackup = (payload) => {
    check(record(payload), "backup object");
    // Reject pollution keys before copying anything into application state.
    safeKeys(payload);
    check([1, 2, 3].includes(payload.version), "supported backup version (1, 2, 3)");
    if (payload.version === 3) check(payload.application === "vrchat-avatar-dashboard", "application");
    const result = {};
    if (Object.hasOwn(payload, "cache")) result[KEYS.cache] = payload.cache === null ? null : validateCache(payload.cache);
    if (Object.hasOwn(payload, "keywords")) {
      result[KEYS.keywords] = list(payload.keywords, "keywords", 1000).map((entry) => {
        if (typeof entry === "string") return text(entry, "keyword", 1000);
        check(record(entry), "keyword group");
        return { label: text(entry.label, "keyword label", 1000), terms: list(entry.terms, "keyword terms", 1000).map((s) => text(s, "term", 1000)) };
      });
    }
    if (Object.hasOwn(payload, "notes")) {
      check(record(payload.notes) && Object.keys(payload.notes).length <= 20000, "notes");
      const notes = {};
      for (const [id, entry] of Object.entries(payload.notes)) {
        check(AVATAR_ID.test(id) && record(entry), "note avatar ID");
        notes[id] = { note: text(entry.note ?? "", "note"), tags: list(entry.tags ?? [], "tags", 1000).map((s) => text(s, "tag", 1000)) };
      }
      result[KEYS.notes] = notes;
    }
    if (Object.hasOwn(payload, "state")) {
      check(payload.state === null || record(payload.state), "dashboard state");
      const state = {};
      for (const [key, value] of Object.entries(payload.state ?? {})) {
        if (["keywordFilters"].includes(key)) state[key] = list(value, key, 1000).map((s) => text(s, key, 1000));
        else if (["keywordPanelCollapsed", "trendPanelCollapsed", "trendUseFiltered"].includes(key)) {
          check(typeof value === "boolean", key); state[key] = value;
        } else if (key === "sizeMinMiB" || key === "sizeMaxMiB") {
          check(value === null || isSizeBound(value), key);
          state[key] = value;
        } else if (["theme", "lang", "search", "status", "platform", "unity", "year", "stale", "favorite", "tag", "sort", "keywordMatchMode", "keywordFilter", "trendGranularity", "trendMetric", "viewMode"].includes(key)) {
          state[key] = text(value, key, 10000);
        }
      }
      check(state.sizeMinMiB == null || state.sizeMaxMiB == null || state.sizeMinMiB <= state.sizeMaxMiB, "download size range");
      result[KEYS.state] = payload.state === null ? null : state;
    }
    if (Object.hasOwn(payload, "autoTagRules")) {
      const config = payload.autoTagRules;
      check(record(config) || Array.isArray(config), "auto tag rules");
      const rules = list(Array.isArray(config) ? config : config.rules, "rules", 1000).map((rule) => {
        check(record(rule) && typeof rule.enabled === "boolean", "rule");
        return { id: text(rule.id, "rule ID", 512), enabled: rule.enabled,
          keywords: list(rule.keywords, "rule keywords", 1000).map((s) => text(s, "rule keyword", 1000)),
          tags: list(rule.tags, "rule tags", 1000).map((s) => text(s, "rule tag", 1000)) };
      });
      check(Array.isArray(config) || typeof config.autoRunOnRefresh === "boolean", "autoRunOnRefresh");
      result[KEYS.rules] = { rules, autoRunOnRefresh: Array.isArray(config) ? true : config.autoRunOnRefresh };
    }
    check(Object.keys(result).length > 0, "restorable content");
    return result;
  };
  const createBackup = (stored) => ({
    application: "vrchat-avatar-dashboard", version: 3, exportedAt: new Date().toISOString(),
    cache: stored[KEYS.cache] ?? null, keywords: stored[KEYS.keywords] ?? [], state: stored[KEYS.state] ?? null,
    notes: stored[KEYS.notes] ?? {}, autoTagRules: stored[KEYS.rules] ?? { rules: [], autoRunOnRefresh: true }
  });
  // CSV is intended for spreadsheet viewing: neutralize formula prefixes inside quoted cells.
  const escapeCsv = (value) => {
    let s = String(value ?? "");
    if (/^[\s\uFEFF]*[=+\-@＝＋－＠]/u.test(s) || /^[\t\r\n]/.test(s)) s = "\t" + s;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const createStorageWriter = ({ set, onError = () => {}, onSuccess = () => {} }) => {
    const pending = new Map();
    let queue = Promise.resolve();
    const commit = () => {
      const task = queue.catch(() => {}).then(async () => {
        if (!pending.size) return;
        const entries = [...pending];
        try { await set(Object.fromEntries(entries)); }
        catch (cause) {
          const error = new Error(cause.message || "Storage write failed", { cause });
          error.name = "StorageWriteError";
          onError(error);
          throw error;
        }
        for (const [key, value] of entries) if (pending.get(key) === value) pending.delete(key);
        onSuccess(pending.size);
      });
      queue = task;
      return task;
    };
    return { pending, save: (key, value) => { pending.set(key, clone(value)); return commit(); }, retry: commit,
      drain: () => queue, snapshot: () => clone(Object.fromEntries(pending)) };
  };
  const buildUserAgentRule = (extensionId, version) => ({
    id: 1, priority: 1,
    action: { type: "modifyHeaders", requestHeaders: [{ header: "user-agent", operation: "set",
      value: `VRChatAvatarDashboard/${version} https://github.com/honomin3` }] },
    condition: { regexFilter: "^https://(vrchat\\.com|api\\.vrchat\\.cloud)/api/1/", initiatorDomains: [extensionId], resourceTypes: ["xmlhttprequest"] }
  });
  const buildWebsiteUserAgentRule = (extensionId, version) => ({
    id: 2, priority: 1,
    action: { type: "modifyHeaders", requestHeaders: [{ header: "user-agent", operation: "append",
      value: `VRChatAvatarDashboard/${version} https://github.com/honomin3` }] },
    condition: { regexFilter: `^https://(vrchat\\.com|api\\.vrchat\\.cloud)/api/1/.*[?&]vrc_dashboard_client=${extensionId}(&|$)`,
      initiatorDomains: ["vrchat.com"], resourceTypes: ["xmlhttprequest"] }
  });
  const rpc = async (type, data = {}) => {
    const response = await chrome.runtime.sendMessage({ type, ...data });
    if (!response || !response.ok) throw new Error(response?.error || "Background request failed");
    return response.value;
  };
  const api = Object.freeze({ API_BASE, API_ORIGINS, KEYS, DATA_KEYS, AVATAR_ID, FILE_ID, PLATFORM_NAMES,
    BYTES_PER_MIB, MAX_BACKUP_BYTES, clone, record, check, isSizeBound, matchesDownloadSize,
    compareUnityVersions, extractPlatformSummary, normalizeAvatar, fromApiAvatar, validateCache, cachedDownloadSizes,
    validateBackup, createBackup, escapeCsv, createStorageWriter, buildUserAgentRule, buildWebsiteUserAgentRule, rpc });
  root.VrcDashboard = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);
