# Crash 5: Memory, programs and functions in RISC-V

```video
FZGugFqdr60 | The Central Processing Unit (CPU): Crash Course Computer Science #7 · CrashCourse · 12 min
P2oFPtdDgTg | DDCA Ch6 - Part 4: RISC-V Memory Instructions · Sarah Harris · 6 min
nwwgvbP5ueA | DDCA Ch6 - Part 11: RISC-V Functions · Sarah Harris · 8 min
jv3JZ94E0LM | DDCA Ch6 - Part 15: RISC-V Machine Instructions: R-Type · Sarah Harris · 7 min
```

This lesson covers Module 5 from zero. First, how a processor runs a program stored in memory. Then RISC-V assembly: registers, arithmetic, memory, branches and loops, printing, functions and the stack, and how each instruction becomes a 32-bit number.

**New to assembly?** Do [Crash 4½: RISC-V assembly from zero](#/m8-crash-asm) first. It teaches the instructions one at a time, with an exercise for each.

## Step 1: From SimpleCPU to a stored-program computer

**SimpleCPU: a CPU with no program memory.** The course's first CPU is called SimpleCPU (it is what Lab 7 builds, but you don't need the lab). It is a register file and an ALU (both from Crash 4) in a loop. At each clock edge it reads two registers, the ALU combines them, and the result is written back into a register.

An **instruction** is just the set of control bits for one cycle: which registers to read, which ALU operation, and where to write. On SimpleCPU, a person sets those bits on the board's switches and presses a key for every instruction. The person is the program.

**Letting the computer do that itself.** A **stored-program computer** keeps its instructions as numbers in memory, and fetches them by itself:

- The **program counter (PC)** is a register that holds the address of the current instruction. Think of it as a bookmark.
- Every cycle the CPU **fetches** the instruction at the PC, **decodes** it into control bits, and **executes** it. Then the PC moves on by 4, because each RISC-V instruction is 4 bytes long.
- A **branch** or **jump** loads a different address into the PC. That's how a program repeats things and makes decisions.

**Assembly language** is the text form of those instruction numbers, written so people can read it. An **assembler** turns each line into one 32-bit number.

## Step 2: Registers and arithmetic

**Registers** are the CPU's 32 small, fast storage boxes, `x0` to `x31`. Each holds one number (32 bits in these lessons; the course servers use 64). Each also has a nickname that says what it's for:

| Name | Register | What it's for |
|---|---|---|
| `zero` | x0 | always 0; writing to it does nothing |
| `ra` | x1 | return address: where a function goes back to |
| `sp` | x2 | stack pointer (Step 6) |
| `a0`–`a7` | | function arguments and return values |
| `t0`–`t6` | | temporaries: scratch space |
| `s0`–`s11` | | saved registers: they survive function calls |

**Instructions** name the destination first, then the sources. `add t0, t1, t2` means t0 = t1 + t2. Example: if t1 = 7 and t2 = 3, then after `add t0, t1, t2`, t0 = 10.

```asm
add  t0, t1, t2     # t0 = t1 + t2
sub  t0, t1, t2     # t0 = t1 - t2
addi t0, t1, 5      # t0 = t1 + 5   (immediate: a constant inside the instruction)
and  t0, t1, t2     # bitwise AND; also or, xor
slli t0, t1, 2      # t0 = t1 << 2  (shift left = multiply by 4)
srai t0, t1, 1      # arithmetic shift right (keeps the sign); srli fills with 0
mul  t0, t1, t2     # multiply; div and rem divide
```

- An **immediate** is a constant written inside the instruction, like the 5 in `addi t0, t1, 5`. For `addi` it's 12 bits, signed, so −2048 to 2047. There's no `subi`: add a negative number instead.
- **Pseudoinstructions** are shortcuts the assembler turns into real instructions. `li t0, 42` ("load immediate", put a number in a register) becomes `addi t0, zero, 42`. `mv t0, t1` (copy) becomes `addi t0, t1, 0`.
- A constant too big for 12 bits takes two instructions: `lui` puts the top 20 bits in place, then `addi` adds the low 12. `li` does this for you.

```quiz
`t1 = 7` and `t2 = 3`. After these three instructions, what is in `t0`?

~~~asm
sub  t0, t1, t2
slli t0, t0, 2
addi t0, t0, -1
~~~

- [ ] 13: `slli t0, t0, 2` adds 2 to t0, and then the last line subtracts 1. :: `slli` is a shift left by 2 places, which multiplies by 4, not adds 2.
- [x] 15: 7 − 3 = 4, then shifted left 2 places is 4 × 4 = 16, then 16 − 1 = 15.
- [ ] −17: `sub` computes t2 − t1 = −4, the shift makes that −16, and adding −1 gives −17. :: `sub` takes the first source minus the second: 7 − 3, not 3 − 7.
- [ ] 7: `addi` with a negative number is not allowed and the CPU skips that instruction. :: Negative immediates are fine: `addi t0, t0, -1` is how RISC-V subtracts a constant.

> sub: 7 − 3 = 4. slli by 2: 4 × 2² = 16. addi −1: 15.
```

**Your turn.** In these exercises you write a **function**: a label, your instructions, then `ret`. The check puts the inputs in `a0` and `a1`, runs your function, and reads the answer from `a0`. (Step 6 explains functions properly. For now, `ret` just means "done".)

Multiplying by 5 without `mul`: 5 × a = 4 × a + a, and 4 × a is `a` shifted left by 2.

```code
title: From scratch: 5a + b without mul
lang: riscv
hint: `slli t0, a0, 2` puts 4 × a0 in t0.
hint: Add a0 to that for 5 × a0, then add a1.
hint: `slli t0, a0, 2`, `add t0, t0, a0`, `add a0, t0, a1`, `ret`.
Write `times5plus`: return 5 × a0 + a1 in `a0`. Use shifts and adds, not `mul`. Example: a0 = 3, a1 = 4 gives 19.

~~~starter
times5plus:
  # your instructions here
  ret
~~~
~~~check
case: times5plus(3, 4) = 19
  li a0, 3
  li a1, 4
  call times5plus
expect a0 = 19
case: times5plus(0, 7) = 7
  li a0, 0
  li a1, 7
  call times5plus
expect a0 = 7
case: times5plus(-2, 1) = -9
  li a0, -2
  li a1, 1
  call times5plus
expect a0 = -9
~~~
~~~solution
times5plus:
  slli t0, a0, 2
  add  t0, t0, a0
  add  a0, t0, a1
  ret
~~~
```

## Step 3: Memory: loads and stores

**What memory is.** Memory is a long numbered list of **bytes** (8 bits each). The number of a byte is its **address**. A **word** is 4 bytes, so words start at addresses 0, 4, 8, 12, and so on.

