"""Extract the two user-supplied screen/charset pairs. No JS is executed."""
from base64 import b64decode
from pathlib import Path
import re,sys
src=Path(sys.argv[1]).read_text()
for i in [1,2]:
    region=src.split(f'sr{i}: {{',1)[1]
    for name in ['charset','screen']:
        data=b64decode(re.search(name+r': b64\("([^"]+)"\)',region)[1],validate=True)
        if name=='screen':
            assert len(data)==1000
        Path(f'assets/sr{i}.{name}').write_bytes(data)
