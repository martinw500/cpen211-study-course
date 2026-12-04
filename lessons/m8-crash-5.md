# Crash 5: RISC-V assembly from zero

```video
FZGugFqdr60 | The Central Processing Unit (CPU): Crash Course Computer Science #7 · CrashCourse · 12 min
P2oFPtdDgTg | DDCA Ch6 - Part 4: RISC-V Memory Instructions · Sarah Harris · 6 min
nwwgvbP5ueA | DDCA Ch6 - Part 11: RISC-V Functions · Sarah Harris · 8 min
jv3JZ94E0LM | DDCA Ch6 - Part 15: RISC-V Machine Instructions: R-Type · Sarah Harris · 7 min
```

This lesson covers Module 5, assuming you know none of it: how a processor runs a stored program, then RISC-V assembly: registers, arithmetic, memory, branches and loops, printing, functions and the stack, and how each instruction becomes a 32-bit number.

## Step 1: From SimpleCPU to a stored-program computer

**SimpleCPU** (Lab 7) is a register file and an ALU in a loop: each clock edge, it reads two registers, the ALU combines them, and the result is written back into a register. An **instruction** is just the set of control bits for one cycle: which registers to read, which ALU operation, where to write. In Lab 7 you set those bits on the switches and pressed a key for each instruction. *You* were the program.

A **stored-program computer** keeps the instructions as numbers in memory and fetches them itself:

- The **program counter (PC)** is a register holding the address of the current instruction.
- Every cycle: **fetch** the instruction at the PC, **decode** it into control bits, **execute** it. Then the PC moves to the next instruction (PC + 4 in RISC-V, since each instruction is 4 bytes).
- A **branch** or **jump** loads the PC with a different address. That's how a program loops and makes decisions.

**Assembly language** is the human-readable text form of those instruction numbers. An **assembler** translates each line into one 32-bit word.

## Step 2: Registers and arithmetic

