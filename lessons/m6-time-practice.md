# Course practice: timers

Questions from the course's own material, plus new ones, on everything in this unit: delay loops and cycle counts, reading `mtime`, steady time steps with deadlines, and the interval timer. Take your time and use the hints.

## Official questions

Lab 10 step (2) says: "Update the delay() function to poll the current mtime until it passes the next time period." The task below is based on Lab 10 step (2), and is a smaller piece of it. In Lab 10 you would do this inside your Lab 9 game loop, with the real `mtime` at 0xFF202100. Here the page's `read_now()` plays `mtime`.

```code
title: delay() that polls until the next period
lang: c
hint: Press Check. The starter waits one period after it is called, so a late step makes the next one late too.
hint: Wait until the clock reaches `next_deadline`, then move `next_deadline` forward by `PERIOD`. Do not read the clock to set it.
hint: `while (read_now() < next_deadline) { }` then `next_deadline += PERIOD;`
Based on Lab 10 step (2). Write `delay_until_next()`: poll the time until it reaches `next_deadline`, then advance `next_deadline` by `PERIOD`. The first deadline is set by the game before the loop starts.

~~~starter
uint64_t sim_now;                          /* the page's stand-in for mtime */
uint64_t read_now(void) { return sim_now++; }   /* one tick passes per read */
uint64_t next_deadline;
#define PERIOD 10

void delay_until_next(void) {
  uint64_t until = read_now() + PERIOD;
  while (read_now() < until) { }
}
~~~
~~~check
sim_now = 0; next_deadline = 10;
delay_until_next();
CHECK("first call: time is just past the deadline 10", 11, (long long)sim_now);
CHECK("first call: deadline moves to 20", 20, (long long)next_deadline);
sim_now += 3;                              /* a step of work */
delay_until_next();
CHECK("second call: time is just past 20", 21, (long long)sim_now);
CHECK("second call: deadline moves to 30", 30, (long long)next_deadline);
sim_now = 35;                              /* the work ran late */
delay_until_next();
CHECK("late: it returns after one read", 36, (long long)sim_now);
CHECK("late: the next deadline stays on schedule at 40", 40, (long long)next_deadline);
~~~
~~~solution
uint64_t sim_now;                          /* the page's stand-in for mtime */
uint64_t read_now(void) { return sim_now++; }   /* one tick passes per read */
uint64_t next_deadline;
#define PERIOD 10

void delay_until_next(void) {
  while (read_now() < next_deadline) { }
  next_deadline += PERIOD;
}
~~~
```

Based on Lecture 18 (Nov 12), slide 31, which reads `mtime` safely in C. The original loop is:

```c
do {
  mtime_h = *(time_ptr + 1);                // read mtime-hi
  mtime_l = *(time_ptr + 0);                // read mtime-lo
} while (mtime_h != *(time_ptr + 1));       // if mtime-hi has changed, repeat
```

One line is changed so that the last line reads `} while (mtime_h != *(time_ptr + 0));`: it compares the high half with the low half.

```quiz
With that one change, what does the function do on the board?

- [ ] It works exactly as before, because it still reads both halves twice. :: Before, the test compared the high half read earlier with the high half read again. Now it compares the high half with the low half, which are unrelated numbers.
- [ ] It still works, but a torn read can come back every 43 seconds or so. :: The test is no longer about roll-over at all, so it does not guard against it in any way.
- [ ] It fails to compile, because `*(time_ptr + 0)` is not allowed there. :: It compiles. It is just a different address.
- [x] It almost never exits: it needs the high half to equal the low half.

> `mtime_h` is small (0 for the first 43 s) and `mtime_l` is changing all the time, so `mtime_h != mtime_l` is nearly always true. The loop only exits when the two happen to match.
```

Based on Lecture 14 (Oct 27), slide 11. The delay loop there runs 10,000,000 passes of three instructions (`nop`, `addi`, `bgt`). The slide gives about 50 ns per instruction on CPUlator and about 0.7 ns on cpen211-ssh.

