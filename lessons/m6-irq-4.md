# Timer interrupts

```video
2kr5A350H7E | Level Up Your Arduino Code: Timer Interrupts · SparkFun Electronics · 17 min
```

By the end of this lesson you can make the machine timer interrupt every PERIOD ticks by setting `mtimecmp`, and write the ISR that schedules the next interrupt and changes a counter the main program reads.

The video uses an Arduino. Its "compare match" register is the same idea as `mtimecmp` here: a number the hardware compares with a running counter, raising an interrupt when the counter gets there.

## Step 1: A comparator watching mtime

[Steady time steps by polling mtime](#/m6-time-3) waited for a deadline by reading `mtime` over and over. That keeps the CPU busy doing nothing. The timer interrupt lets hardware do the watching instead.

Next to `mtime` sits a second 64-bit register, **`mtimecmp`** (machine time compare), at 0xFF202108 (low half) and 0xFF20210C (high half). A comparator circuit looks at both on every tick. From the DE10-Lite manual: "A Nios V timer interrupt will be pending whenever the value of mtime reaches or exceeds the value of mtimecmp." That pending signal is `mip` bit 7 ([Control registers and how to set them](#/m6-irq-2)). With `mie` bit 7 and the master switch on, the CPU takes interrupt 7.

| mtime | 297 | 298 | 299 | 300 | 301 | 302 | ... |
|---|---|---|---|---|---|---|---|
| mtimecmp | 300 | 300 | 300 | 300 | 300 | 300 |  |
| pending | 0 | 0 | 0 | 1 | 1 | 1 | stays 1 while mtime >= mtimecmp |

So the program writes the deadline into `mtimecmp` and goes on with other work. At the deadline, the CPU is interrupted. Note "stays 1": the request does not go away by itself. The only way to stop it is to make `mtimecmp` bigger than `mtime` again. (Lecture 18's slide 17 says "when mtime equals this value". The manual's "reaches or exceeds" is the exact rule, and it is why the request stays up.)

```code
title: Is the timer asking?
lang: c
hint: Press Check. The starter tests for exactly equal, and it keeps only the low 32 bits.
hint: Pending means `mtime >= mtimecmp`, compared as full 64-bit values. For the wait, subtract, but return 0 if it is already pending.
hint: `return mtime >= mtimecmp;` and `return mtime >= mtimecmp ? 0 : mtimecmp - mtime;`
Write `timer_pending(mtime, mtimecmp)` (1 while the timer interrupt is pending, else 0) and `ticks_until(mtime, mtimecmp)` (how many ticks until it becomes pending, 0 if it already is).

~~~starter
int timer_pending(uint64_t mtime, uint64_t mtimecmp) {
  return (uint32_t)mtime == (uint32_t)mtimecmp;
}

uint64_t ticks_until(uint64_t mtime, uint64_t mtimecmp) {
  return mtimecmp - mtime;
}
~~~
~~~check
CHECK("mtime 299, mtimecmp 300: not yet", 0, timer_pending(299, 300));
CHECK("mtime 300, mtimecmp 300: pending", 1, timer_pending(300, 300));
CHECK("mtime 302, mtimecmp 300: still pending", 1, timer_pending(302, 300));
CHECK("mtime 0x100000005, mtimecmp 0x5: pending (high halves differ)", 1, timer_pending(0x100000005ull, 0x5ull));
CHECK("mtime 0x5, mtimecmp 0x100000005: not yet", 0, timer_pending(0x5ull, 0x100000005ull));
CHECK("ticks from 250 to 300", 50, ticks_until(250, 300));
CHECK("already pending (302 vs 300): 0", 0, ticks_until(302, 300));
CHECK("ticks from 0xFFFFFFFF to 0x100000063: 100", 100, ticks_until(0xFFFFFFFFull, 0x100000063ull));
~~~
~~~solution
int timer_pending(uint64_t mtime, uint64_t mtimecmp) {
  return mtime >= mtimecmp;
}

uint64_t ticks_until(uint64_t mtime, uint64_t mtimecmp) {
  return mtime >= mtimecmp ? 0 : mtimecmp - mtime;
}
~~~
```

```quiz
A timer ISR adds 1 to a counter and returns, but never changes `mtimecmp`. What does the program do?

- [ ] It counts once per period, because the comparator only fires at the moment mtime equals mtimecmp. :: The manual says "reaches or exceeds". A tick later, mtime is still above mtimecmp, so the request is still up.
- [ ] It counts once, then the timer turns itself off until the program writes `mtimecmp` again. :: Nothing turns the request off but a bigger `mtimecmp`.
- [x] Right after `mret` the interrupt is taken again; the counter races up and main never runs.
- [ ] It counts once per period, but late, because each interrupt must wait for the previous `mret`. :: The request never drops, so there is no waiting: the handler runs back to back.

> The request stays up while mtime ≥ mtimecmp. Lecture 18, slide 11: "remove cause: prevent second spurious interrupt". For the timer, removing the cause means moving `mtimecmp` into the future.
```

## Step 2: The ISR schedules the next one

Lecture 18's C version of the ISR (slide 34) does two things:

```c
void mtimer_ISR(void) {
  uint64_t mtimecmp64 = get_mtimer(mtime_ptr + 2);  // read mtimecmp
  mtimecmp64 += PERIOD;                             // one period later
  set_mtimer(mtime_ptr + 2, mtimecmp64);            // write it back
  counter = counter + 1;                            // the reason we are here
}
```

`get_mtimer` and `set_mtimer` are the safe 64-bit read and write from [The machine timer mtime](#/m6-time-2).

One catch: `set_mtimer` writes 0 to the low half first (slide 30), so for a moment `mtimecmp` can sit below `mtime` and the comparator asks for an interrupt. Here that is harmless. When the CPU takes an interrupt it turns the master switch off by itself, and `mret` turns it back on, so nothing can be taken in the middle of the ISR; by the time `mret` runs, the whole new deadline is in place. The first deadline (part 3 below) is also written before the CPU's interrupts are turned on. If main ever moves a deadline while the timer interrupt is on, write the half that keeps the deadline in the future first: for a later deadline, that is the high half.

The line that matters is `mtimecmp64 += PERIOD`. It adds to the *old deadline*, not to the time now. This is the same rule as `next += PERIOD` in the polling loop.

Why does that matter? The ISR never runs exactly at the deadline. The CPU first finishes an instruction, then the handler saves registers and compares causes. Say that takes 37 ticks. With PERIOD = 100 and `mtimecmp` = 300, the ISR starts at mtime = 337:

```text
mtimecmp += PERIOD            -> 400, 500, 600 ...   (steady)
mtimecmp = mtime + PERIOD     -> 437, 574, 711 ...   (each one 37 late, adding up)
```

On the page, `sim_mtime` and `sim_mtimecmp` are plain variables standing in for the two registers.

```code
title: The timer ISR
lang: c
hint: Press Check. The starter counts but leaves `sim_mtimecmp` where it is, so the request would stay up.
hint: Add `PERIOD` to `sim_mtimecmp` itself. Do not read `sim_mtime` at all.
hint: `sim_mtimecmp += PERIOD;` and `counter++;`
Write `mtimer_isr()`: move the deadline one period after the old one, then add 1 to `counter`.

~~~starter
#define PERIOD 100
uint64_t sim_mtime, sim_mtimecmp;   /* stand-ins for mtime and mtimecmp */
int counter;

void mtimer_isr(void) {
  counter++;
}
~~~
~~~check
sim_mtimecmp = 300; sim_mtime = 300;
mtimer_isr();
CHECK("on time at 300: mtimecmp 400", 400, sim_mtimecmp);
CHECK("counter 1", 1, counter);
sim_mtime = 437;
mtimer_isr();
CHECK("37 ticks late at 437: mtimecmp still 500", 500, sim_mtimecmp);
sim_mtime = 501;
mtimer_isr();
CHECK("third call: mtimecmp 600", 600, sim_mtimecmp);
CHECK("counter 3", 3, counter);
sim_mtimecmp = 0xFFFFFFC0ull; sim_mtime = 0xFFFFFFC0ull;
mtimer_isr();
CHECK("past 2^32: mtimecmp 0x100000024", 0x100000024ull, sim_mtimecmp);
~~~
~~~solution
#define PERIOD 100
uint64_t sim_mtime, sim_mtimecmp;   /* stand-ins for mtime and mtimecmp */
int counter;

void mtimer_isr(void) {
  sim_mtimecmp += PERIOD;
  counter++;
}
~~~
```

```quiz
Lecture 18's assembly ISR (slide 28) removes the cause by writing 0 to `mtime`, and the slide admits "this example breaks that rule to keep code simple". Why is moving `mtimecmp` the better way?

- [x] Other code measures time with `mtime`, and each reset also throws away the ISR's lateness.
- [ ] Writing `mtime` is not allowed on the board, so the slide's code would fail with a trap. :: The board does let you write `mtime`. The slide's code works; it just has bad side effects.
- [ ] Resetting `mtime` to 0 makes it roll over sooner, which can then cause a second interrupt. :: From 0, the 64-bit counter takes thousands of years to roll over.
- [ ] Moving `mtimecmp` is faster, since it is one store where a reset of `mtime` needs two of them. :: Both take a couple of stores. Speed is not the problem.

> `mtime` is the clock that everything else reads: elapsed times, deadlines, the boundary rule. Setting it back breaks all of them. And a reset at mtime = 337 forgets those 37 ticks, so each period quietly becomes PERIOD + lateness.
```

## Step 3: The whole program in five parts

Lecture 18 builds a timer program in five parts (slides 21 to 28 in assembly, 29 to 36 in C):

```text
1. main program    set up the device, then the CPU, then loop forever:  *LEDR = counter;
2. CPU setup       the safe order: master off, mtvec, mie bit 7, master on
3. device setup    mtimecmp = the first deadline
4. handler         save registers, read mcause, call the ISR, restore, mret
5. ISR             mtimecmp += PERIOD; counter = counter + 1;
```

The main program's loop looks useless: it copies `counter` to the LEDs again and again. It never calls the ISR, and it never looks at the time. Every 100 ms (10,000,000 ticks) an interrupt steals a few dozen instructions, `counter` goes up by one, and the loop's next copy shows the new value. (There is one more detail about `counter` that [Sharing data with an interrupt](#/m6-irq-6) explains.)

In the lecture, with parts 1 to 3 on the screen, the instructor asked the class:

```quiz
From Lecture 18 (Nov 12). The device is set up: `mtimecmp` holds the first deadline and `mtime` is counting. The CPU is set up: `mtvec` holds `handler`, `mie` bit 7 and the master switch are on. "What is the programmer not done yet?"

- [ ] The main program, because nothing calls the ISR until a loop in `main` does it. :: Nobody calls the ISR from `main`. The hardware jumps to `handler`, and `handler` calls the ISR.
- [x] The handler and the ISR: the code at `mtvec` and the routine it calls.
- [ ] Nothing, because the hardware moves `mtimecmp` on its own after each interrupt. :: The hardware never changes `mtimecmp`. The ISR has to, or the request never drops.
- [ ] Enabling `mip` bit 7, since the timer can only raise its request once it is set. :: `mip` is written by the device. Software enables with `mie`, which is already done.

> The student's answer in class: "Hasn't written the exception handler yet. Or the interrupt service routine?" The instructor: "Two pieces of critical software are missing." Setting up the device and the CPU only makes the jump happen. What runs after the jump is still to be written.
```

```quiz
Slide 22's main loop keeps addresses in `t0` and `t1`, with the comment "t0,t1 in loop are undisturbed by IRQ", even though the handler uses `t0` and `t1` too. Why is that comment true?

- [ ] Interrupts are only taken at the `j loop` line, where `t0` and `t1` are not needed. :: An interrupt can be taken between any two instructions of the loop.
- [ ] The CPU saves `t0` and `t1` in `mepc` when it takes the interrupt, and `mret` puts them back. :: `mepc` holds one address. The hardware saves no general registers.
- [x] The handler (slide 26) pushes `t0`, `t1` and `ra` first and pops them before `mret`.
- [ ] The ISR is an ordinary function, so the calling convention protects the caller's `t` registers. :: The convention lets functions *change* `t` registers. That is why the handler has to save them.

> The handler is written so that the main program cannot tell it ran: it saves every register it uses and restores them all. That is what lets the main loop keep values in `t0` and `t1` across interrupts.
```

## Step 4: Put it together

Now parts 3 and 5 in C. Part 3 picks the first deadline with Lecture 18's boundary rule from slide 32: the next multiple of PERIOD after now, `(now / PERIOD + 1) * PERIOD` (from [Steady time steps by polling mtime](#/m6-time-3)).

The page's `run(until)` stands in for time passing on the board: it moves `sim_mtime` forward 7 ticks at a time, and whenever mtime ≥ mtimecmp it calls the handler, the way the hardware would. Because of the 7-tick steps, the ISR usually runs a little late, as on a real board.

```code
title: Setup and ISR together
lang: c
hint: Press Check. The starter's first deadline is "now", which is already pending, and its ISR never moves `sim_mtimecmp`.
hint: Setup: `sim_mtimecmp` becomes the next multiple of PERIOD after `sim_mtime`. ISR: add PERIOD to `sim_mtimecmp`, then count.
hint: `sim_mtimecmp = (sim_mtime / PERIOD + 1) * PERIOD;` and in the ISR `sim_mtimecmp += PERIOD; counter++;`
Write `setup_mtimecmp()` (the first deadline: the next multiple of PERIOD after `sim_mtime`) and `mtimer_isr()` (schedule the next deadline, count one tick). `handler` and `run` are given.

~~~starter
#define PERIOD 100
uint64_t sim_mtime, sim_mtimecmp;   /* stand-ins for mtime and mtimecmp */
int counter;

void setup_mtimecmp(void) {
  sim_mtimecmp = sim_mtime;
}

void mtimer_isr(void) {
  counter++;
}

/* ---- given ---- */
void handler(uint32_t mcause) {
  if (mcause == 0x80000007) mtimer_isr();
}
void run(uint64_t until) {          /* the page's stand-in for time passing */
  while (sim_mtime + 7 <= until) {
    sim_mtime += 7;
    if (sim_mtime >= sim_mtimecmp) handler(0x80000007);
  }
}
~~~
~~~check
sim_mtime = 250;
setup_mtimecmp();
CHECK("now 250: first deadline 300", 300, sim_mtimecmp);
run(1000);
CHECK("250 to 1000: 7 ticks (300, 400, ..., 900)", 7, counter);
CHECK("next deadline 1000", 1000, sim_mtimecmp);
run(1990);
CHECK("on to 1990: 10 more (1000 to 1900), 17 in all", 17, counter);
sim_mtime = 500; counter = 0;
setup_mtimecmp();
CHECK("exactly on a boundary at 500: first deadline 600", 600, sim_mtimecmp);
run(590);
CHECK("nothing before 600", 0, counter);
~~~
~~~solution
#define PERIOD 100
uint64_t sim_mtime, sim_mtimecmp;   /* stand-ins for mtime and mtimecmp */
int counter;

void setup_mtimecmp(void) {
  sim_mtimecmp = (sim_mtime / PERIOD + 1) * PERIOD;
}

void mtimer_isr(void) {
  sim_mtimecmp += PERIOD;
  counter++;
}

/* ---- given ---- */
void handler(uint32_t mcause) {
  if (mcause == 0x80000007) mtimer_isr();
}
void run(uint64_t until) {          /* the page's stand-in for time passing */
  while (sim_mtime + 7 <= until) {
    sim_mtime += 7;
    if (sim_mtime >= sim_mtimecmp) handler(0x80000007);
  }
}
~~~
```

An ISR does not have to use the same period every time. It picks the next deadline each time it runs, so it can choose a different gap each time. A "heartbeat" LED shows this: it is on for 20 ticks, then off for 80, over and over. Each interrupt flips the LED and then schedules the next flip: 20 ticks later if the LED just came on, 80 ticks later if it just went off. It still adds to the old deadline, so the beat never drifts.

| deadline | 100 | 120 | 200 | 220 | 300 | 320 ... |
|---|---|---|---|---|---|---|
| LED after | on | off | on | off | on | off |
| next gap | +20 | +80 | +20 | +80 | +20 | +80 |

```code
title: A heartbeat LED
lang: c
hint: Press Check. The starter flips the LED but always waits 100 ticks, so the on and off times are equal.
hint: Flip the LED first. Then look at its new value: if it is on, the next deadline is `ON_TICKS` after the old one; if it is off, `OFF_TICKS`.
hint: `*LEDR = !*LEDR; if (*LEDR) sim_mtimecmp += ON_TICKS; else sim_mtimecmp += OFF_TICKS;`
Write `mtimer_isr()`: flip LEDR bit 0, then schedule the next deadline `ON_TICKS` after the old one if the LED is now on, or `OFF_TICKS` after it if the LED is now off. `handler` and `run` are given, as before.

~~~starter
#define ON_TICKS  20
#define OFF_TICKS 80
uint64_t sim_mtime, sim_mtimecmp;   /* stand-ins for mtime and mtimecmp */
uint32_t fake_ledr;                 /* stands in for the LEDs at 0xFF200000 */
volatile uint32_t *const LEDR = &fake_ledr;

void mtimer_isr(void) {
  *LEDR = !*LEDR;
  sim_mtimecmp += 100;
}

/* ---- given ---- */
void handler(uint32_t mcause) {
  if (mcause == 0x80000007) mtimer_isr();
}
void run(uint64_t until) {          /* the page's stand-in for time passing */
  while (sim_mtime + 7 <= until) {
    sim_mtime += 7;
    if (sim_mtime >= sim_mtimecmp) handler(0x80000007);
  }
}
~~~
~~~check
sim_mtime = 0; sim_mtimecmp = 100; fake_ledr = 0;
run(110);
CHECK("first deadline at 100: LED on", 1, fake_ledr);
CHECK("on for 20: next deadline 120", 120, sim_mtimecmp);
run(150);
CHECK("at 120: LED off", 0, fake_ledr);
CHECK("off for 80: next deadline 200", 200, sim_mtimecmp);
run(1000);
CHECK("by 1000: nine beats done, LED off", 0, fake_ledr);
CHECK("next deadline exactly 1000 (no drift)", 1000, sim_mtimecmp);
~~~
~~~solution
#define ON_TICKS  20
#define OFF_TICKS 80
uint64_t sim_mtime, sim_mtimecmp;   /* stand-ins for mtime and mtimecmp */
uint32_t fake_ledr;                 /* stands in for the LEDs at 0xFF200000 */
volatile uint32_t *const LEDR = &fake_ledr;

void mtimer_isr(void) {
  *LEDR = !*LEDR;                       /* flip the LED */
  if (*LEDR)
    sim_mtimecmp += ON_TICKS;           /* just came on: stay on 20 */
  else
    sim_mtimecmp += OFF_TICKS;          /* just went off: stay off 80 */
}

/* ---- given ---- */
void handler(uint32_t mcause) {
  if (mcause == 0x80000007) mtimer_isr();
}
void run(uint64_t until) {          /* the page's stand-in for time passing */
  while (sim_mtime + 7 <= until) {
    sim_mtime += 7;
    if (sim_mtime >= sim_mtimecmp) handler(0x80000007);
  }
}
~~~
```

## Recap

- `mtimecmp` (0xFF202108/0C) holds a deadline. The timer interrupt is pending whenever mtime ≥ mtimecmp, and it stays pending until `mtimecmp` moves past `mtime`.
- The ISR removes the cause by adding PERIOD to `mtimecmp`, the old deadline, so a late ISR does not make the schedule drift.
- Never set `mtime` back to remove the cause: other code reads it as the clock.
- A timer program has five parts: main, CPU setup, device setup, handler, ISR. The main loop never calls the ISR; the hardware does, through the handler.
- The ISR chooses each next deadline, so the gaps need not all be equal (a heartbeat: on 20, off 80). Adding to the old deadline keeps it from drifting.
