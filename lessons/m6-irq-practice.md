# Course practice: exceptions and interrupts

Questions from the course's own material, plus new ones, on everything in this unit: `mcause`, the CSRs and the safe setup order, handlers, timer and KEY interrupts, and shared variables. On Piazza (@366), asked how much interrupt code students must be able to write, the instructor answered: "I do not test memorization but understanding. You need to be able to reason things out." So every question here asks you to reason, and the tables you need are on the page. As before, plain variables stand in for device registers, and RARS uses the user-mode copies of the CSRs (`ucause`, `uepc`, `uret`, ...).

## Official questions

From Lecture 18 (Nov 12), slide 10: "'ecall' is software trap #11, but this is device irq #3 ... 'ecall' goes to operating system (mcause is 0x0000000B) ... 'msip' goes to m-mode (lower than OS) (mcause is 0x80000003)". The question below is based on that slide.

```quiz
Bare-metal code on the board runs `ecall`, and later stores 1 to `msip`. One handler serves both. Which statement about what the handler must do is right?

- [ ] Both: add 4 to `mepc`, because both were caused by an instruction in the program. :: The `msip` store finished normally. Its interrupt arrives between instructions, so `mepc` already points at the next one.
- [ ] Both: return to `mepc` unchanged, because `ecall` and the store each finished normally. :: `ecall` is a trap: `mepc` points at the `ecall` itself, which would run again.
- [x] `ecall` (0x0000000B): add 4 to `mepc`. `msip` (0x80000003): leave `mepc`, clear `msip`.
- [ ] `ecall`: clear `msip` first. `msip`: add 4, because that interrupt is a request from software. :: It is the other way round. Only the `msip` interrupt has a request to clear.

> `ecall` is trap 11 (bit 31 = 0): `mepc` points at the `ecall`, so the handler skips it. The `msip` interrupt (bit 31 = 1, number 3) arrives between instructions, so `mepc` is already right, and the request stays up until the ISR writes 0 to `msip`. The manual's software-interrupt ISR does exactly that: `sw zero, 16(t0)` with `t0` = 0xFF202100, the `msip` register at 0xFF202110.
```

Based on the DE10-Lite manual's Listing 5, lines 91-97 (its software-interrupt ISR). Write the C version on the page's stand-ins: `msip` is a plain variable, and `handler` gets `mcause` as a parameter.

```code
title: The software-interrupt ISR
lang: c
hint: Press Check. The starter lights the LEDs but leaves `msip` at 1, so the request would stay up.
hint: Removing the cause for a software interrupt means writing 0 to `msip`.
hint: `*LEDR = 0x3FC; *MSIP = 0;` in `swi_isr`, and `if (mcause == 0x80000003) swi_isr();` in `handler`.
Write `swi_isr()`: set the LEDs to 0x3FC (as the manual's ISR does with its counter) and clear the request by writing 0 to `msip`. Then write `handler(mcause)`, which calls `swi_isr()` only for the software interrupt.

~~~starter
uint32_t fake_ledr, fake_msip;            /* stand-ins for 0xFF200000 and 0xFF202110 */
volatile uint32_t *const LEDR = &fake_ledr;
volatile uint32_t *const MSIP = &fake_msip;

void swi_isr(void) {
  *LEDR = 0x3FC;
}

void handler(uint32_t mcause) {
  swi_isr();
}
~~~
~~~check
fake_msip = 1;
handler(0x80000003);
CHECK("software interrupt: LEDs 0x3FC", 0x3FC, fake_ledr);
CHECK("software interrupt: msip cleared to 0", 0, fake_msip);
fake_ledr = 0; fake_msip = 1;
handler(0x0000000B);
CHECK("ecall (0x0000000B) does not run the ISR: LEDs stay 0", 0, fake_ledr);
CHECK("and does not touch msip", 1, fake_msip);
handler(0x00000003);
CHECK("trap 3 is not the software interrupt", 0, fake_ledr);
~~~
~~~solution
uint32_t fake_ledr, fake_msip;            /* stand-ins for 0xFF200000 and 0xFF202110 */
volatile uint32_t *const LEDR = &fake_ledr;
volatile uint32_t *const MSIP = &fake_msip;

void swi_isr(void) {
  *LEDR = 0x3FC;
  *MSIP = 0;                  /* remove the cause */
}

void handler(uint32_t mcause) {
  if (mcause == 0x80000003)
    swi_isr();
}
~~~
```

