# Course practice: functions and the stack

Questions from the course's own material, plus new ones, on everything in this unit: calling and returning, the calling convention, the stack, non-leaf functions and recursion. Every code box checks the convention as well as the answer: `s` registers must survive, and `sp` must come back where it started (the check uses `s11` for that, so leave `s11` alone). Where an exercise was written for a different setup, the page says what was changed.

## Official questions

```code
title: Exercise 6.19: fib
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

The next five questions use DDCA Exercise 6.21. Ben Bitdiddle wants f(a, b) = 2a + 3b for nonnegative b, and writes (in C) `f(a, b)` as `j = a; return j + a + g(b);` and `g(x)` as `k = 3; if (x == 0) return 0; else return k + g(x − 1);`. His assembly, with a `test` that calls f(5, 3):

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

Parts (b) and (c) replace some instructions with `nop`, an instruction that does nothing (so the line is simply skipped). The exercise gives four outcomes: "(1) enter an infinite loop but not crash; (2) crash (cause the stack to grow or shrink beyond the dynamic data segment or the PC to jump to a location outside the program); (3) produce an incorrect value in a0 when the program returns to loop (if so, what value?); or (4) run correctly despite the deleted lines?"

```quiz
From DDCA Exercise 6.21 (a): "If the code runs starting at test, what value is in a0 when the program gets to loop?" Type a decimal number.

= 19
hint: g(x) adds 3 once per level until x = 0, so g(3) = 9.
hint: f returns g(b) + a + j, with j = a = 5.

> g(3) = 3 + g(2) = 3 + 3 + g(1) = 3 + 3 + 3 + g(0) = 9. Then f adds a (5, reloaded from the stack into `t0`) and j (5, in `s4`): 9 + 5 + 5 = 19 = 2·5 + 3·3. Each g call saves and restores `s4`, so f's j = 5 survives all the recursive calls that set k = 3. (Checked in RARS.)
```

```quiz
From DDCA Exercise 6.21 (b): "Suppose Ben replaces the instruction at address 0x8014 with a nop." Which outcome?

- [x] (3) A wrong value: 0x8030 loads a word nobody stored, so a0 = 14 + that word.
- [ ] (4) It runs correctly, because `a` is also kept safely in `s4` as j. :: f does keep j in `s4`, but the line at 0x8030 still loads `a` from 0xC(sp), which now holds whatever was there before.
- [ ] (2) It crashes, because the frame is now one word smaller than its `addi` reserved. :: The `addi sp, sp, -16` still runs, so the frame is the same size. One slot is simply left unwritten.
- [ ] (1) An infinite loop, because `ra` is now stored at the wrong offset. :: Only the `sw a0` was removed. `ra` is still saved and restored at 0x4(sp).

> Without the store, 0xC(sp) holds old memory. `t0` gets that unknown word, and a0 = g(3) + t0 + j = 9 + t0 + 5. (In RARS the old word happens to be 0, giving 14, but on a real machine it could be anything.)
```

```quiz
From DDCA Exercise 6.21 (c)(ii): "Instructions at 0x803C and 0x8040 are replaced with nops." Which outcome?

- [ ] (4) It runs correctly, because `ra` was never changed inside f after it was saved. :: f calls g at 0x802C, which writes `ra` = 0x8030. Without the `lw ra`, f still holds that value.
- [ ] (3) An incorrect value, because `s4` is not restored for the caller. :: That is also true, but it never gets that far: f cannot get back to `test` at all.
- [x] (2) It crashes: `ra` stays 0x8030, and each lap from there adds 16 to `sp`.
- [ ] (1) An infinite loop that never crashes, because the same lines repeat forever. :: The lines do repeat, but each lap runs `addi sp, sp, 16`, so `sp` climbs until it leaves memory.

> `jr ra` keeps jumping to 0x8030, the line after `jal g`. Each lap adds 16 to `sp`, so `sp` climbs through memory until it leaves the stack, and the program crashes. (RARS stops with "address out of range".)
```

```quiz
From DDCA Exercise 6.21 (c)(iii): "Instruction at 0x803C is replaced with a nop." The textbook says (4): it runs correctly. What is still wrong?

- [ ] Nothing: a0 is 19 and f returns to `test`, so the function fully keeps the convention. :: The result and the return are fine, but `s4` is a preserved register and it comes back changed.
- [x] f returns with `s4` = 5 (its j) instead of the caller's `s4`, breaking the convention.
- [ ] The stack pointer comes back 4 bytes low, because one restore is missing from the frame. :: `sp` moves only with `addi`. Leaving out a `lw` changes no `sp`, and 0x8044 still adds 16.
- [ ] `ra` is restored from the wrong slot, so the return to `test` works only by luck here. :: The `lw ra, 0x4(sp)` at 0x8040 is untouched, so `ra` is restored from the right slot.

