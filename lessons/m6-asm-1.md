# Compiled loops and pointers

```video
yOyaJXpAYZQ | Comparing C to machine language · Ben Eater · 10 min
```

By the end of this lesson you can read what a compiler makes of a C `if`, loop and pointer access, and write that assembly yourself: `*p` is a `lw` from the address in a register, `*p = v` is a `sw`, and `p + 1` adds the size of one element.

The video compiles a small C program for an x86 processor, so its instruction names differ from RISC-V. The patterns are the same, which is the point. No compiler is installed on this site, so every listing marked "hand-written" below is what a compiler *might* emit, written by hand and run in the simulator. The listings marked "From Lecture 16" are the instructor's real compiled output.

## Step 1: The patterns you already know

A compiler is a program that turns C into assembly. You wrote the assembly half of this by hand in Module 5, so most of what a compiler produces will look familiar:

- an `if` branches *around* its body on the opposite test ([Labels and branches: if](#/m5-br-1));
- `while` and `for` test at the top and jump back with `j` ([Loops: while and for](#/m5-br-3)).

Here are the instructor's slides 6 and 7, with the registers `t0` to `t3` standing for the C variables `a`, `b`, `c` and `d`. (Slide 8 does the same for a `for` loop; you write that one in the Course practice.) From Lecture 16 (Nov 3):

```asm
# t0 = a, t1 = b, t2 = c, t3 = d

if (a < b) {          bge  t0, t1, skip        # opposite test: a >= b skips the body
  c++;                addi t2, t2, 1
}
d--;          skip:   addi t3, t3, -1

while (a < b) {  while:    bge  t0, t1, endwhile   # test at the top
  c++;                     addi t2, t2, 1
}                          j    while              # back to the test
d--;          endwhile:    addi t3, t3, -1
```

The C test is `a < b`. The branch tests `a >= b`, because the branch is the way *out* of the body. The compiler picks the branch instruction that matches the C types as well: `bge` and `blt` for signed numbers, `bgeu` and `bltu` for unsigned ones ([Less than: signed and unsigned comparisons](#/m5-br-2)).

```quiz
What does the compiler emit for `if (a == b) { c++; }` when the body is `addi t2, t2, 1` and the label after it is `skip`?

- [ ] `beq t0, t1, skip` :: That branches over the body exactly when a equals b, so the body would run only when they differ: the opposite of the C.
- [x] `bne t0, t1, skip`
- [ ] `blt t0, t1, skip` :: That skips the body only when a is less than b. Then `a > b` would run the body as if it were equal.
- [ ] `bge t0, t1, skip` :: That copies the `<` pattern. It skips whenever a >= b, so it skips the body when a equals b, the one case where it must run.

> The branch is the way *around* the body, so it takes the opposite of the C condition: "equal" becomes "branch if not equal".
```

```quiz
In C, `unsigned a = 0xFFFFFFFF, b = 1; if (a < b) c++;` leaves `c` alone. Which branch does the compiler emit, and why not the other?

- [x] `bgeu t0, t1, skip`, because unsigned, 0xFFFFFFFF is the biggest number.
- [ ] `bge t0, t1, skip`, because the register holds the same bits either way, so the same branch works. :: The bits are the same, but `bge` reads them as signed. 0xFFFFFFFF is -1 signed, so -1 < 1 would run `c++`: the wrong answer for an unsigned variable.
- [ ] `bne t0, t1, skip`, because `<` on unsigned numbers is the same test as "not equal". :: `bne` skips whenever the values differ, so `a < b` would never get to run the body, even for 1 < 2.
- [ ] `bltu t0, t1, skip`, which jumps when the C test is true. :: A branch skips the body only when the condition is *false*. `bltu` would skip exactly when `a < b`, and run the body when it is not.

> The C type picks the branch. `unsigned` gives `bgeu` (opposite of `<`), where the bits 0xFFFFFFFF count as 4294967295, so `a >= b` and the body is skipped.
```

## Step 2: What the compiler does on its own

A compiler is not a translator that copies each C line. It also notices things. Two you can see in Lecture 16 (Nov 3):

1. **Constant folding.** In `printf("%d\n", 2 + 3)` the compiler adds `2 + 3` itself, and the program just loads the answer: `li a1, 5`. There is no `add` in the output.
2. **Unrolling.** The instructor compiled a loop that prints `*` five times. The output had no loop at all: five calls in a row. With 100 stars it did build a loop. This is the hand-written shape of that loop, a counter that counts *down* to zero, as he described it (`li` the count, `li` the star into `a0`, call `putchar`, subtract 1, branch back if not zero):

```asm
  li   s0, 100         # how many stars
stars:
  li   a0, 42          # '*'
  call putchar         # prints it; putchar may change a0 and t registers
  addi s0, s0, -1
  bnez s0, stars       # the test is at the bottom
```

Why count down? `bnez` compares with the `zero` register, so no second register has to hold the limit, as "compare `i` with 100" would need. The test at the bottom runs the body once before testing, which is fine when the count is known to be 100. When the count comes from an argument, it could be 0, and the compiler adds a first test to skip the loop entirely (the bottom-test trap of [Loops: while and for](#/m5-br-3)).

```quiz
The loop `for (int i = 0; i < n; i++) putchar('*');` takes `n` as a function argument. Why can't the compiler unroll it into separate calls?

- [ ] Unrolling only works for `printf` and `putchar` calls, not for other kinds of loop body, so a loop like this is always kept. :: The body can be anything. What matters is whether the compiler knows the count.
- [ ] The loop would need at least 8 registers to run, and a function argument leaves too few of them free. :: A loop like this uses two or three registers. Registers are not what stops unrolling.
- [ ] A compiler is only allowed to unroll loops whose count is below 5, and `n` might be larger than that. :: There is no such rule. A compiler may unroll more or fewer, but only when it knows the count.
- [x] It does not know how many copies to write, because `n` arrives while the program runs and can differ on every call.

> Unrolling means writing out one copy of the body per trip. That needs the trip count at compile time. A count that arrives while the program runs forces a real loop.
```

```code
title: The countdown loop
lang: riscv
hint: Press Check. The starter returns before adding anything.
hint: First skip everything if `n` is 0 or negative (`blez a0, ...`). Then a counter in `t0` counts down, and `t1` collects 3 per trip.
hint: `mv t0, a0`, `li t1, 0`, `loop: addi t1, t1, 3`, `addi t0, t0, -1`, `bnez t0, loop`, then `mv a0, t1`.
Write `triple_sum(n)`, the loop of `int total = 0; for (int i = 0; i < n; i++) total += 3; return total;`. `n` arrives in `a0`, the result goes back in `a0`. A real compiler may replace this loop by `3 * n`. Write the loop, with the test at the bottom, so that you can see its shape. It must return 0 for `n = 0` and for negative `n`.

~~~starter
triple_sum:
  ret
~~~
~~~check
case: triple_sum(5) = 15
  li a0, 5
  call triple_sum
expect a0 = 15
case: triple_sum(100) = 300
  li a0, 100
  call triple_sum
expect a0 = 300
case: triple_sum(1) = 3
  li a0, 1
  call triple_sum
expect a0 = 3
case: triple_sum(0) = 0
  li a0, 0
  call triple_sum
expect a0 = 0
case: triple_sum(-2) = 0
  li a0, -2
  call triple_sum
expect a0 = 0
case: s0 survives
  li s0, 5
  li a0, 4
  call triple_sum
expect s0 = 5
~~~
~~~solution
triple_sum:
  li   t1, 0           # total = 0
  blez a0, ts_done     # n <= 0: no trips at all
  mv   t0, a0          # counter = n
ts_loop:
  addi t1, t1, 3       # total += 3
  addi t0, t0, -1      # one trip fewer to go
  bnez t0, ts_loop     # test at the bottom
ts_done:
  mv   a0, t1
  ret
~~~
```

## Step 3: A pointer is an address in a register

In [Addresses and pointers](#/m6-ptr-2) a pointer was a variable that holds the address of another box. In assembly that is a register that holds an address. And you already know the instruction that goes to an address held in a register: `lw` and `sw` use it as the base of `offset(base)` ([Memory is a numbered list of bytes](#/m5-mem-1)).

So `*p` is a `lw` or `sw` with offset 0. With the pointer `p` in `a0` (this listing is hand-written):

```asm
# x = *p;        reads the box p points at
lw   t0, 0(a0)

# *p = 42;       writes into the box p points at
li   t1, 42
sw   t1, 0(a0)
```

Nothing else happens. There is no special "pointer instruction". `&n` is just the address of a box, which is how a caller makes `a0` hold one.

A trace with real values. The driver below puts the number 7 in the word at address `sp` and calls a function. The function does `*p = 42`:

```text
 before:   a0 = (address of the word)     the word holds 7
 sw t1, 0(a0)                             t1 = 42, so the word now holds 42
 after:    the caller reads the word       it holds 42
```

The function got a copy of the address, not the word. The address leads to the caller's word, so a write through it lasts after the function returns. That is how `bump(&n)` worked in [Pointers as parameters](#/m6-ptr-3).

```code
title: *p = v
lang: riscv
hint: Press Check. The starter returns without writing anything.
hint: The pointer is in `a0` and the value is in `a1`. Store `a1` into the box that `a0` points at.
hint: `sw a1, 0(a0)` and then `ret`.
Write `set_to(p, v)`, the compiled form of `void set_to(int *p, int v) { *p = v; }`. `p` arrives in `a0` and `v` in `a1`. It returns nothing. The check makes two words on the stack, 7 and 9, and passes the address of the first.

~~~starter
set_to:
  ret
~~~
~~~check
case: set_to(word0, 42) changes word0
  addi sp, sp, -16
  li t0, 7
  sw t0, 0(sp)
  li t0, 9
  sw t0, 4(sp)
  mv a0, sp
  li a1, 42
  call set_to
  lw a2, 0(sp)
  lw a3, 4(sp)
  addi sp, sp, 16
expect a2 = 42
expect a3 = 9
case: set_to(word1, -1) leaves word0 alone
  addi sp, sp, -16
  li t0, 7
  sw t0, 0(sp)
  li t0, 9
  sw t0, 4(sp)
  addi a0, sp, 4
  li a1, -1
  call set_to
  lw a2, 0(sp)
  lw a3, 4(sp)
  addi sp, sp, 16
expect a2 = 7
expect a3 = 0xFFFFFFFF
~~~
~~~solution
set_to:
  sw a1, 0(a0)         # *p = v
  ret
~~~
```

Reading and writing together: `*p += v;` reads the box, adds, and writes the sum back into the *same* box. The new value is also what the function returns.

```code
title: *p += v
lang: riscv
hint: Press Check. The starter adds nothing, so the word keeps its old value.
hint: Three steps: `lw` the word into a `t` register, `add` the value, `sw` the sum back to the same address.
hint: `lw t0, 0(a0)`, `add t0, t0, a1`, `sw t0, 0(a0)`, `mv a0, t0`, `ret`.
Write `add_to(p, v)`, the compiled form of `int add_to(int *p, int v) { *p += v; return *p; }`. `p` is in `a0` and `v` in `a1`. Return the new value in `a0` and leave the new value in memory too.

~~~starter
add_to:
  lw  a0, 0(a0)
  ret
~~~
~~~check
case: add_to(word holding 10, 5) returns 15
  addi sp, sp, -16
  li t0, 10
  sw t0, 0(sp)
  mv a0, sp
  li a1, 5
  call add_to
  lw a2, 0(sp)
  addi sp, sp, 16
expect a0 = 15
expect a2 = 15
case: add_to(word holding 3, -8) returns -5
  addi sp, sp, -16
  li t0, 3
  sw t0, 0(sp)
  mv a0, sp
  li a1, -8
  call add_to
  lw a2, 0(sp)
  addi sp, sp, 16
expect a0 = 0xFFFFFFFB
expect a2 = 0xFFFFFFFB
~~~
~~~solution
add_to:
  lw  t0, 0(a0)        # read the box
  add t0, t0, a1       # add v
  sw  t0, 0(a0)        # write the sum back into the same box
  mv  a0, t0           # return the new value
  ret
~~~
```

## Step 4: `p + 1` adds the size of the element

The pointer has an address, and an address counts bytes ([Memory is a numbered list of bytes](#/m5-mem-1)). But in C, `p + 1` means "the next *element*", whatever size an element is ([Pointer arithmetic](#/m6-ptr-4)). So the compiler multiplies by the element size for you:

```text
C                       element size    assembly (p in a0, hand-written)
char *p;      p++;      1 byte          addi a0, a0, 1      and the read is lbu
uint16_t *p;  p++;      2 bytes         addi a0, a0, 2      and the read is lhu
int *p;       p++;      4 bytes         addi a0, a0, 4      and the read is lw
int *p;       p[3]      4 bytes         lw t0, 12(a0)       (3 * 4 = 12 bytes along)
```

`uint16_t` is the 16-bit pixel type of the VGA screen in Unit 4. The width of the read follows the type too: `lbu` for a byte, `lhu` for 2 bytes, `lw` for 4 ([Bytes, sign extension and little-endian](#/m5-mem-2)). `a[i]` is the same thing with `i` in a register: `slli` by 2, `add`, `lw` ([Walking through arrays](#/m5-br-4)), and `while (*s) s++;` is the `lbu`/`beqz`/`addi 1` loop of [Walking through strings](#/m5-br-5).

```quiz
A function receives `uint16_t *p` in `a0` and runs `p = p + 3;`. Which instruction does the compiler emit?

- [ ] `addi a0, a0, 3` :: That moves 3 bytes, which lands in the middle of the second element. `p + 3` is three elements, and an element is 2 bytes.
- [ ] `addi a0, a0, 12` :: 12 would be right for `int *`, where an element is 4 bytes. This pointer's elements are 2 bytes.
- [x] `addi a0, a0, 6`
- [ ] `addi a0, a0, 2` :: That is one element. `p + 3` is three of them.

> `p + n` adds `n * (size of one element)` bytes. Three 2-byte elements make 6 bytes.
```

```quiz
`char *s` is in `a0`. The C line is `c = *s;` where `c` is an `unsigned char`. Which load does the compiler emit?

- [ ] `lw t0, 0(a0)` :: `lw` reads 4 bytes, so it also takes the three bytes after the character, which belong to other characters.
- [x] `lbu t0, 0(a0)`
- [ ] `lhu t0, 0(a0)` :: `lhu` reads 2 bytes. That would pull in the next character along with this one.
- [ ] `lb t0, 4(a0)` :: The character is at the pointer itself, offset 0. Offset 4 is the fifth character along.

> The load width matches the type: 1 byte for a `char`, 2 for a `uint16_t`, 4 for an `int`. `lbu` zero-extends, which fits an unsigned byte.
```

A compiler also likes to loop with two pointers instead of an index: `p` walks forward and `end` marks the first address *past* the data. Here is a sum written that way (hand-written):

```c
int sum_range(int *p, int *end) {
  int total = 0;
  while (p < end) {       // while there is still an element
    total += *p;
    p++;                  // next int: 4 bytes along
  }
  return total;
}
```

Addresses are never negative numbers, so the compiler compares them as **unsigned**: `bgeu`, not `bge`. That matters on the DE10-Lite, where the devices sit at 0xFF200000. As a signed number that is negative, so a signed `p < end` would put a device pointer *before* an SDRAM one. One check case below passes `p = 0xFF200000` with `end` on the stack: `p` is already past `end`, so the loop must not run at all. With `bge` it runs and tries to read address 0xFF200000, which the simulator reports as a runtime error.

```code
title: Walk until end
lang: riscv
hint: Press Check. The starter returns `p`, not a sum.
hint: Keep the total in `t0`. At the top: `bgeu a0, a1, ...` (unsigned, not `bge`) leaves the loop once `p` reaches or passes `end`. In the body: `lw`, `add`, then move `a0` on by 4 and `j` back.
hint: `lw t1, 0(a0)`, `add t0, t0, t1`, `addi a0, a0, 4`, `j sr_loop`; after the loop `mv a0, t0`.
Write `sum_range(p, end)`: `p` is in `a0` and `end` in `a1`. Add up the ints from `p` up to but not including `end`, and return the sum in `a0`. When `p` equals `end` there is nothing to add.

~~~starter
sum_range:
  ret
~~~
~~~check
case: sum of 3, 4, 5, 70000 = 70012
  addi sp, sp, -16
  li t0, 3
  sw t0, 0(sp)
  li t0, 4
  sw t0, 4(sp)
  li t0, 5
  sw t0, 8(sp)
  li t0, 70000
  sw t0, 12(sp)
  mv a0, sp
  addi a1, sp, 16
  call sum_range
  addi sp, sp, 16
expect a0 = 70012
case: only the first two words, 3 + 4 = 7
  addi sp, sp, -16
  li t0, 3
  sw t0, 0(sp)
  li t0, 4
  sw t0, 4(sp)
  li t0, 5
  sw t0, 8(sp)
  mv a0, sp
  addi a1, sp, 8
  call sum_range
  addi sp, sp, 16
expect a0 = 7
case: empty range (p equals end) = 0
  addi sp, sp, -16
  li t0, 99
  sw t0, 0(sp)
  mv a0, sp
  mv a1, sp
  call sum_range
  addi sp, sp, 16
expect a0 = 0
case: p = 0xFF200000 is above end (unsigned), so there is nothing to add
  li a0, 0xFF200000
  mv a1, sp
  call sum_range
expect a0 = 0
case: s0 survives
  li s0, 5
  addi sp, sp, -16
  li t0, 1
  sw t0, 0(sp)
  mv a0, sp
  addi a1, sp, 4
  call sum_range
  addi sp, sp, 16
expect s0 = 5
~~~
~~~solution
sum_range:
  li   t0, 0           # total = 0
sr_loop:
  bgeu a0, a1, sr_done # p >= end (unsigned): stop
  lw   t1, 0(a0)       # *p
  add  t0, t0, t1      # total += *p
  addi a0, a0, 4       # p++ for an int *
  j    sr_loop
sr_done:
  mv   a0, t0
  ret
~~~
```

## Step 5: Put it together: swap

`void swap(int *a, int *b)` swaps the numbers in two of the caller's boxes. It needs both pointers, a `lw` from each box and a `sw` into each, crossed over. Every use of `&`, `*` and `p + 1` in a C program compiles to the pieces you have just written: an address in a register, `lw`/`sw`/`lbu` with an offset, and an `addi` of the element size.

One case catches careless code: `swap(&x, &x)`, both pointers at the *same* box. The swap must leave the number as it was. (A swap trick that works on the numbers directly with XOR instead zeroes the box in this case, which is a real C bug.)

```code
title: swap(int *a, int *b)
lang: riscv
hint: Press Check. The starter does nothing, so the words never change.
hint: Read both words into two different `t` registers before writing either. Then write each one into the *other* box.
hint: `lw t0, 0(a0)`, `lw t1, 0(a1)`, `sw t1, 0(a0)`, `sw t0, 0(a1)`, `ret`.
Write `swap(a, b)`: the pointers are in `a0` and `a1`. After the call each box holds what the other held. Two pointers to the same word must leave it unchanged.

~~~starter
swap:
  ret
~~~
~~~check
case: swap(first, second) with 7 and 9
  addi sp, sp, -16
  li t0, 7
  sw t0, 0(sp)
  li t0, 9
  sw t0, 4(sp)
  mv a0, sp
  addi a1, sp, 4
  call swap
  lw a2, 0(sp)
  lw a3, 4(sp)
  addi sp, sp, 16
expect a2 = 9
expect a3 = 7
case: swap(first, second) with -1 and 5
  addi sp, sp, -16
  li t0, -1
  sw t0, 0(sp)
  li t0, 5
  sw t0, 4(sp)
  mv a0, sp
  addi a1, sp, 4
  call swap
  lw a2, 0(sp)
  lw a3, 4(sp)
  addi sp, sp, 16
expect a2 = 5
expect a3 = 0xFFFFFFFF
case: swap(x, x) leaves x as 7
  addi sp, sp, -16
  li t0, 7
  sw t0, 0(sp)
  mv a0, sp
  mv a1, sp
  call swap
  lw a2, 0(sp)
  addi sp, sp, 16
expect a2 = 7
case: s0 survives
  li s0, 5
  addi sp, sp, -16
  sw zero, 0(sp)
  sw zero, 4(sp)
  mv a0, sp
  addi a1, sp, 4
  call swap
  addi sp, sp, 16
expect s0 = 5
~~~
~~~solution
swap:
  lw t0, 0(a0)         # t0 = *a
  lw t1, 0(a1)         # t1 = *b
  sw t1, 0(a0)         # *a = old *b
  sw t0, 0(a1)         # *b = old *a
  ret
~~~
```

## Recap

- A compiler emits the patterns from Module 5: an `if` or loop branches on the *opposite* test, and the C types pick signed (`bge`) or unsigned (`bgeu`).
- It also folds constants (`2 + 3` becomes 5) and unrolls loops whose count it knows. A count that arrives at run time needs a real loop.
- A C pointer is an address in a register. `*p` is `lw 0(reg)`, `*p = v` is `sw 0(reg)`.
- `p + 1` adds the element size: 1 for `char *`, 2 for `uint16_t *`, 4 for `int *`. The load width follows the type too.
- `swap` is all of this together, and the same-pointer case shows that reading both values *before* writing matters.
