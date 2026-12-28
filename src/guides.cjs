const fs = require("fs");
const path = require("path");
const bundled = require("../data/guides.json");
const tipsEng = require("../data/guide-tips-eng.json");
const { trackerDataRoot } = require("./paths.cjs");
const { normalizeId } = require("./text.cjs");

const archetypeUrl = (lang) => `https://spire-codex.com/api/runs/archetypes?lang=${lang}`;
const CACHE_FILE = "guides-live.json";

function cachePath() {
  return path.join(trackerDataRoot(), CACHE_FILE);
}

function readGameVersion(gameDir) {
  try {
    const info = JSON.parse(fs.readFileSync(path.join(gameDir, "release_info.json"), "utf8"));
    return info.version || null;
  } catch {
    return null;
  }
}

function detectPercentScale(payload) {
  let max = 0;
  for (const builds of Object.values(payload.characters || {})) {
    for (const build of builds || []) {
      max = Math.max(max, Number(build.win_rate) || 0);
      for (const row of build.history || []) max = Math.max(max, Number(row.win_rate) || 0);
    }
  }
  return max > 1.5 ? 1 : 100;
}

function asPercent(value, scale) {
  if (value == null || Number.isNaN(Number(value))) return null;
  return Number(value) * scale;
}

function versionStats(build, version, scale) {
  if (version) {
    const hit = (build.history || []).find((row) => row.version === version);
    if (hit) {
      return {
        winRate: asPercent(hit.win_rate, scale),
        share: hit.share,
        version,
      };
    }
  }
  return {
    winRate: asPercent(build.win_rate, scale),
    share: build.share,
    version: null,
  };
}

function tierFor(winRate) {
  if (winRate >= 55) return "S";
  if (winRate >= 40) return "A";
  if (winRate >= 25) return "B";
  return "C";
}

function cardIds(list) {
  return (list || []).map((item) => String(item.id || item).replace(/^[A-Z]+\./, "").toUpperCase()).filter(Boolean);
}

function formatDate(iso, lang = "deu") {
  if (!iso) return lang === "eng" ? "unknown" : "unbekannt";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(lang === "eng" ? "en-US" : "de-DE", { dateStyle: "medium", timeStyle: "short" });
}

function findEngBuild(remoteEn, buildDe) {
  if (!Array.isArray(remoteEn)) return null;
  const coreKey = cardIds(buildDe.defining_cards).sort().join("|");
  const hit = remoteEn.find((row) => cardIds(row.defining_cards).sort().join("|") === coreKey);
  if (hit) return hit;
  return remoteEn.find((row) => row.name === buildDe.name) || null;
}

function rankRemoteBuilds(remote, gameVersion, scale) {
  if (!Array.isArray(remote)) return [];
  return remote
    .map((build) => ({ build, stats: versionStats(build, gameVersion, scale) }))
    .filter(({ build, stats }) => (build.size || 0) >= 800 && (stats.winRate || 0) >= 15)
    .sort((a, b) => (b.stats.winRate || 0) - (a.stats.winRate || 0))
    .slice(0, 8);
}

function buildEntry(key, buildDe, buildEn, stats, scale) {
  const core = cardIds(buildDe.defining_cards);
  const support = cardIds(buildDe.cards).filter((id) => !core.includes(id)).slice(0, 6);
  const relics = cardIds(buildDe.defining_relics).slice(0, 4);
  const namesDe = (buildDe.defining_cards || []).map((card) => card.name).filter(Boolean);
  const namesEn = (buildEn && buildEn.defining_cards
    ? buildEn.defining_cards.map((card) => card.name)
    : namesDe).filter(Boolean);
  const winRateDe = stats.version
    ? `${stats.winRate.toFixed(1)}% in ${stats.version}`
    : `${stats.winRate.toFixed(1)}% aktuell`;
  const winRateEn = stats.version
    ? `${stats.winRate.toFixed(1)}% in ${stats.version}`
    : `${stats.winRate.toFixed(1)}% current`;
  const winSuffixDe = `${winRateDe} · ${buildDe.size} Runs`;
  const winSuffixEn = `${winRateEn} · ${buildDe.size} runs`;
  const nameDe = buildDe.name || namesDe.join(" + ");
  const nameEn = (buildEn && buildEn.name) || nameDe;
  const planDe = `Aktuelle Community-Linie. Suche gezielt nach ${namesDe.join(", ") || "den Kernkarten"} und nimm passende Unterstützung dazu.`;
  const planEn = `Current community line. Look for ${namesEn.join(", ") || "the core cards"} and add supporting picks.`;
  const allCards = cardIds(buildDe.cards);
  return {
    id: `${key.toLowerCase()}-${core.join("-").toLowerCase() || buildDe.name}`,
    name: nameDe,
    tier: tierFor(stats.winRate || 0),
    winRate: winSuffixDe,
    plan: planDe,
    core,
    support,
    relics,
    cards: allCards,
    exampleRuns: (buildDe.example_runs || []).slice(0, 3),
    i18n: {
      deu: { name: nameDe, plan: planDe, winRate: winSuffixDe },
      eng: { name: nameEn, plan: planEn, winRate: winSuffixEn },
    },
  };
}

