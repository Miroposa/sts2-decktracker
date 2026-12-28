const bundled = require("../data/guides.json");
const { normalizeId } = require("./text.cjs");
const { pack, cardCopy } = require("./ui-i18n.cjs");

let guides = bundled;
let uiLang = "deu";

function setGuides(next) {
  if (next && next.characters) guides = next;
}

function getGuides() {
  return guides;
}

function setUiLanguage(lang) {
  uiLang = lang === "eng" ? "eng" : "deu";
}

function buildText(build, field) {
  if (!build) return "";
  const bucket = build.i18n && build.i18n[uiLang];
  return (bucket && bucket[field]) || build[field] || "";
}

function characterInfo(key) {
  const info = guides.characters[key];
  if (!info) return null;
  const bucket = info.i18n && info.i18n[uiLang];
  return {
    ...info,
    title: (bucket && bucket.title) || info.title,
    summary: (bucket && bucket.summary) || info.summary,
    beginnerRules: (bucket && bucket.beginnerRules) || info.beginnerRules || [],
  };
}

function characterKey(raw) {
  return normalizeId(raw).replace("CHARACTER.", "") || "IRONCLAD";
}

function deckIds(deck) {
  return (deck || []).map((card) => normalizeId(card.id || card));
}

function countMap(ids) {
  const map = {};
  for (const id of ids) map[id] = (map[id] || 0) + 1;
  return map;
}

function scoreBuild(build, counts) {
  let score = 0;
  const owned = [];
  for (const id of build.core || []) {
    if (counts[id]) {
      score += 4 * counts[id];
      owned.push(id);
    }
  }
  for (const id of build.support || []) {
    if (counts[id]) score += 1.5 * counts[id];
  }
  return { score, owned };
}

function detectPlan(character, deck) {
  const key = characterKey(character);
  const info = characterInfo(key);
  const counts = countMap(deckIds(deck));
  if (!info) return { character: key, builds: [], active: null, info: null };
  const ranked = info.builds
    .map((build) => ({ ...build, ...scoreBuild(build, counts) }))
    .sort((a, b) => b.score - a.score);
  const active = ranked[0] || null;
  return {
    character: key,
    info,
    builds: ranked,
    active: active && active.score > 0 ? active : active,
  };
}

function needs(deck) {
  const ids = deckIds(deck);
  const counts = countMap(ids);
  const size = ids.length;
  const defends = ids.filter((id) => id.includes("DEFEND")).length;
  return {
    size,
    defends,
    wantsDraw: size >= 12,
    wantsBlock: defends <= 4 && size < 20,
    bloated: size >= 28,
    counts,
  };
}

function textHas(haystack, patterns) {
  const text = String(haystack || "").toLowerCase();
  return patterns.some((pattern) => text.includes(pattern));
}

function deckText(deck, catalog) {
  return deckIds(deck)
    .map((id) => {
      const card = catalog.byId.cards[id];
      return card ? `${card.title} ${card.description}` : id;
    })
    .join(" ")
    .toLowerCase();
}

