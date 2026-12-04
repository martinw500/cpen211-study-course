# Crash 6: C, devices and interrupts from zero

```video
2ybLD6_2gKM | you will never ask about pointers again after watching this video · Low Level · 8 min
bY6NQb10AaI | Memory Mapped IO vs Port Mapped IO (Animation) · BitLemon · 6 min
6tIWFEzzx9I | How to use the volatile keyword in C? · Jacob Sorber · 7 min
G7bqvpAw7HE | How Interrupts Work in Modern Computers · BitLemon · 10 min
```

This lesson covers Module 6, assuming you know none of it: the C language (types, bits, pointers, arrays), how C turns into RISC-V, talking to devices on the board through memory addresses, timers, and interrupts.

## Step 1: C basics

C is a thin layer over assembly: each line becomes a few RISC-V instructions. If you know Java, the `if`, `while`, `for` and function syntax is the same.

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

**Types say how many bytes a variable uses:** `char` 1, `short` 2, `int` 4. `<stdint.h>` gives exact names: `uint8_t` (8-bit unsigned), `int32_t` (32-bit signed), `uint32_t`, ...

- Unsigned numbers wrap around: a `uint8_t` holding 255, plus 1, is 0.
- Casting to a smaller type keeps only the low bits: `(uint8_t)300` = 300 − 256 = 44.
- No `boolean`: 0 is false, anything else is true. `if (x = 1)` assigns and is always true; compare with `==`.

**Bit operations** (used constantly with devices):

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

**Arguments are copies.** A function that changes its parameter doesn't change the caller's variable.

```quiz
`uint8_t a = 200, b = 100; uint8_t c = a + b;` What is `c`?

- [ ] 300, because C adds the two numbers correctly and stores the true sum in the variable. :: A `uint8_t` holds only 8 bits (0–255). 300 doesn't fit, so only the low 8 bits are stored.
- [x] 44, because 300 doesn't fit in 8 bits, so only the low 8 bits are kept: 300 − 256 = 44.
- [ ] 255, because an unsigned value that is too big is clamped to the largest number it can hold. :: C doesn't saturate. Unsigned arithmetic wraps around, keeping the low bits.
- [ ] −212, because the sum overflows and the top bit turns it into a negative number instead. :: `uint8_t` is unsigned: it can't be negative. The extra bit is simply dropped.

> 200 + 100 = 300 = 1 0010 1100 in binary. Keep the low 8 bits: 0010 1100 = 44.
```

## Step 2: Pointers and arrays

Every variable lives at an **address** in memory. A **pointer** is a variable that holds an address.

```c
int n = 7;        // n lives at some address, say 0x1000, and holds 7
int *p = &n;      // &n = "address of n". p holds 0x1000. int * = "pointer to int"
*p = 9;           // *p = "the thing at the address in p". This sets n to 9
```

- `&x` gives x's address. `*p` follows the pointer to the value.
- To let a function change your variable, pass its address:

```c
void bump(int *p) { *p = *p + 1; }
bump(&n);          // n goes up by 1
```

- `swap(int a, int b)` can't swap the caller's variables (it swaps copies). `swap(int *a, int *b)` can.

**Arrays:** `int a[5];` is five `int`s side by side. `a[i]` is at the address of `a[0]` + 4 × i. C does **not** check the index: `a[5]` silently reads the memory after the array.

- An array's name is the address of its first element, so passing an array passes a pointer. Pass the length too.
- **Pointer arithmetic counts elements:** if `int *p` holds 0x1000, then `p + 1` is 0x1004 (one `int` = 4 bytes). For `char *`, `p + 1` is 0x1001. `a[i]` means `*(a + i)`.
- A **string** is a `char` array ending with a 0 byte. `"CAT"` takes 4 bytes: 'C', 'A', 'T', 0.
- A **struct** groups fields side by side: `typedef struct { int x, y; } point_t;`. Through a pointer: `p->x` means `(*p).x`.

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

