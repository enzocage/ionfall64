; IONFALL replacement boot ROM. No Commodore ROM dump is needed.
; The LOAD sequence copies real code from a 33-bit expansion into C64 RAM.
.enc "screen"
* = $e000
start   sei
        cld
        ldx #$ff
        txs
        lda #$37
        sta $01
        lda #$2f
        sta $00
        lda #$7f
        sta $dc0d
        sta $dd0d
        lda #$03
        sta $dd02
        sta $dd00
        lda #0
        sta $d015
        sta $d01a
        sta $d011
        sta $dc02
        sta $dc03
        lda #$14
        sta $d018
        lda #$08
        sta $d016
        lda #6
        sta $d021
        lda #14
        sta $d020
        ldx #0
clear   lda #32
        sta $0400,x
        sta $0500,x
        sta $0600,x
        sta $0700,x
        lda #14
        sta $d800,x
        sta $d900,x
        sta $da00,x
        sta $db00,x
        inx
        bne clear
        lda #1
        sta $02a1
        lda $02a0
        bne load
        lda #$1b
        sta $d011
        ldx #0
print   lda message,x
        sta $0428,x
        inx
        cpx #endmsg-message
        bne print
        lda #$a0
        sta $04f0
        ldy #18
        jsr wait
        ldx #0
type    lda command,x
        sta $04f0,x
        lda #$a0
        sta $04f1,x
        ldy #2
        jsr wait
        inx
        cpx #endcmd-command
        bne type
        lda #32
        sta $04f0,x
        ldx #0
status  lda search,x
        sta $0540,x
        inx
        cpx #endsearch-search
        bne status
        ldy #11
        jsr wait
load    lda #0
        sta $de00
        sta $de01
        sta $de02
        sta $de03
        sta $fa
        lda #8
        sta $fb
        ldy #0
        ldx #0
        ; IO2 is a 256 byte window. Increment IO1 to switch pages.
page    stx $de00
        lda $02a0
        bne transfer
        txa
        and #$0f
        tay
        lda bars,y
        sta $d020
        ldy #0
transfer
        lda $df00,y
        sta ($fa),y
        iny
        bne transfer
        inc $fb
        inx
        cpx #$20
        bne page
        lda $02a0
        bne go
        lda #14
        sta $d020
        ldx #0
loaded  lda ready,x
        sta $0590,x
        inx
        cpx #endready-ready
        bne loaded
        ldy #12
        jsr wait
        ldx #0
run     lda execute,x
        sta $05b8,x
        inx
        cpx #3
        bne run
        ldy #8
        jsr wait
go      jmp $080d

wait    bit $d011
        bpl wait
lowbit  bit $d011
        bmi lowbit
        lda $dc00
        and #$10
        bne slow
        lda #1
        sta $02a0
slow    lda $02a0
        bne skip
        dey
        bne wait
skip    rts

bars    .byte 6,14,3,1,3,14,6,0,9,8,7,1,7,8,9,0
message .text "    **** commodore 64 basic v2 ****     "
        .text "                                        "
        .text " 64k ram system  38911 basic bytes free "
        .text "                                        "
        .text "ready."
endmsg
command .text 'load"ionfall",8,1'
endcmd
search  .text "searching for ionfall                   "
        .text "loading"
endsearch
ready   .text "ready."
endready
execute .text "run"
nmi     rti
* = $fffa
        .word nmi,start,nmi
