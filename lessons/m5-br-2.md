# Less than: signed and unsigned comparisons

```video
soJmKmVqiZE | DDCA Ch6 - Part 21: Signed and Unsigned RISC-V Instructions · Sarah Harris · 8 min
```

By the end of this lesson you can branch on less-than with `blt`, `bge`, `bltu` and `bgeu`, turn a comparison into a 0 or 1 with `slt` and `sltiu`, and choose signed or unsigned from what the bits mean.

## Step 1: `blt` and `bge`

`beq` and `bne` only ask "equal or not". To ask "smaller", RISC-V has two more branches:

```asm
blt rs1, rs2, label     # branch if rs1 <  rs2  (signed)
bge rs1, rs2, label     # branch if rs1 >= rs2  (signed)
```

You might expect four, with `bgt` (greater than) and `ble` (less or equal) too. They exist, but only as **pseudoinstructions**: names the assembler rewrites into real ones. The trick is to swap the two registers:

```text
 bgt a, b, L   is rewritten as   blt b, a, L     (a > b means b < a)
 ble a, b, L   is rewritten as   bge b, a, L     (a <= b means b >= a)
 beqz a, L     is rewritten as   beq a, zero, L  (branch if a is 0)
 bnez a, L     is rewritten as   bne a, zero, L  (branch if a is not 0)
```

The hardware only has to compare two registers in two directions. Swapping the inputs gives the other two for free.

A worked use, with `a0` = 3 and `a1` = 9. We want the larger one in `a0`. If `a0 >= a1` we are already done, so the `bge` skips the copy:

```text
 bge a0, a1, done     3 >= 9 is false, not taken
 mv  a0, a1           a0 = 9
done:
```

With `a0` = 9 and `a1` = 3 the branch is taken and `a0` stays 9.

```quiz
Which line is what the assembler makes of `bgt t1, t2, L`?

- [ ] `blt t1, t2, L` :: That branches when t1 < t2, the opposite direction. Writing the two registers in the same order does not flip the test.
- [ ] `bge t2, t1, L` :: This is `ble`. It is also taken when the two registers are equal, but `bgt` must not be.
- [ ] `bge t1, t2, L` :: This also branches when the two are equal, and `bgt` does not.
- [x] `blt t2, t1, L`

> `t1 > t2` means the same as `t2 < t1`, so `bgt` is `blt` with the registers swapped. Neither takes the branch when the two are equal.
```

```code
title: The larger of two
lang: riscv
hint: Decide first when `a0` is already the answer.
hint: `bge a0, a1, done` skips the copy. Put `done:` just before `ret`.
hint: `bge a0, a1, done`, `mv a0, a1`, `done:`, `ret`.
Write `max`: return the larger of the signed numbers `a0` and `a1`.

~~~starter
max:
  ret
~~~
~~~check
case: max(3, 9) = 9
  li a0, 3
  li a1, 9
  call max
expect a0 = 9
case: max(9, 3) = 9
  li a0, 9
  li a1, 3
  call max
expect a0 = 9
case: max(-4, -9) = -4
  li a0, -4
  li a1, -9
  call max
expect a0 = -4
case: max(-4, 2) = 2
  li a0, -4
  li a1, 2
  call max
expect a0 = 2
case: max(5, 5) = 5
  li a0, 5
  li a1, 5
  call max
expect a0 = 5
~~~
~~~solution
max:
  bge a0, a1, done
  mv a0, a1
done:
  ret
~~~
```

## Step 2: The same bits, two answers