function recommendOffers(character, deck, offers, catalog, context = {}) {
  const plan = detectPlan(character, deck);
  const state = needs(deck);
  const { rec } = pack(uiLang);
  const staples = new Set((guides.staples[plan.character] || []).map(normalizeId));
  const skip = new Set((guides.skipHints || []).map(normalizeId));
  const cards = catalog.byId.cards;
  const drawWords = uiLang === "eng" ? ["draw"] : ["zieh"];
  const blockWords = ["block"];
  const damageWords = uiLang === "eng" ? ["damage"] : ["schaden"];
  const exhaustWords = uiLang === "eng" ? ["exhaust"] : ["erschöpf"];
  const hpWords = uiLang === "eng" ? ["lose", "hp"] : ["verliere", "tp"];
  const ownedText = deckText(deck, catalog);
  const exhaustReady = textHas(ownedText, exhaustWords);
  const hpRatio = context.maxHp ? Number(context.hp) / Number(context.maxHp) : 1;

  const scored = (offers || []).map((offer) => {
    const id = normalizeId(offer.id || offer);
    const base = cards[id] || { id, title: id, description: "", kind: rec.cardKind };
    const localized = cardCopy(catalog, id, uiLang);
    const card = { ...base, ...localized, offerId: id };
    let score = 10;
    const reasons = [];

    if (skip.has(id) || card.pool === "curse" || card.pool === "status") {
      score -= 40;
      reasons.push(rec.skipCurse);
    }
    if (plan.active) {
      const activeName = buildText(plan.active, "name");
      if ((plan.active.core || []).includes(id)) {
        const owned = state.counts[id] || 0;
        score += owned >= 2 ? 8 : owned === 1 ? 16 : 28;
        reasons.push(rec.coreFor(activeName));
      } else if ((plan.active.support || []).includes(id) || (plan.active.cards || []).includes(id)) {
        score += 14;
        reasons.push(rec.fitsLine(activeName));
      }
    }
    for (const build of plan.builds.slice(0, 3)) {
      if ((build.core || []).includes(id) && (!plan.active || build.id !== plan.active.id)) {
        score += 8;
        reasons.push(rec.opens(buildText(build, "name")));
      }
    }
    if (staples.has(id)) {
      score += 12;
      reasons.push(rec.staple);
    }
    if (state.wantsBlock && textHas(card.description, blockWords)) {
      score += 8;
      reasons.push(rec.wantsBlock);
    }
    if (state.wantsDraw && textHas(card.description, drawWords)) {
      score += 7;
      reasons.push(rec.wantsDraw);
    }
    if (state.size <= 16 && textHas(card.description, damageWords)) {
      score += 8;
      reasons.push(rec.earlyDamage);
    }
    if (state.size <= 16 && textHas(card.description, blockWords)) {
      score += 6;
      reasons.push(rec.earlyBlock);
    }
    if (state.size <= 16 && plan.character === "IRONCLAD" && textHas(card.description, exhaustWords)) {
      score += 4;
      reasons.push(rec.earlyExhaust);
    }
    if (exhaustReady && textHas(card.description, exhaustWords)) {
      score += 6;
      reasons.push(rec.exhaustSynergy);
    }
    if (!context.temporary && exhaustReady && /energie|energy/.test(String(card.description || "").toLowerCase()) && textHas(card.description, exhaustWords)) {
      score += 8;
      reasons.push(rec.laterValue);
    }
    if (!context.temporary && /erschöpfungsstapel|exhaust pile/.test(String(card.description || "").toLowerCase())) {
      score += exhaustReady ? 7 : 3;
      reasons.push(rec.laterValue);
    }
    if (!context.temporary && (textHas(card.description, drawWords) || textHas(card.description, exhaustWords))) {
      score += 3;
      reasons.push(rec.laterValue);
    }
    if (context.temporary) {
      const text = String(card.description || "").toLowerCase();
      if (/stärke|strength/.test(text)) {
        score += 10;
        reasons.push(rec.fightStrength);
      }
      if (exhaustReady && /erschöpf|exhaust/.test(text)) {
        score += 12;
        reasons.push(rec.fightExhaust);
      }
      if (hpRatio < 0.7 && /block/.test(text)) {
        score += 8;
        reasons.push(rec.fightBlock);
      }
      if (/schaden|damage/.test(text)) {
        score += 6;
        reasons.push(rec.fightDamage);
      }
      reasons.push(rec.temporaryCard);
    }
    if (textHas(card.description, hpWords) && /verliere|lose|nimm .*schaden|take .*damage/i.test(card.description || "")) {
      if (hpRatio < 0.5) {
        score -= 12;
        reasons.push(rec.hpCost);
      } else if (hpRatio < 0.7) {
        score -= 5;
        reasons.push(rec.hpCost);
      } else {
        reasons.push(rec.hpOk);
      }
    }
    if (!context.temporary && state.bloated && score < 24) {
      score -= 8;
      reasons.push(rec.bloated);
    }
    if (!context.temporary && (state.counts[id] || 0) >= 2) {
      score -= 12;
      reasons.push(rec.duplicate);
    } else if (!context.temporary && (state.counts[id] || 0) === 1 && !(plan.active && (plan.active.core || []).includes(id))) {
      score -= 3;
    }
    if (!reasons.length) reasons.push(rec.fallback);

    let verdict = rec.verdictMaybe;
    let verdictKey = "maybe";
    if (score >= 22) {
      verdict = rec.verdictTake;
      verdictKey = "take";
    } else if (score < 12) {
      verdict = rec.verdictSkip;
      verdictKey = "skip";
    }
    return { ...card, score, verdict, verdictKey, reasons };
  });

  scored.sort((a, b) => b.score - a.score);
  const best = scored[0] || null;
  const mustPick = Boolean(context.mustPick);
  const skipAll = mustPick ? false : (!best || best.score < (state.size <= 16 ? 16 : 14));
  return {
    plan,
    offers: scored,
    bestId: skipAll ? null : best && best.offerId,
    skipAll,
    summary: skipAll
      ? rec.summarySkip
      : context.temporary
        ? rec.summaryPotion(best.title, best.reasons.find((reason) => reason === rec.fightExhaust || reason === rec.fightStrength || reason === rec.fightBlock || reason === rec.fightDamage) || best.reasons.find((reason) => reason !== rec.temporaryCard) || best.reasons[0])
        : mustPick
          ? rec.summaryMustPick(best.title, best.reasons[0])
          : rec.summaryBest(best.title, best.reasons[0]),
  };
}

