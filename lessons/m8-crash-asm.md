# Crash 4½: RISC-V assembly from zero

This lesson teaches you to write RISC-V assembly, one piece at a time, with a small exercise for each piece, and ends with how to run it on the lab server. Do it before Crash 5. Crash 5 then explains the bigger ideas: how memory is laid out, functions and the stack, printing, and machine code.

## Step 1: What assembly is

**What it's for.** A processor only understands instructions: small steps like "add these two registers" or "jump to that line". Assembly is those instructions written as text, one per line. A tool called the **assembler** turns each line into the 32-bit number the processor reads.

**What it looks like:**

```asm
answer:              # a label: a name for this place in the code
  li   a0, 42        # put the number 42 in register a0
  ret                # done: go back to whoever called this
```

Reading it piece by piece:

- `answer:` is a **label**, a name for a place in the code. It ends with `:`.
- `li a0, 42` is one instruction. The operation comes first (`li`, "load immediate"), then the **destination** register (`a0`), then the rest.
- `#` starts a comment. The assembler ignores the rest of the line.
- `ret` ends the function and goes back.

**Registers.** A register is one of the processor's 32 small storage boxes, like the register file you built in Lab 7. Each holds one number. In these lessons you'll mostly use:

| Name | Use |
|---|---|
| `a0`, `a1`, ... `a7` | the inputs to your function arrive here, and the answer goes back in `a0` |
| `t0`, `t1`, ... `t6` | scratch space, use them freely |
| `zero` | always 0 |

**How the page checks your code.** You write a **function**: a label, some instructions, then `ret`. The page puts the inputs in `a0` and `a1`, runs your function, and looks at `a0` when it comes back. If the code has a typo, the page says it did not assemble and names the line.

```code
title: Your first function
lang: riscv
hint: Press Check. The function returns whatever was already in a0.
hint: `li` puts a number in a register: `li a0, 42`.
hint: `answer:`, then `li a0, 42`, then `ret`.
Write `answer`: it returns 42.

~~~starter
answer:
  # one line here
  ret
~~~
~~~check
case: answer() = 42
  li a0, 0
  call answer
expect a0 = 42
~~~
~~~solution
answer:
  li a0, 42
  ret
~~~
```

## Step 2: Arithmetic

**What it's for.** Adding and subtracting numbers in registers. Every instruction names the destination first, then the sources:

| Instruction | Does |
|---|---|
| `add  t0, t1, t2` | t0 = t1 + t2 |
| `sub  t0, t1, t2` | t0 = t1 − t2 |
| `addi t0, t1, 5` | t0 = t1 + 5 (the "i" means the 5 is written in the instruction) |
| `mv   t0, t1` | t0 = t1 (a copy) |
| `li   t0, 7` | t0 = 7 |

There's no `subi`: to subtract 5, write `addi t0, t1, -5`.

Example: a0 = 9 and a1 = 4. `sub t0, a0, a1` makes t0 = 5. `addi a0, t0, 10` makes a0 = 15.

```code
title: From scratch: a − b + 10
lang: riscv
hint: Two instructions before `ret`: a `sub` into a scratch register, then an `addi` into a0.
hint: `sub t0, a0, a1` gives a − b. Then add 10 and put it in a0.
hint: `sub t0, a0, a1`, `addi a0, t0, 10`, `ret`.
Write `diffplus`: a arrives in `a0` and b in `a1`. Return a − b + 10 in `a0`. Example: 9 and 4 give 15.

~~~starter
diffplus:
  # your instructions here
  ret
~~~
~~~check
case: diffplus(9, 4) = 15
  li a0, 9
  li a1, 4
  call diffplus
expect a0 = 15
case: diffplus(2, 20) = -8
  li a0, 2
  li a1, 20
  call diffplus
expect a0 = -8
~~~
~~~solution
diffplus:
  sub  t0, a0, a1
  addi a0, t0, 10
  ret
~~~
```

## Step 3: Bits: AND, OR, shifts

**What it's for.** Working on single bits, and multiplying or dividing by 2, 4, 8 ... quickly.

| Instruction | Does |
|---|---|
| `and t0, t1, t2` / `andi t0, t1, 15` | bitwise AND (also `or`, `ori`, `xor`, `xori`) |
| `slli t0, t1, 3` | shift left by 3: t0 = t1 × 8 |
| `srli t0, t1, 1` | shift right by 1, 0s come in: unsigned ÷ 2 |
| `srai t0, t1, 1` | shift right by 1, the sign bit is copied: signed ÷ 2 |

