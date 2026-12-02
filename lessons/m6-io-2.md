# volatile

```video
6tIWFEzzx9I | How to use the volatile keyword in C? · Jacob Sorber · 7 min
```

By the end of this lesson you can explain why a C compiler may skip a read or a write, why that would break code that talks to devices, and declare device pointers `volatile` correctly.

## Step 1: The compiler keeps copies in registers

When you write `b * c` in C, the compiler turns it into assembly. To read a variable from memory it uses a `lw`, and that puts an address on the bus and waits for the data to come back. That is slow compared with using a register, which is inside the CPU. So a compiler that has already loaded `b` into a register will happily reuse that copy instead of loading it again. This is fine as long as nothing else could have changed `b` in the meantime, and the compiler checks that by looking only at your code.

From Lecture 16 (Nov 3), slide 36: in `e = a + b * c + b / c;`, both `b` and `c` appear twice. Compiled with ordinary variables, each is read once:

```asm
lw  t1, b          # b: one read
lw  t2, c          # c: one read
mul t3, t1, t2     # b * c
div t4, t1, t2     # b / c, reusing the copies in t1 and t2
```

Now declare `c` as `volatile`. That word tells the compiler "something besides your code can change this, so do every access I wrote." Each time `c` appears, it must really be read:

```asm
lw  t1, b
lw  t2, c          # first read of c
mul t3, t1, t2
lw  t2, c          # second read of c: required, c may have changed
div t4, t1, t2
```

A page note: this page's checks compile with optimisation off, so leaving `volatile` out would change nothing you can see here. On the board, with optimisation on, it would. So the checks here test your declarations and your logic, not what the compiler does.

```quiz
In `e = a + b * c + b / c;`, `c` is `volatile` and `b` is not. How many memory reads of `b` and of `c` does the compiler have to produce? Type the count for `b` first, then the count for `c`, like `11`.

= 12
= 1,2
= 1 2
hint: A plain variable can be read once and its copy reused.
hint: A volatile variable is read at every appearance, and `c` appears twice.

> `b` is read once and kept in a register. `c` must be read at each of its two appearances, so twice. Slide 36 says the same: the compiler "will probably read the value of b from memory only once, but it will always read the value of c from memory twice."
```

```code
title: Read c at every appearance
lang: c
hint: Press Check. The starter calls `read_c()` once, so `c` is read once.
hint: Every place `c` appears in the equation must become its own call to `read_c()`.
hint: `return a + b * read_c() + b / read_c();`
On the page, `read_c()` stands in for one real read of the volatile `c` (it counts how many reads happened). Write `expr` so that `c` is read at each of its two appearances in `a + b * c + b / c`.

~~~starter
int reads_of_c = 0;
int c_value = 4;
int read_c(void) {          /* each call is one real read of c */
  reads_of_c++;
  return c_value;
}

int expr(int a, int b) {
  int c = read_c();
  return a + b * c + b / c;
}
~~~
~~~check
c_value = 4; reads_of_c = 0;
CHECK("expr(1, 8) with c = 4", 35, expr(1, 8));
CHECK("expr(1, 8) reads c twice", 2, reads_of_c);
c_value = 2; reads_of_c = 0;
CHECK("expr(0, 9) with c = 2", 22, expr(0, 9));
CHECK("expr(0, 9) reads c twice", 2, reads_of_c);
~~~
~~~solution
int reads_of_c = 0;
int c_value = 4;
int read_c(void) {          /* each call is one real read of c */
  reads_of_c++;
  return c_value;
}

int expr(int a, int b) {
  return a + b * read_c() + b / read_c();
}
~~~
```

## Step 2: Declaring a volatile pointer

Device registers are reached through pointers, so the pointer needs to say "the thing I point at is volatile". The word goes in front of the type:

```c
volatile int c;                         // an int that may change by itself
volatile uint32_t *pLEDR;               // pLEDR points at a volatile uint32_t
```

Read the second line as: "the `uint32_t` at the other end is volatile". Every `*pLEDR` is then a real read or write. This is the form the textbook's device code uses, as you saw in [Structs and typedef](#/m6-ptr-5) (`volatile uint32_t input_val;`), and the Lab 9 template declares its screen pointer the same way: `volatile pixel_t *pVGA`.

There is a look-alike that does the wrong thing. If `volatile` sits *after* the star, `uint32_t *volatile p`, then the pointer variable `p` is volatile, but the number at the other end is not. The compiler may still skip reads of `*p`, which is exactly what you were trying to stop. Finally, `volatile uint32_t *const LEDR` adds that `LEDR` itself never changes (`const` after the star), while the register behind it is still volatile.

