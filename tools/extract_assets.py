"""Extract local STS2 card, relic, potion and monster images from the user's PCK."""
from __future__ import annotations

import argparse
import json
import os
import struct
import sys
from io import BytesIO

from PIL import Image

FILE_BASE_FALLBACK = 112


def load_entries(pck_path):
    with open(pck_path, "rb") as fh:
        header = fh.read(112)
        if header[:4] != b"GDPC":
            raise RuntimeError("Kein Godot-PCK")
        file_base = struct.unpack_from("<Q", header, 24)[0] or FILE_BASE_FALLBACK
        dir_offset = struct.unpack_from("<Q", header, 32)[0]
        fh.seek(dir_offset)
        count = struct.unpack("<I", fh.read(4))[0]
        entries = {}
        for _ in range(count):
            plen = struct.unpack("<I", fh.read(4))[0]
            path = fh.read(plen).split(b"\x00", 1)[0].decode("utf-8")
            ofs, size = struct.unpack("<QQ", fh.read(16))
            fh.read(16)
            fh.read(4)
            entries[path] = (ofs + file_base, size)
        return entries


def read_member(fh, entries, path):
    ofs, size = entries[path]
    fh.seek(ofs)
    return fh.read(size)


def import_texture_path(text: str):
    for key in ("path.bptc=", "path.s3tc=", "path="):
        for line in text.splitlines():
            if line.startswith(key) and ".ctex" in line:
                value = line.split("=", 1)[1].strip().strip('"')
                if value.startswith("res://"):
                    value = value[6:]
                return value
    return None


def wrap_bc7_dds(width, height, payload):
    header = bytearray(128)
    header[0:4] = b"DDS "
    struct.pack_into("<I", header, 4, 124)
    struct.pack_into("<I", header, 8, 0x1 | 0x2 | 0x4 | 0x1000)
    struct.pack_into("<I", header, 12, height)
    struct.pack_into("<I", header, 16, width)
    struct.pack_into("<I", header, 20, len(payload))
    struct.pack_into("<I", header, 28, 1)
    struct.pack_into("<I", header, 76, 32)
    struct.pack_into("<I", header, 80, 0x4)
    header[84:88] = b"DX10"
    dx10 = struct.pack("<IIIII", 98, 3, 0, 1, 0)
    return bytes(header) + dx10 + payload


def decode_ctex(data: bytes):
    if data[:4] != b"GST2":
        raise RuntimeError("Unbekanntes Texturformat")
    width, height = struct.unpack_from("<II", data, 8)
    data_format = struct.unpack_from("<I", data, 36)[0]
    if data_format in (1, 2):
        size = struct.unpack_from("<I", data, 52)[0]
        payload = data[56 : 56 + size]
        image = Image.open(BytesIO(payload))
        image.load()
        return image.convert("RGBA"), "webp"
    payload = data[52:]
    image = Image.open(BytesIO(wrap_bc7_dds(width, height, payload)))
    image.load()
    return image.convert("RGBA"), "png"


def crop_monster(image):
    rgba = image.convert("RGBA")
    bbox = rgba.getchannel("A").getbbox()
    return rgba.crop(bbox) if bbox else rgba


def atlas_text(fh, entries, png_import_path):
    atlas_import = png_import_path.rsplit("/", 1)[0] + "/" + os.path.basename(png_import_path).replace(".png.import", ".atlas.import")
    folder = png_import_path.rsplit("/", 1)[0]
    candidates = [atlas_import]
    for path in entries:
        if path.startswith(folder + "/") and path.endswith(".atlas.import"):
            candidates.append(path)
    for candidate in candidates:
        if candidate not in entries:
            continue
        text = read_member(fh, entries, candidate).decode("utf-8", "replace")
        mapped = import_texture_path(text.replace(".spatlas", ".ctex"))
        # atlas imports point at .spatlas, not .ctex
        for line in text.splitlines():
            if line.startswith("path="):
                mapped = line.split("=", 1)[1].strip().strip('"')
                if mapped.startswith("res://"):
                    mapped = mapped[6:]
        if mapped and mapped in entries:
            raw = read_member(fh, entries, mapped).decode("utf-8", "replace")
            try:
                payload = json.loads(raw)
                return payload.get("atlas_data") or raw
            except json.JSONDecodeError:
                return raw
    return ""


