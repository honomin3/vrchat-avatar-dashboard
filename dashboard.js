"use strict";
const S = VrcDashboard;
// =============================================================================
// ストレージキー・定数
// =============================================================================
const CACHE_KEY = "vrcAvatarCache";
const KEYWORDS_KEY = "vrcAvatarKeywords";
const STATE_KEY = "vrcAvatarDashboardState";
const NOTES_KEY = "vrcAvatarNotes";
const AUTO_TAG_RULES_KEY = "vrcAvatarAutoTagRules";

const PAGE_SIZE = 60;
const MAX_SUGGESTIONS = 12;
const BULK_OPEN_CONFIRM_THRESHOLD = 5;
const MAX_UNDO_HISTORY = 20;

const UNCLASSIFIED_FILTER = "__unclassified__";
const HAS_NOTE_OR_TAG_FILTER = "__has_meta__";

const KEYWORD_BAR_COLORS = [
  "#1f7aec",
  "#34a853",
  "#fbbc04",
  "#ea4335",
  "#a142f4",
  "#00acc1",
  "#ff7043",
  "#ec407a"
];

const SUGGESTION_STOP_WORDS = new Set([
  "avatar", "vrc", "vrchat", "pc", "quest", "android", "ios",
  "public", "private", "test", "backup", "copy", "new", "old",
  "ver", "v", "改変", "アバター", "テスト", "仮"
]);

// =============================================================================
// DOM要素
// =============================================================================
const metaInfoEl = document.getElementById("metaInfo");
const themeSelectEl = document.getElementById("themeSelect");
const langSelectEl = document.getElementById("langSelect");
const refreshBtn = document.getElementById("refreshBtn");
const checkVisibleSizeBtn = document.getElementById("checkVisibleSizeBtn");
const sizeBatchStatusEl = document.getElementById("sizeBatchStatus");
const csvBtn = document.getElementById("csvBtn");
const exportJsonBtn = document.getElementById("exportJsonBtn");
const importJsonBtn = document.getElementById("importJsonBtn");
const importJsonFileEl = document.getElementById("importJsonFile");

const searchInputEl = document.getElementById("searchInput");
const statusFilterEl = document.getElementById("statusFilter");
const platformFilterEl = document.getElementById("platformFilter");
const sizeRangeLabelEl = document.getElementById("sizeRangeLabel");
const sizeMinInputEl = document.getElementById("sizeMinInput");
const sizeMaxInputEl = document.getElementById("sizeMaxInput");
const sizeRangeStatusEl = document.getElementById("sizeRangeStatus");
const unityFilterEl = document.getElementById("unityFilter");
const yearFilterEl = document.getElementById("yearFilter");
const staleFilterEl = document.getElementById("staleFilter");
const favoriteFilterEl = document.getElementById("favoriteFilter");
const tagFilterEl = document.getElementById("tagFilter");
const sortSelectEl = document.getElementById("sortSelect");
const resetFiltersBtn = document.getElementById("resetFiltersBtn");

const currentAvatarThumbEl = document.getElementById("currentAvatarThumb");
const currentAvatarHeadingEl = document.getElementById("currentAvatarHeading");
const currentAvatarNameEl = document.getElementById("currentAvatarName");
const currentAvatarDescEl = document.getElementById("currentAvatarDesc");
const currentAvatarMetaEl = document.getElementById("currentAvatarMeta");
const syncCurrentAvatarBtn = document.getElementById("syncCurrentAvatarBtn");
const currentAvatarDetailBtn = document.getElementById("currentAvatarDetailBtn");
const currentAvatarLinkEl = document.getElementById("currentAvatarLink");

const keywordPanelEl = document.getElementById("keywordPanel");
const toggleKeywordPanelBtn = document.getElementById("toggleKeywordPanelBtn");
const keywordPanelTitleTextEl = document.getElementById("keywordPanelTitleText");
const keywordPanelSummaryEl = document.getElementById("keywordPanelSummary");
const keywordInputEl = document.getElementById("keywordInput");
const addKeywordBtn = document.getElementById("addKeywordBtn");
const copyKwPngBtn = document.getElementById("copyKwPngBtn");
const saveKwPngBtn = document.getElementById("saveKwPngBtn");
const keywordChipsEl = document.getElementById("keywordChips");
const keywordSuggestionsEl = document.getElementById("keywordSuggestions");
const keywordChartEl = document.getElementById("keywordChart");

const trendPanelEl = document.getElementById("trendPanel");
const toggleTrendPanelBtn = document.getElementById("toggleTrendPanelBtn");
const trendPanelTitleTextEl = document.getElementById("trendPanelTitleText");
const trendPanelSummaryEl = document.getElementById("trendPanelSummary");
const trendGranularitySelectEl = document.getElementById("trendGranularitySelect");
const trendMetricSelectEl = document.getElementById("trendMetricSelect");
const trendFilterSyncCheckboxEl = document.getElementById("trendFilterSyncCheckbox");
const trendFilterSyncLabelEl = document.getElementById("trendFilterSyncLabel");
const copyTrendPngBtn = document.getElementById("copyTrendPngBtn");
const saveTrendPngBtn = document.getElementById("saveTrendPngBtn");
const trendLegendEl = document.getElementById("trendLegend");
const trendLegendBarTextEl = document.getElementById("trendLegendBarText");
const trendLegendLineTextEl = document.getElementById("trendLegendLineText");
const trendLegendHintTextEl = document.getElementById("trendLegendHintText");
const trendCanvasWrapEl = document.getElementById("trendCanvasWrap");
const trendCanvasEl = document.getElementById("trendCanvas");
const trendTooltipEl = document.getElementById("trendTooltip");
const trendEmptyEl = document.getElementById("trendEmpty");

const resultCountEl = document.getElementById("resultCount");
const selectModeBtn = document.getElementById("selectModeBtn");
const viewModeBtns = document.querySelectorAll(".view-mode-btn");
const bulkBarEl = document.getElementById("bulkBar");
const bulkCountEl = document.getElementById("bulkCount");
const selectAllFilteredBtn = document.getElementById("selectAllFilteredBtn");
const clearSelectionBtn = document.getElementById("clearSelectionBtn");
const bulkCopyIdsBtn = document.getElementById("bulkCopyIdsBtn");
const bulkCsvBtn = document.getElementById("bulkCsvBtn");
const bulkOpenTabsBtn = document.getElementById("bulkOpenTabsBtn");
const bulkTagInputEl = document.getElementById("bulkTagInput");
const bulkAddTagBtn = document.getElementById("bulkAddTagBtn");
const bulkRemoveTagBtn = document.getElementById("bulkRemoveTagBtn");
const bulkStatusEl = document.getElementById("bulkStatus");
const bulkTagSuggestionsEl = document.getElementById("bulkTagSuggestions");
const bulkNoteInputEl = document.getElementById("bulkNoteInput");
const bulkAppendNoteBtn = document.getElementById("bulkAppendNoteBtn");
const bulkClearNoteBtn = document.getElementById("bulkClearNoteBtn");

const gridEl = document.getElementById("grid");
const loadMoreWrapEl = document.getElementById("loadMoreWrap");
const loadMoreBtn = document.getElementById("loadMoreBtn");

const avatarModalEl = document.getElementById("avatarModal");
const modalTitleEl = document.getElementById("modalTitle");
const modalPrevBtn = document.getElementById("modalPrevBtn");
const modalNextBtn = document.getElementById("modalNextBtn");
const modalCloseBtn = document.getElementById("modalCloseBtn");
const modalImageWrapEl = document.getElementById("modalImageWrap");
const modalBadgesEl = document.getElementById("modalBadges");
const modalDescEl = document.getElementById("modalDesc");
const modalIdLabelEl = document.getElementById("modalIdLabel");
const modalUpdatedLabelEl = document.getElementById("modalUpdatedLabel");
const modalCreatedLabelEl = document.getElementById("modalCreatedLabel");
const modalTagsLabelEl = document.getElementById("modalTagsLabel");
const modalNoteLabelEl = document.getElementById("modalNoteLabel");
const modalIdEl = document.getElementById("modalId");
const modalUpdatedEl = document.getElementById("modalUpdated");
const modalCreatedEl = document.getElementById("modalCreated");
const modalSizeLabelEl = document.getElementById("modalSizeLabel");
const modalSizeValueEl = document.getElementById("modalSizeValue");
const modalCheckSizeBtn = document.getElementById("modalCheckSizeBtn");
const modalTagsInputEl = document.getElementById("modalTagsInput");
const modalNoteInputEl = document.getElementById("modalNoteInput");
const modalSaveStatusEl = document.getElementById("modalSaveStatus");
const modalClearNoteBtn = document.getElementById("modalClearNoteBtn");
const modalCopyIdBtn = document.getElementById("modalCopyIdBtn");
const modalWearBtn = document.getElementById("modalWearBtn");
const modalPageLinkEl = document.getElementById("modalPageLink");

const openTagManagerBtn = document.getElementById("openTagManagerBtn");
const tagManagerModalEl = document.getElementById("tagManagerModal");
const tagManagerTitleEl = document.getElementById("tagManagerTitle");
const closeTagManagerBtn = document.getElementById("closeTagManagerBtn");
const closeTagManagerFooterBtn = document.getElementById("closeTagManagerFooterBtn");
const tagManagerTabBtns = document.querySelectorAll(".tag-manager-tab");
const tabTagsBtn = document.getElementById("tabTagsBtn");
const tabRulesBtn = document.getElementById("tabRulesBtn");
const tagManagerTagsPaneEl = document.getElementById("tagManagerTagsPane");
const tagManagerRulesPaneEl = document.getElementById("tagManagerRulesPane");
const tagManagerSummaryEl = document.getElementById("tagManagerSummary");
const tagManagerSelectAllBtn = document.getElementById("tagManagerSelectAllBtn");
const tagManagerBulkDeleteBtn = document.getElementById("tagManagerBulkDeleteBtn");
const tagManagerListEl = document.getElementById("tagManagerList");
const ruleKeywordsLabelEl = document.getElementById("ruleKeywordsLabel");
const ruleTagsLabelEl = document.getElementById("ruleTagsLabel");
const ruleKeywordsInputEl = document.getElementById("ruleKeywordsInput");
const ruleTagsInputEl = document.getElementById("ruleTagsInput");
const addAutoRuleBtn = document.getElementById("addAutoRuleBtn");
const autoRunRulesCheckboxEl = document.getElementById("autoRunRulesCheckbox");
const autoRunRulesLabelEl = document.getElementById("autoRunRulesLabel");
const importKeywordsToRulesBtn = document.getElementById("importKeywordsToRulesBtn");
const runAllRulesBtn = document.getElementById("runAllRulesBtn");
const autoRuleListEl = document.getElementById("autoRuleList");
const tagManagerStatusEl = document.getElementById("tagManagerStatus");

const undoToastEl = document.getElementById("undoToast");
const undoToastMsgEl = document.getElementById("undoToastMsg");
const undoToastBtn = document.getElementById("undoToastBtn");
const undoToastCloseBtn = document.getElementById("undoToastCloseBtn");

const darkModeQuery = window.matchMedia("(prefers-color-scheme: dark)");

// =============================================================================
// アプリケーション状態
// =============================================================================
let allAvatars = [];
let filteredAvatars = [];
let visibleLimit = PAGE_SIZE;
let lastCacheFetchedAt = "";
let cacheOwnerId = "";
let downloadSizes = {};
let checkingSizeId = "";
let sizeCheckError = null;
let sizeBatch = null;
let sizeFilterCandidates = null;

let themeMode = "system"; // "system" | "light" | "dark"
let currentLang = "ja";   // "ja" | "en"

let favoriteMap = {};        // { [avatarId]: string[] }
let favoriteGroups = {};     // { [groupName]: displayName }
let currentAvatarId = "";
let changingAvatarId = "";
let currentAvatarInfo = null; // { id, name, thumbnailUrl }

let savedKeywords = [];
let activeKeywordFilters = new Set();
let keywordMatchMode = "or";
let isKeywordPanelCollapsed = false;
let lastKeywordChartRows = [];

let isTrendPanelCollapsed = false;
let trendGranularity = "month"; // "month" | "year"
let trendMetric = "both";       // "both" | "added" | "cumulative"
let trendUseFiltered = false;
let lastTrendSeries = [];
let trendHitBoxes = [];
let hoveredTrendIdx = -1;

let viewMode = "standard";

let avatarNotes = {};
let autoTagRules = [];
let autoRunRulesOnRefresh = true;

let isSelectMode = false;
let selectedAvatarIds = new Set();
let lastSelectedIndex = -1;
let bulkStatusTimer = null;

let activeModalIndex = -1;
let activeModalAvatarId = null;
let noteSaveVersion = 0;

let isTagManagerOpen = false;
let activeTagManagerTab = "tags";
let selectedManageTags = new Set();
let tagManagerStatusTimer = null;

let notesUndoStack = [];
let undoToastTimer = null;

