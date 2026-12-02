# Review: branches, programs and functions

By the end of this lesson you can choose signed or unsigned branches on purpose, keep your own values safe across `write` and across calls, draw the stack a function leaves behind, and write a function that calls a helper under the full calling convention.

## Step 1: One unsigned test for both ends

`blt` reads two registers as signed numbers and `bltu` as unsigned ones ([Less than: signed and unsigned comparisons](#/m5-br-2)). A negative number read as unsigned is huge, and that can be useful.

```quiz
An array has n = 10 words. A guard tests the index with one branch, `bltu t0, a1, ok`, where `t0` = i and `a1` = n = 10, and anything that does not jump to `ok` is rejected. What happens for i = -1 and for i = 10?

- [x] Both are rejected: -1 is 0xFFFFFFFF, not below 10.
- [ ] -1 is accepted, because -1 is less than 10, and 10 is rejected. :: Only a signed compare calls -1 less than 10. `bltu` reads -1 as 0xFFFFFFFF, a huge number.
- [ ] -1 is rejected, but 10 is accepted, because the compare uses `<=`. :: `bltu` is strictly "less than". 10 is not less than 10, so it is rejected.
- [ ] Both are accepted, because a branch tests the signs of both numbers first. :: A branch only compares the two bit patterns. It has no separate sign test.

> A negative index and an index past the end both fail `i < n` as unsigned numbers, so one `bltu` guards both ends. With signed `blt` you would need a second test for i < 0.
```

```code
title: A guarded array read
lang: riscv
hint: Press Check. The starter reads the array without testing the index.
hint: Test `i` against `n` before any address is made. Use a branch that treats i = -1 as a huge number, so one test covers both ends.
hint: `bgeu a2, a1, bad`, then `slli t0, a2, 2`, `add t0, a0, t0`, `lw a0, 0(t0)`, `ret`. At `bad:` put `li a0, -1` and `ret`.
Write `getat`: `a0` is the address of an array of words, `a1` is its length n, and `a2` is the index i. Return the word `A[i]` in `a0`, or -1 if i is not in 0 to n - 1. A single comparison must decide it.

~~~starter
getat:
  slli t0, a2, 2
  add  t0, a0, t0
  lw   a0, 0(t0)
  ret

.data
vals: .word 10, 20, 30, 40
~~~
~~~check
case: getat(vals, 4, 2) = 30
  la a0, vals
  li a1, 4
  li a2, 2
  call getat
expect a0 = 30
case: getat(vals, 4, 0) = 10
  la a0, vals
  li a1, 4
  li a2, 0
  call getat
expect a0 = 10
case: getat(vals, 4, 3) = 40
  la a0, vals
  li a1, 4
  li a2, 3
  call getat
expect a0 = 40
case: i = n is rejected
  la a0, vals
  li a1, 4
  li a2, 4
  call getat
expect a0 = -1
case: i = -1 is rejected
  la a0, vals
  li a1, 4
  li a2, -1
  call getat
expect a0 = -1
case: an empty array rejects i = 0
  la a0, vals
  li a1, 0
  li a2, 0
  call getat
expect a0 = -1
~~~
~~~solution
getat:
  bgeu a2, a1, bad
  slli t0, a2, 2
  add  t0, a0, t0
  lw   a0, 0(t0)
  ret
bad:
  li   a0, -1
  ret

.data
vals: .word 10, 20, 30, 40
~~~
```

## Step 2: Loops that count down to 0

A loop whose test is at the bottom always runs once, so a loop that may need zero passes tests at the top ([Loops: while and for](#/m5-br-3)). Here is one that counts **down** through an array. To find the *last* negative word, start at the end, i = n - 1, and step back. The loop must stop when i drops below 0, and that happens at i = -1. Two things follow. The test must be signed, because as an unsigned number -1 is 0xFFFFFFFF, the biggest index there is. And when n = 0 the first i is already -1, so the test must come before the first load.

```text
n = 3:   i = 2, 1, 0, then -1 -> stop     three loads
n = 0:   i = -1 -> stop at once           no load at all
```

```code
title: The last negative word
lang: riscv
hint: Press Check. Start with i = n - 1 in a `t` register, and put the test at the top of the loop, before any load.
hint: Leave when i < 0, with a signed branch: that one test covers the end (i = -1 after A[0]) and n = 0. If you see -99, your loop read the word just before the array.
hint: `addi t0, a1, -1`, `lnloop:`, `blt t0, zero, lnnone`, `slli t1, t0, 2`, `add t1, a0, t1`, `lw t2, 0(t1)`, `blt t2, zero, lnfound`, `addi t0, t0, -1`, `j lnloop`. At `lnnone:` return 0; at `lnfound:` return `t2`.
Write `lastneg`: `a0` is the address of an array of words and `a1` is n (0 or more). Return the last negative word among the first n (the one with the highest index), or 0 if there is none. Scan from the end and stop at the first negative you find. The word just before `vals` is -99 on purpose: a loop that reads one word too far back will find it.

~~~starter
lastneg:
  li   a0, 0
  ret

.data
guard: .word -99
vals:  .word 5, -3, 8, -7, 2
~~~
~~~check
case: lastneg(vals, 5) = -7
  la a0, vals
  li a1, 5
  call lastneg
expect a0 = -7
case: lastneg(vals, 3) = -3
  la a0, vals
  li a1, 3
  call lastneg
expect a0 = -3
case: the only negative is A[0]
  la a0, vals
  addi a0, a0, 4
  li a1, 1
  call lastneg
expect a0 = -3
case: lastneg(vals, 1) = 0, no negatives
  la a0, vals
  li a1, 1
  call lastneg
expect a0 = 0
case: lastneg(vals, 0) = 0, no loads
  la a0, vals
  li a1, 0
  call lastneg
expect a0 = 0
~~~
~~~solution
lastneg:
  addi t0, a1, -1         # i = n - 1
lnloop:
  blt  t0, zero, lnnone   # i < 0 (signed): nothing left
  slli t1, t0, 2
  add  t1, a0, t1
  lw   t2, 0(t1)
  blt  t2, zero, lnfound
  addi t0, t0, -1
  j    lnloop
lnnone:
  li   a0, 0
  ret
lnfound:
  mv   a0, t2
  ret

.data
guard: .word -99
vals:  .word 5, -3, 8, -7, 2
~~~
```

One more loop to read, from the printed solutions of the textbook. Question 6.5 asks:

*From DDCA Question 6.5: "Write a RISC-V assembly language program to reverse the bits in a register. Use as few instructions as possible."*

This is the printed solution (it assembles, and it is the textbook's own, not ours):

```text
reverseBits:
  addi t1, zero, 31    # t1 = 31
  addi t2, zero, 0     # t2 = 0
  addi t3, zero, 0     # t3 = 0
L7:
  beq  t1, zero, done3 # if t1 = 0, done
  srl  t0, a0, t1      # t0 = a0 >> t1
  andi t0, t0, 1       # isolate lsb of t0
  sll  t0, t0, t2      # t0 = t0 << t2
  or   t3, t3, t0      # combine bits
  addi t1, t1, -1      # t1--
  addi t2, t2, 1       # t2++
  j    L7              # repeat the loop
done3:
  add  a0, t3, zero    # set a0 equal to its reversed self
  jr   ra              # return
```

`t1` is the bit being read (the loop reads bit t1 of the input) and `t2` is where it goes.

```quiz
Predict what this printed solution returns for `a0` = 0x00000003 (bits 0 and 1 set). Type 8 hex digits, no `0x`.

= 40000000
= 0x40000000
hint: Each pass reads bit t1 and puts it at position t2. List the pairs: (31, 0), (30, 1), ... Which pair moves bit 1?
hint: Bit 1 goes to position 30. Is bit 0 ever read? The loop leaves as soon as t1 is 0, before reading.

> The loop reads bits 31 down to 1 and never reads bit 0, because it leaves when t1 reaches 0 before the body runs. Bit 1 goes to bit 30 and is kept, so 0x00000003 gives 0x40000000. The correct answer would be 0xC0000000. A loop that must handle every bit has to run its body once more, or test the count at the bottom after the last bit.
```

## Step 3: Printing, and what `write` takes from you

Linux `write` returns the number of bytes it wrote in `a0`, so the value you had there is gone ([Printing with the write system call](#/m5-prog-2)). A value you need after printing has to live somewhere `write` does not touch.

```code
title: Print, but give back what you were given
lang: riscv
hint: Press Check. The function prints, but what is in `a0` when it returns?
hint: Copy `a0` into a `t` register before the `ecall` code overwrites it, and copy it back before `ret`.
hint: `mv t0, a0` as the first line and `mv a0, t0` just before `ret`.
Write `echo`: it prints `ok` and a new line, then returns its own argument unchanged in `a0`.

~~~starter
echo:
  li a0, 1
  la a1, okmsg
  li a2, 3
  li a7, 64
  ecall
  ret

.data
okmsg: .ascii "ok\n"
~~~
~~~check
case: echo(7) prints and returns 7
  li a0, 7
  call echo
expect out = ok\n
expect a0 = 7
case: echo(-2) returns -2
  li a0, -2
  call echo
expect a0 = -2
~~~
~~~solution
echo:
  mv t0, a0
  li a0, 1
  la a1, okmsg
  li a2, 3
  li a7, 64
  ecall
  mv a0, t0
  ret

.data
okmsg: .ascii "ok\n"
~~~
```

`echo` is a leaf function (it calls nothing), so a `t` register is a fine place to keep a value. The next task has a function that calls another. The convention lets the called function change any `t` register, and `call` itself overwrites `ra`, so the caller needs a safer place: an `s` register, saved on the stack first.

You write two functions here. `showd` prints one digit and nothing else. `sumdiff(a, b)` prints the digit of a + b, then the digit of a - b, then a new line, by calling `showd` twice. The inputs keep a + b and a - b below 10 and not negative. A new line after the second digit, and none anywhere else, is what the marker checks.

```code
title: Two digits and a new line
lang: riscv
hint: Press Check. Both functions are empty. Start with showd: put the digit plus `'0'` in a byte on the stack, then `write` it.
hint: `sumdiff` needs a and b after the first call, and `showd` overwrites `a0` (and `write` changes it again). Keep them in `s0` and `s1`, and save `ra`, `s0` and `s1` on the stack first.
hint: `showd`: `addi sp, sp, -4`, `addi t0, a0, '0'`, `sb t0, 0(sp)`, `li a0, 1`, `mv a1, sp`, `li a2, 1`, `li a7, 64`, `ecall`, `addi sp, sp, 4`, `ret`. `sumdiff`: save 3 registers, `mv s0, a0`, `mv s1, a1`, `add a0, s0, s1`, `call showd`, `sub a0, s0, s1`, `call showd`, write `nl`, restore, `ret`.
Write `showd` (`a0` is a digit from 0 to 9; print its character, with no new line) and `sumdiff` (`a0` = a, `a1` = b; print the digit of a + b, the digit of a - b, and one new line). The caller's `s0`, `s1` and `sp` must come back unchanged. Keep a and b in `s` registers: a `t` register would pass here only because your own `showd` happens not to touch it.

~~~starter
showd:
  ret

sumdiff:
  ret

.data
nl: .ascii "\n"
~~~
~~~check
case: sumdiff(5, 2) prints 73
  li a0, 5
  li a1, 2
  call sumdiff
  li a0, 1
  addi sp, sp, -4
  li t0, 124
  sb t0, 0(sp)
  mv a1, sp
  li a2, 1
  li a7, 64
  ecall
  addi sp, sp, 4
expect out = 73\n|
case: sumdiff(4, 4) prints 80
  li a0, 4
  li a1, 4
  call sumdiff
  li a0, 1
  addi sp, sp, -4
  li t0, 124
  sb t0, 0(sp)
  mv a1, sp
  li a2, 1
  li a7, 64
  ecall
  addi sp, sp, 4
expect out = 80\n|
case: sumdiff(0, 0) prints 00
  li a0, 0
  li a1, 0
  call sumdiff
  li a0, 1
  addi sp, sp, -4
  li t0, 124
  sb t0, 0(sp)
  mv a1, sp
  li a2, 1
  li a7, 64
  ecall
  addi sp, sp, 4
expect out = 00\n|
case: s registers survive
  li s0, 5
  li s1, 6
  li a0, 3
  li a1, 1
  call sumdiff
expect s0 = 5
expect s1 = 6
case: sp is restored
  mv s11, sp
  li a0, 3
  li a1, 1
  call sumdiff
  sub a1, sp, s11
expect a1 = 0
~~~
~~~solution
showd:
  addi sp, sp, -4
  addi t0, a0, '0'
  sb   t0, 0(sp)
  li   a0, 1
  mv   a1, sp
  li   a2, 1
  li   a7, 64
  ecall
  addi sp, sp, 4
  ret

sumdiff:
  addi sp, sp, -12
  sw   ra, 8(sp)
  sw   s0, 4(sp)
  sw   s1, 0(sp)
  mv   s0, a0
  mv   s1, a1
  add  a0, s0, s1
  call showd
  sub  a0, s0, s1
  call showd
  li   a0, 1
  la   a1, nl
  li   a2, 1
  li   a7, 64
  ecall
  lw   ra, 8(sp)
  lw   s0, 4(sp)
  lw   s1, 0(sp)
  addi sp, sp, 12
  ret

.data
nl: .ascii "\n"
~~~
```

## Step 4: Who saves what, and where it sits

A function may change `t` and `a` registers freely, and `ra`, but it must give the `s` registers and `sp` back as it found them ([Who may change which register: the calling convention](#/m5-fn-2)). Anything it overwrites and has to give back goes on the stack for the duration ([The stack](#/m5-fn-3)).

```quiz
Which registers must `mid` save on the stack and restore before it returns? Select all.

~~~asm
mid:
  mv   s1, a0
  call helper
  add  s2, s1, a0
  slli t0, s2, 1
  mv   a0, t0
  ret
~~~

- [ ] `t0`, because `mid` uses it and `helper` may use it too. :: `t` registers are the caller's to lose. `mid` may change `t0` without saving it, and no caller expects it back.
- [x] `s1`: `mid` writes it, and its caller wants it back.
- [x] `s2`, for the same reason as `s1`.
- [x] `ra`, because `call helper` overwrites it.
- [ ] `a0`, because it holds the result. :: `a0` is how the answer goes back. Saving and restoring it would put the old argument back in place of the result.

> The rule: a function gives back the `s` registers it uses, `sp`, and the `ra` it was called with. `mid` writes `s1` and `s2` and calls another function, so it saves `s1`, `s2` and `ra`. It can use `t0` and `a0` freely.
```

```quiz
`sp` = 0x2000 when `top` is called. `top` runs `addi sp, sp, -12`, `sw ra, 8(sp)`, `sw s0, 4(sp)`, `sw s1, 0(sp)`, and then `call helper`. The first line of `helper` is `addi sp, sp, -8`. What is `sp` (hex, 4 digits, no `0x`) inside `helper` after that line?

= 1FEC
= 0x1FEC
hint: The stack grows downwards. After `top`'s own `addi`, `sp` is 0x2000 minus 12.
hint: 0x2000 - 12 = 0x1FF4, then subtract 8 more.

> `top`'s frame is 12 bytes, from 0x1FF4 up to 0x1FFF: ra at 0x1FFC, s0 at 0x1FF8, s1 at 0x1FF4. `helper` moves `sp` 8 lower, to 0x1FF4 - 8 = 0x1FEC, and its frame sits below `top`'s without touching it.
```

## Step 5: Put it together: reverse the words of a sentence

A sentence is a null-terminated string of words separated by single spaces. Question 6.3 asks:

*From DDCA Question 6.3: "You are given an array that holds a sentence in a null-terminated string. Write a RISC-V assembly language program to reverse the words in the sentence and store the new sentence back in the array."*

Plan: reverse the whole string, so "one two three" becomes "eerht owt eno", then reverse each word back in place: "three two one". Reversing a range of bytes is a job for a helper, `revrange`, which is given. It takes the address of the first byte in `a0` and of the last in `a1`, and it moves `a0` and `a1` toward each other while it works. Like the `sq` in [Functions that call functions](#/m5-fn-4), it ends by wiping every `t` register, which the convention allows any function to do.

```quiz
`revwords` scans with a pointer. When the pointer reaches the space after a word, it calls `revrange` on that word, and after the call it needs the pointer again, to carry on from the space. Where should the pointer be kept?

- [ ] In `a1`, because `a1 = pointer - 1` was passed in and the helper hands it back. :: `revrange` moves `a1` as it walks, so it ends up in the middle of the word, not at its end.
- [x] In `s1`, saved on the stack at the start of `revwords` and restored at the end.
- [ ] In `t3`, because `revrange` does all its swapping with `t0` and `t1`. :: Its last lines wipe every `t` register, and the convention lets any function do that.
- [ ] In `ra`, because a return address is already a pointer into memory. :: `call` writes the return address into `ra`, so the pointer would be gone, and `ret` would jump into the string.

> The pointer has to survive a call, so it goes in an `s` register. A function may use one only if it saves the caller's copy on the stack first and gives it back at the end.
```

```code
title: Question 6.3: reverse the words
lang: riscv
hint: Press Check. `revwords` is empty, so nothing is reversed. Build it in pieces: find the end of the string, `call revrange` on the whole string, then walk the string and call `revrange` on each word.
hint: Save `ra`, `s0`, `s1`, `s2` first. Keep the word start in `s2` and a scanning pointer in `s1`. When `lbu` finds a space (32) or the 0, the word is `s2` to `s1 - 1`.
hint: Whole string first: scan with `t0` until the 0, then `a0` = start, `a1` = `t0 - 1`. Then loop: `lbu t0, 0(s1)` (read it again after every call), `beqz` to the last word, `li t1, 32`, `beq` to the space case. In both cases `mv a0, s2`, `addi a1, s1, -1`, `call revrange`. After a space, `addi s1, s1, 1` and `mv s2, s1`.
Write `revwords`: `a0` is the address of the string. Reverse the order of its words in place. Words are separated by single spaces, and the empty string and one-word strings must work. Use `revrange` as given.

~~~starter
revwords:
  ret

# revrange(a0 = address of first byte, a1 = address of last byte)
# reverses those bytes in place; changes a0, a1 and every t register
revrange:
rrloop:
  bgeu a0, a1, rrdone
  lbu  t0, 0(a0)
  lbu  t1, 0(a1)
  sb   t1, 0(a0)
  sb   t0, 0(a1)
  addi a0, a0, 1
  addi a1, a1, -1
  j    rrloop
rrdone:
  li   t0, -1         # a stand-in for any function: it wipes every t register
  li   t1, -1
  li   t2, -1
  li   t3, -1
  li   t4, -1
  li   t5, -1
  li   t6, -1
  ret

.data
sent3: .asciz "one two three"
sent1: .asciz "hello"
sent4: .asciz "to be or not"
sent0: .asciz ""
sentL: .asciz "reverse these letters"
~~~
~~~check
case: three words
  la a0, sent3
  call revwords
  la a1, sent3
  li a0, 1
  li a2, 13
  li a7, 64
  ecall
expect out = three two one
case: four words
  la a0, sent4
  call revwords
  la a1, sent4
  li a0, 1
  li a2, 12
  li a7, 64
  ecall
expect out = not or be to
case: long words
  la a0, sentL
  call revwords
  la a1, sentL
  li a0, 1
  li a2, 21
  li a7, 64
  ecall
expect out = letters these reverse
case: one word is unchanged
  la a0, sent1
  call revwords
  la a1, sent1
  li a0, 1
  li a2, 5
  li a7, 64
  ecall
expect out = hello
case: the empty string stays empty
  la a0, sent0
  call revwords
  li a0, 1
  addi sp, sp, -4
  li t0, 124
  sb t0, 0(sp)
  mv a1, sp
  li a2, 1
  li a7, 64
  ecall
  addi sp, sp, 4
expect out = |
case: s registers survive
  li s0, 5
  li s1, 6
  li s2, 7
  la a0, sent3
  call revwords
expect s0 = 5
expect s1 = 6
expect s2 = 7
case: sp is restored
  mv s11, sp
  la a0, sent4
  call revwords
  sub a1, sp, s11
expect a1 = 0
~~~
~~~solution
revwords:
  addi sp, sp, -16
  sw   ra, 12(sp)
  sw   s0, 8(sp)
  sw   s1, 4(sp)
  sw   s2, 0(sp)
  mv   s0, a0           # start of the string
  mv   t0, a0
rwend:
  lbu  t1, 0(t0)
  beqz t1, rwfound
  addi t0, t0, 1
  j    rwend
rwfound:
  mv   a0, s0
  addi a1, t0, -1       # last byte
  call revrange         # whole string backwards
  mv   s2, s0           # start of the current word
  mv   s1, s0           # scanning pointer
rwscan:
  lbu  t0, 0(s1)
  beqz t0, rwlast
  li   t1, 32
  beq  t0, t1, rwspace
  addi s1, s1, 1
  j    rwscan
rwspace:
  mv   a0, s2
  addi a1, s1, -1
  call revrange         # this word forwards again
  addi s1, s1, 1
  mv   s2, s1
  j    rwscan
rwlast:
  mv   a0, s2
  addi a1, s1, -1
  call revrange
  lw   ra, 12(sp)
  lw   s0, 8(sp)
  lw   s1, 4(sp)
  lw   s2, 0(sp)
  addi sp, sp, 16
  ret

# revrange(a0 = address of first byte, a1 = address of last byte)
# reverses those bytes in place; changes a0, a1 and every t register
revrange:
rrloop:
  bgeu a0, a1, rrdone
  lbu  t0, 0(a0)
  lbu  t1, 0(a1)
  sb   t1, 0(a0)
  sb   t0, 0(a1)
  addi a0, a0, 1
  addi a1, a1, -1
  j    rrloop
rrdone:
  li   t0, -1         # a stand-in for any function: it wipes every t register
  li   t1, -1
  li   t2, -1
  li   t3, -1
  li   t4, -1
  li   t5, -1
  li   t6, -1
  ret

.data
sent3: .asciz "one two three"
sent1: .asciz "hello"
sent4: .asciz "to be or not"
sent0: .asciz ""
sentL: .asciz "reverse these letters"
~~~
```

## Recap

- `bltu` with a negative index reads it as a huge number, so one unsigned test guards both ends of an array. A loop counting an index down to 0 leaves at i = -1, so it needs a signed test, at the top.
- A textbook solution can have a bug too. Predict what it does for a tiny input: the printed `reverseBits` never reads bit 0.
- `write` returns its byte count in `a0`, a called function may change any `t` register, and `call` overwrites `ra`, so values that must survive a call go in `s` registers.
- A function saves exactly the `s` registers it uses plus `ra` if it calls anything, and restores them and `sp` before `ret`.
- Each frame sits below the caller's, and the helper's frame starts where the caller's `sp` ended.