```quiz
Which declaration makes every `*p` read the real device register at the other end?

- [ ] `uint32_t *volatile p` :: This makes the pointer `p` volatile. The register behind it is a plain `uint32_t`, so reads of `*p` can still be skipped.
- [ ] `const uint32_t *p` :: `const` means the code will not write through `p`. It says nothing about the value changing by itself.
- [x] `volatile uint32_t *p`
- [ ] `uint32_t *p` :: With a plain type, the compiler may keep a copy of `*p` in a register and never read the device again.

> `volatile` in front of the type applies to the thing you read and write through the pointer. Put it after the `*` and it applies to the pointer variable instead, which is not the register.
```

```code
title: Declare the device pointers
lang: c
hint: Press Check. None of the three pointers is volatile yet.
hint: Put `volatile` in front of `uint32_t` in each declaration, so the register behind each pointer is volatile.
hint: `volatile uint32_t *const LEDR = &fake_io[0x00];` and the same for `HEX3_HEX0` and `SW`.
Make `LEDR`, `HEX3_HEX0` and `SW` point at *volatile* registers. Keep `const` after the star so each name always means one register. The page's `fake_io` array stands in for the registers, and the real addresses are in the comments.

~~~starter
uint32_t fake_io[0x60];                         /* stands in for the device registers */
uint32_t *const LEDR      = &fake_io[0x00];     /* 0xFF200000 on the board */
uint32_t *const HEX3_HEX0 = &fake_io[0x08];     /* 0xFF200020 on the board */
uint32_t *const SW        = &fake_io[0x10];     /* 0xFF200040 on the board */
~~~
~~~check
CHECK_TRUE("LEDR points at a volatile uint32_t", _Generic(&*LEDR, volatile uint32_t *: 1, default: 0), "declare it volatile uint32_t *");
CHECK_TRUE("HEX3_HEX0 points at a volatile uint32_t", _Generic(&*HEX3_HEX0, volatile uint32_t *: 1, default: 0), "declare it volatile uint32_t *");
CHECK_TRUE("SW points at a volatile uint32_t", _Generic(&*SW, volatile uint32_t *: 1, default: 0), "declare it volatile uint32_t *");
CHECK("HEX3_HEX0 is 0x20 bytes after LEDR", 0x20, (char *)HEX3_HEX0 - (char *)LEDR);
CHECK("SW is 0x40 bytes after LEDR", 0x40, (char *)SW - (char *)LEDR);
*HEX3_HEX0 = 0x5B;
CHECK("a write through HEX3_HEX0 reaches the register", 0x5B, fake_io[0x08]);
~~~
~~~solution
uint32_t fake_io[0x60];                         /* stands in for the device registers */
volatile uint32_t *const LEDR      = &fake_io[0x00];     /* 0xFF200000 on the board */
volatile uint32_t *const HEX3_HEX0 = &fake_io[0x08];     /* 0xFF200020 on the board */
volatile uint32_t *const SW        = &fake_io[0x10];     /* 0xFF200040 on the board */
~~~
```

## Step 3: A device that changes while you wait

A switch register changes when a person flips a switch, with no instruction of yours involved. Look at a loop that waits for switch 0 to go up:

```c
while ((*SW & 1u) == 0) {
  // wait
}
```

If `SW` is not volatile, the compiler sees a loop that never writes anything, so it concludes that `*SW` cannot change inside it. It may read the register once, before the loop, and test that one copy again and again:

```asm
lw   t1, 0(t0)          # the only read, before the loop
wait:
andi t2, t1, 1
beq  t2, zero, wait     # t1 never changes: spins forever, even after you flip the switch
```

The same trick breaks *writes*. The Lecture 16 instructor's example: print an A and then a B to a printer. If the compiler sees two stores to the same address with no read between them, it may keep only the second. "The printer would be broken if it just printed B." For a normal variable that is a fair shortcut. For a device register, every store is an event the device sees.

On the board, the switch changes by itself. The page cannot do that mid-loop, so the starter below has `wait_a_moment()`: call it once for each poll that finds the switch still down. It stands in for time passing, and the board needs no such call.