// =============================================================================
// テーマ & 多言語（日本語 / English）
// =============================================================================
const I18N = {
  ja: {
    themeSystem: "テーマ: システム",
    themeLight: "テーマ: ライト",
    themeDark: "テーマ: ダーク",
    refresh: "最新を取得",
    csvExport: "CSV出力",
    jsonExport: "JSON保存",
    jsonImport: "JSON復元",
    searchPlaceholder: "名前・説明・ID・タグ・メモ・お気に入りで検索...",
    statusAll: "公開状態: すべて",
    statusPublic: "Publicのみ",
    statusPrivate: "Privateのみ",
    platformAll: "プラットフォーム: すべて",
    platformPC: "PC対応",
    platformAndroid: "Android / Quest対応",
    platformIOS: "iOS対応",
    unityAll: "Unity: すべて",
    yearAll: "作成年: すべて",
    yearItem: (y, c) => `${y}年 (${c})`,
    staleAll: "未更新期間: すべて",
    stale180: "半年以上未更新",
    stale365: "1年以上未更新",
    stale730: "2年以上未更新",
    favAll: "Favorite: すべて",
    favOnly: (c) => `★ お気に入りのみ (${c})`,
    favNone: (c) => `お気に入り外のみ (${c})`,
    tagAll: "タグ: すべて",
    tagHasMeta: (c) => `メモ・タグあり (${c})`,
    manageTags: "タグ管理",
    sortUpdatedDesc: "更新日が新しい順",
    sortUpdatedAsc: "更新日が古い順",
    sortCreatedDesc: "作成日が新しい順",
    sortCreatedAsc: "作成日が古い順",
    sortNameAsc: "名前順 (A→Z)",
    sortNameDesc: "名前順 (Z→A)",
    reset: "リセット",
    currentAvatarHeading: "現在着用中のアバター",
    currentAvatarNotFetched: "未取得",
    currentAvatarPrompt: "未取得（「最新を取得」または「現在状態を確認」を実行）",
    currentAvatarOutside: "自分のアップロード一覧外のアバター",
    currentAvatarNoFav: "お気に入り未登録",
    syncCurrent: "現在状態を確認",
    checking: "確認中...",
    viewDetail: "詳細を見る",
    officialPage: "公式ページ",
    trendTitle: "アップロード推移グラフ",
    granMonth: "月別",
    granYear: "年別",
    metricBoth: "追加数 ＋ 累計",
    metricAdded: "追加数のみ（棒）",
    metricCum: "累計数のみ（折れ線）",
    syncFilters: "フィルタ反映",
    copyPng: "画像コピー",
    savePng: "PNG保存",
    copiedPng: "コピー済！",
    legendBar: "期間ごとの追加数（左軸）",
    legendLine: "累計アバター数（右軸）",
    legendHint: "※ グラフをクリックすると該当の作成年で絞り込めます",
    trendEmpty: "作成日時データがあるアバターがありません。",
    trendTooltip: (label, added, cum) => `${label}：追加 ${added}体 / 累計 ${cum}体`,
    trendSummary: (scope, gran, first, last, total) => `(${scope}・${gran} / ${first}〜${last} / 計${total}体)`,
    scopeFiltered: "フィルタ中",
    scopeAll: "全期間",
    noData: "(データなし)",
    kwTitle: "キーワード別集計",
    kwPlaceholder: "例: しなの, Shinano（カンマ区切りで表記ゆれ登録）",
    add: "追加",
    kwEmpty: "キーワードを登録すると、名前・Description・メモ・タグに含まれる体数を自動集計します（カンマ区切りで表記ゆれを合算できます）。",
    unclassified: "未分類",
    suggestLabel: "候補（クリックで追加）:",
    condAnd: "条件: AND",
    condOr: "条件: OR",
    clearSelectionCount: (n) => `選択解除 (${n})`,
    selectMode: "複数選択",
    selectDone: "選択終了",
    viewStandard: "標準",
    viewCompact: "コンパクト",
    bulkSelected: (n) => `選択中: ${n}体`,
    selectAllFiltered: "該当を全選択",
    clearSelection: "選択解除",
    bulkCopyIds: "IDを一括コピー",
    bulkCsv: "選択分をCSV出力",
    bulkOpenTabs: "公式ページを開く",
    bulkTagPlaceholder: "タグをカンマ区切りで入力（例: 冬服, 改変予定）",
    bulkAddTag: "タグを一括追加",
    bulkRemoveTag: "タグを一括削除",
    bulkNotePlaceholder: "個人メモへ追記する定型文を入力（例: 2026年冬イベント用 / 要ライト調整）",
    bulkAppendNote: "メモを一括追記",
    bulkClearNote: "メモを一括クリア",
    bulkExistingTags: "既存タグ（クリックでセット）:",
    wearing: "着用中",
    wear: "着替える",
    switching: "切替中...",
    modalWearBtn: "このアバターに着替える",
    copyId: "IDコピー",
    copiedShort: "コピー済",
    failedShort: "失敗",
    hasNote: "メモあり",
    cardDates: (u, c) => `更新 ${u || "-"} / 作成 ${c || "-"}`,
    noCache: "キャッシュなし",
    metaSummary: (n, d) => `合計 ${n} 体 / 最終取得: ${d}`,
    emptyNoCache: "アバターデータがありません。右上の「最新を取得」または「JSON復元」を実行してください。",
    emptyNoMatch: "条件に一致するアバターが見つかりませんでした。",
    resultPartial: (f, s, t) => `${f} 件中 ${s} 件を表示（全 ${t} 体）`,
    resultAll: (f, t) => `${f} 件を表示（全 ${t} 体）`,
    loadMore: (r) => `さらに表示（残り ${r} 件）`,
    modalIdLabel: "アバターID",
    modalUpdatedLabel: "更新日時",
    modalCreatedLabel: "作成日時",
    modalSizeLabel: "ダウンロード容量",
    modalCheckSize: "容量を確認",
    modalSizeUnchecked: "未確認",
    modalSizeUnavailable: "容量情報を取得できません",
    modalSizeUnknown: "不明",
    modalSizeNeedsList: "「最新を取得」してから確認できます。",
    sizeBatchStart: "表示分の容量を確認",
    sizeBatchCandidates: (n) => `候補の容量を確認（${n}体）`,
    sizeBatchStop: "容量確認を停止",
    sizeBatchRunning: (done, total) => `容量を確認中（${done}/${total}体）`,
    sizeBatchDone: (done, total) => `容量の確認が完了（${done}/${total}体）`,
    sizeBatchStopping: (done, total) => `容量確認を停止中（${done}/${total}体）`,
    sizeBatchStopped: (done, total) => `容量確認を停止しました（${done}/${total}体）`,
    sizeBatchError: (done, total, reason) => `容量確認を中断しました（${done}/${total}体）。${reason}`,
    sizeRangeLabel: "容量 (MiB)",
    sizeRangeMin: "下限",
    sizeRangeMax: "上限",
    sizeRangeInvalid: "容量には0以上の数値を入力してください。",
    sizeRangeOrder: "容量の下限は上限以下にしてください。",
    sizeRangeScope: (platform) => `${platform}の容量で絞り込み`,
    sizeRangeAny: "いずれかのプラットフォーム",
    sizeRangePending: (n) => `容量未確認 ${n}体`,
    sizeRangeEmpty: "候補の容量を確認すると、範囲に合うアバターが表示されます。",
    modalTagsLabel: "カスタムタグ（カンマ区切り）",
    modalTagsPlaceholder: "例: メイン, 改変予定, 冬服",
    modalNoteLabel: "個人メモ",
    modalNotePlaceholder: "衣装の組み合わせ、改変メモ、使用シーンなど自由に記入...",
    modalAutoSave: "入力すると自動保存されます",
    modalSaved: "保存済み",
    modalSaving: "保存中...",
    modalSavedNow: "保存しました",
    modalCleared: "クリアしました",
    modalClearNote: "メモ・タグをクリア",
    modalCopyId: "IDをコピー",
    modalCopied: "コピーしました！",
    modalCopyFailed: "コピー失敗",
    modalWearing: "現在着用中",
    modalOpenPage: "VRChat公式ページを開く",
    modalNoDesc: "（Descriptionなし）",
    tagManagerTitle: "カスタムタグ管理",
    tabTags: "タグ一覧",
    tabRules: "自動タグ付けルール",
    selectAll: "すべて選択",
    deselectAll: "選択を解除",
    deleteSelectedTags: "選択したタグを削除",
    deleteSelectedTagsCount: (n) => `選択したタグを削除 (${n})`,
    ruleKeywordsLabel: "条件キーワード（カンマ区切りでOR）",
    ruleKeywordsPlaceholder: "例: しなの, Shinano",
    ruleTagsLabel: "付与するカスタムタグ（カンマ区切り）",
    ruleTagsPlaceholder: "例: しなの, メイン",
    addRule: "ルール追加",
    autoRunRulesLabel: "「最新を取得」時に有効なルールを自動適用",
    importKeywordsToRules: "集計キーワードを取込",
    runAllRules: "有効なルールを今すぐ実行",
    close: "閉じる",
    undo: "元に戻す",
    unit: "体"
  },
  en: {
    themeSystem: "Theme: System",
    themeLight: "Theme: Light",
    themeDark: "Theme: Dark",
    refresh: "Refresh",
    csvExport: "Export CSV",
    jsonExport: "Backup JSON",
    jsonImport: "Restore JSON",
    searchPlaceholder: "Search name, description, ID, tags, notes, favorites...",
    statusAll: "Status: All",
    statusPublic: "Public Only",
    statusPrivate: "Private Only",
    platformAll: "Platform: All",
    platformPC: "PC",
    platformAndroid: "Android / Quest",
    platformIOS: "iOS",
    unityAll: "Unity: All",
    yearAll: "Year: All",
    yearItem: (y, c) => `${y} (${c})`,
    staleAll: "Stale: All",
    stale180: "Not updated 6m+",
    stale365: "Not updated 1y+",
    stale730: "Not updated 2y+",
    favAll: "Favorite: All",
    favOnly: (c) => `★ Favorites Only (${c})`,
    favNone: (c) => `Non-Favorites (${c})`,
    tagAll: "Tag: All",
    tagHasMeta: (c) => `Has Note/Tag (${c})`,
    manageTags: "Manage Tags",
    sortUpdatedDesc: "Updated (Newest)",
    sortUpdatedAsc: "Updated (Oldest)",
    sortCreatedDesc: "Created (Newest)",
    sortCreatedAsc: "Created (Oldest)",
    sortNameAsc: "Name (A→Z)",
    sortNameDesc: "Name (Z→A)",
    reset: "Reset",
    currentAvatarHeading: "Current Avatar",
    currentAvatarNotFetched: "None",
    currentAvatarPrompt: "Not fetched yet (click Refresh or Check Current)",
    currentAvatarOutside: "Not in your uploaded avatars list",
    currentAvatarNoFav: "Not Favorited",
    syncCurrent: "Check Current",
    checking: "Checking...",
    viewDetail: "Details",
    officialPage: "Official Page",
    trendTitle: "Upload Trend Chart",
    granMonth: "Monthly",
    granYear: "Yearly",
    metricBoth: "Added + Cumulative",
    metricAdded: "Added Only (Bar)",
    metricCum: "Cumulative Only (Line)",
    syncFilters: "Sync Filters",
    copyPng: "Copy PNG",
    savePng: "Save PNG",
    copiedPng: "Copied!",
    legendBar: "Added per period (Left axis)",
    legendLine: "Cumulative total (Right axis)",
    legendHint: "* Click a bar/point to filter by that year",
    trendEmpty: "No avatars with creation date data.",
    trendTooltip: (label, added, cum) => `${label}: +${added} / Total ${cum}`,
    trendSummary: (scope, gran, first, last, total) => `(${scope} · ${gran} / ${first}–${last} / Total ${total})`,
    scopeFiltered: "Filtered",
    scopeAll: "All",
    noData: "(No data)",
    kwTitle: "Keyword Breakdown",
    kwPlaceholder: "e.g. Shinano, しなの (comma-separated aliases)",
    add: "Add",
    kwEmpty: "Add keywords to count avatars matching Name, Description, Notes, or Tags (comma-separated aliases supported).",
    unclassified: "Unclassified",
    suggestLabel: "Suggestions (click to add):",
    condAnd: "Match: AND",
    condOr: "Match: OR",
    clearSelectionCount: (n) => `Clear (${n})`,
    selectMode: "Select Mode",
    selectDone: "Done",
    viewStandard: "Standard",
    viewCompact: "Compact",
    bulkSelected: (n) => `Selected: ${n}`,
    selectAllFiltered: "Select All Filtered",
    clearSelection: "Clear",
    bulkCopyIds: "Copy IDs",
    bulkCsv: "Export Selected CSV",
    bulkOpenTabs: "Open Pages",
    bulkTagPlaceholder: "Enter tags separated by commas (e.g. Winter, WIP)",
    bulkAddTag: "Add Tags",
    bulkRemoveTag: "Remove Tags",
    bulkNotePlaceholder: "Enter note text to append to selected avatars...",
    bulkAppendNote: "Append Note",
    bulkClearNote: "Clear Notes",
    bulkExistingTags: "Existing Tags (click to toggle):",
    wearing: "Wearing",
    wear: "Change Into",
    switching: "Switching...",
    modalWearBtn: "Change Into Avatar",
    copyId: "Copy ID",
    copiedShort: "Copied",
    failedShort: "Failed",
    hasNote: "Note",
    cardDates: (u, c) => `Upd ${u || "-"} / Cre ${c || "-"}`,
    noCache: "No cache",
    metaSummary: (n, d) => `Total ${n} avatars / Last fetched: ${d}`,
    emptyNoCache: "No avatar data. Click 'Refresh' or 'Restore JSON' above.",
    emptyNoMatch: "No avatars match your current filters.",
    resultPartial: (f, s, t) => `Showing ${s} of ${f} matched (${t} total)`,
    resultAll: (f, t) => `Showing ${f} avatars (${t} total)`,
    loadMore: (r) => `Load More (${r} remaining)`,
    modalIdLabel: "Avatar ID",
    modalUpdatedLabel: "Updated At",
    modalCreatedLabel: "Created At",
    modalSizeLabel: "Download Size",
    modalCheckSize: "Check Size",
    modalSizeUnchecked: "Unchecked",
    modalSizeUnavailable: "Size information unavailable",
    modalSizeUnknown: "Unknown",
    modalSizeNeedsList: "Fetch the latest avatar list to check sizes.",
    sizeBatchStart: "Check Visible Sizes",
    sizeBatchCandidates: (n) => `Check Candidate Sizes (${n})`,
    sizeBatchStop: "Stop Size Check",
    sizeBatchRunning: (done, total) => `Checking sizes (${done}/${total})`,
    sizeBatchDone: (done, total) => `Size check complete (${done}/${total})`,
    sizeBatchStopping: (done, total) => `Stopping size check (${done}/${total})`,
    sizeBatchStopped: (done, total) => `Size check stopped (${done}/${total})`,
    sizeBatchError: (done, total, reason) => `Size check interrupted (${done}/${total}). ${reason}`,
    sizeRangeLabel: "Size (MiB)",
    sizeRangeMin: "Min",
    sizeRangeMax: "Max",
    sizeRangeInvalid: "Enter a size of zero or greater.",
    sizeRangeOrder: "Minimum size must be at most the maximum.",
    sizeRangeScope: (platform) => `Filtering by download size on ${platform}`,
    sizeRangeAny: "any platform",
    sizeRangePending: (n) => `${n} size checks pending`,
    sizeRangeEmpty: "Check candidate sizes to see which avatars are in range.",
    modalTagsLabel: "Custom Tags (comma-separated)",
    modalTagsPlaceholder: "e.g. Main, WIP, Winter",
    modalNoteLabel: "Personal Note",
    modalNotePlaceholder: "Write outfit notes, edit memos, usage info...",
    modalAutoSave: "Changes are saved automatically",
    modalSaved: "Saved",
    modalSaving: "Saving...",
    modalSavedNow: "Saved!",
    modalCleared: "Cleared",
    modalClearNote: "Clear Note & Tags",
    modalCopyId: "Copy ID",
    modalCopied: "Copied!",
    modalCopyFailed: "Copy failed",
    modalWearing: "Currently Wearing",
    modalOpenPage: "Open on VRChat",
    modalNoDesc: "(No description)",
    tagManagerTitle: "Custom Tag Manager",
    tabTags: "Tag List",
    tabRules: "Auto-Tag Rules",
    selectAll: "Select All",
    deselectAll: "Deselect All",
    deleteSelectedTags: "Delete Selected",
    deleteSelectedTagsCount: (n) => `Delete Selected (${n})`,
    ruleKeywordsLabel: "Condition Keywords (comma-separated OR)",
    ruleKeywordsPlaceholder: "e.g. Shinano, しなの",
    ruleTagsLabel: "Tags to Apply (comma-separated)",
    ruleTagsPlaceholder: "e.g. Shinano, Main",
    addRule: "Add Rule",
    autoRunRulesLabel: "Auto-apply enabled rules on Refresh",
    importKeywordsToRules: "Import Keywords",
    runAllRules: "Run Enabled Rules",
    close: "Close",
    undo: "Undo",
    unit: ""
  }
};

const t = (key, ...args) => {
  const dict = I18N[currentLang] || I18N.ja;
  const val = dict[key];
  return typeof val === "function" ? val(...args) : (val ?? key);
};

const isDarkThemeActive = () => {
  if (themeMode === "dark") return true;
  if (themeMode === "light") return false;
  return darkModeQuery.matches;
};

const applyThemeMode = () => {
  if (themeMode === "system") {
    document.documentElement.removeAttribute("data-theme");
  } else {
    document.documentElement.setAttribute("data-theme", themeMode);
  }
  themeSelectEl.value = themeMode;
  if (!isTrendPanelCollapsed && lastTrendSeries.length > 0) {
    renderTrendPanel();
  }
};

const applyLanguage = () => {
  document.documentElement.lang = currentLang;
  langSelectEl.value = currentLang;

  // テーマ選択肢
  themeSelectEl.options[0].textContent = t("themeSystem");
  themeSelectEl.options[1].textContent = t("themeLight");
  themeSelectEl.options[2].textContent = t("themeDark");

  // ヘッダーボタン
  refreshBtn.textContent = t("refresh");
  csvBtn.textContent = t("csvExport");
  exportJsonBtn.textContent = t("jsonExport");
  importJsonBtn.textContent = t("jsonImport");

  // 検索・フィルタ
  searchInputEl.placeholder = t("searchPlaceholder");
  statusFilterEl.options[0].textContent = t("statusAll");
  statusFilterEl.options[1].textContent = t("statusPublic");
  statusFilterEl.options[2].textContent = t("statusPrivate");
  platformFilterEl.options[0].textContent = t("platformAll");
  platformFilterEl.options[1].textContent = t("platformPC");
  platformFilterEl.options[2].textContent = t("platformAndroid");
  platformFilterEl.options[3].textContent = t("platformIOS");
  sizeRangeLabelEl.textContent = t("sizeRangeLabel");
  sizeMinInputEl.placeholder = t("sizeRangeMin");
  sizeMaxInputEl.placeholder = t("sizeRangeMax");
  sizeMinInputEl.setAttribute("aria-label", `${t("sizeRangeLabel")} ${t("sizeRangeMin")}`);
  sizeMaxInputEl.setAttribute("aria-label", `${t("sizeRangeLabel")} ${t("sizeRangeMax")}`);
  staleFilterEl.options[0].textContent = t("staleAll");
  staleFilterEl.options[1].textContent = t("stale180");
  staleFilterEl.options[2].textContent = t("stale365");
  staleFilterEl.options[3].textContent = t("stale730");
  openTagManagerBtn.textContent = t("manageTags");
  sortSelectEl.options[0].textContent = t("sortUpdatedDesc");
  sortSelectEl.options[1].textContent = t("sortUpdatedAsc");
  sortSelectEl.options[2].textContent = t("sortCreatedDesc");
  sortSelectEl.options[3].textContent = t("sortCreatedAsc");
  sortSelectEl.options[4].textContent = t("sortNameAsc");
  sortSelectEl.options[5].textContent = t("sortNameDesc");
  resetFiltersBtn.textContent = t("reset");

  // 現在着用中バー
  currentAvatarHeadingEl.textContent = t("currentAvatarHeading");
  syncCurrentAvatarBtn.textContent = t("syncCurrent");
  currentAvatarDetailBtn.textContent = t("viewDetail");
  currentAvatarLinkEl.textContent = t("officialPage");

  // 推移グラフパネル
  trendPanelTitleTextEl.textContent = t("trendTitle");
  trendGranularitySelectEl.options[0].textContent = t("granMonth");
  trendGranularitySelectEl.options[1].textContent = t("granYear");
  trendMetricSelectEl.options[0].textContent = t("metricBoth");
  trendMetricSelectEl.options[1].textContent = t("metricAdded");
  trendMetricSelectEl.options[2].textContent = t("metricCum");
  trendFilterSyncLabelEl.textContent = t("syncFilters");
  copyTrendPngBtn.textContent = t("copyPng");
  saveTrendPngBtn.textContent = t("savePng");
  trendLegendBarTextEl.textContent = t("legendBar");
  trendLegendLineTextEl.textContent = t("legendLine");
  trendLegendHintTextEl.textContent = t("legendHint");
  trendEmptyEl.textContent = t("trendEmpty");

  // キーワードパネル
  keywordPanelTitleTextEl.textContent = t("kwTitle");
  keywordInputEl.placeholder = t("kwPlaceholder");
  addKeywordBtn.textContent = t("add");
  copyKwPngBtn.textContent = t("copyPng");
  saveKwPngBtn.textContent = t("savePng");

  // 表示切替・一括操作バー
  viewModeBtns.forEach((btn) => {
    btn.textContent = btn.dataset.view === "compact" ? t("viewCompact") : t("viewStandard");
  });
  selectAllFilteredBtn.textContent = t("selectAllFiltered");
  clearSelectionBtn.textContent = t("clearSelection");
  bulkCopyIdsBtn.textContent = t("bulkCopyIds");
  bulkCsvBtn.textContent = t("bulkCsv");
  bulkOpenTabsBtn.textContent = t("bulkOpenTabs");
  bulkTagInputEl.placeholder = t("bulkTagPlaceholder");
  bulkAddTagBtn.textContent = t("bulkAddTag");
  bulkRemoveTagBtn.textContent = t("bulkRemoveTag");
  bulkNoteInputEl.placeholder = t("bulkNotePlaceholder");
  bulkAppendNoteBtn.textContent = t("bulkAppendNote");
  bulkClearNoteBtn.textContent = t("bulkClearNote");

  // 詳細モーダル
  modalIdLabelEl.textContent = t("modalIdLabel");
  modalUpdatedLabelEl.textContent = t("modalUpdatedLabel");
  modalCreatedLabelEl.textContent = t("modalCreatedLabel");
  modalTagsLabelEl.textContent = t("modalTagsLabel");
  modalTagsInputEl.placeholder = t("modalTagsPlaceholder");
  modalNoteLabelEl.textContent = t("modalNoteLabel");
  modalNoteInputEl.placeholder = t("modalNotePlaceholder");
  modalClearNoteBtn.textContent = t("modalClearNote");
  modalCopyIdBtn.textContent = t("modalCopyId");
  modalPageLinkEl.textContent = t("modalOpenPage");

  // タグ管理モーダル
  tagManagerTitleEl.textContent = t("tagManagerTitle");
  tabTagsBtn.textContent = t("tabTags");
  tabRulesBtn.textContent = t("tabRules");
  ruleKeywordsLabelEl.textContent = t("ruleKeywordsLabel");
  ruleKeywordsInputEl.placeholder = t("ruleKeywordsPlaceholder");
  ruleTagsLabelEl.textContent = t("ruleTagsLabel");
  ruleTagsInputEl.placeholder = t("ruleTagsPlaceholder");
  addAutoRuleBtn.textContent = t("addRule");
  autoRunRulesLabelEl.textContent = t("autoRunRulesLabel");
  importKeywordsToRulesBtn.textContent = t("importKeywordsToRules");
  runAllRulesBtn.textContent = t("runAllRules");
  closeTagManagerFooterBtn.textContent = t("close");
  undoToastBtn.textContent = t("undo");
  document.getElementById("retryStorageBtn").textContent = currentLang === "en" ? "Retry save" : "保存を再試行";
  document.getElementById("rollbackRestoreBtn").textContent = currentLang === "en" ? "Undo last restore" : "復元前のデータに戻す";
  document.getElementById("deleteLocalDataBtn").textContent = currentLang === "en" ? "Delete local data" : "ローカルデータを削除";
  fetchJobUi.render();

  // 動的テキストを再描画
  populateUnityFilter(allAvatars);
  populateYearFilter(allAvatars);
  populateFavoriteFilter();
  populateTagFilter();
  renderCurrentAvatarBanner();
  updateMetaInfoText();
  if (isTagManagerOpen) {
    renderTagManagerList();
    renderAutoRuleList();
  }
  if (activeModalAvatarId) renderAvatarModal();
};

const updateMetaInfoText = () => {
  metaInfoEl.classList.remove("error");
  if (allAvatars.length > 0) {
    const fetchedStr = lastCacheFetchedAt ? formatDate(lastCacheFetchedAt) : "-";
    metaInfoEl.textContent = t("metaSummary", allAvatars.length, fetchedStr);
  } else {
    metaInfoEl.textContent = t("noCache");
  }
};

// =============================================================================
// ユーティリティ
// =============================================================================
const getAvatarPageUrl = (id) => `https://vrchat.com/home/avatar/${encodeURIComponent(id)}`;

const formatDate = (isoStr) => {
  if (!isoStr) return "";
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString(currentLang === "en" ? "en-US" : "ja-JP", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
};

const formatShortDate = (isoStr) => {
  if (!isoStr) return "";
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(currentLang === "en" ? "en-US" : "ja-JP", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  });
};

const escapeCsv = S.escapeCsv;

const setSelectValueIfExists = (selectEl, value) => {
  if (!value) {
    selectEl.value = "all";
    return;
  }
  const exists = [...selectEl.options].some((opt) => opt.value === value);
  selectEl.value = exists ? value : "all";
};

const createThumbPlaceholder = () => {
  const div = document.createElement("div");
  div.className = "thumb-placeholder";
  div.textContent = "No Image";
  return div;
};

const parseCommaSeparatedUnique = (rawText) => {
  const seen = new Set();
  const list = [];
  for (const part of String(rawText || "").split(/[,、]/)) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const lower = trimmed.toLowerCase();
    if (seen.has(lower)) continue;
    seen.add(lower);
    list.push(trimmed);
  }
  return list;
};

const parseKeywordTerms = parseCommaSeparatedUnique;
const parseCustomTags = parseCommaSeparatedUnique;

// =============================================================================
// 正規化・ストレージ永続化
// =============================================================================
const normalizeKeywords = (rawList) => {
  if (!Array.isArray(rawList)) return [];
  const result = [];
  const labelSeen = new Set();

  for (const item of rawList) {
    let label = "";
    let terms = [];

    if (typeof item === "string") {
      terms = parseKeywordTerms(item);
      label = terms[0] || "";
    } else if (item && typeof item === "object") {
      const rawTerms = Array.isArray(item.terms) ? item.terms : [];
      terms = parseKeywordTerms([item.label, ...rawTerms].filter(Boolean).join(","));
      label = typeof item.label === "string" && item.label.trim()
        ? item.label.trim()
        : (terms[0] || "");
    }

    if (!label || terms.length === 0) continue;
    const lowerLabel = label.toLowerCase();
    if (labelSeen.has(lowerLabel)) continue;
    labelSeen.add(lowerLabel);
    result.push({ label, terms });
  }
  return result;
};

const normalizeAvatarNotes = (rawNotes) => {
  if (!rawNotes || typeof rawNotes !== "object" || Array.isArray(rawNotes)) {
    return {};
  }
  const normalized = {};
  for (const [id, entry] of Object.entries(rawNotes)) {
    if (!id || !entry || typeof entry !== "object") continue;
    const note = typeof entry.note === "string" ? entry.note.trim() : "";
    const tags = Array.isArray(entry.tags)
      ? parseCustomTags(entry.tags.join(","))
      : parseCustomTags(entry.tags);
    if (note || tags.length > 0) {
      normalized[id] = { note, tags };
    }
  }
  return normalized;
};

