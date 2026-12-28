const fs = require("fs");
const path = require("path");
const { trackerDataRoot } = require("./paths.cjs");

function remoteDir(kind) {
  return path.join(trackerDataRoot(), "images-remote", kind);
}

const RELIC_ALIASES = {
  yummy_cookie: ["yummy_cookie", "yummy_cookie_ironclad", "yummy_cookie_silent", "yummy_cookie_defect", "yummy_cookie_necro", "yummy_cookie_regent"],
};

const MONSTER_FALLBACKS = {
  the_arm: ["kaiser_crab"],
  the_bell: ["kaiser_crab"],
  crusher: ["crusher", "kaiser_crab"],
  big_dummy: ["battleworn_dummy"],
  cocoon: ["bowlbug"],
  byrdonis_nest: ["byrdonis"],
  hatchling: ["tough_egg"],
  fake_merchant_monster: ["fake_merchant"],
  mysterious_knight: ["flail_knight"],
  the_adversary_mk_one: ["the_adversary_placeholder"],
  the_adversary_mk_two: ["the_adversary_placeholder"],
  the_adversary_mk_three: ["the_adversary_placeholder"],
  rocket: ["rocket"],
};

function localImageExists(imageDir, kind, slug) {
  const aliases = {
    mad_science: ["mad_science", "mad_science_attack", "mad_science_skill", "mad_science_power"],
    ...RELIC_ALIASES,
  };
  const candidates = aliases[slug] || [slug];
  for (const name of candidates) {
    const base = path.join(imageDir, kind, name);
    if (fs.existsSync(`${base}.webp`) || fs.existsSync(`${base}.png`)) return true;
  }
  return false;
}

function remoteFile(kind, slug, variant = "portrait") {
  const suffix = variant === "full" ? "_full" : "";
  const webp = path.join(remoteDir(kind), `${slug}${suffix}.webp`);
  if (fs.existsSync(webp)) return webp;
  const png = path.join(remoteDir(kind), `${slug}${suffix}.png`);
  if (fs.existsSync(png)) return png;
  return null;
}

function imageExtension(buf, url) {
  if (buf[0] === 0x89 && buf[1] === 0x50) return ".png";
  if (buf.slice(0, 4).toString("ascii") === "RIFF") return ".webp";
  if (/\.png(?:$|\?)/i.test(url)) return ".png";
  return ".webp";
}

