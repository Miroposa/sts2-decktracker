const { execFile } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

function psQuote(value) {
  return String(value).replace(/'/g, "''");
}

function runPowerShell(script) {
  return new Promise((resolve, reject) => {
    execFile(
      "powershell.exe",
      ["-NoProfile", "-STA", "-ExecutionPolicy", "Bypass", "-Command", `[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false; $OutputEncoding = [Console]::OutputEncoding; ${script}`],
      { windowsHide: true, timeout: 20000, maxBuffer: 10 * 1024 * 1024 },
      (error, stdout, stderr) => {
        if (error) {
          reject(new Error(stderr || error.message));
          return;
        }
        resolve(stdout);
      }
    );
  });
}

async function captureGameWindow(dest) {
  const script = `
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class Win {
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
  [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr hWnd, IntPtr hdcBlt, int nFlags);
  public struct RECT { public int Left; public int Top; public int Right; public int Bottom; }
}
"@
Add-Type -AssemblyName System.Drawing
$proc = Get-Process | Where-Object { $_.MainWindowTitle -and ($_.ProcessName -match 'SlayTheSpire2|Slay the Spire 2') } | Select-Object -First 1
if (-not $proc) { throw 'Kein STS2-Fenster gefunden' }
$hwnd = $proc.MainWindowHandle
$rect = New-Object Win+RECT
[Win]::GetWindowRect($hwnd, [ref]$rect) | Out-Null
$w = [Math]::Max(1, $rect.Right - $rect.Left)
$h = [Math]::Max(1, $rect.Bottom - $rect.Top)
$bmp = New-Object System.Drawing.Bitmap $w, $h
$gfx = [System.Drawing.Graphics]::FromImage($bmp)
$hdc = $gfx.GetHdc()
[Win]::PrintWindow($hwnd, $hdc, 2) | Out-Null
$gfx.ReleaseHdc($hdc)
$bmp.Save('${psQuote(dest)}', [System.Drawing.Imaging.ImageFormat]::Png)
$gfx.Dispose(); $bmp.Dispose()
Write-Output 'ok'
`;
  await runPowerShell(script);
  return dest;
}

function ocrSafePath(imagePath) {
  const resolved = path.resolve(imagePath);
  const tempRoot = path.resolve(os.tmpdir());
  if (resolved.toLowerCase().startsWith(tempRoot.toLowerCase())) return resolved;
  const copy = path.join(tempRoot, `sts2-ocr-${Date.now()}-${path.basename(resolved)}`);
  fs.copyFileSync(resolved, copy);
  return copy;
}

async function cropOfferBand(imagePath, dest, wide = false) {
  const script = `
Add-Type -AssemblyName System.Drawing
$src = [System.Drawing.Bitmap]::FromFile('${psQuote(imagePath)}')
$w = $src.Width
$h = $src.Height
$x = [int]($w * ${wide ? "0.08" : "0.18"})
$y = [int]($h * ${wide ? "0.18" : "0.34"})
$cw = [Math]::Max(1, [int]($w * ${wide ? "0.84" : "0.64"}))
$ch = [Math]::Max(1, [int]($h * ${wide ? "0.52" : "0.40"}))
if ($x + $cw -gt $w) { $cw = $w - $x }
if ($y + $ch -gt $h) { $ch = $h - $y }
$rect = New-Object System.Drawing.Rectangle $x, $y, $cw, $ch
$crop = $src.Clone($rect, $src.PixelFormat)
$scaled = New-Object System.Drawing.Bitmap ($crop.Width * 2), ($crop.Height * 2)
$gfx = [System.Drawing.Graphics]::FromImage($scaled)
$gfx.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$gfx.DrawImage($crop, 0, 0, $scaled.Width, $scaled.Height)
$scaled.Save('${psQuote(dest)}', [System.Drawing.Imaging.ImageFormat]::Png)
$gfx.Dispose(); $scaled.Dispose(); $crop.Dispose(); $src.Dispose()
Write-Output 'ok'
`;
  await runPowerShell(script);
  return dest;
}

async function cropAncientName(imagePath, dest) {
  const script = `
Add-Type -AssemblyName System.Drawing
$src = [System.Drawing.Bitmap]::FromFile('${psQuote(imagePath)}')
$w = $src.Width
$h = $src.Height
$x = 0
$y = [int]($h * 0.82)
$cw = [Math]::Max(1, [int]($w * 0.42))
$ch = [Math]::Max(1, [int]($h * 0.18))
if ($y + $ch -gt $h) { $ch = $h - $y }
$rect = New-Object System.Drawing.Rectangle $x, $y, $cw, $ch
$crop = $src.Clone($rect, $src.PixelFormat)
$scaled = New-Object System.Drawing.Bitmap ($crop.Width * 3), ($crop.Height * 3)
$gfx = [System.Drawing.Graphics]::FromImage($scaled)
$gfx.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$gfx.DrawImage($crop, 0, 0, $scaled.Width, $scaled.Height)
$scaled.Save('${psQuote(dest)}', [System.Drawing.Imaging.ImageFormat]::Png)
$gfx.Dispose(); $scaled.Dispose(); $crop.Dispose(); $src.Dispose()
Write-Output 'ok'
`;
  await runPowerShell(script);
  return dest;
}

async function cropPromptBand(imagePath, dest) {
  const script = `
Add-Type -AssemblyName System.Drawing
$src = [System.Drawing.Bitmap]::FromFile('${psQuote(imagePath)}')
$w = $src.Width
$h = $src.Height
$x = [int]($w * 0.22)
$y = [int]($h * 0.88)
$cw = [Math]::Max(1, [int]($w * 0.56))
$ch = [Math]::Max(1, [int]($h * 0.11))
if ($x + $cw -gt $w) { $cw = $w - $x }
if ($y + $ch -gt $h) { $ch = $h - $y }
$rect = New-Object System.Drawing.Rectangle $x, $y, $cw, $ch
$crop = $src.Clone($rect, $src.PixelFormat)
$scaled = New-Object System.Drawing.Bitmap ($crop.Width * 3), ($crop.Height * 3)
$gfx = [System.Drawing.Graphics]::FromImage($scaled)
$gfx.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$gfx.DrawImage($crop, 0, 0, $scaled.Width, $scaled.Height)
$scaled.Save('${psQuote(dest)}', [System.Drawing.Imaging.ImageFormat]::Png)
$gfx.Dispose(); $scaled.Dispose(); $crop.Dispose(); $src.Dispose()
Write-Output 'ok'
`;
  await runPowerShell(script);
  return dest;
}

async function ocrImage(imagePath) {
  const safePath = ocrSafePath(imagePath);
  const script = `
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime]
$null = [Windows.Media.Ocr.OcrEngine,Windows.Foundation,ContentType=WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder,Windows.Graphics,ContentType=WindowsRuntime]
function Await($WinRtTask, $ResultType) {
  $asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1' })[0]
  $netTask = $asTask.MakeGenericMethod($ResultType).Invoke($null, @($WinRtTask))
  $netTask.Wait(-1) | Out-Null
  $netTask.Result
}
$file = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync('${psQuote(safePath)}')) ([Windows.Storage.StorageFile])
$stream = Await ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
$decoder = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
$bitmap = Await ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
if (-not $engine) { $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage((New-Object Windows.Globalization.Language 'de-DE')) }
$result = Await ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
$result.Text
`;
  return runPowerShell(script);
}

function foldText(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "");
}

