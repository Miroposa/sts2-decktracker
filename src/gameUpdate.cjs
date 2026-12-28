const fs = require("fs");
const path = require("path");

const STAMP_FILE = "game-stamp.json";

function readReleaseInfo(gameDir) {
  try {
    return JSON.parse(fs.readFileSync(path.join(gameDir, "release_info.json"), "utf8"));
  } catch {
    return {};
  }
}

function readGameStamp(install) {
  const info = readReleaseInfo(install.gameDir);
  const stat = fs.statSync(install.pckPath);
  return {
    version: info.version || null,
    commit: info.commit || null,
    branch: info.branch || null,
    assemblyHash: info.main_assembly_hash ?? null,
    pckSize: stat.size,
    pckMtimeMs: Math.round(stat.mtimeMs),
  };
}

function stampPath(root) {
  return path.join(root, STAMP_FILE);
}

function readStoredStamp(root) {
  try {
    return JSON.parse(fs.readFileSync(stampPath(root), "utf8"));
  } catch {
    return null;
  }
}

function stampsDiffer(stored, current) {
  if (!stored || !current) return false;
  return ["version", "commit", "branch", "assemblyHash", "pckSize", "pckMtimeMs"]
    .some((key) => String(stored[key] ?? "") !== String(current[key] ?? ""));
}

function removePath(target) {
  fs.rmSync(target, { recursive: true, force: true });
}

function clearUpdateCaches(root) {
  removePath(path.join(root, "images"));
  removePath(path.join(root, "images-remote"));
  removePath(path.join(root, "remote-art-report.json"));
  removePath(path.join(root, "guides-live.json"));
  if (!fs.existsSync(root)) return;
  for (const name of fs.readdirSync(root)) {
    if (/^codex-.*\.json$/i.test(name)) removePath(path.join(root, name));
  }
}

function writeGameStamp(root, stamp) {
  fs.mkdirSync(root, { recursive: true });
  fs.writeFileSync(stampPath(root), JSON.stringify(stamp, null, 2));
}

function prepareGameData(install, root) {
  fs.mkdirSync(root, { recursive: true });
  const current = readGameStamp(install);
  const stored = readStoredStamp(root);
  const changed = stampsDiffer(stored, current);
  if (changed) clearUpdateCaches(root);
  return { changed, stamp: current, previous: stored };
}

module.exports = {
  readGameStamp,
  readStoredStamp,
  stampsDiffer,
  clearUpdateCaches,
  writeGameStamp,
  prepareGameData,
};
