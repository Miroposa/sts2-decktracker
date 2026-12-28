const fs = require("fs");
const path = require("path");
const { loadEntries, readText } = require("./pck.cjs");
const { stripMarkup, inferCardKind } = require("./text.cjs");
const { localImageExists } = require("./remoteImages.cjs");
const { buildBestiary } = require("./bestiary.cjs");

function parseLoc(pckPath, entries, rel) {
  const entry = entries.get(rel);
  if (!entry) return {};
  return JSON.parse(readText(pckPath, entry));
}

function collectTitles(loc) {
  const items = {};
  for (const [key, value] of Object.entries(loc)) {
    const [id, field] = key.split(".");
    if (!id || !field) continue;
    if (!items[id]) items[id] = { id };
    items[id][field] = value;
  }
  return items;
}

function portraitIndex(entries) {
  const cards = {};
  const relics = {};
  const potions = {};
  for (const rel of entries.keys()) {
    if (rel.startsWith("images/packed/card_portraits/") && rel.endsWith(".png.import")) {
      const slug = path.posix.basename(rel, ".png.import");
      if (!cards[slug.toUpperCase()] || !rel.includes("/beta/")) cards[slug.toUpperCase()] = slug;
    } else if (rel.startsWith("images/relics/") && rel.endsWith(".png.import")) {
      const slug = path.posix.basename(rel, ".png.import");
      relics[slug.toUpperCase()] = slug;
    } else if (rel.startsWith("images/potions/large/") && rel.endsWith(".png.import")) {
      const slug = path.posix.basename(rel, ".png.import");
      potions[slug.toUpperCase()] = slug;
    }
  }
  return { cards, relics, potions };
}

function buildEvents(deu, eng) {
  const events = {};
  const ensure = (id) => {
    if (!events[id]) {
      events[id] = {
        id,
        title: id,
        options: [],
        prompts: [],
        i18n: { deu: { title: id }, eng: { title: id } },
      };
    }
    return events[id];
  };

  for (const [key, value] of Object.entries(deu || {})) {
    const titleMatch = key.match(/^([A-Z0-9_]+)\.title$/);
    if (titleMatch) {
      const event = ensure(titleMatch[1]);
      event.title = value;
      event.i18n.deu.title = value;
      event.i18n.eng.title = (eng && eng[key]) || value;
      continue;
    }
    const optionMatch = key.match(/^([A-Z0-9_]+)\.pages\.([A-Z0-9_]+)\.options\.([A-Z0-9_]+)\.(title|description)$/);
    if (optionMatch) {
      const [, eventId, page, optionId, field] = optionMatch;
      const event = ensure(eventId);
      let option = event.options.find((item) => item.page === page && item.optionId === optionId);
      if (!option) {
        option = {
          id: `${eventId}:${page}:${optionId}`,
          eventId,
          page,
          optionId,
          title: optionId,
          description: "",
          i18n: {
            deu: { title: optionId, description: "" },
            eng: { title: optionId, description: "" },
          },
        };
        event.options.push(option);
      }
      const engValue = (eng && eng[key]) || value;
      if (field === "title") {
        option.title = value;
        option.i18n.deu.title = value;
        option.i18n.eng.title = engValue;
      } else {
        option.description = stripMarkup(value || "", { lang: "deu" });
        option.rawDescription = value || "";
        option.i18n.deu.description = option.description;
        option.i18n.deu.rawDescription = value || "";
        option.i18n.eng.description = stripMarkup(engValue || "", { lang: "eng" });
        option.i18n.eng.rawDescription = engValue || "";
      }
      continue;
    }
    const promptMatch = key.match(/^([A-Z0-9_]+)\.pages\.[A-Z0-9_]+\.selectionScreenPrompt$/);
    if (promptMatch) {
      const event = ensure(promptMatch[1]);
      event.prompts.push(stripMarkup(value || "", { lang: "deu" }));
    }
  }

  return Object.values(events)
    .filter((event) => event.title && event.title !== event.id)
    .sort((a, b) => a.title.localeCompare(b.title, "de"));
}

