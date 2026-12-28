function stripTags(value) {
  return String(value).replace(/\[\/?[^\]]+\]/g, "");
}

function splitOutsideParens(text, sep = "|") {
  const parts = [];
  let current = "";
  let depth = 0;
  for (const ch of String(text)) {
    if (ch === "(") depth += 1;
    if (ch === ")") depth = Math.max(0, depth - 1);
    if (ch === sep && depth === 0) {
      parts.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  parts.push(current);
  return parts;
}

function payloadAfterKey(text) {
  let depth = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === "(") depth += 1;
    else if (ch === ")") depth = Math.max(0, depth - 1);
    else if (ch === ":" && depth === 0) return text.slice(i + 1);
  }
  return "";
}

function choosePayload(text) {
  const start = text.indexOf(":choose(");
  if (start === -1) return payloadAfterKey(text);
  let depth = 0;
  for (let i = start + ":choose".length; i < text.length; i += 1) {
    if (text[i] === "(") depth += 1;
    if (text[i] === ")") {
      depth -= 1;
      if (depth === 0) {
        const colon = text.indexOf(":", i);
        return colon >= 0 ? text.slice(colon + 1) : "";
      }
    }
  }
  return "";
}

function tokenRoot(inner) {
  const cleaned = stripTags(inner).trim();
  const head = cleaned.split(":")[0];
  return head.replace(/[^A-Za-z0-9_]/g, "") || null;
}

