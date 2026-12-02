# Drawing on the VGA screen

```video
06OHflWNCOE | Digital Images - Computerphile · Computerphile · 8 min
```

By the end of this lesson you can compute where a pixel lives in the pixel buffer, build a 16-bit colour from red, green and blue, draw pixels and rectangles by writing to memory, and read a pixel back to detect a collision.

The video explains an image as a grid of pixels, each a few bits of red, green and blue. The board stores 5, 6 and 5 bits, as Step 2 shows.

## Step 1: The screen is a memory

The board's VGA output has a **pixel buffer**: a block of RAM that the VGA circuit reads over and over, row by row, to draw the picture on the monitor. It is the RAM you wrote in [RAM and ROM in SystemVerilog](#/m4-mem-2), with a second reader (the VGA circuit) beside the CPU. Lecture 16 (Nov 3): "There's memory behind the screen." Write a colour into the buffer and the next time the circuit reads that spot, the pixel changes.

The visible picture is 160 pixels wide and 120 tall. Each pixel takes 2 bytes. But each *row* in memory is 256 pixels long, because the circuit finds a row by shifting `y` left, and a shift only works for a power of two. The instructor: "there's only 160 in a row, but it gets rounded up to the next power of two." So one memory row is 256 × 2 = 512 bytes, and the buffer starts at 0x08000000:

```text
pixel address = 0x08000000 + 512 * y + 2 * x            (DE10-Lite)

          x = 0 ... 159      160 ... 255 (in memory, never shown)
y = 0     0x08000000 ...                        row 1 starts at 0x08000200
y = 1     0x08000200 ...
```