function optionCopy(option, lang) {
  const bucket = option.i18n && option.i18n[lang === "eng" ? "eng" : "deu"];
  return {
    title: (bucket && bucket.title) || option.title || option.id,
    description: (bucket && bucket.description) || option.description || "",
  };
}

function recommendEventOptions(summary, event, options) {
  const { rec } = pack(uiLang);
  const hpRatio = summary && summary.maxHp ? Number(summary.hp) / Number(summary.maxHp) : 1;
  const gold = Number(summary && summary.gold) || 0;
  const deck = (summary && summary.deck) || [];
  const size = deck.length;
  const ids = deckIds(deck);
  const basics = ids.filter((id) => id.includes("STRIKE") || id.includes("DEFEND")).length;
  const curses = ids.filter((id) => id.includes("CURSE") || id.includes("ASCENDER") || id.includes("INJURY")).length;

  const scored = (options || []).map((option) => {
    const copy = optionCopy(option, uiLang);
    const text = `${copy.title} ${copy.description}`.toLowerCase();
    let score = 10;
    const reasons = [];

    if (/heil|heal/.test(text)) {
      if (hpRatio < 0.7) {
        score += 16;
        reasons.push(rec.healNow);
      } else {
        score += 4;
        reasons.push(rec.laterValue);
      }
    }
    if (/verliere .*tp|lose .*hp|nimm .*schaden|take .*damage/.test(text)) {
      if (hpRatio < 0.5) {
        score -= 18;
        reasons.push(rec.hpCost);
      } else if (hpRatio < 0.7) {
        score -= 8;
        reasons.push(rec.hpCost);
      } else {
        score -= 2;
        reasons.push(rec.hpOk);
      }
    }
    if (/max\.? ?tp|max(?:imum)? hp/.test(text)) {
      score += 12;
      reasons.push(rec.laterValue);
    }
    if (/relikt|relic/.test(text)) {
      score += 18;
      reasons.push(rec.relicLater);
    }
    if (/pfad abweichen|leave the path|winged|geflügelte schuhe|vom pfad/.test(text)) {
      score += 20;
      reasons.push(rec.pathChoice);
    }
    if (/energie|energy/.test(text)) {
      score += 10;
      reasons.push(rec.laterValue);
    }
    if (/kartenpaket|card pack|schriftroll/.test(text)) {
      score += 10;
      reasons.push(rec.cardChoice);
    }
    if (/schuldgefühl|guilt|fluch|curse/.test(text)) {
      score -= 16;
      reasons.push(rec.curseRisk);
    }
    if (/entfern|remove/.test(text)) {
      score += 10;
      if (basics >= 6 || curses) score += 6;
      reasons.push(rec.removeLater);
    }
    if (/verbesser|upgrade/.test(text)) {
      score += 12;
      reasons.push(rec.laterValue);
    }
    if (/transform/.test(text)) {
      score += 8;
      reasons.push(rec.laterValue);
    }
    if (/fluch|curse/.test(text)) {
      score -= 20;
      reasons.push(rec.curseRisk);
    }
    if (/gold/.test(text) && /zahl|pay|verlier|lose/.test(text)) {
      score += gold < 50 ? -10 : -3;
      reasons.push(rec.goldCost);
    } else if (/gold/.test(text)) {
      score += 8;
      reasons.push(rec.laterValue);
    }
    if (/trank|potion/.test(text)) {
      score += 6;
      reasons.push(rec.laterValue);
    }
    if (/bekämpf|fight|kampf/.test(text)) {
      score += hpRatio < 0.55 ? -12 : -4;
      reasons.push(rec.fightRisk);
    }
    if (/kartenbelohnung|card reward/.test(text)) {
      score += 5;
      reasons.push(rec.laterValue);
    } else if (/karte|card|deck/.test(text)) {
      if (size >= 20) {
        score -= 6;
        reasons.push(rec.bloated);
      } else if (size < 16) {
        score += 6;
        reasons.push(rec.cardChoice);
      }
    }
    if (/verlass|weiter|ignor|leave|continue|skip|ablehn/.test(text) && hpRatio < 0.45) {
      score += 6;
      reasons.push(rec.hpCost);
    }
    if (!reasons.length) reasons.push(rec.fallback);

    let verdict = rec.verdictMaybe;
    let verdictKey = "maybe";
    if (score >= 18) {
      verdict = rec.verdictTake;
      verdictKey = "take";
    } else if (score < 10) {
      verdict = rec.verdictSkip;
      verdictKey = "skip";
    }
    return {
      ...option,
      title: copy.title,
      description: copy.description,
      offerId: option.id,
      score,
      verdict,
      verdictKey,
      reasons,
    };
  });

  scored.sort((a, b) => b.score - a.score);
  const best = scored[0] || null;
  const eventTitle = event
    ? ((event.i18n && event.i18n[uiLang] && event.i18n[uiLang].title) || event.title)
    : rec.eventRoom;
  const removeCount = best ? removalCountFromText(`${best.title} ${best.description}`) : 0;
  return {
    event,
    eventTitle,
    options: scored,
    bestId: best ? best.offerId : null,
    removeCount,
    summary: best ? rec.summaryEvent(best.title, best.reasons[0]) : rec.eventWaiting,
  };
}

