const fs = require("fs");
const os = require("os");
const path = require("path");

const DEFAULT_GAME = "C:\\Program Files (x86)\\Steam\\steamapps\\common\\Slay the Spire 2";

function appDataRoot() {
  return path.join(process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming"), "SlayTheSpire2");
}

function trackerDataRoot() {
  return path.join(process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming"), "STS2-Decktracker");
}

function findGameInstall(explicit) {
  const candidates = [
    explicit,
    process.env.STS2_GAME_PATH,
    DEFAULT_GAME,
    "C:\\Program Files\\Steam\\steamapps\\common\\Slay the Spire 2",
    "D:\\Steam\\steamapps\\common\\Slay the Spire 2",
    "E:\\Steam\\steamapps\\common\\Slay the Spire 2",
  ].filter(Boolean);
  for (const dir of candidates) {
    const pck = path.join(dir, "SlayTheSpire2.pck");
    if (fs.existsSync(pck)) {
      return { gameDir: dir, pckPath: pck };
    }
  }
  return null;
}

function listSaveRoots() {
  const steamRoot = path.join(appDataRoot(), "steam");
  if (!fs.existsSync(steamRoot)) return [];
  const roots = [];
  for (const steamId of fs.readdirSync(steamRoot)) {
    const steamDir = path.join(steamRoot, steamId);
    if (!fs.statSync(steamDir).isDirectory()) continue;
    for (const profile of fs.readdirSync(steamDir)) {
      const saves = path.join(steamDir, profile, "saves");
      if (fs.existsSync(saves)) {
        roots.push({ steamId, profile, saves });
      }
    }
  }
  return roots;
}

function findActiveRunFile() {
  const names = ["current_run.save", "current_run_mp.save"];
  let best = null;
  for (const root of listSaveRoots()) {
    for (const name of names) {
      const file = path.join(root.saves, name);
      if (!fs.existsSync(file)) continue;
      const stat = fs.statSync(file);
      if (!best || stat.mtimeMs > best.mtimeMs) {
        best = { ...root, file, name, mtimeMs: stat.mtimeMs };
      }
    }
  }
  return best;
}

function latestHistoryRun() {
  let best = null;
  for (const root of listSaveRoots()) {
    const history = path.join(root.saves, "history");
    if (!fs.existsSync(history)) continue;
    for (const name of fs.readdirSync(history)) {
      if (!name.endsWith(".run")) continue;
      const file = path.join(history, name);
      const stat = fs.statSync(file);
      if (!best || stat.mtimeMs > best.mtimeMs) {
        best = { ...root, file, mtimeMs: stat.mtimeMs };
      }
    }
  }
  return best;
}

function logPath() {
  return path.join(appDataRoot(), "logs", "godot.log");
}

module.exports = {
  DEFAULT_GAME,
  appDataRoot,
  trackerDataRoot,
  findGameInstall,
  listSaveRoots,
  findActiveRunFile,
  latestHistoryRun,
  logPath,
};
