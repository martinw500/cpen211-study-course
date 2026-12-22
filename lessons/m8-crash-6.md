# Crash 6: C, devices and interrupts from zero

```video
2ybLD6_2gKM | you will never ask about pointers again after watching this video · Low Level · 8 min
bY6NQb10AaI | Memory Mapped IO vs Port Mapped IO (Animation) · BitLemon · 6 min
6tIWFEzzx9I | How to use the volatile keyword in C? · Jacob Sorber · 7 min
G7bqvpAw7HE | How Interrupts Work in Modern Computers · BitLemon · 10 min
```

This lesson covers Module 6 from zero: the C language (types, bits, pointers, arrays), how C turns into RISC-V, talking to the devices on the board through memory addresses, timers, and interrupts.

## Step 1: C basics

**What C is for.** Writing every program in assembly is slow. C lets you write `x = a + b;`, and the compiler turns each line into a few RISC-V instructions for you. If you know Java, the `if`, `while`, `for` and function syntax is the same.

```c
#include <stdio.h>
#include <stdint.h>

int square(int x) { return x * x; }     // a function

int main(void) {                        // the program starts here
    int n = 5;
    printf("%d squared is %d\n", n, square(n));   // %d = print an int
    return 0;                           // 0 = success
}
```

Reading it piece by piece:

| Piece | What it means |
|---|---|
| `#include <stdio.h>` | bring in a library's names (like Java's `import`). `stdio.h` has `printf`, and `stdint.h` has the sized types below |
| `int square(int x) { return x * x; }` | a function: it takes an `int` called `x` and gives back an `int` |
| `int main(void)` | where the program starts. `void` here means "takes nothing" |
| `int n = 5;` | a variable `n` that holds a whole number. Every statement ends with `;` |
| `printf("%d squared is %d\n", n, square(n));` | print text. Each `%d` is replaced by the next number after the text, and `\n` is a newline. This prints `5 squared is 25` |
| `return 0;` | end `main`. 0 tells the system "it worked" |
| `//` | a comment, as in SystemVerilog |

**Types.** A variable's type says how many bytes it uses: `char` is 1 byte, `short` 2, `int` 4. The header `<stdint.h>` gives names that say the size exactly: `uint8_t` is 8 bits unsigned, `int32_t` is 32 bits signed, and so on.

- An unsigned number wraps around past its biggest value. A `uint8_t` holds 0 to 255, so 255 + 1 gives 0.
- Casting to a smaller type keeps only the low bits. `(uint8_t)300` is 300 − 256 = 44.
- C has no `boolean`: 0 means false, and anything else means true. Watch out: `if (x = 1)` *sets* x to 1 and is always true. To compare, write `==`.

**Bit operations.** Devices use single bits as on/off switches, so you'll often need to read or change one bit. Example: x = `0b0101`. Then `x | 0b0010` sets bit 1, giving `0b0111`, and `x & ~0b0100` clears bit 2, giving `0b0001`.

```c
x & y     // bitwise AND          x && y   // logical: are both nonzero? gives 0 or 1
x | y     // bitwise OR           x || y
x ^ y     // bitwise XOR          !x       // logical NOT
~x        // flip every bit
x << n    // shift left           x >> n   // shift right

(x >> n) & 1        // read bit n
x | (1u << n)       // set bit n
x & ~(1u << n)      // clear bit n
x ^ (1u << n)       // flip bit n
```

Note the difference: `&` works on every bit, while `&&` asks "are both nonzero?" and gives 0 or 1.

**Your turn.** `get_bit` is done. Write the other three, each one line, using the patterns above. `1u << n` is a 1 moved to bit n (the `u` makes it unsigned).

```code
title: Set, clear and flip one bit
lang: c
hint: Press Check. Three functions still return `x` unchanged.
hint: Set: OR with the mask. Clear: AND with the flipped mask. Flip: XOR with the mask.
hint: `return x | (1u << n);`, `return x & ~(1u << n);`, `return x ^ (1u << n);`
Each function returns `x` with bit `n` changed, and every other bit kept. Example: x = 0b0101 (5): set_bit(x, 1) = 0b0111 (7), clear_bit(x, 2) = 0b0001 (1), flip_bit(x, 0) = 0b0100 (4).

~~~starter
#include <stdint.h>
uint32_t get_bit(uint32_t x, int n)   { return (x >> n) & 1u; }   /* done */
uint32_t set_bit(uint32_t x, int n)   { return x; }
uint32_t clear_bit(uint32_t x, int n) { return x; }
uint32_t flip_bit(uint32_t x, int n)  { return x; }
~~~
~~~check
CHECK("get_bit(5, 2)", 1, get_bit(5, 2));
CHECK("set_bit(5, 1)", 7, set_bit(5, 1));
CHECK("set_bit(5, 0): already set, stays 5", 5, set_bit(5, 0));
CHECK("clear_bit(5, 2)", 1, clear_bit(5, 2));
CHECK("clear_bit(5, 1): already clear, stays 5", 5, clear_bit(5, 1));
CHECK("flip_bit(5, 0)", 4, flip_bit(5, 0));
CHECK("flip_bit(5, 3)", 13, flip_bit(5, 3));
CHECK("set_bit(0, 31)", 0x80000000u, set_bit(0, 31));
~~~
~~~solution
#include <stdint.h>
uint32_t get_bit(uint32_t x, int n)   { return (x >> n) & 1u; }
uint32_t set_bit(uint32_t x, int n)   { return x | (1u << n); }
uint32_t clear_bit(uint32_t x, int n) { return x & ~(1u << n); }
uint32_t flip_bit(uint32_t x, int n)  { return x ^ (1u << n); }
~~~
```