The DE1-SoC board has a bigger screen (320 wide), so there the row is 512 pixels and the factor is 1024. [Pointer arithmetic](#/m6-ptr-4) wrote the same thing as a pointer, `pVGA + (y << 8) + x`. Here it is as a plain number, which is what the decoder sees on the address wires.

```quiz
What is the address of the pixel at x = 10, y = 2? Type it in hex, with or without `0x`.

= 0x08000414
= 0x8000414
= 8000414
= 08000414
hint: Row 2 starts 2 × 512 bytes after the base. Then add 2 bytes for each pixel along the row.
hint: 512 × 2 = 1024 = 0x400 and 2 × 10 = 20 = 0x14.

> 0x08000000 + 512 × 2 + 2 × 10 = 0x08000000 + 0x400 + 0x14 = 0x08000414. If you got a smaller answer, you probably used the visible width, 160, instead of the row length, 256 pixels.
```

```code
title: The address of a pixel, as a number
lang: c
hint: Press Check. The starter uses the visible width (160) and forgets that a pixel is 2 bytes.
hint: The row length in memory is 512 bytes, and each pixel along the row is 2 bytes.
hint: `return (uint32_t)(0x08000000 + 512 * y + 2 * x);`
Write `uint32_t pixel_address(int y, int x)`: the address of pixel (y, x) on the DE10-Lite, as a number.

~~~starter
uint32_t pixel_address(int y, int x) {
  return (uint32_t)(0x08000000 + 160 * y + x);
}
~~~
~~~check
CHECK("pixel (0, 0) = 0x08000000", 0x08000000, pixel_address(0, 0));
CHECK("pixel (y=0, x=1) = 0x08000002", 0x08000002, pixel_address(0, 1));
CHECK("pixel (y=1, x=0) = 0x08000200", 0x08000200, pixel_address(1, 0));
CHECK("pixel (y=2, x=10) = 0x08000414", 0x08000414, pixel_address(2, 10));
CHECK("bottom right (y=119, x=159) = 0x0800EF3E", 0x0800EF3E, pixel_address(119, 159));
~~~
~~~solution
uint32_t pixel_address(int y, int x) {
  return (uint32_t)(0x08000000 + 512 * y + 2 * x);
}
~~~
```

## Step 2: A colour in 16 bits

A pixel is 16 bits. The board splits them as **RGB565**: 5 bits of red, 6 of green and 5 of blue.

```text
bit:   15 14 13 12 11 | 10 9 8 7 6 5 | 4 3 2 1 0
        red  (5 bits)  |  green (6)   |  blue (5)
```

Green gets the extra bit because our eyes are more sensitive to it (Lecture 14, Oct 27). The pure colours are:

```text
red   = 0xF800      (all five red bits)
green = 0x07E0      (all six green bits)
blue  = 0x001F      (all five blue bits)
white = 0xFFFF      black = 0x0000
```

Programs usually think of a colour as three 8-bit numbers from 0 to 255. To pack them, keep only the top bits of each and shift them into place. The top 5 bits of an 8-bit value are `(r8 & 0xF8) >> 3`. The top 6 are `(g8 & 0xFC) >> 2`. Then shift red left by 11 and green left by 5 and OR the three together. The Lab 9 template already gives you this function, `makePixel`, so you won't write it there. Writing it here shows what it does.

```quiz
What does `makePixel(128, 128, 128)` (mid grey) return? Type it in hex, with or without `0x`.

= 0x8410
= 8410
hint: 128 is 0b10000000. The top 5 bits are 10000 = 16, and the top 6 bits are 100000 = 32.
hint: 16 << 11 is 0x8000, 32 << 5 is 0x0400, and blue is 16 = 0x10.

> Red and blue keep the top 5 bits of 128: 16, so red contributes 16 << 11 = 0x8000 and blue 0x10. Green keeps the top 6 bits: 32, so 32 << 5 = 0x400. OR them together: 0x8410.
```

```code
title: Pack red, green and blue
lang: c
hint: Press Check. The starter shifts the full 8-bit values, so the colours spill over into each other.
hint: First reduce each colour: red and blue to their top 5 bits, green to its top 6. Then shift red by 11 and green by 5.
hint: `r5 = (r8 & 0xF8) >> 3`, `g6 = (g8 & 0xFC) >> 2`, `b5 = (b8 & 0xF8) >> 3`, then `(r5 << 11) | (g6 << 5) | b5`.
Write `makePixel(r8, g8, b8)`, based on the Lab 9 template's function of that name. It returns the 16-bit RGB565 pixel.

~~~starter
typedef uint16_t pixel_t;

pixel_t makePixel(uint8_t r8, uint8_t g8, uint8_t b8) {
  return (pixel_t)((r8 << 11) | (g8 << 5) | b8);
}
~~~
~~~check
CHECK("pure red (255, 0, 0)", 0xF800, makePixel(255, 0, 0));
CHECK("pure green (0, 255, 0)", 0x07E0, makePixel(0, 255, 0));
CHECK("pure blue (0, 0, 255)", 0x001F, makePixel(0, 0, 255));
CHECK("white (255, 255, 255)", 0xFFFF, makePixel(255, 255, 255));
CHECK("grey (128, 128, 128)", 0x8410, makePixel(128, 128, 128));
CHECK("(255, 128, 64)", 0xFC08, makePixel(255, 128, 64));
CHECK("(7, 3, 7): low bits are dropped", 0x0000, makePixel(7, 3, 7));
CHECK("(8, 4, 8): the smallest nonzero step", 0x0821, makePixel(8, 4, 8));
~~~
~~~solution
typedef uint16_t pixel_t;

pixel_t makePixel(uint8_t r8, uint8_t g8, uint8_t b8) {
  const uint16_t r5 = (r8 & 0xF8) >> 3;
  const uint16_t g6 = (g8 & 0xFC) >> 2;
  const uint16_t b5 = (b8 & 0xF8) >> 3;
  return (pixel_t)((r5 << 11) | (g6 << 5) | b5);
}
~~~
```

## Step 3: Writing and reading one pixel

To draw, write the colour at the pixel's address. With `pVGA` pointing at pixel (0, 0), the address of pixel (y, x) is `pVGA + (y << YSHIFT) + x`, and `YSHIFT` is 8 on the DE10-Lite (9 on the DE1-SoC). The `+ x` moves by whole pixels, the pointer scaling from [Pointer arithmetic](#/m6-ptr-4). `pVGA` is `volatile`, as in [volatile](#/m6-io-2), because the VGA circuit reads the same memory.

```c
void drawPixel(int y, int x, pixel_t colour) {
  *(pVGA + (y << YSHIFT) + x) = colour;
}
```

The argument order is **(y, x, colour)**, as in the Lab 9 template. The Lecture 16 slide for `ball()` defines `drawPixel(int x, int y, pixel_t colour)` and calls `drawPixel(x++, y++, blk)`, which is the other order, so the slide and the template disagree. The page follows the template. Row first, then column, like reading a table.

Slide 38 of the same lecture has a trap. It writes `pVGA + ( y<<8 + x )`. In C, `+` binds tighter than `<<`, so that means `y << (8 + x)`, not `(y << 8) + x`. The next slide fixes it with brackets.

```quiz
With the slide's buggy `pVGA + (y<<8 + x)`, how many pixels past `pVGA` does it point when y = 1 and x = 1? Type a number. (The right answer would be 257.)

= 512
hint: Work out `y<<8 + x` as `y << (8 + x)`.
hint: 8 + 1 = 9, and 1 << 9 is...

> `y<<8 + x` is `1 << (8 + 1)` = `1 << 9` = 512. The pixel would be drawn on row 2 at x = 0, nowhere near (1, 1). With brackets, `(y << 8) + x` is 256 + 1 = 257.
```

```code
title: Draw a pixel and read it back
lang: c
hint: Press Check. The starter has the row and the column mixed up: it shifts `x` and adds `y`.
hint: The row number `y` is the one that gets shifted: `(y << YSHIFT) + x`. `getPixel` reads the same address.
hint: `*(pVGA + (y << YSHIFT) + x) = colour;` and `return *(pVGA + (y << YSHIFT) + x);`
Write `drawPixel(y, x, colour)` and `getPixel(y, x)`. The page's array `fake_vga` stands in for the pixel buffer (0x08000000 on the board).

~~~starter
#define YSHIFT 8
typedef uint16_t pixel_t;
pixel_t fake_vga[256 * 256];                      /* stands in for the pixel buffer at 0x08000000 */
volatile pixel_t *pVGA = fake_vga;

void drawPixel(int y, int x, pixel_t colour) {
  *(pVGA + (x << YSHIFT) + y) = colour;
}

pixel_t getPixel(int y, int x) {
  return 0;
}
~~~
~~~check
drawPixel(0, 0, 0x1234);
CHECK("(0, 0) lands in fake_vga[0]", 0x1234, fake_vga[0]);
drawPixel(1, 1, 0xF800);
CHECK("(1, 1) lands in fake_vga[1*256 + 1]", 0xF800, fake_vga[257]);
CHECK("and fake_vga[512] is untouched", 0, fake_vga[512]);
drawPixel(2, 7, 0x07E0);
CHECK("(y=2, x=7) lands in fake_vga[2*256 + 7]", 0x07E0, fake_vga[2 * 256 + 7]);
CHECK("and fake_vga[7*256 + 2] is untouched", 0, fake_vga[7 * 256 + 2]);
fake_vga[3 * 256 + 5] = 0xABCD;
CHECK("getPixel(3, 5) reads fake_vga[3*256 + 5]", 0xABCD, getPixel(3, 5));
drawPixel(119, 159, 0x001F);
CHECK("getPixel gives back what drawPixel wrote, at (119, 159)", 0x001F, getPixel(119, 159));
~~~
~~~solution
#define YSHIFT 8
typedef uint16_t pixel_t;
pixel_t fake_vga[256 * 256];                      /* stands in for the pixel buffer at 0x08000000 */
volatile pixel_t *pVGA = fake_vga;

void drawPixel(int y, int x, pixel_t colour) {
  *(pVGA + (y << YSHIFT) + x) = colour;
}

pixel_t getPixel(int y, int x) {
  return *(pVGA + (y << YSHIFT) + x);
}
~~~
```

## Step 4: Rectangles

A rectangle is two loops, one over the rows and one over the columns, drawing a pixel each time ([A loop inside a loop](#/m6-c-4)). The Lab 9 template's `rect` uses **half-open** ranges: `rect(y1, y2, x1, x2, c)` draws rows `y1` up to but not including `y2`, and columns `x1` up to but not including `x2`. So `rect(2, 5, 10, 14, c)` is 3 rows by 4 columns = 12 pixels. A half-open range has two nice properties: its width is just `x2 - x1`, and `rect(0, 120, 0, 160, black)` clears exactly the screen with no off-by-one.

```c
for (int y = y1; y < y2; y++)
  for (int x = x1; x < x2; x++)
    drawPixel(y, x, c);
```

The slide's `ball()` has an off-by-one of this kind in its wrap-around. It moves with `y++` and then tests `if( y>vga_height ) { y=0; }`, where `vga_height` is 120.

```quiz
From Lecture 16 (Nov 3), the slide's `ball()` wraps with `if( y>vga_height ) { y=0; }`, and `vga_height` is 120. Valid rows are 0 to 119. What goes wrong?

- [ ] Nothing: y = 120 is the last visible row of the screen, so `>` is exactly right. :: Rows start at 0, so 120 rows are numbered 0 to 119. Row 120 is the 121st.
- [ ] The ball wraps one pixel too early, at y = 119, so that row 119 is never used. :: `y > 120` lets 119 through, and 120 too. The problem is at the other end.
- [x] At y = 120 the ball is drawn one row below the screen: the test should be `>=`.
- [ ] It crashes, because the pixel buffer has no row 120 at all to write the ball into. :: The buffer's rows are 256 pixels long and it holds more than 120 rows, so a write at row 120 succeeds. It just is not on the screen.

> With `>`, y = 120 passes the test and is drawn into memory the screen never shows, so the ball disappears for one step. `y >= vga_height` wraps as soon as y reaches 120.
```

```code
title: Fill a rectangle
lang: c
hint: Press Check. The starter's loops use `<=`, so it draws one row and one column too many.
hint: The ends are half-open: stop when `y` reaches `y2` and when `x` reaches `x2`.
hint: `for (int y = y1; y < y2; y++)` and `for (int x = x1; x < x2; x++)`.
Write `rect(y1, y2, x1, x2, c)`. `drawPixel` is already written for you, and `pixel_t` is the 16-bit colour.

~~~starter
#define YSHIFT 8
typedef uint16_t pixel_t;
pixel_t fake_vga[256 * 256];                      /* stands in for the pixel buffer at 0x08000000 */
volatile pixel_t *pVGA = fake_vga;

void drawPixel(int y, int x, pixel_t colour) {
  *(pVGA + (y << YSHIFT) + x) = colour;
}

void rect(int y1, int y2, int x1, int x2, pixel_t c) {
  for (int y = y1; y <= y2; y++)
    for (int x = x1; x <= x2; x++)
      drawPixel(y, x, c);
}
~~~
~~~check
int n = 0;
memset(fake_vga, 0, sizeof fake_vga);
rect(2, 5, 10, 14, 0xF800);
for (int i = 0; i < 256 * 256; i++) if (fake_vga[i] == 0xF800) n++;
CHECK("rect(2, 5, 10, 14) colours 3 x 4 = 12 pixels", 12, n);
CHECK("first pixel (2, 10) is coloured", 0xF800, fake_vga[2 * 256 + 10]);
CHECK("last pixel (4, 13) is coloured", 0xF800, fake_vga[4 * 256 + 13]);
CHECK("row 5 is not (y2 is excluded)", 0, fake_vga[5 * 256 + 10]);
CHECK("column 14 is not (x2 is excluded)", 0, fake_vga[2 * 256 + 14]);
memset(fake_vga, 0, sizeof fake_vga);
rect(10, 11, 20, 21, 0x001F);
n = 0;
for (int i = 0; i < 256 * 256; i++) if (fake_vga[i] == 0x001F) n++;
CHECK("rect(10, 11, 20, 21) colours exactly 1 pixel", 1, n);
memset(fake_vga, 0, sizeof fake_vga);
rect(5, 5, 0, 160, 0xFFFF);
n = 0;
for (int i = 0; i < 256 * 256; i++) if (fake_vga[i] == 0xFFFF) n++;
CHECK("an empty range (y1 = y2) draws nothing", 0, n);
~~~
~~~solution
#define YSHIFT 8
typedef uint16_t pixel_t;
pixel_t fake_vga[256 * 256];                      /* stands in for the pixel buffer at 0x08000000 */
volatile pixel_t *pVGA = fake_vga;

void drawPixel(int y, int x, pixel_t colour) {
  *(pVGA + (y << YSHIFT) + x) = colour;
}

void rect(int y1, int y2, int x1, int x2, pixel_t c) {
  for (int y = y1; y < y2; y++)
    for (int x = x1; x < x2; x++)
      drawPixel(y, x, c);
}
~~~
```

## Step 5: Put it together: a border and a collision test

Based on Lab 9. This is a much smaller piece of the lab, not the game. In Lab 9 you would draw a white border around the screen, and then detect that the snake has hit it. The lab README says: "You can determine collision by reading the pixel colour from the VGA buffer at the desired location." The game does not keep a list of walls. It asks the screen, which is just RAM, and RAM gives back whatever was last written there.

Below, `drawPixel`, `getPixel` and `rect` are written for you, with `MAX_X` = 160 and `MAX_Y` = 120. You write `draw_border` (a 1-pixel white frame on the edge of the visible screen) and `hits(y, x)`, which is 1 when the pixel there is not black.

```code
title: Draw the border, then detect a hit
lang: c
hint: Press Check. The starter draws only the top edge and `hits` always says 0.
hint: Four `rect` calls: the top row, the bottom row (`MAX_Y - 1` to `MAX_Y`), the left column and the right column (`MAX_X - 1` to `MAX_X`). `hits` compares `getPixel` with black.
hint: `rect(0, MAX_Y, MAX_X - 1, MAX_X, wht);` is the right column. `hits` is `return getPixel(y, x) != blk;`
Write `draw_border()` and `hits(y, x)`. The border is white. A pixel is a hit when it is not black.

~~~starter
#define MAX_X  160
#define MAX_Y  120
#define YSHIFT 8
typedef uint16_t pixel_t;
pixel_t fake_vga[256 * 256];                      /* stands in for the pixel buffer at 0x08000000 */
volatile pixel_t *pVGA = fake_vga;
const pixel_t blk = 0x0000;
const pixel_t wht = 0xffff;

void drawPixel(int y, int x, pixel_t colour) { *(pVGA + (y << YSHIFT) + x) = colour; }
pixel_t getPixel(int y, int x) { return *(pVGA + (y << YSHIFT) + x); }
void rect(int y1, int y2, int x1, int x2, pixel_t c) {
  for (int y = y1; y < y2; y++)
    for (int x = x1; x < x2; x++)
      drawPixel(y, x, c);
}

void draw_border(void) {
  rect(0, 1, 0, MAX_X, wht);
}

int hits(int y, int x) {
  return 0;
}
~~~
~~~check
memset(fake_vga, 0, sizeof fake_vga);
draw_border();
CHECK("top left corner (0, 0) is a hit", 1, hits(0, 0));
CHECK("bottom right corner (119, 159) is a hit", 1, hits(119, 159));
CHECK("top right corner (0, 159) is a hit", 1, hits(0, 159));
CHECK("bottom left corner (119, 0) is a hit", 1, hits(119, 0));
CHECK("top edge middle (0, 80) is a hit", 1, hits(0, 80));
CHECK("bottom edge middle (119, 80) is a hit", 1, hits(119, 80));
CHECK("left edge middle (60, 0) is a hit", 1, hits(60, 0));
CHECK("right edge middle (60, 159) is a hit", 1, hits(60, 159));
CHECK("just inside the corner (1, 1) is free", 0, hits(1, 1));
CHECK("middle of the screen (60, 80) is free", 0, hits(60, 80));
CHECK("just inside the bottom right (118, 158) is free", 0, hits(118, 158));
int n = 0;
for (int i = 0; i < 256 * 256; i++) if (fake_vga[i] == 0xFFFF) n++;
CHECK("the border is 2 * 160 + 2 * 118 = 556 pixels", 556, n);
CHECK("nothing drawn past the visible width (y=0, x=160)", 0, fake_vga[160]);
CHECK("nothing drawn past the visible height (y=120, x=0)", 0, fake_vga[120 * 256]);
drawPixel(60, 80, 0x07E0);
CHECK("a green pixel (the snake) is a hit too", 1, hits(60, 80));
~~~
~~~solution
#define MAX_X  160
#define MAX_Y  120
#define YSHIFT 8
typedef uint16_t pixel_t;
pixel_t fake_vga[256 * 256];                      /* stands in for the pixel buffer at 0x08000000 */
volatile pixel_t *pVGA = fake_vga;
const pixel_t blk = 0x0000;
const pixel_t wht = 0xffff;

void drawPixel(int y, int x, pixel_t colour) { *(pVGA + (y << YSHIFT) + x) = colour; }
pixel_t getPixel(int y, int x) { return *(pVGA + (y << YSHIFT) + x); }
void rect(int y1, int y2, int x1, int x2, pixel_t c) {
  for (int y = y1; y < y2; y++)
    for (int x = x1; x < x2; x++)
      drawPixel(y, x, c);
}

void draw_border(void) {
  rect(0, 1, 0, MAX_X, wht);
  rect(MAX_Y - 1, MAX_Y, 0, MAX_X, wht);
  rect(0, MAX_Y, 0, 1, wht);
  rect(0, MAX_Y, MAX_X - 1, MAX_X, wht);
}

int hits(int y, int x) {
  return getPixel(y, x) != blk;
}
~~~
```

```quiz
The game reads pixel (y, x) from the buffer and finds 0xFFFF. Why can it trust that value to mean "there is a wall here"?

- [ ] The VGA circuit marks the walls, and the CPU reads that mark back out of the buffer. :: The VGA circuit only reads the buffer to make the picture. It never writes to it and knows nothing about walls.
- [ ] Reading a pixel asks the monitor what colour it is showing at that very moment. :: The monitor is a one-way output. There is no wire from it back to the CPU.
- [ ] Reads from the buffer always give 0xFFFF until the CPU writes a different colour. :: A cleared screen reads 0x0000 (black), which is why the test is "not black".
- [x] The buffer is ordinary RAM: a read returns the last colour written to that spot.

> The pixel buffer remembers like any RAM. A read at an address returns what the last write to that address stored, so "what colour is here?" can be answered by reading it, with no separate list of walls to keep in step with the drawing.
```

## Recap

- The pixel buffer is RAM that the VGA circuit also reads. On the DE10-Lite, pixel (y, x) is at `0x08000000 + 512 * y + 2 * x`: a row is 256 pixels (not 160) of 2 bytes.
- A pixel is RGB565: 5 bits red (15-11), 6 bits green (10-5), 5 bits blue (4-0). Red is 0xF800, green 0x07E0, blue 0x001F.
- `drawPixel(y, x, c)` is `*(pVGA + (y << YSHIFT) + x) = c;`. Keep the brackets: `y << 8 + x` means `y << (8 + x)`.
- `rect(y1, y2, x1, x2, c)` is half-open: it stops before `y2` and `x2`. Valid rows are 0 to `MAX_Y - 1`, so test with `>=`.
- To detect a collision, read the pixel back: the buffer remembers the last colour written there.