function bundledWithEngI18n() {
  const characters = {};
  for (const [key, base] of Object.entries(bundled.characters)) {
    const engChar = tipsEng.characters[key] || {};
    const builds = (base.builds || []).map((build) => ({
      ...build,
      i18n: {
        deu: { name: build.name, plan: build.plan, winRate: build.winRate },
        eng: {
          name: build.name,
          plan: build.plan,
          winRate: build.winRate,
        },
      },
    }));
    characters[key] = {
      ...base,
      builds,
      i18n: {
        eng: {
          title: base.title,
          summary: engChar.summary || base.summary,
          beginnerRules: engChar.beginnerRules || base.beginnerRules,
        },
      },
    };
  }
  return {
    ...bundled,
    i18n: {
      deu: {
        versionLabel: bundled.versionLabel,
        disclaimer: bundled.disclaimer,
      },
      eng: {
        versionLabel: tipsEng.versionLabelBundled || bundled.versionLabel,
        disclaimer: tipsEng.disclaimer || bundled.disclaimer,
      },
    },
    characters,
    source: { live: false },
  };
}

function convertArchetypes(payloadDe, payloadEn, gameVersion) {
  const scale = detectPercentScale(payloadDe);
  const characters = {};
  for (const [key, base] of Object.entries(bundled.characters)) {
    const remoteDe = payloadDe.characters && payloadDe.characters[key];
    const remoteEn = payloadEn && payloadEn.characters && payloadEn.characters[key];
    const engChar = tipsEng.characters[key] || {};
    const builds = [];
    const ranked = rankRemoteBuilds(remoteDe, gameVersion, scale);
    for (const { build, stats } of ranked) {
      const buildEn = findEngBuild(remoteEn, build);
      builds.push(buildEntry(key, build, buildEn, stats, scale));
    }
    characters[key] = {
      ...base,
      builds: builds.length ? builds : (bundledWithEngI18n().characters[key] || base).builds,
      i18n: {
        eng: {
          title: base.title,
          summary: engChar.summary || base.summary,
          beginnerRules: engChar.beginnerRules || base.beginnerRules,
        },
      },
    };
  }

  const versionNoteDe = gameVersion ? ` Spielstand ${gameVersion}.` : "";
  const versionNoteEn = gameVersion ? ` Game ${gameVersion}.` : "";
  const versionLabelDe = `Live-Stand ${formatDate(payloadDe.built_at, "deu")}.${versionNoteDe} Quelle: Spire Codex`;
  const versionLabelEn = `Live snapshot ${formatDate(payloadDe.built_at, "eng")}.${versionNoteEn} Source: Spire Codex`;
  const disclaimerDe =
    "Beim Start zieht der Tracker die aktuellen Community-Builds. Die Werte vergleichen Decks desselben Charakters und sind Empfehlungen, keine Garantie.";
  const disclaimerEn = tipsEng.disclaimer;

  return {
    ...bundled,
    versionLabel: versionLabelDe,
    disclaimer: disclaimerDe,
    i18n: {
      deu: { versionLabel: versionLabelDe, disclaimer: disclaimerDe },
      eng: { versionLabel: versionLabelEn, disclaimer: disclaimerEn },
    },
    characters,
    source: {
      name: "Spire Codex",
      url: archetypeUrl("deu"),
      builtAt: payloadDe.built_at || null,
      fetchedAt: new Date().toISOString(),
      gameVersion: gameVersion || null,
      live: true,
    },
  };
}

