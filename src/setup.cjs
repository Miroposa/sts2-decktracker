const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");
const { buildCatalog, saveCatalog, loadCatalog } = require("./catalog.cjs");
const { findGameInstall, trackerDataRoot } = require("./paths.cjs");
const { loadCodexCards, loadCodexPotions, loadCodexRelics, loadCodexMonsters, mergeCodexIntoCatalog } = require("./codex.cjs");
const { localImageExists } = require("./remoteImages.cjs");
const { prepareGameData, writeGameStamp } = require("./gameUpdate.cjs");

function pythonCandidates() {
  return ["python", "py", "python3"];
}

function run(command, args, onLine) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { windowsHide: true });
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      String(chunk).split(/\r?\n/).filter(Boolean).forEach(onLine);
    });
    child.stderr.on("data", (chunk) => {
      stderr += String(chunk);
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(stderr || `${command} endete mit ${code}`));
    });
  });
}

async function extractImages(pckPath, imageDir, onProgress) {
  const script = path.join(__dirname, "..", "tools", "extract_assets.py");
  const unpacked = script.replace("app.asar", "app.asar.unpacked");
  const scriptPath = fs.existsSync(unpacked) ? unpacked : script;
  let lastError = null;
  for (const python of pythonCandidates()) {
    try {
      await run(python, [scriptPath, "--pck", pckPath, "--out", imageDir], (line) => {
        try {
          const payload = JSON.parse(line);
          if (payload.total) onProgress(payload);
        } catch {
          onProgress({ message: line });
        }
      });
      return { ok: true, python };
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError || new Error("Python mit Pillow wurde nicht gefunden.");
}

async function ensureReady(options = {}) {
  const install = findGameInstall(options.gameDir);
  if (!install) {
    throw new Error("Slay the Spire 2 wurde nicht gefunden. Bitte den Spielordner prüfen.");
  }
  const root = trackerDataRoot();
  const catalogPath = path.join(root, "catalog.json");
  const imageDir = path.join(root, "images");
  fs.mkdirSync(root, { recursive: true });
  const gameData = prepareGameData(install, root);

  options.onProgress && options.onProgress({ phase: "catalog", message: "Kartentexte werden aus dem lokalen Spiel gelesen..." });
  let catalog = buildCatalog(install.pckPath, imageDir);
  saveCatalog(catalog, catalogPath);

  options.onProgress && options.onProgress({ phase: "images", message: "Karten-, Relikt-, Trank- und Gegnerbilder werden lokal vorbereitet..." });
  await extractImages(install.pckPath, imageDir, (payload) => {
    options.onProgress && options.onProgress({ phase: "images", ...payload });
  });

  catalog = loadCatalog(catalogPath);
  for (const card of catalog.cards) {
    card.hasLocalPortrait = localImageExists(imageDir, "cards", card.image);
  }
  saveCatalog(catalog, catalogPath);

  options.onProgress && options.onProgress({ phase: "codex", message: "Spire-Codex-Werte und englische Texte werden geladen..." });
  try {
    const [deuCards, engCards, deuPotions, engPotions, deuRelics, engRelics, deuMonsters, engMonsters] = await Promise.all([
      loadCodexCards("deu"),
      loadCodexCards("eng"),
      loadCodexPotions("deu"),
      loadCodexPotions("eng"),
      loadCodexRelics("deu"),
      loadCodexRelics("eng"),
      loadCodexMonsters("deu"),
      loadCodexMonsters("eng"),
    ]);
    mergeCodexIntoCatalog(catalog, deuCards, engCards, deuPotions, engPotions, deuRelics, engRelics, deuMonsters, engMonsters);
    saveCatalog(catalog, catalogPath);
  } catch (error) {
    options.onProgress && options.onProgress({ phase: "codex", message: `Spire Codex offline: ${error.message}` });
  }

  writeGameStamp(root, gameData.stamp);

  return {
    install,
    catalog: loadCatalog(catalogPath),
    imageDir,
    dataRoot: root,
    gameUpdated: gameData.changed,
  };
}

module.exports = { ensureReady };
