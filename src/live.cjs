const fs = require("fs");
const { findActiveRunFile, latestHistoryRun, logPath } = require("./paths.cjs");
const { loadRunFile } = require("./saves.cjs");
const { recommendOffers, recommendEventOptions, recommendRemovals, recommendShop, recommendCombat, beginnerAdvice, setUiLanguage } = require("./recommend.cjs");
const { normalizeId } = require("./text.cjs");
const { readOffersFromScreen, readEventFromScreen, readShopFromScreen, readHudFromScreen } = require("./ocr.cjs");
const { pack } = require("./ui-i18n.cjs");
const { localSteamId, reconstructMultiplayerRun, isLocalLine, readLogText, parseEmbark } = require("./multiplayer.cjs");

function createLiveTracker({ catalog, preferredPlayerId, onUpdate, lang = "deu" }) {
  let uiLang = lang === "eng" ? "eng" : "deu";
  setUiLanguage(uiLang);
  let lastLogSize = 0;
  let rewardOpen = false;
  let eventOpen = false;
  let potionChoiceOpen = false;
  let potionKind = "";
  let shopOpen = false;
  let shopState = null;
  let ocrOffers = [];
  let eventOptions = [];
  let eventInfo = null;
  let mustPick = false;
  let deckAction = null;
  let manualOffers = [];
  let lastState = null;
  let timer = null;
  let ocrBusy = false;
  let hud = null;
  let hudBusy = false;
  let lastHudAt = 0;
  let actStartPending = false;
  let ancientStart = false;
  let combatOpen = false;
  let combatEncounter = "";
  let combatMonsters = [];
  let combatMoves = {};
  let combatCounts = {};
  let combatSlots = {};
  let combatObserved = false;
  const SPAWN_REPLACEMENTS = { PHROG_PARASITE: "WRIGGLER" };
  const SPAWN_COUNTS = { WRIGGLER: 4 };
  let choiceEpoch = 0;
  const steamId = preferredPlayerId || localSteamId();

  function clearCombat() {
    combatOpen = false;
    combatEncounter = "";
    combatMonsters = [];
    combatMoves = {};
    combatCounts = {};
    combatSlots = {};
    combatObserved = false;
  }

  function startCombat(encounterId) {
    combatOpen = true;
    combatEncounter = String(encounterId || "").replace(/^ENCOUNTER\./, "");
    const encounter = catalog.byId && catalog.byId.encounters && catalog.byId.encounters[combatEncounter];
    combatMonsters = [...((encounter && encounter.monsters) || [])];
    combatMoves = {};
    combatCounts = Object.fromEntries(combatMonsters.map((id) => [id, 1]));
    combatSlots = {};
    combatObserved = false;
    rewardOpen = false;
    eventOpen = false;
    shopOpen = false;
    potionChoiceOpen = false;
    ancientStart = false;
    clearChoices();
  }

  function catalogMonsters() {
    if (catalog.byId && catalog.byId.monsters) return Object.values(catalog.byId.monsters);
    return catalog.monsters || [];
  }

  function monsterIdFromSlug(slug) {
    const needle = String(slug || "").toLowerCase();
    const hit = catalogMonsters().find((monster) => monster.id.toLowerCase() === needle || String(monster.image || "").toLowerCase() === needle);
    return hit ? hit.id : needle.toUpperCase();
  }

  function monsterIdFromTitle(title) {
    const needle = String(title || "").trim().toLowerCase();
    if (!needle) return "";
    const hit = catalogMonsters().find((monster) => {
      const deu = monster.i18n && monster.i18n.deu && monster.i18n.deu.title;
      const eng = monster.i18n && monster.i18n.eng && monster.i18n.eng.title;
      return [monster.title, deu, eng].some((name) => String(name || "").trim().toLowerCase() === needle);
    });
    return hit ? hit.id : "";
  }

  function replaceParent(monsterId) {
    const parent = Object.keys(SPAWN_REPLACEMENTS).find((id) => SPAWN_REPLACEMENTS[id] === monsterId && combatMonsters.includes(id));
    if (!parent) return false;
    combatMonsters = combatMonsters.filter((id) => id !== parent);
    delete combatMoves[parent];
    delete combatCounts[parent];
    combatSlots = {};
    if (!combatMonsters.includes(monsterId)) combatMonsters.push(monsterId);
    combatCounts[monsterId] = Math.max(combatCounts[monsterId] || 0, SPAWN_COUNTS[monsterId] || 1);
    combatObserved = true;
    combatOpen = true;
    return true;
  }

  function noteCombatMonster(monsterId, moveId) {
    const id = String(monsterId || "").replace(/^MONSTER\./, "");
    if (!id) return;
    if (replaceParent(id)) {
      if (moveId) combatMoves[id] = moveId;
      return;
    }
    if (!combatObserved) {
      combatMonsters = [id];
      combatCounts = { [id]: combatCounts[id] || 1 };
      combatObserved = true;
    } else if (!combatMonsters.includes(id)) {
      combatMonsters.push(id);
      combatCounts[id] = combatCounts[id] || 1;
    }
    if (moveId) combatMoves[id] = moveId;
    combatOpen = true;
  }

  function noteCombatTarget(title, index) {
    const id = monsterIdFromTitle(title);
    if (!id || !combatOpen) return;
    noteCombatMonster(id);
    const slot = Number(index);
    if (!Number.isFinite(slot)) return;
    if (!combatSlots[id]) combatSlots[id] = new Set();
    combatSlots[id].add(slot);
    combatCounts[id] = Math.max(combatCounts[id] || 1, combatSlots[id].size);
  }

  function applyCombatLine(line) {
    const started = line.match(/Creating NCombatRoom with mode=\w+ encounter=([A-Z0-9_]+)/i);
    if (started) {
      startCombat(started[1]);
      return true;
    }
    const move = line.match(/Monster ([A-Z0-9_]+) performing move ([A-Z0-9_]+)/i);
    if (move) {
      noteCombatMonster(move[1], move[2]);
      return true;
    }
    const spawned = line.match(/creature_visuals\/([a-z0-9_]+)\.tscn/i);
    if (spawned && combatOpen) {
      const id = monsterIdFromSlug(spawned[1]);
      if (replaceParent(id)) return true;
    }
    const target = line.match(/targeting (.+?) \(index (\d+)\)/i);
    if (target && combatOpen) {
      noteCombatTarget(target[1], target[2]);
      return Boolean(monsterIdFromTitle(target[1]));
    }
    if (/has won against encounter ENCOUNTER\./i.test(line) || /has killed a MONSTER\./i.test(line) || /Time to main menu/i.test(line)) {
      if (/has won against encounter|Time to main menu/i.test(line)) clearCombat();
      return /has won against encounter|Time to main menu/i.test(line);
    }
    return false;
  }

  function choiceScreenOpen() {
    return rewardOpen || eventOpen || potionChoiceOpen || shopOpen;
  }

  function currentOffers(summary) {
    if (manualOffers.length) return manualOffers;
    if (!choiceScreenOpen()) return [];
    if (summary && summary.offers && summary.offers.length) return summary.offers;
    if (ocrOffers.length) return ocrOffers.map((card) => ({ id: card.id }));
    return [];
  }

  function clearChoices() {
    choiceEpoch += 1;
    ocrOffers = [];
    eventOptions = [];
    eventInfo = null;
    mustPick = false;
    deckAction = null;
    manualOffers = [];
    shopState = null;
  }

  function closeCardChoice() {
    rewardOpen = false;
    potionChoiceOpen = false;
    potionKind = "";
    clearChoices();
  }

  function potionFromLine(line) {
    const match = String(line).match(/using potion ([A-Z0-9_]+)/i);
    if (!match) return "";
    const id = match[1].toUpperCase();
    return /POWER_POTION|ATTACK_POTION|SKILL_POTION|COLORLESS_POTION/.test(id) ? id : "";
  }

  function deckIdsOf(summary) {
    return new Set(((summary && summary.deck) || []).map((card) => normalizeId(card.id || card)));
  }

  function looksLikeDeckGrid(cards, summary) {
    if (!summary || !cards || cards.length < 5) return false;
    const ids = deckIdsOf(summary);
    return cards.every((card) => ids.has(normalizeId(card.id)));
  }

  function buildState() {
    const { live } = pack(uiLang);
    const active = findActiveRunFile();
    let summary = null;
    let sourceLabel = live.noRun;
    const mpSummary = reconstructMultiplayerRun({ steamId, hud });
    if (mpSummary) {
      summary = mpSummary;
      sourceLabel = live.multiplayerRun;
    } else if (active) {
      try {
        summary = loadRunFile(active.file, "current", preferredPlayerId).summary;
        sourceLabel = active.name;
      } catch (error) {
        sourceLabel = live.unreadableSave(error.message);
      }
    } else {
      const history = latestHistoryRun();
      if (history) {
        try {
          summary = loadRunFile(history.file, "history", preferredPlayerId).summary;
          sourceLabel = live.lastRun;
        } catch {
          summary = null;
        }
      }
    }

    if (potionChoiceOpen && summary && potionKind) {
      const stillHeld = (summary.potions || []).some((potion) => normalizeId(potion.id || potion).includes(potionKind));
      if (!stillHeld) {
        potionChoiceOpen = false;
        potionKind = "";
        clearChoices();
      }
    }
    const offers = currentOffers(summary);
    const advice = summary ? beginnerAdvice(summary.character, summary.deck, summary.relics) : null;
    const removing = Boolean(deckAction && deckAction.mode === "remove");
    const cardChoice = choiceScreenOpen() && !removing && offers.length >= 2;
    const recommendation = summary && cardChoice
      ? recommendOffers(summary.character, summary.deck, offers, catalog, {
        hp: summary.hp,
        maxHp: summary.maxHp,
        mustPick: mustPick || ocrOffers.length > 3,
        temporary: potionChoiceOpen,
      })
      : null;
    const eventRecommendation = summary && !cardChoice && !removing && eventOptions.length >= 2
      ? recommendEventOptions(summary, eventInfo, eventOptions)
      : null;
    const removeCount = removing
      ? deckAction.count
      : (eventRecommendation && eventRecommendation.removeCount) || 0;
    const removalRecommendation = summary && removeCount
      ? recommendRemovals(summary, catalog, removeCount)
      : null;
    const shopRecommendation = summary && shopOpen && shopState && !removing
      ? recommendShop(summary, shopState, catalog)
      : null;
    const combatRecommendation = summary && combatOpen
      ? recommendCombat(summary, { encounterId: combatEncounter, monsterIds: combatMonsters, moves: combatMoves, counts: combatCounts }, catalog)
      : null;

    lastState = {
      at: new Date().toISOString(),
      sourceLabel,
      rewardOpen,
      eventOpen,
      potionChoiceOpen,
      potionKind,
      shopOpen,
      combatOpen,
      combatRecommendation,
      choiceKind: removing ? "remove" : shopRecommendation ? "shop" : potionChoiceOpen && cardChoice ? "potion" : cardChoice ? "cards" : eventRecommendation ? "event" : null,
      summary,
      offers,
      recommendation,
      eventRecommendation,
      shopRecommendation,
      removalRecommendation: removing
        ? removalRecommendation
        : (shopRecommendation ? { count: 1, cards: shopRecommendation.removeCards, summary: shopRecommendation.summary } : removalRecommendation),
      eventInfo,
      advice,
      gameRunning: Boolean(active),
      lang: uiLang,
    };
    onUpdate(lastState);
    return lastState;
  }

  function acceptCards(cards) {
    if (!cards || cards.length < 2) return false;
    if (cards.length > ocrOffers.length || (cards.length === ocrOffers.length && cards.length >= 3)) {
      ocrOffers = cards;
      return true;
    }
    if (!ocrOffers.length) {
      ocrOffers = cards;
      return true;
    }
    return false;
  }

  async function maybeOcr() {
    if (ocrBusy || manualOffers.length) return;
    if (!choiceScreenOpen()) return;
    const epoch = choiceEpoch;
    ocrBusy = true;
    try {
      if (epoch !== choiceEpoch || !choiceScreenOpen()) return;
      if (shopOpen) {
        const result = await readShopFromScreen(catalog);
        if (epoch !== choiceEpoch || !shopOpen) return;
        if (result.deckAction && result.deckAction.mode === "remove") {
          deckAction = result.deckAction;
          shopState = shopState || result;
          buildState();
        } else if (result.cards && result.cards.length) {
          deckAction = null;
          shopState = {
            cards: result.cards,
            relics: result.relics || [],
            potions: result.potions || [],
            removePrice: result.removePrice != null ? result.removePrice : (shopState && shopState.removePrice),
          };
          buildState();
        }
      } else if (eventOpen) {
        const result = await readEventFromScreen(catalog);
        if (epoch !== choiceEpoch || !eventOpen) return;
        let changed = false;
        if (result.event) eventInfo = result.event;
        if (result.mustPick) mustPick = true;
        const active = findActiveRunFile();
        let summary = null;
        if (active) {
          try { summary = loadRunFile(active.file, "current", preferredPlayerId).summary; } catch { summary = null; }
        }
        if (result.deckAction && result.deckAction.mode === "remove") {
          deckAction = result.deckAction;
          ocrOffers = [];
          eventOptions = [];
          mustPick = false;
          changed = true;
        } else if (result.cards && looksLikeDeckGrid(result.cards, summary)) {
          deckAction = {
            mode: "remove",
            count: (result.deckAction && result.deckAction.count) || (/2\s+karten|2\s+cards/i.test(result.text || "") ? 2 : 1),
          };
          ocrOffers = [];
          eventOptions = [];
          mustPick = false;
          changed = true;
        } else if ((ancientStart || (result.event && result.event.ancient)) && result.options && result.options.length >= 2) {
          deckAction = null;
          eventOptions = result.options;
          ocrOffers = [];
          if (result.event) eventInfo = { ...result.event, ancient: true };
          changed = true;
        } else if (result.cards && result.cards.length >= 2) {
          if (!(deckAction && deckAction.mode === "remove")) {
            deckAction = null;
            changed = acceptCards(result.cards) || changed;
            eventOptions = [];
          }
        } else if (result.options && result.options.length >= 2) {
          deckAction = null;
          eventOptions = result.options;
          ocrOffers = [];
          changed = true;
        }
        if (epoch !== choiceEpoch || !eventOpen) return;
        if (changed) buildState();
      } else if (rewardOpen || potionChoiceOpen) {
        const result = await readOffersFromScreen(catalog, potionChoiceOpen ? { skipFullScreen: true } : {});
        if (epoch !== choiceEpoch || (!rewardOpen && !potionChoiceOpen)) return;
        if (result.cards.length === 3 || (result.cards.length >= 2 && ocrOffers.length < 3)) {
          ocrOffers = result.cards.slice(0, 3);
          buildState();
        }
      }
    } catch {
      // OCR is a fallback; save tracking continues without it.
    } finally {
      ocrBusy = false;
    }
  }

  function roomName(line) {
    const match = line.match(/Preloading '([^']+)'/i);
    return match ? match[1] : "";
  }

  function relevantLine(line, multiplayerActive) {
    if (!multiplayerActive) return true;
    if (/Player 7656\d+/.test(line) || /player 7656\d+/i.test(line) || /PlayerID: 7656\d+/.test(line)) {
      return isLocalLine(line, steamId);
    }
    return true;
  }

  function applyLogLine(line, multiplayerActive) {
    if (!relevantLine(line, multiplayerActive)) return;
    applyCombatLine(line);
    const room = roomName(line);
    if (/Preloading 'Act=/i.test(line)) {
      actStartPending = true;
    }
    if (/Beginning event EVENT\.([A-Z0-9_]+)/i.test(line) || /Exiting event room EVENT\.([A-Z0-9_]+)/i.test(line)) {
      eventOpen = !/Exiting event room/i.test(line);
      if (eventOpen) {
        rewardOpen = false;
        setTimeout(() => { maybeOcr(); }, 700);
      } else {
        clearChoices();
      }
    }
    if (room === "Event Room") {
      eventOpen = true;
      rewardOpen = false;
      shopOpen = false;
      ancientStart = actStartPending;
      actStartPending = false;
      clearChoices();
      setTimeout(() => { maybeOcr(); }, 900);
    } else if (room === "Merchant Room") {
      shopOpen = true;
      eventOpen = false;
      rewardOpen = false;
      potionChoiceOpen = false;
      ancientStart = false;
      actStartPending = false;
      clearChoices();
      setTimeout(() => { maybeOcr(); }, 900);
    } else if (room && /Room$/i.test(room) && room !== "Event Room") {
      eventOpen = false;
      shopOpen = false;
      ancientStart = false;
      actStartPending = false;
      potionChoiceOpen = false;
      potionKind = "";
      rewardOpen = false;
      if (!/Combat Room/i.test(room)) clearCombat();
      clearChoices();
    }

    if (/MapVote|vote changed/i.test(line)) {
      closeCardChoice();
    }

    if (/Selecting reward .*CardReward/i.test(line) || /selected card reward/i.test(line)) {
      rewardOpen = true;
      eventOpen = false;
      shopOpen = false;
      potionChoiceOpen = false;
      clearCombat();
      clearChoices();
      setTimeout(() => { maybeOcr(); }, 700);
    }
    const usedPotion = potionFromLine(line);
    if (usedPotion) {
      potionChoiceOpen = true;
      potionKind = usedPotion;
      rewardOpen = false;
      eventOpen = false;
      clearChoices();
      setTimeout(() => { maybeOcr(); }, 800);
    }
    if (/chose cards \[/i.test(line) || /obtained CARD\./i.test(line) || /skipped card reward/i.test(line) || /RewardSetSkipped/i.test(line)) {
      if (shopOpen) {
        rewardOpen = false;
        potionChoiceOpen = false;
        potionKind = "";
        deckAction = null;
        setTimeout(() => { maybeOcr(); }, 700);
      } else {
        closeCardChoice();
      }
    }
    const obtained = line.match(/obtained (CARD|RELIC|POTION)\.([A-Z0-9_]+)/i);
    if (obtained && /CARD/i.test(obtained[1]) && !shopOpen) {
      closeCardChoice();
    }
  }

  function readNewLogLines() {
    const file = logPath();
    if (!fs.existsSync(file)) return;
    const stat = fs.statSync(file);
    if (stat.size < lastLogSize) lastLogSize = 0;
    if (stat.size === lastLogSize) return;
    const fd = fs.openSync(file, "r");
    const length = stat.size - lastLogSize;
    const buf = Buffer.alloc(length);
    fs.readSync(fd, buf, 0, length, lastLogSize);
    fs.closeSync(fd);
    lastLogSize = stat.size;
    const lines = buf.toString("utf8").split(/\r?\n/);
    const multiplayerActive = Boolean(reconstructMultiplayerRun({ steamId }));
    for (const line of lines) applyLogLine(line, multiplayerActive);
  }

  function scanRecentLog() {
    const file = logPath();
    if (!fs.existsSync(file)) return;
    const text = fs.readFileSync(file, "utf8");
    let lines = text.split(/\r?\n/);
    const multiplayerActive = Boolean(reconstructMultiplayerRun({ steamId, logText: text }));
    if (multiplayerActive) {
      let embarkIndex = 0;
      for (let i = 0; i < lines.length; i += 1) {
        if (parseEmbark(lines[i])) embarkIndex = i;
      }
      lines = lines.slice(embarkIndex);
    }
    rewardOpen = false;
    eventOpen = false;
    potionChoiceOpen = false;
    potionKind = "";
    shopOpen = false;
    actStartPending = false;
    ancientStart = false;
    clearCombat();
    clearChoices();
    for (const line of lines) {
      if (!relevantLine(line, multiplayerActive)) continue;
      applyCombatLine(line);
      const room = roomName(line);
      if (/Preloading 'Act=/i.test(line)) {
        actStartPending = true;
      }
      if (/Beginning event EVENT\.([A-Z0-9_]+)/i.test(line)) {
        eventOpen = true;
        rewardOpen = false;
      }
      if (/Exiting event room EVENT\.([A-Z0-9_]+)/i.test(line)) {
        eventOpen = false;
        ancientStart = false;
        clearChoices();
      }
      if (room === "Event Room") {
        eventOpen = true;
        rewardOpen = false;
        shopOpen = false;
        ancientStart = actStartPending;
        actStartPending = false;
        clearChoices();
      } else if (room === "Merchant Room") {
        shopOpen = true;
        eventOpen = false;
        rewardOpen = false;
        potionChoiceOpen = false;
        ancientStart = false;
        actStartPending = false;
        clearChoices();
      } else if (room && /Room$/i.test(room) && room !== "Event Room") {
        eventOpen = false;
        shopOpen = false;
        ancientStart = false;
        actStartPending = false;
        potionChoiceOpen = false;
        potionKind = "";
        rewardOpen = false;
        if (!/Combat Room/i.test(room)) clearCombat();
        clearChoices();
      }
      if (/MapVote|vote changed/i.test(line)) {
        rewardOpen = false;
        potionChoiceOpen = false;
        clearChoices();
      }
      if (/Selecting reward .*CardReward/i.test(line) || /selected card reward/i.test(line)) {
        rewardOpen = true;
        eventOpen = false;
        potionChoiceOpen = false;
        clearCombat();
        clearChoices();
      }
      const usedPotion = potionFromLine(line);
      if (usedPotion) {
        potionChoiceOpen = true;
        potionKind = usedPotion;
        rewardOpen = false;
        eventOpen = false;
        clearChoices();
      }
      if (/chose cards \[/i.test(line) || /obtained CARD\./i.test(line) || /skipped card reward/i.test(line) || /RewardSetSkipped/i.test(line)) {
        rewardOpen = false;
        potionChoiceOpen = false;
        potionKind = "";
        clearChoices();
      }
    }
  }

  async function maybeHud() {
    if (hudBusy) return;
    hudBusy = true;
    lastHudAt = Date.now();
    try {
      hud = await readHudFromScreen();
    } catch {
      // HUD OCR is optional; the reconstructed run still continues.
    } finally {
      hudBusy = false;
    }
  }

  function start() {
    const file = logPath();
    scanRecentLog();
    lastLogSize = fs.existsSync(file) ? fs.statSync(file).size : 0;
    buildState();
    if (rewardOpen || eventOpen || potionChoiceOpen || shopOpen) setTimeout(() => { maybeOcr(); }, 400);
    timer = setInterval(() => {
      try {
        readNewLogLines();
        if (rewardOpen || eventOpen || potionChoiceOpen || shopOpen) maybeOcr();
        if (reconstructMultiplayerRun({ steamId }) && Date.now() - lastHudAt > 2500) maybeHud();
        buildState();
      } catch (error) {
        onUpdate({ error: error.message, at: new Date().toISOString() });
      }
    }, 700);
  }

  function stop() {
    if (timer) clearInterval(timer);
  }

  function setManualOffers(ids) {
    manualOffers = (ids || []).map((id) => ({ id: normalizeId(id) })).filter((item) => item.id);
    buildState();
  }

  function setPreferredPlayer(id) {
    preferredPlayerId = id;
    buildState();
  }

  function setLanguage(lang) {
    uiLang = lang === "eng" ? "eng" : "deu";
    setUiLanguage(uiLang);
    buildState();
  }

  return { start, stop, buildState, setManualOffers, setPreferredPlayer, setLanguage };
}

module.exports = { createLiveTracker };
