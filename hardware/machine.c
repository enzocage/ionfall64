// The CPU, video, CIAs, memory mapping and keyboard are the actual chips PAL
// machine. This wrapper only plugs a banked RAM expansion into IO1/IO2.
#include "common.h"
#include "vendor/m6526.h"
#include "vendor/m6569.h"
#include "vendor/kbd.h"
#include "vendor/mem.h"
#include "vendor/clk.h"
#include "vendor/c1530.h"
#include "vendor/m6522.h"
#include "vendor/c1541.h"
#include "vendor/c64.h"

static c64_t sys;
static uint8_t kernal[8192], basic[8192], chars[4096];
static uint32_t page, cycles, bus_reads;
__attribute__((import_module("reu"), import_name("read")))
extern uint32_t bank_read(uint32_t page, uint32_t offset);
__attribute__((import_module("reu"), import_name("write")))
extern void bank_write(uint32_t page, uint32_t offset, uint32_t byte);

uint8_t *OUT(rom)(void) { return kernal; }
uint8_t *OUT(font)(void) { return chars; }
uint8_t *OUT(ram)(void) { return sys.ram; }
uint8_t *OUT(color)(void) { return sys.color_ram; }
uint8_t *OUT(video)(void) { return sys.fb; }
int OUT(stride)(void) { return M6569_FRAMEBUFFER_WIDTH; }
int OUT(counter)(void) { return sys.cpu.PC; }
uint32_t OUT(ticks)(void) { return cycles; }
uint32_t OUT(reads)(void) { return bus_reads; }
uint32_t OUT(frequency)(int i) { return sys.sid.voice[i % 3].freq; }
uint32_t OUT(raster)(void) { return sys.vic.rs.v_count; }

void OUT(reset)(int quick, int variant) {
    c64_init(&sys, &(c64_desc_t){
        .roms = {
            .kernal = { kernal, sizeof(kernal) },
            .basic = { basic, sizeof(basic) },
            .chars = { chars, sizeof(chars) }
        }
    });
    memset(sys.ram+0x2a0, 0, 32);
    sys.ram[0x2a0] = quick;
    sys.ram[0x2a2] = variant;
    page = cycles = bus_reads = 0;
}

void OUT(key)(int key, int down) {
    if (down) c64_key_down(&sys, key);
    else c64_key_up(&sys, key);
}

static inline uint64_t expansion(uint64_t pins) {
    uint16_t addr = M6502_GET_ADDR(pins);
    if ((addr & 0xFE00) == 0xDE00 && sys.io_mapped) {
        const uint8_t data = M6502_GET_DATA(pins);
        const uint32_t index = addr & 255;
        if (addr < 0xDF00) {
            // 25-bit page number, little endian. One page is 256 bytes.
            const uint32_t shift = (index & 3) * 8;
            if (pins & M6502_RW) {
                M6502_SET_DATA(pins, (page >> shift) & 255);
            } else {
                page = ((page & ~(255u << shift)) | ((uint32_t)data << shift)) & 0x1ffffff;
            }
        } else if (pins & M6502_RW) {
            const uint8_t value = (uint8_t)bank_read(page, index);
            M6502_SET_DATA(pins, value);
            bus_reads++;
        } else {
            bank_write(page, index, data);
        }
    }
    return pins;
}

static void clock_lines(int lines) {
    uint64_t pins = sys.pins;
    for (int i = 0; i < M6569_HTOTAL * lines; ++i) {
        pins = expansion(_c64_tick(&sys, pins));
    }
    sys.pins = pins;
    cycles += M6569_HTOTAL * lines;
}

// Sample the real CIA before the VIC reaches the visible area. This lets
// Blood finish its DMA in the upper border without an extra frame of lag.
uint32_t OUT(input)(uint32_t joy) {
    c64_joystick(&sys, (joy >> 8) & 31, joy & 31);
    clock_lines(28);
    return sys.ram[0x2a6];
}

uint32_t OUT(paint)(void) {
    clock_lines(M6569_VTOTAL - 28);
    kbd_update(&sys.kbd, 19950);
    return sys.ram[0x2a1];
}

uint32_t OUT(frame)(uint32_t joy) {
    input(joy);
    return paint();
}