Based on Lecture 18, slide 38 (the six-step race), with new numbers. A shared `volatile int lives` starts at 3. Main gives a bonus life with `lives = lives + 1;`. The ISR sets `lives = 0` when the snake dies.

```quiz
Main reads `lives` (3). The interrupt is taken. The ISR sets `lives = 0`. Main adds 1 and writes. What is `lives` now? Type a number.

= 4
hint: Main's register still holds what it read before the interrupt.
hint: 3 + 1 is written over the ISR's 0.

> Main's register holds 3 from before the interrupt. It writes 3 + 1 = 4 over the ISR's 0, so the death is lost and the game goes on.
```

```quiz
Same code, but this time the interrupt is taken just *before* main reads `lives`. What is `lives` after main's write? Type a number.

= 1
hint: Now the ISR's 0 is in memory when main reads.
hint: Main reads 0 and writes 0 + 1.

> The ISR sets 0 first, main reads 0 and writes 1. The death is still undone, but differently. That is the mark of a race: the answer depends on exactly when the interrupt lands. Turning interrupts off around the read and the write leaves only the safe orders.
```

Based on Lecture 18, slide 23 (CPU setup): the slide's own lines, shuffled. Put them back in the order the slide uses.

```text
A   csrs  mie, a0          enable the IRQs given in a0
B   csrsi mstatus, 0x8     master switch on
C   csrw  mtvec, t0        install the handler's address
D   csrci mstatus, 0x8     master switch off
E   csrr  t0, mie          read the enabled IRQs,
    csrc  mie, t0          then clear them all
```

```quiz
Type the five letters in order, first step first.

= DCEAB
= D C E A B
= D,C,E,A,B
hint: Everything that prepares must happen with the master switch off.
hint: Off, install the handler, clear old enables, set new ones, on.

> D C E A B: master off, `mtvec`, clear old enables, set the new ones, master on. The instructor: "Turn the master switch off. Set the location to jump to whenever the exception occurs. Clear all of the interrupt sources. Enable just the ones I want from A0 and then turn them back on again."
```

Based on Lab 10 steps (3) and (4). In Lab 10 you would have two ISRs. The KEY ISR must tell "whether there was request to turn left or to turn right". And: "The mtime-ISR will check the last turn direction indicated by the KEY-ISR and make the turn; it will also clear the last turn decision (and the pending indicators) so it does not turn a second time." The next two questions are about that division of work.

```quiz
Why does the KEY ISR only record the turn, instead of turning the snake itself?

- [ ] The KEY ISR may not touch the snake: it is a global, and only main may write globals. :: Any ISR may write globals; that is how ISRs talk to main.
- [x] Turns happen in step with the moves, at most one per tick; the timer ISR moves the snake.
- [ ] A KEY ISR has to finish within one clock cycle, so it has no time to change the snake. :: An ISR is ordinary code, many instructions long. It should be short, not one cycle.
- [ ] The KEY ISR runs on release, so the snake would turn too late if the KEY ISR turned it. :: Whichever edge triggers it, turning right away would still break the one-turn-per-move rhythm.

> The snake moves once per timer tick. If the KEY ISR turned the snake directly, two quick presses could turn it twice between moves. Recording the request and letting the timer ISR apply it keeps one turn per move, however slow the game.
```

```quiz
The timer ISR applies the pending turn but forgets to clear it. The player presses KEY1 (left) once. What happens over the next ticks?

- [ ] The snake turns left once, because a pending turn is cleared by the KEY port's hardware. :: The turn request is a plain variable. Only code clears it.
- [ ] Nothing happens, because the timer ISR only acts when the KEY interrupt arrives during a tick. :: The timer ISR checks the variable on every tick, whenever the press happened.
- [ ] The snake turns left once, but only after the next KEY press clears the request again. :: Until something clears it, the request is seen on every tick.
- [x] The snake turns left on every tick, spinning in a tight square, until the request is cleared.

> The request stays LEFT, so every timer tick applies another left turn: the snake circles. Lab 10's "it will also clear the last turn decision" is the timer ISR's "remove cause" for this shared variable.
```