**Getting things in and out.** Arithmetic only works on registers. To use a number in memory you **load** it into a register, and to save a result you **store** it back.

Example: an array of four words, `.word 10, 20, 30, 40`, starting at address 0x1000. Element i is at 0x1000 + 4 × i, so element 2 (the 30) is at 0x1008:

```figure
map
An array of words in memory. s0 holds 0x1000.
0x1000 | 10 | element 0, 0(s0)
0x1004 | 20 | element 1, 4(s0)
* 0x1008 | 30 | element 2, 8(s0)
0x100C | 40 | element 3, 12(s0)
```

So `lw t0, 8(s0)` means "load the word at address s0 + 8", which is the 30. The number in front of the brackets is an **offset in bytes**, added to the address in the register.

```asm
lw t0, 8(s0)     # load word: t0 = the 4 bytes at address s0 + 8
sw t0, 8(s0)     # store word: the 4 bytes at address s0 + 8 = t0
lb t0, 0(s0)     # load one byte, sign-extended (copies its top bit)
lbu t0, 0(s0)    # load one byte, zero-extended (fills with 0s)
sb t0, 0(s0)     # store the low byte of t0
```

**Byte order.** A word is 4 bytes, so which byte goes first? RISC-V is **little-endian**: the lowest byte goes at the lowest address. Storing `0x11223344` at address A:

```figure
map
0x11223344 stored at address A
A | 0x44 | lowest byte first
A+1 | 0x33 |
A+2 | 0x22 |
A+3 | 0x11 | highest byte last
```

**Addresses vs numbers.** `la t0, label` puts an **address** in t0 (where a label is in memory). `li t0, 5` puts a **number** in t0.

**Data in a program.** `.data` starts the data area. `nums: .word 4, 7, 9` makes three words. `.asciz "Hi"` makes a string: the bytes 'H' and 'i', then a 0 byte that marks the end. (`.ascii` leaves out that 0.) Each character is stored as its **ASCII** code: 'A' = 65 = 0x41, 'a' = 0x61, '0' = 0x30.

```quiz
`s0` holds the address of an array of words: `.word 10, 20, 30, 40`. Which instruction loads 30 into `t0`?

- [ ] `lw t0, 2(s0)`, because 30 is element number 2 of the array, counting from 0 at the start. :: Offsets count bytes, not elements. Element 2 starts 2 × 4 = 8 bytes in.
- [ ] `lw t0, 3(s0)`, because 30 is the third number in the array, and the offset counts from 1. :: Offsets are bytes, and counting starts at 0. 3 isn't even a multiple of 4, so it isn't aligned.
- [x] `lw t0, 8(s0)`, because each word is 4 bytes, so element 2 starts at base + 4 × 2 = base + 8.
- [ ] `lb t0, 8(s0)`, because 30 is small enough to fit in one byte, so a byte load reads it fastest. :: `lb` happens to work here on little-endian, but `lw` is the right instruction for a word array.

> Elements are 4 bytes apart: 10 at +0, 20 at +4, 30 at +8, 40 at +12. So `lw t0, 8(s0)`.
```

**Your turn: loads.** The check builds an array of 3 words in memory and puts its address in `a0`. Word i is at offset 4 × i.

```code
title: Add up three words
lang: riscv
hint: Press Check. Only the first word is loaded.
hint: The second word is `4(a0)` and the third is `8(a0)`. Load each into its own register before adding.
hint: `lw t1, 4(a0)`, `lw t2, 8(a0)`, then `add t0, t0, t1`, `add t0, t0, t2`, `mv a0, t0`.
Finish `sum3`: return the sum of the three words starting at the address in `a0`.

~~~starter
sum3:
  lw t0, 0(a0)      # word 0
  mv a0, t0
  ret
~~~
~~~check
case: 10 + 20 + 30
  addi sp, sp, -12
  li t0, 10
  sw t0, 0(sp)
  li t0, 20
  sw t0, 4(sp)
  li t0, 30
  sw t0, 8(sp)
  mv a0, sp
  call sum3
  addi sp, sp, 12
expect a0 = 60
case: 5 + -7 + 100
  addi sp, sp, -12
  li t0, 5
  sw t0, 0(sp)
  li t0, -7
  sw t0, 4(sp)
  li t0, 100
  sw t0, 8(sp)
  mv a0, sp
  call sum3
  addi sp, sp, 12
expect a0 = 98
~~~
~~~solution
sum3:
  lw  t0, 0(a0)
  lw  t1, 4(a0)
  lw  t2, 8(a0)
  add t0, t0, t1
  add t0, t0, t2
  mv  a0, t0
  ret
~~~
```

**Your turn: stores.** Swapping two words in memory: load both into registers, then store each into the other's place.

```code
title: From scratch: swap two words in memory
lang: riscv
hint: Load word 0 into t0 and word 1 into t1, with `lw t0, 0(a0)` and `lw t1, 4(a0)`.
hint: Then store them back the other way round: t1 into offset 0, t0 into offset 4.
hint: `lw t0, 0(a0)`, `lw t1, 4(a0)`, `sw t1, 0(a0)`, `sw t0, 4(a0)`, `ret`.
Write `swap2`: `a0` holds the address of two words. Swap them in memory. It returns nothing.

~~~starter
swap2:
  # your instructions here
  ret
~~~
~~~check
case: 11 and 22 swap
  addi sp, sp, -8
  li t0, 11
  sw t0, 0(sp)
  li t0, 22
  sw t0, 4(sp)
  mv a0, sp
  call swap2
  lw a1, 0(sp)
  lw a2, 4(sp)
  addi sp, sp, 8
expect a1 = 22
expect a2 = 11
~~~
~~~solution
swap2:
  lw t0, 0(a0)
  lw t1, 4(a0)
  sw t1, 0(a0)
  sw t0, 4(a0)
  ret
~~~
```

## Step 4: Branches and loops

**What a branch is for.** Normally the CPU runs the next line. A branch lets it skip ahead or go back, depending on a comparison. That's how `if` and loops work.

A **label** is a name followed by `:`. It marks a place in the program. A branch compares two registers: if the test is true, it jumps to the label. Otherwise the next line runs.

```asm
beq  t0, t1, L    # if t0 == t1, go to L
bne  t0, t1, L    # if t0 != t1
blt  t0, t1, L    # if t0 <  t1  (signed)       bltu: unsigned
bge  t0, t1, L    # if t0 >= t1  (signed)       bgeu: unsigned
j    L            # always go to L
```

**An `if`.** The assembly tests the *opposite* condition, to jump over the body when the body shouldn't run. Example: for `if (a0 < a1) a2 = 1;`, branch past the body when a0 ≥ a1:

```asm
# if (a0 < a1) { a2 = 1; }
      bge  a0, a1, skip     # NOT (a0 < a1) → skip the body
      li   a2, 1
skip:
```