function removalCountFromText(text) {
  const hay = String(text || "");
  const match = hay.match(/entferne\s+(\d+|x)\s+karten/i) || hay.match(/remove\s+(\d+|x)\s+cards/i);
  if (!match) return /entfern|remove/i.test(hay) ? 1 : 0;
  return String(match[1]).toLowerCase() === "x" ? 1 : Number(match[1]);
}

function recommendRemovals(summary, catalog, count = 1) {
  const { rec } = pack(uiLang);
  const deck = (summary && summary.deck) || [];
  const plan = detectPlan(summary && summary.character, deck);
  const ids = deckIds(deck);
  const counts = countMap(ids);
  const strikes = ids.filter((id) => id.includes("STRIKE")).length;
  const defends = ids.filter((id) => id.includes("DEFEND")).length;
  const exhaustReady = ids.some((id) => {
    const card = catalog.byId.cards[id];
    return card && /erschöpf|exhaust/i.test(`${card.title} ${card.description}`);
  });
  const core = new Set([...(plan.active && plan.active.core) || [], "BASH"]);
  const keep = new Set(["BASH", "DRUM_OF_BATTLE", "BLOODLETTING", "TRUE_GRIT", "FINESSE", "OFFERING", "FEEL_NO_PAIN", "DARK_EMBRACE"]);

  const ranked = deck.map((entry, index) => {
    const id = normalizeId(entry.id || entry);
    const base = catalog.byId.cards[id] || { id, title: id, description: "", kind: rec.cardKind };
    const localized = cardCopy(catalog, id, uiLang);
    let score = 8;
    const reasons = [];
    const curse = base.pool === "curse" || base.pool === "status" || /fluch|curse|unspielbar|unplayable/.test(`${localized.title} ${localized.description}`.toLowerCase());

    if (curse) {
      score += 80;
      reasons.push(rec.removeCurse);
    } else if (id.includes("STRIKE")) {
      score += 42;
      if (strikes >= 4) score += 8;
      if (exhaustReady) score += 6;
      reasons.push(rec.removeStrike);
    } else if (id.includes("DEFEND")) {
      score += defends > 3 ? 22 : 6;
      reasons.push(defends > 3 ? rec.removeDefend : rec.keepCard);
    } else if ((counts[id] || 0) >= 3 && !core.has(id) && !keep.has(id)) {
      score += 16;
      reasons.push(rec.duplicate);
    } else {
      score -= 18;
      reasons.push(rec.keepCard);
    }
    if (core.has(id) || keep.has(id) || id === "BASH") {
      score -= 45;
      reasons.push(rec.keepCore);
    }
    if (entry.upgraded || entry.upgrade) score -= 10;

    return {
      ...base,
      ...localized,
      id,
      offerId: `${id}#${index}`,
      upgraded: Boolean(entry.upgraded || entry.upgrade),
      score,
      reasons,
      verdict: rec.verdictRemove,
      verdictKey: "skip",
    };
  }).sort((a, b) => b.score - a.score);

  const picks = ranked.filter((card) => card.score >= 20).slice(0, Math.max(1, count));
  const chosen = picks.length >= Math.min(count, ranked.length) ? picks : ranked.slice(0, Math.max(1, count));
  const names = chosen.map((card) => card.title);
  const label = names.length > 1 && names.every((name) => name === names[0])
    ? `${names.length}x ${names[0]}`
    : names.join(uiLang === "eng" ? " and " : " und ");
  return {
    count: chosen.length,
    cards: chosen,
    summary: rec.summaryRemove(chosen.length, label, chosen[0] ? chosen[0].reasons[0] : rec.keepCard),
  };
}

