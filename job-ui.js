(function (root) {
  "use strict";
  const S = root.VrcDashboard;
  const attach = ({ refreshButton, english = () => false, onCache = async () => {}, onComplete = async () => {}, onError }) => {
    const panel = document.getElementById("fetchJobPanel");
    const status = document.getElementById("fetchJobStatus");
    const pause = document.getElementById("pauseFetchBtn");
    const resume = document.getElementById("resumeFetchBtn");
    let job = null, lastCompleted = null;
    const render = () => {
      panel.hidden = !job;
      const active = job && ["running", "waiting"].includes(job.status);
      refreshButton.disabled = Boolean(active);
      pause.hidden = !active;
      resume.hidden = !job || !["paused", "error"].includes(job.status);
      pause.textContent = english() ? "Pause" : "一時停止";
      resume.textContent = english() ? "Resume" : "再開";
      if (!job) return;
      const phases = english() ? { user: "Checking login", avatars: "Avatars", groups: "Favorite groups", favorites: "Favorites", current: "Current avatar", currentInfo: "Avatar details", commit: "Saving" }
        : { user: "ログイン確認", avatars: "アバター取得", groups: "お気に入りグループ", favorites: "お気に入り取得", current: "現在アバター確認", currentInfo: "詳細確認", commit: "保存" };
      if (job.status === "complete") status.textContent = `${english() ? "Updated" : "取得完了"}: ${job.count}${english() ? " avatars" : "体"}${job.warnings?.length ? " / " + job.warnings.join(" / ") : ""}`;
      else if (job.status === "waiting") status.textContent = `${english() ? "Waiting until" : "待機中・再開予定"} ${new Date(job.nextAt).toLocaleTimeString()} / ${job.error || ""}`;
      else if (job.status === "error") status.textContent = `${english() ? "Stopped" : "取得停止"}: ${job.error}`;
      else status.textContent = `${job.status === "paused" ? (english() ? "Paused" : "一時停止中") : phases[job.phase] || job.phase} / ${job.count}${english() ? " avatars" : "体"}`;
      status.classList.toggle("error", job.status === "error");
    };
    const accept = async (next) => {
      job = next || null;
      render();
      if (job?.status === "complete" && job.id !== lastCompleted) {
        lastCompleted = job.id;
        await onComplete(job);
      }
    };
    const command = async (type) => {
      try { await accept(await S.rpc(type)); }
      catch (error) { onError(error); }
    };
    pause.addEventListener("click", () => { void command("PAUSE_FETCH"); });
    resume.addEventListener("click", () => { void command("RESUME_FETCH"); });
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      void (async () => {
        if (changes[S.KEYS.cache]) await onCache(changes[S.KEYS.cache].newValue || null);
        if (changes[S.KEYS.job]) await accept(changes[S.KEYS.job].newValue);
      })().catch(onError);
    });
    const ready = chrome.storage.local.get(S.KEYS.job).then((stored) => accept(stored[S.KEYS.job])).catch(onError);
    return { start: () => command("START_FETCH"), render, ready };
  };
  root.VrcJobUI = { attach };
})(globalThis);
