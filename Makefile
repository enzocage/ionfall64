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
build/sid.wasm: hardware/audio.c $(CHIPS) | build
	$(CC) $(CFLAGS) $< -o $@
build/game.wasm: $(wildcard *.blood) package.lock | build
	blood build ionfall64 --target wasm32-unknown-unknown --emit cdylib --release -o $@
build/boot.rom: hardware/boot.asm | build
	64tass -a -B -b -o $@ $<
build/ionfall.prg: hardware/ionfall.asm $(wildcard assets/sr*) | build
	64tass -a -B -o $@ $<
build/chargen.bin: tools/charset.py | build
	python3 $<
build/atlas.bin build/cover.bin &: tools/art.mjs tools/cover.mjs tools/pixels.mjs tools/glyphs.mjs tools/world.mjs tools/sprites.mjs | build
	node tools/art.mjs
build/driver.bin: hardware/driver.asm | build
	64tass -a -B -b -o $@ $<
check: build/c64.wasm build/boot.rom build/ionfall.prg build/chargen.bin build/game.wasm build/atlas.bin build/sid.wasm build/driver.bin
	blood check
	blood lint
	blood test
	node tests/hardware.mjs
	node tests/game.mjs
	node tests/pad.mjs
	node tests/sound.mjs
dist/index.html: $(wildcard web/*) hardware/vendor/LICENSE tools/build.mjs build/game.wasm build/c64.wasm build/sid.wasm build/boot.rom build/ionfall.prg build/driver.bin build/atlas.bin build/cover.bin build/chargen.bin | dist
	node tools/build.mjs
serve: all
	python3 -m http.server 3000 --bind 0.0.0.0 --directory dist
