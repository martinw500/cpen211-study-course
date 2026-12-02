# Pointer arithmetic

```video
JTttg85xsbo | Pointer types, pointer arithmetic, void pointers · mycodeschool · 11 min
```

By the end of this lesson you can predict where `p + i` points (i *elements* on, not i bytes), use `p[i]` and `*(p + i)` as the same thing, and turn a plain number into a pointer with a cast, which is how C code reaches devices and the screen.

The video also covers `void *` pointers. This course does not use them; skip that part.

## Step 1: `p + 1` moves one element

In [Arrays and strings](#/m6-ptr-1), an array passed to a function turned out to be just the address of element 0. That is true everywhere: the name of an array, used in an expression, *is* the address of its element 0. So `int *p = a;` makes `p` point at `a[0]`.

Adding to a pointer moves it by whole **elements**. If `p` points at `a[0]`, then `p + 1` points at `a[1]`, and `p + i` points at `a[i]`. The compiler multiplies by the element size for you:

```text
pointer type      p + 1 is ... bytes on      p + 5 is ... bytes on
char *                     1                          5
uint16_t *                 2                         10
int *, uint32_t *          4                         20
```

In assembly this multiply is done by hand: walking an array of words, the address goes up by 4 each step, and walking a string it goes up by 1 (Module 5's [Walking through arrays](#/m5-br-4) and [Walking through strings](#/m5-br-5), both coming soon). C does that scaling for you, based on the pointer's type. In Lecture 16 (Nov 3): "If it's a pointer to a byte, then the offset is in bytes. If it's a pointer to a short, the offset is in shorts."

So `a[i]` is just a short way to write `*(a + i)`: move i elements on, then read. Both spellings work on arrays and on pointers. The brackets matter in `*(a + i)`, because `*` binds tighter than `+`: `*a + i` reads `a[0]` and then adds i to the *value*.

```quiz
`uint16_t *q` points at a pixel. How many bytes past `q` is `q + 5`? Type a number.

= 10
hint: `q + 5` is 5 elements on. How big is one `uint16_t`?
hint: 5 elements of 2 bytes each.

> A `uint16_t` is 2 bytes, so 5 elements are 10 bytes. If you answered 5, you added bytes instead of elements; that would be true only for a `char *`.
```

```code
title: The last element, with pointer arithmetic
lang: c
hint: Press Check. The starter reads `a[0]` and adds `n - 1` to the value.
hint: `*` binds tighter than `+`. Move the pointer first (inside brackets), then read.
hint: `return *(a + n - 1);`
Write `int last(int *a, int n)`: the last of the `n` elements, written with `*` and `+` instead of `[ ]`. (The check only tests the answer, but practise the `*(a + i)` form here.)

~~~starter
int last(int *a, int n) {
  return *a + n - 1;
}
~~~
~~~check
int a[5] = {3, 1, 4, 1, 5};
CHECK("last of {3, 1, 4, 1, 5}", 5, last(a, 5));
CHECK("last of the first 3", 4, last(a, 3));
CHECK("last of the first 1", 3, last(a, 1));
int b[2] = {-7, 20};
CHECK("last of {-7, 20}", 20, last(b, 2));
~~~
~~~solution
int last(int *a, int n) {
  return *(a + n - 1);
}
~~~
```

## Step 2: Measuring the distance in bytes

Subtracting two pointers into the same array gives the distance in **elements**, the opposite of adding: `&a[5] - &a[2]` is 3, whatever the element type.

To see the distance in bytes, turn both pointers into `char *` first. A **cast** `(type)` changes how the compiler treats a value, as `(uint8_t)x` did in [Types and sizes](#/m6-c-2). The address itself does not change. But a `char` is 1 byte, so subtracting two `char *` pointers counts bytes:

```c
int a[10];
int *p = &a[0];
(p + 3) - p                    // 3: three ints apart
(char *)(p + 3) - (char *)p    // 12: twelve bytes apart
```

A pointer difference has its own type, so return it with `(int)` in front, as you did with `sizeof`.

```quiz
On the board, `int *p` holds the address 0x1000. What address does `p + 3` hold? Type it in hex, with or without `0x`.

= 0x100C
= 100c
hint: `p + 3` is 3 `int`s on. How many bytes is that?
hint: 12 bytes. 12 in hex is C.

> 3 `int`s are 3 × 4 = 12 bytes, and 0x1000 + 12 = 0x100C. The answer 0x1003 is the "adds bytes" mistake.
```

```code
title: Elements apart, bytes apart
lang: c
hint: Press Check. `elements_between` is right, but `bytes_between` returns the same thing.
hint: Cast both pointers to `char *` before subtracting, so the difference counts bytes.
hint: `return (int)((char *)q - (char *)p);`
`p` and `q` point into the same array of `uint16_t`. `elements_between(p, q)` returns how many elements `q` is past `p` (already done). Write `bytes_between(p, q)`: how many bytes `q` is past `p`.

~~~starter
int elements_between(uint16_t *p, uint16_t *q) {
  return (int)(q - p);
}

int bytes_between(uint16_t *p, uint16_t *q) {
  return (int)(q - p);
}
~~~
~~~check
uint16_t pix[20];
CHECK("elements from &pix[0] to &pix[5]", 5, elements_between(&pix[0], &pix[5]));
CHECK("bytes from &pix[0] to &pix[5]", 10, bytes_between(&pix[0], &pix[5]));
CHECK("bytes from &pix[3] to &pix[4]", 2, bytes_between(&pix[3], &pix[4]));
CHECK("bytes from &pix[7] to &pix[7]", 0, bytes_between(&pix[7], &pix[7]));
CHECK("bytes from pix + 2 to pix + 19", 34, bytes_between(pix + 2, pix + 19));
~~~
~~~solution
int elements_between(uint16_t *p, uint16_t *q) {
  return (int)(q - p);
}

int bytes_between(uint16_t *p, uint16_t *q) {
  return (int)((char *)q - (char *)p);
}
~~~
```

## Step 3: Walking with a pointer

Instead of an index, you can move the pointer itself. `s++` on a `char *` moves it to the next byte. This is the string walk again, pointer style:

```c
const char *s = "CAT";     // s points at 'C'
s++;                       // now at 'A'
s++;                       // now at 'T'
s++;                       // now at the 0
```

`const char *s` is a pointer to characters that the function will not change. It means the same thing as the `const char s[]` parameter of `my_strlen` in [Arrays and strings](#/m6-ptr-1); the two spellings are interchangeable for parameters.

To get the length, remember where you started, walk to the 0, and subtract: the difference of two `char *` pointers is the number of bytes between them.

```code
title: String length, pointer style
lang: c
hint: Press Check. The starter walks to the 0 correctly, but then subtracts the two *characters* `*s` and `*start`.
hint: The length is how far the pointer moved. Subtract the two pointers themselves, without `*`: the difference of two `char *` pointers counts bytes.
hint: Keep the loop `while (*s != '\0') { s++; }`, then `return (int)(s - start);`
Write `int my_strlen(const char *s)` by moving the pointer `s`, without an index variable.

~~~starter
int my_strlen(const char *s) {
  const char *start = s;
  while (*s != '\0') {
    s++;
  }
  return (int)(*s - *start);
}
~~~
~~~check
CHECK("my_strlen(\"CAT\")", 3, my_strlen("CAT"));
CHECK("my_strlen(\"a\")", 1, my_strlen("a"));
CHECK("my_strlen(\"hello world\")", 11, my_strlen("hello world"));
CHECK("my_strlen(\"\") is 0", 0, my_strlen(""));
~~~
~~~solution
int my_strlen(const char *s) {
  const char *start = s;
  while (*s != '\0') {
    s++;
  }
  return (int)(s - start);
}
~~~
```

```quiz
C programmers often write the loop as `while (*s) s++;`. Why does that stop at the end of the string?

- [ ] `*s` becomes `NULL` at the end, and `NULL` stops a loop. :: `NULL` is a pointer value. `*s` is a character, and at the end that character is the byte 0.
- [ ] `s` itself becomes 0 when it moves past the last letter. :: `s` holds an address, which just keeps going up. It is the byte *at* that address that is 0.
- [ ] The compiler adds a length check because `s` is a `char *`. :: C never adds length checks. The 0 byte is the only end marker.
- [x] At the end `*s` is the byte 0, and 0 counts as false in C.

> There is no `boolean` in C: a test is true when it is nonzero ([Operators, bits and shifts](#/m6-c-3)). Every letter is a nonzero byte, and the terminator is 0, so `while (*s)` means "while not at the terminator".
```

## Step 4: A number becomes a pointer

On the board, the red LEDs answer at address 0xFF200000. To write to them, C needs a pointer that holds that number. A plain number is an integer, not a pointer, so you cast it. Based on Lecture 16 (Nov 3):

```c
uint32_t *pLEDR = (uint32_t *)0xFF200000;
*pLEDR = 0x3FF;            // the value at 0xFF200000: all ten LEDs on
```

When the instructor wrote the same kind of cast for the screen's address, he explained: "the conversion doesn't do anything. It's really just helping the right hand side match the type of the left hand side." The bits of the address stay exactly the same. (The slide's version also has the word `volatile` in front. It tells the compiler that a device can change this value by itself, so every read and write must really happen. Unit 4's [volatile](#/m6-io-2), coming soon, explains why that matters; this page's checks don't need it.)

Pointer arithmetic works the same on these pointers. The switches answer 0x40 bytes after the LEDs, at 0xFF200040. A `uint32_t *` moves 4 bytes per step, so the switches are `pLEDR + 16`, not `pLEDR + 0x40`.

A laptop has no LEDs at 0xFF200000, and writing there would crash. So on this page a plain array stands in for the device registers, and you point at the array instead.

```quiz
`pLEDR` is a `uint32_t *` holding 0xFF200000. What address does `pLEDR + 1` hold? Type it in hex, with or without `0x`.

= 0xFF200004
= ff200004
hint: One `uint32_t` is 4 bytes.

> `pLEDR + 1` is one `uint32_t` on, 4 bytes: 0xFF200004. That is the next 32-bit register after the LEDs.
```

```code
title: Point at the switches
lang: c
hint: Press Check. The starter adds 0x40 *elements*, which is 0x100 bytes.
hint: A `uint32_t *` moves 4 bytes per step. How many steps make 0x40 bytes?
hint: 0x40 bytes / 4 bytes per step = 16 steps: `return base + 16;`
`base` points at the LED register (0xFF200000 on the board). Write `uint32_t *sw_reg(uint32_t *base)`: a pointer to the switch register, 0x40 bytes after `base` (0xFF200040 on the board). The check uses an array called `fake_io` in place of the real registers.

~~~starter
uint32_t *sw_reg(uint32_t *base) {
  return base + 0x40;
}
~~~
~~~check
uint32_t fake_io[0x60] = {0};
CHECK("sw_reg is 0x40 = 64 bytes after base", 0x40, (char *)sw_reg(fake_io) - (char *)fake_io);
fake_io[16] = 0x2A5;
CHECK("reading *sw_reg(base) gets the switches (0x2A5)", 0x2A5, *sw_reg(fake_io));
~~~
~~~solution
uint32_t *sw_reg(uint32_t *base) {
  return base + 16;
}
~~~
```

## Step 5: Put it together: the address of a pixel

The board's screen is a memory of 16-bit pixels (the pixel buffer, 0x08000000 on the board). The visible screen is 160 × 120, but each row in memory is 256 pixels long, the next power of two; the instructor: "there's only 160 in a row, but it gets rounded up to the next power of two." So pixel (y, x) is `y × 256 + x` *pixels* after the start, and multiplying by 256 is the same as `y << 8`. With `uint16_t *pVGA` pointing at pixel (0, 0):

```c
uint16_t *pPixel = pVGA + (y << 8) + x;    // the compiler doubles it into bytes
```

Lecture 16 stressed the scaling: "this is an offset ... to an unsigned short. 16 bit value's two bytes each. So when I say plus one here, I mean plus two bytes." Don't multiply by 2 yourself; the pointer type already does. (Unit 4's [Drawing on the VGA screen](#/m6-io-4), coming soon, uses this to draw.)

```code
title: The address of a pixel
lang: c
hint: Press Check. The starter scales by 2 by hand, and the pointer type scales by 2 again.
hint: Count in pixels, not bytes: a row is 256 pixels, so `(y << 8) + x` pixels from the start.
hint: `return pVGA + (y << 8) + x;`
`pVGA` points at pixel (0, 0); here it points at an array that stands in for the pixel buffer. Write `uint16_t *pixel_addr(int y, int x)`: a pointer to pixel (y, x). Rows are 256 pixels apart in memory.

~~~starter
uint16_t fake_vga[128 * 256];        /* stands in for the pixel buffer at 0x08000000 */
uint16_t *pVGA = fake_vga;

uint16_t *pixel_addr(int y, int x) {
  return pVGA + (y << 9) + 2 * x;
}
~~~
~~~check
CHECK("(0, 0) is 0 bytes from pVGA", 0, (char *)pixel_addr(0, 0) - (char *)pVGA);
CHECK("(0, 1) is 2 bytes from pVGA", 2, (char *)pixel_addr(0, 1) - (char *)pVGA);
CHECK("(3, 5) is 512*3 + 2*5 = 1546 bytes from pVGA", 1546, (char *)pixel_addr(3, 5) - (char *)pVGA);
CHECK("(1, 0) is one 256-pixel row = 512 bytes", 512, (char *)pixel_addr(1, 0) - (char *)pVGA);
*pixel_addr(2, 7) = 0xF800;
CHECK("writing red at (2, 7) lands in fake_vga[2*256 + 7]", 0xF800, fake_vga[2 * 256 + 7]);
~~~
~~~solution
uint16_t fake_vga[128 * 256];        /* stands in for the pixel buffer at 0x08000000 */
uint16_t *pVGA = fake_vga;

uint16_t *pixel_addr(int y, int x) {
  return pVGA + (y << 8) + x;
}
~~~
```

```quiz
The visible screen is 160 pixels wide, and a pixel is 2 bytes. Why is pixel (1, 0) 512 bytes after pixel (0, 0), and not 320?

- [ ] Because each pixel takes 4 bytes in the buffer, to leave room for colour. :: A pixel is a `uint16_t`, 2 bytes. The pointer moves 2 bytes per pixel.
- [x] Because each row in memory is 256 pixels long, and only 160 of them show.
- [ ] Because the pointer type scales the offset by 2 twice, once per coordinate. :: The scaling happens once, on the whole offset `(y << 8) + x`.
- [ ] Because rows are stored backwards, so row 1 starts at the far end. :: Rows are stored in order. Row 1 simply starts one full memory row after row 0.

> Each row of the buffer is 256 pixels (the next power of two above 160), so one row is 256 × 2 = 512 bytes. The extra 96 pixels per row are memory you can write but can't see. That is why the code shifts `y` by 8, not multiplies by 160.
```

## Recap

- An array name is the address of element 0. `a[i]` means `*(a + i)`, and `*a + i` is a different thing.
- `p + i` moves i *elements*: i bytes for `char *`, 2i for `uint16_t *`, 4i for `int *`. The compiler does the multiply.
- Two pointers subtract to a count of elements. Cast both to `char *` to count bytes.
- `p++` walks a pointer along an array or string; `while (*s) s++;` stops at the 0 byte.
- `(uint32_t *)0xFF200000` turns a number into a pointer without changing its bits. From there, `+ 1` is the next 32-bit register, 4 bytes on.
