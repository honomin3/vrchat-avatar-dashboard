(function (root) {
  "use strict";
  const S = root.VrcDashboard || require("./shared.js");
  const CHANGE_INTERVAL = 20000;
  const createAvatarActions = ({ storage, client, refreshCurrent, now = Date.now }) => {
    let pending = null;
    const cachedAvatar = (cache, id, ownerId) => Boolean(cache?.ownerId === ownerId &&
      Array.isArray(cache.avatars) && cache.avatars.some((a) => a.id === id));
    const perform = async (id) => {
      S.check(typeof id === "string" && S.AVATAR_ID.test(id), "avatar ID");
      const stored = await storage.get([S.KEYS.cache, S.KEYS.avatarChange]);
      const cache = stored[S.KEYS.cache];
      if (!cache?.ownerId || !Array.isArray(cache.avatars) || !cache.avatars.some((a) => a.id === id)) {
        throw new Error("最新のアップロード一覧からアバターを選んでください。 / Select an avatar from your uploaded list.");
      }
      const due = stored[S.KEYS.avatarChange]?.nextAt || 0;
      if (due > now()) {
        throw new Error(`着替えの間隔を空けてください（あと${Math.ceil((due - now()) / 1000)}秒）。 / Please wait before changing avatars again.`);
      }
      const user = await client.request("/auth/user");
      if (!cachedAvatar(cache, id, user.id)) throw new Error("アカウントが変わりました。最新を取得してください。 / Account changed; fetch latest first.");
      if (user.currentAvatar === id) {
        const current = await refreshCurrent();
        return { cache: current, changed: false, verified: current.currentAvatarId === id };
      }
      // Imported caches are not proof of ownership. Check the current API record before allowing a write.
      const avatar = await client.request(`/avatars/${id}`);
      if (!S.record(avatar) || avatar.id !== id || avatar.authorId !== user.id) {
        throw new Error("自分がアップロードしたアバターだけに着替えられます。 / Only your own uploaded avatars can be selected.");
      }
      const latestUser = await client.request("/auth/user");
      const latest = (await storage.get(S.KEYS.cache))[S.KEYS.cache];
      if (latestUser.id !== user.id || !cachedAvatar(latest, id, user.id)) {
        throw new Error("アカウントまたは一覧が変わりました。最新を取得してください。 / Account or avatar list changed; fetch latest first.");
      }
      if (latestUser.currentAvatar === id) {
        const current = await refreshCurrent();
        return { cache: current, changed: false, verified: current.currentAvatarId === id };
      }
      // Persist only a timestamp. A worker restart or a failed response must never replay the write.
      await storage.set({ [S.KEYS.avatarChange]: { nextAt: now() + CHANGE_INTERVAL } });
      await client.request(`/avatars/${id}/select`, { method: "PUT" });
      try {
        const current = await refreshCurrent();
        return { cache: current, changed: true, verified: current.currentAvatarId === id };
      } catch {
        // The write succeeded; a failed readback must not invite another write.
        return { cache: (await storage.get(S.KEYS.cache))[S.KEYS.cache] || null, changed: true, verified: false };
      }
    };
    const change = (id) => {
      if (pending) return Promise.reject(new Error("着替え処理中です。完了を待ってください。 / An avatar change is already in progress."));
      pending = perform(id).finally(() => { pending = null; });
      return pending;
    };
    return { change, isChanging: () => Boolean(pending) };
  };
  root.VrcAvatarActions = { CHANGE_INTERVAL, createAvatarActions };
  if (typeof module !== "undefined" && module.exports) module.exports = root.VrcAvatarActions;
})(globalThis);
