// Work an agent asks of recordful.app itself, in tabs Recordful opens there
// with the user's sign-in: pictures of a video as edited (the stills page),
// the editor opened at a moment, and voice lines made in the editor. The
// pages report through their DOM, read here with chrome.scripting.
import { AgentBridgeError, AgentErrorCode } from "./errors";

const BASE = process.env.RECORDFUL_EDITOR_BASE || "https://recordful.app";
const VIDEO_ID = /^[\w-]{6,64}$/;
const POLL_MS = 500;
// The bridge's frame is 1 MiB: pictures must fit with their JSON around them.
const MAX_PICTURES_BASE64 = 900 * 1024;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const invalid = (message) => new AgentBridgeError(AgentErrorCode.InvalidParams, message);

const requireVideo = (videoId) => {
  if (typeof videoId !== "string" || !VIDEO_ID.test(videoId)) throw invalid("videoId must be a Recordful video id");
  return videoId;
};

/** Reads `read` (a function run in the page) every POLL_MS until it returns something, or the time runs out. */
const pollTab = async (tabId, read, timeoutMs) => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const tab = await chrome.tabs.get(tabId).catch(() => null);
    if (!tab) throw new AgentBridgeError(AgentErrorCode.NavigationFailed, "The Recordful tab was closed.");
    if (tab.status === "complete") {
      const [answer] = await chrome.scripting.executeScript({ target: { tabId }, func: read }).catch(() => []);
      if (answer?.result) return answer.result;
    }
    await sleep(POLL_MS);
  }
  return null;
};

const signInCheck = (tab) => {
  if (/\/login\b/.test(tab?.url || "")) {
    throw new AgentBridgeError(AgentErrorCode.NotConnected, "Recordful isn't signed in in this Chrome: ask the user to sign in at recordful.app.");
  }
};

/**
 * Pictures of a video as edited: `times` (seconds as played, up to 4), or
 * a 4 by 4 sheet of `from` to `to`. Drawn by the stills page in a tab that
 * stays in the background, then closed.
 */
const stills = async ({ videoId, times, from, to, width } = {}) => {
  const id = requireVideo(videoId);
  const query = new URLSearchParams();
  if (times !== undefined) {
    if (!Array.isArray(times) || !times.length || times.length > 4 || times.some((t) => !Number.isFinite(t) || t < 0)) {
      throw invalid("times must list 1 to 4 moments, in seconds");
    }
    query.set("t", times.join(","));
    query.set("w", String(Math.min(Math.max(Math.round(width || (times.length > 1 ? 960 : 1280)), 320), 1600)));
  } else {
    if (from !== undefined) query.set("from", String(from));
    if (to !== undefined) query.set("to", String(to));
  }
  const tab = await chrome.tabs.create({ url: `${BASE}/editor/${id}/stills?${query}`, active: false });
  try {
    const result = await pollTab(
      tab.id,
      () => {
        const box = document.getElementById("recordful-stills");
        if (!box) return location.pathname.startsWith("/login") ? { state: "login" } : null;
        if (box.dataset.state === "drawing") return null;
        return {
          state: box.dataset.state,
          error: box.dataset.error || null,
          version: box.dataset.version,
          times: JSON.parse(box.dataset.times || "[]"),
          sheet: box.dataset.sheet || null,
          images: [...box.querySelectorAll("img")].map((img) => img.src),
        };
      },
      120000,
    );
    signInCheck(await chrome.tabs.get(tab.id).catch(() => null));
    if (!result) throw new AgentBridgeError(AgentErrorCode.WaitTimeout, "Drawing the frames took over two minutes.");
    if (result.state === "login") signInCheck({ url: "/login" });
    if (result.state === "failed") throw new AgentBridgeError(AgentErrorCode.Internal, `Couldn't draw the frames: ${result.error}`);
    const pictures = result.images.map((src) => src.slice(src.indexOf(",") + 1));
    if (pictures.reduce((sum, data) => sum + data.length, 0) > MAX_PICTURES_BASE64) {
      throw invalid("Those frames are too big to send at once: ask for fewer times, or a smaller width.");
    }
    return { videoId: id, version: result.version, times: result.times, sheet: result.sheet, mimeType: "image/jpeg", pictures };
  } finally {
    await chrome.tabs.remove(tab.id).catch(() => {});
  }
};