```code
title: Poll until the switch goes up
lang: c
hint: Press Check. The starter does not wait at all, so it never sees the switch change.
hint: Loop while bit 0 of `*SW` is 0. Inside the loop, count the poll and call `wait_a_moment()`.
hint: `while ((*SW & 1u) == 0) { polls++; wait_a_moment(); }` then `return polls;`
Write `wait_for_sw0`: poll `*SW` until switch 0 is up, and return how many polls found it still down.

~~~starter
uint32_t fake_io[0x60];                              /* stands in for the device registers */
volatile uint32_t *const SW = &fake_io[0x10];        /* 0xFF200040 on the board */
int ticks_left;                      /* the check sets this: polls until the switch is flipped */
void wait_a_moment(void) {           /* stand-in for time passing */
  if (ticks_left > 0 && --ticks_left == 0) {
    fake_io[0x10] = 1;               /* the person flips switch 0 */
  }
}

int wait_for_sw0(void) {
  return 0;
}
~~~
~~~check
fake_io[0x10] = 0; ticks_left = 3;
CHECK("switch flips after 3 polls: polls found it down", 3, wait_for_sw0());
CHECK("and switch 0 is now up", 1, fake_io[0x10]);
fake_io[0x10] = 1; ticks_left = 0;
CHECK("switch already up: 0 polls", 0, wait_for_sw0());
fake_io[0x10] = 0; ticks_left = 1;
CHECK("switch flips after 1 poll", 1, wait_for_sw0());
~~~
~~~solution
uint32_t fake_io[0x60];                              /* stands in for the device registers */
volatile uint32_t *const SW = &fake_io[0x10];        /* 0xFF200040 on the board */
int ticks_left;                      /* the check sets this: polls until the switch is flipped */
void wait_a_moment(void) {           /* stand-in for time passing */
  if (ticks_left > 0 && --ticks_left == 0) {
    fake_io[0x10] = 1;               /* the person flips switch 0 */
  }
}

int wait_for_sw0(void) {
  int polls = 0;
  while ((*SW & 1u) == 0) {
    polls++;
    wait_a_moment();
  }
  return polls;
}
~~~
```

```quiz
A program stores 'A' and then 'B' to a printer's data register, with no read of that register in between. The register is a plain `uint32_t`, not volatile. What may the compiler do?

- [x] Drop the store of 'A', because the store of 'B' overwrites it before anything reads it.
- [ ] Print both A and B, because a store to any address always reaches memory or the device. :: Only for volatile registers. For a plain variable the compiler is free to drop a store that is overwritten before anything reads it.
- [ ] Swap the two stores, so that B is printed first and A comes out second afterwards. :: Reordering is a separate issue. The point here is that a store may disappear entirely.
- [ ] Refuse to compile, because two stores to the same address in a row are an error. :: It is legal C. The compiler only treats the first store as pointless.

> For ordinary memory the first store is dead: nobody can see 'A' before 'B' replaces it. A printer sees every store as a separate character, so the register must be `volatile`, and then both stores are kept.
```

## Step 4: Delay loops that disappear

A common way to wait on a board is a loop that does nothing:

```c
for (int i = 0; i < 1000000; i++) ;     // wait a while
```

The compiler sees that the loop has no effect on anything the rest of the program can see, so it may delete the whole loop. The delay is then zero. This is the Lecture 16 slide 42 comment: "this time delay loop is unreliable because compilers will often optimize it away!"

The fix, used by the Lab 9 template's `delay()`, is to read a volatile location in the loop body:

```c
void delay(int N) {
  for (int i = 0; i < N; i++)
    *pVGA;                 // a volatile read must really happen, N times
}
```

A volatile read is something the compiler is not allowed to skip, so the loop has to run N times. A line that is only `*pVGA;` looks like it does nothing, but for a volatile target it is a real load.

On the page, `delay` will also add up what it reads, so the check can see that the reads happened.

```code
title: A delay that reads a volatile
lang: c
hint: Press Check. The starter's `pVGA` is not volatile and the loop reads nothing.
hint: Add `volatile` in front of `pixel_t` in the declaration. In the loop, add `*pVGA` to a running sum.
hint: `volatile pixel_t *pVGA = fake_vga;` and in the loop `sum = sum + *pVGA;`, then `return sum;`
Make `pVGA` point at a volatile pixel, and write `delay(N)`: it reads `*pVGA` N times and returns the sum of what it read.

~~~starter
typedef uint16_t pixel_t;
pixel_t fake_vga[128 * 256];               /* stands in for the pixel buffer at 0x08000000 */
pixel_t *pVGA = fake_vga;

int delay(int N) {
  int sum = 0;
  for (int i = 0; i < N; i++) {
  }
  return sum;
}
~~~
~~~check
CHECK_TRUE("pVGA points at a volatile pixel", _Generic(&*pVGA, volatile pixel_t *: 1, default: 0), "declare it volatile pixel_t *");
fake_vga[0] = 3;
CHECK("delay(4) reads 3 four times", 12, delay(4));
CHECK("delay(1) reads once", 3, delay(1));
CHECK("delay(0) reads nothing", 0, delay(0));
fake_vga[0] = 10;
CHECK("delay(5) with pixel 10", 50, delay(5));
~~~
~~~solution
typedef uint16_t pixel_t;
pixel_t fake_vga[128 * 256];               /* stands in for the pixel buffer at 0x08000000 */
volatile pixel_t *pVGA = fake_vga;

int delay(int N) {
  int sum = 0;
  for (int i = 0; i < N; i++) {
    sum = sum + *pVGA;
  }
  return sum;
}
~~~
```

