# IONFALL 64

Ein eigener Arena-Shooter für einen emulierten C64 mit einer virtuellen Blood-Erweiterung. Der 6510 lädt die Software über den Erweiterungsport, liest den Joystick über CIA-1 und steuert den VIC-II. Die Software-Rasterung, Physik und Bots laufen in [Blood](https://github.com/anomalyco/blood) mit 120 Simulationsschritten pro Sekunde.

* Drei Arenen mit Sprungpads, Brücken und Treppen
* Deathmatch, Duell und Instagib mit bis zu fünf Bots
* 160 × 176 Multicolor-Pixel sowie 320 × 24 Hires-Pixel pro Spielbild
* Vier emulierte MOS 6581 mit einem eigenen 6502 als Soundprozessor
* Zwei Sunriders-Varianten aus der mitgelieferten Vorlage

## Entwicklung

Für den Build werden Blood 0.0.28, Clang und wasm-ld, 64tass, Node.js, Python 3 und Make benötigt. Der Befehl `make check` kompiliert und prüft die Spiel- und Hardwaremodule. Die bei der ersten Kompilierung geladene offizielle Blood-Bibliothek `math` ist in `package.lock` festgeschrieben.

## Herkunft

Der Emulator verwendet die unveränderten C-Header von [floooh/chips](hardware/vendor/README.md) unter der [zlib/libpng-Lizenz](hardware/vendor/LICENSE). Die Start-ROM und die beiden 6502-Programme liegen als Assemblerquelltext bei. Das ROM lädt das Programm direkt über eine Speichererweiterung. Es enthält keinen Commodore-ROM-Dump und emuliert kein Diskettenlaufwerk.

Der Soundtrack **Null Orbit** und die Soundeffekte entstehen aus den Registerdaten in [tracker.blood](tracker.blood). Als Katalogreferenzen dienten unter anderem die HVSC-Einträge [Narco Police (SFX)](https://hvsc.c64.org/api/v1/sids/162477), [Paradroid](https://hvsc.c64.org/api/v1/sids/137574) und [Armalyte](https://hvsc.c64.org/api/v1/sids/173856). Das Spiel enthält keine Musikdateien der Sammlung und keine Quake-Spieldaten.

## PAL-Intro auf Diskette

Mit `make classic` entstehen die eigenständige Intro-Diskette `dist/ionfall64.d64` und das startfähige Programm `dist/ionfall64.prg`. In VICE oder auf einem PAL-C64 die Diskette als Laufwerk 8 einlegen, dann `LOAD"*",8,1` und `RUN` eingeben. Leertaste oder Feuer an Port 2 wechselt zwischen Sunriders, Titelbild und der zweiten Logo-Variante. **Null Orbit** spielt hier auf einem einzelnen SID. Die Diskettenausgabe enthält die Intros und das Titelbild. Die 3D-Arenen benötigen zusätzlich den Blood-Prozessor der Browserausgabe.
