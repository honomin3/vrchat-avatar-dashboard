(function (root) {
  "use strict";
  const S = root.VrcDashboard || require("./shared.js");

  const fileReference = (assetUrl) => {
    if (typeof assetUrl !== "string" || !assetUrl) return null;
    try {
      const url = new URL(assetUrl);
      if (!S.API_ORIGINS.includes(url.origin) || url.username || url.password) return null;
      const match = /^\/api\/1\/file\/([^/]+)\/([1-9]\d*)(?:\/file)?\/?$/.exec(url.pathname);
      if (!match || !S.FILE_ID.test(match[1])) return null;
      const version = Number(match[2]);
      return Number.isSafeInteger(version) ? { id: match[1], version } : null;
    } catch {
      return null;
    }
  };

  const platformPackages = (packages) => {
    const selected = new Map();
    for (const pkg of Array.isArray(packages) ? packages : []) {
      if (typeof pkg?.platform !== "string") continue;
      const platform = pkg.platform.toLowerCase();
      if (!Object.hasOwn(S.PLATFORM_NAMES, platform)) continue;
      const variant = String(pkg.variant ?? "").toLowerCase();
      if (variant && variant !== "standard") continue;
      const older = selected.get(platform);
      if (older) {
        const unityOrder = S.compareUnityVersions(pkg.unityVersion || "", older.unityVersion || "");
        if (unityOrder < 0) continue;
        if (unityOrder === 0) {
          const dateOrder = (Date.parse(pkg.created_at) || 0) - (Date.parse(older.created_at) || 0);
          if (dateOrder < 0 || (dateOrder === 0 && (pkg.assetVersion || 0) < (older.assetVersion || 0))) continue;
        }
      }
      selected.set(platform, pkg);
    }
    return Object.entries(S.PLATFORM_NAMES).filter(([key]) => selected.has(key))
      .map(([key, platform]) => ({ platform, reference: fileReference(selected.get(key).assetUrl) }));
  };

  const downloadBytes = (file, reference, ownerId) => {
    if (file?.id !== reference.id || file.ownerId !== ownerId || !Array.isArray(file.versions)) return null;
    const version = file.versions.find((item) => item?.version === reference.version);
    if (!version || version.deleted || version.status !== "complete" || version.file?.status !== "complete") return null;
    const bytes = version.file.sizeInBytes;
    return Number.isSafeInteger(bytes) && bytes > 0 ? bytes : null;
  };

  const createAvatarSizeLookup = ({ storage, client }) => {
    let pending = null, generation = 0;
    let cacheWrite = Promise.resolve();
    const listChanged = () => new Error("アバター一覧が変わりました。詳細を開き直してください。 / Avatar list changed. Reopen the details.");
    const perform = async (id, startedGeneration) => {
      S.check(typeof id === "string" && S.AVATAR_ID.test(id), "avatar ID");
      const stored = await storage.get([S.KEYS.cache, S.KEYS.downloadSizes]);
      const cache = stored[S.KEYS.cache];
      if (!cache?.ownerId || !cache.fetchedAt || !cache.avatars?.some((avatar) => avatar.id === id)) {
        throw new Error("「最新を取得」してから容量を確認してください。 / Fetch the latest avatar list before checking sizes.");
      }
      const { ownerId, fetchedAt } = cache;
      const existing = S.cachedDownloadSizes(stored[S.KEYS.downloadSizes]?.[id], ownerId, fetchedAt);
      if (existing) return existing;

      const user = await client.request("/auth/user");
      if (user.id !== ownerId) throw new Error("アカウントが変わりました。最新を取得してください。 / Account changed; fetch latest first.");
      let avatar;
      try {
        avatar = await client.request(`/avatars/${id}`);
        if (avatar?.id !== id || avatar.authorId !== ownerId) {
          throw new Error("自分がアップロードしたアバターの容量を確認できます。 / Size checks are available for avatars you uploaded.");
        }
      } catch (error) {
        if (error.status !== 403 && error.status !== 404) throw error;
      }

      const sizes = [], files = new Map();
      for (const { platform, reference } of platformPackages(avatar?.unityPackages)) {
        if (startedGeneration !== generation) throw listChanged();
        let bytes = null;
        if (reference) {
          if (!files.has(reference.id)) {
            try {
              files.set(reference.id, await client.request(`/file/${reference.id}`));
            } catch (error) {
              if (error.status !== 403 && error.status !== 404) throw error;
              files.set(reference.id, null);
            }
          }
          bytes = downloadBytes(files.get(reference.id), reference, ownerId);
        }
        sizes.push({ platform, bytes });
      }

      const latest = await storage.get([S.KEYS.cache, S.KEYS.downloadSizes]);
      const current = latest[S.KEYS.cache];
      if (startedGeneration !== generation || current?.ownerId !== ownerId || current.fetchedAt !== fetchedAt ||
          !current.avatars?.some((item) => item.id === id)) throw listChanged();
      const result = { ownerId, fetchedAt, sizes };
      const entries = Object.entries(latest[S.KEYS.downloadSizes] || {}).filter(([key, value]) =>
        key !== id && S.cachedDownloadSizes(value, ownerId, fetchedAt));
      entries.push([id, result]);
      // The displayed lookup result remains usable if local storage is full.
      cacheWrite = storage.set({ [S.KEYS.downloadSizes]: Object.fromEntries(entries) }).catch(() => {});
      await cacheWrite;
      return result;
    };

    const lookup = (id) => {
      if (pending) {
        return pending.id === id ? pending.task : Promise.reject(
          new Error("別のアバターの容量を確認中です。 / Another size check is in progress."));
      }
      const task = perform(id, generation).finally(() => { pending = null; });
      pending = { id, task };
      return task;
    };
    const invalidate = () => {
      generation++;
      return cacheWrite;
    };
    return { lookup, invalidate };
  };
  root.VrcAvatarSizes = { createAvatarSizeLookup };
  if (typeof module !== "undefined" && module.exports) module.exports = root.VrcAvatarSizes;
})(globalThis);
