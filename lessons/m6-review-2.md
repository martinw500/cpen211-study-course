# Review: devices, timers and interrupts

By the end of this lesson you can turn between a pixel and its address, change one display or one status field without hurting its neighbours, poll a slow device from a function that calls another, spot the races between main, an ISR and the hardware, and join the pieces into a small program split between an ISR and main.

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

- [x] `8`, because OR keeps every old 1 bit, and 0x5B | 0x67 is 0x7F.
- [ ] `9`, because the OR writes the 9's pattern into HEX1's bits. :: OR cannot turn a 1 bit off. The old pattern's bits are still there.
- [ ] `2`, because the old digit has priority until it is cleared by a reset. :: Nothing gives the old digit priority. OR just combines the two patterns, bit by bit.
- [ ] Blank, because two writes to the same display cancel out. :: Bits are combined, never cancelled. 0x5B OR 0x67 has more bits on, not fewer.

> 0x5B is 101 1011 and 0x67 is 110 0111. Their OR is 111 1111 = 0x7F, every segment on, which looks like an 8. To change one display, clear its 7 bits with a mask first, then OR the new pattern in.
```

## Step 2: Polling a slow device

A UART sends characters far slower than the CPU can store them, so the CPU reads how many free slots there are (WSPACE, the top 16 bits of the control register) and stores only when there is one ([Polling](#/m6-io-5)). A function that calls another keeps what it needs across the call in `s` registers ([The calling convention](#/m5-fn-2)).

Below, `send` is given. It polls WSPACE until there is a free slot, stores `a0` in the data register, and also writes the character into a log so the check can read it. It is allowed to change every `t` register and `a0` to `a2`, like any function. You write `puts_uart`, which sends a whole string and then a new line (10).

```code
title: Send a line
lang: riscv
hint: Press Check. The starter returns without sending anything.
hint: The string's address must survive each `call send`, and so must your count. Put them in `s0` and `s1`, and save `ra`, `s0` and `s1` on the stack at the start and restore them at the end.
hint: `addi sp, sp, -12`, `sw ra, 8(sp)`, `sw s0, 4(sp)`, `sw s1, 0(sp)`, `mv s0, a0`, `li s1, 0`. Loop: `lbu a0, 0(s0)`, `beqz a0, tail`, `call send`, `addi s0, s0, 1`, `addi s1, s1, 1`, `j loop`. At `tail:` `li a0, 10`, `call send`, `mv a0, s1`, restore everything, `ret`.
Write `puts_uart`: `a0` is the address of a null-terminated string. Send each character with `send`, then a new line (10). Return the number of characters before the new line in `a0`. The caller's `s0`, `s1` and `sp` must come back unchanged.

~~~starter
.data
UART_DATA: .word 0            # stands in for 0xFF201000
UART_CTRL: .word 0x00040000   # stands in for 0xFF201004: WSPACE = 4
SENT:      .word 0            # page only: how many characters were stored
LOG:       .space 16          # page only: the characters, in order
m_hi:      .asciz "Hi"
m_cpen:    .asciz "CPEN"
m_none:    .asciz ""

.text
send:                   # given: a0 = character; waits for space, then stores it
  la   t0, UART_CTRL
snd_wait:
  lw   t1, 0(t0)
  srli t1, t1, 16       # WSPACE
  beqz t1, snd_wait     # no free slot yet: read again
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
UART_DATA: .word 0            # stands in for 0xFF201000
UART_CTRL: .word 0x00040000   # stands in for 0xFF201004: WSPACE = 4
SENT:      .word 0            # page only: how many characters were stored
LOG:       .space 16          # page only: the characters, in order
m_hi:      .asciz "Hi"
m_cpen:    .asciz "CPEN"
m_none:    .asciz ""

.text
send:                   # given: a0 = character; waits for space, then stores it
  la   t0, UART_CTRL
snd_wait:
  lw   t1, 0(t0)
  srli t1, t1, 16       # WSPACE
  beqz t1, snd_wait     # no free slot yet: read again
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

