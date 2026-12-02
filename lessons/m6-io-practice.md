# Course practice: devices

Questions from the course's own material, plus new ones, on everything in this unit: devices at addresses, `volatile`, KEY and HEX registers, the VGA pixel buffer and polling the UART. Take your time and use the hints. As on the earlier pages, plain arrays and `.data` words stand in for the device registers, because a laptop has nothing at 0xFF200000.

## Official questions

Lecture 14 (Oct 27), slide 7, "Continuously copy SW to LEDR": a loop that does `lw t1, 0(t0)` from the switches and `sw t1, 0(t2)` to the LEDs, forever. This version is *based on* that slide, changed to show the switches **inverted**: a switch that is down lights its LED. It does one pass instead of looping, so the check can run it. The LED register has only 10 wired bits, so the check looks only at bits 9-0 of what you stored.

```code
title: Copy the switches to the LEDs, inverted
lang: riscv
hint: Press Check. The starter copies the switches without flipping them.
hint: `not` flips every bit of a register. Do it between the load and the store.
hint: `lw t2, 0(t0)`, `not t2, t2`, `sw t2, 0(t1)`.
Write `copy_inverted`: read the switch register, invert all its bits, and store the result in the LED register.

~~~starter
.data
LEDR_REG: .word 0      # stands in for 0xFF200000
SW_REG:   .word 0      # stands in for 0xFF200040

.text
copy_inverted:
  la t0, SW_REG
  la t1, LEDR_REG
  lw t2, 0(t0)
  sw t2, 0(t1)
  ret
~~~
~~~check
case: switches 0x2A5 give LEDs 0x15A
  la t0, SW_REG
  li t1, 0x2A5
  sw t1, 0(t0)
  call copy_inverted
  la t0, LEDR_REG
  lw a0, 0(t0)
  andi a0, a0, 0x3FF
expect a0 = 0x15A
case: all switches down light all ten LEDs
  la t0, SW_REG
  li t1, 0
  sw t1, 0(t0)
  call copy_inverted
  la t0, LEDR_REG
  lw a0, 0(t0)
  andi a0, a0, 0x3FF
expect a0 = 0x3FF
case: all switches up light none
  la t0, SW_REG
  li t1, 0x3FF
  sw t1, 0(t0)
  call copy_inverted
  la t0, LEDR_REG
  lw a0, 0(t0)
  andi a0, a0, 0x3FF
expect a0 = 0
case: the switch register is not changed
  la t0, SW_REG
  li t1, 0x0F0
  sw t1, 0(t0)
  call copy_inverted
  la t0, SW_REG
  lw a0, 0(t0)
expect a0 = 0x0F0
~~~
~~~solution
.data
LEDR_REG: .word 0      # stands in for 0xFF200000
SW_REG:   .word 0      # stands in for 0xFF200040

.text
copy_inverted:
  la t0, SW_REG
  la t1, LEDR_REG
  lw t2, 0(t0)
  not t2, t2
  sw t2, 0(t1)
  ret
~~~
```

Lecture 14 (slide 15) shows "211" on the HEX displays as `DIGIT2*256*256 + DIGIT1*256 + DIGIT1`, which is `(0x5B << 16) | (0x06 << 8) | 0x06` = 0x5B0606, with HEX3 left blank (all segments off). This is based on that example, for any number from 0 to 9999: the leading digits that are not needed stay blank, but the number 0 still shows one `0` on HEX0. So 211 is 0x005B0606 and 42 is 0x0000665B.