> `test` here never uses `s4`, so nothing visibly breaks. But a caller that kept a value in `s4` would find 5 there. A check like this unit's ("`s4` survives") would catch it: in RARS, with the caller's `s4` = 0x77, it comes back as 5.
```

```quiz
From DDCA Exercise 6.21 (c)(v): "Instructions at 0x8054 and 0x8074 are replaced with nops." This is outcome (3). What value is in a0 at `loop`? Type a decimal number.

= 17
hint: g no longer saves or restores `s4`. What is in `s4` when f reaches 0x8038?
hint: g sets `s4` = 3 and leaves it. So f adds 3 instead of j = 5.

> g still computes 9, but it leaves `s4` = 3. f then does 9 + 5 (`t0`) + 3 (`s4`, which should have been j = 5) = 17. (Checked in RARS.)
```

```code
title: Exercise 6.33: setArray, compare, subtract
lang: riscv
hint: `setArray` is non-leaf and needs `num` and `i` after every call. Keep `i` in `s4` (as the exercise says) and `num` in `s5`, and save `ra`, `s4`, `s5` in the given slots.
hint: Loop: `li t0, 10`, `bge s4, t0, ...`, `mv a0, s5`, `mv a1, s4`, `call compare`, then store `a0` at `sp + 4*i` (`slli t1, s4, 2`, `add t1, sp, t1`, `sw a0, 0(t1)`). `compare` saves `ra`, calls `subtract`, then turns "a − b ≥ 0" into 1 or 0 (`slt a0, a0, zero` then `xori a0, a0, 1`).
hint: `subtract`: `sub a0, a0, a1`, `ret`. `compare`: push `ra`, `call subtract`, `slt a0, a0, zero`, `xori a0, a0, 1`, pop `ra`, `ret`.
From DDCA Exercise 6.33: "Consider the following C code snippet."

~~~c
void setArray(int num) {
  int i;
  int array[10];
  for (i = 0; i < 10; i = i + 1)
    array[i] = compare(num, i);
}
int compare(int a, int b) {
  if (sub(a, b) >= 0)
    return 1;
  else
    return 0;
}
int sub(int a, int b) {
  return a − b;
}
~~~

"(a) Implement the C code snippet in RISC-V assembly language. Use s4 to hold the variable i. Be sure to handle the stack pointer appropriately. The array is stored on the stack of the setArray function (see the end of Section 6.3.7). Clearly comment your code."

Two changes for the code box. Call the third function `subtract`: RARS refuses a label that is an instruction name, and `sub` is one. And use this 52-byte frame for `setArray`, so the check can find the array after your function returns: `array[i]` at `4*i(sp)` (so `array[0]` at `0(sp)`, `array[9]` at `36(sp)`), `s5` at `40(sp)`, `s4` at `44(sp)`, `ra` at `48(sp)`. `num` arrives in `a0`. The textbook's own solution uses 48 bytes, with no slot for `s5`; this frame has one more word because `num` must be kept in `s5` across the calls (the question after this box shows what goes wrong without it).

~~~starter
setArray:
  ret

compare:
  ret

subtract:
  ret
~~~
~~~check
case: num = 3: array[0], array[2], array[3] = 1
  li a0, 3
  call setArray
  lw a0, -52(sp)
  lw a1, -44(sp)
  lw a2, -40(sp)
expect a0 = 1
expect a1 = 1
expect a2 = 1
case: num = 3: array[4], array[9] = 0
  li a0, 3
  call setArray
  lw a0, -36(sp)
  lw a1, -16(sp)
expect a0 = 0
expect a1 = 0
case: num = 9: array[9] = 1
  li a0, 9
  call setArray
  lw a0, -16(sp)
expect a0 = 1
case: num = -1: array[0] = 0
  li a0, -1
  call setArray
  lw a0, -52(sp)
expect a0 = 0
case: s4 and s5 survive
  li s4, 44
  li s5, 55
  li a0, 3
  call setArray
expect s4 = 44
expect s5 = 55
case: sp is restored
  mv s11, sp
  li a0, 3
  call setArray
  sub a1, sp, s11
