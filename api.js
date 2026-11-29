(function (root) {
  "use strict";
  const S = root.VrcDashboard || require("./shared.js");
  class ApiError extends Error {
    constructor(message, { status = 0, retryAt = 0, retryable = false } = {}) {
      super(message); this.name = "ApiError"; Object.assign(this, { status, retryAt, retryable });
    }
  }
  const retryAfterTime = (value, now) => {
    if (value && /^\d+(?:\.\d+)?$/.test(value.trim())) return now + Number(value) * 1000;
    const time = Date.parse(value);
    return Number.isFinite(time) && time > now ? time : 0;
  };
  const createClient = ({ storage, fetchImpl = (...args) => fetch(...args), now = Date.now,
    sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)), random = Math.random, prepare = async () => {} }) => {
    let queue = Promise.resolve();
    const request = (path, { method = "GET" } = {}) => {
      const task = queue.catch(() => {}).then(async () => {
        // Callers cannot turn this authenticated client into an arbitrary fetch proxy.
        if (!/^\/(?:auth\/user|avatars(?:\?|\/)|favorite\/groups\?|favorites\?)/.test(path) ||
            !["GET", "PUT"].includes(method) || (method === "PUT" && !/^\/avatars\/avtr_[0-9a-f-]{36}\/select$/i.test(path))) {
          throw new ApiError("Unsupported API request");
        }
        await prepare();
        const saved = (await storage.get(S.KEYS.rate))[S.KEYS.rate] || {};
        const due = Math.max(saved.nextAt || 0, saved.blockedUntil || 0);
        if (due - now() > 20000) throw new ApiError("API待機中 / API cooldown", { retryAt: due, retryable: true, status: 429 });
        if (due > now()) await sleep(due - now());
        await storage.set({ [S.KEYS.rate]: { ...saved, nextAt: now() + 1100 + Math.floor(random() * 300) } });
        let response;
        try {
          response = await fetchImpl(`${S.API_BASE}${path}`, {
            method, credentials: "include", headers: { Accept: "application/json" }, signal: AbortSignal.timeout(15000)
          });
        } catch (error) {
          if (error.name === "SessionAccessError") throw new ApiError(error.message);
          throw new ApiError("通信に失敗しました。接続を確認して再開してください。 / Network request failed.", { retryable: true });
        }
        if (response.status === 429) {
          const retryAt = retryAfterTime(response.headers.get("Retry-After"), now()) || now() + 60000;
          await storage.set({ [S.KEYS.rate]: { nextAt: retryAt, blockedUntil: retryAt } });
          throw new ApiError("アクセス制限のため待機します / Rate limited", { status: 429, retryAt, retryable: true });
        }
        if (response.status === 401) throw new ApiError("vrchat.comにログインしてから再実行してください。 / Please log in at vrchat.com.", { status: 401 });
        if (!response.ok) throw new ApiError(`VRChat API error (${response.status})`, { status: response.status, retryable: response.status >= 500 });
        let value;
        try { value = await response.json(); }
        catch { throw new ApiError("API応答がJSONではありません / Invalid API response"); }
        if (path === "/auth/user") {
          if (!S.record(value) || !/^usr_[0-9a-f-]{36}$/i.test(value.id)) throw new ApiError("Invalid authenticated user response");
        } else if (path.includes("?") && !Array.isArray(value)) {
          throw new ApiError("API応答の形式が変わりました。既存データは保持しています。 / Invalid API response shape.");
        }
        return value;
      });
      queue = task;
      return task;
    };
    return { request };
  };
  const api = { ApiError, retryAfterTime, createClient };
  root.VrcApi = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);
