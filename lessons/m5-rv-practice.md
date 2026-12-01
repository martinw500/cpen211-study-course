# Course practice: registers and arithmetic

Questions from the course's own material, plus new ones, on everything in this unit: register names, `add` and `sub`, constants with `addi` and `lui`, logic and shifts, and multiply and divide. Take your time and use the hints.

## Official questions

```code
title: A sum and a difference in one line of C
lang: riscv
hint: One instruction takes only two sources, so you need a temporary.
hint: First `t0 = b + c`, then `a = t0 - d`.
hint: `add t0, a1, a2` then `sub a0, t0, a3` then `ret`.
From Lecture 13 (Oct 22): the C line `a = b + c - d;` becomes `add t, b, c` and then `sub a, t, d`. Write it as the function `abcd`, with `b` in `a1`, `c` in `a2`, `d` in `a3`, and the result `a` returned in `a0`.

~~~starter
abcd:
  add a0, a1, a2
  ret
~~~
~~~check
case: abcd(b=5, c=7, d=2) = 10
  li a1, 5
  li a2, 7
  li a3, 2
  call abcd
expect a0 = 10
case: abcd(b=1, c=1, d=9) = -7
  li a1, 1
  li a2, 1
  li a3, 9
  call abcd
expect a0 = -7
~~~
~~~solution
abcd:
  add t0, a1, a2
  sub a0, t0, a3
  ret
~~~
```

```quiz
From Lecture 13 (Oct 22): `t3 = 0x3A750D6F`. What does `xori s7, t3, -1484` leave in `s7`? Type 8 hex digits with no `0x`. (-1484 is 0xA34 in 12-bit two's complement.)

= C58AF75B
= 0xC58AF75B
hint: Sign-extend 0xA34 to 32 bits first. Bit 11 of 0xA34 is 1, so the immediate is 0xFFFFFA34.
hint: XOR with F flips a hex digit (3 becomes C, A becomes 5). The low three digits are 0xD6F ^ 0xA34.

> The immediate becomes 0xFFFFFA34. XOR with the top five F digits flips `3A750` into `C58AF`. The low three digits are 0xD6F ^ 0xA34 = 0x75B. Result `C58AF75B`: a "flip 12 bits" constant with bit 11 set flips all 32.
```

```code
title: NAND
lang: riscv
hint: NAND is AND followed by NOT.
hint: `and`, then invert with `xori` and -1.
hint: `and s3, s4, s5` then `xori s3, s3, -1`.
From DDCA Exercise 6.8: The nand instruction is not part of the RISC-V instruction set because the same functionality can be implemented using existing instructions. Write a short assembly code snippet that has the following functionality: s3 = s4 NAND s5. Use as few instructions as possible.

Put it in a function `nand_s`, with `s4` and `s5` set by the test.

~~~starter
nand_s:
  or s3, s4, s5
  ret
~~~
~~~check
case: 0xF0F0F0F0 nand 0xFF00FF00 = 0x0FFF0FFF
  li s4, 0xF0F0F0F0
  li s5, 0xFF00FF00
  call nand_s
expect s3 = 0x0FFF0FFF
case: -1 nand -1 = 0
  li s4, -1
  li s5, -1
  call nand_s
expect s3 = 0
case: 0 nand -1 = 0xFFFFFFFF
  li s4, 0
  li s5, -1
  call nand_s
expect s3 = 0xFFFFFFFF
~~~
~~~solution
nand_s:
  and s3, s4, s5
  xori s3, s3, -1
  ret
~~~
```

```quiz
From DDCA Exercise 6.13: "Write RISC-V assembly code for placing the following immediates (constants) in s7. Use a minimum number of instructions." Part (c): –2999.

Your task here: type only the `lui` number, as five hex digits with no `0x`.

= FFFFF
hint: -2999 is 0xFFFFF449 in 32 bits. Bit 11 of the low part 0x449 is 0, so there is no correction.
hint: The top 20 bits are all ones.

> 0xFFFFF449 has the top 20 bits 0xFFFFF and the low 12 bits 0x449 (bit 11 is 0, so `addi` adds it as +1097). `lui s7, 0xFFFFF` gives -4096, and -4096 + 1097 = -2999.
```

