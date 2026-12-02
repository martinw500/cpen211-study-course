# Loops: while and for

```video
QfXav1X7EP8 | Assembly Programming with RISC-V: Part 3 · Gedare Bloom · 13 min
```

By the end of this lesson you can write `while` and `for` loops with the test at the top, count down to zero, and say why a loop with its test at the bottom still runs once when the count is 0.

## Step 1: `while`: a branch out, a jump back

A loop is two branches working together. Somewhere near the top, a conditional branch **leaves** the loop when the work is done. At the bottom, a `j` goes **back** to the top. A jump to an earlier label just loads the PC with an earlier address, so the same instructions run again.

From Lecture 13 (Oct 22): find the `x` where 2^x = 128.

```text
 C                                RISC-V
 int pow = 1;                       addi s0, zero, 1      s0 = pow
 int x   = 0;                       add  s1, zero, zero   s1 = x
 while (pow != 128) {               addi t0, zero, 128
   pow = pow * 2;                 while:
   x = x + 1;                       beq  s0, t0, done     leave when pow == 128
 }                                  slli s0, s0, 1        pow = pow * 2
                                    addi s1, s1, 1        x = x + 1
                                    j    while            back to the test
                                  done:
```

The C test is `!=`, so the branch tests the opposite, `==`, and leaves. Trace the first passes:

```text
 pass   at the test: pow   x     pow == 128 ?   then
  1             1          0     no             pow = 2, x = 1
  2             2          1     no             pow = 4, x = 2
  3             4          2     no             pow = 8, x = 3
  ...
  8           128          7     yes            leave: done
```

```quiz
Based on Lecture 13 (Oct 22): the same code, but the constant is 32 instead of 128 (`while (pow != 32)`). What is `x` at `done`?

- [ ] 4 :: The pow values are 1, 2, 4, 8, 16, 32. That is five doublings, not four.
- [x] 5
- [ ] 6 :: 6 would be one too many. The test sees 32 and leaves at once, before doubling again.
- [ ] The loop never finishes. :: pow passes through 32 exactly, so `beq` is taken.

> pow goes 1, 2, 4, 8, 16, 32. That is five doublings, and `x` counts them, so `x` = 5. The test sees 32 and leaves.
```

```quiz
The test is changed to `while (pow != 100)`. What happens?

- [ ] It leaves when pow reaches 64, the last power below 100, and stops there. :: Nothing in `beq s0, t0, done` asks "below". It only leaves on an exact match.
- [ ] It leaves when pow reaches 128, the first power above 100, and stops there. :: Only an exact match leaves, and 128 is not 100.
- [x] It never leaves: pow goes 64 then 128, so it skips over 100.
- [ ] The assembler refuses it, because 100 is not a power of two at all. :: The assembler does not know what the loop means. It accepts any constant.

> A loop that leaves on `==` must be certain to hit the value exactly. Doubling skips over 100, so `pow` never equals it and the loop runs forever. (The checks stop it after 2 million instructions and say "never finished".)
```

```code
title: How many doublings
lang: riscv
hint: Start `pow` at 1 and `x` at 0, then double `pow` and add 1 to `x` until `pow` equals the input.
hint: Leave with `beq` at the top of the loop and put `j while` at the bottom.
hint: `li t0, 1`, `li t1, 0`, `while:`, `beq t0, a0, done`, `slli t0, t0, 1`, `addi t1, t1, 1`, `j while`, `done:`, `mv a0, t1`, `ret`.
Write `log2`: `a0` is a power of two (1, 2, 4, 8, ...). Return the `x` where 2^x = `a0`.

~~~starter
log2:
  li a0, 0
  ret
~~~
~~~check
case: log2(1) = 0
  li a0, 1
  call log2
expect a0 = 0
case: log2(2) = 1
  li a0, 2
  call log2
expect a0 = 1
case: log2(128) = 7
  li a0, 128
  call log2
expect a0 = 7
case: log2(1024) = 10
  li a0, 1024
  call log2
expect a0 = 10
case: log2(0x40000000) = 30
  li a0, 0x40000000
  call log2
expect a0 = 30
~~~
~~~solution
log2:
  li t0, 1          # pow
  li t1, 0          # x
while:
  beq t0, a0, done  # leave when pow == the input
  slli t0, t0, 1    # pow = pow * 2
  addi t1, t1, 1    # x = x + 1
  j while           # back to the test
done:
  mv a0, t1
  ret
~~~
```

## Step 2: `for`: the same loop with four parts

