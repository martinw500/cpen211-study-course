# Anatomy of a program

```video
0IeOaiKszLk | RISC-V Assembly Hello World (Part 1) · LaurieWired · 12 min
```

By the end of this lesson you can read a whole assembly program, say which of its lines become instructions and which are only notes to the assembler, and end a program by asking the operating system to exit.

## Step 1: Instructions and directives

So far the code boxes held a function, and the test called it. A **program** is different: nobody calls it. Something has to start it, and it has to finish by itself.

A program file has two kinds of lines. An **instruction** (`li`, `add`, `lw`, `beq`) becomes one 32-bit word in memory, and the CPU runs it. A **directive** starts with a dot (`.text`, `.data`, `.word`, `.equ`). It is an order to the **assembler**, the tool that turns your text into bits. A directive is not an instruction the CPU ever sees.

Here is a small program, the array sum from Lecture 14 (Oct 27), with the sum left in `t1`:

```asm
.equ N, 6               # directive: the name N means 6

.text                   # directive: instructions follow
  li   t1, 0            # sum = 0
  la   t5, A            # t5 = address of the array
  li   t3, N            # t3 = N  (the assembler writes 6 here)
loop:                   # label: a name for this address
  beq  t3, zero, done
  lw   t2, 0(t5)
  add  t1, t1, t2
  addi t5, t5, 4
  addi t3, t3, -1
  j    loop
done:
  # ... (the end of the program comes in step 2)

.data                   # directive: data follows
A: .word 5, 3, -6, 19, 8, 12
```

`.equ N, 6` gives a number a name. Before the CPU runs anything, the assembler replaces every `N` with 6, so `li t3, N` is exactly `li t3, 6`. It costs nothing at run time. The lecture's reason: a bare 6 in the middle of code is a "magic number", and nobody remembers what it meant. A name says what it is, and you change it in one place. The loop is the one from [Loops: while and for](#/m5-br-3), walking the array as in [Walking through arrays](#/m5-br-4).

```quiz
Which lines of the program above are not turned into an instruction word by the assembler? Select all.

- [x] `.equ N, 6`
- [ ] `li t3, N` :: This is a real instruction. The assembler swaps the name N for 6, but the line still becomes an instruction.
- [x] `.text`
- [x] `loop:`
- [ ] `addi t5, t5, 4` :: A plain instruction. It becomes one 32-bit word.
- [x] `A: .word 5, 3, -6, 19, 8, 12`

> `.equ`, `.text` and `.word` are directives. A label such as `loop:` or `A:` is only a name for an address. `.word` does put bytes in memory, but they are data, not instructions. Only the lines with `li`, `la`, `beq`, `lw`, `add`, `addi` and `j` become instructions (and `la` becomes two).
```

```code
title: Name the magic numbers
lang: riscv
hint: A directive that names a number starts with `.equ`, then the name, a comma and the value.
hint: Put `.equ EACH, 5` and `.equ FEE, 2` at the top. The function then multiplies `a0` by `EACH` and adds `FEE`.
hint: `.equ EACH, 5`, `.equ FEE, 2`, then `cost:`, `li t0, EACH`, `mul a0, a0, t0`, `addi a0, a0, FEE`, `ret`.
A ticket costs 5 dollars each plus a 2 dollar fee. Write `cost(n)`, which returns the price of `n` tickets. Define the two numbers with `.equ` named `EACH` and `FEE` (the check uses both names), and use the names in your code, not 5 and 2.

~~~starter
cost:
  ret
~~~
~~~check
case: cost(3) = 17
  li t6, EACH
  li t6, FEE
  li a0, 3
  call cost
expect a0 = 17
case: cost(1) = 7
  li a0, 1
  call cost
expect a0 = 7
case: cost(0) = 2
  li a0, 0
  call cost
expect a0 = 2
~~~
~~~solution
.equ EACH, 5
.equ FEE, 2

cost:
  li   t0, EACH
  mul  a0, a0, t0
  addi a0, a0, FEE
  ret
~~~
```