function recommendShop(summary, shop, catalog) {
  const { rec } = pack(uiLang);
  const gold = Number(summary && summary.gold) || 0;
  const deck = (summary && summary.deck) || [];
  const cardOffers = (shop.cards || []).map((card) => ({ id: card.id, price: card.price }));
  const cardRec = recommendOffers(summary.character, deck, cardOffers, catalog, {
    hp: summary.hp,
    maxHp: summary.maxHp,
  });
  const removal = recommendRemovals(summary, catalog, 1);
  const removePrice = shop.removePrice != null ? Number(shop.removePrice) : 75;
  const strikes = deckIds(deck).filter((id) => id.includes("STRIKE")).length;
  const curses = deckIds(deck).filter((id) => /CURSE|ASCENDER|INJURY|SHAME|CLUMSY/.test(id)).length;
  const removeScore = (curses ? 36 : 0) + (strikes >= 4 ? 30 : strikes >= 2 ? 18 : 8);
  const potionCount = ((summary && summary.potions) || []).length;

  const items = [];
  for (const offer of cardRec.offers) {
    const rawPrice = (shop.cards.find((card) => card.id === offer.id) || {}).price;
    const price = rawPrice == null || rawPrice === "" ? NaN : Number(rawPrice);
    const knownPrice = Number.isFinite(price) && price > 0;
    const affordable = knownPrice ? price <= gold : true;
    let score = offer.score;
    const reasons = [...offer.reasons];
    if (knownPrice && !affordable) {
      score -= 40;
      reasons.unshift(rec.shopTooExpensive(price, gold));
    } else if (knownPrice) {
      reasons.unshift(rec.shopPrice(price, gold - price));
      if (price <= 50) score += 4;
    }
    items.push({
      ...offer,
      kind: "card",
      price,
      affordable,
      score,
      reasons,
      offerId: `card:${offer.id}`,
      verdict: !affordable ? rec.verdictSkip : offer.verdict,
      verdictKey: !affordable ? "skip" : offer.verdictKey,
    });
  }

  const removeAffordable = gold >= removePrice;
  items.push({
    id: "SHOP_REMOVE",
    kind: "remove",
    title: rec.shopRemoveTitle,
    description: removal.summary,
    price: removePrice,
    affordable: removeAffordable,
    score: removeAffordable ? removeScore : removeScore - 40,
    reasons: [
      removeAffordable ? rec.shopPrice(removePrice, gold - removePrice) : rec.shopTooExpensive(removePrice, gold),
      rec.shopRemoveHint,
      removal.cards[0] ? removal.cards[0].reasons[0] : rec.keepCard,
    ],
    offerId: "remove",
    verdict: removeAffordable && removeScore >= 24 ? rec.verdictTake : rec.verdictMaybe,
    verdictKey: removeAffordable && removeScore >= 24 ? "take" : "maybe",
    removeCards: removal.cards,
  });

  for (const relic of shop.relics || []) {
    const affordable = relic.price <= gold;
    items.push({
      id: `SHOP_RELIC_${relic.index}`,
      kind: "relic",
      title: rec.shopRelicTitle(relic.index + 1),
      description: rec.shopRelicHint,
      price: relic.price,
      affordable,
      score: affordable ? 26 : -10,
      reasons: [affordable ? rec.shopPrice(relic.price, gold - relic.price) : rec.shopTooExpensive(relic.price, gold), rec.relicLater],
      offerId: `relic:${relic.index}`,
      verdict: affordable ? rec.verdictTake : rec.verdictSkip,
      verdictKey: affordable ? "take" : "skip",
    });
  }

  for (const potion of shop.potions || []) {
    const affordable = potion.price <= gold;
    const useful = potionCount < 2;
    items.push({
      id: `SHOP_POTION_${potion.index}`,
      kind: "potion",
      title: rec.shopPotionTitle(potion.index + 1),
      description: useful ? rec.shopPotionNeed : rec.shopPotionHint,
      price: potion.price,
      affordable,
      score: affordable ? (useful ? 18 : 10) - Math.max(0, potion.price - 50) / 10 : -8,
      reasons: [affordable ? rec.shopPrice(potion.price, gold - potion.price) : rec.shopTooExpensive(potion.price, gold), useful ? rec.shopPotionNeed : rec.shopPotionHint],
      offerId: `potion:${potion.index}`,
      verdict: affordable && useful && potion.price <= 55 ? rec.verdictTake : affordable ? rec.verdictMaybe : rec.verdictSkip,
      verdictKey: affordable && useful && potion.price <= 55 ? "take" : affordable ? "maybe" : "skip",
    });
  }

  const affordable = items.filter((item) => item.affordable);
  const removalItem = items.find((item) => item.kind === "remove");
  const bestCard = items.filter((item) => item.kind === "card" && item.affordable).sort((a, b) => b.score - a.score)[0] || null;
  let bestCombo = null;
  if (removalItem && removalItem.affordable) {
    for (const card of items.filter((item) => item.kind === "card" && item.affordable)) {
      if (Number.isFinite(card.price) && card.price > 0 && card.score >= 18 && removalItem.price + card.price <= gold) {
        const comboScore = removalItem.score + card.score + 6;
        if (!bestCombo || comboScore > bestCombo.score) {
          bestCombo = { score: comboScore, removal: removalItem, card, leftover: gold - removalItem.price - card.price };
        }
      }
    }
  }
  const bestSingle = affordable.slice().sort((a, b) => b.score - a.score)[0] || null;
  const useCombo = bestCombo && (!bestSingle || bestCombo.score >= bestSingle.score + 8);
  items.sort((a, b) => b.score - a.score);

  let summaryText = rec.shopNothing(gold);
  let bestId = null;
  if (useCombo) {
    bestId = bestCombo.removal.offerId;
    summaryText = rec.shopCombo(bestCombo.removal.price, bestCombo.card.title, bestCombo.card.price, gold, bestCombo.leftover, removal.cards[0] && removal.cards[0].title);
  } else if (bestSingle) {
    bestId = bestSingle.offerId;
    summaryText = bestSingle.kind === "remove"
      ? rec.shopBestRemove(bestSingle.price, gold, gold - bestSingle.price, removal.cards[0] && removal.cards[0].title)
      : rec.shopBestBuy(bestSingle.title, Number.isFinite(bestSingle.price) ? bestSingle.price : "?", gold, Number.isFinite(bestSingle.price) ? gold - bestSingle.price : gold);
    if (bestSingle.kind !== "remove" && removalItem && removalItem.affordable && removeScore >= 24) {
      summaryText += ` ${rec.shopAlsoRemove(removal.cards[0] && removal.cards[0].title, removePrice, gold - removePrice)}`;
      if (Number.isFinite(bestSingle.price) && gold - bestSingle.price < removePrice) {
        summaryText += ` ${rec.shopBuyBlocksRemove(removePrice)}`;
      }
    }
  }

  return {
    gold,
    items,
    bestId,
    combo: useCombo ? bestCombo : null,
    removeCards: removal.cards,
    summary: summaryText,
    bestCardId: bestCard && bestCard.id,
  };
}

