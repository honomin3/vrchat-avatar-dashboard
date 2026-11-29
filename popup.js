"use strict";
const S = VrcDashboard;
const CACHE_KEY = "vrcAvatarCache";
const STATE_KEY = "vrcAvatarDashboardState";

const fetchedAtEl = document.getElementById("fetchedAt");
const totalLabelEl = document.getElementById("totalLabel");
const pcLabelEl = document.getElementById("pcLabel");
const totalCountEl = document.getElementById("totalCount");
const publicCountEl = document.getElementById("publicCount");
const privateCountEl = document.getElementById("privateCount");
const pcCountEl = document.getElementById("pcCount");
const androidCountEl = document.getElementById("androidCount");
const countBtn = document.getElementById("countBtn");
const openDashboardBtn = document.getElementById("openDashboardBtn");
const statusMsgEl = document.getElementById("statusMsg");

let currentLang = "ja";

const POPUP_I18N = {
  ja: {
    notFetched: "未取得",
    unknown: "不明",
    fetchedPrefix: "取得: ",
    unit: "体",
    totalLabel: "アップロード済み合計",
    pcLabel: "PC対応",
    countBtn: "最新をカウント（API取得）",
    openDashboardBtn: "ダッシュボードを開く",
    fetching: "VRChat APIから取得中...",
    fetchingProgress: (n) => `取得中... (${n}体)`,
    done: (n) => `完了: ${n}体のアバターをキャッシュしました。`,
    notLoggedIn: "VRChatにログインしていません。ブラウザでvrchat.comにログインしてから再実行してください。",
    apiError: (s) => `APIエラー (${s})`,
    cacheLoadError: (m) => `キャッシュ読み込みエラー: ${m}`,
    fetchFailed: "取得に失敗しました。"
  },
  en: {
    notFetched: "Not fetched",
    unknown: "Unknown",
    fetchedPrefix: "Fetched: ",
    unit: "",
    totalLabel: "Total Uploaded",
    pcLabel: "PC Ready",
    countBtn: "Fetch Latest (API)",
    openDashboardBtn: "Open Dashboard",
    fetching: "Fetching from VRChat API...",
    fetchingProgress: (n) => `Fetching... (${n})`,
    done: (n) => `Done: Cached ${n} avatars.`,
    notLoggedIn: "Not logged into VRChat. Please log in at vrchat.com and try again.",
    apiError: (s) => `API Error (${s})`,
    cacheLoadError: (m) => `Cache load error: ${m}`,
    fetchFailed: "Failed to fetch."
  }
};

const pt = (key, ...args) => {
  const dict = POPUP_I18N[currentLang] || POPUP_I18N.ja;
  const val = dict[key];
  return typeof val === "function" ? val(...args) : val;
};

const applyPopupPrefs = (state) => {
  const theme = state && ["light", "dark", "system"].includes(state.theme) ? state.theme : "system";
  if (theme === "system") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme", theme);

  currentLang = state && state.lang === "en" ? "en" : "ja";
  document.documentElement.lang = currentLang;
  totalLabelEl.textContent = pt("totalLabel");
  pcLabelEl.textContent = pt("pcLabel");
  countBtn.textContent = pt("countBtn");
  openDashboardBtn.textContent = pt("openDashboardBtn");
};

const formatShortDateTime = (isoStr) => {
  if (!isoStr) return pt("notFetched");
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return pt("unknown");
  return d.toLocaleString(currentLang === "en" ? "en-US" : "ja-JP", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
};

const setStatus = (message, isError = false) => {
  statusMsgEl.textContent = message;
  statusMsgEl.classList.toggle("error", isError);
};

// dashboard.js と完全一致するプラットフォーム・Unityバージョン抽出ロジック
const extractPlatformSummary = S.extractPlatformSummary;

// キャッシュ内容をサマリー表示へ反映
const renderSummary = (cache) => {
  if (!cache || !Array.isArray(cache.avatars)) {
    fetchedAtEl.textContent = pt("notFetched");
    totalCountEl.textContent = "-";
    publicCountEl.textContent = "-";
    privateCountEl.textContent = "-";
    pcCountEl.textContent = "-";
    androidCountEl.textContent = "-";
    return;
  }

  cache = S.validateCache(cache);
  const avatars = cache.avatars;
  let pub = 0;
  let priv = 0;
  let pc = 0;
  let android = 0;

  for (const a of avatars) {
    if (a.releaseStatus === "public") pub++;
    else priv++;

    const platforms = a.platforms || "";
    if (platforms.includes("PC")) pc++;
    if (platforms.includes("Android")) android++;
  }

  const u = pt("unit");
  fetchedAtEl.textContent = `${pt("fetchedPrefix")}${formatShortDateTime(cache.fetchedAt)}`;
  totalCountEl.textContent = `${avatars.length}${u}`;
  publicCountEl.textContent = `${pub}${u}`;
  privateCountEl.textContent = `${priv}${u}`;
  pcCountEl.textContent = `${pc}${u}`;
  androidCountEl.textContent = `${android}${u}`;
};

// 初期表示時にキャッシュを読み込む
const loadCache = async () => {
  try {
    const stored = await chrome.storage.local.get([CACHE_KEY, STATE_KEY]);
    applyPopupPrefs(stored[STATE_KEY] || null);
    renderSummary(stored[CACHE_KEY] || null);
  } catch (err) {
    setStatus(pt("cacheLoadError", err.message), true);
  }
};

// API work belongs to the restartable background job, never the popup lifetime.
const fetchJobUi = VrcJobUI.attach({
  refreshButton: countBtn, english: () => currentLang === "en",
  onCache: async (cache) => renderSummary(cache),
  onError: (error) => setStatus(error.message, true)
});
countBtn.addEventListener("click", () => { setStatus(""); void fetchJobUi.start(); });

// ダッシュボードを開く（すでに開いていればそのタブへ移動）
openDashboardBtn.addEventListener("click", async () => {
  const dashboardUrl = chrome.runtime.getURL("dashboard.html");
  const existingTabs = await chrome.tabs.query({ url: dashboardUrl });

  if (existingTabs.length > 0 && existingTabs[0].id !== undefined) {
    await chrome.tabs.update(existingTabs[0].id, { active: true });
    if (existingTabs[0].windowId !== undefined) {
      await chrome.windows.update(existingTabs[0].windowId, { focused: true });
    }
  } else {
    await chrome.tabs.create({ url: dashboardUrl });
  }
  window.close();
});

loadCache();
