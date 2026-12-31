"""Write a standard 35-track 1541 image with a single closed PRG file."""
from pathlib import Path

sizes = [0] + [21] * 17 + [19] * 7 + [18] * 6 + [17] * 5
disk = bytearray(256 * sum(sizes))
used = {(18, 0), (18, 1)}


def sector(track, index):
    assert 1 <= track <= 35 and 0 <= index < sizes[track]
    start = 256 * (sum(sizes[:track]) + index)
    return memoryview(disk)[start:start + 256]


def petscii(name):
    return name.encode("ascii").ljust(16, b"\xa0")


data = Path("dist/ionfall64.prg").read_bytes()
count = (len(data) + 253) // 254
# Ten-sector interleave on the 21-sector tracks, starting next to the directory.
chain = [(t, (s * 10) % 21) for t in range(17, 0, -1) for s in range(21)]
assert count <= len(chain)
for i, addr in enumerate(chain[:count]):
    used.add(addr)
    block = sector(*addr)
    chunk = data[254 * i:254 * (i + 1)]
    block[:2] = bytes(chain[i + 1] if i + 1 < count else (0, len(chunk) + 1))
    block[2:2 + len(chunk)] = chunk

directory = sector(18, 1)
directory[:5] = bytes((0, 255, 0x82, *chain[0]))
directory[5:21] = petscii("IONFALL 64")
directory[30:32] = count.to_bytes(2, "little")
bam = sector(18, 0)
bam[:4] = bytes((18, 1, 0x41, 0))
for t in range(1, 36):
    free = [s for s in range(sizes[t]) if (t, s) not in used]
    bam[4 * t] = len(free)
    bam[4 * t + 1:4 * t + 4] = sum(1 << s for s in free).to_bytes(3, "little")
bam[144:160] = petscii("IONFALL 64")
bam[160:171] = b"\xa0\xa064\xa02A\xa0\xa0\xa0\xa0"
Path("dist/ionfall64.d64").write_bytes(disk)
print("1541 ·", count, "blocks ·", len(disk), "bytes")