function localizedMonster(catalog, id) {
  const monster = catalog.byId && catalog.byId.monsters && catalog.byId.monsters[id];
  if (!monster) return { id, title: id, image: String(id || "").toLowerCase(), moves: [], description: "" };
  const bucket = monster.i18n && monster.i18n[uiLang];
  return {
    ...monster,
    title: (bucket && bucket.title) || monster.title,
    description: (bucket && bucket.description) || monster.description,
    moves: uiLang === "eng" ? (monster.movesEng || monster.moves || []) : (monster.moves || []),
  };
}

function localizedEncounter(catalog, id) {
  const encounter = catalog.byId && catalog.byId.encounters && catalog.byId.encounters[id];
  if (!encounter) return { id, title: id, monsters: [], kind: "normal" };
  const bucket = encounter.i18n && encounter.i18n[uiLang];
  return { ...encounter, title: (bucket && bucket.title) || encounter.title };
}

function deckCardCopies(summary, catalog) {
  const seen = new Set();
  const cards = [];
  for (const entry of summary.deck || []) {
    const id = normalizeId(entry.id || entry);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const copy = cardCopy(catalog, id, uiLang);
    const card = (catalog.byId && catalog.byId.cards && catalog.byId.cards[id]) || { id, image: id.toLowerCase() };
    cards.push({ ...card, id, title: copy.title, description: copy.description });
  }
  return cards;
}

