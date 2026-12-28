const LANG_KEY = "sts2-tracker-lang";

const state = {
  catalog: null,
  guides: null,
  guideStatus: null,
  remoteArtReport: null,
  view: "live",
  guideChar: "IRONCLAD",
  catalogKind: "cards",
  catalogPool: "all",
  historyFilter: "all",
  historyChar: "all",
  statsData: null,
  historyData: null,
  lang: localStorage.getItem(LANG_KEY) || "deu",
  imageCache: new Map(),
};

const UI = {
  deu: {
    traenke: "Tränke",
    flueche: "Flüche",
    schliessen: "Schließen",
    eintraege: "Einträge",
    fuer: "für",
    ueber: "über",
    ueberspringen: "Überspringen",
    guidesLead: "Klicke einen Guide an, um ein Beispiel-Deck mit Kartenbildern zu sehen.",
    guideHint: "Beispiel-Deck anzeigen",
    guideLoading: "Beispiel-Run wird geladen...",
    guideFallback: "Typische Karten dieser Linie",
    guideRunWin: "Sieg",
    guideRunLoss: "Niederlage",
    guideNoArt: "Kein offizielles Kartenbild verfügbar (geschnittene/unbenutzte Karte).",
    guideSampleEyebrow: "Beispiel-Deck",
    noDescription: "Kein Beschreibungstext vorhanden.",
    catalogLead: (shown, total) => `${shown} von ${total} Einträgen. Klicke einen Eintrag an, um Bild und Text ganz zu sehen.`,
    offerSkip: "Überspringen ist eine echte Option.",
    manualPlaceholder: "z. B. Schmettern, Schlag, Entzünden",
    manualButton: "Empfehlen",
    navLive: "Live-Run",
    navStats: "Charakter-Statistik",
    navHistory: "Run-Historie",
    navGuides: "Deckguides",
    navCatalog: "Kompendium",
    statsEyebrow: "Lokaler Spielstand",
    statsTitle: "Charakter-Statistik",
    statsLead: "Siege, Spielzeit und Bestwerte aus deinem lokalen Spielstand.",
    statsWins: "Siege",
    statsLosses: "Niederlagen",
    statsWinRate: "Siegesquote",
    statsPlaytime: "Spielzeit",
    statsFloors: "Ebenen",
    statsCardsFound: "Karten entdeckt",
    statsRelicsFound: "Relikte entdeckt",
    statsAscension: "Höchster Aufstieg",
    statsStreak: "Beste Serie",
    statsCurrentStreak: "Aktuelle Serie",
    statsFastest: "Schnellster Sieg",
    statsRuns: "Runs",
    statsTopCards: "Oft genommene Karten",
    statsHardFights: "Schwierigste Kämpfe",
    statsPicked: (n) => `${n}x genommen`,
    statsFightRecord: (wins, losses) => `${wins} Siege, ${losses} Niederlagen`,
    statsEmpty: "Noch kein lokaler Statistikstand gefunden.",
    historyEyebrow: "Abgeschlossene Runs",
    historyTitle: "Run-Historie",
    historyLead: "Klicke einen Run an, um Deck und Relikte zu sehen.",
    historyAll: "Alle",
    historyAllChars: "Alle Charaktere",
    historyWins: "Siege",
    historyLosses: "Niederlagen",
    historyAbandoned: "Abgebrochen",
    historyWin: "Sieg",
    historyLoss: "Niederlage",
    historyAbandon: "Abbruch",
    historyEmpty: "Noch keine abgeschlossenen Runs gefunden.",
    historySeed: "Seed",
    historyFloors: (n) => `${n} Ebenen`,
    historyAscension: (n) => `Aufstieg ${n}`,
    historyKilled: (name) => `Besiegt von ${name}`,
    historyMulti: "Mehrspieler",
    historyDeck: "Deck",
    historyRelics: "Relikte",
    langLabel: "Sprache",
    alwaysOnTop: "Immer im Vordergrund",
    statusBoot: "Starte und lese lokale Spieldaten...",
    bootEyebrow: "Lokaler Aufbau",
    bootTitle: "Dein Tracker wird vorbereitet",
    bootPrivacy: "Der Tracker wird vorbereitet.",
    bootImages: "Bilder werden vorbereitet...",
    bootImagesProgress: (done, total) => `Bilder ${done} / ${total}`,
    bootReady: "Tracker ist bereit.",
    liveEyebrowWait: "Warte auf das Spiel",
    noActiveRun: "Noch kein aktiver Run",
    heroNoRun: "Starte Slay the Spire 2 über Steam. Der Tracker folgt Deck, Relikten und Tränken automatisch.",
    liveEyebrowLive: "Live aus dem laufenden Spiel",
    liveEyebrowLast: "Letzter bekannter Run",
    liveRewardOpen: "Kartenschirm offen",
    liveEventOpen: "Fragzeichen-Raum offen",
    livePotionOpen: "Trankwahl offen",
    liveShopOpen: "Shop offen",
    panelPotion: "Trankwahl",
    panelShop: "Shop",
    offerHintPotion: "Nur für diesen Kampf. Die Karte verschwindet danach.",
    offerPotionOpen: "Trankwahl erkannt. Die drei Kampfkarten werden gelesen.",
    waitingAdvice: "Sobald Karten kommen, bewertet der Tracker sie gegen dein Deck und die aktuellen Guides.",
    currentLine: (name, plan) => `Aktuelle Linie: ${name}. ${plan}`,
    statRelics: "Relikte",
    statAscension: "Aufstieg",
    panelOffer: "Kartenvorschlag",
    panelEvent: "Fragzeichen-Raum",
    panelNeow: "Startwahl bei Neow",
    panelAncient: "Startwahl zum Akt",
    panelRemove: "Karten entfernen",
    offerHintBest: "Die beste Karte ist hervorgehoben.",
    offerHintRemove: "Diese Karten aus deinem aktuellen Deck entfernen.",
    offerHintShop: "Käufe und Kartenentfernen nach deinem aktuellen Gold.",
    offerShopOpen: "Shop erkannt. Angebote, Preise und Kartenentfernen werden gelesen.",
    statGold: "Gold",
    offerWaiting: "Empfehlung erscheint, sobald Karten oder Ereignisoptionen offen sind.",
    offerRewardOpen: "Kartenschirm erkannt. Die Angebote werden gelesen oder können unten eingetragen werden.",
    offerEventOpen: "Fragzeichen-Raum erkannt. Karten und Entscheidungen werden gelesen.",
    offerNoReward: "Noch kein offener Kartenvorschlag.",
    lastChoices: (text) => `Letzte Kartenwahl: ${text}`,
    choicePicked: "genommen",
    panelBeginner: "Einsteigerhilfe",
    manualLabel: "Falls die Karten nicht erkannt werden:",
    panelDeck: "Deck",
    deckCountLabel: (n) => `${n} Karten`,
    floorLabel: (f) => `Ebene ${f}`,
    upgraded: "Verbessert",
    panelRelics: "Relikte",
    guidesEyebrow: "Aktuelle Linien",
    guidesTitle: "Deckguides für jeden Charakter",
    guideStatusLive: "Gerade beim Start aktualisiert.",
    guideStatusCache: "Offline: letzter gespeicherter Stand.",
    guideStatusBundled: "Mitgelieferter Stand.",
    coreLabel: "Kern",
    catalogEyebrow: "Lokales Archiv",
    catalogTitle: "Karten, Relikte, Tränke und Bestiarium",
    catalogIntro: "Alle Karten und Gegner aus deiner Installation. Klicke einen Eintrag an, um ihn ganz zu sehen.",
    catalogSearchPh: "Suche nach Name oder Text",
    filterCards: "Karten",
    filterRelics: "Relikte",
    filterBestiary: "Bestiarium",
    filterAll: "Alle",
    filterBoss: "Bosse",
    filterElite: "Eliten",
    filterNormal: "Normale Gegner",
    filterEventEnemy: "Ereignisgegner",
    panelCombat: "Kampfhilfe",
    combatEyebrow: "Aktueller Kampf",
    liveCombatOpen: "Kampf läuft",
    combatMoves: "Bekannte Aktionen",
    combatMovesHeading: "Attacken:",
    combatCards: "Karten aus deinem Deck",
    pool: {
      ironclad: "Eiserner", silent: "Stille", defect: "Defekte", necrobinder: "Totenbinderin",
      regent: "Regent", colorless: "Farblos", curse: "Fluch", status: "Status", event: "Ereignis", token: "Token", quest: "Auftrag", unknown: "Weitere",
    },
  },
  eng: {
    traenke: "Potions",
    flueche: "Curses",
    schliessen: "Close",
    eintraege: "entries",
    fuer: "for",
    ueber: "via",
    ueberspringen: "Skip",
    guidesLead: "Click a guide to inspect a sample deck with card images.",
    guideHint: "Show sample deck",
    guideLoading: "Loading sample run...",
    guideFallback: "Typical cards for this line",
    guideRunWin: "Victory",
    guideRunLoss: "Defeat",
    guideNoArt: "No official card art available (cut/unused card).",
    guideSampleEyebrow: "Sample deck",
    noDescription: "No description available.",
    catalogLead: (shown, total) => `${shown} of ${total} entries. Click an entry to see art and full text.`,
    offerSkip: "Skipping is a valid option.",
    manualPlaceholder: "e.g. Bash, Strike, Inflame",
    manualButton: "Recommend",
    navLive: "Live run",
    navStats: "Character stats",
    navHistory: "Run history",
    navGuides: "Deck guides",
    navCatalog: "Compendium",
    statsEyebrow: "Local save",
    statsTitle: "Character stats",
    statsLead: "Wins, playtime and records from your local save.",
    statsWins: "Wins",
    statsLosses: "Losses",
    statsWinRate: "Win rate",
    statsPlaytime: "Playtime",
    statsFloors: "Floors",
    statsCardsFound: "Cards discovered",
    statsRelicsFound: "Relics discovered",
    statsAscension: "Highest ascension",
    statsStreak: "Best streak",
    statsCurrentStreak: "Current streak",
    statsFastest: "Fastest win",
    statsRuns: "Runs",
    statsTopCards: "Most picked cards",
    statsHardFights: "Hardest fights",
    statsPicked: (n) => `picked ${n}x`,
    statsFightRecord: (wins, losses) => `${wins} wins, ${losses} losses`,
    statsEmpty: "No local stats save found yet.",
    historyEyebrow: "Finished runs",
    historyTitle: "Run history",
    historyLead: "Click a run to inspect deck and relics.",
    historyAll: "All",
    historyAllChars: "All characters",
    historyWins: "Wins",
    historyLosses: "Losses",
    historyAbandoned: "Abandoned",
    historyWin: "Victory",
    historyLoss: "Defeat",
    historyAbandon: "Abandoned",
    historyEmpty: "No finished runs found yet.",
    historySeed: "Seed",
    historyFloors: (n) => `${n} floors`,
    historyAscension: (n) => `Ascension ${n}`,
    historyKilled: (name) => `Defeated by ${name}`,
    historyMulti: "Multiplayer",
    historyDeck: "Deck",
    historyRelics: "Relics",
    langLabel: "Language",
    alwaysOnTop: "Always on top",
    statusBoot: "Starting and reading local game data...",
    bootEyebrow: "Local setup",
    bootTitle: "Preparing your tracker",
    bootPrivacy: "The tracker is being prepared.",
    bootImages: "Preparing images...",
    bootImagesProgress: (done, total) => `Images ${done} / ${total}`,
    bootReady: "Tracker is ready.",
    liveEyebrowWait: "Waiting for the game",
    noActiveRun: "No active run yet",
    heroNoRun: "Start Slay the Spire 2 via Steam. The tracker follows deck, relics and potions automatically.",
    liveEyebrowLive: "Live from running game",
    liveEyebrowLast: "Last known run",
    liveRewardOpen: "Card reward screen open",
    liveEventOpen: "Event room open",
    livePotionOpen: "Potion choice open",
    liveShopOpen: "Shop open",
    panelPotion: "Potion choice",
    panelShop: "Shop",
    offerHintPotion: "This fight only. The card disappears afterwards.",
    offerPotionOpen: "Potion choice detected. The three combat cards are being read.",
    waitingAdvice: "When card rewards appear, the tracker rates them against your deck and current guides.",
    currentLine: (name, plan) => `Current line: ${name}. ${plan}`,
    statRelics: "Relics",
    statAscension: "Ascension",
    panelOffer: "Card reward",
    panelEvent: "Event room",
    panelNeow: "Neow starting choice",
    panelAncient: "Act starting choice",
    panelRemove: "Remove cards",
    offerHintBest: "The best card is highlighted.",
    offerHintRemove: "Remove these cards from your current deck.",
    offerHintShop: "Buys and card removal based on your current gold.",
    offerShopOpen: "Shop detected. Offers, prices and card removal are being read.",
    statGold: "Gold",
    offerWaiting: "Advice appears once cards or event choices are on screen.",
    offerRewardOpen: "Reward screen detected. Offers are read automatically or can be entered below.",
    offerEventOpen: "Event room detected. Cards and choices are being read.",
    offerNoReward: "No open card reward yet.",
    lastChoices: (text) => `Last card choice: ${text}`,
    choicePicked: "taken",
    panelBeginner: "Beginner tips",
    manualLabel: "If the cards are not detected:",
    panelDeck: "Deck",
    deckCountLabel: (n) => `${n} cards`,
    floorLabel: (f) => `Floor ${f}`,
    upgraded: "Upgraded",
    panelRelics: "Relics",
    guidesEyebrow: "Current lines",
    guidesTitle: "Deck guides for every character",
    guideStatusLive: "Updated on launch.",
    guideStatusCache: "Offline: last cached build list.",
    guideStatusBundled: "Bundled fallback.",
    coreLabel: "Core",
    catalogEyebrow: "Local library",
    catalogTitle: "Cards, relics, potions and bestiary",
    catalogIntro: "All cards and enemies from your install. Click an entry to view it in full.",
    catalogSearchPh: "Search name or text",
    filterCards: "Cards",
    filterRelics: "Relics",
    filterBestiary: "Bestiary",
    filterAll: "All",
    filterBoss: "Bosses",
    filterElite: "Elites",
    filterNormal: "Normal enemies",
    filterEventEnemy: "Event enemies",
    panelCombat: "Combat help",
    combatEyebrow: "Current fight",
    liveCombatOpen: "Combat in progress",
    combatMoves: "Known actions",
    combatMovesHeading: "Attacks:",
    combatCards: "Cards from your deck",
    pool: {
      ironclad: "Ironclad", silent: "Silent", defect: "Defect", necrobinder: "Necrobinder",
      regent: "Regent", colorless: "Colorless", curse: "Curse", status: "Status", event: "Event", token: "Token", quest: "Quest", unknown: "Other",
    },
  },
};

