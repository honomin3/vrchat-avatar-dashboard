// Optional integration check in an isolated Chrome profile. No real VRChat request is sent.
const fs = require("node:fs/promises");
const path = require("node:path");
const assert = require("node:assert/strict");
const { loadPlaywright, root } = require("./browser-lib.cjs");
const { avatar, userId } = require("../tests/helpers.cjs");
const manifest = require("../manifest.json");
(async () => {
  await fs.mkdir(path.join(root, ".test-artifacts"), { recursive: true });
  const profile = await fs.mkdtemp(path.join(root, ".test-artifacts/extension-"));
  const context = await loadPlaywright().chromium.launchPersistentContext(profile, {
    headless: true, timeout: 20000, ignoreDefaultArgs: ["--disable-extensions"],
    args: ["--enable-unsafe-extension-debugging"],
    ...(process.env.BROWSER_EXECUTABLE ? { executablePath: process.env.BROWSER_EXECUTABLE } : {})
  });
  try {
    const cdp = await context.browser().newBrowserCDPSession();
    const { id } = await cdp.send("Extensions.loadUnpacked", { path: root });
    const worker = context.serviceWorkers().find((w) => w.url().startsWith(`chrome-extension://${id}/`)) || await context.waitForEvent("serviceworker");
    const requests = await worker.evaluate(async ({ apiAvatar, apiUserId }) => {
      globalThis.__integrationRequests = [];
      // Replace only the test worker's transport; API scheduling, job persistence and Chrome APIs stay real.
      globalThis.fetch = async (url, options) => {
        globalThis.__integrationRequests.push({ url, method: options.method });
        await new Promise((resolve) => setTimeout(resolve, 80));
        const value = url.endsWith("/auth/user") ? { id: apiUserId, currentAvatar: "" }
          : url.includes("/avatars?") ? [apiAvatar] : [];
        return new Response(JSON.stringify(value), { status: 200, headers: { "Content-Type": "application/json" } });
      };
      return chrome.declarativeNetRequest.getDynamicRules();
    }, { apiAvatar: avatar(1), apiUserId: userId });
    assert.equal(requests.length, 2);
    const backgroundRule = requests.find((rule) => rule.id === 1);
    const websiteRule = requests.find((rule) => rule.id === 2);
    assert.deepEqual(backgroundRule.condition.initiatorDomains, [id]);
    assert.equal(backgroundRule.action.requestHeaders[0].value, `VRChatAvatarDashboard/${manifest.version} https://github.com/honomin3`);
    assert.equal(websiteRule.action.requestHeaders[0].operation, "append");
    const errors = [];
    const popup = await context.newPage(); popup.on("pageerror", (e) => errors.push(e.message));
    await popup.goto(`chrome-extension://${id}/popup.html`);
    await popup.locator("#countBtn").click(); await popup.close();
    const page = await context.newPage(); page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(`chrome-extension://${id}/dashboard.html`);
    // Exercise Chrome's real fetch/CSP/host-permission path, rather than replacing fetch.
    const reached = [];
    const transportFailures = [];
    const sessionProbeHeaders = [];
    page.on("requestfailed", (request) => transportFailures.push({ url: request.url(), error: request.failure()?.errorText }));
    await page.evaluate(() => {
      globalThis.__policyViolations = [];
      document.addEventListener("securitypolicyviolation", (event) => globalThis.__policyViolations.push({ directive: event.effectiveDirective, blockedURI: event.blockedURI }));
    });
    // CDP intercepts every hop; Playwright route.fulfill does not reroute a fulfilled redirect.
    const network = await context.newCDPSession(page);
    await network.send("Fetch.enable", { patterns: ["vrchat.com", "api.vrchat.cloud"].map((host) => ({
      urlPattern: `https://${host}/api/1/auth/user*`, requestStage: "Request"
    })) });
    network.on("Fetch.requestPaused", async ({ requestId, request }) => {
      reached.push(request.url);
      const url = new URL(request.url);
      const sessionProbe = !url.search;
      const redirect = url.hostname === "vrchat.com" && url.searchParams.get("dashboard_transport_check") === "redirect";
      // Request-stage interception is not the final wire header view. For this simulated server,
      // consult the isolated fixture cookie jar by URL; never add or copy a Cookie header.
      const cookieJar = sessionProbe ? await network.send("Network.getCookies", { urls: [request.url] }) : { cookies: [] };
      const hasFixtureSession = url.hostname === "vrchat.com" && cookieJar.cookies.some((cookie) =>
        cookie.name === "dashboard_fixture_session" && cookie.value === "fictional_session");
      if (sessionProbe) sessionProbeHeaders.push({ host: url.hostname, headerNames: Object.keys(request.headers), hasFixtureSession });
      const responseCode = redirect ? 302 : sessionProbe && !hasFixtureSession ? 401 : 200;
      await network.send("Fetch.fulfillRequest", { requestId, responseCode,
        responseHeaders: [{ name: "Content-Type", value: "application/json" },
          { name: "Access-Control-Allow-Origin", value: `chrome-extension://${id}` },
          { name: "Access-Control-Allow-Credentials", value: "true" },
          ...(redirect ? [{ name: "Location", value: request.url.replace("https://vrchat.com", "https://api.vrchat.cloud") }] : [])],
        body: Buffer.from(redirect ? "" : JSON.stringify(responseCode === 401 ? { error: { status_code: 401 } } : { id: userId })).toString("base64")
      });
    });
    const transport = await page.evaluate(async () => {
      const read = async (url) => {
        const response = await fetch(url, { credentials: "include" });
        return { url: response.url, value: await response.json() };
      };
      return {
        granted: await chrome.permissions.contains({ origins: ["https://api.vrchat.cloud/*"] }),
        direct: await read("https://api.vrchat.cloud/api/1/auth/user?dashboard_transport_check=direct"),
        redirected: await read("https://vrchat.com/api/1/auth/user?dashboard_transport_check=redirect")
      };
    }).catch(async (error) => {
      console.error(JSON.stringify({ reached, transportFailures, state: await page.evaluate(async () => ({
        policy: chrome.runtime.getManifest().content_security_policy,
        granted: await chrome.permissions.contains({ origins: ["https://api.vrchat.cloud/*"] }), violations: globalThis.__policyViolations
      })) }));
      throw error;
    });
    assert.equal(transport.granted, true);
    assert.equal(transport.direct.value.id, userId);
    assert.equal(transport.redirected.value.id, userId);
    assert.ok(transport.redirected.url.startsWith("https://api.vrchat.cloud/"));
    assert.equal(reached.length, 3);
    // Only the website host has the fictional login cookie. The API client must keep that host.
    await context.addCookies([{ name: "dashboard_fixture_session", value: "fictional_session", domain: "vrchat.com", path: "/",
      secure: true, httpOnly: true, sameSite: "Strict" }]);
    await page.addScriptTag({ url: `chrome-extension://${id}/api.js` });
    const sessionUser = await page.evaluate(async () => {
      const storage = { get: async () => ({}), set: async () => {} };
      return VrcApi.createClient({ storage }).request("/auth/user");
    }).catch(async (error) => {
      console.error(JSON.stringify({ sessionProbeHeaders, cookies: (await context.cookies("https://vrchat.com")).map(({ name, domain, sameSite }) => ({ name, domain, sameSite })) }));
      throw error;
    });
    assert.equal(sessionUser.id, userId);
    assert.equal(reached.at(-1), "https://vrchat.com/api/1/auth/user");
    for (let attempt = 0; attempt < 200; attempt++) {
      const progress = await page.evaluate(() => chrome.storage.local.get("vrcAvatarFetchJob"));
      if (progress.vrcAvatarFetchJob?.status === "complete") break;
      if (progress.vrcAvatarFetchJob?.status === "error") throw Error(progress.vrcAvatarFetchJob.error);
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    const stored = await page.evaluate(() => chrome.storage.local.get(["vrcAvatarCache", "vrcAvatarFetchJob", "vrcAvatarFetchStaging"]));
    assert.equal(stored.vrcAvatarFetchJob?.status, "complete");
    assert.equal(stored.vrcAvatarCache.avatars.length, 1); assert.equal(stored.vrcAvatarCache.ownerId, userId);
    assert.equal(stored.vrcAvatarFetchStaging, undefined);
    // Reproduce an extension context that gets 401 while the logged-in website works.
    await context.route("https://vrchat.com/home*", (route) => route.fulfill({ contentType: "text/html", body: "<!doctype html><title>Fictional VRChat session</title><p>Isolated session fixture</p>" }));
    const website = await context.newPage();
    await website.goto("https://vrchat.com/home");
    const websiteNetwork = await context.newCDPSession(website);
    const websiteRequests = [], websiteWrites = [];
    let websiteCurrentAvatar = "";
    await websiteNetwork.send("Fetch.enable", { patterns: [{ urlPattern: "https://vrchat.com/api/1/*", requestStage: "Request" }] });
    const sizeFileId = "file_00000000-0000-4000-8000-000000000001";
    const ownedAvatar = { ...avatar(2), authorId: userId, unityPackages: [{
      platform: "standalonewindows", unityVersion: "2022.3.22f1",
      assetUrl: `https://api.vrchat.cloud/api/1/file/${sizeFileId}/3/file`
    }] };
    websiteNetwork.on("Fetch.requestPaused", async ({ requestId, request }) => {
      const url = new URL(request.url);
      assert.equal(url.searchParams.get("vrc_dashboard_client"), id);
      websiteRequests.push(url.pathname);
      if (request.method === "PUT") {
        websiteWrites.push(url.pathname); websiteCurrentAvatar = avatar(2).id;
        return websiteNetwork.send("Fetch.fulfillRequest", { requestId, responseCode: 204 });
      }
      const body = url.pathname.endsWith("/auth/user") ? { id: userId, currentAvatar: websiteCurrentAvatar, authToken: "must-not-be-returned" }
        : url.pathname === `/api/1/avatars/${ownedAvatar.id}` ? ownedAvatar
        : url.pathname === `/api/1/file/${sizeFileId}` ? { id: sizeFileId, ownerId: userId,
          versions: [{ version: 3, status: "complete", file: { status: "complete", sizeInBytes: 24 * 1024 * 1024 } }] }
        : url.pathname === "/api/1/avatars" ? [avatar(2)] : [];
      await websiteNetwork.send("Fetch.fulfillRequest", { requestId, responseCode: 200,
        responseHeaders: [{ name: "Content-Type", value: "application/json" }], body: Buffer.from(JSON.stringify(body)).toString("base64") });
    });
    await worker.evaluate(() => { globalThis.fetch = async () => new Response("{}", { status: 401 }); });
    const started = await page.evaluate(() => chrome.runtime.sendMessage({ type: "START_FETCH" }));
    assert.equal(started.ok, true);
    for (let attempt = 0; attempt < 300; attempt++) {
      const progress = await page.evaluate(() => chrome.storage.local.get("vrcAvatarFetchJob"));
      if (progress.vrcAvatarFetchJob?.id === started.value.id && progress.vrcAvatarFetchJob.status === "complete") break;
      if (progress.vrcAvatarFetchJob?.status === "error") throw Error(progress.vrcAvatarFetchJob.error);
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    const bridged = await page.evaluate(() => chrome.storage.local.get(["vrcAvatarCache", "vrcAvatarFetchJob"]));
    assert.equal(bridged.vrcAvatarFetchJob.status, "complete");
    assert.equal(bridged.vrcAvatarCache.avatars[0].name, "Avatar 2");
    assert.ok(websiteRequests.includes("/api/1/auth/user"));
    assert.ok(websiteRequests.includes("/api/1/avatars"));
    const size = await page.evaluate((id) => chrome.runtime.sendMessage({ type: "CHECK_AVATAR_SIZE", id }), ownedAvatar.id);
    assert.equal(size.ok, true, size.error);
    assert.deepEqual(size.value.sizes, [{ platform: "PC", bytes: 24 * 1024 * 1024 }]);
    assert.deepEqual(websiteRequests.filter((pathname) => pathname.startsWith("/api/1/file/")), [`/api/1/file/${sizeFileId}`]);
    const selected = await page.evaluate((avatarId) => chrome.runtime.sendMessage({ type: "WEAR_AVATAR", id: avatarId }), avatar(2).id);
    assert.equal(selected.ok, true); assert.equal(selected.value.verified, true);
    assert.equal(selected.value.cache.currentAvatarId, avatar(2).id);
    assert.deepEqual(websiteWrites, [`/api/1/avatars/${avatar(2).id}/select`]);
    assert.deepEqual(errors, []);
    console.log("Actual Chrome CSP: canonical API fetch and vrchat.com-to-api.vrchat.cloud redirect both succeeded with intercepted fixture responses.");
    console.log("Chrome session-domain regression: API client passed simulated authentication using the isolated vrchat.com cookie jar.");
    console.log("Actual Chrome website bridge: a background 401 recovered through a marked request in the logged-in website tab and completed the avatar fetch.");
    console.log("Actual Chrome website bridge: ownership-checked avatar selection sent one PUT, accepted an empty 204 response and verified the selected avatar.");
    console.log("Actual Chrome extension: installed, scoped User-Agent rule registered, background fetch completed after popup closed, dashboard loaded without JavaScript errors.");
    console.log("Transport used fictional responses in the isolated worker; no live VRChat API calls or real account were used.");
  } finally { await context.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