const PANELS = new Set(["video", "camera", "audio", "crop", "zoom", "cursor", "captions", "motion", "overlays", "effects", "voice"]);

/** Opens the editor on a video, at a moment and a panel, in front, for the person. */
const openEditor = async ({ videoId, t, panel } = {}) => {
  const id = requireVideo(videoId);
  if (panel !== undefined && !PANELS.has(panel)) throw invalid(`panel must be one of ${[...PANELS].join(", ")}`);
  if (t !== undefined && !(Number.isFinite(t) && t >= 0)) throw invalid("t must be seconds");
  const query = new URLSearchParams({ ...(panel ? { panel } : {}), ...(t !== undefined ? { t: String(t) } : {}) });
  const url = `${BASE}/editor/${id}/edit${query.size ? `?${query}` : ""}`;
  const tab = await chrome.tabs.create({ url, active: true });
  return { url, tabId: tab.id };
};

/**
 * Makes the voice lines an agent wrote on a video, in the editor (in the
 * background, with the user's credits), saves them and closes the tab.
 */
const makeVoiceLines = async ({ videoId, timeoutMs } = {}) => {
  const id = requireVideo(videoId);
  const timeout = Math.min(Math.max(Number(timeoutMs) || 240000, 30000), 600000);
  const tab = await chrome.tabs.create({ url: `${BASE}/editor/${id}/edit?panel=voice&make=voice`, active: false });
  const started = Date.now();
  // Left open when made lines aren't saved yet: closing it would drop sound already paid for.
  let keepOpen = false;
  try {
    const finished = await pollTab(
      tab.id,
      () => {
        const lines = document.getElementById("recordful-voice-lines");
        if (!lines) return location.pathname.startsWith("/login") ? { state: "login" } : null;
        const { engine, waiting, making, refused } = lines.dataset;
        if (engine === "failed" || engine === "unsupported") return { state: "engine", engine };
        if (refused) return { state: "refused", refused };
        if (engine !== "ready" || making === "true") return null;
        if (Number(waiting) > 0) return null;
        // Made: wait for the editor's save, which the page marks.
        const marks = document.documentElement.dataset;
        if (marks.recordfulSaved) return { state: "done" };
        return marks.recordfulSaveFailed ? { state: "unsaved", error: document.querySelector("[data-editor] .text-destructive")?.textContent || null } : null;
      },
      timeout,
    );
    signInCheck(await chrome.tabs.get(tab.id).catch(() => null));
    if (!finished) throw new AgentBridgeError(AgentErrorCode.WaitTimeout, `The lines weren't made within ${Math.round(timeout / 1000)} s; they may still be making in the editor.`);
    if (finished.state === "login") signInCheck({ url: "/login" });
    if (finished.state === "engine") {
      throw new AgentBridgeError(AgentErrorCode.Internal, finished.engine === "unsupported" ? "This browser can't make AI voices." : "The voices couldn't be downloaded. Try again.");
    }
    if (finished.state === "unsaved") {
      keepOpen = true;
      await chrome.tabs.update(tab.id, { active: true }).catch(() => {});
      throw new AgentBridgeError(
        AgentErrorCode.Internal,
        `The lines were made but their sound isn't saved yet${finished.error ? ` (${finished.error})` : ""}. The editor tab is left open and keeps trying: ask the user to leave it open until it saves, and check the cloud storage with get_storage.`,
      );
    }
    if (finished.state === "refused") {
      throw new AgentBridgeError(AgentErrorCode.Internal, `The editor didn't make the lines: ${finished.refused} (no-room: a line doesn't fit where it is; full: cloud storage is full; credits: not enough AI credits).`);
    }
    return { videoId: id, done: true, waitedMs: Date.now() - started };
  } finally {
    if (!keepOpen) await chrome.tabs.remove(tab.id).catch(() => {});
  }
};

export const appCommands = {
  "app.stills": { run: stills, queue: "app" },
  "app.openEditor": { run: openEditor, queue: null },
  "app.makeVoiceLines": { run: makeVoiceLines, queue: "app" },
};