Example: a0 = 45, which is `10_1101`. `andi a0, a0, 15` keeps the low 4 bits: `1101` = 13. Then `slli a0, a0, 3` gives 13 × 8 = 104.

```code
title: From scratch: keep the low 4 bits, then times 8
lang: riscv
hint: 15 is `1111` in binary, so AND with 15 keeps exactly the low 4 bits.
hint: `andi a0, a0, 15`, then shift left by 3 for × 8.
hint: `andi a0, a0, 15`, `slli a0, a0, 3`, `ret`.
Write `low4x8`: keep only the low 4 bits of `a0`, multiply that by 8 with a shift, and return it. Example: 45 gives 104.

~~~starter
low4x8:
  # your instructions here
  ret
~~~
~~~check
case: low4x8(45) = 104
  li a0, 45
  call low4x8
expect a0 = 104
case: low4x8(16) = 0
  li a0, 16
  call low4x8
expect a0 = 0
case: low4x8(7) = 56
  li a0, 7
  call low4x8
expect a0 = 56
~~~
~~~solution
low4x8:
  andi a0, a0, 15
  slli a0, a0, 3
  ret
~~~
```

## Step 4: Branches: making a decision

**What it's for.** Normally the next line runs. A **branch** compares two registers and, if the test is true, jumps to a label instead. That's how you write "if".

| Instruction | Jumps to L when |
|---|---|
| `beq t0, t1, L` | t0 == t1 |
| `bne t0, t1, L` | t0 != t1 |
| `blt t0, t1, L` | t0 < t1 |
| `bge t0, t1, L` | t0 ≥ t1 |
| `j L` | always |

**The trick for "if".** You branch *around* the code that shouldn't run. So the branch tests the *opposite* of the "if".

Example: return the bigger of a0 and a1. If a0 is already the bigger one (a0 ≥ a1), skip the copy. Otherwise copy a1 into a0.

```asm
max2:
  bge  a0, a1, done    # a0 >= a1: a0 is already the answer, skip the copy
  mv   a0, a1          # otherwise the answer is a1
done:
  ret
```

Trace with a0 = 3, a1 = 7: is 3 ≥ 7? No, so no jump. `mv` runs: a0 = 7. Then `ret`.

```code
title: From scratch: the smaller number
lang: riscv
hint: Same shape as `max2`, but skip the copy when a0 is already the smaller one.
hint: "a0 is already the smaller" means a0 < a1: `blt a0, a1, done`.
hint: `min2:`, `blt a0, a1, done`, `mv a0, a1`, `done:`, `ret`.
Write `min2`: return the smaller of `a0` and `a1`.

~~~starter
min2:
  # your instructions here
  ret
~~~
~~~check
case: min2(3, 7) = 3
  li a0, 3
  li a1, 7
  call min2
expect a0 = 3
case: min2(9, 2) = 2
  li a0, 9
  li a1, 2
  call min2
expect a0 = 2
case: min2(-5, 1) = -5
  li a0, -5
  li a1, 1
  call min2
expect a0 = -5
~~~
~~~solution
min2:
  blt a0, a1, done
  mv  a0, a1
done:
  ret
~~~
```

## Step 5: Loops

**What it's for.** Doing something many times. A loop is a label at the top, a test that jumps out when you're done, the body, and a `j` back to the top.

Example: multiply a0 × a1 by adding a0 to a total, a1 times.

```asm
mult:
  li   t0, 0           # total = 0
loop:
  beq  a1, zero, done  # no more times left? leave
  add  t0, t0, a0      # total = total + a0
  addi a1, a1, -1      # one fewer time left
  j    loop            # back to the test
done:
  mv   a0, t0          # the answer goes in a0
  ret
```

Trace with a0 = 4, a1 = 3:

| Pass | a1 at the test | total after the body |
|---|---|---|
| 1 | 3 | 4 |
| 2 | 2 | 8 |
| 3 | 1 | 12 |
| test | 0: leave | 12 |

```code
title: From scratch: count the 1 bits
lang: riscv
hint: Loop while a0 isn't 0. Each pass: add the bottom bit (`andi t1, a0, 1`) to a count, then shift a0 right by 1 (`srli`).
hint: `li t0, 0` / `loop: beq a0, zero, done` / `andi t1, a0, 1` / `add t0, t0, t1` / `srli a0, a0, 1` / `j loop`
hint: At `done:`, `mv a0, t0` and `ret`.
Write `ones`: return how many bits of `a0` are 1. Example: 13 (`1101`) gives 3. Treat `a0` as unsigned (use `srli`, so 0s come in at the top).

~~~starter
ones:
  # your instructions here
  ret
~~~
~~~check
case: ones(13) = 3
  li a0, 13
  call ones
expect a0 = 3
case: ones(0) = 0
  li a0, 0
  call ones
expect a0 = 0
case: ones(255) = 8
  li a0, 255
  call ones
expect a0 = 8
case: ones(-1) = 32
  li a0, -1
  call ones
expect a0 = 32
~~~
~~~solution
ones:
  li   t0, 0
loop:
  beq  a0, zero, done
  andi t1, a0, 1
  add  t0, t0, t1
  srli a0, a0, 1
  j    loop
done:
  mv   a0, t0
  ret
~~~
```

