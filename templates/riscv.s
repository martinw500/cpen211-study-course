# ============================================================================
# CPEN 211 templates: RISC-V assembly for CPUlator (pick the RISC-V RV32 system)
# Paste the whole file, press Compile and Load, then Continue.
# The JTAG UART box should show:  sum=21 max=12 neg=1 len=5 fact=120 fib=55
# Copy any function you need. Every function follows the calling convention:
#   arguments in a0-a7, answer in a0, may change t0-t6 and a0-a7,
#   must give back s0-s11, sp and ra (save them on the stack if it changes them).
# ============================================================================

.equ LEDR_BASE,  0xFF200000      # red LEDs: write a bit pattern
.equ HEX_BASE,   0xFF200020      # HEX3..HEX0, 8 bits per digit; here 1 = segment ON (0x3f shows 0)
                                 # (the raw FPGA pins in SystemVerilog are the opposite: active-low)
.equ SW_BASE,    0xFF200040      # slide switches: read
.equ KEY_BASE,   0xFF200050      # pushbuttons: read, 1 = pressed
.equ JTAG_UART,  0xFF201000      # data register; control register is at +4
.equ MTIME_BASE, 0xFF202100      # mtime lo at +0, hi at +4; mtimecmp lo +8, hi +12
.equ SDRAM_END,  0x03FFFFFF

.data
array:   .word 5, -3, 12, 7, 0       # 5 words; element i is at array + 4*i
N:       .word 5
msg:     .asciz "Hello"              # .asciz adds the 0 byte at the end (.ascii does not)
copybuf: .space 16                   # 16 bytes of room
digits:  .byte 0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x67   # 7-seg codes 0-9 (1 = segment on)

.text
.global _start
_start:
        li    sp, SDRAM_END-3        # stack at the top of memory (word-aligned)

        # ---- call each example and print "name=value " ----
        la    a0, s_sum
        call  puts
        la    a0, array
        la    t0, N
        lw    a1, 0(t0)
        call  sum_array              # a0 = 5 - 3 + 12 + 7 + 0 = 21
        call  print_dec

        la    a0, s_max
        call  puts
        la    a0, array
        li    a1, 5
        call  max_array              # 12
        call  print_dec

        la    a0, s_neg
        call  puts
        la    a0, array
        li    a1, 5
        call  count_neg              # 1
        call  print_dec

        la    a0, s_len
        call  puts
        la    a0, msg
        call  strlen                 # 5
        call  print_dec

        la    a0, s_fact
        call  puts
        li    a0, 5
        call  fact                   # 120
        call  print_dec

        la    a0, s_fib
        call  puts
        li    a0, 10
        call  fib                    # 55
        call  print_dec

        li    a0, 10                 # '\n' (new line) is ASCII 10
        call  putchar

stop:   j     stop                   # bare metal: nothing to return to, so loop forever

.data
s_sum:  .asciz "sum="
s_max:  .asciz " max="
s_neg:  .asciz " neg="
s_len:  .asciz " len="
s_fact: .asciz " fact="
s_fib:  .asciz " fib="
.text

# ============================================================================
# PRINTING through the JTAG UART (ecall does NOT print in CPUlator)
# ============================================================================

# putchar(a0 = character). Waits until the UART has room (WSPACE, control bits 31-16).
putchar:
        li    t0, JTAG_UART
pc_wait:
        lw    t1, 4(t0)              # control register
        srli  t1, t1, 16             # WSPACE = free slots
        beq   t1, zero, pc_wait      # 0 = full: poll again
        sw    a0, 0(t0)              # send the character
        ret

# puts(a0 = address of a 0-terminated string). Calls putchar, so it saves ra and s0.
puts:
        addi  sp, sp, -8
        sw    ra, 4(sp)
        sw    s0, 0(sp)
        mv    s0, a0                 # s0 survives the calls to putchar
puts_loop:
        lbu   a0, 0(s0)              # load one byte (unsigned)
        beq   a0, zero, puts_done    # the 0 byte ends the string
        call  putchar
        addi  s0, s0, 1              # next byte
        j     puts_loop
puts_done:
        lw    s0, 0(sp)
        lw    ra, 4(sp)
        addi  sp, sp, 8
        ret