- [ ] It is stored after 'K', because main already checked and the check stays true. :: The check described the FIFO a moment ago. The ISR used the last slot after that.
- [ ] The CPU holds main until a slot frees, because both stores target the same register. :: A store to a device register is just a store. Nothing makes the CPU wait for the FIFO.
- [x] It is lost: main's check went stale, and the FIFO is now full.
- [ ] 'K' is lost instead, because the first store always wins and the second is dropped. :: 'K' was stored first, into the free slot. It is the later store, main's 'A', that finds no room.

> "Check, then act" is a race when someone else can act in between. Here the ISR is that someone. One fix is the rule from [Sharing data with an interrupt](#/m6-irq-6): give the device one writer. The ISR only sets a flag or queues the character, and main does all the sending.
```

## Step 3: Timers and interrupts

An interrupt arrives between two instructions, so anything main does in two steps can be seen half done ([Timer interrupts](#/m6-irq-4), [Key interrupts and edge capture](#/m6-irq-5)). The 64-bit `mtimecmp` is written as two 32-bit stores, so there is a moment when it is half old and half new.

```quiz
The timer interrupt is enabled. `mtime` is 0x00000000_FFFFFF00 and `mtimecmp` is 0x00000000_FFFFFFFF, so nothing is pending. Main moves the deadline to 0x00000001_00000010 with two stores: the low half first, then the high half. What can go wrong?

- [ ] Nothing: either order ends with the same 64-bit value, so the order cannot matter. :: The end value is the same, but in between the register holds a mix of the old and new halves, and the comparator is watching it the whole time.
- [x] `mtimecmp` is briefly 0x0_00000010, below `mtime`, so an interrupt fires early.
- [ ] After the first store `mtimecmp` is far in the future, so the interrupt is late by 2^32 ticks. :: The first store changes only the low half. The high half is still the old 0, so `mtimecmp` is 0x0_00000010, which is in the past, not the future.
- [ ] The comparator ignores `mtimecmp` until both halves have been written, so the order is harmless. :: The comparator looks at the register on every tick. It cannot know a second store is coming.

> Low half first leaves 0x0_00000010 for a moment, and mtime (0x0_FFFFFF00) is already past that, so the request goes up and the ISR runs for a deadline that has not arrived. Writing the high half first leaves 0x1_FFFFFFFF, which is later than both the old and the new deadline, so nothing fires. For a deadline that moves later, high half first is safe. `mtimecmp` does not count by itself, so the roll-over that makes `mtime_set` write a 0 low half first ([The machine timer mtime](#/m6-time-2)) cannot happen to it. `set_mtimer`'s low-half-first order is fine inside the ISR or before interrupts are on ([Timer interrupts](#/m6-irq-4)), but not here, with the interrupt on.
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
hint: The sign bit is bit 31. `bgez a0, ...` jumps when it is 0, which means a trap. For an interrupt, clear bit 31 by shifting left 1 and then right 1 with `srli`, which brings in a 0 (`srai` would copy the top bit back in).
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
case: 0xFFFFFFFF keeps all 31 low bits, 0x7FFFFFFF
  li a0, -1
  call irq_number
expect a0 = 0x7FFFFFFF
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

## Step 4: Put it together: a colour picker

A paint program on the DE10-Lite has a cursor. Pressing KEY0 picks up the colour under the cursor, like an eyedropper, and shows how much red it has on HEX1 and HEX0. In Lab 10 you would split a program between an ISR and main in the same way. This is a different program built from the same pieces.

The work is split in two, as in [Sharing data with an interrupt](#/m6-irq-6):
- `key_isr()` stays short. It reads edgecapture once, clears exactly the bits it read (write 1 to clear, from [Key interrupts and edge capture](#/m6-irq-5)), and adds 1 to `picks` if KEY0's bit was set. KEY1 does nothing here, but its bit must still be cleared.
- `pick(c)` runs in main's loop and does the slow part. Only the ISR writes `picks`, and only main writes `c->seen`, the number of picks already handled. So `pick` reads `picks` once and never writes it.

The cursor is a struct passed by pointer ([Structs and typedef](#/m6-ptr-5)). `fake_vga` stands in for the pixel buffer and `fake_hex` for HEX3-HEX0. `read_pixel(p)` is just `*p` on the board. The page's version can also let a KEY0 press land while main is busy, as a real interrupt could.

```code
title: The colour picker
lang: c
hint: Press Check. The starter's `key_isr` and `pick` do nothing.
hint: `key_isr` is read once, `edge_write` what you read, then test bit 0. In `pick`, the pixel is at `pVGA + (c->y << 8) + c->x`, and the red amount is `c->colour >> 11`. Clear HEX1 and HEX0 together with the mask `~0x7F7Fu`, then OR in the tens pattern shifted up 8 and the ones pattern.
hint: `int now = picks; if (now == c->seen) return 0; c->seen = now; c->colour = read_pixel(pVGA + (c->y << 8) + c->x); int red = c->colour >> 11; *HEX3_HEX0 = (*HEX3_HEX0 & ~0x7F7Fu) | (digits[red / 10] << 8) | digits[red % 10]; return 1;`
Write `key_isr()` as described, and `int pick(picker_t *c)`:
1. Read `picks` once. If it equals `c->seen`, return 0 and change nothing.
2. Set `c->seen` to the value you read.
3. Read the pixel at row `c->y`, column `c->x` with `read_pixel`, and store it in `c->colour`.
4. Its red amount is bits 15-11 (0 to 31). Show it as two decimal digits, tens on HEX1 and ones on HEX0, and leave HEX3 and HEX2 as they were.
5. Return 1.

~~~starter
typedef uint16_t pixel_t;
pixel_t fake_vga[256 * 256];                  /* stands in for the pixel buffer at 0x08000000 */
volatile pixel_t *pVGA = fake_vga;
uint32_t fake_hex;                            /* stands in for HEX3_HEX0 at 0xFF200020 */
volatile uint32_t *const HEX3_HEX0 = &fake_hex;
const uint8_t digits[10] = {0x3F, 0x06, 0x5B, 0x4F, 0x66, 0x6D, 0x7D, 0x07, 0x7F, 0x67};

uint32_t edge;                                /* stands in for edgecapture at 0xFF20005C */
int late_key1;                                /* page only: KEY1 pressed just after the read */
uint32_t edge_read(void) {
  uint32_t v = edge;
  if (late_key1) { late_key1 = 0; edge |= 0x2; }
  return v;
}
void edge_write(uint32_t v) { edge &= ~v; }   /* write 1 to clear */

typedef struct {
  int x, y;                                   /* where the cursor is */
  pixel_t colour;                             /* the colour picked last */
  int seen;                                   /* picks already handled: only main writes it */
} picker_t;
volatile int picks;                           /* only the KEY ISR writes it */

void key_isr(void);
int late_press;                               /* page only: KEY0 pressed while main is busy */
pixel_t read_pixel(volatile pixel_t *p) {     /* on the board this is just *p */
  pixel_t v = *p;
  if (late_press) { late_press = 0; edge |= 0x1; key_isr(); }
  return v;
}

void key_isr(void) {
}

int pick(picker_t *c) {
  return 0;
}
~~~
~~~check
for (int i = 0; i < 256 * 256; i++) fake_vga[i] = 0;
fake_vga[3 * 256 + 10] = 0xF800;             /* row 3, column 10: red 31 */
fake_vga[10 * 256 + 3] = 0x07E0;             /* row 10, column 3: green, red 0 */
fake_vga[2 * 256 + 5] = 0x3A5F;              /* row 2, column 5: red 7, plus green and blue */
fake_hex = 0x6D7D3F3F;                       /* HEX3 = 5, HEX2 = 6, HEX1 and HEX0 = 0 */
edge = 0x2; key_isr();
CHECK("KEY1 edge: bit cleared", 0, edge);
CHECK("KEY1 edge: not a pick", 0, picks);
edge = 0x1; late_key1 = 1; key_isr();
CHECK("KEY0 edge: picks = 1", 1, picks);
CHECK("a KEY1 press during the ISR is still waiting (edge = 0x2)", 0x2, edge);
key_isr();
CHECK("the next interrupt clears it, and it is not a pick", 0, edge);
picker_t cur = {10, 3, 0, 0};
CHECK("one pick waiting: pick returns 1", 1, pick(&cur));
CHECK("picked row 3, column 10: 0xF800", 0xF800, cur.colour);
CHECK("red 31: HEX1 = 3, HEX0 = 1, HEX3 and HEX2 kept (0x6D7D4F06)", 0x6D7D4F06, fake_hex);
CHECK("the same pick is handled only once", 0, pick(&cur));
CHECK("nothing new: display unchanged", 0x6D7D4F06, fake_hex);
cur.x = 5; cur.y = 2;
edge = 0x1; key_isr(); edge = 0x1; key_isr();
CHECK("two presses before main looks: one pick", 1, pick(&cur));
CHECK("picked row 2, column 5: 0x3A5F", 0x3A5F, cur.colour);
CHECK("red 7 shows as 07 (0x6D7D3F07)", 0x6D7D3F07, fake_hex);
CHECK("both presses are handled", 0, pick(&cur));
cur.x = 3; cur.y = 10;
edge = 0x1; key_isr(); late_press = 1;
CHECK("a press, and another lands during the read: pick returns 1", 1, pick(&cur));
CHECK("picked row 10, column 3: 0x07E0", 0x07E0, cur.colour);
CHECK("red 0 shows as 00 (0x6D7D3F3F)", 0x6D7D3F3F, fake_hex);
CHECK("the press that landed meanwhile is picked next time", 1, pick(&cur));
CHECK("then nothing is left", 0, pick(&cur));
CHECK("main never writes picks: the ISR counted 5", 5, picks);
~~~
~~~solution
typedef uint16_t pixel_t;
pixel_t fake_vga[256 * 256];                  /* stands in for the pixel buffer at 0x08000000 */
volatile pixel_t *pVGA = fake_vga;
uint32_t fake_hex;                            /* stands in for HEX3_HEX0 at 0xFF200020 */
volatile uint32_t *const HEX3_HEX0 = &fake_hex;
const uint8_t digits[10] = {0x3F, 0x06, 0x5B, 0x4F, 0x66, 0x6D, 0x7D, 0x07, 0x7F, 0x67};

uint32_t edge;                                /* stands in for edgecapture at 0xFF20005C */
int late_key1;                                /* page only: KEY1 pressed just after the read */
uint32_t edge_read(void) {
  uint32_t v = edge;
  if (late_key1) { late_key1 = 0; edge |= 0x2; }
  return v;
}
void edge_write(uint32_t v) { edge &= ~v; }   /* write 1 to clear */

typedef struct {
  int x, y;                                   /* where the cursor is */
  pixel_t colour;                             /* the colour picked last */
  int seen;                                   /* picks already handled: only main writes it */
} picker_t;
volatile int picks;                           /* only the KEY ISR writes it */

void key_isr(void);
int late_press;                               /* page only: KEY0 pressed while main is busy */
pixel_t read_pixel(volatile pixel_t *p) {     /* on the board this is just *p */
  pixel_t v = *p;
  if (late_press) { late_press = 0; edge |= 0x1; key_isr(); }
  return v;
}

void key_isr(void) {
  uint32_t e = edge_read();                   /* read once */
  edge_write(e);                              /* clear exactly those bits */
  if (e & 0x1) {
    picks++;
  }
}

int pick(picker_t *c) {
  int now = picks;                            /* one read of the ISR's counter */
  if (now == c->seen) {
    return 0;
  }
  c->seen = now;
  c->colour = read_pixel(pVGA + (c->y << 8) + c->x);
  int red = c->colour >> 11;                  /* bits 15-11 */
  *HEX3_HEX0 = (*HEX3_HEX0 & ~0x7F7Fu) | (digits[red / 10] << 8) | digits[red % 10];
  return 1;
}
~~~
```

## Recap

- A pixel's address is `0x08000000 + 512 * y + 2 * x`. Going back is a divide and a remainder, and many addresses are not a visible pixel at all.
- OR can only turn bits on, so changing one display or one field means clearing its bits with a mask first, then OR-ing the new value in.
- A check followed by an action is a race when an ISR can act in between. Give each device and each variable one writer.
- A `mtimecmp` written in two halves is half old and half new for a moment, so write the half that keeps the deadline in the future first. An ISR longer than the timer period starves main.
- Bit 31 of `mcause` is the sign bit. In a KEY ISR, read the edge bits once and clear exactly those bits, so a press that lands in between is kept.
- A program split between an ISR and main joins all of this: a short KEY ISR that only counts, a `volatile` counter that only the ISR writes, and main doing the slow work through a struct pointer: a pixel read and a masked HEX update.