The same split in a different setting (new, not a piece of the lab): a crosswalk button. The KEY ISR (not shown) only records a press by setting `walk_req = 1`. The timer ISR, once a second, acts on it: it starts a WALK sign that stays on for 3 ticks, and clears the request so that one press gives one WALK.

```text
tick          1     2     3     4     5
walk_req      1->0  0     0     0     0      (pressed before tick 1)
walk_left     3     2     1     0     0
LEDR bit 0    1     1     1     0     0      WALK sign
```

```code
title: One press, one WALK
lang: c
hint: Press Check. The starter starts the WALK but never clears the request, so the sign restarts on every tick and never goes off.
hint: If `walk_req` is set: set `walk_left` to 3 and clear `walk_req`. Otherwise, count `walk_left` down if it is above 0. Then show `walk_left > 0` on the LEDs.
hint: `if (walk_req) { walk_left = 3; walk_req = 0; } else if (walk_left > 0) walk_left--; *LEDR = walk_left > 0;`
Write `timer_isr()`, called once per tick: start a 3-tick WALK if a request is waiting (and clear the request), otherwise count the WALK down, and show on LEDR bit 0 whether WALK is on.

~~~starter
volatile int walk_req;                    /* set to 1 by the KEY ISR */
int walk_left;                            /* ticks of WALK still to show */
uint32_t fake_ledr;                       /* stand-in for the LEDs at 0xFF200000 */
volatile uint32_t *const LEDR = &fake_ledr;

void timer_isr(void) {
  if (walk_req) walk_left = 3;
  else if (walk_left > 0) walk_left--;
  *LEDR = walk_left > 0;
}
~~~
~~~check
walk_req = 1;
timer_isr();
CHECK("tick 1: WALK on", 1, fake_ledr);
CHECK("tick 1: request cleared", 0, walk_req);
timer_isr(); timer_isr();
CHECK("ticks 2 and 3: WALK still on", 1, fake_ledr);
timer_isr();
CHECK("tick 4: WALK off (it lasted 3 ticks)", 0, fake_ledr);
timer_isr();
CHECK("tick 5, no press: still off", 0, fake_ledr);
walk_req = 1;
timer_isr();
CHECK("a new press: WALK on again", 1, fake_ledr);
CHECK("walk_left 3", 3, walk_left);
~~~
~~~solution
volatile int walk_req;                    /* set to 1 by the KEY ISR */
int walk_left;                            /* ticks of WALK still to show */
uint32_t fake_ledr;                       /* stand-in for the LEDs at 0xFF200000 */
volatile uint32_t *const LEDR = &fake_ledr;

void timer_isr(void) {
  if (walk_req) {
    walk_left = 3;
    walk_req = 0;               /* acted on: remove the cause */
  } else if (walk_left > 0) {
    walk_left--;
  }
  *LEDR = walk_left > 0;
}
~~~
```

## New questions

The IRQ numbers again, for the next two (DE10-Lite manual, Table 2): software 3, machine timer 7, interval timer 16, second interval timer 17, KEY 18, JTAG UART 24.

```quiz
A handler reads `mcause` = 0x80000018. Which device interrupted? Type its IRQ number in decimal.

= 24
hint: Bit 31 is set, so this is an interrupt. The number is in the low bits.
hint: 0x18 = 1 × 16 + 8.

> 0x18 is 24: the JTAG UART. (Reading 0x18 as decimal 18 would wrongly say KEY.)
```

```quiz
You want interrupts from the KEY port and the JTAG UART only. What goes into `mie`? Type it in hex.

= 0x1040000
= 0x01040000
hint: Set bit 18 and bit 24.
hint: 0x40000 | 0x1000000.

> Bit 18 is 0x40000 and bit 24 is 0x1000000. Together: 0x01040000.
```