function t(key) {
  return (UI[state.lang] && UI[state.lang][key]) || UI.deu[key] || key;
}

function localizedMessage(msg) {
  if (!msg) return "";
  if (typeof msg === "object") return msg[state.lang] || msg.deu || msg.eng || "";
  return String(msg);
}

function guidesMeta(key) {
  const bucket = state.guides && state.guides.i18n && state.guides.i18n[state.lang];
  if (bucket && bucket[key]) return bucket[key];
  return state.guides ? state.guides[key] : "";
}

function buildText(build, field) {
  if (!build) return "";
  const bucket = build.i18n && build.i18n[state.lang];
  return (bucket && bucket[field]) || build[field] || "";
}

function cardKind(card) {
  const bucket = card && card.i18n && card.i18n[state.lang];
  return (bucket && bucket.kind) || card.kind || "";
}

function applyShellLanguage() {
  document.documentElement.lang = state.lang === "eng" ? "en" : "de";
  const navMap = { live: "navLive", stats: "navStats", history: "navHistory", guides: "navGuides", catalog: "navCatalog" };
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    const key = navMap[btn.dataset.view];
    if (key) btn.textContent = t(key);
  });
  const langLbl = document.querySelector(".lang-switch > span");
  if (langLbl) langLbl.textContent = t("langLabel");
  const topLbl = document.querySelector(".toggle");
  if (topLbl) {
    const input = topLbl.querySelector("input");
    topLbl.textContent = "";
    if (input) topLbl.appendChild(input);
    topLbl.append(` ${t("alwaysOnTop")}`);
  }
  if (!$("boot").classList.contains("hidden")) {
    $("boot").querySelector(".eyebrow").textContent = t("bootEyebrow");
    $("boot").querySelector("h1").textContent = t("bootTitle");
    if (!$("bootMessage").dataset.progress) $("bootMessage").textContent = t("bootPrivacy");
  }
  const livePanel = $("view-live");
  if (livePanel) {
    livePanel.querySelector(".offer-panel .panel-head h2").textContent = t("panelOffer");
    livePanel.querySelector(".offer-panel .panel-head h2").dataset.base = "offer";
    if ($("beginnerToggle")) $("beginnerToggle").textContent = t("panelBeginner");
    if ($("beginnerPopupTitle")) $("beginnerPopupTitle").textContent = t("panelBeginner");
    if ($("beginnerClose")) $("beginnerClose").textContent = t("schliessen");
    livePanel.querySelector(".manual label").textContent = t("manualLabel");
    $("manualOffers").placeholder = t("manualPlaceholder");
    $("manualApply").textContent = t("manualButton");
    const inv = livePanel.querySelector(".inventory");
    inv.querySelector(".panel-head h2").textContent = t("panelDeck");
    inv.querySelectorAll(".side-stack .panel-head h2")[0].textContent = t("panelRelics");
    inv.querySelectorAll(".side-stack .panel-head h2")[1].textContent = t("traenke");
  }
  const guidesView = $("view-guides");
  if (guidesView) {
    guidesView.querySelector(".eyebrow").textContent = t("guidesEyebrow");
    guidesView.querySelector("h1").textContent = t("guidesTitle");
  }
  const statsView = $("view-stats");
  if (statsView) {
    statsView.querySelector(".eyebrow").textContent = t("statsEyebrow");
    statsView.querySelector("h1").textContent = t("statsTitle");
    $("statsLead").textContent = t("statsLead");
    const heads = statsView.querySelectorAll(".panel-head h2");
    if (heads[0]) heads[0].textContent = t("statsTopCards");
    if (heads[1]) heads[1].textContent = t("statsHardFights");
  }
  const historyView = $("view-history");
  if (historyView) {
    historyView.querySelector(".eyebrow").textContent = t("historyEyebrow");
    historyView.querySelector("h1").textContent = t("historyTitle");
    $("historyLead").textContent = t("historyLead");
  }
  $("historyClose").textContent = t("schliessen");
  const catalogView = $("view-catalog");
  if (catalogView) {
    catalogView.querySelector(".eyebrow").textContent = t("catalogEyebrow");
    catalogView.querySelector("h1").textContent = t("catalogTitle");
    catalogView.querySelector(".eyebrow").textContent = t("catalogEyebrow");
    if (!$("catalogLead").dataset.dynamic) $("catalogLead").textContent = t("catalogIntro");
    $("catalogSearch").placeholder = t("catalogSearchPh");
  }
  $("detailClose").textContent = t("schliessen");
  $("guideClose").textContent = t("schliessen");
  const guideEyebrow = $("guideOverlay").querySelector(".eyebrow");
  if (guideEyebrow) guideEyebrow.textContent = t("guideSampleEyebrow");
  if (!state.lastLive) $("statusLine").textContent = t("statusBoot");
}