async function downloadToFile(url, dest) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": "STS2-Decktracker/1.0", Accept: "image/*" },
    });
    if (!response.ok) return false;
    const buf = Buffer.from(await response.arrayBuffer());
    if (buf.length < 200) return false;
    const png = buf[0] === 0x89 && buf[1] === 0x50;
    const webp = buf.slice(0, 4).toString("ascii") === "RIFF";
    if (!png && !webp) return false;
    const ext = imageExtension(buf, url);
    const finalDest = dest.replace(/\.(webp|png)$/i, ext);
    fs.mkdirSync(path.dirname(finalDest), { recursive: true });
    fs.writeFileSync(finalDest, buf);
    return finalDest;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

async function ensureRemoteCardImages(card, { force = false } = {}) {
  const slug = (card.image || card.id || "").toLowerCase();
  const results = { slug, portrait: false, full: false };
  const dir = remoteDir("cards");
  fs.mkdirSync(dir, { recursive: true });
  const portraitDest = path.join(dir, `${slug}.webp`);
  const fullDest = path.join(dir, `${slug}_full.webp`);

  if (force || !fs.existsSync(portraitDest)) {
    const urls = [
      card.codexPortrait && `https://spire-codex.com${card.codexPortrait}`,
      `https://spire-codex.com/static/images/cards/${slug}.webp`,
    ].filter(Boolean);
    for (const url of urls) {
      if (await downloadToFile(url, portraitDest)) {
        results.portrait = true;
        break;
      }
    }
  } else {
    results.portrait = true;
  }

  if (force || !fs.existsSync(fullDest)) {
    const urls = [
      card.codexFull,
      `https://cdn.spire-codex.com/cards-full/stable/${slug}.webp`,
    ].filter(Boolean);
    for (const url of urls) {
      if (await downloadToFile(url, fullDest)) {
        results.full = true;
        break;
      }
    }
  } else {
    results.full = true;
  }

  return results;
}

async function syncMissingCardArt(catalog, imageDir, onProgress) {
  const targets = catalog.cards.filter((card) => {
    if (card.mock) return false;
    const slug = card.image || card.id.toLowerCase();
    return !localImageExists(imageDir, "cards", slug);
  });
  const report = { attempted: targets.length, portrait: 0, full: 0, stillMissing: [] };
  let done = 0;
  for (const card of targets) {
    const result = await ensureRemoteCardImages(card);
    if (result.portrait) report.portrait += 1;
    if (result.full) report.full += 1;
    if (!result.portrait && !result.full) report.stillMissing.push(card.id);
    done += 1;
    if (onProgress && (done % 3 === 0 || done === targets.length)) {
      onProgress({ done, total: targets.length, id: card.id });
    }
    await new Promise((resolve) => setTimeout(resolve, 120));
  }
  const manifest = path.join(trackerDataRoot(), "remote-art-report.json");
  fs.writeFileSync(manifest, JSON.stringify({ ...report, at: new Date().toISOString() }, null, 2));
  return report;
}

function localImageFile(imageDir, kind, slug) {
  const aliases = {
    mad_science: ["mad_science", "mad_science_attack", "mad_science_skill", "mad_science_power"],
    ...RELIC_ALIASES,
  };
  const candidates = aliases[slug] || [slug];
  for (const name of candidates) {
    const base = path.join(imageDir, kind, name);
    if (fs.existsSync(`${base}.webp`)) return `${base}.webp`;
    if (fs.existsSync(`${base}.png`)) return `${base}.png`;
  }
  return null;
}

function resolveImageFile(imageDir, kind, slug, variant = "portrait") {
  if (kind === "monsters") {
    const remote = remoteFile(kind, slug, "portrait");
    if (remote) return remote;
  }
  const local = localImageFile(imageDir, kind, slug);
  if (local) return local;
  if (variant === "full") {
    const full = remoteFile(kind, slug, "full");
    if (full) return full;
  }
  return remoteFile(kind, slug, "portrait");
}

function applyMonsterImages(catalog) {
  for (const monster of catalog.monsters || []) {
    const slug = String(monster.id || "").toLowerCase();
    if (remoteFile("monsters", slug)) monster.image = slug;
  }
  if (catalog.byId && catalog.byId.monsters) {
    for (const monster of catalog.monsters || []) {
      catalog.byId.monsters[monster.id] = monster;
    }
  }
  return catalog;
}

async function fetchCodexMonsters() {
  const response = await fetch("https://spire-codex.com/api/monsters?lang=eng", {
    headers: { Accept: "application/json", "User-Agent": "STS2-Decktracker/1.0" },
  });
  if (!response.ok) throw new Error(`Codex Monster ${response.status}`);
  const data = await response.json();
  return Array.isArray(data) ? data : [];
}

function wikiFileUrl(title) {
  const name = String(title || "").replace(/\s+/g, "_");
  return `https://slaythespire.wiki.gg/wiki/Special:FilePath/StS2_${encodeURIComponent(name).replace(/%5F/g, "_")}.png`;
}

async function syncMonsterArt(catalog, onProgress) {
  const dir = remoteDir("monsters");
  fs.mkdirSync(dir, { recursive: true });
  let codex = [];
  try {
    codex = await fetchCodexMonsters();
  } catch {
    codex = [];
  }
  const byId = Object.fromEntries(codex.map((item) => [item.id, item]));
  const report = { attempted: 0, saved: 0, stillMissing: [] };
  const monsters = catalog.monsters || [];
  for (const monster of monsters) {
    const slug = String(monster.id || "").toLowerCase();
    const dest = path.join(dir, `${slug}.webp`);
    if (remoteFile("monsters", slug)) {
      report.saved += 1;
      continue;
    }
    report.attempted += 1;
    const hit = byId[monster.id];
    const urls = [];
    if (hit && hit.image_url) urls.push(hit.image_url.startsWith("http") ? hit.image_url : `https://spire-codex.com${hit.image_url}`);
    if (hit && hit.beta_image_url) urls.push(hit.beta_image_url.startsWith("http") ? hit.beta_image_url : `https://spire-codex.com${hit.beta_image_url}`);
    urls.push(`https://spire-codex.com/static/images/monsters/${slug}.webp`);
    for (const fallback of MONSTER_FALLBACKS[slug] || []) {
      urls.push(`https://spire-codex.com/static/images/monsters/${fallback}.webp`);
      urls.push(`https://spire-codex.com/static/images/monsters/${fallback}.png`);
    }
    if (monster.image) urls.push(`https://spire-codex.com/static/images/monsters/${monster.image}.webp`);
    const engTitle = monster.i18n && monster.i18n.eng && monster.i18n.eng.title;
    if (engTitle) urls.push(wikiFileUrl(engTitle));
    let saved = false;
    for (const url of urls) {
      if (await downloadToFile(url, dest)) {
        saved = true;
        break;
      }
    }
    if (saved) report.saved += 1;
    else report.stillMissing.push(monster.id);
    if (onProgress) onProgress({ done: report.saved, total: monsters.length, id: monster.id });
    await new Promise((resolve) => setTimeout(resolve, 40));
  }
  applyMonsterImages(catalog);
  return report;
}

module.exports = {
  ensureRemoteCardImages,
  syncMissingCardArt,
  syncMonsterArt,
  applyMonsterImages,
  resolveImageFile,
  remoteFile,
  localImageExists,
};