A `for` loop is a `while` loop with its pieces named: **init** runs once before, the **test** runs at the top of every pass, the **body** is the work, and the **update** runs at the end of every pass. From Lecture 13 (Oct 22), the sum of 0 to 9:

```text
 for (i = 0; i != 10; i = i + 1)       addi s1, zero, 0     sum = 0
   sum = sum + i;                      add  s0, zero, zero  init: i = 0
                                       addi t0, zero, 10
                                     for:
                                       beq  s0, t0, done    test (opposite of !=)
                                       add  s1, s1, s0      body
                                       addi s0, s0, 1       update
                                       j    for             back to the test
                                     done:                   s1 = 45
```

Testing `i != 10` works here, but `i < 10` is safer: it can't be skipped over. The lecture's next example adds the powers of 2 below 101 with `bge`, the opposite of `<`:

```text
 for (i = 1; i < 101; i = i * 2)      loop:
   sum = sum + i;                       bge s0, t0, done    leave when i >= 101   (t0 = 101)
                                        add s1, s1, s0
                                        slli s0, s0, 1
                                        j loop
 i:    1   2   4   8  16  32  64  128
 sum:  1   3   7  15  31  63  127   -> 128 >= 101, leave. sum = 127.
```

```quiz
Based on Lecture 13 (Oct 22): the powers-of-2 loop, but the test is `i < 50` instead of `i < 101`. What is `sum` at the end?

= 63
hint: List the values of i that pass the test: 1, 2, 4, ... and stop before 50.
hint: i takes the values 1, 2, 4, 8, 16, 32. The next one, 64, fails.

> i is 1, 2, 4, 8, 16, 32 and then 64, which is not less than 50. 1 + 2 + 4 + 8 + 16 + 32 = 63.
```

```code
title: Powers of two below a limit
lang: riscv
hint: Start `i` at 1 and double it each pass. The sum grows by `i` while `i` is still below the limit.
hint: Leave when `i >= limit`, with `bge`, the opposite of `i < limit`.
hint: `li t0, 0`, `li t1, 1`, `loop:`, `bge t1, a0, done`, `add t0, t0, t1`, `slli t1, t1, 1`, `j loop`, `done:`, `mv a0, t0`, `ret`.
Based on Lecture 13 (Oct 22): the lecture's loop uses the limit 101. Write `pow2sum(limit)` for any limit in `a0`: return the sum of the powers of 2 that are **less than** the limit (`for (i = 1; i < limit; i = i * 2) sum = sum + i;`).

~~~starter
pow2sum:
  li a0, 0
  ret
~~~
~~~check
case: pow2sum(101) = 127
  li a0, 101
  call pow2sum
expect a0 = 127
case: pow2sum(50) = 63
  li a0, 50
  call pow2sum
expect a0 = 63
case: pow2sum(64) = 63, the limit itself is not included
  li a0, 64
  call pow2sum
expect a0 = 63
case: pow2sum(65) = 127
  li a0, 65
  call pow2sum
expect a0 = 127
case: pow2sum(1) = 0
  li a0, 1
  call pow2sum
expect a0 = 0
~~~
~~~solution
pow2sum:
  li t0, 0            # sum
  li t1, 1            # i
loop:
  bge t1, a0, done    # leave when i >= limit
  add t0, t0, t1
  slli t1, t1, 1      # i = i * 2
  j loop
done:
  mv a0, t0
  ret
~~~
```

```code
title: Sum from 1 to n
lang: riscv
hint: Initialise a total to 0 and a counter to 1. Leave when the counter goes past `n`.
hint: The loop continues while `i <= n`, so the branch that leaves tests `i > n`. Use `bgt`.
hint: `li t0, 0`, `li t1, 1`, `loop:`, `bgt t1, a0, done`, `add t0, t0, t1`, `addi t1, t1, 1`, `j loop`, `done:`, `mv a0, t0`, `ret`.
Write `sumto(n)`: `a0` is n. Return 1 + 2 + ... + n. `sumto(0)` is 0.

~~~starter
sumto:
  li a0, 0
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
case: sumto(5) = 15
  li a0, 5
  call sumto
expect a0 = 15
case: sumto(10) = 55
  li a0, 10
  call sumto
expect a0 = 55
case: sumto(100) = 5050
  li a0, 100
  call sumto
expect a0 = 5050
~~~
~~~solution
sumto:
  li t0, 0          # sum
  li t1, 1          # i
loop:
  bgt t1, a0, done  # leave when i > n
  add t0, t0, t1    # sum = sum + i
  addi t1, t1, 1    # i = i + 1
  j loop
done:
  mv a0, t0
  ret
~~~
```

