(function (root) {
  "use strict";
  const S = root.VrcDashboard || require("./shared.js");
  const ACTIVE = new Set(["running", "waiting"]);
  const createFetchJobs = ({ storage, client, schedule, clearSchedule, now = Date.now }) => {
    let queue = Promise.resolve(), pumping = null;
    const locked = (fn) => { const task = queue.catch(() => {}).then(fn); queue = task; return task; };
    const read = async () => (await storage.get(S.KEYS.job))[S.KEYS.job] || null;
    const save = (job, stage) => storage.set({ [S.KEYS.job]: job, ...(stage ? { [S.KEYS.staging]: stage } : {}) });
    const start = () => locked(async () => {
      const old = await read();
      if (old && ACTIVE.has(old.status)) return old;
      const job = { id: crypto.randomUUID(), status: "running", phase: "user", offset: 0, count: 0,
        attempts: 0, nextAt: 0, warnings: [], startedAt: new Date(now()).toISOString() };
      await save(job, { id: job.id, avatars: [], favoriteMap: {}, favoriteGroups: {}, currentAvatarId: "", currentAvatarInfo: null });
      await schedule();
      return job;
    });
    const pause = () => locked(async () => {
      const job = await read();
      if (job && ACTIVE.has(job.status)) { job.status = "paused"; await save(job); }
      await clearSchedule();
      return job;
    });
    const resume = () => locked(async () => {
      const job = await read();
      const stage = (await storage.get(S.KEYS.staging))[S.KEYS.staging];
      if (!job || !stage || job.id !== stage.id || job.status === "complete") throw new Error("再開できる取得データがありません / No resumable job");
      job.status = "running"; job.attempts = 0; job.error = "";
      await save(job); await schedule();
      return job;
    });
    const step = () => locked(async () => {
      const stored = await storage.get([S.KEYS.job, S.KEYS.staging, S.KEYS.cache]);
      const job = stored[S.KEYS.job], stage = stored[S.KEYS.staging], old = stored[S.KEYS.cache];
      if (!job || !ACTIVE.has(job.status)) return false;
      if (job.nextAt > now()) { await schedule(job.nextAt); return false; }
      const checkpoint = S.clone(job);
      try {
        if (!stage || stage.id !== job.id) throw new Error("取得データが見つかりません。新しく取得してください。 / Missing checkpoint");
        job.status = "running";
        if (job.phase === "user") {
          const user = await client.request("/auth/user");
          stage.ownerId = user.id;
          job.phase = "avatars";
        } else if (job.phase === "avatars") {
          const page = await client.request(`/avatars?releaseStatus=all&organization=vrchat&sort=updated&order=descending&user=me&n=100&offset=${job.offset}`);
          S.check(Array.isArray(page) && page.length <= 100, "avatar page");
          const seen = new Set(stage.avatars.map((a) => a.id));
          let added = 0;
          for (const raw of page) {
            const avatar = S.fromApiAvatar(raw);
            if (!seen.has(avatar.id)) { stage.avatars.push(avatar); seen.add(avatar.id); added++; }
          }
          S.check(stage.avatars.length <= 20000 && (page.length < 100 || added > 0), "pagination did not advance");
          job.count = stage.avatars.length;
          job.offset += page.length;
          if (page.length < 100) { job.phase = "groups"; job.offset = 0; }
        } else if (job.phase === "groups") {
          const groups = await client.request("/favorite/groups?type=avatar");
          for (const group of groups) {
            S.check(S.record(group) && typeof group.name === "string" && typeof (group.displayName ?? group.name) === "string", "favorite group");
            S.check(!["__proto__", "constructor", "prototype"].includes(group.name), "group name");
            stage.favoriteGroups[group.name] = group.displayName || group.name;
          }
          job.phase = "favorites";
        } else if (job.phase === "favorites") {
          const page = await client.request(`/favorites?type=avatar&n=100&offset=${job.offset}`);
          S.check(Array.isArray(page) && page.length <= 100, "favorites page");
          for (const favorite of page) {
            S.check(S.record(favorite) && S.AVATAR_ID.test(favorite.favoriteId) &&
              Array.isArray(favorite.tags) && favorite.tags.every((s) => typeof s === "string"), "favorite");
            stage.favoriteMap[favorite.favoriteId] = [...new Set([...(stage.favoriteMap[favorite.favoriteId] || []), ...favorite.tags])];
          }
          job.offset += page.length;
          S.check(job.offset <= 20000, "favorites pagination");
          if (page.length < 100) job.phase = "current";
        } else if (job.phase === "current") {
          const user = await client.request("/auth/user");
          S.check(user.id === stage.ownerId, "アカウントが変わりました。新しく取得してください / Account changed during fetch");
          stage.currentAvatarId = typeof user.currentAvatar === "string" ? user.currentAvatar : "";
          if (stage.currentAvatarId) S.check(S.AVATAR_ID.test(stage.currentAvatarId), "current avatar ID");
          job.phase = stage.currentAvatarId ? "currentInfo" : "commit";
        } else if (job.phase === "currentInfo") {
          let avatar = stage.avatars.find((a) => a.id === stage.currentAvatarId);
          if (!avatar) {
            try { avatar = S.fromApiAvatar(await client.request(`/avatars/${stage.currentAvatarId}`)); }
            catch (error) {
              if (![403, 404].includes(error.status)) throw error;
              avatar = { id: stage.currentAvatarId, name: stage.currentAvatarId };
              job.warnings.push("現在アバターの詳細は取得できませんでした / Current avatar details unavailable");
            }
          }
          stage.currentAvatarInfo = { id: stage.currentAvatarId, name: avatar.name, description: avatar.description || "",
            releaseStatus: avatar.releaseStatus || "", thumbnailUrl: avatar.thumbnailUrl || "" };
          job.phase = "commit";
        } else if (job.phase === "commit") {
          const cache = S.validateCache({ ...stage, fetchedAt: new Date(now()).toISOString() });
          job.status = "complete"; job.completedAt = cache.fetchedAt; job.nextAt = 0;
          await storage.set({ [S.KEYS.cache]: cache, [S.KEYS.job]: job });
          // Cleanup failure must not turn an already committed cache into a failed job.
          await storage.remove(S.KEYS.staging).catch(() => {});
          await clearSchedule().catch(() => {});
          return false;
        } else throw new Error("Unknown fetch phase");
        job.attempts = 0; job.error = ""; job.nextAt = 0;
        await save(job, stage);
        return true;
      } catch (error) {
        if ([403, 404].includes(error.status) && ["groups", "favorites"].includes(job.phase)) {
          if (old && old.ownerId === stage.ownerId) {
            stage.favoriteMap = old.favoriteMap || {}; stage.favoriteGroups = old.favoriteGroups || {};
          }
          job.warnings.push("お気に入り情報は更新できませんでした / Favorites could not be refreshed");
          job.phase = "current"; job.attempts = 0;
          await save(job, stage); return true;
        }
        // If checkpoint storage failed, do not advance the offset without its matching page data.
        Object.assign(job, checkpoint);
        job.attempts += 1;
        job.error = error.message;
        if (error.retryable && job.attempts <= 5) {
          job.status = "waiting";
          job.nextAt = Math.max(error.retryAt || 0, now() + Math.min(60000, 2000 * 2 ** (job.attempts - 1)));
          await save(job); await schedule(job.nextAt);
        } else {
          job.status = "error";
          await save(job); await clearSchedule();
        }
        return false;
      }
    });
    const run = () => {
      if (pumping) return pumping;
      pumping = (async () => {
        const deadline = now() + 120000;
        while (now() < deadline && await step()) { /* each page is checkpointed */ }
        const job = await read();
        if (job && ACTIVE.has(job.status)) await schedule(job.nextAt || undefined);
      })().finally(() => { pumping = null; });
      return pumping;
    };
    return { start, pause, resume, run, step, read };
  };
  root.VrcFetchJobs = { createFetchJobs };
  if (typeof module !== "undefined" && module.exports) module.exports = root.VrcFetchJobs;
})(globalThis);
