# Course practice: C and assembly

Questions from the course's own material, plus new ones, on how C becomes RISC-V: compiled branches and loops, pointers, function calls and the stack frame. The assembly boxes check the convention as well as the answer: `s` registers must come back unchanged, and `sp` must end where it started (the check uses `s11` for that, so leave `s11` alone). The compiled listings on this page are either the instructor's real output, labelled, or hand-written "what a compiler might emit", since no compiler is installed here.

## Official questions

```code
title: Exercise 6.43(b): sort in assembly
lang: riscv
hint: Press Check. The starter returns at once, so the scores stay in their original order.
hint: Bubble sort in assembly: an outer counter of 9 passes, and an inner loop that compares each word with the next one (`lw` from `0(p)` and `4(p)`) and swaps them with two `sw` if they are out of order. Move `p` on by 4 each time. Use `ble`/`blt` (signed), because scores can be negative.
hint: Outer: `li t0, 9`; inner: `mv t1, a0`, `li t2, 0`, `li t3, 9`; body: `lw t4, 0(t1)`, `lw t5, 4(t1)`, `ble t4, t5, skip`, `sw t5, 0(t1)`, `sw t4, 4(t1)`; then `addi t1, t1, 4`, `addi t2, t2, 1` and back; after the inner loop `addi t0, t0, -1`.
From DDCA Exercise 6.43: "Consider a function that sorts a 10-element array called scores from lowest to highest. After the function completes, scores[0] holds the smallest value and scores[9] holds the highest value. (a) Write a high-level sort function that performs the function above. sort receives a single argument, the address of the scores array. Clearly comment your code. (b) Convert the sort function into RISC-V assembly language. Clearly comment your code."

Part (a) is in C in [Course practice: arrays, strings and pointers](#/m6-ptr-practice). Here is part (b), for exactly 10 words. `sort` receives the address of `scores` in `a0` and returns nothing. The check builds the array on the stack, calls `sort`, and reads five of the ten words back. A word is 4 bytes, so `scores[i]` is at `4*i` bytes from `a0` ([Walking through arrays](#/m5-br-4)).

~~~starter
sort:
  ret
~~~
~~~check
case: scores 88 12 95 47 60 3 71 29 100 54
  addi sp, sp, -48
  li t0, 88
  sw t0, 0(sp)
  li t0, 12
  sw t0, 4(sp)
  li t0, 95
  sw t0, 8(sp)
  li t0, 47
  sw t0, 12(sp)
  li t0, 60
  sw t0, 16(sp)
  li t0, 3
  sw t0, 20(sp)
  li t0, 71
  sw t0, 24(sp)
  li t0, 29
  sw t0, 28(sp)
  li t0, 100
  sw t0, 32(sp)
  li t0, 54
  sw t0, 36(sp)
  mv a0, sp
  call sort
  lw a1, 0(sp)
  lw a2, 4(sp)
  lw a3, 16(sp)
  lw a4, 32(sp)
  lw a5, 36(sp)
  addi sp, sp, 48
expect a1 = 3
expect a2 = 12
expect a3 = 54
expect a4 = 95
expect a5 = 100
case: reversed 9 down to 0
  addi sp, sp, -48
  li t0, 9
  sw t0, 0(sp)
  li t0, 8
  sw t0, 4(sp)
  li t0, 7
  sw t0, 8(sp)
  li t0, 6
  sw t0, 12(sp)
  li t0, 5
  sw t0, 16(sp)
  li t0, 4
  sw t0, 20(sp)
  li t0, 3
  sw t0, 24(sp)
  li t0, 2
  sw t0, 28(sp)
  li t0, 1
  sw t0, 32(sp)
  li t0, 0
  sw t0, 36(sp)
  mv a0, sp
  call sort
  lw a1, 0(sp)
  lw a2, 4(sp)
  lw a3, 16(sp)
  lw a4, 32(sp)
  lw a5, 36(sp)
  addi sp, sp, 48
expect a1 = 0
expect a2 = 1
expect a3 = 4
expect a4 = 8
expect a5 = 9
case: repeats and negatives
  addi sp, sp, -48
  li t0, 5
  sw t0, 0(sp)
  li t0, -2
  sw t0, 4(sp)
  li t0, 5
  sw t0, 8(sp)
  li t0, 0
  sw t0, 12(sp)
  li t0, -2
  sw t0, 16(sp)
  li t0, 7
  sw t0, 20(sp)
  li t0, 7
  sw t0, 24(sp)
  li t0, 1
  sw t0, 28(sp)
  li t0, 0
  sw t0, 32(sp)
  li t0, 5
  sw t0, 36(sp)
  mv a0, sp
  call sort
  lw a1, 0(sp)
  lw a2, 4(sp)
  lw a3, 16(sp)
  lw a4, 32(sp)
  lw a5, 36(sp)
  addi sp, sp, 48
expect a1 = 0xfffffffe
expect a2 = 0xfffffffe
expect a3 = 1
expect a4 = 7
expect a5 = 7
case: s0 and s1 survive
  li s0, 40
  li s1, 41
  addi sp, sp, -48
  li t0, 10
  sw t0, 0(sp)
  li t0, 9
  sw t0, 4(sp)
  li t0, 8
  sw t0, 8(sp)
  li t0, 7
  sw t0, 12(sp)
  li t0, 6
  sw t0, 16(sp)
  li t0, 5
  sw t0, 20(sp)
  li t0, 4
  sw t0, 24(sp)
  li t0, 3
  sw t0, 28(sp)
  li t0, 2
  sw t0, 32(sp)
  li t0, 1
  sw t0, 36(sp)
  mv a0, sp
  call sort
  addi sp, sp, 48
expect s0 = 40
expect s1 = 41
case: sp is restored
  mv s11, sp
  addi sp, sp, -48
  li t0, 0
  sw t0, 0(sp)
  li t0, 1
  sw t0, 4(sp)
  li t0, 2
  sw t0, 8(sp)
  li t0, 3
  sw t0, 12(sp)
  li t0, 4
  sw t0, 16(sp)
  li t0, 5
  sw t0, 20(sp)
  li t0, 6
  sw t0, 24(sp)
  li t0, 7
  sw t0, 28(sp)
  li t0, 8
  sw t0, 32(sp)
  li t0, 9
  sw t0, 36(sp)
  mv a0, sp
  call sort
  addi sp, sp, 48
  sub a1, sp, s11
expect a1 = 0
~~~
~~~solution
sort:
  li   t0, 9             # passes left (9 passes sort 10 words)
sort_pass:
  blez t0, sort_done
  mv   t1, a0            # p = scores
  li   t2, 0             # i = 0
  li   t3, 9             # the inner loop compares 9 neighbouring pairs
sort_inner:
  bge  t2, t3, sort_next
  lw   t4, 0(t1)         # scores[i]
  lw   t5, 4(t1)         # scores[i + 1]
  ble  t4, t5, sort_skip # already in order
  sw   t5, 0(t1)         # swap them
  sw   t4, 4(t1)
sort_skip:
  addi t1, t1, 4         # p++ (an int is 4 bytes)
  addi t2, t2, 1
  j    sort_inner
sort_next:
  addi t0, t0, -1
  j    sort_pass
sort_done:
  ret
~~~
```

