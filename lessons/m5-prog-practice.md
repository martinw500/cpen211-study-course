# Course practice: programs and printing

Questions from the course's own material, plus new ones, on everything in this unit: the parts of a program, exit, printing with `write`, loops that print and nested loops. Take your time and use the hints.

## Official questions

```quiz
From Lab 8: "What is the purpose of the .ascii line?" Here is the line from the hello program of Lecture 14: `mystring: .ascii "Hello world!\n"`.

- [ ] It prints the text on the screen when the program starts running, before the first instruction. :: A directive never prints. Printing needs the `write` call with `ecall`.
- [ ] It stores the text and adds a 0 byte at the end, as C does. :: That is `.asciz`. `.ascii` adds nothing, which is why the program has to tell `write` the length itself.
- [ ] It gives the number 13 a name, so the length can be written once. :: That is what `.equ` does, and `.ascii` makes memory, not a name for a number.
- [x] It stores the text's bytes in memory under the label `mystring`, with no 0 byte at the end.

> `.ascii` is a data directive: it puts the characters in memory, and the label `mystring` gives you their address (`la a1, mystring`). There is no terminator, so `a2` has to be the length.
```

```quiz
From Lab 8: "List all of the labels used in this program." Here is the hello program from Lecture 14 (Oct 27). Which of these names are labels? Select all.

~~~asm
.equ LX_WRITE, 64
.equ LX_EXIT, 93

.global _start
.text
_start: li   a0, 1
        la   a1, mystring
        li   a2, 13
        li   a7, LX_WRITE
        ecall
        li   a0, 0
        li   a7, LX_EXIT
        ecall
.data
mystring: .ascii "Hello world!\n"
~~~

- [x] `_start`
- [x] `mystring`
- [ ] `LX_WRITE` :: A label is a name followed by a colon that marks an address. `LX_WRITE` is a name for the number 64 given by `.equ`, so it is a constant, not a label.
- [ ] `LX_EXIT` :: Also a name for a number (93) from `.equ`. Nothing sits at an address with that name.
- [ ] `.text` and `.data` :: These are directives that start a section. They are not names you can jump to or load with `la`.

> The two labels are `_start` (the address of the first instruction) and `mystring` (the address of the first byte of the text). Each has a colon after it where it is defined.
```

```quiz
Based on Lecture 14 (Oct 27), slides 18 to 23, where the array-sum program grows step by step. Here are four changes the lecturer made. Put them in the order he made them. Type the four letters with no spaces.

(A) Replace the number 93 by a name made with `.equ LX_EXIT, 93`.
(B) End the program with an exit: `li a0, 0`, `li a7, 93`, `ecall` (it used to end in `done: j done`).
(C) Move the array out of the code into a `.data` section, and load its address with `la`.
(D) Mark where the program starts with `.global _start` and `_start:`.

= CDBA
hint: The program must first have its data in `.data` and its code in `.text`.
hint: Then the program needs a start. The lecturer only fixes the ending after that, and tidies the magic number last.

> C, D, B, A. First the data goes into its own section (slide 18), then the program gets a start (slide 19), then a graceful exit (slide 20), then the magic number 93 gets a name (slide 21). The exit with a plain 93 comes before the name for it, because the tidying can only happen once the line exists.
```

