const fs = require("node:fs/promises");
const path = require("node:path");
const assert = require("node:assert/strict");
const S = require("../shared.js");
const { avatar, avatarId, userId } = require("../tests/helpers.cjs");
const { createBackground } = require("../tests/background-harness.cjs");
const { launch, root } = require("./browser-lib.cjs");
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (predicate, label) => {
  for (let i = 0; i < 120; i++) { if (await predicate()) return; await delay(25); }
  throw Error(`Timed out: ${label}`);
};
const demo = () => {
  const names = ["Aster", "Luna", "Mika", "Sol", "Yuki", "Nagi"];
  const avatars = Array.from({ length: 24 }, (_, i) => ({ ...S.fromApiAvatar(avatar(i + 1)), name: `${names[i % names.length]} / ${["Winter", "Casual", "Night", "Travel"][i % 4]}`,
    description: "架空のサンプル / Fictional demo avatar", releaseStatus: i % 5 === 0 ? "public" : "private",
    platforms: i % 3 === 0 ? "PC / Android" : "PC", thumbnailUrl: `https://demo.invalid/avatar/${i + 1}.svg`, imageUrl: `https://demo.invalid/avatar/${i + 1}.svg`,
    created_at: new Date(Date.UTC(2025, i, 10)).toISOString(), updated_at: new Date(Date.UTC(2026, 10, 28 - i)).toISOString() }));
  return { [S.KEYS.cache]: { avatars, fetchedAt: "2026-11-30T00:00:00Z", ownerId: userId, favoriteMap: { [avatarId(1)]: ["avatars1"] }, favoriteGroups: { avatars1: "Main" },
    currentAvatarId: avatarId(1), currentAvatarInfo: { id: avatarId(1), name: avatars[0].name, description: avatars[0].description, thumbnailUrl: avatars[0].thumbnailUrl, releaseStatus: "public" } },
    [S.KEYS.keywords]: [{ label: "Winter", terms: ["Winter"] }, { label: "Casual", terms: ["Casual"] }, { label: "Night", terms: ["Night"] }],
    [S.KEYS.notes]: { [avatarId(1)]: { note: "冬のイベント用 / Demo note", tags: ["メイン", "冬服"] } },
    [S.KEYS.state]: { theme: "light", lang: "ja" }, [S.KEYS.rules]: { rules: [], autoRunOnRefresh: true } };
};
(async () => {
  const selectionRequests = []; let selectedAvatar = "";
  const bg = await createBackground({ initial: demo(), fetchImpl: async (url, options) => {
    assert.ok(url.startsWith("https://vrchat.com/api/1/")); await delay(60);
    if (options.method === "PUT") {
      selectionRequests.push(url); selectedAvatar = url.split("/").at(-2);
      return { ok: true, status: 204, headers: { get: () => null } };
    }
    const id = url.match(/\/avatars\/(avtr_[0-9a-f-]+)$/)?.[1];
    const value = url.endsWith("/auth/user") ? { id: userId, currentAvatar: selectedAvatar }
      : id ? { ...avatar(Number(id.slice(-12))), authorId: userId } : [];
    return { ok: true, status: 200, headers: { get: () => null }, json: async () => value };
  } });
  // Route fixture pages in memory: no local listener or live network is required.
  const base = "https://dashboard.test.invalid";
  let browser;
  try {
    browser = await launch();
    const context = await browser.newContext({ viewport: { width: 1440, height: 1080 }, colorScheme: "light", acceptDownloads: true });
    await context.route(base + "/**", async (route) => {
      const pathname = new URL(route.request().url()).pathname;
      const filename = path.resolve(root, "." + decodeURIComponent(pathname));
      if (!filename.startsWith(root + path.sep)) return route.fulfill({ status: 403, body: "" });
      const mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml" };
      try { await route.fulfill({ contentType: mime[path.extname(filename)] || "application/octet-stream", body: await fs.readFile(filename) }); }
      catch { await route.fulfill({ status: 404, body: "" }); }
    });
    const errors = [];
    context.on("page", (page) => { page.on("pageerror", (e) => errors.push(e.message)); page.on("dialog", (d) => d.accept()); });
    await context.route("https://demo.invalid/**", (route) => {
      const n = Number(route.request().url().match(/(\d+)\.svg/)[1]);
      const hue = n * 43 % 360;
      return route.fulfill({ contentType: "image/svg+xml", body: `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="320"><rect width="480" height="320" fill="hsl(${hue},32%,23%)"/><circle cx="390" cy="60" r="120" fill="hsl(${hue},35%,33%)"/><circle cx="235" cy="105" r="50" fill="hsl(${hue},50%,83%)"/><path d="M135 320v-65a100 100 0 0 1 200 0v65" fill="hsl(${hue},50%,70%)"/><text x="22" y="295" fill="white" font-family="sans-serif" font-size="18">DEMO ${String(n).padStart(2, "0")}</text></svg>` });
    });
    await context.exposeBinding("__vrcTestBridge", async (_, action, arg) => {
      if (action === "get") return bg.storage.get(arg);
      if (action === "set") return bg.storage.set(arg);
      if (action === "bytes") return bg.storage.getBytesInUse();
      if (action === "rpc") return bg.dispatch(arg);
      throw Error("Unexpected bridge operation " + action);
    });
    bg.changed.push((changes, area) => {
      for (const page of context.pages()) if (!page.isClosed()) void page.evaluate(({ changes, area }) => {
        window.__vrcChanged?.forEach((fn) => fn(changes, area));
      }, { changes, area }).catch(() => {});
    });
    await context.addInitScript(() => {
      window.__vrcChanged = [];
      window.chrome = { storage: { local: {
        get: (keys) => window.__vrcTestBridge("get", keys), set: (value) => window.__vrcTestBridge("set", value),
        getBytesInUse: () => window.__vrcTestBridge("bytes")
      }, onChanged: { addListener: (fn) => window.__vrcChanged.push(fn) } },
      runtime: { sendMessage: (value) => window.__vrcTestBridge("rpc", value), getURL: (p) => location.origin + "/" + p },
      tabs: { query: async () => [], create: async () => {} }, windows: { update: async () => {} } };
    });
    const page = await context.newPage(); await page.goto(base + "/dashboard.html");
    await page.waitForSelector(".card"); assert.equal(await page.locator(".card").count(), 24);
    await page.locator(".card").first().click();
    const firstId = await page.locator("#modalId").innerText();
    await page.evaluate(() => {
      const input = document.getElementById("modalNoteInput"); input.value = "Rapid edit preserved";
      input.dispatchEvent(new Event("input", { bubbles: true })); document.getElementById("modalNextBtn").click();
    });
    await until(() => bg.storage.data[S.KEYS.notes]?.[firstId]?.note === "Rapid edit preserved", "rapid modal navigation persists the original avatar");
    assert.notEqual(await page.locator("#modalId").innerText(), firstId);
    let failNotes = true;
    bg.storage.setHook((values) => { if (failNotes && values[S.KEYS.notes]) throw Error("QUOTA_BYTES test"); });
    const secondId = await page.locator("#modalId").innerText();
    await page.locator("#modalNoteInput").fill("Recover me after quota failure");
    await page.locator("#storageErrorBanner").waitFor({ state: "visible" });
    assert.match(await page.locator("#modalSaveStatus").innerText(), /未保存/);
    await page.locator("#modalCloseBtn").click();
    const downloadPromise = page.waitForEvent("download"); await page.locator("#exportJsonBtn").click();
    const download = await downloadPromise;
    const exported = JSON.parse(await fs.readFile(await download.path(), "utf8"));
    assert.equal(exported.notes[secondId].note, "Recover me after quota failure");
    failNotes = false; await page.locator("#retryStorageBtn").click();
    await page.locator("#storageErrorBanner").waitFor({ state: "hidden" });
    assert.equal(bg.storage.data[S.KEYS.notes][secondId].note, "Recover me after quota failure");
    const beforeInvalid = structuredClone(bg.storage.data[S.KEYS.cache]);
    await page.locator("#importJsonFile").setInputFiles({ name: "invalid.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify({ version: 2, cache: { avatars: [null] } })) });
    await until(async () => (await page.locator("#metaInfo").innerText()).includes("JSON復元に失敗"), "invalid restore is rejected");
    assert.deepEqual(bg.storage.data[S.KEYS.cache], beforeInvalid);
    await page.locator("#importJsonFile").setInputFiles({ name: "valid.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify({ version: 2, notes: { [secondId]: { note: "restored note", tags: [] } } })) });
    await until(() => bg.storage.data[S.KEYS.notes]?.[secondId]?.note === "restored note", "valid restore");
    await page.locator("#rollbackRestoreBtn").waitFor({ state: "visible" }); await page.locator("#rollbackRestoreBtn").click();
    await until(() => bg.storage.data[S.KEYS.notes]?.[secondId]?.note === "Recover me after quota failure", "rollback restores prior notes");
    await page.locator("#langSelect").selectOption("en"); assert.equal(await page.locator("#refreshBtn").innerText(), "Refresh");
    await page.locator(".card").nth(1).click();
    const wearId = await page.locator("#modalId").innerText();
    await page.locator("#modalWearBtn").click();
    assert.equal(await page.locator(".wear-btn:not([disabled])").count(), 0);
    await until(() => bg.storage.data[S.KEYS.cache]?.currentAvatarId === wearId, "avatar selection readback");
    await until(async () => (await page.locator("#modalWearBtn").innerText()) === "Currently Wearing", "selected avatar button state");
    assert.equal(await page.locator("#modalWearBtn").isDisabled(), true);
    assert.equal(selectionRequests.length, 1);
    await page.locator("#modalCloseBtn").click();
    await until(async () => (await page.locator(".wear-btn:not([disabled])").count()) > 0, "wear controls are released after selection");
    await page.locator(".card").nth(2).locator(".wear-btn").click();
    await until(async () => (await page.locator("#undoToast").innerText()).includes("Please wait"), "rapid repeated change is stopped");
    assert.equal(selectionRequests.length, 1);
    console.log("Browser: rapid navigation, failed-save recovery/export, invalid/valid restore, rollback and English UI passed.");
    console.log("Browser: avatar selection, disabled duplicate controls, verified wearing state and persistent cooldown passed.");
    const popup = await context.newPage(); await popup.goto(base + "/popup.html");
    await popup.locator("#countBtn").click(); await popup.close();
    await until(() => bg.storage.data[S.KEYS.job]?.status === "complete", "background fetch continues after popup closes");
    assert.equal(bg.storage.data[S.KEYS.cache].avatars.length, 0);
    console.log("Browser: closing the popup does not cancel the background fetch.");
    await page.close(); await bg.storage.set(demo()); await bg.storage.remove([S.KEYS.job, S.KEYS.staging]);
    const preview = await context.newPage(); await preview.goto(base + "/dashboard.html"); await preview.waitForSelector(".card");
    await fs.mkdir(path.join(root, "docs/images"), { recursive: true });
    await preview.locator("#themeSelect").selectOption("dark");
    await preview.screenshot({ path: path.join(root, "docs/images/dashboard-dark.png") });
    await preview.locator("#themeSelect").selectOption("light");
    await preview.screenshot({ path: path.join(root, "docs/images/dashboard-light.png") });
    const popupPreview = await context.newPage();
    await popupPreview.setViewportSize({ width: 340, height: 460 });
    await popupPreview.goto(base + "/popup.html");
    await until(async () => (await popupPreview.locator("#totalCount").innerText()).includes("24"), "popup summary");
    await popupPreview.screenshot({ path: path.join(root, "docs/images/popup.png") });
    assert.deepEqual(errors, []);
    console.log("Saved screenshots with fictional demo data; no browser JavaScript errors.");
  } finally {
    if (browser) await browser.close();
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
