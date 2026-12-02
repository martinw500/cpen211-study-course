# Printing in a loop

By the end of this lesson you can print something N times with a loop whose counter survives the `ecall`s, and make N = 0 print nothing at all, not even a new line.

## Step 1: Which registers survive an `ecall`?

[Printing with the write system call](#/m5-prog-2) showed that `write` puts the byte count in `a0`. Everything else you set up stays as it was: Linux only hands back an answer in `a0`. A loop that prints needs a counter, and the counter has to live in a register that the `ecall` does not touch.

```text
 t0..t6   not touched by write: your counters and scratch values
 a0       overwritten by write (the byte count)
 a1, a2, a7   unchanged in practice, but they are the registers you set up
              for each call, so treat them as "set again every time"
```

A function receives its input in `a0` too ([RISC-V registers and your first instructions](#/m5-rv-1)). So the first thing a printing function does is copy the input into a `t` register:

```asm
laugh:
  mv   t0, a0         # t0 = n; from now on a0 is free to change
```

Lab 8 Part B puts the same advice in a line: "Use a loop, storing the loop count and the loop end value in the t registers." Here is a worked example: a loop that prints `-` three times, with the counter `t0` going 3, 2, 1 down to 0.

```asm
  li   t0, 3
loop:
  beqz t0, done         # t0 == 0: stop
  li   a0, 1            # set up the call again every time round
  la   a1, dash
  li   a2, 1
  li   a7, 64
  ecall                 # a0 is now 1 (one byte written); t0 is still 3
  addi t0, t0, -1       # t0 = 2, then 1, then 0
  j    loop
done:
```

Trace: t0 = 3, print, t0 = 2. Print, t0 = 1. Print, t0 = 0. The test at the top sees 0 and jumps to `done`: three dashes. The loop is from [Loops: while and for](#/m5-br-3).

```quiz
A function `laugh(n)` receives `n` in `a0` and prints "ho" n times. Where should it keep its counter?

- [ ] In `a0`, since `n` is already there and the loop can count it down. :: The first `ecall` replaces `a0` with 2 (the bytes written), so the counter would restart from 2 every time round.
- [ ] In `a7`, because that register is free to use once the service number has been set up. :: `a7` has to hold 64 for every call. You would have to reload it, and it would no longer be a counter.
- [ ] Nowhere: the CPU remembers how many times `ecall` ran. :: A CPU keeps no such count. A loop count is a number in a register that your own instructions change.
- [x] In a `t` register such as `t0`, copied from `a0` before the first `ecall`.

> The counter must be a register that nothing else writes. `t0` to `t6` are exactly that. The input `n` is copied out of `a0` before the first `ecall`.
```

```code
title: Print "ho" n times
lang: riscv
hint: Copy `n` out of `a0` first, then loop while the copy is not 0.
hint: Inside the loop set `a0` to 1, `a1` to the address of `ho`, `a2` to 2 and `a7` to 64 every time, then `ecall` and count down.
hint: `mv t0, a0`, `loop:`, `beqz t0, done`, `li a0, 1`, `la a1, ho`, `li a2, 2`, `li a7, 64`, `ecall`, `addi t0, t0, -1`, `j loop`, `done:`, `ret`.
Based on Lab 8 step 6, as a smaller piece (only the loop; no new line, no exit): write `laugh(n)`, which prints `ho` n times with no new line. `n` arrives in `a0`. The string is given. For n = 0 the check prints a `|` after your function, so even a stray new line would show.

~~~starter
laugh:
  ret

.data
ho: .ascii "ho"
~~~
~~~check
case: laugh(3)
  li a0, 3
  call laugh
expect out = hohoho
case: laugh(1)
  li a0, 1
  call laugh
expect out = ho
case: laugh(0) prints nothing
  li a0, 0
  call laugh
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
~~~
~~~solution
laugh:
  mv   t0, a0
loop:
  beqz t0, done
  li   a0, 1
  la   a1, ho
  li   a2, 2
  li   a7, 64
  ecall
  addi t0, t0, -1
  j    loop
done:
  ret

.data
ho: .ascii "ho"
~~~
```

## Step 2: A new line only when something was printed

Say each laugh should end its line: `hohoho` and a new line. That is one more `write` after the loop, of the one-byte string `"\n"`. But for n = 0 there is nothing to end. A lone new line would be a blank line that was never asked for. The rule is: **new line only if n > 0**.

How do we know after the loop whether the loop ran? The counter is 0 either way. So test the **input** before the loop starts, and keep it. Copy `n` into two registers: `t0` counts down, `t1` stays.

```text
 laughter(3):  t1 = 3 (kept), t0 counts 3,2,1,0    loop printed hohoho
               t1 > 0  ->  print "\n"
 laughter(0):  t1 = 0 (kept), t0 = 0                loop printed nothing
               t1 == 0 ->  skip the new line
```

The check for this prints a `|` marker after your function. If your function printed a stray new line for n = 0, the output would be a new line then the bar, and the check would fail. (Without the marker, trailing new lines would be ignored and nobody could see the mistake.)

```quiz
A student writes `laughter(n)` as: loop printing "ho", then always one more `write` of "\n". What does `laughter(0)` print?

- [x] One new line character, which shows up as a blank line.
- [ ] Nothing, because the loop ran zero times. :: The loop printed nothing, but the new-line `write` is after the loop and runs regardless.
- [ ] `ho`, because the loop runs once before it tests. :: The loop in this lesson tests at the top, so zero means zero. The extra output comes from the write after it.
- [ ] An error, because `write` with nothing before it fails. :: `write` does not care what was printed earlier. It writes the byte you pointed at.

> The new line was added without asking "was there anything to end?". The fix is a test on the input before the final `write`.
```

```code
title: End the line only if there was one
lang: riscv
hint: Keep `n` in `t1` and count with `t0`. After the loop, test `t1`.
hint: After the loop add `beqz t1, done`, then one more `write` of the string `nl`, 1 byte.
hint: `mv t0, a0`, `mv t1, a0`, the loop as before, then `beqz t1, done`, `li a0, 1`, `la a1, nl`, `li a2, 1`, `li a7, 64`, `ecall`, `done:`, `ret`.
Change `laughter(n)` so that it prints `ho` n times and then a new line, except for n = 0, where it prints nothing at all. The loop is already written (it is your last answer).

~~~starter
laughter:
  mv   t0, a0
loop:
  beqz t0, done
  li   a0, 1
  la   a1, ho
  li   a2, 2
  li   a7, 64
  ecall
  addi t0, t0, -1
  j    loop
done:
  ret

.data
ho: .ascii "ho"
nl: .ascii "\n"
~~~
~~~check
case: laughter(3)
  li a0, 3
  call laughter
expect out = hohoho\n
case: laughter(1)
  li a0, 1
  call laughter
expect out = ho\n
case: laughter(0) prints nothing and no new line
  li a0, 0
  call laughter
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
case: laughter(2) then laughter(0) then laughter(1)
  li a0, 2
  call laughter
  li a0, 0
  call laughter
  li a0, 1
  call laughter
expect out = hoho\nho\n
~~~
~~~solution
laughter:
  mv   t0, a0
  mv   t1, a0
loop:
  beqz t0, done
  li   a0, 1
  la   a1, ho
  li   a2, 2
  li   a7, 64
  ecall
  addi t0, t0, -1
  j    loop
done:
  beqz t1, finish
  li   a0, 1
  la   a1, nl
  li   a2, 1
  li   a7, 64
  ecall
finish:
  ret

.data
ho: .ascii "ho"
nl: .ascii "\n"
~~~
```

## Step 3: Test at the top or at the bottom

There are two ways to shape a loop. **Test at the top** (what you have used) checks before every pass, including the first. **Test at the bottom** does the body first and checks afterwards:

```text
 test at the top               test at the bottom
 loop:                         loop:
   beqz t0, done                 (body: print)
   (body: print)                 addi t0, t0, -1
   addi t0, t0, -1               bgt  t0, zero, loop
   j loop                      done:
 done:
```

The bottom version has one fewer jump each time round, which is why compilers like it. But it **always runs the body once**, even when the count starts at 0. Trace n = 0 for the bottom version: the body prints once, `t0` becomes -1, `bgt -1, 0` is false, the loop ends. One "ho" was printed for n = 0. Lab 8 asks that N = 0 prints nothing, and this shape fails it.

```quiz
This function has the test at the bottom. How many times does `laugh_b(0)` print "ho"?

~~~asm
laugh_b:
  mv   t0, a0
loop:
  li   a0, 1
  la   a1, ho
  li   a2, 2
  li   a7, 64
  ecall
  addi t0, t0, -1
  bgt  t0, zero, loop
  ret
~~~

- [ ] Zero times, because n is 0 and the loop is for counting n times. :: The body is before the only test. It runs once before `bgt` is ever reached.
- [x] Once: the body runs, `t0` becomes -1, and then the test fails.
- [ ] Forever, since -1 is never equal to 0. :: This loop tests `t0 > 0`, not `t0 != 0`, so -1 stops it. (A `bne t0, zero` test would run for a very long time instead.)
- [ ] Twice, once for the body and once for the test. :: A test is not a print. Only the body prints, and it ran once.

> A bottom test needs a guard before the loop when the count can be 0: `beqz t0, done` first. Or use the top-tested shape, which has the guard built in.
```

```code
title: Guard the bottom-tested loop
lang: riscv
hint: The loop is fine for n of 1 or more. What happens for n = 0?
hint: Add a test before the loop that jumps straight to the end when the count is 0.
hint: After `mv t0, a0` add `beqz t0, done`, and put the label `done:` before `ret`.
This `laugh_b(n)` prints `ho` n times, but for n = 0 it prints one `ho`. Keep the bottom-tested loop and add one test before it so that n = 0 prints nothing.

~~~starter
laugh_b:
  mv   t0, a0
loop:
  li   a0, 1
  la   a1, ho
  li   a2, 2
  li   a7, 64
  ecall
  addi t0, t0, -1
  bgt  t0, zero, loop
  ret

.data
ho: .ascii "ho"
~~~
~~~check
case: laugh_b(2)
  li a0, 2
  call laugh_b
expect out = hoho
case: laugh_b(1)
  li a0, 1
  call laugh_b
expect out = ho
case: laugh_b(0) prints nothing
  li a0, 0
  call laugh_b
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
~~~
~~~solution
laugh_b:
  mv   t0, a0
  beqz t0, done
loop:
  li   a0, 1
  la   a1, ho
  li   a2, 2
  li   a7, 64
  ecall
  addi t0, t0, -1
  bgt  t0, zero, loop
done:
  ret

.data
ho: .ascii "ho"
~~~
```

## Step 4: Put it together

A digit is not printable until it becomes a character. The character `'0'` is 48 ([Text is bytes: ASCII and strings](#/m5-mem-3)), so the digit d becomes the character `d + '0'`. Store that byte in memory, then write it.

```quiz
`t0` holds the digit 7. Which instruction leaves the character `'7'` (ASCII 55) in `t1`, ready to store?

- [ ] `addi t1, t0, -48` :: This goes the wrong way. It would turn a character into a digit, giving -41.
- [ ] `addi t1, t0, 7` :: That is 7 + 7 = 14, a control character. The offset is the code of `'0'`, not the digit.
- [x] `addi t1, t0, '0'`
- [ ] `sb t1, 0(t0)` :: That stores something to memory. It computes no character.

> `'0'` is just the number 48, so `'0' + 7` = 55, the ASCII code of `'7'`.
```

```code
title: Count down on one line
lang: riscv
hint: Keep the counter in `t0`. The digit to print is `t0` itself, turned into a character.
hint: Each time round: `addi t1, t0, '0'`, store it with `sb t1, 0(t2)` where `t2` holds the address of `buf`, then write 1 byte.
hint: `mv t0, a0`, `loop:`, `beqz t0, done`, `addi t1, t0, '0'`, `la t2, buf`, `sb t1, 0(t2)`, `li a0, 1`, `mv a1, t2`, `li a2, 1`, `li a7, 64`, `ecall`, `addi t0, t0, -1`, `j loop`, `done:`, `ret`.
Write `countdown(n)` for n from 0 to 9. It prints the digits n, n-1, ..., 1 on one line, with no new line (for n = 4: `4321`). For n = 0 it prints nothing. A byte of space called `buf` is given.

~~~starter
countdown:
  ret

.data
buf: .word 0
~~~
~~~check
case: countdown(5)
  li a0, 5
  call countdown
expect out = 54321
case: countdown(1)
  li a0, 1
  call countdown
expect out = 1
case: countdown(9)
  li a0, 9
  call countdown
expect out = 987654321
case: countdown(0) prints nothing
  li a0, 0
  call countdown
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
~~~
~~~solution
countdown:
  mv   t0, a0
loop:
  beqz t0, done
  addi t1, t0, '0'
  la   t2, buf
  sb   t1, 0(t2)
  li   a0, 1
  mv   a1, t2
  li   a2, 1
  li   a7, 64
  ecall
  addi t0, t0, -1
  j    loop
done:
  ret

.data
buf: .word 0
~~~
```

## Recap

- Only `a0` is overwritten by `write` (with the byte count). Copy the function's input out of `a0` into a `t` register before the first `ecall`.
- Set up `a0`, `a1`, `a2` and `a7` again on every pass of a printing loop.
- To print something only when `n > 0`, keep a copy of `n` and test it after the loop. Without the test, `n = 0` prints a lone new line.
- A loop tested at the bottom always runs its body once. Add a guard before it, or test at the top.
- To print a digit, add `'0'` (48) to make the character, store the byte in memory, then write it.