```code
title: Show a number, leading digits blank
lang: c
hint: Press Check. The starter fills all four displays, so 211 shows as 0211.
hint: Always show the lowest digit. For the others, only show a digit while the number still has something left (`n > 0`).
hint: `if (i == 0 || n > 0) { word = word | ((uint32_t)digits[n % 10] << (8 * i)); }` then `n = n / 10;`
Write `show_blank(n)` for 0 to 9999: show the digits of `n` on HEX3-HEX0, with blanks (0x00) in front of the first digit. HEX0 always shows a digit.

~~~starter
uint32_t fake_io[0x60];                                   /* stands in for the device registers */
volatile uint32_t *const HEX3_HEX0 = &fake_io[0x08];      /* 0xFF200020 on the board */
const uint8_t digits[10] = {0x3F, 0x06, 0x5B, 0x4F, 0x66, 0x6D, 0x7D, 0x07, 0x7F, 0x67};

void show_blank(int n) {
  uint32_t word = 0;
  for (int i = 0; i < 4; i++) {
    word = word | ((uint32_t)digits[n % 10] << (8 * i));
    n = n / 10;
  }
  *HEX3_HEX0 = word;
}
~~~
~~~check
show_blank(211);
CHECK("show_blank(211) = 0x005B0606 (the lecture's value)", 0x005B0606, fake_io[0x08]);
show_blank(0);
CHECK("show_blank(0): just one 0, 0x0000003F", 0x3F, fake_io[0x08]);
show_blank(5);
CHECK("show_blank(5) = 0x0000006D", 0x6D, fake_io[0x08]);
show_blank(42);
CHECK("show_blank(42) = 0x0000665B", 0x665B, fake_io[0x08]);
show_blank(1000);
CHECK("show_blank(1000): zeros inside the number stay, 0x063F3F3F", 0x063F3F3F, fake_io[0x08]);
show_blank(9999);
CHECK("show_blank(9999) = 0x67676767", 0x67676767, fake_io[0x08]);
~~~
~~~solution
uint32_t fake_io[0x60];                                   /* stands in for the device registers */
volatile uint32_t *const HEX3_HEX0 = &fake_io[0x08];      /* 0xFF200020 on the board */
const uint8_t digits[10] = {0x3F, 0x06, 0x5B, 0x4F, 0x66, 0x6D, 0x7D, 0x07, 0x7F, 0x67};

void show_blank(int n) {
  uint32_t word = 0;
  for (int i = 0; i < 4; i++) {
    if (i == 0 || n > 0) {
      word = word | ((uint32_t)digits[n % 10] << (8 * i));
    }
    n = n / 10;
  }
  *HEX3_HEX0 = word;
}
~~~
```

From Lecture 16 (Nov 3): slides 40 and 41 draw a triangle and a line with a loop. The slides' code has a few brace slips, so here is `line` with its braces fixed (the slide has `x_max += NX;` after the loop, which would draw a vertical line), and `tri` as it appears. `pVGA` points at pixel (0, 0), a pixel is 2 bytes, and `vga_y_shift` is 8, so row `y` starts `y << 8` pixels on.

~~~c
void line( int NX, int NY, pixel_t colour ) {
    int x_max = NX;
    for( int y=0; y < NY; y++ ) {
        volatile pixel_t *pPixel = pVGA + ((y<<vga_y_shift) + (x_max/NY));
        *pPixel = colour;
        x_max += NX;
    }
}

void tri( int NX, int NY, pixel_t colour ) {
    int x_max = NX;
    for( int y=0; y < NY; y++ ) {
        for( int x=0; x < x_max; x += NY ) {
            volatile pixel_t *pPixel = pVGA + ((y<<vga_y_shift) + (x/NY));
            *pPixel = colour;
        }
        x_max += NX;
    }
}
~~~

```quiz
`line(20, 40, red)` is called on a cleared screen. Row `y` gets one pixel at column `x_max / NY`, where `x_max` starts at 20 and goes up by 20 after each row. Which column does it colour in row 3? Type a number.

= 2
hint: Row 0 uses x_max = 20, row 1 uses 40, row 2 uses 60. Which does row 3 use?
hint: Row 3 uses x_max = 80. Divide by NY = 40. Integer division drops the fraction.

> The rows use x_max = 20, 40, 60, 80, so the columns are 20/40 = 0, 40/40 = 1, 60/40 = 1 and 80/40 = 2. Row 3 is column 2. The line leans right by half a pixel per row, which is NX / NY.
```

