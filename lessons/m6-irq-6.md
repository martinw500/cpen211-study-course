# Sharing data with an interrupt

```video
qsflCf6ahXU | Introduction to RTOS Part 9 - Hardware Interrupts | Digi-Key Electronics · DigiKey · 15 min
```

By the end of this lesson you can keep ISRs short, pass results to the main program through a `volatile` shared variable, and stop the read-modify-write race by turning interrupts off around it.

The video uses an ESP32 board with an operating system called FreeRTOS. Skip the parts about tasks and semaphores. The parts that apply here are the short ISR, the `volatile` shared variable, and the "critical section", where interrupts are turned off for a few lines.

## Step 1: ISRs must be quick

Recall from [Timer interrupts](#/m6-irq-4): when the CPU takes an interrupt, it turns the master switch off by itself, and `mret` turns it back on. So while one ISR runs, every other interrupt waits. A slow timer ISR delays the KEY ISR, and an ISR slower than the timer period misses ticks.

Lecture 18, slide 37: "Exception processing must be QUICK ... ISRs must be efficient (no waiting/polling!)". The instructor: "I'm not going to sit here and compute the last digit of pi ... If you want something computed, it should be in the main program. And the exception handler should just set a flag that says compute something for me."

So an ISR has an intended **side effect**: it changes a **shared variable** (a global that both the ISR and the main program use), and the main program does the slow work when it sees the change.

```text
timer ISR:     score_dirty = 1;                  (a few instructions)
main loop:     if (score_dirty) {                (whenever main gets to it)
                 score_dirty = 0;
                 redraw_score();                 (slow: thousands of pixels)
               }
```

```quiz
Which job belongs inside a timer ISR?

- [ ] Redrawing the whole screen, so that the picture is updated at exactly the right moment. :: Thousands of stores with every other interrupt waiting. Set a flag and let main redraw.
- [ ] Waiting in a loop for the UART to have space, then printing the new score from the ISR. :: Slide 37 says it outright: "no waiting/polling!" in an ISR.
- [x] Moving `mtimecmp` on by one period and setting a flag that tells main a tick has passed.
- [ ] Working out the next 1000 moves of the game, so that main never has to do any of the work. :: Long computing is main's job; the ISR should be back in a few dozen instructions.

> The ISR removes the cause (moves `mtimecmp`) and leaves a short message (the flag). Everything slow happens in the main program, which can be interrupted itself.
```

On the page, `redraw_score()` stands in for the slow drawing. It counts how often it was called from inside an ISR, using `in_isr`, which the page's `run_isr()` sets while the ISR runs. When `tick_during_redraw` is set, it also plays a tick that lands in the middle of the slow redraw. That is why main clears the flag *before* redrawing: the new tick sets it again and gets its own redraw.

```code
title: Move the slow work to main
lang: c
hint: Press Check. The starter redraws inside the ISR.
hint: In the ISR, only set `score_dirty = 1`. In `main_step`, if `score_dirty` is 1, clear it *first*, then call `redraw_score()`.
hint: ISR: `score_dirty = 1;`. `main_step`: `if (score_dirty) { score_dirty = 0; redraw_score(); }`
Rewrite `timer_isr()` so it only sets the flag `score_dirty`, and write `main_step()` (one pass of the main loop): if the flag is set, clear it and redraw.

~~~starter
volatile int score_dirty;
int redraws, redraws_in_isr, in_isr, tick_during_redraw;
void redraw_score(void) {                 /* stand-in for slow drawing */
  redraws++;
  if (in_isr) redraws_in_isr++;
  if (tick_during_redraw) { tick_during_redraw = 0; score_dirty = 1; }  /* a tick lands mid-redraw */
}

void timer_isr(void) {
  redraw_score();
}

void main_step(void) {
}

void run_isr(void) {                      /* the page plays the hardware */
  in_isr = 1; timer_isr(); in_isr = 0;
}
~~~
~~~check
run_isr();
run_isr();
CHECK("two ticks: no drawing inside the ISR", 0, redraws_in_isr);
main_step();
CHECK("main redraws once for both ticks", 1, redraws);
main_step();
CHECK("nothing new: main does not redraw again", 1, redraws);
run_isr();
main_step();
CHECK("one more tick: one more redraw", 2, redraws);
CHECK("still none inside the ISR", 0, redraws_in_isr);
run_isr(); tick_during_redraw = 1;
main_step();
main_step();
CHECK("a tick during the redraw gets its own redraw (clear the flag first): 4", 4, redraws);
~~~
~~~solution
volatile int score_dirty;
int redraws, redraws_in_isr, in_isr, tick_during_redraw;
void redraw_score(void) {                 /* stand-in for slow drawing */
  redraws++;
  if (in_isr) redraws_in_isr++;
  if (tick_during_redraw) { tick_during_redraw = 0; score_dirty = 1; }  /* a tick lands mid-redraw */
}

void timer_isr(void) {
  score_dirty = 1;
}

void main_step(void) {
  if (score_dirty) {
    score_dirty = 0;
    redraw_score();
  }
}

void run_isr(void) {                      /* the page plays the hardware */
  in_isr = 1; timer_isr(); in_isr = 0;
}
~~~
```

## Step 2: Shared variables are volatile

Look at a main program that waits for the game to end:

```c
int game_over;               // set to 1 by the timer ISR
...
while (!game_over) { }       // wait
show_final_score();
```

Nothing inside the loop changes `game_over`, and the loop calls no function. As [volatile](#/m6-io-2) showed, the compiler may then load `game_over` into a register once and test the register forever. The ISR's store to memory is never seen, and the game never ends. The compiler cannot know that an interrupt will change the variable.

The fix is the same as for a device register: declare it `volatile int game_over;`. Then every read in the loop is a real load. The instructor's last words in Lecture 18: "be careful of those shared variables because they can change in value at any time. You might need to declare it volatile in the main program."

```quiz
A shared `int counter` (not volatile) is bumped by the timer ISR. Main runs `while (1) { *LEDR = counter; }` and the LEDs never change. Why?

- [ ] The ISR's store goes to a copy of `counter` that is private to the ISR and never reaches memory. :: The ISR stores to the one real `counter` in memory. It is main that stops looking.
- [x] The compiler kept `counter` in a register and stopped loading it, so main shows a stale value.
- [ ] `*LEDR` is volatile, so the compiler drops the line as a store whose value can never change. :: `volatile` keeps a store; it never removes one.
- [ ] An ISR may not write a global unless it saves the variable on the stack before it returns. :: An ISR may write globals freely. That is how it talks to main.

> Main's loop never changes `counter`, so the compiler may read it once and reuse the register. Making it `volatile int counter;` forces a load every time round the loop.
```

The page compiles without optimisation, so it cannot show the compiler skipping a read. The check looks at the declarations instead.

```code
title: Declare the shared variables
lang: c
hint: Press Check. The two declarations are plain `int`.
hint: Put `volatile` in front of each type.
hint: `volatile int counter;` and `volatile int game_over;`
`counter` and `game_over` are shared between the timer ISR and the main program. Fix their declarations.

~~~starter
int counter;
int game_over;

void timer_isr(void) {
  counter++;
  if (counter == 3) game_over = 1;
}
~~~
~~~check
CHECK_TRUE("counter is volatile", _Generic(&counter, volatile int *: 1, default: 0), "declare it volatile int counter;");
CHECK_TRUE("game_over is volatile", _Generic(&game_over, volatile int *: 1, default: 0), "declare it volatile int game_over;");
timer_isr(); timer_isr();
CHECK("two ticks: not over yet", 0, game_over);
timer_isr();
CHECK("third tick: game over", 1, game_over);
~~~
~~~solution
volatile int counter;
volatile int game_over;

void timer_isr(void) {
  counter++;
  if (counter == 3) game_over = 1;
}
~~~
```

## Step 3: The read-modify-write race

`count++` looks like one step, but the CPU does it in three: load `count` into a register, add 1, store it back. An interrupt can land between any two. Lecture 18, slide 38, traced with real values:

```text
step  who    what                                       count in memory   main's register
1     main   starts count++                             5
2     main   lw: reads count                            5                 5
3     IRQ    the interrupt is taken
4     ISR    count = 0  (a message to main)              0                 5
5     main   addi, sw: writes register + 1              6                 6
6     main   the ISR's 0 is gone, overwritten            6
```

This is a **race**: the result depends on exactly when the interrupt arrives. Most of the time it doesn't hit those few instructions, so the bug shows up rarely and is hard to find.

The page plays the interrupt with `maybe_interrupt()`: if interrupts are enabled and one is pending, it runs the ISR right there. It stands for "the interrupt can arrive at this point".

```c
volatile int count;
int irq_enabled = 1, irq_pending = 0;
void isr(void) { count = 0; }
void maybe_interrupt(void) {
  if (irq_enabled && irq_pending) { irq_pending = 0; isr(); }
}
int read_count(void) {   // one load of count...
  int v = count;
  maybe_interrupt();     // ...and the interrupt may land right after it
  return v;
}
void unsafe_increment(void) {
  int tmp = read_count();  // read
  count = tmp + 1;         // modify, write
}
```

```quiz
`count` is 5 and an interrupt is pending. Main calls `unsafe_increment()`. What is `count` afterwards? Type a number.

= 6
hint: `tmp` is read before the ISR runs (inside `read_count`).
hint: The ISR sets `count` to 0, then main writes `tmp + 1`.

> `tmp` = 5. The ISR sets `count` = 0. Then main writes 5 + 1 = 6 over it. The ISR's message is lost.
```

The fix: turn interrupts off around the three steps, so nothing can land in the middle. Off must come *before* the read: an interrupt between the read and the "off" is just as bad. A pending interrupt is not lost; it waits, and is taken the moment interrupts are back on. On the board that is `csrci mstatus, 0x8` before and `csrsi mstatus, 0x8` after. On the page it is `irq_enabled = 0` and `irq_enabled = 1`, followed by a `maybe_interrupt()` for the interrupt that was waiting.

```code
title: A safe increment
lang: c
hint: Press Check. With an interrupt pending, the ISR's 0 is overwritten.
hint: Turn interrupts off before `read_count()` (the interrupt can land inside it) and back on after the write. Then call `maybe_interrupt()` for the interrupt that was waiting.
hint: `irq_enabled = 0; int tmp = read_count(); count = tmp + 1; irq_enabled = 1; maybe_interrupt();`
Write `safe_increment()`: the same read, add and write as `unsafe_increment`, but with interrupts off around them, so the ISR runs only after the write.

~~~starter
volatile int count;
int irq_enabled = 1, irq_pending = 0;
void isr(void) { count = 0; }
void maybe_interrupt(void) {              /* the page plays the hardware */
  if (irq_enabled && irq_pending) { irq_pending = 0; isr(); }
}
int read_count(void) {                    /* one load of count; the interrupt may land right after */
  int v = count;
  maybe_interrupt();
  return v;
}

void safe_increment(void) {
  int tmp = read_count();
  count = tmp + 1;
}
~~~
~~~check
count = 5; irq_pending = 0;
safe_increment();
CHECK("no interrupt: 5 becomes 6", 6, count);
count = 5; irq_pending = 1;
safe_increment();
CHECK("interrupt pending: the ISR runs after the write, so count ends 0", 0, count);
CHECK("the pending interrupt was taken", 0, irq_pending);
CHECK("interrupts are back on", 1, irq_enabled);
~~~
~~~solution
volatile int count;
int irq_enabled = 1, irq_pending = 0;
void isr(void) { count = 0; }
void maybe_interrupt(void) {              /* the page plays the hardware */
  if (irq_enabled && irq_pending) { irq_pending = 0; isr(); }
}
int read_count(void) {                    /* one load of count; the interrupt may land right after */
  int v = count;
  maybe_interrupt();
  return v;
}

void safe_increment(void) {
  irq_enabled = 0;            /* csrci mstatus, 0x8 on the board */
  int tmp = read_count();
  count = tmp + 1;
  irq_enabled = 1;            /* csrsi mstatus, 0x8 */
  maybe_interrupt();          /* the waiting interrupt is taken now */
}
~~~
```

## Step 4: One writer per variable

Turning interrupts off works, but it delays every interrupt, so keep those sections a few lines long. Often a better fix is a design with nothing to protect: **let only one side write each variable**.

- The ISR only ever adds to `ticks`. Main never writes `ticks`.
- Main keeps its own `seen`, the ticks it has already handled. The ISR never touches `seen`.
- Main reads `ticks` **once** into a local, and works with that copy.

If the ISR bumps `ticks` right after main's read, main simply sees that tick next time. Nothing is overwritten, because each variable has only one writer. A single read or write of an aligned `int` is one `lw` or `sw`, which an interrupt cannot split.

```quiz
Which design has no read-modify-write race between the timer ISR and main?

- [ ] The ISR does `ticks++`, and main does `n = ticks; ticks = 0;` to count the ticks since its last look. :: Main writes `ticks` too. A tick that lands between main's read and its `ticks = 0` is wiped out.
- [ ] Main does `score++` and the ISR does `score = 0` when the game restarts, so that both may change it. :: Two writers with a read-modify-write: exactly slide 38's race.
- [ ] The ISR does `ticks++` and main does `ticks--` each time it handles a tick, so that it goes back to 0. :: Main's `ticks--` is a read-modify-write on a variable the ISR also writes.
- [x] The ISR only adds to `ticks`; main reads it once and keeps its own count, `seen`.

> With one writer per variable, there is no write for an interrupt to overwrite. Main's single read of `ticks` either happens before the ISR's store or after it, and either way the tick is counted, now or next time.
```

On the page, `read_ticks()` is the single load of `ticks`. When `irq_pending` is set, the interrupt lands right after it.

```code
title: Count ticks with one writer each
lang: c
hint: Press Check. The starter resets `ticks` from main, so a tick that lands right after the read is lost.
hint: Never write `ticks` in main. Read it once with `read_ticks()`, return the difference from `seen`, and move `seen` up to what you read.
hint: `int now = read_ticks(); int n = now - seen; seen = now; return n;`
Write `new_ticks()`: return how many ticks have arrived since the last call, without ever writing `ticks`.

~~~starter
volatile int ticks;                       /* written only by the ISR */
int seen;                                 /* written only by main */
int irq_pending;
void isr(void) { ticks++; }
int read_ticks(void) {                    /* one load of ticks; the interrupt may land right after */
  int v = ticks;
  if (irq_pending) { irq_pending = 0; isr(); }
  return v;
}

int new_ticks(void) {
  int n = read_ticks();
  ticks = 0;
  return n;
}
~~~
~~~check
int total = 0;
ticks = 5; irq_pending = 1;
total += new_ticks();
CHECK("first call sees the 5 ticks that were there", 5, total);
total += new_ticks();
CHECK("the tick that landed during the first call is counted next time: 6", 6, total);
isr(); isr();
total += new_ticks();
CHECK("two more ticks: 8 in all, none lost", 8, total);
total += new_ticks();
CHECK("nothing new: still 8", 8, total);
~~~
~~~solution
volatile int ticks;                       /* written only by the ISR */
int seen;                                 /* written only by main */
int irq_pending;
void isr(void) { ticks++; }
int read_ticks(void) {                    /* one load of ticks; the interrupt may land right after */
  int v = ticks;
  if (irq_pending) { irq_pending = 0; isr(); }
  return v;
}

int new_ticks(void) {
  int now = read_ticks();
  int n = now - seen;
  seen = now;
  return n;
}
~~~
```

## Step 5: Put it together: a message from the ISR

Based on Lab 10 step (3) (a much smaller piece of it, only the main program's side): "The ISR detects when a special outcome occurs and must communicate that back to the main program." Here the timer ISR sets `event` to `ATE` (the snake ate a pellet) or `DIED`. Main's `poll_event()` takes the message, clears it so it is handled once, and acts: `ATE` adds 1 to `score`, `DIED` sets `game_over`.

Taking the message is a read and then a write (clear), so it is a race. The check makes the worst case happen: `read_event()` reads `event`, and an interrupt that sets `DIED` lands right after the read, before the clear. A careless clear wipes out the death.

```code
title: Take the message safely
lang: c
hint: Press Check. The second poll finds nothing: the `DIED` that landed between the read and the clear was wiped out.
hint: Turn interrupts off before `read_event()` and back on after `event = NONE;`, then call `maybe_interrupt()`. Act on the copy you read.
hint: `irq_enabled = 0; int e = read_event(); event = NONE; irq_enabled = 1; maybe_interrupt(); if (e == ATE) score++; if (e == DIED) game_over = 1; return e;`
Write `poll_event()`: take the message from `event` and clear it with no race, update `score` or `game_over`, and return the message you took.

~~~starter
#define NONE 0
#define ATE  1
#define DIED 2
volatile int event = NONE;
int score, game_over;
int irq_enabled = 1, irq_pending = 0;
void timer_isr(void) { event = DIED; }    /* this tick, the snake hits a wall */
void maybe_interrupt(void) {              /* the page plays the hardware */
  if (irq_enabled && irq_pending) { irq_pending = 0; timer_isr(); }
}
int read_event(void) {                    /* one load of event; the interrupt may land right after */
  int v = event;
  maybe_interrupt();
  return v;
}

int poll_event(void) {
  int e = read_event();
  event = NONE;
  if (e == ATE) score++;
  if (e == DIED) game_over = 1;
  return e;
}
~~~
~~~check
event = ATE; irq_pending = 1;
CHECK("first poll takes ATE", ATE, poll_event());
CHECK("score 1", 1, score);
CHECK("not over yet", 0, game_over);
CHECK("interrupts are back on", 1, irq_enabled);
CHECK("second poll finds the DIED that arrived meanwhile", DIED, poll_event());
CHECK("game over", 1, game_over);
CHECK("third poll: nothing", NONE, poll_event());
CHECK("score still 1", 1, score);
~~~
~~~solution
#define NONE 0
#define ATE  1
#define DIED 2
volatile int event = NONE;
int score, game_over;
int irq_enabled = 1, irq_pending = 0;
void timer_isr(void) { event = DIED; }    /* this tick, the snake hits a wall */
void maybe_interrupt(void) {              /* the page plays the hardware */
  if (irq_enabled && irq_pending) { irq_pending = 0; timer_isr(); }
}
int read_event(void) {                    /* one load of event; the interrupt may land right after */
  int v = event;
  maybe_interrupt();
  return v;
}

int poll_event(void) {
  irq_enabled = 0;            /* critical section: as short as possible */
  int e = read_event();
  event = NONE;
  irq_enabled = 1;
  maybe_interrupt();          /* a waiting interrupt is taken now */
  if (e == ATE) score++;      /* the slow part, with interrupts on */
  if (e == DIED) game_over = 1;
  return e;
}
~~~
```

```quiz
The snake eats two pellets in two ticks before main polls even once. The ISR sets `event = ATE` both times. What does main see?

- [ ] Two separate `ATE` messages, one for each poll, because the ISR stored the message twice. :: The second store writes the same value over the first. One variable holds one message.
- [ ] Nothing at all, because the second `ATE` clears the first one out of `event`. :: Storing `ATE` again leaves `event` = `ATE`. The message is still there.
- [x] One `ATE`: one variable holds one message, so a pellet is lost and the score ends one short.
- [ ] An error, since the ISR may not write `event` while main has not yet taken the message. :: Nothing checks that. The store just happens.

> A flag remembers *that* something happened, not *how many times*. If events can come faster than main polls, the ISR should count them instead (`pellets++`, with main keeping its own `seen`, as in Step 4).
```

## Recap

- While an ISR runs, other interrupts wait. Keep ISRs short: remove the cause, set a flag or bump a counter, and let main do the slow work.
- A variable shared between an ISR and main must be `volatile`, or main may test a stale copy in a register forever.
- `count++` is read, modify, write. An interrupt landing between the read and the write can lose the ISR's change: a race.
- Fix it by turning interrupts off around the few lines (a pending interrupt waits and is taken afterwards), or by design: one writer per variable, with main reading the shared value once.
- A flag holds one message. If events can pile up, count them.