The next question is the `for` loop from Lecture 16's slide 8, which you saw in [Compiled loops and pointers](#/m6-asm-1), turned into a function. The slide only shows `c++` and `d--`, so this version gives the variables starting values: `c` starts at 0 and `d` at 10.

```code
title: Lecture 16's for loop
lang: riscv
hint: Press Check. The starter returns without counting anything.
hint: The loop of slide 8: `a` starts at 0, the test `a < b` is at the top and branches *out* with `bge`, the body does `c++`, then `a++` and `j` back. `d--` comes after the loop.
hint: `li t0, 0`, `li t2, 0`, `li t3, 10`, `loop_demo:`, `bge t0, a0, loop_end`, `addi t2, t2, 1`, `addi t0, t0, 1`, `j loop_demo`, `loop_end:`, `addi t3, t3, -1`, `mv a0, t2`, `mv a1, t3`, `ret`.
Based on Lecture 16 (Nov 3), slide 8: `for (a = 0; a < b; a++) { c++; } d--;`. Write `slide8(b)`: `b` arrives in `a0`, and `c = 0`, `d = 10` at the start. Return `c` in `a0` and `d` in `a1`. The test is a signed `a < b`, so a negative `b` runs the body zero times.

~~~starter
slide8:
  ret
~~~
~~~check
case: slide8(5) gives c = 5, d = 9
  li a0, 5
  call slide8
expect a0 = 5
expect a1 = 9
case: slide8(-3) gives c = 0, d = 9
  li a0, -3
  call slide8
expect a0 = 0
expect a1 = 9
case: slide8(0) gives c = 0, d = 9
  li a0, 0
  call slide8
expect a0 = 0
expect a1 = 9
case: slide8(1) gives c = 1, d = 9
  li a0, 1
  call slide8
expect a0 = 1
expect a1 = 9
case: s0 survives
  li s0, 6
  li a0, 3
  call slide8
expect s0 = 6
~~~
~~~solution
slide8:
  li   t0, 0             # a = 0
  li   t2, 0             # c = 0
  li   t3, 10            # d = 10
loop_demo:
  bge  t0, a0, loop_end  # a >= b: leave
  addi t2, t2, 1         # c++
  addi t0, t0, 1         # a++
  j    loop_demo
loop_end:
  addi t3, t3, -1        # d--
  mv   a0, t2
  mv   a1, t3
  ret
~~~
```

