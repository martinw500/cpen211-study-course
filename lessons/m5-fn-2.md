# Who may change which register: the calling convention

```video
7D3JSHtkcvk | RISC-V Caller and Callee Functions - Caller Saved & Callee Saved Registers · Therefore Math and Computer Science · 8 min
```

By the end of this lesson you can say which registers a function may change freely (`t0`-`t6`, `a0`-`a7`) and which it must give back unchanged (`s0`-`s11`, `sp`), and write functions and callers that keep that promise.

## Step 1: One register file, shared by everyone

There is only one register file in the CPU. When the caller jumps into a function, the function uses the very same 32 registers, the same rows of flip-flops ([Register files](#/m4-mem-3)). Nothing is copied or set aside. So if the function writes `s3`, the caller's `s3` is gone, because it is the same flip-flops.

Lecture 15 (Oct 29) shows the problem with this version of `diffofsums`:

```asm
diffofsums:
  add  t0, a0, a1      # t0 = f + g
  add  t1, a2, a3      # t1 = h + i
  sub  s3, t0, t1      # result = (f + g) - (h + i)
  add  a0, s3, zero    # put return value in a0
  jr   ra
```

Its answer is right. But say the caller was keeping a running total of 77 in `s3`:

```text
 caller:  s3 = 77, a0..a3 = 2, 3, 4, 5
          jal diffofsums
 inside:  t0 = 5, t1 = 9, s3 = -4, a0 = -4
 back in caller:  a0 = -4 (good)   s3 = -4 (the 77 is lost)
```

The instructor's word for this was "pollutes": the function left a mess in a register the caller was using. A check can catch it. The driver sets `s3` to 77 before the call and expects 77 after it.

```quiz
The caller had `s3` = 77 and called the `diffofsums` above with 2, 3, 4, 5. Why does it find `s3` = -4 afterward?

- [x] Caller and callee use the same flip-flops, so the callee's write to `s3` replaced the 77.
- [ ] The function got a private copy of the registers, and its copy was written back when it returned. :: There are no copies. One register file serves the caller and the callee, so nothing is written back: it was overwritten in place.
- [ ] `jr ra` copies `a0` into every `s` register so that the caller can find the result anywhere. :: `jr ra` only loads the PC. `s3` changed because of the `sub s3, ...` line.
- [ ] RARS clears all registers that a function touched, as a safety measure, when it returns. :: The simulator does not clear anything. The -4 is the value the function wrote, left behind.

> A function call is only a jump. The callee runs on the same register file, so every register it writes is changed for the caller too. That is why programmers need rules about who may write what.
```

The fix that needs no new instruction: don't touch `s3` at all. The result can be built in a `t` register, or straight in `a0` (Lecture 15's "optimized `diffofsums`").

```code
title: Stop polluting s3
lang: riscv
hint: Press Check: the result is right, but look at the `s3` case.
hint: Do the subtraction straight into `a0` instead of into `s3`.
hint: Replace the last two body lines with `sub a0, t0, t1`.
Fix Lecture 15's `diffofsums` so it still returns `(a0 + a1) - (a2 + a3)` but leaves `s3` alone.

~~~starter
diffofsums:
  add  t0, a0, a1
  add  t1, a2, a3
  sub  s3, t0, t1
  add  a0, s3, zero
  jr   ra
~~~
~~~check
case: diffofsums(2, 3, 4, 5) = -4
  li a0, 2
  li a1, 3
  li a2, 4
  li a3, 5
  call diffofsums
expect a0 = -4
case: s3 = 77 survives the call
  li s3, 77
  li a0, 2
  li a1, 3
  li a2, 4
  li a3, 5
  call diffofsums
expect s3 = 77
case: diffofsums(10, 20, 1, 2) = 27
  li a0, 10
  li a1, 20
  li a2, 1
  li a3, 2
  call diffofsums
expect a0 = 27
~~~
~~~solution
diffofsums:
  add  t0, a0, a1
  add  t1, a2, a3
  sub  a0, t0, t1
  jr   ra
~~~
```

## Step 2: The rule: preserved and not preserved

RISC-V programmers agree on a split. It is a **convention**, a promise, not a hardware rule (the hardware treats every register except `x0` the same). From Lecture 15 (Oct 29):

```text
 preserved (callee-saved)          not preserved (caller-saved)
 s0 - s11                          t0 - t6
 sp                                a0 - a7
 ra
```

- **Preserved** means: when the function returns, these hold what they held when it was called. The callee may use them only if it puts the old values back (the [next lesson](#/m5-fn-3) shows how). For `ra` it means the function must get back to the right place; [Functions that call functions](#/m5-fn-4) makes that concrete. `sp` is also next lesson.
- **Not preserved** means: the function may change these freely. `a0` comes back holding the result, and the arguments in `a1` to `a7` may be gone too.

Why split instead of one rule for all? If every register were preserved, every tiny function would have to save and restore everything it touched. If none were, every caller would have to save everything it cared about before every call. The split lets small functions work in `t` and `a` registers for free, while callers keep long-lived values in `s` registers.

```quiz
Which statement about a register after a function call returns is guaranteed by the convention?

- [ ] `t0` holds what it held before, because `t` registers are temporary and so they are never used by functions. :: It is the other way round. "Temporary" means any function may use them as scratch, so their old values are not promised.
- [ ] `a1` still holds the second argument, because a function can only return a result in `a0`. :: Results may use `a1` too, and all `a` registers are not preserved. The callee may have used `a1` as scratch.
- [x] `s5` holds what it held before, because a function that writes `s5` must put the old value back.
- [ ] Nothing at all is guaranteed, because the callee and the caller share one register file. :: Sharing is why the rule is needed. The convention guarantees `s0`-`s11`, `sp` and returning to the right place.

> `s0`-`s11` are preserved: the callee must hand them back unchanged. `t` and `a` registers are scratch for the callee, so the caller cannot count on them.
```

The next function is right but uses `s0` and `s1` as scratch. Under the convention that is a bug, even though the answer is correct.

```code
title: Scratch work belongs in t registers
lang: riscv
hint: The check sets `s0` and `s1` before calling and expects them back.
hint: Use `t0` and `t1` for the two partial results instead.
hint: `add t0, a0, a1`, `add t1, t0, a2`, `li t0, 3`, `div a0, t1, t0`, `ret`.
`avg3(a, b, c)` returns the average `(a + b + c) / 3` (rounded toward zero). Keep what it computes, but make it leave every `s` register alone.

~~~starter
avg3:
  add  s0, a0, a1
  add  s1, s0, a2
  li   s0, 3
  div  a0, s1, s0
  ret
~~~
~~~check
case: avg3(3, 6, 9) = 6
  li a0, 3
  li a1, 6
  li a2, 9
  call avg3
expect a0 = 6
case: avg3(10, 0, 1) = 3
  li a0, 10
  li a1, 0
  li a2, 1
  call avg3
expect a0 = 3
case: s0 = 11 and s1 = 22 survive
  li s0, 11
  li s1, 22
  li a0, 1
  li a1, 2
  li a2, 3
  call avg3
expect s0 = 11
expect s1 = 22
~~~
~~~solution
avg3:
  add  t0, a0, a1
  add  t1, t0, a2
  li   t0, 3
  div  a0, t1, t0
  ret
~~~
```

## Step 3: The caller's side

The other half of the deal is on the caller. From Lecture 15 (Oct 29), about `t` registers: "The caller knows I'm allowed to modify that. If they were important to the caller, the caller would have saved them ahead of time." So a caller that needs a value *after* a call keeps it in an `s` register, because only those are promised to come back.

This is different from the Linux `write` call in [Printing in a loop](#/m5-prog-3). Linux promises to change only `a0`, so a `t` counter survived an `ecall`. A function you call promises nothing about `t` registers, and many functions use `t0` first.

A `_start` that never returns may use `s` registers freely: nobody called it, so there is no one to give them back to.

```quiz
A caller keeps its loop counter in `t0` and calls `sq` each time round the loop. `sq` is `mul t0, a0, a0`, `mv a0, t0`, `ret`. What happens to the counter?

- [ ] Nothing, because a function cannot change a register it was not given as an argument. :: Any instruction can write any register. Arguments are a convention about where inputs arrive, not a lock on the others.
- [ ] `t0` is saved and restored by `jal` and `ret`, so the counter is still right afterward. :: `jal` writes only `ra` and the PC, and `ret` only loads the PC. Nothing saves `t0`.
- [ ] The program stops with an error, because `sq` wrote a register that the caller was using. :: The hardware has no idea who is "using" a register. The write just happens, and the loop goes on with a wrong value.
- [x] After each call `t0` holds the square, so the counter is wrong and the loop misbehaves.

> `t0` is not preserved, and `sq` writes it. After each call the counter holds a square. The caller should keep its counter in an `s` register.
```

```code
title: A loop that survives its calls
lang: riscv
mode: program
hint: Press Check. `sq` writes `t0`, and `t0` is also the loop counter.
hint: Keep the counter and the total in `s` registers, which `sq` will not touch. The total must end up in `s1`.
hint: `li s0, 1`, `li s1, 0`, `loop:`, `li t1, 4`, `bgt s0, t1, done`, `mv a0, s0`, `jal sq`, `add s1, s1, a0`, `addi s0, s0, 1`, `j loop`, `done:`, then the exit lines.
The main part should leave 1² + 2² + 3² + 4² = 30 in `s1`, then exit with code 0, using the given `sq`. It keeps its counter in `t0`, which breaks. Fix the main part only; `sq` follows the convention (it changes only `a` and `t` registers) and stays as it is.

~~~starter
.global _start
.text
_start:
  li   t0, 1
  li   s1, 0
loop:
  li   t1, 4
  bgt  t0, t1, done
  mv   a0, t0
  jal  sq
  add  s1, s1, a0
  addi t0, t0, 1
  j    loop
done:
  li   a0, 0
  li   a7, 93
  ecall

sq:
  mul  a0, a0, a0
  mv   t0, a0       # a function may leave anything in t registers:
  mv   t1, a0       # this one leaves the square in all of them
  mv   t2, a0
  mv   t3, a0
  mv   t4, a0
  mv   t5, a0
  mv   t6, a0
  ret
~~~
~~~check
expect s1 = 30
expect a7 = 93
expect a0 = 0
~~~
~~~solution
.global _start
.text
_start:
  li   s0, 1
  li   s1, 0
loop:
  li   t1, 4
  bgt  s0, t1, done
  mv   a0, s0
  jal  sq
  add  s1, s1, a0
  addi s0, s0, 1
  j    loop
done:
  li   a0, 0
  li   a7, 93
  ecall

sq:
  mul  a0, a0, a0
  mv   t0, a0       # a function may leave anything in t registers:
  mv   t1, a0       # this one leaves the square in all of them
  mv   t2, a0
  mv   t3, a0
  mv   t4, a0
  mv   t5, a0
  mv   t6, a0
  ret
~~~
```

## Step 4: Put it together

Write a function that any caller can use without worrying: it reads its arguments from `a` registers, works in `t` and `a` registers, and leaves every `s` register exactly as it found it.

```code
title: Clamp, and touch no s register
lang: riscv
hint: Two tests: below `lo` gives `lo`, above `hi` gives `hi`, otherwise `x` is already the answer in `a0`.
hint: `blt a0, a1, low` and `bgt a0, a2, high`. At `low:` copy `a1` into `a0`; at `high:` copy `a2`.
hint: `blt a0, a1, low`, `bgt a0, a2, high`, `ret`, `low:`, `mv a0, a1`, `ret`, `high:`, `mv a0, a2`, `ret`.
Write `clamp(x, lo, hi)` (with `lo` ≤ `hi`): it returns `lo` if `x < lo`, `hi` if `x > hi`, and `x` otherwise. The check also sets `s0` to `s3` and expects them back.

~~~starter
clamp:
  ret
~~~
~~~check
case: clamp(5, 0, 10) = 5
  li a0, 5
  li a1, 0
  li a2, 10
  call clamp
expect a0 = 5
case: clamp(-3, 0, 10) = 0
  li a0, -3
  li a1, 0
  li a2, 10
  call clamp
expect a0 = 0
case: clamp(42, 0, 10) = 10
  li a0, 42
  li a1, 0
  li a2, 10
  call clamp
expect a0 = 10
case: clamp(-20, -10, -5) = -10
  li a0, -20
  li a1, -10
  li a2, -5
  call clamp
expect a0 = -10
case: s0 to s3 survive
  li s0, 100
  li s1, 101
  li s2, 102
  li s3, 103
  li a0, 50
  li a1, 0
  li a2, 10
  call clamp
expect s0 = 100
expect s1 = 101
expect s2 = 102
expect s3 = 103
~~~
~~~solution
clamp:
  blt  a0, a1, low
  bgt  a0, a2, high
  ret
low:
  mv   a0, a1
  ret
high:
  mv   a0, a2
  ret
~~~
```

## Recap

- Caller and callee share one register file, so a register the callee writes is changed for the caller.
- Preserved (callee-saved): `s0`-`s11`, `sp`, and getting back to the right place through `ra`. The callee must hand these back unchanged.
- Not preserved (caller-saved): `t0`-`t6` and `a0`-`a7`. The callee may change them freely.
- A caller that needs a value after a call keeps it in an `s` register. A function that only needs scratch space uses `t` and `a` registers.
- Linux's `write` changes only `a0`, but a function call promises nothing about `t` registers.