**A loop** tests at the top, jumps out when done, and jumps back to the top at the bottom:

```asm
# sum = 0; for (i = 0; i < n; i++) sum += i;      n is in a0
      li   t0, 0            # i
      li   t1, 0            # sum
loop: bge  t0, a0, done     # exit when i >= n
      add  t1, t1, t0       # sum += i
      addi t0, t0, 1        # i++
      j    loop
done:
```

Trace with n = 3:

| i | i < 3? | sum after the body |
|---|---|---|
| 0 | yes | 0 |
| 1 | yes | 1 |
| 2 | yes | 3 |
| 3 | no, exit | 3 |

A loop that tests only at the *bottom* always runs its body at least once. That's wrong when n = 0.

```quiz
In the loop above, the student changes `bge t0, a0, done` to `blt t0, a0, done`. What happens with n = 3?

- [ ] It still computes 3: `blt` and `bge` are both comparisons and the loop structure is unchanged. :: They're opposite tests. The loop now leaves exactly when it should keep going.
- [ ] It runs forever: `blt` never becomes false while i keeps counting up from 0 to n. :: On the first pass `blt` is *true* (0 < 3), so it jumps straight out to `done`.
- [x] It exits immediately: on the first pass 0 < 3 is true, so it jumps to `done` with sum = 0.
- [ ] It adds one extra pass and computes 6: `blt` is one more than `bge` in the comparison. :: Branches don't add or subtract. `blt` is true exactly when `bge` is false.

> The exit branch must test the *opposite* of the C loop condition (`i < n` → exit on `i >= n`). Using the same condition makes the loop exit right away.
```

Now write both patterns yourself. First an `if`: for the absolute value, the body is "negate", and it should be skipped when the number is already 0 or more. `sub a0, zero, a0` gives 0 − a0.

```code
title: From scratch: absolute value
lang: riscv
hint: Branch over the body when a0 ≥ 0: `bge a0, zero, done`.
hint: The body is one line: `sub a0, zero, a0`. Put the label `done:` after it.
hint: `bge a0, zero, done`, `sub a0, zero, a0`, `done:`, `ret`.
Write `absval`: return the absolute value of `a0`. −5 gives 5, and 8 gives 8.

~~~starter
absval:
  # your instructions here
  ret
~~~
~~~check
case: absval(-5) = 5
  li a0, -5
  call absval
expect a0 = 5
case: absval(8) = 8
  li a0, 8
  call absval
expect a0 = 8
case: absval(0) = 0
  li a0, 0
  call absval
expect a0 = 0
~~~
~~~solution
absval:
  bge a0, zero, done
  sub a0, zero, a0
done:
  ret
~~~
```

Now the loop from the example, from an empty editor. Keep the test at the top, so n = 0 runs the body zero times.

```code
title: From scratch: the sum loop
lang: riscv
hint: You need two registers besides a0: one for i and one for sum. Start both at 0 with `li`.
hint: The shape: `loop: bge t0, a0, done` / `add t1, t1, t0` / `addi t0, t0, 1` / `j loop` / `done:`.
hint: At `done:`, copy the sum into a0 with `mv a0, t1`, then `ret`.
Write `sumto`: n is in `a0`. Return 0 + 1 + ... + (n − 1) in `a0`. n = 3 gives 3, n = 10 gives 45, and n = 0 gives 0.

~~~starter
sumto:
  # your instructions here
  ret
~~~
~~~check
case: sumto(3) = 3
  li a0, 3
  call sumto
expect a0 = 3
case: sumto(10) = 45
  li a0, 10
  call sumto
expect a0 = 45
case: sumto(0) = 0 (the body must not run)
  li a0, 0
  call sumto
expect a0 = 0
case: sumto(1) = 0
  li a0, 1
  call sumto
expect a0 = 0
~~~
~~~solution
sumto:
  li   t0, 0          # i
  li   t1, 0          # sum
loop:
  bge  t0, a0, done
  add  t1, t1, t0
  addi t0, t0, 1
  j    loop
done:
  mv   a0, t1
  ret
~~~
```

## Step 5: Whole programs and printing

**What `ecall` is for.** Your program can't draw on the screen by itself. It asks the operating system (Linux) to do it. `ecall` makes that request, and `a7` says which service you want: 64 means write, 93 means exit.

A complete program that prints "Hi":

```asm
        .text
        .global _start
_start: li   a0, 1           # file 1 = the screen
        la   a1, msg         # address of the bytes to print
        li   a2, 3           # how many bytes
        li   a7, 64          # service 64 = write
        ecall                # ask Linux to do it
        li   a0, 0           # exit code 0
        li   a7, 93          # service 93 = exit
        ecall
        .data
msg:    .ascii "Hi\n"        # 3 bytes: 'H', 'i', newline
```

- `.text` starts the code and `.data` starts the data (Step 3). `_start:` is the label where the program begins, and `.global _start` makes that label visible to the tool that builds the program, so it knows where to start.
- `write` needs three things: `a0` = where to write (1 is the screen), `a1` = the address of the bytes, `a2` = how many bytes.
- `write` puts its answer, the number of bytes written, **in `a0`**. That wipes out the 1. So set `a0 = 1` again before every print, and copy any value you need out of `a0` first.
- Without the exit `ecall`, the CPU keeps running whatever bytes come next in memory.
- To print a digit, add '0' (48) to the number, store that byte in memory, and `write` it. Example: 7 + 48 = 55, the ASCII code of '7'.

**Your turn: a whole program.** This time you write a complete program, not a function: it starts at the top of `.text` and must end with the exit `ecall`. Copy the shape of the example above.

```code
title: From scratch: print OK
lang: riscv
mode: program
hint: You need a `.data` part with `msg: .ascii "OK\n"`. That's 3 bytes: 'O', 'K' and a newline.
hint: The write: `li a0, 1`, `la a1, msg`, `li a2, 3`, `li a7, 64`, `ecall`.
hint: Then exit: `li a0, 0`, `li a7, 93`, `ecall`.
Write a program that prints `OK` and a newline, then exits with code 0.

~~~starter
.text
  # your program here
~~~
~~~check
expect out = OK\n
expect exited = yes
expect a0 = 0
~~~
~~~solution
.text
  li   a0, 1
  la   a1, msg
  li   a2, 3
  li   a7, 64
  ecall
  li   a0, 0
  li   a7, 93
  ecall
.data
msg: .ascii "OK\n"
~~~
```

**A loop inside a loop (Lab 8 prints its triangles this way).** To print a shape, you print one row, then the next. Each row is itself a loop over characters. So the program has an **outer loop** over rows and an **inner loop** over the characters in one row. Think of a clock: the minute hand goes all the way round once for every single step of the hour hand.

