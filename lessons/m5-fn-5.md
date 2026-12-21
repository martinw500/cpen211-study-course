# Recursion

```video
fABbEKsTQPA | DDCA Ch6 - Part 13: Recursive Functions · Sarah Harris · 8 min
```

By the end of this lesson you can write a recursive function in assembly with the lecture's two-pass method, and draw its stack frames with real addresses.

## Step 1: A function that calls itself

A **recursive** function calls itself, on a smaller version of the same problem. Lecture 17 (Nov 5) uses factorial: n! = n × (n−1) × ... × 1, so 6! = 720. The key fact is that n! = n × (n−1)!. The slide writes it in C; read it as "if n is 1 or less, the answer is 1; otherwise it is n times factorial of n−1":

```c
int factorial(int n) {
  if (n <= 1)
    return 1;
  else
    return (n * factorial(n - 1));
}
```

The `n <= 1` case is the **base case**: the one answer known without another call. Every other call waits for a smaller one. By hand, for n = 3:

```text
 factorial(3) waits for factorial(2)
   factorial(2) waits for factorial(1)
     factorial(1) returns 1                (base case)
   factorial(2) returns 2 * 1 = 2
 factorial(3) returns 3 * 2 = 6
```

At the deepest point three calls are running at once, each with its own `n`. In assembly there is only one `a0` and one `ra`, so each call will need its own copies on the stack. That is the whole trick of this lesson.

```quiz
A student leaves out the base case: factorial always returns `n * factorial(n - 1)`. What happens when it is called with 3?

- [x] It calls itself with 2, 1, 0, −1, ... and never returns, until the stack runs out.
- [ ] It returns 0, because the chain eventually multiplies by factorial(0), which is 0. :: Nothing ever returns, so no multiplication happens. Without a base case no call can finish.
- [ ] It returns 6 anyway, because the multiplication stops by itself once n reaches 1. :: Nothing in the code checks n any more. The calls go on to 0, −1, −2, ...
- [ ] The assembler or compiler rejects a function that calls itself with no stopping rule. :: Neither tool can tell whether a call chain ends. The program builds and runs, and fails while running.

> The base case is the only place where a call can finish without another call. Without it, every call starts a new one. In assembly each call also pushes a frame, so `sp` keeps falling until it leaves the stack's memory.
```

```quiz
factorial(5) is called. At the deepest moment, how many calls of factorial are running at once (started but not yet returned)? Type a number.

= 5
hint: List them: factorial(5) waits for factorial(4), which waits for ...
hint: The chain stops at the base case, factorial(1).

> factorial(5), (4), (3), (2) and (1) are all running when the base case is reached: five calls, so five stack frames.
```

## Step 2: Pass 1: pretend it calls a different function

Lecture 17's method has two passes. **Pass 1**: write the function as if the call went to some *other* function, and ignore the stack. **Pass 2**: look at what the call destroys that is still needed afterward, and save that.

Pass 1 of factorial, from the slide:

```asm
factorial:
  addi t0, zero, 1     # temporary = 1
  bgt  a0, t0, else    # if n > 1, go to else
  addi a0, zero, 1     # otherwise, return 1
  jr   ra
else:
  addi a0, a0, -1      # n = n - 1
  jal  factorial       # recursive call
  mul  a0, a0, a0      # wants n * factorial(n-1), but n is gone!
  jr   ra
```

The slide's note: "Problem: n (a0) was overwritten by function call! Must save it (and ra) on stack before function call." This is just [Functions that call functions](#/m5-fn-4) again: a non-leaf function that needs an argument after a call.

```quiz
In Pass 1, which values are still needed after `jal factorial` but destroyed by it?

- [ ] `t0` and `a0`, because `t0` holds the 1 that the comparison used. :: The comparison is finished before the call. Nothing after the call reads `t0`.
- [x] `n` (in `a0`), needed for the multiply, and `ra`, needed to get back to the caller.
- [ ] Only `a0`, because `ra` is always restored by the `jal` instruction itself when it returns. :: `jal` writes `ra`; nothing restores it. A non-leaf function must save it.
- [ ] `sp` and `ra`, because a call always moves the stack pointer to a new place. :: Every callee gives `sp` back unchanged, by the convention. `n` is the value that really is lost.

> After the call the function multiplies n by the result and returns to its caller. The call overwrites `a0` (with the result) and `ra` (with its own return address), so both n and the old `ra` must be saved.
```

