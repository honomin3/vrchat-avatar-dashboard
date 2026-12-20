const test = require("node:test");
const assert = require("node:assert/strict");
const { createClient, retryAfterTime } = require("../../api.js");
const S = require("../../shared.js");
const { memoryStorage } = require("../helpers.cjs");
const response = (status, value, retryAfter = null) => ({ status, ok: status >= 200 && status < 300,
  headers: { get: () => retryAfter }, json: async () => value });
test("requests reuse the vrchat.com website session instead of switching cookie domains", async () => {
  const calls = [];
  const client = createClient({ storage: memoryStorage(), fetchImpl: async (url, options) => {
    calls.push({ url, options }); return response(200, []);
  } });
  await client.request("/avatars?n=100");
  assert.equal(calls[0].url, "https://vrchat.com/api/1/avatars?n=100");
  assert.equal(calls[0].options.credentials, "include");
});
test("API serializes and spaces requests including across client restarts", async () => {
  const storage = memoryStorage(); let clock = 100000; const times = [];
  const config = { storage, now: () => clock, sleep: async (ms) => { clock += ms; }, random: () => 0,
    fetchImpl: async () => { times.push(clock); return response(200, []); } };
  const a = createClient(config);
  await Promise.all([a.request("/avatars?n=100"), a.request("/favorites?type=avatar")]);
  await createClient(config).request("/avatars?n=100");
  assert.deepEqual(times, [100000, 101100, 102200]);
});
test("429 honors Retry-After and prevents immediate manual retries", async () => {
  const storage = memoryStorage(); let calls = 0;
  const client = createClient({ storage, now: () => 100000, fetchImpl: async () => { calls++; return response(429, {}, "90"); } });
  await assert.rejects(client.request("/avatars?n=100"), (e) => e.status === 429 && e.retryAt === 190000);
  await assert.rejects(client.request("/avatars?n=100"), (e) => e.retryAt === 190000);
  assert.equal(calls, 1); assert.equal(storage.data[S.KEYS.rate].blockedUntil, 190000);
  assert.equal(retryAfterTime("Thu, 01 Jan 1970 00:04:00 GMT", 100000), 240000);
});
test("API shape changes, bad JSON, 401 and server errors remain errors", async () => {
  for (const [res, predicate] of [[response(200, {}), (e) => /shape/.test(e.message)], [response(401, {}), (e) => e.status === 401],
    [response(503, {}), (e) => e.retryable], [{ ...response(200, []), json: async () => { throw Error(); } }, (e) => /Invalid API/.test(e.message)]]) {
    const client = createClient({ storage: memoryStorage(), fetchImpl: async () => res });
    await assert.rejects(client.request("/avatars?n=100"), predicate);
  }
});
test("client rejects arbitrary hosts and writes other than the explicit avatar selection endpoint", async () => {
  let calls = 0;
  const client = createClient({ storage: memoryStorage(), fetchImpl: async () => { calls++; } });
  for (const path of ["https://example.com/", "//evil.test/", "/users/anything", "/auth/user/logout",
    "/avatars/avtr_00000000-0000-0000-0000-000000000001/select",
    "/file/file_00000000-0000-4000-8000-000000000001/1/file"]) await assert.rejects(client.request(path));
  for (const method of ["PUT", "POST", "PATCH", "DELETE"]) {
    if (method !== "PUT") await assert.rejects(client.request("/avatars/avtr_00000000-0000-0000-0000-000000000001/select", { method }));
    await assert.rejects(client.request("/avatars?n=100", { method }));
    await assert.rejects(client.request("/file/file_00000000-0000-4000-8000-000000000001", { method }));
  }
  assert.equal(calls, 0);
});

test("successful avatar selection accepts an empty response and does not parse JSON", async () => {
  const calls = [];
  const client = createClient({ storage: memoryStorage(), fetchImpl: async (url, options) => {
    calls.push({ url, options }); return { ...response(204, null), json: async () => { throw Error("Must not parse"); } };
  } });
  await client.request("/avatars/avtr_00000000-0000-0000-0000-000000000001/select", { method: "PUT" });
  assert.equal(calls.length, 1); assert.equal(calls[0].options.method, "PUT");
  assert.equal(calls[0].options.redirect, "error");
});

test("failed or unknown avatar selection outcomes are not retryable and never resend automatically", async () => {
  for (const status of [401, 403, 429, 503, 0]) {
    let calls = 0;
    const client = createClient({ storage: memoryStorage(), fetchImpl: async () => {
      calls++; if (!status) throw Error("timeout"); return response(status, {});
    } });
    await assert.rejects(client.request("/avatars/avtr_00000000-0000-0000-0000-000000000001/select", { method: "PUT" }), (e) => !e.retryable);
    assert.equal(calls, 1);
  }
});
