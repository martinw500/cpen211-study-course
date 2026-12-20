# Interval timers: counting down

```video
IdL0_ZJ7V2s | Electronic Basics #30: Microcontroller (Arduino) Timers · GreatScott! · 9 min
```

By the end of this lesson you can set up one of the DE10-Lite's interval timers (load a start value in 16-bit halves, choose continuous mode, start it), read its time-out flag, and say how it differs from `mtime`.

The video shows an Arduino timer: a hardware counter driven by the CPU clock, a value to compare with, and a flag when it is reached. The Arduino's counts up. The DE10-Lite's interval timer counts down to 0 and then reloads, but the idea is the same.

## Step 1: A counter that counts down and raises a flag

[The machine timer mtime](#/m6-time-2) counts up forever, is 64 bits and sits inside the CPU. The DE10-Lite also has two **interval timers**, outside the CPU, at their own addresses. Each counts **down** from a start value you load, once per 100 MHz tick. When the count reaches 0 it sets a flag bit, **TO** (time-out). If the timer is in **continuous** mode, it then reloads the start value and counts down again.

That is a counter with a load ([Counters and shift registers with a load](#/m4-seq-1)) wired to produce a pulse every M cycles, as in [Counters as clock dividers](#/m4-seq-2), but built as a device with registers.

Trace with start value 3, continuous mode, one row per tick:

| Tick | 0 | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|---|
| Count | 3 | 2 | 1 | 0, reloads to 3 | 2 | 1 | 0, reloads to 3 |
| TO flag | 0 | 0 | 0 | 1 | 1 | 1 | 1 |

TO stays 1 until software clears it.

At tick 3 the count reaches 0, TO becomes 1 and the count reloads to 3. The flag keeps its 1 until someone clears it. In this model the interval between time-outs is the start value, which is also how the manual counts it (12,500,000 for 125 ms): 3 ticks here, or 1,000,000 ticks (10 ms) for a start value of 1,000,000 at 100 MHz. The page's stand-in does the "reaches 0" step as a function.

```code
title: One tick of the timer
lang: c
hint: Press Check. The starter counts down but never raises TO or reloads.
hint: Subtract 1 first. If the new count is 0, set `*to = 1`, and if `cont` is 1 reload `start`.
hint: `count--; if (count == 0) { *to = 1; if (cont) count = start; } return count;`
Write `timer_tick(count, start, cont, to)`: one clock tick of an interval timer. A count of 0 means stopped, so it stays 0. Otherwise subtract 1. When the count reaches 0, set `*to` to 1, and if `cont` is 1 reload `start`. Return the new count. (This is a simple model: the real chip may need one extra tick to reload.)

~~~starter
uint32_t timer_tick(uint32_t count, uint32_t start, int cont, int *to) {
  if (count == 0) return 0;
  count--;
  return count;
}
~~~
~~~check
int to;
to = 0;
CHECK("count 3 goes to 2", 2, timer_tick(3, 5, 1, &to));
CHECK("count 3 raises no flag", 0, to);
to = 0;
CHECK("count 1, continuous: reload to start 5", 5, timer_tick(1, 5, 1, &to));
CHECK("count 1: TO set", 1, to);
to = 0;
CHECK("count 1, not continuous: stays at 0", 0, timer_tick(1, 5, 0, &to));
CHECK("count 1, not continuous: TO set", 1, to);
to = 0;
CHECK("count 0 is stopped", 0, timer_tick(0, 5, 1, &to));
CHECK("stopped: no flag", 0, to);
~~~
~~~solution
uint32_t timer_tick(uint32_t count, uint32_t start, int cont, int *to) {
  if (count == 0) return 0;
  count--;
  if (count == 0) {
    *to = 1;
    if (cont) count = start;
  }
  return count;
}
~~~
```

```quiz
Using the model above, an interval timer is in continuous mode with start value 1000 and 100 MHz ticks. How many ticks pass between one time-out (TO becoming 1) and the next?

= 1000
= 1,000
hint: The timer reloads the start value when it hits 0.
hint: It counts down the whole start value again.

> After the reload the count is 1000 again, so it takes 1000 ticks to reach 0. At 100 MHz that is 10 microseconds.
```

## Step 2: The six registers

Each timer has six small registers, each 16 bits wide in its own 4-byte slot of the address space (the upper half of the slot is unused). The first timer starts at 0xFF202000 and the second at 0xFF202020. From the DE10-Lite manual:

```text
address       offset   register                  bits
0xFF202000    +0x00    status                    bit 1 RUN, bit 0 TO
0xFF202004    +0x04    control                   bit 3 STOP, 2 START, 1 CONT, 0 ITO
0xFF202008    +0x08    start value, low 16 bits
0xFF20200C    +0x0C    start value, high 16 bits
0xFF202010    +0x10    snapshot, low 16 bits
0xFF202014    +0x14    snapshot, high 16 bits
```

**Status**: the timer writes it. TO is the time-out flag from Step 1. RUN is 1 while the timer is counting.

**Control**: you write it. START (write a 1) begins counting, STOP halts it. CONT chooses continuous mode (reload at 0) or one-shot (stop at 0). ITO asks for an interrupt when TO becomes 1 ([Exceptions and interrupts](#/m6-irq-1) covers that; this lesson polls the flag instead).

**Start value**: the 32-bit number is split in two registers because each is 16 bits wide. The manual's own default start value is 12,500,000 for 125 ms. That split is what the instructor in Lecture 18 (Nov 12) called "just dumb": you write two registers where one 32-bit store would have done.

A control word is plain bit arithmetic ([Operators, bits and shifts](#/m6-c-3)). START and CONT together is `(1 << 2) | (1 << 1)` = 0b0110 = 6.

```quiz
You read the status register and get 0b10. What does it say?

- [ ] The timer has timed out and has stopped. :: A time-out is bit 0 (TO), and the value 0b10 has bit 0 clear. Bit 1 is RUN.
- [x] The timer is running and has not timed out.
- [ ] The timer has timed out and is still running. :: That would be 0b11. Here bit 0, TO, is 0.
- [ ] The timer's interrupt is enabled. :: ITO is in the control register, not the status register.

> Bit 1 (RUN) is set, bit 0 (TO) is clear. TO set and RUN set would read 0b11, which is 3.
```

```code
title: Build a control word
lang: c
hint: Press Check. The starter puts every flag in bit 0.
hint: The bit positions are ITO 0, CONT 1, START 2, STOP 3. Shift each flag to its position and OR them together.
hint: `return (ito << 0) | (cont << 1) | (start << 2) | (stop << 3);`
Write `control_word(ito, cont, start, stop)`: each argument is 0 or 1. Return the control register value with that bit set for each 1.

~~~starter
uint32_t control_word(uint32_t ito, uint32_t cont, uint32_t start, uint32_t stop) {
  return ito | cont | start | stop;
}
~~~
~~~check
CHECK("start + continuous", 6, control_word(0, 1, 1, 0));
CHECK("start + continuous + interrupt", 7, control_word(1, 1, 1, 0));
CHECK("stop only", 8, control_word(0, 0, 0, 1));
CHECK("start only (one-shot)", 4, control_word(0, 0, 1, 0));
CHECK("nothing", 0, control_word(0, 0, 0, 0));
~~~
~~~solution
uint32_t control_word(uint32_t ito, uint32_t cont, uint32_t start, uint32_t stop) {
  return (ito << 0) | (cont << 1) | (start << 2) | (stop << 3);
}
~~~
```

## Step 3: Set up a timer

To run a 10 ms period at 100 MHz, the start value is 10 ms x 100,000 ticks per ms = 1,000,000. That is 0xF4240, so the low half is 0x4240 and the high half is 0x000F. Write the halves, then write control with START and CONT.

The order matters. START tells the timer to load the start value and begin counting. If you write START first, it loads whatever the two start registers held before, which is not your number. So: low half, high half, and the control word last.

The page's `timer_write(reg, value)` is a stand-in for a store to one of the six registers (reg 0 is status, 1 control, 2 start low, 3 start high, 4 snapshot low, 5 snapshot high). Like the real device it loads its counter, `live_count`, from the start registers at the moment START is written. On the board the line would be `TIMER[reg] = value;` with `volatile uint32_t *const TIMER = (uint32_t *)0xFF202000;`, the pointer style of [Memory-mapped I/O](#/m6-io-1). A plain array cannot load a counter when START is written, so the page uses a function that acts out what the device does.

```quiz
The start value is 1,000,000 (0xF4240). What goes in the low 16-bit register? Type it in hex.

= 4240
= 0x4240
hint: The low 16 bits are the last 4 hex digits.
hint: 0xF4240 is the digits F, 4, 2, 4, 0.

> The last four hex digits of 0xF4240 are 4240, and the digit F left over is the high half, 0x000F.
```

```code
title: Set up the timer
lang: c
hint: Press Check. The starter writes only the control word, so the counter loads the wrong start value.
hint: The low half is `start & 0xFFFF`, the high half is `start >> 16`. Write those first, then the control word 6.
hint: `timer_write(2, start & 0xFFFF); timer_write(3, start >> 16); timer_write(1, 6);`
Write `timer_setup(start)`: write the start value's low half (reg 2), then its high half (reg 3), then control = START | CONT = 6 (reg 1).

~~~starter
uint32_t fake_timer[6];                   /* the page's stand-in for the registers at 0xFF202000 */
uint32_t live_count;                      /* the page's stand-in for the counting-down value */
void timer_write(int reg, uint32_t v) {   /* a store to 0xFF202000 + 4 * reg */
  fake_timer[reg] = v & 0xFFFF;
  if (reg == 1 && (v & 4)) {              /* START: load the start value and count */
    live_count = (fake_timer[3] << 16) | fake_timer[2];
  }
}

void timer_setup(uint32_t start) {
  timer_write(1, 6);
}
~~~
~~~check
timer_setup(1000000);
CHECK("start low half (0x4240)", 0x4240, fake_timer[2]);
CHECK("start high half (0x000F)", 0x000F, fake_timer[3]);
CHECK("control = START | CONT", 6, fake_timer[1]);
CHECK("the counter loaded 1,000,000", 1000000, live_count);
timer_setup(0x12345678u);
CHECK("another start: low", 0x5678, fake_timer[2]);
CHECK("another start: high", 0x1234, fake_timer[3]);
CHECK("another start: loaded", 0x12345678, live_count);
~~~
~~~solution
uint32_t fake_timer[6];                   /* the page's stand-in for the registers at 0xFF202000 */
uint32_t live_count;                      /* the page's stand-in for the counting-down value */
void timer_write(int reg, uint32_t v) {   /* a store to 0xFF202000 + 4 * reg */
  fake_timer[reg] = v & 0xFFFF;
  if (reg == 1 && (v & 4)) {              /* START: load the start value and count */
    live_count = (fake_timer[3] << 16) | fake_timer[2];
  }
}

void timer_setup(uint32_t start) {
  timer_write(2, start & 0xFFFF);
  timer_write(3, start >> 16);
  timer_write(1, 6);
}
~~~
```

## Step 4: Reading the flag and the count

To find out whether the period has passed, read the status register and test bit 0 (TO). TO stays 1 until you clear it. To clear it, write to the status register (the manual says that writing any value clears it, and `timer_write(0, 0)` does). Test the bit with `& 1`, not with `== 1`, because RUN is also in that register.

To read the current count without stopping the timer, first write anything to the **snapshot** register. That makes the timer copy its live count into the two snapshot registers at one instant. Then read both halves. Reading the halves of a live count one by one would be torn, as in [The machine timer mtime](#/m6-time-2); the snapshot is the timer's own way around it.

```text
write anything to +0x10     live count copied into snapshot low and high
read +0x10                  low 16 bits of the copy
read +0x14                  high 16 bits of the copy
```

```code
title: Time-out flag and snapshot
lang: c
hint: Press Check. The starter returns the whole status word and reads a stale snapshot.
hint: For `timed_out`: read status, test bit 0, clear with a write to reg 0 only if it was set. For `timer_snapshot`: write to reg 4 first, then read reg 4 and reg 5.
hint: `timer_write(4, 0); return (timer_read(5) << 16) | timer_read(4);`
Write `timed_out()`: return 1 if TO is set and clear it, else return 0. Write `timer_snapshot()`: take a snapshot and return the 32-bit count.

~~~starter
uint32_t fake_timer[6];                   /* the page's stand-in for the registers at 0xFF202000 */
uint32_t live_count;                      /* the page's stand-in for the counting-down value */
uint32_t timer_read(int reg) { return fake_timer[reg]; }
void timer_write(int reg, uint32_t v) {
  if (reg == 0) {
    fake_timer[0] &= ~1u;                 /* a write to status clears TO, and leaves RUN alone */
  } else if (reg == 4) {                  /* a write to snapshot copies the live count */
    fake_timer[4] = live_count & 0xFFFF;
    fake_timer[5] = live_count >> 16;
  } else {
    fake_timer[reg] = v & 0xFFFF;
  }
}

int timed_out(void) {
  return timer_read(0);
}

uint32_t timer_snapshot(void) {
  return (timer_read(5) << 16) | timer_read(4);
}
~~~
~~~check
fake_timer[0] = 3;                        /* RUN and TO */
CHECK("TO set: returns 1", 1, timed_out());
CHECK("the flag is now clear, RUN untouched", 2, fake_timer[0]);
CHECK("a second call sees no time-out", 0, timed_out());
fake_timer[0] = 2;                        /* RUN only */
CHECK("RUN alone is not a time-out", 0, timed_out());
fake_timer[4] = 0x1111;
fake_timer[5] = 0x2222;                   /* stale values from long ago */
live_count = 0x000F4240;
CHECK("snapshot of 0x000F4240", 0x000F4240, timer_snapshot());
live_count = 0xABCD1234u;
CHECK("snapshot of 0xABCD1234", 0xABCD1234u, timer_snapshot());
~~~
~~~solution
uint32_t fake_timer[6];                   /* the page's stand-in for the registers at 0xFF202000 */
uint32_t live_count;                      /* the page's stand-in for the counting-down value */
uint32_t timer_read(int reg) { return fake_timer[reg]; }
void timer_write(int reg, uint32_t v) {
  if (reg == 0) {
    fake_timer[0] &= ~1u;                 /* a write to status clears TO, and leaves RUN alone */
  } else if (reg == 4) {                  /* a write to snapshot copies the live count */
    fake_timer[4] = live_count & 0xFFFF;
    fake_timer[5] = live_count >> 16;
  } else {
    fake_timer[reg] = v & 0xFFFF;
  }
}

int timed_out(void) {
  if (timer_read(0) & 1) {
    timer_write(0, 0);
    return 1;
  }
  return 0;
}

uint32_t timer_snapshot(void) {
  timer_write(4, 0);
  return (timer_read(5) << 16) | timer_read(4);
}
~~~
```

```quiz
You read the status register, see TO is 1, but never write to it. What does the next read show, if the timer is still in continuous mode?

- [ ] TO is 0 again, because the timer reloaded the start value at the time-out. :: The reload restarts the count. It does not touch the flag. Only your write to status clears it.
- [ ] TO is 0 again, because reading a flag register clears every flag in it. :: Reading never changes the status register. Writing does.
- [ ] A time-out is reported once, and the timer then stops counting for good. :: In continuous mode it keeps running. The flag is just stuck at 1.
- [x] TO is still 1, even if more periods have passed since.

> The flag is a latch: set by the timer, cleared by you. If you wait too long to clear it, two time-outs look like one, which is why a loop must clear it every time it sees it.
```

## Step 5: Put it together: counting periods

A program that polls the timer checks TO again and again, and every time it sees it set it counts one period and clears it. Here is that loop. The page's stand-in sets TO on every fourth status read, as a real timer would after a few polls, and `timed_out()` (from Step 4) is given.

```code
title: Count the periods
lang: c
hint: Press Check. The starter counts every poll, not only the ones where the flag was set.
hint: Call `timed_out()` once per poll and add its result to a counter.
hint: `for (int i = 0; i < polls; i++) count += timed_out();`
Write `count_periods(polls)`: poll the timer `polls` times and return how many time-outs you saw. Call `timed_out()` exactly once per poll, since a second status read would skip a poll.

~~~starter
uint32_t fake_timer[6];                   /* the page's stand-in for the registers at 0xFF202000 */
uint32_t poll_count;
uint32_t timer_read(int reg) {
  if (reg == 0 && ++poll_count % 4 == 0) fake_timer[0] |= 1;   /* TO every 4th poll */
  return fake_timer[reg];
}
void timer_write(int reg, uint32_t v) {
  if (reg == 0) fake_timer[0] &= ~1u;
}

int timed_out(void) {
  if (timer_read(0) & 1) {
    timer_write(0, 0);
    return 1;
  }
  return 0;
}

uint32_t count_periods(int polls) {
  uint32_t count = 0;
  for (int i = 0; i < polls; i++) {
    count++;
  }
  return count;
}
~~~
~~~check
poll_count = 0; fake_timer[0] = 0;
CHECK("12 polls see 3 time-outs", 3, count_periods(12));
poll_count = 0; fake_timer[0] = 0;
CHECK("3 polls see none", 0, count_periods(3));
poll_count = 0; fake_timer[0] = 0;
CHECK("4 polls see one", 1, count_periods(4));
poll_count = 0; fake_timer[0] = 0;
CHECK("10 polls see 2", 2, count_periods(10));
~~~
~~~solution
uint32_t fake_timer[6];                   /* the page's stand-in for the registers at 0xFF202000 */
uint32_t poll_count;
uint32_t timer_read(int reg) {
  if (reg == 0 && ++poll_count % 4 == 0) fake_timer[0] |= 1;   /* TO every 4th poll */
  return fake_timer[reg];
}
void timer_write(int reg, uint32_t v) {
  if (reg == 0) fake_timer[0] &= ~1u;
}

int timed_out(void) {
  if (timer_read(0) & 1) {
    timer_write(0, 0);
    return 1;
  }
  return 0;
}

uint32_t count_periods(int polls) {
  uint32_t count = 0;
  for (int i = 0; i < polls; i++) {
    count += timed_out();
  }
  return count;
}
~~~
```

The interval timer works, but the course's labs use `mtime`. Which would you choose for Lab 10's steady game steps, and why?

```quiz
For a game loop with steady time steps, why does the course use `mtime` and a deadline instead of an interval timer polled for TO?

- [x] `mtime` is one 64-bit counter that never wraps, so any period works.
- [ ] The interval timer cannot run at 100 MHz, so it would be too slow to use. :: It counts the same 100 MHz clock, so its rate is not the reason.
- [ ] `mtime` is outside the CPU, so reads of it are faster than the timer's. :: It is the interval timers that are outside the CPU. `mtime` sits in the CPU's interrupt hardware.
- [ ] An interval timer cannot be polled, it can only be used with interrupts. :: It can be polled, as this lesson did by reading TO. Interrupts are an option, not a requirement.

> An interval timer has a fixed period set by its start value, 32 bits wide, loaded through two 16-bit registers, and TO has to be cleared by hand. With `mtime` you only add a period to a deadline and compare. For more than one rate you would keep one deadline per rate.
```

## Recap

- An interval timer counts down from a loaded start value on every 100 MHz tick; when it reaches 0 it sets TO, and in continuous mode it reloads and goes on.
- Six registers: status (TO bit 0, RUN bit 1), control (ITO 0, CONT 1, START 2, STOP 3), start value low and high, snapshot low and high.
- The start value goes in as two 16-bit halves, and the control word with START goes last, because START loads the counter.
- Test TO with `& 1` and clear it by writing the status register. A flag left set hides how many periods passed.
- `mtime` is easier for steady steps: one 64-bit counter and a deadline, with no flag to clear and no 16-bit pieces.
