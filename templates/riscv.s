# ============================================================================
# CPEN 211: the course's RISC-V examples as one program for CPUlator
# (pick the RISC-V RV32 system, paste, Compile and Load, then Continue).
# It prints "CPEN 211", shows 21 (the array sum) on LEDR, then 120 (5!),
# writes 211 on HEX2..HEX0, and then copies the switches to the LEDs forever.
# ============================================================================

# Lecture 14: device addresses (from address_map_niosv.s)
.equ LEDR_BASE,       0xFF200000
.equ HEX3_HEX0_BASE,  0xFF200020
.equ SW_BASE,         0xFF200040
.equ KEY_BASE,        0xFF200050      # KEY[1:0]: 1 = pressed
.equ JTAG_UART_BASE,  0xFF201000
.equ SDRAM_END,       0x03FFFFFF

# Lecture 14: 7-segment patterns, 1 = segment on (CPUlator / the board's computer)
.equ DIGIT1, 0x06
.equ DIGIT2, 0x5b

.data
array:  .word 5, -3, 12, 7, 0         # element i is at array + 4*i
N:      .word 5
S:      .ascii "CPEN 211\n"           # .ascii has no 0 at the end, so T marks the end
T:

.text
.global _start
_start:
        li    sp, SDRAM_END-3         # the stack starts at the top of memory

# ---- Lecture 14: print a string through the JTAG UART, waiting for space ----
        li    t0, JTAG_UART_BASE
        la    t2, S                   # t2 walks through the string
        la    t1, T                   # stop when t2 reaches T
wait_space:
        lw    t3, 4(t0)               # read the control register
        srli  t3, t3, 16              # WSPACE = bits 31-16 = room left
        beq   t3, zero, wait_space    # no room: ask again
        lb    t3, 0(t2)               # read a character
        sw    t3, 0(t0)               # send it
        addi  t2, t2, 1
        blt   t2, t1, wait_space      # next character

# ---- a loop over an array, as a function: a0 = sum_array(array, N) ----
        la    a0, array
        la    t0, N
        lw    a1, 0(t0)
        call  sum_array               # a0 = 5 - 3 + 12 + 7 + 0 = 21
        li    t0, LEDR_BASE
        sw    a0, 0(t0)               # show it on the red LEDs
        call  delay

# ---- a recursive function, using the stack: a0 = fact(5) ----
        li    a0, 5
        call  fact                    # a0 = 120
        li    t0, LEDR_BASE
        sw    a0, 0(t0)
        call  delay

# ---- Lecture 14: 211 on the HEX displays (8 bits per digit, HEX0 lowest) ----
        li    t0, HEX3_HEX0_BASE
        li    t1, DIGIT2*256*256 + DIGIT1*256 + DIGIT1
        sw    t1, 0(t0)

# ---- Lecture 14: copy the switches to the LEDs, forever ----
        li    t0, SW_BASE
        li    t2, LEDR_BASE
loop:   lw    t1, 0(t0)
        sw    t1, 0(t2)
        j     loop

# ============================================================================
# Functions. Arguments arrive in a0, a1, ...; the answer goes back in a0.
# ============================================================================

# sum_array(a0 = address of the array, a1 = number of elements)
sum_array:
        li    t0, 0                   # sum = 0
        li    t1, 0                   # i = 0
sa_loop:
        bge   t1, a1, sa_done         # i >= n: stop (also right when n = 0)
        slli  t2, t1, 2               # byte offset = 4*i
        add   t2, a0, t2              # address of array[i]
        lw    t3, 0(t2)
        add   t0, t0, t3              # sum += array[i]
        addi  t1, t1, 1               # i++
        j     sa_loop
sa_done:
        mv    a0, t0
        ret

# fact(a0 = n): n! = n * fact(n-1), and fact(n) = 1 when n <= 1.
# It calls itself, so it must save ra (and its n) on the stack first.
fact:
        addi  sp, sp, -8              # make room for 2 words
        sw    a0, 4(sp)               # save n
        sw    ra, 0(sp)               # save the return address
        li    t0, 1
        bgt   a0, t0, f_else          # n > 1: recurse
        li    a0, 1                   # n <= 1: answer 1
        addi  sp, sp, 8
        ret
f_else:
        addi  a0, a0, -1
        call  fact                    # a0 = fact(n-1)
        lw    t1, 4(sp)               # n back
        lw    ra, 0(sp)               # return address back
        addi  sp, sp, 8
        mul   a0, t1, a0              # n * fact(n-1)
        ret

# Lecture 14: delay loop: 30 million instructions, about 1.5 s in CPUlator, 0.3 s on the board.
delay:
        li    t3, 10000000
d_loop: nop
        addi  t3, t3, -1
        bgt   t3, zero, d_loop
        ret
