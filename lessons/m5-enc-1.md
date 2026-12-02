# What the assembler really emits: pseudoinstructions

```video
nKoAcN0P9ek | DDCA Ch6 - Part 14: Jumps & Pseudoinstructions · Sarah Harris · 9 min
```

By the end of this lesson you can say which real RISC-V instruction the assembler puts in place of `mv`, `not`, `nop`, `j`, `ret`, `bgt`, `call` and `la`, and you can write a function with only real instructions, including the two real jumps `jal` and `jalr`.

## Step 1: A pseudoinstruction is a nickname

In [SimpleCPU](#/m5-cpu-5) every line of assembly became one 10-bit word, and the assembler was a concatenation. RISC-V keeps that rule: a real instruction is one 32-bit word, and the hardware knows only a small set of them. Many names you have already typed are not in that set. They are **pseudoinstructions**: nicknames the assembler replaces with a real instruction (or two) before it makes the words.

```text
 you write              the assembler emits
 mv   rd, rs            addi rd, rs, 0
 li   rd, 100           addi rd, zero, 100        (constant fits in 12 bits)
 li   rd, big           lui rd, upper ; addi rd, rd, lower
 not  rd, rs            xori rd, rs, -1
 nop                    addi zero, zero, 0
 j    L                 jal  zero, L
 ret                    jalr zero, 0(ra)
 bgt  rs, rt, L         blt  rt, rs, L
 call L                 auipc ra, upper ; jalr ra, lower(ra)
 la   rd, label         auipc rd, upper ; addi rd, rd, lower
```

Three of these already follow from earlier lessons. `mv` adds 0, so it copies ([Constants](#/m5-rv-2)). `li` adds the constant to the always-zero register `zero`. `nop` is an `addi` whose result goes into `zero`, so it changes nothing. (The slides and the GNU assembler on cpen211-ssh use `addi rd, rs, 0` for `mv`. RARS prints `add rd, zero, rs`. Both copy the register, so don't memorise which one you see.)

Why `not` is `xori ..., -1`: the immediate `-1` is sign-extended to 32 ones, and XOR with 1 flips a bit ([masks: AND keeps, OR sets, XOR flips](#/m2-gates-4)). XOR with all ones flips every bit.

```quiz
`not t0, t1` becomes `xori t0, t1, -1`. Suppose t1 = 0x0000FFFF. What is t0 afterwards?

- [ ] 0x00000000, because XOR with a 1 clears the bit. :: XOR with 1 flips the bit. A bit that was 1 becomes 0, but a bit that was 0 becomes 1.
- [x] 0xFFFF0000, because every bit of t1 is flipped.
- [ ] 0xFFFFFFFF, because -1 is all ones and it is put in t0. :: The all-ones value is XORed with t1, not stored. The result keeps t1's bits flipped.
- [ ] 0x0000FFFF, because the 12-bit immediate only reaches the low bits. :: The 12-bit immediate is sign-extended to 32 bits first ([Constants](#/m5-rv-2)), so all 32 bits are XORed.

> -1 as 12 bits is `1111_1111_1111`, and sign extension turns it into 32 ones. XOR with a 1 flips a bit, so all 32 bits of t1 flip: 0x0000FFFF becomes 0xFFFF0000.
```

```code
title: Invert with the real instruction
lang: riscv
hint: There is no real `not`. It is `xori` with the constant -1.
hint: The result goes back into `a0`.
hint: `xori a0, a0, -1` and then `ret`.
Write `invert`: it returns every bit of `a0` flipped, using the real instruction behind `not`.

~~~starter
invert:
  ret
~~~
~~~check
case: invert(0) = 0xFFFFFFFF
  li a0, 0
  call invert
expect a0 = 0xFFFFFFFF
case: invert(0xF0F0F0F0) = 0x0F0F0F0F
  li a0, 0xF0F0F0F0
  call invert
expect a0 = 0x0F0F0F0F
case: invert(-1) = 0
  li a0, -1
  call invert
expect a0 = 0
~~~
~~~solution
invert:
  xori a0, a0, -1
  ret
~~~
```

```quiz
Which of these is a real instruction, one the hardware itself runs?

- [ ] `bgt a0, a1, L`, a branch if a0 is bigger :: There is no real `bgt`. The assembler swaps the two registers and uses `blt`.
- [ ] `nop`, which changes nothing at all :: `nop` is an `addi` that writes into `zero`, which throws the result away.
- [ ] `mv a0, a1`, which copies a1 into a0 :: `mv` is a nickname. The assembler writes `addi a0, a1, 0` in its place.
- [x] `xori a0, a1, -1`, which flips every bit

> Only `xori` has its own 32-bit format. The other three are nicknames. The assembler is allowed to expand them because the real set already covers what they do.
```

## Step 2: The two real jumps

You met `call`, `ret` and `j` in the last unit. Behind them are exactly two real jump instructions.

```text
 jal  rd, label        rd = PC + 4 ;  PC = address of label
 jalr rd, imm(rs1)     rd = PC + 4 ;  PC = rs1 + imm
```

`jal` is "jump and link". It does two things in one clock edge, like the load of the PC in [the program counter](#/m5-cpu-5): it saves where to come back to (`PC + 4`, the next instruction) in register `rd`, and it loads the PC with the target. The saved address is called the **link**. `jalr` does the same, but the target comes from a register plus a constant instead of a label.

The nicknames follow at once:

- `j L` is `jal zero, L`. The link is written into `zero`, which ignores it. This is a plain jump.
- `call L`, when the target is near enough, can be a plain `jal ra, L`. The link goes into `ra`.
- `ret` is `jalr zero, 0(ra)`. Jump to the address in `ra`, throw the new link away.

Trace, with a `jal` at address 0x00400010:

```text
 address      instruction            after it runs
 0x00400010   jal t0, helper         t0 = 0x00400014   PC = helper
 0x00400014   (next line)
 ...
 helper:      jalr zero, 0(t0)       PC = t0 = 0x00400014   (back to the next line)
```

The link register can be any register. `ra` is only the one that `call` and `ret` agree on.

```code
title: A return without the word ret
lang: riscv
hint: `ret` is `jalr zero, 0(ra)`. Write that instead.
hint: Put 7 in `a0` first with `addi`.
hint: `addi a0, zero, 7` and then `jalr zero, 0(ra)`.
Write `seven`: it returns 7 in `a0`. End it with the real instruction behind `ret`, not with `ret`.

~~~starter
seven:
  ret
~~~
~~~check
case: seven()
  li a0, 0
  call seven
expect a0 = 7
case: seven() leaves a1 alone
  li a0, 0
  li a1, 33
  call seven
expect a0 = 7
expect a1 = 33
~~~
~~~solution
seven:
  addi a0, zero, 7
  jalr zero, 0(ra)
~~~
```

```code
title: Link in a register that is not ra
lang: riscv
hint: The helper returns with `jalr zero, 0(t0)`, so it expects its link in `t0`.
hint: Call it with `jal t0, inc_a0`. Do it twice. Don't touch `ra`.
hint: `jal t0, inc_a0`, then `jal t0, inc_a0`, then `ret`.
`inc_a0` adds 1 to `a0` and returns through `t0`. Write `addtwo`, which calls it twice with `jal t0, inc_a0` (so each call saves its link in `t0`) and then returns to its own caller with `ret`.

~~~starter
addtwo:
  ret

inc_a0:
  addi a0, a0, 1
  jalr zero, 0(t0)
~~~
~~~check
case: addtwo(5) = 7
  li a0, 5
  call addtwo
expect a0 = 7
case: addtwo(-2) = 0
  li a0, -2
  call addtwo
expect a0 = 0
~~~
~~~solution
addtwo:
  jal t0, inc_a0
  jal t0, inc_a0
  ret

inc_a0:
  addi a0, a0, 1
  jalr zero, 0(t0)
~~~
```

```quiz
`jal t0, helper` sits at address 0x00400010. What is in `t0` right after it runs?

- [x] 0x00400014, the next instruction's address.
- [ ] The address of `helper`, the place the jump goes to. :: That goes into the PC. The link register gets the return address instead.
- [ ] Nothing, since only `ra` can ever hold a link. :: `rd` is any register. `ra` is just the one the `call` and `ret` nicknames use.
- [ ] 0x00400010, the address of the `jal` itself. :: The link is where to come back to. Coming back to the `jal` would run it again forever.

> An instruction is 4 bytes, so the next one is at PC + 4. `jal` puts that into `rd` and the target into the PC at the same edge. A later `jalr zero, 0(t0)` loads the PC from `t0`, which is the instruction after the call.
```

## Step 3: Far jumps and `auipc`

`jal` has only 20 bits for its offset ([jump encoding](#/m5-enc-4) shows the layout), so it reaches about a megabyte either way. A function further away needs a longer offset. RISC-V builds one from two instructions:

```text
 auipc rd, upper20     rd = PC + (upper20 << 12)       "add upper immediate to PC"
 jalr  rd, lower12(rs) PC = rs + lower12
```

`auipc` adds a 20-bit number (shifted left by 12, exactly as `lui` does) to **the address of the `auipc` itself**. With `upper20 = 0` it just copies the PC into `rd`. Then `jalr` adds the low 12 bits. Together they reach any address within 32 bits of the PC. That is how `call` is built when the function is far away, and how `la` finds a label: `auipc` plus `addi`. (RARS's dump confirms both. RARS uses `t1` as the temporary register for `call`, where the GNU assembler on the servers uses `ra`. The idea is the same.)

Because `auipc` adds to the PC, it also lets us see the PC without knowing any absolute address:

```asm
auipc t0, 0      # t0 = address of this line
auipc t1, 0      # t1 = address of the next line
```

```code
title: Reading the PC
lang: riscv
hint: Each `auipc t, 0` copies the address of its own line into `t`.
hint: Two consecutive instructions are 4 bytes apart, so subtracting the two copies gives that.
hint: `auipc t0, 0`, `auipc t1, 0`, `sub a0, t1, t0`, `ret`.
Write `gap`: use two `auipc` instructions with immediate 0, one right after the other, and return the difference between the second address and the first. It is the size of one instruction.

~~~starter
gap:
  ret
~~~
~~~check
case: gap() = 4
  li a0, 0
  call gap
expect a0 = 4
case: gap() leaves nothing else changed
  li a0, 99
  li a1, 5
  call gap
expect a0 = 4
expect a1 = 5
~~~
~~~solution
gap:
  auipc t0, 0
  auipc t1, 0
  sub a0, t1, t0
  ret
~~~
```

```quiz
A function sits 5 MB away from the `call`. One `jal` can only reach about 1 MB. What makes the call work?

- [x] `auipc ra, upper` then `jalr ra, lower(ra)`: 20 + 12 offset bits.
- [ ] The assembler uses two `jal` instructions in a row, each jumping 1 MB or less. :: The first `jal` would really jump and the second would never run, and five of them would still need five stops.
- [ ] `jal` jumps by as many instructions as needed, because it counts words. :: The offset is a fixed-size field. A bigger distance simply does not fit.
- [ ] The CPU adds an extra bit to the `jal` offset when the target is far away. :: The instruction has a fixed 32 bits. The offset cannot grow, so another instruction supplies the missing bits.

> The offset of a far call is split in two: the upper 20 bits go into `auipc`, which adds them (shifted by 12) to the PC, and the lower 12 bits go into the `jalr`. The pair covers a 32-bit offset. A single `jal` stops at about 1 MB.
```

## Step 4: `bgt`, `li`, `la` and looking at the real code

Two nicknames left. `bgt rs, rt, L` means "branch if rs > rt". The real instructions are `blt` and `bge` (and their unsigned versions), so the assembler swaps the registers: rs > rt is the same as rt < rs.

```asm
bgt a0, a1, keep      # what you write
blt a1, a0, keep      # what is assembled: a1 < a0
```

`li` with a big constant is `lui` plus `addi`, and `la` is `auipc` plus `addi` ([Constants](#/m5-rv-2) and [Arrays in memory](#/m5-mem-1)). So a source line can be one real instruction or two.

On the cpen211-ssh servers you can see what was really assembled. `objdump -d prog.s.exe -S` lists every real instruction with its address and its hex word. Expect the swapped `blt` where you wrote `bgt`. You may also see names beginning with `c.`, such as `c.addi`. Those are 16-bit **compressed** versions that the toolchain may use to save space. They are the same operations in half the size, and this course ignores them.

```code
title: bgt with only real instructions
lang: riscv
hint: "a0 is greater than a1" means a1 is less than a0.
hint: `blt a1, a0, keep` jumps over the copy when a0 is already the larger one.
hint: `blt a1, a0, keep`, then `addi a0, a1, 0`, then `keep:` and `ret`.
Write `bigger`: it returns the larger of `a0` and `a1` (signed) in `a0`. Use `blt` with swapped registers where you would have written `bgt`, and `addi a0, a1, 0` for the copy.

~~~starter
bigger:
  ret
~~~
~~~check
case: bigger(3, 9) = 9
  li a0, 3
  li a1, 9
  call bigger
expect a0 = 9
case: bigger(9, 3) = 9
  li a0, 9
  li a1, 3
  call bigger
expect a0 = 9
case: bigger(-5, -2) = -2
  li a0, -5
  li a1, -2
  call bigger
expect a0 = 0xFFFFFFFE
case: bigger(4, 4) = 4
  li a0, 4
  li a1, 4
  call bigger
expect a0 = 4
~~~
~~~solution
bigger:
  blt a1, a0, keep
  addi a0, a1, 0
keep:
  ret
~~~
```

```quiz
On the server you write `bgt t1, t2, loop`. `objdump -d` shows `blt t2, t1, ...` at that address. What happened?

- [ ] `blt` is the unsigned form of `bgt`, so the two tests differ. :: Unsigned is `bltu`. Plain `blt` is signed, the same as `bgt`.
- [x] Nothing. `bgt` is a nickname, and the assembler wrote the real `blt`.
- [ ] The assembler made a mistake and flipped the test the wrong way round. :: Swapping is correct. t1 > t2 and t2 < t1 are the same test.
- [ ] The linker rewrote the branch afterwards to make the program run faster. :: Nothing is rewritten later. The swap happened when the instruction was assembled.

> There is no hardware `bgt`. The assembler turns `bgt a, b, L` into `blt b, a, L`, which tests the same thing. `objdump` shows what the CPU runs.
```

## Step 5: Put it together

A short function, written with nicknames. Rewrite it so that every line is a real instruction.

```asm
floornot:               # a0 = max(a0, 100); a1 = a0; a0 = all bits flipped
  li   t0, 100
  bgt  a0, t0, above
  mv   a0, t0
above:
  mv   a1, a0
  not  a0, a0
  ret
```

The checker cannot see which instructions you typed, so the rule is yours: use only `addi`, `blt`, `xori` and `jalr`, with `zero` where a register must be ignored.

```code
title: The same function with no nicknames
lang: riscv
hint: `li t0, 100` is `addi t0, zero, 100`. `mv x, y` is `addi x, y, 0`.
hint: `bgt a0, t0, above` is `blt t0, a0, above`. `not` is `xori ..., -1`, and `ret` is `jalr zero, 0(ra)`.
hint: Seven lines: `addi t0, zero, 100` / `blt t0, a0, above` / `addi a0, t0, 0` / `above:` / `addi a1, a0, 0` / `xori a0, a0, -1` / `jalr zero, 0(ra)`.
Write `floornot` using only real instructions.

~~~starter
floornot:
  ret
~~~
~~~check
case: floornot(250)
  li a0, 250
  call floornot
expect a1 = 250
expect a0 = 0xFFFFFF05
case: floornot(7) raised to 100
  li a0, 7
  call floornot
expect a1 = 100
expect a0 = 0xFFFFFF9B
case: floornot(100)
  li a0, 100
  call floornot
expect a1 = 100
expect a0 = 0xFFFFFF9B
~~~
~~~solution
floornot:
  addi t0, zero, 100
  blt t0, a0, above
  addi a0, t0, 0
above:
  addi a1, a0, 0
  xori a0, a0, -1
  jalr zero, 0(ra)
~~~
```

```quiz
You write `la t0, table` and then `bgt a0, a1, L`. How many real instructions does the assembler produce in total?

- [x] 3: `la` is `auipc` + `addi`, and `bgt` is one `blt`.
- [ ] 2, because each line you wrote becomes one instruction. :: `la` has to build a full address, and one 12-bit immediate cannot hold that.
- [ ] 4, because each nickname becomes two instructions. :: Only `la` needs two. The swapped `blt` for `bgt` is one instruction.
- [ ] 1, because the assembler merges neighbouring lines together. :: It translates line by line and never merges.

> `la` is `auipc` plus `addi` (two real instructions). `bgt` is a single `blt` with the registers swapped. Total three. A nickname does not always mean two: some are one-for-one renames.
```

## Recap

- A pseudoinstruction is a nickname the assembler expands into one or two real instructions: `mv` is `addi rd, rs, 0`, `not` is `xori rd, rs, -1`, `nop` is `addi zero, zero, 0`, `bgt` is a swapped `blt`.
- The two real jumps are `jal rd, label` and `jalr rd, imm(rs1)`. Both save `PC + 4` in `rd` (the link) and load the PC. `j` is `jal zero, ...`, `ret` is `jalr zero, 0(ra)`.
- `auipc rd, upper` adds an upper immediate to its own address. With `jalr` it makes far calls, and with `addi` it makes `la`.
- `objdump -d prog.s.exe -S` shows the real instructions on the server.
