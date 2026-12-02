# Functions that call functions

By the end of this lesson you can write a **non-leaf** function, one that calls another function: save `ra` (and any `s` registers and arguments it still needs) on the stack before the call, and restore them before returning.

A function that calls nothing is a **leaf** (the end of a branch of calls). Every function you have written so far was a leaf.

## Step 1: `call` overwrites `ra`

[Calling a function and coming back](#/m5-fn-1) ended with a warning: every `jal` or `call` writes `ra`. Watch it happen in `sqp1(x) = sq(x) + 1`, called by the check:

```text
 check:    call sqp1        ra = R1 (a line in the check)
 sqp1:     call sq          ra = R2 (the line after this call, inside sqp1)
 sq:       ret              PC = R2       back in sqp1: good
 sqp1:     addi a0, a0, 1
           ret              PC = R2 again! (R1 was overwritten)
 sqp1:     addi a0, a0, 1   ... ret ... PC = R2 ... forever
```

The check's address R1 was in `ra` only until the inner call replaced it. Nothing kept a copy. The fix is the push and pop from [The stack](#/m5-fn-3), applied to `ra`. From Lecture 15 (Oct 29): "Must always preserve ra before making any function calls."

```asm
sqp1:
  addi sp, sp, -4
  sw   ra, 0(sp)       # keep R1 safe in memory
  call sq              # ra = R2 now, but R1 is on the stack
  addi a0, a0, 1
  lw   ra, 0(sp)       # ra = R1 again
  addi sp, sp, 4
  ret                  # back to the check
```

In the code boxes, forgetting this gives the message "never finished (stopped after 2 million instructions)": the `ret` keeps jumping back into the function. If the function also pops a frame (`addi sp, sp, 8`) on its way out, every lap adds to `sp` again, until `sp` runs off the top of memory and RARS stops with a runtime error ("address out of range"). Either message: check `ra` first.

```quiz
A non-leaf function forgets to save `ra`. Why does the check report "never finished" instead of a wrong answer?

- [x] The outer `ret` lands after the inner call, so the function's last lines repeat forever.
- [ ] The inner function never returns, because its own `ra` was cleared by the outer one. :: The inner function returns fine: its `ra` was set by the inner call. The trouble starts at the outer `ret`.
- [ ] RARS stops any function that runs `call`, unless `ra` has been saved on the stack first. :: The simulator does not police the convention. It just runs the jumps, and these jumps form a loop.
- [ ] The stack fills up with copies of `ra`, and the simulator stops when it runs out of memory. :: This function never pushes anything. It loops without touching the stack, until the instruction limit stops it.

> After the inner call, `ra` points into the outer function. Its `ret` lands there, runs the last lines, reaches `ret` again, and lands in the same place: a loop with no exit.
```

```code
title: Save ra
lang: riscv
hint: Press Check. "Never finished" means the final `ret` is jumping back into `sqp1`.
hint: Push `ra` before `call sq`, and pop it just before `ret`.
hint: `addi sp, sp, -4`, `sw ra, 0(sp)`, `call sq`, `addi a0, a0, 1`, `lw ra, 0(sp)`, `addi sp, sp, 4`, `ret`.
Fix `sqp1(x)` so that it returns `x² + 1` by calling `sq`. Leave `sq` as it is. `sp` must end where it started (the check uses `s11` to test that).

~~~starter
sqp1:
  call sq
  addi a0, a0, 1
  ret

sq:
  mul  a0, a0, a0
  ret
~~~
~~~check
case: sqp1(3) = 10
  li a0, 3
  call sqp1
expect a0 = 10
case: sqp1(-5) = 26
  li a0, -5
  call sqp1
expect a0 = 26
case: sp is restored
  mv s11, sp
  li a0, 2
  call sqp1
  sub a1, sp, s11
expect a1 = 0
~~~
~~~solution
sqp1:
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

## Step 2: Arguments don't survive the call either

`a0` to `a7` are not preserved ([the calling convention](#/m5-fn-2)). So if a function still needs one of its own arguments after a call, it must save that too. Lecture 15 (Oct 29) gives a function `f1` that "uses s4-s5 and needs a0-a1 after call to f2":

```asm
f1:
  addi sp, sp, -20   # room for 5 words
  sw   a0, 16(sp)    # caller-saved, but f1 needs it after the call
  sw   a1, 12(sp)    # same
  sw   ra, 8(sp)     # always, in a non-leaf function
  sw   s4, 4(sp)     # callee-saved, and f1 writes it
  sw   s5, 0(sp)     # same
  jal  f2
  ...
```

With the textbook's start `sp` = 0xBEF7FF0C, the frame looks like this (newest at the bottom):

```text
 address    contents
 BEF7FF0C   (caller's)         <- sp before f1
 BEF7FF08   a0         16(sp)
 BEF7FF04   a1         12(sp)
 BEF7FF00   ra          8(sp)
 BEF7FEFC   s4          4(sp)
 BEF7FEF8   s5          0(sp)  <- sp during f1 (0xBEF7FF0C - 20)
```

There are two different reasons in that list. `ra`, `s4` and `s5` are saved because of f1's promise to *its caller*. `a0` and `a1` are saved only because f1 itself *needs them after* `jal f2`.

```quiz
Which of f1's five saves would it skip if it no longer needed `a0` and `a1` after the call, and no longer used `s4` and `s5`?

- [ ] None: a non-leaf function must always save all of `a0`, `a1` and `ra`, plus every `s` register. :: Only `ra` is always needed. The others are saved for a reason, and here neither reason applies.
- [x] All except `ra`: the frame shrinks to one word, because f1 still calls f2.
- [ ] All five: if f1 needs nothing after the call, it has nothing at all to save. :: f1 still runs `jal f2`, which overwrites `ra`. Without saving it, f1 cannot get back to its caller.
- [ ] Only `a0` and `a1`; `s4` and `s5` must be saved whether or not f1 writes them. :: A preserved register only needs saving if the function changes it. Untouched, it is already "given back".

> `ra` is saved because there is a call. `s4`/`s5` are saved only if f1 writes them. `a0`/`a1` are saved only if f1 needs them after the call. Take those two reasons away and only `ra` is left.
```

The `sq` in the next block wipes `a1` and every `t` register. The convention allows that, so your function cannot expect `a1`, or a copy of it in a `t` register, to survive the call. So store the argument in the frame before the call, and load it back after the call into a `t` register (not `a0`, which now holds the result).

```code
title: Keep an argument across a call
lang: riscv
hint: Press Check. After `call sq`, `a1` holds something `sq` put there, not `y`.
hint: Make an 8-byte frame: `ra` at 0(sp), `a1` at 4(sp). After the call, `lw t1, 4(sp)` gets `y` back.
hint: `addi sp, sp, -8`, `sw ra, 0(sp)`, `sw a1, 4(sp)`, `call sq`, `lw t1, 4(sp)`, `add a0, a0, t1`, `lw ra, 0(sp)`, `addi sp, sp, 8`, `ret`.
Fix `sqplus(x, y)` so that it returns `x² + y` using `sq`. It saves `ra` already; it also has to keep `y`. Don't change `sq`.

~~~starter
sqplus:
  addi sp, sp, -4
  sw   ra, 0(sp)
  call sq
  add  a0, a0, a1
  lw   ra, 0(sp)
  addi sp, sp, 4
  ret

sq:              # a stand-in for any function: it wipes every t register and a1
  mul  a0, a0, a0
  li   t0, -1
  li   t1, -1
  li   t2, -1
  li   t3, -1
  li   t4, -1
  li   t5, -1
  li   t6, -1
  li   a1, -1
  ret
~~~
~~~check
case: sqplus(3, 4) = 13
  li a0, 3
  li a1, 4
  call sqplus
expect a0 = 13
case: sqplus(-2, 10) = 14
  li a0, -2
  li a1, 10
  call sqplus
expect a0 = 14
case: s0 and s1 survive
  li s0, 60
  li s1, 61
  li a0, 3
  li a1, 4
  call sqplus
expect s0 = 60
expect s1 = 61
case: sp is restored
  mv s11, sp
  li a0, 1
  li a1, 1
  call sqplus
  sub a1, sp, s11
expect a1 = 0
~~~
~~~solution
sqplus:
  addi sp, sp, -8
  sw   ra, 0(sp)
  sw   a1, 4(sp)
  call sq
  lw   t1, 4(sp)
  add  a0, a0, t1
  lw   ra, 0(sp)
  addi sp, sp, 8
  ret

sq:              # a stand-in for any function: it wipes every t register and a1
  mul  a0, a0, a0
  li   t0, -1
  li   t1, -1
  li   t2, -1
  li   t3, -1
  li   t4, -1
  li   t5, -1
  li   t6, -1
  li   a1, -1
  ret
~~~
```

## Step 3: The checklist

Lecture 15's summary, as two lists:

```text
 caller (before and after each call)        callee (start and end)
 1. save what you need after the call       1. save the s registers you will write
    (ra, maybe t / a registers)                (and ra, if you call anything)
 2. put arguments in a0-a7                  2. do the work
 3. jal callee                              3. put the result in a0 (and a1)
 4. find the result in a0                   4. restore what you saved
 5. restore what you saved                  5. jr ra
```

A non-leaf function plays both parts. A tidy way to keep values across calls is an `s` register: copy the value into `s0` once, and it survives every call (because each callee promises to keep it). The price is that you must save the caller's `s0` at the start and restore it at the end.

```quiz
A function's first lines are `call helper`, then `addi sp, sp, -4`, then `sw ra, 0(sp)`. It restores `ra` correctly at the end. What happens?

- [ ] It works, because `ra` is saved before the function uses it for its own `ret`. :: By the time of the `sw`, `ra` has already been changed by `call helper`. It saves the wrong address.
- [ ] It works, because `helper` gives `ra` back unchanged, as the convention promises. :: The convention promises the callee gets back to the right place. It does not give back the caller's old `ra` value.
- [x] It saves the address inside itself that `helper` returned to, so its final `ret` loops.
- [ ] The `sw` fails, because the stack cannot be used once a function has already called another. :: The stack can be used at any time. The problem is what is in `ra` at the moment of the `sw`.

> `ra` must be saved before the first call. Here the `call` already replaced it with an address inside this function, which is then faithfully saved, restored, and returned to, forever.
```

```code
title: Sum of two squares, kept in s registers
lang: riscv
hint: You need `b` after the first call and `sq(a)` after the second. Keep them in `s0` and `s1`. That means saving `ra`, `s0` and `s1`: a 12-byte frame.
hint: After the saves: `mv s0, a1`, `call sq`, `mv s1, a0`, `mv a0, s0`, `call sq`, `add a0, s1, a0`. Then restore all three.
hint: `addi sp, sp, -12`, `sw ra, 8(sp)`, `sw s0, 4(sp)`, `sw s1, 0(sp)`, the six lines above, `lw ra, 8(sp)`, `lw s0, 4(sp)`, `lw s1, 0(sp)`, `addi sp, sp, 12`, `ret`.
Write `sumsq(a, b)`: it returns `sq(a) + sq(b)`, calling the given `sq` twice. `sq` wipes `a1` and every `t` register, as before. The check tests the answer, that `s0` and `s1` survive, and that `sp` is restored.

~~~starter
sumsq:
  ret

sq:              # a stand-in for any function: it wipes every t register and a1
  mul  a0, a0, a0
  li   t0, -1
  li   t1, -1
  li   t2, -1
  li   t3, -1
  li   t4, -1
  li   t5, -1
  li   t6, -1
  li   a1, -1
  ret
~~~
~~~check
case: sumsq(3, 4) = 25
  li a0, 3
  li a1, 4
  call sumsq
expect a0 = 25
case: sumsq(-1, 6) = 37
  li a0, -1
  li a1, 6
  call sumsq
expect a0 = 37
case: s0 and s1 survive
  li s0, 50
  li s1, 51
  li a0, 1
  li a1, 2
  call sumsq
expect s0 = 50
expect s1 = 51
case: sp is restored
  mv s11, sp
  li a0, 1
  li a1, 2
  call sumsq
  sub a1, sp, s11
expect a1 = 0
~~~
~~~solution
sumsq:
  addi sp, sp, -12
  sw   ra, 8(sp)
  sw   s0, 4(sp)
  sw   s1, 0(sp)
  mv   s0, a1
  call sq
  mv   s1, a0
  mv   a0, s0
  call sq
  add  a0, s1, a0
  lw   ra, 8(sp)
  lw   s0, 4(sp)
  lw   s1, 0(sp)
  addi sp, sp, 12
  ret

sq:              # a stand-in for any function: it wipes every t register and a1
  mul  a0, a0, a0
  li   t0, -1
  li   t1, -1
  li   t2, -1
  li   t3, -1
  li   t4, -1
  li   t5, -1
  li   t6, -1
  li   a1, -1
  ret
~~~
```

On the 64-bit `cpen211-ssh` servers every register is 8 bytes, and the saves use `sd`/`ld` ([The stack](#/m5-fn-3)).

```quiz
On `cpen211-ssh`, Lecture 15's `f1` saves the same five registers (`a0`, `a1`, `ra`, `s4`, `s5`). How many bytes must its `addi sp, sp, ...` reserve? Type a decimal number.

= 40
hint: How wide is one register on a 64-bit machine?
hint: Five registers, 8 bytes each.

> Each register is 8 bytes there, so five of them need 5 × 8 = 40 bytes: `addi sp, sp, -40`, with offsets 32, 24, 16, 8 and 0. (A compiler would round 40 up to 48 to keep `sp` a multiple of 16.)
```

## Step 4: Two calls in a row

Lab 8 Part D asks for a main part that calls a printing subroutine twice ("eg: tri(5,10) and tri(20,10)"). In Lab 8 you would do this with `tri`. Here is a smaller version of that step with a simpler subroutine: `row(n)` prints n stars and a new line, or nothing at all for n = 0. It keeps its counter in `t0`, because `write` overwrites `a0`, where its argument arrived ([Printing in a loop](#/m5-prog-3)).

Your function `twice` calls `row(3)` and then `row(5)`. Because the check calls `twice` (it is not a `_start` that exits), `twice` is a non-leaf function and must save `ra`.

```quiz
`twice` loads `a0` with 3, calls `row`, loads `a0` with 5, calls `row`, and returns. Apart from `ra`, does it need to save anything on the stack?

- [ ] Yes, `a0`, because `row` overwrites it and `twice` uses `a0` again for the second call. :: `twice` does not need the *old* `a0` back. It loads a fresh 5 before the second call.
- [ ] Yes, `t0`, because `row` counts with it and the caller of `twice` might have used it. :: `t0` is not preserved, so `twice`'s caller cannot rely on it. Nobody needs it saved.
- [ ] Yes, every `a` register, because `row` makes an `ecall` and an `ecall` erases them all. :: `write` changes only `a0`, and `twice` needs none of them afterwards anyway.
- [x] No: nothing it needs after a call lives in a register, since 3 and 5 are loaded fresh.

> Save what you need *after* a call. `twice` needs only its return address. The arguments are constants loaded right before each call, so they need no saving.
```

```code
title: Call row twice
lang: riscv
hint: `twice` calls a function, so it must save `ra` at the start and restore it at the end.
hint: Between the save and the restore: `li a0, 3`, `call row`, `li a0, 5`, `call row`.
hint: `addi sp, sp, -4`, `sw ra, 0(sp)`, `li a0, 3`, `call row`, `li a0, 5`, `call row`, `lw ra, 0(sp)`, `addi sp, sp, 4`, `ret`.
Based on Lab 8 step 13, as a smaller version (a one-line `row` instead of `tri`): write `twice`, which prints a row of 3 stars and then a row of 5 stars by calling the given `row`. Don't change `row`.

~~~starter
twice:
  li   a0, 3
  call row
  li   a0, 5
  call row
  ret

row:
  mv   t0, a0
  beqz t0, rowdone
rowloop:
  li   a0, 1
  la   a1, star
  li   a2, 1
  li   a7, 64
  ecall
  addi t0, t0, -1
  bnez t0, rowloop
  li   a0, 1
  la   a1, nl
  li   a2, 1
  li   a7, 64
  ecall
rowdone:
  ret

.data
star: .ascii "*"
nl:   .ascii "\n"
~~~
~~~check
case: twice prints 3 then 5 stars
  call twice
expect out = ***\n*****\n
case: s0 survives
  li s0, 99
  call twice
expect s0 = 99
case: sp is restored
  mv s11, sp
  call twice
  sub a1, sp, s11
expect a1 = 0
~~~
~~~solution
twice:
  addi sp, sp, -4
  sw   ra, 0(sp)
  li   a0, 3
  call row
  li   a0, 5
  call row
  lw   ra, 0(sp)
  addi sp, sp, 4
  ret

row:
  mv   t0, a0
  beqz t0, rowdone
rowloop:
  li   a0, 1
  la   a1, star
  li   a2, 1
  li   a7, 64
  ecall
  addi t0, t0, -1
  bnez t0, rowloop
  li   a0, 1
  la   a1, nl
  li   a2, 1
  li   a7, 64
  ecall
rowdone:
  ret

.data
star: .ascii "*"
nl:   .ascii "\n"
~~~
```

## Step 5: Put it together

A non-leaf function with a loop: the counter and the running total must survive every call, so they live in `s` registers, and those (with `ra`) are saved in the frame.

```code
title: Sum of squares up to n
lang: riscv
hint: Keep `n` and the counter and the total somewhere `sq` won't touch: `s0` (counter), `s1` (total), `s2` (n). Save `ra`, `s0`, `s1`, `s2`: a 16-byte frame.
hint: Loop: `bgt s0, s2, sdone`, `mv a0, s0`, `call sq`, `add s1, s1, a0`, `addi s0, s0, 1`, `j sloop`. At `sdone:` put `s1` in `a0` and restore everything.
hint: Frame: `addi sp, sp, -16`, `sw ra, 12(sp)`, `sw s0, 8(sp)`, `sw s1, 4(sp)`, `sw s2, 0(sp)`; start with `mv s2, a0`, `li s0, 1`, `li s1, 0`; end with `mv a0, s1`, the four `lw` from the same offsets, `addi sp, sp, 16`, `ret`.
Write `sumsqs(n)`: it returns `1² + 2² + ... + n²` (0 for n = 0) by calling the given `sq` once for each number. This `sq` is the same one as before: it wipes every `t` register, which the convention allows any function to do. The check tests the answer, that `s0`, `s1` and `s2` survive, and `sp`.

~~~starter
sumsqs:
  ret

sq:              # a stand-in for any function: it wipes every t register and a1
  mul  a0, a0, a0
  li   t0, -1
  li   t1, -1
  li   t2, -1
  li   t3, -1
  li   t4, -1
  li   t5, -1
  li   t6, -1
  li   a1, -1
  ret
~~~
~~~check
case: sumsqs(4) = 30
  li a0, 4
  call sumsqs
expect a0 = 30
case: sumsqs(1) = 1
  li a0, 1
  call sumsqs
expect a0 = 1
case: sumsqs(0) = 0
  li a0, 0
  call sumsqs
expect a0 = 0
case: sumsqs(10) = 385
  li a0, 10
  call sumsqs
expect a0 = 385
case: s0, s1, s2 survive
  li s0, 7
  li s1, 8
  li s2, 9
  li a0, 3
  call sumsqs
expect s0 = 7
expect s1 = 8
expect s2 = 9
case: sp is restored
  mv s11, sp
  li a0, 3
  call sumsqs
  sub a1, sp, s11
expect a1 = 0
~~~
~~~solution
sumsqs:
  addi sp, sp, -16
  sw   ra, 12(sp)
  sw   s0, 8(sp)
  sw   s1, 4(sp)
  sw   s2, 0(sp)
  mv   s2, a0
  li   s0, 1
  li   s1, 0
sloop:
  bgt  s0, s2, sdone
  mv   a0, s0
  call sq
  add  s1, s1, a0
  addi s0, s0, 1
  j    sloop
sdone:
  mv   a0, s1
  lw   ra, 12(sp)
  lw   s0, 8(sp)
  lw   s1, 4(sp)
  lw   s2, 0(sp)
  addi sp, sp, 16
  ret

sq:              # a stand-in for any function: it wipes every t register and a1
  mul  a0, a0, a0
  li   t0, -1
  li   t1, -1
  li   t2, -1
  li   t3, -1
  li   t4, -1
  li   t5, -1
  li   t6, -1
  li   a1, -1
  ret
~~~
```

## Recap

- A non-leaf function calls another function. Its `call` overwrites `ra`, so it must push `ra` before the first call and pop it before `ret`. Forgetting gives "never finished".
- Save an `a` or `t` register only if you need its value after a call. Save an `s` register only if you write it.
- To keep a value across calls, store it in the frame and load it back, or keep it in an `s` register (which you then save and restore).
- Save `ra` *before* the first call; restore everything from the same offsets; add back exactly what you subtracted.
- On the 64-bit servers each slot is 8 bytes (`sd`/`ld`).
