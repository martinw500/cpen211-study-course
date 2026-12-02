# Course practice: memory

Questions from the course's own material, plus new ones, on everything in this unit: words and addresses, bytes and little-endian, and strings. Take your time and use the hints.

## Official questions

```quiz
From DDCA Exercise 6.4: Repeat Exercise 6.3 for the following strings. (Exercise 6.3 says: "Write the following strings using ASCII encoding. Write your final answers in hexadecimal.")

(a) Cool

Type the bytes with no spaces and no `0x`.

= 436F6F6C
= 436F6F6C00
hint: 'C' is 0x43. 'o' is 0x6F and 'l' is 0x6C.
hint: 'C' is 0x43 and 'c' would be 0x63, because capitals are 0x20 smaller.

> C o o l is 43 6F 6F 6C. If you add the final 0 byte of a C string, it is 436F6F6C00.
```

```quiz
From DDCA Exercise 6.4: Repeat Exercise 6.3 for the following strings.

(b) RISC-V

Type the bytes with no spaces and no `0x`. The hyphen is a character too.

= 524953432D56
= 524953432D5600
hint: 'R' is 0x52, 'I' is 0x49, 'S' is 0x53, 'C' is 0x43 and 'V' is 0x56.
hint: The hyphen '-' is 0x2D, between the 'C' and the 'V'.

> R I S C - V is 52 49 53 43 2D 56: six characters, six bytes. The hyphen sits in the ASCII table at 0x2D, just before the '.' (0x2E).
```

```quiz
From DDCA Exercise 6.5: Show how the strings in Exercise 6.3 are stored in a byte-addressable memory starting at memory address 0x004F05BC. The first character of the string is stored at the lowest byte address (in this case, 0x004F05BC). Clearly indicate the memory address of each byte.

Do it for string (a), `hello there`, ending with its 0 byte (see [Text is bytes: ASCII and strings](#/m5-mem-3)). Which byte is at address 0x004F05C2? Type two hex digits.

= 74
= 0x74
hint: The first character, 'h', is at 0x004F05BC. Count up from there: 'e' is at BD, 'l' at BE.
hint: Address 0x004F05C2 is 6 bytes after the first one, so it holds the seventh character, counting the space.

> From 0x004F05BC the bytes are h(BC) e(BD) l(BE) l(BF) o(C0) space(C1) t(C2) h(C3) e(C4) r(C5) e(C6) 00(C7). The byte at C2 is 't' = 0x74.
```

```quiz
Same memory as Exercise 6.5 (string (a), `hello there`, starting at 0x004F05BC). A little-endian machine runs `lw` on the word at address 0x004F05C0. What does the register hold? Type 8 hex digits.

= 6874206F
= 0x6874206F
hint: The word covers addresses C0, C1, C2 and C3. They hold 'o', space, 't', 'h'.
hint: Little-endian: the byte at the lowest address, C0, is the least significant, so it goes last.

> The bytes at C0 to C3 are 6F, 20, 74, 68. The lowest address is the least significant byte, so the register holds 0x6874206F. The textbook's solution table shows this same word with "68 74 20 6F" from the most significant byte down.
```

From Lecture 13 (Oct 22), with the table of words on the slide. A word's bytes are stored little-endian, so the bytes of address 0 to 7 are shown below (RARS would stop at an unaligned `lw`, so this question is for machines that allow one):

```text
 byte address:   7    6    5    4    3    2    1    0
 byte:           F2   F1   AC   07   AB   CD   EF   78
                 word 1 = 0xF2F1AC07  word 0 = 0xABCDEF78
```

```quiz
From Lecture 13 (Oct 22): Unaligned access: word address is not multiple of 4. `lw t1, 2(zero)` reads 0xAC_07_AB_CD. That is Little-Endian, what if it was Big-Endian?

Use the same words as above, and now store each word big-endian. Type 8 hex digits.

= EF78F2F1
= 0xEF78F2F1
hint: Big-endian puts the most significant byte of each word at the lowest address. Word 0 is AB CD EF 78 from address 0, and word 1 is F2 F1 AC 07 from address 4.
hint: The load reads addresses 2, 3, 4, 5. The byte at address 2 is the most significant one in the register.

> Big-endian memory is AB CD EF 78 F2 F1 AC 07 from address 0. Addresses 2 to 5 hold EF, 78, F2, F1, and the first of them is the most significant byte, so t1 = 0xEF78F2F1.
```