RISC-V has **32 registers**, `x0` to `x31`, each holding one number (32 bits in this course's lessons; the course servers are 64-bit). They have nicknames that say how they're used:

```text
zero (x0)   always 0; writes are ignored
ra          return address (where a function goes back to)
sp          stack pointer
a0–a7       function arguments and return values
t0–t6       temporaries (scratch)
s0–s11      saved registers (survive function calls)
```

Instructions name a destination first, then the sources:

```asm
add  t0, t1, t2     # t0 = t1 + t2
sub  t0, t1, t2     # t0 = t1 - t2
addi t0, t1, 5      # t0 = t1 + 5   (immediate: a constant inside the instruction)
and  t0, t1, t2     # bitwise AND; also or, xor
slli t0, t1, 2      # t0 = t1 << 2  (shift left = multiply by 4)
srai t0, t1, 1      # arithmetic shift right (keeps the sign); srli fills with 0
mul  t0, t1, t2     # multiply; div and rem divide
```

- `addi`'s constant is 12 bits, signed: −2048 to 2047. There's no `subi`; add a negative.
- **Pseudoinstructions** are shortcuts the assembler expands: `li t0, 42` (load a number) = `addi t0, zero, 42`. `mv t0, t1` = `addi t0, t1, 0`.
- A big constant takes two instructions: `lui` puts 20 bits in the top of a register, then `addi` adds the low 12 bits. (If bit 11 of the constant is 1, `addi` sees a negative number, so the `lui` part is 1 higher. `li` handles this for you.)

```quiz
`t1 = 7` and `t2 = 3`. After these three instructions, what is in `t0`?

~~~asm
sub  t0, t1, t2
slli t0, t0, 2
addi t0, t0, -1
~~~

- [ ] 13, because `slli t0, t0, 2` adds 2 to t0, and then the last line subtracts 1. :: `slli` is a shift left by 2 places, which multiplies by 4, not adds 2.
- [x] 15: 7 − 3 = 4, then shifted left 2 places is 4 × 4 = 16, then 16 − 1 = 15.
- [ ] −17, because `sub` computes t2 − t1 = −4, the shift makes that −16, and adding −1 gives −17. :: `sub rd, rs1, rs2` is rs1 − rs2: 7 − 3, the first source minus the second.
- [ ] 7, because `addi` with a negative number is not allowed and the CPU skips that instruction. :: Negative immediates are fine: `addi t0, t0, -1` is how RISC-V subtracts a constant.

> sub: 7 − 3 = 4. slli by 2: 4 × 2² = 16. addi −1: 15.
```

## Step 3: Memory: loads and stores

Memory is a long list of **bytes**, each with its own **address** (a number). A **word** is 4 bytes, so word number n starts at address 4n.

Arithmetic only works on registers. To use memory you **load** into a register and **store** back:

```asm
lw t0, 8(s0)     # load word: t0 = the 4 bytes at address s0 + 8
sw t0, 8(s0)     # store word: the 4 bytes at address s0 + 8 = t0
lb t0, 0(s0)     # load one byte, sign-extended (copies its top bit)
lbu t0, 0(s0)    # load one byte, zero-extended (fills with 0s)
sb t0, 0(s0)     # store the low byte of t0
```

- The number in front of the brackets is an **offset in bytes**, added to the register's address.
- **Array element i** of a word array starting at address `base` is at `base + 4 × i`.
- RISC-V is **little-endian**: the lowest byte of a word goes at the lowest address. `0x11223344` stored at address A puts 0x44 at A, 0x33 at A+1, 0x22 at A+2, 0x11 at A+3.
- `la t0, label` loads an **address** (where a label is); `li t0, 5` loads a **number**.
- In a program, `.data` starts the data area: `nums: .word 4, 7, 9` makes three words. `.asciz "Hi"` makes a string: bytes 'H', 'i', then a 0 byte marking the end (`.ascii` has no 0 at the end). Characters are **ASCII** codes: 'A' = 65 = 0x41, 'a' = 0x61, '0' = 0x30.

```quiz
`s0` holds the address of an array of words: `.word 10, 20, 30, 40`. Which instruction loads 30 into `t0`?

- [ ] `lw t0, 2(s0)`, because 30 is element number 2 of the array, counting from 0 at the start. :: Offsets count bytes, not elements. Element 2 starts 2 × 4 = 8 bytes in.
- [ ] `lw t0, 3(s0)`, because 30 is the third number in the array, and the offset counts from 1. :: Offsets are bytes, and counting starts at 0. 3 isn't even a multiple of 4, so it isn't aligned.
- [x] `lw t0, 8(s0)`, because element 2 starts at base + 4 × 2 = base + 8 bytes.
- [ ] `lb t0, 8(s0)`, because 30 is small enough to fit in one byte, so a byte load reads it fastest. :: `lb` happens to work here on little-endian, but `lw` is the right instruction for a word array.

> Elements are 4 bytes apart: 10 at +0, 20 at +4, 30 at +8, 40 at +12. So `lw t0, 8(s0)`.
```

## Step 4: Branches and loops

A **label** (a name followed by `:`) marks an address in the program. Branches compare two registers and, if true, jump to a label; otherwise the next instruction runs.

```asm
beq  t0, t1, L    # if t0 == t1, go to L
bne  t0, t1, L    # if t0 != t1
blt  t0, t1, L    # if t0 <  t1  (signed)       bltu: unsigned
bge  t0, t1, L    # if t0 >= t1  (signed)       bgeu: unsigned
j    L            # always go to L
```

**An `if` branches on the opposite condition** to skip over its body:

```asm
# if (a0 < a1) { a2 = 1; }
      bge  a0, a1, skip     # NOT (a0 < a1) → skip the body
      li   a2, 1
skip:
```

**A loop** tests at the top, jumps out when done, and jumps back at the bottom:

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

Trace with n = 3: i = 0 (sum 0), i = 1 (sum 1), i = 2 (sum 3), i = 3 → exit. sum = 3.

A loop that only tests at the *bottom* always runs its body at least once, which is wrong when n = 0.

```quiz
In the loop above, the student changes `bge t0, a0, done` to `blt t0, a0, done`. What happens with n = 3?

- [ ] It still computes 3, because `blt` and `bge` are both comparisons and the loop structure is unchanged. :: They're opposite tests. The loop now leaves exactly when it should keep going.
- [ ] It runs forever, because `blt` never becomes false while i keeps counting up from 0 to n. :: On the first pass `blt` is *true* (0 < 3), so it jumps straight out to `done`.
- [x] It exits immediately: on the first pass 0 < 3 is true, so it jumps to `done` with sum = 0.
- [ ] It adds one extra pass and computes 6, because `blt` is one more than `bge` in the comparison. :: Branches don't add or subtract. `blt` is true exactly when `bge` is false.

> The exit branch must test the *opposite* of the C loop condition (`i < n` → exit on `i >= n`). Using the same condition makes the loop exit right away.
```

## Step 5: Whole programs and printing

A complete program for the Linux servers:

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

- `ecall` asks the operating system for a service; `a7` says which one.
- `write` returns the number of bytes written **in `a0`**, overwriting it. So set `a0 = 1` again before every print, and copy any value you need out of `a0` first.
- Without the exit `ecall`, the CPU keeps running whatever bytes come next.
- To print a digit, add '0' (48) to the number, store that byte in memory, and `write` it.

## Step 6: Functions and the stack

**Calling a function:**

```asm
        jal  ra, square     # or: call square. Saves the return address (PC + 4) in ra, jumps
        ...                 # comes back here
square: mul  a0, a0, a0     # argument arrived in a0; result goes back in a0
        ret                 # jump to the address in ra
```

- Arguments go in `a0`–`a7`; the result comes back in `a0`.
- **Calling convention** (the rule both sides agree on): a function may freely change `t0`–`t6` and `a0`–`a7`. It must give back `s0`–`s11` and `sp` unchanged. So a value you need after a call goes in an `s` register (or is saved).

**The stack** is memory used for saving registers. `sp` points to the top, and the stack grows **down** (toward lower addresses):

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

- **Any function that calls another must save `ra` first.** Otherwise `call g` overwrites `ra`, and f's own `ret` jumps back into f instead of to f's caller: an infinite loop.
- **Recursion** is the same rule: each call gets its own stack frame, and there must be a base case.

```quiz
`main` keeps a count in `t0`, calls `print_num`, then uses `t0` again. The count is sometimes wrong after the call. Why?

- [ ] `call` always clears `t0` to zero, because the hardware resets the temporary registers on every jump. :: The hardware doesn't touch `t0`. The function you called is the one allowed to change it.
- [x] `t` registers aren't preserved across calls: `print_num` is allowed to use `t0` for its own work. Keep the count in an `s` register instead.
- [ ] `print_num` forgot to save `ra`, and a missing `ra` save makes the caller's registers come back changed. :: A missing `ra` save breaks the return address, not `t0`. `t0` is simply not promised to survive.
- [ ] The stack pointer moved during the call, so `t0` now reads its value from a different stack address. :: `t0` is a register, not a stack slot. Moving `sp` doesn't change what a register holds.

> By the calling convention, `t0`–`t6` and `a0`–`a7` belong to whoever is running. Values needed after a call go in `s0`–`s11`, which the callee must restore.
```

## Step 7: Machine code

Every RISC-V instruction is one **32-bit word**, split into fields. The **opcode** (bits 6–0) says which format.

```text
R-type (add, sub, and...):  funct7 | rs2 | rs1 | funct3 | rd | opcode
                              7       5     5      3      5     7    bits
I-type (addi, lw, jalr):    imm[11:0]   | rs1 | funct3 | rd | opcode
S-type (sw, sb):            imm[11:5] | rs2 | rs1 | funct3 | imm[4:0] | opcode
B-type (beq, bne...):       offset bits scattered, like S
U-type (lui):               imm[31:12]                    | rd | opcode
J-type (jal):               offset bits scattered          | rd | opcode
```

- `rd` is the destination register number (5 bits, 0–31), `rs1` and `rs2` the sources.
- `funct3` and `funct7` pick the exact operation: `add` and `sub` differ only in funct7 (0 vs 32).
- Stores split their immediate so that `rs1` and `rs2` sit in the same bit positions in every format, which keeps the hardware simple.
- The immediate's sign bit is always bit 31.
- Branches and `jal` store an **offset**: target address minus the branch's own address (PC-relative).

Worked example: `add s0, s1, s2`. s0 = x8, s1 = x9, s2 = x18. funct7 = 0, rs2 = 18, rs1 = 9, funct3 = 0, rd = 8, opcode = 0110011 (51).

```text
0000000 10010 01001 000 01000 0110011  =  0x01248433
```

```quiz
An instruction word has opcode bits 6–0 = `0010011`, which is the I-type arithmetic family (like `addi`). Its top 12 bits are `1111 1111 1111`. What is the immediate?

- [ ] 4095, because 12 bits that are all 1s make the largest 12-bit number, which is 2^12 − 1. :: That's the unsigned reading. RISC-V immediates are two's complement, so the top bit is negative.
- [x] −1, because the immediate is a 12-bit two's complement number, and all 1s is −1.
- [ ] 0, because an all-1s field marks an unused immediate, so the instruction ignores it completely. :: There's no "unused" marker. All 1s is a real value: −1. (`not` is `xori rd, rs, -1`.)
- [ ] −4095, because the top bit is the sign and the other 11 bits are the size, like sign/magnitude. :: RISC-V doesn't use sign/magnitude. In two's complement, 1111 1111 1111 = −2048 + 2047 = −1.

> 12-bit two's complement: the top bit is worth −2048, the rest add to 2047, so all 1s = −1. Every RISC-V immediate is sign-extended from its top bit, bit 31 of the word.
```

## Recap

- The PC holds the current instruction's address. Fetch, decode, execute; PC + 4; branches load the PC.
- 32 registers; `zero` is always 0. `add rd, rs1, rs2`; `addi` has a 12-bit signed constant.
- Memory is bytes; words are 4 bytes, little-endian. `lw`/`sw` with byte offsets. Element i is at base + 4i.
- An `if` branches on the opposite condition. Loops test at the top and `j` back.
- `ecall` with a7 = 64 (write) or 93 (exit). `write` overwrites `a0`.
- `call` puts the return address in `ra`; save `ra` in any function that calls another. `s` registers survive calls; `t` and `a` don't. The stack grows down.
- Each instruction is a 32-bit word: opcode in bits 6–0, rd, rs1, rs2, funct3, funct7, immediates sign-extended.
- Next: [Crash 6: C, devices and interrupts](#/m8-crash-6).
