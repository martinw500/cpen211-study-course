# The machine timer mtime

By the end of this lesson you can read the 64-bit `mtime` counter safely through two 32-bit halves, and turn tick counts into milliseconds at 100 MHz.

The last lesson counted cycles with a CSR. The DE10-Lite's processor also has a counter sitting on the bus at a memory address, like the LEDs and switches in [Memory-mapped I/O: devices at addresses](#/m6-io-1). It is called `mtime`, and reading it takes some care because it is wider than one load.

## Step 1: mtime is a counter that never stops

Recall the counter `q <= q + 1` from [Shift registers and counters](#/m3-reg-5). `mtime` is exactly that: a register that adds 1 on every tick of a 100 MHz clock, from the moment of power-on. It is 64 bits wide. It lives in the CPU's interrupt hardware, and the manual puts its two halves at consecutive words:

```text
address        what you read
0xFF202100     mtime low half  (bits 31..0)
0xFF202104     mtime high half (bits 63..32)
```

One tick is 10 ns (the period of 100 MHz). So a tick count converts to time by dividing: 100,000,000 ticks per second, 100,000 ticks per millisecond.

Why 64 bits? A 32-bit counter at 100 MHz wraps after 2^32 ticks, which is 2^32 x 10 ns, about 43 seconds. (In Lecture 18 the instructor said "a minute and a half" out loud, which was a rough guess; the arithmetic gives 43 s.) A 64-bit counter takes 2^64 x 10 ns, almost 6000 years, so it never wraps in practice. You read it like any other register, but you must read two words, which causes trouble in Step 3.

```quiz
`mtime` has counted for exactly 2 seconds since power-on. What does the full 64-bit value read?

= 200000000
= 200,000,000
hint: How many ticks per second at 100 MHz?
hint: 2 x 100,000,000.

> 100 MHz is 100,000,000 ticks a second, so two seconds is 200,000,000. That fits in the low half; the high half is still 0.
```

```code
title: Milliseconds to ticks
lang: c
hint: Press Check. The starter multiplies by 1000, which would be right for 1 MHz.
hint: One millisecond is 100,000 ticks at 100 MHz.
hint: `return ms * 100000;`
Write `ticks_from_ms(ms)`: how many `mtime` ticks pass in `ms` milliseconds. (`uint32_t` holds delays up to about 42,000 ms.)

~~~starter
uint32_t ticks_from_ms(uint32_t ms) {
  return ms * 1000;
}
~~~
~~~check
CHECK("1 ms", 100000, ticks_from_ms(1));
CHECK("10 ms", 1000000, ticks_from_ms(10));
CHECK("2000 ms", 200000000, ticks_from_ms(2000));
CHECK("0 ms", 0, ticks_from_ms(0));
~~~
~~~solution
uint32_t ticks_from_ms(uint32_t ms) {
  return ms * 100000;
}
~~~
```

## Step 2: 64-bit numbers in C

The processor loads 32 bits at a time, so C code reads the two halves as `uint32_t`, then joins them into a `uint64_t`, an unsigned 64-bit integer ([Types and sizes](#/m6-c-2)). The join puts the high half 32 places up and ORs in the low half ([Operators, bits and shifts](#/m6-c-3)):

```c
uint64_t t = ((uint64_t)hi << 32) | lo;
```

The cast `(uint64_t)` comes first so that the shift happens in 64 bits. Without it, `hi << 32` shifts a 32-bit number by its full width. That is undefined in C and the page stops the program with "shift exponent 32 is too large for 32-bit type". The bits you wanted would be lost anyway.

Worked example: `hi = 2`, `lo = 0x540BE400`. The value is `2 << 32` (8,589,934,592) plus `0x540BE400` (1,410,065,408), which is 10,000,000,000 ticks, or 100 seconds.

```code
title: Join two halves
lang: c
hint: Press Check. The starter adds the halves instead of placing the high half 32 bits up.
hint: Cast `hi` to `uint64_t` first, then shift left by 32, then OR with `lo`.
hint: `return ((uint64_t)hi << 32) | lo;`
Write `join(hi, lo)`: the 64-bit value whose upper 32 bits are `hi` and lower 32 bits are `lo`.

~~~starter
uint64_t join(uint32_t hi, uint32_t lo) {
  return hi + lo;
}
~~~
~~~check
CHECK("hi 1, lo 5 (0x100000005)", 0x100000005ull, join(1, 5));
CHECK("hi 0, lo 0xFFFFFFFF", 0xFFFFFFFFull, join(0, 0xFFFFFFFF));
CHECK("hi 2, lo 0x540BE400 (10,000,000,000)", 10000000000ull, join(2, 0x540BE400));
CHECK("hi 0xFFFF, lo 0", 0xFFFF00000000ull, join(0xFFFF, 0));
~~~
~~~solution
uint64_t join(uint32_t hi, uint32_t lo) {
  return ((uint64_t)hi << 32) | lo;
}
~~~
```

```quiz
`hi` is a `uint32_t` holding 1. Which line builds the 64-bit value 0x1_0000_0000 from it?

- [ ] `uint64_t t = hi << 32;` :: The shift happens in 32 bits, before the result is stored into the 64-bit variable. The variable's size does not change how wide the shift is.
- [ ] `uint64_t t = (uint64_t)(hi << 32);` :: The cast comes too late. `hi << 32` is already computed in 32 bits and the 1 has been shifted out.
- [x] `uint64_t t = (uint64_t)hi << 32;`
- [ ] `uint64_t t = hi * 32;` :: This is 32, not 2^32. Multiplying by 32 shifts by 5 places.

> C chooses the width of an operation from its operands, not from where the answer goes. Cast one operand to 64 bits first, and the shift is a 64-bit shift.
```

The same rule bites in multiplication. A constant in C is an `int` unless told otherwise. Worked example, with `s` a `uint32_t` holding 50 seconds:

```c
uint64_t bad  = s * 100000000;       // 705,032,704
uint64_t good = s * 100000000ull;    // 5,000,000,000
```

In the first line both operands are 32 bits, so the multiply is done in 32 bits. 5,000,000,000 is more than a `uint32_t` holds (about 4.29 billion), so it wraps to 705,032,704 before it is stored. The suffix `ull` (unsigned long long, 64 bits) makes the constant 64 bits, so the multiply is 64 bits too. Shifts are the same: `1ull << 40` is 2^40, while `1 << 40` has the shift bug from above.

```code
title: Seconds to ticks in 64 bits
lang: c
hint: Press Check. The starter multiplies in 32 bits, so anything over about 42 seconds wraps around.
hint: Make one operand 64 bits before the multiply: put the `ull` suffix on the constant.
hint: `return s * 100000000ull;`
Write `ticks_from_s(s)`: how many `mtime` ticks pass in `s` seconds, as a 64-bit number.

~~~starter
uint64_t ticks_from_s(uint32_t s) {
  return s * 100000000;
}
~~~
~~~check
CHECK("1 s", 100000000ull, ticks_from_s(1));
CHECK("42 s still fits in 32 bits", 4200000000ull, ticks_from_s(42));
CHECK("50 s (5,000,000,000) does not fit in 32 bits", 5000000000ull, ticks_from_s(50));
CHECK("one hour", 360000000000ull, ticks_from_s(3600));
CHECK("0 s", 0, ticks_from_s(0));
~~~
~~~solution
uint64_t ticks_from_s(uint32_t s) {
  return s * 100000000ull;
}
~~~
```

## Step 3: The torn read

A load fetches one 32-bit word, so reading `mtime` takes two loads, and `mtime` keeps counting between them. Usually that does not matter. The trouble is when the low half rolls from 0xFFFFFFFF to 0 and the high half goes up by one between your two reads.

Trace with the high half 0, the low half 0xFFFFFFFF, reading high first:

```text
step                          mtime now                 you hold
read high                     0x00000000_FFFFFFFF       hi = 0
(one tick passes)             0x00000001_00000000
read low                      0x00000001_00000000       lo = 0
joined                                                  0x00000000_00000000
```

You got 0. The real time is about 0x1_0000_0000, so the answer is about 43 seconds wrong, and it is an old time, not even one that mtime ever showed. The read was "torn": the two halves came from two different moments.

The fix, from Lecture 18 slide 31, is to read the high half again after the low half. If it changed, the low half may belong to the next high value, so start over:

```c
do {
  hi = high_half();
  lo = low_half();
} while (hi != high_half());
```

If the high half is the same before and after, it cannot have rolled over in between, so the two halves match.

```quiz
The low half reads 0xFFFFFFFF and the high half is 7. You read low first and then high, and a tick happens between the two reads. What do you get?

- [ ] 0x00000007_FFFFFFFF, the correct value. :: That is the value before the tick. The low half was read before the tick, but the high half after it.
- [x] 0x00000008_FFFFFFFF, about 43 seconds too large.
- [ ] 0x00000007_00000000, which is only slightly off. :: This would need the low half to be read after the roll-over. Here it was read before.
- [ ] A crash, because the halves disagree. :: Hardware does not know the halves belong together. You get a number that was never the time.

> Low was read as 0xFFFFFFFF (before the tick), high as 8 (after it). The joined value 0x8_FFFFFFFF is 2^32 ticks, about 43 s, in the future.
```

```quiz
Why does the loop read the high half a second time instead of the low half?

- [ ] The low half changes too fast, so comparing it twice would nearly always differ. :: It does change fast, but a roll-over of the low half is the event we are watching for, and that shows in the high half.
- [ ] The high half is the less accurate one, so it needs a second reading. :: Both halves are exact. The problem is only that they were read at different moments.
- [ ] Reading a register twice makes the hardware lock it until the next read. :: Reads change nothing on `mtime`. It keeps counting.
- [x] A low-half roll-over bumps the high half, so an unchanged high half means none.

> The high half moves only when the low half rolls over, once every 43 seconds. If it is the same before and after the low-half read, that read was safe.
```

## Step 4: Write the safe read

The page cannot put a counter at 0xFF202100. In [Memory-mapped I/O](#/m6-io-1) the page pointed a `volatile uint32_t *const` at an array, but an array cannot count by itself, so here a stand-in function plays `mtime`. On the board the two reads would be `MTIME[0]` and `MTIME[1]`, with `volatile uint32_t *const MTIME = (uint32_t *)0xFF202100;` (volatile so that every read goes to the hardware, as in [volatile](#/m6-io-2)). `mtime_read(0)` returns the low half, `mtime_read(1)` the high half, and each read lets one tick pass, as the real counter does between loads. The check sets `sim_mtime` to a starting value and calls your function.

Starting at 0xFFFFFFFF, the naive version (high, then low) gets 0, as in the trace. A correct read returns a value just after 0x1_0000_0000.

```code
title: Did the read tear?
lang: c
hint: Press Check. The starter never asks for a retry.
hint: The read is suspect when the high half read before is not the same as the high half read after.
hint: `return hi_before != hi_after;`
Write `must_retry(hi_before, hi_after)`: return 1 if the two reads of the high half differ (the low half may belong to the next high value, so read again), and 0 if they match.

~~~starter
int must_retry(uint32_t hi_before, uint32_t hi_after) {
  return 0;
}
~~~
~~~check
CHECK("high 0 then 1 (rolled over in between)", 1, must_retry(0, 1));
CHECK("high 7 then 7 (no roll-over)", 0, must_retry(7, 7));
CHECK("high 0xFFFFFFFF then 0 (the very top rolled)", 1, must_retry(0xFFFFFFFFu, 0));
CHECK("high 0 then 0", 0, must_retry(0, 0));
~~~
~~~solution
int must_retry(uint32_t hi_before, uint32_t hi_after) {
  return hi_before != hi_after;
}
~~~
```

```code
title: Read mtime safely
lang: c
hint: Press Check. The starter reads high and then low once, so a roll-over tears it.
hint: Put both reads inside a loop that repeats while the high half read before differs from the high half read after.
hint: `do { hi = mtime_read(1); lo = mtime_read(0); } while (hi != mtime_read(1));` then `return join(hi, lo);`
Write `get_mtime()`: read the high half, the low half and the high half again, and repeat if the two high halves differ. Return the joined 64-bit value. `mtime_read` is the page's stand-in for the hardware: do not change it.

~~~starter
uint64_t sim_mtime;                       /* the page's stand-in for mtime */
uint32_t mtime_read(int word) {           /* 0 = low half, 1 = high half */
  uint64_t v = sim_mtime++;               /* one tick passes at every read */
  return word ? (uint32_t)(v >> 32) : (uint32_t)v;
}

uint64_t join(uint32_t hi, uint32_t lo) {
  return ((uint64_t)hi << 32) | lo;
}

uint64_t get_mtime(void) {
  uint32_t hi = mtime_read(1);
  uint32_t lo = mtime_read(0);
  return join(hi, lo);
}
~~~
~~~check
uint64_t r;
sim_mtime = 0xFFFFFFFFull;
r = get_mtime();
CHECK_TRUE("start 0xFFFFFFFF: result is just after 0x100000000", r >= 0x100000000ull && r < 0x100000010ull, "the halves were torn: high and low came from different moments");
sim_mtime = 5;
r = get_mtime();
CHECK_TRUE("start 5: result is just after 5", r >= 5 && r < 21, "no roll-over here, so the value should be about 5");
sim_mtime = 0x1FFFFFFFEull;
r = get_mtime();
CHECK_TRUE("start 0x1FFFFFFFE: result is just after the start", r >= 0x1FFFFFFFEull && r < 0x20000000Eull, "high 1 then low after the roll-over would be too small");
~~~
~~~solution
uint64_t sim_mtime;                       /* the page's stand-in for mtime */
uint32_t mtime_read(int word) {           /* 0 = low half, 1 = high half */
  uint64_t v = sim_mtime++;               /* one tick passes at every read */
  return word ? (uint32_t)(v >> 32) : (uint32_t)v;
}

uint64_t join(uint32_t hi, uint32_t lo) {
  return ((uint64_t)hi << 32) | lo;
}

uint64_t get_mtime(void) {
  uint32_t hi, lo;
  do {
    hi = mtime_read(1);
    lo = mtime_read(0);
  } while (hi != mtime_read(1));
  return join(hi, lo);
}
~~~
```

## Step 5: Put it together: elapsed time and a safe write

Two jobs remain. First, turning two `mtime` values into milliseconds: subtract in 64 bits and divide by 100,000. The subtraction is correct even if the low half rolled over between them, because the whole 64-bit values are subtracted.

Second, writing `mtime` (or later `mtimecmp`, the compare register). Writing is torn too, in the other direction. If you write the high half first, the old low half may still be near 0xFFFFFFFF and roll over, bumping your new high half by one. Lecture 18 slide 30 writes the low half 0 first, so it cannot roll over, then the high half, then the real low half.

```text
old mtime = 0x00000000_FFFFFFFE, want 0x00000005_00000010

wrong order: write high 5     mtime = 0x00000005_FFFFFFFE
             (two ticks pass) mtime = 0x00000006_00000000   <- high is now 6
             write low 0x10   mtime = 0x00000006_00000010   <- off by one in the high half

right order: write low 0      mtime = 0x00000000_00000000   <- cannot roll over soon
             write high 5     mtime = 0x00000005_00000000
             write low 0x10   mtime = 0x00000005_00000010
```

```quiz
Why does `mtime_set` write the low half as 0 first, instead of writing the real low half straight away?

- [x] An old low half near the top could roll over and bump the new high.
- [ ] A write to the low half is always faster than a write to the high half. :: Both are ordinary stores and take the same time. Speed is not the reason.
- [ ] The hardware ignores the first write to any 64-bit register pair. :: Every store is taken. The order is chosen to avoid a roll-over, not to skip a write.
- [ ] Writing 0 first safely resets the whole interrupt controller. :: Nothing is reset. The 0 only keeps the low half far from rolling over for the next few ticks.

> With the low half set to 0, it will not roll over for billions of ticks, so the high half written next stays exactly what you wrote.
```

```code
title: Elapsed time and a safe write
lang: c
hint: Press Check. The starter divides by the wrong number and writes the high half first.
hint: 100,000 ticks make 1 ms. For the write, call `mtime_write` in the order: word 0 with 0, word 1 with the high half, word 0 with the low half.
hint: `mtime_write(0, 0); mtime_write(1, (uint32_t)(t >> 32)); mtime_write(0, (uint32_t)t);`
Write `elapsed_ms(start, now)` (milliseconds between two `mtime` values at 100 MHz) and `mtime_set(t)` (write the 64-bit `t` through `mtime_write` in the safe order). `mtime_write` is the page's stand-in; it records each write in a log.

~~~starter
uint32_t mtime_regs[2];                   /* the page's stand-in for the two mtime words */
int wlog_n;
int wlog_word[8];
uint32_t wlog_val[8];
void mtime_write(int word, uint32_t v) {
  wlog_word[wlog_n] = word;
  wlog_val[wlog_n] = v;
  wlog_n++;
  mtime_regs[word] = v;
}

uint64_t elapsed_ms(uint64_t start, uint64_t now) {
  return (now - start) / 1000;
}

void mtime_set(uint64_t t) {
  mtime_write(1, (uint32_t)(t >> 32));
  mtime_write(0, (uint32_t)t);
}
~~~
~~~check
CHECK("250 ms", 250, elapsed_ms(1000, 1000 + 250 * 100000ull));
CHECK("across the 43 s roll-over: 3000 ms", 3000, elapsed_ms(0x1FFFFFFFFull, 0x1FFFFFFFFull + 300000000ull));
CHECK("a few hundred ticks is 0 ms", 0, elapsed_ms(0xFFFFFF00ull, 0x100000100ull));
CHECK("2^32 ticks, about 42949 ms", 42949, elapsed_ms(0, 0x100000000ull));
wlog_n = 0;
mtime_set(0x500000010ull);
CHECK("three writes", 3, wlog_n);
CHECK("first write goes to the low word", 0, wlog_word[0]);
CHECK("first write is 0", 0, wlog_val[0]);
CHECK("second write goes to the high word", 1, wlog_word[1]);
CHECK("second write is the high half 5", 5, wlog_val[1]);
CHECK("third write goes to the low word", 0, wlog_word[2]);
CHECK("third write is the low half 0x10", 0x10, wlog_val[2]);
~~~
~~~solution
uint32_t mtime_regs[2];                   /* the page's stand-in for the two mtime words */
int wlog_n;
int wlog_word[8];
uint32_t wlog_val[8];
void mtime_write(int word, uint32_t v) {
  wlog_word[wlog_n] = word;
  wlog_val[wlog_n] = v;
  wlog_n++;
  mtime_regs[word] = v;
}

uint64_t elapsed_ms(uint64_t start, uint64_t now) {
  return (now - start) / 100000;
}

void mtime_set(uint64_t t) {
  mtime_write(0, 0);
  mtime_write(1, (uint32_t)(t >> 32));
  mtime_write(0, (uint32_t)t);
}
~~~
```

## Recap

- `mtime` is a 64-bit counter that adds 1 every 10 ns (100 MHz) from power-on, at 0xFF202100 (low) and 0xFF202104 (high) on the DE10-Lite.
- 100,000 ticks make 1 ms, and the low half alone wraps after about 43 s.
- Join halves with `((uint64_t)hi << 32) | lo`. The cast first, or the shift is 32 bits wide and wrong.
- Read high, low, high again, and repeat if the highs differ, so a roll-over cannot tear the value.
- To write a 64-bit value, set the low half to 0 first, then the high half, then the real low half.
