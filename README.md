# IONFALL 64

Ein Arena-Shooter in [Blood](https://github.com/anomalyco/blood) für einen emulierten Commodore 64 mit einem virtuellen 3D-Beschleuniger, 8 GiB Bankspeicher und vier SID-Chips.

![Titelbild und Partie im Sonnenwerk](docs/ionfall64.webp)

## Losspielen

Die fertige `index.html` in einem aktuellen Browser öffnen. **Spielen** startet die erste Runde. Leertaste oder Feuer überspringt den Ladebildschirm. Unter **Arena** lassen sich Karte, Modus, Gegner und Siegbedingung einstellen. Das Menü lässt sich mit Pfeiltasten und Eingabe, per Klick, per Touch oder mit einem Gamepad bedienen.

Es gibt sechs eigene Arenen, bis zu fünf Bots und sechs Modi. Eine Runde endet nach fünf Minuten oder beim Erreichen des Ziels. Über **Replay** lässt sich danach die Partie aus den gespeicherten Eingaben erneut abspielen.

| Modus | Spielziel |
| --- | --- |
| Deathmatch | Die meisten Frags erzielen |
| Duell | Einen Bot besiegen |
| Instagib | Ein Treffer mit der Lanze genügt |
| 2 Spieler | Lokales Duell im geteilten Bild |
| CTF | Die rote Flagge zur blauen Basis bringen, während die eigene Flagge dort ist |
| 1 Flagge | Die weiße Flagge zur roten Basis bringen |

| Eingabe | Funktion |
| --- | --- |
| WASD, Maus | Laufen, zielen |
| Linksklick oder X | Feuern, mit X auch Zielhilfe |
| Leertaste oder Rechtsklick | Springen |
| 1–4, Q/E oder Mausrad | Puls, Schrot, Rakete, Lanze |
| Tab, P oder Esc | Punktestand, Pause |
| F1, F3, F4 | Hilfe, SID-Studio, lokale PK3-Daten im Haupt- oder Arenamenü |
| V, M, C, F | S.A.M.-Stimme wechseln, Ton, Röhreneffekt, Vollbild |

Spieler zwei nutzt ein Gamepad oder IJKL, Pfeiltasten, Eingabe, rechte Umschalttaste und U/O. Im Einzelspiel lassen sich die Pfeiltasten zum Zielen verwenden.

## Eigene Karten und Texturen

**Arena → PK3 laden** liest lokale PK3-Dateien und ZIP-Archive. Die Dateien bleiben im Browser und werden für diese Sitzung in den emulierten Speicher geladen. Die Kartenvorschau kommt aus dem Spielrenderer. Direktaufrufe der fertigen HTML-Datei sind mit `#arena`, `#intro`, `#ctf`, `#1flag` oder einer geladenen Kartenkennung wie `#pro-q3dm6` möglich.

Der Importer liest IBSP 46, zerlegt gekrümmte Flächen in Dreiecke und übernimmt Texturkoordinaten, Lichtkarten, Kollisionskörper, Sprungpads, Teleporter sowie Start- und Gegenstandspunkte. Die Spielregeln und vier Waffen gehören zu IONFALL 64. Der Importer ordnet Gegenstände den passenden Spieltypen zu. Er führt keine Programme aus dem Archiv aus.

Das Point Release 1.32 liefert sechs Karten. Von den 366 dort verwendeten Materialnamen lassen sich acht aus zwölf enthaltenen Texturbildern zusammensetzen. Fehlende Oberflächen erhalten eigene C64-Muster. Eine lokale **pak0.pk3** kann die Bibliothek ergänzen. Das öffentliche Repository enthält keine Quake-Karten oder daraus konvertierten Texturen.

## C64 und Ton

Der emulierte 6510 führt die Startsoftware und beide Sunriders-Varianten aus, liest die Joysticks über die CIA und programmiert den VIC-II. Das eigene Start-ROM lädt über den Erweiterungsport. Es enthält keinen Commodore-ROM-Dump. Die 3D-Rasterung, Physik und Gegner laufen in Blood mit **120 Simulationsschritten pro Sekunde**. Die Bildrate hängt vom Bildschirm und Rechner ab. Das Spielbild kombiniert 160 × 176 Multicolor-Pixel mit einer Statusleiste aus 320 × 24 Hires-Pixeln. Der 33-Bit-Speicher belegt nur tatsächlich beschriebene Bänke.

Vier emulierte MOS 6581 spielen **Null Orbit**, eine eigene Stereokomposition, und die Effekte aus [tracker.blood](tracker.blood). Als Katalogreferenzen dienten die HVSC-Einträge [Narco Police (SFX)](https://hvsc.c64.org/api/v1/sids/162477), [Paradroid](https://hvsc.c64.org/api/v1/sids/137574) und [Armalyte](https://hvsc.c64.org/api/v1/sids/173856). Eigene PSID-Dateien mit expliziter Abspielroutine lassen sich im SID-Studio laden. Die [originalen C64-Routinen von S.A.M.](hardware/SPEECH.md) sprechen 53 Ansagen auf dem vierten Chip mit 20 % Lautstärke. Die Hardwarekerne stammen aus [floooh/chips](hardware/vendor/README.md) und unterliegen der [zlib/libpng-Lizenz](hardware/vendor/LICENSE).

## Bauen und prüfen

Vorausgesetzt sind Blood 0.0.28, Clang mit wasm-ld, 64tass, Node.js 24, Python 3 und GNU Make. Beim ersten Build werden die in `package.lock` fixierte Bibliothek math und das geprüfte S.A.M.-Programm geladen. Für ein lokales S.A.M.-Abbild lässt sich `SAM_C64=/pfad/zu/sam.c64` an Make übergeben.

```sh
make -j2 all classic
make check
make test
make personal ARCHIVE="/pfad/Point-Release-1.32-PAK.zip"
make test-personal ARCHIVE="/pfad/Point-Release-1.32-PAK.zip"
```

Der öffentliche Build liegt in `dist/index.html`, der optionale private Build in `dist/private/index.html`. Die Browsertests benötigen Python Playwright mit Chromium. Für zusätzliche JPEG- oder PNG-Texturen im Kommandozeilenimport wird FFmpeg verwendet. Die Browserfassung funktioniert offline.

## PAL-Intro auf Diskette

Mit `make classic` entstehen die Intro-Diskette `dist/ionfall64.d64`, das Programm `dist/ionfall64.prg` und `dist/null-orbit.sid`. In VICE oder auf einem PAL-C64 die Diskette als Laufwerk 8 einlegen, dann `LOAD"*",8,1` und `RUN` eingeben. Leertaste oder Feuer an Port 2 wechselt zwischen Sunriders, Titelbild und der zweiten Logo-Variante. Hier spielt Null Orbit auf einem SID. Die 3D-Arenen benötigen die Browserausgabe.