Take Pass 1 literally first. In the next block, `fact2` calls a *different* function, `loopfact` (a factorial made with a loop, given). The pass-1 code is in the starter. Do pass 2: save `n` and `ra` in an 8-byte frame (`a0` at 4(sp), `ra` at 0(sp), as the slide does), and after the call load `n` into `t1`.

```code
title: Pass 2, with a different function
lang: riscv
hint: Press Check: "never finished" means `ra` is not saved. The multiply also uses the wrong value for n.
hint: Start with `addi sp, sp, -8`, `sw a0, 4(sp)`, `sw ra, 0(sp)`. The base case must give the 8 bytes back before it returns. After the call: `lw t1, 4(sp)`, `lw ra, 0(sp)`, `addi sp, sp, 8`, `mul a0, t1, a0`.
hint: Base case: `li a0, 1`, `addi sp, sp, 8`, `ret`.
Fix `fact2(n)` so that it returns n! (1 for n ≤ 1) as `n * loopfact(n - 1)`. Don't change `loopfact`.

~~~starter
fact2:
  li   t0, 1
  bgt  a0, t0, f2else
  li   a0, 1
  ret
f2else:
  addi a0, a0, -1
  call loopfact
  mul  a0, a0, a0
  ret

loopfact:
  li   t0, 1
lfloop:
  li   t1, 1
  ble  a0, t1, lfdone
  mul  t0, t0, a0
  addi a0, a0, -1
  j    lfloop
lfdone:
  mv   a0, t0
  ret
~~~
~~~check
case: fact2(1) = 1
  li a0, 1
  call fact2
expect a0 = 1
case: fact2(3) = 6
  li a0, 3
  call fact2
expect a0 = 6
case: fact2(6) = 720
  li a0, 6
  call fact2
expect a0 = 720
case: sp is restored (n = 4)
  mv s11, sp
  li a0, 4
  call fact2
  sub a1, sp, s11
expect a1 = 0
case: sp is restored (n = 1)
  mv s11, sp
  li a0, 1
  call fact2
  sub a1, sp, s11
expect a1 = 0
~~~
~~~solution
fact2:
  addi sp, sp, -8
  sw   a0, 4(sp)
  sw   ra, 0(sp)
  li   t0, 1
  bgt  a0, t0, f2else
  li   a0, 1
  addi sp, sp, 8
  ret
f2else:
  addi a0, a0, -1
  call loopfact
  lw   t1, 4(sp)
  lw   ra, 0(sp)
  addi sp, sp, 8
  mul  a0, t1, a0
  ret

loopfact:
  li   t0, 1
lfloop:
  li   t1, 1
  ble  a0, t1, lfdone
  mul  t0, t0, a0
  addi a0, a0, -1
  j    lfloop
lfdone:
  mv   a0, t0
  ret
~~~
```

## Step 3: Pass 2: the real factorial

Now let the function call itself. Nothing else changes: the frame, the saves and the restores are exactly what `fact2` needed. From Lecture 17 (Nov 5):

```asm
factorial:
  addi sp, sp, -8      # save registers
  sw   a0, 4(sp)
  sw   ra, 0(sp)
  addi t0, zero, 1     # temporary = 1
  bgt  a0, t0, else    # if n > 1, go to else
  addi a0, zero, 1     # otherwise, return 1
  addi sp, sp, 8       # restore sp
  jr   ra              # return
else:
  addi a0, a0, -1      # n = n - 1
  jal  factorial       # recursive call
  lw   t1, 4(sp)       # restore n into t1
  lw   ra, 0(sp)       # restore ra
  addi sp, sp, 8       # restore sp
  mul  a0, t1, a0      # a0 = n * factorial(n-1)
  jr   ra              # return
```

Each call makes its own 8-byte frame below its caller's, so each call's `n` and `ra` sit at different addresses. The base case never changed `ra`, so it only has to give back the 8 bytes.

```quiz
Why does the slide load `n` back into `t1` instead of into `a0`, where it was before the call?

- [ ] Because `a0` can only be loaded from the stack at offset 0, and `n` is at offset 4. :: Any register can load from any offset. The choice is about what `a0` holds at that moment.
- [ ] Because `t1` is preserved, so the value will still be there after the function returns. :: `t1` is not preserved, and it does not need to be: it is used two lines later, before any call.
- [x] Because `a0` now holds factorial(n−1), and loading `n` there would destroy it.
- [ ] Because the convention forbids a function from writing to `a0` after a call has returned. :: The function writes `a0` right after, with `mul`. The point is not to destroy the result before the multiply.

> After the call, `a0` is the returned factorial(n−1). The multiply needs both it and n, so n goes in a different register. `mul a0, t1, a0` then puts the product in `a0`, the return register.
```