## Step 6: Memory: lw and sw

**What it's for.** 32 registers aren't enough for a list of 1000 numbers. Lists live in **memory**: a long row of bytes, each with a number called its **address**. One word (one 32-bit number) takes 4 bytes, so the words of a list sit at addresses 4 apart.

- `lw t0, 8(a0)` loads the word at address a0 + 8 into t0.
- `sw t0, 8(a0)` stores t0 into memory at address a0 + 8.
- The number before the brackets is in **bytes**. Word 0 is at `0(a0)`, word 1 at `4(a0)`, word 2 at `8(a0)`.

To walk along a list, move the address on by 4 each pass: `addi a0, a0, 4`.

Example: a0 holds the address of the list 5, −2, 7. `lw t0, 0(a0)` gives 5. After `addi a0, a0, 4`, `lw t0, 0(a0)` gives −2.

```code
title: From scratch: count the positive numbers in a list
lang: riscv
hint: You need a counter (`li t0, 0`). Loop while a1 (how many are left) isn't 0. Each pass: `lw t1, 0(a0)`.
hint: If t1 ≤ 0, skip the count: `bge zero, t1, skip`. Otherwise `addi t0, t0, 1`. At `skip:` move on: `addi a0, a0, 4` and `addi a1, a1, -1`, then `j loop`.
hint: At `done:`, `mv a0, t0` and `ret`.
Write `countpos`: `a0` holds the address of a list of words, and `a1` says how many words there are. Return how many of them are greater than 0. Example: 5, −2, 7, 0 gives 2.

~~~starter
countpos:
  # your instructions here
  ret
~~~
~~~check
case: 5, -2, 7, 0 has 2 positive
  addi sp, sp, -16
  li t0, 5
  sw t0, 0(sp)
  li t0, -2
  sw t0, 4(sp)
  li t0, 7
  sw t0, 8(sp)
  sw zero, 12(sp)
  mv a0, sp
  li a1, 4
  call countpos
  addi sp, sp, 16
expect a0 = 2
case: an empty list has 0
  li a1, 0
  mv a0, sp
  call countpos
expect a0 = 0
case: 1, 2, 3 has 3
  addi sp, sp, -12
  li t0, 1
  sw t0, 0(sp)
  li t0, 2
  sw t0, 4(sp)
  li t0, 3
  sw t0, 8(sp)
  mv a0, sp
  li a1, 3
  call countpos
  addi sp, sp, 12
expect a0 = 3
~~~
~~~solution
countpos:
  li   t0, 0
loop:
  beq  a1, zero, done
  lw   t1, 0(a0)
  bge  zero, t1, skip     # t1 <= 0: don't count it
  addi t0, t0, 1
skip:
  addi a0, a0, 4
  addi a1, a1, -1
  j    loop
done:
  mv   a0, t0
  ret
~~~
```

## Step 7: The usual mistakes

| Symptom | Usual cause |
|---|---|
| does not assemble | a typo in an instruction name, or a missing comma |
| wrong answer from a list | offsets counted in words instead of bytes: word 1 is `4(a0)`, not `1(a0)` |
| "address misaligned" error | same thing: a word must start at an address that's a multiple of 4 |
| the program never finishes | a loop whose counter never reaches the exit test, or a missing `j loop` |
| the answer is the input | forgot to move the result into `a0` before `ret` |

```code
title: Fix it: the second word
lang: riscv
hint: Press Check. The error is about a misaligned address.
hint: The offset is in bytes. Word 1 starts 4 bytes after word 0.
hint: `lw a0, 4(a0)`
`second` should return word 1 (the second word) of the list at the address in `a0`. Fix the one mistake.

~~~starter
second:
  lw a0, 1(a0)
  ret
~~~
~~~check
case: second of 10, 20, 30 is 20
  addi sp, sp, -12
  li t0, 10
  sw t0, 0(sp)
  li t0, 20
  sw t0, 4(sp)
  li t0, 30
  sw t0, 8(sp)
  mv a0, sp
  call second
  addi sp, sp, 12
expect a0 = 20
~~~
~~~solution
second:
  lw a0, 4(a0)
  ret
~~~
```

