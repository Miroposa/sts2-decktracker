const LIVE = {
  deu: {
    noRun: "Kein laufender Run",
    unreadableSave: (msg) => `Speicher gerade nicht lesbar: ${msg}`,
    lastRun: "Letzter abgeschlossener Run",
    rewardOpen: "Kartenschirm offen",
    eventOpen: "Fragzeichen-Raum offen",
    potionOpen: "Trankwahl offen",
    shopOpen: "Shop offen",
    combatOpen: "Kampf läuft",
    multiplayerRun: "Mehrspieler-Run",
  },
  eng: {
    noRun: "No active run",
    unreadableSave: (msg) => `Save file unreadable: ${msg}`,
    lastRun: "Last completed run",
    rewardOpen: "Card reward screen open",
    eventOpen: "Event room open",
    potionOpen: "Potion choice open",
    shopOpen: "Shop open",
    combatOpen: "Combat in progress",
    multiplayerRun: "Multiplayer run",
  },
};

const RECOMMEND = {
  deu: {
    skipCurse: "Fluch- oder Statuskarte, fast immer überspringen.",
    coreFor: (name) => `Kernkarte für ${name}.`,
    fitsLine: (name) => `Passt zur aktuellen Linie ${name}.`,
    opens: (name) => `Öffnet oder stärkt ${name}.`,
    staple: "Starke Grundlagenkarte für Einsteiger.",
    wantsBlock: "Dein Deck hat noch wenig Block.",
    wantsDraw: "Dein Deck braucht mehr Nachziehen.",
    earlyDamage: "Im frühen Deck zählt zusätzlicher Schaden.",
    earlyBlock: "Im frühen Deck hilft zusätzlicher Block.",
    earlyExhaust: "Erschöpfen passt früh zu deinem Eisernen.",
    exhaustSynergy: "Dein Deck erschöpft bereits Karten. Diese Karte zahlt darauf ein.",
    laterValue: "Hilft auch später im Run.",
    temporaryCard: "Nur für diesen Kampf. Die Karte verschwindet danach.",
    fightStrength: "Stärke wirkt in diesem Kampf sofort und wird stärker, wenn er länger dauert.",
    fightExhaust: "Dein Deck erschöpft in diesem Kampf Karten. Nachziehen hilft sofort.",
    fightBlock: "Bei deinen aktuellen TP zählt Block in diesem Kampf.",
    fightDamage: "Zusätzlicher Schaden hilft in diesem Kampf sofort.",
    summaryPotion: (title, reason) => `Für diesen Kampf: ${title}. ${reason} Die Karte bleibt nicht im Deck.`,
    hpCost: "Kostet Leben. Bei deinen aktuellen TP ist das riskant.",
    hpOk: "Der Lebensverlust ist bei deinen aktuellen TP verkraftbar.",
    healNow: "Heilen ist jetzt wertvoll.",
    removeLater: "Karten entfernen macht das Deck später schlanker.",
    relicLater: "Ein Relikt wirkt den restlichen Run.",
    curseRisk: "Ein Fluch belastet das Deck später.",
    fightRisk: "Ein Kampf kostet Leben. Nur nehmen, wenn die Belohnung klar besser ist.",
    goldCost: "Gold ausgeben lohnt sich nur für einen klaren Vorteil.",
    eventRoom: "Fragzeichen-Raum",
    eventWaiting: "Die Auswahl im Ereignis wird gelesen.",
    cardChoice: "Du wählst eine Karte für dein Deck, das hilft auch später.",
    pathChoice: "Du kannst bessere Räume wählen und schlechte Kämpfe umgehen.",
    bloated: "Das Deck ist schon groß. Nur klare Treffer nehmen.",
    duplicate: "Du hast die Karte bereits mehrfach.",
    fallback: "Solide, aber kein klarer Treffer für deine aktuelle Linie.",
    verdictTake: "Nehmen",
    verdictSkip: "Eher skippen",
    verdictMaybe: "Situativ",
    verdictRemove: "Entfernen",
    removeCurse: "Flüche und Statuskarten zuerst entfernen.",
    removeStrike: "Schlag ist die schwächste Startkarte. Mit Erschöpfen im Deck darf sie weg.",
    removeDefend: "Du hast noch genug Verteidigen. Ein überzähliges Exemplar kann weg.",
    keepCard: "Diese Karte gehört zu deinem aktuellen Plan und sollte bleiben.",
    keepCore: "Kernkarte oder wichtige Einzelkarte, nicht entfernen.",
    summaryRemove: (count, label, reason) => `Entferne ${label}. ${reason}`,
    summarySkip: "Keine der Karten verbessert dein Deck klar. Überspringen ist hier oft richtig.",
    summaryBest: (title, reason) => `Beste Wahl: ${title}. ${reason}`,
    summaryMustPick: (title, reason) => `Du musst eine Karte nehmen. Beste Wahl: ${title}. ${reason}`,
    summaryEvent: (title, reason) => `Beste Entscheidung: ${title}. ${reason}`,
    act1: "Akt 1: zuerst Schaden und eine Richtung, nicht jede Karte mitnehmen.",
    relics: "Relikte ändern oft die beste Kartenwahl. Schau nach der Empfehlung trotzdem auf Synergie.",
    currentLine: (name, plan) => `Aktuelle Linie: ${name}. ${plan}`,
    waitingAdvice: "Sobald Karten kommen, bewertet der Tracker sie gegen dein Deck und die aktuellen Guides.",
    cardKind: "Karte",
    shopPrice: (price, leftover) => `${price} Gold. Danach bleiben ${leftover} Gold.`,
    shopTooExpensive: (price, gold) => `${price} Gold, du hast nur ${gold} Gold.`,
    shopRemoveTitle: "Karte entfernen",
    shopRemoveHint: "Im Shop kannst du mit Gold eine Karte aus dem Deck entfernen. Der Preis steigt danach um 25.",
    shopRelicTitle: (n) => `Relikt ${n}`,
    shopRelicHint: "Der Name steht erst beim Darüberfahren. Ein Relikt wirkt den restlichen Run.",
    shopPotionTitle: (n) => `Trank ${n}`,
    shopPotionNeed: "Du hast gerade wenig Tränke. Ein günstiger Trank kann den nächsten Elite retten.",
    shopPotionHint: "Tränke sind situativ. Spare Gold, wenn Karten oder Entfernen stärker sind.",
    shopNothing: (gold) => `Mit ${gold} Gold lohnt sich hier gerade kein Kauf.`,
    shopBestBuy: (title, price, gold, leftover) => `Mit ${gold} Gold: Kaufe ${title} für ${price} Gold. Danach bleiben ${leftover} Gold.`,
    shopBestRemove: (price, gold, leftover, card) => `Mit ${gold} Gold: Entferne ${card || "eine schwache Karte"} für ${price} Gold. Danach bleiben ${leftover} Gold.`,
    shopCombo: (removePrice, title, cardPrice, gold, leftover, card) => `Mit ${gold} Gold: Entferne ${card || "eine schwache Karte"} für ${removePrice} Gold und kaufe ${title} für ${cardPrice} Gold. Danach bleiben ${leftover} Gold.`,
    shopAlsoRemove: (card, price, leftover) => `Du kannst mit dem Gold auch ${card || "eine schwache Karte"} für ${price} Gold entfernen. Danach bleiben ${leftover} Gold.`,
    shopBuyBlocksRemove: (price) => `Wenn du kaufst, reicht das Gold danach nicht mehr für das Entfernen um ${price} Gold.`,
  },
  eng: {
    skipCurse: "Curse or status card — usually skip.",
    coreFor: (name) => `Core card for ${name}.`,
    fitsLine: (name) => `Fits your current line ${name}.`,
    opens: (name) => `Opens or powers ${name}.`,
    staple: "Strong staple for beginners.",
    wantsBlock: "Your deck still lacks block.",
    wantsDraw: "Your deck needs more draw.",
    earlyDamage: "Early decks want extra damage.",
    earlyBlock: "Early decks benefit from extra block.",
    earlyExhaust: "Exhaust fits the Ironclad early.",
    exhaustSynergy: "Your deck already exhausts cards. This card pays that off.",
    laterValue: "Also helps later in the run.",
    temporaryCard: "This fight only. The card disappears afterwards.",
    fightStrength: "Strength helps immediately and grows if the fight lasts.",
    fightExhaust: "Your deck exhausts cards this fight. Draw helps immediately.",
    fightBlock: "At your current HP, block matters in this fight.",
    fightDamage: "Extra damage helps immediately in this fight.",
    summaryPotion: (title, reason) => `For this fight: ${title}. ${reason} The card does not stay in your deck.`,
    hpCost: "Costs HP. Risky at your current health.",
    hpOk: "The HP loss is affordable at your current health.",
    healNow: "Healing is valuable right now.",
    removeLater: "Removing cards keeps the deck leaner later.",
    relicLater: "A relic pays off for the rest of the run.",
    curseRisk: "A curse burdens the deck later.",
    fightRisk: "A fight costs HP. Take it only if the reward is clearly better.",
    goldCost: "Spend gold only for a clear advantage.",
    eventRoom: "Event room",
    eventWaiting: "Reading the event choices.",
    cardChoice: "You choose a card for your deck, which also helps later.",
    pathChoice: "You can pick better rooms and skip bad fights.",
    bloated: "Deck is already large. Only take clear hits.",
    duplicate: "You already have several copies.",
    fallback: "Fine, but not a clear fit for your current line.",
    verdictTake: "Take",
    verdictSkip: "Rather skip",
    verdictMaybe: "Situational",
    verdictRemove: "Remove",
    removeCurse: "Remove curses and status cards first.",
    removeStrike: "Strike is the weakest starter. With exhaust in the deck it can go.",
    removeDefend: "You still have enough Defends. An extra copy can go.",
    keepCard: "This card belongs to your current plan and should stay.",
    keepCore: "Core card or important unique card, do not remove.",
    summaryRemove: (count, label, reason) => `Remove ${label}. ${reason}`,
    summarySkip: "None of these clearly improve your deck. Skipping is often right.",
    summaryBest: (title, reason) => `Best pick: ${title}. ${reason}`,
    summaryMustPick: (title, reason) => `You must take a card. Best pick: ${title}. ${reason}`,
    summaryEvent: (title, reason) => `Best choice: ${title}. ${reason}`,
    act1: "Act 1: commit to damage and a direction; do not take every card.",
    relics: "Relics often change the best pick. Still check synergy after the suggestion.",
    currentLine: (name, plan) => `Current line: ${name}. ${plan}`,
    waitingAdvice: "When card rewards appear, the tracker rates them against your deck and current guides.",
    cardKind: "Card",
    shopPrice: (price, leftover) => `${price} gold. ${leftover} gold left afterwards.`,
    shopTooExpensive: (price, gold) => `${price} gold, you only have ${gold} gold.`,
    shopRemoveTitle: "Remove a card",
    shopRemoveHint: "In the shop you can spend gold to remove a card. The price then rises by 25.",
    shopRelicTitle: (n) => `Relic ${n}`,
    shopRelicHint: "The name appears on hover. A relic lasts for the rest of the run.",
    shopPotionTitle: (n) => `Potion ${n}`,
    shopPotionNeed: "You have few potions. A cheap potion can save the next elite.",
    shopPotionHint: "Potions are situational. Save gold if cards or removal are stronger.",
    shopNothing: (gold) => `With ${gold} gold, nothing here is worth buying right now.`,
    shopBestBuy: (title, price, gold, leftover) => `With ${gold} gold: buy ${title} for ${price} gold. ${leftover} gold left afterwards.`,
    shopBestRemove: (price, gold, leftover, card) => `With ${gold} gold: remove ${card || "a weak card"} for ${price} gold. ${leftover} gold left afterwards.`,
    shopCombo: (removePrice, title, cardPrice, gold, leftover, card) => `With ${gold} gold: remove ${card || "a weak card"} for ${removePrice} gold and buy ${title} for ${cardPrice} gold. ${leftover} gold left afterwards.`,
    shopAlsoRemove: (card, price, leftover) => `You can also spend gold to remove ${card || "a weak card"} for ${price} gold. ${leftover} gold left afterwards.`,
    shopBuyBlocksRemove: (price) => `If you buy now, you will not have enough gold left to remove a card for ${price} gold.`,
  },
};

