# RISC-V registers and your first instructions

```video
SdjPQtMPPmo | DDCA Ch6 - Part 2: RISC-V Instructions · Sarah Harris · 3 min
7_o_ypB5XDY | DDCA Ch6 - Part 3: RISC-V Operands · Sarah Harris · 6 min
```

By the end of this lesson you can read and write the RISC-V instructions `add` and `sub` using register names, and write your first small function in the code box.

## Step 1: A register file with 32 registers

In [An instruction is a set of control bits](#/m5-cpu-1) the CPU had four registers, and an instruction picked them with two-bit fields. RISC-V is the instruction set this course uses for real programs. It is the same machine, only bigger: **32 registers**, each **32 bits** wide in the simulator we use here. (On the course's `cpen211-ssh` servers the registers are 64 bits wide. The ideas in this unit are the same.)

The registers sit in the register file you built in [Register files](#/m4-mem-3): two read ports and one write port. An instruction names three registers, and each name is a **5-bit number**, because 5 bits can pick one of 32 registers:

- `rs1` and `rs2` are the two **source** registers (the read addresses).
- `rd` is the **destination** register (the write address).

Unlike the four-register CPU, the destination is a third, separate field. So one instruction can read two registers and write a different one, with nothing destroyed.

The instructor explained it this way (`From the instructor on Piazza (@336)`): "You can think of these as addresses in a bank of 32 registers. This bank is called X in RISC-V, so: `add x3, x12, x1` means X[3] = X[12] + X[1]".

```text
 instruction:   add   x3 ,  x12 ,  x1
                      rd    rs1    rs2

 register file X (32 registers):
   X[1]  = 5
   X[12] = 7
   X[3]  = (old value)
 
 read X[12] and X[1], the ALU adds them (7 + 5), the sum is written to X[3]
 X[3] = 12      X[12] and X[1] are unchanged
```

```quiz
How many bits does an instruction need to name one of the 32 registers, and why?

- [ ] 32 bits, one bit per register. :: One bit per register would work for a one-hot select, but the instruction would be 32 bits wide for each register name. A number is far shorter.
- [ ] 3 bits, because an instruction names three registers. :: Three is how many registers one instruction names. Each name still has to pick one of 32, so each needs its own bits.
- [ ] 8 bits, because registers hold a byte. :: The width of a register (32 bits) has nothing to do with how many registers there are.
- [x] 5 bits, because 2^5 = 32 different numbers.

> Five bits give 2^5 = 32 different numbers, 0 to 31, one for each register. An `add` names three registers, so its register fields use 3 x 5 = 15 bits.
```

```quiz
Before the instruction, X[1] = 5, X[12] = 7 and X[3] = 100. After `add x3, x12, x1`, what are X[3] and X[12]?

- [ ] X[3] = 107 and X[12] = 7. :: X[3] is only the destination. Its old value is overwritten, not added in.
- [ ] X[3] = 12 and X[12] = 12. :: Only the destination register changes. X[12] is a source and is only read.
- [x] X[3] = 12 and X[12] = 7.
- [ ] X[3] = 5 and X[12] = 12. :: The destination is the first register in the line, X[3], not the last one.

> The first register in the line, X[3], is the destination. It gets 7 + 5 = 12 and its old 100 is lost. The two sources are only read.
```

## Step 2: Register names

Writing `x12` for everything gets hard to read. Assemblers also accept **names**. The names are just different words for the same 32 registers:

```text
 register   name        used for (by convention)
 x0         zero        always 0
 x1         ra          return address
 x2         sp          stack pointer
 x3, x4     gp, tp      set up by the system, leave alone
 x5-x7      t0-t2       temporaries
 x8, x9     s0, s1      saved registers
 x10-x17    a0-a7       function arguments and results
 x18-x27    s2-s11      saved registers
 x28-x31    t3-t6       temporaries
```

Only one of these is a hardware rule: **`x0` is always 0** and ignores writes. It is the `(a1 != 0) ? rf[a1] : 0` trick from [Register files](#/m4-mem-3): the read port returns 0 for address 0. A write to it may land in the flip-flops, but nothing can ever read it back. Every other name is a **convention**: a promise between programmers about what each register is for. The hardware treats `t0` and `s0` identically. The lessons on [calling functions](#/m5-fn-1) explain why the promises exist.

For now remember two groups. `a0` to `a7` carry a function's inputs and its result. `t0` to `t6` are free scratch space.

That is how the code boxes in this course work. The test calls your code as a **function**:

- Your code starts with a **label**: a name followed by a colon, such as `twice_sum:`. The test jumps to that name.
- The inputs arrive in `a0`, `a1`, `a2`, ... (the first input in `a0`).
- You leave the result in `a0`.
- You end with `ret`, which goes back to the test. [Calling a function and coming back](#/m5-fn-1) explains how it works inside.

```code
title: Same registers, different names
lang: riscv
hint: `a0` is `x10`, `a1` is `x11`, and `t0` is `x5`.
hint: First put `a0 + a1` into `x5`, then add `x5` to itself and put the result in `x10`.
hint: `add x5, x10, x11` then `add x10, x5, x5` then `ret`.
Write `twice_sum` using only `x` numbers (no names): it returns `2 * (a0 + a1)` in `a0`. The starter returns `a0` unchanged. Use `x5` as your scratch register (that is `t0`).

~~~starter
twice_sum:
  ret
~~~
~~~check
case: twice_sum(3, 4)
  li a0, 3
  li a1, 4
  call twice_sum
expect a0 = 14
case: twice_sum(10, -4)
  li a0, 10
  li a1, -4
  call twice_sum
expect a0 = 12
case: a1 is not changed
  li a0, 3
  li a1, 4
  call twice_sum
expect a1 = 4
~~~
~~~solution
twice_sum:
  add x5, x10, x11
  add x10, x5, x5
  ret
~~~
```

```quiz
`t0` holds 5 and `t1` holds 9. After `add zero, t0, t1`, what does `zero` hold?

- [x] 0, because `x0` ignores writes.
- [ ] 14, because the sum was written to it. :: The hardware accepts the instruction, but nothing can ever read the sum back from `x0`.
- [ ] 5, because it keeps the first source. :: Nothing copies a source into the destination. The destination gets the sum, or in this case nothing.
- [ ] The assembler refuses it, because `zero` is a special name. :: It assembles fine. Writing to `x0` is legal and simply has no effect, which programs use on purpose to discard a result.

> `x0` reads as 0. The read port returns 0 for address 0, so whatever the write did, every later read of `zero` gives 0. The instruction runs and the sum is lost.
```

## Step 3: `add` and `sub`

The two arithmetic instructions have the same shape: a destination, then two sources.

```asm
add rd, rs1, rs2     # rd = rs1 + rs2
sub rd, rs1, rs2     # rd = rs1 - rs2
```

Everything after `#` is a comment. Each instruction has exactly two sources and one destination, so a longer sum takes several instructions. From Lecture 13 (Oct 22), the C line `a = b + c - d` becomes two instructions with a temporary in between. The slide writes the variable names where the registers go. Read `b`, `c`, `d` and `a` as "whichever registers hold them":

```asm
add t0, b, c         # t0 = b + c
sub a, t0, d         # a = t0 - d
```

Here is the same idea with real registers: if `a1 = 5`, `a2 = 7` and `a3 = 2`, then `add t0, a1, a2` makes `t0 = 12`, and `sub a0, t0, a3` makes `a0 = 10`. Same ritual as in Step 2: inputs in `a0`, `a1`, ..., result in `a0`, then `ret`.

```code
title: Add three numbers
lang: riscv
hint: One `add` takes only two sources, so you need two `add` instructions.
hint: Add `a0` and `a1` into `t0`, then add `a2` to it and write the result into `a0`.
hint: `add t0, a0, a1` then `add a0, t0, a2` then `ret`.
Write `sum3`: it returns `a0 + a1 + a2` in `a0`.

~~~starter
sum3:
  add a0, a0, a1
  ret
~~~
~~~check
case: sum3(1, 2, 3)
  li a0, 1
  li a1, 2
  li a2, 3
  call sum3
expect a0 = 6
case: sum3(10, 20, 30)
  li a0, 10
  li a1, 20
  li a2, 30
  call sum3
expect a0 = 60
case: sum3(5, -5, 7)
  li a0, 5
  li a1, -5
  li a2, 7
  call sum3
expect a0 = 7
~~~
~~~solution
sum3:
  add t0, a0, a1
  add a0, t0, a2
  ret
~~~
```

```code
title: The destination can be a source
lang: riscv
hint: The destination does not have to be a different register from the sources.
hint: Doubling a number is adding it to itself. Do it twice.
hint: `add a0, a0, a0` twice, then `ret`.
Write `quad`: it returns `4 * a0` in `a0`, using only `add`.

~~~starter
quad:
  ret
~~~
~~~check
case: quad(5)
  li a0, 5
  call quad
expect a0 = 20
case: quad(-3)
  li a0, -3
  call quad
expect a0 = -12
case: quad(0)
  li a0, 0
  call quad
expect a0 = 0
~~~
~~~solution
quad:
  add a0, a0, a0
  add a0, a0, a0
  ret
~~~
```

## Step 4: `sub` cares about the order

`add` gives the same answer in either order. `sub` does not. The first source is the one you subtract **from**:

```text
 sub a0, a1, a0      a0 = a1 - a0
 sub a0, a0, a1      a0 = a0 - a1

 with a0 = 3 and a1 = 10:
   sub a0, a1, a0    ->  10 - 3 =  7
   sub a0, a0, a1    ->   3 - 10 = -7
```

Subtracting is done in the ALU by adding the inverted second source plus 1 ([One adder that also subtracts](#/m4-add-3)), so swapping the sources really does swap which number gets inverted. Only the destination changes. `a1` still holds 10 after both lines (unless you also named it as the destination).

```code
title: Subtract the other way round
lang: riscv
hint: The result should be `a1 - a0`.
hint: The first source after the destination is the number you subtract from.
hint: `sub a0, a1, a0` then `ret`.
Write `diff`: it returns `a1 - a0`. The starter subtracts the wrong way round. Run the check and read the failure.

~~~starter
diff:
  sub a0, a0, a1
  ret
~~~
~~~check
case: diff(3, 10)
  li a0, 3
  li a1, 10
  call diff
expect a0 = 7
case: diff(10, 3)
  li a0, 10
  li a1, 3
  call diff
expect a0 = -7
case: diff(-4, -4)
  li a0, -4
  li a1, -4
  call diff
expect a0 = 0
~~~
~~~solution
diff:
  sub a0, a1, a0
  ret
~~~
```

```quiz
`a0` holds 8 and `a1` holds 3. After `sub a1, a0, a1`, what do `a0` and `a1` hold?

- [ ] `a0` = 5 and `a1` = 5. :: Only the destination changes. `a0` is a source here and is not written.
- [x] `a0` = 8 and `a1` = 5.
- [ ] `a0` = 8 and `a1` = -5. :: The subtraction is first source minus second source: 8 - 3, not 3 - 8.
- [ ] `a0` = 5 and `a1` = 3. :: The destination is the first register in the line, which is `a1`.

> The ALU computes `a0 - a1` = 8 - 3 = 5 and writes it to the destination `a1`. `a0` was only read.
```

## Step 5: Put it together

Now combine what you have: two instructions that each read two registers, a temporary, and the right order for `sub`. From Lecture 15 (Oct 29), the lecture's function `diffofsums(f, g, h, i)` computes `result = (f + g) - (h + i)`. Here is a version with the four inputs already in `a0` to `a3`.

```code
title: Difference of sums
lang: riscv
hint: Compute the two sums first and keep each one in its own temporary.
hint: `t0 = a0 + a1` and `t1 = a2 + a3`. Then subtract `t1` from `t0`.
hint: `add t0, a0, a1`, `add t1, a2, a3`, `sub a0, t0, t1`, `ret`.
Write `expr`: it returns `(a0 + a1) - (a2 + a3)` in `a0`.

~~~starter
expr:
  add t0, a0, a1
  ret
~~~
~~~check
case: expr(5, 3, 2, 1)
  li a0, 5
  li a1, 3
  li a2, 2
  li a3, 1
  call expr
expect a0 = 5
case: expr(1, 1, 10, 20)
  li a0, 1
  li a1, 1
  li a2, 10
  li a3, 20
  call expr
expect a0 = -28
case: expr(0, 0, 0, 7)
  li a0, 0
  li a1, 0
  li a2, 0
  li a3, 7
  call expr
expect a0 = -7
case: expr(100, -100, 6, -6)
  li a0, 100
  li a1, -100
  li a2, 6
  li a3, -6
  call expr
expect a0 = 0
~~~
~~~solution
expr:
  add t0, a0, a1
  add t1, a2, a3
  sub a0, t0, t1
  ret
~~~
```

## Recap

- RISC-V has 32 registers of 32 bits. An instruction names registers with 5-bit numbers: `rd` (destination) and `rs1`, `rs2` (sources).
- `x0` (`zero`) is always 0 and ignores writes, which is the one hardware rule among the names. `a0`-`a7`, `t0`-`t6` and the rest are conventions.
- `add rd, rs1, rs2` and `sub rd, rs1, rs2` write only `rd`. For `sub`, the first source is the one you subtract from.
- In these code boxes: inputs arrive in `a0`, `a1`, ..., the result goes in `a0`, and you end with `ret`.