```quiz
From DDCA Exercise 6.13: "Write RISC-V assembly code for placing the following immediates (constants) in s7. Use a minimum number of instructions." Part (e): 0xEDCBA123.

Your task here: type only the `addi` immediate in hex, as three digits with no `0x`.

= 123
hint: Look at bit 11 of the low part 0x123. 1 is 0001, so bit 11 is 0.
hint: No correction is needed, so the `addi` immediate is just 0x123.

> The low 12 bits are 0x123 = `0001_0010_0011`. Bit 11 is 0, so the immediate stays positive, and `lui s7, 0xEDCBA` plus `addi s7, s7, 0x123` is correct.
```

## New questions

```quiz
Which of these is a rule built into the hardware, and which are only conventions that programmers agree on? Select the one that is a hardware rule.

- [ ] `sp` is wired to hold the stack pointer and nothing else. :: This is a convention. The hardware would let you use `sp` for anything.
- [ ] `a0` is physically connected to the function-call logic. :: This is a convention for passing values between functions.
- [ ] `t0` to `t6` are cleared by the hardware on every call. :: Nothing clears them. The hardware treats `t0` exactly like `s0`.
- [x] `x0` (`zero`) always reads 0 and ignores writes.

> Only `x0` is special in the register file itself: its read returns 0 and its write is dropped. Every other name is a promise between programmers.
```

```quiz
You must put 0xCAFEB800 into a register with `lui` and `addi`. What are the two immediates? Type the `lui` number as five hex digits, a comma, then the `addi` immediate as a signed decimal number. Example of the format: `12345,-100`.

= CAFEC,-2048
= 0xCAFEC,-2048
hint: The low 12 bits are 0x800, so bit 11 is 1 and `addi` will see a negative number.
hint: 0x800 sign-extended is -2048. Add 1 to the `lui` number.

> The low part 0x800 sign-extends to -2048, so the `lui` number must be one higher: 0xCAFEB + 1 = 0xCAFEC. Then 0xCAFEC000 - 0x800 = 0xCAFEB800.
```

```code
title: Average of two numbers
lang: riscv
hint: Add them, then divide by 2 with a shift that keeps the sign.
hint: `srai` shifts right by 1 and rounds down.
hint: `add a0, a0, a1` then `srai a0, a0, 1` then `ret`.
Write `avg`: it returns `(a0 + a1) / 2`, rounded down, using `add` and a shift. Assume the sum does not overflow.

~~~starter
avg:
  add a0, a0, a1
  ret
~~~
~~~check
case: avg(10, 20) = 15
  li a0, 10
  li a1, 20
  call avg
expect a0 = 15
case: avg(-10, -20) = -15
  li a0, -10
  li a1, -20
  call avg
expect a0 = -15
case: avg(-3, 0) = -2 (rounds down)
  li a0, -3
  li a1, 0
  call avg
expect a0 = -2
~~~
~~~solution
avg:
  add a0, a0, a1
  srai a0, a0, 1
  ret
~~~
```

```quiz
`a0` holds -17 and `a1` holds 5. After `rem t0, a0, a1`, what does `t0` hold?

- [x] -2, so that -3 * 5 + (-2) = -17.
- [ ] 3, because -17 = -4 * 5 + 3 when rounding down. :: That is the remainder when the quotient rounds down. `rem` goes with `div`, which rounds toward zero.
- [ ] 2, because a remainder is never allowed to be negative. :: In RISC-V the remainder takes the sign of the dividend.
- [ ] -3, because `rem` returns the same value as `div` here. :: -3 is `div`'s result. `rem` is what is left over.

> `div` rounds toward zero: -17 / 5 = -3. The remainder makes the pair add back to the dividend: -17 - (-3 * 5) = -2.
```
