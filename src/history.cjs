const fs = require("fs");
const path = require("path");
const { listSaveRoots } = require("./paths.cjs");
const { loadEntries, readText } = require("./pck.cjs");
const { normalizeId } = require("./text.cjs");

function latestProgressFile() {
  let best = null;
  for (const root of listSaveRoots()) {
    const file = path.join(root.saves, "progress.save");
    if (!fs.existsSync(file)) continue;
    const stat = fs.statSync(file);
    if (!best || stat.mtimeMs > best.mtimeMs) best = { ...root, file, mtimeMs: stat.mtimeMs };
  }
  return best;
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function loadLoc(pckPath, lang, name) {
  if (!pckPath) return {};
  try {
    const { entries } = loadEntries(pckPath);
    const entry = entries.get(`localization/${lang}/${name}`);
    return entry ? JSON.parse(readText(pckPath, entry)) : {};
  } catch {
    return {};
  }
}

function badgeTitle(loc, id, rarity) {
  return loc[`${id}.${rarity}Title`] || loc[`${id}.title`] || id;
}

function sumFightStats(rows, characterId) {
  let wins = 0;
  let losses = 0;
  for (const row of rows || []) {
    if (characterId && normalizeId(row.character) !== characterId) continue;
    wins += Number(row.wins) || 0;
    losses += Number(row.losses) || 0;
  }
  return { wins, losses };
}

function buildStats(pckPath) {
  const progressFile = latestProgressFile();
  if (!progressFile) {
    return { ok: false, characters: [], overview: null };
  }
  const progress = readJson(progressFile.file);
  const badgesDeu = loadLoc(pckPath, "deu", "badges.json");
  const badgesEng = loadLoc(pckPath, "eng", "badges.json");
  const characters = (progress.character_stats || [])
    .filter((item) => normalizeId(item.id) !== "RANDOM_CHARACTER" || (item.total_wins || item.total_losses))
    .map((item) => {
      const id = normalizeId(item.id);
      const wins = Number(item.total_wins) || 0;
      const losses = Number(item.total_losses) || 0;
      const played = wins + losses;
      return {
        id,
        wins,
        losses,
        played,
        winRate: played ? Math.round((wins / played) * 100) : 0,
        maxAscension: item.max_ascension ?? 0,
        preferredAscension: item.preferred_ascension ?? 0,
        playtime: Number(item.playtime) || 0,
        fastestWin: Number(item.fastest_win_time) || 0,
        bestStreak: Number(item.best_win_streak) || 0,
        currentStreak: Number(item.current_streak) || 0,
        badges: (item.badges || []).map((badge) => ({
          id: badge.id,
          rarity: badge.rarity || "bronze",
          count: Number(badge.count) || 1,
          i18n: {
            deu: badgeTitle(badgesDeu, badge.id, badge.rarity || "bronze"),
            eng: badgeTitle(badgesEng, badge.id, badge.rarity || "bronze"),
          },
        })).sort((a, b) => b.count - a.count),
      };
    });

  const wins = characters.reduce((sum, item) => sum + item.wins, 0);
  const losses = characters.reduce((sum, item) => sum + item.losses, 0);
  const played = wins + losses;
  const cards = (progress.card_stats || [])
    .map((item) => ({
      id: normalizeId(item.id),
      picked: Number(item.times_picked) || 0,
      skipped: Number(item.times_skipped) || 0,
      wins: Number(item.times_won) || 0,
      losses: Number(item.times_lost) || 0,
    }))
    .filter((item) => item.picked > 0)
    .sort((a, b) => b.picked - a.picked)
    .slice(0, 8);

  const encounters = (progress.encounter_stats || [])
    .map((item) => {
      const totals = sumFightStats(item.fight_stats);
      return {
        id: normalizeId(item.encounter_id),
        wins: totals.wins,
        losses: totals.losses,
        fights: totals.wins + totals.losses,
      };
    })
    .filter((item) => item.fights > 0)
    .sort((a, b) => b.losses - a.losses || b.fights - a.fights)
    .slice(0, 8);

  return {
    ok: true,
    source: progressFile.file,
    overview: {
      wins,
      losses,
      played,
      winRate: played ? Math.round((wins / played) * 100) : 0,
      playtime: Number(progress.total_playtime) || 0,
      floors: Number(progress.floors_climbed) || 0,
      cards: (progress.discovered_cards || []).length,
      relics: (progress.discovered_relics || []).length,
      potions: (progress.discovered_potions || []).length,
      unlocks: Number(progress.total_unlocks) || 0,
    },
    characters,
    cards,
    encounters,
  };
}

function floorCount(run) {
  return (run.map_point_history || []).reduce((sum, act) => sum + ((act && act.length) || 0), 0);
}

function summarizeHistoryRun(file, root) {
  const run = readJson(file);
  const players = (run.players || []).map((player) => ({
    character: normalizeId(player.character || player.character_id),
    deck: (player.deck || []).map((card) => ({
      id: normalizeId(card.id || card),
      upgraded: Boolean(card.current_upgrade_level),
    })),
    relics: (player.relics || []).map((relic) => normalizeId(relic.id || relic)),
    badges: (player.badges || []).map((badge) => ({ id: badge.id, rarity: badge.rarity || "bronze" })),
  }));
  const floors = floorCount(run);
  return {
    id: path.basename(file, ".run"),
    file,
    steamId: root.steamId,
    startTime: Number(run.start_time) || 0,
    runTime: Number(run.run_time) || 0,
    seed: run.seed || "",
    ascension: run.ascension ?? 0,
    win: Boolean(run.win),
    abandoned: Boolean(run.was_abandoned),
    gameMode: run.game_mode || "standard",
    acts: (run.acts || []).map((act) => normalizeId(act)),
    floors,
    killedByEncounter: run.killed_by_encounter && run.killed_by_encounter !== "NONE.NONE" ? normalizeId(run.killed_by_encounter) : "",
    killedByEvent: run.killed_by_event && run.killed_by_event !== "NONE.NONE" ? normalizeId(run.killed_by_event) : "",
    multiplayer: players.length > 1,
    players,
  };
}

function buildHistory() {
  const runs = [];
  for (const root of listSaveRoots()) {
    const dir = path.join(root.saves, "history");
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir)) {
      if (!name.endsWith(".run")) continue;
      const file = path.join(dir, name);
      try {
        runs.push(summarizeHistoryRun(file, root));
      } catch {
        // Skip unreadable history files and keep the rest of the list.
      }
    }
  }
  runs.sort((a, b) => b.startTime - a.startTime || b.runTime - a.runTime);
  return { ok: true, runs };
}

module.exports = { buildStats, buildHistory };
