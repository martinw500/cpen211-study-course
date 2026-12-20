# Key interrupts and edge capture

By the end of this lesson you can explain the KEY port's interruptmask and edgecapture registers (a press is remembered in a flip-flop until software writes 1 to clear it), enable KEY interrupts on both the device and the CPU side, and write a KEY ISR.

## Step 1: Why the port remembers edges

You read the keys in [Bits in device registers: keys and hex displays](#/m6-io-3): the data register at 0xFF200050 shows KEY1 and KEY0 *right now*, with pressed = 1. That is not enough once interrupts are involved. The handler may be busy with the timer ISR, or the main program may have the master switch off for a moment, so the KEY ISR can run a while after the press. By then the finger may be gone, and the data register reads 0.

So the KEY port has two more registers (DE10-Lite manual, section 3.3.1):

```text
0xFF200050  data           bit 1 KEY1, bit 0 KEY0: what the keys are doing now
0xFF200058  interruptmask  1 = this key may send an interrupt request
0xFF20005C  edgecapture    1 = this key was pressed since software last cleared the bit
```

Each edgecapture bit is a flip-flop. The instructor: "Oh, the edge bits. Those are just flip flops. And they just tell you that it saw a 0 to 1 transition." When the key's value goes from 0 to 1, the flip-flop is set. After that it holds its 1 ([The D flip-flop](#/m3-mem-3)) whatever the key does, until software clears it. A tap is remembered:

```text
time (ticks)    0     10    20    30    40   ...  1000
KEY1 (data)     0     1     1     0     0          0      tapped from 10 to 30
edge bit 1      0     1     1     1     1          1      set at 10, held
                                                         ^ ISR runs here: data says 0, edge says 1
```

The page models the edge flip-flops in C. `edge_tick(keys)` is called once per tick with the data bits of that tick. The hardware sets an edge bit where the key is 1 now *and* was 0 on the previous tick.

```code
title: The edge-capture flip-flops
lang: c
hint: Press Check. The starter copies the key values, so a released key loses its bit.
hint: A rising edge is "1 now and 0 before": `keys & ~prev`. OR it into `edge` so old bits stay set. Then remember `keys` as `prev`.
hint: `edge |= keys & ~prev; prev = keys;`
Write `edge_tick(keys)`: set the `edge` bits for keys that went from 0 to 1 since the last tick, keep every bit that is already set, and remember `keys` for next time.

~~~starter
uint32_t edge;      /* the edgecapture flip-flops */
uint32_t prev;      /* the key values one tick ago */

void edge_tick(uint32_t keys) {
  edge = keys;
  prev = keys;
}
~~~
~~~check
edge_tick(0x0); edge_tick(0x2);
CHECK("KEY1 pressed: edge 0x2", 0x2, edge);
edge_tick(0x2); edge_tick(0x0);
CHECK("KEY1 held, then released: edge still 0x2", 0x2, edge);
edge_tick(0x1);
CHECK("then KEY0 pressed: edge 0x3", 0x3, edge);
edge = 0;
edge_tick(0x1);
CHECK("cleared while KEY0 is still held: no new edge, 0x0", 0x0, edge);
edge_tick(0x0); edge_tick(0x1);
CHECK("KEY0 released and pressed again: edge 0x1", 0x1, edge);
~~~
~~~solution
uint32_t edge;      /* the edgecapture flip-flops */
uint32_t prev;      /* the key values one tick ago */

void edge_tick(uint32_t keys) {
  edge |= keys & ~prev;
  prev = keys;
}
~~~
```

```quiz
KEY0 is tapped and released. 2000 ticks later the KEY ISR runs and reads both registers. What does it find?

- [ ] data = 0b01 and edge = 0b01, because the port holds the data bit until the ISR has read it. :: The data register is live. It shows the key as it is now: released.
- [ ] data = 0b00 and edge = 0b00, because an edge only lasts one tick, like a pulse would. :: The edge bit is a flip-flop: once set, it stays 1 until software clears it.
- [ ] data = 0b00 and edge = 0b00, because reading the data register first clears the edge bits. :: Reading never changes edgecapture. Only writing 1s to it clears a bit.
- [x] data = 0b00 and edge = 0b01: the key is up now, but the press was remembered.

> The data register shows the present, and KEY0 is up. The edge flip-flop caught the 0-to-1 change and has held it since. "It gives you observability of something that happened in the past" (Lecture 18).
```

## Step 2: Write 1 to clear

The edge bits stay set until software clears them, and the interrupt request stays up while an enabled edge bit is 1. So clearing the edge bit is the KEY ISR's "remove cause". The rule is unusual (manual): "Writing a 1 into a bit position in the Edgecapture register clears the bit to 0 and deasserts the interrupt request." Writing 0 to a bit leaves it alone.

```text
edge = 0b11    write 0b10  ->  edge = 0b01   (only bit 1 cleared)
edge = 0b11    write 0b00  ->  edge = 0b11   (nothing cleared)
```

Why such a strange rule? It lets the ISR clear exactly the presses it has seen. The usual pattern (manual, Listing 6, the C example) is: read edgecapture, then write the same value back.

```c
uint32_t pressed = *(KEY_ptr + 3);   // read edgecapture
*(KEY_ptr + 3) = pressed;            // clear exactly those bits
```

Suppose KEY0 is pressed just *between* those two lines. Its bit is set after the read, so it is not in `pressed`, and writing `pressed` back leaves it set. The next interrupt will report it. Writing 0b11 instead would wipe it out unseen.

On the page, `edge_read()` and `edge_write(v)` stand in for the load and store. `edge_write` clears the bits that are 1 in `v`, as the hardware does. When `press_during_isr` is set, `edge_read` also plays a KEY0 press arriving just after the read.

```code
title: Read the edges and clear exactly those
lang: c
hint: Press Check. The starter reads the edges but never clears them, so the request would stay up.
hint: Write back the very value you read. The hardware clears the 1 bits and leaves the others.
hint: `uint32_t e = edge_read(); edge_write(e); return e;`
Write `key_events()`: read the edgecapture register, clear exactly the bits that were read, and return them.

~~~starter
uint32_t edge;                 /* stand-in for edgecapture at 0xFF20005C */
int press_during_isr;
uint32_t edge_read(void) {
  uint32_t v = edge;
  if (press_during_isr) edge |= 0x1;   /* KEY0 is pressed just after the read */
  return v;
}
void edge_write(uint32_t v) {          /* write 1 to clear */
  edge &= ~v;
}

uint32_t key_events(void) {
  return edge_read();
}
~~~
~~~check
edge = 0x2;
CHECK("edge 0x2: returns 0x2", 0x2, key_events());
CHECK("and edge is cleared to 0", 0x0, edge);
edge = 0x3;
CHECK("edge 0x3: returns 0x3", 0x3, key_events());
CHECK("and edge is cleared to 0", 0x0, edge);
edge = 0x2; press_during_isr = 1;
CHECK("KEY1 seen, KEY0 pressed just after the read: returns 0x2", 0x2, key_events());
CHECK("the new KEY0 press is still captured: edge 0x1", 0x1, edge);
~~~
~~~solution
uint32_t edge;                 /* stand-in for edgecapture at 0xFF20005C */
int press_during_isr;
uint32_t edge_read(void) {
  uint32_t v = edge;
  if (press_during_isr) edge |= 0x1;   /* KEY0 is pressed just after the read */
  return v;
}
void edge_write(uint32_t v) {          /* write 1 to clear */
  edge &= ~v;
}

uint32_t key_events(void) {
  uint32_t e = edge_read();
  edge_write(e);
  return e;
}
~~~
```

```quiz
The edgecapture register holds 0b11. Thinking "clear means 0", a student writes 0 to it. What happens?

- [ ] Both bits clear, since writing 0 to a register sets every bit of it to 0. :: Not for this register: a 0 means "leave this bit alone".
- [x] Nothing clears, the request stays up, and the ISR runs again right after its return.
- [ ] Both bits clear, but the port waits for the next key press before it lets go of the request. :: Nothing clears, so the request never drops in the first place.
- [ ] Only KEY0 clears, since a write of 0 goes to bit 0 first and the rest is ignored. :: The write goes to all bits at once, and every bit treats a 0 as "keep".

> Writing 0 changes nothing in edgecapture, so the bits stay 1, the request stays up, and the CPU takes the KEY interrupt again as soon as the handler returns. The fix is to write 1s: the same value that was read.
```

## Step 3: Turning KEY interrupts on

A KEY interrupt has to pass two gates, one in the device and one in the CPU:

```figure
circuit
A KEY interrupt passes a gate in the device, then one in the CPU
in e=1 m mi=1 ms=1
r = AND e m {KEY port}
i = AND r mi ms {CPU}
label e "edge[k]"
label m "mask[k]"
label mi "mie[18]"
label ms "mstatus MIE"
label r "mip[18]"
out i@interrupt
```

- **Device side:** set bit `k` of interruptmask (0xFF200058) for each key that may interrupt. Lecture 18: "anytime an input is triggered, then the mask bits have to be set to a one."
- **CPU side:** set `mie` bit 18 (0x40000) and the master switch, in the safe order from [Control registers and how to set them](#/m6-irq-2).

Clear old edges first. A key pressed before your program started may have left a 1 in edgecapture. The moment you enable it, that stale press fires an interrupt.

One fact about this board: the Lab 10 page says "the Computer System presently generates interrupts on a key release, not on a key press as documented". So the interrupt may come when the finger lifts. Code that reads edgecapture and clears what it read works either way.

```quiz
A program writes 0b11 to the KEY port's interruptmask and turns the master switch on, but never sets `mie` bit 18. KEY1 is pressed. What happens?

- [ ] The CPU takes interrupt 18, since the mask bits are what enable a key. :: The mask is only the device's gate. The CPU's own gate, `mie` bit 18, is still 0.
- [x] The edge bit is set and `mip` bit 18 goes to 1, but the CPU takes no interrupt.
- [ ] The press is lost, since the edge bit is set only if the CPU accepts KEY interrupts. :: Edge capture works with no interrupts at all; a program can poll it.
- [ ] The CPU takes the interrupt, but reports it as interrupt 3, the software interrupt. :: The cause would be 18 if it were taken. It is not taken at all.

> The device raises its request (the edge bit is 1 and its mask bit is 1), so `mip` bit 18 is 1. But the CPU's AND gate needs `mie` bit 18 too. The press waits in edgecapture until something enables it or reads it.
```

The page stands in for the two KEY registers with plain variables, and for `mie` with `sim_mie`. Write the device and CPU setup in the safe order: clear stale edges, set the mask, then set the `mie` bit without disturbing the timer's bit.

```code
title: Enable KEY interrupts
lang: c
hint: Press Check. The starter sets the mask but leaves a stale edge, and it overwrites `mie`. Touch `edge` only through `edge_write`, as the board would.
hint: Write 0b11 to edgecapture (via `edge_write`) to clear old presses, write 0b11 to the mask, then OR bit 18 into `sim_mie`.
hint: `edge_write(0x3); *KEY_MASK = 0x3; sim_mie |= 1u << 18;`
Write `setup_keys()`: clear any stale edges of KEY1 and KEY0, let both keys interrupt, and enable IRQ 18 in `sim_mie` while keeping its other bits.

~~~starter
uint32_t fake_mask;                         /* stand-in for interruptmask, 0xFF200058 */
volatile uint32_t *const KEY_MASK = &fake_mask;
uint32_t edge;                              /* stand-in for edgecapture, 0xFF20005C */
int edge_writes;
void edge_write(uint32_t v) { edge &= ~v; edge_writes++; } /* write 1 to clear */
uint32_t sim_mie;                           /* stand-in for the mie CSR */

void setup_keys(void) {
  *KEY_MASK = 0x3;
  sim_mie = 1u << 18;
}
~~~
~~~check
edge = 0x1; sim_mie = 0x80; fake_mask = 0;
setup_keys();
CHECK("stale KEY0 edge cleared: edge 0", 0x0, edge);
CHECK_TRUE("cleared through edge_write", edge_writes > 0, "clear edgecapture by writing 1s with edge_write; on the board, edge = 0 is a write of 0, which clears nothing");
CHECK("both keys may interrupt: mask 0x3", 0x3, fake_mask);
CHECK("mie: KEY bit 18 set, timer bit 7 kept: 0x40080", 0x40080, sim_mie);
edge = 0x3; sim_mie = 0;
setup_keys();
CHECK("both stale edges cleared", 0x0, edge);
CHECK("mie from 0: 0x40000", 0x40000, sim_mie);
~~~
~~~solution
uint32_t fake_mask;                         /* stand-in for interruptmask, 0xFF200058 */
volatile uint32_t *const KEY_MASK = &fake_mask;
uint32_t edge;                              /* stand-in for edgecapture, 0xFF20005C */
int edge_writes;
void edge_write(uint32_t v) { edge &= ~v; edge_writes++; } /* write 1 to clear */
uint32_t sim_mie;                           /* stand-in for the mie CSR */

void setup_keys(void) {
  edge_write(0x3);          /* forget presses from before */
  *KEY_MASK = 0x3;          /* device side: both keys may interrupt */
  sim_mie |= 1u << 18;      /* CPU side: IRQ 18 */
}
~~~
```

## Step 4: More than one key at a time

Edgecapture can hold several bits at once. If both keys were pressed before the ISR ran, both bits are 1, and the ISR must handle both. An `if ... else if` would handle one and clear both, losing the other press.

```quiz
The handler was busy for a while. In that time KEY1 was tapped, then KEY0 was tapped. Neither is held now. What does edgecapture hold when the KEY ISR finally reads it? Type it in binary, like 0b01.

= 0b11
= 11
= 3
= 0x3
hint: Each key has its own flip-flop, and each was set by its own press.
hint: Bit 1 for KEY1, bit 0 for KEY0.

> Both flip-flops were set and neither was cleared, so both bits are 1: 0b11. The order of the presses is not recorded; only that each happened.
```

```code
title: Count presses on both keys
lang: c
hint: Press Check. The starter uses `else if`, so when both bits are set it counts only KEY1.
hint: Test bit 1 and bit 0 with two separate `if`s, after clearing exactly the bits you read.
hint: `uint32_t e = edge_read(); edge_write(e); if (e & 0x2) presses[1]++; if (e & 0x1) presses[0]++;`
Write `key_isr()`: read edgecapture, clear exactly those bits, and add 1 to `presses[1]` if KEY1's bit was set and to `presses[0]` if KEY0's bit was set. The stand-ins work as in Step 2, including a KEY0 press that can arrive just after the read.

~~~starter
uint32_t edge;                         /* stand-in for edgecapture at 0xFF20005C */
int press_during_isr;
uint32_t edge_read(void) {
  uint32_t v = edge;
  if (press_during_isr) { press_during_isr = 0; edge |= 0x1; }  /* KEY0 pressed just after the read */
  return v;
}
void edge_write(uint32_t v) { edge &= ~v; }
int presses[2];

void key_isr(void) {
  uint32_t e = edge_read();
  edge_write(e);
  if (e & 0x2) presses[1]++;
  else if (e & 0x1) presses[0]++;
}
~~~
~~~check
edge = 0x1; key_isr();
CHECK("KEY0 only: presses[0] = 1", 1, presses[0]);
CHECK("KEY0 only: presses[1] = 0", 0, presses[1]);
CHECK("edge cleared", 0x0, edge);
edge = 0x3; key_isr();
CHECK("both keys: presses[0] = 2", 2, presses[0]);
CHECK("both keys: presses[1] = 1", 1, presses[1]);
CHECK("both bits cleared", 0x0, edge);
edge = 0x2; key_isr();
CHECK("KEY1 only: presses[1] = 2", 2, presses[1]);
CHECK("KEY1 only: presses[0] stays 2", 2, presses[0]);
edge = 0x2; press_during_isr = 1; key_isr();
CHECK("KEY0 pressed during the ISR is kept for next time: edge 0x1", 0x1, edge);
key_isr();
CHECK("and counted by the next interrupt: presses[0] = 3", 3, presses[0]);
~~~
~~~solution
uint32_t edge;                         /* stand-in for edgecapture at 0xFF20005C */
int press_during_isr;
uint32_t edge_read(void) {
  uint32_t v = edge;
  if (press_during_isr) { press_during_isr = 0; edge |= 0x1; }  /* KEY0 pressed just after the read */
  return v;
}
void edge_write(uint32_t v) { edge &= ~v; }
int presses[2];

void key_isr(void) {
  uint32_t e = edge_read();
  edge_write(e);
  if (e & 0x2) presses[1]++;
  if (e & 0x1) presses[0]++;
}
~~~
```

## Step 5: Put it together: a stopwatch

A stopwatch uses both kinds of interrupt. The timer ISR (given) adds 1 to `elapsed` on every tick while `running` is 1. You write the KEY ISR: KEY0 starts or stops the watch, KEY1 resets `elapsed` to 0, and LEDR bit 0 shows whether it is running. In Lab 10 you would use the same idea, a KEY ISR that only records what was pressed and a timer ISR that acts on it, to steer the snake.

```code
title: Stopwatch keys
lang: c
hint: Press Check. The starter toggles `running` but never clears the edges, ignores KEY1, and never updates the LEDs.
hint: Read and clear the edges first. KEY0 (bit 0) flips `running`, KEY1 (bit 1) sets `elapsed` to 0. Then copy `running` to the LEDs.
hint: `uint32_t e = edge_read(); edge_write(e); if (e & 0x1) running = !running; if (e & 0x2) elapsed = 0; *LEDR = running;`
Write `key_isr()` for the stopwatch. Handle both keys if both bits are set.

~~~starter
uint32_t edge;                          /* stand-in for edgecapture at 0xFF20005C */
uint32_t edge_read(void) { return edge; }
void edge_write(uint32_t v) { edge &= ~v; }
uint32_t fake_ledr;                     /* stand-in for the LEDs at 0xFF200000 */
volatile uint32_t *const LEDR = &fake_ledr;
int running, elapsed;

void timer_isr(void) {                  /* given: one tick of the stopwatch */
  if (running) elapsed++;
}

void key_isr(void) {
  if (edge_read() & 0x1) running = !running;
}
~~~
~~~check
edge = 0x1; key_isr();
CHECK("KEY0: running", 1, running);
CHECK("LEDR shows running: 1", 1, fake_ledr);
CHECK("edge cleared after KEY0", 0x0, edge);
timer_isr(); timer_isr(); timer_isr();
CHECK("three ticks while running: elapsed 3", 3, elapsed);
edge = 0x1; key_isr();
CHECK("KEY0 again: stopped", 0, running);
CHECK("LEDR shows stopped: 0", 0, fake_ledr);
timer_isr();
CHECK("a tick while stopped: elapsed stays 3", 3, elapsed);
edge = 0x2; key_isr();
CHECK("KEY1: elapsed reset to 0", 0, elapsed);
CHECK("KEY1 does not start it", 0, running);
elapsed = 5; edge = 0x3; key_isr();
CHECK("both keys at once: reset", 0, elapsed);
CHECK("both keys at once: and started", 1, running);
CHECK("both bits cleared", 0x0, edge);
~~~
~~~solution
uint32_t edge;                          /* stand-in for edgecapture at 0xFF20005C */
uint32_t edge_read(void) { return edge; }
void edge_write(uint32_t v) { edge &= ~v; }
uint32_t fake_ledr;                     /* stand-in for the LEDs at 0xFF200000 */
volatile uint32_t *const LEDR = &fake_ledr;
int running, elapsed;

void timer_isr(void) {                  /* given: one tick of the stopwatch */
  if (running) elapsed++;
}

void key_isr(void) {
  uint32_t e = edge_read();
  edge_write(e);
  if (e & 0x1) running = !running;
  if (e & 0x2) elapsed = 0;
  *LEDR = running;
}
~~~
```

```quiz
A student changes the design: the KEY ISR only sets `reset_req = 1` for KEY1, and the timer ISR, which runs once a second, sets `elapsed = 0` and clears `reset_req` when it sees the request. What changes for the user?

- [x] A reset now happens at the next tick, up to a second late, but a KEY1 press is never lost.
- [ ] KEY1 presses between ticks are lost, because the timer ISR only looks once per second. :: The request is stored in `reset_req` until the timer ISR reads it, as the edge bit stored the press.
- [ ] Nothing at all changes, because both ISRs run at the same moment when a key is pressed. :: The CPU runs one ISR at a time. The KEY ISR runs at the press; the timer ISR runs at the next tick.
- [ ] The stopwatch stops counting, because the timer ISR is now too slow to add 1 to `elapsed`. :: Checking one flag adds a few instructions. The ISR still runs every tick.

> The KEY ISR records, the timer ISR acts. The request waits in a variable, so nothing is lost; it just takes effect at the next tick. This split, record in one ISR and act in the other, is how Lab 10 joins its two ISRs.
```

## Recap

- The data register shows the keys now. Each edgecapture bit is a flip-flop that is set when its key goes 0 to 1 and stays 1 until software clears it, so a short tap is not missed.
- Write 1 to clear an edge bit; writing 0 leaves it. Read edgecapture and write the same value back, which clears exactly what you saw and keeps a press that arrived in between.
- A KEY interrupt needs the device's interruptmask bit and the CPU's `mie` bit 18 (and the master switch). Clear stale edges before enabling.
- Several edge bits can be set at once: test each with its own `if`.
- On this board the KEY interrupt presently comes on release. Reading and clearing edgecapture works for either edge.
