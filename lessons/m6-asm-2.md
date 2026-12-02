# Function calls as the compiler writes them

```video
aCPkszeKRa4 | Call Stacks - CS50 Shorts · CS50 · 8 min
```

By the end of this lesson you can read the assembly a compiler writes for a C function that calls other functions, say which register carries each argument and result, and explain why a C local whose address is taken has to live in the stack frame.

The video draws one box per function call, with that call's locals inside it. That box is the *stack frame* of [The stack](#/m5-fn-3). Here you will see the frame as instructions.

## Step 1: Who calls `main`?

Your C program starts at `main`, but the *processor* does not. The first instruction that runs belongs to a tiny piece of start-up code called `_start` ([Anatomy of a program](#/m5-prog-1)). In Lecture 16 (Nov 3) the instructor stepped through it:

```text
_start:   set up sp (on the board: la sp, SDRAM_END+1; on Linux the OS did it)
          call main
          ... main runs, ends with ret ...        <- main's "return 0" lands here
          call exit with main's return value in a0  (on Linux it ends in li a7, 93; ecall)
```

`main` is an ordinary function. `return 0;` is `mv a0, zero` (the result goes in `a0`, like any function) and `ret` jumps back to the line in `_start` after `call main`. That line then exits, which ends in the exit `ecall` with `a0` as the exit code. So the exit code of a C program is exactly what `main` returned.

```code
title: The start-up code
lang: riscv
mode: program
hint: Press Check. The starter runs straight into `main`, whose `ret` jumps to address 0.
hint: `_start` must call `main`, and then exit. The exit code is already in `a0`, because `main` put its result there.
hint: `call main`, `li a7, 93`, `ecall`.
Write the body of `_start`: call `main` and then exit with the value `main` returned. `main` (below it, given) returns 7, so the program must exit with code 7.

~~~starter
.global _start
.text
_start:
  # call main, then exit with its return value

main:
  li a0, 7             # return 7;
  ret
~~~
~~~check
expect exited = yes
expect a0 = 7
~~~
~~~solution
.global _start
.text
_start:
  call main            # a0 = 7 when it comes back
  li   a7, 93          # exit
  ecall                # exit code = a0

main:
  li a0, 7             # return 7;
  ret
~~~
```

```quiz
In a compiled C program, where does `main`'s `ret` jump to, and what happens next?

- [x] To the line after `call main` in `_start`, which then runs the exit `ecall`.
- [ ] To the operating system directly, which closes the program as soon as `main` is done. :: `ret` only jumps to the address in `ra`. Nothing in the hardware knows about operating systems.
- [ ] Back to the first line of `main`, which stops itself once all of its work is done. :: `ra` holds the address after the `call`, which is in `_start`. Jumping back into `main` would run it again.
- [ ] Nowhere: it stops the processor, because `main` has no caller to return to. :: `main` does have a caller: `_start`. That is the reason `main` has to save and restore `ra`.

> `_start` is the caller of `main`, and `main` returns to it like any function. `_start` then exits with `a0`, so `return 0;` is what a C program's exit code 0 means.
```

## Step 2: One call, line by line

Here is Lecture 16's next example. These are the instructor's real compiled lines (slide 29), annotated with the C each came from. From Lecture 16 (Nov 3):

```c
int add(int a, int b) { return a + b; }
int main() {
  int a = add(2, 4);
  int b = add(a, 10);
  printf("%d %d\n", a, b);
}
```

```asm
main:
  addi sp, sp, -16     # make the frame (16 bytes)
  sw   ra, 12(sp)      # save the way back to _start
  sw   s0, 8(sp)       # save s0: main is about to use it
  li   a1, 4           # add(2, 4): second argument
  li   a0, 2           #            first argument
  jal  add             # a0 = 6
  mv   s0, a0          # a = 6, copied to s0 for later
  li   a1, 10          # add(a, 10): a0 still holds 6, which is a
  jal  add             # a0 = 16
  mv   a2, a0          # printf's third argument: b
  mv   a1, s0          #         second argument: a
  lui  a0, 29          # a0 = address of the string "%d %d\n"
  addi a0, a0, 624     #   (a two-instruction way to make a 32-bit number)
  jal  printf          # prints "6 16"
  mv   a0, zero        # return 0;
  lw   ra, 12(sp)      # restore ra
  lw   s0, 8(sp)       # restore s0
  addi sp, sp, 16      # remove the frame
  ret
```

`jal add` is the short form of `call add`, which the tools use when `add` is near enough ([What the assembler really emits](#/m5-enc-1)). The `lui`/`addi` pair builds 29 × 4096 + 624 = 119408, the address where the string's bytes sit. The frame holds `ra` and `s0`, and is 16 bytes because the compiler keeps `sp` a multiple of 16 ([The stack](#/m5-fn-3)). Slots are 4 bytes in this RV32 listing. The cpen211-ssh servers run 64-bit RISC-V, where a saved register takes 8 bytes (`sd`/`ld`), but the pattern is the same.

Why `s0`? After `jal add`, the answer `a` sits in `a0`. The next `jal add` is going to put a new number there, and `printf` needs *both* answers. The instructor says (transcript 01:03:36): "good thing I remembered the value of A ... otherwise I would lose the value of a". The calling convention says `a` and `t` registers may change in a call, and `s` registers come back unchanged ([The calling convention](#/m5-fn-2)). So the value that must survive goes into an `s` register, and `main` pays for that by saving the caller's `s0` first.

```quiz
In the compiled `main`, the first result is copied into `s0` before the second `jal add`. What would go wrong if it were copied into `t0` instead?

- [ ] Nothing: `t0` and `s0` are both ordinary registers, so `printf` would receive the same values either way. :: They differ in who promises what. A callee may overwrite `t0` freely, but must return `s0` unchanged.
- [ ] `printf` only reads its arguments from `s` registers, so a value kept in `t0` would never reach it. :: `printf` reads `a0`, `a1` and `a2` like any function. The `mv a1, s0` line puts `a` there, whichever register held it.
- [ ] The assembler would refuse `mv t0, a0`, because `t` registers cannot hold the result of a function. :: The assembler accepts it. The convention is a promise between functions, not something the assembler checks.
- [x] The second `add` is allowed to overwrite `t0`, so `a` could be gone by the time `printf` needs it.

> The convention lets a function change `t` registers, so a value kept in `t0` across a `jal` can be lost. A value kept in `s0` is safe, because every function must restore it. The price is one save and one restore in `main`.
```

Now write it yourself. A helper `plus` stands in for `add`. (The page calls it `plus` because `add` is also an instruction name, and the assembler will not take it as a label.) It also wipes every `t` register, like a real function is allowed to. This `twice_add` keeps the first result in `t0`, which is the bug of the quiz.

```code
title: Keep the first result safe
lang: riscv
hint: Press Check. After the second `call plus`, `t0` no longer holds 6.
hint: Use `s0` instead of `t0`. Then the frame must hold `s0` too: save it at 8(sp) after making the frame, and load it back before `addi sp, sp, 16`.
hint: `sw s0, 8(sp)` at the top, `mv s0, a0` after the first call, `mv a0, s0` at the end, `lw s0, 8(sp)` before the frame is removed.
Fix `twice_add()`, which does `a = plus(2, 4); b = plus(a, 10);` and returns `a` in `a0` and `b` in `a1`. The check wants 6 and 16, and also checks that `s0` and `sp` come back unchanged.

~~~starter
twice_add:
  addi sp, sp, -16
  sw   ra, 12(sp)
  li   a1, 4
  li   a0, 2
  call plus            # a0 = 6
  mv   t0, a0          # keep a
  li   a1, 10
  call plus            # a0 = 16
  mv   a1, a0          # second result
  mv   a0, t0          # first result
  lw   ra, 12(sp)
  addi sp, sp, 16
  ret

plus:                  # a stand-in for add(): it may wipe every t register and a1
  add  a0, a0, a1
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
case: twice_add() returns 6 and 16
  call twice_add
expect a0 = 6
expect a1 = 16
case: s0 survives
  li s0, 77
  call twice_add
expect s0 = 77
case: sp is restored
  mv s11, sp
  call twice_add
  sub a2, sp, s11
expect a2 = 0
~~~
~~~solution
twice_add:
  addi sp, sp, -16
  sw   ra, 12(sp)
  sw   s0, 8(sp)       # s0 is about to be used: save the caller's
  li   a1, 4
  li   a0, 2
  call plus            # a0 = 6
  mv   s0, a0          # keep a in a register that survives calls
  li   a1, 10
  call plus            # a0 = 16
  mv   a1, a0          # second result
  mv   a0, s0          # first result
  lw   s0, 8(sp)
  lw   ra, 12(sp)
  addi sp, sp, 16
  ret

plus:                  # a stand-in for add(): it may wipe every t register and a1
  add  a0, a0, a1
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

## Step 3: Arguments go in order

The compiled `main` showed the rule: arguments go in `a0`, `a1`, `a2`, ... in the order of the C call, and a string is passed as its *address*. For `printf("%d %d\n", a, b)`:

```text
printf("%d %d\n",   a,    b )
         a0        a1    a2
   (address of     6     16
    the string)
```

The compiler has to build these in a safe order. In the listing above `mv a2, a0` comes *before* `mv a1, s0` and `lui a0`, because `a0` still held `b` and the next lines would overwrite it. When a function's own parameters are in the wrong registers for the call it makes, it must shuffle them through a spare register, as a swap of two variables does.

```quiz
A drawing function is declared `void set_pixel(int y, int x, int colour)`. Which register holds `colour` when the call `set_pixel(12, 5, 0xF800)` starts?

= a2
hint: The first argument is in a0, the second in a1.
hint: Count the arguments: y, x, colour is the third one.

> Arguments arrive in order: `y` in `a0`, `x` in `a1`, `colour` in `a2`. In Lab 9 you would call a `drawPixel` that takes its arguments in the same order, y then x then colour.
```

```code
title: Swap the order of the arguments
lang: riscv
hint: Press Check. The starter passes the arguments in the wrong order, so `plot` computes the wrong number.
hint: `plot` wants (y, x, colour) but you receive (x, y). Swap `a0` and `a1` through `t0`, then load the colour 4 into `a2`. Save `ra` around the call.
hint: `addi sp, sp, -16`, `sw ra, 12(sp)`, `mv t0, a0`, `mv a0, a1`, `mv a1, t0`, `li a2, 4`, `call plot`, `lw ra, 12(sp)`, `addi sp, sp, 16`, `ret`.
Write `plot_swapped(x, y)`: it receives `x` in `a0` and `y` in `a1`, and calls `plot(y, x, 4)`, returning what `plot` returns. The given `plot` returns `y * 100 + x * 10 + colour`, so each argument shows up in a different digit.

~~~starter
plot_swapped:
  addi sp, sp, -16
  sw   ra, 12(sp)
  li   a2, 4
  call plot
  lw   ra, 12(sp)
  addi sp, sp, 16
  ret

plot:                  # returns y * 100 + x * 10 + colour (y in a0, x in a1, colour in a2)
  li   t0, 100
  mul  a0, a0, t0
  li   t0, 10
  mul  a1, a1, t0
  add  a0, a0, a1
  add  a0, a0, a2
  ret
~~~
~~~check
case: plot_swapped(x = 2, y = 1) is plot(1, 2, 4) = 124
  li a0, 2
  li a1, 1
  call plot_swapped
expect a0 = 124
case: plot_swapped(x = 7, y = 3) is plot(3, 7, 4) = 374
  li a0, 7
  li a1, 3
  call plot_swapped
expect a0 = 374
case: s0 survives
  li s0, 9
  li a0, 1
  li a1, 1
  call plot_swapped
expect s0 = 9
case: sp is restored
  mv s11, sp
  li a0, 1
  li a1, 2
  call plot_swapped
  sub a2, sp, s11
expect a2 = 0
~~~
~~~solution
plot_swapped:
  addi sp, sp, -16
  sw   ra, 12(sp)
  mv   t0, a0          # t0 = x
  mv   a0, a1          # a0 = y
  mv   a1, t0          # a1 = x
  li   a2, 4           # colour
  call plot
  lw   ra, 12(sp)
  addi sp, sp, 16
  ret

plot:                  # returns y * 100 + x * 10 + colour (y in a0, x in a1, colour in a2)
  li   t0, 100
  mul  a0, a0, t0
  li   t0, 10
  mul  a1, a1, t0
  add  a0, a0, a1
  add  a0, a0, a2
  ret
~~~
```

## Step 4: A local that needs an address lives in memory

A local variable such as `int total` usually lives in a register. A register has no address, though: there is no number you could put in `a0` that means "register `t0`". In [Pointers as parameters](#/m6-ptr-3) `bump(&n)` passed the *address* of `n`. So when C code takes `&x`, the compiler must give `x` a box in memory, and the place it picks is the function's own stack frame. Hand-written, for this C:

```c
int inc_local(void) {
  int x = 5;
  bump(&x);            // bump(int *p) does *p = *p + 1
  return x;
}
```

```asm
inc_local:
  addi sp, sp, -16
  sw   ra, 12(sp)      # a call is coming
  li   t0, 5
  sw   t0, 0(sp)       # x lives here, at 0(sp): the box has an address
  mv   a0, sp          # &x is the address 0(sp), which is just sp
  call bump
  lw   a0, 0(sp)       # x was changed behind our back: read it again
  lw   ra, 12(sp)
  addi sp, sp, 16
  ret
```

The last `lw` is important. `bump` changed the word *in memory*, so a copy of `x` in a register from before the call would be stale. After taking an address, the compiler must reload the value from the box each time it needs it.

```quiz
In `inc_local`, why can't the compiler keep `x` only in `t0` and pass `bump` something that means "`t0`"?

- [ ] `t0` is too small to hold an `int`, so a bigger value like that has to be stored in memory. :: A register holds a full 32-bit `int`. The problem is not the size.
- [x] A register has no address, so there is nothing to pass for `&x`. Only a memory box has one.
- [ ] `bump` would need `t0` for its own work, and its first instruction would overwrite the value. :: That is a real danger, but it is solved by saving the value somewhere. It does not explain why the *address* has to exist.
- [ ] The convention forbids passing a `t` register to another function, so the value has to be in memory. :: Values may be passed in `a` registers. The convention does not stop you naming `t0` in a callee; it just has no address to give out.

> `bump(int *p)` writes through an address. Only memory has addresses, so `x` must be stored in a box. The frame is the natural place: it is allocated on entry, and gone when the function returns.
```

```code
title: A local with an address
lang: riscv
hint: Press Check. The starter never stores 5 anywhere, and never calls `bump`.
hint: Make a frame, store 5 at `0(sp)`, pass `sp` in `a0`, `call bump`, then read the word back into `a0`.
hint: `sw ra, 12(sp)`, `li t0, 5`, `sw t0, 0(sp)`, `mv a0, sp`, `call bump`, `lw a0, 0(sp)`, then restore `ra` and `sp`.
Write `inc_local()` from the listing above: a local `x = 5` in the frame, `bump(&x)`, return `x`. The given `bump` does `*p = *p + 1` and wipes the `t` registers.

~~~starter
inc_local:
  ret

bump:                  # bump(int *p): *p = *p + 1, and it wipes the t registers
  lw   t0, 0(a0)
  addi t0, t0, 1
  sw   t0, 0(a0)
  li   t0, -1
  li   t1, -1
  li   t2, -1
  ret
~~~
~~~check
case: inc_local() returns 6
  call inc_local
expect a0 = 6
case: s0 survives
  li s0, 33
  call inc_local
expect s0 = 33
case: the caller's own word at 0(sp) is not touched
  addi sp, sp, -16
  li t0, 123
  sw t0, 0(sp)
  call inc_local
  lw a3, 0(sp)
  addi sp, sp, 16
expect a3 = 123
case: sp is restored
  mv s11, sp
  call inc_local
  sub a1, sp, s11
expect a1 = 0
~~~
~~~solution
inc_local:
  addi sp, sp, -16
  sw   ra, 12(sp)
  li   t0, 5
  sw   t0, 0(sp)       # x = 5, in memory
  mv   a0, sp          # &x
  call bump
  lw   a0, 0(sp)       # reload x: bump changed it in memory
  lw   ra, 12(sp)
  addi sp, sp, 16
  ret

bump:                  # bump(int *p): *p = *p + 1, and it wipes the t registers
  lw   t0, 0(a0)
  addi t0, t0, 1
  sw   t0, 0(a0)
  li   t0, -1
  li   t1, -1
  li   t2, -1
  ret
~~~
```

## Step 5: Put it together: a small array in the frame

The same trick works for more than one value. A C function can keep an array in its own frame, and passing its name passes its address:

```c
int pair[2] = { a, b };       // two words in the frame
sort2(pair);                  // sort2 puts the smaller value first
```

`pair` is two words at `0(sp)` and `4(sp)`, and `sort2(pair)` gets `sp` as its argument. Write the function that does this, and returns the smaller value in `a0` and the larger in `a1`.

```code
title: Order two numbers through a frame array
lang: riscv
hint: Press Check. The starter returns `a` and `b` as they came, in the wrong order for `order(9, 3)`.
hint: Store `a` at 0(sp) and `b` at 4(sp) before the call (they arrive in `a0` and `a1`, which `sort2` may change). Pass `sp` in `a0`. After the call, load both words back.
hint: `sw a0, 0(sp)`, `sw a1, 4(sp)`, `mv a0, sp`, `call sort2`, `lw a0, 0(sp)`, `lw a1, 4(sp)`, then restore `ra` and `sp`.
Write `order(a, b)`: `a` arrives in `a0`, `b` in `a1`. Put them in a two-word array in the frame, call the given `sort2(p)` on its address, and return `pair[0]` in `a0` and `pair[1]` in `a1`.

~~~starter
order:
  ret

sort2:                 # sort2(int *p): puts the smaller of p[0], p[1] first; wipes t registers and a1, a2
  lw   t0, 0(a0)
  lw   t1, 4(a0)
  ble  t0, t1, s2_done
  sw   t1, 0(a0)
  sw   t0, 4(a0)
s2_done:
  li   t0, -1
  li   t1, -1
  li   a1, -1
  li   a2, -1
  ret
~~~
~~~check
case: order(9, 3) returns 3 and 9
  li a0, 9
  li a1, 3
  call order
expect a0 = 3
expect a1 = 9
case: order(2, 8) returns 2 and 8
  li a0, 2
  li a1, 8
  call order
expect a0 = 2
expect a1 = 8
case: order(-1, -5) returns -5 and -1
  li a0, -1
  li a1, -5
  call order
expect a0 = 0xFFFFFFFB
expect a1 = 0xFFFFFFFF
case: s0 survives
  li s0, 41
  li a0, 5
  li a1, 4
  call order
expect s0 = 41
case: the caller's own word at 0(sp) is not touched
  addi sp, sp, -16
  li t0, 123
  sw t0, 0(sp)
  li a0, 5
  li a1, 4
  call order
  lw a3, 0(sp)
  addi sp, sp, 16
expect a3 = 123
case: sp is restored
  mv s11, sp
  li a0, 5
  li a1, 4
  call order
  sub a2, sp, s11
expect a2 = 0
~~~
~~~solution
order:
  addi sp, sp, -16
  sw   ra, 12(sp)
  sw   a0, 0(sp)       # pair[0] = a
  sw   a1, 4(sp)       # pair[1] = b
  mv   a0, sp          # pair, the address of its first word
  call sort2
  lw   a0, 0(sp)       # smaller
  lw   a1, 4(sp)       # larger
  lw   ra, 12(sp)
  addi sp, sp, 16
  ret

sort2:                 # sort2(int *p): puts the smaller of p[0], p[1] first; wipes t registers and a1, a2
  lw   t0, 0(a0)
  lw   t1, 4(a0)
  ble  t0, t1, s2_done
  sw   t1, 0(a0)
  sw   t0, 4(a0)
s2_done:
  li   t0, -1
  li   t1, -1
  li   a1, -1
  li   a2, -1
  ret
~~~
```

## Recap

- `_start` calls `main` and then exits with `main`'s return value, so `return 0;` becomes the exit code.
- A compiled function that calls others saves `ra` (and any `s` register it uses) in its frame, and restores them before `ret`.
- A value needed after a call goes in an `s` register, because the callee may change `t` and `a` registers.
- Arguments go in `a0`, `a1`, `a2`, ... in the C order, and a string goes in as its address.
- A local whose address is taken (`&x`, or an array's name) lives in the frame, because only memory has addresses. After the call, read it again from there.