function resolveToken(inner, ctx = {}) {
  const lang = ctx.lang === "eng" ? "eng" : "deu";
  const energyWord = lang === "eng" ? "Energy" : "Energie";
  const starWord = lang === "eng" ? "Star" : "Stern";
  const starsWord = lang === "eng" ? "Stars" : "Sterne";
  const vars = ctx.vars || null;

  const raw = stripTags(inner).replace(/\s+/g, " ");
  const text = raw.trim();
  if (!text) return raw.length ? "" : "X";

  const root = tokenRoot(inner);
  if (vars && root && /diff|inverseDiff/i.test(text) && vars[root] != null) {
    return String(vars[root]);
  }
  if (vars && root && vars[root] != null && /^[A-Za-z][A-Za-z0-9_]*$/.test(text.split(":")[0])) {
    return String(vars[root]);
  }

  if (text.startsWith("IfUpgraded:show:")) {
    const parts = splitOutsideParens(raw.slice(raw.indexOf("IfUpgraded:show:") + "IfUpgraded:show:".length));
    return parts.length > 1 ? parts[1] : "";
  }

  const pluralIdx = raw.indexOf(":plural:");
  if (pluralIdx !== -1) {
    const parts = splitOutsideParens(raw.slice(pluralIdx + ":plural:".length));
    return parts.length > 1 ? parts[1] : (parts[0] || "");
  }

  if (text.startsWith("InCombat:")) {
    const parts = splitOutsideParens(raw.slice(raw.indexOf("InCombat:") + "InCombat:".length));
    return parts.length > 1 ? parts[parts.length - 1] : "";
  }

  if (/energyPrefix\s*:\s*energyIcons/i.test(text) || /energyIcons\s*\(/i.test(text)) return energyWord;
  if (/starIcons\s*\(/i.test(text)) return starsWord;
  if (/singleStarIcon/i.test(text)) return starWord;
  if (/diff\s*\(\s*\)|inverseDiff\s*\(\s*\)/i.test(text)) return "X";

  if (text.includes(":choose(") || raw.includes("|")) {
    const payload = text.includes(":choose(") ? choosePayload(raw) : payloadAfterKey(raw);
    const parts = splitOutsideParens(payload);
    if (text.includes(":choose(")) {
      const unique = [];
      for (const part of parts.map((item) => item.trim()).filter(Boolean)) {
        if (!unique.includes(part)) unique.push(part);
      }
      return unique.join(" / ");
    }
    if (parts.length > 1 && !parts[parts.length - 1].trim()) return "";
    return parts[0] || "";
  }

  if (/^[A-Za-z][A-Za-z0-9_]*$/.test(text)) return "X";
  if (!text.includes(":")) return text;
  return "";
}

function expandResourceTags(value, lang) {
  const energyWord = lang === "eng" ? "Energy" : "Energie";
  const starWord = (count) => {
    if (lang === "eng") return Number(count) === 1 ? "Star" : "Stars";
    return Number(count) === 1 ? "Stern" : "Sterne";
  };
  return String(value).replace(/\[(energy|star):(\d+)\]/gi, (full, kind, amount, offset, source) => {
    const before = source.slice(0, offset);
    const cost = before.match(/(\d)\s*$/);
    const resource = kind.toLowerCase();
    if (cost) {
      const word = resource === "energy" ? energyWord : starWord(cost[1]);
      return /\s$/.test(before) ? word : ` ${word}`;
    }
    const word = resource === "energy" ? energyWord : starWord(amount);
    const prefix = before && !/\s$/.test(before) ? " " : "";
    return `${prefix}${amount} ${word}`;
  });
}

function stripMarkup(value, ctx = {}) {
  if (!value) return "";
  let text = stripTags(expandResourceTags(value, ctx.lang === "eng" ? "eng" : "deu"));
  for (let i = 0; i < 24 && text.includes("{"); i += 1) {
    const next = text.replace(/\{([^{}]*)\}/g, (_, inner) => resolveToken(inner, ctx));
    if (next === text) break;
    text = next;
  }
  const energyWord = ctx.lang === "eng" ? "Energy" : "Energie";
  return text
    .replace(/0Energie/g, `0 ${energyWord}`)
    .replace(/0Energy/g, "0 Energy")
    .replace(/\s+/g, " ")
    .trim();
}

function localizedText(entry, lang, field = "description") {
  if (!entry) return "";
  const key = lang === "eng" ? "eng" : "deu";
  const bucket = entry.i18n && entry.i18n[key];
  if (bucket && bucket[field]) {
    const plain = String(bucket[field]);
    if (!plain.includes("{")) return plain.replace(/\[\/?[^\]]+\]/g, "").trim();
    return stripMarkup(bucket.rawDescription || plain, { lang, vars: entry.vars });
  }
  if (field === "title" && entry.title) return entry.title;
  if (field === "description" && entry.description) return entry.description;
  return "";
}

function localizedTitle(entry, lang) {
  return localizedText(entry, lang, "title") || entry.title || entry.id || "";
}

function localizedDescription(entry, lang) {
  return localizedText(entry, lang, "description") || entry.description || "";
}

function normalizeId(raw) {
  if (!raw) return "";
  return String(raw).replace(/^[A-Z]+\./, "").toUpperCase();
}

function slugId(raw) {
  return normalizeId(raw).toLowerCase();
}

function inferCardKind(description, lang = "deu") {
  const text = stripMarkup(description).toLowerCase();
  if (lang === "eng") {
    if (text.includes("curse") || text.includes("unplayable")) return "Curse/Status";
    if (
      text.includes("at the start")
      || text.includes("at the end of your turn")
      || (text.includes("gain") && text.includes("every"))
    ) {
      return "Power";
    }
    if (text.includes("damage")) return "Attack";
    if (text.includes("block")) return "Skill";
    return "Card";
  }
  if (text.includes("fluch") || text.includes("unspielbar")) return "Fluch/Status";
  if (text.includes("zu beginn") || text.includes("am ende deines zuges") || text.includes("erhalte jede")) return "Macht";
  if (text.includes("schaden")) return "Angriff";
  if (text.includes("block")) return "Fertigkeit";
  return "Karte";
}

module.exports = {
  stripMarkup,
  localizedTitle,
  localizedDescription,
  normalizeId,
  slugId,
  inferCardKind,
};