Two questions about which branch a compiler picks, in the shape of slides 6 to 8:

```quiz
Based on Lecture 16 (Nov 3), slides 6-8: with signed `int` variables in `t0` and `t1`, which branch does a compiler emit to *skip* the body of `if (a > b) { c--; }`?

- [ ] `bgt t0, t1, skip` :: That skips the body exactly when a > b, which is when the C wants the body to *run*.
- [ ] `blt t0, t1, skip` :: That skips only when a < b. For a == b the body would run, but `a > b` is false, so it must not.
- [x] `ble t0, t1, skip`
- [ ] `bge t0, t1, skip` :: That skips when a >= b, so for a == b the body would be skipped; but then a > b would be skipped too, and it is the case that must run.

> The branch jumps around the body when the condition is false. The opposite of `a > b` is `a <= b`, which is `ble`.
```

```quiz
Based on Lecture 16 (Nov 3), slides 6-8: the variables are `unsigned int x, y;` in `t0` and `t1`. Which branch skips the body of `if (x >= y) { c++; }`?

- [ ] `blt t0, t1, skip` :: `blt` compares as signed numbers. An unsigned 0x80000000 is huge but `blt` would read it as negative.
- [ ] `bge t0, t1, skip` :: That is the C test itself, signed, and it skips when the body should run.
- [ ] `bltu t0, t1, skip` followed by `j skip` :: A second jump would skip the body in every case. One branch is enough.
- [x] `bltu t0, t1, skip`

> The opposite of "x >= y" is "x < y", and unsigned variables need the unsigned branch: `bltu`.
```

The next one is Lecture 16's compiled `main` again (slide 29, the instructor's real output), with the lines after the second `jal add` changed to blanks. Type the missing register for each blank.

```asm
main:
  addi sp, sp, -16
  sw   ra, 12(sp)
  sw   s0, 8(sp)
  li   a1, 4
  li   a0, 2
  jal  add            # a0 = 6
  mv   s0, a0         # a is kept in s0
  li   a1, 10
  jal  add            # a0 = 16, which is b
  mv   a2, ???1       # printf's third argument: b
  mv   a1, ???2       # printf's second argument: a
  lui  a0, 29
  addi a0, a0, 624
  jal  printf
```