def parse_atlas_regions(text):
    regions = []
    current = None
    page_size = None
    for raw in (text or "").splitlines():
        line = raw.strip()
        if not line:
            continue
        if line.startswith("size:"):
            parts = [part.strip() for part in line.split(":", 1)[1].split(",") if part.strip()]
            if len(parts) >= 2 and page_size is None:
                page_size = (int(float(parts[0])), int(float(parts[1])))
            elif page_size is not None:
                break
            continue
        if line.endswith(".png") and page_size is not None:
            break
        if ":" not in line and not line.endswith(".png"):
            if current:
                regions.append(current)
            current = {"name": line, "rotate": 0}
            continue
        if not current or ":" not in line:
            continue
        key, value = line.split(":", 1)
        key = key.strip()
        value = value.strip()
        if key == "bounds":
            nums = [int(part) for part in value.split(",")]
            current["bounds"] = nums
        elif key == "rotate":
            current["rotate"] = 90 if value in ("90", "true") else int(value) if value.isdigit() else 0
    if current:
        regions.append(current)
    return page_size, [region for region in regions if region.get("bounds")]


def portrait_from_atlas(image, atlas):
    rgba = image.convert("RGBA")
    page_size, regions = parse_atlas_regions(atlas)
    if not regions:
        return crop_monster(rgba)
    skip = ("shadow", "vfx", "glow", "particle", "death", "emitter")
    usable = [region for region in regions if not any(token in region["name"].lower() for token in skip)]
    if not usable:
        usable = regions
    usable.sort(key=lambda region: region["bounds"][2] * region["bounds"][3], reverse=True)

    def cut(region):
        x, y, w, h = region["bounds"]
        scale_x = rgba.size[0] / page_size[0] if page_size else 1
        scale_y = rgba.size[1] / page_size[1] if page_size else 1
        left = max(0, int(x * scale_x))
        top = max(0, int(y * scale_y))
        right = min(rgba.size[0], int((x + w) * scale_x))
        bottom = min(rgba.size[1], int((y + h) * scale_y))
        if right - left < 4 or bottom - top < 4:
            return None
        cropped = rgba.crop((left, top, right, bottom))
        if region.get("rotate") == 90:
            cropped = cropped.rotate(-90, expand=True)
        bbox = cropped.getchannel("A").getbbox()
        return cropped.crop(bbox) if bbox else cropped

    def pick(tokens, minimum):
        for region in usable:
            name = region["name"].lower()
            area = region["bounds"][2] * region["bounds"][3]
            if area >= minimum and any(token in name for token in tokens):
                return region
        return None

    max_area = usable[0]["bounds"][2] * usable[0]["bounds"][3]
    body = pick(("body", "bod", "torso", "idle", "full"), max_area * 0.28) or usable[0]
    head = pick(("head", "face", "skull", "mouth"), max_area * 0.08)
    body_img = cut(body)
    head_img = cut(head) if head and head is not body else None
    large = [region for region in usable if region["bounds"][2] * region["bounds"][3] >= max_area * 0.55][:4]
    if body_img and body["bounds"][2] * body["bounds"][3] < max_area * 0.7 and len(large) >= 2:
        pieces = [cut(region) for region in large]
        pieces = [piece for piece in pieces if piece]
        if pieces:
            width = sum(piece.size[0] for piece in pieces) + 8 * (len(pieces) - 1)
            height = max(piece.size[1] for piece in pieces)
            canvas = Image.new("RGBA", (width, height), (0, 0, 0, 0))
            x = 0
            for piece in pieces:
                canvas.paste(piece, (x, height - piece.size[1]), piece)
                x += piece.size[0] + 8
            return canvas
    if not body_img:
        return crop_monster(rgba)
    if not head_img:
        return body_img
    width = max(body_img.size[0], head_img.size[0])
    height = body_img.size[1] + head_img.size[1] - max(8, head_img.size[1] // 5)
    canvas = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    canvas.paste(head_img, ((width - head_img.size[0]) // 2, 0), head_img)
    canvas.paste(body_img, ((width - body_img.size[0]) // 2, height - body_img.size[1]), body_img)
    return canvas


def slug_from_import(path: str):
    name = os.path.basename(path)
    if name.endswith(".png.import"):
        name = name[: -len(".png.import")]
    return name.lower()


def collect_jobs(entries):
    jobs = []
    for path in entries:
        if path.startswith("images/packed/card_portraits/") and path.endswith(".png.import"):
            jobs.append(("cards", slug_from_import(path), path, "/beta/" in path))
        elif path.startswith("images/relics/") and path.endswith(".png.import"):
            jobs.append(("relics", slug_from_import(path), path))
        elif path.startswith("images/potions/large/") and path.endswith(".png.import"):
            jobs.append(("potions", slug_from_import(path), path))
    monster_pngs = {}
    for path in entries:
        if path.startswith("animations/monsters/") and path.endswith(".png.import"):
            parts = path.split("/")
            if len(parts) < 4:
                continue
            folder = parts[2]
            slug = slug_from_import(path)
            if slug.endswith("_2") or slug.endswith("_3") or slug.endswith("_4") or "phobia" in slug or "vfx" in slug or "death" in slug or slug == "rockstone":
                continue
            monster_pngs.setdefault(folder, []).append((slug, path))
    for folder, files in monster_pngs.items():
        files.sort(key=lambda item: (item[0] != folder, item[0]))
        jobs.append(("monsters", folder, files[0][1]))
    return jobs


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--pck", required=True)
    parser.add_argument("--out", required=True)
    args = parser.parse_args()

    entries = load_entries(args.pck)
    jobs = collect_jobs(entries)
    jobs.sort(key=lambda item: (item[0], item[1], item[3] if len(item) > 3 else False))
    os.makedirs(args.out, exist_ok=True)
    done = 0
    skipped = 0
    failed = []
    with open(args.pck, "rb") as fh:
        for job in jobs:
            kind, slug, import_path = job[0], job[1], job[2]
            dest_dir = os.path.join(args.out, kind)
            os.makedirs(dest_dir, exist_ok=True)
            dest_webp = os.path.join(dest_dir, f"{slug}.webp")
            dest_png = os.path.join(dest_dir, f"{slug}.png")
            if os.path.exists(dest_webp) or os.path.exists(dest_png):
                skipped += 1
                done += 1
                if done % 50 == 0:
                    print(json.dumps({"done": done, "total": len(jobs), "slug": slug}), flush=True)
                continue
            try:
                text = read_member(fh, entries, import_path).decode("utf-8", "replace")
                ctex = import_texture_path(text)
                if not ctex or ctex not in entries:
                    raise RuntimeError(f"ctex fehlt fuer {import_path}")
                image, fmt = decode_ctex(read_member(fh, entries, ctex))
                if kind == "monsters":
                    image = portrait_from_atlas(image, atlas_text(fh, entries, import_path))
                    image.save(dest_webp, "WEBP", quality=86)
                elif fmt == "webp":
                    image.save(dest_webp, "WEBP", quality=86)
                else:
                    image.save(dest_png, "PNG")
            except Exception as exc:  # noqa: BLE001
                failed.append({"path": import_path, "error": str(exc)})
            done += 1
            if done % 25 == 0 or done == len(jobs):
                print(json.dumps({"done": done, "total": len(jobs), "slug": slug}), flush=True)
    print(json.dumps({"ok": True, "done": done, "skipped": skipped, "failed": failed[:20], "failedCount": len(failed)}), flush=True)
    return 0 if not failed else 0


if __name__ == "__main__":
    sys.exit(main())