Here is the order things happen in for 2 rows of 3 `#`, with `t0` counting rows and `t1` counting characters:

| What happens | `t0` (row) | `t1` (char) | Printed so far |
|---|---|---|---|
| start row 0 | 0 | 0 | |
| print `#` three times | 0 | 1, 2, 3 | `###` |
| `t1` = 3, so leave the inner loop and print a newline | 0 | 3 | `###⏎` |
| next row: `t0` + 1, and **set `t1` back to 0** | 1 | 0 | `###⏎` |
| print `#` three times, then a newline | 1 | 3 | `###⏎###⏎` |
| `t0` = 2, so leave the outer loop and exit | 2 | | |

Two things go wrong most often:
- **Forgetting to reset the inner counter.** If `t1` isn't set back to 0 at the start of each row, the second row prints nothing, because `t1` is already 3.
- **`write` wipes out `a0`.** Set `a0 = 1` again before every `ecall`. The `t` counters are safe: Linux only changes `a0`.

```code
title: Print a rectangle of #
lang: riscv
mode: program
hint: Press Check. The outer loop is there, but the inner loop is missing, so it prints only the newlines.
hint: The inner loop has the same shape as the outer one: `li t1, 0`, then `col:` with `bge t1, t3, colend`, the print of `#`, `addi t1, t1, 1`, `j col`, and finally `colend:`.
hint: Printing one `#`: `li a0, 1`, `la a1, hash`, `li a2, 1`, `li a7, 64`, `ecall`.
The program should print 2 rows of 3 `#`, each row ending with a newline, then exit. The outer loop over rows is written for you. Write the inner loop that prints the `#`s of one row where the comment says.

~~~starter
.text
  li   t0, 0            # t0 = row number
  li   t2, 2            # t2 = how many rows
  li   t3, 3            # t3 = how many # per row
row:
  bge  t0, t2, done     # all rows printed? leave
  # inner loop here: print t3 copies of '#', using t1 as the counter

  li   a0, 1            # print the newline that ends the row
  la   a1, nl
  li   a2, 1
  li   a7, 64
  ecall
  addi t0, t0, 1        # next row
  j    row
done:
  li   a0, 0
  li   a7, 93
  ecall
.data
hash: .ascii "#"
nl:   .ascii "\n"
~~~
~~~check
expect out = ###\n###\n
expect exited = yes
~~~
~~~solution
.text
  li   t0, 0
  li   t2, 2
  li   t3, 3
row:
  bge  t0, t2, done
  li   t1, 0
col:
  bge  t1, t3, colend
  li   a0, 1
  la   a1, hash
  li   a2, 1
  li   a7, 64
  ecall
  addi t1, t1, 1
  j    col
colend:
  li   a0, 1
  la   a1, nl
  li   a2, 1
  li   a7, 64
  ecall
  addi t0, t0, 1
  j    row
done:
  li   a0, 0
  li   a7, 93
  ecall
.data
hash: .ascii "#"
nl:   .ascii "\n"
~~~
```

```quiz
In the rectangle program, someone moves `li t1, 0` up to the very top, next to `li t0, 0`, so it runs only once. What does the program print now?

- [ ] `###⏎###⏎`, the same as before: t1 is still set to 0 before the inner loop is ever used. :: It is 0 the first time only. After row 0, t1 is 3, and nothing sets it back.
- [x] `###⏎⏎`: in row 1, t1 is already 3, so the inner loop ends at once and only the newline prints.
- [ ] Six `#` on one line and then one newline: both rows now share the same counter and run together. :: The newline is printed by the outer loop, once per row, so there are still two newlines.
- [ ] It never finishes: t1 keeps counting past 3 and the inner loop's test is never true again. :: The test is `bge t1, t3`: once t1 is 3 or more it is true straight away, so the loop ends.

> The inner counter must restart at the start of every row. That's why `li t1, 0` sits inside the outer loop, just before `col:`. A triangle of stars is built the same way, except row number r prints r + 1 characters, so the inner limit changes each row.
```

**Running it on the lab server, and gdb.**

**What it's for.** On this page, Check runs your code for you. In the labs (from Lab 0 on) you run it yourself on the course's Linux servers, `cpen211-ssh`, which have real RISC-V processors. You connect with `ssh`, write a `.s` file, and turn it into a program in three steps:

| Step | You type | What it does |
|---|---|---|
| 1. assemble | `as prog.s -g -o prog.s.o` | turns each line of text into its 32-bit instruction. `-g` keeps your line numbers for gdb |
| 2. link | `ld prog.s.o --no-relax -o prog.s.exe` | the **linker** (`ld`) gives every label a real address and makes the runnable file |
| 3. run | `./prog.s.exe` | runs it. Anything it prints appears in the terminal |

**gdb is the testbench for assembly.** In Crash 2 a testbench let you watch the wires of a circuit. gdb lets you watch the registers of a running program, one instruction at a time. Start it with `gdb prog.s.exe`, then (`_start` is the label where the program begins, as in the programs above):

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

- [ ] `as` only checks the spelling of the instructions, and `ld` is the tool that actually turns them into machine code. :: `as` does make the machine code: the `.o` file already holds every instruction's 32 bits.
- [ ] `ld` makes the program faster, by removing the comments and the labels that `as` left in the file. :: Comments never reach the `.o` file at all. And `--no-relax` actually tells `ld` *not* to shorten anything.
- [x] `as` doesn't know yet where in memory each piece will sit. `ld` picks the addresses, so `la a1, msg` can get a real one.
- [ ] `as` works only on one line at a time, so `ld` is needed to put the lines back in the right order. :: `as` reads the whole file and keeps every line in order. It is the addresses that are still missing.

> A program can be built from several `.o` files, and `.text` and `.data` each need a place in memory. Only the linker sees all of it, so it picks the final addresses and fills them into instructions like `la`. That's also why `--no-relax` matters in this course: it stops `ld` from rewriting `la` into a shorter form that depends on a helper register these programs never set up.
```

## Step 6: Functions and the stack

**What a function call needs.** A function is a piece of code you can run from many places. When it's finished, it must go back to wherever it was called from. So the call saves the way back:

```asm
        jal  ra, square     # or: call square. Saves the return address (PC + 4) in ra, jumps
        ...                 # comes back here
square: mul  a0, a0, a0     # argument arrived in a0; result goes back in a0
        ret                 # jump to the address in ra
```

- `jal ra, square` (or `call square`) puts the address of the next line (PC + 4) in `ra`, then jumps to `square`. `ret` jumps back to the address in `ra`.
- Arguments go in `a0`–`a7`. The answer comes back in `a0`.
- The **calling convention** is the rule both sides agree on: the **caller** (the function making the call) and the **callee** (the function being called). A function may change `t0`–`t6` and `a0`–`a7` freely. It must give back `s0`–`s11` and `sp` unchanged. So keep a value you need after a call in an `s` register, or save it.