# print_dec(a0 = signed number). Prints it in decimal. No mul/div needed:
# for each power of ten, count how many times it can be subtracted.
print_dec:
        addi  sp, sp, -16
        sw    ra, 12(sp)
        sw    s0, 8(sp)
        sw    s1, 4(sp)
        sw    s2, 0(sp)
        mv    s0, a0
        bge   s0, zero, pd_pos
        li    a0, 45                 # '-' is ASCII 45
        call  putchar
        sub   s0, zero, s0           # make it positive
pd_pos:
        la    s1, pow10              # s1 walks the table 1000000000 ... 1
        li    s2, 0                  # s2 = 1 once a nonzero digit has printed
pd_next:
        lw    t1, 0(s1)              # t1 = this power of ten
        beq   t1, zero, pd_done      # table ends with 0
        li    t2, 0                  # t2 = digit
pd_sub:
        bltu  s0, t1, pd_digit
        sub   s0, s0, t1
        addi  t2, t2, 1
        j     pd_sub
pd_digit:
        li    t3, 1
        beq   t1, t3, pd_print       # always print the last digit (so 0 prints "0")
        bne   t2, zero, pd_print
        beq   s2, zero, pd_skip      # skip leading zeros
pd_print:
        li    s2, 1
        addi  a0, t2, 48             # digit -> ASCII ('0' is 48)
        call  putchar
pd_skip:
        addi  s1, s1, 4
        j     pd_next
pd_done:
        lw    s2, 0(sp)
        lw    s1, 4(sp)
        lw    s0, 8(sp)
        lw    ra, 12(sp)
        addi  sp, sp, 16
        ret

.data
pow10:  .word 1000000000, 100000000, 10000000, 1000000, 100000, 10000, 1000, 100, 10, 1, 0
.text

# ============================================================================
# ARRAYS, STRINGS, LOOPS (pure functions: no devices)
# ============================================================================

# sum_array(a0 = address, a1 = n) -> a0 = sum. Loop tested at the top, so n = 0 gives 0.
sum_array:
        li    t0, 0                  # i
        li    t1, 0                  # total
sa_loop:
        bge   t0, a1, sa_done        # while (i < n)
        lw    t2, 0(a0)              # t2 = a[i]
        add   t1, t1, t2
        addi  a0, a0, 4              # next word: +4 bytes
        addi  t0, t0, 1
        j     sa_loop
sa_done:
        mv    a0, t1
        ret

# max_array(a0 = address, a1 = n >= 1) -> a0 = largest (signed). Indexing style: a + 4*i.
max_array:
        lw    t3, 0(a0)              # best = a[0]
        li    t0, 1                  # i = 1
ma_loop:
        bge   t0, a1, ma_done
        slli  t1, t0, 2              # t1 = 4*i
        add   t1, a0, t1             # t1 = &a[i]
        lw    t2, 0(t1)
        ble   t2, t3, ma_skip        # if (a[i] > best)
        mv    t3, t2                 #     best = a[i]
ma_skip:
        addi  t0, t0, 1
        j     ma_loop
ma_done:
        mv    a0, t3
        ret

# count_neg(a0 = address, a1 = n) -> a0 = how many elements are < 0.
count_neg:
        li    t1, 0
cn_loop:
        beq   a1, zero, cn_done      # count n down to 0
        lw    t2, 0(a0)
        bge   t2, zero, cn_skip
        addi  t1, t1, 1
cn_skip:
        addi  a0, a0, 4
        addi  a1, a1, -1
        j     cn_loop
cn_done:
        mv    a0, t1
        ret

# strlen(a0 = address of 0-terminated string) -> a0 = number of characters.
strlen:
        mv    t0, a0
sl_loop:
        lbu   t1, 0(t0)
        beq   t1, zero, sl_done
        addi  t0, t0, 1
        j     sl_loop
sl_done:
        sub   a0, t0, a0             # end address - start address
        ret

# strcpy(a0 = destination, a1 = source). Copies the bytes and the final 0.
strcpy:
sc_loop:
        lbu   t0, 0(a1)
        sb    t0, 0(a0)
        beq   t0, zero, sc_done
        addi  a0, a0, 1
        addi  a1, a1, 1
        j     sc_loop
sc_done:
        ret

