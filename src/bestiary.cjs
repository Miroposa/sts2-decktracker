const HIDDEN = new Set([
  "ATTACK_MOVE_MONSTER",
  "DEPRECATED_MONSTER",
  "MOCK_ATTACK_AND_SUMMON_MINION_MONSTER",
  "MOCK_ATTACK_MONSTER",
  "BATTLE_FRIEND_V1",
  "BATTLE_FRIEND_V2",
  "BATTLE_FRIEND_V3",
]);

const GROUPS = {
  SLIMES: ["LEAF_SLIME_S", "LEAF_SLIME_M", "TWIG_SLIME_S", "TWIG_SLIME_M"],
  BOWLBUGS: ["BOWLBUG_EGG", "BOWLBUG_NECTAR", "BOWLBUG_ROCK", "BOWLBUG_SILK"],
  RUBY_RAIDERS: ["ASSASSIN_RUBY_RAIDER", "AXE_RUBY_RAIDER", "BRUTE_RUBY_RAIDER", "CROSSBOW_RUBY_RAIDER", "TRACKER_RUBY_RAIDER"],
  CULTISTS: ["CALCIFIED_CULTIST", "DAMP_CULTIST"],
  KNIGHTS: ["FLAIL_KNIGHT", "MAGI_KNIGHT", "SPECTRAL_KNIGHT"],
  THE_KIN: ["KIN_PRIEST", "KIN_FOLLOWER"],
  CORPSE_SLUGS: ["CORPSE_SLUG"],
  NIBBITS: ["NIBBIT"],
  INKLETS: ["INKLET"],
  EXOSKELETONS: ["EXOSKELETON"],
  AXEBOTS: ["AXEBOT"],
  CHOMPERS: ["CHOMPER"],
  MYTES: ["MYTE"],
  TOADPOLES: ["TOADPOLE"],
  SCROLLS_OF_BITING: ["SCROLL_OF_BITING"],
  TWO_TAILED_RATS: ["TWO_TAILED_RAT"],
  INFESTED_PRISMS: ["INFESTED_PRISM"],
  PHANTASMAL_GARDENERS: ["PHANTASMAL_GARDENER"],
  OVERGROWTH_CRAWLERS: ["SHRINKER_BEETLE", "FUZZY_WURM_CRAWLER"],
  THE_LOST_AND_FORGOTTEN: ["THE_LOST", "THE_FORGOTTEN"],
  BATTLEWORN_DUMMY: ["BIG_DUMMY"],
  DECIMILLIPEDE: ["DECIMILLIPEDE_SEGMENT"],
  KAISER_CRAB: ["CRUSHER", "THE_ARM", "THE_BELL"],
  CONSTRUCT_MENAGERIE: ["PUNCH_CONSTRUCT", "CUBEX_CONSTRUCT", "GUARDBOT"],
  LIVING_FOG: ["LIVING_FOG"],
  THE_ARCHITECT: ["ARCHITECT"],
  FAKE_MERCHANT: ["FAKE_MERCHANT_MONSTER"],
  PUNCH_OFF: ["PUNCH_CONSTRUCT"],
  DENSE_VEGETATION: ["WRIGGLER"],
  OVERGROWTH_WILDLIFE: ["FLYCONID", "MAWLER", "SNAPPING_JAXFRUIT", "VINE_SHAMBLER"],
};

const IMAGE_ALIASES = {
  BOWLBUG_EGG: "bowlbug",
  BOWLBUG_NECTAR: "bowlbug",
  BOWLBUG_ROCK: "bowlbug",
  BOWLBUG_SILK: "bowlbug",
  CALCIFIED_CULTIST: "cultists",
  DAMP_CULTIST: "cultists",
  DECIMILLIPEDE_SEGMENT: "decimillipede",
  BIG_DUMMY: "battleworn_dummy",
  AXEBOT: "axebot",
  FLAIL_KNIGHT: "flail_knight",
  FLYCONID: "flying_mushrooms",
  HUNTER_KILLER: "hunter_killer",
  LIVING_FOG: "living_smog",
  SLUMBERING_BEETLE: "slumbering_beetle",
  SOUL_NEXUS: "soul_nexus",
  SPINY_TOAD: "spiny_toad",
  THIEVING_HOPPER: "thieving_hopper",
  TRACKER_RUBY_RAIDER: "tracker_ruby_raider",
  CRUSHER: "kaiser_crab",
  THE_ARM: "kaiser_crab",
  THE_BELL: "kaiser_crab",
  BYRDONIS_NEST: "byrdonis",
  COCOON: "bowlbug",
  HATCHLING: "tough_egg",
};

