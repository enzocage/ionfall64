; IONFALL cartridge payload. C64 BASIC line 10 SYS2061.
; Assemble with 64tass -a -B. The two screen/character pairs came from
; the supplied Sunriders demo. Only the game copy is replaced below.
.weak
native = 0
.endweak
.enc "screen"
* = $0801
        .word next
        .word 10
        .byte $9e
        .text "2061"
        .byte 0
next    .word 0
entry   sei
        cld
        lda #$35
        sta $01
        lda #$7f
        sta $dc0d
        sta $dd0d
.if native
        jsr native_start
.endif
intro_init
        lda #0
        sta $d020
        sta $d021
        sta $d011
        sta $d015
        sta $dc02
        sta $dc03
        sta $02a5
        sta $02a6
        sta $02a7
        lda #3
        sta $dd02
        sta $dd00
        lda $02a0
        cmp #1
        beq video
        lda $02a2
        and #1
        beq use_one
        lda #$14
        ldx #$18
        bne copy
; VIC sees character ROM, not RAM, at $1800. Copy this charset to $2800.
use_one ldx #0
movecs
.for j := 0, j < 5, j += 1
        lda $1800+j*256,x
        sta $2800+j*256,x
.endfor
        inx
        bne movecs
        lda #$10
        ldx #$1a
copy    stx $d018
        sta $f9
        lda #0
        sta $f8
        sta $fa
        sta $fc
        lda #$d8
        sta $fd
        lda #4
        sta $fb
        ldy #0
copy1   lda ($f8),y
        sta ($fa),y
        cmp #$40
        lda #1
        bcc single
        lda #9
single  sta ($fc),y
        iny
        bne copy1
        inc $f9
        inc $fb
        inc $fd
        lda $fb
        cmp #8
        bne copy1
        ; Replace the two credit lines and the space prompt in screen RAM.
        lda $02a2
        and #1
        beq one_text
        ldx #39
two_line
        lda gamename,x
        sta $0400+15*40,x
        lda subtitle,x
        sta $0400+18*40,x
        lda press,x
        sta $0400+20*40,x
        dex
        bpl two_line
        bmi sprites
one_text
        ldx #39
one_line
        lda gamename,x
        sta $0400+13*40,x
        lda subtitle,x
        sta $0400+16*40,x
        lda press,x
        sta $0400+18*40,x
        dex
        bpl one_line

sprites lda #0
        ldx #0
clear   sta $3000,x
        sta $3100,x
        sta $3200,x
        inx
        bne clear
        sta $d01c
        sta $d017
        sta $d01b
        lda #$e0
        sta $d010
        lda #$ff
        sta $d01d
        sta $d015
        ldx #7
setspr  txa
        clc
        adc #$c0
        sta $07f8,x
        lda #1
        sta $d027,x
        dex
        bpl setspr
        ldx #14
posspr  lda locations,x
        sta $d000,x
        lda #241
        sta $d001,x
        dex
        dex
        bpl posspr
        lda #$18
        sta $d016
        lda #$1b
        sta $d011
        lda #2
        sta $02a1
        lda #0
        sta phase
        sta fine
        sta letter
        sta elapsed
        sta high
intro   jsr top
.if native
        jsr tune
.endif
        lda #14
        sta $d022
        lda #6
        sta $d023
        ldx #0
        ldy #82
stripe  cpy $d012
        bne stripe
        lda table1,x
        sta $d023
        lda table2,x
        sta $d022
        iny
        iny
        inx
        cpx #40
        bcc stripe
        inc phase
        lda phase
        cmp #3
        bcc scroller
        lda #0
        sta phase
        lda table1
        pha
        ldx #0
rotate1 lda table1+1,x
        sta table1,x
        inx
        cpx #39
        bne rotate1
        pla
        sta table1+39
        lda table2+38
        pha
        ldx #38
rotate2 lda table2-1,x
        sta table2,x
        dex
        bne rotate2
        pla
        sta table2

scroller
        lda #252
wait252 cmp $d012
        bne wait252
        ldx #0
shift   clc
.for j := 8, j >= 0, j -= 1
        rol $3002+j*64,x
        rol $3001+j*64,x
        rol $3000+j*64,x
.endfor
        inx
        inx
        inx
        cpx #24
        bne shift
        inc fine
        lda fine
        and #7
        bne input
        ldy letter
        lda words,y
        asl
        asl
        asl
        sta $f8
        lda #$18
        adc #0
        sta $f9
        ldy #7
        ldx #21
glyph   lda ($f8),y
        sta $3200,x
        dex
        dex
        dex
        dey
        bpl glyph
        inc letter
        lda letter
        cmp #end-words
        bcc input
        lda #0
        sta letter
input   inc $02a5
        jsr readjoy
        and #$10
        bne video
        ; C64 space bar uses CIA-1 column 7, row 4.
        lda #$7f
        sta $dc00
        lda #$ff
        sta $dc02
        lda $dc01
        and #$10
        pha
        lda #0
        sta $dc02
        pla
        beq video
        inc elapsed
        bne notyet
        inc high