const normalizeAutoTagRulesConfig = (raw) => {
  const defaultConfig = { rules: [], autoRunOnRefresh: true };
  if (!raw || typeof raw !== "object") return defaultConfig;

  const rawRules = Array.isArray(raw)
    ? raw
    : (Array.isArray(raw.rules) ? raw.rules : []);
  const autoRunOnRefresh = typeof raw.autoRunOnRefresh === "boolean"
    ? raw.autoRunOnRefresh
    : true;

  const rules = [];
  for (const item of rawRules) {
    if (!item || typeof item !== "object") continue;
    const keywords = Array.isArray(item.keywords)
      ? parseKeywordTerms(item.keywords.join(","))
      : parseKeywordTerms(item.keywords);
    const tags = Array.isArray(item.tags)
      ? parseCustomTags(item.tags.join(","))
      : parseCustomTags(item.tags);
    if (keywords.length === 0 || tags.length === 0) continue;

    rules.push({
      id: typeof item.id === "string" && item.id
        ? item.id
        : `rule_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      keywords,
      tags,
      enabled: item.enabled !== false
    });
  }
  return { rules, autoRunOnRefresh };
};

const getAvatarMeta = (avatarId) => {
  const entry = avatarNotes[avatarId];
  return {
    note: entry && typeof entry.note === "string" ? entry.note : "",
    tags: entry && Array.isArray(entry.tags) ? entry.tags : []
  };
};

const storageWriter = S.createStorageWriter({
  set: (values) => chrome.storage.local.set(values),
  onError: (error) => {
    document.getElementById("storageErrorBanner").hidden = false;
    document.getElementById("storageErrorText").textContent = currentLang === "en"
      ? "Changes are not saved. Retry or export JSON before closing. " + error.message
      : "変更を保存できませんでした。再試行するか、閉じる前にJSON保存してください。 " + error.message;
  },
  onSuccess: (remaining) => { if (!remaining) document.getElementById("storageErrorBanner").hidden = true; }
});
const persistKeywords = () => storageWriter.save(KEYWORDS_KEY, savedKeywords);

const persistAvatarNotes = () => storageWriter.save(NOTES_KEY, avatarNotes);

const persistAutoTagRules = () => storageWriter.save(AUTO_TAG_RULES_KEY, {
  rules: autoTagRules, autoRunOnRefresh: autoRunRulesOnRefresh
});

const saveDashboardState = async () => {
  const range = readSizeRange();
  const state = {
    theme: themeMode,
    lang: currentLang,
    search: searchInputEl.value,
    status: statusFilterEl.value,
    platform: platformFilterEl.value,
    sizeMinMiB: range.error ? null : range.min,
    sizeMaxMiB: range.error ? null : range.max,
    unity: unityFilterEl.value,
    year: yearFilterEl.value,
    stale: staleFilterEl.value,
    favorite: favoriteFilterEl.value,
    tag: tagFilterEl.value,
    sort: sortSelectEl.value,
    keywordFilters: [...activeKeywordFilters],
    keywordMatchMode,
    keywordPanelCollapsed: isKeywordPanelCollapsed,
    trendPanelCollapsed: isTrendPanelCollapsed,
    trendGranularity,
    trendMetric,
    trendUseFiltered,
    viewMode
  };
  await storageWriter.save(STATE_KEY, state);
};

// =============================================================================
// Undo機能
// =============================================================================
const cloneAvatarNotes = (notes) => {
  const cloned = {};
  for (const [id, entry] of Object.entries(notes || {})) {
    cloned[id] = {
      note: entry && typeof entry.note === "string" ? entry.note : "",
      tags: entry && Array.isArray(entry.tags) ? [...entry.tags] : []
    };
  }
  return cloned;
};

const hideUndoToast = () => {
  clearTimeout(undoToastTimer);
  undoToastTimer = null;
  undoToastEl.classList.remove("open");
};

const showUndoToast = (message, { showUndoButton = true } = {}) => {
  undoToastMsgEl.textContent = message;
  undoToastBtn.hidden = !showUndoButton;
  undoToastEl.classList.add("open");

  clearTimeout(undoToastTimer);
  undoToastTimer = setTimeout(() => {
    undoToastEl.classList.remove("open");
  }, showUndoButton ? 10000 : 3000);
};

const recordNotesUndo = (prevNotes, prevTagFilter, label) => {
  notesUndoStack.push({ notes: prevNotes, tagFilter: prevTagFilter, label });
  if (notesUndoStack.length > MAX_UNDO_HISTORY) notesUndoStack.shift();
  showUndoToast(label, { showUndoButton: true });
};

const undoLastNotesAction = async () => {
  if (notesUndoStack.length === 0) return;

  const snapshot = notesUndoStack.pop();
  avatarNotes = cloneAvatarNotes(snapshot.notes);

  await persistAvatarNotes();
  populateTagFilter();
  setSelectValueIfExists(tagFilterEl, snapshot.tagFilter);
  saveDashboardState();
  renderGrid(true);

  if (isTagManagerOpen) {
    renderTagManagerList();
    renderAutoRuleList();
  }
  if (activeModalAvatarId) renderAvatarModal();

  if (notesUndoStack.length > 0) {
    showUndoToast(`「${snapshot.label}」を元に戻しました（残り${notesUndoStack.length}件）`, {
      showUndoButton: true
    });
  } else {
    showUndoToast(`「${snapshot.label}」を元に戻しました`, {
      showUndoButton: false
    });
  }
};

// =============================================================================
// フィルタ選択肢の動的生成
// =============================================================================
const populateUnityFilter = (avatars) => {
  const prev = unityFilterEl.value;
  const counts = new Map();
  for (const a of avatars) {
    const v = (a.unityVersion || "").trim();
    if (!v) continue;
    counts.set(v, (counts.get(v) || 0) + 1);
  }
  const sorted = [...counts.entries()].sort((a, b) => b[0].localeCompare(a[0], "en", { numeric: true }));

  unityFilterEl.textContent = "";
  const allOpt = document.createElement("option");
  allOpt.value = "all";
  allOpt.textContent = t("unityAll");
  unityFilterEl.appendChild(allOpt);

  for (const [ver, count] of sorted) {
    const opt = document.createElement("option");
    opt.value = ver;
    opt.textContent = `Unity ${ver} (${count})`;
    unityFilterEl.appendChild(opt);
  }
  setSelectValueIfExists(unityFilterEl, prev);
};

const populateYearFilter = (avatars) => {
  const prev = yearFilterEl.value;
  const counts = new Map();
  for (const a of avatars) {
    if (!a.created_at) continue;
    const year = new Date(a.created_at).getFullYear();
    if (!Number.isNaN(year)) {
      const key = String(year);
      counts.set(key, (counts.get(key) || 0) + 1);
    }
  }
  const sorted = [...counts.entries()].sort((a, b) => Number(b[0]) - Number(a[0]));

  yearFilterEl.textContent = "";
  const allOpt = document.createElement("option");
  allOpt.value = "all";
  allOpt.textContent = t("yearAll");
  yearFilterEl.appendChild(allOpt);

  for (const [year, count] of sorted) {
    const opt = document.createElement("option");
    opt.value = year;
    opt.textContent = t("yearItem", year, count);
    yearFilterEl.appendChild(opt);
  }
  setSelectValueIfExists(yearFilterEl, prev);
};

const populateTagFilter = () => {
  const prevValue = tagFilterEl.value;
  const tagCounts = new Map();
  let withMetaCount = 0;

  for (const avatar of allAvatars) {
    const meta = getAvatarMeta(avatar.id);
    if (meta.note || meta.tags.length > 0) withMetaCount++;
    for (const tag of meta.tags) {
      tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
    }
  }

  const sortedTags = [...tagCounts.entries()].sort((a, b) => {
    if (b[1] !== a[1]) return b[1] - a[1];
    return a[0].localeCompare(b[0], "ja");
  });

  tagFilterEl.textContent = "";

  const allOpt = document.createElement("option");
  allOpt.value = "all";
  allOpt.textContent = t("tagAll");
  tagFilterEl.appendChild(allOpt);

  if (withMetaCount > 0) {
    const metaOpt = document.createElement("option");
    metaOpt.value = HAS_NOTE_OR_TAG_FILTER;
    metaOpt.textContent = t("tagHasMeta", withMetaCount);
    tagFilterEl.appendChild(metaOpt);
  }

  for (const [tag, count] of sortedTags) {
    const opt = document.createElement("option");
    opt.value = tag;
    opt.textContent = `#${tag} (${count})`;
    tagFilterEl.appendChild(opt);
  }

  setSelectValueIfExists(tagFilterEl, prevValue);
};

// =============================================================================
// Favorite（お気に入り） & 現在着用中アバター & 着替え（Change Into Avatar）
// =============================================================================
const getAvatarFavoriteGroups = (avatarId) => {
  const list = favoriteMap && Array.isArray(favoriteMap[avatarId]) ? favoriteMap[avatarId] : [];
  return list;
};

const getFavoriteGroupLabel = (groupName) => {
  if (favoriteGroups && favoriteGroups[groupName]) return favoriteGroups[groupName];
  const m = String(groupName || "").match(/^avatars(\d+)$/i);
  if (m) return `Favorite ${m[1]}`;
  return String(groupName || "Favorite");
};

const populateFavoriteFilter = () => {
  const prevValue = favoriteFilterEl.value;
  let favCount = 0;
  const groupCounts = new Map();

  for (const avatar of allAvatars) {
    const groups = getAvatarFavoriteGroups(avatar.id);
    if (groups.length > 0) {
      favCount++;
      for (const g of groups) {
        groupCounts.set(g, (groupCounts.get(g) || 0) + 1);
      }
    }
  }

  favoriteFilterEl.textContent = "";

  const allOpt = document.createElement("option");
  allOpt.value = "all";
  allOpt.textContent = t("favAll");
  favoriteFilterEl.appendChild(allOpt);

  const favOnlyOpt = document.createElement("option");
  favOnlyOpt.value = "favorited";
  favOnlyOpt.textContent = t("favOnly", favCount);
  favoriteFilterEl.appendChild(favOnlyOpt);

  const nonFavOpt = document.createElement("option");
  nonFavOpt.value = "unfavorited";
  nonFavOpt.textContent = t("favNone", Math.max(0, allAvatars.length - favCount));
  favoriteFilterEl.appendChild(nonFavOpt);

  const sortedGroups = [...groupCounts.entries()].sort((a, b) => a[0].localeCompare(b[0], "en", { numeric: true }));
  for (const [groupName, count] of sortedGroups) {
    const opt = document.createElement("option");
    opt.value = `group:${groupName}`;
    opt.textContent = `★ ${getFavoriteGroupLabel(groupName)} (${count})`;
    favoriteFilterEl.appendChild(opt);
  }

  setSelectValueIfExists(favoriteFilterEl, prevValue);
};

const renderCurrentAvatarBanner = () => {
  currentAvatarThumbEl.textContent = "";

  if (!currentAvatarId) {
    currentAvatarThumbEl.textContent = t("currentAvatarNotFetched");
    currentAvatarNameEl.textContent = t("currentAvatarPrompt");
    currentAvatarDescEl.textContent = "";
    currentAvatarDescEl.hidden = true;
    currentAvatarMetaEl.textContent = "";
    currentAvatarDetailBtn.hidden = true;
    currentAvatarLinkEl.hidden = true;
    return;
  }

  const owned = allAvatars.find((a) => a.id === currentAvatarId);
  const name = (owned && owned.name) || (currentAvatarInfo && currentAvatarInfo.name) || currentAvatarId;
  const thumbUrl = (owned && (owned.thumbnailUrl || owned.imageUrl)) || (currentAvatarInfo && currentAvatarInfo.thumbnailUrl) || "";
  const desc = ((owned && owned.description) || (currentAvatarInfo && currentAvatarInfo.description) || "").trim();
  const releaseStatus = (owned && owned.releaseStatus) || (currentAvatarInfo && currentAvatarInfo.releaseStatus) || "";

  if (thumbUrl) {
    const img = document.createElement("img");
    img.src = thumbUrl;
    img.alt = name;
    img.referrerPolicy = "no-referrer";
    img.addEventListener("error", () => {
      currentAvatarThumbEl.textContent = "No Img";
    });
    currentAvatarThumbEl.appendChild(img);
  } else {
    currentAvatarThumbEl.textContent = "No Img";
  }

  currentAvatarNameEl.textContent = name;

  currentAvatarDescEl.textContent = desc || t("modalNoDesc");
  currentAvatarDescEl.title = desc;
  currentAvatarDescEl.hidden = false;

  currentAvatarMetaEl.textContent = "";
  if (releaseStatus) {
    const isPub = releaseStatus === "public";
    const statusBadge = document.createElement("span");
    statusBadge.className = `modal-status-badge ${isPub ? "public" : "private"}`;
    statusBadge.textContent = isPub ? "Public" : "Private";
    currentAvatarMetaEl.appendChild(statusBadge);
  }

  const favs = getAvatarFavoriteGroups(currentAvatarId);
  if (favs.length > 0) {
    for (const g of favs) {
      const chip = document.createElement("span");
      chip.className = "chip fav-chip";
      chip.textContent = `★ ${getFavoriteGroupLabel(g)}`;
      currentAvatarMetaEl.appendChild(chip);
    }
  } else {
    const noFavChip = document.createElement("span");
    noFavChip.className = "chip";
    noFavChip.textContent = t("currentAvatarNoFav");
    currentAvatarMetaEl.appendChild(noFavChip);
  }

  if (!owned) {
    const outsideChip = document.createElement("span");
    outsideChip.className = "chip";
    outsideChip.textContent = t("currentAvatarOutside");
    currentAvatarMetaEl.appendChild(outsideChip);
  }

  currentAvatarDetailBtn.hidden = !owned;
  currentAvatarLinkEl.href = getAvatarPageUrl(currentAvatarId);
  currentAvatarLinkEl.hidden = false;
};







const syncCurrentAvatarOnly = async () => {
  syncCurrentAvatarBtn.disabled = true;
  syncCurrentAvatarBtn.textContent = t("checking");
  try {
    applyCache(await S.rpc("SYNC_CURRENT"));
    renderGrid(true);
    if (activeModalAvatarId) renderAvatarModal();
  } catch (error) {
    showUndoToast(error.message, { showUndoButton: false });
  } finally {
    syncCurrentAvatarBtn.disabled = false;
    syncCurrentAvatarBtn.textContent = t("syncCurrent");
  }
};

const syncWearButtons = () => {
  for (const button of document.querySelectorAll(".wear-btn, #modalWearBtn")) {
    const id = button.dataset.avatarId;
    const wearing = id && id === currentAvatarId;
    button.disabled = Boolean(changingAvatarId || wearing || !id);
    button.textContent = id && id === changingAvatarId ? t("switching")
      : wearing ? t(button === modalWearBtn ? "modalWearing" : "wearing")
      : t(button === modalWearBtn ? "modalWearBtn" : "wear");
  }
};

const changeIntoAvatar = async (avatar) => {
  if (!avatar || !S.AVATAR_ID.test(avatar.id) || changingAvatarId) return;
  changingAvatarId = avatar.id;
  syncWearButtons();
  try {
    const result = await S.rpc("WEAR_AVATAR", { id: avatar.id });
    if (result.cache) applyCache(result.cache);
    renderGrid(true);
    if (activeModalAvatarId) renderAvatarModal();
    showUndoToast(result.verified
      ? (currentLang === "en" ? "Avatar selected." : "アバターの選択を確認しました。")
      : (currentLang === "en" ? "Change requested. Use Check Current to confirm before trying again."
        : "着替えを要求しました。再操作する前に「現在状態を確認」で反映を確認してください。"), { showUndoButton: false });
  } catch (error) {
    showUndoToast(error.message, { showUndoButton: false });
  } finally {
    changingAvatarId = "";
    syncWearButtons();
  }
};

// =============================================================================
// キーワード別集計パネル & 横棒グラフ & PNG出力
// =============================================================================
const avatarMatchesKeywordGroup = (avatar, group) => {
  const meta = getAvatarMeta(avatar.id);
  const target = [avatar.name, avatar.description, meta.note, meta.tags.join(" ")]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return group.terms.some((term) => target.includes(term.toLowerCase()));
};

const toggleKeywordFilter = (key) => {
  if (activeKeywordFilters.has(key)) activeKeywordFilters.delete(key);
  else activeKeywordFilters.add(key);
  renderGrid(false);
  saveDashboardState();
};

const applyKeywordPanelCollapsed = () => {
  keywordPanelEl.classList.toggle("collapsed", isKeywordPanelCollapsed);
  toggleKeywordPanelBtn.setAttribute("aria-expanded", String(!isKeywordPanelCollapsed));
};

const updateKeywordPanelSummary = () => {
  const parts = [];
  if (savedKeywords.length > 0) parts.push(`登録 ${savedKeywords.length}件`);
  if (activeKeywordFilters.size > 0) {
    const modeLabel = activeKeywordFilters.size >= 2 ? ` / ${keywordMatchMode.toUpperCase()}` : "";
    parts.push(`選択中 ${activeKeywordFilters.size}件${modeLabel}`);
  }
  keywordPanelSummaryEl.textContent = parts.length > 0 ? `(${parts.join("・")})` : "";
};

const applyViewMode = () => {
  const isCompact = viewMode === "compact";
  gridEl.classList.toggle("compact", isCompact);
  viewModeBtns.forEach((btn) => {
    const isActive = btn.dataset.view === viewMode;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-pressed", String(isActive));
  });
};

// =============================================================================
// アップロード推移グラフ（月別・年別・累計 & PNG出力）
// =============================================================================
const applyTrendPanelCollapsed = () => {
  trendPanelEl.classList.toggle("collapsed", isTrendPanelCollapsed);
  toggleTrendPanelBtn.setAttribute("aria-expanded", String(!isTrendPanelCollapsed));
};

const buildTrendSeries = (avatars, granularity) => {
  const dated = [];
  for (const a of avatars) {
    if (!a.created_at) continue;
    const d = new Date(a.created_at);
    if (Number.isNaN(d.getTime())) continue;
    dated.push(d);
  }
  if (dated.length === 0) return [];

  dated.sort((a, b) => a.getTime() - b.getTime());
  const first = dated[0];
  const last = dated[dated.length - 1];
  const counts = new Map();

  for (const d of dated) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const key = granularity === "year" ? String(y) : `${y}-${m}`;
    counts.set(key, (counts.get(key) || 0) + 1);
  }

  const series = [];
  let cumulative = 0;

  if (granularity === "year") {
    for (let y = first.getFullYear(); y <= last.getFullYear(); y++) {
      const key = String(y);
      const added = counts.get(key) || 0;
      cumulative += added;
      series.push({ key, label: `${y}年`, shortLabel: String(y), year: String(y), added, cumulative });
    }
  } else {
    let curY = first.getFullYear();
    let curM = first.getMonth();
    const endY = last.getFullYear();
    const endM = last.getMonth();

    while (curY < endY || (curY === endY && curM <= endM)) {
      const mStr = String(curM + 1).padStart(2, "0");
      const key = `${curY}-${mStr}`;
      const added = counts.get(key) || 0;
      cumulative += added;
      series.push({
        key,
        label: `${curY}年${Number(mStr)}月`,
        shortLabel: `${String(curY).slice(2)}/${mStr}`,
        year: String(curY),
        added,
        cumulative
      });
      curM++;
      if (curM >= 12) {
        curM = 0;
        curY++;
      }
    }
  }

  return series;
};

const getTrendTheme = () => {
  if (isDarkThemeActive()) {
    return {
      bg: "#1e1f22",
      title: "#e8eaed",
      subTitle: "#9aa0a6",
      grid: "#2e3138",
      axisText: "#9aa0a6",
      bar: "rgba(138, 180, 248, 0.72)",
      barHover: "#8ab4f8",
      line: "#81c995",
      area: "rgba(129, 201, 149, 0.16)",
      divider: "#353840"
    };
  }
  return {
    bg: "#ffffff",
    title: "#202124",
    subTitle: "#5f6368",
    grid: "#eceff1",
    axisText: "#5f6368",
    bar: "rgba(26, 115, 232, 0.72)",
    barHover: "#1a73e8",
    line: "#188038",
    area: "rgba(24, 128, 56, 0.12)",
    divider: "#e0e3e7"
  };
};

const drawTrendChartOnCanvas = (canvas, series, { width, height, scale, isExport = false, hoverIdx = -1 }) => {
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);

  const theme = getTrendTheme();
  const fontFamily = "system-ui, -apple-system, sans-serif";

  if (isExport) {
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, width, height);
  } else {
    ctx.clearRect(0, 0, width, height);
  }

  const headerOffset = isExport ? 52 : 8;
  const padLeft = 40;
  const padRight = trendMetric === "both" ? 44 : 18;
  const padTop = headerOffset + 12;
  const padBottom = 30;
  const plotW = Math.max(40, width - padLeft - padRight);
  const plotH = Math.max(40, height - padTop - padBottom);

  if (isExport) {
    const granLabel = trendGranularity === "year" ? "年別" : "月別";
    const metricLabel = trendMetric === "added" ? "追加数" : (trendMetric === "cumulative" ? "累計数" : "追加数・累計数");
    const todayStr = new Date().toLocaleDateString("ja-JP");
    const totalCount = series.length > 0 ? series[series.length - 1].cumulative : 0;

    ctx.fillStyle = theme.title;
    ctx.font = `600 15px ${fontFamily}`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillText(`VRChat Avatar アップロード推移（${granLabel} / ${metricLabel}）`, 20, 24);

    ctx.fillStyle = theme.subTitle;
    ctx.font = `12px ${fontFamily}`;
    ctx.textAlign = "right";
    ctx.fillText(`対象 ${totalCount}体 / ${todayStr}`, width - 20, 24);

    ctx.strokeStyle = theme.divider;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(20, 42);
    ctx.lineTo(width - 20, 42);
    ctx.stroke();
  }

  const maxAdded = Math.max(4, Math.ceil(Math.max(0, ...series.map((s) => s.added)) / 4) * 4);
  const maxCum = Math.max(4, Math.ceil(Math.max(0, ...series.map((s) => s.cumulative)) / 4) * 4);
  const showBars = trendMetric === "both" || trendMetric === "added";
  const showLine = trendMetric === "both" || trendMetric === "cumulative";

  // 横グリッド線と目盛り
  const ticks = 4;
  ctx.font = `10px ${fontFamily}`;
  ctx.textBaseline = "middle";

  for (let i = 0; i <= ticks; i++) {
    const ratio = i / ticks;
    const y = padTop + plotH - plotH * ratio;

    ctx.strokeStyle = theme.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padLeft, y);
    ctx.lineTo(padLeft + plotW, y);
    ctx.stroke();

    // 左軸ラベル
    const leftVal = Math.round((showBars ? maxAdded : maxCum) * ratio);
    ctx.fillStyle = theme.axisText;
    ctx.textAlign = "right";
    ctx.fillText(String(leftVal), padLeft - 6, y);

    // 右軸ラベル（両方表示時）
    if (trendMetric === "both") {
      const rightVal = Math.round(maxCum * ratio);
      ctx.fillStyle = theme.line;
      ctx.textAlign = "left";
      ctx.fillText(String(rightVal), padLeft + plotW + 6, y);
    }
  }

  const n = series.length;
  const stepX = plotW / n;
  const barW = Math.max(3, Math.min(36, stepX * 0.65));
  const hitBoxes = [];

  // 棒グラフ描画
  if (showBars) {
    series.forEach((item, idx) => {
      const centerX = padLeft + stepX * idx + stepX / 2;
      const barH = (item.added / maxAdded) * plotH;
      const barX = centerX - barW / 2;
      const barY = padTop + plotH - barH;

      hitBoxes.push({ idx, x1: padLeft + stepX * idx, x2: padLeft + stepX * (idx + 1), centerX });

      if (barH > 0) {
        ctx.fillStyle = idx === hoverIdx ? theme.barHover : theme.bar;
        ctx.beginPath();
        ctx.roundRect(barX, barY, barW, Math.max(2, barH), [3, 3, 0, 0]);
        ctx.fill();
      }
    });
  } else {
    series.forEach((_, idx) => {
      const centerX = padLeft + stepX * idx + stepX / 2;
      hitBoxes.push({ idx, x1: padLeft + stepX * idx, x2: padLeft + stepX * (idx + 1), centerX });
    });
  }

  // 累計折れ線＋面グラフ描画
  if (showLine) {
    const points = series.map((item, idx) => ({
      x: padLeft + stepX * idx + stepX / 2,
      y: padTop + plotH - (item.cumulative / maxCum) * plotH
    }));

    if (trendMetric === "cumulative" && points.length > 0) {
      ctx.fillStyle = theme.area;
      ctx.beginPath();
      ctx.moveTo(points[0].x, padTop + plotH);
      for (const pt of points) ctx.lineTo(pt.x, pt.y);
      ctx.lineTo(points[points.length - 1].x, padTop + plotH);
      ctx.closePath();
      ctx.fill();
    }

    ctx.strokeStyle = theme.line;
    ctx.lineWidth = 2;
    ctx.beginPath();
    points.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.stroke();

    const showDots = n <= 36;
    points.forEach((pt, idx) => {
      if (!showDots && idx !== hoverIdx && idx !== n - 1) return;
      ctx.fillStyle = theme.line;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, idx === hoverIdx ? 4.5 : 2.8, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // X軸ラベル（重なり防止で自動間引き）
  const maxLabels = Math.max(2, Math.floor(plotW / 48));
  const labelStep = Math.max(1, Math.ceil(n / maxLabels));
  ctx.fillStyle = theme.axisText;
  ctx.font = `10px ${fontFamily}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";

  series.forEach((item, idx) => {
    if (idx % labelStep !== 0 && idx !== n - 1) return;
    if (idx !== n - 1 && n - 1 - idx < labelStep * 0.5) return;
    const x = padLeft + stepX * idx + stepX / 2;
    ctx.fillText(item.shortLabel, x, padTop + plotH + 8);
  });

  return hitBoxes;
};

const renderTrendPanel = () => {
  const sourceAvatars = trendUseFiltered ? filteredAvatars : allAvatars;
  const series = buildTrendSeries(sourceAvatars, trendGranularity);
  lastTrendSeries = series;

  const granText = trendGranularity === "year" ? t("granYear") : t("granMonth");
  if (series.length > 0) {
    const firstKey = series[0].shortLabel;
    const lastItem = series[series.length - 1];
    const scopeText = trendUseFiltered ? t("scopeFiltered") : t("scopeAll");
    trendPanelSummaryEl.textContent = t("trendSummary", scopeText, granText, firstKey, lastItem.shortLabel, lastItem.cumulative);
  } else {
    trendPanelSummaryEl.textContent = t("noData");
  }

  const showBarLegend = trendMetric === "both" || trendMetric === "added";
  const showLineLegend = trendMetric === "both" || trendMetric === "cumulative";
  trendLegendEl.children[0].style.display = showBarLegend ? "inline-flex" : "none";
  trendLegendEl.children[1].style.display = showLineLegend ? "inline-flex" : "none";

  const hasData = series.length > 0;
  copyTrendPngBtn.disabled = !hasData;
  saveTrendPngBtn.disabled = !hasData;

  if (!hasData) {
    trendCanvasEl.style.display = "none";
    trendEmptyEl.style.display = "flex";
    trendTooltipEl.style.display = "none";
    trendHitBoxes = [];
    return;
  }

  trendCanvasEl.style.display = "block";
  trendEmptyEl.style.display = "none";

  if (isTrendPanelCollapsed) return;

  const rect = trendCanvasWrapEl.getBoundingClientRect();
  const width = Math.max(300, rect.width || 680);
  const height = Math.max(180, rect.height || 220);
  const dpr = window.devicePixelRatio || 1;

  trendHitBoxes = drawTrendChartOnCanvas(trendCanvasEl, series, {
    width,
    height,
    scale: dpr,
    isExport: false,
    hoverIdx: hoveredTrendIdx
  });
};

const renderTrendChartToPngBlob = () => {
  return new Promise((resolve, reject) => {
    if (lastTrendSeries.length === 0) {
      reject(new Error("出力できる推移グラフがありません。"));
      return;
    }
    const canvas = document.createElement("canvas");
    drawTrendChartOnCanvas(canvas, lastTrendSeries, {
      width: 760,
      height: 320,
      scale: 3,
      isExport: true
    });
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("PNG画像の生成に失敗しました。"));
    }, "image/png");
  });
};

const downloadTrendChartPng = async () => {
  try {
    const blob = await renderTrendChartToPngBlob();
    const url = URL.createObjectURL(blob);
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const a = document.createElement("a");
    a.href = url;
    a.download = `vrchat_avatars_trend_${trendGranularity}_${today}.png`;
    a.click();
    URL.revokeObjectURL(url);
  } catch (err) {
    metaInfoEl.classList.add("error");
    metaInfoEl.textContent = err.message;
  }
};

const copyTrendChartPng = async () => {
  try {
    const item = new ClipboardItem({ "image/png": renderTrendChartToPngBlob() });
    await navigator.clipboard.write([item]);
    copyTrendPngBtn.textContent = t("copiedPng");
    copyTrendPngBtn.disabled = true;
    setTimeout(() => {
      copyTrendPngBtn.textContent = t("copyPng");
      copyTrendPngBtn.disabled = lastTrendSeries.length === 0;
    }, 1500);
  } catch {
    metaInfoEl.classList.add("error");
    metaInfoEl.textContent = currentLang === "en"
      ? "Failed to copy trend chart to clipboard."
      : "推移グラフのクリップボードコピーに失敗しました。";
  }
};

const extractKeywordSuggestions = (avatars, existingKeywords) => {
  if (!Array.isArray(avatars) || avatars.length === 0) return [];

  const registered = new Set(
    existingKeywords.flatMap((group) => group.terms.map((t) => t.toLowerCase()))
  );
  const tokenStats = new Map();

  for (const avatar of avatars) {
    const name = (avatar.name || "").trim();
    if (!name) continue;

    const rawTokens = name
      .split(/[\s\u3000_\-/|・,.:;!?+~@#()[\]{}<>「」『』【】（）〔〕［］〈〉《》"'`]+/)
      .filter(Boolean);
    const seenInAvatar = new Set();

    for (const token of rawTokens) {
      if (token.length < 2) continue;
      const lower = token.toLowerCase();
      if (seenInAvatar.has(lower) || registered.has(lower) || SUGGESTION_STOP_WORDS.has(lower)) continue;
      if (/^\d+$/.test(lower) || /^v(?:er)?\d+(?:\.\d+)*$/.test(lower)) continue;

      seenInAvatar.add(lower);
      let entry = tokenStats.get(lower);
      if (!entry) {
        entry = { count: 0, forms: new Map() };
        tokenStats.set(lower, entry);
      }
      entry.count += 1;
      entry.forms.set(token, (entry.forms.get(token) || 0) + 1);
    }
  }

  return [...tokenStats.entries()]
    .filter(([, entry]) => entry.count >= 2)
    .sort((a, b) => (b[1].count !== a[1].count ? b[1].count - a[1].count : a[0].localeCompare(b[0], "ja")))
    .slice(0, MAX_SUGGESTIONS)
    .map(([, entry]) => {
      let bestForm = "";
      let bestFreq = -1;
      for (const [form, freq] of entry.forms.entries()) {
        if (freq > bestFreq) {
          bestForm = form;
          bestFreq = freq;
        }
      }
      return { keyword: bestForm, count: entry.count };
    });
};