const $ = (id) => document.getElementById(id);

function showView(name) {
  state.view = name;
  document.querySelectorAll(".nav-btn").forEach((btn) => btn.classList.toggle("active", btn.dataset.view === name));
  ["live", "stats", "history", "guides", "catalog"].forEach((view) => {
    $(`view-${view}`).classList.toggle("hidden", view !== name);
  });
  document.querySelector("main").classList.toggle("catalog-open", name === "catalog");
  document.querySelector("main").scrollTop = 0;
  if (name === "stats") renderStats();
  if (name === "history") renderHistory();
  if (name === "guides") renderGuides();
  if (name === "catalog") {
    setupCatalogFilters();
    renderCatalog();
  }
}

async function imageUrl(kind, slug, variant = "portrait") {
  const key = `${kind}:${slug}:${variant}`;
  if (state.imageCache.has(key)) return state.imageCache.get(key);
  const url = await window.tracker.imageUrl(kind, slug, variant);
  if (url) state.imageCache.set(key, url);
  return url;
}

function poolLabel(pool) {
  const map = t("pool");
  return (typeof map === "object" && map[pool]) || pool || "";
}

function cardTitle(card) {
  const bucket = card && card.i18n && card.i18n[state.lang];
  return (bucket && bucket.title) || card.title || card.id;
}

function cardDescription(card) {
  const bucket = card && card.i18n && card.i18n[state.lang];
  return (bucket && bucket.description) || card.description || t("noDescription");
}

function characterTitle(id) {
  const hit = (state.catalog.characters || []).find((item) => item.id === id);
  if (!hit) return id;
  const bucket = hit.i18n && hit.i18n[state.lang];
  return (bucket && bucket.title) || hit.title || id;
}

function cardById(id) {
  const clean = String(id || "").replace(/^[A-Z]+\./, "");
  return (state.catalog.cards || []).find((card) => card.id === clean) || { id: clean, title: clean, image: clean.toLowerCase(), description: "" };
}

function relicById(id) {
  const clean = String(id || "").replace(/^[A-Z]+\./, "");
  return (state.catalog.relics || []).find((item) => item.id === clean) || { id: clean, title: clean, image: clean.toLowerCase() };
}

function potionById(id) {
  const clean = String(id || "").replace(/^[A-Z]+\./, "");
  return (state.catalog.potions || []).find((item) => item.id === clean) || { id: clean, title: clean, image: clean.toLowerCase() };
}