```quiz
`tri(20, 40, red)` is called on a cleared screen. In each row `y`, the inner loop colours one pixel for every `x` = 0, 40, 80, ... that is below `x_max`, where `x_max` is 20 in row 0 and goes up by 20 each row. How many pixels does row 4 get? Type a number.

= 3
hint: Row 4 has x_max = 100. List the x values below 100 in steps of 40.
hint: x = 0, 40, 80 are all below 100, and 120 is not.

> In row 4, x_max is 100, so x takes 0, 40 and 80: three pixels, at columns 0, 1 and 2 (x / 40). The rows grow by one pixel every two rows, so it is a triangle.
```

Based on Lab 9 (smaller pieces of two of its requirements, not the lab). The first: "a GREEN food pellet appears randomly on the screen, but it must not appear on the border or within an obstacle! If it appears on the snake, that is OK." The border and obstacles are white, and the snake is a different colour. Write only the test for a spot.

```code
title: Is this a legal spot for the pellet?
lang: c
hint: Press Check. The starter ignores both the walls and the edge of the screen.
hint: First reject anything outside rows 0 to `MAX_Y - 1` or columns 0 to `MAX_X - 1`. Only then read the pixel. A white pixel is a wall.
hint: `if (y < 0 || y >= MAX_Y || x < 0 || x >= MAX_X) { return 0; }` then `return getPixel(y, x) != wht;`
Write `pellet_ok(y, x)`: 1 if a pellet may appear at (y, x), 0 if not. It may not appear off the visible screen or on a white pixel (border or obstacle). Black pixels and the snake's pixels are fine.

~~~starter
#define MAX_X  160
#define MAX_Y  120
#define YSHIFT 8
typedef uint16_t pixel_t;
pixel_t fake_vga[256 * 256];                      /* stands in for the pixel buffer at 0x08000000 */
volatile pixel_t *pVGA = fake_vga;
const pixel_t wht = 0xffff;

pixel_t getPixel(int y, int x) { return *(pVGA + (y << YSHIFT) + x); }

int pellet_ok(int y, int x) {
  return 1;
}
~~~
~~~check
memset(fake_vga, 0, sizeof fake_vga);
for (int x = 0; x < 160; x++) { fake_vga[0 * 256 + x] = 0xFFFF; fake_vga[119 * 256 + x] = 0xFFFF; }
for (int y = 0; y < 120; y++) { fake_vga[y * 256 + 0] = 0xFFFF; fake_vga[y * 256 + 159] = 0xFFFF; }
fake_vga[60 * 256 + 80] = 0xFFFF;     /* an obstacle */
fake_vga[30 * 256 + 30] = 0xF800;     /* a pixel of the snake */
CHECK("empty spot (50, 50)", 1, pellet_ok(50, 50));
CHECK("on the snake (30, 30) is allowed", 1, pellet_ok(30, 30));
CHECK("on the top border (0, 10)", 0, pellet_ok(0, 10));
CHECK("on the right border (70, 159)", 0, pellet_ok(70, 159));
CHECK("on the obstacle (60, 80)", 0, pellet_ok(60, 80));
CHECK("just inside the corner (1, 1)", 1, pellet_ok(1, 1));
CHECK("past the right edge (50, 160)", 0, pellet_ok(50, 160));
CHECK("past the bottom edge (120, 50)", 0, pellet_ok(120, 50));
~~~
~~~solution
#define MAX_X  160
#define MAX_Y  120
#define YSHIFT 8
typedef uint16_t pixel_t;
pixel_t fake_vga[256 * 256];                      /* stands in for the pixel buffer at 0x08000000 */
volatile pixel_t *pVGA = fake_vga;
const pixel_t wht = 0xffff;

pixel_t getPixel(int y, int x) { return *(pVGA + (y << YSHIFT) + x); }

int pellet_ok(int y, int x) {
  if (y < 0 || y >= MAX_Y || x < 0 || x >= MAX_X) {
    return 0;
  }
  return getPixel(y, x) != wht;
}
~~~
```

