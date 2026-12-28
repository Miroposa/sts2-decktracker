const fs = require("fs");
const { listSaveRoots, logPath } = require("./paths.cjs");
const { normalizeId } = require("./text.cjs");

const STARTERS = {
  IRONCLAD: ["STRIKE_IRONCLAD", "STRIKE_IRONCLAD", "STRIKE_IRONCLAD", "STRIKE_IRONCLAD", "DEFEND_IRONCLAD", "DEFEND_IRONCLAD", "DEFEND_IRONCLAD", "DEFEND_IRONCLAD", "BASH"],
  SILENT: ["STRIKE_SILENT", "STRIKE_SILENT", "STRIKE_SILENT", "STRIKE_SILENT", "STRIKE_SILENT", "DEFEND_SILENT", "DEFEND_SILENT", "DEFEND_SILENT", "DEFEND_SILENT", "DEFEND_SILENT", "NEUTRALIZE", "SURVIVOR"],
  DEFECT: ["STRIKE_DEFECT", "STRIKE_DEFECT", "STRIKE_DEFECT", "STRIKE_DEFECT", "DEFEND_DEFECT", "DEFEND_DEFECT", "DEFEND_DEFECT", "DEFEND_DEFECT", "ZAP", "DUALCAST"],
  NECROBINDER: ["STRIKE_NECROBINDER", "STRIKE_NECROBINDER", "STRIKE_NECROBINDER", "STRIKE_NECROBINDER", "DEFEND_NECROBINDER", "DEFEND_NECROBINDER", "DEFEND_NECROBINDER", "DEFEND_NECROBINDER", "BODYGUARD", "UNLEASH"],
  REGENT: ["STRIKE_REGENT", "STRIKE_REGENT", "STRIKE_REGENT", "STRIKE_REGENT", "DEFEND_REGENT", "DEFEND_REGENT", "DEFEND_REGENT", "DEFEND_REGENT", "FALLING_STAR", "VENERATE"],
};

const STARTING_RELICS = {
  IRONCLAD: "BURNING_BLOOD",
  SILENT: "RING_OF_THE_SNAKE",
  DEFECT: "CRACKED_CORE",
  NECROBINDER: "BOUND_PHYLACTERY",
  REGENT: "DIVINE_RIGHT",
};

const STARTING_HP = {
  IRONCLAD: 80,
  SILENT: 70,
  DEFECT: 75,
  NECROBINDER: 66,
  REGENT: 75,
};

const NEOW_CARDS = {
  NEOWS_TORMENT: ["NEOWS_FURY"],
};

function localSteamId() {
  const roots = listSaveRoots();
  return roots[0] ? String(roots[0].steamId) : "";
}

function readLogText() {
  const file = logPath();
  if (!fs.existsSync(file)) return "";
  return fs.readFileSync(file, "utf8");
}

function parseEmbark(line) {
  const match = String(line).match(/Embarking on a multiplayer run\.\s*Players:\s*(.+?)\.\s*Ascension:\s*(\d+)\s*Seed:\s*(\S+)/i);
  if (!match) return null;
  const players = [];
  const re = /Player\s+(\d+),\s*([A-Z0-9_]+)/gi;
  let item;
  while ((item = re.exec(match[1]))) {
    players.push({ id: item[1], character: item[2].toUpperCase() });
  }
  return {
    players,
    ascension: Number(match[2]),
    seed: match[3],
  };
}

function isLocalLine(line, steamId) {
  if (!steamId) return /Player 1\b/.test(line);
  return String(line).includes(steamId);
}

function addCard(deck, id) {
  const cardId = normalizeId(id);
  if (cardId) deck.push({ id: `CARD.${cardId}` });
}

function removeCards(deck, ids) {
  for (const raw of ids) {
    const id = normalizeId(raw);
    const index = deck.findIndex((card) => normalizeId(card.id) === id);
    if (index >= 0) deck.splice(index, 1);
  }
}

