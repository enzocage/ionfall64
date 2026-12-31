; Dedicated 6502 on the quad SID board. The 200 Hz Blood tracker writes
; shadow registers; only this processor actually drives the four SID buses.
* = $1000
start   sei
        cld
poll    lda $02
        beq poll
        lda #0
        sta $02
        ldx #24
pump    lda $0400,x
        sta $d400,x
        lda $0420,x
        sta $d420,x
        lda $0440,x
        sta $d440,x
        lda $0460,x
        sta $d460,x
        dex
        bpl pump
        jmp poll