async function fillTile(el, kind, item, extra = "") {
  const title = cardTitle(item);
  const slug = item.image || item.id.toLowerCase();
  const url = await imageUrl(kind, slug, "portrait");
  const art = url
    ? `<img src="${url}" alt="${title}" />`
    : `<div class="art-fallback">${(title || "?").slice(0, 1)}</div>`;
  el.classList.toggle("monster", kind === "monsters");
  el.classList.toggle("relic", kind === "relics");
  el.classList.toggle("potion", kind === "potions");
  el.innerHTML = `
    ${art}
    <div>
      <strong>${title}</strong>
      <span>${extra || cardKind(item) || ""}</span>
    </div>
  `;
  const img = el.querySelector("img");
  if (img) {
    img.onerror = () => {
      img.replaceWith(Object.assign(document.createElement("div"), {
        className: "art-fallback",
        textContent: (title || "?").slice(0, 1),
      }));
    };
  }
}

async function openDetail(kind, item, variant = "full") {
  const title = cardTitle(item);
  const slug = item.image || item.id.toLowerCase();
  let url = await imageUrl(kind, slug, variant);
  if (!url && variant === "full") url = await imageUrl(kind, slug, "portrait");
  const meta = [cardKind(item), kind === "monsters" ? "" : poolLabel(item.pool), item.rarity, item.cost != null ? `${item.cost}` : ""].filter(Boolean);
  $("detailKind").textContent = meta.join(" · ");
  $("detailTitle").textContent = title;
  $("detailText").textContent = cardDescription(item);
  if (!url && kind === "cards") {
    $("detailText").textContent = `${cardDescription(item)}\n\n${t("guideNoArt")}`;
  }
  $("detailArt").innerHTML = url
    ? `<img src="${url}" alt="${title}" />`
    : `<div class="art-fallback">${(title || "?").slice(0, 1)}</div>`;
  $("detailOverlay").classList.remove("hidden");
}

async function openMoveDetail(monster, move) {
  const title = `${monster.title}: ${move.title}`;
  const slug = monster.image || String(monster.id || "").toLowerCase();
  const url = await imageUrl("monsters", slug, "portrait");
  $("detailKind").textContent = t("combatMoves");
  $("detailTitle").textContent = title;
  $("detailText").textContent = move.description || monster.description || t("noDescription");
  $("detailArt").innerHTML = url
    ? `<img src="${url}" alt="${monster.title}" />`
    : `<div class="art-fallback">${(monster.title || "?").slice(0, 1)}</div>`;
  $("detailOverlay").classList.remove("hidden");
}

function closeDetail() {
  $("detailOverlay").classList.add("hidden");
}

function closeBeginnerPopup() {
  const popup = $("beginnerPopup");
  const toggle = $("beginnerToggle");
  if (popup) popup.classList.add("hidden");
  if (toggle) toggle.setAttribute("aria-expanded", "false");
}

function openBeginnerPopup() {
  const popup = $("beginnerPopup");
  const toggle = $("beginnerToggle");
  if (!popup || !toggle || toggle.classList.contains("hidden")) return;
  popup.classList.remove("hidden");
  toggle.setAttribute("aria-expanded", "true");
}

function scrollToInventory(id) {
  const target = $(id);
  if (!target) return;
  target.scrollIntoView({ behavior: "smooth", block: "start" });
}

function setBeginnerAvailable(available) {
  const toggle = $("beginnerToggle");
  if (!toggle) return;
  toggle.classList.toggle("hidden", !available);
  if (!available) closeBeginnerPopup();
}

async function renderCombat(live) {
  const panel = $("combatPanel");
  if (!panel) return;
  const combat = live && live.combatRecommendation;
  if (!live || !live.combatOpen || !combat) {
    panel.classList.add("hidden");
    return;
  }
  panel.classList.remove("hidden");
  $("combatEyebrow").textContent = t("combatEyebrow");
  $("combatTitle").textContent = combat.title || t("panelCombat");
  $("combatSummary").textContent = combat.summary || "";
  $("combatNames").innerHTML = "";
  $("combatArt").innerHTML = "";
  $("combatArt").classList.toggle("multi", (combat.monsters || []).length > 1);
  for (const monster of combat.monsters || []) {
    const chip = document.createElement("span");
    chip.className = "combat-chip";
    chip.textContent = monster.count > 1 ? `${monster.count}× ${monster.title}` : monster.title;
    $("combatNames").appendChild(chip);
    const figure = document.createElement("div");
    figure.className = "combat-figure";
    const url = await imageUrl("monsters", monster.image || monster.id.toLowerCase(), "portrait");
    figure.innerHTML = url
      ? `<img src="${url}" alt="${monster.title}" /><span>${monster.count > 1 ? `${monster.count}× ${monster.title}` : monster.title}</span>`
      : `<div class="art-fallback">${(monster.title || "?").slice(0, 1)}</div><span>${monster.count > 1 ? `${monster.count}× ${monster.title}` : monster.title}</span>`;
    figure.onclick = () => openDetail("monsters", monster);
    $("combatArt").appendChild(figure);
  }
  $("combatTactics").innerHTML = "";
  (combat.tactics || []).forEach((tip) => {
    const li = document.createElement("li");
    li.textContent = tip;
    $("combatTactics").appendChild(li);
  });
  $("combatMoves").innerHTML = "";
  let moveCount = 0;
  for (const monster of combat.monsters || []) {
    for (const move of monster.moves || []) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "combat-move";
      chip.textContent = `${monster.title}: ${move.title}`;
      chip.onclick = () => openMoveDetail(monster, move);
      $("combatMoves").appendChild(chip);
      moveCount += 1;
    }
  }
  const movesHeading = $("combatMovesHeading");
  const movesRow = $("combatMovesRow");
  if (movesHeading) movesHeading.textContent = t("combatMovesHeading");
  if (movesRow) movesRow.classList.toggle("hidden", moveCount === 0);
  $("combatCards").innerHTML = "";
  for (const card of combat.cards || []) {
    const el = document.createElement("article");
    el.className = "offer best";
    await fillTile(el, "cards", card, (card.reasons && card.reasons[0]) || "");
    el.onclick = () => openDetail("cards", card);
    $("combatCards").appendChild(el);
  }
}

