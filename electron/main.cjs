const { app, BrowserWindow, ipcMain, protocol, net } = require("electron");
const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");
const { ensureReady } = require("../src/setup.cjs");
const { createLiveTracker } = require("../src/live.cjs");
const { refreshGuides, bundled, fetchSharedRun, loadCachedGuides } = require("../src/guides.cjs");
const { syncMissingCardArt, syncMonsterArt, applyMonsterImages } = require("../src/remoteImages.cjs");
const { saveCatalog } = require("../src/catalog.cjs");
const { setGuides, getGuides } = require("../src/recommend.cjs");
const { localSteamId } = require("../src/multiplayer.cjs");
const { buildStats, buildHistory } = require("../src/history.cjs");
const { resolveImageFile } = require("../src/remoteImages.cjs");

let guides = bundled;
let uiLang = "deu";

let win = null;
let runtime = null;
let tracker = null;
let bootPromise = null;

protocol.registerSchemesAsPrivileged([
  { scheme: "sts2", privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } },
]);

function imagePath(kind, slug, variant = "portrait") {
  if (!runtime || !slug) return null;
  return resolveImageFile(runtime.imageDir, kind, slug, variant);
}

function imageUrlFor(kind, slug, variant = "portrait") {
  const file = imagePath(kind, slug, variant);
  if (!file) return null;
  const ext = path.extname(file);
  const suffix = variant === "full" ? "__full" : "";
  return `sts2://asset/${kind}/${slug}${suffix}${ext}`;
}

function createWindow() {
  win = new BrowserWindow({
    width: 1480,
    height: 940,
    minWidth: 1180,
    minHeight: 760,
    backgroundColor: "#0d0b0a",
    title: "STS2 Decktracker",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  win.loadFile(path.join(__dirname, "..", "renderer", "index.html"));
}

async function boot() {
  const send = (channel, payload) => {
    if (win && !win.isDestroyed()) win.webContents.send(channel, payload);
  };
  send("setup-progress", {
    phase: "prepare",
    message: { deu: "Der Tracker wird vorbereitet.", eng: "The tracker is being prepared." },
  });
  runtime = await ensureReady({
    onProgress: () => send("setup-progress", {
      phase: "prepare",
      message: { deu: "Der Tracker wird vorbereitet.", eng: "The tracker is being prepared." },
    }),
  });
  const cachedGuides = loadCachedGuides();
  guides = cachedGuides || bundled;
  setGuides(guides);
  runtime.guideStatus = {
    guides,
    status: cachedGuides ? "cache" : "bundled",
    message: cachedGuides
      ? { deu: "Gespeicherte Deckguides geladen.", eng: "Cached deck guides loaded." }
      : { deu: "Mitgelieferte Deckguides geladen.", eng: "Bundled deck guides loaded." },
  };
  runtime.remoteArt = runtime.catalog.codex || null;
  applyMonsterImages(runtime.catalog);
  tracker = createLiveTracker({
    catalog: runtime.catalog,
    preferredPlayerId: localSteamId(),
    lang: uiLang,
    onUpdate: (state) => send("live-state", state),
  });
  tracker.start();
  send("setup-progress", { phase: "ready", message: "Tracker ist bereit." });
  finishInBackground(send);
}

async function finishInBackground(send) {
  try {
    const guideState = await refreshGuides({ gameDir: runtime.install.gameDir });
    guides = guideState.guides;
    setGuides(guides);
    runtime.guideStatus = guideState;
    send("guides-updated", {
      guides,
      guideStatus: guideState,
    });
  } catch {
    // Cached or bundled guides stay in place if the refresh fails.
  }
  try {
    const monsterReport = await syncMonsterArt(runtime.catalog);
    const report = await syncMissingCardArt(runtime.catalog, runtime.imageDir);
    runtime.remoteArtReport = { ...report, monsters: monsterReport };
    saveCatalog(runtime.catalog, path.join(runtime.dataRoot, "catalog.json"));
    send("art-updated", {
      remoteArtReport: runtime.remoteArtReport,
      monsters: runtime.catalog.monsters || [],
    });
  } catch {
    // Missing remote art stays on the letter fallback.
  }
}

app.whenReady().then(async () => {
  protocol.handle("sts2", (request) => {
    const url = new URL(request.url);
    const parts = `${url.hostname}${url.pathname}`.split("/").filter(Boolean);
    const kind = parts[0] === "asset" ? parts[1] : parts[0];
    const fileName = parts[0] === "asset" ? parts[2] || "" : parts[1] || "";
    const variant = fileName.includes("__full") ? "full" : "portrait";
    const slug = fileName.replace(/\.(webp|png)$/i, "").replace(/__full$/, "");
    const file = imagePath(kind, slug, variant);
    if (!file) return new Response("missing", { status: 404 });
    return net.fetch(pathToFileURL(file).href);
  });
  createWindow();
  bootPromise = boot().catch((error) => {
    if (win) win.webContents.send("setup-progress", { phase: "error", message: error.message });
    throw error;
  });
});

app.on("window-all-closed", () => {
  if (tracker) tracker.stop();
  app.quit();
});

ipcMain.handle("app-ready", async () => {
  if (bootPromise) await bootPromise;
  if (!runtime) return { ok: false };
  let remoteArtReport = null;
  try {
    remoteArtReport = JSON.parse(fs.readFileSync(path.join(runtime.dataRoot, "remote-art-report.json"), "utf8"));
  } catch {
    remoteArtReport = null;
  }
  return {
    ok: true,
    catalog: {
      counts: runtime.catalog.counts,
      characters: runtime.catalog.characters,
      cards: runtime.catalog.cards,
      relics: runtime.catalog.relics,
      potions: runtime.catalog.potions,
      monsters: runtime.catalog.monsters || [],
      encounters: runtime.catalog.encounters || [],
    },
    guides: getGuides(),
    guideStatus: runtime.guideStatus || null,
    remoteArtReport,
    gameDir: runtime.install.gameDir,
  };
});

ipcMain.handle("set-manual-offers", async (_event, ids) => {
  if (tracker) tracker.setManualOffers(ids);
  return true;
});

ipcMain.handle("set-always-on-top", async (_event, value) => {
  if (win) win.setAlwaysOnTop(Boolean(value), "screen-saver");
  return true;
});

ipcMain.handle("image-url", async (_event, kind, slug, variant) => {
  return imageUrlFor(kind, slug, variant === "full" ? "full" : "portrait");
});

ipcMain.handle("fetch-guide-run", async (_event, hash) => {
  return fetchSharedRun(hash);
});

ipcMain.handle("character-stats", async () => {
  if (!runtime) return { ok: false };
  return buildStats(runtime.install.pckPath);
});

ipcMain.handle("run-history", async () => buildHistory());

ipcMain.handle("set-language", async (_event, lang) => {
  uiLang = lang === "eng" ? "eng" : "deu";
  if (tracker) tracker.setLanguage(uiLang);
  return true;
});