## Step 3: The trap: testing at the bottom

You could put the test at the **bottom** instead, so there is no `j` and one branch both tests and loops back:

```text
 sumto:
   li  t0, 0
   li  t1, 1
 loop:
   add  t0, t0, t1        body first
   addi t1, t1, 1         update
   ble  t1, a0, loop      test last: go round again while i <= n
   mv  a0, t0
   ret
```

It is one instruction shorter per pass, but the body runs **before** anything is tested. Trace `sumto(0)`: `t0` = 0 + 1 = 1, `t1` = 2, then `2 <= 0` is false, so the loop ends. It returns **1**, not 0. A loop that tests at the bottom always runs at least once.

This is the bug Lab 8 warns about. Its step 6 says: "Make sure your program works for N=0 to 10." A loop that goes wrong at N = 0 is the most common mistake there, and the fix is a test before the loop.

```quiz
`sumto` with the test at the bottom is checked on 1, 5 and 10 and gets 1, 15 and 55: all correct. Which extra input exposes the bug?

- [ ] 100, because a bigger input fills up the loop's registers sooner. :: The loop only adds. A big n takes longer but does the same thing every pass.
- [ ] 2, because it is the first even number the loop ever sees. :: The loop treats even and odd the same. Nothing special happens at 2.
- [x] 0, because the body already runs once before the test can say no.
- [ ] -1, because the loop would count down from there instead of up. :: The loop always counts up. -1 also fails, for the same reason as 0: the body runs once.

> Inputs 1, 5 and 10 all want at least one pass, so they cannot show it. 0 wants zero passes. A bottom-tested loop can't give that, so it returns 1.
```

```code
title: Zero passes
lang: riscv
hint: Press Check and read which cases fail. Both fail because the body runs once.
hint: Add one branch just before `loop:` that jumps past the loop when `n <= 0`. The total is already 0 then.
hint: `ble a0, zero, done` right after the two `li` lines, and the label `done:` before `mv a0, t0`.
This `sumto` tests at the bottom, so it is wrong for `n` = 0 and below. Add **one** line so it returns 0 in those cases, and change nothing else.

~~~starter
sumto:
  li t0, 0
  li t1, 1
loop:
  add t0, t0, t1
  addi t1, t1, 1
  ble t1, a0, loop
  mv a0, t0
  ret
~~~
~~~check
case: sumto(0) = 0
  li a0, 0
  call sumto
expect a0 = 0
case: sumto(-3) = 0
  li a0, -3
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
~~~
~~~solution
sumto:
  li t0, 0
  li t1, 1
  ble a0, zero, done
loop:
  add t0, t0, t1
  addi t1, t1, 1
  ble t1, a0, loop
done:
  mv a0, t0
  ret
~~~
```

## Step 4: Counting down to zero

A `for` loop that counts up needs two registers: the counter and the limit. If the order of the passes does not matter, count **down** instead. The counter is the number of passes left, and the test is against `zero`, which is a register already:

```text
 pass:      1   2   3   (n = 3)
 left:      3   2   1   then 0: leave
```

Lecture 14 (Oct 27) sums an array this way: `beq t3, zero, done` at the top, `addi t3, t3, -1` at the bottom. There is nothing to load for the limit. The price: the counter is used up. After the loop it is 0, and the original `n` is gone.

```code
title: Two to the n
lang: riscv
hint: Start the result at 1. Each pass doubles it, and a counter says how many passes are left.
hint: Use `a0` itself as the counter. Leave when it is 0 with `beqz`.
hint: `li t0, 1`, `loop:`, `beqz a0, done`, `slli t0, t0, 1`, `addi a0, a0, -1`, `j loop`, `done:`, `mv a0, t0`, `ret`.
Write `pow2(n)`: `a0` is n, from 0 up to 31. Return 2^n, using a count-down loop.

~~~starter
pow2:
  li a0, 1
  ret
~~~
~~~check
case: pow2(0) = 1
  li a0, 0
  call pow2
expect a0 = 1
case: pow2(1) = 2
  li a0, 1
  call pow2
expect a0 = 2
case: pow2(5) = 32
  li a0, 5
  call pow2
expect a0 = 32
case: pow2(10) = 1024
  li a0, 10
  call pow2
expect a0 = 1024
case: pow2(31) = 0x80000000
  li a0, 31
  call pow2
expect a0 = 0x80000000
~~~
~~~solution
pow2:
  li t0, 1          # result
loop:
  beqz a0, done     # no passes left
  slli t0, t0, 1    # result = result * 2
  addi a0, a0, -1   # one pass used
  j loop
done:
  mv a0, t0
  ret
~~~
```

