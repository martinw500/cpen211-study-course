# The memory map

```video
2htbIR2QpaM | Memory Segments in C/C++ · Ryan Baker · 4 min
```

By the end of this lesson you can say which address range holds RAM, the screen and the devices on the DE10-Lite, where each kind of C variable ends up, and how bare-metal code gives itself a stack.

The video names the regions of a program in memory: text, data, bss, heap and stack. Here you place them on the board's real addresses.

## Step 1: One address space for everything

On the DE10-Lite the processor sends an address and the hardware decides what answers. RAM, the screen memory and the devices all share one set of addresses. [The stored program](#/m5-enc-6) showed the generic RISC-V picture, with RAM low and input/output high. This is the same picture with this board's numbers (Lecture 14, Oct 27, and Lecture 16, Nov 3):

```text
 address                         what is there
 0xFF200000 and up               devices: LEDs, switches, keys, UART, timers ...
                                 (the last one listed ends at 0xFF204021)
        ... gap: nothing here ...
 0x09001FFF
 0x09000000                      character buffer (8 KiB, text on the screen)
        ... gap ...
 0x0800FFFF
 0x08000000                      pixel buffer (64 KiB, the screen's colours)
        ... gap ...
 0x03FFFFFF
 0x00000000                      SDRAM: the main memory (64 MiB)
```

The regions are far apart on purpose. As the instructor put it, there is so much address space that the designers space things apart. An address in a gap has no hardware behind it. A read there gets no meaningful answer, so a pointer that wanders into a gap is a bug even if nothing crashes.

Each range is written as a first address and a **last** address. The size is `last - first + 1`: the count includes both ends. The first byte of the screen buffer is at 0x08000000 and the last at 0x0800FFFF, and the range holds 0x10000 bytes, which is 64 KiB.

```code
title: How big is a region?
lang: c
hint: Press Check. The starter is one short: it forgets that both ends count.
hint: The number of addresses from `first` to `last` inclusive is `last - first + 1`.
hint: `return last - first + 1;`
Write `uint32_t region_size(uint32_t first, uint32_t last)`: the number of bytes in a region that starts at address `first` and ends at address `last`, both included.

~~~starter
uint32_t region_size(uint32_t first, uint32_t last) {
  return last - first;
}
~~~
~~~check
CHECK("pixel buffer 0x08000000 to 0x0800FFFF is 0x10000 bytes (64 KiB)", 0x10000, region_size(0x08000000u, 0x0800FFFFu));
CHECK("character buffer 0x09000000 to 0x09001FFF is 0x2000 bytes (8 KiB)", 0x2000, region_size(0x09000000u, 0x09001FFFu));
CHECK("SDRAM 0x00000000 to 0x03FFFFFF is 0x4000000 bytes (64 MiB)", 0x4000000, region_size(0x00000000u, 0x03FFFFFFu));
CHECK("a one-byte region", 1, region_size(0x100u, 0x100u));
~~~
~~~solution
uint32_t region_size(uint32_t first, uint32_t last) {
  return last - first + 1;     // both ends are inside the region
}
~~~
```

```quiz
The SDRAM is 64 MiB, which is 0x04000000 bytes, yet its last address is written 0x03FFFFFF and not 0x04000000. Why?

- [ ] The very last address is kept free so that the processor can tell where memory ends. :: Nothing is reserved at the end. Every address up to the last one holds a byte you can use.
- [x] Counting starts at 0, so the last of N bytes is number N - 1, here 0x04000000 - 1.
- [ ] Addresses are counted in words, so the last one is 4 less than the byte count of the memory. :: Addresses here count single bytes. A word covers four addresses, but the numbering is per byte.
- [ ] The hardware ignores the top address bit, which is why 0x04000000 itself can never be used. :: The size is not about ignoring a bit. 64 MiB is exactly 2^26 bytes, numbered 0 to 2^26 - 1.

> Bytes are numbered from 0, so N bytes use the addresses 0 to N - 1. For 0x04000000 bytes the last address is 0x03FFFFFF.
```

## Step 2: Where each kind of C variable goes

Inside the program's own memory, every kind of C data has a place. [Anatomy of a program](#/m5-prog-1) listed the sections: text, rodata, data, bss, heap, stack. Lecture 16's slide 12 lists those sections. The new part, in this table, is which C line puts something where:

```text
 C                                  goes in           why
 the machine code of every function .text             instructions
 const int k = 5;      (global)     .rodata           "must not write"
 "hello"               (literal)    .rodata           same: you may read it, not change it
 int count = 10;       (global)     .data             starts at 10, so the 10 is stored in the file
 int total;            (global)     .bss              starts at 0, so the file stores no bytes for it
 int z = 3;            (local)      the stack         or only a register; gone when the function returns
 malloc(100)                        the heap          asked for while running (no malloc on bare metal)
```

`.data` needs room in the program file because it holds the starting values. `.bss` only needs a note saying "reserve this many bytes", so a 64 MB array in `.bss` makes a tiny file. C promises that those bytes start at zero, but something has to write the zeros. On Linux the operating system does it. On bare metal only the start-up code can, which is why the slide says a `.bss` value starts at "0 or random".

The stack starts at the top of RAM and grows down. The heap starts above the program's data and grows up. They grow toward each other. That works while RAM is bigger than both together. When they meet, one overwrites the other: this is called a collision.

```quiz
Where does each of these live? A global `const int k = 5;`, a global `int total;`, a local variable `int z` inside a function, and the string literal `"hello"` in a `printf("hello")`.

- [ ] `k` in .data, `total` in .bss, `z` on the stack, `"hello"` on the stack :: `k` is `const`, so it can go in read-only memory. And a literal is not copied onto the stack: it sits in the program's read-only data and the code passes its address.
- [ ] `k` in .rodata, `total` in .data, `z` on the stack, `"hello"` in .rodata :: `total` has no starting value, so its zero start needs no stored bytes. That is .bss. `.data` is for globals that begin with a value.
- [x] `k` in .rodata, `total` in .bss, `z` on the stack, `"hello"` in .rodata
- [ ] `k` in .rodata, `total` in .bss, `z` in the heap, `"hello"` in .data :: Locals are on the stack. The heap is only for memory taken with `malloc`. And a literal may not be changed, so it goes in read-only data, not .data.

> Read-only values (`const` globals and literals) go in .rodata. A global that starts with a nonzero value goes in .data, and one that starts at zero goes in .bss. Locals live on the stack, and the heap is only for `malloc`.
```

The stack-heap collision can be tested with an address check. The heap's next free byte is `heap_top`, and the stack's lowest used byte is `sp`. A request for `request` bytes uses the addresses from `heap_top` up to `heap_top + request - 1`. It fits if that block ends before `sp`.

```code
title: Would the heap run into the stack?
lang: c
hint: Press Check. The starter ignores `request` and only compares `heap_top` with `sp`.
hint: The block ends just before address `heap_top + request`. It collides if that end is above `sp`. A block that ends exactly at `sp` is fine, because the stack uses `sp` and up.
hint: `return heap_top + request > sp;`
Write `int would_collide(uint32_t heap_top, uint32_t sp, uint32_t request)`: return 1 if giving out `request` bytes at `heap_top` would reach into the stack, which uses `sp` and everything above it, and 0 if it fits. The block `[heap_top, heap_top + request)` must stay below `sp`.

~~~starter
int would_collide(uint32_t heap_top, uint32_t sp, uint32_t request) {
  return heap_top > sp;
}
~~~
~~~check
CHECK("heap_top 0x1000, sp 0x2000, request 0x800 fits", 0, would_collide(0x1000, 0x2000, 0x800));
CHECK("request 0x1000 ends exactly at sp: fits", 0, would_collide(0x1000, 0x2000, 0x1000));
CHECK("request 0x1001 reaches one byte into the stack", 1, would_collide(0x1000, 0x2000, 0x1001));
CHECK("request 0 never collides", 0, would_collide(0x1000, 0x2000, 0));
CHECK("a huge request", 1, would_collide(0x1000, 0x2000, 0x100000));
~~~
~~~solution
int would_collide(uint32_t heap_top, uint32_t sp, uint32_t request) {
  return heap_top + request > sp;    // the block would end above the stack's lowest byte
}
~~~
```

## Step 3: Giving yourself a stack

On cpen211-ssh the operating system sets `sp` before your program starts. On the board nobody does. The first instruction of Lecture 16's start-up code gives the stack a place (slide 11):

```asm
.equ SDRAM_END, 0x03FFFFFF

_start:
  la   sp, SDRAM_END+1     # sp = 0x04000000: just past the end of RAM
```

Why one *past* the end? A push first moves `sp` down by 4 and then stores at the new `sp` ([The stack](#/m5-fn-3)). With `sp = 0x04000000`, the first push writes to 0x03FFFFFC to 0x03FFFFFF: the last four bytes of RAM, exactly. The instructor's words (transcript 00:46:30): the stack pointer is always supposed to point at a location you are *not* using, so it has to start just outside the valid range.

```code
title: The first stack slot
lang: riscv
hint: Press Check. The starter returns the numbers it was given.
hint: `sp` starts one past the last valid address. The first word pushed sits 4 below that.
hint: `addi a0, a0, 1` gives the initial `sp`. Then `addi a1, a0, -4` gives the first slot.
The last valid address of RAM arrives in `a0`. Return in `a0` the value `sp` must start with, and in `a1` the address of the first word a push will use.

~~~starter
first_slot:
  mv a1, a0
  ret
~~~
~~~check
case: SDRAM, last address 0x03FFFFFF
  li a0, 0x03FFFFFF
  call first_slot
expect a0 = 0x04000000
expect a1 = 0x03FFFFFC
case: a small RAM, last address 0x1FFF
  li a0, 0x1FFF
  call first_slot
expect a0 = 0x2000
expect a1 = 0x1FFC
~~~
~~~solution
first_slot:
  addi a0, a0, 1       # sp starts just past the end of RAM
  addi a1, a0, -4      # a push moves down 4 first: that word is the first slot
  ret
~~~
```

Lecture 18's example program uses a different line, `li sp, SDRAM_END-3` (slide 22).

```quiz
Lecture 18's start-up uses `li sp, SDRAM_END-3`, which is 0x03FFFFFC. Compared with `la sp, SDRAM_END+1`, what happens?

- [x] It works, but the top word of RAM (0x03FFFFFC to 0x03FFFFFF) is never used.
- [ ] The first push stores to 0x04000000, which does not exist, so the program crashes at once. :: That address would be reached with `sp` = 0x04000004. Starting at 0x03FFFFFC, the first push goes *down*, to 0x03FFFFF8.
- [ ] The stack is misaligned from the start, because 0x03FFFFFC is not a multiple of 4 bytes. :: 0x03FFFFFC ends in C, which is 12, a multiple of 4. It is aligned.
- [ ] It only works on a 64-bit processor, where a word is 8 bytes. :: This is a 32-bit RISC-V and a word is 4 bytes. The subtraction counts bytes either way.

> Both start-up lines are valid. With `SDRAM_END-3` the first push stores at 0x03FFFFF8, so the word at 0x03FFFFFC stays unused. `SDRAM_END+1` uses it: the tidy version.
```

## Step 4: Linux or bare metal?

The same RISC-V instructions run on both machines, but the world around them differs. From Lecture 14 (Oct 27):

- On **cpen211-ssh** (Linux), programs share a machine. The operating system sits between your program and everything shared: to get memory or print something you ask it, and Module 5's `ecall` with `a7 = 64` did exactly that ([Printing with the write system call](#/m5-prog-2)).
- On the **DE10-Lite** (bare metal), "want memory? take it! want to use a device? access it!". Your program is the only program. There is no `write`: to put a character on a screen you store it into the device's register at its address.

The real JTAG UART (the serial link to your laptop) has its data register at 0xFF201000, and the instructor's example does `sw t1, 0(t0)` with `t0` holding that address (the real one also needs a wait-for-space check first, which Unit 4 covers). A laptop has no device at 0xFF201000, so the box below uses a word in `.data` named `uart_tx` as its stand-in.

```code
title: Print by storing
lang: riscv
hint: Press Check. The starter never stores the character.
hint: `la t0, uart_tx` puts the address of the stand-in register in `t0`. Then store the character from `a0` at 0(t0).
hint: `la t0, uart_tx`, `sb a0, 0(t0)` (or `sw`), `ret`.
Write `put_char(c)`: the character arrives in `a0`. Store it into the stand-in device register `uart_tx`, as bare-metal code stores to a UART.

~~~starter
put_char:
  ret

.data
uart_tx: .word 0       # the page's stand-in for the device register at 0xFF201000
~~~
~~~check
case: put_char('A') = 0x41
  li a0, 0x41
  call put_char
  la t0, uart_tx
  lw a1, 0(t0)
expect a1 = 0x41
case: put_char('Z') = 0x5A
  li a0, 0x5A
  call put_char
  la t0, uart_tx
  lw a1, 0(t0)
expect a1 = 0x5A
~~~
~~~solution
put_char:
  la t0, uart_tx       # the device register's address
  sb a0, 0(t0)         # store the character into it
  ret

.data
uart_tx: .word 0       # the page's stand-in for the device register at 0xFF201000
~~~
```

```quiz
A program prints with `li a7, 64` and `ecall`, and works on cpen211-ssh. Why does that same `ecall` get you nowhere on the bare DE10-Lite?

- [ ] The board has no screen, so `a7 = 64` has nowhere to send the text that the program prints. :: The board does have a screen and a serial link. They are just reached by addresses, not by `ecall`.
- [ ] `ecall` is an instruction that only exists on 64-bit processors like the servers, not on this board. :: `ecall` is part of RV32 as well. The instruction runs, but something has to be there to answer it.
- [ ] The board's SDRAM is too small for the system call code, so the `ecall` is switched off. :: Size is not the reason. On bare metal no system call code is installed at all.
- [x] No operating system code is there to catch it, so the program stores to the device itself.

> `ecall` is a request to whatever is running underneath. On Linux that is the operating system, which prints for you. On bare metal nothing is underneath, so your code reads and writes the devices directly.
```

## Step 5: Put it together: what is at this address?

A pointer into the wrong region is the classic bare-metal bug. Write the function that names the region of any address.

```code
title: What kind of address?
lang: c
hint: Press Check. The starter calls everything RAM.
hint: Test the ranges one by one with `>=` on the first address and `<=` on the last. Anything that matches none of them is 0.
hint: `if (a <= 0x03FFFFFF) return 1;` then the pixel range `0x08000000` to `0x0800FFFF` and the character range `0x09000000` to `0x09001FFF` both return 2, `a >= 0xFF200000 && a <= 0xFF2FFFFF` returns 3, else 0.
Write `int kind(uint32_t a)`: 1 if `a` is in the SDRAM (0x00000000 to 0x03FFFFFF), 2 if it is in the pixel buffer (0x08000000 to 0x0800FFFF) or the character buffer (0x09000000 to 0x09001FFF), 3 if it is in the device window, and 0 if nothing is there. The board's manual lists every device between 0xFF200000 and 0xFF204021, with small gaps between them. To keep the function short, this task treats the whole block 0xFF200000 to 0xFF2FFFFF as the device window.

~~~starter
int kind(uint32_t a) {
  return 1;
}
~~~
~~~check
CHECK("0x00000000 is the first RAM byte", 1, kind(0x00000000u));
CHECK("0x03FFFFFF is the last RAM byte", 1, kind(0x03FFFFFFu));
CHECK("0x04000000 is one past RAM", 0, kind(0x04000000u));
CHECK("0x05000000 is in a gap", 0, kind(0x05000000u));
CHECK("0x08000000 is the first pixel byte", 2, kind(0x08000000u));
CHECK("0x0800FFFF is the last pixel byte", 2, kind(0x0800FFFFu));
CHECK("0x08010000 is past the pixel buffer", 0, kind(0x08010000u));
CHECK("0x09000000 is the first character byte", 2, kind(0x09000000u));
CHECK("0x09001FFF is the last character byte", 2, kind(0x09001FFFu));
CHECK("0x09002000 is past the character buffer", 0, kind(0x09002000u));
CHECK("0xFF1FFFFF is just below the devices", 0, kind(0xFF1FFFFFu));
CHECK("0xFF200000 is the LEDs", 3, kind(0xFF200000u));
CHECK("0xFF202100 is mtime", 3, kind(0xFF202100u));
CHECK("0xFF2FFFFF is the end of the device window", 3, kind(0xFF2FFFFFu));
CHECK("0xFFFFFFFF is past it", 0, kind(0xFFFFFFFFu));
~~~
~~~solution
int kind(uint32_t a) {
  if (a <= 0x03FFFFFFu) return 1;                                  // SDRAM (starts at 0)
  if (a >= 0x08000000u && a <= 0x0800FFFFu) return 2;              // pixel buffer
  if (a >= 0x09000000u && a <= 0x09001FFFu) return 2;              // character buffer
  if (a >= 0xFF200000u && a <= 0xFF2FFFFFu) return 3;              // devices
  return 0;                                                         // a gap
}
~~~
```

```quiz
Which of these accesses are safe on the DE10-Lite, with the memory map above? Select all that apply.

- [x] Reading a word from address 0x03FFFFFC, the top word of RAM.
- [ ] Writing a word to address 0x05000000. :: That is in a gap. There is no RAM or device there, so the write goes nowhere, or does something unpredictable.
- [x] Writing a 16-bit colour to address 0x08000000, the first pixel of the screen.
- [ ] Reading a word from address 0x04000000. :: That is one past the last RAM byte (0x03FFFFFF). The word spans 0x04000000 to 0x04000003, none of it in RAM.
- [ ] Storing a word at 0x0800FFFE, near the end of the pixel buffer. :: A word is 4 bytes, so it covers 0x0800FFFE to 0x08010001, and the last two bytes are past the buffer's end 0x0800FFFF. (It is also not a multiple of 4.)

> Check *both ends* of an access. The word at 0x03FFFFFC ends exactly at the last RAM byte, and the pixel at 0x08000000 is the first of its buffer. The others touch a gap or run off the end of a region.
```

## Recap

- RAM (0x00000000 to 0x03FFFFFF), the pixel buffer, the character buffer and the devices (0xFF200000 up) share one address space. Gaps between them hold nothing.
- A range from `first` to `last` is `last - first + 1` bytes: addresses are numbered from 0.
- Read-only data (`const` globals, string literals) is .rodata, globals with starting values are .data, zero-start globals are .bss, locals are on the stack, and `malloc` memory is the heap.
- Heap and stack grow toward each other. Bare metal sets `sp` itself, to one past the end of RAM (`SDRAM_END+1`) so the first push lands on the last word.
- On Linux you ask the OS to print. On bare metal you store to the device's address yourself.
