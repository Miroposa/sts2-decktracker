const fs = require("fs");
const path = require("path");
const { trackerDataRoot } = require("./paths.cjs");
const { stripMarkup } = require("./text.cjs");

const BASE = "https://spire-codex.com/api/cards";
const POTION_BASE = "https://spire-codex.com/api/potions";
const RELIC_BASE = "https://spire-codex.com/api/relics";
const MONSTER_BASE = "https://spire-codex.com/api/monsters";
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function cachePath(lang, kind = "cards") {
  return path.join(trackerDataRoot(), `codex-${kind}-${lang}.json`);
}

function readCache(lang, kind = "cards") {
  try {
    const file = cachePath(lang, kind);
    const payload = JSON.parse(fs.readFileSync(file, "utf8"));
    const rows = payload && (payload[kind] || payload.cards || payload.potions || payload.relics);
    if (!payload || !Array.isArray(rows)) return null;
    if (Date.now() - new Date(payload.fetchedAt).getTime() > MAX_AGE_MS) return null;
    return { ...payload, rows };
  } catch {
    return null;
  }
}

function writeCache(lang, rows, kind = "cards") {
  const root = trackerDataRoot();
  fs.mkdirSync(root, { recursive: true });
  fs.writeFileSync(cachePath(lang, kind), JSON.stringify({ fetchedAt: new Date().toISOString(), [kind]: rows }, null, 0));
}

