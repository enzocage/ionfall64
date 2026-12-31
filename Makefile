SHELL := /bin/sh
CC = clang
CFLAGS = -O3 -std=c11 -ffreestanding -nostdlib -mbulk-memory -target wasm32-unknown-unknown -Ihardware/include -Wl,--no-entry -Wl,--export-memory -Wl,--strip-all
CHIPS := $(wildcard hardware/vendor/*.h hardware/include/*.h) hardware/common.h
.PHONY: all check test serve
all: dist/index.html
build dist:
	mkdir -p $@
build/c64.wasm: hardware/machine.c $(CHIPS) | build
	$(CC) $(CFLAGS) $< -o $@
build/sid.wasm: hardware/audio.c hardware/psid.h hardware/sam.h $(CHIPS) | build
	$(CC) $(CFLAGS) $< -o $@
build/game.wasm: $(wildcard *.blood) package.lock | build
	blood build ionfall64 --target wasm32-unknown-unknown --emit cdylib --release -o $@
build/boot.rom: hardware/boot.asm | build
	64tass -a -B -b -o $@ $<
build/ionfall.prg: hardware/ionfall.asm $(wildcard assets/sr*) | build
	64tass -a -B -o $@ $<
build/chargen.bin: tools/charset.py | build
	python3 $<
build/atlas.bin build/cover.bin &: tools/art.mjs tools/cover.mjs tools/pixels.mjs tools/glyphs.mjs tools/world.mjs tools/architecture.mjs tools/sprites.mjs | build
	node tools/art.mjs
build/sam.bin: tools/sam.py | build
	python3 tools/sam.py $(SAM_C64)
build/driver.bin: hardware/driver.asm | build
	64tass -a -B -b -o $@ $<
check: classic build/sam.bin build/c64.wasm build/boot.rom build/ionfall.prg build/chargen.bin build/game.wasm build/atlas.bin build/sid.wasm build/driver.bin
	blood check
	blood lint
	blood test
	node tests/hardware.mjs
	node tests/game.mjs
	node tests/pad.mjs
	node tests/classic.mjs
	node tests/sound.mjs
	node tests/psid.mjs
	node tests/archive.mjs
	node tests/geometry.mjs
	node tests/voice.mjs
dist/index.html: build/sam.bin $(wildcard web/*) hardware/vendor/LICENSE tools/build.mjs build/game.wasm build/c64.wasm build/sid.wasm build/boot.rom build/ionfall.prg build/driver.bin build/atlas.bin build/cover.bin build/chargen.bin | dist
	node tools/build.mjs
serve: all
	python3 -m http.server 3000 --bind 0.0.0.0 --directory dist

.PHONY: classic
classic: dist/ionfall64.d64 dist/null-orbit.sid
build/classic.koala build/classic.rows build/classic.tables &: tools/classic.mjs web/menu.js web/engine.js build/game.wasm build/cover.bin build/atlas.bin
	node tools/classic.mjs
dist/ionfall64.prg: hardware/ionfall.asm hardware/classic.asm $(wildcard assets/sr*) build/classic.koala build/classic.rows build/classic.tables | dist
	64tass -a -B -D native=1 -o $@ hardware/ionfall.asm
dist/ionfall64.d64: tools/disk.py dist/ionfall64.prg
	python3 tools/disk.py
build/song.prg build/sid.labels &: hardware/classic.asm build/classic.rows build/classic.tables
	64tass -a -B -D soundfile=1 -l build/sid.labels -o build/song.prg hardware/classic.asm
dist/null-orbit.sid: tools/sid.mjs build/song.prg build/sid.labels | dist
	node tools/sid.mjs

test: all check
	python3 tests/offline.py

.PHONY: personal
personal: all classic
	node tools/maps.mjs "$(ARCHIVE)"
	mkdir -p dist/private
	node tools/build.mjs --private

.PHONY: test-personal
test-personal: personal
	node tests/cartridge.mjs
	python3 tests/personal.py "$(ARCHIVE)"