The starter is Pass 1 (the slide's own). Turn it into Pass 2.

```code
title: Factorial
lang: riscv
hint: Press Check: Pass 1 loses both `n` and `ra`.
hint: Add the 8-byte frame at the top (`a0` at 4(sp), `ra` at 0(sp)), `addi sp, sp, 8` in the base case, and after the call restore `n` into `t1` and `ra`, then pop.
hint: It is the slide's code above, line for line.
Write the recursive `factorial(n)`: n! for n ≥ 1, and 1 for n ≤ 1. It must call itself.

~~~starter
factorial:
  addi t0, zero, 1
  bgt  a0, t0, else
  addi a0, zero, 1
  jr   ra
else:
  addi a0, a0, -1
  jal  factorial
  mul  a0, a0, a0
  jr   ra
~~~
~~~check
case: factorial(1) = 1
  li a0, 1
  call factorial
expect a0 = 1
case: factorial(3) = 6
  li a0, 3
  call factorial
expect a0 = 6
case: factorial(6) = 720
  li a0, 6
  call factorial
expect a0 = 720
case: factorial(0) = 1
  li a0, 0
  call factorial
expect a0 = 1
case: sp is restored
  mv s11, sp
  li a0, 5
  call factorial
  sub a1, sp, s11
expect a1 = 0
case: sp is restored (n = 1, the base case)
  mv s11, sp
  li a0, 1
  call factorial
  sub a1, sp, s11
expect a1 = 0
~~~
~~~solution
factorial:
  addi sp, sp, -8
  sw   a0, 4(sp)
  sw   ra, 0(sp)
  addi t0, zero, 1
  bgt  a0, t0, else
  addi a0, zero, 1
  addi sp, sp, 8
  jr   ra
else:
  addi a0, a0, -1
  jal  factorial
  lw   t1, 4(sp)
  lw   ra, 0(sp)
  addi sp, sp, 8
  mul  a0, t1, a0
  jr   ra
~~~
```

The same shape works for any "this one plus the rest" problem.

```code
title: Sum 1 to n, recursively
lang: riscv
hint: Base case: n = 0 returns 0. Otherwise the answer is n + sumto(n − 1).
hint: Same frame as factorial: save `a0` and `ra`. After the call, `lw t1, 4(sp)` and `add a0, t1, a0`.
hint: `addi sp, sp, -8`, `sw a0, 4(sp)`, `sw ra, 0(sp)`, `bnez a0, srec`, `addi sp, sp, 8`, `ret` (a0 is already 0), `srec:`, `addi a0, a0, -1`, `call sumto`, `lw t1, 4(sp)`, `lw ra, 0(sp)`, `addi sp, sp, 8`, `add a0, t1, a0`, `ret`.
Write a recursive `sumto(n)` for n ≥ 0: it returns 0 + 1 + ... + n, using sumto(0) = 0 and sumto(n) = n + sumto(n − 1). It must call itself.

~~~starter
sumto:
  ret
~~~
~~~check
case: sumto(0) = 0
  li a0, 0
  call sumto
expect a0 = 0
case: sumto(1) = 1
  li a0, 1
  call sumto
expect a0 = 1
case: sumto(4) = 10
  li a0, 4
  call sumto
expect a0 = 10
case: sumto(100) = 5050
  li a0, 100
  call sumto
expect a0 = 5050
case: sp is restored
  mv s11, sp
  li a0, 7
  call sumto
  sub a1, sp, s11
expect a1 = 0
case: sp is restored (n = 0, the base case)
  mv s11, sp
  li a0, 0
  call sumto
  sub a1, sp, s11
expect a1 = 0
~~~
~~~solution
sumto:
  addi sp, sp, -8
  sw   a0, 4(sp)
  sw   ra, 0(sp)
  bnez a0, srec
  addi sp, sp, 8
  ret
srec:
  addi a0, a0, -1
  call sumto
  lw   t1, 4(sp)
  lw   ra, 0(sp)
  addi sp, sp, 8
  add  a0, t1, a0
  ret
~~~
```

## Step 4: The stack during factorial(3)

From Lecture 17 (Nov 5): the code starts at address 0x8500, so the `jal factorial` is at 0x8524 and the line after it, `lw t1, 4(sp)`, is at 0x8528. The slide starts `sp` at 0xFF0 (upper bits 0, to keep the numbers short).

```figure
map
The deepest moment of factorial(3), inside factorial(1)
0xFF0 | (caller's) | sp before the first call
0xFEC | a0 = 3 | factorial(3)'s frame
0xFE8 | ra = the caller's return address | factorial(3)'s frame
0xFE4 | a0 = 2 | factorial(2)'s frame
0xFE0 | ra = 0x8528 | factorial(2)'s frame
0xFDC | a0 = 1 | factorial(1)'s frame
* 0xFD8 | ra = 0x8528 | factorial(1)'s frame; sp points here
```

Coming back: factorial(1) returns 1 and pops to FE0. factorial(2) loads `t1` = 2 from FE4, `ra` = 0x8528 from FE0, pops to FE8, returns 2 × 1 = 2. factorial(3) loads 3 from FEC and the caller's `ra` from FE8, pops to FF0, returns 3 × 2 = 6. `sp` is back at FF0.

```quiz
Why do the frames at FE0 and FD8 both hold `ra` = 0x8528, while the frame at FE8 holds something else?

- [ ] 0x8528 is the address of `factorial` itself, so every call returns to the start of the function. :: `factorial` starts at 0x8500. 0x8528 is the line after the `jal`, in the middle of the function.
- [ ] The first saved `ra` is copied into every later frame so that the final return goes to the right place. :: Nothing copies frames. Each call saves whatever `ra` held when it started.
- [ ] Only the deepest two frames are real, and FE8 still holds an old value from before the program ran. :: All three frames were written by their own `sw ra`. FE8's value differs because a different caller made that call.
- [x] Both were called by the `jal` at 0x8524 inside factorial; FE8 holds the outside caller's address.

> Each frame stores the `ra` its call arrived with. factorial(2) and factorial(1) were both called from the same `jal factorial` at 0x8524, so both arrived with 0x8528. factorial(3) was called from outside, so FE8 holds that caller's address.
```

One more with the same shape. This time the function needs its *first* argument after the call, and the second one only before it.

```code
title: Power, recursively
lang: riscv
hint: power(b, 0) = 1. Otherwise power(b, e) = b × power(b, e − 1). After the call you need `b`, not `e`.
hint: Save `a0` (b) and `ra`. Call with `a1` = e − 1 (`a0` is still b). After the call, `lw t1, 4(sp)` and `mul a0, t1, a0`.
hint: `addi sp, sp, -8`, `sw a0, 4(sp)`, `sw ra, 0(sp)`, `bnez a1, prec`, `li a0, 1`, `addi sp, sp, 8`, `ret`, `prec:`, `addi a1, a1, -1`, `call power`, `lw t1, 4(sp)`, `lw ra, 0(sp)`, `addi sp, sp, 8`, `mul a0, t1, a0`, `ret`.
Write a recursive `power(b, e)` for e ≥ 0: it returns b to the power e. It must call itself.

~~~starter
power:
  ret
~~~
~~~check
case: power(2, 10) = 1024
  li a0, 2
  li a1, 10
  call power
expect a0 = 1024
case: power(3, 0) = 1
  li a0, 3
  li a1, 0
  call power
expect a0 = 1
case: power(-2, 3) = -8
  li a0, -2
  li a1, 3
  call power
expect a0 = -8
case: power(5, 1) = 5
  li a0, 5
  li a1, 1
  call power
expect a0 = 5
case: sp is restored
  mv s11, sp
  li a0, 3
  li a1, 4
  call power
  sub a1, sp, s11
expect a1 = 0
case: sp is restored (e = 0, the base case)
  mv s11, sp
  li a0, 3
  li a1, 0
  call power
  sub a1, sp, s11
expect a1 = 0
~~~
~~~solution
power:
  addi sp, sp, -8
  sw   a0, 4(sp)
  sw   ra, 0(sp)
  bnez a1, prec
  li   a0, 1
  addi sp, sp, 8
  ret
prec:
  addi a1, a1, -1
  call power
  lw   t1, 4(sp)
  lw   ra, 0(sp)
  addi sp, sp, 8
  mul  a0, t1, a0
  ret
~~~
```

## Step 5: Put it together

From DDCA Exercise 6.34 (part a):

> Consider the following high-level function.
>
> ```
> // C code
> int f(int n, int k) {
>   int b;
>     b = k + 2;
>     if (n == 0)
>       b = 10;
>     else
>       b = b + (n * n) + f(n − 1, k + 1);
>     return b * k;
> }
> ```
>
> (a) Translate the high-level function f into RISC-V assembly language. Pay particular attention to properly saving and restoring registers across function calls and using the RISC-V preserved register conventions. Clearly comment your code. Assume that the function starts at instruction address 0x8100. Keep local variable b in s4. Clearly comment your code.

(The code boxes choose the address for you, so ignore 0x8100.) Two things to notice. First, `k` is needed after the call (for `b * k`), and `a1` is not preserved, so save `k` in the frame. Second, `b` lives in `s4`, so `f` must save the caller's `s4`. Because every call of `f` saves and restores `s4`, your own `b` in `s4` survives the recursive call. By hand: f(0, 6) = 10 × 6 = 60, f(1, 5) = (7 + 1 + 60) × 5 = 340, f(2, 4) = (6 + 4 + 340) × 4 = 1400.

```code
title: DDCA Exercise 6.34
lang: riscv
hint: Save `ra`, `s4` and `k` (`a1`) in a 12- or 16-byte frame. Then `addi s4, a1, 2` is b = k + 2.
hint: If n = 0: `li s4, 10`. Else: `mul t0, a0, a0`, `add s4, s4, t0`, `addi a0, a0, -1`, `addi a1, a1, 1`, `call f`, `add s4, s4, a0`. Both paths then load `k` back into a `t` register and `mul a0, s4, t`.
hint: Frame: `addi sp, sp, -12`, `sw ra, 8(sp)`, `sw s4, 4(sp)`, `sw a1, 0(sp)`. End: `lw t1, 0(sp)`, `mul a0, s4, t1`, `lw s4, 4(sp)`, `lw ra, 8(sp)`, `addi sp, sp, 12`, `ret`.
Write `f(n, k)` from the exercise, with `b` in `s4`. The check tests f(2, 4) = 1400, f(0, 6) = 60, that the caller's `s4` survives, and `sp`.

~~~starter
f:
  ret
~~~
~~~check
case: f(2, 4) = 1400
  li a0, 2
  li a1, 4
  call f
expect a0 = 1400
case: f(0, 6) = 60
  li a0, 0
  li a1, 6
  call f
expect a0 = 60
case: f(1, 5) = 340
  li a0, 1
  li a1, 5
  call f
expect a0 = 340
case: s4 = 0xABCD survives
  li s4, 0xABCD
  li a0, 2
  li a1, 4
  call f
expect s4 = 0xABCD
case: sp is restored
  mv s11, sp
  li a0, 3
  li a1, 1
  call f
  sub a1, sp, s11
expect a1 = 0
case: sp is restored (n = 0)
  mv s11, sp
  li a0, 0
  li a1, 1
  call f
  sub a1, sp, s11
expect a1 = 0
~~~
~~~solution
f:
  addi sp, sp, -12
  sw   ra, 8(sp)       # non-leaf: save ra
  sw   s4, 4(sp)       # we write s4 (b): save the caller's
  sw   a1, 0(sp)       # k is needed after the call
  addi s4, a1, 2       # b = k + 2
  bnez a0, felse
  li   s4, 10          # n == 0: b = 10
  j    fret
felse:
  mul  t0, a0, a0      # n * n
  add  s4, s4, t0      # b = b + n*n
  addi a0, a0, -1      # n - 1
  addi a1, a1, 1       # k + 1
  call f               # a0 = f(n-1, k+1); s4 kept by the callee
  add  s4, s4, a0      # b = b + f(n-1, k+1)
fret:
  lw   t1, 0(sp)       # k
  mul  a0, s4, t1      # return b * k
  lw   s4, 4(sp)
  lw   ra, 8(sp)
  addi sp, sp, 12
  ret
~~~
```

## Recap

- A recursive function calls itself on a smaller problem and stops at a base case. Without one it never returns.
- Pass 1: write it as if it called another function. Pass 2: save what the call destroys and you still need (the argument and `ra`).
- Load saved values back into a `t` register, because `a0` now holds the returned result.
- Every call gets its own frame below its caller's. Inner frames all hold the same `ra`: the address after the recursive `jal`.
- An `s` register used by a recursive function survives its own recursive calls, because each call saves and restores it.
