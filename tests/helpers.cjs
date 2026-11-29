const clone = (value) => structuredClone(value);
const avatarId = (n) => `avtr_00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const userId = "usr_00000000-0000-4000-8000-000000000001";
const avatar = (n) => ({ id: avatarId(n), name: `Avatar ${n}`, description: "", releaseStatus: "private",
  unityPackages: [{ platform: "standalonewindows", unityVersion: "2022.3.22f1" }],
  created_at: "2026-01-01T00:00:00Z", updated_at: "2026-11-01T00:00:00Z" });
const memoryStorage = (initial = {}) => {
  const data = clone(initial), writes = [];
  let hook = null;
  return { data, writes, setHook: (fn) => { hook = fn; },
    get: async (keys) => clone(keys == null ? data : Object.fromEntries((Array.isArray(keys) ? keys : [keys]).filter((key) => Object.hasOwn(data, key)).map((key) => [key, data[key]]))),
    set: async (values) => { if (hook) await hook(values); writes.push(clone(values)); Object.assign(data, clone(values)); },
    remove: async (keys) => { for (const key of Array.isArray(keys) ? keys : [keys]) delete data[key]; },
    clear: async () => { for (const key of Object.keys(data)) delete data[key]; },
    setAccessLevel: async () => {}, getBytesInUse: async () => Buffer.byteLength(JSON.stringify(data))
  };
};
module.exports = { avatarId, userId, avatar, memoryStorage };