# abs(a0) -> |a0|.    min(a0, a1) -> smaller (signed). if/else patterns.
abs:
        bge   a0, zero, abs_done
        sub   a0, zero, a0
abs_done:
        ret

min:
        blt   a0, a1, min_done       # if (a0 < a1) keep a0
        mv    a0, a1                 # else take a1
min_done:
        ret

# fact(a0 = n) -> n!  RECURSIVE: saves ra and n on the stack for each call.
fact:
        addi  sp, sp, -8
        sw    ra, 4(sp)
        sw    a0, 0(sp)              # keep n: the call below changes a0
        li    t0, 1
        bgt   a0, t0, fact_rec       # base case: n <= 1 returns 1
        li    a0, 1
        j     fact_ret
fact_rec:
        addi  a0, a0, -1
        call  fact                   # a0 = (n-1)!
        lw    t0, 0(sp)              # t0 = n
        mv    t1, a0                 # multiply n * (n-1)! by repeated adding
        li    a0, 0
fact_mul:
        beq   t0, zero, fact_ret
        add   a0, a0, t1
        addi  t0, t0, -1
        j     fact_mul
fact_ret:
        lw    ra, 4(sp)
        addi  sp, sp, 8
        ret

# fib(a0 = n) -> the nth Fibonacci number (fib(0) = 0, fib(1) = 1). ITERATIVE.
fib:
        li    t0, 0                  # a = fib(0)
        li    t1, 1                  # b = fib(1)
fib_loop:
        beq   a0, zero, fib_done
        add   t2, t0, t1             # next = a + b
        mv    t0, t1
        mv    t1, t2
        addi  a0, a0, -1
        j     fib_loop
fib_done:
        mv    a0, t0
        ret

# ============================================================================
# BOARD DEVICES (memory-mapped I/O). Not called above; call them from _start.
# ============================================================================

# switches_to_leds(): copy the 10 switches onto the 10 red LEDs, forever.
switches_to_leds:
        li    t0, SW_BASE
        li    t1, LEDR_BASE
stl_loop:
        lw    t2, 0(t0)
        sw    t2, 0(t1)
        j     stl_loop

# show_digit(a0 = 0..9): show it on HEX0 using the digits table.
show_digit:
        la    t0, digits
        add   t0, t0, a0             # byte table: address = digits + a0
        lbu   t1, 0(t0)
        li    t2, HEX_BASE
        sw    t1, 0(t2)              # HEX0 is bits 6-0 (the 0s in bits 31-8 blank HEX3-1)
        ret

# wait_key0(): wait until KEY0 is pressed, then until it is released.
wait_key0:
        li    t0, KEY_BASE
wk_down:
        lw    t1, 0(t0)
        andi  t1, t1, 1              # bit 0 = KEY0
        beq   t1, zero, wk_down
wk_up:
        lw    t1, 0(t0)
        andi  t1, t1, 1
        bne   t1, zero, wk_up
        ret

# delay(a0 = ticks; mtime adds 1 every 10 ns, so 100000 = 1 ms, max about 42 s).
# Polls mtime. Unsigned (now - start) < ticks still works when mtime_lo wraps.
delay:
        li    t0, MTIME_BASE
        lw    t1, 0(t0)              # start = mtime_lo
dl_loop:
        lw    t2, 0(t0)              # now
        sub   t2, t2, t1
        bltu  t2, a0, dl_loop
        ret

# set_bit / clear_bit / toggle_bit on the LEDs: read, modify, write back.
# a0 = bit number.
led_set:
        li    t0, LEDR_BASE
        lw    t1, 0(t0)
        li    t2, 1
        sll   t2, t2, a0             # mask = 1 << n
        or    t1, t1, t2             # set:    | mask
        sw    t1, 0(t0)
        ret
led_clear:
        li    t0, LEDR_BASE
        lw    t1, 0(t0)
        li    t2, 1
        sll   t2, t2, a0
        not   t2, t2
        and   t1, t1, t2             # clear:  & ~mask
        sw    t1, 0(t0)
        ret
led_toggle:
        li    t0, LEDR_BASE
        lw    t1, 0(t0)
        li    t2, 1
        sll   t2, t2, a0
        xor   t1, t1, t2             # toggle: ^ mask
        sw    t1, 0(t0)
        ret
