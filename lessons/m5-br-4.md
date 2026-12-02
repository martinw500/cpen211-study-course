# Walking through arrays

```video
XQDKFlPE_mo | DDCA Ch6 - Part 10: Arrays · Sarah Harris · 10 min
```

By the end of this lesson you can loop over an array of words in two ways, with an index (base + 4 × i) or with a pointer that moves by 4, and write the results back into the array.

## Step 1: The index form: base + 4 × i

An array is words side by side in memory ([Memory is a numbered list of bytes: lw and sw](#/m5-mem-1)). Its **base address** is the address of element 0. Element i is i words further on, and a word is 4 bytes, so its address is:

```text
 address of A[i] = base + 4 * i        (4 * i is the shift  i << 2)
```

[Shifts and rotates](#/m4-shift-1) showed that shifting left by 2 multiplies by 4. So the loop turns i into a byte offset with `slli`, adds the base, and then does a normal `lw`:

```asm
slli t2, t1, 2        # t2 = i * 4
add  t2, t2, a0       # t2 = base + i * 4
lw   t3, 0(t2)        # t3 = A[i]
```

A worked pass over the array 5, 3, -6, 19, 8, 12, where a function gets the base in `a0` and the count in `a1` (the checks put the array in `.data` and pass its address with `la`):

```text
  i   offset   A[i]   running total
  0      0       5          5
  1      4       3          8
  2      8      -6          2
  3     12      19         21
  4     16       8         29
  5     20      12         41
```

```quiz
A loop reads element i with `add t2, a0, t1` and `lw t3, 0(t2)`, where `t1` is i, but the `slli` by 2 is missing. What happens on the pass where i = 1?

- [x] The address is the base plus 1, inside the bytes of A[0], not on a word.
- [ ] It reads A[1] correctly, because i is already the element number. :: The `lw` address is in bytes. Adding 1 moves one byte, not one word.
- [ ] It reads A[4], because the missing shift makes the address four times too big. :: Without the shift the address is too small, not too big.
- [ ] It reads the right word, because `lw` rounds the address to a multiple of 4 itself. :: `lw` does not round. RARS stops with a "not aligned" error.

> Memory is numbered by byte. Element i starts at byte 4 * i. Adding i alone lands inside the previous word, and the simulator refuses a `lw` there.
```

```code
title: Add up an array
lang: riscv
hint: Keep a total and an index i. Leave the loop when i reaches the count.
hint: Use `slli`, `add` and `lw` as above, then add the value to the total.
hint: `li t0, 0`, `li t1, 0`, `loop:`, `bge t1, a1, done`, `slli t2, t1, 2`, `add t2, t2, a0`, `lw t3, 0(t2)`, `add t0, t0, t3`, `addi t1, t1, 1`, `j loop`, `done:`, `mv a0, t0`, `ret`.
Write `sum(A, n)`: the array address is in `a0` and the number of words is in `a1`. Return the sum of the first `a1` words.

~~~starter
.data
A: .word 5, 3, -6, 19, 8, 12
B: .word 100, 200, 300
.text
sum:
  li a0, 0
  ret
~~~
~~~check
case: sum(A, 6) = 41
  la a0, A
  li a1, 6
  call sum
expect a0 = 41
case: sum(A, 3) = 2
  la a0, A
  li a1, 3
  call sum
expect a0 = 2
case: sum(A, 0) = 0
  la a0, A
  li a1, 0
  call sum
expect a0 = 0
case: sum(A, 1) = 5
  la a0, A
  li a1, 1
  call sum
expect a0 = 5
case: sum(B, 3) = 600
  la a0, B
  li a1, 3
  call sum
expect a0 = 600
~~~
~~~solution
.data
A: .word 5, 3, -6, 19, 8, 12
B: .word 100, 200, 300
.text
sum:
  li t0, 0            # total
  li t1, 0            # i
loop:
  bge t1, a1, done    # leave when i >= n
  slli t2, t1, 2      # i * 4
  add t2, t2, a0      # address of A[i]
  lw t3, 0(t2)        # A[i]
  add t0, t0, t3
  addi t1, t1, 1
  j loop
done:
  mv a0, t0
  ret
~~~
```

## Step 2: The pointer form: move by 4

The index form repeats `slli` and `add` on every pass. There is a shorter way: keep a register that holds the **address** of the current element, a **pointer**, and move it forward by 4 each pass. Lecture 14 (Oct 27) sums an array like this: `addi t5, t5, 4` after each `lw`, with a count-down in `t3`.

```text
 pass   pointer (a0)    word at a0   count left (a1)
  1     base + 0           5               6
  2     base + 4           3               5
  3     base + 8          -6               4
  ...   ...               ...             ...
  6     base + 20         12               1
        base + 24 (one past the end)       0   leave
```

A student asked about exactly this in Lecture 14 (Oct 27): "The last one we incremented T5, but then the program before we were [incrementing] the offset. Is that the same thing." The answer: "It's effectively same thing ... The offset stays zero and I change T5 instead." (The transcript is auto-generated and says "implementing" where the student meant "incrementing".) Both visit the same words. The difference is what you **keep**:

- Index form: the base never changes, and `i` is available, but each pass computes the address from scratch.
- Pointer form: each pass is one `addi` cheaper, but the base is gone. After the loop the pointer sits one word past the end.

```quiz
In the pointer form the loop moves `a0` by 4 each pass. After the loop ends, what does `a0` hold?

- [ ] The base address, because `lw` only reads and never changes `a0`. :: `lw` does not change `a0`, but the loop's own `addi a0, a0, 4` does.
- [ ] The address of the last element, A[n-1], because the loop stops there. :: The pointer moves *after* the last element is read, one more time, so it is past it.
- [ ] The sum, because the last register written is always the answer. :: `a0` holds an address. The sum is kept in another register until the end.
- [x] The address just past the last element, so the base is gone for good.

> The pointer ends at base + 4 * n. If the function needs the base again, copy it into another register (`mv t4, a0`) before the loop.
```

```code
title: Add up an array with a pointer
lang: riscv
hint: Use `a0` as the pointer and `a1` as the number of words left. Leave when `a1` reaches 0.
hint: Each pass loads from `0(a0)`, adds it, moves `a0` on by 4 (a word), and counts one down.
hint: `li t0, 0`, `loop:`, `beqz a1, done`, `lw t1, 0(a0)`, `add t0, t0, t1`, `addi a0, a0, 4`, `addi a1, a1, -1`, `j loop`, `done:`, `mv a0, t0`, `ret`.
Write `sump(A, n)`: the same as `sum`, but with no `slli`. Move a pointer by 4 instead.

~~~starter
.data
A: .word 5, 3, -6, 19, 8, 12
B: .word 100, 200, 300
.text
sump:
  li t0, 0
loop:
  beqz a1, done
  lw t1, 0(a0)
  add t0, t0, t1
  addi a1, a1, -1
  j loop
done:
  mv a0, t0
  ret
~~~
~~~check
case: sump(A, 6) = 41
  la a0, A
  li a1, 6
  call sump
expect a0 = 41
case: sump(A, 3) = 2
  la a0, A
  li a1, 3
  call sump
expect a0 = 2
case: sump(A, 0) = 0
  la a0, A
  li a1, 0
  call sump
expect a0 = 0
case: sump(B, 3) = 600
  la a0, B
  li a1, 3
  call sump
expect a0 = 600
~~~
~~~solution
.data
A: .word 5, 3, -6, 19, 8, 12
B: .word 100, 200, 300
.text
sump:
  li t0, 0            # total
loop:
  beqz a1, done       # no words left
  lw t1, 0(a0)        # the word the pointer is on
  add t0, t0, t1
  addi a0, a0, 4      # next word
  addi a1, a1, -1     # one fewer to do
  j loop
done:
  mv a0, t0
  ret
~~~
```

```code
title: Clear an array with a pointer
lang: riscv
hint: There is nothing to load. Store the register `zero` through the pointer.
hint: `sw zero, 0(a0)` writes a 0 to the word the pointer is on. Then move the pointer by 4 and count down.
hint: `loop:`, `beqz a1, done`, `sw zero, 0(a0)`, `addi a0, a0, 4`, `addi a1, a1, -1`, `j loop`, `done:`, `ret`.
Write `clear(A, n)`: `a0` is the array and `a1` the count. Set the first `n` words to 0 with a moving pointer. The check reads the array back afterwards.

~~~starter
.data
Z: .word 9, 8, 7, 6
.text
clear:
  ret
~~~
~~~check
case: clear(Z, 3) gives 0, 0, 0, 6
  la a0, Z
  li a1, 3
  call clear
  la t0, Z
  lw a0, 0(t0)
  lw a1, 4(t0)
  lw a2, 8(t0)
  lw a3, 12(t0)
expect a0 = 0
expect a1 = 0
expect a2 = 0
expect a3 = 6
case: clear(Z, 4) clears all four
  la a0, Z
  li a1, 4
  call clear
  la t0, Z
  lw a0, 0(t0)
  lw a3, 12(t0)
expect a0 = 0
expect a3 = 0
case: clear(Z, 0) changes nothing
  la a0, Z
  li a1, 0
  call clear
  la t0, Z
  lw a0, 0(t0)
  lw a3, 12(t0)
expect a0 = 9
expect a3 = 6
~~~
~~~solution
.data
Z: .word 9, 8, 7, 6
.text
clear:
loop:
  beqz a1, done       # no words left
  sw zero, 0(a0)      # this word becomes 0
  addi a0, a0, 4      # next word
  addi a1, a1, -1
  j loop
done:
  ret
~~~
```

```quiz
A student writes the pointer loop but moves the pointer with `addi a0, a0, 1` instead of 4. What happens?

- [ ] The sum is right, because `lw` only needs the address to be close enough. :: `lw` reads exactly the four bytes starting at the address. Close is not enough.
- [x] The second pass reads from base + 1, which is misaligned, and RARS stops.
- [ ] It reads every element twice, because 1 is half of 4 and two steps make 2. :: A step of 1 byte does not land on any word boundary at all.
- [ ] It skips every other element, because the pointer moves too far each pass. :: A step of 1 is too short, not too long.

> A word is 4 bytes, so the next word starts 4 bytes on. A step of 1 lands in the middle of a word, and a `lw` there is not allowed.
```

## Step 3: Writing back

A loop can also change the array. It loads the element, changes it, and stores it back to the **same address** with `sw` ([Memory is a numbered list of bytes: lw and sw](#/m5-mem-1)). From Lecture 15 (Oct 29), `A[i] = A[i] * 8` for 1000 elements, in the index form:

```text
 loop:
   bge  s1, t2, done      leave when i >= 1000
   slli t0, s1, 2         t0 = i * 4
   add  t0, t0, s0        t0 = address of A[i]
   lw   t1, 0(t0)         t1 = A[i]
   slli t1, t1, 3         t1 = t1 * 8
   sw   t1, 0(t0)         A[i] = t1        same address t0
   addi s1, s1, 1
   j    loop
```

Keep the address in `t0`. The load and the store both use it. The `sw` is the part that makes the change visible. The checks below read the array back from memory after your function returns.

```quiz
A student's loop loads `A[i]` using the address in `t2`, doubles it, and then stores with `sw t3, 0(a0)`, where `a0` is the base. What ends up in memory?

- [ ] Every element is doubled, as intended, because the loop runs n times. :: `sw` writes to the address you give it. `0(a0)` is always the first word.
- [ ] Nothing changes, because `sw` can't write to the `.data` section at all. :: `.data` is writable. This store works.
- [x] A[0] is overwritten on every pass and the other elements stay the same.
- [ ] The program stops with an error, because the address does not change. :: Writing the same address again and again is legal.

> The load and the store must use the same address, base + 4 * i. Storing to `0(a0)` puts every result in element 0.
```

```code
title: Double every element
lang: riscv
hint: Load, double with a shift, store back to the same address.
hint: `slli t3, t3, 1` doubles a word. The address in `t2` is the one you loaded from.
hint: `loop:`, `bge t1, a1, done`, `slli t2, t1, 2`, `add t2, t2, a0`, `lw t3, 0(t2)`, `slli t3, t3, 1`, `sw t3, 0(t2)`, `addi t1, t1, 1`, `j loop`, `done:`, `ret`.
Write `double_all(A, n)`: the array address is in `a0` and the count in `a1`. Double the first `n` words in memory. The check reads the array back afterwards.

~~~starter
.data
C: .word 4, -7, 10, 1000, 55
.text
double_all:
  li t1, 0
loop:
  bge t1, a1, done
  slli t2, t1, 2
  add t2, t2, a0
  lw t3, 0(t2)
  addi t1, t1, 1
  j loop
done:
  ret
~~~
~~~check
case: double_all(C, 3) gives 8, -14, 20, 1000, 55
  la a0, C
  li a1, 3
  call double_all
  la t0, C
  lw a0, 0(t0)
  lw a1, 4(t0)
  lw a2, 8(t0)
  lw a3, 12(t0)
  lw a4, 16(t0)
expect a0 = 8
expect a1 = -14
expect a2 = 20
expect a3 = 1000
expect a4 = 55
case: double_all(C, 5) doubles all of them
  la a0, C
  li a1, 5
  call double_all
  la t0, C
  lw a0, 0(t0)
  lw a1, 4(t0)
  lw a2, 8(t0)
  lw a3, 12(t0)
  lw a4, 16(t0)
expect a0 = 8
expect a1 = -14
expect a2 = 20
expect a3 = 2000
expect a4 = 110
case: double_all(C, 0) changes nothing
  la a0, C
  li a1, 0
  call double_all
  la t0, C
  lw a0, 0(t0)
  lw a4, 16(t0)
expect a0 = 4
expect a4 = 55
~~~
~~~solution
.data
C: .word 4, -7, 10, 1000, 55
.text
double_all:
  li t1, 0            # i
loop:
  bge t1, a1, done
  slli t2, t1, 2      # i * 4
  add t2, t2, a0      # address of A[i]
  lw t3, 0(t2)
  slli t3, t3, 1      # double it
  sw t3, 0(t2)        # same address
  addi t1, t1, 1
  j loop
done:
  ret
~~~
```

## Step 4: DDCA Exercise 6.11: copy an array

From DDCA Exercise 6.11: "Convert the following high-level code snippet into RISC-V assembly. Assume that the base addresses of array1 and array2 are held in t1 and t2 and that the array2 array is initialized before it is used. Use as few instructions as possible. Clearly comment your code."

```text
 int i;
 int array1[100];
 int array2[100];
 ...
 for (i = 0; i < 100; i = i + 1)
    array1[i] = array2[i];
```

Two changes to make it checkable. The base addresses arrive in `a0` (array1) and `a1` (array2), because the check passes them as function arguments. And the arrays have **5** elements instead of 100, so the data fits on the page. Use the pointer form: it needs the fewest instructions.

```code
title: Exercise 6.11: copy an array
lang: riscv
hint: The source is array2 (`a1`), the destination is array1 (`a0`). Load from one, store to the other.
hint: Use a count-down in a temporary register starting at 5, and move both pointers by 4 each pass.
hint: `li t0, 5`, `loop:`, `beqz t0, done`, `lw t1, 0(a1)`, `sw t1, 0(a0)`, `addi a0, a0, 4`, `addi a1, a1, 4`, `addi t0, t0, -1`, `j loop`, `done:`, `ret`.
From DDCA Exercise 6.11, with 5 elements: copy `array2[i]` into `array1[i]` for `i` from 0 to 4. `a0` is the base of array1 and `a1` is the base of array2.

~~~starter
.data
array1: .word 0, 0, 0, 0, 0, 99
array2: .word 11, 22, 33, 44, 55
.text
copyarr:
  ret
~~~
~~~check
case: copyarr fills array1 with 11, 22, 33, 44, 55 and leaves the 99
  la a0, array1
  la a1, array2
  call copyarr
  la t0, array1
  lw a0, 0(t0)
  lw a1, 4(t0)
  lw a2, 8(t0)
  lw a3, 12(t0)
  lw a4, 16(t0)
  lw a5, 20(t0)
expect a0 = 11
expect a1 = 22
expect a2 = 33
expect a3 = 44
expect a4 = 55
expect a5 = 99
case: array2 is not changed
  la a0, array1
  la a1, array2
  call copyarr
  la t0, array2
  lw a0, 0(t0)
  lw a4, 16(t0)
expect a0 = 11
expect a4 = 55
~~~
~~~solution
.data
array1: .word 0, 0, 0, 0, 0, 99
array2: .word 11, 22, 33, 44, 55
.text
copyarr:
  li t0, 5            # elements left
loop:
  beqz t0, done
  lw t1, 0(a1)        # array2[i]
  sw t1, 0(a0)        # array1[i] = array2[i]
  addi a0, a0, 4      # both pointers move one word
  addi a1, a1, 4
  addi t0, t0, -1
  j loop
done:
  ret
~~~
```

```quiz
In `array1[i] = array2[i]`, which register does the `lw` use and which does the `sw` use, with array1 in `a0` and array2 in `a1`?

- [ ] `lw` from `a0` and `sw` to `a1`, because `array1` is written first. :: The assignment reads the right side and writes the left side. The left name is the destination.
- [ ] Both use `a0`, because the data goes through array1. :: The source and the destination are two different arrays with two different addresses.
- [ ] Both use `a1`, because a copy only needs to read the source array. :: A copy must also write the destination.
- [x] `lw` from `a1` (the source) and `sw` to `a0` (the destination).

> The right side of `=` is where the value comes from, so it is loaded: array2. The left side is where it goes, so it is stored: array1.
```

## Step 5: Put it together

Two functions in one editor. Neither needs anything new. `maxval` needs one trick: start the best-so-far at the **first element**, not at 0.

```code
title: Count negatives and find the largest
lang: riscv
hint: Both are loops over the array. `countneg` adds 1 whenever a word is below zero. `maxval` keeps the biggest word seen so far.
hint: For `maxval`, load A[0] first and then loop over the remaining `n - 1` words. Use `blt` or `bge`, which compare signed numbers. Give each loop its own label.
hint: `countneg`: `li t0, 0`, `cloop:`, `beqz a1, cdone`, `lw t1, 0(a0)`, `bge t1, zero, cskip`, `addi t0, t0, 1`, `cskip:`, then move the pointer, count down and `j cloop`.
Write two functions. `countneg(A, n)` returns how many of the first `n` words are negative. `maxval(A, n)` returns the largest signed word of the first `n` (it is only called with `n >= 1`). `a0` is the array and `a1` is the count for both.

~~~starter
.data
P: .word 5, 3, -6, 19, 8, 12
Q: .word -7, -3, -9, -20
R: .word -1
S: .word 0, -2, 0
.text
countneg:
  li a0, 0
  ret
maxval:
  li a0, 0
  ret
~~~
~~~check
case: countneg(P, 6) = 1
  la a0, P
  li a1, 6
  call countneg
expect a0 = 1
case: countneg(Q, 4) = 4
  la a0, Q
  li a1, 4
  call countneg
expect a0 = 4
case: countneg(Q, 2) = 2
  la a0, Q
  li a1, 2
  call countneg
expect a0 = 2
case: countneg(S, 3) = 1 (zero is not negative)
  la a0, S
  li a1, 3
  call countneg
expect a0 = 1
case: countneg(P, 0) = 0
  la a0, P
  li a1, 0
  call countneg
expect a0 = 0
case: maxval(P, 6) = 19
  la a0, P
  li a1, 6
  call maxval
expect a0 = 19
case: maxval(P, 3) = 5
  la a0, P
  li a1, 3
  call maxval
expect a0 = 5
case: maxval(Q, 4) = -3
  la a0, Q
  li a1, 4
  call maxval
expect a0 = -3
case: maxval(R, 1) = -1
  la a0, R
  li a1, 1
  call maxval
expect a0 = -1
~~~
~~~solution
.data
P: .word 5, 3, -6, 19, 8, 12
Q: .word -7, -3, -9, -20
R: .word -1
S: .word 0, -2, 0
.text
countneg:
  li t0, 0            # count
cloop:
  beqz a1, cdone
  lw t1, 0(a0)
  bge t1, zero, cskip # not negative: leave the count alone
  addi t0, t0, 1
cskip:
  addi a0, a0, 4
  addi a1, a1, -1
  j cloop
cdone:
  mv a0, t0
  ret
maxval:
  lw t0, 0(a0)        # best so far = the first word
  addi a0, a0, 4
  addi a1, a1, -1     # n - 1 words still to look at
mloop:
  beqz a1, mdone
  lw t1, 0(a0)
  bge t0, t1, mskip   # the best is still at least as big
  mv t0, t1
mskip:
  addi a0, a0, 4
  addi a1, a1, -1
  j mloop
mdone:
  mv a0, t0
  ret
~~~
```

```quiz
`maxval` is rewritten to start with `best = 0` instead of the first word. Which array breaks it?

- [x] An array of only negative numbers, such as -7, -3, -9. :: The true maximum is -3, but no element beats 0, so it returns 0, which is not even in the array.
- [ ] An array with a repeated largest value, such as 7, 7, 3. :: Repeats are fine. 7 beats 0 and nothing beats 7 afterwards.
- [ ] An array of one element, such as 5. :: 5 is above 0, so it is chosen correctly.
- [ ] A long array, because the loop might run out of registers. :: The loop uses the same few registers however long the array is.

> The starting guess must be something that really is in the array. Starting at 0 can return a number that was never in it. Using the first element is always safe.
```

## Recap

- Element i of a word array is at `base + 4 * i`. The index form computes that each pass with `slli` and `add`.
- The pointer form holds the address and adds 4 each pass (1 for bytes). It is shorter, but the base is gone afterwards.
- To change an array, `sw` the new value back to the **same address** you loaded from.
- Start a running maximum at the first element, not at 0, and test the empty case (n = 0) separately.