Eight bits `1000 0000` are 128 as an unsigned number and -128 as a signed number ([Comparators](#/m4-alu-1)). The same goes for 32 bits. So "is s1 less than s2?" has two different answers for the same bit patterns, and the CPU must be told which one you mean.

[Comparing with flags, and SLT](#/m4-alu-4) showed the hardware: subtract, then signed less-than is `N ^ V` and unsigned less-than is `~C`. What is new: RISC-V has **no flags register** that a program can read. Each branch does its own subtraction inside and looks at the right flags itself. You choose with the **name**:

```text
 blt  / bge     signed       uses N ^ V
 bltu / bgeu    unsigned     uses ~C
```

From Lecture 15 (Oct 29): `s1` = `0x80000000` and `s2` = `0x40000000`.

```text
 blt  s1, s2, L     s1 = -2^31, s2 = 2^30:  -2^31 < 2^30   taken
 bltu s1, s2, L     s1 =  2^31, s2 = 2^30:   2^31 > 2^30   not taken

 s1 - s2 = 0x40000000:  N = 0, C = 1 (no borrow), V = 1 (the sign flipped)
 N ^ V = 1 -> blt taken.        ~C = 0 -> bltu not taken.
```

```quiz
Based on Lecture 15 (Oct 29): `s1` holds `0xFFFFFFFF` and `s2` holds 1. What do `blt s1, s2, L` and `bltu s1, s2, L` do?

- [x] `blt` is taken and `bltu` is not.
- [ ] Both are taken, because 0xFFFFFFFF is smaller than 1 either way. :: Only the signed reading, -1 < 1, makes it smaller. Unsigned, 0xFFFFFFFF is the biggest 32-bit number.
- [ ] Neither is taken, because 0xFFFFFFFF is the larger number either way. :: Signed, 0xFFFFFFFF is -1, which is below 1.
- [ ] `bltu` is taken and `blt` is not. :: This has the two readings the wrong way round.

> `blt` reads the bits as -1 and 1, and -1 < 1. `bltu` reads them as 4,294,967,295 and 1, and that is not less than 1. The registers hold the same bits. Only the instruction name changed the answer.
```

```code
title: The larger of two, unsigned
lang: riscv
hint: This is `max` again, but the numbers are unsigned. The starter compares them as signed, so 0xFFFFFFFF counts as -1.
hint: Switch to the unsigned branch.
hint: `bgeu a0, a1, done`, `mv a0, a1`, `done:`, `ret`.
Write `maxu`: return the larger of `a0` and `a1`, both read as **unsigned** numbers.

~~~starter
maxu:
  bge a0, a1, done
  mv a0, a1
done:
  ret
~~~
~~~check
case: maxu(0xFFFFFFFF, 1) = 0xFFFFFFFF
  li a0, 0xFFFFFFFF
  li a1, 1
  call maxu
expect a0 = 0xFFFFFFFF
case: maxu(1, 0xFFFFFFFF) = 0xFFFFFFFF
  li a0, 1
  li a1, 0xFFFFFFFF
  call maxu
expect a0 = 0xFFFFFFFF
case: maxu(0x80000000, 0x40000000) = 0x80000000
  li a0, 0x80000000
  li a1, 0x40000000
  call maxu
expect a0 = 0x80000000
case: maxu(3, 9) = 9
  li a0, 3
  li a1, 9
  call maxu
expect a0 = 9
~~~
~~~solution
maxu:
  bgeu a0, a1, done
  mv a0, a1
done:
  ret
~~~
```

## Step 3: `slt`, `sltu` and the immediate forms

A branch changes the PC. Sometimes you want the comparison as a plain number, to store it, add it or return it. The `slt` family writes a 1 or a 0 into a register:

```asm
slt   rd, rs1, rs2     # rd = 1 if rs1 < rs2 (signed), else 0
sltu  rd, rs1, rs2     # the same, unsigned
slti  rd, rs1, imm     # signed, against a 12-bit constant
sltiu rd, rs1, imm     # unsigned, against a 12-bit constant
```

This is the ALU's SLT from [Comparing with flags, and SLT](#/m4-alu-4). Lecture 10's answer to "what is SLT good for?" was: RISC-V programs can't read flags, so SLT hands the comparison over as an ordinary result.

One detail: the 12-bit immediate is **sign-extended** to 32 bits first ([Sign extension and zero extension](#/m1-sign-5)), even for `sltiu`. So `sltiu t3, s1, -1` compares against `0xFFFFFFFF`, the biggest unsigned number. From Lecture 15 (Oct 29): with `s1` = `0x80000000`, `t3` = 1.

That gives a classic trick. "Is x between 0 and 9?" normally needs two comparisons. But a negative x, read as unsigned, is a huge number (-3 is `0xFFFFFFFD`). So one unsigned compare, `x < 10`, rejects both the too-big and the negative values at once.

```quiz
`sltiu t0, a0, -1` is run twice, with `a0` = `0xFFFFFFFF` and then with `a0` = 5. What does `t0` hold after each?

- [ ] 1, then 0, because -1 is the smallest number and nothing is below it. :: The constant is turned into 0xFFFFFFFF and compared as unsigned, the largest number. Almost everything is below it.
- [x] 0, then 1, because both compare against 0xFFFFFFFF as unsigned numbers.
- [ ] 0, then 0, because the immediate -1 is negative and 5 and 0xFFFFFFFF are not. :: `sltiu` does not use the sign of the immediate. It compares unsigned.
- [ ] 1, then 1, because `sltiu` ignores the constant. :: The constant is not ignored. 0xFFFFFFFF is not below itself, so the first answer is 0.

> The immediate -1 becomes `0xFFFFFFFF`. `0xFFFFFFFF < 0xFFFFFFFF` is false (0), and `5 < 0xFFFFFFFF` is true (1).
```

```code
title: Is it a single digit?
lang: riscv
hint: Check a negative number first: -3 as an unsigned number is huge.
hint: One `sltiu` compares `a0` with 10 as unsigned numbers. That handles the negative numbers too.
hint: `sltiu a0, a0, 10` and then `ret`.
Write `inrange`: return 1 if `0 <= a0 < 10`, otherwise 0. Use one `sltiu`.

~~~starter
inrange:
  slti a0, a0, 10
  ret
~~~
~~~check
case: inrange(0) = 1
  li a0, 0
  call inrange
expect a0 = 1
case: inrange(9) = 1
  li a0, 9
  call inrange
expect a0 = 1
case: inrange(10) = 0
  li a0, 10
  call inrange
expect a0 = 0
case: inrange(-1) = 0
  li a0, -1
  call inrange
expect a0 = 0
case: inrange(-3) = 0
  li a0, -3
  call inrange
expect a0 = 0
case: inrange(0x7FFFFFFF) = 0
  li a0, 0x7FFFFFFF
  call inrange
expect a0 = 0
~~~
~~~solution
inrange:
  sltiu a0, a0, 10
  ret
~~~
```

```quiz
`blt` already exists. When is `slt` the better tool?

- [x] When you want the answer as a number to keep, like a counter.
- [ ] Always, because it runs in one cycle and a branch takes more of them. :: Both are single instructions here. Speed is not the reason.
- [ ] When the numbers are unsigned, because `blt` can only compare signed ones. :: `bltu` is the unsigned branch, and `sltu` is the unsigned set. Both kinds exist for both.
- [ ] When a label is too far away to reach, because `slt` does not need one. :: That is a real limit of branches, but it is not what `slt` is for. It is a comparison whose result is a number.

> A branch only decides what runs next. `slt` leaves a 1 or a 0 in a register, which you can add, store or return like any other value.
```

## Step 4: DDCA Exercise 6.9

From DDCA Exercise 6.9: "Convert the following high-level code snippets into RISC-V assembly language. Assume that the (signed) integer variables g and h are in registers a0 and a1, respectively. Clearly comment your code." The checks read `a0` and `a1` afterwards, so write the result back into the register that holds the variable.

```code
title: Exercise 6.9 (a)
lang: riscv
hint: Branch over the then part when `g > h` is false, which means `g <= h`.
hint: `ble a0, a1, else` goes to the else part. The then part ends with `j done`.
hint: `ble a0, a1, else`, `addi a0, a0, 1`, `j done`, `else:`, `addi a1, a1, -1`, `done:`, `ret`.
From DDCA Exercise 6.9 (a): `if (g > h) g = g + 1; else h = h − 1;` with `g` in `a0` and `h` in `a1` (signed).

~~~starter
ex69a:
  addi a0, a0, 1
  addi a1, a1, -1
  ret
~~~
~~~check
case: g=5 h=3 gives g=6 h=3
  li a0, 5
  li a1, 3
  call ex69a
expect a0 = 6
expect a1 = 3
case: g=2 h=9 gives g=2 h=8
  li a0, 2
  li a1, 9
  call ex69a
expect a0 = 2
expect a1 = 8
case: g=4 h=4 gives g=4 h=3
  li a0, 4
  li a1, 4
  call ex69a
expect a0 = 4
expect a1 = 3
case: g=-1 h=-5 gives g=0 h=-5
  li a0, -1
  li a1, -5
  call ex69a
expect a0 = 0
expect a1 = -5
case: g=-5 h=-1 gives g=-5 h=-2
  li a0, -5
  li a1, -1
  call ex69a
expect a0 = -5
expect a1 = -2
case: g=0x80000000 h=1 gives g=0x80000000 h=0
  li a0, 0x80000000
  li a1, 1
  call ex69a
expect a0 = 0x80000000
expect a1 = 0
~~~
~~~solution
ex69a:
  ble a0, a1, else      # g <= h: take the else part
  addi a0, a0, 1        # g = g + 1
  j done                # skip the else part
else:
  addi a1, a1, -1       # h = h - 1
done:
  ret
~~~
```

```code
title: Exercise 6.9 (b)
lang: riscv
hint: The body runs when `g <= h`, so skip it when `g > h`.
hint: `bgt a0, a1, else` goes to the else part. Remember the `j done`.
hint: `bgt a0, a1, else`, `li a0, 0`, `j done`, `else:`, `li a1, 0`, `done:`, `ret`.
From DDCA Exercise 6.9 (b): `if (g <= h) g = 0; else h = 0;` with `g` in `a0` and `h` in `a1` (signed).

~~~starter
ex69b:
  li a0, 0
  ret
~~~
~~~check
case: g=3 h=9 gives g=0 h=9
  li a0, 3
  li a1, 9
  call ex69b
expect a0 = 0
expect a1 = 9
case: g=9 h=3 gives g=9 h=0
  li a0, 9
  li a1, 3
  call ex69b
expect a0 = 9
expect a1 = 0
case: g=4 h=4 gives g=0 h=4
  li a0, 4
  li a1, 4
  call ex69b
expect a0 = 0
expect a1 = 4
case: g=-5 h=-1 gives g=0 h=-1
  li a0, -5
  li a1, -1
  call ex69b
expect a0 = 0
expect a1 = -1
case: g=-1 h=-5 gives g=-1 h=0
  li a0, -1
  li a1, -5
  call ex69b
expect a0 = -1
expect a1 = 0
case: g=0x80000000 h=1 gives g=0 h=1
  li a0, 0x80000000
  li a1, 1
  call ex69b
expect a0 = 0
expect a1 = 1
~~~
~~~solution
ex69b:
  bgt a0, a1, else      # g > h: take the else part
  li a0, 0              # g = 0
  j done                # skip the else part
else:
  li a1, 0              # h = 0
done:
  ret
~~~
```

## Step 5: Put it together

```code
title: The sign of a number
lang: riscv
hint: There are three outcomes, so test twice. Check the positive case first.
hint: `bgt a0, zero, pos`, then `blt a0, zero, neg`. If neither is taken, `a0` is already 0.
hint: `bgt a0, zero, pos`, `blt a0, zero, neg`, `ret`, then `pos:` with `li a0, 1` and `ret`, and `neg:` with `li a0, -1` and `ret`.
Write `sign`: return 1 if the signed number in `a0` is positive, -1 if it is negative, and 0 if it is 0.

~~~starter
sign:
  ret
~~~
~~~check
case: sign(25) = 1
  li a0, 25
  call sign
expect a0 = 1
case: sign(-25) = -1
  li a0, -25
  call sign
expect a0 = -1
case: sign(0) = 0
  li a0, 0
  call sign
expect a0 = 0
case: sign(0x80000000) = -1
  li a0, 0x80000000
  call sign
expect a0 = -1
case: sign(0x7FFFFFFF) = 1
  li a0, 0x7FFFFFFF
  call sign
expect a0 = 1
~~~
~~~solution
sign:
  bgt a0, zero, pos
  blt a0, zero, neg
  ret
pos:
  li a0, 1
  ret
neg:
  li a0, -1
  ret
~~~
```

Last, a use for an unsigned branch. RISC-V has no "add with carry-out" and no overflow flag. From Lecture 15 (Oct 29): to find out whether an unsigned add wrapped around, add, then compare the sum with one of the inputs:

```text
 add  t0, t1, t2
 bltu t0, t1, carryout       if the sum is below t1, the add wrapped
```

```quiz
From Lecture 15 (Oct 29), with `t1` = -1 (`0xFFFFFFFF`) and `t2` = 1, the code above runs. Is `carryout` taken?

- [ ] No. -1 + 1 = 0 does not overflow as a signed add, so nothing is found. :: This test looks for an unsigned carry. The same add can overflow in one reading and not the other.
- [ ] No. `bltu` compares signed numbers, and 0 < -1 is false, so it is not taken. :: The `u` in `bltu` means unsigned, so -1 is read as 0xFFFFFFFF.
- [ ] It depends on `t2`, which the test never looks at, so nothing can be said. :: The test does use `t2`, through the sum. Here the sum is 0.
- [x] Yes. The sum wrapped to 0, which is below 0xFFFFFFFF as unsigned.

> Read unsigned, the add is 4,294,967,295 + 1 = 2^32, which needs 33 bits, so a carry came out. The register keeps 0. Without a wrap a sum is never below an input, so a smaller sum means a carry.
```

## Recap

- `blt`/`bge` compare signed and `bltu`/`bgeu` compare unsigned. The same bits can give opposite answers, and you choose by the name.
- `bgt`, `ble`, `beqz` and `bnez` are pseudoinstructions the assembler rewrites, with the registers swapped or `zero` filled in.
- `slt`, `sltu`, `slti` and `sltiu` write a 1 or 0 into a register. The immediate is sign-extended even for `sltiu`.
- One `sltiu x, 10` tests `0 <= x < 10`, because a negative x is a huge unsigned number.