async function renderLive(live) {
  if (!live || !state.catalog) return;
  const rewardSuffix = live.combatOpen ? ` · ${t("liveCombatOpen")}` : live.shopOpen ? ` · ${t("liveShopOpen")}` : live.potionChoiceOpen ? ` · ${t("livePotionOpen")}` : live.eventOpen ? ` · ${t("liveEventOpen")}` : live.rewardOpen ? ` · ${t("liveRewardOpen")}` : "";
  $("statusLine").textContent = live.error || `${live.sourceLabel}${rewardSuffix}`;
  const offerTitle = document.querySelector(".offer-panel .panel-head h2");
  if (offerTitle) offerTitle.textContent = live.choiceKind === "remove" ? t("panelRemove") : live.choiceKind === "shop" || live.shopOpen ? t("panelShop") : live.potionChoiceOpen ? t("panelPotion") : live.eventOpen ? ((live.eventInfo && live.eventInfo.ancient) ? t("panelAncient") : t("panelEvent")) : t("panelOffer");
  const summary = live.summary;
  if (!summary) {
    $("liveEyebrow").textContent = t("liveEyebrowWait");
    $("heroTitle").textContent = t("noActiveRun");
    $("heroText").textContent = t("heroNoRun");
    $("heroStats").innerHTML = "";
    if ($("combatPanel")) $("combatPanel").classList.add("hidden");
    setBeginnerAvailable(false);
    return;
  }
  const character = (state.catalog.characters || []).find((item) => summary.character && summary.character.includes(item.id));
  $("liveEyebrow").textContent = live.gameRunning ? t("liveEyebrowLive") : t("liveEyebrowLast");
  $("heroTitle").textContent = character ? characterTitle(character.id) : summary.character;
  if (live.advice && live.advice.plan && live.advice.plan.active) {
    const active = live.advice.plan.active;
    $("heroText").textContent = t("currentLine")(buildText(active, "name"), buildText(active, "plan"));
  } else {
    $("heroText").textContent = t("waitingAdvice");
  }
  await renderCombat(live);
  $("heroStats").innerHTML = `
    <div class="stat"><span>${t("statAscension")}</span><b>${summary.ascension ?? "-"}</b></div>
    <div class="stat"><span>${t("statGold")}</span><b>${summary.gold ?? "-"}</b></div>
    <button class="stat jump" type="button" data-jump="inventoryDeck"><span>${t("panelDeck")}</span><b>${(summary.deck || []).length}</b></button>
    <button class="stat jump" type="button" data-jump="inventoryRelics"><span>${t("statRelics")}</span><b>${(summary.relics || []).length}</b></button>
    <button class="stat jump" type="button" data-jump="inventoryPotions"><span>${t("traenke")}</span><b>${(summary.potions || []).length}</b></button>
  `;
  $("heroStats").querySelectorAll("[data-jump]").forEach((btn) => {
    btn.onclick = () => scrollToInventory(btn.dataset.jump);
  });

  $("beginnerList").innerHTML = "";
  const tips = [...((live.advice && live.advice.rules) || []), ...((live.advice && live.advice.extra) || [])];
  tips.forEach((tip) => {
    const li = document.createElement("li");
    li.textContent = tip;
    $("beginnerList").appendChild(li);
  });
  setBeginnerAvailable(tips.length > 0);

  $("offerRow").innerHTML = "";
  $("eventChoices").innerHTML = "";
  if (live.removalRecommendation && live.choiceKind === "remove") {
    $("offerSummary").textContent = live.removalRecommendation.summary;
    $("offerHint").textContent = t("offerHintRemove");
    for (const offer of live.removalRecommendation.cards) {
      const el = document.createElement("article");
      el.className = "offer best";
      await fillTile(el, "cards", offer, offer.reasons[0]);
      el.onclick = () => openDetail("cards", offer);
      const badge = document.createElement("span");
      badge.className = "badge skip";
      badge.textContent = offer.verdict;
      el.querySelector("div").appendChild(badge);
      $("offerRow").appendChild(el);
    }
  } else if (live.recommendation) {
    $("offerSummary").textContent = live.recommendation.summary;
    $("offerHint").textContent = live.recommendation.skipAll ? t("offerSkip") : live.potionChoiceOpen ? t("offerHintPotion") : t("offerHintBest");
    for (const offer of live.recommendation.offers) {
      const el = document.createElement("article");
      el.className = `offer${live.recommendation.bestId === offer.offerId ? " best" : ""}`;
      await fillTile(el, "cards", offer, offer.reasons[0]);
      el.onclick = () => openDetail("cards", offer);
      const badge = document.createElement("span");
      badge.className = `badge ${offer.verdictKey || "maybe"}`;
      badge.textContent = offer.verdict;
      el.querySelector("div").appendChild(badge);
      $("offerRow").appendChild(el);
    }
  } else if (live.shopRecommendation) {
    $("offerSummary").textContent = live.shopRecommendation.summary;
    $("offerHint").textContent = t("offerHintShop");
    for (const item of live.shopRecommendation.items) {
      if (item.kind === "card") {
        const el = document.createElement("article");
        el.className = `offer${live.shopRecommendation.bestId === item.offerId || (live.shopRecommendation.combo && live.shopRecommendation.combo.card && live.shopRecommendation.combo.card.offerId === item.offerId) ? " best" : ""}`;
        await fillTile(el, "cards", item, `${item.price ?? "?"} Gold · ${item.reasons[0]}`);
        el.onclick = () => openDetail("cards", item);
        const badge = document.createElement("span");
        badge.className = `badge ${item.verdictKey || "maybe"}`;
        badge.textContent = item.affordable ? item.verdict : t("offerHintShop");
        badge.textContent = item.verdict;
        el.querySelector("div").appendChild(badge);
        $("offerRow").appendChild(el);
      } else {
        const el = document.createElement("article");
        el.className = `event-choice${live.shopRecommendation.bestId === item.offerId ? " best" : ""}`;
        const title = document.createElement("strong");
        title.textContent = `${item.title} · ${item.price ?? "?"} Gold`;
        const text = document.createElement("p");
        text.textContent = item.description || item.reasons[0];
        const badge = document.createElement("span");
        badge.className = `badge ${item.verdictKey || "maybe"}`;
        badge.textContent = item.verdict;
        el.appendChild(title);
        el.appendChild(text);
        el.appendChild(badge);
        $("eventChoices").appendChild(el);
      }
    }
    if (live.removalRecommendation && live.removalRecommendation.cards && live.removalRecommendation.cards.length) {
      for (const offer of live.removalRecommendation.cards) {
        const cardEl = document.createElement("article");
        cardEl.className = "offer best";
        await fillTile(cardEl, "cards", offer, offer.reasons[0]);
        cardEl.onclick = () => openDetail("cards", offer);
        $("offerRow").appendChild(cardEl);
      }
    }
  } else if (live.eventRecommendation) {
    $("offerSummary").textContent = live.eventRecommendation.summary;
    $("offerHint").textContent = live.eventRecommendation.eventTitle || t("panelEvent");
    for (const option of live.eventRecommendation.options) {
      const el = document.createElement("article");
      el.className = `event-choice${live.eventRecommendation.bestId === option.offerId ? " best" : ""}`;
      const title = document.createElement("strong");
      title.textContent = option.title;
      const text = document.createElement("p");
      text.textContent = option.description || option.reasons[0];
      const badge = document.createElement("span");
      badge.className = `badge ${option.verdictKey || "maybe"}`;
      badge.textContent = option.verdict;
      el.appendChild(title);
      el.appendChild(text);
      el.appendChild(badge);
      $("eventChoices").appendChild(el);
    }
    if (live.removalRecommendation) {
      const note = document.createElement("p");
      note.className = "advice";
      note.textContent = live.removalRecommendation.summary;
      $("eventChoices").appendChild(note);
      for (const offer of live.removalRecommendation.cards) {
        const cardEl = document.createElement("article");
        cardEl.className = "offer best";
        await fillTile(cardEl, "cards", offer, offer.reasons[0]);
        cardEl.onclick = () => openDetail("cards", offer);
        $("offerRow").appendChild(cardEl);
      }
    }
  } else {
    $("offerSummary").textContent = live.shopOpen ? t("offerShopOpen") : live.potionChoiceOpen ? t("offerPotionOpen") : live.eventOpen ? t("offerEventOpen") : live.rewardOpen ? t("offerRewardOpen") : t("offerNoReward");
    $("offerHint").textContent = t("offerWaiting");
    if (!live.gameRunning && summary.lastChoices && summary.lastChoices.length) {
      const line = summary.lastChoices
        .map((choice) => `${cardTitle(cardById(choice.id))}${choice.picked ? ` (${t("choicePicked")})` : ""}`)
        .join(" · ");
      $("offerSummary").textContent = t("lastChoices")(line);
    }
  }

  $("deckCount").textContent = t("deckCountLabel")((summary.deck || []).length);
  $("deckGrid").innerHTML = "";
  for (const entry of summary.deck || []) {
    const card = cardById(entry.id);
    const el = document.createElement("article");
    el.className = "tile";
    await fillTile(el, "cards", card, entry.floor_added_to_deck ? t("floorLabel")(entry.floor_added_to_deck) : cardKind(card));
    el.onclick = () => openDetail("cards", card);
    $("deckGrid").appendChild(el);
  }

  $("relicGrid").innerHTML = "";
  for (const entry of summary.relics || []) {
    const relic = relicById(entry.id);
    const el = document.createElement("article");
    el.className = "icon-tile";
    await fillTile(el, "relics", relic, "");
    el.title = cardTitle(relic);
    el.onclick = () => openDetail("relics", relic);
    $("relicGrid").appendChild(el);
  }

  $("potionGrid").innerHTML = "";
  for (const entry of summary.potions || []) {
    const potion = potionById(entry.id);
    const el = document.createElement("article");
    el.className = "icon-tile";
    await fillTile(el, "potions", potion, "");
    el.title = cardTitle(potion);
    el.onclick = () => openDetail("potions", potion);
    $("potionGrid").appendChild(el);
  }
}