```quiz
In the little-endian result 0xAC07ABCD, where do the bytes AC and 07 come from?

- [ ] The two highest bytes of the word at address 0, found at addresses 3 and 2, which hold AB and CD. :: Those hold AB and CD. They are the lower half of the result, at the end.
- [ ] The bytes at addresses 6 and 7, because the load starts at 2 and reads upward for four whole bytes. :: The load reads four bytes: addresses 2, 3, 4 and 5. Addresses 6 and 7 are not touched.
- [ ] The CPU makes them up with zeros, because the word was not aligned and part of it does not exist. :: Nothing is invented. An unaligned load simply reads four real bytes, starting at an odd position.
- [x] The low bytes of the word at 4, at addresses 5 and 4. The load reaches into the next word.

> The load reads addresses 2, 3, 4 and 5: CD, AB, 07, AC. The byte at the highest address (5, holding AC) is the most significant byte of the register, and the byte at 2 (CD) is the least. That gives 0xAC07ABCD.
```

From Lecture 15 (Oct 29), the big-endian and little-endian example. The slide says:

> Suppose t0 initially contains 0x23456789. After following code runs on big-endian system, what value is s0? In a little-endian system?

```asm
sw t0, 0(zero)
lb s0, 1(zero)
```

The slide asks two things, so here they are split into two questions.

```quiz
The slide's first part: on a **big-endian** system, what value is s0? Type the byte in hex, two digits.

= 45
= 0x45
= 0x00000045
hint: Big-endian puts the most significant byte of 0x23456789 at the lowest address.
hint: Address 0 holds 23, address 1 holds 45.

> Big-endian writes 23 45 67 89 at addresses 0 to 3. The byte at address 1 is 0x45, and `lb` extends it to 0x00000045.
```

```quiz
The slide's second part: the same code with t0 = 0x23456789 on a **little-endian** system. What value is s0? Type the byte in hex, two digits.

= 67
= 0x67
= 0x00000067
hint: Little-endian puts the least significant byte, 0x89, at the lowest address.
hint: Address 0 holds 89, address 1 holds 67.

> Little-endian writes 89 67 45 23 at addresses 0 to 3. The byte at address 1 is 0x67, and since bit 7 is 0, `lb` gives 0x00000067.
```

```code
title: Adding six words in a row
lang: riscv
hint: The starter does the first load and add. Each other word is a load from the next offset, then an add.
hint: Offsets go 0, 4, 8, 12, 16, 20. Only `t1` keeps the running sum, and `a0` must end up with it.
hint: Repeat `lw t2, 4(t5)` and `add t1, t1, t2`, then 8, 12, 16 and 20. Finish with `mv a0, t1` and `ret`.
Based on Lecture 14 (Oct 27) (the slide's array is "located in memory at address 0x100" and the sum goes in t1; here the array has a label and the sum goes in a0): array `A[*] = { 5, 3, -6, 19, 8, 12 }`. Add up all elements of the array. Write the straight-line version, six `lw` and `add` pairs, with no loop.

~~~starter
.data
A:   .word 5, 3, -6, 19, 8, 12
.text
sum6:
  li   t1, 0
  la   t5, A
  lw   t2, 0(t5)
  add  t1, t1, t2
  mv   a0, t1
  ret
~~~
~~~check
case: sum6() = 41
  call sum6
expect a0 = 41
~~~
~~~solution
.data
A:   .word 5, 3, -6, 19, 8, 12
.text
sum6:
  li   t1, 0
  la   t5, A
  lw   t2, 0(t5)
  add  t1, t1, t2
  lw   t2, 4(t5)
  add  t1, t1, t2
  lw   t2, 8(t5)
  add  t1, t1, t2
  lw   t2, 12(t5)
  add  t1, t1, t2
  lw   t2, 16(t5)
  add  t1, t1, t2
  lw   t2, 20(t5)
  add  t1, t1, t2
  mv   a0, t1
  ret
~~~
```

## New questions

```quiz
Based on Lecture 15 (Oct 29), the loads: a byte in memory holds 0xC8, which is 200. You want 200 in a register so you can add it to a running total. Which load do you use?

- [ ] `lb`, because it loads the byte as it is and `lbu` clears the top bit. :: `lb` sign-extends. The `u` in `lbu` means unsigned, and it is `lb` that treats bit 7 as a sign.
- [x] `lbu`: it gives 200, while `lb` gives -56 because bit 7 is 1.
- [ ] Either one, because both give 200 for any byte that fits in 8 bits. :: They agree only for bytes below 0x80. From 0x80 up they differ.
- [ ] `lbu`, because `lb` stops with an error for numbers above 127. :: `lb` loads fine. It just reads 0xC8 as -56.

> 0xC8 = 1100 1000. `lbu` fills the top 24 bits with zeros and gives 200. `lb` copies bit 7, a 1, upward and gives 0xFFFFFFC8 = -56.
```