- [ ] a = 1 and b = 2, because `q` is a copy of `p`, so writing through `q` changes only the copy. :: Copying a pointer copies the *address*. Both point to `a`, so `*q = 5` writes into `a` itself.
- [ ] a = 5 and b = 3, because the last line adds the *original* a (1) to b, since `p` no longer points at a. :: `a` is 5 by then (set through `q`), and `*p + a` reads a's value now: b = 2 + 5 = 7.
- [x] a = 5 and b = 7: `*q = 5` writes into `a`; then `p` points at `b`, and b = 2 + 5 = 7.
- [ ] a = 7 and b = 2, because `p` still points at `a` when the last line runs, so `a` gets 5 + 2. :: `p = &b` moved `p` to `b` before the last line. Only `b` changes there.

> `p` and `q` both hold a's address, so `*q = 5` sets a = 5. Then `p = &b` points p at b, and `*p = *p + a` sets b = 2 + 5 = 7.
```

## Step 3: How C becomes RISC-V

The compiler uses exactly Crash 5's patterns:

- An `if` or loop branches on the **opposite** test. `unsigned` types use `bltu`/`bgeu`; signed use `blt`/`bge`.
- `x = *p;` is `lw` from the address in p's register. `*p = v;` is `sw`.
- A function that calls others saves `ra` and the `s` registers it uses on the stack.
- A local variable normally lives in a register. But if you take its address (`&x`), or it's an array, it must live **in memory** (the stack frame), because registers have no address.

**The memory map** (where everything lives):

```text
0x00000000  program code (.text), then globals (.data / .bss)
            heap (malloc) grows up ↑
            stack grows down ↓
            ...
0xFF200000  devices: LEDs, switches, keys, displays, timers...
```

## Step 4: Talking to devices: memory-mapped I/O

On the DE10-Lite board, devices are just **addresses**. An address decoder in the hardware watches the bus: a store to the LED address loads the LED register, whose output wires go to the LEDs.

```text
0xFF200000  LEDR   red LEDs: write a bit pattern to light them
0xFF200020  HEX3–0 seven-segment displays (7 bits per digit)
0xFF200040  SW     slide switches: reading gives their live positions
0xFF200050  KEY    pushbuttons (1 = pressed in this register)
```

In C:

```c
volatile uint32_t *const LEDR = (uint32_t *)0xFF200000;
volatile uint32_t *const SW   = (uint32_t *)0xFF200040;

*LEDR = *SW;          // copy the switches onto the LEDs
```

The same in assembly: `li t0, 0xFF200040` / `lw t1, 0(t0)` / `li t2, 0xFF200000` / `sw t1, 0(t2)`.

**`volatile`** tells the compiler: "this location can change by itself, and every write matters, so do every read and write exactly as written." Without it, the compiler may read a switch register once, keep the value in a register, and loop forever on that stale copy.

- A store replaces all 32 bits. To change one bit of a device register: read it, change the bit with a mask, write it back.
- **Polling:** a slow device (like the JTAG UART that sends characters to your laptop) can't take data at CPU speed. Loop reading its status register until it says "ready", then write.

```quiz
To turn on LED 3 without changing the other LEDs, which line is right?

- [ ] `*LEDR = 1 << 3;`, because the shift puts a 1 at bit 3, which is exactly LED 3, and nothing else. :: That writes all 32 bits: LED 3 on, and every other LED off. The other LEDs do change.
- [ ] `*LEDR = *LEDR & (1 << 3);`, because AND with the mask picks out LED 3 and turns it on. :: AND with a one-bit mask *clears* every other bit and can't turn bit 3 on if it was 0.
- [x] `*LEDR = *LEDR | (1 << 3);`, because OR sets bit 3 and leaves every other bit as it was.
- [ ] `*LEDR = *LEDR ^ (1 << 3);`, because XOR is the bitwise way to set one bit in a register. :: XOR *flips* bit 3: if LED 3 was already on, this turns it off.