**What the stack is for.** A function sometimes has to use a register it must give back, or make another call that overwrites `ra`. It needs somewhere to put the old value. That place is the **stack**: an area of memory used like a pile of plates. `sp` points to the top plate, and the stack grows **down**, toward lower addresses.

- To save: move `sp` down to make room, then `sw` the registers there.
- To restore: `lw` them back, then move `sp` up again.

```asm
f:   addi sp, sp, -8      # make room for 2 words
     sw   ra, 4(sp)       # save ra: the call below will overwrite it
     sw   s0, 0(sp)       # save s0, because f uses it
     ...
     call g               # ra now points back into f
     ...
     lw   s0, 0(sp)       # restore in the same places
     lw   ra, 4(sp)
     addi sp, sp, 8       # give the space back
     ret
```

```figure
stack
Run `f` one line at a time. Watch `sp`, `ra` and what is in memory.
```

- **Any function that calls another must save `ra` first.** Otherwise `call g` overwrites `ra`, and f's own `ret` jumps back into f instead of to f's caller. The program loops forever.
- **Recursion** follows the same rule. Each call gets its own space on the stack (its **stack frame**), and there must be a base case that stops it.

```quiz
`main` keeps a count in `t0`, calls `print_num`, then uses `t0` again. The count is sometimes wrong after the call. Why?

- [ ] `call` always clears `t0` to zero, because the hardware resets the temporary registers on every jump. :: The hardware doesn't touch `t0`. The function you called is the one allowed to change it.
- [x] `print_num` may use `t0` for its own work, since `t` registers aren't kept across calls. Use an `s` register.
- [ ] `print_num` forgot to save `ra`, and a missing `ra` save makes the caller's registers come back changed. :: A missing `ra` save breaks the return address, not `t0`. `t0` is simply not promised to survive.
- [ ] The stack pointer moved during the call, so `t0` now reads its value from a different stack address. :: `t0` is a register, not a stack slot. Moving `sp` doesn't change what a register holds.

> By the calling convention, `t0`–`t6` and `a0`–`a7` belong to whoever is running. Values needed after a call go in `s0`–`s11`, which the callee must restore.
```

**Your turn: the ra bug.** `sumsq` calls `square` twice. It looks right, but its first `call` overwrites `ra`, so its own `ret` can't find the way back. Fix it with the stack pattern above. You'll also need to keep a0² safe across the second call: put it in `s0`, and since `s0` must be given back unchanged, save that on the stack too.

```code
title: Fix sumsq: save ra on the stack
lang: riscv
hint: Press Check. The program never comes back from `sumsq`: after the second `call`, `ra` points inside `sumsq`, so `ret` jumps there again and again.
hint: At the start: `addi sp, sp, -16`, `sw ra, 12(sp)`, `sw s0, 8(sp)`, `sw s1, 4(sp)`. Before `ret`: load them back in the same places and `addi sp, sp, 16`.
hint: Keep b in `s1` (`mv s1, a1`) before the first call, and a² in `s0` after it. Then `mv a0, s1`, `call square`, `add a0, a0, s0`.
`sumsq` must return a0² + a1². `square` is given and works. Fix `sumsq`. The check also makes sure `s0` comes back unchanged.

~~~starter
sumsq:
  call square        # a0 = a * a
  mv   t0, a0
  mv   a0, a1
  call square        # a0 = b * b
  add  a0, a0, t0
  ret

square:
  mul  a0, a0, a0
  ret
~~~
~~~check
case: sumsq(3, 4) = 25
  li a0, 3
  li a1, 4
  call sumsq
expect a0 = 25
case: sumsq(1, 2) = 5, and s0 comes back unchanged
  li s0, 99
  li a0, 1
  li a1, 2
  call sumsq
  mv a1, s0
expect a0 = 5
expect a1 = 99
~~~
~~~solution
sumsq:
  addi sp, sp, -16
  sw   ra, 12(sp)
  sw   s0, 8(sp)
  sw   s1, 4(sp)
  mv   s1, a1        # keep b safe across the call
  call square        # a0 = a * a
  mv   s0, a0        # keep a*a safe across the next call
  mv   a0, s1
  call square        # a0 = b * b
  add  a0, a0, s0
  lw   s1, 4(sp)
  lw   s0, 8(sp)
  lw   ra, 12(sp)
  addi sp, sp, 16
  ret

square:
  mul  a0, a0, a0
  ret
~~~
```

## Step 7: Machine code

**What machine code is.** The CPU doesn't read text. Every instruction is stored as one **32-bit number**, cut into **fields**, like the boxes on a form. The **opcode** in bits 6–0 says what kind of instruction it is, and so how to read the other fields.

Example: `add s0, s1, s2`. The register numbers are s0 = x8, s1 = x9 and s2 = x18. `add` has funct7 = 0, funct3 = 0, and opcode = 0110011. Put those numbers in the boxes and you get 0x01248433. Click a field:

```figure
fields
add s0, s1, s2 as a 32-bit number
31:25 funct7, 24:20 rs2, 19:15 rs1, 14:12 funct3, 11:7 rd, 6:0 opcode
value 0x01248433
```

- `rd` is the destination register's number (5 bits, so 0–31). `rs1` and `rs2` are the sources.
- `funct3` and `funct7` pick the exact operation. `add` and `sub` differ only in funct7 (0 vs 32).

Instructions with a constant use a different layout. An I-type instruction (like `addi` or `lw`) puts a 12-bit immediate where `funct7` and `rs2` were. Example: `addi t0, t1, 5` is 0x00530293:

```figure
fields
addi t0, t1, 5 as a 32-bit number
31:20 imm[11:0], 19:15 rs1, 14:12 funct3, 11:7 rd, 6:0 opcode
value 0x00530293
```

The other formats, from left to right:

| Format | Used by | Fields, from bit 31 down |
|---|---|---|
| R | `add`, `sub`, `and` | funct7, rs2, rs1, funct3, rd, opcode |
| I | `addi`, `lw`, `jalr` (the jump that `ret` uses) | imm[11:0], rs1, funct3, rd, opcode |
| S | `sw`, `sb` | imm[11:5], rs2, rs1, funct3, imm[4:0], opcode |
| B | `beq`, `bne` | like S, with the offset bits shuffled |
| U | `lui` | imm[31:12], rd, opcode |
| J | `jal` | offset bits shuffled, rd, opcode |

- `rs1`, `rs2` and `rd` sit in the same places in every format. That's why stores split their immediate in two: it keeps the hardware simple.
- The immediate's sign bit is always bit 31.
- Branches and `jal` store an **offset**: the target's address minus the branch's own address.

