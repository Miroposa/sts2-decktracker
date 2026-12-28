const fs = require("fs");

const FILE_BASE_FALLBACK = 112;

function readHeader(fd) {
  const header = Buffer.alloc(112);
  fs.readSync(fd, header, 0, 112, 0);
  if (header.toString("ascii", 0, 4) !== "GDPC") {
    throw new Error("Die Datei ist kein Godot-PCK.");
  }
  const packVersion = header.readUInt32LE(4);
  const packFlags = header.readUInt32LE(20);
  const fileBase = Number(header.readBigUInt64LE(24));
  const dirOffset = Number(header.readBigUInt64LE(32));
  return { packVersion, packFlags, fileBase: fileBase || FILE_BASE_FALLBACK, dirOffset };
}

function loadEntries(pckPath) {
  const fd = fs.openSync(pckPath, "r");
  try {
    const header = readHeader(fd);
    const countBuf = Buffer.alloc(4);
    fs.readSync(fd, countBuf, 0, 4, header.dirOffset);
    const count = countBuf.readUInt32LE(0);
    const entries = new Map();
    let offset = header.dirOffset + 4;
    for (let i = 0; i < count; i += 1) {
      const lenBuf = Buffer.alloc(4);
      fs.readSync(fd, lenBuf, 0, 4, offset);
      const pathLen = lenBuf.readUInt32LE(0);
      offset += 4;
      const pathBuf = Buffer.alloc(pathLen);
      fs.readSync(fd, pathBuf, 0, pathLen, offset);
      offset += pathLen;
      const meta = Buffer.alloc(36);
      fs.readSync(fd, meta, 0, 36, offset);
      offset += 36;
      const rel = pathBuf.toString("utf8").replace(/\0+$/g, "");
      const fileOfs = Number(meta.readBigUInt64LE(0)) + header.fileBase;
      const size = Number(meta.readBigUInt64LE(8));
      const flags = meta.readUInt32LE(32);
      entries.set(rel, { offset: fileOfs, size, flags });
    }
    return { header, entries, pckPath };
  } finally {
    fs.closeSync(fd);
  }
}

function readMember(pckPath, entry) {
  const fd = fs.openSync(pckPath, "r");
  try {
    const buf = Buffer.alloc(entry.size);
    fs.readSync(fd, buf, 0, entry.size, entry.offset);
    return buf;
  } finally {
    fs.closeSync(fd);
  }
}

function readText(pckPath, entry) {
  return readMember(pckPath, entry).toString("utf8").replace(/\0+$/g, "");
}

module.exports = { loadEntries, readMember, readText };
