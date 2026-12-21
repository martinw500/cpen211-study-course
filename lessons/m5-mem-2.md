# Bytes, sign extension and little-endian

```video
NcaiHcBvDR4 | Endianness Explained With an Egg - Computerphile · Computerphile · 11 min
```

By the end of this lesson you can load and store single bytes with `lb`, `lbu` and `sb`, say which byte of a word sits at the lowest address, and explain why a word has to start at a multiple of 4.

## Step 1: Which byte goes first? Little-endian

A word is 4 bytes, and it takes four addresses ([Memory is a numbered list of bytes: lw and sw](#/m5-mem-1)). But which of the four bytes of the number goes at the lowest address? There are two answers, and RISC-V picks the **little-endian** one: the *little end* of the number, its least significant byte, goes at the lowest address.

[Bytes, words and big powers of two](#/m1-num-4) named the most and least significant byte and said two machines "can disagree about which end comes first". This is that disagreement.

```text
 the word 0x12345678 stored at address 0, little-endian:

 address:   3      2      1      0
 byte:      0x12   0x34   0x56   0x78
            most significant      least significant
            (highest address)     (lowest address)
```

Read the digits of 0x12345678 from the right: the last two (`78`) land first, at address 0. The word's own address is 0, the address of its lowest byte.

The other order, **big-endian**, puts 0x12 at address 0. The names come from Gulliver's Travels, where two kingdoms fight over which end of a boiled egg to crack. Neither order is better. It only matters when two machines share data. RISC-V and x86 are little-endian.

The next two blocks use only the shifts and masks from [Bits: logic and shift instructions](#/m5-rv-3). They compute which byte lands at which address.

```code
title: The byte at the lowest address
lang: riscv
hint: The lowest address holds the least significant byte, the last two hex digits.
hint: An AND with a mask keeps only the bits you want. Eight bits is 0xFF.
hint: `andi a0, a0, 0xFF` and then `ret`.
Write `lowbyte`: `a0` is a word. Return the byte a little-endian machine would store at the word's **lowest** address, as a number from 0 to 255.

~~~starter
lowbyte:
  ret
~~~
~~~check
case: lowbyte(0x12345678) = 0x78
  li a0, 0x12345678
  call lowbyte
expect a0 = 0x78
case: lowbyte(0xABCDEF01) = 0x01
  li a0, 0xABCDEF01
  call lowbyte
expect a0 = 0x01
~~~
~~~solution
lowbyte:
  andi a0, a0, 0xFF
  ret
~~~
```

```code
title: The byte at the highest address
lang: riscv
hint: The highest address (3) holds the most significant byte, the first two hex digits.
hint: Shift right by 24 bits. Use the shift that fills the top with zeros.
hint: `srli a0, a0, 24` and then `ret`.
Write `highbyte`: `a0` is a word. Return the byte a little-endian machine would store at the word's **highest** address (word address + 3), as a number from 0 to 255.

~~~starter
highbyte:
  srai a0, a0, 24
  ret
~~~
~~~check
case: highbyte(0x12345678) = 0x12
  li a0, 0x12345678
  call highbyte
expect a0 = 0x12
case: highbyte(0xF0000001) = 0xF0
  li a0, 0xF0000001
  call highbyte
expect a0 = 0xF0
~~~
~~~solution
highbyte:
  srli a0, a0, 24
  ret
~~~
```

```quiz
A little-endian machine stores the word 0xA1B2C3D4 starting at address 100. Which byte is at address 102? Type two hex digits.

= B2
= 0xB2
hint: Address 100 holds the least significant byte, D4. Count up from there.
hint: 100 holds D4, 101 holds C3.

> Little-endian fills addresses 100, 101, 102, 103 with D4, C3, B2, A1. A big-endian machine would put A1, B2, C3, D4 there, and address 102 would hold C3.
```

## Step 2: `lb` and `lbu`: load one byte

```asm
lb  rd, offset(base)    # rd = the byte at base + offset, sign-extended
lbu rd, offset(base)    # rd = the byte at base + offset, zero-extended
```

`lb` means "load byte". It reads just one byte, so any address is fine (there is no multiple-of-4 rule). But a register holds 32 bits, so the load has to fill the top 24 bits. That is [sign and zero extension](#/m1-sign-5), done by the load itself:

- `lb` copies bit 7 of the byte into the top 24 bits (sign extension). The byte is read as a signed number.
- `lbu` ("load byte unsigned") fills the top 24 bits with zeros. The byte is read as 0 to 255.

Example with the table from last lesson, `A: .word 5, 3, -6, 19, 8, 12`, after `la t1, A`. The word -6 is 0xFFFFFFFA, and its lowest byte, at A + 8, is 0xFA = 1111 1010:

```text
 lb  t0, 8(t1)   ->  t0 = 0xFFFFFFFA = -6    (bit 7 is 1, so the top is all 1s)
 lbu t0, 8(t1)   ->  t0 = 0x000000FA = 250   (the top is all 0s)
```

Two more instructions, in one line: `lh` and `lhu` load a 2-byte **halfword** the same two ways, and `sh` stores one. Their addresses must be multiples of 2.

```quiz
The memory byte at some address is 0x80. After `lb t0, 0(a0)` and `lbu t1, 0(a0)`, what are `t0` and `t1`?

- [ ] Both are 128, because it is the same byte. :: The memory byte is the same, but the extension is not. `lb` sees bit 7 as a sign bit and fills the top with 1s.
- [x] `t0` = -128 (0xFFFFFF80) and `t1` = 128 (0x00000080).
- [ ] Both are -128, because the top bit is 1. :: Only `lb` treats the top bit as a sign. `lbu` always fills with zeros.
- [ ] `t0` = 128 and `t1` = -128, because `u` means upside down. :: `u` means unsigned. The unsigned load can never give a negative number.

> 0x80 = 1000 0000, so bit 7 is 1. `lb` copies that 1 into the top 24 bits and gives 0xFFFFFF80 = -128. `lbu` zero-extends and gives 128.
```

In the next two blocks, `W: .word 0xF2A1B3C4` is stored little-endian, so address W holds C4, W + 1 holds B3, W + 2 holds A1 and W + 3 holds F2.

```code
title: The top byte, unsigned
lang: riscv
hint: The most significant byte, F2, is at W + 3.
hint: `lbu` gives a number from 0 to 255.
hint: `la t0, W`, `lbu a0, 3(t0)`, then `ret`.
Write `topbyte`: return the byte at address W + 3 as an unsigned number.

~~~starter
.data
W:   .word 0xF2A1B3C4
.text
topbyte:
  la t0, W
  lw a0, 0(t0)
  ret
~~~
~~~check
case: topbyte() = 0xF2
  call topbyte
expect a0 = 0xF2
~~~
~~~solution
.data
W:   .word 0xF2A1B3C4
.text
topbyte:
  la t0, W
  lbu a0, 3(t0)
  ret
~~~
```

```code
title: A byte as a signed number
lang: riscv
hint: The byte at W + 1 is B3. Bit 7 is 1, so as a signed byte it is negative.
hint: Use the load that sign-extends.
hint: `la t0, W`, `lb a0, 1(t0)`, then `ret`.
Write `signed1`: return the byte at address W + 1 as a **signed** number, so the register holds a negative number.

~~~starter
.data
W:   .word 0xF2A1B3C4
.text
signed1:
  la t0, W
  lbu a0, 1(t0)
  ret
~~~
~~~check
case: signed1() = -77 (0xFFFFFFB3)
  call signed1
expect a0 = 0xFFFFFFB3
~~~
~~~solution
.data
W:   .word 0xF2A1B3C4
.text
signed1:
  la t0, W
  lb a0, 1(t0)
  ret
~~~
```

## Step 3: `sb`, and big against little

```asm
sb rs2, offset(base)    # the byte at base + offset = the low 8 bits of rs2
```

`sb` ("store byte") writes the lowest 8 bits of the register into **one** byte and leaves its three neighbours alone. Say `buf` holds the word 0x11223344, so its bytes are 44, 33, 22, 11 from address `buf` upwards. Now `t1` holds 0xAB:

```asm
la t0, buf
sb t1, 1(t0)       # byte 1 becomes AB
```

| address: | buf+3 | buf+2 | buf+1 | buf+0 |  |
|---|---|---|---|---|---|
| before: | 0x11 | 0x22 | 0x33 | 0x44 | word = 0x11223344 |
| after sb: | 0x11 | 0x22 | 0xAB | 0x44 | word = 0x1122AB44 |

On a big-endian machine, `buf + 1` holds 0x22 (the second byte from the left of 0x11223344), so the same `sb` would give 0x11AB3344. Same instruction, different word: that is why byte order matters as soon as you touch single bytes.

```code
title: Replace byte 1
lang: riscv
hint: The value arrives in `a0`, and `sb` stores only its lowest 8 bits.
hint: Byte 1 is at `buf + 1`, so the offset is 1.
hint: `la t0, buf`, `sb a0, 1(t0)`, then `ret`.
Write `put1`: store the lowest byte of `a0` into byte 1 of the word `buf`. The other three bytes must stay as they are.

~~~starter
.data
buf: .word 0x11223344
.text
put1:
  la t0, buf
  sb a0, 0(t0)
  ret
~~~
~~~check
case: put1(0xAB) gives 0x1122AB44
  li a0, 0xAB
  call put1
  la t0, buf
  lw a1, 0(t0)
expect a1 = 0x1122AB44
case: put1(0x1CD) stores only the low byte, 0x1122CD44
  li a0, 0x1CD
  call put1
  la t0, buf
  lw a1, 0(t0)
expect a1 = 0x1122CD44
~~~
~~~solution
.data
buf: .word 0x11223344
.text
put1:
  la t0, buf
  sb a0, 1(t0)
  ret
~~~
```

Based on Lecture 15 (Oct 29):

```quiz
On a RISC-V machine, `t0` holds 0x0A0B0C0D. The code runs `sw t0, 0(s1)` and then `lbu s2, 3(s1)`. What is `s2`?

- [ ] 0x0D, because the number is written into memory from its left end, one byte at a time. :: That is what a big-endian machine does. RISC-V puts the least significant byte, 0D, at the lowest address and 0A at the highest.
- [ ] 0x0A0B0C0D, because `sw` stored the whole word and `lbu` then reads it all back. :: `lbu` reads one byte and zero-fills the rest, so the answer can't be bigger than 255.
- [ ] 0x0B, because byte 3 means the third byte, counting the first byte of the word as 1. :: Offsets count from 0: bytes 0, 1, 2, 3. Byte 3 is the fourth byte. 0B is at offset 2.
- [x] 0x0A, because the most significant byte is at the highest address.

> The bytes sit as 0D, 0C, 0B, 0A at offsets 0, 1, 2, 3. Offset 3 holds 0x0A. A big-endian machine would give 0x0D.
```

```quiz
Why is the address of a word the same on big-endian and little-endian machines?

- [ ] Big-endian machines store the same bytes in the same places but count their addresses downward from the top of memory. :: Addresses count upward on both kinds of machine. Only the placement of the number's bytes differs.
- [ ] The CPU converts every address into little-endian form just before the memory sees it, so the two kinds of machine look the same. :: Nothing converts addresses. The order only decides which byte of a number lands in which address.
- [x] Both use the same four addresses and name the word by its lowest one. They only differ in which byte goes where.
- [ ] A word's address is stored in the most significant byte of the word on both kinds of machine, so it never changes. :: A word's address isn't stored inside the word. It is just the number of the lowest byte it uses.

> A word at address 8 covers 8, 9, 10 and 11 on both machines. Big-endian puts the most significant byte at 8. Little-endian puts the least significant byte at 8.
```

## Step 4: Alignment

A word must start at a multiple of 4, a halfword at a multiple of 2, and a byte can start anywhere. This is called **alignment**. `lw t0, 2(a0)` with `a0` a multiple of 4 breaks the rule, and the simulator stops with "Load address not aligned to word boundary".

The reason is physical. A memory is built as rows of four bytes that the address picks as one row ([Memory arrays: rows, columns and bit cells](#/m4-mem-1)). A word at address 8 is exactly row 2: one read. A word at address 2 would be half of row 0 and half of row 1: two reads, and then the halves have to be joined. Simple CPUs don't do that, so they treat it as an error. Some machines do allow it, slowly.

```text
 row 0 (addresses 0-3):   [ b0 ][ b1 ][ b2 ][ b3 ]
 row 1 (addresses 4-7):   [ b4 ][ b5 ][ b6 ][ b7 ]

 a word at 4:  b4 b5 b6 b7           one row, one read
 a word at 2:  b2 b3 | b4 b5         two rows, two reads
```

```code
title: Fix the offsets
lang: riscv
hint: The run stops with an alignment error. Offsets count bytes, not words.
hint: Word 1 is 1 * 4 bytes in and word 2 is 2 * 4 bytes in.
hint: Change the offsets to 4 and 8.
This function should return word 1 plus word 2 of the table whose address is in `a0`. It stops with an error instead. Fix it.

~~~starter
sum12:
  lw t0, 1(a0)
  lw t1, 2(a0)
  add a0, t0, t1
  ret
~~~
~~~check
case: sum12 of 10, 20, 30, 40 = 50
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
  call sum12
expect a0 = 50
case: sum12 of 1, 2, 3, 4 = 5
  addi sp, sp, -16
  li t0, 1
  sw t0, 0(sp)
  li t0, 2
  sw t0, 4(sp)
  li t0, 3
  sw t0, 8(sp)
  li t0, 4
  sw t0, 12(sp)
  mv a0, sp
  call sum12
expect a0 = 5
~~~
~~~solution
sum12:
  lw t0, 4(a0)
  lw t1, 8(a0)
  add a0, t0, t1
  ret
~~~
```

```quiz
`s0` holds 0x2000. Which of these instructions are legal, meaning the address is correctly aligned for that load? Select all.

- [x] `lw t0, 4(s0)`
- [ ] `lw t0, 6(s0)` :: The address is 0x2006, which is not a multiple of 4. A word can't start there.
- [x] `lh t0, 6(s0)`
- [ ] `lh t0, 3(s0)` :: The address is 0x2003, which is odd. A halfword needs a multiple of 2.
- [x] `lb t0, 3(s0)`
- [ ] `lw t0, 2(s0)` :: The address is 0x2002, which is not a multiple of 4.

> Words need a multiple of 4, halfwords a multiple of 2, and bytes any address. Here that makes `lw` at 4(s0) legal, `lh` at 6(s0) legal and `lb` at 3(s0) legal. The other three addresses break the rule.
```

```quiz
Why does hardware care whether a word starts at a multiple of 4?

- [x] An aligned word fills exactly one memory row, so one read gets it. A word at address 2 spans two rows.
- [ ] The CPU's adder can only add numbers that are multiples of 4, so every address it builds must be one. :: The adder adds any numbers. `addi t0, t0, 1` works, and a byte at address 5 is perfectly fine.
- [ ] Only multiples of 4 can be written in the 12-bit offset field of the instruction, so other offsets can't be encoded. :: Offsets 1, 2 and 3 fit in 12 bits. The rule comes from the memory's rows, not the instruction.
- [ ] Little-endian machines forbid words at other addresses, while big-endian machines allow them, so it is about byte order. :: The rule has nothing to do with byte order. Unaligned words are a problem on both.

> Memory rows are four bytes wide. A word at a multiple of 4 is one whole row. Anything else straddles two rows and needs two reads.
```

## Step 5: Put it together

Pick one byte out of a word by storing the word and reading one byte back. Because the machine is little-endian, byte `k` of the word is at address `buf + k`.

```figure
map
w = 0x12345678 stored at buf, little-endian
buf + 0 | 0x78 | k = 0
*buf + 1 | 0x56 | k = 1: lbu gives 0x56
buf + 2 | 0x34 | k = 2
buf + 3 | 0x12 | k = 3
```

The address changes with `k`, so you add `k` to the address in a register first, then load with offset 0. This is the same as `srli` and `andi` on the word, which is how you would check your answer by hand.

```code
title: Byte k of a word
lang: riscv
hint: Store the whole word with `sw`, then work out the address of byte k.
hint: Add `a1` to the address of `buf`, then use `lbu` with offset 0. Don't use `lb`: bytes of 0x80 and above would turn negative.
hint: `la t0, buf`, `sw a0, 0(t0)`, `add t0, t0, a1`, `lbu a0, 0(t0)`, then `ret`.
Write `getbyte`: `a0` is a word `w` and `a1` is `k`, from 0 to 3. Return byte `k` of `w` (byte 0 is the least significant) as an unsigned number. Store `w` in `buf` and read it back one byte at a time.

~~~starter
.data
buf: .word 0
.text
getbyte:
  la t0, buf
  sw a0, 0(t0)
  ret
~~~
~~~check
case: getbyte(0x12345678, 0) = 0x78
  li a0, 0x12345678
  li a1, 0
  call getbyte
expect a0 = 0x78
case: getbyte(0x12345678, 1) = 0x56
  li a0, 0x12345678
  li a1, 1
  call getbyte
expect a0 = 0x56
case: getbyte(0x12345678, 3) = 0x12
  li a0, 0x12345678
  li a1, 3
  call getbyte
expect a0 = 0x12
case: getbyte(0xF2A1B3C4, 3) = 0xF2 (not negative)
  li a0, 0xF2A1B3C4
  li a1, 3
  call getbyte
expect a0 = 0xF2
case: getbyte(-1, 2) = 0xFF
  li a0, -1
  li a1, 2
  call getbyte
expect a0 = 0xFF
case: getbyte(0x80, 0) = 0x80
  li a0, 0x80
  li a1, 0
  call getbyte
expect a0 = 0x80
~~~
~~~solution
.data
buf: .word 0
.text
getbyte:
  la t0, buf
  sw a0, 0(t0)
  add t0, t0, a1
  lbu a0, 0(t0)
  ret
~~~
```

## Recap

- RISC-V is **little-endian**: the least significant byte of a word is at the lowest address. The word's own address is the address of that byte.
- `lb` sign-extends the byte and `lbu` zero-extends it. `lh`/`lhu` do the same for 2-byte halfwords. `sb` and `sh` store the low 8 or 16 bits and leave the neighbours alone.
- Big-endian puts the most significant byte first. The word's address is the same on both, but a byte read at the same offset gives different values.
- Alignment: a word starts at a multiple of 4, a halfword at a multiple of 2. Memory rows are 4 bytes wide, so a word at any other address would need two reads, and the simulator stops with an error.
