# Constants: addi, li, mv and lui

```video
zO6JiJ_BBkI | DDCA Ch6 - Part 5: RISC-V Immediates (Constants) · Sarah Harris · 5 min
```

By the end of this lesson you can put any constant into a register: small ones with `addi` and `li`, copies with `mv`, and big 32-bit ones with `lui` plus `addi`, including the one trap with the plus-one correction.

## Step 1: Small constants live inside the instruction

`add` and `sub` need both numbers in registers. To work with a plain number like 6, RISC-V has `addi` ("add immediate"). The **immediate** is a constant written inside the instruction itself:

```asm
addi s0, s1, 6       # s0 = s1 + 6
addi s1, s0, -12     # s1 = s0 - 12
```

There is no `subi`. Adding a negative number already subtracts, so the designers left it out (a smaller instruction set is simpler hardware).

The constant gets only **12 bits** of the 32-bit instruction word. 12 bits of two's complement hold −2048 to 2047 (the N-bit range from [Two's complement](#/m1-sign-2): −2^11 to 2^11 − 1). A bigger value does not fit, and the assembler refuses it. RARS says "too large to fit into a sign-extended immediate".

```text
 constant   fits in 12 bits?
 2047       yes   (the largest)
 2048       no    (needs 13 bits)
 -2048      yes   (the smallest)
 -2049      no
```

```quiz
Which of these constants can be the immediate of an `addi`? Select all that fit in 12 bits of two's complement.

- [x] 2047
- [ ] 2048 :: 12 bits go up to 2^11 - 1 = 2047. One more is 2048, which needs a 13th bit.
- [x] -2048
- [ ] 4000 :: 4000 is far above 2047. The range is -2048 to 2047, not 0 to 4095.

> The range is -2048 to 2047. The negative side has one more value than the positive side, as for every two's complement number.
```

```code
title: Subtract five without subi
lang: riscv
hint: There is no `subi`. Add a negative number instead.
hint: `addi` with the constant -5.
hint: `addi a0, a0, -5` then `ret`.
Write `less5`: it returns `a0 - 5` in `a0`.

~~~starter
less5:
  ret
~~~
~~~check
case: less5(12)
  li a0, 12
  call less5
expect a0 = 7
case: less5(5)
  li a0, 5
  call less5
expect a0 = 0
case: less5(0)
  li a0, 0
  call less5
expect a0 = 0xFFFFFFFB
~~~
~~~solution
less5:
  addi a0, a0, -5
  ret
~~~
```

## Step 2: The immediate is sign-extended; `li` and `mv`

The CPU adds 32-bit numbers, but the immediate has 12 bits. So it first **sign-extends** the 12 bits to 32 ([Sign extension and zero extension](#/m1-sign-5)): the top bit is copied into the new upper bits. For `addi t0, t0, -7` the immediate is `1111_1111_1001` and becomes `0xFFFFFFF9`, which is −7 again. With t0 = 5 the result is −2.

Two shortcuts you will use constantly. They are **pseudoinstructions**: names the assembler accepts and replaces with a real instruction.

```asm
li t0, 100       # load immediate:  addi t0, zero, 100
mv x3, x2        # move (copy):     addi x3, x2, 0
```

`li` adds the constant to the always-zero register, so the result is just the constant. `mv` adds 0 to the source, so the result is a copy. (The full list of pseudoinstructions is in [What the assembler really emits](#/m5-enc-1).)

Worked example, a function `x*2 + 1` using the register ritual from [the last lesson](#/m5-rv-1):

```asm
add  a0, a0, a0     # a0 = x + x
addi a0, a0, 1      # a0 = 2x + 1
ret
```

```code
title: Three x plus seven
lang: riscv
hint: Multiplying needs `mul`, which you don't have yet. Use `add` twice.
hint: `a0 + a0` is 2x. Add the original x once more to get 3x, then use `addi` for the 7.
hint: `add t0, a0, a0` then `add a0, t0, a0` then `addi a0, a0, 7` then `ret`.
Write `poly`: it returns `3 * a0 + 7` in `a0`, using only `add` and `addi`.

~~~starter
poly:
  addi a0, a0, 7
  ret
~~~
~~~check
case: poly(0)
  li a0, 0
  call poly
expect a0 = 7
case: poly(5)
  li a0, 5
  call poly
expect a0 = 22
case: poly(-4)
  li a0, -4
  call poly
expect a0 = -5
~~~
~~~solution
poly:
  add t0, a0, a0
  add a0, t0, a0
  addi a0, a0, 7
  ret
~~~
```

```code
title: Copy then change
lang: riscv
hint: `a1` must keep its value, so work on a copy.
hint: Copy `a0` into `a1` with `mv`, then add 100 to `a0`.
hint: `mv a1, a0` then `addi a0, a0, 100` then `ret`.
Write `keep`: it returns the original input in `a1` and the input plus 100 in `a0`.

~~~starter
keep:
  ret
~~~
~~~check
case: keep(7)
  li a0, 7
  call keep
expect a0 = 107
expect a1 = 7
case: keep(-100)
  li a0, -100
  call keep
expect a0 = 0
expect a1 = -100
~~~
~~~solution
keep:
  mv a1, a0
  addi a0, a0, 100
  ret
~~~
```

## Step 3: Big constants with `lui`

How do you get 0x12345678 into a register? It does not fit in 12 bits. The instruction **`lui`** (load upper immediate) puts a 20-bit number into the **top 20 bits** of a register and fills the low 12 bits with zeros:

```text
 lui  s0, 0x12345       s0 = 0x12345000
 addi s0, s0, 0x678     s0 = 0x12345000 + 0x00000678 = 0x12345678
```

Two instructions, 20 + 12 = 32 bits. The upper 20 bits come from `lui` and the lower 12 from `addi`. (Hex digits are 4-bit slices, [Hexadecimal](#/m1-num-3), so 5 hex digits are exactly 20 bits.)

The tests compare registers as 32-bit values, so `expect a0 = 0x12345678` works.

```code
title: A big constant, in two instructions
lang: riscv
hint: Split 0x12345678 into the top 20 bits (five hex digits) and the low 12 bits (three hex digits).
hint: `lui` takes 0x12345, and `addi` adds 0x678.
hint: `lui a0, 0x12345` then `addi a0, a0, 0x678` then `ret`.
Write `big`: it returns 0x12345678 in `a0`, using `lui` and `addi` (not `li`).

~~~starter
big:
  lui a0, 0x12345
  ret
~~~
~~~check
case: big() = 0x12345678
  call big
expect a0 = 0x12345678
~~~
~~~solution
big:
  lui a0, 0x12345
  addi a0, a0, 0x678
  ret
~~~
```

```quiz
After `lui t0, 0xABCDE`, what is in `t0`, and what are its low 12 bits?

- [ ] 0x000ABCDE, and the low 12 bits are 0xCDE. :: `lui` puts the number in the top 20 bits, not the bottom. The bottom 12 bits are cleared.
- [ ] 0xABCDEFFF, and the low 12 bits are all 1. :: `lui` clears the low 12 bits to zero. Something else, `addi` or `ori`, is needed to fill them.
- [ ] 0x0ABCDE00, the constant moved up two hex digits. :: `lui` moves the constant up 12 bits, which is three hex digits, so the low three digits are 000.
- [x] 0xABCDE000, and the low 12 bits are all 0.

> `lui` means "put these 20 bits at the top". 0xABCDE then three zero digits is 0xABCDE000. That is a whole 32-bit constant in one instruction, when the low three digits happen to be 000.
```

## Step 4: The trap: bit 11 of the low part

Try 0xFEDC8EAB. The low 12 bits are 0xEAB = `1110_1010_1011`. Bit 11 is 1. `addi` sign-extends its immediate, so 0xEAB becomes `0xFFFFFEAB`, which is **−341**, not +3755. The `addi` then subtracts instead of adding to the low bits:

```text
 lui  s0, 0xFEDC8      s0 = 0xFEDC8000
 addi s0, s0, 0xEAB    s0 = 0xFEDC8000 + 0xFFFFFEAB = 0xFEDC7EAB     wrong, top digits are off by one
```

The fix: if bit 11 of the constant is 1, add 1 to the `lui` number, to cancel the borrow:

```text
 lui  s0, 0xFEDC9      s0 = 0xFEDC9000
 addi s0, s0, -341     s0 = 0xFEDC9000 + 0xFFFFFEAB = 0xFEDC8EAB     correct
```

From Lecture 13 (Oct 22), the instructor's warning about this low part: "Remember I said that this number here this 12 bit value is signed. You have to correct for it." (The assembler writes `-341` for you if you write the low part as a negative number. RARS refuses 0xEAB as an `addi` immediate for the same reason: it is too large for a signed 12-bit field.)

```quiz
From DDCA Exercise 6.13: "Write RISC-V assembly code for placing the following immediates (constants) in s7. Use a minimum number of instructions." Part (f): 0xEEEEEFAB.

Your task here: type only the five hex digits that the `lui` needs, with no `0x`.

= EEEEF
hint: The low 12 bits are 0xFAB. Is bit 11 set? 0xF is 1111.
hint: Bit 11 is set, so `addi` will subtract. Add 1 to the top five digits.

> The low part 0xFAB has bit 11 set, so as a signed 12-bit number it is -85. The top digits must be 0xEEEEE + 1 = 0xEEEEF. Then `lui s7, 0xEEEEF` and `addi s7, s7, -85`.
```

```quiz
Based on this step: what `lui` number do you need to build 0x00001800 with `lui` and `addi`? Type five hex digits, no `0x`.

= 00002
hint: The low three digits are 0x800. Bit 11 of that is 1.
hint: 0x800 as a signed 12-bit number is -2048.

> 0x800 is `1000_0000_0000`, so it sign-extends to -2048. You need 0x2000 - 2048 = 0x1800, so `lui` takes 0x00002 and `addi` adds -2048.
```

```code
title: The low part has bit 11 set
lang: riscv
hint: The low 12 bits are 0xABC, bit 11 is 1, so `addi` will see a negative number.
hint: Use `lui` with 0x12346 (not 0x12345) and `addi` with -1348 (which is 0xABC as 12-bit two's complement).
hint: `lui a0, 0x12346` then `addi a0, a0, -1348`, then add the input.
Write `offset`: it returns `a0 + 0x12345ABC` in `a0`. Build the constant with `lui` and `addi` yourself (no `li`), in `t0`.

~~~starter
offset:
  lui t0, 0x12345
  addi t0, t0, -1348
  add a0, a0, t0
  ret
~~~
~~~check
case: offset(0) = 0x12345ABC
  li a0, 0
  call offset
expect a0 = 0x12345ABC
case: offset(0x10) = 0x12345ACC
  li a0, 0x10
  call offset
expect a0 = 0x12345ACC
~~~
~~~solution
offset:
  lui t0, 0x12346
  addi t0, t0, -1348
  add a0, a0, t0
  ret
~~~
```

## Step 5: `li` does this for you

`li t0, 0x12345678` with a big value is also a pseudoinstruction. The assembler turns it into exactly this `lui` and `addi` pair, with the bit-11 correction done for you. Real dump from RARS: `li t0, 0x12345678` becomes `lui t0, 0x12345` then `addi t0, t0, 0x678`. With a small value, such as 100 or -5, it is a single `addi`.

```quiz
When does `li t0, value` become one instruction, and when two?

- [ ] One for positive values, two for negative values (`lui` then `addi`). :: The sign does not matter. -5 fits in 12 bits and is one `addi`.
- [x] One if it fits in 12 signed bits (-2048 to 2047), two otherwise.
- [ ] Always two, because it must load the top half and the bottom half. :: `addi t0, zero, 100` already puts 100 in the register in one step. The upper half would be all zeros.
- [ ] One if the value is below 65536 (16 bits), two (`lui`, `addi`) above. :: The one-instruction limit is the 12-bit immediate, not 16 bits.

> The `addi` immediate is only 12 bits, so values from -2048 to 2047 take one `addi`. Everything else needs `lui` for the top 20 bits and `addi` for the low 12.
```

```quiz
How many real instructions does RARS make from `li t0, 2048`? Type a number.

= 2
hint: Is 2048 inside -2048 to 2047?
hint: 2048 is 0x800. Its low 12 bits have bit 11 set, so it needs `lui` plus `addi` with the correction.

> 2048 is one past the largest 12-bit immediate, so one `addi` cannot hold it. The RARS dump shows `lui t0, 1` (t0 = 0x1000 = 4096) then `addi t0, t0, -2048`, and 4096 - 2048 = 2048. By contrast `li t0, -2048` is a single `addi`.
```

## Step 6: Put it together

Now use the whole lesson in one function, by hand and without `li`. It returns two results. One needs a small negative constant (no `subi`). The other needs a big constant whose low part 0x800 has bit 11 set.

```code
title: A constant with bit 11 set
lang: riscv
hint: Do `a1` first, while `a0` still holds the input. -2000 fits in 12 bits, so one `addi` does it.
hint: For the big constant, the low 12 bits are 0x800 and bit 11 is set, so `addi` sees -2048. `lui` needs 0x80000 (0x7FFFF + 1).
hint: `addi a1, a0, -2000`, `lui t0, 0x80000`, `addi t0, t0, -2048`, `add a0, a0, t0`, `ret`.
Write `addbig`: it returns `a0 + 0x7FFFF800` in `a0` and the original input minus 2000 in `a1`. Build the big constant in `t0` with `lui` and `addi`.

~~~starter
addbig:
  lui t0, 0x7FFFF
  addi t0, t0, 0x7FF
  add a0, a0, t0
  ret
~~~
~~~check
case: addbig(0) = 0x7FFFF800
  li a0, 0
  call addbig
expect a0 = 0x7FFFF800
expect a1 = -2000
case: addbig(1) = 0x7FFFF801
  li a0, 1
  call addbig
expect a0 = 0x7FFFF801
expect a1 = -1999
case: addbig(0x800) = 0x80000000
  li a0, 0x800
  call addbig
expect a0 = 0x80000000
expect a1 = 48
~~~
~~~solution
addbig:
  addi a1, a0, -2000
  lui t0, 0x80000
  addi t0, t0, -2048
  add a0, a0, t0
  ret
~~~
```

## Recap

- `addi rd, rs, imm` has a signed 12-bit constant (-2048 to 2047). There is no `subi`; add a negative.
- `li rd, n` is `addi rd, zero, n` and `mv rd, rs` is `addi rd, rs, 0`. Both are pseudoinstructions.
- `lui` puts 20 bits in the top of a register and zeros in the low 12. With `addi` it builds any 32-bit constant.
- If bit 11 of the constant is 1, `addi` sees a negative number, so add 1 to the `lui` number. `li` does this for you, and uses one `addi` when the value fits in 12 bits.
