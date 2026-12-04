# Module 5 in brief: the stored-program computer and RISC-V assembly

The core ideas of Module 5 in a few minutes: SimpleCPU, RISC-V registers and constants, memory, branches and loops, whole programs, functions and the stack, and machine code. Each step links to the full lessons.

## Step 1: SimpleCPU: an instruction is control bits

- SimpleCPU is a register file and an ALU in a loop: read two registers, combine them, write the result back at the rising edge ([An instruction is a set of control bits](#/m5-cpu-1)).
- An instruction is just the switch settings that steer that loop for one cycle: which registers, which ALU operation, what to write ([More instructions from one mux](#/m5-cpu-2), [LOAD, STORE and the output register](#/m5-cpu-3)).
- With switches, *you* are the instruction memory ([Programming SimpleCPU](#/m5-cpu-4)). A **stored-program computer** keeps the words in memory, and the **program counter** (PC) holds the address of the next one: **fetch, decode, execute**, and the edge moves the PC on ([The program counter](#/m5-cpu-5)).
- A jump is the PC loading a new address instead of PC + 1. A branch loads it only if a condition holds. That is how a computer loops and decides.

```quiz
SimpleCPU with switches can't run a loop. What is the smallest change that lets a CPU repeat a piece of a program by itself?

- [ ] More registers, so the CPU can keep a count of how many times it has gone round the loop so far. :: A count is useless if the CPU can't go back to an earlier instruction. Going back is the missing piece.
- [ ] A faster clock, so the same instructions can be fed in again quickly enough that it looks like a loop. :: Something still has to feed the instructions in again. Speed doesn't let the CPU do it by itself.
- [x] Instructions kept in memory, plus a way to load the PC with an earlier address when a condition holds.
- [ ] A multiply instruction, so a whole loop's worth of additions can be done in one single instruction instead. :: That shortcuts one kind of loop, but a CPU still can't repeat any other piece of code.

> A loop is the PC going back. That needs the program stored where the CPU can fetch it, and an instruction that can load the PC with an earlier address when a flag says so: a branch ([The program counter](#/m5-cpu-5)).
```

## Step 2: RISC-V registers and constants

- RISC-V has 32 registers. `x0` (`zero`) always reads 0. The other names (`a0`–`a7`, `t0`–`t6`, `s0`–`s11`, `ra`, `sp`) are conventions ([RISC-V registers and your first instructions](#/m5-rv-1)).
- `add rd, rs1, rs2` writes only `rd`. `addi` takes a signed 12-bit constant (−2048 to 2047). `li` and `mv` are pseudoinstructions ([Constants](#/m5-rv-2)).
- A 32-bit constant is `lui` (top 20 bits) plus `addi` (low 12). If bit 11 of the constant is 1, `addi` adds a negative number, so add 1 to the `lui` part.
- `and`, `or`, `xor` work on all bits; `sll`, `srl`, `sra` shift (`sra` copies the sign) ([Logic and shift instructions](#/m5-rv-3)). `mul` gives the low 32 bits of a product; `div` rounds toward zero ([Multiply, divide and remainder](#/m5-rv-4)).

```quiz
To build `0x12345FFF`, the assembler emits `lui t0, 0x12346` and then `addi t0, t0, -1`. Why `0x12346` and not `0x12345`?

- [ ] It is a mistake in the assembler: `lui t0, 0x12345` with `addi t0, t0, 0xFFF` would be simpler and correct. :: `addi` sign-extends its 12 bits, so 0xFFF means −1, not +4095. That version gives 0x12344FFF.
- [x] The low 12 bits `0xFFF` have bit 11 set, so `addi` reads them as −1. Starting 1 higher (0x12346000) and adding −1 lands on 0x12345FFF.
- [ ] `lui` always rounds its constant up to the next multiple of 4096, so the top part has to be one higher. :: `lui` puts its 20 bits in exactly, with zeros below. The + 1 is there to undo `addi`'s sign extension.
- [ ] Registers count from 1, so every `lui` constant must be one bigger than the value it should put in the register. :: Nothing counts from 1 here. The extra 1 comes from the low part being read as negative.

> `addi`'s immediate is a 12-bit two's complement number: 0xFFF = −1. So 0x12346000 + (−1) = 0x12345FFF. `li` does this adjustment for you ([Constants](#/m5-rv-2)).
```

## Step 3: Memory: words, bytes and strings

- Memory is a list of bytes, each with its own address. A word is 4 bytes, so word n starts at address 4n. `lw rd, off(base)` loads from base + off; `sw` stores ([Memory is a numbered list of bytes](#/m5-mem-1)).
- RISC-V is **little-endian**: a word's lowest byte is at its lowest address. `lb` sign-extends a byte; `lbu` zero-extends it ([Bytes, sign extension and little-endian](#/m5-mem-2)).
- A character is a one-byte ASCII code ('A' = 0x41, '0' = 0x30). A string is its bytes in order; `.asciz` adds a 0 byte at the end, `.ascii` does not ([Text is bytes](#/m5-mem-3)).
- `la` puts an *address* in a register; `li` puts a *number*.

```quiz
`.word 0x11223344` is stored at address `A`. What does `lbu t0, 1(A)` load?

- [x] `0x33`, because the bytes go in least significant first: 0x44 at A, 0x33 at A+1, 0x22 at A+2, 0x11 at A+3.
- [ ] `0x22`, because byte 1 is the second byte of the number as you read it from the left: 11, 22, 33, 44. :: That is big-endian order. RISC-V puts the least significant byte at the lowest address.
- [ ] `0x3344`, because an offset of 1 from the word's address skips half of the word and loads the rest of it. :: `lbu` loads one byte, and offsets count bytes, not half-words.
- [ ] `0x11`, because `lbu` loads the top byte of the word, and the offset 1 is ignored for loads of single bytes. :: The offset is added to the address for every load. Byte A+1 is the second-lowest byte.

> Little-endian: the low end of the number goes at the low address. Reading the bytes upward from A gives 44, 33, 22, 11 ([Bytes, sign extension and little-endian](#/m5-mem-2)).
```

## Step 4: Branches and loops

- A branch is the PC loading a new address. `beq`/`bne` compare for equal; `blt`/`bge` compare signed, `bltu`/`bgeu` unsigned ([Labels and branches: if](#/m5-br-1), [Less than](#/m5-br-2)).
- An `if` branches *over* its body on the **opposite** condition. An `if/else` needs a `j` at the end of the then part.
- A loop is a branch out at the top and a `j` back at the bottom. A loop tested only at the bottom runs once even when N = 0 ([Loops: while and for](#/m5-br-3)).
- Element i of a word array is at base + 4i. Strings are walked with `lbu`, one byte at a time, until the 0 byte ([Walking through arrays](#/m5-br-4), [Walking through strings](#/m5-br-5)).

```quiz
How does this C turn into assembly, with `x` in `a0` and `y` in `a1`?

~~~c
if (x < y) { body }
~~~

- [ ] `blt a0, a1, skip`, then the body, then `skip:`. The branch tests the same condition that C does. :: That jumps *over* the body exactly when it should run. The branch must skip the body when the condition is false.
- [ ] `blt a0, a1, body`, then `skip:`, then the body. The branch jumps into the body only when `x < y` holds. :: Then the body is reached either way: when the branch isn't taken, the CPU falls through into it.
- [x] `bge a0, a1, skip`, then the body, then `skip:`. The branch skips the body when `x < y` is false.
- [ ] `bgeu a0, a1, skip`, then the body, then `skip:`. Branches over a body must use the unsigned compare. :: Opposite test, yes, but `x` and `y` are signed `int`s, so the signed `bge` is right.

> The body follows the branch in memory, so falling through runs it. The branch jumps over the body, so it tests the opposite: not `x < y` is `x >= y`, which is `bge` ([Labels and branches: if](#/m5-br-1)).
```

## Step 5: Whole programs and printing

- A program has `.text` (instructions) and `.data` (values), and starts at `_start`. Directives like `.word` and `.equ` guide the assembler and cost nothing at run time ([Anatomy of a program](#/m5-prog-1)).
- `ecall` asks Linux for a service: `a7` picks it. `exit` is 93 (code in `a0`); `write` is 64 with `a0` = 1 (screen), `a1` = address, `a2` = byte count ([Printing with the write system call](#/m5-prog-2)).
- `write` returns the byte count in `a0`, so set `a0` again before every print, and copy any argument out of `a0` first ([Printing in a loop](#/m5-prog-3)).
- Nested loops: reset the inner counter at the top of every outer pass ([Nested loops](#/m5-prog-4)).

```quiz
A function `stars` gets its count `n` in `a0` and prints that many stars. Each pass it sets `a0 = 1`, `a1`, `a2 = 1` and `a7 = 64`, does `ecall`, then runs `addi a0, a0, -1` and loops back while `a0` is not 0. Called with n = 5, it prints one star and stops. Why?

- [ ] The loop is tested at the bottom, and a loop tested at the bottom always runs its body exactly once. :: A bottom-tested loop runs *at least* once, not exactly once. Something else is making the count reach 0.
- [ ] `ecall` clears every `a` register when it returns, so the count is 0 and the test ends the loop after one pass. :: `write` changes only `a0`, and it doesn't clear it: it puts the number of bytes written there.
- [x] The count and the `write` call share `a0`: setting `a0 = 1` (and `write` returning 1 byte) wiped out n, so the count becomes 1 − 1 = 0.
- [ ] Linux only lets a program call `write` once before it exits, so the next four `ecall`s are quietly ignored. :: A program may call `write` as often as it likes. The problem is a register both jobs use.

> `a0` is both where the first argument arrives and the first argument of `write`, and `write` also returns its byte count in `a0`. Copy n into a `t` register before the loop and count that instead ([Printing in a loop](#/m5-prog-3)).
```

## Step 6: Functions and the stack

- `jal f` (or `call f`) saves PC + 4 in `ra` and jumps. `ret` jumps back to `ra`. Arguments go in `a0`–`a7`; the result comes back in `a0` ([Calling a function and coming back](#/m5-fn-1)).
- **Calling convention:** a function may change `t` and `a` registers freely, but must give back `s0`–`s11` and `sp` unchanged ([The calling convention](#/m5-fn-2)).
- The stack is memory that grows down. Push: `addi sp, sp, -4` then `sw`; pop: `lw` then `addi sp, sp, 4` ([The stack](#/m5-fn-3)).
- A function that calls another must save `ra` first, or its own `ret` goes to the wrong place ([Functions that call functions](#/m5-fn-4)). Recursion is the same rule, with a base case ([Recursion](#/m5-fn-5)).

```quiz
`f` calls `g` with `call g`, but `f` never saves `ra`. When `f` finally reaches its own `ret`, what happens?

- [ ] It returns to `f`'s caller as normal, because `ret` remembers where `f` was called from separately from `ra`. :: `ret` has no memory of its own. It is `jalr zero, 0(ra)`: it jumps to whatever `ra` holds now.
- [ ] The program stops with an error, because the hardware sees that `ra` was overwritten without being saved first. :: The hardware checks nothing. It just jumps to the address in `ra`, right or wrong.
- [ ] It returns into the middle of `g`, because `ra` still holds an address inside `g` from when `g` was running. :: `call g` put the address *after the call in `f`* into `ra`, not an address inside `g`.
- [x] It jumps to the line just after `call g` inside `f`, and runs the end of `f` again, round and round forever.

> `call g` overwrote `ra` with the address after itself. So `f`'s `ret` lands back inside `f`, runs to `ret` again, and loops. Push `ra` before the first call and pop it before `ret` ([Functions that call functions](#/m5-fn-4)).
```

## Step 7: Machine code

- Pseudoinstructions are nicknames the assembler expands: `mv` is `addi rd, rs, 0`, `j L` is `jal zero, L`, `ret` is `jalr zero, 0(ra)` ([Pseudoinstructions](#/m5-enc-1)).
- Every instruction is one 32-bit word. **R-type:** funct7, rs2, rs1, funct3, rd, op ([R-type](#/m5-enc-2)). **I-type** holds a 12-bit immediate; **S-type** splits its immediate so rs1 and rs2 never move ([I-type and S-type](#/m5-enc-3)).
- Branches and jumps store an offset from their own address (**B** and **J** types), and the sign bit is always bit 31 ([Branches, jumps and lui](#/m5-enc-4)).
- To decode a word, read bits 6:0 (the opcode) first: it gives the format ([Reading machine code](#/m5-enc-5)). A word is an instruction only because the PC points at it ([The stored program](#/m5-enc-6)).

```quiz
Why does an S-type (store) word split its 12-bit offset into two pieces, instead of keeping it in one piece the way I-type does?

- [x] So that rs1 and rs2 sit in the same bit positions in every format, and can be wired to the register file once.
- [ ] Because 12 bits don't fit in one gap of the word, so the offset has to be cut wherever there happens to be room. :: There is room: I-type keeps 12 bits together. S-type puts the offset where rd would be, on purpose.
- [ ] To make store instructions harder to read in memory, so that data can't be mistaken for a store by accident. :: Nothing is hidden on purpose. The layout is chosen to make the hardware simpler.
- [ ] Because a store's offset counts words, not bytes, and the two pieces are the word number and the byte inside it. :: The offset counts bytes, like every RISC-V offset. The split is about where the bits sit in the word.

> A store needs two source registers and no destination. Putting the low offset bits where `rd` usually is keeps rs1 at bits 19:15 and rs2 at 24:20 in every format, so the register file's address wires never move. The extend unit puts the pieces back together ([I-type and S-type](#/m5-enc-3)).
```

## Recap

- An instruction is control bits for one cycle. The PC fetches the next word by itself; a branch loads it with another address.
- `x0` is always 0. `lui` + `addi` builds any constant (mind bit 11).
- Memory is bytes; words are 4 bytes, little-endian. `lb` sign-extends, `lbu` doesn't.
- An `if` branches on the opposite condition. A bottom-tested loop runs at least once.
- `ecall` with `a7`; `write` changes `a0`.
- `call` overwrites `ra`: save it in any function that calls another. `s` registers survive calls; `t` and `a` registers don't.
- Every instruction is one 32-bit word; the opcode gives the format.
- Next: [Module 6 in brief](#/m8-rev-6).