const renderKeywordSuggestions = () => {
  keywordSuggestionsEl.textContent = "";
  const suggestions = extractKeywordSuggestions(allAvatars, savedKeywords);
  if (suggestions.length === 0) {
    keywordSuggestionsEl.style.display = "none";
    return;
  }

  const labelEl = document.createElement("span");
  labelEl.className = "kw-suggest-label";
  labelEl.textContent = t("suggestLabel");
  keywordSuggestionsEl.appendChild(labelEl);

  for (const item of suggestions) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "kw-suggest-chip";
    btn.textContent = `+ ${item.keyword} (${item.count}${t("unit")})`;
    btn.title = `「${item.keyword}」をキーワード登録する`;
    btn.addEventListener("click", async () => {
      const lower = item.keyword.toLowerCase();
      const exists = savedKeywords.some((g) => g.terms.some((t) => t.toLowerCase() === lower));
      if (!exists) {
        savedKeywords.push({ label: item.keyword, terms: [item.keyword] });
        await persistKeywords();
      }
      renderKeywordPanel();
      if (activeKeywordFilters.has(UNCLASSIFIED_FILTER)) renderGrid(false);
    });
    keywordSuggestionsEl.appendChild(btn);
  }
  keywordSuggestionsEl.style.display = "flex";
};

const getKeywordPngTheme = () => {
  if (isDarkThemeActive()) {
    return {
      bg: "#1e1f22",
      title: "#e8eaed",
      subTitle: "#9aa0a6",
      label: "#e8eaed",
      unclassifiedLabel: "#9aa0a6",
      track: "#2e3138",
      value: "#9aa0a6",
      divider: "#353840"
    };
  }
  return {
    bg: "#ffffff",
    title: "#222222",
    subTitle: "#5f6368",
    label: "#222222",
    unclassifiedLabel: "#5f6368",
    track: "#f1f3f4",
    value: "#5f6368",
    divider: "#e0e3e7"
  };
};

const truncateCanvasText = (ctx, text, maxWidth) => {
  if (ctx.measureText(text).width <= maxWidth) return text;
  const ellipsis = "…";
  let result = text;
  while (result.length > 0 && ctx.measureText(result + ellipsis).width > maxWidth) {
    result = result.slice(0, -1);
  }
  return result + ellipsis;
};

const renderKeywordChartToPngBlob = () => {
  return new Promise((resolve, reject) => {
    if (lastKeywordChartRows.length === 0 || allAvatars.length === 0) {
      reject(new Error("出力できるキーワードグラフがありません。"));
      return;
    }

    const theme = getKeywordPngTheme();
    const scale = 3;
    const width = 600;
    const padX = 24;
    const headerH = 54;
    const rowH = 30;
    const padBottom = 18;
    const height = headerH + lastKeywordChartRows.length * rowH + padBottom;

    const canvas = document.createElement("canvas");
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);

    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, width, height);

    const fontFamily = "system-ui, -apple-system, sans-serif";
    const todayStr = new Date().toLocaleDateString("ja-JP");

    ctx.fillStyle = theme.title;
    ctx.font = `600 15px ${fontFamily}`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillText("VRChat Avatar キーワード別集計", padX, 24);

    ctx.fillStyle = theme.subTitle;
    ctx.font = `12px ${fontFamily}`;
    ctx.textAlign = "right";
    ctx.fillText(`合計 ${allAvatars.length}体 / ${todayStr}`, width - padX, 24);

    ctx.strokeStyle = theme.divider;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, 42);
    ctx.lineTo(width - padX, 42);
    ctx.stroke();

    const labelW = 136;
    const valueW = 104;
    const gap = 12;
    const trackX = padX + labelW + gap;
    const trackW = width - padX * 2 - labelW - valueW - gap * 2;
    const barH = 12;
    const barRadius = 6;

    lastKeywordChartRows.forEach((row, idx) => {
      const centerY = headerH + idx * rowH + rowH / 2;

      ctx.fillStyle = row.isUnclassified ? theme.unclassifiedLabel : theme.label;
      ctx.font = `500 12px ${fontFamily}`;
      ctx.textAlign = "left";
      ctx.fillText(truncateCanvasText(ctx, row.label, labelW), padX, centerY);

      const barY = centerY - barH / 2;
      ctx.fillStyle = theme.track;
      ctx.beginPath();
      ctx.roundRect(trackX, barY, trackW, barH, barRadius);
      ctx.fill();

      const ratio = Math.min(1, Math.max(0, row.pct / 100));
      const fillW = trackW * ratio;
      if (fillW > 0) {
        ctx.fillStyle = row.color;
        ctx.beginPath();
        ctx.roundRect(trackX, barY, Math.max(fillW, 3), barH, barRadius);
        ctx.fill();
      }

      ctx.fillStyle = theme.value;
      ctx.font = `12px ${fontFamily}`;
      ctx.textAlign = "right";
      ctx.fillText(`${row.count}体 (${row.pct.toFixed(1)}%)`, width - padX, centerY);
    });

    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("PNG画像の生成に失敗しました。"));
    }, "image/png");
  });
};

const downloadKeywordChartPng = async () => {
  try {
    const blob = await renderKeywordChartToPngBlob();
    const url = URL.createObjectURL(blob);
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const a = document.createElement("a");
    a.href = url;
    a.download = `vrchat_avatars_keywords_${today}.png`;
    a.click();
    URL.revokeObjectURL(url);
  } catch (err) {
    metaInfoEl.classList.add("error");
    metaInfoEl.textContent = err.message;
  }
};

const copyKeywordChartPng = async () => {
  try {
    const item = new ClipboardItem({ "image/png": renderKeywordChartToPngBlob() });
    await navigator.clipboard.write([item]);
    copyKwPngBtn.textContent = t("copiedPng");
    copyKwPngBtn.disabled = true;
    setTimeout(() => {
      copyKwPngBtn.textContent = t("copyPng");
      copyKwPngBtn.disabled = lastKeywordChartRows.length === 0;
    }, 1500);
  } catch {
    metaInfoEl.classList.add("error");
    metaInfoEl.textContent = currentLang === "en"
      ? "Failed to copy chart image to clipboard."
      : "画像のクリップボードコピーに失敗しました。";
  }
};

const renderKeywordChart = (items, unclassifiedCount) => {
  keywordChartEl.textContent = "";

  if (items.length === 0 || allAvatars.length === 0) {
    lastKeywordChartRows = [];
    copyKwPngBtn.disabled = true;
    saveKwPngBtn.disabled = true;
    keywordChartEl.style.display = "none";
    return;
  }

  const total = allAvatars.length;
  const sortedItems = [...items].sort((a, b) => b.count - a.count);

  lastKeywordChartRows = [
    ...sortedItems.map((item) => ({
      label: item.group.label,
      count: item.count,
      pct: total > 0 ? (item.count / total) * 100 : 0,
      color: item.color,
      isUnclassified: false
    })),
    {
      label: t("unclassified"),
      count: unclassifiedCount,
      pct: total > 0 ? (unclassifiedCount / total) * 100 : 0,
      color: "#80868b",
      isUnclassified: true
    }
  ];
  copyKwPngBtn.disabled = false;
  saveKwPngBtn.disabled = false;

  const appendRow = ({ label, tooltip, count, color, isActive, isUnclassified, onClick }) => {
    const pct = total > 0 ? (count / total) * 100 : 0;

    const row = document.createElement("div");
    row.className = `kw-bar-row${isActive ? " active" : ""}${isUnclassified ? " unclassified" : ""}`;
    row.setAttribute("role", "button");
    row.tabIndex = 0;
    row.title = tooltip || `${label}: ${count}体 (${pct.toFixed(1)}%)`;

    const labelEl = document.createElement("div");
    labelEl.className = "kw-bar-label";
    labelEl.textContent = label;

    const trackEl = document.createElement("div");
    trackEl.className = "kw-bar-track";

    const fillEl = document.createElement("div");
    fillEl.className = "kw-bar-fill";
    fillEl.style.width = `${Math.min(100, pct).toFixed(1)}%`;
    fillEl.style.backgroundColor = color;
    trackEl.appendChild(fillEl);

    const valueEl = document.createElement("div");
    valueEl.className = "kw-bar-value";
    valueEl.textContent = `${count}${t("unit")} (${pct.toFixed(1)}%)`;

    row.addEventListener("click", onClick);
    row.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onClick();
      }
    });

    row.appendChild(labelEl);
    row.appendChild(trackEl);
    row.appendChild(valueEl);
    keywordChartEl.appendChild(row);
  };

  for (const item of sortedItems) {
    const pct = total > 0 ? (item.count / total) * 100 : 0;
    const aliasInfo = item.group.terms.length > 1 ? ` [${item.group.terms.join(" / ")}]` : "";
    appendRow({
      label: item.group.label,
      tooltip: `${item.group.label}${aliasInfo}: ${item.count}体 (${pct.toFixed(1)}%)`,
      count: item.count,
      color: item.color,
      isActive: activeKeywordFilters.has(item.group.label),
      isUnclassified: false,
      onClick: item.toggleFilter
    });
  }

  appendRow({
    label: t("unclassified"),
    count: unclassifiedCount,
    color: "#80868b",
    isActive: activeKeywordFilters.has(UNCLASSIFIED_FILTER),
    isUnclassified: true,
    onClick: () => toggleKeywordFilter(UNCLASSIFIED_FILTER)
  });

  keywordChartEl.style.display = "flex";
};

