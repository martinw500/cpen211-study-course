# Review: devices, timers and interrupts

By the end of this lesson you can turn between a pixel and its address, change one display or one status field without hurting its neighbours, poll a slow device from a function that calls another, spot the races between main, an ISR and the hardware, and join the pieces into one tick of a small game.

## Step 1: Pixels, addresses and displays

The pixel buffer is a RAM whose row is 256 pixels long, 512 bytes, though only 160 columns are shown ([Drawing on the VGA screen](#/m6-io-4)). A hex display word packs one 7-bit pattern per display ([Bits in device registers](#/m6-io-3)).

Going from `(y, x)` to an address is a multiply and an add. The reverse is a divide and a remainder, and it can fail: most addresses in the buffer are not the start of a visible pixel. A function that can fail and also has two answers to give uses its return value for "did it work" and two pointers for the answers.

```code
title: Which pixel is this address?
lang: c
hint: Press Check. The starter never decodes anything.
hint: Take `off = addr - 0x08000000`. Then `y = off / 512` and `r = off % 512`. The pixel is only a real one if `r` is even, `x = r / 2` is below 160 and `y` is below 120. An address below the base makes `off` huge, so the `y` test rejects it.
hint: `uint32_t off = addr - 0x08000000u; uint32_t y1 = off / 512; uint32_t r = off % 512; if (r % 2 != 0 || r / 2 >= 160 || y1 >= 120) return 0; *y = (int)y1; *x = (int)(r / 2); return 1;`
Write `int pixel_of_address(uint32_t addr, int *y, int *x)`. If `addr` is the first byte of a pixel in the visible 160 by 120 area of the DE10-Lite buffer (base 0x08000000, 512 bytes per row, 2 bytes per pixel), store its row in `*y` and its column in `*x` and return 1. Otherwise return 0 and leave `*y` and `*x` alone.

~~~starter
int pixel_of_address(uint32_t addr, int *y, int *x) {
  return 0;
}
~~~
~~~check
int y = -5, x = -5;
CHECK("0x08000000 is a pixel", 1, pixel_of_address(0x08000000u, &y, &x));
CHECK("0x08000000: y = 0", 0, y);
CHECK("0x08000000: x = 0", 0, x);
CHECK("0x08000A08 is a pixel", 1, pixel_of_address(0x08000A08u, &y, &x));
CHECK("0x08000A08: y = 5", 5, y);
CHECK("0x08000A08: x = 4", 4, x);
CHECK("0x08000414 is a pixel", 1, pixel_of_address(0x08000414u, &y, &x));
CHECK("0x08000414: y = 2", 2, y);
CHECK("0x08000414: x = 10", 10, x);
CHECK("bottom right is a pixel", 1, pixel_of_address(0x0800EF3Eu, &y, &x));
CHECK("bottom right: y = 119", 119, y);
CHECK("bottom right: x = 159", 159, x);
y = -5; x = -5;
CHECK("odd address is the middle of a pixel", 0, pixel_of_address(0x08000415u, &y, &x));
CHECK("column 160 is in memory but never shown", 0, pixel_of_address(0x08000140u, &y, &x));
CHECK("row 120 is below the picture", 0, pixel_of_address(0x0800F000u, &y, &x));
CHECK("an address just below the buffer", 0, pixel_of_address(0x07FFFFFEu, &y, &x));
CHECK("a device register is not a pixel", 0, pixel_of_address(0xFF200000u, &y, &x));
CHECK("failures leave y alone", -5, y);
CHECK("failures leave x alone", -5, x);
~~~
~~~solution
int pixel_of_address(uint32_t addr, int *y, int *x) {
  uint32_t off = addr - 0x08000000u;
  uint32_t row = off / 512;
  uint32_t r = off % 512;
  if (r % 2 != 0 || r / 2 >= 160 || row >= 120) {
    return 0;
  }
  *y = (int)row;
  *x = (int)(r / 2);
  return 1;
}
~~~
```

```quiz
HEX1 is showing "2", so its 7 bits are 0x5B. A program runs the line below to put a 9 there. `digits[9]` is 0x67. What does HEX1 show afterwards?

~~~c
*HEX3_HEX0 |= digits[9] << 8;
~~~

- [x] `8`: 0x5B OR 0x67 is every segment.
- [ ] `9`, because the OR writes the 9's pattern into HEX1's bits. :: OR cannot turn a 1 bit off. The old pattern's bits are still there.
- [ ] `2`, because the old digit has priority until it is cleared by a reset. :: Nothing gives the old digit priority. OR just combines the two patterns, bit by bit.
- [ ] Blank, because two writes to the same display cancel out. :: Bits are combined, never cancelled. 0x5B OR 0x67 has more bits on, not fewer.

> 0x5B is 101 1011 and 0x67 is 110 0111. Their OR is 111 1111 = 0x7F, every segment on, which looks like an 8. To change one display, clear its 7 bits with a mask first, then OR the new pattern in.
```

## Step 2: Polling a slow device

A UART sends characters far slower than the CPU can store them, so the CPU reads how many free slots there are (WSPACE, the top 16 bits of the control register) and stores only when there is one ([Polling](#/m6-io-5)). A function that calls another keeps what it needs across the call in `s` registers ([The calling convention](#/m5-fn-2)).

Below, `send` is given. It waits for a free slot, stores `a0` in the data register, and also writes the character into a log so the check can read it. It is allowed to change every `t` register and `a0` to `a2`, like any function. You write `puts_uart`, which sends a whole string and then a new line (10).

```code
title: Send a line
lang: riscv
hint: Press Check. The starter returns without sending anything.
hint: The string's address must survive each `call send`, and so must your count. Put them in `s0` and `s1`, and save `ra`, `s0` and `s1` on the stack at the start and restore them at the end.
hint: `addi sp, sp, -12`, `sw ra, 8(sp)`, `sw s0, 4(sp)`, `sw s1, 0(sp)`, `mv s0, a0`, `li s1, 0`. Loop: `lbu a0, 0(s0)`, `beqz a0, tail`, `call send`, `addi s0, s0, 1`, `addi s1, s1, 1`, `j loop`. At `tail:` `li a0, 10`, `call send`, `mv a0, s1`, restore everything, `ret`.
Write `puts_uart`: `a0` is the address of a null-terminated string. Send each character with `send`, then a new line (10). Return the number of characters before the new line in `a0`. The caller's `s0`, `s1` and `sp` must come back unchanged.

~~~starter
.data
UART_DATA: .word 0      # stands in for 0xFF201000
UART_CTRL: .word 0x00040000   # stands in for 0xFF201004: WSPACE = 4
WAITS:     .word 0      # page only: how often send found the FIFO full
SENT:      .word 0      # page only: how many characters were stored
LOG:       .space 16    # page only: the characters, in order
m_hi:      .asciz "Hi"
m_cpen:    .asciz "CPEN"
m_none:    .asciz ""

.text
send:                   # given: a0 = character; waits for space, then stores it
  la   t0, UART_CTRL
snd_wait:
  lw   t1, 0(t0)
  srli t1, t1, 16
  bne  t1, zero, snd_go
  lui  t2, 0x10         # page only: a slot frees up while we wait
  lw   t1, 0(t0)
  add  t1, t1, t2
  sw   t1, 0(t0)
  la   t2, WAITS
  lw   t1, 0(t2)
  addi t1, t1, 1
  sw   t1, 0(t2)
  j    snd_wait
snd_go:
  la   t0, UART_DATA
  sw   a0, 0(t0)
  la   t0, SENT         # page only: log the character
  lw   t1, 0(t0)
  la   t2, LOG
  add  t2, t2, t1
  sb   a0, 0(t2)
  addi t1, t1, 1
  sw   t1, 0(t0)
  li   t0, -1           # allowed: send wipes the t registers and a0-a2
  li   t1, -1
  li   t2, -1
  li   t3, -1
  li   a0, -1
  li   a1, -1
  li   a2, -1
  ret

puts_uart:
  ret
~~~
~~~check
case: "Hi" then a new line
  la a0, m_hi
  call puts_uart
  la t0, SENT
  lw a1, 0(t0)
  la t0, LOG
  lbu a2, 0(t0)
  lbu a3, 1(t0)
  lbu a4, 2(t0)
expect a1 = 3
expect a2 = 72
expect a3 = 105
expect a4 = 10
case: the return value is the length without the new line
  la a0, m_cpen
  call puts_uart
  mv a5, a0
expect a5 = 4
case: the empty string sends only the new line
  la a0, m_none
  call puts_uart
  la t0, SENT
  lw a1, 0(t0)
  la t0, LOG
  lbu a2, 0(t0)
expect a1 = 1
expect a2 = 10
case: a full FIFO makes send wait, once
  la t0, UART_CTRL
  sw zero, 0(t0)
  la a0, m_hi
  call puts_uart
  la t0, WAITS
  lw a1, 0(t0)
  la t0, SENT
  lw a2, 0(t0)
expect a1 = 1
expect a2 = 3
case: s0, s1 and sp come back unchanged
  li s0, 111
  li s1, 222
  mv s11, sp
  la a0, m_hi
  call puts_uart
  sub a1, sp, s11
expect s0 = 111
expect s1 = 222
expect a1 = 0
~~~
~~~solution
.data
UART_DATA: .word 0      # stands in for 0xFF201000
UART_CTRL: .word 0x00040000   # stands in for 0xFF201004: WSPACE = 4
WAITS:     .word 0      # page only: how often send found the FIFO full
SENT:      .word 0      # page only: how many characters were stored
LOG:       .space 16    # page only: the characters, in order
m_hi:      .asciz "Hi"
m_cpen:    .asciz "CPEN"
m_none:    .asciz ""

.text
send:                   # given: a0 = character; waits for space, then stores it
  la   t0, UART_CTRL
snd_wait:
  lw   t1, 0(t0)
  srli t1, t1, 16
  bne  t1, zero, snd_go
  lui  t2, 0x10         # page only: a slot frees up while we wait
  lw   t1, 0(t0)
  add  t1, t1, t2
  sw   t1, 0(t0)
  la   t2, WAITS
  lw   t1, 0(t2)
  addi t1, t1, 1
  sw   t1, 0(t2)
  j    snd_wait
snd_go:
  la   t0, UART_DATA
  sw   a0, 0(t0)
  la   t0, SENT         # page only: log the character
  lw   t1, 0(t0)
  la   t2, LOG
  add  t2, t2, t1
  sb   a0, 0(t2)
  addi t1, t1, 1
  sw   t1, 0(t0)
  li   t0, -1           # allowed: send wipes the t registers and a0-a2
  li   t1, -1
  li   t2, -1
  li   t3, -1
  li   a0, -1
  li   a1, -1
  li   a2, -1
  ret

puts_uart:
  addi sp, sp, -12
  sw   ra, 8(sp)
  sw   s0, 4(sp)
  sw   s1, 0(sp)
  mv   s0, a0             # the string pointer
  li   s1, 0              # characters sent so far
pu_loop:
  lbu  a0, 0(s0)
  beqz a0, pu_tail
  call send
  addi s0, s0, 1
  addi s1, s1, 1
  j    pu_loop
pu_tail:
  li   a0, 10
  call send
  mv   a0, s1
  lw   ra, 8(sp)
  lw   s0, 4(sp)
  lw   s1, 0(sp)
  addi sp, sp, 12
  ret
~~~
```

```quiz
The UART's WSPACE is 1. Main reads it, sees 1, and is about to store 'A'. Just then a KEY interrupt runs. Its ISR also calls `send`: it sees the same 1 slot, stores 'K' and returns. Main now stores 'A' without checking again. What happens to 'A'?

- [x] It is lost: main's check had gone stale.
- [ ] It is stored after 'K', because main already checked and the check stays true. :: The check described the FIFO a moment ago. The ISR used the last slot after that.
- [ ] The CPU holds main until a slot frees, because both stores target the same register. :: A store to a device register is just a store. Nothing makes the CPU wait for the FIFO.
- [ ] 'K' is lost instead, because the first store always wins and the second is dropped. :: 'K' was stored first, into the free slot. It is the later store, main's 'A', that finds no room.

> "Check, then act" is a race when someone else can act in between. Here the ISR is that someone. One fix is the rule from [Sharing data with an interrupt](#/m6-irq-6): give the device one writer. The ISR only sets a flag or queues the character, and main does all the sending.
```

## Step 3: Timers and interrupts

An interrupt arrives between two instructions, so anything main does in two steps can be seen half done ([Timer interrupts](#/m6-irq-4), [Key interrupts and edge capture](#/m6-irq-5)). The 64-bit `mtimecmp` is written as two 32-bit stores, so there is a moment when it is half old and half new.

```quiz
The timer interrupt is enabled. `mtime` is 0x00000000_FFFFFF00 and `mtimecmp` is 0x00000000_FFFFFFFF, so nothing is pending. Main moves the deadline to 0x00000001_00000010 with two stores: the low half first, then the high half. What can go wrong?

- [ ] Nothing: either order ends with the same 64-bit value, so the order cannot matter. :: The end value is the same, but in between the register holds a mix of the old and new halves, and the comparator is watching it the whole time.
- [x] `mtimecmp` is briefly 0x0_00000010, below `mtime`, so an interrupt fires early.
- [ ] After the first store `mtimecmp` is far in the future, so the interrupt is late by 2^32 ticks. :: That would happen if the high half were written first and the low half never followed. The low half is already written here.
- [ ] The comparator ignores `mtimecmp` until both halves have been written, so the order is harmless. :: The comparator looks at the register on every tick. It cannot know a second store is coming.

> Low half first leaves 0x0_00000010 for a moment, and mtime (0x0_FFFFFF00) is already past that, so the request goes up and the ISR runs for a deadline that has not arrived. Writing the high half first leaves 0x1_FFFFFFFF, which is later than both the old and the new deadline, so nothing fires. For a deadline that only moves forward, high half first is safe.
```

```quiz
`PERIOD` is 10,000 ticks (100 microseconds). The timer ISR does `mtimecmp += PERIOD` and then 12,000 ticks of other work. The first interrupt is taken at the deadline. What happens to the main program?

- [ ] It gets the gaps between ISRs, because main runs whenever the ISR is not. :: The ISR's work is longer than the period, so there is no gap at all.
- [ ] The next interrupt is simply skipped, since the CPU ignores a request that arrives inside an ISR. :: The request is not ignored. It stays pending, and the CPU takes it as soon as the ISR returns and interrupts are on again.
- [ ] The timer hardware slows its own counter down until the ISR fits inside one period. :: `mtime` counts at a fixed rate whatever the CPU is doing.
- [x] Main starves: `mtimecmp` is already behind `mtime`, so the next interrupt is taken at once.

> The ISR finishes 2,000 ticks after the *next* deadline, so that request is already pending when it returns. Each pass puts the deadline 10,000 further on while the ISR spends 12,000, so the backlog only grows. This is why an ISR must be short ([Sharing data with an interrupt](#/m6-irq-6)).
```

A handler decides what happened from `mcause`. In RISC-V, bit 31 tells an interrupt (1) from a trap (0). Bit 31 is also the **sign** bit, so a branch on the sign can test it.

```code
title: Interrupt number or trap
lang: riscv
hint: Press Check. The starter returns `mcause` unchanged.
hint: The sign bit is bit 31. `bgez a0, ...` jumps when it is 0, which means a trap. For an interrupt, clear bit 31 by shifting left 1 and then right 1 with `srli`.
hint: `bgez a0, is_trap`, then `slli a0, a0, 1`, `srli a0, a0, 1`, `ret`. At `is_trap:` `li a0, -1`, `ret`.
Write `irq_number`: `a0` is a 32-bit `mcause`. For an interrupt (bit 31 = 1) return its number, the other 31 bits. For a trap (bit 31 = 0) return -1.

~~~starter
irq_number:
  ret
~~~
~~~check
case: 0x80000007 is interrupt 7
  li a0, 0x80000007
  call irq_number
expect a0 = 7
case: 0x80000012 is interrupt 18
  li a0, 0x80000012
  call irq_number
expect a0 = 18
case: 0x80000000 is interrupt 0
  li a0, 0x80000000
  call irq_number
expect a0 = 0
case: 0x00000007 is a trap
  li a0, 0x00000007
  call irq_number
expect a0 = -1
case: 0x0000000B is a trap
  li a0, 0x0000000B
  call irq_number
expect a0 = -1
case: 0x00000000 is a trap, not interrupt 0
  li a0, 0
  call irq_number
expect a0 = -1
~~~
~~~solution
irq_number:
  bgez a0, ir_trap        # bit 31 = sign bit: 0 means a trap
  slli a0, a0, 1          # drop bit 31 ...
  srli a0, a0, 1          # ... and put the rest back
  ret
ir_trap:
  li   a0, -1
  ret
~~~
```

Now a KEY ISR with a twist. KEY1 halves the game's step period and KEY0 doubles it, within limits. Both bits can be set. And a press can land *between* your read of `edgecapture` and your clear: the page plays that, by adding a press inside `edge_read`. Clearing exactly the bits you read keeps it for the next interrupt ([Key interrupts and edge capture](#/m6-irq-5)).

```code
title: Faster and slower keys
lang: c
hint: Press Check. The starter wipes `edgecapture` itself and never changes `period`.
hint: Read once into `e`, clear exactly `e` with `edge_write(e)`, then act on the bits in `e`: KEY1 (0x2) halves first, then KEY0 (0x1) doubles. Clamp after each change.
hint: `uint32_t e = edge_read(); edge_write(e); if (e & 0x2) { period = period / 2; if (period < MIN_PERIOD) period = MIN_PERIOD; } if (e & 0x1) { period = period * 2; if (period > MAX_PERIOD) period = MAX_PERIOD; }`
Write `key_isr()`: read the pending key bits once, clear exactly those bits, and then, if KEY1's bit was set, halve `period` (not below `MIN_PERIOD`), and if KEY0's bit was set, double it (not above `MAX_PERIOD`). Do KEY1's change first when both are set.

~~~starter
uint32_t edge;                       /* stand-in for edgecapture at 0xFF20005C */
uint32_t late;                       /* page only: a press that lands after the read */
uint32_t edge_read(void) { uint32_t v = edge; edge |= late; late = 0; return v; }
void edge_write(uint32_t v) { edge &= ~v; }     /* write 1 to clear */

#define MIN_PERIOD 250
#define MAX_PERIOD 4000
uint32_t period = 1000;

void key_isr(void) {
  edge = 0;
}
~~~
~~~check
period = 1000; edge = 0x2; late = 0;
key_isr();
CHECK("KEY1: 1000 halves to 500", 500, period);
CHECK("KEY1: edge cleared", 0, edge);
edge = 0x1;
key_isr();
CHECK("KEY0: 500 doubles to 1000", 1000, period);
CHECK("KEY0: edge cleared", 0, edge);
edge = 0x3;
key_isr();
CHECK("both keys: halve then double is 1000 again", 1000, period);
CHECK("both keys: edge cleared", 0, edge);
period = 250; edge = 0x2;
key_isr();
CHECK("KEY1 at the minimum stays 250", 250, period);
period = 4000; edge = 0x1;
key_isr();
CHECK("KEY0 at the maximum stays 4000", 4000, period);
period = 250; edge = 0x3;
key_isr();
CHECK("both keys at the minimum: clamp, then double to 500", 500, period);
period = 1000; edge = 0x1; late = 0x2;
key_isr();
CHECK("KEY0 press seen: doubled to 2000", 2000, period);
CHECK("the late KEY1 press is still waiting", 0x2, edge);
key_isr();
CHECK("the next interrupt sees it: halved to 1000", 1000, period);
CHECK("and now everything is cleared", 0, edge);
~~~
~~~solution
uint32_t edge;                       /* stand-in for edgecapture at 0xFF20005C */
uint32_t late;                       /* page only: a press that lands after the read */
uint32_t edge_read(void) { uint32_t v = edge; edge |= late; late = 0; return v; }
void edge_write(uint32_t v) { edge &= ~v; }     /* write 1 to clear */

#define MIN_PERIOD 250
#define MAX_PERIOD 4000
uint32_t period = 1000;

void key_isr(void) {
  uint32_t e = edge_read();
  edge_write(e);
  if (e & 0x2) {
    period = period / 2;
    if (period < MIN_PERIOD) {
      period = MIN_PERIOD;
    }
  }
  if (e & 0x1) {
    period = period * 2;
    if (period > MAX_PERIOD) {
      period = MAX_PERIOD;
    }
  }
}
~~~
```

## Step 4: Put it together: one tick of the game

Labs 9 and 10 build the full game around exactly this tick. The timer ISR (not written here) fires once per step and calls `tick`. Everything below uses a tiny 16 by 16 screen in an array, with a pixel at index `(y << 4) + x`, and one stand-in word for the hex displays.

Given: `take_turn` (applies a pending turn once, [Sharing data with an interrupt](#/m6-irq-6)), `advance` (moves the head one cell) and the colours. You write `tick`:
1. Apply the pending turn, then move the head.
2. Read the pixel under the new head. A red pixel is a pellet: add 1 to `score`, show `score` on HEX0 without changing the other displays, and set `outcome` to `ATE`.
3. Any other pixel that is not black is a wall or the snake: set `outcome` to `DIED` and draw nothing.
4. A black pixel is free: set `outcome` to `NONE`.
5. Unless it died, draw the head in green.

Main reads `outcome` and `score` later, which is why `outcome` is `volatile`. Scores stay at 9 or below here.

```code
title: One tick
lang: c
hint: Press Check. The starter only turns and moves.
hint: Call `take_turn(s)` and `advance(s)`, then `under = screen[(s->y << 4) + s->x]`. Branch on `under`: red, other non-black, black. Draw the head at the end unless it died. For HEX0 keep the other bits: `(*HEX3_HEX0 & ~0x7Fu) | digits[score]`.
hint: `if (under == RED) { score++; *HEX3_HEX0 = (*HEX3_HEX0 & ~0x7Fu) | digits[score]; outcome = ATE; } else if (under != BLK) { outcome = DIED; return; } else { outcome = NONE; } screen[(s->y << 4) + s->x] = GRN;`
Write `tick(s)` as described.

~~~starter
#define UP    0
#define LEFT  1
#define DOWN  2
#define RIGHT 3
typedef struct { int x, y, dir; } snake_t;
typedef uint16_t pixel_t;
pixel_t screen[16 * 16];                   /* stands in for the pixel buffer */
const pixel_t BLK = 0x0000, WHT = 0xFFFF, GRN = 0x07E0, RED = 0xF800;

#define NONE      0
#define LEFT_REQ  1
#define RIGHT_REQ 2
volatile int turn_req;                     /* set by the KEY ISR */
#define ATE  1
#define DIED 2
volatile int outcome;                      /* read by main */
int score;

uint32_t fake_hex;                         /* stands in for HEX3_HEX0 at 0xFF200020 */
volatile uint32_t *const HEX3_HEX0 = &fake_hex;
const uint8_t digits[10] = {0x3F, 0x06, 0x5B, 0x4F, 0x66, 0x6D, 0x7D, 0x07, 0x7F, 0x67};

void take_turn(snake_t *s) {               /* given */
  if (turn_req == LEFT_REQ)  s->dir = (s->dir + 1) % 4;
  if (turn_req == RIGHT_REQ) s->dir = (s->dir + 3) % 4;
  turn_req = NONE;
}
void advance(snake_t *s) {                 /* given */
  if (s->dir == UP)    s->y--;
  if (s->dir == DOWN)  s->y++;
  if (s->dir == LEFT)  s->x--;
  if (s->dir == RIGHT) s->x++;
}

void tick(snake_t *s) {
  take_turn(s);
  advance(s);
}
~~~
~~~check
for (int i = 0; i < 256; i++) screen[i] = 0;
for (int i = 0; i < 16; i++) {             /* a white border */
  screen[i] = WHT; screen[15 * 16 + i] = WHT;
  screen[i * 16] = WHT; screen[i * 16 + 15] = WHT;
}
score = 0; turn_req = NONE; fake_hex = 0x00005B3F;   /* HEX1 shows 2, HEX0 shows 0 */
snake_t s = {3, 3, RIGHT};
outcome = ATE;                             /* stale: a free move must reset it */
tick(&s);
CHECK("free move: head x", 4, s.x);
CHECK("free move: head y", 3, s.y);
CHECK("free move: head drawn green", 0x07E0, screen[3 * 16 + 4]);
CHECK("free move: outcome NONE", NONE, outcome);
CHECK("free move: score unchanged", 0, score);
CHECK("free move: display unchanged", 0x00005B3F, fake_hex);
screen[3 * 16 + 5] = RED;                  /* a pellet right ahead */
tick(&s);
CHECK("pellet: outcome ATE", ATE, outcome);
CHECK("pellet: score 1", 1, score);
CHECK("pellet: HEX0 shows 1, HEX1 kept", 0x00005B06, fake_hex);
CHECK("pellet: the head replaces it with green", 0x07E0, screen[3 * 16 + 5]);
turn_req = LEFT_REQ;                       /* RIGHT turned left is UP */
tick(&s);
CHECK("turn: direction is UP", UP, s.dir);
CHECK("turn: head moved up to y = 2", 2, s.y);
CHECK("turn: request cleared", NONE, turn_req);
CHECK("turn: free move", NONE, outcome);
CHECK("turn: new head drawn", 0x07E0, screen[2 * 16 + 5]);
snake_t w = {14, 8, RIGHT};
tick(&w);
CHECK("wall: outcome DIED", DIED, outcome);
CHECK("wall: the wall pixel is not overwritten", 0xFFFF, screen[8 * 16 + 15]);
CHECK("wall: score unchanged", 1, score);
snake_t t = {5, 4, UP};                    /* the cell above is (5, 3), already green */
tick(&t);
CHECK("itself: outcome DIED", DIED, outcome);
CHECK("itself: the body pixel stays green", 0x07E0, screen[3 * 16 + 5]);
CHECK("itself: display unchanged by a death", 0x00005B06, fake_hex);
screen[9 * 16 + 9] = RED; screen[9 * 16 + 10] = RED;
snake_t u = {8, 9, RIGHT};
tick(&u); tick(&u);
CHECK("two pellets: score 3", 3, score);
CHECK("two pellets: HEX0 shows 3", 0x00005B4F, fake_hex);
~~~
~~~solution
#define UP    0
#define LEFT  1
#define DOWN  2
#define RIGHT 3
typedef struct { int x, y, dir; } snake_t;
typedef uint16_t pixel_t;
pixel_t screen[16 * 16];                   /* stands in for the pixel buffer */
const pixel_t BLK = 0x0000, WHT = 0xFFFF, GRN = 0x07E0, RED = 0xF800;

#define NONE      0
#define LEFT_REQ  1
#define RIGHT_REQ 2
volatile int turn_req;                     /* set by the KEY ISR */
#define ATE  1
#define DIED 2
volatile int outcome;                      /* read by main */
int score;

uint32_t fake_hex;                         /* stands in for HEX3_HEX0 at 0xFF200020 */
volatile uint32_t *const HEX3_HEX0 = &fake_hex;
const uint8_t digits[10] = {0x3F, 0x06, 0x5B, 0x4F, 0x66, 0x6D, 0x7D, 0x07, 0x7F, 0x67};

void take_turn(snake_t *s) {               /* given */
  if (turn_req == LEFT_REQ)  s->dir = (s->dir + 1) % 4;
  if (turn_req == RIGHT_REQ) s->dir = (s->dir + 3) % 4;
  turn_req = NONE;
}
void advance(snake_t *s) {                 /* given */
  if (s->dir == UP)    s->y--;
  if (s->dir == DOWN)  s->y++;
  if (s->dir == LEFT)  s->x--;
  if (s->dir == RIGHT) s->x++;
}

void tick(snake_t *s) {
  take_turn(s);
  advance(s);
  pixel_t under = screen[(s->y << 4) + s->x];
  if (under == RED) {
    score++;
    *HEX3_HEX0 = (*HEX3_HEX0 & ~0x7Fu) | digits[score];
    outcome = ATE;
  } else if (under != BLK) {
    outcome = DIED;
    return;
  } else {
    outcome = NONE;
  }
  screen[(s->y << 4) + s->x] = GRN;
}
~~~
```

## Recap

- A pixel's address is `0x08000000 + 512 * y + 2 * x`. Going back is a divide and a remainder, and many addresses are not a visible pixel at all.
- OR can only turn bits on, so changing one display or one field means clearing its bits with a mask first, then OR-ing the new value in.
- A check followed by an action is a race when an ISR can act in between. Give each device and each variable one writer.
- A `mtimecmp` written in two halves is half old and half new for a moment, so write the half that keeps the deadline in the future first. An ISR longer than the timer period starves main.
- Bit 31 of `mcause` is the sign bit. In a KEY ISR, read the edge bits once and clear exactly those bits, so a press that lands in between is kept.
- One game tick joins all of this: a turn from the KEY ISR, a move, a pixel read for collision, a masked HEX update and a `volatile` outcome for main.