function recommendCombat(summary, combat, catalog) {
  const { rec } = pack(uiLang);
  const encounter = localizedEncounter(catalog, combat.encounterId);
  const monsterIds = (combat.monsterIds && combat.monsterIds.length)
    ? [...new Set(combat.monsterIds)]
    : [...new Set(encounter.monsters || [])];
  const monsters = monsterIds.map((id) => {
    const monster = localizedMonster(catalog, id);
    const liveMove = (combat.moves && combat.moves[id]) || "";
    const move = (monster.moves || []).find((item) => item.id === liveMove);
    return {
      ...monster,
      count: Math.max(1, Number((combat.counts && combat.counts[id]) || 1)),
      liveMove: move ? move.title : liveMove,
    };
  });
  const cards = deckCardCopies(summary, catalog);
  const textOf = (card) => `${card.title} ${card.description}`.toLowerCase();
  const aoe = cards.filter((card) => /alle gegner|all enemies|jedem gegner|every enemy|aoe/.test(textOf(card)));
  const block = cards.filter((card) => /block|blocken|rüstung/.test(textOf(card)));
  const poison = cards.filter((card) => /gift|poison/.test(textOf(card)));
  const damage = cards.filter((card) => /schaden|damage|verursach/.test(textOf(card)));
  const debuffMoves = monsters.flatMap((monster) => (monster.moves || []).map((move) => `${monster.title} ${move.title} ${move.id}`.toLowerCase()));
  const hasDebuff = debuffMoves.some((text) => /schwach|weak|verwund|vulner|schrumpf|shrink|gift|poison|fluch|hex/.test(text));
  const hasBuff = debuffMoves.some((text) => /stärke|strength|wut|enrage|ritual|buff|inhal/.test(text));
  const tactics = [];
  const enemyCount = monsters.reduce((sum, monster) => sum + (monster.count || 1), 0);
  if (enemyCount > 1) tactics.push(rec.combatAoe);
  else tactics.push(rec.combatFocus);
  tactics.push(rec.combatBlock);
  if (hasDebuff) tactics.push(rec.combatDebuff);
  if (hasBuff) tactics.push(rec.combatBuff);
  if (poison.length) tactics.push(rec.combatPoison);
  for (const monster of monsters) {
    if (monster.liveMove) tactics.push(rec.combatMove(monster.title, monster.liveMove));
  }
  const ranked = [];
  const pushCards = (list, reason) => {
    for (const card of list) {
      if (ranked.some((item) => item.id === card.id)) continue;
      ranked.push({ ...card, reasons: [reason] });
    }
  };
  if (enemyCount > 1) pushCards(aoe, rec.combatAoe);
  if (hasDebuff) pushCards(damage, rec.combatDebuff);
  pushCards(block, rec.combatBlock);
  pushCards(poison, rec.combatPoison);
  pushCards(damage, rec.combatFocus);
  const picks = ranked.slice(0, 4);
  const names = monsters.map((monster) => (monster.count > 1 ? `${monster.count}× ${monster.title}` : monster.title)).join(", ");
  const encounterIds = [...new Set(encounter.monsters || [])];
  const sameFight = monsterIds.length === encounterIds.length && monsterIds.every((id) => encounterIds.includes(id));
  const fightTitle = sameFight ? (encounter.title || combat.encounterId) : (names || encounter.title || combat.encounterId);
  const summaryText = `${rec.combatSummary(fightTitle, names)} ${picks.length ? rec.combatCards(picks.map((card) => card.title).join(", ")) : rec.combatNoCards}`;
  return {
    encounterId: combat.encounterId,
    title: fightTitle,
    kind: encounter.kind || "normal",
    monsters,
    tactics,
    cards: picks,
    summary: summaryText,
  };
}

function beginnerAdvice(character, deck, relics) {
  const plan = detectPlan(character, deck);
  const { rec } = pack(uiLang);
  const rules = plan.info ? plan.info.beginnerRules : [];
  const relicCount = (relics || []).length;
  const extra = [];
  if ((deck || []).length <= 12) extra.push(rec.act1);
  if (relicCount <= 2) extra.push(rec.relics);
  return { plan, rules, extra };
}

module.exports = {
  detectPlan,
  recommendOffers,
  recommendEventOptions,
  recommendRemovals,
  recommendShop,
  recommendCombat,
  removalCountFromText,
  beginnerAdvice,
  characterKey,
  setGuides,
  getGuides,
  setUiLanguage,
  buildText,
};