The second: "the snake continuously advances by one pixel per timestep in the direction of its head", and "collision with the border, an obstacle, or itself results in death". Here is one step of that, using the `snake_t` struct from [Structs and typedef](#/m6-ptr-5) (with the head only). Screen rows grow downward, so UP makes `y` smaller. `advance` moves the head one pixel. If the new spot is not black, the snake has died: return 1 and draw nothing. Otherwise draw the head in green and return 0.

```code
title: One step of the snake
lang: c
hint: Press Check. The starter moves the head but never looks at the new spot, so it never reports a death.
hint: After moving, read the pixel under the new head with `hits`. If it is a hit, return 1 before drawing.
hint: `if (hits(s->y, s->x)) { return 1; }` then `drawPixel(s->y, s->x, grn);` and `return 0;`
Write the end of `advance(s)`: the head has just been moved. Return 1 if it landed on a non-black pixel (and leave that pixel alone), or draw the head in green and return 0.

~~~starter
#define MAX_X  160
#define MAX_Y  120
#define YSHIFT 8
#define UP    0
#define LEFT  1
#define DOWN  2
#define RIGHT 3
typedef uint16_t pixel_t;
pixel_t fake_vga[256 * 256];                      /* stands in for the pixel buffer at 0x08000000 */
volatile pixel_t *pVGA = fake_vga;
const pixel_t blk = 0x0000;
const pixel_t wht = 0xffff;
const pixel_t grn = 0x07e0;

typedef struct {
  int x, y;      /* head position */
  int dir;       /* UP, LEFT, DOWN or RIGHT */
} snake_t;

void drawPixel(int y, int x, pixel_t colour) { *(pVGA + (y << YSHIFT) + x) = colour; }
pixel_t getPixel(int y, int x) { return *(pVGA + (y << YSHIFT) + x); }
int hits(int y, int x) { return getPixel(y, x) != blk; }

int advance(snake_t *s) {
  if (s->dir == UP)    { s->y--; }
  if (s->dir == DOWN)  { s->y++; }
  if (s->dir == LEFT)  { s->x--; }
  if (s->dir == RIGHT) { s->x++; }
  drawPixel(s->y, s->x, grn);
  return 0;
}
~~~
~~~check
memset(fake_vga, 0, sizeof fake_vga);
snake_t s = {53, 60, RIGHT};
CHECK("RIGHT onto a free spot: returns 0", 0, advance(&s));
CHECK("head x moved to 54", 54, s.x);
CHECK("head y still 60", 60, s.y);
CHECK("the new head is drawn green at (60, 54)", 0x07E0, fake_vga[60 * 256 + 54]);
CHECK("advance again: returns 0", 0, advance(&s));
s.dir = LEFT;
CHECK("turn LEFT: the next spot (60, 54) is the snake itself: returns 1", 1, advance(&s));
fake_vga[40 * 256 + 53] = 0xFFFF;     /* a wall directly above (40, 53) */
snake_t t = {53, 41, UP};
CHECK("UP into a wall: returns 1", 1, advance(&t));
CHECK("the head moved up to y = 40", 40, t.y);
CHECK("the wall pixel is still white", 0xFFFF, fake_vga[40 * 256 + 53]);
snake_t u = {10, 10, DOWN};
CHECK("DOWN onto a free spot: returns 0", 0, advance(&u));
CHECK("head y moved to 11", 11, u.y);
CHECK("the new head is drawn at (11, 10)", 0x07E0, fake_vga[11 * 256 + 10]);
~~~
~~~solution
#define MAX_X  160
#define MAX_Y  120
#define YSHIFT 8
#define UP    0
#define LEFT  1
#define DOWN  2
#define RIGHT 3
typedef uint16_t pixel_t;
pixel_t fake_vga[256 * 256];                      /* stands in for the pixel buffer at 0x08000000 */
volatile pixel_t *pVGA = fake_vga;
const pixel_t blk = 0x0000;
const pixel_t wht = 0xffff;
const pixel_t grn = 0x07e0;

typedef struct {
  int x, y;      /* head position */
  int dir;       /* UP, LEFT, DOWN or RIGHT */
} snake_t;

void drawPixel(int y, int x, pixel_t colour) { *(pVGA + (y << YSHIFT) + x) = colour; }
pixel_t getPixel(int y, int x) { return *(pVGA + (y << YSHIFT) + x); }
int hits(int y, int x) { return getPixel(y, x) != blk; }

int advance(snake_t *s) {
  if (s->dir == UP)    { s->y--; }
  if (s->dir == DOWN)  { s->y++; }
  if (s->dir == LEFT)  { s->x--; }
  if (s->dir == RIGHT) { s->x++; }
  if (hits(s->y, s->x)) {
    return 1;
  }
  drawPixel(s->y, s->x, grn);
  return 0;
}
~~~
```

## New questions

On the DE10-Lite, pixel (y, x) is at `0x08000000 + 512 * y + 2 * x`.

```quiz
What is the address of the pixel at y = 5, x = 100 on the DE10-Lite? Type it in hex, with or without `0x`.

= 0x08000AC8
= 0x8000AC8
= 8000ac8
= 08000ac8
hint: 512 × 5 = 2560 and 2 × 100 = 200. Add them: 2760.
hint: 2760 in hex is 0xAC8.

> 512 × 5 + 2 × 100 = 2560 + 200 = 2760 = 0xAC8, so the address is 0x08000000 + 0xAC8 = 0x08000AC8.
```

```quiz
The DE1-SoC board has a 320-pixel-wide screen. Its rows are 512 pixels long in memory, so its address is `0x08000000 + 1024 * y + 2 * x`. Which address is pixel (y = 1, x = 0) there? Type it in hex, with or without `0x`.

= 0x08000400
= 0x8000400
= 8000400
= 08000400
hint: One row is 1024 bytes on this board.
hint: 1024 = 0x400.

> One row is 512 pixels × 2 bytes = 1024 bytes = 0x400, so row 1 starts at 0x08000400. That is why the template has `YSHIFT` 9 for this board and 8 for the DE10-Lite.
```

```quiz
A program waits for KEY0 with `while (*KEY != 1) { }`, where `*KEY` has bit 0 for KEY0 and bit 1 for KEY1. A person holds both keys. Does the loop end?

- [ ] Yes, because KEY0 is pressed and so bit 0 of the register is 1, which ends it. :: Bit 0 is 1, but the test compares the *whole* register, which is 0b11 = 3, with 1.
- [ ] No, because pressed keys read 0, so the register `*KEY` is 0 and the test is true. :: The port inverts the pins, so pressed reads as 1 in software. Both keys down is 0b11.
- [x] No: the register is 3, not 1, so the loop keeps going although KEY0 is down.
- [ ] Yes, because `!= 1` is false for any number that is not zero, such as 3. :: `!= 1` is false only when the value is exactly 1. 3 is not 1, so the test is true.

> `*KEY != 1` tests the whole register, so it is wrong whenever KEY1 is also down. To test KEY0 alone, mask: `(*KEY & 1u) == 0` keeps waiting while KEY0 is up.
```

```code
title: Are both keys down?
lang: c
hint: Press Check. The starter tests the whole register against 1, so it fails when both keys are down.
hint: Mask the two key bits with `& 3u`, and compare the result with 3, which is both bits set.
hint: `return (*KEY & 3u) == 3u;`
Write `both_pressed()`: 1 if KEY0 and KEY1 are both pressed, otherwise 0. `KEY` is the volatile pointer to the KEY register.

~~~starter
uint32_t fake_io[0x60];                              /* stands in for the device registers */
volatile uint32_t *const KEY = &fake_io[0x14];       /* 0xFF200050 on the board */

int both_pressed(void) {
  return *KEY == 1;
}
~~~
~~~check
fake_io[0x14] = 0x3;
CHECK("register 0b11: both down", 1, both_pressed());
fake_io[0x14] = 0x1;
CHECK("register 0b01: only KEY0", 0, both_pressed());
fake_io[0x14] = 0x2;
CHECK("register 0b10: only KEY1", 0, both_pressed());
fake_io[0x14] = 0x0;
CHECK("register 0b00: none", 0, both_pressed());
fake_io[0x14] = 0xFFFFFFFC;
CHECK("only the junk bits above bit 1 set: 0", 0, both_pressed());
fake_io[0x14] = 0xFFFFFFFF;
CHECK("both key bits set, with junk above them: 1", 1, both_pressed());
~~~
~~~solution
uint32_t fake_io[0x60];                              /* stands in for the device registers */
volatile uint32_t *const KEY = &fake_io[0x14];       /* 0xFF200050 on the board */

int both_pressed(void) {
  return (*KEY & 3u) == 3u;
}
~~~
```

```quiz
The JTAG UART's control register reads 0x00000040. Can the program store a character right now without losing it?

- [x] No: WSPACE is bits 31-16, which are 0, so the transmit FIFO is full.
- [ ] Yes, because 0x40 is 64, which is the amount of free space left in the FIFO. :: The free space is the top half, bits 31-16. 0x40 sits in the low half, which holds other fields.
- [ ] Yes, because the register is not zero, which means that the UART is ready. :: Only WSPACE matters. A nonzero register can still have WSPACE = 0.
- [ ] No, because bit 6 is set, and that bit means the UART is busy right now. :: Bit 6 is not a status bit at all in this register. The field to test is WSPACE.

> `0x00000040 >> 16` is 0, so WSPACE = 0 and the FIFO is full. Reading the wrong half of the register is the easiest polling bug: it gives a loop that either sends too early or never sends.
```

```code
title: Find the missing volatile
lang: c
hint: Press Check. The loop is right, but `SW` points at a plain `uint32_t`.
hint: A register that changes by itself needs `volatile` in front of the type, so every `*SW` is a real read.
hint: `volatile uint32_t *const SW = &fake_io[0x10];`
This function waits until any switch is up, and returns how many polls found them all down. The loop is right, but a device pointer is declared wrong, and on the board a compiler could read the register once and spin forever. Fix the declaration.

~~~starter
uint32_t fake_io[0x60];                              /* stands in for the device registers */
uint32_t *const SW = &fake_io[0x10];                 /* 0xFF200040 on the board */
int ticks_left;                      /* the check sets this: polls until a switch is flipped */
void wait_a_moment(void) {           /* stand-in for time passing */
  if (ticks_left > 0 && --ticks_left == 0) {
    fake_io[0x10] = 0x40;            /* the person flips switch 6 */
  }
}

int wait_any_switch(void) {
  int polls = 0;
  while ((*SW & 0x3FF) == 0) {
    polls++;
    wait_a_moment();
  }
  return polls;
}
~~~
~~~check
CHECK_TRUE("SW points at a volatile uint32_t", _Generic(&*SW, volatile uint32_t *: 1, default: 0), "declare it volatile uint32_t *");
fake_io[0x10] = 0; ticks_left = 4;
CHECK("a switch flips after 4 polls: polls", 4, wait_any_switch());
fake_io[0x10] = 0x200; ticks_left = 0;
CHECK("SW9 already up: 0 polls", 0, wait_any_switch());
~~~
~~~solution
uint32_t fake_io[0x60];                              /* stands in for the device registers */
volatile uint32_t *const SW = &fake_io[0x10];        /* 0xFF200040 on the board */
int ticks_left;                      /* the check sets this: polls until a switch is flipped */
void wait_a_moment(void) {           /* stand-in for time passing */
  if (ticks_left > 0 && --ticks_left == 0) {
    fake_io[0x10] = 0x40;            /* the person flips switch 6 */
  }
}

int wait_any_switch(void) {
  int polls = 0;
  while ((*SW & 0x3FF) == 0) {
    polls++;
    wait_a_moment();
  }
  return polls;
}
~~~
```

## Recap

- A device register is just a register behind an address decoder. A store to its address loads it, and a load from its address reads it. Only its connected bits matter.
- The KEY register shows pressed as 1, with one bit per key. Test one key with a mask. The whole-register test `== 1` fails when the other key is also down.
- In the HEX registers, each display has 7 bits. A number is built by shifting each digit's pattern into place. Blank digits are 0.
- A pixel (y, x) is at `base + 512 * y + 2 * x` on the DE10-Lite (`YSHIFT` 8). Check the bounds before you read, and treat "not black" as a hit.
- Poll before every transfer: WSPACE is the top half of the UART's control register. Device pointers are `volatile`.
