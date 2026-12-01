# Multiply, divide and remainder

```video
_PqFr2MADmk | DDCA Ch6 - Part 7: RISC-V Multiplication & Division Instructions · Sarah Harris · 3 min
```

By the end of this lesson you can use `mul`, `mulh`, `div` and `rem` (and their unsigned forms), and predict what they give for negative numbers and for division by zero.

## Step 1: `mul` and `mulh`: two halves of a product

An N-bit times N-bit product needs 2N bits ([Multiplication: shift and add](#/m4-shift-3)). A register has only 32 bits, so RISC-V gives you the product in two pieces, with two instructions:

```asm
mul  rd, rs1, rs2     # rd = low 32 bits of rs1 * rs2
mulh rd, rs1, rs2     # rd = high 32 bits of the signed product
```

Worked example from Lecture 13 (Oct 22): `0x40000000 * 0x80000000`, with the second number read as signed (it is -2^31):

```text
 0x40000000 = 2^30       0x80000000 = -2^31 (signed)
 product = -2^61 = 0xE000_0000_0000_0000 (64 bits)

 mul  -> low half  = 0x00000000
 mulh -> high half = 0xE0000000
```

`mul` alone is right whenever the true product fits in 32 bits (as a signed number). If it does not, the high bits are simply thrown away.

```quiz
Which of these makes plain `mul` give a wrong (cut-off) answer for a signed product?

- [ ] 1000 * 1000 :: The product is 1,000,000, far below 2^31, so it fits in 32 bits.
- [ ] -5 * 3 :: The product is -15, which fits in 32 bits. A negative result is not a problem.
- [ ] 0 * 0x7FFFFFFF :: Anything times zero is zero, and 0 fits in 32 bits.
- [x] 70000 * 70000

> 70000 * 70000 = 4,900,000,000, which is more than 2^31 - 1 = 2,147,483,647. `mul` keeps only the low 32 bits, 0x24101100, and the 1 in the high half (from `mulh`) is lost.
```

```code
title: The square
lang: riscv
hint: A number times itself uses the same register for both sources.
hint: `mul` takes `rd, rs1, rs2`.
hint: `mul a0, a0, a0` then `ret`.
Write `square`: it returns `a0 * a0` (the low 32 bits).

~~~starter
square:
  add a0, a0, a0
  ret
~~~
~~~check
case: square(7)
  li a0, 7
  call square
expect a0 = 49
case: square(-6)
  li a0, -6
  call square
expect a0 = 36
case: square(0)
  li a0, 0
  call square
expect a0 = 0
~~~
~~~solution
square:
  mul a0, a0, a0
  ret
~~~
```

```code
title: The high half of the square
lang: riscv
hint: The high 32 bits of the signed product come from `mulh`.
hint: Use the same register as both sources.
hint: `mulh a0, a0, a0` then `ret`.
Write `sqhigh`: it returns the upper 32 bits of the signed square of `a0`.

~~~starter
sqhigh:
  mul a0, a0, a0
  ret
~~~
~~~check
case: sqhigh(70000) = 1
  li a0, 70000
  call sqhigh
expect a0 = 1
case: sqhigh(7) = 0
  li a0, 7
  call sqhigh
expect a0 = 0
case: sqhigh(0x80000000) = 0x40000000
  li a0, 0x80000000
  call sqhigh
expect a0 = 0x40000000
case: sqhigh(-1) = 0 (signed)
  li a0, -1
  call sqhigh
expect a0 = 0
~~~
~~~solution
sqhigh:
  mulh a0, a0, a0
  ret
~~~
```

## Step 2: Signed or unsigned high half

The same 32 bits mean different numbers when read as signed or unsigned ([Course practice: shifters and multipliers](#/m4-shift-practice)), so the high half of a product depends on how you read the inputs. RISC-V has three high-half instructions:

- `mulh`: both signed.
- `mulhu`: both unsigned.
- `mulhsu`: first signed, second unsigned.

From Lecture 15 (Oct 29), `s1 = 0x80000000` and `s2 = 0xC0000000`:

```text
 mulh   (-2^31) * (-2^30)   high half = 0x20000000
 mulhu  ( 2^31) * ( 3*2^30) high half = 0x60000000
 mulhsu (-2^31) * ( 3*2^30) high half = 0xA0000000
 mul    low half in all three cases   = 0x00000000
```

The low half is the same for all of them. A product's low bits come from the low bits of the inputs and the partial sums below them, so sign handling never reaches down there. That is why there is only one `mul`.

```quiz
Why is there a single `mul` but three different high-half instructions (`mulh`, `mulhu`, `mulhsu`)?

- [x] The low 32 bits are identical whether the inputs are signed or unsigned, but the high 32 bits differ.
- [ ] The low half is always zero, so signedness cannot matter. :: The low half is often not zero (7 * 7 = 49). It is the same for signed and unsigned, which is a different thing.
- [ ] Hardware designers ran out of opcodes for the low half. :: There is no shortage. The reason is the maths of the product.
- [ ] `mul` is signed and the others are for floating point. :: All four work on integers. Floating point has its own registers.

> A signed and an unsigned multiplier agree on the low half and disagree only above it. So one low-half instruction is enough, and the high half needs a version for each way of reading the inputs.
```

Worked example of picking the right one: `a0 = 0xFFFFFFFF` and `a1 = 2`. Read unsigned, that is 4294967295 * 2 = 0x1_FFFFFFFE, so the high half is 1 (`mulhu`). Read signed, it is -1 * 2 = -2 = 0xFFFFFFFF_FFFFFFFE, so the high half is 0xFFFFFFFF (`mulh`). The low half is 0xFFFFFFFE either way.

```code
title: The high half, unsigned
lang: riscv
hint: The inputs are unsigned, so `mulh` (signed) reads 0xFFFFFFFF as -1. Which instruction reads both as unsigned?
hint: `mulhu` treats both sources as unsigned.
hint: `mulhu a0, a0, a1` then `ret`.
Write `uhigh`: it returns the upper 32 bits of `a0 * a1`, with both inputs read as **unsigned** numbers. The starter uses the signed version.

~~~starter
uhigh:
  mulh a0, a0, a1
  ret
~~~
~~~check
case: uhigh(0xFFFFFFFF, 2) = 1
  li a0, 0xFFFFFFFF
  li a1, 2
  call uhigh
expect a0 = 1
case: uhigh(0x80000000, 0xC0000000) = 0x60000000
  li a0, 0x80000000
  li a1, 0xC0000000
  call uhigh
expect a0 = 0x60000000
case: uhigh(70000, 70000) = 1
  li a0, 70000
  li a1, 70000
  call uhigh
expect a0 = 1
~~~
~~~solution
uhigh:
  mulhu a0, a0, a1
  ret
~~~
```

Three side notes, no checks. On the 64-bit course servers there is also `mulw`, which multiplies the low 32 bits and sign-extends the 32-bit result into the 64-bit register. Multiply and divide are an optional part of RISC-V called the **M extension**; the course's machines and RARS have it. Floating-point numbers (like 2.5) use a separate set of registers and instructions, which this course does not need.

## Step 3: `div` and `rem`

```asm
div  rd, rs1, rs2     # rd = rs1 / rs2 (quotient)
rem  rd, rs1, rs2     # rd = rs1 % rs2 (remainder)
divu / remu           # same, both unsigned
```

From Lecture 13 (Oct 22): 17 / 3 = 5 and 17 % 3 = 2, because 5 * 3 + 2 = 17.

Negative numbers need a rule. Division **rounds toward zero**, and the remainder has the sign of the dividend, so that quotient times divisor plus remainder is always the dividend:

```text
 -7 / 2  = -3     -7 % 2 = -1       (-3 * 2) + (-1) = -7
```

This is not what `srai` does. [Shifts and rotates](#/m4-shift-1) showed that `>>>` rounds **down**: -7 >>> 1 = -4. So `srai` is not `div` by 2 for negative odd numbers.

Division by zero does not crash. The RISC-V rule is: quotient = -1 (all ones), remainder = the dividend.

```code
title: Quotient and remainder
lang: riscv
hint: The inputs are `a0` and `a1`. You need two results from them.
hint: Put the remainder in a different register before you overwrite `a0` with the quotient.
hint: `rem a2, a0, a1` then `div a0, a0, a1` then `ret`.
Write `divmod`: it returns `a0 / a1` in `a0` and `a0 % a1` in `a2`.

~~~starter
divmod:
  div a0, a0, a1
  ret
~~~
~~~check
case: divmod(17, 3)
  li a0, 17
  li a1, 3
  call divmod
expect a0 = 5
expect a2 = 2
case: divmod(-7, 2)
  li a0, -7
  li a1, 2
  call divmod
expect a0 = -3
expect a2 = -1
case: divmod(20, 6)
  li a0, 20
  li a1, 6
  call divmod
expect a0 = 3
expect a2 = 2
case: divmod(9, 0) = -1, 9
  li a0, 9
  li a1, 0
  call divmod
expect a0 = -1
expect a2 = 9
~~~
~~~solution
divmod:
  rem a2, a0, a1
  div a0, a0, a1
  ret
~~~
```

```quiz
`a0` holds -7. After `srai t0, a0, 1` and `div t1, a0, a2` where `a2` holds 2, what are `t0` and `t1`?

- [ ] Both are -4, because both halve the number. :: `div` rounds toward zero, so -7 / 2 is -3, not -4.
- [ ] Both are -3, because both halve the number. :: The shift rounds down. -7 is `...1001`, and shifting right by 1 gives `...1100` = -4.
- [x] `t0` = -4 and `t1` = -3.
- [ ] `t0` = 3 and `t1` = -3, because the shift drops the sign. :: `srai` copies the sign bit, so the result stays negative.

> `srai` rounds down (toward minus infinity): -3.5 becomes -4. `div` rounds toward zero: -3.5 becomes -3. For positive numbers and exact halves the two agree, so the difference only shows for negative odd numbers.
```

```quiz
`a0` holds 9 and `a1` holds 0. What do `div t0, a0, a1` and `rem t1, a0, a1` give?

- [ ] The program stops with a divide-by-zero error. :: RISC-V hardware does not trap. The instruction finishes with defined results.
- [x] `t0` = -1 (all ones) and `t1` = 9, the dividend.
- [ ] `t0` = 0 and `t1` = 0, because you cannot divide by zero. :: The results are fixed values, but not zero.
- [ ] `t0` = 9 and `t1` = 0, because dividing by nothing leaves the number alone. :: The quotient is all ones. It is the remainder that equals the dividend.

> The RISC-V rule: quotient is -1 (every bit 1) and the remainder is the dividend. The pair still obeys `quotient * divisor + remainder = dividend` (-1 * 0 + 9 = 9).
```

## Step 4: Put it together

To print a number you need its digits. The last decimal digit is the remainder when dividing by 10, and the rest of the number is the quotient. Here is the first step of that.

```code
title: Split off the last digit
lang: riscv
hint: The constant 10 has to be in a register first.
hint: Load 10 into a temporary. `rem` gives the digit and `div` gives the rest. Don't overwrite `a0` before using it twice.
hint: `li t0, 10`, `rem t1, a0, t0`, `div a1, a0, t0`, `mv a0, t1`, then `ret`.
Write `digits`: the last digit of `a0` comes back in `a0`, and `a0 / 10` comes back in `a1`. For a negative number, the digit and the rest are both negative (use `div` and `rem` as they are).

~~~starter
digits:
  li t0, 10
  div a1, a0, t0
  ret
~~~
~~~check
case: digits(1234) = 4, 123
  li a0, 1234
  call digits
expect a0 = 4
expect a1 = 123
case: digits(-56) = -6, -5
  li a0, -56
  call digits
expect a0 = -6
expect a1 = -5
case: digits(7) = 7, 0
  li a0, 7
  call digits
expect a0 = 7
expect a1 = 0
~~~
~~~solution
digits:
  li t0, 10
  rem t1, a0, t0
  div a1, a0, t0
  mv a0, t1
  ret
~~~
```

## Recap

- `mul` gives the low 32 bits of a product, `mulh` the high 32 bits (signed). `mulhu` and `mulhsu` read the inputs as unsigned or mixed. The low half is the same for all.
- `div` and `rem` round toward zero: -7 / 2 = -3 and -7 % 2 = -1. `srai` rounds down, so it is not the same as `div` by 2 for negative odd numbers.
- Dividing by zero gives quotient -1 and remainder = the dividend, with no crash.
- `divu` and `remu` read the registers as unsigned numbers.