```quiz
An instruction word has opcode bits 6–0 = `0010011`, which is the I-type arithmetic family (like `addi`). Its top 12 bits are `1111 1111 1111`. What is the immediate?

- [ ] 4095, because 12 bits that are all 1s make the largest 12-bit number, which is 2^12 − 1. :: That's the unsigned reading. RISC-V immediates are two's complement, so the top bit is negative.
- [x] −1, because the immediate is a 12-bit two's complement number, and all 1s is −1.
- [ ] 0, because an all-1s field marks an unused immediate, so the instruction ignores it completely. :: There's no "unused" marker. All 1s is a real value: −1. (`not` is `xori rd, rs, -1`.)
- [ ] −4095, because the top bit is the sign and the other 11 bits are the size, like sign/magnitude. :: RISC-V doesn't use sign/magnitude. In two's complement, 1111 1111 1111 = −2048 + 2047 = −1.

> 12-bit two's complement: the top bit is worth −2048, the rest add to 2047, so all 1s = −1. Every RISC-V immediate is sign-extended from its top bit, bit 31 of the word.
```

```quiz
Encode `add t0, t1, t2` as a 32-bit word in hex. t0 = x5, t1 = x6, t2 = x7. `add` has funct7 = 0, funct3 = 0 and opcode = 0110011. Type it like `0x01248433`.

= 0x007302B3
= 0x7302B3
hint: Fill the boxes: funct7 = 0000000, rs2 = 00111 (7), rs1 = 00110 (6), funct3 = 000, rd = 00101 (5), opcode = 0110011.
hint: Group the 32 bits in fours from the left: 0000 0000 0111 0011 0000 0010 1011 0011.

> 0000000 00111 00110 000 00101 0110011 = 0000 0000 0111 0011 0000 0010 1011 0011 = 0x007302B3. Compare with the worked example: only the register numbers changed.
```

## Step 8: Test yourself with textbook questions

These come from your textbook (DDCA) unless the label says otherwise. Try each one before you open a hint. If you get most of them, move on to the next Crash lesson.

```quiz
Based on DDCA Exercise 6.5: the string `hello there` is stored one byte per character, starting at address 0x004F05BC. (In ASCII, 'h' is 68, 'e' is 65, 'l' is 6C, 'o' is 6F, 't' is 74, 'r' is 72 and a space is 20, all in hex.) A little-endian machine runs `lw` on the word at address 0x004F05C0. What does the register hold? Type 8 hex digits.

= 6874206F
= 0x6874206F
hint: The word covers addresses C0, C1, C2 and C3. They hold 'o', space, 't', 'h'.
hint: Little-endian: the byte at the lowest address, C0, is the least significant, so it goes last.

> The bytes at C0 to C3 are 6F, 20, 74, 68. The lowest address is the least significant byte, so the register holds 0x6874206F. The textbook's solution table shows this same word with "68 74 20 6F" from the most significant byte down.
```

```code
title: From DDCA Exercise 6.17: find42
lang: riscv
hint: Walk the array with an index. Leave with -1 when the index reaches `size` and nothing matched.
hint: Test the bound first, then load and compare with 42. On a match, return the index straight away.
hint: `bge t0, a1, none`, `slli t1, t0, 2`, `add t1, t1, a0`, `lw t3, 0(t1)`, `beq t3, t2, found`, `addi t0, t0, 1`, `j loop`.
From DDCA Exercise 6.15: "Write a function in a high-level language for int find42(int array[], int size). size specifies the number of elements in array, and array[] specifies the base address of the array. The function should return the index number of the first array entry that holds the value 42. If no array entry is 42, it should return the value –1. Clearly comment your code."

From DDCA Exercise 6.17: "Convert the high-level function from Exercise 6.15 into RISC-V assembly code. Clearly comment your code."

Here `array` is in `a0` and `size` in `a1`, and the answer goes in `a0`.

~~~starter
.data
F: .word 7, 42, 9
G: .word 1, 2, 3
H: .word 42, 5, 42
K: .word 8, 8, 42
.text
find42:
  li a0, -1
  ret
~~~
~~~check
case: find42(F, 3) = 1
  la a0, F
  li a1, 3
  call find42
expect a0 = 1
case: find42(G, 3) = -1
  la a0, G
  li a1, 3
  call find42
expect a0 = -1
case: find42(F, 0) = -1
  la a0, F
  li a1, 0
  call find42
expect a0 = -1
case: find42(F, 1) = -1, the 42 is past the size
  la a0, F
  li a1, 1
  call find42
expect a0 = -1
case: find42(H, 3) = 0, the first one wins
  la a0, H
  li a1, 3
  call find42
expect a0 = 0
case: find42(K, 3) = 2
  la a0, K
  li a1, 3
  call find42
expect a0 = 2
~~~
~~~solution
.data
F: .word 7, 42, 9
G: .word 1, 2, 3
H: .word 42, 5, 42
K: .word 8, 8, 42
.text
find42:
  li t0, 0            # i
  li t2, 42
loop:
  bge t0, a1, none    # i >= size: not found
  slli t1, t0, 2
  add t1, t1, a0
  lw t3, 0(t1)        # array[i]
  beq t3, t2, found
  addi t0, t0, 1
  j loop
found:
  mv a0, t0           # return i
  ret
none:
  li a0, -1
  ret
~~~
```

```code
title: From DDCA Question 6.4: count the ones
lang: riscv
hint: Look at one bit at a time: `andi` with 1 gives the lowest bit, and `srli` by 1 moves the next bit down.
hint: Do this 32 times, adding the low bit to a count. A logical shift, `srli`, brings in zeros behind the bits.
hint: `li t0, 0`, `li t1, 32`, `loop:`, `beqz t1, done`, `andi t2, a0, 1`, `add t0, t0, t2`, `srli a0, a0, 1`, `addi t1, t1, -1`, `j loop`, `done:`, `mv a0, t0`, `ret`.
From DDCA Question 6.4: "Write a RISC-V assembly language program to count the number of ones in a 32-bit number." Write it as a function: the number is in `a0`, and the count comes back in `a0`.

~~~starter
ones:
  li a0, 0
  ret
~~~
~~~check
case: ones(0xFF00FF00) = 16
  li a0, 0xFF00FF00
  call ones
expect a0 = 16
case: ones(0xFFFFFFFF) = 32
  li a0, 0xFFFFFFFF
  call ones
expect a0 = 32
case: ones(0) = 0
  li a0, 0
  call ones
expect a0 = 0
case: ones(1) = 1
  li a0, 1
  call ones
expect a0 = 1
case: ones(0x80000000) = 1
  li a0, 0x80000000
  call ones
expect a0 = 1
case: ones(0x7FFFFFFF) = 31
  li a0, 0x7FFFFFFF
  call ones
expect a0 = 31
~~~
~~~solution
ones:
  li t0, 0            # count
  li t1, 32           # bits left
loop:
  beqz t1, done
  andi t2, a0, 1      # the lowest bit
  add t0, t0, t2
  srli a0, a0, 1      # next bit down
  addi t1, t1, -1
  j loop
done:
  mv a0, t0
  ret
~~~
```