const renderKeywordPanel = () => {
  keywordChipsEl.textContent = "";
  updateKeywordPanelSummary();

  if (savedKeywords.length === 0) {
    const msg = document.createElement("div");
    msg.className = "keyword-empty";
    msg.textContent = t("kwEmpty");
    keywordChipsEl.appendChild(msg);
    keywordChartEl.textContent = "";
    keywordChartEl.style.display = "none";
    lastKeywordChartRows = [];
    copyKwPngBtn.disabled = true;
    saveKwPngBtn.disabled = true;
    renderKeywordSuggestions();
    return;
  }

  let unclassifiedCount = 0;
  for (const avatar of allAvatars) {
    if (!savedKeywords.some((group) => avatarMatchesKeywordGroup(avatar, group))) {
      unclassifiedCount++;
    }
  }

  const chartItems = [];

  savedKeywords.forEach((group, index) => {
    const count = allAvatars.filter((a) => avatarMatchesKeywordGroup(a, group)).length;
    const isActive = activeKeywordFilters.has(group.label);
    const color = KEYWORD_BAR_COLORS[index % KEYWORD_BAR_COLORS.length];
    const toggleFilter = () => toggleKeywordFilter(group.label);

    chartItems.push({ group, count, color, toggleFilter });

    const chip = document.createElement("div");
    chip.className = `kw-chip${isActive ? " active" : ""}`;
    chip.setAttribute("role", "button");
    chip.tabIndex = 0;
    chip.title = group.terms.length > 1 ? `対象ワード: ${group.terms.join(" / ")}` : group.label;

    const labelEl = document.createElement("span");
    labelEl.textContent = group.label;
    chip.appendChild(labelEl);

    if (group.terms.length > 1) {
      const aliasBadge = document.createElement("span");
      aliasBadge.className = "kw-alias-badge";
      aliasBadge.textContent = `+${group.terms.length - 1}`;
      chip.appendChild(aliasBadge);
    }

    const countEl = document.createElement("span");
    countEl.className = "kw-count";
    countEl.textContent = `${count}${t("unit")}`;
    chip.appendChild(countEl);

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "kw-edit";
    editBtn.title = `「${group.label}」の表記ゆれを編集`;
    editBtn.textContent = "✎";
    editBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      const edited = window.prompt(
        "表記ゆれをカンマ区切りで入力してください（先頭が表示名になります）:",
        group.terms.join(", ")
      );
      if (edited === null) return;
      const newTerms = parseKeywordTerms(edited);
      if (newTerms.length === 0) return;

      const oldLabel = group.label;
      group.label = newTerms[0];
      group.terms = newTerms;

      if (oldLabel !== group.label && activeKeywordFilters.has(oldLabel)) {
        activeKeywordFilters.delete(oldLabel);
        activeKeywordFilters.add(group.label);
      }
      await persistKeywords();
      renderGrid(false);
      saveDashboardState();
    });
    chip.appendChild(editBtn);

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "kw-del";
    delBtn.title = `「${group.label}」を削除`;
    delBtn.textContent = "×";
    delBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      savedKeywords = savedKeywords.filter((item) => item !== group);
      activeKeywordFilters.delete(group.label);
      if (savedKeywords.length === 0) activeKeywordFilters.clear();
      await persistKeywords();
      renderGrid(false);
      saveDashboardState();
    });
    chip.appendChild(delBtn);

    chip.addEventListener("click", toggleFilter);
    chip.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggleFilter();
      }
    });

    keywordChipsEl.appendChild(chip);
  });

  const unclassChip = document.createElement("div");
  unclassChip.className = `kw-chip${activeKeywordFilters.has(UNCLASSIFIED_FILTER) ? " active" : ""}`;
  unclassChip.setAttribute("role", "button");
  unclassChip.tabIndex = 0;

  const unclassLabel = document.createElement("span");
  unclassLabel.textContent = t("unclassified");
  const unclassCount = document.createElement("span");
  unclassCount.className = "kw-count";
  unclassCount.textContent = `${unclassifiedCount}${t("unit")}`;

  unclassChip.addEventListener("click", () => toggleKeywordFilter(UNCLASSIFIED_FILTER));
  unclassChip.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggleKeywordFilter(UNCLASSIFIED_FILTER);
    }
  });
  unclassChip.appendChild(unclassLabel);
  unclassChip.appendChild(unclassCount);
  keywordChipsEl.appendChild(unclassChip);

  if (activeKeywordFilters.size >= 2) {
    const modeBtn = document.createElement("button");
    modeBtn.type = "button";
    modeBtn.className = "kw-mode-btn";
    modeBtn.textContent = keywordMatchMode === "and" ? t("condAnd") : t("condOr");
    modeBtn.addEventListener("click", () => {
      keywordMatchMode = keywordMatchMode === "and" ? "or" : "and";
      renderGrid(false);
      saveDashboardState();
    });
    keywordChipsEl.appendChild(modeBtn);
  }

  if (activeKeywordFilters.size > 0) {
    const clearBtn = document.createElement("button");
    clearBtn.type = "button";
    clearBtn.className = "kw-suggest-chip";
    clearBtn.textContent = t("clearSelectionCount", activeKeywordFilters.size);
    clearBtn.addEventListener("click", () => {
      activeKeywordFilters.clear();
      renderGrid(false);
      saveDashboardState();
    });
    keywordChipsEl.appendChild(clearBtn);
  }

  renderKeywordChart(chartItems, unclassifiedCount);
  renderKeywordSuggestions();
};

const addKeyword = async () => {
  const terms = parseKeywordTerms(keywordInputEl.value);
  if (terms.length === 0) return;

  const labelLower = terms[0].toLowerCase();
  const existing = savedKeywords.find((g) => g.label.toLowerCase() === labelLower);
  if (existing) {
    existing.terms = parseKeywordTerms([...existing.terms, ...terms].join(","));
  } else {
    savedKeywords.push({ label: terms[0], terms });
  }

  await persistKeywords();
  keywordInputEl.value = "";
  renderKeywordPanel();
  if (activeKeywordFilters.size > 0) renderGrid(false);
};

// =============================================================================
// 複数選択・一括操作バー
// =============================================================================
const showBulkStatus = (message) => {
  bulkStatusEl.textContent = message;
  clearTimeout(bulkStatusTimer);
  if (message) {
    bulkStatusTimer = setTimeout(() => {
      bulkStatusEl.textContent = "";
    }, 2500);
  }
};

const renderBulkTagSuggestions = () => {
  bulkTagSuggestionsEl.textContent = "";

  if (!isSelectMode || allAvatars.length === 0) {
    bulkTagSuggestionsEl.classList.remove("visible");
    return;
  }

  const tagCounts = new Map();
  for (const avatar of allAvatars) {
    const meta = getAvatarMeta(avatar.id);
    for (const tag of meta.tags) {
      tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
    }
  }

  if (tagCounts.size === 0) {
    bulkTagSuggestionsEl.classList.remove("visible");
    return;
  }

  const sortedTags = [...tagCounts.entries()].sort((a, b) => {
    if (b[1] !== a[1]) return b[1] - a[1];
    return a[0].localeCompare(b[0], "ja");
  });

  const currentLowerSet = new Set(parseCustomTags(bulkTagInputEl.value).map((t) => t.toLowerCase()));

  const labelEl = document.createElement("span");
  labelEl.className = "bulk-tag-label";
  labelEl.textContent = t("bulkExistingTags");
  bulkTagSuggestionsEl.appendChild(labelEl);

  for (const [tag, count] of sortedTags) {
    const isActive = currentLowerSet.has(tag.toLowerCase());
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `bulk-tag-chip${isActive ? " active" : ""}`;
    btn.title = isActive ? `「${tag}」を入力欄から外す` : `「${tag}」を入力欄にセットする`;

    const nameSpan = document.createElement("span");
    nameSpan.textContent = `#${tag}`;
    const countSpan = document.createElement("span");
    countSpan.className = "bulk-tag-count";
    countSpan.textContent = `(${count})`;

    btn.appendChild(nameSpan);
    btn.appendChild(countSpan);

    btn.addEventListener("click", () => {
      const current = parseCustomTags(bulkTagInputEl.value);
      const lower = tag.toLowerCase();
      const exists = current.some((t) => t.toLowerCase() === lower);
      const next = exists ? current.filter((t) => t.toLowerCase() !== lower) : [...current, tag];
      bulkTagInputEl.value = next.join(", ");
      syncSelectionUi();
    });

    bulkTagSuggestionsEl.appendChild(btn);
  }
  bulkTagSuggestionsEl.classList.add("visible");
};

const syncSelectionUi = () => {
  gridEl.classList.toggle("select-mode", isSelectMode);
  bulkBarEl.classList.toggle("open", isSelectMode);
  selectModeBtn.classList.toggle("active", isSelectMode);
  selectModeBtn.setAttribute("aria-pressed", String(isSelectMode));
  selectModeBtn.textContent = isSelectMode ? t("selectDone") : t("selectMode");

  const count = selectedAvatarIds.size;
  bulkCountEl.textContent = t("bulkSelected", count);
  selectAllFilteredBtn.disabled = filteredAvatars.length === 0;
  clearSelectionBtn.disabled = count === 0;
  bulkCopyIdsBtn.disabled = count === 0;
  bulkCsvBtn.disabled = count === 0;
  bulkOpenTabsBtn.disabled = count === 0;

  const hasTagInput = parseCustomTags(bulkTagInputEl.value).length > 0;
  bulkAddTagBtn.disabled = count === 0 || !hasTagInput;
  bulkRemoveTagBtn.disabled = count === 0 || !hasTagInput;

  const hasNoteInput = bulkNoteInputEl.value.trim().length > 0;
  bulkAppendNoteBtn.disabled = count === 0 || !hasNoteInput;
  bulkClearNoteBtn.disabled = count === 0;

  for (const card of gridEl.querySelectorAll(".card")) {
    const id = card.dataset.avatarId;
    const isSelected = isSelectMode && selectedAvatarIds.has(id);
    card.classList.toggle("selected", isSelected);
    const checkEl = card.querySelector(".select-check");
    if (checkEl) checkEl.textContent = isSelected ? "✓" : "";
  }

  renderBulkTagSuggestions();
};

const toggleAvatarSelection = (avatarId, shiftKey = false) => {
  const currentIdx = filteredAvatars.findIndex((a) => a.id === avatarId);

  if (shiftKey && lastSelectedIndex !== -1 && currentIdx !== -1) {
    const start = Math.min(lastSelectedIndex, currentIdx);
    const end = Math.max(lastSelectedIndex, currentIdx);
    const shouldSelect = !selectedAvatarIds.has(avatarId);

    for (let i = start; i <= end; i++) {
      if (shouldSelect) selectedAvatarIds.add(filteredAvatars[i].id);
      else selectedAvatarIds.delete(filteredAvatars[i].id);
    }
  } else {
    if (selectedAvatarIds.has(avatarId)) selectedAvatarIds.delete(avatarId);
    else selectedAvatarIds.add(avatarId);
  }

  if (currentIdx !== -1) lastSelectedIndex = currentIdx;
  syncSelectionUi();
};

const setSelectMode = (enabled) => {
  isSelectMode = enabled;
  if (!isSelectMode) {
    selectedAvatarIds.clear();
    lastSelectedIndex = -1;
    showBulkStatus("");
  }
  syncSelectionUi();
};

const applyBulkTags = async (mode) => {
  if (selectedAvatarIds.size === 0) return;
  const inputTags = parseCustomTags(bulkTagInputEl.value);
  if (inputTags.length === 0) return;

  const prevNotes = cloneAvatarNotes(avatarNotes);
  const prevTagFilter = tagFilterEl.value;
  const removeLowerSet = new Set(inputTags.map((t) => t.toLowerCase()));
  let updatedCount = 0;

  for (const id of selectedAvatarIds) {
    const meta = getAvatarMeta(id);
    if (mode === "add") {
      const merged = parseCustomTags([...meta.tags, ...inputTags].join(","));
      if (merged.length !== meta.tags.length) {
        avatarNotes[id] = { note: meta.note, tags: merged };
        updatedCount++;
      }
    } else if (mode === "remove") {
      const remaining = meta.tags.filter((tag) => !removeLowerSet.has(tag.toLowerCase()));
      if (remaining.length !== meta.tags.length) {
        if (meta.note || remaining.length > 0) {
          avatarNotes[id] = { note: meta.note, tags: remaining };
        } else {
          delete avatarNotes[id];
        }
        updatedCount++;
      }
    }
  }

  if (updatedCount > 0) {
    await persistAvatarNotes();
    populateTagFilter();
    renderGrid(true);
    showBulkStatus(
      mode === "add"
        ? `${updatedCount}体にタグを追加しました`
        : `${updatedCount}体からタグを削除しました`
    );
    recordNotesUndo(
      prevNotes,
      prevTagFilter,
      mode === "add"
        ? `${updatedCount}体へのタグ一括追加`
        : `${updatedCount}体からのタグ一括削除`
    );
  } else {
    showBulkStatus(
      mode === "add"
        ? "すでにすべての選択アバターに付与済みです"
        : "対象のタグが付いたアバターがありませんでした"
    );
  }
};

const appendBulkNote = async () => {
  if (selectedAvatarIds.size === 0) return;
  const textToAppend = bulkNoteInputEl.value.trim();
  if (!textToAppend) return;

  const prevNotes = cloneAvatarNotes(avatarNotes);
  const prevTagFilter = tagFilterEl.value;
  let updatedCount = 0;

  for (const id of selectedAvatarIds) {
    const meta = getAvatarMeta(id);
    const nextNote = meta.note ? `${meta.note}\n${textToAppend}` : textToAppend;
    avatarNotes[id] = { note: nextNote, tags: meta.tags };
    updatedCount++;
  }

  if (updatedCount > 0) {
    await persistAvatarNotes();
    populateTagFilter();
    renderGrid(true);
    bulkNoteInputEl.value = "";
    syncSelectionUi();
    showBulkStatus(`${updatedCount}体のメモに追記しました`);
    recordNotesUndo(prevNotes, prevTagFilter, `${updatedCount}体へのメモ一括追記`);
  }
};

const clearBulkNote = async () => {
  if (selectedAvatarIds.size === 0) return;
  const targetIds = [...selectedAvatarIds].filter((id) => Boolean(getAvatarMeta(id).note));
  if (targetIds.length === 0) {
    showBulkStatus("選択中のアバターにクリア対象のメモがありませんでした");
    return;
  }

  const ok = window.confirm(
    `選択中のうち、メモが登録されている ${targetIds.length}体の個人メモをすべて削除します。よろしいですか？（カスタムタグは残ります）`
  );
  if (!ok) return;

  const prevNotes = cloneAvatarNotes(avatarNotes);
  const prevTagFilter = tagFilterEl.value;

  for (const id of targetIds) {
    const meta = getAvatarMeta(id);
    if (meta.tags.length > 0) avatarNotes[id] = { note: "", tags: meta.tags };
    else delete avatarNotes[id];
  }

  await persistAvatarNotes();
  populateTagFilter();
  renderGrid(true);
  showBulkStatus(`${targetIds.length}体のメモをクリアしました`);
  recordNotesUndo(prevNotes, prevTagFilter, `${targetIds.length}体のメモ一括クリア`);
};

// =============================================================================
// ソート・CSV出力・選択一括エクスポート
// =============================================================================
const sortAvatars = (list, mode) => {
  const arr = [...list];
  const getTime = (v) => (v ? new Date(v).getTime() || 0 : 0);

  arr.sort((a, b) => {
    switch (mode) {
      case "updated_asc": return getTime(a.updated_at) - getTime(b.updated_at);
      case "created_desc": return getTime(b.created_at) - getTime(a.created_at);
      case "created_asc": return getTime(a.created_at) - getTime(b.created_at);
      case "name_asc": return (a.name || "").localeCompare(b.name || "", "ja");
      case "name_desc": return (b.name || "").localeCompare(a.name || "", "ja");
      case "updated_desc":
      default: return getTime(b.updated_at) - getTime(a.updated_at);
    }
  });
  return arr;
};