> Read-modify-write: read the register, OR in the bit you want set, write it back. AND with `~mask` clears a bit; XOR flips it.
```

## Step 5: Timers

- A **delay loop** (count to a big number) wastes time, but its length depends on CPU speed and the compiler, so it isn't real time.
- **`mtime`** is a 64-bit hardware counter at 0xFF202100 that adds 1 every 10 ns (100 MHz) since power-on. 100,000 ticks = 1 ms.
- For steady steps (a game moving every 100 ms), don't "work, then delay": each step would last work + delay, and the work time varies. Instead wait for a **deadline**:

```c
uint64_t next = time_now() + PERIOD;
while (1) {
    while (time_now() < next) { }   // wait for the deadline
    next += PERIOD;                 // the next deadline: add to the OLD deadline, never to "now"
    do_one_step();
}
```

- An **interval timer** counts down from a start value and sets a TO ("timeout") flag at 0, which software must clear.

## Step 6: Exceptions and interrupts

Polling wastes the CPU's time checking. An **interrupt** lets a device stop the program, get handled, and then let the program carry on as if nothing happened. (Lab 10: the snake moves every timer tick on its own, while key presses are handled the instant they happen.)

**What the hardware does on an exception:**

1. Saves the current PC in the CSR **`mepc`** (CSRs are special control registers, read with `csrr` and written with `csrw`).
2. Writes the reason into **`mcause`**: top bit 1 = interrupt (timer 7, keys 18), 0 = a **trap** caused by the instruction itself (`ecall`, bad address, illegal instruction).
3. Jumps to the handler address stored in **`mtvec`**.

The handler ends with **`mret`**, which jumps back to `mepc`.

**Turning interrupts on** takes three switches, like AND gates in series:

- the device must be asking (shown in `mip`),
- that device must be enabled in **`mie`** (bit 7 = timer, bit 18 = keys),
- the global master switch **`mstatus` bit 3 (MIE)** must be on.

Safe order: master off, set `mtvec`, enable the device bits, master on last.

**The handler's rules:**

- It interrupts a program at a random point, so it must save and restore **every register it touches**.
- It must **remove the cause**, or the interrupt fires again immediately. Timer: move `mtimecmp` (the deadline register) forward by one period. Keys: write 1 to the key's **edgecapture** bit to clear it.
- For a trap (like `ecall`), add 4 to `mepc` before `mret`, or the same instruction runs again and traps forever. For an interrupt, return to `mepc` unchanged: that instruction hasn't run yet.

**Sharing data between an interrupt and main:**

- Shared variables must be `volatile`, or main may test a stale copy forever.
- `count++` is three instructions (`lw`, `addi`, `sw`). If the interrupt lands between main's `lw` and `sw`, main writes back its old value + 1 and the interrupt's update is lost (a **race**). Fix: turn interrupts off around that line, or have only one side write.

```quiz
A timer interrupt handler forgets to move `mtimecmp` forward. What happens after the first timer interrupt?

- [ ] Nothing bad: the handler runs once, returns, and the next interrupt comes one period later as planned. :: The next deadline was never set. The timer still sees mtime ≥ mtimecmp, so the interrupt is still pending.
- [ ] The timer stops for good, because each interrupt automatically disables itself until it is re-enabled. :: Nothing disables it. The pending condition (mtime ≥ mtimecmp) stays true.
- [x] The interrupt is still pending, so right after `mret` it fires again, and again: main never gets to run.
- [ ] The CPU crashes, because returning with `mret` while an interrupt is pending is an illegal instruction. :: `mret` is legal. The CPU just takes the still-pending interrupt again, over and over.

> The timer interrupt is pending as long as mtime ≥ mtimecmp. The handler must remove the cause (add PERIOD to mtimecmp); otherwise the program is stuck in the handler.
```

## Recap

- C types fix sizes; unsigned wraps; casts keep low bits. `&` is bitwise, `&&` is logical. Set/clear/flip bits with `|`, `& ~`, `^`.
- `&x` = address, `*p` = value at the address. Pass `&x` so a function can change x. `p + 1` moves one element.
- Compiled C is Crash 5's patterns. A local whose address is taken lives on the stack.
- Devices are addresses (LEDs 0xFF200000, switches 0xFF200040). Use `volatile` pointers. Read-modify-write to change one bit.
- Use `mtime` deadlines (`next += PERIOD`), not delay loops.
- Exception: PC → `mepc`, reason → `mcause`, jump to `mtvec`; `mret` returns. Enable = device + `mie` bit + `mstatus` MIE. Handlers save registers, remove the cause, add 4 for traps only. Shared data: `volatile`, and watch read-modify-write races.
- Next: [Crash 7: How the processor is built](#/m8-crash-7).
