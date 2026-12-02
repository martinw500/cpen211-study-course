# Calling a function and coming back

```video
nwwgvbP5ueA | DDCA Ch6 - Part 11: RISC-V Functions · Sarah Harris · 8 min
```

By the end of this lesson you can call a function with `jal` (or `call`), come back with `jr ra` (or `ret`), pass it inputs in `a0` to `a7`, read its result in `a0` (and `a1`), and say exactly what number the register `ra` holds.

## Step 1: `jal` loads the PC and remembers where it was

A **function** is a piece of code that other code can jump to, use, and come back from. The code that jumps in is the **caller**. The function is the **callee**. Lecture 15 (Oct 29) compares them to an employer and an employee: the caller hands over a job, the callee does it and reports back.

Jumping in is easy: a jump just loads a new value into the PC ([The program counter](#/m5-cpu-5), [Labels and branches](#/m5-br-1)). Coming back is the hard part. The function can be called from many places, so it cannot have a fixed `j` back. Someone has to write down where to return to.

That is what **`jal`** ("jump and link") does. In one instruction it does two things:

- it writes PC + 4 (the address of the next instruction) into register `x1`, which is named **`ra`**, the **return address**;
- it loads the PC with the function's address.

`ra` is an ordinary register in the register file. `jal` sends PC + 4 down the register file's write port into register 1, while the PC register loads the target. **`jr ra`** ("jump register") is the way back: it reads `ra` through a read port and loads that number into the PC.

From Lecture 15 (Oct 29), with the slide's addresses:

```text
 0x00000300  main:    jal  simple     # call
 0x00000304           add  s0, s1, s2
 ...
 0x0000051C  simple:  jr   ra         # return

 moment               PC           ra
 running the jal      0x00000300   (anything)
 after jal simple     0x0000051C   0x00000304   <- PC + 4 written into ra
 after jr ra          0x00000304   0x00000304   <- PC loaded from ra
```

```quiz
Why does `jal` save PC + 4 in `ra`, and not PC itself?

- [ ] PC is the address of the function, and the function has no use for its own address. :: PC here is the address of the `jal` line in the caller, not of the function. The function's address is the jump target.
- [x] PC is the `jal` itself, so returning there would call the function again, forever.
- [ ] The register `ra` is only 30 bits wide, so the hardware has to drop two bits and add 4. :: `ra` is a full 32-bit register like every other. The + 4 is one instruction's size in bytes.
- [ ] The + 4 skips the first instruction of the function, which only holds the label. :: A label is not an instruction and takes no memory. The + 4 is about the caller's next line.

> Every instruction is 4 bytes, so PC + 4 is the line right after the call, where the caller wants to carry on. If `ra` held PC, `jr ra` would land on the `jal` again, which would jump straight back into the function.
```

```quiz
A `jal` at address 0x00001008 calls a function whose first instruction is at 0x00002000. Right after the `jal` runs, what is in `ra`? Type it as eight hex digits with `0x`.

= 0x0000100C
= 0x100C
hint: `ra` gets the address of the instruction after the `jal`.
hint: 0x1008 + 4 in hex.

> `ra` = PC + 4 = 0x1008 + 4 = 0x100C. The PC itself becomes 0x2000. When the function runs `jr ra`, the PC goes back to 0x100C.
```

`ra` is a register you can read like any other. In the next block the check calls your function and then compares your answer with the true address of its next line. (It finds that address with `auipc t1, 0`, which puts the address of its own line into `t1`. [Unit 7](#/m5-enc-1) explains it; you don't need to read it.)

```code
title: Where will I go back to?
lang: riscv
hint: The return address is already in a register when your first line runs.
hint: Copy `ra` into `a0` with `mv`, then return.
hint: `mv a0, ra` and then `ret`.
Write `where`: it returns, in `a0`, the address it will return to.

~~~starter
where:
  ret
~~~
~~~check
case: a0 = address of the line after the call
  li a0, 0
  jal where
  auipc t1, 0
  sub a1, a0, t1
expect a1 = 0
case: called from two places 8 bytes apart
  jal where
  mv s1, a0
  jal where
  sub a1, a0, s1
expect a1 = 8
~~~
~~~solution
where:
  mv a0, ra
  ret
~~~
```

## Step 2: What every `ret` has been doing

Since [RISC-V registers and your first instructions](#/m5-rv-1) every code box has followed a ritual: start with a label, read inputs from `a0`, `a1`, ..., leave the result in `a0`, end with `ret`. Now you can see why. The check really is a caller. For the `inc` example, the check adds this after your code:

```asm
main:
  li   a0, 4        # the input
  call inc          # ra = address of the next line, PC = inc
  li   a7, 10       # (your ret lands here) stop the simulator
  ecall
```

`call inc` does the same job as `jal inc`. (The assembler may turn `call` into two instructions so it can reach far away; [Unit 7](#/m5-enc-1) shows how. Either way, `ra` ends up holding the address of the line after it.) And **`ret` is just another name for `jr ra`**. They are the same instruction.

So `ret` is not a "stop" command. It means "load the PC with whatever number is in `ra`". If a function has no `ret`, nothing stops the CPU: the PC keeps adding 4 and runs whatever instructions come next in memory, often the next function.

```quiz
Two functions sit one after the other: `double` (`add a0, a0, a0`, with no `ret`) and then `triple` (which ends in `ret`). The caller does `li a0, 5` and `call double`. What comes back in `a0`?

- [ ] 10, because `double` finished its only instruction and the function is over. :: The CPU does not know where a function "ends". The PC just moves on to the next instruction, which is `triple`'s first line.
- [ ] The simulator stops with an error at the end of `double`. :: There is no error. The next bytes in memory are valid instructions, so they run.
- [x] 30, because `double` runs on into `triple`, which triples the 10.
- [ ] 15, because the call skips `double` and jumps to `triple` instead. :: The call loads the PC with `double`'s address. `triple` runs only because `double` falls into it.

> Labels take no space in memory, so `triple`'s first instruction sits right after `add a0, a0, a0`. With no `ret`, the PC moves on to it: 5 becomes 10, then `triple` makes 30, and `triple`'s `ret` finally goes back to the caller.
```

```code
title: The missing ret
lang: riscv
hint: Press Check and look at `double(5)`. Which function's answer came back?
hint: `double` does its work and then keeps going into `triple`. It needs its own way back.
hint: Add `ret` after `add a0, a0, a0`.
Both functions are right except for one missing line. Fix it so that `double(x)` returns 2x and `triple(x)` returns 3x.

~~~starter
double:
  add  a0, a0, a0
triple:
  add  t0, a0, a0
  add  a0, t0, a0
  ret
~~~
~~~check
case: double(5)
  li a0, 5
  call double
expect a0 = 10
case: triple(5)
  li a0, 5
  call triple
expect a0 = 15
case: double(-7)
  li a0, -7
  call double
expect a0 = -14
~~~
~~~solution
double:
  add  a0, a0, a0
  ret
triple:
  add  t0, a0, a0
  add  a0, t0, a0
  ret
~~~
```

## Step 3: Inputs in `a0` to `a7`, results in `a0` and `a1`

The RISC-V rule for passing values is fixed, so any caller can use any function:

- **arguments** (inputs) go in `a0`, `a1`, ..., `a7`, first argument in `a0`;
- the **return value** comes back in `a0`, and a second one in `a1` if there is one.

From Lecture 15 (Oct 29), `y = diffofsums(2, 3, 4, 5)` becomes this on the caller's side. The callee is the body you wrote as `expr` in [RISC-V registers and your first instructions](#/m5-rv-1).

```asm
  li   a0, 2           # argument 0: f = 2
  li   a1, 3           # argument 1: g = 3
  li   a2, 4           # argument 2: h = 4
  li   a3, 5           # argument 3: i = 5
  jal  diffofsums      # a0 = (2 + 3) - (4 + 5) = -4
  mv   s7, a0          # y = the returned value
```

What matters is *which register* holds each value, not the order of the `li` lines. The callee only sees registers: it reads its first argument from `a0` whatever happened before.

```quiz
`diff` returns `a0 - a1` (first argument minus second). What does this caller get back in `a0`?

~~~asm
  li   a1, 10
  li   a0, 3
  jal  diff
~~~

- [ ] 7, because 10 was loaded first, so it counts as the first argument. :: The order of the lines does not matter. The first argument is whatever is in `a0` when the jump happens, and that is 3.
- [x] -7, because at the jump `a0` = 3 and `a1` = 10.
- [ ] 3, because `diff` cannot change `a0`, which holds an argument. :: `a0` is both the first argument and the return value. The callee overwrites it with the result.
- [ ] 10, because the last argument loaded is the one that gets returned. :: Nothing returns an argument on its own. The callee computes 3 - 10 and puts that in `a0`.

> The callee only sees registers. At the jump `a0` = 3 and `a1` = 10, so `diff` computes 3 - 10 = -7 and leaves it in `a0`.
```

A function with two results uses both return registers. Recall `div` and `rem` from [Multiply, divide and remainder](#/m5-rv-4).

```code
title: Two results: quotient and remainder
lang: riscv
hint: Both answers come from the same two inputs, so compute both before you overwrite either input.
hint: `div` into a `t` register first, then `rem` into `a1`, then move the quotient into `a0`.
hint: `div t0, a0, a1`, `rem a1, a0, a1`, `mv a0, t0`, `ret`.
Write `quotrem(a, b)`: it returns `a / b` in `a0` and `a % b` in `a1`. The starter overwrites `a0` too early. Press Check and read which result is wrong.

~~~starter
quotrem:
  div  a0, a0, a1
  rem  a1, a0, a1
  ret
~~~
~~~check
case: quotrem(17, 5): quotient
  li a0, 17
  li a1, 5
  call quotrem
expect a0 = 3
case: quotrem(17, 5): remainder
  li a0, 17
  li a1, 5
  call quotrem
expect a1 = 2
case: quotrem(40, 7)
  li a0, 40
  li a1, 7
  call quotrem
expect a0 = 5
expect a1 = 5
~~~
~~~solution
quotrem:
  div  t0, a0, a1
  rem  a1, a0, a1
  mv   a0, t0
  ret
~~~
```

## Step 4: One caller, two calls

A caller often needs the results of two calls. Here is a whole program (the shape from [Anatomy of a program](#/m5-prog-1)) that computes sq(3) + sq(4) with a function `sq`:

```asm
_start:
  li   a0, 3
  jal  sq            # a0 = 9
  mv   s0, a0        # keep 9 somewhere the next call won't use
  li   a0, 4
  jal  sq            # a0 = 16; the 9 would be gone if it were still in a0
  add  s1, s0, a0    # s1 = 9 + 16 = 25
  li   a0, 0
  li   a7, 93        # exit
  ecall
```

`a0` is both the in-box and the out-box, so the second call's argument overwrites the first call's result. Copy each result out before the next call. (Why `s0` is a safe place is the next lesson, [the calling convention](#/m5-fn-2).)

This is the shape Lab 8 Part D asks for: "The main part should only set up the arguments, call tri(), and then exit." In Lab 8 you would call `tri` twice. Here the "main part" is `_start`, and it never returns: it exits. That matters for the next question.

```quiz
Suppose `sumsq` were a *function* (ending in `ret`) whose body is the code above without the exit: it does `jal sq` twice, adds, and then `ret`. The check calls `sumsq`. What does its final `ret` do?

- [ ] It returns to the check, since `ra` was set when the check called `sumsq`. :: It was, but each `jal sq` writes `ra` again. The check's return address is overwritten by the first inner call.
- [ ] It returns to `sq`, since `sq` was the last function called. :: `ra` holds an address in the caller of `sq`, which is inside `sumsq`, not an address in `sq`.
- [x] It jumps back into `sumsq`, after the second `jal sq`, forever.
- [ ] The assembler refuses any function that itself contains a `jal`. :: Functions call functions all the time. The assembler has no rule against it; the problem appears only when the code runs.

> Every `jal` overwrites `ra`. After the second `jal sq`, `ra` points at `add s1, s0, a0` inside `sumsq`. `sumsq`'s `ret` jumps there, runs the add again, reaches `ret` again, and so on forever. [Functions that call functions](#/m5-fn-4) shows how to save `ra` first.
```

```code
title: Main part with two calls
lang: riscv
mode: program
hint: Press Check. The second call's argument went into `a0` while the first answer was still there.
hint: Right after the first `jal cube`, copy `a0` into `s0`. Then add `s0` and the second answer.
hint: `li a0, 2`, `jal cube`, `mv s0, a0`, `li a0, 3`, `jal cube`, `add s1, s0, a0`, then the exit lines.
Write the main part: it computes cube(2) + cube(3) = 8 + 27 = 35 into `s1` using the given `cube` function, then exits with code 0. Don't change `cube`.

~~~starter
.global _start
.text
_start:
  li   a0, 2
  jal  cube
  li   a0, 3
  jal  cube
  add  s1, a0, a0
  li   a0, 0
  li   a7, 93
  ecall

cube:
  mul  t0, a0, a0
  mul  a0, t0, a0
  ret
~~~
~~~check
expect s1 = 35
expect a7 = 93
expect a0 = 0
~~~
~~~solution
.global _start
.text
_start:
  li   a0, 2
  jal  cube
  mv   s0, a0
  li   a0, 3
  jal  cube
  add  s1, s0, a0
  li   a0, 0
  li   a7, 93
  ecall

cube:
  mul  t0, a0, a0
  mul  a0, t0, a0
  ret
~~~
```

## Step 5: Put it together

A function that takes two arguments, makes a decision, and hands back two results. The branch is from [Less than: signed and unsigned comparisons](#/m5-br-2).

```code
title: Smaller and larger
lang: riscv
hint: If `a0` is already the smaller one, both results are already in place.
hint: Otherwise swap `a0` and `a1` using a `t` register.
hint: `ble a0, a1, ok`, `mv t0, a0`, `mv a0, a1`, `mv a1, t0`, `ok:`, `ret`.
Write `minmax(a, b)`: it returns the smaller of the two (signed) in `a0` and the larger in `a1`.

~~~starter
minmax:
  ret
~~~
~~~check
case: minmax(3, 9)
  li a0, 3
  li a1, 9
  call minmax
expect a0 = 3
expect a1 = 9
case: minmax(9, 3)
  li a0, 9
  li a1, 3
  call minmax
expect a0 = 3
expect a1 = 9
case: minmax(-5, 2)
  li a0, -5
  li a1, 2
  call minmax
expect a0 = -5
expect a1 = 2
case: minmax(4, -8)
  li a0, 4
  li a1, -8
  call minmax
expect a0 = -8
expect a1 = 4
case: minmax(6, 6)
  li a0, 6
  li a1, 6
  call minmax
expect a0 = 6
expect a1 = 6
~~~
~~~solution
minmax:
  ble  a0, a1, ok
  mv   t0, a0
  mv   a0, a1
  mv   a1, t0
ok:
  ret
~~~
```

## Recap

- `jal f` (or `call f`) writes the address of the next instruction into `ra` and loads the PC with `f`. `jr ra` (or `ret`) loads the PC from `ra`.
- `ra` holds PC + 4 of the call, so the caller carries on at the line after it. `ret` is not "stop": without it the CPU runs on into the next code.
- Arguments go in `a0` to `a7` (first in `a0`), results come back in `a0` and `a1`. Only which register holds a value matters.
- `a0` is both input and output, so copy a result out before the next call overwrites it.
- Every `jal` overwrites `ra`. A function that calls another one must save `ra` first.