function closeGuide() {
  closeDetail();
  $("guideOverlay").classList.add("hidden");
}

async function renderGuideDeck(entries, label) {
  $("guideDeckGrid").innerHTML = "";
  $("guideRunMeta").textContent = label || "";
  for (const entry of entries) {
    const id = typeof entry === "string" ? entry : entry.id;
    const card = cardById(id);
    const el = document.createElement("article");
    el.className = "tile";
    const extra = entry.upgraded ? t("upgraded") : cardKind(card);
    await fillTile(el, "cards", card, extra);
    el.onclick = (event) => {
      event.stopPropagation();
      openDetail("cards", card, "full");
    };
    $("guideDeckGrid").appendChild(el);
  }
}

async function openGuide(build) {
  closeDetail();
  $("guideTitle").textContent = buildText(build, "name");
  $("guideMeta").textContent = `${build.tier} · ${buildText(build, "winRate")}`;
  $("guidePlan").textContent = buildText(build, "plan");
  $("guideOverlay").classList.remove("hidden");
  $("guideRunMeta").textContent = t("guideLoading");
  $("guideDeckGrid").innerHTML = "";

  const hashes = build.exampleRuns || [];
  if (hashes.length && window.tracker.fetchGuideRun) {
    for (const hash of hashes) {
      try {
        const run = await window.tracker.fetchGuideRun(hash);
        const label = `${run.win ? t("guideRunWin") : t("guideRunLoss")} · A${run.ascension ?? "?"} · ${t("deckCountLabel")(run.deck.length)}`;
        await renderGuideDeck(run.deck, `${label} · Spire Codex ${hash}`);
        return;
      } catch {
        // try next hash
      }
    }
  }

  const fallback = (build.cards || [...(build.core || []), ...(build.support || [])]).map((id) => ({ id }));
  await renderGuideDeck(fallback, t("guideFallback"));
}

function renderGuides() {
  const status = state.guideStatus && state.guideStatus.status === "live"
    ? t("guideStatusLive")
    : state.guideStatus && state.guideStatus.status === "cache"
      ? t("guideStatusCache")
      : t("guideStatusBundled");
  $("guideDisclaimer").textContent = `${guidesMeta("versionLabel")}. ${status} ${guidesMeta("disclaimer")} ${t("guidesLead")}`;
  $("guideChars").innerHTML = "";
  Object.entries(state.guides.characters).forEach(([id, info]) => {
    const btn = document.createElement("button");
    btn.className = `chip${state.guideChar === id ? " active" : ""}`;
    btn.textContent = characterTitle(id);
    btn.onclick = () => { state.guideChar = id; renderGuides(); };
    $("guideChars").appendChild(btn);
  });
  const info = state.guides.characters[state.guideChar];
  $("guideList").innerHTML = "";
  info.builds.forEach((build) => {
    const card = document.createElement("article");
    card.className = "guide-card";
    const cores = (build.core || []).map((id) => cardTitle(cardById(id))).join(" · ");
    card.innerHTML = `
      <h3>${buildText(build, "name")}</h3>
      <div class="guide-meta">${build.tier} · ${buildText(build, "winRate")}</div>
      <p>${buildText(build, "plan")}</p>
      <div class="pill-row"></div>
      <p class="hint">${t("guideHint")}</p>
    `;
    const pills = card.querySelector(".pill-row");
    (build.core || []).forEach((id) => {
      const pill = document.createElement("span");
      pill.className = "pill clickable";
      pill.textContent = cardTitle(cardById(id));
      pill.onclick = (event) => {
        event.stopPropagation();
        openDetail("cards", cardById(id), "full");
      };
      pills.appendChild(pill);
    });
    card.onclick = () => openGuide(build);
    $("guideList").appendChild(card);
    const muted = document.createElement("p");
    muted.className = "muted";
    muted.textContent = `${t("coreLabel")}: ${cores}`;
    card.appendChild(muted);
  });
}

let catalogRenderId = 0;
async function renderCatalog() {
  const renderId = ++catalogRenderId;
  const kind = state.catalogKind;
  const pool = state.catalogPool;
  const query = $("catalogSearch").value.trim().toLowerCase();
  const items = (state.catalog[kind] || []).filter((item) => {
    if (kind === "cards" && item.mock) return false;
    if (kind === "cards" && pool !== "all" && item.pool !== pool) return false;
    if (kind === "monsters" && pool !== "all" && item.pool !== pool) return false;
    if (!query) return true;
    return `${cardTitle(item)} ${cardDescription(item)} ${item.title} ${item.description}`.toLowerCase().includes(query);
  });
  const total = (state.catalog[kind] || []).filter((item) => !(kind === "cards" && item.mock)).length;
  $("catalogLead").dataset.dynamic = "1";
  $("catalogLead").textContent = UI[state.lang].catalogLead(items.length, total);
  $("catalogGrid").innerHTML = "";
  $("catalogGrid").scrollTop = 0;
  for (const item of items) {
    if (renderId !== catalogRenderId) return;
    const el = document.createElement("article");
    el.className = "tile";
    await fillTile(el, kind, item, cardKind(item) || poolLabel(item.pool) || cardDescription(item).slice(0, 48));
    if (renderId !== catalogRenderId) return;
    el.onclick = () => openDetail(kind, item);
    $("catalogGrid").appendChild(el);
  }
}

