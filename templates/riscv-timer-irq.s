# ============================================================================
# CPEN 211 template: a timer interrupt in RISC-V assembly (CPUlator, RISC-V RV32)
# This is Lecture 18's example (slides 22-28), put together as one program.
# Every 100 ms the timer interrupts; the ISR adds 1 to `counter`; main shows it on the LEDs.
# The order that matters: set up the device, then the CPU (master switch on LAST).
# ============================================================================
.equ LEDR_BASE,   0xFF200000
.equ MTIMER_BASE, 0xFF202100     # +0 mtime lo, +4 mtime hi, +8 mtimecmp lo, +12 mtimecmp hi
.equ SDRAM_END,   0x03FFFFFF

.text
.global _start
# ---- Part 1: main program ----
_start:      li     sp, SDRAM_END-3
             li     a0, 10000000        # 10M ticks of 10 ns = 100 ms
             jal    setup_mtimer        # set up the device
             li     a0, 0x00080         # mie bit 7 = machine timer interrupt
             jal    setup_cpu_irqs      # set up the CPU

main:        # t0, t1 in the loop are safe: the handler saves what it uses
             la     t0, counter
             la     t1, LEDR_BASE
loop:        lw     t2, 0(t0)           # read counter (the ISR changes it)
             sw     t2, 0(t1)           # show it on the LEDs
             j      loop

# ---- Part 2: CPU setup (the safe order) ----
setup_cpu_irqs:
             csrci  mstatus, 0x8        # 1. master interrupt switch OFF (mstatus bit 3)
             la     t0, handler
             csrw   mtvec, t0           # 2. install the handler's address
             csrr   t0, mie             # 3. read the enables that are on...
             csrc   mie, t0             #    ...and clear them all
             csrs   mie, a0             # 4. enable only the ones in a0
             csrsi  mstatus, 0x8        # 5. master switch ON, last
             ret

# ---- Part 3: device setup ----
setup_mtimer:
             la     t0, MTIMER_BASE
             sw     a0, 8(t0)           # mtimecmp lo = period
             sw     x0, 12(t0)          # mtimecmp hi = 0
             sw     x0, 0(t0)           # mtime lo = 0
             sw     x0, 4(t0)           # mtime hi = 0
             ret

# ---- Part 4: the exception handler: save, find the cause, call the ISR, restore, mret ----
handler:     addi   sp, sp, -12
             sw     ra, 8(sp)           # it interrupts ANY instruction, so it must
             sw     t1, 4(sp)           # save every register it changes
             sw     t0, 0(sp)
             csrr   t0, mcause          # why are we here?
chk_mtimer:  li     t1, 0x80000007      # top bit 1 = interrupt; 7 = machine timer
             bne    t0, t1, chk_next
             jal    MTIMER_ISR
             j      handler_end
chk_next:    # check other causes here (e.g. KEY interrupt = 0x80000012 = IRQ 18)
handler_end: lw     t0, 0(sp)
             lw     t1, 4(sp)
             lw     ra, 8(sp)
             addi   sp, sp, 12
             mret                       # back to the interrupted instruction (mepc)

# ---- Part 5: the timer ISR: remove the cause, then do the job ----
MTIMER_ISR:  la     t0, MTIMER_BASE
             sw     x0, 0(t0)           # mtime = 0, so mtime < mtimecmp again:
             sw     x0, 4(t0)           # the request goes away (lecture's simple way)
             la     t0, counter
             lw     t1, 0(t0)
             addi   t1, t1, 1           # counter++
             sw     t1, 0(t0)
             ret

.data
counter:     .word 0