notyet  lda $02a0
        cmp #2
        beq intro
        lda high
        bne video
        lda elapsed
        cmp #188
        bcc intro

; Bank 1, bitmap at $6000, screen at $4400. Host DMA is allowed only at
; frame boundaries. D016 splits the multicolor view from the hires HUD.
video
.if native
        jmp portrait
.else
        lda #0
        sta $d011
        sta $d015
        sta $d01d
        sta $d010
        sta $d01b
        sta $d020
        sta $d021
        lda #2
        sta $dd00
        lda #$18
        sta $d018
        sta $d016
        lda #$3b
        sta $d011
        ; Two real hires sprites keep the reticle clear of color clashes.
        ldx #63
reticle lda cross,x
        sta $4800,x
        lda outline,x
        sta $4840,x
        dex
        bpl reticle
        lda #$20
        sta $47f8
        sta $47fa
        lda #$21
        sta $47f9
        sta $47fb
        lda #172
        sta $d000
        sta $d002
        sta $d004
        sta $d006
        sta $d005
        sta $d007
        lda #0
        sta $d028
        sta $d02a
        sta $d01c
        lda #3
        sta $02a1
vloop   jsr top
        lda #10
sample  cmp $d012
        bne sample
        lda #$18
        sta $d016
        inc $02a5
        jsr readjoy
        lda $dc01
        eor #$ff
        and #$1f
        sta $02a7
        ; One two-layer sight per player. In a duel both sprites in
        ; the second pair use the same patterns as the first pair.
        ldy #0
        ldx #128
        lda $02a3
        cmp #2
        bne first
        ldx #84
        lda $02a8
        beq first
        sta $d029
        ldy #12
first   stx $d001
        stx $d003
        lda $02a4
        beq hidden
        sta $d027
        iny
        iny
        iny
hidden  sty $d015
        lda $02a3
        beq vloop
        lda #226
split   cmp $d012
        bne split
        ldy #10
late    dey
        bne late
        lda #8
        sta $d016
        jmp vloop

.endif
top     bit $d011
        bpl top
raster  bit $d011
        bmi raster
        rts
readjoy lda $dc00
        eor #$ff
        and #$1f
        sta $02a6
        rts

phase   .byte 0
fine    .byte 0
letter  .byte 0
elapsed .byte 0
high    .byte 0
locations .byte 24,0,72,0,120,0,168,0,216,0,8,0,56,0,104,0
table1  .byte 5,5,5,5,5,5,5,5,11,11,11,11,11,11,11,11,2,2,2,2,2,2,2,2,6,6,6,6,6,6,6,6,9,9,9,9,9,9,9,9
table2  .byte 1,15,8,9,0,9,8,15,1,15,14,6,0,6,14,15,1,15,10,2,0,2,10,15,1,15,12,11,0,11,12,15,1,15,13,5,0,5,13,15
gamename .text "               ionfall 64               "
.if native
subtitle .text "        null orbit * pal sid mix        "
press    .text "          space fuers titelbild         "
words    .text "ionfall 64    *    sunriders gruessen alle c64 fans !    musik  *  null orbit    ein sid. drei stimmen.    drueck space fuer das titelbild und dann nochmal fuer das zweite intro !           "
.else
subtitle .text "       4 sid  *  8 gb  *  120 hz        "
press    .text "          space fuer die arena          "
words    .text "ionfall 64    *    sunriders gruessen alle c64 fans !    6510 an bord.    blood im turbo.    vier sids auf anschlag.    hol dir den kern und ab aufs sprungpad !                "
.endif
end
.if !native
cross
        .byte $00,$00,$00,$00,$00,$00,$00,$00,$00,$00,$18,$00,$00,$18,$00,$00
        .byte $18,$00,$00,$18,$00,$00,$00,$00,$00,$00,$00,$00,$00,$00,$1e,$18
        .byte $78,$00,$00,$00,$00,$00,$00,$00,$00,$00,$00,$18,$00,$00,$18,$00
        .byte $00,$18,$00,$00,$18,$00,$00,$00,$00,$00,$00,$00,$00,$00,$00,$00
outline
        .byte $00,$00,$00,$00,$00,$00,$00,$3c,$00,$00,$3c,$00,$00,$3c,$00,$00
        .byte $3c,$00,$00,$3c,$00,$00,$3c,$00,$00,$00,$00,$3f,$3c,$fc,$3f,$3c
        .byte $fc,$3f,$3c,$fc,$00,$00,$00,$00,$3c,$00,$00,$3c,$00,$00,$3c,$00
        .byte $00,$3c,$00,$00,$3c,$00,$00,$3c,$00,$00,$00,$00,$00,$00,$00,$00
.endif
* = $1000
.binary "../assets/sr1.screen"
* = $1400
.binary "../assets/sr2.screen"
* = $1800
.binary "../assets/sr1.charset"
* = $2000
.binary "../assets/sr2.charset"
.if native
.include "classic.asm"
.endif