async function fetchCodexList(lang, kind) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  const base = kind === "potions" ? POTION_BASE : kind === "relics" ? RELIC_BASE : kind === "monsters" ? MONSTER_BASE : BASE;
  try {
    const response = await fetch(`${base}?lang=${lang}`, {
      signal: controller.signal,
      headers: { Accept: "application/json", "User-Agent": "STS2-Decktracker/1.0" },
    });
    if (!response.ok) throw new Error(`Spire Codex ${kind} (${lang}): ${response.status}`);
    const rows = await response.json();
    if (!Array.isArray(rows)) throw new Error("Ungültige Spire-Codex-Antwort");
    writeCache(lang, rows, kind);
    return rows;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchCodexCards(lang) {
  return fetchCodexList(lang, "cards");
}

async function loadCodexList(lang, kind) {
  const cached = readCache(lang, kind);
  if (cached && cached.rows) return cached.rows;
  try {
    return await fetchCodexList(lang, kind);
  } catch {
    const stale = (() => {
      try {
        const payload = JSON.parse(fs.readFileSync(cachePath(lang, kind), "utf8"));
        return payload && (payload[kind] || payload.cards || payload.potions || payload.relics);
      } catch {
        return null;
      }
    })();
    if (Array.isArray(stale)) return stale;
    return [];
  }
}

async function loadCodexCards(lang) {
  const cached = readCache(lang, "cards");
  if (cached && cached.rows) return cached.rows;
  try {
    return await fetchCodexCards(lang);
  } catch {
    try {
      const payload = JSON.parse(fs.readFileSync(path.join(trackerDataRoot(), `codex-cards-${lang}.json`), "utf8"));
      if (payload && Array.isArray(payload.cards)) return payload.cards;
    } catch {
      // Fall through to the generic stale-cache path.
    }
    return loadCodexList(lang, "cards");
  }
}

async function loadCodexPotions(lang) {
  return loadCodexList(lang, "potions");
}

async function loadCodexRelics(lang) {
  return loadCodexList(lang, "relics");
}

async function loadCodexMonsters(lang) {
  return loadCodexList(lang, "monsters");
}

function refreshCatalogIndex(catalog) {
  if (!catalog || !catalog.byId) return;
  catalog.byId.cards = Object.fromEntries((catalog.cards || []).map((item) => [item.id, item]));
  catalog.byId.relics = Object.fromEntries((catalog.relics || []).map((item) => [item.id, item]));
  catalog.byId.potions = Object.fromEntries((catalog.potions || []).map((item) => [item.id, item]));
  catalog.byId.monsters = Object.fromEntries((catalog.monsters || []).map((item) => [item.id, item]));
}

function codexById(cards) {
  return Object.fromEntries(cards.map((card) => [String(card.id || "").toUpperCase(), card]));
}

const RELIC_VALUE_FALLBACK = {
  ENDLESS_APPETITE: {
    deu: "Immer wenn du eine Karte Erschöpfst, erhalte 1 Stärke.",
    eng: "Whenever you Exhaust a card, gain 1 Strength.",
  },
  MYSTERIOUS_COCOON: {
    deu: "Wenn du 2 Erfahrung erhalten hast, transformiere Trainingsschlag zu Aufspießen.",
    eng: "Upon gaining 2 experience, transform Training Strike into Impale.",
  },
  VINE_BRACELET: {
    deu: "Erhöhe beim Aufheben deine max. TP um 5.",
    eng: "Upon pickup, raise your Max HP by 5.",
  },
  RED_VINE_TEA: {
    deu: "Ziehe zu Beginn der nächsten 3 Kämpfe 1 Karte mehr.",
    eng: "At the start of the next 3 combats, draw 1 additional card.",
  },
  INK_BOTTLE: {
    deu: "Immer wenn du 10 Karten spielst, ziehe 1 Karte.",
    eng: "Every time you play 10 cards, draw 1 card.",
  },
  CURSED_KETTLE: {
    deu: "Immer wenn du einen Elite-Gegner besiegst, erhalten die anderen Eliten dieses Aktes zum Beginn des Kampfes 3 Stärke.",
    eng: "Whenever you defeat an Elite, the other Elites in the act gain 3 Strength at the start of combat.",
  },
};

function mergeCodexIntoCatalog(catalog, deuCards, engCards, deuPotions = [], engPotions = [], deuRelics = [], engRelics = [], deuMonsters = [], engMonsters = []) {
  const deu = codexById(deuCards);
  const eng = codexById(engCards);
  const slugsMissingPortrait = new Set();

  for (const card of catalog.cards) {
    const hitDe = deu[card.id];
    const hitEn = eng[card.id];
    const vars = (hitDe && hitDe.vars) || (hitEn && hitEn.vars) || card.vars || null;
    if (vars) card.vars = vars;
    const deuDescription = hitDe && hitDe.description
      ? stripMarkup(hitDe.description, { lang: "deu", vars })
      : (card.rawDescription ? stripMarkup(card.rawDescription, { lang: "deu", vars }) : card.description);
    const engDescription = hitEn && hitEn.description
      ? stripMarkup(hitEn.description, { lang: "eng", vars })
      : (card.i18n && card.i18n.eng && card.i18n.eng.rawDescription
        ? stripMarkup(card.i18n.eng.rawDescription, { lang: "eng", vars })
        : "");
    card.description = deuDescription;
    card.i18n = {
      deu: {
        title: card.title,
        description: deuDescription,
        rawDescription: card.rawDescription,
      },
      eng: {
        title: hitEn && hitEn.name ? hitEn.name : ((card.i18n && card.i18n.eng && card.i18n.eng.title) || (hitDe && hitDe.name) || card.id),
        description: engDescription,
        rawDescription: (hitEn && hitEn.description_raw) || (card.i18n && card.i18n.eng && card.i18n.eng.rawDescription) || "",
      },
    };
    if (hitDe) {
      card.cost = hitDe.cost ?? card.cost;
      card.type = hitDe.type_key || hitDe.type || card.type;
      card.rarity = hitDe.rarity_key || hitDe.rarity || card.rarity;
    }
    if (hitDe && hitDe.image_url) card.codexPortrait = hitDe.image_url;
    if (hitDe && hitDe.image_url_card) card.codexFull = hitDe.image_url_card;
    if (!card.hasLocalPortrait) slugsMissingPortrait.add(card.image || card.id.toLowerCase());
  }

  const deuRelicById = codexById(deuRelics);
  const engRelicById = codexById(engRelics);
  for (const relic of catalog.relics) {
    const hitDe = deuRelicById[relic.id];
    const hitEn = engRelicById[relic.id];
    const deuDescription = hitDe && hitDe.description
      ? stripMarkup(hitDe.description, { lang: "deu" })
      : relic.description;
    const engDescription = hitEn && hitEn.description
      ? stripMarkup(hitEn.description, { lang: "eng" })
      : ((relic.i18n && relic.i18n.eng && relic.i18n.eng.description) || relic.description);
    relic.description = deuDescription;
    relic.i18n = {
      deu: {
        title: relic.title,
        description: deuDescription,
      },
      eng: {
        title: (relic.i18n && relic.i18n.eng && relic.i18n.eng.title) || (hitEn && hitEn.name) || relic.title,
        description: engDescription,
      },
    };
    const fallback = RELIC_VALUE_FALLBACK[relic.id];
    if (fallback && /(^|[^A-Za-zÄÖÜäöüß])X([^A-Za-zÄÖÜäöüß]|$)/.test(relic.description || "")) {
      relic.description = fallback.deu;
      relic.i18n.deu.description = fallback.deu;
      relic.i18n.eng.description = fallback.eng;
    }
  }
  const deuPotionById = codexById(deuPotions);
  const engPotionById = codexById(engPotions);
  for (const potion of catalog.potions) {
    const hitDe = deuPotionById[potion.id];
    const hitEn = engPotionById[potion.id];
    const deuDescription = hitDe && hitDe.description
      ? stripMarkup(hitDe.description, { lang: "deu" })
      : potion.description;
    const engDescription = hitEn && hitEn.description
      ? stripMarkup(hitEn.description, { lang: "eng" })
      : ((potion.i18n && potion.i18n.eng && potion.i18n.eng.description) || potion.description);
    potion.description = deuDescription;
    potion.i18n = {
      deu: {
        title: (hitDe && hitDe.name) || potion.title,
        description: deuDescription,
        rawDescription: (hitDe && hitDe.description_raw) || "",
      },
      eng: {
        title: (hitEn && hitEn.name) || ((potion.i18n && potion.i18n.eng && potion.i18n.eng.title) || potion.title),
        description: engDescription,
        rawDescription: (hitEn && hitEn.description_raw) || "",
      },
    };
    if (hitDe && hitDe.rarity) potion.rarity = hitDe.rarity_key || hitDe.rarity;
  }
  for (const character of catalog.characters) {
    character.i18n = character.i18n || {
      deu: { title: character.title, description: character.description },
      eng: { title: character.title, description: character.description },
    };
  }

  mergeMonsterMoves(catalog, deuMonsters, engMonsters);
  refreshCatalogIndex(catalog);

  catalog.codex = {
    mergedAt: new Date().toISOString(),
    cardCount: deuCards.length,
    slugsMissingPortrait: [...slugsMissingPortrait],
  };
  return catalog;
}

const INTENT_LABELS = {
  deu: {
    Attack: "Angriff",
    Defend: "Verteidigung",
    Buff: "Stärkung",
    Debuff: "Schwächung",
    Status: "Status",
    Stun: "Betäubt",
    Heal: "Heilung",
    Escape: "Flucht",
    Sleep: "Schlaf",
  },
  eng: {
    Attack: "Attack",
    Defend: "Defend",
    Buff: "Buff",
    Debuff: "Debuff",
    Status: "Status",
    Stun: "Stun",
    Heal: "Heal",
    Escape: "Escape",
    Sleep: "Sleep",
  },
};

function intentText(intent, lang) {
  const labels = INTENT_LABELS[lang] || INTENT_LABELS.deu;
  return String(intent || "")
    .split("+")
    .map((part) => labels[part.trim()] || part.trim())
    .filter(Boolean)
    .join(lang === "eng" ? " and " : " und ");
}

function damageText(damage, lang) {
  if (!damage || damage.normal == null) return "";
  const hits = damage.hit_count && damage.hit_count > 1 ? ` × ${damage.hit_count}` : "";
  const normal = `${damage.normal}${hits}`;
  if (damage.ascension != null && damage.ascension !== damage.normal) {
    return lang === "eng"
      ? `Damage: ${normal}. On Ascension: ${damage.ascension}${hits}.`
      : `Schaden: ${normal}. Auf Aufstieg: ${damage.ascension}${hits}.`;
  }
  return lang === "eng" ? `Damage: ${normal}.` : `Schaden: ${normal}.`;
}

function powerText(powers, lang, powerNames) {
  if (!Array.isArray(powers) || !powers.length) return "";
  return powers.map((power) => {
    const id = String(power.power_id || "").toUpperCase();
    const table = (powerNames && powerNames[lang]) || {};
    const name = table[id] || table[`${id}_POWER`] || id;
    const amount = power.amount != null ? `${power.amount} ` : "";
    if (power.target === "self") {
      return lang === "eng" ? `Gains ${amount}${name}.` : `Erhält ${amount}${name}.`;
    }
    return lang === "eng" ? `Applies ${amount}${name}.` : `Wendet ${amount}${name} an.`;
  }).join(" ");
}

function moveDescription(move, lang, powerNames) {
  const parts = [];
  const intent = intentText(move.intent, lang);
  if (intent) parts.push(lang === "eng" ? `Intent: ${intent}.` : `Absicht: ${intent}.`);
  const damage = damageText(move.damage, lang);
  if (damage) parts.push(damage);
  if (move.block != null) parts.push(lang === "eng" ? `Block: ${move.block}.` : `Block: ${move.block}.`);
  if (move.heal != null) parts.push(lang === "eng" ? `Heal: ${move.heal}.` : `Heilung: ${move.heal}.`);
  const powers = powerText(move.powers, lang, powerNames);
  if (powers) parts.push(powers);
  return parts.join(" ");
}

function mergeMonsterMoves(catalog, deuMonsters, engMonsters) {
  const deu = codexById(deuMonsters);
  const eng = codexById(engMonsters);
  const powerNames = catalog.powerNames || { deu: {}, eng: {} };
  for (const monster of catalog.monsters || []) {
    const hitDe = deu[monster.id];
    const hitEn = eng[monster.id];
    const sourceMoves = (hitDe && hitDe.moves) || (hitEn && hitEn.moves) || [];
    if (!sourceMoves.length) continue;
    const engMoves = Object.fromEntries(((hitEn && hitEn.moves) || []).map((move) => [move.id, move]));
    const localMoves = Object.fromEntries((monster.moves || []).map((move) => [move.id, move]));
    const localEng = Object.fromEntries((monster.movesEng || []).map((move) => [move.id, move]));
    monster.moves = sourceMoves.map((move) => {
      const local = localMoves[move.id] || {};
      return {
        id: move.id,
        title: local.title || move.name || move.id,
        intent: move.intent || "",
        damage: move.damage || null,
        block: move.block,
        heal: move.heal,
        powers: move.powers || null,
        description: moveDescription(move, "deu", powerNames),
      };
    });
    monster.movesEng = sourceMoves.map((move) => {
      const local = localEng[move.id] || {};
      const engMove = engMoves[move.id] || move;
      return {
        id: move.id,
        title: local.title || engMove.name || move.id,
        intent: engMove.intent || move.intent || "",
        damage: engMove.damage || move.damage || null,
        block: engMove.block != null ? engMove.block : move.block,
        heal: engMove.heal != null ? engMove.heal : move.heal,
        powers: engMove.powers || move.powers || null,
        description: moveDescription(engMove.damage || engMove.intent ? engMove : move, "eng", powerNames),
      };
    });
    if (monster.i18n && monster.i18n.deu) monster.i18n.deu.moves = monster.moves;
    if (monster.i18n && monster.i18n.eng) monster.i18n.eng.moves = monster.movesEng;
  }
}

module.exports = {
  loadCodexCards,
  loadCodexPotions,
  loadCodexRelics,
  loadCodexMonsters,
  fetchCodexCards,
  mergeCodexIntoCatalog,
  refreshCatalogIndex,
};