```code
title: The biggest number in the array
lang: riscv
mode: program
hint: Keep the biggest so far in `s0`. Start it at the first element, or at a very small number.
hint: For each word `t2`, if `t2` is not bigger than `s0`, skip the update. Branch on the opposite: `ble t2, s0, skip`, then `mv s0, t2`, then `skip:`.
hint: Loop body: `lw t2, 0(t5)`, `ble t2, s0, skip`, `mv s0, t2`, `skip:`, `addi t5, t5, 4`, `addi t3, t3, -1`, `j loop`.
Based on Lecture 14 (Oct 27). The lecture sums the array `5, 3, -6, 19, 8, 12`. Here is the same array, but find its **largest** number instead and leave it in `s0` (the answer is 19). The setup and the exit are given. Write the loop body. The first element is already in `s0`, so `s0` starts out as the best so far.

~~~starter
.equ N, 6
.equ LX_EXIT, 93

.global _start
.text
_start:
  la   t5, A
  lw   s0, 0(t5)
  li   t3, N
loop:
  beq  t3, zero, done
  # compare the word at t5 with s0, then move on
  j    done
done:
  li   a0, 0
  li   a7, LX_EXIT
  ecall

.data
A: .word 5, 3, -6, 19, 8, 12
~~~
~~~check
expect s0 = 19
expect exited = yes
~~~
~~~solution
.equ N, 6
.equ LX_EXIT, 93

.global _start
.text
_start:
  la   t5, A
  lw   s0, 0(t5)
  li   t3, N
loop:
  beq  t3, zero, done
  lw   t2, 0(t5)
  ble  t2, s0, skip
  mv   s0, t2
skip:
  addi t5, t5, 4
  addi t3, t3, -1
  j    loop
done:
  li   a0, 0
  li   a7, LX_EXIT
  ecall

.data
A: .word 5, 3, -6, 19, 8, 12
~~~
```

```code
title: A second, different message
lang: riscv
mode: program
hint: Each message needs its own label in `.data` and its own length. Count the new line.
hint: Print the first message, then set `a0` back to 1 before the second `ecall`.
hint: Two prints of `li a0, 1`, `la a1, <label>`, `li a2, <length>`, `li a7, 64`, `ecall`. `"Good morning\n"` is 13 bytes and `"Time to study"` is 13 too (no new line).
Based on Lab 8 Part A, step 2's last bullet ("print a second (different) message after the first message"). Write the whole program from `_start`: print `Good morning` and a new line, then print `Time to study` with **no** new line after it, then exit with code 0. Use these two strings, and give each its own label. Use `.equ` names for 64 and 93.

~~~starter
.global _start
.text
_start:
~~~
~~~check
expect out = Good morning\nTime to study
expect exited = yes
expect a0 = 0
~~~
~~~solution
.equ LX_WRITE, 64
.equ LX_EXIT, 93

.global _start
.text
_start:
  li   a0, 1
  la   a1, first
  li   a2, 13
  li   a7, LX_WRITE
  ecall

  li   a0, 1
  la   a1, second
  li   a2, 13
  li   a7, LX_WRITE
  ecall

  li   a0, 0
  li   a7, LX_EXIT
  ecall

.data
first:  .ascii "Good morning\n"
second: .ascii "Time to study"
~~~
```

## New questions

```quiz
A function receives `x` in `a0`. It must print a message and then return `x + 1`. Which version works?

- [x] First `mv t0, a0`. Do the `write` `ecall`. Then `addi a0, t0, 1`, then `ret`.
- [ ] Do the `write` `ecall`, then add one with `addi a0, a0, 1` to the x that is still in it, then `ret`. :: After the `ecall`, `a0` holds the byte count, not `x`, so you would return the message length plus 1.
- [ ] Set `a0` to 1 for the screen, do the `ecall`, then `addi a0, a0, 1`. :: The 1 you loaded for the screen was `a0`'s only copy of `x`. It is gone before the `ecall` even starts.
- [ ] Any of them, since `ecall` never changes a register. :: `ecall` returns its answer in `a0`, so it does change it.

> `x` lives in `a0`, the register `write` uses and then overwrites. Copy `x` to a `t` register first. The `t` registers survive the call, so the copy is still there afterwards.
```

