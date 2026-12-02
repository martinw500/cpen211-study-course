# Labels and branches: if

```video
LfD4n2buV9w | DDCA Ch6 - Part 9: RISC-V Conditional Statements · Sarah Harris · 14 min
```

By the end of this lesson you can mark a place in your code with a label, make the computer skip or jump with `beq`, `bne` and `j`, and write an `if` and an `if/else` by branching on the opposite condition.

## Step 1: A branch loads the PC

Until now every program ran from the top to the bottom. The thing that decides which instruction runs next is the program counter, the PC ([The program counter: fetch, decode, execute](#/m5-cpu-5)). It is a counter with a load ([Counters and shift registers with a load](#/m4-seq-1)): most of the time it counts up, and sometimes it loads a brand-new address.

In SimpleCPU the PC counted 1, 2, 3 because its memory held one whole instruction per address. RISC-V numbers every **byte**, and an instruction is 4 bytes, so the PC normally goes from one instruction to the next by adding **4**.

A **branch** is an instruction that sometimes loads the PC. The first one is `beq` ("branch if equal"):

```asm
beq rs1, rs2, label     # if rs1 == rs2: PC = address of label
                        # otherwise:     PC = PC + 4 (as usual)
```

Here `label` is a **label**: a name followed by a colon, like `target:` below, that marks an instruction. The branch jumps to the instruction just after it. Step 2 says more.

Physically, the ALU subtracts the two registers and looks at the zero flag Z ([The flags N, Z, C and V](#/m4-alu-3)). A 2-way mux in front of the PC picks the label's address when Z = 1 and PC + 4 when Z = 0. `bne` ("branch if not equal") is the same with the choice swapped. When the PC loads the label's address the branch is **taken**. Otherwise it is **not taken**.

From Lecture 13 (Oct 22). `s0` and `s1` are ordinary registers, just like `t0`; the lecture happens to use them.

```text
 addi s0, zero, 4        s0 = 4
 addi s1, zero, 1        s1 = 1
 slli s1, s1, 2          s1 = 1 << 2 = 4
 beq  s0, s1, target     4 == 4, so the branch is taken: PC = target
 addi s1, s1, 1          skipped
 sub  s1, s1, s0         skipped
target:
 add  s1, s1, s0         s1 = 4 + 4 = 8
```

```quiz
From Lecture 13 (Oct 22): the same program, with `bne` in place of `beq`.

~~~text
 addi s0, zero, 4
 addi s1, zero, 1
 slli s1, s1, 2
 bne  s0, s1, target
 addi s1, s1, 1
 sub  s1, s1, s0
target:
 add  s1, s1, s0
~~~

What is `s1` at the end?

- [ ] 8 :: That is the answer for `beq`. Here `s0` and `s1` are equal (both 4), so `bne` is not taken and the next instruction runs.
- [x] 5
- [ ] 1 :: 1 is what `s1` holds right after the `sub`. The last line, `add s1, s1, s0`, still runs, because `target:` is just the next line.
- [ ] 4 :: `s1` only stays 4 if both the `addi` and the `sub` are skipped, which needs a taken branch.

> `bne` is not taken because 4 == 4, so the PC just adds 4 each time: `addi` makes `s1` = 5, `sub` makes it 5 - 4 = 1, and `add` makes it 1 + 4 = 5.
```

```code
title: Bonus unless equal
lang: riscv
hint: When the two numbers are equal you want to skip the `addi`.
hint: `beq a0, a1, done` jumps over the next instruction when they match. Put the label `done:` just before `ret`.
hint: `beq a0, a1, done`, then `addi a0, a0, 10`, then `done:` and `ret`.
Write `bonus`: add 10 to `a0`, unless `a0` equals `a1`, in which case return `a0` unchanged.

~~~starter
bonus:
  addi a0, a0, 10
  ret
~~~
~~~check
case: bonus(5, 6) = 15
  li a0, 5
  li a1, 6
  call bonus
expect a0 = 15
case: bonus(5, 5) = 5
  li a0, 5
  li a1, 5
  call bonus
expect a0 = 5
case: bonus(0, 0) = 0
  li a0, 0
  li a1, 0
  call bonus
expect a0 = 0
case: bonus(-3, 3) = 7
  li a0, -3
  li a1, 3
  call bonus
expect a0 = 7
~~~
~~~solution
bonus:
  beq a0, a1, done
  addi a0, a0, 10
done:
  ret
~~~
```

## Step 2: Labels and the jump `j`

A **label** is a name, then a colon, written in front of an instruction: `target:`. It stands for that instruction's address. You never work out the number. The assembler counts the bytes for you and puts the number into the branch.

```text
 offset   code
   0      j    target
   4      srai s1, s1, 2         never runs
   8      addi s1, s1, 1         never runs
  12      sub  s1, s1, s0        never runs
  16 ->   target:                the label is 16, the offset of the next instruction
  16      add  s1, s1, s0
```

So `target` is just the number 16 here. (The real numbers on a machine are bigger, because the program sits somewhere in memory, but the idea is the same.) Label rules: a label ends with a colon, it can't be an instruction name like `add`, and each label name can be used once in a program.

`j label` ("jump") is the branch with no condition. It always loads the PC. From Lecture 13 (Oct 22): with `s0` = 4 and `s1` = 1, the program above ends with `s1` = 1 + 4 = 5, because the three lines in the middle are jumped over.

```quiz
A line holds only `skip:` and the next line is `ret`. What number does the assembler give `skip`?

- [ ] The address of the instruction written just before the label. :: A label names the place where it is written. The code before it is already behind it.
- [ ] 0, because a line with no instruction has no size. :: The label has no size, but it still has an address: the place where the next instruction goes.
- [ ] The number of times the program has jumped to it so far. :: A label is fixed when the program is assembled. It is not a counter.
- [x] The address of the `ret` instruction that follows it.

> A label stands for the address of the next instruction written after it. `j skip` and `beq ..., skip` both load the PC with that address.
```

```code
title: Skip the bad line
lang: riscv
hint: The line `li a0, 99` must never run.
hint: Add one jump after the `addi` that goes to the label `after`.
hint: Put `j after` right below `addi a0, a0, 1`.
`skipper` should return its argument plus 1. Someone left the line `li a0, 99` in the middle. Do not delete it. Add one instruction so it never runs.

~~~starter
skipper:
  addi a0, a0, 1
  li a0, 99
after:
  ret
~~~
~~~check
case: skipper(4) = 5
  li a0, 4
  call skipper
expect a0 = 5
case: skipper(-1) = 0
  li a0, -1
  call skipper
expect a0 = 0
~~~
~~~solution
skipper:
  addi a0, a0, 1
  j after
  li a0, 99
after:
  ret
~~~
```

## Step 3: `if`: branch on the opposite

Here is the catch. A branch can only **skip** code. It cannot say "run the next line only if". So an `if` is written the other way round: you jump *over* the body when the condition is **false**. From Lecture 13 (Oct 22): "Assembly tests opposite case".

```text
 C                          RISC-V
 if (i == j)                  bne i, j, L1      if i != j, skip the body
   f = g + h;                 add f, g, h       the body
 f = f - i;                 L1:
                              sub f, f, i       runs either way
```

The condition in C is `==`, so the branch tests `!=`. You already did this in `bonus`: C would say "if `a0 != a1`, add 10", and the code branched on `==`.

Trace with `g` = 3, `h` = 4, `f` = 100 first. If `i` = `j` = 5, `bne` is not taken, `f` = 3 + 4 = 7, and the last line makes it 7 - 5 = 2. If `i` = 5 and `j` = 6, `bne` is taken, the `add` is skipped, and `f` = 100 - 5 = 95.

A handy way to build a result is to set a default first, then let the `if` replace it:

```code
title: Same or not
lang: riscv
hint: Set the answer to 0 first, then replace it by 1 only when the inputs are equal.
hint: Branch over `li a0, 1` with `bne`. Copy `a0` to another register first, because you are about to write the answer there.
hint: `mv t0, a0`, `li a0, 0`, `bne t0, a1, done`, `li a0, 1`, `done:` and `ret`.
Write `same`: return 1 if `a0` equals `a1`, otherwise 0. Use only `beq` or `bne`.

~~~starter
same:
  li a0, 0
  ret
~~~
~~~check
case: same(7, 7) = 1
  li a0, 7
  li a1, 7
  call same
expect a0 = 1
case: same(7, 8) = 0
  li a0, 7
  li a1, 8
  call same
expect a0 = 0
case: same(0, 0) = 1
  li a0, 0
  li a1, 0
  call same
expect a0 = 1
case: same(-1, 1) = 0
  li a0, -1
  li a1, 1
  call same
expect a0 = 0
~~~
~~~solution
same:
  mv t0, a0
  li a0, 0
  bne t0, a1, done
  li a0, 1
done:
  ret
~~~
```

```code
title: The lecture's if
lang: riscv
hint: `f` starts at 100. Keep it in a temporary register.
hint: The inputs are `g` = `a0`, `h` = `a1`, `i` = `a2`, `j` = `a3`. Skip the `add` when `a2 != a3`.
hint: `li t0, 100`, `bne a2, a3, L1`, `add t0, a0, a1`, `L1:`, `sub a0, t0, a2`, `ret`.
Based on Lecture 13 (Oct 22): write `fbase(g, h, i, j)` with `g` in `a0`, `h` in `a1`, `i` in `a2`, `j` in `a3`. It does `f = 100; if (i == j) f = g + h; f = f - i;` and returns `f`.

~~~starter
fbase:
  li t0, 100
  add t0, a0, a1
  sub a0, t0, a2
  ret
~~~
~~~check
case: fbase(3, 4, 5, 5) = 2
  li a0, 3
  li a1, 4
  li a2, 5
  li a3, 5
  call fbase
expect a0 = 2
case: fbase(3, 4, 5, 6) = 95
  li a0, 3
  li a1, 4
  li a2, 5
  li a3, 6
  call fbase
expect a0 = 95
case: fbase(10, 20, 0, 0) = 30
  li a0, 10
  li a1, 20
  li a2, 0
  li a3, 0
  call fbase
expect a0 = 30
case: fbase(10, 20, 1, 0) = 99
  li a0, 10
  li a1, 20
  li a2, 1
  li a3, 0
  call fbase
expect a0 = 99
~~~
~~~solution
fbase:
  li t0, 100
  bne a2, a3, L1
  add t0, a0, a1
L1:
  sub a0, t0, a2
  ret
~~~
```

```quiz
A student turns `if (x == 0) y = 5;` into this and finds that `y` is 5 for every non-zero `x`.

~~~text
 li  y, 0
 beq x, zero, skip
 li  y, 5
skip:
~~~

What went wrong?

- [ ] `li y, 5` should come before the branch, not after it. :: Moving it above the branch would set `y` to 5 every time, which is worse.
- [x] `beq` skips the body when x is 0. The branch should be `bne`.
- [ ] A label can only be used by `j`, never by a branch. :: Branches and jumps both take a label. `beq x, zero, skip` is legal.
- [ ] The register `zero` can't be compared with `x` at all. :: `zero` is a register like any other here. The comparison is fine.

> The branch must skip the body when the condition is false. The condition is `x == 0`, so the skip happens when `x != 0`, which is `bne x, zero, skip`.
```

## Step 4: `if/else`: the `j done`

An `if/else` has two bodies, and exactly one must run. From Lecture 13 (Oct 22), with `f` in `s0`, `g` in `s1`, `h` in `s2`, `i` in `s3` and `j` in `s4`:

```text
 C                          RISC-V
 if (i == j)                  bne s3, s4, L1    not equal: go to the else part
   f = g + h;                 add s0, s1, s2    then part
                              j   done          skip the else part
 else                       L1:
   f = f - i;                 sub s0, s0, s3    else part
                            done:
```

The `j done` is the line people forget. The then part sits right above the else part in memory. With no `j`, when the then part finishes, the PC adds 4 and walks straight into the else part, so **both** run.

Trace with `i` = `j` = 5, `g` = 3, `h` = 4, `f` = 100. With `j done`: `f` = 7, then jump to `done`. Result 7. Without it: `f` = 7, and then `sub` runs too: 7 - 5 = 2.

```quiz
In the lecture's if/else, the `j done` line is deleted. `g` = 3, `h` = 4, `i` = `j` = 5 and `f` starts at 100. What is `f` at the end?

- [x] 2
- [ ] 7, the same as before. :: Only with the `j done`. Without it the PC walks on from the `add` into the `sub`.
- [ ] 95 :: 95 is the else part on its own (100 - 5). The branch is not taken here, so the else part is not the first thing that runs.
- [ ] The program never finishes. :: No loop is involved. The instructions just run top to bottom and stop.

> The `bne` is not taken, so the then part runs: `f` = 7. With no jump the else part runs too: `f` = 7 - 5 = 2.
```

```code
title: Add or subtract
lang: riscv
hint: Press Check and read which case fails. The equal case ends too low, so both parts are running.
hint: The then part needs a jump over the else part.
hint: Add `j done` right after `add a0, a0, a1`.
This function does `if (a0 == a1) a0 = a0 + a1; else a0 = a0 - a1;` and returns `a0`. It is missing one line. Add it.

~~~starter
addsub:
  bne a0, a1, other
  add a0, a0, a1
other:
  sub a0, a0, a1
done:
  ret
~~~
~~~check
case: addsub(4, 4) = 8
  li a0, 4
  li a1, 4
  call addsub
expect a0 = 8
case: addsub(7, 3) = 4
  li a0, 7
  li a1, 3
  call addsub
expect a0 = 4
case: addsub(0, 0) = 0
  li a0, 0
  li a1, 0
  call addsub
expect a0 = 0
case: addsub(2, 9) = -7
  li a0, 2
  li a1, 9
  call addsub
expect a0 = -7
~~~
~~~solution
addsub:
  bne a0, a1, other
  add a0, a0, a1
  j done
other:
  sub a0, a0, a1
done:
  ret
~~~
```

## Step 5: Put it together

```code
title: Pick one of two
lang: riscv
hint: A zero in `a0` means "take `b`". Anything else means "take `c`".
hint: Branch with `bne a0, zero, other`. The then part copies `a1`, then jumps over the else part.
hint: `bne a0, zero, other`, `mv a0, a1`, `j done`, `other:`, `mv a0, a2`, `done:`, `ret`.
Write `pick(a, b, c)` with `a` in `a0`, `b` in `a1` and `c` in `a2`. It returns `b` if `a` is 0, and `c` for any other `a`.

~~~starter
pick:
  mv a0, a1
  ret
~~~
~~~check
case: pick(0, 7, 9) = 7
  li a0, 0
  li a1, 7
  li a2, 9
  call pick
expect a0 = 7
case: pick(1, 7, 9) = 9
  li a0, 1
  li a1, 7
  li a2, 9
  call pick
expect a0 = 9
case: pick(-5, 7, 9) = 9
  li a0, -5
  li a1, 7
  li a2, 9
  call pick
expect a0 = 9
case: pick(0, -2, 3) = -2
  li a0, 0
  li a1, -2
  li a2, 3
  call pick
expect a0 = -2
~~~
~~~solution
pick:
  bne a0, zero, other
  mv a0, a1
  j done
other:
  mv a0, a2
done:
  ret
~~~
```

```quiz
In the if/else shape the then part ends with `j done`, but the else part has no jump after it. Why is none needed?

- [ ] The assembler adds the missing jump for you when it sees a label. :: The assembler only translates what you write. It never adds instructions.
- [ ] The `ret` after it makes the processor skip back to the top of the function. :: `ret` returns to whoever called the function. It has nothing to do with the else part.
- [x] `done:` follows the else part, so the PC just carries on to it.
- [ ] The else part always runs last, so nothing can follow it, whatever the branch did. :: Which part runs depends on the branch. If the then part ran, the else part must be skipped.

> Only the part written first needs a jump, because the part written second is followed directly by the code that comes after the whole `if/else`.
```

## Recap

- A branch is the PC loading a new address. Taken means PC = the label's address. Not taken means PC + 4.
- A label is a name with a colon for the address of the next instruction. `j label` always jumps.
- `beq` and `bne` compare two registers for equal and not equal.
- An `if` branches over its body on the **opposite** condition. An `if/else` needs a `j done` at the end of the then part, or both parts run.