```quiz
From Lecture 16 (Nov 3), slide 29: `mv a2, ???1` puts `b`, the result of the second `add`, into the third argument register. Which register goes in ???1?

= a0
hint: Where does a function's result come back?
hint: The second `jal add` just finished. Its result is in the result register.

> A result comes back in `a0`, so `b` is in `a0` right after the second `jal add`. The instruction `mv a2, a0` copies it to the third argument register.
```

```quiz
From Lecture 16 (Nov 3), slide 29: `mv a1, ???2` puts `a`, the result of the first `add`, into the second argument register. Which register goes in ???2?

= s0
hint: `a` was saved before the second call.
hint: Look for the line `mv s0, a0`.

> `a` was copied into `s0` right after the first call, because the second `add` is allowed to change `a0` and every `t` register. `s0` is the only one that survives.
```

Now the frame. Suppose `main` is entered with `sp = 0x03FFFFF0`. The listing makes a 16-byte frame, then runs `sw ra, 12(sp)` and `sw s0, 8(sp)`.

```text
 address        contents after the prologue
 0x03FFFFF0     (the caller's data)         <- sp when main was entered
 0x03FFFFEC     ra      12(sp)
 0x03FFFFE8     s0       8(sp)
 0x03FFFFE4     (unused) 4(sp)
 0x03FFFFE0     (unused) 0(sp)              <- sp while main runs
```

```quiz
With the picture above, at what address is the caller's `s0` saved? Type it in hex with 8 digits, as `0x03FFFFE8` is written.

= 0x03FFFFE8
= 03FFFFE8
hint: `sp` is 16 below its value at entry. The save is `sw s0, 8(sp)`.
hint: 0x03FFFFF0 - 16 = 0x03FFFFE0, then add 8.

> `sp` while `main` runs is 0x03FFFFF0 - 16 = 0x03FFFFE0. `8(sp)` is 0x03FFFFE0 + 8 = 0x03FFFFE8.
```

```quiz
How many bytes of the 16-byte frame does `main` leave unused? Type a decimal number.

= 8
hint: Count what is saved: `ra` and `s0`.
hint: Each saved register takes 4 bytes in this RV32 listing. 16 minus the two saved words.

> Two words are saved (`ra` and `s0`), 8 bytes. The other 8 bytes are padding, because the stack pointer is kept a multiple of 16.
```

## New practice

A single `if` with no `else`, as a compiler would write it. The body runs only for negative numbers.

```code
title: if (x < 0) x = -x
lang: riscv
hint: Press Check. The starter leaves negative numbers as they are.
hint: Skip the body when `x >= 0` (the opposite test). The body is one subtraction from zero: `sub a0, zero, a0`.
hint: `bgez a0, abs_done`, `sub a0, zero, a0`, `abs_done:`, `ret`.
Write `abs_in(x)` for `int abs_in(int x) { if (x < 0) x = -x; return x; }`. `x` arrives in `a0` and the result goes back in `a0`.

~~~starter
abs_in:
  ret
~~~
~~~check
case: abs_in(5) = 5
  li a0, 5
  call abs_in
expect a0 = 5
case: abs_in(-5) = 5
  li a0, -5
  call abs_in
expect a0 = 5
case: abs_in(0) = 0
  li a0, 0
  call abs_in
expect a0 = 0
case: abs_in(-1) = 1
  li a0, -1
  call abs_in
expect a0 = 1
case: abs_in(-2147483647) = 0x7FFFFFFF
  li a0, -2147483647
  call abs_in
expect a0 = 0x7FFFFFFF
case: s0 survives
  li s0, 9
  li a0, -4
  call abs_in
expect s0 = 9
~~~
~~~solution
abs_in:
  bgez a0, abs_done      # x >= 0: the body is skipped (signed test)
  sub  a0, zero, a0      # x = -x
abs_done:
  ret
~~~
```