```quiz
From Lab 8: "What is the purpose of the .equ lines?"

- [x] They give a number a readable name, and the assembler swaps it in, so nothing runs.
- [ ] They store the number in a register while the program runs, ready for any instruction to read. :: A directive never runs. A register only changes when an instruction such as `li` writes it.
- [ ] They reserve a word in memory that the program can change later, like a variable in C. :: That is what `.data` is for. `.equ` makes no memory and no variable.
- [ ] They tell the CPU which operating system service to call, so the number is chosen there. :: The service number is loaded into `a7` by an instruction. `.equ` only names that number so the instruction is readable.

> `.equ LX_EXIT, 93` lets you write `li a7, LX_EXIT`. The assembler replaces the name with 93 while it assembles, so the CPU only ever sees `li a7, 93`.
```

## Step 2: `ecall` and exit

How does a program stop? A CPU never stops by itself. After each instruction it fetches the next word, forever ([The program counter: fetch, decode, execute](#/m5-cpu-5)). A program that reaches its last instruction would just run on into whatever bytes come next.

On the course servers your program runs on top of the operating system, Linux. A program may not touch the screen or the disk itself. It asks Linux, and Linux has **one** entry point for every request. The instruction that asks is `ecall` ("environment call"). Which service you want goes in `a7`. For exit, `a7` is 93, and `a0` is the **exit code**: 0 means success.

```asm
.equ LX_EXIT, 93

  li   a0, 0            # exit code 0 = success
  li   a7, LX_EXIT      # service 93 = exit
  ecall                 # Linux: end this program
```

Trace: `li a0, 0` and `li a7, 93` only write two registers. Nothing happens to the program until `ecall` runs. Then control passes to Linux, reads `a7`, sees 93, and ends the program.

A warning. The simulator on this page, RARS, is kinder than Linux: if your program has no exit, RARS just stops after the last instruction. On the real server it would run into the bytes after your code and crash. So do not trust a program just because it "worked" here. To help, the checks in this lesson look at `a7` and `a0` after the program ends, which catches a forgotten `li a7, 93`. They cannot see whether the `ecall` itself is there, so read your last three lines yourself.

```code
title: Exit with a code
lang: riscv
mode: program
hint: The exit code goes in `a0` and the service number 93 goes in `a7`.
hint: Load both, then run `ecall`.
hint: `li a0, 7`, `li a7, 93`, `ecall`.
Write a program that exits with exit code 7. It needs only three instructions.

~~~starter
.text
  li a0, 0
~~~
~~~check
expect a7 = 93
expect a0 = 7
~~~
~~~solution
.text
  li a0, 7
  li a7, 93
  ecall
~~~
```

The lecture's version of the array sum ended with `done: j done`. That is an instruction that jumps to itself: the program spins forever on its last line. Here it is, with the sum moved to `s0`:

```code
title: Replace the endless loop with an exit
lang: riscv
mode: program
hint: A `j done` that jumps to its own label never ends. Linux would never get control back.
hint: After `done:`, put the exit sequence: exit code in `a0`, 93 in `a7`, then `ecall`.
hint: `li a0, 0`, `li a7, 93`, `ecall` right after `done:`.
This program adds four numbers into `s0`. It is stuck on `done: j done`, so the check says it never finished. Replace that last line by an exit with code 0.

~~~starter
.equ LX_EXIT, 93
.text
  li   s0, 0
  la   t5, A
  li   t3, 4
loop:
  beq  t3, zero, done
  lw   t2, 0(t5)
  add  s0, s0, t2
  addi t5, t5, 4
  addi t3, t3, -1
  j    loop
done:
  j    done
.data
A: .word 10, 20, -5, 7
~~~
~~~check
expect s0 = 32
expect a7 = 93
expect a0 = 0
~~~
~~~solution
.equ LX_EXIT, 93
.text
  li   s0, 0
  la   t5, A
  li   t3, 4
loop:
  beq  t3, zero, done
  lw   t2, 0(t5)
  add  s0, s0, t2
  addi t5, t5, 4
  addi t3, t3, -1
  j    loop
done:
  li   a0, 0
  li   a7, LX_EXIT
  ecall
.data
A: .word 10, 20, -5, 7
~~~
```

```quiz
From Lab 8: "How does the program let the processor know it exit the program? What would happen if this wasn't done?"

- [ ] The processor notices that the last instruction in the file has run and stops by itself, so leaving the exit out is harmless. :: A CPU has no idea where your program ends. It fetches the next word, and the next, as long as there is power.
- [x] The program calls exit with `ecall` (`a7` = 93). Without it, the CPU runs on into the bytes after the code.
- [ ] The program writes 0 into `a0`, and Linux sees the 0 and stops it. :: `a0` holds the exit code, but Linux only looks at it once `ecall` has run with 93 in `a7`. Writing a register alone asks for nothing.
- [ ] The assembler adds an exit at the end of every file. :: It adds nothing. It translates exactly the lines you wrote.

> The exit service is the only clean way out. Without it, the instruction after your last one is whatever bytes the linker put next (often the data, or zeros), and the CPU tries to run them as instructions.
```

## Step 3: Where does it start? And where is everything?

The CPU must know where the first instruction is. In a program the answer is a name. `_start:` is a label on the first instruction, and `.global _start` tells the assembler to make that name visible to the **linker**, the tool that joins the pieces into one executable and writes "start here" into it. This is the program's version of `main` in C.

```asm
.global _start          # make the name _start visible to the linker
.text
_start:                 # the first instruction is here
  li t0, 1
```

(RARS starts at the first instruction in `.text`, so it does not need these. The servers do. Write them always.)

The assembler and linker also sort your lines into **sections** of memory. From Lecture 14:

```text
 high addresses
  +--------------------+
  |   stack            |  grows downward while the program runs
  |        ...         |
  |   heap             |  malloc() memory, grows upward
  +--------------------+
  |   .bss             |  data that starts as 0, takes no room in the file
  |   .data            |  data with starting values, read-write
  |   .rodata          |  read-only data
  |   .text            |  the instructions, read-only
  +--------------------+
 low addresses
```

`.text` is read-only, so a program cannot change its own code by accident. `.data` holds values that the program may change. `.bss` is "all zeros", so the file doesn't need to store zeros, only how many.

```quiz
From Lab 8: "How does the processor know where to start executing the program?"

- [ ] It always starts at the first line of the source file, because the CPU reads a program from top to bottom, line by line. :: RARS happens to do that, but the real executable starts at the address the linker recorded. If `.data` came first, the CPU would try to run numbers.
- [x] The label `_start` is made global, and the linker records its address as the entry point Linux starts at.
- [ ] It looks for a label called `main`, as in C. :: C programs have `main` because the C startup code calls it. A plain assembly program has no such code, so the entry point is `_start`.
- [ ] It starts at address 0 and runs until it sees `ecall`. :: Address 0 is not where the program is loaded. The linker picks the addresses and writes the start one into the file.

> `.global _start` plus the label `_start:` marks the entry point. Delete them and the linker can't tell where to begin.
```

```quiz
A program counts how many times a button was pressed in a variable that starts at 0 and changes as it runs. It also holds a table of seven error messages that never change. Where do they belong?

- [ ] The counter in `.text` because code updates it, and the messages in `.data` because they are only text. :: `.text` is read-only code. A counter stored there could never be updated, and the messages have no reason to be writable.
- [x] The counter in `.data` (read-write), the messages in `.rodata` (read-only).
- [ ] Both in `.bss`, because they are data. :: `.bss` is for data that starts at 0. The messages have to start as specific letters, so they need stored bytes.
- [ ] Both on the stack, because it is the only writable part. :: The stack is for a function's temporary values. Data that lives for the whole program belongs in a data section.

> The split matches who may change what. Read-write values go in `.data` (or `.bss` if they start at 0). Things that must never change go in `.rodata`, so that a bug writing to them is stopped by the hardware.
```

Now put the three parts together in one whole program: `.equ`, `_start`, a loop, `exit`.

```code
title: The array sum, whole
lang: riscv
mode: program
hint: This is the lecture's loop. `t5` walks the array, `t3` counts the words left, and `s0` collects the sum.
hint: Inside `loop:` read a word with `lw t2, 0(t5)`, add it to `s0`, move `t5` on by 4 and count `t3` down, then jump back.
hint: `lw t2, 0(t5)`, `add s0, s0, t2`, `addi t5, t5, 4`, `addi t3, t3, -1`, `j loop`.
Based on Lecture 14 (Oct 27). Finish the program: add up the six numbers of `A` into `s0` (the answer is 41). The exit is already there.

~~~starter
.equ N, 6
.equ LX_EXIT, 93

.global _start
.text
_start:
  li   s0, 0
  la   t5, A
  li   t3, N
loop:
  beq  t3, zero, done
  # add the word at t5 to s0, then move on
done:
  li   a0, 0
  li   a7, LX_EXIT
  ecall

.data
A: .word 5, 3, -6, 19, 8, 12
~~~
~~~check
expect s0 = 41
expect a7 = 93
expect a0 = 0
~~~
~~~solution
.equ N, 6
.equ LX_EXIT, 93

.global _start
.text
_start:
  li   s0, 0
  la   t5, A
  li   t3, N
loop:
  beq  t3, zero, done
  lw   t2, 0(t5)
  add  s0, s0, t2
  addi t5, t5, 4
  addi t3, t3, -1
  j    loop
done:
  li   a0, 0
  li   a7, LX_EXIT
  ecall

.data
A: .word 5, 3, -6, 19, 8, 12
~~~
```

## Step 4: How it runs on the course servers

On the page, Check runs your program in RARS. On `cpen211-ssh` (the lab servers) you do three things in a terminal, and then debug:

```text
 as prog.s -g -o prog.s.o           assemble: text to machine code, with debug info (-g)
 ld prog.s.o --no-relax -o prog.s.exe   link: pick addresses, write the entry point
 ./prog.s.exe                       run it
 gdb prog.s.exe                     step through it: break, run, si, info registers
```

`--no-relax` stops the linker from "optimising" two-instruction sequences such as `la` into shorter ones that rely on a register this program never set up. Lecture 14 shows `.option norelax` in the source as the alternative. `gdb` is the assembly **testbench**: `break _start`, `run`, then `si` (step one instruction) and `info registers` to watch the registers change.

Differences between this page and the servers:

```text
 RARS (this page)                       cpen211-ssh
 registers are 32 bits                  registers are 64 bits
 starts at the first .text instruction  starts at _start
 a program with no exit just stops      a program with no exit crashes
 check reads registers after the run    you read the output and gdb
```

```quiz
Your program prints correctly in RARS but on the server it prints and then crashes with a "segmentation fault". Which is the most likely cause?

- [ ] RARS has 32-bit registers and the server has 64-bit ones, so the same program must print something different. :: The register size does not change what a correct program prints or make it crash.
- [x] The program has no exit `ecall`, so after printing, the CPU ran on into the bytes after the code.
- [ ] You forgot `--no-relax`, which always crashes at the end. :: Forgetting it can break `la`, but it would break the program before or while it runs, not after the output.
- [ ] `.data` is read-only on the server, so printing fails. :: `.data` is read-write on both. The text was printed fine, so reading it worked.

> RARS and Linux differ exactly at the end of the program. RARS stops politely, Linux does not. This is why you always end with the exit sequence.
```

```code
title: Count the negatives
lang: riscv
mode: program
hint: Use the loop from before. For each word, skip the counter increase when the word is not negative.
hint: Branch on the opposite: `bge t2, zero, skip`, then `addi s1, s1, 1`, then `skip:`. Labels must be unique.
hint: Inside the loop: `lw t2, 0(t5)`, `bge t2, zero, skip`, `addi s1, s1, 1`, `skip:`, `addi t5, t5, 4`, `addi t3, t3, -1`, `j loop`.
Write a whole program that counts how many of the numbers in `B` are negative and leaves the count in `s1` (the answer is 4), then exits with code 0. The data and the setup are given.

~~~starter
.equ COUNT, 7
.equ LX_EXIT, 93

.global _start
.text
_start:
  li   s1, 0
  la   t5, B
  li   t3, COUNT
loop:
  beq  t3, zero, done
  j    done
done:
  li   a0, 0
  li   a7, LX_EXIT
  ecall

.data
B: .word 4, -1, 0, -8, 12, -3, -9
~~~
~~~check
expect s1 = 4
expect a7 = 93
expect a0 = 0
~~~
~~~solution
.equ COUNT, 7
.equ LX_EXIT, 93

.global _start
.text
_start:
  li   s1, 0
  la   t5, B
  li   t3, COUNT
loop:
  beq  t3, zero, done
  lw   t2, 0(t5)
  bge  t2, zero, skip
  addi s1, s1, 1
skip:
  addi t5, t5, 4
  addi t3, t3, -1
  j    loop
done:
  li   a0, 0
  li   a7, LX_EXIT
  ecall

.data
B: .word 4, -1, 0, -8, 12, -3, -9
~~~
```

## Step 5: Put it together

```code
title: Sum 1 to N
lang: riscv
mode: program
hint: Count up (or down) with one register and add it into `s0` each time round the loop.
hint: With `t0` starting at `N` and counting down to 0: `add s0, s0, t0`, `addi t0, t0, -1`.
hint: `li s0, 0`, `li t0, N`, `loop:`, `beq t0, zero, done`, `add s0, s0, t0`, `addi t0, t0, -1`, `j loop`, `done:`, then exit.
Write a whole program with `.equ N, 5` that leaves 1 + 2 + ... + N in `s0` (15 when N is 5) and exits with code 0. Use `.global _start`, `_start:` and the name `N`, not the number 5, in your code.

~~~starter
.equ N, 5
.equ LX_EXIT, 93

.global _start
.text
_start:
~~~
~~~check
expect s0 = 15
expect a7 = 93
expect a0 = 0
~~~
~~~solution
.equ N, 5
.equ LX_EXIT, 93

.global _start
.text
_start:
  li   s0, 0
  li   t0, N
loop:
  beq  t0, zero, done
  add  s0, s0, t0
  addi t0, t0, -1
  j    loop
done:
  li   a0, 0
  li   a7, LX_EXIT
  ecall
~~~
```

Now the payoff of `.equ`. Here is a finished copy of that program. One number has to change.

```code
title: Change one line
lang: riscv
mode: program
hint: The loop already uses the name `N`, so only the `.equ` line needs to change.
hint: You want 1 + 2 + ... + 100, so N should be 100.
hint: `.equ N, 100`
This program sums 1 to `N`. Change exactly one line so that it sums 1 to 100 (the answer is 5050, from the sum formula N(N+1)/2). Touch nothing else.

~~~starter
.equ N, 5
.equ LX_EXIT, 93

.global _start
.text
_start:
  li   s0, 0
  li   t0, N
loop:
  beq  t0, zero, done
  add  s0, s0, t0
  addi t0, t0, -1
  j    loop
done:
  li   a0, 0
  li   a7, LX_EXIT
  ecall
~~~
~~~check
expect s0 = 5050
expect a7 = 93
~~~
~~~solution
.equ N, 100
.equ LX_EXIT, 93

.global _start
.text
_start:
  li   s0, 0
  li   t0, N
loop:
  beq  t0, zero, done
  add  s0, s0, t0
  addi t0, t0, -1
  j    loop
done:
  li   a0, 0
  li   a7, LX_EXIT
  ecall
~~~
```

## Recap

- Instructions become 32-bit words the CPU runs. Directives (`.text`, `.data`, `.word`, `.equ`) and labels only guide the assembler.
- `.equ NAME, value` names a number. The assembler replaces it, so it costs nothing at run time.
- `ecall` asks Linux for a service: `a7` picks it (93 = exit), `a0` is the exit code. Without it the program runs on past its end, and RARS hides that.
- `.global _start` and `_start:` mark where the program starts. `.text` holds code, `.data` holds values that change.
- On the servers: `as`, `ld --no-relax`, run, and `gdb` to step through it.