const downloadAvatarsCsv = (avatars, filenamePrefix) => {
  if (!Array.isArray(avatars) || avatars.length === 0) return;

  const header = [
    "名前", "説明", "ID", "公開状態", "対応プラットフォーム",
    "Unityバージョン", "作成日", "更新日", "Favorite", "カスタムタグ", "個人メモ"
  ];
  const rows = avatars.map((avatar) => {
    const meta = getAvatarMeta(avatar.id);
    const favLabels = getAvatarFavoriteGroups(avatar.id).map(getFavoriteGroupLabel).join(" / ");
    return [
      escapeCsv(avatar.name),
      escapeCsv(avatar.description || ""),
      escapeCsv(avatar.id),
      escapeCsv(avatar.releaseStatus),
      escapeCsv(avatar.platforms),
      escapeCsv(avatar.unityVersion || ""),
      escapeCsv(formatDate(avatar.created_at)),
      escapeCsv(formatDate(avatar.updated_at)),
      escapeCsv(favLabels),
      escapeCsv(meta.tags.join(" / ")),
      escapeCsv(meta.note)
    ].join(",");
  });

  const csvContent = "\uFEFF" + [header.join(","), ...rows].join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const today = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filenamePrefix}_${today}.csv`;
  a.click();
  URL.revokeObjectURL(url);
};

const downloadFilteredCsv = () => {
  downloadAvatarsCsv(filteredAvatars, "vrchat_avatars_dashboard");
};

const getSelectedAvatars = () => {
  const selected = allAvatars.filter((a) => selectedAvatarIds.has(a.id));
  return sortAvatars(selected, sortSelectEl.value);
};

const copySelectedIds = async () => {
  const selected = getSelectedAvatars();
  if (selected.length === 0) return;
  try {
    await navigator.clipboard.writeText(selected.map((a) => a.id).join("\n"));
    showBulkStatus(`${selected.length}件のIDをコピーしました`);
  } catch {
    showBulkStatus("IDのコピーに失敗しました");
  }
};

const downloadSelectedCsv = () => {
  const selected = getSelectedAvatars();
  if (selected.length === 0) return;
  downloadAvatarsCsv(selected, "vrchat_avatars_selected");
  showBulkStatus(`${selected.length}体のCSVを出力しました`);
};

const openSelectedAvatarTabs = async () => {
  const selected = getSelectedAvatars();
  if (selected.length === 0) return;

  if (selected.length >= BULK_OPEN_CONFIRM_THRESHOLD) {
    const ok = window.confirm(
      `${selected.length}件のVRChat公式ページを別タブで開きます。よろしいですか？`
    );
    if (!ok) return;
  }

  bulkOpenTabsBtn.disabled = true;
  try {
    const openActive = selected.length === 1;
    for (const avatar of selected) {
      await chrome.tabs.create({ url: getAvatarPageUrl(avatar.id), active: openActive });
    }
    showBulkStatus(`${selected.length}件の公式ページを別タブで開きました`);
  } catch (err) {
    showBulkStatus(`タブを開けませんでした: ${err.message}`);
  } finally {
    syncSelectionUi();
  }
};

// =============================================================================
// ダウンロード容量
// =============================================================================
const getDownloadSize = (id) => S.cachedDownloadSizes(downloadSizes[id], cacheOwnerId, lastCacheFetchedAt);
const canCheckSizes = () => Boolean(cacheOwnerId && lastCacheFetchedAt);
const visibleAvatars = () => filteredAvatars.slice(0, visibleLimit);
const readSizeRange = () => {
  const min = sizeMinInputEl.value === "" ? null : sizeMinInputEl.valueAsNumber;
  const max = sizeMaxInputEl.value === "" ? null : sizeMaxInputEl.valueAsNumber;
  let error = "";
  if (!sizeMinInputEl.validity.valid || !sizeMaxInputEl.validity.valid) error = "sizeRangeInvalid";
  else if (min !== null && max !== null && min > max) error = "sizeRangeOrder";
  return { min, max, error };
};
const uncheckedSizeCandidates = () =>
  (sizeFilterCandidates ?? visibleAvatars()).filter((avatar) => !getDownloadSize(avatar.id));
const sizeCheckTargets = () => uncheckedSizeCandidates().slice(0, visibleLimit);
const localizeSizeError = (message) => {
  const parts = message.split(" / ");
  return parts[currentLang === "en" ? 1 : 0] || parts[0];
};

const formatDownloadSizes = (sizes) => {
  if (!sizes.length) return t("modalSizeUnavailable");
  return sizes.map(({ platform, bytes }) => {
    const size = Number.isSafeInteger(bytes) && bytes > 0
      ? `${(bytes / S.BYTES_PER_MIB).toLocaleString(currentLang, { maximumSignificantDigits: 4 })} MiB`
      : t("modalSizeUnknown");
    return `${platform} ${size}`;
  }).join(" / ");
};

const renderCardDownloadSize = (element) => {
  const result = getDownloadSize(element.dataset.sizeAvatarId);
  element.hidden = !result;
  element.textContent = result ? formatDownloadSizes(result.sizes) : "";
  element.title = t("modalSizeLabel");
};

const renderSizeBatch = () => {
  const active = sizeBatch?.active;
  const targetCount = active ? 0 : sizeCheckTargets().length;
  checkVisibleSizeBtn.textContent = active ? t("sizeBatchStop")
    : sizeFilterCandidates && targetCount ? t("sizeBatchCandidates", targetCount) : t("sizeBatchStart");
  checkVisibleSizeBtn.disabled = active ? sizeBatch.stopRequested
    : Boolean(checkingSizeId || !canCheckSizes() || !targetCount);
  sizeBatchStatusEl.hidden = !sizeBatch;
  if (!sizeBatch) return;
  const { done, total, stopRequested, error } = sizeBatch;
  let key = "sizeBatchDone";
  if (error) key = "sizeBatchError";
  else if (stopRequested && done < total) key = active ? "sizeBatchStopping" : "sizeBatchStopped";
  else if (active) key = "sizeBatchRunning";
  sizeBatchStatusEl.textContent = t(key, done, total, error && localizeSizeError(error));
};

const renderAvatarDownloadSizes = () => {
  if (!activeModalAvatarId) return;
  const result = getDownloadSize(activeModalAvatarId);
  const checking = checkingSizeId === activeModalAvatarId;
  const canCheck = canCheckSizes();
  modalSizeLabelEl.textContent = t("modalSizeLabel");
  modalCheckSizeBtn.textContent = t(checking ? "checking" : "modalCheckSize");
  modalCheckSizeBtn.hidden = Boolean(result);
  modalCheckSizeBtn.disabled = Boolean(checkingSizeId || sizeBatch?.active || !canCheck);
  if (result) {
    modalSizeValueEl.textContent = formatDownloadSizes(result.sizes);
  } else if (checking) {
    modalSizeValueEl.textContent = t("checking");
  } else if (sizeCheckError?.id === activeModalAvatarId && sizeCheckError.fetchedAt === lastCacheFetchedAt) {
    modalSizeValueEl.textContent = localizeSizeError(sizeCheckError.message);
  } else {
    modalSizeValueEl.textContent = t(canCheck ? "modalSizeUnchecked" : "modalSizeNeedsList");
  }
};

const renderDownloadSizes = () => {
  for (const element of gridEl.querySelectorAll("[data-size-avatar-id]")) renderCardDownloadSize(element);
  renderAvatarDownloadSizes();
  renderSizeBatch();
};

const refreshSizeFilterResults = () => {
  if (!sizeFilterCandidates) return;
  renderGrid(true);
  if (activeModalAvatarId) {
    activeModalIndex = filteredAvatars.findIndex((avatar) => avatar.id === activeModalAvatarId);
    if (activeModalIndex < 0) closeAvatarModal();
    else syncAvatarModalNavigation();
  }
};

const requestAvatarDownloadSizes = async (id) => {
  checkingSizeId = id;
  renderAvatarDownloadSizes();
  renderSizeBatch();
  try {
    const result = await S.rpc("CHECK_AVATAR_SIZE", { id });
    if (S.cachedDownloadSizes(result, cacheOwnerId, lastCacheFetchedAt)) {
      const refreshRange = sizeFilterCandidates && !getDownloadSize(id);
      downloadSizes[id] = result;
      if (refreshRange) refreshSizeFilterResults();
    }
  } finally {
    checkingSizeId = "";
    renderDownloadSizes();
  }
};

const checkAvatarDownloadSizes = async () => {
  const id = activeModalAvatarId;
  if (!id || checkingSizeId || sizeBatch?.active || !canCheckSizes()) return;
  const fetchedAt = lastCacheFetchedAt;
  sizeCheckError = null;
  try {
    await requestAvatarDownloadSizes(id);
  } catch (error) {
    sizeCheckError = { id, fetchedAt, message: error.message };
    renderAvatarDownloadSizes();
  }
  await updateStorageInfo().catch(() => {});
};

const checkVisibleDownloadSizes = async () => {
  if (sizeBatch?.active) {
    sizeBatch.stopRequested = true;
    renderSizeBatch();
    return;
  }
  if (checkingSizeId || !canCheckSizes()) return;
  const ids = sizeCheckTargets().map((avatar) => avatar.id);
  if (!ids.length) return;
  const ownerId = cacheOwnerId;
  const fetchedAt = lastCacheFetchedAt;
  const batch = { active: true, done: 0, total: ids.length, stopRequested: false, error: "" };
  sizeBatch = batch;
  sizeCheckError = null;
  renderSizeBatch();
  try {
    for (const id of ids) {
      if (batch.stopRequested || cacheOwnerId !== ownerId || lastCacheFetchedAt !== fetchedAt) {
        batch.stopRequested = true;
        break;
      }
      if (!getDownloadSize(id)) await requestAvatarDownloadSizes(id);
      batch.done++;
      renderSizeBatch();
    }
  } catch (error) {
    batch.error = error.message;
  } finally {
    batch.active = false;
    renderDownloadSizes();
    await updateStorageInfo().catch(() => {});
  }
};

// =============================================================================
// 詳細モーダル
// =============================================================================
const syncAvatarModalNavigation = () => {
  modalPrevBtn.disabled = activeModalIndex <= 0;
  modalNextBtn.disabled = activeModalIndex < 0 || activeModalIndex >= filteredAvatars.length - 1;
};

const renderAvatarModal = () => {
  if (activeModalIndex < 0 || activeModalIndex >= filteredAvatars.length) {
    closeAvatarModal();
    return;
  }

  const avatar = filteredAvatars[activeModalIndex];
  activeModalAvatarId = avatar.id;
  modalTitleEl.textContent = avatar.name || avatar.id;

  modalImageWrapEl.textContent = "";
  const highResUrl = avatar.imageUrl || avatar.thumbnailUrl || "";
  if (highResUrl) {
    const img = document.createElement("img");
    img.className = "modal-image";
    img.src = highResUrl;
    img.alt = avatar.name || "";
    img.referrerPolicy = "no-referrer";
    img.addEventListener("error", () => {
      if (avatar.thumbnailUrl && img.src !== avatar.thumbnailUrl) img.src = avatar.thumbnailUrl;
      else img.replaceWith(createThumbPlaceholder());
    });
    modalImageWrapEl.appendChild(img);
  } else {
    modalImageWrapEl.appendChild(createThumbPlaceholder());
  }

  modalBadgesEl.textContent = "";
  const isPublic = avatar.releaseStatus === "public";
  const statusBadge = document.createElement("span");
  statusBadge.className = `modal-status-badge ${isPublic ? "public" : "private"}`;
  statusBadge.textContent = isPublic ? "Public" : "Private";
  modalBadgesEl.appendChild(statusBadge);

  if (avatar.platforms) {
    for (const p of avatar.platforms.split(" / ")) {
      const chip = document.createElement("span");
      chip.className = "chip";
      chip.textContent = p;
      modalBadgesEl.appendChild(chip);
    }
  }
  if (avatar.unityVersion) {
    const chip = document.createElement("span");
    chip.className = "chip";
    chip.textContent = `Unity ${avatar.unityVersion}`;
    modalBadgesEl.appendChild(chip);
  }

  if (avatar.id === currentAvatarId) {
    const chip = document.createElement("span");
    chip.className = "modal-status-badge public";
    chip.textContent = t("modalWearing");
    modalBadgesEl.appendChild(chip);
  }

  const favGroups = getAvatarFavoriteGroups(avatar.id);
  for (const g of favGroups) {
    const chip = document.createElement("span");
    chip.className = "chip fav-chip";
    chip.textContent = `★ ${getFavoriteGroupLabel(g)}`;
    modalBadgesEl.appendChild(chip);
  }

  const descText = (avatar.description || "").trim();
  modalDescEl.textContent = descText || t("modalNoDesc");
  modalDescEl.classList.toggle("empty", !descText);

  modalIdEl.textContent = avatar.id;
  modalUpdatedEl.textContent = formatDate(avatar.updated_at) || "-";
  modalCreatedEl.textContent = formatDate(avatar.created_at) || "-";
  renderAvatarDownloadSizes();
  modalCopyIdBtn.textContent = t("modalCopyId");
  modalPageLinkEl.href = getAvatarPageUrl(avatar.id);
  modalWearBtn.dataset.avatarId = avatar.id;
  syncWearButtons();

  const meta = getAvatarMeta(avatar.id);
  modalTagsInputEl.value = meta.tags.join(", ");
  modalNoteInputEl.value = meta.note;
  modalSaveStatusEl.textContent = storageWriter.pending.has(NOTES_KEY)
    ? (currentLang === "en" ? "Changes pending — check save status" : "未保存の変更があります・保存状況を確認してください")
    : (meta.note || meta.tags.length > 0 ? t("modalSaved") : t("modalAutoSave"));
  modalClearNoteBtn.disabled = !meta.note && meta.tags.length === 0;

  syncAvatarModalNavigation();
};

const saveActiveModalNote = async (snapshot = null) => {
  const edit = snapshot || (activeModalAvatarId ? {
    id: activeModalAvatarId, tags: parseCustomTags(modalTagsInputEl.value), note: modalNoteInputEl.value.trim(), version: ++noteSaveVersion
  } : null);
  if (!edit) return false;
  // Capture ID and values synchronously, before navigation or any storage await.
  if (edit.note || edit.tags.length) avatarNotes[edit.id] = { note: edit.note, tags: edit.tags };
  else delete avatarNotes[edit.id];
  try {
    await persistAvatarNotes();
    populateTagFilter();
    renderGrid(true);
    if (activeModalAvatarId === edit.id && edit.version === noteSaveVersion) {
      activeModalIndex = filteredAvatars.findIndex((a) => a.id === edit.id);
      syncAvatarModalNavigation();
      modalSaveStatusEl.textContent = edit.note || edit.tags.length ? t("modalSavedNow") : t("modalCleared");
      modalClearNoteBtn.disabled = !edit.note && !edit.tags.length;
    }
    return true;
  } catch (error) {
    if (activeModalAvatarId === edit.id && edit.version === noteSaveVersion) {
      modalSaveStatusEl.textContent = currentLang === "en" ? "Not saved — use Retry save" : "未保存・再試行してください";
    }
    return false;
  }
};

const scheduleSaveActiveModalNote = () => {
  if (!activeModalAvatarId) return;
  const snapshot = { id: activeModalAvatarId, tags: parseCustomTags(modalTagsInputEl.value),
    note: modalNoteInputEl.value.trim(), version: ++noteSaveVersion };
  modalSaveStatusEl.textContent = t("modalSaving");
  // Start storage writes immediately; only the captured avatar can be updated by this save.
  void saveActiveModalNote(snapshot);
};

const openAvatarModal = (avatarId) => {
  const idx = filteredAvatars.findIndex((a) => a.id === avatarId);
  if (idx === -1) return;
  activeModalIndex = idx;
  renderAvatarModal();
  avatarModalEl.classList.add("open");
  document.body.style.overflow = "hidden";
};

const closeAvatarModal = () => {
  activeModalIndex = -1;
  activeModalAvatarId = null;
  avatarModalEl.classList.remove("open");
  if (!isTagManagerOpen) document.body.style.overflow = "";
};

// =============================================================================
// タグ管理モーダル & 自動タグ付けルール
// =============================================================================
const showTagManagerStatus = (message) => {
  tagManagerStatusEl.textContent = message;
  clearTimeout(tagManagerStatusTimer);
  if (message) {
    tagManagerStatusTimer = setTimeout(() => {
      tagManagerStatusEl.textContent = "";
    }, 3000);
  }
};

const collectAllCustomTagStats = () => {
  const activeIdSet = new Set(allAvatars.map((a) => a.id));
  const stats = new Map();

  for (const [avatarId, entry] of Object.entries(avatarNotes)) {
    if (!entry || !Array.isArray(entry.tags)) continue;
    const isActive = activeIdSet.has(avatarId);

    for (const tag of entry.tags) {
      let item = stats.get(tag);
      if (!item) {
        item = { activeCount: 0, totalCount: 0 };
        stats.set(tag, item);
      }
      item.totalCount += 1;
      if (isActive) item.activeCount += 1;
    }
  }

  return [...stats.entries()]
    .map(([tag, counts]) => ({ tag, ...counts }))
    .sort((a, b) => {
      if (b.activeCount !== a.activeCount) return b.activeCount - a.activeCount;
      if (b.totalCount !== a.totalCount) return b.totalCount - a.totalCount;
      return a.tag.localeCompare(b.tag, "ja");
    });
};

const renameCustomTag = async (oldTag, rawNewTag) => {
  const newTag = String(rawNewTag || "").replace(/[,、]/g, " ").trim();
  if (!newTag || newTag === oldTag) return;

  const existingTags = collectAllCustomTagStats().map((s) => s.tag);
  const conflictTag = existingTags.find(
    (t) => t !== oldTag && t.toLowerCase() === newTag.toLowerCase()
  );
  const finalTag = conflictTag || newTag;

  if (conflictTag) {
    const ok = window.confirm(`タグ「#${oldTag}」を既存のタグ「#${conflictTag}」に統合しますか？`);
    if (!ok) return;
  }

  const prevNotes = cloneAvatarNotes(avatarNotes);
  const prevTagFilter = tagFilterEl.value;
  let updatedCount = 0;

  for (const [id, entry] of Object.entries(avatarNotes)) {
    if (!entry || !Array.isArray(entry.tags) || !entry.tags.includes(oldTag)) continue;
    const replaced = entry.tags.map((t) => (t === oldTag ? finalTag : t));
    avatarNotes[id] = { note: entry.note || "", tags: parseCustomTags(replaced.join(",")) };
    updatedCount++;
  }

  if (updatedCount === 0) return;

  if (selectedManageTags.has(oldTag)) {
    selectedManageTags.delete(oldTag);
    selectedManageTags.add(finalTag);
  }

  await persistAvatarNotes();
  populateTagFilter();
  if (prevTagFilter === oldTag) {
    setSelectValueIfExists(tagFilterEl, finalTag);
    saveDashboardState();
  }
  renderGrid(true);
  renderTagManagerList();

  showTagManagerStatus(
    conflictTag
      ? `「#${oldTag}」を「#${finalTag}」に統合しました（${updatedCount}体）`
      : `「#${oldTag}」を「#${finalTag}」に変更しました（${updatedCount}体）`
  );
  recordNotesUndo(
    prevNotes,
    prevTagFilter,
    conflictTag
      ? `タグ「#${oldTag}」を「#${finalTag}」に統合`
      : `タグ「#${oldTag}」を「#${finalTag}」にリネーム`
  );
};

const deleteCustomTags = async (tagsToDelete) => {
  const targetList = [...new Set(tagsToDelete)].filter(Boolean);
  if (targetList.length === 0) return;

  const targetSet = new Set(targetList);
  const labelText = targetList.length === 1
    ? `タグ「#${targetList[0]}」`
    : `選択した ${targetList.length}件のタグ`;

  const ok = window.confirm(
    `${labelText}をすべてのアバターから削除します。よろしいですか？（個人メモは残ります）`
  );
  if (!ok) return;

  const prevNotes = cloneAvatarNotes(avatarNotes);
  const prevTagFilter = tagFilterEl.value;
  let updatedCount = 0;

  for (const [id, entry] of Object.entries(avatarNotes)) {
    if (!entry || !Array.isArray(entry.tags)) continue;
    const remaining = entry.tags.filter((t) => !targetSet.has(t));
    if (remaining.length === entry.tags.length) continue;

    if (entry.note || remaining.length > 0) avatarNotes[id] = { note: entry.note || "", tags: remaining };
    else delete avatarNotes[id];
    updatedCount++;
  }

  for (const tag of targetList) selectedManageTags.delete(tag);

  await persistAvatarNotes();
  populateTagFilter();
  if (targetSet.has(prevTagFilter)) {
    tagFilterEl.value = "all";
    saveDashboardState();
  }
  renderGrid(true);
  renderTagManagerList();
  showTagManagerStatus(`${labelText}を削除しました（${updatedCount}体更新）`);

  if (updatedCount > 0) recordNotesUndo(prevNotes, prevTagFilter, `${labelText}の削除`);
};