function loadCachedGuides() {
  try {
    const cached = JSON.parse(fs.readFileSync(cachePath(), "utf8"));
    if (cached && cached.characters) return cached;
  } catch {
    // No cache yet.
  }
  return null;
}

function saveCachedGuides(guides) {
  fs.mkdirSync(trackerDataRoot(), { recursive: true });
  fs.writeFileSync(cachePath(), JSON.stringify(guides, null, 2));
}

async function fetchRemoteArchetypes(lang) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(archetypeUrl(lang), {
      signal: controller.signal,
      headers: { Accept: "application/json", "User-Agent": "STS2-Decktracker/1.0" },
    });
    if (!response.ok) throw new Error(`Guide source returned ${response.status}`);
    const payload = await response.json();
    if (!payload || payload.available === false || !payload.characters) {
      throw new Error("Guide source has no builds yet.");
    }
    return payload;
  } finally {
    clearTimeout(timer);
  }
}

function localizeMessage(pair, fallback) {
  if (pair && typeof pair === "object" && (pair.deu || pair.eng)) return pair;
  return { deu: String(fallback || pair), eng: String(fallback || pair) };
}

async function refreshGuides({ gameDir } = {}) {
  const gameVersion = gameDir ? readGameVersion(gameDir) : null;
  try {
    const [payloadDe, payloadEn] = await Promise.all([
      fetchRemoteArchetypes("deu"),
      fetchRemoteArchetypes("eng").catch(() => null),
    ]);
    const guides = convertArchetypes(payloadDe, payloadEn, gameVersion);
    saveCachedGuides(guides);
    return {
      guides,
      status: "live",
      message: localizeMessage({
        deu: "Deckguides wurden aktualisiert.",
        eng: "Deck guides were updated.",
      }),
    };
  } catch (error) {
    const cached = loadCachedGuides();
    if (cached) {
      const offlineDe = `${cached.versionLabel} · offline, letzter gespeicherter Stand`;
      const offlineEn = `${(cached.i18n && cached.i18n.eng && cached.i18n.eng.versionLabel) || cached.versionLabel} · offline, last cached snapshot`;
      return {
        guides: {
          ...cached,
          versionLabel: offlineDe,
          i18n: {
            ...(cached.i18n || {}),
            deu: { ...(cached.i18n && cached.i18n.deu), versionLabel: offlineDe },
            eng: { ...(cached.i18n && cached.i18n.eng), versionLabel: offlineEn },
          },
        },
        status: "cache",
        message: localizeMessage({
          deu: `Deckguides offline: ${error.message}`,
          eng: `Deck guides offline: ${error.message}`,
        }),
      };
    }
    return {
      guides: bundledWithEngI18n(),
      status: "bundled",
      message: localizeMessage({
        deu: `Deckguides offline: ${error.message}`,
        eng: `Deck guides offline: ${error.message}`,
      }),
    };
  }
}

async function fetchSharedRun(hash) {
  const clean = String(hash || "").trim();
  if (!clean) throw new Error("No run hash.");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(`https://spire-codex.com/api/runs/shared/${clean}`, {
      signal: controller.signal,
      headers: { Accept: "application/json", "User-Agent": "STS2-Decktracker/1.0" },
    });
    if (!response.ok) throw new Error(`Sample run unavailable (${response.status})`);
    const payload = await response.json();
    const player = (payload.players || [])[0];
    if (!player) throw new Error("Run has no deck.");
    const deck = [];
    for (const entry of player.deck || []) {
      const id = normalizeId(entry.id);
      if (!id) continue;
      deck.push({ id, upgraded: Boolean(entry.upgraded || entry.upgrade) });
    }
    const relics = (player.relics || []).map((entry) => normalizeId(entry.id)).filter(Boolean);
    return {
      hash: clean,
      win: Boolean(payload.win),
      ascension: payload.ascension,
      floor: payload.map_point_history && payload.map_point_history.flat().length,
      deck,
      relics,
      buildId: payload.build_id || null,
    };
  } finally {
    clearTimeout(timer);
  }
}

module.exports = {
  bundled: bundledWithEngI18n(),
  refreshGuides,
  loadCachedGuides,
  convertArchetypes,
  fetchSharedRun,
};