```quiz
A timer ISR schedules the next interrupt with `mtimecmp = PERIOD;` (no `+`), with PERIOD = 10,000,000 ticks (100 ms). The first interrupt comes at 100 ms. What happens next?

- [ ] An interrupt every 100 ms as intended, because PERIOD is the time between two interrupts. :: `mtimecmp` holds a point in time, not a gap. 10,000,000 is the time of the first deadline only.
- [x] `mtimecmp` stays at 10,000,000, below `mtime`, so the ISR runs back to back forever.
- [ ] No more interrupts, because `mtimecmp` is now in the past and the timer gives up on past deadlines. :: The comparator does not give up. "Reaches or exceeds" stays true for every later mtime.
- [ ] One more interrupt at 200 ms, and then none, since the timer counts PERIOD from its last firing. :: The timer counts from power-on, and only the comparison with `mtimecmp` matters.

> After the first interrupt, mtime is a little above 10,000,000, and the ISR writes `mtimecmp` = 10,000,000 again. So mtime ≥ mtimecmp is still true, and the interrupt is taken again right after `mret`, forever. It must be `mtimecmp += PERIOD`.
```

The handler below has a dispatch for the software interrupt, but no save and restore. Its ISR is an ordinary function that uses `t0`, `t1` and `t2`, which the calling convention allows. So the handler must save `ra` (because of `jal`), `t0` and `t1` (it uses them itself), and `t2` too: the ISR's scratch registers are still the main program's registers.

```code
title: Save everything the handler and its ISR touch
lang: riscv
hint: Press Check. After the interrupt, `t1`, `t2` and `ra` hold the handler's and ISR's values, and `sp` may be off.
hint: Reserve 16 bytes and save `ra`, `t0`, `t1` and `t2` before `csrr`. At `h_end`, restore all four and give the 16 bytes back before `uret`.
hint: Top: `addi sp, sp, -16`, `sw ra, 12(sp)`, `sw t2, 8(sp)`, `sw t1, 4(sp)`, `sw t0, 0(sp)`. At `h_end:` load the same four from the same offsets, then `addi sp, sp, 16`, then `uret`.
Add the save and restore to `handler`, so the main program sees no change at all after a software interrupt.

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

swi_isr:                    # given: an ordinary function, free to use t0-t2
  la   t0, count
  lw   t1, 0(t0)
  addi t2, t1, 1
  sw   t2, 0(t0)
  ret

handler:
  csrr t0, ucause
  li   t1, 0x80000000       # software interrupt in RARS
  bne  t0, t1, h_end
  jal  swi_isr
h_end:
  uret
~~~
~~~check
case: the ISR ran once
  call install
  csrsi uip, 1
  la t0, count
  lw a0, 0(t0)
expect a0 = 1
case: t1 = 11 survives the interrupt
  call install
  li t1, 11
  csrsi uip, 1
  mv a1, t1
expect a1 = 11
case: t0 = 10 and t2 = 12 survive
  call install
  li t0, 10
  li t2, 12
  csrsi uip, 1
  mv a1, t0
  mv a2, t2
expect a1 = 10
expect a2 = 12
case: ra and sp come back unchanged
  call install
  mv s1, ra
  mv s11, sp
  csrsi uip, 1
  sub a3, ra, s1
  sub a4, sp, s11
expect a3 = 0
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

swi_isr:                    # given: an ordinary function, free to use t0-t2
  la   t0, count
  lw   t1, 0(t0)
  addi t2, t1, 1
  sw   t2, 0(t0)
  ret

handler:
  addi sp, sp, -16
  sw   ra, 12(sp)
  sw   t2, 8(sp)
  sw   t1, 4(sp)
  sw   t0, 0(sp)
  csrr t0, ucause
  li   t1, 0x80000000       # software interrupt in RARS
  bne  t0, t1, h_end
  jal  swi_isr
h_end:
  lw   t0, 0(sp)
  lw   t1, 4(sp)
  lw   t2, 8(sp)
  lw   ra, 12(sp)
  addi sp, sp, 16
  uret
~~~
```

## Recap

- `mcause` bit 31 splits traps (skip the instruction: `mepc + 4`) from interrupts (return to `mepc` as is); the low bits name the trap or device. Read the number in hex.
- Setup order: master off, `mtvec`, clear old enables, set new ones, master on.
- A handler saves every register that it or its ISRs touch, `ra` included, because they all belong to the interrupted program.
- Every ISR removes its cause: write 0 to `msip`, add PERIOD to `mtimecmp`, write the edge bits back, clear a request it has acted on.
- A read-modify-write of a shared variable can lose the ISR's change, and the result depends on when the interrupt lands. Turn interrupts off around it, or give each variable one writer.