```quiz
A student says: "volatile means the memory forgets its contents when the power goes off, so it's only for RAM." Is that what the keyword means?

- [ ] Yes. "Volatile" is the same word as in "volatile memory", and it marks RAM only. :: The word is reused, but the meaning is different. A register or a variable can be volatile with no connection to power loss.
- [ ] Yes, and the compiler also saves the value to disk just before the power goes off. :: The C compiler does nothing with power. It does not save anything anywhere.
- [ ] No. It means the variable is kept in a faster register inside the CPU, not memory. :: The opposite. A volatile access goes all the way to memory or to the device every time.
- [x] No. It means the value can change without your code, so every access must happen.

> "Volatile memory" is about losing data at power-off. C's `volatile` is about not trusting a remembered copy. In Lecture 16 (Nov 3) a student asked this, and the instructor said the same: "Volatile memory is about the state of power and whether it remembers", while C's `volatile` "means it changes at any time during runtime."
```

## Step 5: Put it together: wait, then show

Combine the lesson. Poll until switch `n` is up, then copy *all* the current switches to the LEDs, and return how many polls found switch `n` still down. `SW` and `LEDR` are declared volatile for you. Read `*SW` fresh at the end: the other switches may have changed while you waited.

```code
title: Wait for a switch, then show all switches
lang: c
hint: Press Check. The starter copies the switches at once and never waits for switch n.
hint: The test for switch n is `(*SW >> n) & 1u`, or `*SW & (1u << n)`. Call `wait_a_moment()` once for each poll that finds it down.
hint: `while (((*SW >> n) & 1u) == 0) { polls++; wait_a_moment(); }` then `*LEDR = *SW;` and `return polls;`
Write `wait_then_show(n)`.

~~~starter
uint32_t fake_io[0x60];                              /* stands in for the device registers */
volatile uint32_t *const LEDR = &fake_io[0x00];      /* 0xFF200000 on the board */
volatile uint32_t *const SW   = &fake_io[0x10];      /* 0xFF200040 on the board */
int ticks_left;                      /* the check sets this: polls until switch flip_n is flipped */
int flip_n;
void wait_a_moment(void) {           /* stand-in for time passing */
  if (ticks_left > 0 && --ticks_left == 0) {
    fake_io[0x10] |= 1u << flip_n;   /* the person flips switch flip_n */
  }
}

int wait_then_show(int n) {
  *LEDR = *SW;
  return 0;
}
~~~
~~~check
fake_io[0x10] = 0x003; ticks_left = 2; flip_n = 4;
CHECK("wait for SW4 (flips after 2 polls): polls", 2, wait_then_show(4));
CHECK("LEDR shows all switches, 0x013", 0x013, fake_io[0x00]);
fake_io[0x10] = 0x201; ticks_left = 0; flip_n = 0; fake_io[0x00] = 0;
CHECK("SW0 already up: polls", 0, wait_then_show(0));
CHECK("LEDR shows 0x201", 0x201, fake_io[0x00]);
fake_io[0x10] = 0x0F; ticks_left = 5; flip_n = 7; fake_io[0x00] = 0;
CHECK("wait for SW7 with SW3-SW0 up (flips after 5 polls): polls", 5, wait_then_show(7));
CHECK("LEDR shows 0x8F", 0x8F, fake_io[0x00]);
~~~
~~~solution
uint32_t fake_io[0x60];                              /* stands in for the device registers */
volatile uint32_t *const LEDR = &fake_io[0x00];      /* 0xFF200000 on the board */
volatile uint32_t *const SW   = &fake_io[0x10];      /* 0xFF200040 on the board */
int ticks_left;                      /* the check sets this: polls until switch flip_n is flipped */
int flip_n;
void wait_a_moment(void) {           /* stand-in for time passing */
  if (ticks_left > 0 && --ticks_left == 0) {
    fake_io[0x10] |= 1u << flip_n;   /* the person flips switch flip_n */
  }
}

int wait_then_show(int n) {
  int polls = 0;
  while (((*SW >> n) & 1u) == 0) {
    polls++;
    wait_a_moment();
  }
  *LEDR = *SW;
  return polls;
}
~~~
```

## Recap

- A compiler may keep a value in a register and skip later reads, and may drop a store that is overwritten before any read. That is fine for ordinary variables.
- A device register can change by itself (switches) and sees every store (a printer). Declare it `volatile` so every access really happens.
- For a device pointer the word goes in front of the type: `volatile uint32_t *p`. After the star, `uint32_t *volatile p`, it protects the pointer and not the register.
- A delay loop that reads a volatile location cannot be deleted. The Lab 9 `delay()` works that way.
- `volatile` means "the value can change without my code". It does not mean memory that loses data at power-off.