function cardTitles(card) {
  return [
    card.title,
    card.i18n && card.i18n.deu && card.i18n.deu.title,
    card.i18n && card.i18n.eng && card.i18n.eng.title,
  ].filter(Boolean);
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeOcrText(ocrText) {
  return String(ocrText || "").replace(/\s+/g, " ").trim();
}

function fuzzyTitleIndex(ocrText, title) {
  const hay = foldText(ocrText);
  const needle = foldText(title);
  if (needle.length < 10) return -1;
  const exact = hay.indexOf(needle);
  if (exact >= 0) return exact;
  for (let drop = 1; drop <= 3; drop += 1) {
    const suffix = needle.slice(drop);
    if (suffix.length < 8) continue;
    const index = hay.indexOf(suffix);
    if (index >= 0) return index;
  }
  return -1;
}

function titleIndex(ocrText, title) {
  const hay = normalizeOcrText(ocrText);
  const pattern = new RegExp(`(^|[^0-9A-Za-zÄÖÜäöüß])(${escapeRegExp(title)})(?=$|[^0-9A-Za-zÄÖÜäöüß])`, "i");
  const match = pattern.exec(hay);
  if (match) return match.index + match[1].length;

  const foldedTitle = foldText(title);
  if (foldedTitle.length < 4) return -1;
  const words = hay.split(/[^0-9A-Za-zÄÖÜäöüß]+/);
  let cursor = 0;
  for (const word of words) {
    if (!word) continue;
    const index = hay.indexOf(word, cursor);
    if (index >= 0) cursor = index + word.length;
    if (foldText(word) === foldedTitle) return index >= 0 ? index : 0;
  }
  return fuzzyTitleIndex(ocrText, title);
}

function matchTitles(ocrText, catalog, limit = 3) {
  const hits = [];
  for (const card of catalog.cards || []) {
    let bestIndex = -1;
    let bestTitle = "";
    for (const title of cardTitles(card)) {
      if (title.length < 4) continue;
      const index = titleIndex(ocrText, title);
      if (index >= 0 && (bestIndex < 0 || index < bestIndex)) {
        bestIndex = index;
        bestTitle = title;
      } else if (index === bestIndex && title.length > bestTitle.length) {
        bestTitle = title;
      }
    }
    if (bestIndex >= 0) hits.push({ card, index: bestIndex, length: bestTitle.length, title: bestTitle });
  }
  hits.sort((a, b) => a.index - b.index || b.length - a.length);
  const unique = [];
  const seen = new Set();
  for (const hit of hits) {
    if (seen.has(hit.card.id)) continue;
    const contained = hits.some((other) => other.card.id !== hit.card.id && other.length > hit.length && titleIndex(other.title, hit.title) >= 0);
    if (contained) continue;
    const overlaps = unique.some((kept) => Math.abs(kept.index - hit.index) < 2 && kept.length >= hit.length);
    if (overlaps) continue;
    seen.add(hit.card.id);
    unique.push(hit);
  }
  return unique.slice(0, limit).map((hit) => hit.card);
}

function optionTitles(option) {
  return [
    option.title,
    option.i18n && option.i18n.deu && option.i18n.deu.title,
    option.i18n && option.i18n.eng && option.i18n.eng.title,
  ].filter(Boolean);
}

function eventTitles(event) {
  return [
    event.title,
    event.i18n && event.i18n.deu && event.i18n.deu.title,
    event.i18n && event.i18n.eng && event.i18n.eng.title,
  ].filter(Boolean);
}

function ancientNames(event) {
  return [
    event.title,
    event.epithet,
    event.i18n && event.i18n.deu && event.i18n.deu.title,
    event.i18n && event.i18n.deu && event.i18n.deu.epithet,
    event.i18n && event.i18n.eng && event.i18n.eng.title,
    event.i18n && event.i18n.eng && event.i18n.eng.epithet,
  ].filter((title) => title && title.length >= 4);
}

function ancientNameHit(ocrText, title) {
  if (titleIndex(ocrText, title) >= 0) return true;
  const foldedTitle = foldText(title);
  const hay = foldText(ocrText);
  if (foldedTitle.length >= 8 && (hay.includes(foldedTitle.slice(0, 8)) || hay.includes(foldedTitle.slice(-8)))) return true;
  const words = String(title || "").split(/\s+/).filter((word) => foldText(word).length >= 7);
  return words.some((word) => hay.includes(foldText(word).slice(0, 6)));
}

function matchAncientScreen(ocrText, catalog) {
  const ancients = (catalog.events || []).filter((event) => event.ancient);
  const event = ancients.find((item) => ancientNames(item).some((title) => ancientNameHit(ocrText, title))) || null;
  const options = [];
  for (const relic of catalog.relics || []) {
    const titles = [
      relic.title,
      relic.i18n && relic.i18n.deu && relic.i18n.deu.title,
      relic.i18n && relic.i18n.eng && relic.i18n.eng.title,
    ].filter((title) => title && title.length >= 4);
    if (!titles.some((title) => titleIndex(ocrText, title) >= 0)) continue;
    options.push({
      id: `${(event && event.id) || "ANCIENT"}:${relic.id}`,
      eventId: (event && event.id) || "ANCIENT",
      page: "INITIAL",
      optionId: relic.id,
      title: relic.title,
      description: relic.description || "",
      i18n: relic.i18n,
    });
  }
  if (!event && options.length < 2) return null;
  return {
    event: event || {
      id: "ANCIENT",
      title: "Ancient",
      ancient: true,
      i18n: { deu: { title: "Uralte" }, eng: { title: "Ancient" } },
    },
    options,
  };
}

function matchEventScreen(ocrText, catalog) {
  const ancient = matchAncientScreen(ocrText, catalog);
  if (ancient && ancient.options.length >= 2) {
    return {
      event: ancient.event,
      options: ancient.options,
      mustPick: false,
      prompt: "",
      deckAction: detectDeckAction(ocrText),
    };
  }
  const events = catalog.events || [];
  let titled = null;
  for (const event of events) {
    if (eventTitles(event).some((title) => title.length >= 4 && titleIndex(ocrText, title) >= 0)) {
      titled = event;
      break;
    }
  }

  const hits = [];
  for (const event of events) {
    for (const option of event.options || []) {
      const titles = optionTitles(option).filter((title) => title.length >= 4);
      const matched = titles.find((title) => titleIndex(ocrText, title) >= 0);
      if (matched) hits.push({ event, option, title: matched });
    }
  }

  const pageScores = new Map();
  for (const hit of hits) {
    const key = `${hit.event.id}:${hit.option.page}`;
    pageScores.set(key, (pageScores.get(key) || 0) + 1);
  }
  let bestPage = null;
  let bestScore = 0;
  for (const [key, score] of pageScores.entries()) {
    if (score > bestScore) {
      bestScore = score;
      bestPage = key;
    }
  }

  const pageHits = bestPage
    ? hits.filter((hit) => `${hit.event.id}:${hit.option.page}` === bestPage)
    : [];
  const uniqueOptions = [];
  const seen = new Set();
  for (const hit of pageHits) {
    if (seen.has(hit.option.id)) continue;
    seen.add(hit.option.id);
    uniqueOptions.push(hit.option);
  }

  const event = titled || (pageHits[0] && pageHits[0].event) || null;
  const deckAction = detectDeckAction(ocrText);
  const promptHit = !deckAction && /wähle eine karte|choose a card|wähle .{0,24}karten|choose .{0,24}cards/i.test(normalizeOcrText(ocrText));
  return {
    event,
    options: uniqueOptions,
    mustPick: promptHit,
    prompt: promptHit ? normalizeOcrText(ocrText).match(/wähle eine karte\.?|choose a card\.?/i)?.[0] || "" : "",
    deckAction,
  };
}

function parseChoiceCount(ocrText) {
  const hay = normalizeOcrText(ocrText);
  const match = hay.match(/wähle\s+(\d+)\s+karten/i)
    || hay.match(/choose\s+(\d+)\s+cards/i)
    || hay.match(/entferne\s+(\d+)/i)
    || hay.match(/remove\s+(\d+)/i);
  return match ? Number(match[1]) : 1;
}

function detectDeckAction(ocrText) {
  const hay = normalizeOcrText(ocrText).toLowerCase();
  if (/entfernst|entfernen|to remove|cards? to remove/.test(hay) || (/wähle .{0,24}karten/.test(hay) && /entfern/.test(hay))) {
    return { mode: "remove", count: parseChoiceCount(ocrText) };
  }
  if (/die du transformierst|cards? to transform/.test(hay)) {
    return { mode: "transform", count: parseChoiceCount(ocrText) };
  }
  if (/die du verbesserst|cards? to upgrade/.test(hay)) {
    return { mode: "upgrade", count: parseChoiceCount(ocrText) };
  }
  if (/die du erschöpfst|cards? to exhaust/.test(hay)) {
    return { mode: "exhaust", count: parseChoiceCount(ocrText) };
  }
  return null;
}

function foldLoose(value) {
  return foldText(String(value || "").replace(/[0-9]+/g, "").replace(/x/gi, ""));
}

function parseShopPrice(text) {
  const marked = String(text || "").match(/@\s*[iIl]?\s*(\d{2,3})/);
  if (marked) return Number(marked[1]);
  const nums = [...String(text || "").matchAll(/(?:^|[^\d])(\d{2,3})(?!\d)/g)]
    .map((match) => Number(match[1]))
    .filter((value) => value >= 20 && value <= 400);
  return nums.length ? nums[nums.length - 1] : null;
}

function parseShopPrices(text) {
  const marked = [...String(text || "").matchAll(/@\s*[iIl]?\s*(\d{2,3})/g)].map((match) => Number(match[1]));
  if (marked.length) return marked;
  return [...String(text || "").matchAll(/(?:^|[^\d])(\d{2,3})(?!\d)/g)]
    .map((match) => Number(match[1]))
    .filter((value) => value >= 20 && value <= 400);
}

function matchShopCard(ocrText, catalog) {
  const titled = matchTitles(ocrText, catalog, 5).filter((card) =>
    cardTitles(card).some((title) => title.length >= 6 && titleIndex(ocrText, title) >= 0)
  );
  if (titled.length) {
    titled.sort((a, b) => Math.max(...cardTitles(b).map((title) => title.length)) - Math.max(...cardTitles(a).map((title) => title.length)));
    return titled[0];
  }
  const hay = foldLoose(ocrText);
  let best = null;
  let bestLen = 0;
  for (const card of catalog.cards || []) {
    const descriptions = [
      card.description,
      card.i18n && card.i18n.deu && card.i18n.deu.description,
      card.i18n && card.i18n.eng && card.i18n.eng.description,
    ].filter(Boolean);
    for (const description of descriptions) {
      const needle = foldLoose(description).slice(0, 22);
      if (needle.length >= 14 && hay.includes(needle) && needle.length > bestLen) {
        best = card;
        bestLen = needle.length;
      }
    }
  }
  return best;
}

async function cropShopRegions(imagePath) {
  const stamp = Date.now();
  const slots = [
    ["card", 0.17, 0.18, 0.13, 0.32],
    ["card", 0.30, 0.18, 0.13, 0.32],
    ["card", 0.43, 0.18, 0.13, 0.32],
    ["card", 0.56, 0.18, 0.13, 0.32],
    ["card", 0.69, 0.18, 0.13, 0.32],
    ["card", 0.19, 0.50, 0.14, 0.32],
    ["card", 0.33, 0.50, 0.14, 0.32],
    ["price", 0.17, 0.47, 0.13, 0.08],
    ["price", 0.30, 0.47, 0.13, 0.08],
    ["price", 0.43, 0.47, 0.13, 0.08],
    ["price", 0.55, 0.46, 0.15, 0.10],
    ["price", 0.68, 0.48, 0.15, 0.10],
    ["price", 0.19, 0.79, 0.14, 0.10],
    ["price", 0.33, 0.79, 0.14, 0.10],
    ["relics", 0.46, 0.52, 0.34, 0.18],
    ["potions", 0.47, 0.68, 0.30, 0.18],
    ["remove", 0.70, 0.62, 0.22, 0.28],
    ["prompt", 0.22, 0.88, 0.56, 0.11],
  ];
  const outputs = slots.map((slot, index) => ({
    kind: slot[0],
    path: path.join(os.tmpdir(), `sts2-shop-${stamp}-${index}.png`),
    x: slot[1],
    y: slot[2],
    w: slot[3],
    h: slot[4],
  }));
  const script = `
Add-Type -AssemblyName System.Drawing
$src = [System.Drawing.Bitmap]::FromFile('${psQuote(imagePath)}')
${outputs.map((item) => `
$rect = New-Object System.Drawing.Rectangle ([int]($src.Width * ${item.x})), ([int]($src.Height * ${item.y})), ([Math]::Max(1, [int]($src.Width * ${item.w}))), ([Math]::Max(1, [int]($src.Height * ${item.h})))
if ($rect.X + $rect.Width -gt $src.Width) { $rect.Width = $src.Width - $rect.X }
if ($rect.Y + $rect.Height -gt $src.Height) { $rect.Height = $src.Height - $rect.Y }
$crop = $src.Clone($rect, $src.PixelFormat)
$scaled = New-Object System.Drawing.Bitmap ($crop.Width * 3), ($crop.Height * 3)
$gfx = [System.Drawing.Graphics]::FromImage($scaled)
$gfx.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$gfx.DrawImage($crop, 0, 0, $scaled.Width, $scaled.Height)
$scaled.Save('${psQuote(item.path)}', [System.Drawing.Imaging.ImageFormat]::Png)
$gfx.Dispose(); $scaled.Dispose(); $crop.Dispose()
`).join("\n")}
$src.Dispose()
Write-Output 'ok'
`;
  await runPowerShell(script);
  return outputs;
}

async function readShopFromImage(imagePath, catalog) {
  const safePath = ocrSafePath(imagePath);
  const regions = await cropShopRegions(safePath);
  const cards = [];
  const cardPrices = [];
  const relicPrices = [];
  let relicText = "";
  let potionText = "";
  let removeText = "";
  let promptText = "";
  try {
    for (const region of regions) {
      const text = await ocrImage(region.path);
      if (region.kind === "card") {
        const card = matchShopCard(text, catalog);
        cards.push(card ? { ...card, price: parseShopPrice(text), shopText: text } : null);
      } else if (region.kind === "price") {
        cardPrices.push(parseShopPrice(text));
      } else if (region.kind === "relics") {
        relicText = text;
        relicPrices.push(...parseShopPrices(text));
      } else if (region.kind === "potions") potionText = text;
      else if (region.kind === "remove") removeText = text;
      else if (region.kind === "prompt") promptText = text;
    }
  } finally {
    for (const region of regions) {
      try { fs.unlinkSync(region.path); } catch { /* ignore */ }
    }
  }
  const unique = [];
  const seen = new Set();
  cards.forEach((card, index) => {
    if (!card || seen.has(card.id)) return;
    seen.add(card.id);
    unique.push({ ...card, price: card.price || cardPrices[index] || null });
  });
  return {
    cards: unique,
    relics: relicPrices.map((price, index) => ({ kind: "relic", price, index })),
    potions: parseShopPrices(potionText).map((price, index) => ({ kind: "potion", price, index })),
    removePrice: parseShopPrice(removeText),
    deckAction: detectDeckAction(`${promptText}\n${removeText}`),
    text: [unique.map((card) => card.shopText).join("\n"), relicText, potionText, removeText, promptText].join("\n"),
  };
}

async function readShopFromScreen(catalog) {
  const dest = path.join(os.tmpdir(), `sts2-shop-${Date.now()}.png`);
  await captureGameWindow(dest);
  try {
    return await readShopFromImage(dest, catalog);
  } finally {
    try { fs.unlinkSync(dest); } catch { /* ignore */ }
  }
}

async function cropCardColumns(imagePath) {
  const stamp = Date.now();
  const outputs = [0, 1, 2].map((index) => path.join(os.tmpdir(), `sts2-offer-card-${stamp}-${index}.png`));
  const script = `
Add-Type -AssemblyName System.Drawing
$src = [System.Drawing.Bitmap]::FromFile('${psQuote(imagePath)}')
$w = $src.Width
$h = $src.Height
$top = [int]($h * 0.34)
$height = [Math]::Max(1, [int]($h * 0.40))
if ($top + $height -gt $h) { $height = $h - $top }
$starts = @(0.22, 0.40, 0.58)
$width = [Math]::Max(1, [int]($w * 0.20))
$outs = @('${psQuote(outputs[0])}', '${psQuote(outputs[1])}', '${psQuote(outputs[2])}')
for ($i = 0; $i -lt 3; $i++) {
  $x = [int]($w * $starts[$i])
  if ($x + $width -gt $w) { $x = [Math]::Max(0, $w - $width) }
  $rect = New-Object System.Drawing.Rectangle $x, $top, $width, $height
  $crop = $src.Clone($rect, $src.PixelFormat)
  $scaled = New-Object System.Drawing.Bitmap ($crop.Width * 2), ($crop.Height * 2)
  $gfx = [System.Drawing.Graphics]::FromImage($scaled)
  $gfx.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $gfx.DrawImage($crop, 0, 0, $scaled.Width, $scaled.Height)
  $scaled.Save($outs[$i], [System.Drawing.Imaging.ImageFormat]::Png)
  $gfx.Dispose(); $scaled.Dispose(); $crop.Dispose()
}
$src.Dispose()
Write-Output 'ok'
`;
  await runPowerShell(script);
  return outputs;
}

async function readOffersFromImage(imagePath, catalog, options = {}) {
  const maxCards = options.maxCards || 3;
  const wide = Boolean(options.wide) || maxCards > 3;
  const safePath = ocrSafePath(imagePath);
  const cropPath = path.join(os.tmpdir(), `sts2-offer-crop-${Date.now()}.png`);
  let text = "";
  try {
    await cropOfferBand(safePath, cropPath, wide);
    text = await ocrImage(cropPath);
  } catch {
    text = "";
  }
  let cards = matchTitles(text, catalog, maxCards);
  const columnTexts = [];
  if (maxCards <= 3) {
    try {
      const columns = await cropCardColumns(safePath);
      const columnCards = [];
      for (const column of columns) {
        const columnText = await ocrImage(column);
        columnTexts.push(columnText);
        const hits = matchTitles(columnText, catalog);
        if (hits[0]) columnCards.push(hits[0]);
        try { fs.unlinkSync(column); } catch { /* ignore */ }
      }
      if (columnCards.length === 3 && new Set(columnCards.map((card) => card.id)).size === 3) {
        cards = columnCards;
        text = columnTexts.join("\n");
      }
    } catch {
      // Column OCR is a refinement; the combined crop remains the fallback.
    }
  }
  if (!options.skipFullScreen && (cards.length < maxCards || options.fullScreen)) {
    const fullText = await ocrImage(imagePath);
    text = `${text}\n${fullText}`;
    const merged = matchTitles(text, catalog, maxCards);
    if (merged.length > cards.length) cards = merged;
  }
  if (options.fullScreen || wide) {
    const promptPath = path.join(os.tmpdir(), `sts2-prompt-${Date.now()}.png`);
    const ancientPath = path.join(os.tmpdir(), `sts2-ancient-${Date.now()}.png`);
    try {
      await cropPromptBand(safePath, promptPath);
      const promptText = await ocrImage(promptPath);
      text = `${text}\n${promptText}`;
    } catch {
      // The bottom prompt is optional; card and event matching still continue.
    } finally {
      try { fs.unlinkSync(promptPath); } catch { /* ignore */ }
    }
    try {
      await cropAncientName(safePath, ancientPath);
      const ancientText = await ocrImage(ancientPath);
      text = `${text}\n${ancientText}`;
    } catch {
      // The ancient name plate is optional; relic titles still identify the choice.
    } finally {
      try { fs.unlinkSync(ancientPath); } catch { /* ignore */ }
    }
  }
  const eventScreen = options.fullScreen || wide ? matchEventScreen(text, catalog) : { event: null, options: [], mustPick: false, prompt: "", deckAction: null };
  try { fs.unlinkSync(cropPath); } catch { /* ignore */ }
  return { text, cards, ...eventScreen };
}

async function readEventFromImage(imagePath, catalog) {
  return readOffersFromImage(imagePath, catalog, { maxCards: 10, wide: true, fullScreen: true });
}

async function readEventFromScreen(catalog) {
  const dest = path.join(os.tmpdir(), `sts2-event-${Date.now()}.png`);
  await captureGameWindow(dest);
  try {
    return await readEventFromImage(dest, catalog);
  } finally {
    try { fs.unlinkSync(dest); } catch { /* ignore */ }
  }
}

async function cropHudBand(imagePath, dest) {
  const script = `
Add-Type -AssemblyName System.Drawing
$src = [System.Drawing.Bitmap]::FromFile('${psQuote(imagePath)}')
$w = $src.Width
$h = $src.Height
$x = 0
$y = 0
$cw = [Math]::Max(1, [int]($w * 0.28))
$ch = [Math]::Max(1, [int]($h * 0.09))
$rect = New-Object System.Drawing.Rectangle $x, $y, $cw, $ch
$crop = $src.Clone($rect, $src.PixelFormat)
$scaled = New-Object System.Drawing.Bitmap ($crop.Width * 3), ($crop.Height * 3)
$gfx = [System.Drawing.Graphics]::FromImage($scaled)
$gfx.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$gfx.DrawImage($crop, 0, 0, $scaled.Width, $scaled.Height)
$scaled.Save('${psQuote(dest)}', [System.Drawing.Imaging.ImageFormat]::Png)
$gfx.Dispose(); $scaled.Dispose(); $crop.Dispose(); $src.Dispose()
Write-Output 'ok'
`;
  await runPowerShell(script);
  return dest;
}

function parseHud(text) {
  const hp = String(text || "").match(/(\d+)\s*\/\s*(\d+)/);
  const gold = String(text || "").match(/(?:^|[^\d\/])(\d{1,4})(?:\s|$)/);
  return {
    hp: hp ? Number(hp[1]) : null,
    maxHp: hp ? Number(hp[2]) : null,
    gold: gold ? Number(gold[1]) : null,
    text: String(text || ""),
  };
}

async function readHudFromScreen() {
  const dest = path.join(os.tmpdir(), `sts2-hud-${Date.now()}.png`);
  const cropPath = path.join(os.tmpdir(), `sts2-hud-crop-${Date.now()}.png`);
  await captureGameWindow(dest);
  try {
    await cropHudBand(ocrSafePath(dest), cropPath);
    return parseHud(await ocrImage(cropPath));
  } finally {
    try { fs.unlinkSync(dest); } catch { /* ignore */ }
    try { fs.unlinkSync(cropPath); } catch { /* ignore */ }
  }
}

async function readOffersFromScreen(catalog, options = {}) {
  const dest = path.join(os.tmpdir(), `sts2-offer-${Date.now()}.png`);
  await captureGameWindow(dest);
  try {
    return await readOffersFromImage(dest, catalog, options);
  } finally {
    try { fs.unlinkSync(dest); } catch { /* ignore */ }
  }
}

module.exports = {
  readOffersFromScreen,
  readOffersFromImage,
  readEventFromScreen,
  readEventFromImage,
  readShopFromScreen,
  readShopFromImage,
  matchTitles,
  matchEventScreen,
  detectDeckAction,
  readHudFromScreen,
  parseHud,
};
