# Memory is a numbered list of bytes: lw and sw

```video
P2oFPtdDgTg | DDCA Ch6 - Part 4: RISC-V Memory Instructions · Sarah Harris · 6 min
```

By the end of this lesson you can read and write words in memory with `lw` and `sw`, give a program its own table of numbers with `.data` and `.word`, and say why the address of the next word goes up by 4.

## Step 1: Every byte has its own address

Registers are fast but few: 32 registers of 4 bytes is only 128 bytes. A program also needs room for tables, text and more, so a computer has a big **memory** next to the registers. It is slower, but it holds millions of bytes.

You have already built memory as an array where an address picks one row ([Memory arrays: rows, columns and bit cells](#/m4-mem-1), [RAM and ROM in SystemVerilog](#/m4-mem-2)). SimpleCPU's `LOAD rA, [rB]` took the address from a register ([LOAD, STORE and the output register](#/m5-cpu-3)). In those memories one address picked one whole row. SimpleCPU's rows were 8 bits wide, so there one address was one byte.

RISC-V works on 32-bit words, but it still gives every **byte** its own address. A word is 4 bytes ([Bytes, words and big powers of two](#/m1-num-4)), so one word uses four addresses in a row. The address of a word is the address of its first byte.

```text
 byte address   what is there
  12 13 14 15   word 3
   8  9 10 11   word 2
   4  5  6  7   word 1
   0  1  2  3   word 0

 word number:   0   1   2   3   ...   n
 its address:   0   4   8   12  ...   4 * n
```

The same fact explains why the program counter of a RISC-V CPU counts up by 4: each instruction is one word.

```quiz
Why do the addresses of consecutive words go 0, 4, 8, 12 and not 0, 1, 2, 3?

- [ ] The memory can only be read once every fourth clock cycle, so the address numbers skip ahead by four. :: Timing has nothing to do with it. The numbers are positions of bytes, not times.
- [ ] The addresses are written in hex, and hex counting naturally goes up in steps of four for each word. :: Hex counts 0, 1, 2, 3 just like decimal. A step of 4 is the same in any number base.
- [x] Each byte has its own address and a word is 4 bytes, so the next one starts 4 on.
- [ ] The first three addresses of every word are reserved for the CPU, and only the fourth one holds data. :: No byte is reserved. All four bytes at those addresses hold the word's data.

> Memory is a list of bytes numbered 0, 1, 2, ... A word covers four bytes, so word 0 uses addresses 0 to 3, and word 1 starts at 4. Word n starts at 4n.
```

Based on Lecture 13 (Oct 22):

```quiz
In a byte-addressed memory, word number 2 is at byte address 8. What is the byte address of word number 10? Type it in decimal.

= 40
hint: Each word takes 4 addresses.
hint: Multiply the word number by 4.

> 10 * 4 = 40, which is 0x28 in hex. The address is the word number times 4, because each word before it used 4 byte addresses.
```

## Step 2: `lw`: load a word

```asm
lw rd, offset(base)    # rd = the word at address (base + offset)
```

`lw` means "load word". As in `add`, the **destination** `rd` comes first. The address is built from two parts: `base` is a register that holds an address, and `offset` is a number of **bytes** added to it. The register `base` is only read, never changed.

The textbook picture (Lecture 13, Oct 22) has a memory with these words:

```text
 byte address   word
  12            0x40F30788
   8            0x01EE2842
   4            0xF2F1AC07
   0            0xABCDEF78
```

`lw s3, 8(zero)` uses the register `zero` as the base, so the address is 0 + 8 = 8, and `s3` becomes 0x01EE2842. (In the code boxes, address 8 is not real memory, so `8(zero)` would stop with an error. Step 3 shows how a program gets real addresses.)

Because the offset counts bytes, the third word of a table (word 2) is at offset **8**, not 2. The offset is a 12-bit signed number, the same range as `addi` ([Constants: addi, li, mv and lui](#/m5-rv-2)): -2048 to 2047. A word must start at a multiple of 4. A word read from address 2 would stop the simulator with an "address not aligned" error. [Bytes, sign extension and little-endian](#/m5-mem-2) shows why.

```quiz
`s0` holds the address 0x1000. The instruction `lw t1, 12(s0)` runs. Which word is read, and what happens to `s0`?

- [ ] The word at 0x1030, because an offset of 12 means skip twelve whole words of the table. :: The offset counts bytes. Twelve bytes is three words, not twelve words.
- [x] The word at 0x100C, which is word 3 of the table. `s0` still holds 0x1000.
- [ ] The word at 0x100C, and afterwards `s0` is updated to hold 0x100C, the address it just read. :: `lw` only writes its destination register, `t1`. The base register is read and never changed.
- [ ] The word at 0x1012, because 12 is added to 0x1000 as if it were written in hex. :: The 12 in the instruction is decimal. In hex it is 0xC, so the address is 0x100C.

> The address is s0 + 12 = 0x1000 + 0xC = 0x100C, the start of word 3 (3 * 4 = 12). Only `t1` is written.
```

In the next two blocks the check builds a table of words in memory and gives you its address in `a0`. Its setup lines use `sw` (Step 4) and the stack pointer `sp` (a later unit). You don't need to read them: just treat `a0` as the address of the table.

```code
title: Word number 2
lang: riscv
hint: Word 2 starts 2 * 4 = 8 bytes after the start.
hint: The base register is `a0`, and the result goes back in `a0`.
hint: `lw a0, 8(a0)` and then `ret`.
Write `word2`: `a0` is the address of a table of words. Return word number 2 of the table in `a0`.

~~~starter
word2:
  ret
~~~
~~~check
case: word2 of 11, 22, 33, 44
  addi sp, sp, -16
  li t0, 11
  sw t0, 0(sp)
  li t0, 22
  sw t0, 4(sp)
  li t0, 33
  sw t0, 8(sp)
  li t0, 44
  sw t0, 12(sp)
  mv a0, sp
  call word2
expect a0 = 33
case: word2 of 7, 8, -9, 0
  addi sp, sp, -16
  li t0, 7
  sw t0, 0(sp)
  li t0, 8
  sw t0, 4(sp)
  li t0, -9
  sw t0, 8(sp)
  sw zero, 12(sp)
  mv a0, sp
  call word2
expect a0 = -9
~~~
~~~solution
word2:
  lw a0, 8(a0)
  ret
~~~
```

```code
title: First plus last
lang: riscv
hint: Use two loads, into two different registers.
hint: The first word is at offset 0 and the fourth (word 3) is at offset 12.
hint: `lw t0, 0(a0)`, `lw t1, 12(a0)`, `add a0, t0, t1`, then `ret`.
Write `sum_ends`: `a0` is the address of a table of four words. Return word 0 plus word 3.

~~~starter
sum_ends:
  lw t0, 0(a0)
  mv a0, t0
  ret
~~~
~~~check
case: sum_ends of 10, 20, 30, 40
  addi sp, sp, -16
  li t0, 10
  sw t0, 0(sp)
  li t0, 20
  sw t0, 4(sp)
  li t0, 30
  sw t0, 8(sp)
  li t0, 40
  sw t0, 12(sp)
  mv a0, sp
  call sum_ends
expect a0 = 50
case: sum_ends of -5, 0, 0, 7
  addi sp, sp, -16
  li t0, -5
  sw t0, 0(sp)
  sw zero, 4(sp)
  sw zero, 8(sp)
  li t0, 7
  sw t0, 12(sp)
  mv a0, sp
  call sum_ends
expect a0 = 2
~~~
~~~solution
sum_ends:
  lw t0, 0(a0)
  lw t1, 12(a0)
  add a0, t0, t1
  ret
~~~
```

## Step 3: Data in a program: `.data`, `.word` and `la`

A real program can't know which numbers are free memory, so it asks the assembler to set some aside. Lines that start with a dot are **directives**: notes to the assembler, not instructions. Two of them switch sections:

- `.data` means "what follows is data to put in memory".
- `.text` means "what follows is instructions".

A **label** is a name followed by a colon. It stands for the address of whatever comes next. `.word` writes words, one after another, 4 bytes each.

```asm
.data
A:   .word 5, 3, -6, 19, 8, 12   # A is the address of the 5
.text
third:
  la t0, A        # t0 = the address of A
  lw a0, 8(t0)    # a0 = the word at A + 8 = -6
  ret
```

```text
 address    A+0   A+4   A+8   A+12   A+16   A+20
 word        5     3    -6     19     8      12
```

`la` means "load address". It puts the **address** of a label in a register, here the number where `A` starts. `li t0, 5` puts the number 5 itself in `t0`. The two look alike and do very different things: `la` gives you where the data is, and `lw` then reads it.

Why not write the address as a number, like the lecture's 0x100? The simulator puts `.data` at 0x10010000, the course servers put it somewhere else, and 0x100 may not be memory at all. With a label the assembler fills in the right number for whatever machine it runs on.

```quiz
A is as above. After `la t0, A`, what does `t0` hold, and what does `lw a0, 4(t0)` put in `a0`?

- [ ] `t0` holds 5, the first value of A, and `a0` becomes 3. :: `la` never reads memory. It only puts an address in the register. Reading is `lw`'s job.
- [ ] `t0` holds the address where A starts, and `a0` becomes -6. :: Offset 4 is word 1, which is 3. Offset 8 would be word 2.
- [ ] `t0` holds the address where A starts, and `a0` becomes 5. :: Offset 0 would read the 5. Offset 4 skips one word.
- [x] `t0` holds the address where A starts, and `a0` becomes 3.

> `la t0, A` makes `t0` the address of the 5. `lw a0, 4(t0)` reads the word 4 bytes later, which is the 3.
```

```quiz
A Lecture 14 (Oct 27) slide has `li t5, 0x100` to point at an array. Why do the code boxes use `la` with a label instead?

- [x] The data's address depends on the machine, so a label lets the assembler fill in the real number.
- [ ] `la` runs faster than `li` because it skips the register file and goes straight to the memory. :: Both write a register in one step. The reason is which number goes in.
- [ ] A label makes the memory read-only, so the data under it can't be damaged by a later store. :: A label is only a name for an address. Data under it can still be written.
- [ ] Large constants like 0x10010000 can't be put in a register, so the address has to come from a label. :: Large numbers are fine (`li` handles any 32-bit value). The problem is that you can't know the address.

> You can't know where the assembler will place `.data`. Writing `la t0, A` lets it put the real address in for you, on any machine.
```

```code
title: Third entry
lang: riscv
hint: First get the address of the table into a register.
hint: `la` loads the address of `A`. The third entry is word 2.
hint: `la t0, A`, `lw a0, 8(t0)`, then `ret`.
Write `third`: return the third value of the table `A`. The table is given in the starter.

~~~starter
.data
A:   .word 5, 3, -6, 19, 8, 12
.text
third:
  ret
~~~
~~~check
case: third() = -6
  call third
expect a0 = 0xFFFFFFFA
~~~
~~~solution
.data
A:   .word 5, 3, -6, 19, 8, 12
.text
third:
  la t0, A
  lw a0, 8(t0)
  ret
~~~
```

```code
title: Difference of two entries
lang: riscv
hint: Two entries means two loads into two registers.
hint: Word 3 is at offset 12 and word 1 is at offset 4. `sub` subtracts.
hint: `la t0, A`, `lw t1, 12(t0)`, `lw t2, 4(t0)`, `sub a0, t1, t2`, then `ret`.
Write `diff31`: return `A[3] - A[1]`, where `A[n]` means word number n of `A`.

~~~starter
.data
A:   .word 5, 3, -6, 19, 8, 12
.text
diff31:
  la t0, A
  lw a0, 12(t0)
  ret
~~~
~~~check
case: diff31() = 16
  call diff31
expect a0 = 16
~~~
~~~solution
.data
A:   .word 5, 3, -6, 19, 8, 12
.text
diff31:
  la t0, A
  lw t1, 12(t0)
  lw t2, 4(t0)
  sub a0, t1, t2
  ret
~~~
```

## Step 4: `sw`: store a word

```asm
sw rs2, offset(base)    # the word at address (base + offset) = rs2
```

`sw` means "store word". It copies a register **into** memory. Notice the order: the register comes first, as in `lw`, but this time it is a **source**, the value to write. There is no destination register. The destination is memory. This is SimpleCPU's `STORE rA, [rB]` again: both registers are only read ([LOAD, STORE and the output register](#/m5-cpu-3)).

The textbook example (Lecture 13): if `t6` holds 0xAABBCCDD, then `sw t6, 0x10(zero)` writes that value into the word at address 16. (The slide says `t7`, a slip: the temporaries go only from `t0` to `t6`.) With a label:

```asm
la t0, A          # t0 = address of A
li t1, 99
sw t1, 4(t0)      # A becomes 5, 99, -6, 19, 8, 12
```

Only the word at A + 4 changes. Its old value (the 3) is lost, and `t1` is unchanged.

```quiz
Which line copies the value in `t1` into the word at the address `t0 + 8`?

- [ ] `sw 8(t0), t1` :: The register goes first, then the `offset(base)` part. The assembler rejects this order.
- [ ] `lw t1, 8(t0)` :: That does the opposite. It copies the word from memory into `t1`.
- [x] `sw t1, 8(t0)`
- [ ] `sw t0, 8(t1)` :: The roles are swapped. This writes the value of `t0` into the word at address `t1 + 8`.

> `sw` takes the value register first and the address as `offset(base)`. The memory word at `t0 + 8` receives a copy of `t1`.
```

In both blocks below, after your function runs the check reads the table from memory to see what it did.

```code
title: Set the second entry
lang: riscv
hint: The value arrives in `a0`. The target is word 1, at offset 4.
hint: Get the address of `A` into a register first with `la`.
hint: `la t0, A`, `sw a0, 4(t0)`, then `ret`.
Write `set1`: store the value in `a0` into word 1 of the table `A`. It returns nothing.

~~~starter
.data
A:   .word 5, 3, -6, 19, 8, 12
.text
set1:
  la t0, A
  sw a0, 0(t0)
  ret
~~~
~~~check
case: set1(99)
  li a0, 99
  call set1
  la t0, A
  lw a1, 4(t0)
  lw a2, 0(t0)
expect a1 = 99
expect a2 = 5
case: set1(-1)
  li a0, -1
  call set1
  la t0, A
  lw a1, 4(t0)
  lw a2, 8(t0)
expect a1 = 0xFFFFFFFF
expect a2 = 0xFFFFFFFA
~~~
~~~solution
.data
A:   .word 5, 3, -6, 19, 8, 12
.text
set1:
  la t0, A
  sw a0, 4(t0)
  ret
~~~
```

```code
title: Copy the last entry to the front
lang: riscv
hint: A word can't go from memory to memory in one step. Load it into a register, then store it.
hint: The last entry is word 5, at offset 20. The front is offset 0.
hint: `la t0, A`, `lw t1, 20(t0)`, `sw t1, 0(t0)`, then `ret`.
Write `lastfirst`: copy the last word of `A` (word 5) over word 0. Leave every other word alone.

~~~starter
.data
A:   .word 5, 3, -6, 19, 8, 12
.text
lastfirst:
  la t0, A
  lw t1, 20(t0)
  ret
~~~
~~~check
case: lastfirst()
  call lastfirst
  la t0, A
  lw a1, 0(t0)
  lw a2, 20(t0)
  lw a3, 4(t0)
expect a1 = 12
expect a2 = 12
expect a3 = 3
~~~
~~~solution
.data
A:   .word 5, 3, -6, 19, 8, 12
.text
lastfirst:
  la t0, A
  lw t1, 20(t0)
  sw t1, 0(t0)
  ret
~~~
```

## Step 5: Put it together

Swapping two values in memory needs both of them in registers before you write either back. If you stored first, the old value would be lost.

```text
 memory:       A[0] = 5      A[1] = 3
 load:         t1 = 5        t2 = 3
 store:        A[0] = t2     A[1] = t1
 memory now:   A[0] = 3      A[1] = 5
```

```code
title: Swap the first two entries
lang: riscv
hint: Load A[0] and A[1] into two different registers first.
hint: Then store each one into the other's place. After the swap, return the new A[0] in `a0` and the new A[1] in `a1`.
hint: `lw t1, 0(t0)`, `lw t2, 4(t0)`, `sw t2, 0(t0)`, `sw t1, 4(t0)`, `mv a0, t2`, `mv a1, t1`, `ret`.
Write `swap01`: swap word 0 and word 1 of the table `A` in memory. Then return the new word 0 in `a0` and the new word 1 in `a1`. Leave every other word alone.

~~~starter
.data
A:   .word 5, 3, -6, 19, 8, 12
.text
swap01:
  la t0, A
  lw t1, 0(t0)
  lw t2, 4(t0)
  sw t2, 0(t0)
  ret
~~~
~~~check
case: swap01() once
  call swap01
  la t0, A
  lw a2, 0(t0)
  lw a3, 4(t0)
  lw a4, 8(t0)
expect a0 = 3
expect a1 = 5
expect a2 = 3
expect a3 = 5
expect a4 = 0xFFFFFFFA
case: swap01() twice puts them back
  call swap01
  call swap01
  la t0, A
  lw a2, 0(t0)
  lw a3, 4(t0)
expect a0 = 5
expect a1 = 3
expect a2 = 5
expect a3 = 3
~~~
~~~solution
.data
A:   .word 5, 3, -6, 19, 8, 12
.text
swap01:
  la t0, A
  lw t1, 0(t0)
  lw t2, 4(t0)
  sw t2, 0(t0)
  sw t1, 4(t0)
  mv a0, t2
  mv a1, t1
  ret
~~~
```

## Recap

- Memory is a list of bytes, each with its own address. A word uses 4 addresses, so word n starts at 4n.
- `lw rd, offset(base)` copies the word at base + offset into `rd`. `sw rs2, offset(base)` copies `rs2` into memory. The offset counts bytes.
- `.data` starts the data section, a label names an address, and `.word` fills words. `.text` goes back to instructions.
- `la t0, A` puts the address of `A` in `t0`. `li t0, 5` puts the number 5. Use labels, never typed-in addresses.
- A word moves between memory and a register only through `lw` and `sw`, so a swap needs both values in registers before writing.