```code
title: Print a number as two digits
lang: riscv
hint: Tens digit is `n / 10` and ones digit is `n % 10`. RISC-V has `div` and `rem` ([Multiply, divide and remainder](#/m5-rv-4)).
hint: Turn each digit into its character with `'0'`, store the tens digit at `buf` and the ones digit at `buf + 1`, then write 2 bytes.
hint: `li t0, 10`, `div t1, a0, t0`, `rem t2, a0, t0`, `addi t1, t1, '0'`, `addi t2, t2, '0'`, `la t3, buf`, `sb t1, 0(t3)`, `sb t2, 1(t3)`, then `li a0, 1`, `mv a1, t3`, `li a2, 2`, `li a7, 64`, `ecall`, `ret`.
Write `print2(n)` for n from 0 to 99. It prints `n` as exactly two digits with no new line (7 is printed as `07`). Space for two bytes is given.

~~~starter
print2:
  ret

.data
buf: .word 0
~~~
~~~check
case: print2(42)
  li a0, 42
  call print2
expect out = 42
case: print2(7) = 07
  li a0, 7
  call print2
expect out = 07
case: print2(0) = 00
  li a0, 0
  call print2
expect out = 00
case: print2(99)
  li a0, 99
  call print2
expect out = 99
case: print2(10)
  li a0, 10
  call print2
expect out = 10
~~~
~~~solution
print2:
  li   t0, 10
  div  t1, a0, t0
  rem  t2, a0, t0
  addi t1, t1, '0'
  addi t2, t2, '0'
  la   t3, buf
  sb   t1, 0(t3)
  sb   t2, 1(t3)
  li   a0, 1
  mv   a1, t3
  li   a2, 2
  li   a7, 64
  ecall
  ret

.data
buf: .word 0
~~~
```

```code
title: One byte short
lang: riscv
mode: program
hint: Count the bytes of `"Welcome!\n"`: Welcome! is 8 characters, plus the new line.
hint: The length in `a2` for the first message is 8, which leaves out the new line. A `|` follows, so a missing new line shows up.
hint: Change `li a2, 8` to `li a2, 9`.
This program prints `Welcome!` and a new line, then a `|`. The output is missing the new line between them, because the length is wrong. Find the one line to change.

~~~starter
.equ LX_WRITE, 64
.equ LX_EXIT, 93

.global _start
.text
_start:
  li   a0, 1
  la   a1, msg
  li   a2, 8
  li   a7, LX_WRITE
  ecall

  li   a0, 1
  la   a1, bar
  li   a2, 1
  li   a7, LX_WRITE
  ecall

  li   a0, 0
  li   a7, LX_EXIT
  ecall

.data
msg: .ascii "Welcome!\n"
bar: .ascii "|"
~~~
~~~check
expect out = Welcome!\n|
expect exited = yes
~~~
~~~solution
.equ LX_WRITE, 64
.equ LX_EXIT, 93

.global _start
.text
_start:
  li   a0, 1
  la   a1, msg
  li   a2, 9
  li   a7, LX_WRITE
  ecall

  li   a0, 1
  la   a1, bar
  li   a2, 1
  li   a7, LX_WRITE
  ecall

  li   a0, 0
  li   a7, LX_EXIT
  ecall

.data
msg: .ascii "Welcome!\n"
bar: .ascii "|"
~~~
```

```quiz
A student's `dashes(n)` prints n dashes in a row with a loop and then writes a new line. It is right for n = 3, but `dashes(0)` prints a blank line, and the lab wants nothing. Where is the most likely cause?

- [ ] The loop counter is not copied out of `a0` before the first `write`, so it is replaced by the byte count. :: That mistake gives the wrong number of dashes. It does not print an extra new line when n is 0.
- [ ] The dash was written with the wrong length in `a2`. :: A wrong length changes how many bytes each dash write sends. It cannot add a blank line for n = 0.
- [x] The new-line `write` comes after the loop with no check on `n`, so it runs even for n = 0.
- [ ] `write` adds a new line by itself when it has nothing else to print. :: `write` sends exactly the bytes you point at and never adds any.

> The new line must be guarded by the input, as in `laughter` ([Printing in a loop](#/m5-prog-3)): keep a copy of `n` and skip the new-line `write` when it is 0.
```