expect a1 = 0
~~~
~~~solution
setArray:              # a0 = num; s4 = i; s5 = num (kept across calls)
  addi sp, sp, -52     # array[10] + s5 + s4 + ra
  sw   ra, 48(sp)
  sw   s4, 44(sp)
  sw   s5, 40(sp)
  mv   s5, a0          # num must survive: compare returns in a0
  li   s4, 0           # i = 0
saloop:
  li   t0, 10
  bge  s4, t0, sadone  # i >= 10: done
  mv   a0, s5          # a = num
  mv   a1, s4          # b = i
  call compare
  slli t1, s4, 2       # 4 * i
  add  t1, sp, t1      # address of array[i]
  sw   a0, 0(t1)       # array[i] = compare(num, i)
  addi s4, s4, 1       # i++
  j    saloop
sadone:
  lw   s5, 40(sp)
  lw   s4, 44(sp)
  lw   ra, 48(sp)
  addi sp, sp, 52
  ret

compare:               # a0 = a, a1 = b
  addi sp, sp, -4
  sw   ra, 0(sp)
  call subtract        # a0 = a - b
  slt  a0, a0, zero    # 1 if a - b < 0
  xori a0, a0, 1       # 1 if a - b >= 0
  lw   ra, 0(sp)
  addi sp, sp, 4
  ret

subtract:              # a0 = a - b
  sub  a0, a0, a1
  ret
~~~
```

```quiz
The textbook's published solution to Exercise 6.33 keeps `num` in `a0` for the whole loop and never saves it. Inside the loop it does `add a1, s4, zero`, `jal compare`, then stores `a0` into `array[i]`. Running it in RARS with num = 3 gives `array[2]` = 0 and `array[3]` = 0. Why?

- [x] After the first call, `a0` holds a result, so later calls use 1 or 0 as `num`.
- [ ] `compare` has its comparison backwards, so every stored result is flipped. :: For i = 0 it correctly stores 1. The comparison is fine; its inputs go wrong after the first call.
- [ ] `s4` is not saved by `compare`, so the loop counter `i` gets corrupted. :: `compare` and `sub` never write `s4`, so `i` is fine. Look at what is in `a0` on the second pass.
- [ ] The array is stored above `sp`, in the caller's frame, so later calls overwrite it. :: The array is inside setArray's own frame, from `sp` up. Nothing overwrites it.

> `a0` is both the argument and the return value. After compare(3, 0) returns 1, the loop calls compare(1, 1) = 1, then compare(1, 2) = 0, then compare(0, 3) = 0, ... so `array[2]` and `array[3]` are wrong. The fix is to keep `num` in an `s` register (saved in the frame) and copy it into `a0` before each call. A published solution can be wrong: test it.
```

From Lecture 15 (Oct 29): the non-leaf `f1` that "uses s4-s5 and needs a0-a1 after call to f2" begins:

~~~asm
f1:
  addi sp, sp, ???
  sw   a0, ...
  sw   a1, ...
  sw   ra, ...
  sw   s4, ...
  sw   s5, ...
~~~

```quiz
How many bytes must `f1` reserve on the stack (the number after `addi sp, sp, -`)? Type a decimal number.

= 20
hint: Count the registers it saves.
hint: Each register is one 4-byte word in 32-bit RISC-V.

> Five registers × 4 bytes = 20: `addi sp, sp, -20`, with the five words at offsets 16, 12, 8, 4 and 0. It ends with `addi sp, sp, 20`.
```

From Lecture 17 (Nov 5): a compiler turned `int func(int a, int b) { if (b < 0) return (a + b); else return (a + func(a, b-1)); }` into code that starts like this:

~~~asm
func:
  addi sp, sp, -16
  sw   ra, 12(sp)
  sw   s0, 8(sp)
  mv   s0, a0        # keep a
  ...
  jal  func          # func(a, b-1)
  add  a0, a0, s0    # a + func(a, b-1)
~~~

```quiz
The compiled `func` keeps `a` in `s0` across its recursive call instead of storing `a0` in the frame. Why is `s0` safe across that call, and what does `func` pay for it?

- [ ] `s0` is safe because `jal` does not change any `s` register; nothing has to be paid for it. :: `jal` doesn't, but the callee might write `s0`. The callee here is `func` itself, which does write `s0`.
- [ ] `s0` is not really safe: it only works because the recursive call happens to use a different `a`. :: Every call uses the same `a`, and `s0` would be safe even if they didn't, because each call saves and restores it.
- [x] Every callee hands `s0` back unchanged; `func` pays by saving its caller's `s0` at 8(sp).
- [ ] `s0` is safe because the compiler keeps `sp` a multiple of 16, which protects the `s` registers. :: The 16-byte alignment pads the frame. It does nothing to protect any register.