```code
title: From DDCA Question 6.7: palindrome
lang: riscv
hint: Use two pointers: one at the first character and one at the last. Compare, move them towards each other, and stop when they meet or cross.
hint: Find the end first. The last character is one byte before the 0. The empty string and one-letter strings are palindromes, and the same stop test covers them. Compare addresses as unsigned numbers.
hint: After the find loop: `addi t1, t1, -1`. Then `loop:`, `bgeu t0, t1, yes`, load both, `bne t2, t3, no`, `addi t0, t0, 1`, `addi t1, t1, -1`, `j loop`.
From DDCA Question 6.7: "Write a RISC-V assembly language program for testing whether a given string is a palindrome. (Recall that a palindrome is a word that is the same forward and backward. For example, the words “wow” and “racecar” are palindromes.)" Write it as a function: the string address is in `a0`. Return 1 for a palindrome and 0 otherwise.

~~~starter
.data
wow: .asciz "wow"
race: .asciz "racecar"
abca: .asciz "abca"
ab: .asciz "ab"
abba: .asciz "abba"
one: .asciz "a"
nada: .asciz ""
.text
ispal:
  li a0, 0
  ret
~~~
~~~check
case: ispal("wow") = 1
  la a0, wow
  call ispal
expect a0 = 1
case: ispal("racecar") = 1
  la a0, race
  call ispal
expect a0 = 1
case: ispal("abba") = 1
  la a0, abba
  call ispal
expect a0 = 1
case: ispal("a") = 1
  la a0, one
  call ispal
expect a0 = 1
case: ispal("") = 1
  la a0, nada
  call ispal
expect a0 = 1
case: ispal("abca") = 0
  la a0, abca
  call ispal
expect a0 = 0
case: ispal("ab") = 0
  la a0, ab
  call ispal
expect a0 = 0
~~~
~~~solution
.data
wow: .asciz "wow"
race: .asciz "racecar"
abca: .asciz "abca"
ab: .asciz "ab"
abba: .asciz "abba"
one: .asciz "a"
nada: .asciz ""
.text
ispal:
  mv t0, a0           # front pointer
  mv t1, a0           # will become the back pointer
find:
  lbu t2, 0(t1)
  beqz t2, found
  addi t1, t1, 1
  j find
found:
  addi t1, t1, -1     # the last character
loop:
  bgeu t0, t1, yes    # met or crossed: every pair matched
  lbu t2, 0(t0)
  lbu t3, 0(t1)
  bne t2, t3, no
  addi t0, t0, 1
  addi t1, t1, -1
  j loop
yes:
  li a0, 1
  ret
no:
  li a0, 0
  ret
~~~
```

```code
title: From DDCA Exercise 6.19: fib
lang: riscv
hint: Keep two neighbours of the series and slide them along: start with current = fib(0) = 0 and prev = fib(−1) = 1, then repeat n times: current = current + prev, prev = current − prev.
hint: The textbook's solution keeps current, prev and i in `s0`, `s1`, `s2`, so it saves and restores all three. A leaf function can use `t` registers instead and save nothing.
hint: With `t` registers: `li t0, 0`, `li t1, 1`, `li t2, 1`, `fibloop:`, `blt a0, t2, fibdone`, `add t0, t0, t1`, `sub t1, t0, t1`, `addi t2, t2, 1`, `j fibloop`, `fibdone:`, `mv a0, t0`, `ret`.
From DDCA Exercise 6.19: "Each number in the Fibonacci series is the sum of the previous two numbers. Table 6.16 lists the first few numbers in the series, fib(n). (a) What is fib(n) for n = 0 and n = –1? (b) Write a function called fib in a high-level language that returns the Fibonacci number for any nonnegative value of n. Hint: You probably will want to use a loop. Clearly comment your code. (c) Convert the high-level function of part (b) into RISC-V assembly code. Add comments after every line of code that explain clearly what it does. Use a simulator to test your code on fib(9)."

Table 6.16 gives fib(1) to fib(11) as 1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89. Part (a): fib(0) = 0 (since fib(2) = fib(1) + fib(0)) and fib(−1) = 1 (since fib(1) = fib(0) + fib(−1)). Write part (c) as a function: `n` arrives in `a0` and fib(n) goes back in `a0`.

~~~starter
fib:
  ret
~~~
~~~check
case: fib(9) = 34
  li a0, 9
  call fib
expect a0 = 34
case: fib(0) = 0
  li a0, 0
  call fib
expect a0 = 0
case: fib(1) = 1
  li a0, 1
  call fib
expect a0 = 1
case: fib(11) = 89
  li a0, 11
  call fib
expect a0 = 89
case: s0, s1, s2 survive
  li s0, 10
  li s1, 11
  li s2, 12
  li a0, 9
  call fib
expect s0 = 10
expect s1 = 11
expect s2 = 12
case: sp is restored
  mv s11, sp
  li a0, 9
  call fib
  sub a1, sp, s11
expect a1 = 0
~~~
~~~solution
fib:
  addi sp, sp, -12     # room for 3 registers
  sw   s0, 8(sp)       # save s0, s1, s2 (we write them)
  sw   s1, 4(sp)
  sw   s2, 0(sp)
  li   s0, 0           # current = fib(0)
  li   s1, 1           # prev = fib(-1)
  li   s2, 1           # i = 1
fibloop:
  blt  a0, s2, fibdone # if i > n, done
  add  s0, s0, s1      # fib(i) = fib(i-1) + fib(i-2)
  sub  s1, s0, s1      # prev = fib(i) - fib(i-2) = old current
  addi s2, s2, 1       # i++
  j    fibloop
fibdone:
  mv   a0, s0          # return fib(n)
  lw   s0, 8(sp)       # restore
  lw   s1, 4(sp)
  lw   s2, 0(sp)
  addi sp, sp, 12
  ret
~~~
```

The next two questions use DDCA Exercise 6.21. Ben Bitdiddle wants f(a, b) = 2a + 3b for nonnegative b, and writes (in C) `f(a, b)` as `j = a; return j + a + g(b);` and `g(x)` as `k = 3; if (x == 0) return 0; else return k + g(x − 1);`. His assembly, with a `test` that calls f(5, 3): In this code `jr ra` means the same as `ret`: jump to the address in `ra`. The number at the start of each line is that instruction's address.