function setupCatalogFilters() {
  $("catalogFilters").innerHTML = "";
  [["cards", t("filterCards")], ["relics", t("filterRelics")], ["potions", t("traenke")], ["monsters", t("filterBestiary")]].forEach(([id, label]) => {
    const btn = document.createElement("button");
    btn.className = `chip${state.catalogKind === id ? " active" : ""}`;
    btn.textContent = label;
    btn.onclick = () => { state.catalogKind = id; state.catalogPool = "all"; setupCatalogFilters(); renderCatalog(); };
    $("catalogFilters").appendChild(btn);
  });
  if (state.catalogKind === "cards") {
    [["all", t("filterAll")], ["ironclad", poolLabel("ironclad")], ["silent", poolLabel("silent")], ["defect", poolLabel("defect")], ["necrobinder", poolLabel("necrobinder")], ["regent", poolLabel("regent")], ["colorless", poolLabel("colorless")], ["curse", t("flueche")], ["status", poolLabel("status")]].forEach(([id, label]) => {
      const btn = document.createElement("button");
      btn.className = `chip${state.catalogPool === id ? " active" : ""}`;
      btn.textContent = label;
      btn.onclick = () => { state.catalogPool = id; setupCatalogFilters(); renderCatalog(); };
      $("catalogFilters").appendChild(btn);
    });
  }
  if (state.catalogKind === "monsters") {
    [["all", t("filterAll")], ["boss", t("filterBoss")], ["elite", t("filterElite")], ["normal", t("filterNormal")], ["event", t("filterEventEnemy")]].forEach(([id, label]) => {
      const btn = document.createElement("button");
      btn.className = `chip${state.catalogPool === id ? " active" : ""}`;
      btn.textContent = label;
      btn.onclick = () => { state.catalogPool = id; setupCatalogFilters(); renderCatalog(); };
      $("catalogFilters").appendChild(btn);
    });
  }
}

