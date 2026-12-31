// C64 S.A.M. by Mark Barton. See hardware/SPEECH.md for the source.
// S.A.M. disables VIC DMA while speaking, so run its code in an isolated
// 6502 context at the PAL audio clock. It temporarily owns SID number 4.
static struct {
    m6502_t cpu;
    uint64_t pins;
    uint8_t ram[65536], image[0x2820], line[256];
    int running, budget, writes, status, held;
    float bias, lowpass, charge, fade;
} sam;

uint8_t *OUT(sam_image)(void) { return sam.image; }
uint8_t *OUT(sam_line)(void) { return sam.line; }
int OUT(sam_active)(void) { return sam.running; }
int OUT(sam_writes)(void) { return sam.writes; }
int OUT(sam_error)(void) { return sam.status; }

static void reset_speech_sid(void) {
    m6581_reset(&chips[3]);
    chips[3].sample_counter=chips[2].sample_counter;
    dc[3]=0;
}

void OUT(sam_stop)(void) {
    if (sam.running) reset_speech_sid();
    sam.running=0;
}

void OUT(sam_say)(int length,int speed,int pitch,int throat,int mouth) {
    if (length<1 || length>200) return;
    memset(sam.ram,0,65536);
    memcpy(sam.ram+0x97e0,sam.image,sizeof(sam.image));
    memcpy(sam.ram+0x9a15,sam.line,length);
    sam.ram[0x9a15+length]=0x9b;
    sam.ram[0x9a0e]=(uint8_t)speed;
    sam.ram[0x9a0f]=(uint8_t)pitch;
    sam.ram[0x97e0]=(uint8_t)throat;
    sam.ram[0x97e1]=(uint8_t)mouth;
    sam.ram[0]=0x2f;
    sam.ram[1]=0x37;
    // JSR SetMouthThroat, JSR SAM_ML_entry. Stop on return to $0806.
    const uint8_t entry[]={0x20,0xe2,0x97,0x20,0x03,0x9a};
    memcpy(sam.ram+0x800,entry,sizeof(entry));
    sam.ram[0xfffc]=0;
    sam.ram[0xfffd]=8;
    sam.pins=m6502_init(&sam.cpu,&(m6502_desc_t){0});
    sam.writes=0;
    sam.status=0;
    sam.held=8;
    sam.bias=8;
    sam.charge=sam.lowpass=0;
    sam.budget=CLOCK*5;
    sam.running=1;
    reset_speech_sid();
}

static inline uint64_t speak_cycle(void) {
    uint64_t p=m6502_tick(&sam.cpu,sam.pins);
    uint16_t a=M6502_GET_ADDR(p);
    if (((p&M6502_SYNC) && a==0x806) || --sam.budget<=0) {
        sam.status=sam.budget<=0 ? -1 : sam.ram[0x9a14]==0xff ? 0 : 1+sam.ram[0x9a14];
        sam_stop();
        return 0;
    }
    uint64_t out=0;
    if (p&M6502_RW) {
        M6502_SET_DATA(p,sam.ram[a]);
    } else {
        const uint8_t data=M6502_GET_DATA(p);
        sam.ram[a]=data;
        if ((a&0xffe0)==0xd400) {
            out=p|M6581_CS;
            writes[3]++;
            if (a==0xd418) {
                sam.writes++;
                sam.held=data&15;
            }
        }
    }
    sam.pins=p;
    return out;
}

// chips models an ideal mixer without the early 6581's DC feedthrough.
// Integrate the four-bit volume DAC between sample boundaries, then apply
// AC coupling and an output low-pass. The writes come from the real CPU.
static inline float speak_sample(int cycles) {
    const float raw=sam.charge/(float)cycles;
    sam.charge=0;
    sam.bias+=(raw-sam.bias)*0.012f;
    sam.lowpass+=((raw-sam.bias)-sam.lowpass)*0.51f;
    return sam.lowpass*0.112f;
}