function animationFolders(entries) {
  const folders = new Set();
  for (const rel of entries.keys()) {
    const match = rel.match(/^animations\/monsters\/([^/]+)\//);
    if (match) folders.add(match[1]);
  }
  return folders;
}

function monsterImageSlug(id, folders) {
  if (IMAGE_ALIASES[id]) return IMAGE_ALIASES[id];
  const lower = String(id || "").toLowerCase();
  if (folders.has(lower)) return lower;
  const parts = lower.split("_");
  for (let i = parts.length - 1; i >= 1; i -= 1) {
    const candidate = parts.slice(0, i).join("_");
    if (folders.has(candidate)) return candidate;
  }
  return lower;
}

function encounterStem(id) {
  return String(id || "")
    .replace(/^ENCOUNTER\./, "")
    .replace(/_EVENT_V\d+_ENCOUNTER$/, "")
    .replace(/_EVENT_ENCOUNTER$/, "")
    .replace(/_(WEAK|NORMAL|ELITE|BOSS)$/, "");
}

function encounterKind(id) {
  const raw = String(id || "");
  if (/_BOSS$/.test(raw)) return "boss";
  if (/_ELITE$/.test(raw)) return "elite";
  if (/EVENT/.test(raw)) return "event";
  if (/_WEAK$/.test(raw)) return "weak";
  return "normal";
}

function monstersForEncounter(encounterId, monsterIds) {
  const stem = encounterStem(encounterId);
  if (GROUPS[stem]) return GROUPS[stem].filter((id) => monsterIds.has(id));
  const ids = [...monsterIds];
  const exact = ids.filter((id) => id === stem || stem === `${id}S` || stem.startsWith(`${id}_`) || stem.endsWith(`_${id}`));
  if (exact.length) return exact;
  const contained = ids.filter((id) => stem.includes(id) || id.includes(stem));
  if (contained.length) return contained.sort((a, b) => b.length - a.length).slice(0, 4);
  return [];
}

function collectMonsterMoves(loc, id) {
  const moves = [];
  const prefix = `${id}.moves.`;
  for (const [key, value] of Object.entries(loc || {})) {
    if (!key.startsWith(prefix) || !key.endsWith(".title")) continue;
    moves.push({
      id: key.slice(prefix.length, -".title".length),
      title: value,
    });
  }
  return moves.sort((a, b) => a.title.localeCompare(b.title, "de"));
}

function monsterDescription(moves, lang) {
  if (!moves.length) {
    return lang === "eng"
      ? "No listed actions yet."
      : "Noch keine bekannten Aktionen.";
  }
  const label = lang === "eng" ? "Known actions" : "Bekannte Aktionen";
  return `${label}: ${moves.map((move) => move.title).join(", ")}.`;
}

function buildBestiary({ monstersDeu, monstersEng, encountersDeu, encountersEng, entries }) {
  const folders = animationFolders(entries);
  const monsterIds = new Set(
    Object.keys(monstersDeu || {})
      .filter((key) => key.endsWith(".name"))
      .map((key) => key.slice(0, -5))
      .filter((id) => !HIDDEN.has(id)),
  );

  const encounters = Object.keys(encountersDeu || {})
    .filter((key) => key.endsWith(".title"))
    .map((key) => key.slice(0, -6))
    .filter((id) => id !== "DEPRECATED_ENCOUNTER")
    .map((id) => {
      const monsters = monstersForEncounter(id, monsterIds);
      return {
        id,
        title: encountersDeu[`${id}.title`] || id,
        kind: encounterKind(id),
        monsters,
        i18n: {
          deu: { title: encountersDeu[`${id}.title`] || id },
          eng: { title: (encountersEng && encountersEng[`${id}.title`]) || encountersDeu[`${id}.title`] || id },
        },
      };
    })
    .sort((a, b) => a.title.localeCompare(b.title, "de"));

  const roles = {};
  for (const encounter of encounters) {
    for (const monsterId of encounter.monsters) {
      if (!roles[monsterId]) roles[monsterId] = new Set();
      roles[monsterId].add(encounter.kind);
    }
  }

  const monsters = [...monsterIds].map((id) => {
    const movesDeu = collectMonsterMoves(monstersDeu, id);
    const movesEng = collectMonsterMoves(monstersEng, id);
    const title = monstersDeu[`${id}.name`] || id;
    const titleEng = (monstersEng && monstersEng[`${id}.name`]) || title;
    const roleSet = roles[id] || new Set(["normal"]);
    const role = roleSet.has("boss") ? "boss" : roleSet.has("elite") ? "elite" : roleSet.has("event") ? "event" : "normal";
    return {
      id,
      title,
      description: monsterDescription(movesDeu, "deu"),
      image: monsterImageSlug(id, folders),
      pool: role,
      kind: role,
      moves: movesDeu,
      movesEng: movesEng.length ? movesEng : movesDeu,
      encounters: encounters.filter((encounter) => encounter.monsters.includes(id)).map((encounter) => encounter.id),
      i18n: {
        deu: { title, description: monsterDescription(movesDeu, "deu"), kind: role },
        eng: { title: titleEng, description: monsterDescription(movesEng.length ? movesEng : movesDeu, "eng"), kind: role },
      },
    };
  }).sort((a, b) => a.title.localeCompare(b.title, "de"));

  return {
    monsters,
    encounters,
    byId: {
      monsters: Object.fromEntries(monsters.map((item) => [item.id, item])),
      encounters: Object.fromEntries(encounters.map((item) => [item.id, item])),
    },
  };
}

module.exports = {
  buildBestiary,
  monstersForEncounter,
  encounterKind,
  monsterImageSlug,
  HIDDEN,
};
