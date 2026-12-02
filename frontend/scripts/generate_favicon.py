"""Build the portal's multi-resolution ICO using only Python's standard library.

Geometry and colors match public/favicon.svg. Run from any working directory.
"""
from pathlib import Path
import struct
import zlib


def rounded_rect(x, y, left, top, width, height, radius):
    if not (left <= x <= left + width and top <= y <= top + height):
        return False
    cx = min(max(x, left + radius), left + width - radius)
    cy = min(max(y, top + radius), top + height - radius)
    return (x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2


def pixel(x, y):
    if not rounded_rect(x, y, 0, 0, 64, 64, 14):
        return (0, 0, 0, 0)
    for left, top in ((14, 14), (35, 14), (14, 35), (35, 35)):
        if rounded_rect(x, y, left, top, 15, 15, 3):
            return (255, 255, 255, 255)
    return (15, 42, 68, 255)


def chunk(kind, data):
    return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))


def png(size):
    scanlines = bytearray()
    for row in range(size):
        scanlines.append(0)
        for col in range(size):
            samples = [pixel((col + (sx + .5) / 4) * 64 / size,
                             (row + (sy + .5) / 4) * 64 / size)
                       for sy in range(4) for sx in range(4)]
            alpha = sum(p[3] for p in samples)
            rgb = [round(sum(p[c] * p[3] for p in samples) / alpha) if alpha else 0
                   for c in range(3)]
            scanlines.extend((*rgb, round(alpha / 16)))
    header = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header)
            + chunk(b"IDAT", zlib.compress(scanlines)) + chunk(b"IEND", b""))


if __name__ == "__main__":
    sizes = (16, 32, 48, 64)
    images = [png(size) for size in sizes]
    offset = 6 + 16 * len(sizes)
    entries = bytearray()
    for size, data in zip(sizes, images):
        entries.extend(struct.pack("<BBBBHHII", size, size, 0, 0, 1, 32, len(data), offset))
        offset += len(data)
    destination = Path(__file__).resolve().parents[1] / "public" / "favicon.ico"
    destination.write_bytes(struct.pack("<HHH", 0, 1, len(sizes)) + entries + b"".join(images))
    print(f"Generated {destination.name}: {len(sizes)} sizes, {destination.stat().st_size} bytes")