**Arguments are copies.** When you pass a variable to a function, the function gets a copy. Changing the copy doesn't change the caller's variable.

```quiz
`uint8_t a = 200, b = 100; uint8_t c = a + b;` What is `c`?

- [ ] 300, because C adds the two numbers correctly and stores the true sum in the variable. :: A `uint8_t` holds only 8 bits (0–255). 300 doesn't fit, so only the low 8 bits are stored.
- [x] 44, because 300 doesn't fit in 8 bits, so only the low 8 bits are kept: 300 − 256 = 44.
- [ ] 255, because an unsigned value that is too big is clamped to the largest number it can hold. :: C doesn't saturate. Unsigned arithmetic wraps around, keeping the low bits.
- [ ] −212, because the sum overflows and the top bit turns it into a negative number instead. :: `uint8_t` is unsigned: it can't be negative. The extra bit is simply dropped.

> 200 + 100 = 300 = 1 0010 1100 in binary. Keep the low 8 bits: 0010 1100 = 44.
```

## Step 2: Pointers and arrays

**What a pointer is for.** Every variable lives at an **address** in memory, like a house number. A **pointer** is a variable that holds an address. It lets a function reach the caller's variable, and lets your code reach a device at a fixed address (Step 4).

Example: n lives at 0x1000 and holds 7. The pointer p lives at 0x1004 and holds 0x1000, the address of n:

```figure
map
p points at n
* 0x1000 | 7 | n
0x1004 | 0x1000 | p, holds n's address
```

```c
int n = 7;        // n lives at some address, say 0x1000, and holds 7
int *p = &n;      // &n = "address of n". p holds 0x1000. int * = "pointer to int"
*p = 9;           // *p = "the thing at the address in p". This sets n to 9
```

- `&x` means "the address of x". `*p` means "the thing at the address in p".
- To let a function change your variable, pass its address:

```c
void bump(int *p) { *p = *p + 1; }
bump(&n);          // n goes up by 1
```

- So `swap(int a, int b)` can't swap the caller's variables: it swaps copies. `swap(int *a, int *b)` can.

**Your turn: the classic swap.** Write it from an empty editor. Inside, `*a` is the caller's first variable and `*b` the second. You need one plain `int` to hold a value while you move things.

