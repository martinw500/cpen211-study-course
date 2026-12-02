# Steady time steps by polling mtime

```video
BYKQ9rk0FEQ | Arduino Sketch with millis() instead of delay() · Programming Electronics Academy · 14 min
```

By the end of this lesson you can run a loop at a fixed rate by waiting for a counter to pass the next deadline, and explain why adding the period to the previous deadline does not drift while waiting after the work does.

The video uses an Arduino, where `millis()` is a counter of milliseconds since power-on. That is the same idea as `mtime` from [The machine timer mtime](#/m6-time-2). Its `delay()` is the loop this lesson replaces.

## Step 1: Why "work, then delay" drifts

A game loop does some work (move the snake, draw it) and then waits so the steps are evenly spaced. The simple loop is:

```c
while (1) {
  work();
  delay(10);      // wait 10 ms
}
```

Each step lasts `work time + 10 ms`. The work time is not constant: a step where the snake eats food draws more than a step where it just moves. So the steps are unevenly spaced, and they run slower than 10 ms each.

Take a delay of 10 ms and work times of 2 ms, then 7 ms, then 1 ms:

```text
time (ms)  0  2        12 19       29 30       40
           |w2|--10---||w7|--10---||w1|--10---|
step 0 starts at 0, step 1 at 12, step 2 at 29, step 3 at 40
```

The gaps between steps are 12, 17 and 11 ms, not 10. The error adds up: step 2 starts at 29 instead of 20. That slip is called **drift**. In Lab 9 you would see it as a snake that speeds up and slows down by itself.

```quiz
A loop does `work(); delay(10);` and the work takes 2 ms, then 7 ms. At what time in ms does the third step start, counting from the start of the first at 0?

= 29
hint: Step 1 starts at 0 + 2 + 10.
hint: Step 2 starts at that time plus 7 plus 10.

> Step 1 starts at 12 (2 + 10). Step 2 starts at 12 + 7 + 10 = 29, not at 20.
```

```code
title: When does a step start?
lang: c
hint: Press Check. The starter counts only the delays.
hint: Each earlier step adds its work time and the delay. Loop over the steps before step `k`.
hint: `for (int i = 0; i < k; i++) t += work[i] + delay;`
Write `start_with_delay(work, k, delay)`: when step number `k` starts (step 0 starts at 0), when each step is `work[i]` and then a delay of `delay`. `work` is an array of work times in ms.

~~~starter
uint32_t start_with_delay(const uint32_t *work, int k, uint32_t delay) {
  return k * delay;
}
~~~
~~~check
uint32_t w[] = {2, 7, 1, 4};
CHECK("step 0", 0, start_with_delay(w, 0, 10));
CHECK("step 1 starts after 2 + 10", 12, start_with_delay(w, 1, 10));
CHECK("step 2", 29, start_with_delay(w, 2, 10));
CHECK("step 3", 40, start_with_delay(w, 3, 10));
CHECK("step 4", 54, start_with_delay(w, 4, 10));
~~~
~~~solution
uint32_t start_with_delay(const uint32_t *work, int k, uint32_t delay) {
  uint32_t t = 0;
  for (int i = 0; i < k; i++) {
    t += work[i] + delay;
  }
  return t;
}
~~~
```

## Step 2: Wait for a deadline, not for a duration

Fix the drift by changing what you wait for. Instead of "wait 10 ms after the work", say "step n must start at time n x 10 ms". The deadline is a point on the clock, so how long the work took no longer matters:

```c
uint64_t next = get_mtime() + PERIOD;     // the first deadline
while (1) {
  work();
  while (get_mtime() < next) { }          // poll until the deadline passes
  next += PERIOD;                         // the next deadline: one period after THIS one
}
```

The last line is the one that matters. It adds the period to the *previous deadline*, not to the time now. If you wrote `next = get_mtime() + PERIOD` instead, you would be back to "wait after the work", and the drift returns.

If the work takes 2 ms, the polling loop spends 8 ms. If it takes 7 ms it spends 3. If the work ever takes longer than the period, the deadline has already passed, the wait takes no time at all, and the next deadline is still on schedule, so the loop catches up.

On the page, a stand-in `read_now()` plays `mtime`: it returns the time and lets one tick pass at each read, so polling uses up time as it does on the board.

```code
title: Poll until the deadline
lang: c
hint: Press Check. The starter does not poll at all.
hint: Keep reading the time while it is below `deadline`, and count each read that failed the test.
hint: `while (read_now() < deadline) polls++;`
Write `wait_until(deadline)`: keep reading the time until it is no longer below `deadline`, and return the number of reads that were still too early. `read_now` is the page's stand-in for `mtime`.

~~~starter
uint64_t sim_now;                          /* the page's stand-in for mtime */
uint64_t read_now(void) { return sim_now++; }   /* one tick passes per read */

uint32_t wait_until(uint64_t deadline) {
  uint32_t polls = 0;
  return polls;
}
~~~
~~~check
uint32_t p;
sim_now = 0;
p = wait_until(10);
CHECK("from 0 to a deadline of 10: 10 early reads", 10, p);
CHECK("after the wait, time has passed the deadline", 11, (long long)sim_now);
sim_now = 25;
p = wait_until(20);
CHECK("deadline already passed: no early reads", 0, p);
sim_now = 100;
p = wait_until(100);
CHECK("reading exactly the deadline is not early", 0, p);
~~~
~~~solution
uint64_t sim_now;                          /* the page's stand-in for mtime */
uint64_t read_now(void) { return sim_now++; }   /* one tick passes per read */

uint32_t wait_until(uint64_t deadline) {
  uint32_t polls = 0;
  while (read_now() < deadline) polls++;
  return polls;
}
~~~
```

```quiz
The deadline is 20 and the work for this step takes until time 25. What does `wait_until(20)` do, and what happens to the steps after it?

- [ ] It waits for the counter to wrap around and come back to 20, which takes years. :: The counter only goes up, and it is 64 bits wide, so it will not wrap in practice. The test `time < 20` is already false.
- [ ] It waits 20 more ticks, to keep every step the same length as the others. :: That would be a delay again. `wait_until` knows nothing about step length, only about a deadline.
- [x] It returns at once. The next deadline is still 30, so the steps catch up.
- [ ] It crashes with an error, because the deadline is already in the past. :: A comparison `time < deadline` is just false. Nothing crashes.

> A late step costs nothing extra to wait for, because `next += PERIOD` keeps the following deadlines on the fixed schedule. One slow step makes that step late, not the whole game.
```

## Step 3: Starting on a boundary

The first deadline can be "now plus one period". Lecture 18 slide 32 does something neater: it picks the next time that is a whole multiple of the period, like the next full second on a clock. For period `P`, that is:

```c
(now / P + 1) * P
```

C's `/` on integers drops the fraction ([Types and sizes](#/m6-c-2)), so `now / P` is how many whole periods have passed. Adding 1 moves to the next one, and multiplying by `P` turns that count back into a time.

With `P = 100000000` (1 s at 100 MHz) and `now = 234567890`: `now / P` is 2, plus 1 is 3, times `P` is 300,000,000. If `now` is already exactly 200,000,000, the answer is 300,000,000, not 200,000,000. The deadline must be in the future.

```quiz
`P` is 100 and `now` is 250. What does `(now / P + 1) * P` give?

= 300
hint: 250 / 100 drops the fraction.
hint: (2 + 1) x 100.

> 250 / 100 = 2 (the fraction is dropped), 2 + 1 = 3, and 3 x 100 = 300.
```

```code
title: The next boundary
lang: c
hint: Press Check. The starter rounds up to the nearest multiple, which keeps `now` when it is already on a boundary.
hint: Divide, add 1, multiply back. The deadline must be strictly after `now`.
hint: `return (now / period + 1) * period;`
Write `next_boundary(now, period)`: the next multiple of `period` strictly after `now`. Use 64-bit values, as `mtime` is.

~~~starter
uint64_t next_boundary(uint64_t now, uint64_t period) {
  return (now + period - 1) / period * period;
}
~~~
~~~check
CHECK("234567890 with period 100000000", 300000000ull, next_boundary(234567890ull, 100000000ull));
CHECK("exactly on a boundary: 200000000", 300000000ull, next_boundary(200000000ull, 100000000ull));
CHECK("now 0", 100, next_boundary(0, 100));
CHECK("one tick before a boundary", 100, next_boundary(99, 100));
CHECK("past 2^32 ticks", 0x200000000ull, next_boundary(0x1FFFFFFFFull, 0x100000000ull));
~~~
~~~solution
uint64_t next_boundary(uint64_t now, uint64_t period) {
  return (now / period + 1) * period;
}
~~~
```

## Step 4: Changing the speed

A fixed period is easy. Lab 10 asks for more. Part of Lab 10 step (1), word for word: "Modify your program so the game speed can be increased/decreased on the fly, eg using SW[9:0]." The switches are 10 bits, so they give a number from 0 to 1023. The period can be computed from them each step, and since `next += period` uses the current period, a change takes effect at the next deadline.

A period of 0 would make every deadline already past, so the game would never wait. Add 1 so the smallest value of the switches still gives a period. Using 1 ms per switch step at 100 MHz (100,000 ticks):

```c
period = ((sw & 0x3FF) + 1) * 100000;     // 1 ms to 1024 ms
```

The `& 0x3FF` keeps only the low 10 bits, since a register read may carry other bits.

```code
title: Period from the switches
lang: c
hint: Press Check. The starter allows a period of 0 and lets extra bits through.
hint: Mask with `0x3FF` first, then add 1, then multiply by 100,000 ticks.
hint: `return ((sw & 0x3FF) + 1) * 100000;`
Write `period_from_switches(sw)`: the period in ticks for the switch value `sw`: 1 ms per step of the switches, starting at 1 ms for 0.

~~~starter
uint32_t period_from_switches(uint32_t sw) {
  return sw * 100000;
}
~~~
~~~check
CHECK("switches 0 give 1 ms", 100000, period_from_switches(0));
CHECK("switches 9 give 10 ms", 1000000, period_from_switches(9));
CHECK("switches 0x3FF give 1024 ms", 102400000, period_from_switches(0x3FF));
CHECK("bits above the 10 switches are ignored", 100000, period_from_switches(0x400));
~~~
~~~solution
uint32_t period_from_switches(uint32_t sw) {
  return ((sw & 0x3FF) + 1) * 100000;
}
~~~
```

Lab 9's README has a speed rule too, quoted word for word: "have the timestep shorten by 1/10th of the original timestep after eating each food pellet." After `score` pellets the period is `base - score * (base / 10)`. After 10 pellets that reaches 0, and after 11 it would go below zero, which in an unsigned number wraps to a huge value. So a real game needs a floor. Here the floor is one tenth of the base.

```code
title: A faster game after each pellet
lang: c
hint: Press Check. The starter wraps around once the score is past 10.
hint: Work out how much to cut, `score * (base / 10)`, but never cut more than `base - base / 10`. Cap the cut before subtracting, so the subtraction cannot go below 0.
hint: `uint32_t cut = score * (base / 10); if (cut > base - base / 10) cut = base - base / 10; return base - cut;`
Write `period_after(score, base)`: the period after `score` pellets, shortened by `base / 10` per pellet and never shorter than `base / 10`. (A smaller piece of a Lab 9 rule.)

~~~starter
uint32_t period_after(uint32_t score, uint32_t base) {
  return base - score * (base / 10);
}
~~~
~~~check
CHECK("no pellets", 100, period_after(0, 100));
CHECK("3 pellets", 70, period_after(3, 100));
CHECK("9 pellets reaches the floor", 10, period_after(9, 100));
CHECK("10 pellets stays at the floor", 10, period_after(10, 100));
CHECK("12 pellets stays at the floor", 10, period_after(12, 100));
CHECK("a different base", 800000, period_after(2, 1000000));
CHECK("base 105, 9 pellets: cut 90, not yet at the floor", 15, period_after(9, 105));
CHECK("base 105, 10 pellets: floor of 10", 10, period_after(10, 105));
~~~
~~~solution
uint32_t period_after(uint32_t score, uint32_t base) {
  uint32_t cut = score * (base / 10);
  if (cut > base - base / 10) cut = base - base / 10;
  return base - cut;
}
~~~
```

```quiz
Why does `period_from_switches` add 1 instead of returning `sw * 100000`?

- [x] With the switches down the period would be 0, so the game would never wait.
- [ ] The switches count from 1, so the board adds an offset to the register value. :: The switch register is plain binary and reads 0 when all are down. The +1 is a choice made in the code.
- [ ] Without the +1 the multiplication could overflow 32 bits for large values. :: The largest switch value times 100,000 is about 102 million, far below 4 billion.
- [ ] A period of 0 would make `mtime` stop counting until the next reset. :: `mtime` counts whatever you do. The harm is that no wait remains.

> A wait of 0 ticks is no wait. The +1 sets the fastest allowed speed to 1 ms per step.
```

## Step 5: Put it together: a steady loop

Now both halves in one place. From Lab 10 step (2): "Update the delay() function to poll the current mtime until it passes the next time period." This task is based on that step and is a smaller piece of it, not the whole lab.

You write `run_steps(start, steps, period)`: run `steps` game steps, each doing the page's `do_work(i)` (which uses up 2, 7 or 3 ticks) and then waiting for the next deadline, with no drift. You also write `steps_in_window(start, end, period)`, the count of deadlines that fall after `start` and no later than `end`, to compare against.

`wait_until`, `sim_now` and `do_work` are given, from Step 2 and the page.

```code
title: Run steady steps
lang: c
hint: Press Check. The starter waits one period after the work, so each step slips.
hint: Make the first deadline `start + period` before the loop. Inside the loop, call `wait_until(next)` and then add `period` to `next`. Never read the time to compute `next`.
hint: `uint64_t next = start + period; for (...) { do_work(i); wait_until(next); next += period; }`, and `steps_in_window` is `(end - start) / period`.
Write `run_steps(start, steps, period)` using deadlines that advance by `period` each step. Then write `steps_in_window(start, end, period)`: how many of the deadlines `start + period`, `start + 2 x period`, ... are at or before `end`.

~~~starter
uint64_t sim_now;                          /* the page's stand-in for mtime */
uint64_t read_now(void) { return sim_now++; }
void do_work(int i) {                      /* work of 2, 7 or 3 ticks, in turn */
  static const uint32_t work_ticks[3] = {2, 7, 3};
  sim_now += work_ticks[i % 3];
}
uint32_t wait_until(uint64_t deadline) {
  uint32_t polls = 0;
  while (read_now() < deadline) polls++;
  return polls;
}

void run_steps(uint64_t start, int steps, uint64_t period) {
  for (int i = 0; i < steps; i++) {
    do_work(i);
    wait_until(read_now() + period);
  }
}

uint32_t steps_in_window(uint64_t start, uint64_t end, uint64_t period) {
  return (end - start + period) / period;
}
~~~
~~~check
CHECK("deadlines in 0..100, period 10", 10, steps_in_window(0, 100, 10));
CHECK("deadlines in 0..99, period 10", 9, steps_in_window(0, 99, 10));
CHECK("deadlines in 5..5", 0, steps_in_window(5, 5, 10));
sim_now = 1000;
run_steps(1000, 6, 10);
CHECK("6 steps finish at the 6th deadline (1060) plus the last read", 1061, (long long)sim_now);
CHECK("the finish time holds exactly 6 deadlines", 6, steps_in_window(1000, sim_now - 1, 10));
sim_now = 0;
run_steps(0, 20, 10);
CHECK("20 steps, no drift", 201, (long long)sim_now);
~~~
~~~solution
uint64_t sim_now;                          /* the page's stand-in for mtime */
uint64_t read_now(void) { return sim_now++; }
void do_work(int i) {                      /* work of 2, 7 or 3 ticks, in turn */
  static const uint32_t work_ticks[3] = {2, 7, 3};
  sim_now += work_ticks[i % 3];
}
uint32_t wait_until(uint64_t deadline) {
  uint32_t polls = 0;
  while (read_now() < deadline) polls++;
  return polls;
}

void run_steps(uint64_t start, int steps, uint64_t period) {
  uint64_t next = start + period;
  for (int i = 0; i < steps; i++) {
    do_work(i);
    wait_until(next);
    next += period;
  }
}

uint32_t steps_in_window(uint64_t start, uint64_t end, uint64_t period) {
  return (end - start) / period;
}
~~~
```

```quiz
In `run_steps`, which change brings back the drift?

- [ ] Moving `do_work(i)` to after the `wait_until(next)` line in the loop. :: The work then happens right after each deadline, which is also steady. Only the order of work and waiting changes, not the schedule.
- [ ] Calling `do_work(i)` twice in each pass of the loop. :: More work leaves less of each period to wait, but the deadlines stay at start + n x period.
- [ ] Printing the step number inside the loop, once for every step. :: Extra work changes how much of each period is left to wait, not when the deadlines are.
- [x] Replacing `next += period;` with `next = read_now() + period;`.

> `next += period` keeps every deadline at `start + n x period`. Reading the clock to compute `next` makes each deadline depend on when the work finished, so every step's lateness is carried into all the later deadlines.
```

## Recap

- "Work, then delay" gives steps as long as `work + delay`, and the work time varies, so the steps drift.
- Wait for a deadline instead: `while (time < next) {}` then `next += PERIOD`, adding to the previous deadline and never to now.
- A late step makes no wait, and the following deadlines stay on schedule, so the loop catches up.
- `(now / P + 1) * P` is the next multiple of `P` strictly after `now`.
- A speed that changes on the fly is just a new period used by the next `next += period`, and it needs a floor so the period never becomes 0.