function reconstructMultiplayerRun(options = {}) {
  const steamId = String(options.steamId || localSteamId());
  const text = options.logText != null ? options.logText : readLogText();
  if (!text || !steamId) return null;
  const lines = text.split(/\r?\n/);
  let embarkIndex = -1;
  let embark = null;
  let lastSaveWrite = -1;
  for (let i = 0; i < lines.length; i += 1) {
    if (/current_run\.save/i.test(lines[i]) && /Wrote /i.test(lines[i])) lastSaveWrite = i;
    const parsed = parseEmbark(lines[i]);
    if (parsed) {
      embark = parsed;
      embarkIndex = i;
    }
  }
  if (!embark || embarkIndex < 0 || embarkIndex < lastSaveWrite) return null;
  if (/Time to main menu/i.test(lines.slice(embarkIndex).join("\n"))) return null;

  const local = embark.players.find((player) => player.id === steamId) || embark.players[0];
  if (!local) return null;
  const character = local.character;
  const deck = (STARTERS[character] || []).map((id) => ({ id: `CARD.${id}` }));
  if (embark.ascension >= 10) addCard(deck, "ASCENDERS_BANE");
  const relics = STARTING_RELICS[character] ? [{ id: `RELIC.${STARTING_RELICS[character]}` }] : [];
  const potions = [];
  let gold = 99;
  let hp = STARTING_HP[character] || null;
  let maxHp = STARTING_HP[character] || null;
  let eventOpen = false;
  let rewardOpen = false;
  let removing = false;

  for (let i = embarkIndex; i < lines.length; i += 1) {
    const line = lines[i];
    if (/Preloading 'Event Room'/i.test(line)) {
      eventOpen = true;
      rewardOpen = false;
      removing = false;
    } else if (/Preloading '[^']+ Room'/i.test(line) && !/Event Room/i.test(line)) {
      eventOpen = false;
      if (!/Combat Room/i.test(line)) rewardOpen = false;
    }

    const localChoice = line.match(new RegExp(`Option index (\\d+) chosen for player ${steamId} in event ([A-Z0-9_.]+)\\. Choice key: ([A-Z0-9_.]+)`, "i"));
    if (localChoice) {
      const optionId = localChoice[3].split(".").pop();
      for (const cardId of NEOW_CARDS[optionId] || []) addCard(deck, cardId);
      if (/REMOVE|SCISSORS|PRECISE/i.test(optionId)) removing = true;
    }

    if (!isLocalLine(line, steamId)) continue;

    if (/selected card reward/i.test(line)) {
      rewardOpen = true;
      eventOpen = false;
    }
    const obtainedCard = line.match(/obtained CARD\.([A-Z0-9_]+)/i);
    if (obtainedCard) {
      addCard(deck, obtainedCard[1]);
      rewardOpen = false;
    }
    const obtainedRelic = line.match(/obtained RELIC\.([A-Z0-9_]+)/i);
    if (obtainedRelic) relics.push({ id: `RELIC.${obtainedRelic[1]}` });
    const obtainedPotion = line.match(/obtained POTION\.([A-Z0-9_]+)/i);
    if (obtainedPotion) potions.push({ id: `POTION.${obtainedPotion[1]}` });
    const obtainedGold = line.match(/obtained (\d+) gold/i);
    if (obtainedGold) gold += Number(obtainedGold[1]);
    if (/using potion ([A-Z0-9_]+)/i.test(line)) {
      const potionId = normalizeId(line.match(/using potion ([A-Z0-9_]+)/i)[1]);
      const index = potions.findIndex((potion) => normalizeId(potion.id) === potionId);
      if (index >= 0) potions.splice(index, 1);
    }

    const chose = line.match(/chose cards \[([^\]]*)\]/i);
    if (chose) {
      const ids = chose[1].split(",").map((part) => part.trim()).filter(Boolean);
      if (removing) {
        removeCards(deck, ids);
        removing = false;
      } else if (eventOpen || rewardOpen) {
        for (const id of ids) addCard(deck, id);
        rewardOpen = false;
      }
    }
    if (/skipped card reward/i.test(line)) rewardOpen = false;
  }

  if (options.hud) {
    if (options.hud.hp != null) hp = options.hud.hp;
    if (options.hud.maxHp != null) maxHp = options.hud.maxHp;
    if (options.hud.gold != null) gold = options.hud.gold;
  }

  return {
    source: "multiplayer",
    live: true,
    seed: embark.seed,
    ascension: embark.ascension,
    act: 1,
    floor: null,
    character: `CHARACTER.${character}`,
    playerId: steamId,
    hp,
    maxHp,
    gold,
    deck,
    relics,
    potions,
    offers: [],
    lastChoices: [],
    players: embark.players.map((player) => ({
      id: player.id,
      character: `CHARACTER.${player.character}`,
    })),
    multiplayer: true,
  };
}

function multiplayerRunActive(logText) {
  return Boolean(reconstructMultiplayerRun({ logText: logText != null ? logText : readLogText() }));
}

module.exports = {
  localSteamId,
  readLogText,
  reconstructMultiplayerRun,
  multiplayerRunActive,
  isLocalLine,
  parseEmbark,
};