~~~asm
# f: a0 = a, a1 = b, s4 = j;   g: a0 = x, s4 = k
0x8000 test:  addi a0, zero, 5      # a = 5
0x8004        addi a1, zero, 3      # b = 3
0x8008        jal  f                # call f(5, 3)
0x800C loop:  j    loop             # and loop forever
0x8010 f:     addi sp, sp, -16      # make room on stack
0x8014        sw   a0, 0xC(sp)      # save a0
0x8018        sw   a1, 0x8(sp)      # save a1
0x801C        sw   ra, 0x4(sp)      # save ra
0x8020        sw   s4, 0x0(sp)      # save s4
0x8024        addi s4, a0, 0        # j = a
0x8028        addi a0, a1, 0        # place b as argument for g()
0x802C        jal  g                # call g
0x8030        lw   t0, 0xC(sp)      # restore a into t0
0x8034        add  a0, a0, t0       # a0 = g(b) + a
0x8038        add  a0, a0, s4       # a0 = (g(b) + a) + j
0x803C        lw   s4, 0x0(sp)      # restore registers
0x8040        lw   ra, 0x4(sp)
0x8044        addi sp, sp, 16
0x8048        jr   ra               # return
0x804C g:     addi sp, sp, -8       # make room on stack
0x8050        sw   ra, 4(sp)        # save registers
0x8054        sw   s4, 0(sp)
0x8058        addi s4, zero, 3      # k = 3
0x805C        bne  a0, zero, else   # if (x != 0), goto else
0x8060        addi a0, zero, 0      # return 0
0x8064        j    done             # clean up and return
0x8068 else:  addi a0, a0, -1       # decrement x
0x806C        jal  g                # call g(x - 1)
0x8070        add  a0, s4, a0       # return k + g(x - 1)
0x8074 done:  lw   s4, 0(sp)        # restore registers
0x8078        lw   ra, 4(sp)
0x807C        addi sp, sp, 8
0x8080        jr   ra               # return
~~~

```quiz
From DDCA Exercise 6.21 (a): "If the code runs starting at test, what value is in a0 when the program gets to loop?" Type a decimal number.

= 19
hint: g(x) adds 3 once per level until x = 0, so g(3) = 9.
hint: f returns g(b) + a + j, with j = a = 5.

> g(3) = 3 + g(2) = 3 + 3 + g(1) = 3 + 3 + 3 + g(0) = 9. Then f adds a (5, reloaded from the stack into `t0`) and j (5, in `s4`): 9 + 5 + 5 = 19 = 2·5 + 3·3. Each g call saves and restores `s4`, so f's j = 5 survives all the recursive calls that set k = 3. (Checked in RARS, the RISC-V simulator that runs the checks on this page.)
```

```quiz
From DDCA Exercise 6.21 (b): "Suppose Ben replaces the instruction at address 0x8014 with a nop." Which outcome?

- [x] (3) A wrong value: a0 = 14 + a word nobody stored at 0x8030.
- [ ] (4) It runs correctly: `a` is also kept safely in `s4` as j. :: f does keep j in `s4`, but the line at 0x8030 still loads `a` from 0xC(sp), which now holds whatever was there before.
- [ ] (2) It crashes: the frame is now one word smaller than its `addi` reserved. :: The `addi sp, sp, -16` still runs, so the frame is the same size. One slot is simply left unwritten.
- [ ] (1) An infinite loop: `ra` is now stored at the wrong offset. :: Only the `sw a0` was removed. `ra` is still saved and restored at 0x4(sp).

> Without the store, 0xC(sp) holds old memory. `t0` gets that unknown word, and a0 = g(3) + t0 + j = 9 + t0 + 5. (In RARS the old word happens to be 0, giving 14, but on a real machine it could be anything.)
```

```code
title: Extra practice: find the bug: restored too late
lang: riscv
hint: Press Check. Look at the order of the last three lines before `ret`.
hint: After `addi sp, sp, 4`, `0(sp)` is no longer this function's word: it belongs to the caller.
hint: Swap the two lines: `lw ra, 0(sp)` first, then `addi sp, sp, 4`.
`add1sq(x)` returns `sq(x) + 1`. It saves `ra` properly, but its result never reaches the check. Fix it by moving one line.

~~~starter
add1sq:
  addi sp, sp, -4
  sw   ra, 0(sp)
  call sq
  addi a0, a0, 1
  addi sp, sp, 4
  lw   ra, 0(sp)
  ret

sq:
  mul  a0, a0, a0
  ret
~~~
~~~check
case: add1sq(3) = 10
  li a0, 3
  call add1sq
expect a0 = 10
case: add1sq(-6) = 37
  li a0, -6
  call add1sq
expect a0 = 37
case: sp is restored
  mv s11, sp
  li a0, 2
  call add1sq
  sub a1, sp, s11
expect a1 = 0
~~~
~~~solution
add1sq:
  addi sp, sp, -4
  sw   ra, 0(sp)
  call sq
  addi a0, a0, 1
  lw   ra, 0(sp)
  addi sp, sp, 4
  ret

sq:
  mul  a0, a0, a0
  ret
~~~
```

```quiz
From DDCA Exercise 6.22 (not on your problem sets, extra drill): "Convert the following RISC-V assembly code into machine language. Write the instructions in hexadecimal." The line here is `sw s9, 16(t4)`. Registers: s9 = x25, t4 = x29. Type the eight hex digits, no `0x`.

= 019EA823
= 0x019EA823
hint: A store is S-type: imm[11:5] | rs2 | rs1 | funct3 | imm[4:0] | op. Here rs2 = 25, rs1 = 29, funct3 = 010, op = 0100011.
hint: The offset 16 is 0000000_10000, so imm[11:5] = 0000000 and imm[4:0] = 10000.

> The bits are 0000000 11001 11101 010 10000 0100011, which regroup as 0000 0001 1001 1110 1010 1000 0010 0011 = 0x019EA823. The value register (s9) is rs2 and the base (t4) is rs1.
```

## Recap

- The PC holds the current instruction's address. Fetch, decode, execute, then PC + 4. Branches and jumps load a new PC.
- 32 registers, and `zero` is always 0. `add rd, rs1, rs2`. `addi` has a 12-bit signed constant.
- Memory is bytes. Words are 4 bytes, little-endian. `lw`/`sw` take byte offsets, and element i is at base + 4i.
- An `if` branches on the opposite condition. Loops test at the top and `j` back.
- `ecall` with a7 = 64 (write) or 93 (exit). `write` overwrites `a0`.
- `call` puts the return address in `ra`. Save `ra` in any function that calls another. `s` registers survive calls; `t` and `a` registers don't. The stack grows down.
- Each instruction is a 32-bit number: opcode in bits 6–0, then rd, rs1, rs2, funct3, funct7 and immediates.
- Next: [Crash 6: C, devices and interrupts](#/m8-crash-6).
