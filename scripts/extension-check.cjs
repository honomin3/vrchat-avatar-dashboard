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
    assert.equal(requests.length, 1);
    assert.deepEqual(requests[0].condition.initiatorDomains, [id]);
    assert.equal(requests[0].action.requestHeaders[0].value, `VRChatAvatarDashboard/${manifest.version} https://github.com/honomin3`);
    const errors = [];
    const popup = await context.newPage(); popup.on("pageerror", (e) => errors.push(e.message));
    await popup.goto(`chrome-extension://${id}/popup.html`);
    await popup.locator("#countBtn").click(); await popup.close();
    const page = await context.newPage(); page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(`chrome-extension://${id}/dashboard.html`);
    // Exercise Chrome's real fetch/CSP/host-permission path, rather than replacing fetch.
    const reached = [];
    const transportFailures = [];
    page.on("requestfailed", (request) => transportFailures.push({ url: request.url(), error: request.failure()?.errorText }));
    await page.evaluate(() => {
      globalThis.__policyViolations = [];
      document.addEventListener("securitypolicyviolation", (event) => globalThis.__policyViolations.push({ directive: event.effectiveDirective, blockedURI: event.blockedURI }));
    });
    // CDP intercepts every hop; Playwright route.fulfill does not reroute a fulfilled redirect.
    const network = await context.newCDPSession(page);
    await network.send("Fetch.enable", { patterns: ["vrchat.com", "api.vrchat.cloud"].map((host) => ({
      urlPattern: `https://${host}/api/1/auth/user?dashboard_transport_check=*`, requestStage: "Request"
    })) });
    network.on("Fetch.requestPaused", async ({ requestId, request }) => {
      reached.push(request.url);
      const redirect = new URL(request.url).hostname === "vrchat.com";
      await network.send("Fetch.fulfillRequest", { requestId, responseCode: redirect ? 302 : 200,
        responseHeaders: [{ name: "Content-Type", value: "application/json" },
          { name: "Access-Control-Allow-Origin", value: `chrome-extension://${id}` },
          { name: "Access-Control-Allow-Credentials", value: "true" },
          ...(redirect ? [{ name: "Location", value: request.url.replace("https://vrchat.com", "https://api.vrchat.cloud") }] : [])],
        body: Buffer.from(redirect ? "" : JSON.stringify({ id: userId })).toString("base64")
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
    assert.deepEqual(errors, []);
    console.log("Actual Chrome CSP: canonical API fetch and vrchat.com-to-api.vrchat.cloud redirect both succeeded with intercepted fixture responses.");
    console.log("Actual Chrome extension: installed, scoped User-Agent rule registered, background fetch completed after popup closed, dashboard loaded without JavaScript errors.");
    console.log("Transport used fictional responses in the isolated worker; no live VRChat API calls or real account were used.");
  } finally { await context.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
