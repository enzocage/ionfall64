// Fixed PAL pitch domain, independent of the video machine's turbo clock.
#include "common.h"

#define CLOCK 985248
#define BUFFER 2048
static m6502_t cpu;
static m6581_t chips[4];
static uint8_t ram[65536];
static uint64_t pins;
static float samples[2][BUFFER];
static float dc[4], amplitude[4], measured[4];
static float envelope[4];
static uint32_t writes[4];
#include "psid.h"
#include "sam.h"

uint8_t *OUT(driver)(void) { return ram + 0x1000; }
uint8_t *OUT(regs)(void) { return ram + 0x400; }
float *OUT(output)(int i) { return samples[i & 1]; }
float *OUT(levels)(void) { return amplitude; }
float OUT(meter)(int i) { return envelope[i & 3]; }
float OUT(energy)(int i) { return measured[i & 3]; }
int OUT(events)(int i) { return writes[i & 3]; }
void OUT(latch)(void) { ram[2] = 1; }

void OUT(init)(int rate) {
    ram[0xfffc] = 0;
    ram[0xfffd] = 0x10;
    pins = m6502_init(&cpu, &(m6502_desc_t){0});
    for (int i=0; i<4; i++) {
        m6581_init(&chips[i], &(m6581_desc_t){.tick_hz=CLOCK, .sound_hz=rate, .magnitude=1.0f});
        dc[i] = amplitude[i] = measured[i] = envelope[i] = 0;
        writes[i] = 0;
    }
}

static inline float soft(float x) { return x / (1.0f + __builtin_fabsf(x)); }

void OUT(render)(int n, float music, float aux_left, float aux_right, float voice) {
    if (n <= 0 || n > BUFFER) return;
    int cycles=0;
    for (int k=0; k<n;) {
        cycles++;
        pins = m6502_tick(&cpu,pins);
        uint16_t a = M6502_GET_ADDR(pins);
        int selected = -1;
        if (pins & M6502_RW) {
            M6502_SET_DATA(pins,ram[a]);
        } else if ((a & 0xFF80) == 0xD400) {
            selected = (a >> 5) & 3;
            if ((selected>=2 || tune.state<=0) && !(selected==3 && sam.running)) writes[selected]++;
        } else {
            ram[a] = M6502_GET_DATA(pins);
        }
        uint64_t sid_bus[4]={0};
        if (selected>=0) sid_bus[selected]=pins|M6581_CS;
        if (tune.state>0) {
            song_cycle(sid_bus);
            if (sid_bus[0]) writes[0]++;
            if (sid_bus[1]) writes[1]++;
        }
        if (sam.running) {
            sid_bus[3]=speak_cycle();
            sam.charge+=(float)sam.held;
        }
        uint64_t signal = 0;
        for (int i=0; i<4; i++) signal=m6581_tick(&chips[i],sid_bus[i]);
        if (!(signal & M6581_SAMPLE)) continue;
        float value[4];
        for (int i=0; i<4; i++) {
            // AC coupling removes the SID's unipolar offset.
            float s = chips[i].sample;
            dc[i] += (s - dc[i]) * 0.0032f;
            value[i] = s - dc[i];
            const float m = __builtin_fabsf(value[i]);
            if (m > measured[i]) measured[i] = m;
            const float target = i < 2 ? music : (i == 2 ? aux_left : aux_right);
            amplitude[i] += (target - amplitude[i]) * 0.004f;
            value[i] *= amplitude[i];
            envelope[i] *= 0.99966f;
            if (envelope[i] < __builtin_fabsf(value[i])) envelope[i] = __builtin_fabsf(value[i]);
        }
        float spoken=0;
        if (sam.running) {
            spoken=speak_sample(cycles)*voice;
            value[3]=0;
            if (envelope[3]<__builtin_fabsf(spoken)) envelope[3]=__builtin_fabsf(spoken);
        }
        cycles=0;
        sam.fade+=((sam.running ? 1.0f : 0.0f)-sam.fade)*(sam.running ? 0.004f : 0.00034f);
        const float duck=1.0f-sam.fade*0.58f;
        const float l=value[0]*2.05f + value[1]*0.89f + value[2]*(2.9f-sam.fade) + value[3]*0.45f;
        const float r=value[0]*0.89f + value[1]*2.05f + value[2]*(0.45f+sam.fade*1.45f) + value[3]*2.9f;
        samples[0][k] = soft(l*duck+spoken);
        samples[1][k] = soft(r*duck+spoken);
        ++k;
    }
}
