# Bits: logic and shift instructions

```video
gW5tdyS6ONE | DDCA Ch6 - Part 6: Logical Instructions · Sarah Harris · 8 min
```

By the end of this lesson you can use `and`, `or`, `xor`, `not` and the three shifts on RISC-V registers, and you know the two places where they surprise people: logic immediates are sign-extended, and a shift amount in a register uses only its low 5 bits.

## Step 1: Masks as instructions

The ideas are the ones from [Operators on whole buses](#/m2-gates-4): AND keeps the bits where the mask has 1 (and clears the rest), OR sets bits, XOR flips them. RISC-V gives each its own instruction, with the usual `rd, rs1, rs2` shape:

```asm
and rd, rs1, rs2     # rd = rs1 & rs2
or  rd, rs1, rs2     # rd = rs1 | rs2
xor rd, rs1, rs2     # rd = rs1 ^ rs2
```

Each bit is handled on its own, all 32 at once. From Lecture 13 (Oct 22), with `s1 = 0x46A1F1B7` and `s2 = 0xFFFF0000` (a mask: upper half 1, lower half 0):

```text
 s1        0100 0110 1010 0001 1111 0001 1011 0111   0x46A1F1B7
 s2        1111 1111 1111 1111 0000 0000 0000 0000   0xFFFF0000
 and  s3   0100 0110 1010 0001 0000 0000 0000 0000   0x46A10000   upper half kept, lower cleared
```

There are also `andi`, `ori` and `xori`, which take a 12-bit constant instead of `rs2`. A small mask like `0xFF` fits in one.

```quiz
From Lecture 13 (Oct 22): `s1 = 0x46A1F1B7` and `s2 = 0xFFFF0000`. What does `or s4, s1, s2` put in `s4`? Type 8 hex digits with no `0x`.

= FFFFF1B7
hint: OR sets every bit where either side has a 1.
hint: The mask's upper half is all ones, so the upper half of the result is all ones. The lower half is s1's lower half.

> OR with 1 gives 1, and OR with 0 leaves the bit alone. The upper 16 bits become 1111...1 (`FFFF`) and the lower 16 bits stay `F1B7`.
```

```code
title: Keep the low byte
lang: riscv
hint: AND keeps the bits where the mask has 1. The low byte is 8 bits.
hint: The mask is 0xFF, which fits in an `andi` immediate.
hint: `andi a0, a0, 0xFF` then `ret`.
Write `lowbyte`: it returns only the low 8 bits of `a0` (the rest cleared).

~~~starter
lowbyte:
  ret
~~~
~~~check
case: lowbyte(0x12345678) = 0x78
  li a0, 0x12345678
  call lowbyte
expect a0 = 0x78
case: lowbyte(0xFFFFFFFF) = 0xFF
  li a0, -1
  call lowbyte
expect a0 = 0xFF
case: lowbyte(0x100) = 0
  li a0, 0x100
  call lowbyte
expect a0 = 0
~~~
~~~solution
lowbyte:
  andi a0, a0, 0xFF
  ret
~~~
```

## Step 2: Logic immediates are sign-extended too

A 12-bit immediate is sign-extended to 32 bits, even for logic. `andi t0, t3, -1484` is `0xFFFFFA34` after extension. The top 20 bits are all 1, so AND keeps the top of `t3` unchanged. From Lecture 13 (Oct 22), with `t3 = 0x3A750D6F`:

```text
 t3                    0x3A750D6F
 imm -1484, extended   0xFFFFFA34
 andi s5, t3, -1484    0x3A750824    top 5 digits kept (AND with F), low 3: D6F & A34 = 824
 ori  s6, t3, -1484    0xFFFFFF7F    top 5 digits all forced to F
```

The surprise: a mask meant to touch only 12 bits touches all 32 if its bit 11 is 1. In particular `ori t0, t0, 0xFFF` would be the immediate `-1`, which ORs in all ones and sets **every** bit of `t0`, not only the low 12. (RARS even refuses 0xFFF as an immediate for this reason. Written as `-1` it is accepted and means the same thing.)

That also gives `not`: `not rd, rs` is the pseudoinstruction `xori rd, rs, -1`. XOR with all ones flips every bit.

```quiz
`t0` holds 0x00000000. After `ori t0, t0, -1`, what does it hold, and why?

- [x] 0xFFFFFFFF, because -1 sign-extends to all 32 bits being 1.
- [ ] 0x00000FFF, because the immediate is 12 bits of ones. :: The 12 bits are sign-extended to 32 first. The immediate -1 is 32 ones.
- [ ] 0x00000001, because the constant is 1. :: The constant is -1, which in two's complement is not 1. All its bits are 1.
- [ ] 0x00000000, because OR with a constant cannot change a zero register. :: OR sets bits wherever the constant has 1, so zero is easily changed.

> Sign extension copies the top bit of the 12-bit immediate into the upper 20 bits. -1 is `1111_1111_1111`, so it becomes 32 ones, and OR sets every bit.
```

DDCA Exercise 6.7 asks for NOR using as few instructions as possible. NOR is OR followed by NOT, and `not` is `xori -1`. (The exercise uses `s` registers. Real functions should leave `s` registers alone, and [the calling convention](#/m5-fn-2) explains why. Here the test sets and reads them on purpose.)

```code
title: NOR in two instructions
lang: riscv
hint: NOR is "OR, then invert".
hint: First `or` into `s3`, then invert `s3` with `xori` and the constant -1.
hint: `or s3, s4, s5` then `xori s3, s3, -1`.
From DDCA Exercise 6.7: The nor instruction is not part of the RISC-V instruction set because the same functionality can be implemented using existing instructions. Write a short assembly code snippet that has the following functionality: s3 = s4 NOR s5. Use as few instructions as possible.

Put the snippet in a function `nor_s`, with `s4` and `s5` set by the test and the answer left in `s3`.

~~~starter
nor_s:
  and s3, s4, s5
  ret
~~~
~~~check
case: 0x0F0F0F0F nor 0x00FF00FF = 0xF000F000
  li s4, 0x0F0F0F0F
  li s5, 0x00FF00FF
  call nor_s
expect s3 = 0xF000F000
case: 0 nor 0 = 0xFFFFFFFF
  li s4, 0
  li s5, 0
  call nor_s
expect s3 = 0xFFFFFFFF
case: -1 nor 0 = 0
  li s4, -1
  li s5, 0
  call nor_s
expect s3 = 0
~~~
~~~solution
nor_s:
  or s3, s4, s5
  xori s3, s3, -1
  ret
~~~
```

## Step 3: Shifts

Logical and arithmetic shifts, and shifting to multiply or divide by 2^k, are in [Shifts and rotates](#/m4-shift-1). The RISC-V names:

```asm
sll  rd, rs1, rs2      # shift left logical, amount in rs2
srl  rd, rs1, rs2      # shift right logical (fills with 0)
sra  rd, rs1, rs2      # shift right arithmetic (copies the sign bit)
slli rd, rs1, 3        # same, amount is a constant 0 to 31
srli rd, rs1, 3
srai rd, rs1, 3
```

`sra` is what SystemVerilog wrote as `$signed(a) >>> n`, only here the instruction itself says arithmetic, so there is no `$signed`. The constant forms take an amount of 0 to 31. A 32-bit number has no meaningful shift of 32 or more, so the register forms use **only the low 5 bits** of the amount register. From Lecture 13 (Oct 22), the instructor's warning: "Be very careful if the amount of T2 is large of what's going to happen here." An amount of 33 is `100001`, whose low 5 bits are `00001`, so `sll` by 33 shifts by 1.

For -16 = `0xFFFFFFF0`:

```text
 srai t0, t1, 2     t0 = 0xFFFFFFFC = -4          sign bit copied in
 srli t0, t1, 2     t0 = 0x3FFFFFFC = 1073741820  zeros come in at the top
```

```quiz
`t1` holds -16. After `srli t0, t1, 2`, what is `t0`?

- [ ] -4, because shifting right by 2 divides by 4. :: That is true for `srai`, which copies the sign bit. `srli` fills with zeros, so the number turns positive.
- [ ] 4, because the sign is dropped and 16 / 4 = 4. :: The shift acts on the bit pattern 0xFFFFFFF0, not on "16 without a sign". The top bits are the ones that move.
- [x] 1073741820, because the two top bits become 0.
- [ ] -16, because the shift only affects the amount register. :: The shift moves the bits of `t1`'s value into `t0`.

> -16 is `0xFFFFFFF0`. Shifting right by 2 with zero fill gives `0x3FFFFFFC`, a large positive number, 1073741820. With `srai` the two top bits would be copies of the sign, giving `0xFFFFFFFC` = -4.
```

```code
title: Divide by 8, keeping the sign
lang: riscv
hint: Dividing by 8 is shifting right by 3, but which shift keeps negative numbers negative?
hint: Use the arithmetic one.
hint: `srai a0, a0, 3` then `ret`.
Write `div8`: it returns `a0 / 8`, shifting right and keeping the sign (rounding down).

~~~starter
div8:
  srli a0, a0, 3
  ret
~~~
~~~check
case: div8(64)
  li a0, 64
  call div8
expect a0 = 8
case: div8(-64)
  li a0, -64
  call div8
expect a0 = -8
case: div8(-1) rounds down to -1
  li a0, -1
  call div8
expect a0 = -1
~~~
~~~solution
div8:
  srai a0, a0, 3
  ret
~~~
```

```code
title: Shift by a register
lang: riscv
hint: The amount is in `a1`, so you need the register form, not the constant form.
hint: `sll` takes the amount from a register.
hint: `sll a0, a0, a1` then `ret`.
Write `shl`: it returns `a0` shifted left by the amount in `a1`.

~~~starter
shl:
  slli a0, a0, 1
  ret
~~~
~~~check
case: shl(3, 4) = 48
  li a0, 3
  li a1, 4
  call shl
expect a0 = 48
case: shl(1, 31) = 0x80000000
  li a0, 1
  li a1, 31
  call shl
expect a0 = 0x80000000
case: shl(3, 33) uses only the low 5 bits: 6
  li a0, 3
  li a1, 33
  call shl
expect a0 = 6
~~~
~~~solution
shl:
  sll a0, a0, a1
  ret
~~~
```

## Step 4: Swap without a spare register

XOR undoes itself: `(a ^ b) ^ b = a`. So the mix `a ^ b` holds both numbers at once: XOR it with one of them and you get the other back. With a scratch register `t0`:

```text
 a0 = 1011 0101, a1 = 0010 1111
 xor t0, a0, a1     t0 = 1001 1010      (ones where they differ: the mix)
 xor t2, t0, a1     t2 = 1011 0101      (mix ^ a1 = the original a0)
 xor t2, t0, a0     t2 = 0010 1111      (mix ^ a0 = the original a1)
```

The question below forbids `t0`. The trick is to keep the mix in one of the two registers themselves, and recover the numbers one at a time.

```code
title: Swap two registers
lang: riscv
hint: You may not use any other register. XOR a value with a mix of both values, and you get the other one back.
hint: Three `xor` instructions. First store the mix in `a0`. Then XOR the mix with `a1` to get the original `a0`, and put it in `a1`.
hint: `xor a0, a0, a1`, `xor a1, a0, a1`, `xor a0, a0, a1`, then `ret`.
From DDCA Question 6.1: Write a RISC-V assembly language program for swapping the contents of two registers, a0 and a1. You may not use any other registers.

Put it in a function `swap`.

~~~starter
swap:
  ret
~~~
~~~check
case: swap(3, 9)
  li a0, 3
  li a1, 9
  call swap
expect a0 = 9
expect a1 = 3
case: swap(-1, 0)
  li a0, -1
  li a1, 0
  call swap
expect a0 = 0
expect a1 = 0xFFFFFFFF
case: swap(7, 7)
  li a0, 7
  li a1, 7
  call swap
expect a0 = 7
expect a1 = 7
case: no other register is used
  li t0, 111
  li a4, 222
  li t2, 333
  li a2, 444
  li a3, 555
  li a0, 1
  li a1, 2
  call swap
expect t0 = 111
expect a4 = 222
expect t2 = 333
expect a2 = 444
expect a3 = 555
~~~
~~~solution
swap:
  xor a0, a0, a1
  xor a1, a0, a1
  xor a0, a0, a1
  ret
~~~
```

## Step 5: Put it together

A mask like `0x00FFFF00` needs 24 bits, far more than the 12 bits of an `andi` immediate, so no `andi` can hold it. Build it in a register first (`li` makes the `lui` and `addi` pair for you, [Constants](#/m5-rv-2)), then use `and`.

```code
title: Keep the middle two bytes
lang: riscv
hint: The mask is a big constant, so `andi` is out.
hint: Load it with `li` into a temporary, then `and` it with `a0`.
hint: `li t0, 0x00FFFF00` then `and a0, a0, t0` then `ret`.
Write `mask`: it returns `a0 & 0x00FFFF00` in `a0`.

~~~starter
mask:
  andi a0, a0, 0xFF
  ret
~~~
~~~check
case: mask(0x12345678) = 0x00345600
  li a0, 0x12345678
  call mask
expect a0 = 0x00345600
case: mask(-1) = 0x00FFFF00
  li a0, -1
  call mask
expect a0 = 0x00FFFF00
case: mask(0xFF0000FF) = 0
  li a0, 0xFF0000FF
  call mask
expect a0 = 0
~~~
~~~solution
mask:
  li t0, 0x00FFFF00
  and a0, a0, t0
  ret
~~~
```

## Recap

- `and`, `or`, `xor` work on all 32 bits at once. `andi`, `ori`, `xori` take a 12-bit constant, and `not rd, rs` is `xori rd, rs, -1`.
- Logic immediates are sign-extended: a constant with bit 11 set is really `0xFFFFF...`, so `ori t0, t0, -1` sets all 32 bits.
- `sll`/`srl`/`sra` take the amount from a register (only its low 5 bits count); `slli`/`srli`/`srai` take a constant 0 to 31. `sra` copies the sign, `srl` does not.
- For a mask that needs more than 12 bits, build it in a register first.
