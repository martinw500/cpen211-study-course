# The stack

```video
To-UZOUoeWA | DDCA Ch6 - Part 12: The Stack · Sarah Harris · 11 min
```

By the end of this lesson you can make room on the stack with `addi sp, sp, -4·k`, save registers there with `sw` and get them back with `lw`, put `sp` back exactly where it was, and draw the stack before, during and after a call.

## Step 1: The stack is memory, and `sp` holds an address

[The last lesson](#/m5-fn-2) left a gap: a function that wants to use `s3` must give back the old value. Where does it keep the old value meanwhile? Not in another register, since all of them belong to somebody. It goes in **memory**.

The **stack** is a region of ordinary memory, the same bytes `lw` and `sw` reach ([Memory is a numbered list of bytes](#/m5-mem-1)). Register `x2`, named **`sp`** (the **stack pointer**), holds an address: the address of the last word put on the stack. Nothing more. There is no stack hardware; `sp` is just a register that everyone agrees to use this way.

The stack **grows down**. To make room for two words, subtract 8 from `sp`; the two new words are the 8 bytes from the new `sp` up. From Lecture 15 (Oct 29), with the textbook's addresses (higher addresses at the top, the newest word at the bottom):

```text
 before: sp = 0xBEFFFAE8           after addi sp, sp, -8 and two sw: sp = 0xBEFFFAE0

 address    contents                address    contents
 BEFFFAE8   AB000001   <- sp        BEFFFAE8   AB000001
 BEFFFAE4                           BEFFFAE4   12345678   (new word, 4(sp))
 BEFFFAE0                           BEFFFAE0   FFEEDDCC   (new word, 0(sp))  <- sp
```

Like a stack of dishes, the last word put on is the first one taken off. The two moves have names:

```asm
  addi sp, sp, -4      # push: make room for one word...
  sw   t0, 0(sp)       # ...and store into it

  lw   t0, 0(sp)       # pop: read the word back...
  addi sp, sp, 4       # ...and give the room back
```

Everything at `sp` and above belongs to the callers. Everything below `sp` is free and may be overwritten at any moment.

```quiz
`sp` = 0xBEFFFAE8, and the function runs `addi sp, sp, -8`. Which bytes may it now use for its own words?

- [ ] 0xBEFFFAE8 to 0xBEFFFAEF, the 8 bytes starting at the old `sp`. :: The word at 0xBEFFFAE8 was already on the stack and belongs to a caller. The new room is below it.
- [x] 0xBEFFFAE0 to 0xBEFFFAE7: the two words at 0(sp) and 4(sp), below the old `sp`.
- [ ] 0xBEFFFAF0 to 0xBEFFFAF7, because subtracting moves the top of the stack up. :: The stack grows toward lower addresses. Subtracting 8 from `sp` makes room at lower addresses.
- [ ] 0xBEFFFAE0 to 0xBEFFFAE8, because the room includes the byte the old `sp` pointed at. :: The old `sp`'s word is a caller's. The new room is exactly 8 bytes, E0 to E7.

> The new `sp` is 0xBEFFFAE0. The function owns the 8 bytes from there up to (not including) the old `sp`: the words at 0(sp) = 0xBEFFFAE0 and 4(sp) = 0xBEFFFAE4.
```

In RARS `sp` starts at 0x7FFFEFFC, so after `addi sp, sp, -12` it is 0x7FFFEFFC - 0xC = 0x7FFFEFF0, and the function owns 0(sp), 4(sp) and 8(sp).

Push and pop are last in, first out. That alone can swap two values: push `a0`, push `a1`, then pop into `a0` first. In the next block the check also tests that `sp` is back where it started. It copies `sp` into `s11` before the call and subtracts after it, so don't use `s11`.

```code
title: Swap through the stack
lang: riscv
hint: Push `a0`, then push `a1`. The last one pushed is at 0(sp).
hint: Pop 0(sp) into `a0` first (that is the old `a1`), then pop the next word into `a1`.
hint: `addi sp, sp, -4`, `sw a0, 0(sp)`, `addi sp, sp, -4`, `sw a1, 0(sp)`, `lw a0, 0(sp)`, `addi sp, sp, 4`, `lw a1, 0(sp)`, `addi sp, sp, 4`, `ret`.
Write `swap(a, b)`: it returns `b` in `a0` and `a` in `a1`, using only pushes and pops (no `t` registers). `sp` must end where it started.

~~~starter
swap:
  addi sp, sp, -4
  sw   a0, 0(sp)
  addi sp, sp, -4
  sw   a1, 0(sp)
  ret
~~~
~~~check
case: swap(3, 8)
  li a0, 3
  li a1, 8
  call swap
expect a0 = 8
expect a1 = 3
case: swap(-1, 5)
  li a0, -1
  li a1, 5
  call swap
expect a0 = 5
expect a1 = -1
case: sp is restored
  mv s11, sp
  li a0, 1
  li a1, 2
  call swap
  sub a1, sp, s11
expect a1 = 0
~~~
~~~solution
swap:
  addi sp, sp, -4
  sw   a0, 0(sp)
  addi sp, sp, -4
  sw   a1, 0(sp)
  lw   a0, 0(sp)
  addi sp, sp, 4
  lw   a1, 0(sp)
  addi sp, sp, 4
  ret
~~~
```

Three pushes and three pops reverse three values the same way: the last one pushed comes off first. Here the three pushes are done with one `addi` and three offsets, which is the same thing as three separate pushes.

```code
title: Reverse three
lang: riscv
hint: After the pushes, `a0` is at 8(sp), `a1` at 4(sp) and `a2` at 0(sp). The newest word, 0(sp), is the old `a2`.
hint: Load 0(sp) into `a0`, 4(sp) into `a1`, 8(sp) into `a2`, then give the 12 bytes back.
hint: `lw a0, 0(sp)`, `lw a1, 4(sp)`, `lw a2, 8(sp)`, `addi sp, sp, 12`, `ret`.
`rev3(a, b, c)` must return `c` in `a0`, `b` in `a1` and `a` in `a2`. The pushes are written. Write the pops, and leave `sp` where it started.

~~~starter
rev3:
  addi sp, sp, -12
  sw   a0, 8(sp)
  sw   a1, 4(sp)
  sw   a2, 0(sp)
  ret
~~~
~~~check
case: rev3(1, 2, 3)
  li a0, 1
  li a1, 2
  li a2, 3
  call rev3
expect a0 = 3
expect a1 = 2
expect a2 = 1
case: rev3(-7, 0, 40)
  li a0, -7
  li a1, 0
  li a2, 40
  call rev3
expect a0 = 40
expect a1 = 0
expect a2 = -7
case: sp is restored
  mv s11, sp
  li a0, 1
  li a1, 2
  li a2, 3
  call rev3
  sub a1, sp, s11
expect a1 = 0
~~~
~~~solution
rev3:
  addi sp, sp, -12
  sw   a0, 8(sp)
  sw   a1, 4(sp)
  sw   a2, 0(sp)
  lw   a0, 0(sp)
  lw   a1, 4(sp)
  lw   a2, 8(sp)
  addi sp, sp, 12
  ret
~~~
```

## Step 2: Save, use, restore

Now the fix for `diffofsums` that wants to use `s3`. From Lecture 15 (Oct 29): push `s3` at the start, use it, pop it at the end.

```asm
diffofsums:
  addi sp, sp, -4      # make room for one word
  sw   s3, 0(sp)       # save the caller's s3
  add  t0, a0, a1
  add  t1, a2, a3
  sub  s3, t0, t1      # now s3 may be used freely
  add  a0, s3, zero
  lw   s3, 0(sp)       # put the caller's s3 back
  addi sp, sp, 4       # give the room back
  jr   ra
```

Trace with the caller's `s3` = 77 and `sp` = 0x7FFFEFFC:

```text
 after addi sp, -4:  sp = 0x7FFFEFF8
 after sw s3:        word at 0x7FFFEFF8 = 77
 after sub s3:       s3 = -4    (the 77 is safe in memory)
 after lw s3:        s3 = 77
 after addi sp, 4:   sp = 0x7FFFEFFC   (back where it started)
```

Only `s3` is saved. `t0` and `t1` are not preserved, so the callee may change them without saving.

```quiz
A function saves `s3` exactly as above but ends with `lw s3, 0(sp)` and then `jr ra`, leaving out `addi sp, sp, 4`. Its result and `s3` are both right. What is wrong?

- [x] `sp` comes back 4 lower than it was, so the caller's own `0(sp)` now points at the wrong word.
- [ ] Nothing, because the extra word is below the caller's stack and nobody will look at it again. :: The word itself is harmless. The problem is that `sp` is preserved: the caller finds its stack pointer moved.
- [ ] `s3` is wrong after all, because `lw` cannot read a word until `sp` has been moved back. :: `lw s3, 0(sp)` reads the right word: `sp` still points at it. Only `sp` itself is left wrong.
- [ ] The `jr ra` fails, because `ra` was stored on the stack and is now at the wrong offset. :: This function never stored `ra`; it is still in its register. Only `sp` is off.

> `sp` is in the preserved list. A caller that saved something at `0(sp)` before the call would now read the wrong word, and each call would leak 4 more bytes.
```

```code
title: Use s3, but give it back
lang: riscv
hint: The function body is fine. It needs a push of `s3` at the start and a pop at the end.
hint: Start with `addi sp, sp, -4` and `sw s3, 0(sp)`. Before `ret`, `lw s3, 0(sp)` and `addi sp, sp, 4`.
hint: The full shape is the `diffofsums` example above, with this body in the middle.
`dist(a, b)` returns `|a - b|` and uses `s3` for the difference. Keep using `s3`, but save it on the stack first and restore it before returning. `sp` must end where it started.

~~~starter
dist:
  sub  s3, a0, a1
  bge  s3, zero, pos
  sub  s3, zero, s3
pos:
  mv   a0, s3
  ret
~~~
~~~check
case: dist(10, 3) = 7
  li a0, 10
  li a1, 3
  call dist
expect a0 = 7
case: dist(3, 10) = 7
  li a0, 3
  li a1, 10
  call dist
expect a0 = 7
case: s3 = 77 survives
  li s3, 77
  li a0, 1
  li a1, 9
  call dist
expect s3 = 77
case: sp is restored
  mv s11, sp
  li a0, 1
  li a1, 9
  call dist
  sub a1, sp, s11
expect a1 = 0
~~~
~~~solution
dist:
  addi sp, sp, -4
  sw   s3, 0(sp)
  sub  s3, a0, a1
  bge  s3, zero, pos
  sub  s3, zero, s3
pos:
  mv   a0, s3
  lw   s3, 0(sp)
  addi sp, sp, 4
  ret
~~~
```

## Step 3: Several registers: one frame, fixed offsets

To save several registers, make all the room at once and give each register its own offset. Lecture 15 (Oct 29) saves three (more than needed, to show the shape):

```asm
  addi sp, sp, -12     # room for three words
  sw   s3, 8(sp)
  sw   t0, 4(sp)
  sw   t1, 0(sp)
  ...
  lw   s3, 8(sp)       # each register comes back from its own offset
  lw   t0, 4(sp)
  lw   t1, 0(sp)
  addi sp, sp, 12      # the same 12 as at the start
```

```text
 address        contents
 old sp     ->  (caller's)
 old sp - 4     s3        8(sp)
 old sp - 8     t0        4(sp)
 old sp - 12    t1        0(sp)   <- sp during the function
```

The room a function makes is its **stack frame**. Two rules keep it safe: the number added at the end equals the number subtracted at the start, and each register is loaded from the same offset it was stored at. (The order of the `lw` lines does not matter, because each one names its offset.)

```quiz
A function saves `s0` at `4(sp)` and `s1` at `0(sp)`, but when restoring it loads `s0` from `0(sp)` and `s1` from `4(sp)`. The caller had `s0` = 5 and `s1` = 9. What does it find afterward?

- [ ] `s0` = 5 and `s1` = 9, because the stack hands back words in the order they were pushed. :: `lw` reads exactly the address you give it. It has no memory of which register stored the word.
- [ ] An error, because a word stored by `s0` cannot be loaded into `s1`. :: A word in memory is just 32 bits. Any register can load it.
- [x] `s0` = 9 and `s1` = 5: each `lw` reads the other register's word, so they swap.
- [ ] `s0` = 0 and `s1` = 0, because the frame was overwritten by the function's work. :: Nothing overwrote the frame. The values are there, just loaded into the wrong registers.

> `0(sp)` holds 9 (stored from `s1`) and `4(sp)` holds 5 (stored from `s0`). Loading them crosswise swaps the caller's registers: both are "preserved" registers with the wrong values.
```

```code
title: Fix the frame
lang: riscv
hint: Press Check and read which checks fail: the registers and `sp` both have a problem.
hint: The restores must use the same offsets as the saves, and the frame is 8 bytes, not 4.
hint: Restore with `lw s0, 4(sp)`, `lw s1, 0(sp)`, then `addi sp, sp, 8`.
`mix(a, b)` returns `(a + b) * (a - b)` and uses `s0` and `s1`. Its saves are right, but its restores are not. Fix the end of the function.

~~~starter
mix:
  addi sp, sp, -8
  sw   s0, 4(sp)
  sw   s1, 0(sp)
  add  s0, a0, a1
  sub  s1, a0, a1
  mul  a0, s0, s1
  lw   s0, 0(sp)
  lw   s1, 4(sp)
  addi sp, sp, 4
  ret
~~~
~~~check
case: mix(5, 3) = 16
  li a0, 5
  li a1, 3
  call mix
expect a0 = 16
case: mix(2, 7) = -45
  li a0, 2
  li a1, 7
  call mix
expect a0 = -45
case: s0 = 5 and s1 = 9 survive
  li s0, 5
  li s1, 9
  li a0, 1
  li a1, 1
  call mix
expect s0 = 5
expect s1 = 9
case: sp is restored
  mv s11, sp
  li a0, 1
  li a1, 1
  call mix
  sub a1, sp, s11
expect a1 = 0
~~~
~~~solution
mix:
  addi sp, sp, -8
  sw   s0, 4(sp)
  sw   s1, 0(sp)
  add  s0, a0, a1
  sub  s1, a0, a1
  mul  a0, s0, s1
  lw   s0, 4(sp)
  lw   s1, 0(sp)
  addi sp, sp, 8
  ret
~~~
```

## Step 4: Who sets `sp` up, and how big is a slot?

Somebody must put a sensible address in `sp` before the first push. Lecture 15 (Oct 29) warns that it "depends on the machine". On the course servers you don't do it yourself. Lab 8 says: "you can rely upon the value of the stack pointer (sp) being set up for you automatically by the compilation system." RARS does the same, starting `sp` at 0x7FFFEFFC.

The code boxes here run 32-bit RISC-V, so a register fills one 4-byte word. The `cpen211-ssh` servers run 64-bit RISC-V: every register is 8 bytes wide. There, saving a register takes `sd` ("store doubleword", 8 bytes) and getting it back takes `ld`. The ideas are the same; only the sizes change.

```quiz
On `cpen211-ssh` (64-bit), saving one register becomes `addi sp, sp, -8` and `sd s3, 0(sp)`. Why 8 and not 4?

- [ ] The stack on the server grows by two words at a time, so that it can never run out. :: The stack grows by however much you subtract. The 8 comes from the size of what is being saved.
- [ ] `sd` stores two registers at once, `s3` and the register after it. :: `sd` stores one register. That one register is simply 8 bytes wide on a 64-bit machine.
- [x] Registers there are 64 bits, so saving one whole register takes 8 bytes.
- [ ] The server's memory addresses go up in steps of 8, so a 4-byte slot cannot be addressed. :: Memory is still byte-addressed there. A 4-byte slot is fine for a 4-byte value; a 64-bit register just needs 8.

> The slot must hold the whole register. 64 bits is 8 bytes, so each saved register takes 8 bytes and `sd`/`ld` move all 64 bits. Storing only 4 bytes with `sw` would lose the top half.
```

From Lecture 17 (Nov 5): code produced by a compiler begins `func: addi sp, sp, -16` and then saves only `ra` at `12(sp)` and `s0` at `8(sp)`. The slide's note: "Maintain 4-word alignment of sp ... even though only space for 2 words needed."

```quiz
That compiled function reserves 16 bytes but stores only 8. Is that a bug?

- [ ] Yes: the extra 8 bytes are taken from the caller's frame, so the caller's saved values are lost. :: The extra room is below the old `sp`, so it is new space, not the caller's. It is simply left unused.
- [ ] Yes: `sp` will not come back to where it started, because only 8 bytes are restored. :: The function ends with `addi sp, sp, 16`, matching the start. What it stores does not change how far `sp` moves.
- [ ] No: the compiler is reserving room for the two argument registers in case it needs them later. :: The compiler knows exactly what this function stores. The extra 8 bytes are padding, not a plan for later.
- [x] No: the compiler keeps `sp` a multiple of 16 on purpose, and the unused 8 bytes are padding.

> The frame is padded so that `sp` always stays a multiple of 16 (4 words), as the slide says. Subtract 16, add 16: the stack is put back exactly. Hand-written code in this course may use frames of any multiple of 4.
```

## Step 5: Put it together

A function that keeps three values in `s` registers must save all three and restore all three, in one frame.

```code
title: Sum of three squares, kept in s registers
lang: riscv
hint: Make one frame of 12 bytes and give `s0`, `s1`, `s2` one offset each.
hint: Save all three first. Compute `s0 = a*a`, `s1 = b*b`, `s2 = c*c`, add them into `a0`. Restore each from its own offset, then add 12 to `sp`.
hint: `addi sp, sp, -12`, `sw s0, 8(sp)`, `sw s1, 4(sp)`, `sw s2, 0(sp)`, the three `mul` lines and two `add` lines, `lw s0, 8(sp)`, `lw s1, 4(sp)`, `lw s2, 0(sp)`, `addi sp, sp, 12`, `ret`.
Write `sum3sq(a, b, c)`: it returns `a² + b² + c²`. Keep the three squares in `s0`, `s1` and `s2` (that is the point of the exercise), so the function must save and restore all three. `sp` must end where it started.

~~~starter
sum3sq:
  mul  s0, a0, a0
  mul  s1, a1, a1
  mul  s2, a2, a2
  add  a0, s0, s1
  add  a0, a0, s2
  ret
~~~
~~~check
case: sum3sq(1, 2, 3) = 14
  li a0, 1
  li a1, 2
  li a2, 3
  call sum3sq
expect a0 = 14
case: sum3sq(-4, 0, 5) = 41
  li a0, -4
  li a1, 0
  li a2, 5
  call sum3sq
expect a0 = 41
case: s0, s1, s2 survive
  li s0, 70
  li s1, 71
  li s2, 72
  li a0, 1
  li a1, 2
  li a2, 3
  call sum3sq
expect s0 = 70
expect s1 = 71
expect s2 = 72
case: sp is restored
  mv s11, sp
  li a0, 1
  li a1, 2
  li a2, 3
  call sum3sq
  sub a1, sp, s11
expect a1 = 0
~~~
~~~solution
sum3sq:
  addi sp, sp, -12
  sw   s0, 8(sp)
  sw   s1, 4(sp)
  sw   s2, 0(sp)
  mul  s0, a0, a0
  mul  s1, a1, a1
  mul  s2, a2, a2
  add  a0, s0, s1
  add  a0, a0, s2
  lw   s0, 8(sp)
  lw   s1, 4(sp)
  lw   s2, 0(sp)
  addi sp, sp, 12
  ret
~~~
```

## Recap

- The stack is ordinary memory. `sp` holds the address of the last word on it, and the stack grows toward lower addresses.
- Push: `addi sp, sp, -4` then `sw`. Pop: `lw` then `addi sp, sp, 4`. Last in, first out.
- A function's frame: subtract 4 × (number of words) at the start, save each register at its own offset, load each back from the same offset, add the same number at the end.
- Everything at `sp` and above belongs to callers. `sp` must come back exactly where it was.
- `sp` is set up for you by the system. On the 64-bit servers each saved register takes 8 bytes (`sd`/`ld`).