function characterFromPortrait(entries, cardId) {
  const slug = cardId.toLowerCase();
  for (const folder of ["ironclad", "silent", "defect", "necrobinder", "regent", "colorless", "curse", "status", "event", "token", "quest"]) {
    if (entries.has(`images/packed/card_portraits/${folder}/${slug}.png.import`)) return folder;
    if (entries.has(`images/packed/card_portraits/${folder}/beta/${slug}.png.import`)) return folder;
  }
  return "unknown";
}

function buildCatalog(pckPath, imageDir = null) {
  const { entries } = loadEntries(pckPath);
  const cardsLoc = collectTitles(parseLoc(pckPath, entries, "localization/deu/cards.json"));
  const cardsEng = collectTitles(parseLoc(pckPath, entries, "localization/eng/cards.json"));
  const relicsLoc = collectTitles(parseLoc(pckPath, entries, "localization/deu/relics.json"));
  const relicsEng = collectTitles(parseLoc(pckPath, entries, "localization/eng/relics.json"));
  const potionsLoc = collectTitles(parseLoc(pckPath, entries, "localization/deu/potions.json"));
  const potionsEng = collectTitles(parseLoc(pckPath, entries, "localization/eng/potions.json"));
  const charsLoc = parseLoc(pckPath, entries, "localization/deu/characters.json");
  const charsEng = parseLoc(pckPath, entries, "localization/eng/characters.json");
  const eventsLoc = parseLoc(pckPath, entries, "localization/deu/events.json");
  const eventsEng = parseLoc(pckPath, entries, "localization/eng/events.json");
  const ancientsLoc = parseLoc(pckPath, entries, "localization/deu/ancients.json");
  const ancientsEng = parseLoc(pckPath, entries, "localization/eng/ancients.json");
  const monstersDeu = parseLoc(pckPath, entries, "localization/deu/monsters.json");
  const monstersEng = parseLoc(pckPath, entries, "localization/eng/monsters.json");
  const encountersDeu = parseLoc(pckPath, entries, "localization/deu/encounters.json");
  const encountersEng = parseLoc(pckPath, entries, "localization/eng/encounters.json");
  const powersDeu = parseLoc(pckPath, entries, "localization/deu/powers.json");
  const powersEng = parseLoc(pckPath, entries, "localization/eng/powers.json");
  const powerNames = { deu: {}, eng: {} };
  for (const [key, value] of Object.entries(powersDeu)) {
    if (key.endsWith(".title") || key.endsWith(".name")) powerNames.deu[key.split(".")[0]] = value;
  }
  for (const [key, value] of Object.entries(powersEng)) {
    if (key.endsWith(".title") || key.endsWith(".name")) powerNames.eng[key.split(".")[0]] = value;
  }
  const portraits = portraitIndex(entries);
  const bestiary = buildBestiary({ monstersDeu, monstersEng, encountersDeu, encountersEng, entries });
  const events = buildEvents({ ...eventsLoc, ...ancientsLoc }, { ...eventsEng, ...ancientsEng }).map((event) => {
    if (!/^(NEOW|DARV|NONUPEIPE|OROBAS|PAEL|TANX|TEZCATARA|THE_ARCHITECT|VAKUU)$/.test(event.id) || !ancientsLoc[`${event.id}.title`]) return event;
    return {
      ...event,
      ancient: true,
      epithet: ancientsLoc[`${event.id}.epithet`] || "",
      i18n: {
        deu: { ...event.i18n.deu, epithet: ancientsLoc[`${event.id}.epithet`] || "" },
        eng: { ...event.i18n.eng, epithet: ancientsEng[`${event.id}.epithet`] || "" },
      },
    };
  });

  const cards = Object.values(cardsLoc)
    .filter((item) => item.title)
    .map((item) => {
      const eng = cardsEng[item.id] || {};
      const image = portraits.cards[item.id]
        || portraits.cards[`${item.id}_ATTACK`]
        || portraits.cards[`${item.id}_SKILL`]
        || portraits.cards[`${item.id}_POWER`]
        || item.id.toLowerCase();
      const hasLocalPortrait = imageDir ? localImageExists(imageDir, "cards", image) : Boolean(portraits.cards[item.id]);
      return {
        id: item.id,
        title: item.title,
        description: stripMarkup(item.description || "", { lang: "deu" }),
        rawDescription: item.description || "",
        kind: inferCardKind(item.description || "", "deu"),
        pool: characterFromPortrait(entries, item.id),
        image,
        hasLocalPortrait,
        mock: item.id.startsWith("MOCK_") || item.id === "DEPRECATED_CARD",
        i18n: {
          deu: {
            title: item.title,
            description: stripMarkup(item.description || "", { lang: "deu" }),
            rawDescription: item.description || "",
            kind: inferCardKind(item.description || "", "deu"),
          },
          eng: {
            title: eng.title || item.id,
            description: stripMarkup(eng.description || "", { lang: "eng" }),
            rawDescription: eng.description || "",
            kind: inferCardKind(eng.description || item.description || "", "eng"),
          },
        },
      };
    })
    .sort((a, b) => a.title.localeCompare(b.title, "de"));

  const relics = Object.values(relicsLoc)
    .filter((item) => item.title)
    .map((item) => {
      const eng = relicsEng[item.id] || {};
      return {
        id: item.id,
        title: item.title,
        description: stripMarkup(item.eventDescription || item.description || ""),
        image: portraits.relics[item.id] || item.id.toLowerCase(),
        i18n: {
          deu: { title: item.title, description: stripMarkup(item.eventDescription || item.description || "") },
          eng: { title: eng.title || item.title, description: stripMarkup(eng.eventDescription || eng.description || item.description || "", { lang: "eng" }) },
        },
      };
    })
    .sort((a, b) => a.title.localeCompare(b.title, "de"));

  const potions = Object.values(potionsLoc)
    .filter((item) => item.title)
    .map((item) => {
      const eng = potionsEng[item.id] || {};
      return {
        id: item.id,
        title: item.title,
        description: stripMarkup(item.description || ""),
        image: portraits.potions[item.id] || item.id.toLowerCase(),
        i18n: {
          deu: { title: item.title, description: stripMarkup(item.description || "") },
          eng: { title: eng.title || item.title, description: stripMarkup(eng.description || item.description || "", { lang: "eng" }) },
        },
      };
    })
    .sort((a, b) => a.title.localeCompare(b.title, "de"));

  const characters = ["IRONCLAD", "SILENT", "DEFECT", "NECROBINDER", "REGENT"].map((id) => ({
    id,
    title: charsLoc[`${id}.title`] || id,
    description: stripMarkup(charsLoc[`${id}.description`] || "", { lang: "deu" }),
    i18n: {
      deu: {
        title: charsLoc[`${id}.title`] || id,
        description: stripMarkup(charsLoc[`${id}.description`] || "", { lang: "deu" }),
      },
      eng: {
        title: charsEng[`${id}.title`] || charsLoc[`${id}.title`] || id,
        description: stripMarkup(charsEng[`${id}.description`] || "", { lang: "eng" }),
      },
    },
  }));

  return {
    builtAt: new Date().toISOString(),
    pckPath,
    counts: {
      cards: cards.length,
      relics: relics.length,
      potions: potions.length,
      events: events.length,
      monsters: bestiary.monsters.length,
      encounters: bestiary.encounters.length,
    },
    characters,
    cards,
    relics,
    potions,
    events,
    monsters: bestiary.monsters,
    encounters: bestiary.encounters,
    powerNames,
    byId: {
      cards: Object.fromEntries(cards.map((item) => [item.id, item])),
      relics: Object.fromEntries(relics.map((item) => [item.id, item])),
      potions: Object.fromEntries(potions.map((item) => [item.id, item])),
      monsters: bestiary.byId.monsters,
      encounters: bestiary.byId.encounters,
    },
    byTitle: {
      cards: Object.fromEntries(cards.map((item) => [item.title.toLowerCase(), item])),
    },
  };
}

function saveCatalog(catalog, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, JSON.stringify(catalog));
}

function loadCatalog(dest) {
  return JSON.parse(fs.readFileSync(dest, "utf8"));
}

module.exports = { buildCatalog, saveCatalog, loadCatalog };
