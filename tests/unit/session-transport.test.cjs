const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { createFetch, requestFromWebsite } = require("../../session-transport.js");
const S = require("../../shared.js");
const { memoryStorage, userId } = require("../helpers.cjs");
const fixture = () => {
  const storage = memoryStorage(); let clock = 1000, directCalls = 0; const injected = [];
  const config = { storage, extensionId: "abcdefghijklmnopabcdefghijklmnop", now: () => clock,
    sleep: async (ms) => { clock += ms; }, fetchImpl: async () => { directCalls++; return new Response("{}", { status: 401 }); },
    tabs: { query: async () => [{ id: 9, url: "https://vrchat.com/home", discarded: false }] },
    scripting: { executeScript: async (args) => { injected.push(args); return [{ frameId: 0, result: { status: 200, body: { id: userId }, retryAfter: null } }]; } } };
  return { config, storage, injected, directCalls: () => directCalls, clock: () => clock };
};
test("a working background session does not inject into website tabs", async () => {
  const f = fixture(); f.config.fetchImpl = async () => new Response("[]", { status: 200 });
  const response = await createFetch(f.config)(S.API_BASE + "/avatars?n=100", { method: "GET" });
  assert.equal(response.status, 200); assert.equal(f.injected.length, 0);
});
test("401 falls back to the logged-in website and observes API request spacing", async () => {
  const f = fixture(); await f.storage.set({ [S.KEYS.rate]: { nextAt: 2100 } });
  const transport = createFetch(f.config);
  assert.equal((await transport(S.API_BASE + "/auth/user", { method: "GET" })).status, 200);
  assert.equal(f.clock(), 2100); assert.equal(f.directCalls(), 1);
  assert.equal(f.injected[0].target.tabId, 9); assert.equal(f.injected[0].world, "ISOLATED");
  assert.deepEqual(f.injected[0].args, ["/auth/user", "GET", f.config.extensionId]);
  await transport(S.API_BASE + "/avatars?n=100", { method: "GET" });
  assert.equal(f.directCalls(), 1); assert.equal(f.injected.length, 2);
});
test("missing website tab gives a useful recovery error without touching cookie values", async () => {
  const f = fixture(); f.config.tabs.query = async () => [];
  await assert.rejects(createFetch(f.config)(S.API_BASE + "/auth/user", {}), { name: "SessionAccessError" });
  assert.equal(f.injected.length, 0);
});
test("rate limiting is returned without trying the website again", async () => {
  const f = fixture(); f.config.fetchImpl = async () => new Response("{}", { status: 429 });
  assert.equal((await createFetch(f.config)(S.API_BASE + "/auth/user", {})).status, 429);
  assert.equal(f.injected.length, 0);
});

test("a failed write is not repeated through a different session transport", async () => {
  const f = fixture();
  const response = await createFetch(f.config)(S.API_BASE + "/avatars/avtr_00000000-0000-4000-8000-000000000001/select", { method: "PUT" });
  assert.equal(response.status, 401); assert.equal(f.directCalls(), 1); assert.equal(f.injected.length, 0);
});

test("website writes accept empty responses without reading credential-bearing JSON", async () => {
  const context = vm.createContext({ location: { origin: "https://vrchat.com" }, URL, AbortSignal,
    fetch: async () => ({ ok: true, status: 204, headers: { get: () => null }, json: async () => { throw Error("Must not parse"); } }) });
  const result = await vm.runInContext("(" + requestFromWebsite.toString() + ")", context)("/avatars/id/select", "PUT", "extension_id");
  assert.equal(result.status, 204); assert.equal(result.body, null);
});
test("website metadata rate limits are preserved even when the response body is not JSON", async () => {
  const context = vm.createContext({ location: { origin: "https://vrchat.com" }, URL, AbortSignal,
    fetch: async () => ({ ok: false, status: 429, headers: { get: () => "90" },
      json: async () => { throw Error("The response is not JSON"); } }) });
  const result = await vm.runInContext("(" + requestFromWebsite.toString() + ")", context)(
    "/file/file_00000000-0000-4000-8000-000000000001", "GET", "extension_id");
  assert.equal(result.status, 429);
  assert.equal(result.retryAfter, "90");
});
test("website function returns only necessary user fields and marks its own requests", async () => {
  let url, options;
  const context = vm.createContext({ location: { origin: "https://vrchat.com" }, URL, AbortSignal,
    fetch: async (u, o) => { url = u; options = o; return { ok: true, status: 200, headers: { get: () => null },
      json: async () => ({ id: userId, currentAvatar: "", authToken: "do-not-return", email: "do-not-return" }) }; } });
  const result = await vm.runInContext("(" + requestFromWebsite.toString() + ")", context)("/auth/user", "GET", "extension_id");
  assert.deepEqual(JSON.parse(JSON.stringify(result.body)), { id: userId, currentAvatar: "" });
  assert.equal(new URL(url).searchParams.get("vrc_dashboard_client"), "extension_id");
  assert.equal(options.credentials, "include");
  assert.equal(Object.hasOwn(options.headers, "Cookie"), false);
});
test("website User-Agent rule is scoped to marked API requests", () => {
  const id = "abcdefghijklmnopabcdefghijklmnop", rule = S.buildWebsiteUserAgentRule(id, "1.0.0");
  const matcher = new RegExp(rule.condition.regexFilter);
  assert.ok(matcher.test(`https://vrchat.com/api/1/auth/user?vrc_dashboard_client=${id}`));
  assert.ok(matcher.test(`https://vrchat.com/api/1/avatars?n=100&vrc_dashboard_client=${id}`));
  assert.ok(!matcher.test("https://vrchat.com/api/1/auth/user"));
  assert.ok(!matcher.test(`https://vrchat.com.attacker.invalid/api/1/auth/user?vrc_dashboard_client=${id}`));
  assert.equal(rule.action.requestHeaders[0].operation, "append");
  assert.deepEqual(rule.condition.initiatorDomains, ["vrchat.com"]);
});