function formatDuration(seconds) {
  const total = Math.max(0, Math.round(Number(seconds) || 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (hours) return `${hours}h ${String(minutes).padStart(2, "0")}m`;
  return `${minutes}m`;
}

function formatDate(unix) {
  if (!unix) return "";
  return new Date(unix * 1000).toLocaleString(state.lang === "eng" ? "en-GB" : "de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function encounterTitle(id) {
  const hit = (state.catalog.encounters || []).find((item) => item.id === id);
  if (!hit) return id;
  const bucket = hit.i18n && hit.i18n[state.lang];
  return (bucket && bucket.title) || hit.title || id;
}

function resultLabel(run) {
  if (run.abandoned) return t("historyAbandon");
  return run.win ? t("historyWin") : t("historyLoss");
}

function resultClass(run) {
  if (run.abandoned) return "abandon";
  return run.win ? "win" : "loss";
}

async function renderStats() {
  if (!window.tracker.characterStats) return;
  state.statsData = await window.tracker.characterStats();
  const data = state.statsData;
  $("statsOverview").innerHTML = "";
  $("statsChars").innerHTML = "";
  $("statsCards").innerHTML = "";
  $("statsEncounters").innerHTML = "";
  if (!data || !data.ok || !data.overview) {
    $("statsLead").textContent = t("statsEmpty");
    return;
  }
  $("statsLead").textContent = t("statsLead");
  const overview = [
    [t("statsWins"), data.overview.wins],
    [t("statsLosses"), data.overview.losses],
    [t("statsWinRate"), `${data.overview.winRate}%`],
    [t("statsPlaytime"), formatDuration(data.overview.playtime)],
    [t("statsFloors"), data.overview.floors],
    [t("statsCardsFound"), data.overview.cards],
    [t("statsRelicsFound"), data.overview.relics],
    [t("statsRuns"), data.overview.played],
  ];
  overview.forEach(([label, value]) => {
    const el = document.createElement("div");
    el.className = "stat";
    el.innerHTML = `<span>${label}</span><b>${value}</b>`;
    $("statsOverview").appendChild(el);
  });
  data.characters.forEach((character) => {
    const card = document.createElement("article");
    card.className = "stat-card";
    const badges = (character.badges || []).slice(0, 6).map((badge) => {
      const title = (badge.i18n && badge.i18n[state.lang]) || badge.id;
      return `<span class="mini-badge ${badge.rarity}">${title} · ${badge.count}</span>`;
    }).join("");
    card.innerHTML = `
      <h3>${characterTitle(character.id)}</h3>
      <p>${character.wins} ${t("statsWins")} · ${character.losses} ${t("statsLosses")} · ${character.winRate}%</p>
      <div class="win-bar"><span style="width:${character.winRate}%"></span></div>
      <p>${t("statsAscension")}: ${character.maxAscension}</p>
      <p>${t("statsStreak")}: ${character.bestStreak} · ${t("statsCurrentStreak")}: ${character.currentStreak}</p>
      <p>${t("statsPlaytime")}: ${formatDuration(character.playtime)}</p>
      <p>${t("statsFastest")}: ${character.fastestWin ? formatDuration(character.fastestWin) : "-"}</p>
      <div class="badge-row">${badges}</div>
    `;
    $("statsChars").appendChild(card);
  });
  data.cards.forEach((card) => {
    const item = cardById(card.id);
    const row = document.createElement("div");
    row.className = "stats-line";
    row.innerHTML = `<strong>${cardTitle(item)}</strong><span>${t("statsPicked")(card.picked)}</span>`;
    row.onclick = () => openDetail("cards", item);
    $("statsCards").appendChild(row);
  });
  data.encounters.forEach((encounter) => {
    const row = document.createElement("div");
    row.className = "stats-line";
    row.innerHTML = `<strong>${encounterTitle(encounter.id)}</strong><span>${t("statsFightRecord")(encounter.wins, encounter.losses)}</span>`;
    row.style.cursor = "default";
    $("statsEncounters").appendChild(row);
  });
}

function closeHistory() {
  $("historyOverlay").classList.add("hidden");
}

async function openHistoryRun(run) {
  $("historyDetailEyebrow").textContent = resultLabel(run);
  $("historyDetailTitle").textContent = (run.players || []).map((player) => characterTitle(player.character)).join(" + ") || t("historyTitle");
  $("historyDetailMeta").innerHTML = "";
  [
    formatDate(run.startTime),
    t("historyAscension")(run.ascension),
    `${t("historySeed")}: ${run.seed || "-"}`,
    formatDuration(run.runTime),
    t("historyFloors")(run.floors),
    run.multiplayer ? t("historyMulti") : "",
  ].filter(Boolean).forEach((text) => {
    const chip = document.createElement("span");
    chip.className = "mini-badge";
    chip.textContent = text;
    $("historyDetailMeta").appendChild(chip);
  });
  $("historyDetailText").textContent = run.killedByEncounter
    ? t("historyKilled")(encounterTitle(run.killedByEncounter))
    : (run.win ? t("historyWin") : resultLabel(run));
  $("historyDetailBody").innerHTML = "";
  for (const player of run.players || []) {
    const block = document.createElement("section");
    block.className = "history-player";
    const title = document.createElement("h3");
    title.textContent = `${characterTitle(player.character)} · ${t("historyDeck")}`;
    block.appendChild(title);
    const relics = document.createElement("div");
    relics.className = "history-relics";
    (player.relics || []).forEach((id) => {
      const relic = relicById(id);
      const chip = document.createElement("span");
      chip.textContent = cardTitle(relic);
      chip.onclick = () => openDetail("relics", relic);
      relics.appendChild(chip);
    });
    block.appendChild(relics);
    const grid = document.createElement("div");
    grid.className = "card-grid";
    for (const entry of player.deck || []) {
      const card = cardById(entry.id);
      const el = document.createElement("article");
      el.className = "tile";
      await fillTile(el, "cards", card, entry.upgraded ? t("upgraded") : cardKind(card));
      el.onclick = () => openDetail("cards", card);
      grid.appendChild(el);
    }
    block.appendChild(grid);
    $("historyDetailBody").appendChild(block);
  }
  $("historyOverlay").classList.remove("hidden");
}

async function renderHistory() {
  if (!window.tracker.runHistory) return;
  state.historyData = await window.tracker.runHistory();
  const runs = (state.historyData && state.historyData.runs) || [];
  $("historyFilters").innerHTML = "";
  const filters = [
    ["all", t("historyAll")],
    ["win", t("historyWins")],
    ["loss", t("historyLosses")],
    ["abandon", t("historyAbandoned")],
  ];
  const characters = [...new Set(runs.flatMap((run) => (run.players || []).map((player) => player.character)).filter(Boolean))];
  filters.forEach(([id, label]) => {
    const btn = document.createElement("button");
    btn.className = `chip${state.historyFilter === id ? " active" : ""}`;
    btn.textContent = label;
    btn.onclick = () => { state.historyFilter = id; renderHistory(); };
    $("historyFilters").appendChild(btn);
  });
  [["all", t("historyAllChars")], ...characters.map((id) => [id, characterTitle(id)])].forEach(([id, label]) => {
    const btn = document.createElement("button");
    btn.className = `chip${state.historyChar === id ? " active" : ""}`;
    btn.textContent = label;
    btn.onclick = () => { state.historyChar = id; renderHistory(); };
    $("historyFilters").appendChild(btn);
  });
  const visible = runs.filter((run) => {
    if (state.historyFilter === "win" && (!run.win || run.abandoned)) return false;
    if (state.historyFilter === "loss" && (run.win || run.abandoned)) return false;
    if (state.historyFilter === "abandon" && !run.abandoned) return false;
    if (state.historyChar !== "all" && !(run.players || []).some((player) => player.character === state.historyChar)) return false;
    return true;
  });
  $("historyLead").textContent = visible.length ? t("historyLead") : t("historyEmpty");
  $("historyList").innerHTML = "";
  visible.forEach((run) => {
    const row = document.createElement("article");
    row.className = "history-row";
    const names = (run.players || []).map((player) => characterTitle(player.character)).join(" + ");
    const detail = [
      formatDate(run.startTime),
      t("historyAscension")(run.ascension),
      formatDuration(run.runTime),
      t("historyFloors")(run.floors),
      run.seed ? `${t("historySeed")} ${run.seed}` : "",
      run.killedByEncounter ? t("historyKilled")(encounterTitle(run.killedByEncounter)) : "",
    ].filter(Boolean).join(" · ");
    row.innerHTML = `
      <div class="result-pill ${resultClass(run)}">${resultLabel(run)}</div>
      <div>
        <h3>${names || t("historyTitle")}</h3>
        <p>${detail}</p>
      </div>
      <span>${run.multiplayer ? t("historyMulti") : ""}</span>
    `;
    row.onclick = () => openHistoryRun(run);
    $("historyList").appendChild(row);
  });
}

window.tracker.onProgress((payload) => {
  if (payload.phase === "error") {
    $("bootMessage").textContent = payload.message;
    return;
  }
  $("bootMessage").textContent = t("bootPrivacy");
  if (payload.phase === "ready") {
    $("boot").classList.add("hidden");
    $("view-live").classList.remove("hidden");
  }
});

if (window.tracker.onGuides) {
  window.tracker.onGuides((payload) => {
    if (!payload || !payload.guides) return;
    state.guides = payload.guides;
    state.guideStatus = payload.guideStatus || state.guideStatus;
    if (state.view === "guides") renderGuides();
  });
}

if (window.tracker.onArt) {
  window.tracker.onArt((payload) => {
    state.remoteArtReport = (payload && payload.remoteArtReport) || state.remoteArtReport;
    if (payload && payload.monsters && state.catalog) state.catalog.monsters = payload.monsters;
    state.imageCache.clear();
    if (state.view === "catalog") renderCatalog();
    if (state.view === "live") renderLive(state.lastLive || null);
  });
}

window.tracker.onLive((payload) => {
  state.lastLive = payload;
  renderLive(payload);
});

document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.onclick = () => showView(btn.dataset.view);
});
$("alwaysOnTop").onchange = (event) => window.tracker.setAlwaysOnTop(event.target.checked);
$("catalogSearch").oninput = () => renderCatalog();
$("detailClose").onclick = closeDetail;
$("guideClose").onclick = closeGuide;
$("historyClose").onclick = closeHistory;
$("beginnerToggle").onclick = (event) => {
  event.stopPropagation();
  if ($("beginnerPopup").classList.contains("hidden")) openBeginnerPopup();
  else closeBeginnerPopup();
};
$("beginnerClose").onclick = (event) => {
  event.stopPropagation();
  closeBeginnerPopup();
};
$("beginnerPopup").onclick = (event) => event.stopPropagation();
document.addEventListener("click", (event) => {
  if ($("beginnerPopup").classList.contains("hidden")) return;
  if ($("beginnerPopup").contains(event.target) || $("beginnerToggle").contains(event.target)) return;
  closeBeginnerPopup();
});
$("detailOverlay").onclick = (event) => { if (event.target.id === "detailOverlay") closeDetail(); };
$("guideOverlay").onclick = (event) => { if (event.target.id === "guideOverlay") closeGuide(); };
$("historyOverlay").onclick = (event) => { if (event.target.id === "historyOverlay") closeHistory(); };
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  if (!$("beginnerPopup").classList.contains("hidden")) {
    closeBeginnerPopup();
    return;
  }
  if (!$("detailOverlay").classList.contains("hidden")) {
    closeDetail();
    return;
  }
  if (!$("historyOverlay").classList.contains("hidden")) {
    closeHistory();
    return;
  }
  closeGuide();
});
$("languageSelect").value = state.lang;
$("languageSelect").onchange = async (event) => {
  state.lang = event.target.value;
  localStorage.setItem(LANG_KEY, state.lang);
  applyShellLanguage();
  if (window.tracker.setLanguage) await window.tracker.setLanguage(state.lang);
  if (state.view === "guides") renderGuides();
  if (state.view === "catalog") {
    setupCatalogFilters();
    renderCatalog();
  }
  if (state.view === "stats") renderStats();
  if (state.view === "history") renderHistory();
  if (state.view === "live") renderLive(state.lastLive || null);
};
$("manualApply").onclick = () => {
  const raw = $("manualOffers").value;
  const names = raw.split(/[,;]/).map((item) => item.trim().toLowerCase()).filter(Boolean);
  const ids = names.map((name) => {
    const hit = state.catalog.cards.find((card) => {
      const eng = card.i18n && card.i18n.eng && card.i18n.eng.title;
      return card.title.toLowerCase() === name
        || (eng && eng.toLowerCase() === name)
        || card.id.toLowerCase() === name.replace(/\s+/g, "_");
    });
    return hit ? hit.id : name.toUpperCase().replace(/\s+/g, "_");
  });
  window.tracker.setManualOffers(ids);
};

(async function init() {
  const ready = await window.tracker.ready();
  if (!ready.ok) return;
  state.catalog = ready.catalog;
  state.guides = ready.guides;
  state.guideStatus = ready.guideStatus;
  state.remoteArtReport = ready.remoteArtReport || null;
  applyShellLanguage();
  if (window.tracker.setLanguage) await window.tracker.setLanguage(state.lang);
  $("boot").classList.add("hidden");
  $("view-live").classList.remove("hidden");
})();
