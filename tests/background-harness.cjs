const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { memoryStorage } = require("./helpers.cjs");
const root = path.resolve(__dirname, "..");
const manifest = require("../manifest.json");
const createBackground = async ({ initial = {}, fetchImpl = async () => { throw Error("Unexpected network request"); } } = {}) => {
  const storage = memoryStorage(initial), changed = [], messages = [], alarms = new Map(), rules = [];
  const originalSet = storage.set.bind(storage);
  storage.set = async (values) => {
    const before = structuredClone(storage.data); await originalSet(values);
    const changes = Object.fromEntries(Object.entries(values).map(([key, newValue]) => [key, { oldValue: before[key], newValue }]));
    for (const listener of changed) listener(structuredClone(changes), "local");
  };
  const originalClear = storage.clear.bind(storage);
  storage.clear = async () => {
    const changes = Object.fromEntries(Object.entries(storage.data).map(([key, oldValue]) => [key, { oldValue }]));
    await originalClear(); for (const listener of changed) listener(structuredClone(changes), "local");
  };
  const id = "abcdefghijklmnopabcdefghijklmnop";
  let clock = Date.now();
  const context = vm.createContext({ console, crypto, setTimeout, clearTimeout, AbortSignal, URL, structuredClone,
    fetch: fetchImpl,
    chrome: {
      runtime: { id, getURL: (file) => `chrome-extension://${id}/${file}`, getManifest: () => structuredClone(manifest),
        onMessage: { addListener: (fn) => messages.push(fn) }, onInstalled: { addListener: () => {} }, onStartup: { addListener: () => {} } },
      storage: { local: storage, onChanged: { addListener: (fn) => changed.push(fn) } },
      action: { setBadgeText: async () => {}, setBadgeBackgroundColor: async () => {} },
      alarms: { get: async (key) => alarms.get(key), create: async (key, value) => alarms.set(key, { scheduledTime: value.when }),
        clear: async (key) => alarms.delete(key), onAlarm: { addListener: () => {} } },
      declarativeNetRequest: { updateDynamicRules: async (value) => { rules.splice(0, rules.length, ...value.addRules); } }
    }
  });
  context.importScripts = (...files) => {
    for (const file of files) {
      vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), context, { filename: file });
      if (file === "api.js") {
        const original = context.VrcApi.createClient;
        context.VrcApi.createClient = (options) => original({ ...options, now: () => clock,
          sleep: async (ms) => { clock += ms; }, random: () => 0 });
      }
    }
  };
  vm.runInContext(fs.readFileSync(path.join(root, "background.js"), "utf8"), context, { filename: "background.js" });
  await vm.runInContext("initialize()", context);
  const dispatch = (message) => new Promise((resolve) => {
    const result = messages[0](message, { id, url: `chrome-extension://${id}/dashboard.html` }, resolve);
    if (result === false) resolve(null);
  });
  return { storage, context, rules, dispatch, changed, listener: messages[0], id };
};
module.exports = { createBackground };
