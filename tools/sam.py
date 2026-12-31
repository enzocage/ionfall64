"""Pin Mark Barton's C64 speech runtime from DLehenbauer's source release."""
import hashlib
import sys
import urllib.request
from pathlib import Path

COMMIT = "eff6ed0d021ebefb0357398619a67a9922d83464"
URL = f"https://raw.githubusercontent.com/DLehenbauer/c64-sam/{COMMIT}/lkg/sam.c64"
EXPECTED = "f59f90a0d87a5b309451fd2778cbaaa9c060f4ce609bb76ffc0205bb4d475a9d"
if len(sys.argv) > 1:
    data = Path(sys.argv[1]).read_bytes()
else:
    with urllib.request.urlopen(URL, timeout=30) as f:
        data = f.read(65536)
if hashlib.sha256(data).hexdigest() != EXPECTED:
    raise ValueError("Unexpected SAM image. Check the source revision.")
base = int.from_bytes(data[:2], "little") - 2
# The game supplies its own phonetics. BASIC, the disk wedge and Reciter
# are not needed. Keep the executable at its actual C64 addresses.
Path("build/sam.bin").write_bytes(data[0x97e0-base:0xc000-base])
