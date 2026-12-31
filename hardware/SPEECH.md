# C64 S.A.M.

The game uses the 1982 **Software Automatic Mouth** by Mark Barton, © Don't Ask Software. `DLehenbauer` [published the disassembled C64 program with permission from its author](https://github.com/DLehenbauer/c64-sam/tree/eff6ed0d021ebefb0357398619a67a9922d83464). The original author's rights in S.A.M. remain separate from the rest of the project.

At build time, `tools/sam.py` verifies the pinned release's `lkg/sam.c64` file and takes the unmodified speech routines and data from addresses `$97e0–$bfff`. To use a local copy, pass `SAM_C64=/path/to/lkg/sam.c64` to Make.

The announcements are our own phoneme strings in `web/voice.js`. An isolated emulated 6502 runs the formant setup at `$97e2` and the machine language speech entry at `$9a03`. It clocks at 985248 Hz. Its SID writes take over chip four during each announcement, leaving the video machine and the other three chips running. The DAC path models the early 6581's audible DC feedthrough on writes to `$d418`. No prerecorded voice clips are loaded.
