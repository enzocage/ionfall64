// Optional local PSID player. The tune runs in an isolated 64 KiB CPU with
// a fixed per-sample cycle budget. Nothing it writes can touch game memory.
static struct {
    m6502_t cpu;
    uint64_t pins;
    uint8_t ram[65536];
    uint16_t play, second, timer;
    int state, period, remaining, watchdog;
    bool running, cia;
} tune;

uint8_t *OUT(song_memory)(void) { return tune.ram; }
int OUT(song_state)(void) { return tune.state; }

static void invoke(uint16_t address, uint8_t number) {
    // Emulate a call with a sentinel return to $ffff on the 6502 stack.
    tune.ram[0x01ff]=0xff;
    tune.ram[0x01fe]=0xfe;
    m6502_set_a(&tune.cpu,number);
    m6502_set_x(&tune.cpu,0);
    m6502_set_y(&tune.cpu,0);
    m6502_set_s(&tune.cpu,0xfd);
    m6502_set_p(&tune.cpu,M6502_IF|0x20);
    m6502_set_pc(&tune.cpu,address);
    tune.pins=M6502_SYNC|M6502_RW;
    M6502_SET_ADDR(tune.pins,address);
    M6502_SET_DATA(tune.pins,tune.ram[address]);
    tune.running=true;
    tune.watchdog=tune.state==1 ? CLOCK/4 : CLOCK/15;
}

void OUT(song_start)(uint16_t init, uint16_t play, int number, int clock, uint16_t second) {
    for (int i=0;i<2;i++) {
        m6581_reset(&chips[i]);
        chips[i].sample_counter=chips[2].sample_counter;
        dc[i]=0.0f;
    }
    tune.state=init ? 1 : 0;
    if (!init) return;
    tune.play=play;
    tune.second=second;
    tune.timer=0;
    tune.period=clock==0 ? 19656 : CLOCK/60;
    tune.cia=clock==1;
    tune.ram[0]=0x2f;
    tune.ram[1]=0x35;
    (void)m6502_init(&tune.cpu,&(m6502_desc_t){0});
    invoke(init,(uint8_t)number);
}

static inline void song_cycle(uint64_t bus[2]) {
    bus[0]=bus[1]=0;
    if (tune.state==2 && --tune.remaining<=0 && !tune.running) {
        tune.remaining=tune.period;
        invoke(tune.play,0);
    }
    if (!tune.running) return;
    if (--tune.watchdog<=0) {
        tune.state=-1;
        tune.running=false;
        return;
    }
    uint64_t p=m6502_tick(&tune.cpu,tune.pins);
    uint16_t a=M6502_GET_ADDR(p);
    if ((p&M6502_SYNC) && a==0xffff && tune.cpu.S==0xff) {
        tune.running=false;
        if (tune.state==1) {
            tune.state=2;
            tune.remaining=1;
        }
        return;
    }
    const bool io=(tune.ram[1]&4) && (tune.ram[1]&3);
    const int block=a&0xffe0;
    const bool right=tune.second && block==tune.second;
    const bool sid=io && (right || block==0xd400);
    if (p&M6502_RW) {
        uint8_t value=tune.ram[a];
        if (sid) {
            value=M6581_GET_DATA(_m6581_read(&chips[right ? 1 : 0],p));
        }
        M6502_SET_DATA(p,value);
    } else {
        const uint8_t value=M6502_GET_DATA(p);
        if (sid) {
            if (tune.second) {
                bus[right ? 1 : 0]=p|M6581_CS;
            } else {
                // Voice 1 is centred. Gate 2 and 3 on opposite chips.
                // Both oscillator sets keep running for sync and ring mod.
                bus[0]=bus[1]=p|M6581_CS;
                if ((a&31)==11) { M6502_SET_DATA(bus[1],value&0xfe); }
                if ((a&31)==18) { M6502_SET_DATA(bus[0],value&0xfe); }
            }
        } else if (io && tune.cia && (a==0xdc04 || a==0xdc05)) {
            tune.timer=a==0xdc04 ? (tune.timer&0xff00)|value : (tune.timer&255)|(value<<8);
            if (tune.timer>=2048) tune.period=tune.timer+1;
        } else {
            tune.ram[a]=value;
        }
    }
    tune.pins=p;
}