```quiz
A count-down loop tests `beqz t3, done` with `t3` starting at n. Which one is the real cost compared with an up-counting `for`?

- [ ] It runs slower, because comparing with zero takes extra steps each pass. :: Comparing with `zero` is as fast as any other compare, and it saves loading a limit.
- [ ] It only works when n is even, or when n is a power of two. :: The counter drops by 1 each pass, so any n reaches 0.
- [x] The counter is used up, so the original n is gone for good.
- [ ] It cannot be used with a `j` back to the top, so it needs a bottom test. :: The same `j` back to the top works with a count-down loop.

> Counting down saves a register, because the limit is the register `zero`. The cost is that the counter is consumed, and any use of `i` as an index would see it going from n down to 1.
```

## Step 5: Put it together: the Collatz steps

Pick a positive number n. If it is **even**, halve it. If it is **odd**, replace it with 3n + 1. Repeat until you reach 1. The count of steps is the answer. Starting at 6:

```text
 6 -> 3 -> 10 -> 5 -> 16 -> 8 -> 4 -> 2 -> 1      8 steps
```

You have what you need. `andi t, n, 1` is 1 when n is odd ([Bits: logic and shift instructions](#/m5-rv-3)). `srai` halves. 3n is n + 2n, so `slli`, then `add`, then `addi` for the + 1.

```code
title: Collatz steps
lang: riscv
hint: Keep a step counter in a temporary register. Test for 1 at the top of the loop, so that 1 itself takes 0 steps.
hint: Use `andi t2, a0, 1` and `beqz` to pick the even branch. The odd branch makes `a0 = a0 + 2 * a0 + 1`. Both branches end by adding 1 to the counter.
hint: `loop:`, `li t1, 1`, `beq a0, t1, done`, `andi t2, a0, 1`, `beqz t2, even`, `slli t3, a0, 1`, `add a0, a0, t3`, `addi a0, a0, 1`, `j next`, `even:`, `srai a0, a0, 1`, `next:`, `addi t0, t0, 1`, `j loop`.
Write `collatz(n)`: `a0` is n, at least 1. Return how many steps it takes to reach 1.

~~~starter
collatz:
  li t0, 0
loop:
  # leave when a0 == 1
  # if a0 is even, halve it
  # if a0 is odd, make it 3 * a0 + 1
  # count the step and go round again
done:
  mv a0, t0
  ret
~~~
~~~check
case: collatz(1) = 0
  li a0, 1
  call collatz
expect a0 = 0
case: collatz(2) = 1
  li a0, 2
  call collatz
expect a0 = 1
case: collatz(6) = 8
  li a0, 6
  call collatz
expect a0 = 8
case: collatz(7) = 16
  li a0, 7
  call collatz
expect a0 = 16
case: collatz(27) = 111
  li a0, 27
  call collatz
expect a0 = 111
~~~
~~~solution
collatz:
  li t0, 0              # steps
loop:
  li t1, 1
  beq a0, t1, done      # reached 1
  andi t2, a0, 1        # 1 if odd
  beqz t2, even
  slli t3, a0, 1        # odd: 3n + 1
  add a0, a0, t3
  addi a0, a0, 1
  j next
even:
  srai a0, a0, 1        # even: n / 2
next:
  addi t0, t0, 1        # one more step
  j loop
done:
  mv a0, t0
  ret
~~~
```

```quiz
This `collatz` is called with `a0` = 0. What happens?

- [ ] It returns 0, because 0 is below 1 and the loop leaves at once. :: The only test is `beq a0, t1, done`, which leaves on an exact 1. It does not look for "below".
- [ ] It returns 1, because 0 is halved once and then the loop ends. :: Halving 0 gives 0 again. It never gets closer to 1.
- [ ] It stops with an error, because 0 is an invalid input for it. :: The CPU does not know which inputs are valid. It runs the instructions as written.
- [x] It never finishes: 0 halves to 0, which never equals 1.

> A loop that leaves on `==` is only safe for inputs that can reach that value. 0 never reaches 1, so the loop runs until the checks stop it with "never finished".
```

## Recap

- A `while` loop is a conditional branch out at the top and a `j` back at the bottom. The branch tests the opposite of the C condition.
- A `for` loop is the same loop with init before, the test at the top, the update at the end. Prefer `<` over `!=`, because `!=` can be skipped over.
- A loop that tests at the bottom always runs once, so it is wrong for N = 0. Test before the loop, or test at the top.
- Counting down to `zero` saves a register for the limit, but uses the counter up.