## Step 8: Running it on the lab server, and gdb

**What it's for.** On this page, Check runs your code for you. In the labs (from Lab 0 on) you run it yourself on the course's Linux servers, `cpen211-ssh`, which have real RISC-V processors. You connect with `ssh`, write a `.s` file, and turn it into a program in three steps:

| Step | You type | What it does |
|---|---|---|
| 1. assemble | `as prog.s -g -o prog.s.o` | turns each line of text into its 32-bit instruction. `-g` keeps your line numbers for gdb |
| 2. link | `ld prog.s.o --no-relax -o prog.s.exe` | gives every label a real address and makes the runnable file |
| 3. run | `./prog.s.exe` | runs it. Anything it prints appears in the terminal |

**gdb is the testbench for assembly.** In Crash 2 a testbench let you watch the wires of a circuit. gdb lets you watch the registers of a running program, one instruction at a time. Start it with `gdb prog.s.exe`, then:

| You type | What it does |
|---|---|
| `break _start` (or `break loop`) | stop when the program reaches that label |
| `run` | start the program. It runs until it hits a break |
| `si` | "step instruction": run exactly one instruction, then stop again |
| `info registers` | show every register |
| `p $t0` | print one register, here `t0` |
| `continue` | run on to the next break |

A typical session for a loop: `break loop`, `run`, then `si` a few times, with `p $t0` after each one, to watch the counter go 0, 1, 2. If it doesn't change the way you expected, the bug is in the instruction you just stepped over.

```quiz
Your program's loop never finishes. In gdb you set `break loop`, `run`, and then type `continue` again and again. Each time, `p $t0` prints 0. What does that tell you?

- [ ] The break is in the wrong place, because `continue` should skip the loop entirely and stop at the exit `ecall`. :: `continue` runs to the next break, and the break is at `loop`, so it stops there once per pass.
- [x] Nothing changes `t0` on the way round, so the loop's exit test can never become true.
- [ ] `t0` is reset by gdb every time it stops, so the value you print is always 0 whatever the program does. :: gdb only reads registers. It never changes them unless you tell it to.
- [ ] The program never reached the loop at all, so gdb is showing the starting value of `t0`, which is 0. :: If it never reached `loop`, the break would never fire and `continue` would not stop there.

> Each `continue` is one more trip round the loop, and `t0` is still 0 every time. So the counter never moves: an `addi t0, t0, 1` is missing, or it updates a different register. Step through one pass with `si` to see which.
```

```quiz
Why is there a separate link step (`ld`) at all? Why can't `as` make the program by itself?

- [ ] `as` only checks the spelling of the instructions, and `ld` is the tool that actually turns them into machine code. :: `as` does make the machine code. Look at the `.o` file with `objdump -d` and the instructions are all there.
- [ ] `ld` makes the program faster, by removing the comments and the labels that `as` left in the file. :: Comments never reach the `.o` file at all. And `--no-relax` actually tells `ld` *not* to shorten anything.
- [x] `as` doesn't know yet where in memory each piece will sit. `ld` picks the addresses, so `la a1, msg` can get a real one.
- [ ] `as` works only on one line at a time, so `ld` is needed to put the lines back in the right order. :: `as` reads the whole file and keeps every line in order. It is the addresses that are still missing.

> A program can be built from several `.o` files, and `.text` and `.data` each need a place in memory. Only the linker sees all of it, so it picks the final addresses and fills them into instructions like `la`. That's also why `--no-relax` matters in this course: it stops `ld` from rewriting `la` into a shorter form that needs a register (`gp`) these programs never set up.

## Recap: the cheat sheet

| You want | You write |
|---|---|
| a function | `name:` ... `ret` (inputs in `a0`, `a1`; the answer in `a0`) |
| a number in a register | `li t0, 7` |
| a copy | `mv t0, t1` |
| add, subtract | `add`, `sub`, `addi` (subtract with a negative `addi`) |
| bits | `and`, `or`, `xor`, `andi`, `slli`, `srli`, `srai` |
| an "if" | branch on the opposite test around the code |
| a loop | `loop:` test and leave, body, `j loop` |
| read or write a list | `lw t0, 4*i(a0)`, `sw t0, 4*i(a0)`, or move a0 on by 4 |

Next: [Crash 5: Memory, programs and functions in RISC-V](#/m8-crash-5), which goes deeper: memory layout, printing, functions that call functions, and machine code.