RECOMMEND.deu.combatSummary = (title, names) => `Kampf gegen ${title}${names ? `: ${names}` : ""}.`;
RECOMMEND.eng.combatSummary = (title, names) => `Fight against ${title}${names ? `: ${names}` : ""}.`;
RECOMMEND.deu.combatAoe = "Mehrere Gegner: Flächenschaden und Karten, die alle treffen, zuerst spielen.";
RECOMMEND.eng.combatAoe = "Multiple enemies: play area damage and cards that hit everyone first.";
RECOMMEND.deu.combatFocus = "Ein Hauptziel: zuerst den gefährlichsten Gegner mit Einzelzielschaden erledigen.";
RECOMMEND.eng.combatFocus = "One main target: finish the most dangerous enemy with single-target damage first.";
RECOMMEND.deu.combatBlock = "Der Gegner greift an. Block aufbauen, bevor du nur Schaden spielst.";
RECOMMEND.eng.combatBlock = "The enemy attacks. Build block before spending the turn only on damage.";
RECOMMEND.deu.combatDebuff = "Achte auf Schwächung, Verwundbar oder Schrumpfen. Töte den Verursacher früh oder blocke den Zug.";
RECOMMEND.eng.combatDebuff = "Watch for weak, vulnerable or shrink. Kill the source early or block that turn.";
RECOMMEND.deu.combatBuff = "Der Gegner kann sich stärken. Druck machen, bevor der Kampf länger und härter wird.";
RECOMMEND.eng.combatBuff = "The enemy can power up. Apply pressure before the fight gets longer and harder.";
RECOMMEND.deu.combatPoison = "Gift und Schaden über Zeit helfen, wenn der Kampf länger dauert.";
RECOMMEND.eng.combatPoison = "Poison and damage over time help if the fight lasts longer.";
RECOMMEND.deu.combatCards = (titles) => `Mit deinem Deck jetzt stark: ${titles}.`;
RECOMMEND.eng.combatCards = (titles) => `Strong with your current deck: ${titles}.`;
RECOMMEND.deu.combatNoCards = "Spiele zuerst die Karten, die zu diesem Gegner passen: Schaden, Block und vorhandene Synergien.";
RECOMMEND.eng.combatNoCards = "Play the cards that fit this enemy first: damage, block and the synergies you already have.";
RECOMMEND.deu.combatMove = (name, move) => `${name} setzt gerade ${move} ein.`;
RECOMMEND.eng.combatMove = (name, move) => `${name} is using ${move}.`;

function pack(lang) {
  const key = lang === "eng" ? "eng" : "deu";
  return { live: LIVE[key], rec: RECOMMEND[key] };
}

function cardCopy(catalog, id, lang) {
  const card = catalog.byId.cards[id];
  if (!card) return { title: id, description: "" };
  const bucket = card.i18n && card.i18n[lang === "eng" ? "eng" : "deu"];
  return {
    title: (bucket && bucket.title) || card.title || id,
    description: (bucket && bucket.description) || card.description || "",
  };
}

module.exports = { pack, cardCopy };