```quiz
How many seconds does the 10,000,000-pass loop take on CPUlator, at 50 ns per instruction?

= 1.5
= 1.5 s
hint: 10,000,000 passes x 3 instructions is 30,000,000 instructions.
hint: 30,000,000 x 50 ns = 1,500,000,000 ns.

> 30,000,000 x 50 ns is 1.5 billion ns, which is 1.5 s.
```

```quiz
How many milliseconds does the same loop take on cpen211-ssh, at 0.7 ns per instruction? Give a whole number.

= 21
= 21 ms
hint: 30,000,000 instructions x 0.7 ns.
hint: 21,000,000 ns is how many milliseconds?

> 30,000,000 x 0.7 ns = 21,000,000 ns = 21 ms. The same code takes 1.5 s in one place and 21 ms in another, which is the problem with timing by counting instructions.
```

## More practice

```quiz
`mtime` is read as high half 1 and low half 0x05F5E100 (that is 100,000,000). How many whole seconds since power-on is that, at 100 MHz? Type the number.

= 43
= 43 s
hint: The high half 1 stands for 2^32 ticks, which is 4,294,967,296.
hint: 4,294,967,296 + 100,000,000 = 4,394,967,296 ticks. Divide by 100,000,000 and drop the fraction.

> 4,394,967,296 ticks / 100,000,000 ticks per second = 43.9 s, so 43 whole seconds.
```

```quiz
A game uses deadlines every 10 ms: 10, 20, 30, and so on, with `next += 10`. Step 0 starts at time 0, step 1 at 10. Step 1's work takes 12 ms, so it finishes at 22. Step 2's work takes 3 ms. At what time does step 3 start?

- [ ] 35, because step 2 starts at 22, works 3 ms and then waits 10 ms. :: That is "work, then delay". With deadlines there is no fresh 10 ms: after its work, step 2 waits only until the next deadline, 30.
- [x] 30, because step 2 ran late but the deadlines did not move.
- [ ] 22, because the late step shifts every step that comes after it. :: Step 2 starts at 22. Step 3 waits for its own deadline, 30.
- [ ] 40, because a late step makes the loop skip one deadline. :: No deadline is skipped. The deadline for step 3 is 30, whenever step 2 started.

> Step 2's deadline was 20, but step 1's work ran to 22, so step 2 started 2 ms late. Its 3 ms of work ended at 25, and the loop waited for the next deadline, 30. Step 3 starts there.
```

```quiz
You want an interval timer that runs once (no continuous mode) and raises an interrupt request when it times out. You write START and ITO to the control register, nothing else. Type the control word in hex.

= 5
= 0x5
= 0x05
hint: START is bit 2 and ITO is bit 0.
hint: 0b0101.

> START is 1 << 2 = 4 and ITO is 1 << 0 = 1. Together they make 5. CONT (bit 1) is left out, so the timer stops at 0.
```

```quiz
You want an interval timer that restarts by itself and raises an interrupt request each time. You write START, CONT and ITO. Type the control word in hex.

= 7
= 0x7
= 0x07
hint: START is bit 2, CONT is bit 1, ITO is bit 0.
hint: 0b0111.

> 4 + 2 + 1 = 7. Continuous mode adds bit 1 to the one-shot word 5.
```

```code
title: Ticks in one game step
lang: c
hint: Press Check. The starter multiplies instead of dividing.
hint: There are 100,000,000 ticks in a second. A step lasts 1 / steps_per_second of a second.
hint: `return 100000000 / steps_per_second;`
Write `ticks_per_step(steps_per_second)`: the number of 100 MHz ticks in one game step when the game runs that many steps a second. Drop any fraction.

~~~starter
uint32_t ticks_per_step(uint32_t steps_per_second) {
  return 100000000 * steps_per_second;
}
~~~
~~~check
CHECK("10 steps a second", 10000000, ticks_per_step(10));
CHECK("1 step a second", 100000000, ticks_per_step(1));
CHECK("60 steps a second drops the fraction (1666666.67)", 1666666, ticks_per_step(60));
CHECK("100 steps a second", 1000000, ticks_per_step(100));
~~~
~~~solution
uint32_t ticks_per_step(uint32_t steps_per_second) {
  return 100000000 / steps_per_second;
}
~~~
```