const renderTagManagerList = () => {
  const stats = collectAllCustomTagStats();
  const validTagSet = new Set(stats.map((s) => s.tag));
  for (const t of [...selectedManageTags]) {
    if (!validTagSet.has(t)) selectedManageTags.delete(t);
  }

  tagManagerListEl.textContent = "";

  if (stats.length === 0) {
    tagManagerSummaryEl.textContent = currentLang === "en" ? "Tags: 0" : "登録済みタグ: 0件";
    tagManagerSelectAllBtn.disabled = true;
    tagManagerSelectAllBtn.textContent = t("selectAll");
    tagManagerBulkDeleteBtn.disabled = true;
    tagManagerBulkDeleteBtn.textContent = t("deleteSelectedTags");

    const emptyEl = document.createElement("div");
    emptyEl.className = "tag-manager-empty";
    emptyEl.textContent = currentLang === "en"
      ? "No custom tags yet. Add tags from the detail modal or Select Mode."
      : "登録済みのカスタムタグがありません。詳細モーダルや複数選択モードからタグを追加してください。";
    tagManagerListEl.appendChild(emptyEl);
    return;
  }

  const allSelected = selectedManageTags.size === stats.length;
  tagManagerSummaryEl.textContent = currentLang === "en"
    ? (selectedManageTags.size > 0 ? `Tags: ${stats.length} (${selectedManageTags.size} selected)` : `Tags: ${stats.length}`)
    : (selectedManageTags.size > 0 ? `登録済みタグ: ${stats.length}件（${selectedManageTags.size}件選択中）` : `登録済みタグ: ${stats.length}件`);
  tagManagerSelectAllBtn.disabled = false;
  tagManagerSelectAllBtn.textContent = allSelected ? t("deselectAll") : t("selectAll");
  tagManagerBulkDeleteBtn.disabled = selectedManageTags.size === 0;
  tagManagerBulkDeleteBtn.textContent = selectedManageTags.size > 0
    ? t("deleteSelectedTagsCount", selectedManageTags.size)
    : t("deleteSelectedTags");

  for (const item of stats) {
    const row = document.createElement("div");
    row.className = "tag-manager-row";

    const left = document.createElement("div");
    left.className = "tag-manager-left";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "tag-manager-checkbox";
    checkbox.checked = selectedManageTags.has(item.tag);
    checkbox.setAttribute("aria-label", `「${item.tag}」を選択`);
    checkbox.addEventListener("change", () => {
      if (checkbox.checked) selectedManageTags.add(item.tag);
      else selectedManageTags.delete(item.tag);
      renderTagManagerList();
    });

    const nameBtn = document.createElement("button");
    nameBtn.type = "button";
    nameBtn.className = "tag-manager-name";
    nameBtn.textContent = `#${item.tag}`;
    nameBtn.title = `「#${item.tag}」で一覧を絞り込む`;
    nameBtn.addEventListener("click", () => {
      closeTagManagerModal();
      setSelectValueIfExists(tagFilterEl, item.tag);
      renderGrid(false);
      saveDashboardState();
    });

    const countEl = document.createElement("span");
    countEl.className = "tag-manager-count";
    countEl.textContent = item.activeCount === item.totalCount
      ? `${item.activeCount}体`
      : `${item.activeCount}体（キャッシュ外含む計${item.totalCount}体）`;

    left.appendChild(checkbox);
    left.appendChild(nameBtn);
    left.appendChild(countEl);

    const rowBtns = document.createElement("div");
    rowBtns.className = "tag-manager-row-btns";

    const renameBtn = document.createElement("button");
    renameBtn.type = "button";
    renameBtn.className = "tag-manager-btn";
    renameBtn.textContent = "リネーム";
    renameBtn.addEventListener("click", () => {
      const nextName = window.prompt(
        `「#${item.tag}」の新しいタグ名を入力してください（既存のタグ名を入力すると統合されます）:`,
        item.tag
      );
      if (nextName === null) return;
      renameCustomTag(item.tag, nextName);
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "tag-manager-btn danger";
    deleteBtn.textContent = "削除";
    deleteBtn.addEventListener("click", () => deleteCustomTags([item.tag]));

    rowBtns.appendChild(renameBtn);
    rowBtns.appendChild(deleteBtn);

    row.appendChild(left);
    row.appendChild(rowBtns);
    tagManagerListEl.appendChild(row);
  }
};

const avatarMatchesAutoTagRule = (avatar, rule) => {
  const target = `${avatar.name || ""} ${avatar.description || ""}`.toLowerCase();
  return rule.keywords.some((kw) => target.includes(kw.toLowerCase()));
};

const applyAutoTagRules = async (targetRules, { silent = false } = {}) => {
  const runnable = targetRules.filter((r) => r && r.keywords.length > 0 && r.tags.length > 0);
  if (runnable.length === 0 || allAvatars.length === 0) {
    if (!silent) showTagManagerStatus("適用できるルールまたはアバターがありません");
    return { updatedCount: 0 };
  }

  const prevNotes = cloneAvatarNotes(avatarNotes);
  const prevTagFilter = tagFilterEl.value;
  let updatedCount = 0;

  for (const avatar of allAvatars) {
    const matchedTags = [];
    for (const rule of runnable) {
      if (avatarMatchesAutoTagRule(avatar, rule)) matchedTags.push(...rule.tags);
    }
    if (matchedTags.length === 0) continue;

    const meta = getAvatarMeta(avatar.id);
    const merged = parseCustomTags([...meta.tags, ...matchedTags].join(","));
    if (merged.length !== meta.tags.length) {
      avatarNotes[avatar.id] = { note: meta.note, tags: merged };
      updatedCount++;
    }
  }

  if (updatedCount > 0) {
    await persistAvatarNotes();
    populateTagFilter();
    renderGrid(true);
    if (isTagManagerOpen) {
      renderTagManagerList();
      renderAutoRuleList();
    }
    recordNotesUndo(prevNotes, prevTagFilter, `${updatedCount}体への自動タグ付与`);
  }

  if (!silent) {
    showTagManagerStatus(
      updatedCount > 0
        ? `${updatedCount}体のアバターにタグを自動付与しました`
        : "新しく付与するタグはありませんでした（すべて付与済み）"
    );
  }

  return { updatedCount };
};

const renderAutoRuleList = () => {
  autoRunRulesCheckboxEl.checked = autoRunRulesOnRefresh;
  const enabledCount = autoTagRules.filter((r) => r.enabled).length;
  importKeywordsToRulesBtn.disabled = savedKeywords.length === 0;
  runAllRulesBtn.disabled = enabledCount === 0 || allAvatars.length === 0;

  autoRuleListEl.textContent = "";

  if (autoTagRules.length === 0) {
    const emptyEl = document.createElement("div");
    emptyEl.className = "tag-manager-empty";
    emptyEl.textContent = "ルールがありません。上のフォームから「条件キーワード」と「付与するタグ」を登録してください。";
    autoRuleListEl.appendChild(emptyEl);
    return;
  }

  for (const rule of autoTagRules) {
    let matchedCount = 0;
    let pendingCount = 0;
    for (const avatar of allAvatars) {
      if (!avatarMatchesAutoTagRule(avatar, rule)) continue;
      matchedCount++;
      const meta = getAvatarMeta(avatar.id);
      const merged = parseCustomTags([...meta.tags, ...rule.tags].join(","));
      if (merged.length > meta.tags.length) pendingCount++;
    }

    const row = document.createElement("div");
    row.className = `auto-rule-row${rule.enabled ? "" : " disabled"}`;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "tag-manager-checkbox";
    checkbox.checked = rule.enabled;
    checkbox.title = rule.enabled ? "ルールを無効にする" : "ルールを有効にする";
    checkbox.addEventListener("change", async () => {
      rule.enabled = checkbox.checked;
      await persistAutoTagRules();
      renderAutoRuleList();
    });

    const info = document.createElement("div");
    info.className = "auto-rule-info";

    const condEl = document.createElement("div");
    condEl.className = "auto-rule-cond";
    condEl.textContent = `条件: ${rule.keywords.join(" / ")}`;

    const tagsEl = document.createElement("div");
    tagsEl.className = "auto-rule-tags";
    for (const tag of rule.tags) {
      const chip = document.createElement("span");
      chip.className = "chip custom-tag";
      chip.textContent = `#${tag}`;
      tagsEl.appendChild(chip);
    }

    const matchEl = document.createElement("div");
    matchEl.className = "auto-rule-match";
    matchEl.textContent = pendingCount > 0
      ? `該当: ${matchedCount}体（未付与 ${pendingCount}体）`
      : `該当: ${matchedCount}体（付与済み）`;

    info.appendChild(condEl);
    info.appendChild(tagsEl);
    info.appendChild(matchEl);

    const btns = document.createElement("div");
    btns.className = "tag-manager-row-btns";

    const runBtn = document.createElement("button");
    runBtn.type = "button";
    runBtn.className = "tag-manager-btn";
    runBtn.textContent = "適用";
    runBtn.disabled = allAvatars.length === 0;
    runBtn.addEventListener("click", () => applyAutoTagRules([rule]));

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "tag-manager-btn";
    editBtn.textContent = "編集";
    editBtn.addEventListener("click", async () => {
      const nextKw = window.prompt("条件キーワードをカンマ区切りで入力してください:", rule.keywords.join(", "));
      if (nextKw === null) return;
      const keywords = parseKeywordTerms(nextKw);
      if (keywords.length === 0) return;

      const nextTags = window.prompt("付与するカスタムタグをカンマ区切りで入力してください:", rule.tags.join(", "));
      if (nextTags === null) return;
      const tags = parseCustomTags(nextTags);
      if (tags.length === 0) return;

      rule.keywords = keywords;
      rule.tags = tags;
      await persistAutoTagRules();
      renderAutoRuleList();
      showTagManagerStatus("ルールを更新しました");
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "tag-manager-btn danger";
    delBtn.textContent = "削除";
    delBtn.addEventListener("click", async () => {
      autoTagRules = autoTagRules.filter((r) => r.id !== rule.id);
      await persistAutoTagRules();
      renderAutoRuleList();
      showTagManagerStatus("ルールを削除しました");
    });

    btns.appendChild(runBtn);
    btns.appendChild(editBtn);
    btns.appendChild(delBtn);

    row.appendChild(checkbox);
    row.appendChild(info);
    row.appendChild(btns);
    autoRuleListEl.appendChild(row);
  }
};

const addAutoTagRule = async () => {
  const keywords = parseKeywordTerms(ruleKeywordsInputEl.value);
  const tags = parseCustomTags(ruleTagsInputEl.value);
  if (keywords.length === 0 || tags.length === 0) {
    showTagManagerStatus("条件キーワードと付与するタグの両方を入力してください");
    return;
  }

  autoTagRules.push({
    id: `rule_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    keywords,
    tags,
    enabled: true
  });

  await persistAutoTagRules();
  ruleKeywordsInputEl.value = "";
  ruleTagsInputEl.value = "";
  renderAutoRuleList();
  showTagManagerStatus("ルールを追加しました（「適用」または「今すぐ実行」で反映）");
};

const importKeywordsToAutoRules = async () => {
  if (savedKeywords.length === 0) {
    showTagManagerStatus("取り込める集計キーワードがありません");
    return;
  }

  let addedCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;

  for (const group of savedKeywords) {
    const label = group.label;
    const terms = Array.isArray(group.terms) && group.terms.length > 0 ? group.terms : [label];
    const existing = autoTagRules.find(
      (rule) => rule.tags.length === 1 && rule.tags[0].toLowerCase() === label.toLowerCase()
    );

    if (existing) {
      const mergedKeywords = parseKeywordTerms([...existing.keywords, ...terms].join(","));
      if (mergedKeywords.length > existing.keywords.length) {
        existing.keywords = mergedKeywords;
        updatedCount++;
      } else {
        skippedCount++;
      }
      continue;
    }

    autoTagRules.push({
      id: `rule_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      keywords: [...terms],
      tags: [label],
      enabled: true
    });
    addedCount++;
  }

  if (addedCount > 0 || updatedCount > 0) {
    await persistAutoTagRules();
    renderAutoRuleList();
  }

  const parts = [];
  if (addedCount > 0) parts.push(`${addedCount}件追加`);
  if (updatedCount > 0) parts.push(`${updatedCount}件の表記ゆれを更新`);
  if (skippedCount > 0) parts.push(`${skippedCount}件は登録済み`);

  showTagManagerStatus(
    addedCount > 0 || updatedCount > 0
      ? `集計キーワードを取り込みました（${parts.join(" / ")}）`
      : `すべての集計キーワードは取り込み済みです（${skippedCount}件）`
  );
};

const setTagManagerTab = (tabName) => {
  activeTagManagerTab = tabName === "rules" ? "rules" : "tags";
  tagManagerTagsPaneEl.hidden = activeTagManagerTab !== "tags";
  tagManagerRulesPaneEl.hidden = activeTagManagerTab !== "rules";

  tagManagerTabBtns.forEach((btn) => {
    const isActive = btn.dataset.tab === activeTagManagerTab;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-selected", String(isActive));
  });

  if (activeTagManagerTab === "rules") renderAutoRuleList();
  else renderTagManagerList();
};

const openTagManagerModal = () => {
  selectedManageTags.clear();
  showTagManagerStatus("");
  setTagManagerTab(activeTagManagerTab);
  isTagManagerOpen = true;
  tagManagerModalEl.classList.add("open");
  document.body.style.overflow = "hidden";
};

const closeTagManagerModal = () => {
  isTagManagerOpen = false;
  selectedManageTags.clear();
  tagManagerModalEl.classList.remove("open");
  if (!activeModalAvatarId) document.body.style.overflow = "";
};

// =============================================================================
// カード生成 & グリッド描画
// =============================================================================
const createAvatarCard = (avatar) => {
  const isWearing = Boolean(currentAvatarId && avatar.id === currentAvatarId);
  const favGroups = getAvatarFavoriteGroups(avatar.id);

  const card = document.createElement("article");
  card.className = `card${isWearing ? " wearing" : ""}`;
  card.dataset.avatarId = avatar.id;
  if (isSelectMode && selectedAvatarIds.has(avatar.id)) card.classList.add("selected");
  card.addEventListener("click", (e) => {
    if (isSelectMode) {
      toggleAvatarSelection(avatar.id, e.shiftKey);
      return;
    }
    openAvatarModal(avatar.id);
  });

  const thumbWrap = document.createElement("div");
  thumbWrap.className = "thumb-wrap";

  if (avatar.thumbnailUrl) {
    const img = document.createElement("img");
    img.className = "thumb-img";
    img.src = avatar.thumbnailUrl;
    img.alt = avatar.name || "";
    img.loading = "lazy";
    img.referrerPolicy = "no-referrer";
    img.addEventListener("error", () => img.replaceWith(createThumbPlaceholder()));
    thumbWrap.appendChild(img);
  } else {
    thumbWrap.appendChild(createThumbPlaceholder());
  }

  const badge = document.createElement("span");
  const isPublic = avatar.releaseStatus === "public";
  badge.className = `status-badge ${isPublic ? "public" : "private"}`;
  badge.textContent = isPublic ? "Public" : "Private";
  thumbWrap.appendChild(badge);

  if (isWearing) {
    const wearingBadge = document.createElement("span");
    wearingBadge.className = "wearing-badge";
    wearingBadge.textContent = t("wearing");
    thumbWrap.appendChild(wearingBadge);
  }

  if (favGroups.length > 0) {
    const favBadge = document.createElement("span");
    favBadge.className = "fav-badge";
    favBadge.textContent = "★";
    favBadge.title = `お気に入り: ${favGroups.map(getFavoriteGroupLabel).join(" / ")}`;
    thumbWrap.appendChild(favBadge);
  }

  const checkBadge = document.createElement("span");
  checkBadge.className = "select-check";
  checkBadge.setAttribute("aria-hidden", "true");
  checkBadge.textContent = isSelectMode && selectedAvatarIds.has(avatar.id) ? "✓" : "";
  thumbWrap.appendChild(checkBadge);

  card.appendChild(thumbWrap);

  const body = document.createElement("div");
  body.className = "card-body";

  const title = document.createElement("a");
  title.className = "card-title";
  title.href = getAvatarPageUrl(avatar.id);
  title.target = "_blank";
  title.rel = "noopener noreferrer";
  title.textContent = avatar.name || avatar.id;
  title.addEventListener("click", (e) => e.stopPropagation());
  body.appendChild(title);

  const chips = document.createElement("div");
  chips.className = "chips";
  if (avatar.platforms) {
    for (const p of avatar.platforms.split(" / ")) {
      const chip = document.createElement("span");
      chip.className = "chip";
      chip.textContent = p;
      chips.appendChild(chip);
    }
  }
  if (avatar.unityVersion) {
    const chip = document.createElement("span");
    chip.className = "chip";
    chip.textContent = `Unity ${avatar.unityVersion}`;
    chips.appendChild(chip);
  }

  const meta = getAvatarMeta(avatar.id);
  for (const tag of meta.tags) {
    const chip = document.createElement("span");
    chip.className = "chip custom-tag";
    chip.textContent = `#${tag}`;
    chips.appendChild(chip);
  }
  if (meta.note) {
    const noteChip = document.createElement("span");
    noteChip.className = "chip has-note";
    noteChip.textContent = t("hasNote");
    noteChip.title = meta.note;
    chips.appendChild(noteChip);
  }

  if (chips.childElementCount > 0) body.appendChild(chips);

  const sizeEl = document.createElement("div");
  sizeEl.className = "card-download-size";
  sizeEl.dataset.sizeAvatarId = avatar.id;
  renderCardDownloadSize(sizeEl);
  body.appendChild(sizeEl);

  if (avatar.description && avatar.description.trim()) {
    const desc = document.createElement("div");
    desc.className = "card-desc";
    desc.textContent = avatar.description.trim();
    desc.title = avatar.description.trim();
    body.appendChild(desc);
  }

  const footer = document.createElement("div");
  footer.className = "card-footer";

  const dateEl = document.createElement("span");
  dateEl.textContent = t("cardDates", formatShortDate(avatar.updated_at), formatShortDate(avatar.created_at));

  const footerActions = document.createElement("div");
  footerActions.className = "card-footer-actions";

  const wearBtn = document.createElement("button");
  wearBtn.type = "button";
  wearBtn.dataset.avatarId = avatar.id;
  wearBtn.className = `wear-btn${isWearing ? " wearing" : ""}`;
  wearBtn.textContent = changingAvatarId === avatar.id ? t("switching") : isWearing ? t("wearing") : t("wear");
  wearBtn.title = isWearing ? t("modalWearing") : t("modalWearBtn");
  wearBtn.disabled = Boolean(isWearing || changingAvatarId);
  wearBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    void changeIntoAvatar(avatar);
  });

  const copyIdBtn = document.createElement("button");
  copyIdBtn.type = "button";
  copyIdBtn.className = "copy-id-btn";
  copyIdBtn.textContent = t("copyId");
  copyIdBtn.addEventListener("click", async (e) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(avatar.id);
      copyIdBtn.textContent = t("copiedShort");
      setTimeout(() => {
        copyIdBtn.textContent = t("copyId");
      }, 1200);
    } catch {
      copyIdBtn.textContent = t("failedShort");
    }
  });

  footerActions.appendChild(wearBtn);
  footerActions.appendChild(copyIdBtn);

  footer.appendChild(dateEl);
  footer.appendChild(footerActions);
  body.appendChild(footer);
  card.appendChild(body);
  return card;
};

const updateResetBtnState = () => {
  const isDefault =
    searchInputEl.value === "" &&
    statusFilterEl.value === "all" &&
    platformFilterEl.value === "all" &&
    sizeMinInputEl.value === "" && sizeMaxInputEl.value === "" &&
    !sizeMinInputEl.validity.badInput && !sizeMaxInputEl.validity.badInput &&
    unityFilterEl.value === "all" &&
    yearFilterEl.value === "all" &&
    staleFilterEl.value === "all" &&
    favoriteFilterEl.value === "all" &&
    tagFilterEl.value === "all" &&
    sortSelectEl.value === "updated_desc" &&
    activeKeywordFilters.size === 0 &&
    keywordMatchMode === "or";
  resetFiltersBtn.disabled = isDefault;
};

const resetFilters = () => {
  searchInputEl.value = "";
  statusFilterEl.value = "all";
  platformFilterEl.value = "all";
  sizeMinInputEl.value = "";
  sizeMaxInputEl.value = "";
  unityFilterEl.value = "all";
  yearFilterEl.value = "all";
  staleFilterEl.value = "all";
  favoriteFilterEl.value = "all";
  tagFilterEl.value = "all";
  sortSelectEl.value = "updated_desc";
  activeKeywordFilters.clear();
  keywordMatchMode = "or";
  renderGrid(false);
  saveDashboardState();
};