```quiz
How many bytes in memory does the line `.ascii "ab\n"` take? Type a number.

= 3
hint: Count the characters in memory, not in the source. `\n` is one character.
hint: 'a', 'b' and the newline. `.ascii` adds nothing else.

> 'a' (0x61), 'b' (0x62) and newline (0x0A) make 3 bytes. `.asciz "ab\n"` would take 4, with a 0 on the end.
```

```code
title: The upper half as a halfword
lang: riscv
hint: A halfword is 2 bytes. The upper half of the word is at address H + 2 on a little-endian machine.
hint: The halfword has bit 15 set, so the load that sign-extends would fill the top with 1s. Use the unsigned halfword load.
hint: `la t0, H`, `lhu a0, 2(t0)`, then `ret`.
Write `hi_half`: return the upper 16 bits of the word `H` as an unsigned number, by loading the halfword at `H + 2` in one instruction.

~~~starter
.data
H:   .word 0xA1B2C3D4
.text
hi_half:
  la t0, H
  lh a0, 2(t0)
  ret
~~~
~~~check
case: hi_half() = 0xA1B2
  call hi_half
expect a0 = 0xA1B2
~~~
~~~solution
.data
H:   .word 0xA1B2C3D4
.text
hi_half:
  la t0, H
  lhu a0, 2(t0)
  ret
~~~
```

```code
title: Reverse the byte order
lang: riscv
hint: Store the word, then read its four bytes back, one at a time. The byte at the lowest address becomes the top of the result.
hint: Byte 0 shifts left by 24, byte 1 by 16, byte 2 by 8 and byte 3 not at all. Join them with `or`. Use `lbu`.
hint: `lbu t1, 0(t0)`, `slli t1, t1, 24`, then the same for bytes 1 and 2, combining with `or`, and byte 3 just `or`ed in.
Two machines that disagree about byte order need to swap the bytes of every word they share. Write `byteswap`: `a0` is a word. Return a word whose bytes are in the opposite order, so 0x12345678 becomes 0x78563412. Store the word in `buf` and read its bytes back.

~~~starter
.data
buf: .word 0
.text
byteswap:
  la t0, buf
  sw a0, 0(t0)
  ret
~~~
~~~check
case: byteswap(0x12345678) = 0x78563412
  li a0, 0x12345678
  call byteswap
expect a0 = 0x78563412
case: byteswap(0xF2A1B3C4) = 0xC4B3A1F2
  li a0, 0xF2A1B3C4
  call byteswap
expect a0 = 0xC4B3A1F2
case: byteswap(1) = 0x01000000
  li a0, 1
  call byteswap
expect a0 = 0x01000000
~~~
~~~solution
.data
buf: .word 0
.text
byteswap:
  la t0, buf
  sw a0, 0(t0)
  lbu t1, 0(t0)
  slli t1, t1, 24
  lbu t2, 1(t0)
  slli t2, t2, 16
  or t1, t1, t2
  lbu t2, 2(t0)
  slli t2, t2, 8
  or t1, t1, t2
  lbu t2, 3(t0)
  or a0, t1, t2
  ret
~~~
```

```quiz
A program stores a string with `.ascii "Hello"`, and then a function reads bytes until it finds a 0. In the simulator it seems to work, but on another machine it sometimes prints extra characters after "Hello". Why?

- [ ] The other machine is big-endian, so it reads the string backwards from its last character to its first. :: Characters are single bytes in increasing addresses on both byte orders. Endianness only reorders the bytes inside a word.
- [ ] The other machine's `lbu` skips over bytes that are zero, so the function's test for a 0 never succeeds. :: `lbu` loads whatever byte is there, zero or not. The function's test sees it.
- [x] Other data follows the 'o' on that machine. `.ascii` writes no 0, so nothing stops the function.
- [ ] `.ascii` stores one byte too few, so the 'o' is cut off and the function reads into the next byte. :: The 'o' is stored. The problem is what comes after it, not what is in it.

> `.ascii` stores only "Hello". The function works only when memory after it happens to be 0. `.asciz` writes the 0 so it works everywhere.
```