> `s0` is preserved: each call of `func` saves the old `s0` at 8(sp) before writing it, and restores it before returning. So the inner call gives `s0` back, and the outer call still finds its `a` there after `jal`.
```

## New questions

```code
title: Find the bug: restored too late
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
In that bug, the code pops first and then loads `ra` from `0(sp)`. A student "fixes" it by loading from `-4(sp)` instead, after the pop. It passes the check. Why is it still wrong?

- [ ] It is not wrong: `-4(sp)` is exactly the address where `ra` was saved, so the value is right. :: The address is right, but after the pop that word is below `sp`, which by the rules nobody owns any more.
- [ ] It loads the caller's `ra` instead of its own, which only works by luck when the two are equal. :: `-4(sp)` after the pop is the same word as `0(sp)` before it: this function's own saved `ra`.
- [ ] `lw` cannot use a negative offset, so the assembler rewrites it as `4(sp)` behind the scenes. :: Offsets are 12-bit signed numbers, so −4 is fine and is used as is.
- [x] Below `sp` is free space, so something running in between may have overwritten it.

> Everything below `sp` may be overwritten at any moment, for example by an interrupt handler (Module 6) that pushes its own frame. Read your frame while it is still yours: load first, then pop.
```

```quiz
Based on DDCA Exercise 6.20 (checked in RARS): in the textbook `factorial`, the base case's `addi sp, sp, 8` (at 0x8518) is replaced with a nop. factorial(5) still returns 120, and `sp` still comes back right. But factorial(1), called directly, leaves `sp` 8 bytes too low. Why does the bigger call survive?

- [ ] The missing pop is made up for at the very end, because the outermost call adds 16 instead of 8. :: Every pop in the code is `addi sp, sp, 8`. Nothing adds 16.
- [x] With `sp` 8 low, the after-call lines run once more on the base frame (× 1) and pop it.
- [ ] RARS repairs `sp` automatically whenever a function returns with the stack pointer in the wrong place. :: RARS repairs nothing. factorial(1) shows that: `sp` really does come back 8 low there.
- [ ] factorial(5) never reaches the base case, because the multiplication stops the recursion at n = 2. :: Every chain of calls ends at n = 1, the base case. That is where the missing pop matters.

> The base case returns to 0x8528 without popping, so `sp` still points at its own frame. The caller's lines then load n = 1 and `ra` = 0x8528 from *that* frame, pop it, multiply by 1, and "return" to 0x8528 again, where everything carries on one frame up. One extra × 1, and every frame still gets popped. With n = 1 there is no outer frame to absorb the mistake. This is why the checks in this unit test `sp` on the base case too.
```

```quiz
A student moves a 32-bit function to the 64-bit `cpen211-ssh` server. It saves `ra` and `s0` in an 8-byte frame. They change `sw` to `sd` and `lw` to `ld`, but keep `addi sp, sp, -8` and the offsets 4 (`ra`) and 0 (`s0`). What goes wrong?

- [ ] Nothing: `sd` and `ld` work out the right offsets for 8-byte registers on their own. :: An offset is a number written in the instruction. Nothing rescales it.
- [ ] Only the top 32 bits of each register are saved, so large addresses in `ra` are cut off. :: `sd` stores all 64 bits. The trouble is where those 8 bytes land.
- [ ] The frame is fine, but `sp` is no longer a multiple of 4, so every store fails. :: `sp` moves by 8, so it stays a multiple of 4 (and of 8).
- [x] Each `sd` writes 8 bytes, so the two saves overlap and `ra` spills above the frame.

> On the server each register needs 8 bytes, so the frame must be 16 bytes with offsets 8 and 0: `addi sp, sp, -16`, `sd ra, 8(sp)`, `sd s0, 0(sp)`. With the old numbers the two 8-byte saves overlap at offsets 4 to 7, so whichever is stored second half-overwrites the other, and `ra`'s top half lands at offsets 8 to 11, in the caller's frame.
```

## Recap

- A call is `ra` = next address, PC = target. A function returns by loading the PC from `ra`, so a non-leaf function must save `ra` before its first call.
- `s0`-`s11` and `sp` come back unchanged; `t` and `a` registers may not. Keep values you need after a call in an `s` register (saved in your frame) or in the frame itself.
- Restore from the same offsets, load before you pop, and add back exactly what you subtracted. Memory below `sp` belongs to nobody.
- Test the convention, not just the answer: a function can return the right value while breaking `s4` or `sp`, and a published solution can be wrong.
