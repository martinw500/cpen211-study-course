# The exception handler

By the end of this lesson you can write a handler that saves every register it touches, reads the cause, calls the right interrupt service routine, restores everything and returns, and explain why it may change nothing the main program can see.

## Step 1: Every register belongs to the main program

`mtvec` holds one address, so one handler receives every exception. Its job (Lecture 18, slide 26): find the cause, call the matching **interrupt service routine** (ISR, the code for one device), and go back.

An ordinary function may change `t` and `a` registers freely, because its caller agreed to that ([Who may change which register: the calling convention](#/m5-fn-2)). The caller knew a `call` was coming. An interrupt has no caller. It lands between *any* two instructions of the main program, which made no deal with anyone. A trace:

```text
main:  li  t0, 5          t0 = 5
       ---- timer interrupt; the handler does csrr t0, mcause and returns ----
       add t1, t0, t0     t0 is now 0x80000007, so t1 = 0x0000000E, not 10
```

The main program did nothing wrong, and its answer is still wrong. In the instructor's words: "All the registers belong to the main program, all of them. The exception handler can't use any of them unless it saves them before modifying and then restores them on going back." So the handler pushes every register it will use onto the stack first and pops them all before `mret`, as in [The stack](#/m5-fn-3).

```quiz
An ordinary function may overwrite `t0` without saving it. Why may an exception handler not do the same?

- [ ] The handler runs in machine mode, and machine mode is not allowed to write `t` registers. :: Machine mode may write any register. The rule comes from who owns the values, not from privilege.
- [ ] The CPU copies all registers into `mepc` on entry, and a changed `t0` makes the copy wrong. :: `mepc` holds one address, the return point. No registers are copied for you.
- [x] No one called the handler, so the interrupted code expects `t0` to be unchanged.
- [ ] `t0` is used by the hardware to hold the cause, so the handler must leave it alone. :: The cause is in `mcause`, a CSR. The hardware does not touch `t0`.

> A function's caller chose to make the call and knows `t` registers may change. The main program never chose to be interrupted, and the interrupt can arrive between any two of its instructions. So the handler must hand back every register exactly as it found it.
```

The code blocks run in RARS, so they use the `u` names: `utvec`, `ucause`, `uepc`, `uie`, `uip` and `uret` stand for `mtvec`, `mcause`, `mepc`, `mie`, `mip` and `mret` on the board. The check fires an interrupt exactly where it wants by setting bit 0 of `uip`. That is RARS's software interrupt, its stand-in for storing 1 to the board's `msip`. (On the board, `mip` itself is read-only.) `install` (given) does the safe setup from [Control registers and how to set them](#/m6-irq-2) and enables that interrupt.

```code
title: Save before you touch
lang: riscv
hint: Press Check. `count` is right, but the `t0` and `t1` cases fail: the main program's values are gone.
hint: At the top, make room for two words on the stack and store `t0` and `t1`. Before `uret`, load them back and give the room back.
hint: Top: `addi sp, sp, -8`, `sw t0, 0(sp)`, `sw t1, 4(sp)`. Before `uret`: `lw t1, 4(sp)`, `lw t0, 0(sp)`, `addi sp, sp, 8`.
`tick_handler` counts interrupts but destroys `t0` and `t1`. Make it save and restore them so that the main program sees no change.

~~~starter
.data
count: .word 0

.text
install:                    # given: safe setup, software interrupt enabled
  csrci ustatus, 1
  la    t0, tick_handler
  csrrw zero, utvec, t0
  csrsi uie, 1
  csrsi ustatus, 1
  ret

tick_handler:
  la   t0, count
  lw   t1, 0(t0)
  addi t1, t1, 1
  sw   t1, 0(t0)
  uret
~~~
~~~check
case: the handler ran once
  call install
  csrsi uip, 1
  la t0, count
  lw a0, 0(t0)
expect a0 = 1
case: t0 = 77 and t1 = 88 survive the interrupt
  call install
  li t0, 77
  li t1, 88
  csrsi uip, 1
  mv a1, t0
  mv a2, t1
expect a1 = 77
expect a2 = 88
case: sp is back where it was
  call install
  mv s11, sp
  csrsi uip, 1
  sub a3, sp, s11
expect a3 = 0
~~~
~~~solution
.data
count: .word 0

.text
install:                    # given: safe setup, software interrupt enabled
  csrci ustatus, 1
  la    t0, tick_handler
  csrrw zero, utvec, t0
  csrsi uie, 1
  csrsi ustatus, 1
  ret

tick_handler:
  addi sp, sp, -8
  sw   t0, 0(sp)
  sw   t1, 4(sp)
  la   t0, count
  lw   t1, 0(t0)
  addi t1, t1, 1
  sw   t1, 0(t0)
  lw   t1, 4(sp)
  lw   t0, 0(sp)
  addi sp, sp, 8
  uret
~~~
```

## Step 2: Lecture 18's handler, line by line

Here is slide 26, the handler for the machine timer, with notes:

```asm
handler:     addi sp, sp, -12        # room for 3 words
             sw   ra, 8(sp)          # save ra: the jal below overwrites it
             sw   t1, 4(sp)          # save t1 and t0: we use them
             sw   t0, 0(sp)
             csrr t0, mcause         # what happened?
chk_mtimer:  li   t1, 0x80000007     # machine timer cause
             bne  t0, t1, chk_next   # not the timer? check the next cause
             jal  MTIMER_ISR         # the timer: run its ISR
             j    handler_end
chk_next:    # (a compare for each other expected cause goes here)
handler_end: lw   t0, 0(sp)          # restore all three
             lw   t1, 4(sp)
             lw   ra, 8(sp)
             addi sp, sp, 12
             mret                    # PC <- mepc
```

The middle is a chain of compares, one per device, like an `if ... else if` chain ([Labels and branches: if](#/m5-br-1)). The first four and last five lines are the save and restore. Why save `ra`? The main program may be in the middle of a function, with its return address in `ra`, and `jal MTIMER_ISR` writes a new address into `ra` ([Functions that call functions](#/m5-fn-4)).

```quiz
Slide 26's handler must also call a KEY ISR, and that needs `t2` as well. It now saves `ra`, `t0`, `t1` and `t2`. How many bytes must the first `addi` reserve? Type a number.

= 16
hint: Each register is one word.
hint: Four registers of 4 bytes each.

> Four words of 4 bytes: `addi sp, sp, -16`, with the four saves at offsets 0, 4, 8 and 12, and `addi sp, sp, 16` at the end.
```

Below is the same shape in RARS. In RARS the software interrupt's cause is 0x80000000 (number 0), where the board's `msip` gives 0x80000003. The given ISR is an ordinary function that ends in `ret`, so the handler reaches it with `jal`, which changes `ra`.

```code
title: Save ra too
lang: riscv
hint: Press Check. The `ra` case fails: after the interrupt, `ra` points into the handler.
hint: Make the frame 12 bytes (one more word) and save `ra` at `8(sp)` like slide 26, then restore it before `uret`. With only 8 bytes, `8(sp)` is the main program's stack, not yours.
hint: Top: `addi sp, sp, -12`, `sw ra, 8(sp)`, `sw t1, 4(sp)`, `sw t0, 0(sp)`. End: `lw t0, 0(sp)`, `lw t1, 4(sp)`, `lw ra, 8(sp)`, `addi sp, sp, 12`, `uret`.
`handler` calls `swi_isr` with `jal`, but it saves only `t0` and `t1`. Fix it so the main program's `ra` survives as well.

~~~starter
.data
count: .word 0

.text
install:                    # given: safe setup, software interrupt enabled
  csrci ustatus, 1
  la    t0, handler
  csrrw zero, utvec, t0
  csrsi uie, 1
  csrsi ustatus, 1
  ret

swi_isr:                    # given: the ISR, an ordinary function
  la   t0, count
  lw   t1, 0(t0)
  addi t1, t1, 1
  sw   t1, 0(t0)
  ret

handler:
  addi sp, sp, -8
  sw   t1, 4(sp)
  sw   t0, 0(sp)
  csrr t0, ucause
  li   t1, 0x80000000       # software interrupt in RARS
  bne  t0, t1, h_end
  jal  swi_isr
h_end:
  lw   t0, 0(sp)
  lw   t1, 4(sp)
  addi sp, sp, 8
  uret
~~~
~~~check
case: the ISR ran once
  call install
  csrsi uip, 1
  la t0, count
  lw a0, 0(t0)
expect a0 = 1
case: ra survives the interrupt
  call install
  mv s1, ra
  csrsi uip, 1
  sub a1, ra, s1
expect a1 = 0
case: t0 = 5 and t1 = 6 survive
  call install
  li t0, 5
  li t1, 6
  csrsi uip, 1
  mv a2, t0
  mv a3, t1
expect a2 = 5
expect a3 = 6
case: sp is back where it was
  call install
  mv s11, sp
  csrsi uip, 1
  sub a4, sp, s11
expect a4 = 0
case: the main program's own stack word (99) is untouched
  call install
  addi sp, sp, -4
  li t3, 99
  sw t3, 0(sp)
  csrsi uip, 1
  lw a5, 0(sp)
  addi sp, sp, 4
expect a5 = 99
~~~
~~~solution
.data
count: .word 0

.text
install:                    # given: safe setup, software interrupt enabled
  csrci ustatus, 1
  la    t0, handler
  csrrw zero, utvec, t0
  csrsi uie, 1
  csrsi ustatus, 1
  ret

swi_isr:                    # given: the ISR, an ordinary function
  la   t0, count
  lw   t1, 0(t0)
  addi t1, t1, 1
  sw   t1, 0(t0)
  ret

handler:
  addi sp, sp, -12
  sw   ra, 8(sp)
  sw   t1, 4(sp)
  sw   t0, 0(sp)
  csrr t0, ucause
  li   t1, 0x80000000       # software interrupt in RARS
  bne  t0, t1, h_end
  jal  swi_isr
h_end:
  lw   t0, 0(sp)
  lw   t1, 4(sp)
  lw   ra, 8(sp)
  addi sp, sp, 12
  uret
~~~
```

## Step 3: Where to come back to

`mret` returns to the address in `mepc`. What that address is depends on the kind of exception:

- An **interrupt** arrives *between* instructions. The instruction before it has finished, so `mepc` already holds the next one to run. Return there unchanged.
- A **trap** comes from an instruction that could not finish. `mepc` holds the address of *that* instruction. Return there and it runs again, and traps again, forever. So for a trap the handler adds 4 to `mepc`, to skip the instruction. (For an `ecall` it also does the service before skipping. A real system might instead fix the problem or stop the program; this course just skips.)

```text
0x400020  lw  t1, 2(t2)    misaligned: trap, mepc = 0x400020
0x400024  li  a1, 5        handler sets mepc = 0x400024, mret lands here

0x400040  add t3, t3, t4   finishes; timer interrupt taken, mepc = 0x400044
0x400044  li  a0, 7        mret lands here with no change
```

```quiz
A handler adds 4 to `mepc` for every exception, interrupts included. A timer interrupt arrives just before `li a0, 7` runs. What goes wrong?

- [ ] Nothing: one wasted word is skipped, and the program carries on as before. :: `mepc` points at `li a0, 7` itself, a real instruction of the main program, and that is what is skipped.
- [x] `li a0, 7` never runs: the main program loses one instruction and goes on with a wrong `a0`.
- [ ] The interrupt is taken again and again, since the main program never gets past that point. :: That is what happens to a trap *without* the +4. Here the PC moves on, too far.
- [ ] The CPU refuses the new `mepc`, since `mret` may only return to the address the hardware saved. :: `mepc` is an ordinary CSR that the handler may write. `mret` jumps to whatever is in it.

> For an interrupt, `mepc` already points at the next instruction to run. Adding 4 jumps over it. The skip is silent: no error, just a missing instruction and a wrong result later.
```

```code
title: Step past the trap
lang: riscv
hint: Press Check. Each case "never finished": the handler returns to the instruction that trapped, which traps again.
hint: Read `uepc` into `t0`, add 4, and write it back, before the registers are restored.
hint: `csrr t0, uepc`, `addi t0, t0, 4`, `csrrw zero, uepc, t0`.
`trap_handler` handles traps only. It counts them, but it returns to the instruction that failed. Make it return to the next instruction instead.

~~~starter
.data
count: .word 0
word:  .word 5

.text
install_traps:              # given
  la    t0, trap_handler
  csrrw zero, utvec, t0
  csrsi ustatus, 1          # RARS needs this even for traps
  ret

trap_handler:
  addi sp, sp, -8
  sw   t0, 0(sp)
  sw   t1, 4(sp)
  la   t0, count
  lw   t1, 0(t0)
  addi t1, t1, 1
  sw   t1, 0(t0)
  # yours: move uepc past the instruction that trapped
  lw   t1, 4(sp)
  lw   t0, 0(sp)
  addi sp, sp, 8
  uret
~~~
~~~check
case: misaligned lw: counted once, then the next line runs
  call install_traps
  la t2, word
  lw a0, 2(t2)
  li a1, 5
  la t0, count
  lw a2, 0(t0)
expect a1 = 5
expect a2 = 1
case: ecall 9999: counted once, then the next line runs
  call install_traps
  li a7, 9999
  ecall
  li a1, 6
  la t0, count
  lw a2, 0(t0)
expect a1 = 6
expect a2 = 1
case: two traps in a row: both counted, then the next line runs
  call install_traps
  la t2, word
  lw a0, 1(t2)
  lw a0, 3(t2)
  li a1, 7
  la t0, count
  lw a2, 0(t0)
expect a1 = 7
expect a2 = 2
~~~
~~~solution
.data
count: .word 0
word:  .word 5

.text
install_traps:              # given
  la    t0, trap_handler
  csrrw zero, utvec, t0
  csrsi ustatus, 1          # RARS needs this even for traps
  ret

trap_handler:
  addi sp, sp, -8
  sw   t0, 0(sp)
  sw   t1, 4(sp)
  la   t0, count
  lw   t1, 0(t0)
  addi t1, t1, 1
  sw   t1, 0(t0)
  csrr t0, uepc             # the instruction that trapped
  addi t0, t0, 4            # the one after it
  csrrw zero, uepc, t0
  lw   t1, 4(sp)
  lw   t0, 0(sp)
  addi sp, sp, 8
  uret
~~~
```

## Step 4: One handler for both kinds

A real handler sees traps and interrupts, so it adds 4 only when `ucause` bit 31 is 0. Read as a signed number, bit 31 = 1 means negative ([Less than: signed and unsigned comparisons](#/m5-br-2)), so one branch does the test: `blt t0, zero, label` jumps for an interrupt.

```code
title: Skip only for traps
lang: riscv
hint: Press Check. The software-interrupt case loses its `li a0, 7`: the handler skips an instruction for an interrupt too.
hint: After reading `ucause` the second time, branch past the `uepc` lines when it is negative (bit 31 = 1).
hint: Insert `blt t0, zero, h_done` right after the second `csrr t0, ucause`.
`handler` records the cause, counts, and always adds 4 to `uepc`. Make it add 4 only for traps.

~~~starter
.data
cause: .word 0
count: .word 0
word:  .word 9

.text
install:                    # given: traps and the software interrupt
  csrci ustatus, 1
  la    t0, handler
  csrrw zero, utvec, t0
  csrsi uie, 1
  csrsi ustatus, 1
  ret

handler:
  addi sp, sp, -8
  sw   t0, 0(sp)
  sw   t1, 4(sp)
  csrr t0, ucause
  la   t1, cause
  sw   t0, 0(t1)            # record the cause
  la   t1, count
  lw   t0, 0(t1)
  addi t0, t0, 1
  sw   t0, 0(t1)            # count
  csrr t0, ucause
  csrr t0, uepc
  addi t0, t0, 4
  csrrw zero, uepc, t0
h_done:
  lw   t1, 4(sp)
  lw   t0, 0(sp)
  addi sp, sp, 8
  uret
~~~
~~~check
case: software interrupt, ucause = 0x80000000, the next line still runs
  call install
  li a0, 0
  csrsi uip, 1
  li a0, 7
  la t0, cause
  lw a1, 0(t0)
expect a0 = 7
expect a1 = 0x80000000
case: misaligned lw, ucause = 4, carries on
  call install
  la t2, word
  lw a0, 1(t2)
  li a2, 3
  la t0, cause
  lw a1, 0(t0)
expect a1 = 4
expect a2 = 3
case: ecall, ucause = 8, carries on
  call install
  li a7, 9999
  ecall
  li a2, 4
  la t0, cause
  lw a1, 0(t0)
expect a1 = 8
expect a2 = 4
case: three exceptions, count = 3, t0 = 42 survives
  call install
  li t0, 42
  csrsi uip, 1
  la t2, word
  lw a0, 2(t2)
  li a7, 9999
  ecall
  mv a3, t0
  la t0, count
  lw a1, 0(t0)
expect a1 = 3
expect a3 = 42
~~~
~~~solution
.data
cause: .word 0
count: .word 0
word:  .word 9

.text
install:                    # given: traps and the software interrupt
  csrci ustatus, 1
  la    t0, handler
  csrrw zero, utvec, t0
  csrsi uie, 1
  csrsi ustatus, 1
  ret

handler:
  addi sp, sp, -8
  sw   t0, 0(sp)
  sw   t1, 4(sp)
  csrr t0, ucause
  la   t1, cause
  sw   t0, 0(t1)            # record the cause
  la   t1, count
  lw   t0, 0(t1)
  addi t0, t0, 1
  sw   t0, 0(t1)            # count
  csrr t0, ucause
  blt  t0, zero, h_done     # interrupt: uepc is already right
  csrr t0, uepc
  addi t0, t0, 4
  csrrw zero, uepc, t0
h_done:
  lw   t1, 4(sp)
  lw   t0, 0(sp)
  addi sp, sp, 8
  uret
~~~
```

One thing RARS does for you: taking the software interrupt clears its pending bit in `uip`. The board never does that. Every request, `msip` included, stays up until its ISR clears it at the device (the "remove cause" on slide 11). So RARS cannot show the "forgot to clear the request" bug; the C blocks in the next lessons check it instead, for the timer and the keys.

```quiz
The handler uses `blt t0, zero, h_done` to skip the `+4` for interrupts. A student writes `bge t0, zero, h_done` instead. What happens on the first misaligned load?

- [ ] It works the same, since `bge` and `blt` both test bit 31 of `t0`. :: They test it in opposite directions. `bge` jumps when bit 31 is 0, which is a trap.
- [ ] The interrupt case breaks, but traps still work, since they never reach the branch. :: Every exception reaches the branch. Traps are the ones it now sends the wrong way.
- [x] A trap skips the `+4`, so `uret` goes back to the failing load: it traps forever.
- [ ] The assembler rejects `bge` with `zero`, since `zero` cannot be compared as signed. :: `zero` is an ordinary register that reads 0. Any branch may use it.

> With `bge`, a trap (bit 31 = 0, not negative) jumps over the `+4`, so the handler returns to the same failing instruction. An interrupt now gets the `+4` it should not have. Both kinds are wrong.
```

## Step 5: Put it together: the dispatch in C

On the board, the handler is usually C. Lecture 18's slide 35 marks it with an **attribute**:

```c
static void handler(void) __attribute__ ((interrupt ("machine")));
```

That line tells the compiler: "this is a handler, not a function". The compiler then saves and restores every register the function uses (even `t` registers), and ends it with `mret` instead of `ret`. The slide's handler reads `mcause` with inline assembly, then compares. Here the page passes `mcause` in as a parameter, so the dispatch itself can be checked.

```code
title: Dispatch to the right ISR
lang: c
hint: Press Check. The starter only knows the timer, like slide 35, so a KEY interrupt does nothing.
hint: Compare `mcause` with 0x80000007 and with 0x80000012. Anything else adds 1 to `unknown`.
hint: `if (mcause == 0x80000007) mtimer_isr(); else if (mcause == 0x80000012) key_isr(); else unknown++;`
Write `handler(mcause)`: call `mtimer_isr()` for the machine timer (0x80000007), `key_isr()` for the KEY port (0x80000012), and for any other cause add 1 to `unknown` without calling either ISR.

~~~starter
int timer_ticks, key_events, unknown;
void mtimer_isr(void) { timer_ticks++; }     /* stand-in ISRs: they only count */
void key_isr(void)    { key_events++; }

void handler(uint32_t mcause) {
  if (mcause == 0x80000007)
    mtimer_isr();
}
~~~
~~~check
handler(0x80000007);
CHECK("timer: mtimer_isr ran", 1, timer_ticks);
handler(0x80000012);
CHECK("KEY: key_isr ran", 1, key_events);
CHECK("KEY: the timer ISR did not run", 1, timer_ticks);
handler(0x00000007);
CHECK("trap 7 is unknown", 1, unknown);
CHECK("trap 7 did not run the timer ISR", 1, timer_ticks);
handler(0x00000012);
CHECK("trap 18 (0x12) is unknown", 2, unknown);
CHECK("trap 18 did not run the KEY ISR", 1, key_events);
handler(0x80000007);
CHECK("a second timer interrupt", 2, timer_ticks);
CHECK("and unknown stays 2", 2, unknown);
~~~
~~~solution
int timer_ticks, key_events, unknown;
void mtimer_isr(void) { timer_ticks++; }     /* stand-in ISRs: they only count */
void key_isr(void)    { key_events++; }

void handler(uint32_t mcause) {
  if (mcause == 0x80000007)
    mtimer_isr();
  else if (mcause == 0x80000012)
    key_isr();
  else
    unknown++;
}
~~~
```

```quiz
A student deletes `__attribute__ ((interrupt ("machine")))` from slide 35's handler. It still compiles. What goes wrong when the timer fires?

- [ ] Nothing, because the compiler sees `mcause` being read and makes it a handler. :: The compiler does not guess. Without the attribute it builds an ordinary function.
- [ ] The handler never runs, because `mtvec` only accepts functions that carry the attribute. :: `mtvec` holds an address, any address. The function runs; it is the way it ends that breaks.
- [ ] Only the ISR call breaks, since an ordinary function is not allowed to call another one. :: Ordinary functions call each other all the time. The trouble is the registers and the return.
- [x] It may change `t` registers unsaved, and it ends with `ret`, which jumps to `ra`.

> As an ordinary function, it follows the calling convention: `t` registers are fair game and the end is `ret`. A handler must save everything it touches and return with `mret` to `mepc`. The attribute is what asks the compiler for that.
```

## Recap

- One handler receives every exception. It reads the cause and calls the matching ISR.
- Every register belongs to the interrupted program. The handler saves each register it touches (including `ra` if it calls an ISR) and restores them all before `mret`.
- For an interrupt, return to `mepc` as it is. For a trap, add 4 first, or the failing instruction runs again and traps forever. Bit 31 of the cause decides, and `blt t0, zero` tests it.
- Compare the full cause value when dispatching; count or ignore anything unexpected.
- In C, `__attribute__ ((interrupt ("machine")))` makes the compiler save every register it uses and end with `mret`.
