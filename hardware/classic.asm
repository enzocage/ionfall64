; Native PAL edition. All work after SYS 2061 takes place on a stock 6510.
; Space or joystick 2 fire alternates between the cover and both logos.
.weak
soundfile = 0
.endweak
* = $3400
native_start
.if !soundfile
        lda #0
        sta $02a2
        sta $d01a
        lda $dc0d
        lda $dd0d
        lda #<no_nmi
        sta $fffa
        lda #>no_nmi
        sta $fffb
        lda #2
        sta $02a0
.endif
        lda #0
        ldx #24
sidzero sta $d400,x
        dex
        bpl sidzero
        lda #4
        sta $d405
        lda #$93
        sta $d406
        lda #$16
        sta $d40c
        lda #$76
        sta $d40d
        lda #$73
        sta $d417
        lda #$1f
        sta $d418
        lda #0
        sta $f6
        sta tick
        sta waveptr
        lda #>sequence
        sta $f7
        rts
.if !soundfile
no_nmi  rti

; Read port 2 and space with no dependency on the KERNAL.
pressed jsr readjoy
        and #$10
        bne down
        lda #$7f
        sta $dc00
        lda #$ff
        sta $dc02
        lda $dc01
        pha
        lda #0
        sta $dc02
        pla
        eor #$ff
        and #$10
down    rts

portrait
        lda #0
        sta $d011
        sta $d015
        sta $d01d
        lda #2
        sta $dd00
        lda #$18
        sta $d018
        sta $d016
        ldx #0
colors
.for j := 0, j < 4, j += 1
        lda $4000+j*256,x
        sta $d800+j*256,x
.endfor
        inx
        bne colors
        lda #$3b
        sta $d011
        lda #4
        sta $02a1
release jsr nextbeat
        bne release
picture jsr nextbeat
        beq picture
again   jsr nextbeat
        bne again
        lda $02a2
        eor #1
        sta $02a2
        jmp intro_init
nextbeat
        jsr top
        jsr tune
        inc $02a5
        jmp pressed
.endif

; Each row uses eight bytes. Cycle through six register sets per row.
tune    ldx tick
        bne play
        ldy #0
        lda ($f6),y
        sta $d400
        iny
        lda ($f6),y
        sta $d401
        iny
        lda ($f6),y
        sta bassgate
        iny
        lda ($f6),y
        sta basswave
        iny
        lda ($f6),y
        sta $d407
        iny
        lda ($f6),y
        sta $d408
        iny
        lda ($f6),y
        sta leadgate
        iny
        lda ($f6),y
        sta drum
        clc
        lda $f6
        adc #8
        sta $f6
        bcc play
        inc $f7
        lda $f7
        cmp #>seq_end
        bne play
        lda #>sequence
        sta $f7
play    lda cutofflo,x
        sta $d415
        lda cutoffhi,x
        sta $d416
        ldy waveptr
        lda basspw,y
        sta $d402
        lda basspw+128,y
        sta $d403
        lda basspw+256,y
        sta $d409
        lda basspw+384,y
        sta $d40a
        iny
        tya
        and #127
        sta waveptr
        lsr bassgate
        lda basswave
        adc #0
        sta $d404
        lsr leadgate
        lda #$40
        adc #0
        sta $d40b
        txa
        clc
        adc drum
        tay
        lda drumlo,y
        sta $d40e
        lda drumhi,y
        sta $d40f
        lda drumad,y
        sta $d413
        lda drumsr,y
        sta $d414
        lda drumctl,y
        sta $d412
        inx
        cpx #6
        bcc nextick
        ldx #0
nextick stx tick
        rts
tick    .byte 0
bassgate .byte 0
basswave .byte 0
leadgate .byte 0
waveptr .byte 0
drum    .byte 0

* = $3800
drumlo   .binary "../build/classic.tables"
drumhi   = drumlo+24
drumctl  = drumlo+48
drumad   = drumlo+72
drumsr   = drumlo+96
cutofflo = drumlo+120
cutoffhi = drumlo+126
basspw   = drumlo+132
.if !soundfile
* = $4000
.binary "../build/classic.koala", 9000, 1000
* = $4400
.binary "../build/classic.koala", 8000, 1000
.endif
* = $5000
sequence .binary "../build/classic.rows"
seq_end
.if !soundfile
* = $6000
.binary "../build/classic.koala", 0, 8000
.endif