```code
title: From scratch: swap through pointers
lang: c
hint: The first line: `void swap(int *a, int *b) {`
hint: Save one value first: `int t = *a;`. Then `*a = *b;` and `*b = t;`.
hint: `void swap(int *a, int *b) { int t = *a; *a = *b; *b = t; }`
Write `void swap(int *a, int *b)`: after `swap(&x, &y)`, x and y have traded values.

~~~starter
/* Write swap here, from scratch. */
~~~
~~~check
int x = 3, y = 8;
swap(&x, &y);
CHECK("x after the swap", 8, x);
CHECK("y after the swap", 3, y);
int p = -1, q = 42;
swap(&p, &q);
CHECK("p after the swap", 42, p);
CHECK("q after the swap", -1, q);
~~~
~~~solution
void swap(int *a, int *b) {
  int t = *a;
  *a = *b;
  *b = t;
}
~~~
```

**Arrays.** `int a[5];` is five `int`s side by side in memory. Each `int` is 4 bytes, so if `a[0]` is at 0x2000, then `a[i]` is at 0x2000 + 4 × i:

```figure
map
int a[5] starting at 0x2000
0x2000 | a[0] |
0x2004 | a[1] |
0x2008 | a[2] |
0x200C | a[3] |
0x2010 | a[4] |
! 0x2014 | something else | a[5] would read this
```

- C does **not** check the index. `a[5]` quietly reads whatever comes after the array.
- An array's name is the address of its first element, so passing an array to a function passes a pointer. Pass the length too.
- **Pointer arithmetic counts elements, not bytes.** If `int *p` holds 0x2000, then `p + 1` is 0x2004. For a `char *`, `p + 1` would be 0x2001. `a[i]` means `*(a + i)`.
- A **string** is a `char` array that ends with a 0 byte. `"CAT"` takes 4 bytes: 'C', 'A', 'T', 0.
- A **struct** groups several fields together: `typedef struct { int x, y; } point_t;`. Through a pointer, `p->x` means `(*p).x`.

```quiz
After this code, what are `a` and `b`?

~~~c
int a = 1, b = 2;
int *p = &a;
int *q = p;
*q = 5;
p = &b;
*p = *p + a;
~~~

- [ ] a = 1 and b = 2: `q` is a copy of `p`, so writing through `q` changes only the copy. :: Copying a pointer copies the *address*. Both point to `a`, so `*q = 5` writes into `a` itself.
- [ ] a = 5 and b = 3: the last line adds the *original* a (1) to b, since `p` no longer points at a. :: `a` is 5 by then (set through `q`), and `*p + a` reads a's value now: b = 2 + 5 = 7.
- [x] a = 5 and b = 7: `*q = 5` writes into `a`; then `p` points at `b`, and b = 2 + 5 = 7.
- [ ] a = 7 and b = 2: `p` still points at `a` when the last line runs, so `a` gets 5 + 2. :: `p = &b` moved `p` to `b` before the last line. Only `b` changes there.

> `p` and `q` both hold a's address, so `*q = 5` sets a = 5. Then `p = &b` points p at b, and `*p = *p + a` sets b = 2 + 5 = 7.
```

**Your turn: walk a string.** A string ends at the 0 byte, so a loop can walk along it until it finds that 0. `s[i]` is the character at position i.

```code
title: From scratch: the length of a string
lang: c
hint: Start a counter at 0: `int n = 0;`. Keep going while `s[n]` isn't 0.
hint: `while (s[n] != 0) n++;` then `return n;`.
hint: `int my_strlen(const char *s) { int n = 0; while (s[n] != 0) n++; return n; }`
Write `int my_strlen(const char *s)`: the number of characters before the 0 byte. `"CAT"` gives 3, and `""` gives 0.

~~~starter
/* Write my_strlen here, from scratch. */
~~~
~~~check
CHECK("\"CAT\"", 3, my_strlen("CAT"));
CHECK("empty string", 0, my_strlen(""));
CHECK("\"hello there\"", 11, my_strlen("hello there"));
~~~
~~~solution
int my_strlen(const char *s) {
  int n = 0;
  while (s[n] != 0) n++;
  return n;
}
~~~
```

## Step 3: How C becomes RISC-V

The compiler uses exactly the patterns from Crash 5:

- An `if` or a loop branches on the **opposite** test. `unsigned` types use `bltu`/`bgeu`, and signed types use `blt`/`bge`.
- `x = *p;` is an `lw` from the address in p's register. `*p = v;` is an `sw`.
- A function that calls others saves `ra`, and any `s` registers it uses, on the stack.
- A local variable normally lives in a register. But if you take its address (`&x`), or it's an array, it must live **in memory** (in the stack frame), because registers have no address.

```quiz
A function has three local variables: `int i` (a loop counter), `int buf[4]`, and `int x`, whose address is passed as `scanf("%d", &x)`. (`scanf` reads a number that the user types. It needs x's address so it can store the number into x.) Which ones must the compiler keep in memory (the stack frame) rather than in a register?

- [ ] All three: local variables always live on the stack, and only arguments ever go in registers. :: Plain locals like `i` usually live in registers: that's faster and they need no address.
- [ ] Only `i`: a loop counter changes every pass and so it must be stored to memory each time. :: Changing often is exactly what registers are good at. `i` stays in a register.
- [x] `buf` and `x`: an array needs consecutive addresses, and `&x` needs x to have an address at all.
- [ ] None of them: a compiler is always able to fit three small variables into its spare registers. :: Fitting isn't the problem. A register has no address, so `&x` and `buf[i]` can't point into one.

> Registers have no addresses. Anything whose address is taken (`&x`) or that is indexed (`buf[i]` means "address of buf + 4i") must live in memory.
```

**The memory map** shows where everything lives:

```figure
memmap
Addresses go from low (top) to high (bottom).
```

## Step 4: Talking to devices: memory-mapped I/O

**What it's for.** Your program needs to light LEDs and read switches. On the DE10-Lite board each device is given an **address**, as if it were memory. A circuit called the address decoder watches every load and store. A store to the LED address goes to the LED register, whose output wires drive the LEDs.

```figure
map
The board's devices and their addresses
! 0xFF200000 | LEDR | red LEDs: write a bit pattern to light them
! 0xFF200020 | HEX3–0 | seven-segment displays, 7 bits per digit
! 0xFF200040 | SW | slide switches: a read gives their positions now
! 0xFF200050 | KEY | pushbuttons: 1 = pressed
```

```figure
mmio
Flip some switches, then run the line of C.
```

In C:

```c
volatile uint32_t *const LEDR = (uint32_t *)0xFF200000;
volatile uint32_t *const SW   = (uint32_t *)0xFF200040;

*LEDR = *SW;          // copy the switches onto the LEDs
```

Reading the first line piece by piece, right to left:

| Piece | What it means |
|---|---|
| `0xFF200000` | the LEDs' address, a plain number |
| `(uint32_t *)` | a **cast**: "treat this number as the address of a 32-bit value" |
| `uint32_t *const LEDR` | `LEDR` is a pointer to a 32-bit value. `const` means the pointer itself never changes: it always points at the LEDs |
| `volatile` | every read and write really happens (explained just below) |
| `*LEDR = *SW;` | read 32 bits from the switch address, and write them to the LED address |

The same in assembly: `li t0, 0xFF200040` / `lw t1, 0(t0)` / `li t2, 0xFF200000` / `sw t1, 0(t2)`.

**Why `volatile`.** The compiler likes to read a variable once and keep it in a register. That's fine for normal memory, but a switch register changes by itself when you flip a switch. Without `volatile`, a loop waiting for a switch could test that one stale copy forever. `volatile` tells the compiler: "do every read and write exactly as written."

- A store replaces all 32 bits at once. To change one bit of a device register: read it, change the bit with a mask, and write it back.
- **Polling** means looping on a status register until the device says "ready". Some devices, like the JTAG UART that sends characters to your laptop, are slower than the CPU, so you poll before each write.

```quiz
To turn on LED 3 without changing the other LEDs, which line is right?

- [ ] `*LEDR = 1 << 3;`, because the shift puts a 1 at bit 3, which is exactly LED 3, and nothing else. :: That writes all 32 bits: LED 3 on, and every other LED off. The other LEDs do change.
- [ ] `*LEDR = *LEDR & (1 << 3);`, because AND with the mask picks out LED 3 and turns it on. :: AND with a one-bit mask *clears* every other bit and can't turn bit 3 on if it was 0.
- [x] `*LEDR = *LEDR | (1 << 3);`, because OR sets bit 3 and leaves every other bit as it was.
- [ ] `*LEDR = *LEDR ^ (1 << 3);`, because XOR is the bitwise way to set one bit in a register. :: XOR *flips* bit 3: if LED 3 was already on, this turns it off.

> Read-modify-write: read the register, OR in the bit you want set, write it back. AND with `~mask` clears a bit; XOR flips it.
```

**Your turn: read, modify, write.** On a laptop there are no LEDs, so an array stands in for the device registers, exactly like the address would on the board.

```code
title: Turn on one LED without touching the others
lang: c
hint: Press Check. The function does nothing, so LED n never turns on.
hint: Read the register, OR in bit n, and write the result back.
hint: `*LEDR = *LEDR | (1u << n);` (or `*LEDR |= 1u << n;`).
Write the body of `led_on(n)`: turn on LED number `n`, and leave every other LED as it was.

~~~starter
#include <stdint.h>
uint32_t fake_io[0x60];                             /* stands in for the device registers */
volatile uint32_t *const LEDR = &fake_io[0];        /* 0xFF200000 on the board */

void led_on(int n) {
  /* your line here */
}
~~~
~~~check
fake_io[0] = 0x9;               /* LEDs 0 and 3 are on */
led_on(1);
CHECK("LED 1 on, 0 and 3 still on", 0xB, fake_io[0]);
led_on(3);
CHECK("LED 3 was already on: no change", 0xB, fake_io[0]);
led_on(9);
CHECK("LED 9 on too", 0x20B, fake_io[0]);
~~~
~~~solution
#include <stdint.h>
uint32_t fake_io[0x60];
volatile uint32_t *const LEDR = &fake_io[0];

void led_on(int n) {
  *LEDR = *LEDR | (1u << n);
}
~~~
```

## Step 5: Timers

**What a timer is for.** A game should move every 100 ms of real time, whatever the CPU is doing.

- A **delay loop** (counting to a big number) wastes time, but how long it takes depends on the CPU speed and the compiler. It isn't real time.
- **`mtime`** is a 64-bit hardware counter at 0xFF202100. It adds 1 every 10 ns (100 MHz), starting at power-on, so 100,000 ticks is 1 ms.

**Deadlines.** Don't "do the work, then wait 10 ms": each step would take the work time plus 10 ms, and the work time varies. Instead, set a **deadline** and wait for it:

```c
uint64_t next = time_now() + PERIOD;
while (1) {
    while (time_now() < next) { }   // wait for the deadline
    next += PERIOD;                 // the next deadline: add to the OLD deadline, never to "now"
    do_one_step();
}
```

Example with a 10 ms period, where the work takes 3, then 5, then 2 ms:

| Step | "Work, then wait 10" ends at | Deadline ends at |
|---|---|---|
| 1 | 13 ms | 10 ms |
| 2 | 28 ms | 20 ms |
| 3 | 40 ms | 30 ms |

The deadline version stays on the beat because each deadline is the old deadline plus 10, not "now" plus 10.

```quiz
A game uses "do the work, then wait 20 ms". Each step's work takes 5 ms. The first step starts at time 0. At what time, in ms, does the 4th step end? Type a number.

= 100
hint: Each step takes the work plus the wait.
hint: 4 steps × (5 + 20) ms.

> Each step lasts 5 + 20 = 25 ms, so the 4th ends at 100 ms. With deadlines every 20 ms it would end at 80 ms, on the beat, no matter how long the work took (as long as it's under 20 ms).
```

An **interval timer** is a different kind: it counts down from a start value and sets a TO ("timeout") flag when it reaches 0. Software must clear the flag.

## Step 6: Exceptions and interrupts

**What an interrupt is for.** Polling wastes the CPU's time on checking. An **interrupt** lets a device tap the CPU on the shoulder: the CPU stops the program, runs a short function called the **handler**, then goes back to the program as if nothing happened. For example, in a snake game the snake moves on every timer tick by itself, and key presses get handled the moment they happen.

An **exception** is the general name: either an interrupt from a device, or a **trap** caused by the instruction itself (`ecall`, a bad address, an illegal instruction).

**What the hardware does on an exception.** It uses **CSRs** (control and status registers): special registers you read with `csrr` and write with `csrw`.

1. It saves the current PC in **`mepc`**, so it knows where to come back to.
2. It writes the reason into **`mcause`**. If the top bit is 1 it was an interrupt (7 = timer, 18 = keys). If 0, it was a trap.
3. It jumps to the handler, whose address is stored in **`mtvec`**.

The handler ends with **`mret`**, which jumps back to the address in `mepc`.

**Your turn: read `mcause`.** Its top bit (bit 31) says interrupt (1) or trap (0). The other 31 bits are the code: 7 for the timer, 18 for the keys.

```code
title: From scratch: decode mcause
lang: c
hint: The top bit: `(m >> 31) & 1`. The code: everything except the top bit, so AND with `0x7FFFFFFF`.
hint: `int is_interrupt(uint32_t m) { return (m >> 31) & 1; }`
hint: `int cause_code(uint32_t m) { return m & 0x7FFFFFFF; }` (and `#include <stdint.h>` at the top).
Write two functions. `int is_interrupt(uint32_t m)` returns 1 if `m` is an interrupt, 0 if it's a trap. `int cause_code(uint32_t m)` returns the code. Example: the timer gives m = 0x80000007, which is an interrupt with code 7.

~~~starter
#include <stdint.h>
/* Write is_interrupt and cause_code here, from scratch. */
~~~
~~~check
CHECK("timer 0x80000007: interrupt", 1, is_interrupt(0x80000007u));
CHECK("timer 0x80000007: code 7", 7, cause_code(0x80000007u));
CHECK("keys 0x80000012: interrupt", 1, is_interrupt(0x80000012u));
CHECK("keys 0x80000012: code 18", 18, cause_code(0x80000012u));
CHECK("ecall 0x0000000B: a trap", 0, is_interrupt(0x0000000Bu));
CHECK("ecall 0x0000000B: code 11", 11, cause_code(0x0000000Bu));
~~~
~~~solution
#include <stdint.h>
int is_interrupt(uint32_t m) { return (m >> 31) & 1; }
int cause_code(uint32_t m)   { return m & 0x7FFFFFFF; }
~~~
```

**Turning interrupts on.** Three conditions must all be true, like three switches in a row. Click them:

```figure
circuit
An interrupt happens only when all three are 1
in asking=1 mie7=1 mstatusMIE
interrupt = AND asking mie7 mstatusMIE
label asking "device asking (mip)"
label mie7 "timer enabled (mie bit 7)"
label mstatusMIE "master switch (mstatus bit 3)"
out interrupt
```

- **`mip`** shows which devices are asking.
- **`mie`** enables each device on its own: bit 7 is the timer, bit 18 the keys.
- **`mstatus` bit 3 (MIE)** is the master switch for all of them.

Safe order: master switch off, set `mtvec`, enable the device bits, master switch on last.

**The handler's rules:**

- It can interrupt the program between any two instructions, so it must save and restore **every register it touches**.
- It must **remove the cause**, or the same interrupt fires again straight away. For the timer, move `mtimecmp` (the deadline register) forward by one period. For the keys, write 1 to the key's **edgecapture** bit to clear it.
- After a trap (like `ecall`), add 4 to `mepc` before `mret`, or the same instruction runs again and traps forever. After an interrupt, return to `mepc` unchanged: that instruction hasn't run yet.

**Sharing data between the handler and main:**

- Shared variables must be `volatile`, or main may test a stale copy forever.
- `count++` is three instructions: `lw`, `addi`, `sw`. If the interrupt lands in the middle, an update is lost. This is called a **race**. Trace with count = 5, where the handler also does `count++`:

| What runs | count in memory | main's register |
|---|---|---|
| main: `lw` | 5 | 5 |
| handler: count++ | 6 | 5 |
| main: `addi` | 6 | 6 |
| main: `sw` | 6 | 6 |

Two increments happened, but count is 6, not 7. The fix: turn interrupts off around that line, or let only one side write.

```quiz
A timer interrupt handler forgets to move `mtimecmp` forward. What happens after the first timer interrupt?

- [ ] Nothing bad: the handler runs once, returns, and the next interrupt comes one period later as planned. :: The next deadline was never set. The timer still sees mtime ≥ mtimecmp, so the interrupt is still pending.
- [ ] The timer stops for good, because each interrupt automatically disables itself until it is re-enabled. :: Nothing disables it. The pending condition (mtime ≥ mtimecmp) stays true.
- [x] The interrupt is still pending, so right after `mret` it fires again, and again: main never gets to run.
- [ ] The CPU crashes, because returning with `mret` while an interrupt is pending is an illegal instruction. :: `mret` is legal. The CPU just takes the still-pending interrupt again, over and over.

> The timer interrupt is pending as long as mtime ≥ mtimecmp. The handler must remove the cause (add PERIOD to mtimecmp); otherwise the program is stuck in the handler.
```

## Step 7: Test yourself with textbook questions

The textbook has little on devices and interrupts, so those questions are based on your lectures or labelled "Extra practice". Try each one before you open a hint. If you get most of them, move on to the next Crash lesson.

```quiz
Based on DDCA Appendix C (Mistake eC.3, "Indexing past last element of array"). `array` is declared as `int array[10]`.

~~~c
for (int i = 1; i <= 10; i++) {
  array[i] = 0;
}
~~~

What does this loop do?

- [x] It clears `array[1]` to `array[9]`, misses `array[0]`, and writes past the end.
- [ ] It clears all 10 elements, because it runs exactly 10 times. :: It runs 10 times, but for `i` = 1 to 10. Element 0 is never written.
- [ ] It clears `array[1]` to `array[9]`, and C quietly skips the `i` = 10 step. :: C never skips a step. `array[10]` is written like any other.
- [ ] It does not compile, because the compiler sees that `array[10]` does not exist. :: The compiler does not check index values. The loop compiles.

> C arrays start at index 0, so the 10 elements are `array[0]` to `array[9]`. This loop leaves `array[0]` alone and writes a 0 into the 4 bytes just after the array, possibly another variable. The usual loop is `for (int i = 0; i < 10; i++)`.
```

From DDCA Exercise 6.43(a): "Consider a function that sorts a 10-element array called scores from lowest to highest. After the function completes, scores[0] holds the smallest value and scores[9] holds the highest value. (a) Write a high-level sort function that performs the function above. sort receives a single argument, the address of the scores array. Clearly comment your code."

```code
title: From DDCA Exercise 6.43(a): sort
lang: c
hint: Press Check. The starter makes one pass, which moves only the largest value to the end.
hint: One pass of "swap neighbours that are out of order" puts the largest at the end. Repeat the pass until everything is in order: 9 passes are always enough for 10 elements.
hint: Wrap the starter's loop in `for (int pass = 0; pass < 9; pass++) { ... }`.
Any correct sorting method is fine. The function gets only the address, so it changes the caller's array in place. Write `void sort(int scores[])` for exactly 10 elements, lowest first.

~~~starter
void sort(int scores[]) {
  for (int i = 0; i < 9; i++) {
    if (scores[i] > scores[i + 1]) {
      int t = scores[i];
      scores[i] = scores[i + 1];
      scores[i + 1] = t;
    }
  }
}
~~~
~~~check
int a[10] = {88, 12, 95, 47, 60, 3, 71, 29, 100, 54};
sort(a);
int ok = 1;
for (int i = 0; i < 9; i++) { if (a[i] > a[i + 1]) ok = 0; }
CHECK_TRUE("{88, 12, 95, 47, 60, 3, 71, 29, 100, 54} is sorted", ok, "some neighbours are still out of order");
CHECK("smallest first: scores[0]", 3, a[0]);
CHECK("largest last: scores[9]", 100, a[9]);
CHECK("scores[4]", 54, a[4]);
int b[10] = {9, 8, 7, 6, 5, 4, 3, 2, 1, 0};
sort(b);
CHECK("reversed input: scores[0]", 0, b[0]);
CHECK("reversed input: scores[1]", 1, b[1]);
int c[10] = {5, -2, 5, 0, -2, 7, 7, 1, 0, 5};
sort(c);
CHECK("with repeats and negatives: scores[0]", -2, c[0]);
CHECK("with repeats and negatives: scores[1]", -2, c[1]);
CHECK("with repeats and negatives: scores[6]", 5, c[6]);
CHECK("with repeats and negatives: scores[9]", 7, c[9]);
~~~
~~~solution
// Bubble sort: each pass swaps neighbours that are out of order, which carries
// the largest remaining value to the end. 9 passes sort 10 elements.
void sort(int scores[]) {
  for (int pass = 0; pass < 9; pass++) {
    for (int i = 0; i < 9; i++) {
      if (scores[i] > scores[i + 1]) {    // out of order: swap them
        int t = scores[i];
        scores[i] = scores[i + 1];
        scores[i + 1] = t;
      }
    }
  }
}
~~~
```

From DDCA Exercise 6.39(a): "Consider a function that takes a 10-entry array of 32-bit integers stored in little-endian format and converts it to big-endian format. (a) Write this function in high-level code."

```code
title: From DDCA Exercise 6.39(a): reverse the bytes
lang: c
hint: Press Check. The starter swaps only the outer two bytes and loses the middle two.
hint: Byte 0 (bits 7-0) goes to bits 31-24, byte 1 to bits 23-16, byte 2 to bits 15-8, byte 3 to bits 7-0.
hint: `((x & 0xFF) << 24) | (((x >> 8) & 0xFF) << 16) | (((x >> 16) & 0xFF) << 8) | (x >> 24)`
Converting one to the other means reversing the 4 bytes of each word: 0x12345678 becomes 0x78563412. Pull each byte out with a shift and a mask, then put it in its new place. Write `void to_big_endian(uint32_t a[])`: reverse the byte order of each of the 10 words, in place.

~~~starter
void to_big_endian(uint32_t a[]) {
  for (int i = 0; i < 10; i++) {
    uint32_t x = a[i];
    a[i] = (x << 24) | (x >> 24);
  }
}
~~~
~~~check
uint32_t w[10] = {0x12345678u, 0x000000FFu, 0xAABBCCDDu, 0, 0xFFFFFFFFu, 0x01000000u, 0x00FF00FFu, 0x11223344u, 0x80000001u, 0xDEADBEEFu};
to_big_endian(w);
CHECK("0x12345678 -> 0x78563412", 0x78563412u, w[0]);
CHECK("0x000000FF -> 0xFF000000", 0xFF000000u, w[1]);
CHECK("0xAABBCCDD -> 0xDDCCBBAA", 0xDDCCBBAAu, w[2]);
CHECK("0 -> 0", 0, w[3]);
CHECK("0xFFFFFFFF -> 0xFFFFFFFF", 0xFFFFFFFFu, w[4]);
CHECK("0x01000000 -> 0x00000001", 0x00000001u, w[5]);
CHECK("0x00FF00FF -> 0xFF00FF00", 0xFF00FF00u, w[6]);
CHECK("0x11223344 -> 0x44332211", 0x44332211u, w[7]);
CHECK("0x80000001 -> 0x01000080", 0x01000080u, w[8]);
CHECK("0xDEADBEEF -> 0xEFBEADDE (the last entry)", 0xEFBEADDEu, w[9]);
~~~
~~~solution
// Reverses the 4 bytes of each of the 10 words.
void to_big_endian(uint32_t a[]) {
  for (int i = 0; i < 10; i++) {
    uint32_t x = a[i];
    a[i] = ((x & 0xFF) << 24)            // byte 0 -> byte 3
         | (((x >> 8) & 0xFF) << 16)     // byte 1 -> byte 2
         | (((x >> 16) & 0xFF) << 8)     // byte 2 -> byte 1
         | (x >> 24);                    // byte 3 -> byte 0
  }
}
~~~
```

```quiz
Based on Lecture 16 (Nov 3), slides 6-8: the variables are `unsigned int x, y;` in `t0` and `t1`. Which branch skips the body of `if (x >= y) { c++; }`?

- [ ] `blt t0, t1, skip` :: `blt` compares as signed numbers. An unsigned 0x80000000 is huge but `blt` would read it as negative.
- [ ] `bgeu t0, t1, skip` :: That is the C test itself. It skips the body exactly when the body should run.
- [ ] `bgtu t0, t1, skip` :: That skips only when x > y. For x < y the body would run, though `x >= y` is false.
- [x] `bltu t0, t1, skip`

> The opposite of "x >= y" is "x < y", and unsigned variables need the unsigned branch: `bltu`.
```

```code
title: Based on Lecture 14: copy the switches to the LEDs, inverted
lang: riscv
hint: Press Check. The starter copies the switches without flipping them.
hint: `not` flips every bit of a register. Do it between the load and the store.
hint: `lw t2, 0(t0)`, `not t2, t2`, `sw t2, 0(t1)`.
In Lecture 14, a loop copied SW to LEDR forever. Here the LEDs show the switches flipped, and it runs once. Two words in `.data` stand in for the real device registers. Write `copy_inverted`: read the switch register, invert all its bits, and store the result in the LED register.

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

```quiz
Extra practice: a program waits for KEY0 with `while (*KEY != 1) { }`, where `*KEY` has bit 0 for KEY0 and bit 1 for KEY1. A person holds both keys. Does the loop end?

- [ ] Yes: KEY0 is pressed and so bit 0 of the register is 1, which ends it. :: Bit 0 is 1, but the test compares the *whole* register, which is 0b11 = 3, with 1.
- [ ] No: pressed keys read 0, so the register `*KEY` is 0 and the test is true. :: The port inverts the pins, so pressed reads as 1 in software. Both keys down is 0b11.
- [x] No: the register reads 3, not 1, so the loop keeps going.
- [ ] Yes: `!= 1` is false for any number that is not zero, such as 3. :: `!= 1` is false only when the value is exactly 1. 3 is not 1, so the test is true.

> `*KEY != 1` tests the whole register, so it is wrong whenever KEY1 is also down. To test KEY0 alone, mask: `(*KEY & 1u) == 0` keeps waiting while KEY0 is up.
```

```code
title: Extra practice: find the missing volatile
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

```quiz
Extra practice: a game uses deadlines every 10 ms: 10, 20, 30, and so on, with `next += 10`. Step 0 starts at time 0, step 1 at 10. Step 1's work takes 12 ms, so it finishes at 22. Step 2's work takes 3 ms. At what time does step 3 start?

- [ ] 35, because step 2 starts at 22, works 3 ms and then waits 10 ms. :: That is "work, then delay". With deadlines there is no fresh 10 ms: after its work, step 2 waits only until the next deadline, 30.
- [x] 30, because step 2 ran late but the deadlines did not move.
- [ ] 22, because the late step shifts every step that comes after it. :: Step 2 starts at 22. Step 3 waits for its own deadline, 30.
- [ ] 40, because a late step makes the loop skip one deadline. :: No deadline is skipped. The deadline for step 3 is 30, whenever step 2 started.

> Step 2's deadline was 20, but step 1's work ran to 22, so step 2 started 2 ms late. Its 3 ms of work ended at 25, and the loop waited for the next deadline, 30. Step 3 starts there.
```

```quiz
Based on Lecture 18 (the race between main and an ISR, an **interrupt service routine**: the handler from Step 6). A shared `volatile int lives` starts at 3. Main gives a bonus life with `lives = lives + 1;`. The ISR sets `lives = 0` when the snake dies.

Main reads `lives` (3). The interrupt is taken. The ISR sets `lives = 0`. Main adds 1 and writes. What is `lives` now? Type a number.

= 4
hint: Main's register still holds what it read before the interrupt.
hint: 3 + 1 is written over the ISR's 0.

> Main's register holds 3 from before the interrupt. It writes 3 + 1 = 4 over the ISR's 0, so the death is lost and the game goes on.
```

```quiz
Based on Lecture 18: the same code, but this time the interrupt is taken just *before* main reads `lives`. What is `lives` after main's write? Type a number.

= 1
hint: Now the ISR's 0 is in memory when main reads.
hint: Main reads 0 and writes 0 + 1.

> The ISR sets 0 first, main reads 0 and writes 1. The death is still undone, but differently. That is the mark of a race: the answer depends on exactly when the interrupt lands. Turning interrupts off around the read and the write leaves only the safe orders.
```

```quiz
Extra practice: a timer ISR schedules the next interrupt with `mtimecmp = PERIOD;` (no `+`), with PERIOD = 10,000,000 ticks (100 ms). The first interrupt comes at 100 ms. What happens next?

- [ ] An interrupt every 100 ms as intended, because PERIOD is the time between two interrupts. :: `mtimecmp` holds a point in time, not a gap. 10,000,000 is the time of the first deadline only.
- [x] `mtimecmp` stays at 10,000,000, below `mtime`, so the ISR runs back to back forever.
- [ ] No more interrupts, because `mtimecmp` is now in the past and the timer gives up on past deadlines. :: The comparator does not give up. "Reaches or exceeds" stays true for every later mtime.
- [ ] One more interrupt at 200 ms, and then none, since the timer counts PERIOD from its last firing. :: The timer counts from power-on, and only the comparison with `mtimecmp` matters.

> After the first interrupt, mtime is a little above 10,000,000, and the ISR writes `mtimecmp` = 10,000,000 again. So mtime ≥ mtimecmp is still true, and the interrupt is taken again right after `mret`, forever. It must be `mtimecmp += PERIOD`.
```

## Recap

- C types fix sizes. Unsigned numbers wrap, and casts keep the low bits. `&` is bitwise, `&&` is logical. Set, clear and flip bits with `|`, `& ~` and `^`.
- `&x` is x's address, and `*p` is the value at the address in p. Pass `&x` so a function can change x. `p + 1` moves one element.
- Compiled C uses Crash 5's patterns. A local whose address is taken lives on the stack.
- Devices are addresses (LEDs 0xFF200000, switches 0xFF200040). Use `volatile` pointers. To change one bit, read, modify and write back.
- Use `mtime` deadlines (`next += PERIOD`), not delay loops.
- Exception: PC goes to `mepc`, the reason to `mcause`, then a jump to `mtvec`. `mret` returns. Enabling needs the device, its `mie` bit and `mstatus` MIE. Handlers save registers, remove the cause, and add 4 for traps only. Shared data needs `volatile`, and watch for read-modify-write races.
- Next: [Crash 7: How the processor is built](#/m8-crash-7).