```quiz
The instructor compiled a loop that prints a star five times and the output had no loop, only five calls in a row. With 100,000 stars the compiler would build a loop instead. Why does it make sense to unroll 5 but not 100,000?

- [ ] A loop of 100,000 trips cannot be counted in a 32-bit register, so the compiler has to avoid it. :: 100,000 is a small number for a 32-bit register, which holds over 4 billion.
- [x] Five copies cost little and save the loop's counting. 100,000 copies make a huge program.
- [ ] The compiler can only unroll a loop when the loop body is a function call, as `putchar` is. :: Unrolling works on any body. What decides it is the trip count, and how much code it would produce.
- [ ] Unrolling is a trick for printing; it does not change speed or size for any other kind of loop. :: Unrolling removes the counting and branching on every trip (the loop overhead), so it changes speed for any loop, at the price of a bigger program.

> Unrolling trades program size for speed. A few copies cost little and remove the loop overhead. Many copies make the program large, so the compiler builds a loop.
```

```quiz
`const char *msg = "hello";` is global and the program prints `msg`. In which section does the text `hello` sit, and why does a write like `msg[0] = 'J'` have no safe meaning?

- [x] In .rodata, which holds data that must not be written.
- [ ] In .bss, because it has no variable name of its own, so its bytes are free to be changed. :: .bss holds globals that start at zero. A literal has fixed contents ("hello"), so it is stored in the file.
- [ ] In .data, because the text is stored in the file, so it is read-write like any global is. :: .data is for globals the program may change. A string literal is constant text, so it is stored with the read-only data.
- [ ] On the stack, because the literal is copied there when the function that uses it starts. :: A literal is not copied. The code gets the address of the bytes in the read-only data section.

> A string literal is constant text and lives in .rodata. `msg` holds only the address. Writing through that address would change read-only data, which is why the pointer is declared `const char *`.
```

The last question looks at `twice_add` from [Function calls as the compiler writes them](#/m6-asm-2) again. Its frame is 16 bytes, `ra` at 12(sp), `s0` at 8(sp).

```quiz
`twice_add` makes the frame with `addi sp, sp, -16`. A caller had `sp = 0x03FFFFF0`. What is `sp` when `twice_add` returns, after its `addi sp, sp, 16`? Type it in hex, as `0x03FFFFE0` is written.

= 0x03FFFFF0
= 03FFFFF0
hint: The frame is removed by the matching `addi`.
hint: `-16` then `+16` cancel out.

> Every function must give `sp` back unchanged: the `-16` at the start and the `+16` at the end cancel. That is what the `s11` check in the code boxes tests.
```

```quiz
In `twice_add`, what happens to the value in `s0` that the *caller* had, and why?

- [ ] It is lost, because `twice_add` uses `s0` for its own value, as any function is allowed to do. :: A function may use an `s` register only if it restores it. Otherwise the caller's value, which it was promised would come back, would be lost.
- [ ] It stays in `s0` the whole time, because `s` registers are never changed by any function. :: `twice_add` does write `s0`. The registers are protected by the function saving and restoring them, not by hardware.
- [ ] It is copied into `ra`, so that the final `ret` can bring it back to the caller's code. :: `ra` holds the return address, nothing else. Using it for `s0` would send `ret` to the wrong place.
- [x] It is stored at 8(sp) at the start and loaded back before `ret`.

> `s0` is the caller's promise: it must come back unchanged. `twice_add` keeps the promise by saving it in its frame (`sw s0, 8(sp)`) and loading it back (`lw s0, 8(sp)`).
```

## Recap

- Compilers emit the patterns of Module 5: branch around an `if` body on the opposite test, test loops at the top, and pick signed or unsigned branches from the C types.
- A pointer is an address in a register, and a C array in memory is walked with `lw`/`sw` and offsets of `4 * i`.
- A function that calls saves `ra` and any `s` register it uses in its frame, and a value needed after a call goes in an `s` register.
- Read-only data (`const` globals, string literals) lives in `.rodata`. Locals live on the stack.
