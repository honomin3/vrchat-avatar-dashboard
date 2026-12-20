(function (root) {
  "use strict";
  const S = root.VrcDashboard || require("./shared.js");
  class SessionAccessError extends Error {
    constructor(message) { super(message); this.name = "SessionAccessError"; }
  }
  // Chrome serializes this function into an isolated world on the VRChat website tab.
  // Keep it self-contained, and return only the user fields the dashboard needs.
  const requestFromWebsite = async (path, method, extensionId) => {
    if (location.origin !== "https://vrchat.com") throw new Error("VRChat tab changed origin");
    const url = new URL("/api/1" + path, location.origin);
    url.searchParams.set("vrc_dashboard_client", extensionId);
    const response = await fetch(url.href, { method, credentials: "include", redirect: method === "GET" ? "follow" : "error",
      headers: { Accept: "application/json" }, signal: AbortSignal.timeout(15000) });
    // Preserve the status and Retry-After even when an error body is not JSON.
    const raw = method === "GET" && response.ok ? await response.json() : null;
    const body = path === "/auth/user" && response.ok
      ? { id: raw.id, currentAvatar: raw.currentAvatar || "" }
      : raw;
    return { status: response.status, body, retryAfter: response.headers.get("Retry-After") };
  };
  const createFetch = ({ tabs, scripting, storage, extensionId, fetchImpl = (...args) => fetch(...args),
    now = Date.now, sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)) }) => {
    let useWebsite = false;
    const website = async (url, options) => {
      const requestUrl = new URL(url);
      if (requestUrl.origin !== "https://vrchat.com" || !requestUrl.pathname.startsWith("/api/1/")) {
        throw new SessionAccessError("Unsupported session request");
      }
      const available = await tabs.query({ url: "https://vrchat.com/*" });
      const usable = available.filter((tab) => Number.isInteger(tab.id) && !tab.discarded);
      const tab = usable.find((tab) => tab.url?.startsWith("https://vrchat.com/home")) || usable[0];
      if (!tab) throw new SessionAccessError("ログイン済みのVRChatサイトのタブを開いたまま再開してください。 / Keep a logged-in vrchat.com tab open and resume.");
      let results;
      try {
        results = await scripting.executeScript({ target: { tabId: tab.id }, world: "ISOLATED", func: requestFromWebsite,
          args: [requestUrl.pathname.slice("/api/1".length) + requestUrl.search, options.method || "GET", extensionId] });
      } catch {
        throw new SessionAccessError("VRChatサイトのタブを再読み込みしてから再開してください。 / Reload the logged-in VRChat website tab and resume.");
      }
      const result = results?.find((item) => item.frameId === 0)?.result || results?.[0]?.result;
      if (!result || !Number.isInteger(result.status)) throw new SessionAccessError("VRChatサイトから応答を受け取れませんでした。 / No response from the VRChat website tab.");
      const headers = { "Content-Type": "application/json" };
      if (result.retryAfter) headers["Retry-After"] = result.retryAfter;
      return new Response([204, 205].includes(result.status) ? null : JSON.stringify(result.body), { status: result.status, headers });
    };
    return async (url, options) => {
      if (useWebsite) return website(url, options);
      const response = await fetchImpl(url, options);
      if (response.status !== 401 || (options?.method || "GET") !== "GET") return response;
      // A second HTTP attempt must obey the same request spacing as the API client.
      const saved = (await storage.get(S.KEYS.rate))[S.KEYS.rate] || {};
      const due = Math.max(saved.nextAt || 0, saved.blockedUntil || 0);
      if (due > now()) await sleep(Math.min(due - now(), 20000));
      if (due > now()) throw new SessionAccessError("APIの待機期限まで待ってから再開してください。 / Wait for the API cooldown before resuming.");
      await storage.set({ [S.KEYS.rate]: { ...saved, nextAt: now() + 1100 } });
      const bridged = await website(url, options);
      if (bridged.ok) useWebsite = true;
      return bridged;
    };
  };
  root.VrcSessionTransport = { SessionAccessError, requestFromWebsite, createFetch };
  if (typeof module !== "undefined" && module.exports) module.exports = root.VrcSessionTransport;
})(globalThis);