const renderGrid = (preserveLimit = false) => {
  if (!preserveLimit) visibleLimit = PAGE_SIZE;

  const query = searchInputEl.value.trim().toLowerCase();
  const statusVal = statusFilterEl.value;
  const platformVal = platformFilterEl.value;
  const { min, max, error: sizeRangeError } = readSizeRange();
  const unityVal = unityFilterEl.value;
  const yearVal = yearFilterEl.value;
  const staleDays = staleFilterEl.value === "all" ? 0 : Number(staleFilterEl.value);
  const favVal = favoriteFilterEl.value;
  const tagVal = tagFilterEl.value;
  const now = Date.now();

  const filtered = allAvatars.filter((a) => {
    if (statusVal !== "all" && a.releaseStatus !== statusVal) return false;
    if (platformVal !== "all" && !(a.platforms || "").includes(platformVal)) return false;
    if (unityVal !== "all" && (a.unityVersion || "") !== unityVal) return false;

    if (yearVal !== "all") {
      const y = a.created_at ? String(new Date(a.created_at).getFullYear()) : "";
      if (y !== yearVal) return false;
    }

    if (staleDays > 0) {
      const updatedMs = a.updated_at ? new Date(a.updated_at).getTime() : 0;
      if (!updatedMs || (now - updatedMs) / (1000 * 60 * 60 * 24) < staleDays) return false;
    }

    if (favVal !== "all") {
      const groups = getAvatarFavoriteGroups(a.id);
      if (favVal === "favorited" && groups.length === 0) return false;
      if (favVal === "unfavorited" && groups.length > 0) return false;
      if (favVal.startsWith("group:")) {
        const targetGroup = favVal.slice("group:".length);
        if (!groups.includes(targetGroup)) return false;
      }
    }

    const meta = getAvatarMeta(a.id);

    if (tagVal !== "all") {
      if (tagVal === HAS_NOTE_OR_TAG_FILTER) {
        if (!meta.note && meta.tags.length === 0) return false;
      } else if (!meta.tags.includes(tagVal)) {
        return false;
      }
    }

    if (activeKeywordFilters.size > 0 && savedKeywords.length > 0) {
      const selectedGroups = savedKeywords.filter((g) => activeKeywordFilters.has(g.label));
      const includeUnclassified = activeKeywordFilters.has(UNCLASSIFIED_FILTER);

      if (selectedGroups.length > 0 || includeUnclassified) {
        const isUnclassified = !savedKeywords.some((group) => avatarMatchesKeywordGroup(a, group));
        if (keywordMatchMode === "and") {
          const matchesAllGroups = selectedGroups.every((group) => avatarMatchesKeywordGroup(a, group));
          if (includeUnclassified && !isUnclassified) return false;
          if (!matchesAllGroups) return false;
        } else {
          const matchesAnyGroup = selectedGroups.some((group) => avatarMatchesKeywordGroup(a, group));
          if (!matchesAnyGroup && !(includeUnclassified && isUnclassified)) return false;
        }
      }
    }

    if (query) {
      const favGroups = getAvatarFavoriteGroups(a.id);
      const favTokens = favGroups.length > 0
        ? ["favorite", "fav", "お気に入り", "★", ...favGroups, ...favGroups.map(getFavoriteGroupLabel)]
        : [];
      const target = [
        a.name, a.description, a.id, a.unityVersion, a.platforms,
        a.releaseStatus, meta.note, meta.tags.join(" "), favTokens.join(" ")
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      const terms = query.split(/[\s\u3000]+/).filter(Boolean);
      if (!terms.every((term) => target.includes(term))) return false;
    }

    return true;
  });

  const sorted = sortAvatars(filtered, sortSelectEl.value);
  sizeFilterCandidates = !sizeRangeError && (min !== null || max !== null) ? sorted : null;
  filteredAvatars = sizeFilterCandidates
    ? sorted.filter((avatar) => S.matchesDownloadSize(getDownloadSize(avatar.id)?.sizes, platformVal, min, max))
    : sorted;
  const uncheckedCount = sizeFilterCandidates ? uncheckedSizeCandidates().length : 0;
  sizeRangeStatusEl.hidden = !sizeRangeError && !sizeFilterCandidates;
  for (const input of [sizeMinInputEl, sizeMaxInputEl]) input.setAttribute("aria-invalid", String(Boolean(sizeRangeError)));
  if (sizeRangeError) {
    sizeRangeStatusEl.textContent = t(sizeRangeError);
  } else if (sizeFilterCandidates) {
    const scope = t("sizeRangeScope", platformVal === "all" ? t("sizeRangeAny") : platformVal);
    sizeRangeStatusEl.textContent = uncheckedCount ? `${scope} · ${t("sizeRangePending", uncheckedCount)}` : scope;
  } else {
    sizeRangeStatusEl.textContent = "";
  }
  renderSizeBatch();
  updateResetBtnState();
  renderKeywordPanel();
  renderTrendPanel();
  csvBtn.disabled = filteredAvatars.length === 0;
  gridEl.textContent = "";

  if (allAvatars.length === 0) {
    resultCountEl.textContent = t("noCache");
    loadMoreWrapEl.hidden = true;
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = t("emptyNoCache");
    gridEl.appendChild(empty);
    syncSelectionUi();
    return;
  }

  if (filteredAvatars.length === 0) {
    resultCountEl.textContent = `0 / ${allAvatars.length}${t("unit")}`;
    loadMoreWrapEl.hidden = true;
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = t(uncheckedCount ? "sizeRangeEmpty" : "emptyNoMatch");
    gridEl.appendChild(empty);
    syncSelectionUi();
    return;
  }

  const showing = visibleAvatars();
  resultCountEl.textContent =
    showing.length < filteredAvatars.length
      ? t("resultPartial", filteredAvatars.length, showing.length, allAvatars.length)
      : t("resultAll", filteredAvatars.length, allAvatars.length);

  const frag = document.createDocumentFragment();
  for (const avatar of showing) frag.appendChild(createAvatarCard(avatar));
  gridEl.appendChild(frag);

  const remaining = filteredAvatars.length - showing.length;
  if (remaining > 0) {
    loadMoreBtn.textContent = t("loadMore", remaining);
    loadMoreWrapEl.hidden = false;
  } else {
    loadMoreWrapEl.hidden = true;
  }

  syncSelectionUi();
};

// =============================================================================
// キャッシュ読込・API直接再取得・JSON入出力
// =============================================================================
const applyDashboardState = (state) => {
  sizeMinInputEl.value = S.isSizeBound(state?.sizeMinMiB) ? String(state.sizeMinMiB) : "";
  sizeMaxInputEl.value = S.isSizeBound(state?.sizeMaxMiB) ? String(state.sizeMaxMiB) : "";
  if (!state || typeof state !== "object") {
    themeMode = "system";
    currentLang = "ja";
    applyThemeMode();
    applyLanguage();
    applyKeywordPanelCollapsed();
    applyTrendPanelCollapsed();
    applyViewMode();
    return;
  }

  themeMode = ["system", "light", "dark"].includes(state.theme) ? state.theme : "system";
  currentLang = state.lang === "en" ? "en" : "ja";
  applyThemeMode();
  applyLanguage();

  searchInputEl.value = typeof state.search === "string" ? state.search : "";
  setSelectValueIfExists(statusFilterEl, state.status);
  setSelectValueIfExists(platformFilterEl, state.platform);
  setSelectValueIfExists(unityFilterEl, state.unity);
  setSelectValueIfExists(yearFilterEl, state.year);
  setSelectValueIfExists(staleFilterEl, state.stale);
  setSelectValueIfExists(favoriteFilterEl, state.favorite);
  setSelectValueIfExists(tagFilterEl, state.tag);
  if (state.sort && [...sortSelectEl.options].some((o) => o.value === state.sort)) {
    sortSelectEl.value = state.sort;
  }

  activeKeywordFilters = new Set();
  if (savedKeywords.length > 0) {
    const rawFilters = Array.isArray(state.keywordFilters)
      ? state.keywordFilters
      : (typeof state.keywordFilter === "string" ? [state.keywordFilter] : []);
    const validLabels = new Set(savedKeywords.map((g) => g.label));
    for (const key of rawFilters) {
      if (key === UNCLASSIFIED_FILTER || validLabels.has(key)) {
        activeKeywordFilters.add(key);
      }
    }
  }

  keywordMatchMode = state.keywordMatchMode === "and" ? "and" : "or";
  isKeywordPanelCollapsed = Boolean(state.keywordPanelCollapsed);
  applyKeywordPanelCollapsed();

  isTrendPanelCollapsed = Boolean(state.trendPanelCollapsed);
  trendGranularity = state.trendGranularity === "year" ? "year" : "month";
  trendMetric = ["both", "added", "cumulative"].includes(state.trendMetric) ? state.trendMetric : "both";
  trendUseFiltered = Boolean(state.trendUseFiltered);
  trendGranularitySelectEl.value = trendGranularity;
  trendMetricSelectEl.value = trendMetric;
  trendFilterSyncCheckboxEl.checked = trendUseFiltered;
  applyTrendPanelCollapsed();

  viewMode = state.viewMode === "compact" ? "compact" : "standard";
  applyViewMode();
};

const applyCache = (cache) => {
  if (cache) cache = S.validateCache(cache);
  if (cache?.ownerId !== cacheOwnerId || (cache?.fetchedAt || "") !== lastCacheFetchedAt) {
    if (sizeBatch?.active) sizeBatch.stopRequested = true;
    else sizeBatch = null;
  }
  allAvatars = cache ? cache.avatars : [];
  lastCacheFetchedAt = cache && cache.fetchedAt ? cache.fetchedAt : "";
  cacheOwnerId = cache?.ownerId || "";
  favoriteMap = cache && cache.favoriteMap && typeof cache.favoriteMap === "object" ? cache.favoriteMap : {};
  favoriteGroups = cache && cache.favoriteGroups && typeof cache.favoriteGroups === "object" ? cache.favoriteGroups : {};
  currentAvatarId = cache && typeof cache.currentAvatarId === "string" ? cache.currentAvatarId : "";
  currentAvatarInfo = cache && cache.currentAvatarInfo && typeof cache.currentAvatarInfo === "object" ? cache.currentAvatarInfo : null;

  const validIdSet = new Set(allAvatars.map((a) => a.id));
  for (const id of [...selectedAvatarIds]) {
    if (!validIdSet.has(id)) selectedAvatarIds.delete(id);
  }

  populateUnityFilter(allAvatars);
  populateYearFilter(allAvatars);
  populateFavoriteFilter();
  populateTagFilter();
  renderCurrentAvatarBanner();
  renderAvatarDownloadSizes();
  updateMetaInfoText();
};

const loadFromCache = async () => {
  try {
    const stored = await chrome.storage.local.get([
      CACHE_KEY, KEYWORDS_KEY, STATE_KEY, NOTES_KEY, AUTO_TAG_RULES_KEY, S.KEYS.downloadSizes
    ]);
    downloadSizes = stored[S.KEYS.downloadSizes] || {};

    savedKeywords = normalizeKeywords(stored[KEYWORDS_KEY]);
    avatarNotes = normalizeAvatarNotes(stored[NOTES_KEY]);

    const rulesConfig = normalizeAutoTagRulesConfig(stored[AUTO_TAG_RULES_KEY]);
    autoTagRules = rulesConfig.rules;
    autoRunRulesOnRefresh = rulesConfig.autoRunOnRefresh;

    applyCache(stored[CACHE_KEY] || null);
    applyDashboardState(stored[STATE_KEY] || null);
    renderGrid(false);
  } catch (err) {
    metaInfoEl.classList.add("error");
    metaInfoEl.textContent = `読み込みに失敗しました: ${err.message}`;
    throw err;
  }
};

const extractPlatformSummary = S.extractPlatformSummary;

const refreshFromApi = () => fetchJobUi.start();

const exportBackupJson = async () => {
  try {
    const stored = await chrome.storage.local.get(S.DATA_KEYS);
    // Include edits still in memory after a quota failure, so exporting is also a recovery path.
    Object.assign(stored, storageWriter.snapshot(), {
      [KEYWORDS_KEY]: savedKeywords, [NOTES_KEY]: avatarNotes,
      [AUTO_TAG_RULES_KEY]: { rules: autoTagRules, autoRunOnRefresh: autoRunRulesOnRefresh }
    });
    const blob = new Blob([JSON.stringify(S.createBackup(stored), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "vrchat_avatar_dashboard_backup_" + new Date().toISOString().slice(0, 10).replace(/-/g, "") + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (error) {
    metaInfoEl.classList.add("error"); metaInfoEl.textContent = error.message;
  }
};

const importBackupJson = async (file) => {
  if (!file) return;
  try {
    if (file.size > S.MAX_BACKUP_BYTES) throw new Error(currentLang === "en" ? "Backup exceeds 10 MiB." : "バックアップが10MiBを超えています。");
    const payload = JSON.parse(await file.text());
    const values = S.validateBackup(payload);
    const count = values[CACHE_KEY]?.avatars?.length;
    const message = currentLang === "en"
      ? "Replace the included data" + (count === undefined ? "" : " (" + count + " avatars)") + "? A local pre-restore snapshot will be kept."
      : "含まれるデータ" + (count === undefined ? "" : "（アバター" + count + "体）") + "を置き換えますか？ 復元前データはローカルに保存します。";
    if (!window.confirm(message)) return;
    document.body.inert = true;
    await storageWriter.drain();
    if (storageWriter.pending.size) throw new Error("先に未保存の変更を保存してください / Save pending edits first");
    await S.rpc("RESTORE_BACKUP", { payload });
    notesUndoStack = []; hideUndoToast();
    await loadFromCache();
    await updateStorageInfo();
    metaInfoEl.classList.remove("error");
    metaInfoEl.textContent = currentLang === "en" ? "Backup restored." : "バックアップを復元しました。";
  } catch (error) {
    metaInfoEl.classList.add("error");
    metaInfoEl.textContent = (currentLang === "en" ? "Restore failed: " : "JSON復元に失敗しました: ") + error.message;
  } finally {
    document.body.inert = false;
    importJsonFileEl.value = "";
  }
};

// =============================================================================
// イベントリスナー登録
// =============================================================================
themeSelectEl.addEventListener("change", () => {
  themeMode = ["system", "light", "dark"].includes(themeSelectEl.value) ? themeSelectEl.value : "system";
  applyThemeMode();
  saveDashboardState();
});

langSelectEl.addEventListener("change", () => {
  currentLang = langSelectEl.value === "en" ? "en" : "ja";
  applyLanguage();
  renderGrid(true);
  saveDashboardState();
});

refreshBtn.addEventListener("click", refreshFromApi);
csvBtn.addEventListener("click", downloadFilteredCsv);
exportJsonBtn.addEventListener("click", exportBackupJson);
importJsonBtn.addEventListener("click", () => importJsonFileEl.click());
importJsonFileEl.addEventListener("change", (e) => importBackupJson(e.target.files[0]));

searchInputEl.addEventListener("input", () => {
  renderGrid(false);
  saveDashboardState();
});

for (const input of [sizeMinInputEl, sizeMaxInputEl]) {
  input.addEventListener("input", () => {
    renderGrid(false);
    saveDashboardState();
  });
}

[
  statusFilterEl, platformFilterEl, unityFilterEl,
  yearFilterEl, staleFilterEl, favoriteFilterEl, tagFilterEl, sortSelectEl
].forEach((el) => {
  el.addEventListener("change", () => {
    renderGrid(false);
    saveDashboardState();
  });
});

syncCurrentAvatarBtn.addEventListener("click", syncCurrentAvatarOnly);
currentAvatarDetailBtn.addEventListener("click", () => {
  if (!currentAvatarId) return;
  const idx = filteredAvatars.findIndex((a) => a.id === currentAvatarId);
  if (idx !== -1) {
    openAvatarModal(currentAvatarId);
  } else {
    // 現在のフィルタで隠れている場合はフィルタをリセットしてから開く
    resetFilters();
    openAvatarModal(currentAvatarId);
  }
});

resetFiltersBtn.addEventListener("click", resetFilters);

toggleKeywordPanelBtn.addEventListener("click", () => {
  isKeywordPanelCollapsed = !isKeywordPanelCollapsed;
  applyKeywordPanelCollapsed();
  saveDashboardState();
});

addKeywordBtn.addEventListener("click", addKeyword);
keywordInputEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    addKeyword();
  }
});

copyKwPngBtn.addEventListener("click", copyKeywordChartPng);
saveKwPngBtn.addEventListener("click", downloadKeywordChartPng);

toggleTrendPanelBtn.addEventListener("click", () => {
  isTrendPanelCollapsed = !isTrendPanelCollapsed;
  applyTrendPanelCollapsed();
  if (!isTrendPanelCollapsed) renderTrendPanel();
  saveDashboardState();
});

trendGranularitySelectEl.addEventListener("change", () => {
  trendGranularity = trendGranularitySelectEl.value === "year" ? "year" : "month";
  hoveredTrendIdx = -1;
  renderTrendPanel();
  saveDashboardState();
});

trendMetricSelectEl.addEventListener("change", () => {
  trendMetric = trendMetricSelectEl.value;
  renderTrendPanel();
  saveDashboardState();
});

trendFilterSyncCheckboxEl.addEventListener("change", () => {
  trendUseFiltered = trendFilterSyncCheckboxEl.checked;
  hoveredTrendIdx = -1;
  renderTrendPanel();
  saveDashboardState();
});

copyTrendPngBtn.addEventListener("click", copyTrendChartPng);
saveTrendPngBtn.addEventListener("click", downloadTrendChartPng);

trendCanvasEl.addEventListener("mousemove", (e) => {
  if (trendHitBoxes.length === 0 || lastTrendSeries.length === 0) return;
  const rect = trendCanvasEl.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const hit = trendHitBoxes.find((b) => x >= b.x1 && x <= b.x2);
  const nextIdx = hit ? hit.idx : -1;

  if (nextIdx !== hoveredTrendIdx) {
    hoveredTrendIdx = nextIdx;
    renderTrendPanel();
  }

  if (hit) {
    const item = lastTrendSeries[hit.idx];
    trendTooltipEl.textContent = t("trendTooltip", item.label, item.added, item.cumulative);
    trendTooltipEl.style.display = "block";
    const tipW = trendTooltipEl.offsetWidth || 180;
    const left = Math.min(Math.max(8, hit.centerX - tipW / 2), rect.width - tipW - 8);
    trendTooltipEl.style.left = `${left}px`;
    trendTooltipEl.style.top = "8px";
  } else {
    trendTooltipEl.style.display = "none";
  }
});

trendCanvasEl.addEventListener("mouseleave", () => {
  if (hoveredTrendIdx !== -1) {
    hoveredTrendIdx = -1;
    renderTrendPanel();
  }
  trendTooltipEl.style.display = "none";
});

trendCanvasEl.addEventListener("click", (e) => {
  if (trendHitBoxes.length === 0 || lastTrendSeries.length === 0) return;
  const rect = trendCanvasEl.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const hit = trendHitBoxes.find((b) => x >= b.x1 && x <= b.x2);
  if (!hit) return;

  const targetYear = lastTrendSeries[hit.idx].year;
  yearFilterEl.value = yearFilterEl.value === targetYear ? "all" : targetYear;
  renderGrid(false);
  saveDashboardState();
});

window.addEventListener("resize", () => {
  if (!isTrendPanelCollapsed && lastTrendSeries.length > 0) {
    renderTrendPanel();
  }
});

if (darkModeQuery.addEventListener) {
  darkModeQuery.addEventListener("change", () => {
    if (!isTrendPanelCollapsed && lastTrendSeries.length > 0) renderTrendPanel();
  });
}

viewModeBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    const nextMode = btn.dataset.view === "compact" ? "compact" : "standard";
    if (viewMode === nextMode) return;
    viewMode = nextMode;
    applyViewMode();
    saveDashboardState();
  });
});

selectModeBtn.addEventListener("click", () => setSelectMode(!isSelectMode));

selectAllFilteredBtn.addEventListener("click", () => {
  for (const a of filteredAvatars) selectedAvatarIds.add(a.id);
  lastSelectedIndex = filteredAvatars.length - 1;
  syncSelectionUi();
});

clearSelectionBtn.addEventListener("click", () => {
  selectedAvatarIds.clear();
  lastSelectedIndex = -1;
  syncSelectionUi();
});

bulkCopyIdsBtn.addEventListener("click", copySelectedIds);
bulkCsvBtn.addEventListener("click", downloadSelectedCsv);
bulkOpenTabsBtn.addEventListener("click", openSelectedAvatarTabs);

bulkTagInputEl.addEventListener("input", syncSelectionUi);
bulkTagInputEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !bulkAddTagBtn.disabled) {
    e.preventDefault();
    applyBulkTags("add");
  }
});
bulkAddTagBtn.addEventListener("click", () => applyBulkTags("add"));
bulkRemoveTagBtn.addEventListener("click", () => applyBulkTags("remove"));

bulkNoteInputEl.addEventListener("input", syncSelectionUi);
bulkNoteInputEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !bulkAppendNoteBtn.disabled) {
    e.preventDefault();
    appendBulkNote();
  }
});
bulkAppendNoteBtn.addEventListener("click", appendBulkNote);
bulkClearNoteBtn.addEventListener("click", clearBulkNote);

loadMoreBtn.addEventListener("click", () => {
  visibleLimit += PAGE_SIZE;
  renderGrid(true);
});

checkVisibleSizeBtn.addEventListener("click", checkVisibleDownloadSizes);
modalCheckSizeBtn.addEventListener("click", checkAvatarDownloadSizes);
modalCloseBtn.addEventListener("click", closeAvatarModal);
avatarModalEl.addEventListener("click", (e) => {
  if (e.target === avatarModalEl) closeAvatarModal();
});
modalPrevBtn.addEventListener("click", () => {
  if (activeModalIndex > 0) {
    activeModalIndex -= 1;
    renderAvatarModal();
  }
});
modalNextBtn.addEventListener("click", () => {
  if (activeModalIndex < filteredAvatars.length - 1) {
    activeModalIndex += 1;
    renderAvatarModal();
  }
});
modalCopyIdBtn.addEventListener("click", async () => {
  if (activeModalIndex < 0 || activeModalIndex >= filteredAvatars.length) return;
  try {
    await navigator.clipboard.writeText(filteredAvatars[activeModalIndex].id);
    modalCopyIdBtn.textContent = t("modalCopied");
    setTimeout(() => {
      modalCopyIdBtn.textContent = t("modalCopyId");
    }, 1500);
  } catch {
    modalCopyIdBtn.textContent = t("modalCopyFailed");
  }
});
modalTagsInputEl.addEventListener("input", scheduleSaveActiveModalNote);
modalWearBtn.addEventListener("click", () => {
  if (activeModalIndex < 0 || activeModalIndex >= filteredAvatars.length) return;
  void changeIntoAvatar(filteredAvatars[activeModalIndex]);
});
modalNoteInputEl.addEventListener("input", scheduleSaveActiveModalNote);
modalClearNoteBtn.addEventListener("click", () => {
  modalTagsInputEl.value = "";
  modalNoteInputEl.value = "";
  saveActiveModalNote();
});

openTagManagerBtn.addEventListener("click", openTagManagerModal);
closeTagManagerBtn.addEventListener("click", closeTagManagerModal);
closeTagManagerFooterBtn.addEventListener("click", closeTagManagerModal);
tagManagerModalEl.addEventListener("click", (e) => {
  if (e.target === tagManagerModalEl) closeTagManagerModal();
});
tagManagerTabBtns.forEach((btn) => {
  btn.addEventListener("click", () => setTagManagerTab(btn.dataset.tab));
});
tagManagerSelectAllBtn.addEventListener("click", () => {
  const stats = collectAllCustomTagStats();
  if (selectedManageTags.size === stats.length) selectedManageTags.clear();
  else for (const item of stats) selectedManageTags.add(item.tag);
  renderTagManagerList();
});
tagManagerBulkDeleteBtn.addEventListener("click", () => {
  deleteCustomTags([...selectedManageTags]);
});
addAutoRuleBtn.addEventListener("click", addAutoTagRule);
[ruleKeywordsInputEl, ruleTagsInputEl].forEach((input) => {
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addAutoTagRule();
    }
  });
});
autoRunRulesCheckboxEl.addEventListener("change", async () => {
  autoRunRulesOnRefresh = autoRunRulesCheckboxEl.checked;
  await persistAutoTagRules();
});
importKeywordsToRulesBtn.addEventListener("click", importKeywordsToAutoRules);
runAllRulesBtn.addEventListener("click", () => {
  applyAutoTagRules(autoTagRules.filter((r) => r.enabled));
});

undoToastBtn.addEventListener("click", undoLastNotesAction);
undoToastCloseBtn.addEventListener("click", hideUndoToast);

document.addEventListener("keydown", (e) => {
  const tagName = e.target && e.target.tagName;
  const isEditing = tagName === "INPUT" || tagName === "TEXTAREA" || tagName === "SELECT";

  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z") {
    if (!isEditing && notesUndoStack.length > 0) {
      e.preventDefault();
      undoLastNotesAction();
      return;
    }
  }

  if (isTagManagerOpen && e.key === "Escape") {
    closeTagManagerModal();
    return;
  }

  if (!activeModalAvatarId) return;
  if (e.key === "Escape") {
    closeAvatarModal();
    return;
  }
  if (isEditing) return;

  if (e.key === "ArrowLeft" && activeModalIndex > 0) {
    activeModalIndex -= 1;
    renderAvatarModal();
  } else if (e.key === "ArrowRight" && activeModalIndex >= 0 && activeModalIndex < filteredAvatars.length - 1) {
    activeModalIndex += 1;
    renderAvatarModal();
  }
});

const updateStorageInfo = async () => {
  const bytes = await chrome.storage.local.getBytesInUse(null);
  document.getElementById("storageUsage").textContent = (bytes / 1024 / 1024).toFixed(2) + " / 10 MiB";
  const stored = await chrome.storage.local.get(S.KEYS.previous);
  document.getElementById("rollbackRestoreBtn").hidden = !stored[S.KEYS.previous];
};
const fetchJobUi = VrcJobUI.attach({
  refreshButton: refreshBtn, english: () => currentLang === "en",
  onCache: async (cache) => { applyCache(cache); renderGrid(true); await updateStorageInfo(); },
  onComplete: async () => {
    if (autoRunRulesOnRefresh) await applyAutoTagRules(autoTagRules.filter((r) => r.enabled), { silent: true });
  },
  onError: (error) => { metaInfoEl.classList.add("error"); metaInfoEl.textContent = error.message; }
});
document.getElementById("retryStorageBtn").addEventListener("click", async () => {
  try {
    await storageWriter.retry();
    populateTagFilter(); renderGrid(true);
    if (isTagManagerOpen) { renderTagManagerList(); renderAutoRuleList(); }
    if (activeModalAvatarId) renderAvatarModal();
    await updateStorageInfo();
  } catch { /* keep the retry banner and in-memory edits */ }
});
document.getElementById("rollbackRestoreBtn").addEventListener("click", async () => {
  if (!window.confirm(currentLang === "en" ? "Return to the data saved before the last restore?" : "最後のJSON復元前のデータに戻しますか？")) return;
  document.body.inert = true;
  try {
    await storageWriter.drain();
    await S.rpc("ROLLBACK_RESTORE");
    notesUndoStack = []; hideUndoToast();
    await loadFromCache(); await updateStorageInfo();
  } catch (error) { metaInfoEl.classList.add("error"); metaInfoEl.textContent = error.message; }
  finally { document.body.inert = false; }
});
document.getElementById("deleteLocalDataBtn").addEventListener("click", async () => {
  if (!window.confirm(currentLang === "en" ? "Delete all local avatars, notes, tags, rules and snapshots? Export JSON first if needed." : "ローカルの一覧・メモ・タグ・ルール・復元前データを削除しますか？ 必要なら先にJSON保存してください。")) return;
  document.body.inert = true;
  try {
    await storageWriter.drain().catch(() => {});
    storageWriter.pending.clear();
    await S.rpc("CLEAR_DATA");
    location.reload();
  } catch (error) { metaInfoEl.classList.add("error"); metaInfoEl.textContent = error.message; document.body.inert = false; }
});
window.addEventListener("unhandledrejection", (event) => {
  if (event.reason?.name === "StorageWriteError") event.preventDefault();
});
window.addEventListener("beforeunload", (event) => {
  if (storageWriter.pending.size) { event.preventDefault(); event.returnValue = ""; }
});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  if (changes[S.KEYS.downloadSizes]) {
    const saved = changes[S.KEYS.downloadSizes].newValue;
    downloadSizes = saved ? { ...downloadSizes, ...saved } : {};
    refreshSizeFilterResults();
    renderDownloadSizes();
  }
  if (changes[NOTES_KEY] && !storageWriter.pending.has(NOTES_KEY)) {
    avatarNotes = normalizeAvatarNotes(changes[NOTES_KEY].newValue); populateTagFilter(); renderGrid(true);
  }
});
void loadFromCache().then(updateStorageInfo).catch(() => {});
