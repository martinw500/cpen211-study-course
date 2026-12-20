# Course practice: branches and loops

Questions from the course's own material, plus new ones, on everything in this unit: `if`, signed and unsigned comparisons, loops, arrays and strings. Take your time and use the hints. Where an exercise was written for a bigger case, the page says what was changed.

## Official questions

```code
title: Exercise 6.17: find42
lang: riscv
hint: Walk the array with an index. Leave with -1 when the index reaches `size` and nothing matched.
hint: Test the bound first, then load and compare with 42. On a match, return the index straight away.
hint: `bge t0, a1, none`, `slli t1, t0, 2`, `add t1, t1, a0`, `lw t3, 0(t1)`, `beq t3, t2, found`, `addi t0, t0, 1`, `j loop`.
From DDCA Exercise 6.15: "Write a function in a high-level language for int find42(int array[], int size). size specifies the number of elements in array, and array[] specifies the base address of the array. The function should return the index number of the first array entry that holds the value 42. If no array entry is 42, it should return the value –1. Clearly comment your code."

From DDCA Exercise 6.17: "Convert the high-level function from Exercise 6.15 into RISC-V assembly code. Clearly comment your code."

Here `array` is in `a0` and `size` in `a1`, and the answer goes in `a0`.

~~~starter
.data
F: .word 7, 42, 9
G: .word 1, 2, 3
H: .word 42, 5, 42
K: .word 8, 8, 42
.text
find42:
  li a0, -1
  ret
~~~
~~~check
case: find42(F, 3) = 1
  la a0, F
  li a1, 3
  call find42
expect a0 = 1
case: find42(G, 3) = -1
  la a0, G
  li a1, 3
  call find42
expect a0 = -1
case: find42(F, 0) = -1
  la a0, F
  li a1, 0
  call find42
expect a0 = -1
case: find42(F, 1) = -1, the 42 is past the size
  la a0, F
  li a1, 1
  call find42
expect a0 = -1
case: find42(H, 3) = 0, the first one wins
  la a0, H
  li a1, 3
  call find42
expect a0 = 0
case: find42(K, 3) = 2
  la a0, K
  li a1, 3
  call find42
expect a0 = 2
~~~
~~~solution
.data
F: .word 7, 42, 9
G: .word 1, 2, 3
H: .word 42, 5, 42
K: .word 8, 8, 42
.text
find42:
  li t0, 0            # i
  li t2, 42
loop:
  bge t0, a1, none    # i >= size: not found
  slli t1, t0, 2
  add t1, t1, a0
  lw t3, 0(t1)        # array[i]
  beq t3, t2, found
  addi t0, t0, 1
  j loop
found:
  mv a0, t0           # return i
  ret
none:
  li a0, -1
  ret
~~~
```

```code
title: Exercise 6.39: little to big endian
lang: riscv
hint: Each word has four bytes, b3 b2 b1 b0. You want b0 b1 b2 b3. The two outer bytes move with a shift of 24.
hint: The two middle bytes move by 8 and need a mask. `andi` is too small for 0xFF00, so build the masks with `li`. Use `srli` for the high byte so no sign bits come in.
hint: new = (w << 24) | (w >> 24) | ((w << 8) & 0xFF0000) | ((w >> 8) & 0xFF00).
From DDCA Exercise 6.39: "Consider a function that takes a 10-entry array of 32-bit integers stored in little-endian format and converts it to big-endian format. ... (b) Convert this function to RISC-V assembly code. Comment all your code and use a minimum number of instructions."

Changed: the array here has **3** entries, so the data fits on the page. `a0` is the address of the array. Reverse the four bytes of each of the first 3 words, in place. The fourth word in memory must stay as it is.

~~~starter
.data
W: .word 0x11223344, 0xAABBCCDD, 0x00000001, 0x55667788
.text
tobig:
  ret
~~~
~~~check
case: tobig(W) reverses the bytes of three words
  la a0, W
  call tobig
  la t0, W
  lw a0, 0(t0)
  lw a1, 4(t0)
  lw a2, 8(t0)
  lw a3, 12(t0)
expect a0 = 0x44332211
expect a1 = 0xDDCCBBAA
expect a2 = 0x01000000
expect a3 = 0x55667788
~~~
~~~solution
.data
W: .word 0x11223344, 0xAABBCCDD, 0x00000001, 0x55667788
.text
tobig:
  li t0, 3            # words left
  li t4, 0xFF00       # mask for byte 1
  li t5, 0xFF0000     # mask for byte 2
loop:
  beqz t0, done
  lw t1, 0(a0)
  slli t2, t1, 24     # byte 0 goes to the top
  srli t3, t1, 24     # byte 3 goes to the bottom
  or t2, t2, t3
  slli t3, t1, 8      # byte 1 goes up to byte 2's place
  and t3, t3, t5
  or t2, t2, t3
  srli t3, t1, 8      # byte 2 goes down to byte 1's place
  and t3, t3, t4
  or t2, t2, t3
  sw t2, 0(a0)
  addi a0, a0, 4
  addi t0, t0, -1
  j loop
done:
  ret
~~~
```

```code
title: Exercise 6.40: concat
lang: riscv
hint: Copy string1 up to (not including) its 0, then copy string2 including its 0.
hint: Use three pointers: one for each source and one for the result. Copying the final 0 of string2 is what ends the result.
hint: First loop: `lbu`, `beqz` to the second loop, `sb`, and move `a0` and `a2` on by 1. Second loop: `lbu`, `sb` first, and only then test for 0.
From DDCA Exercise 6.40: "Consider two strings: string1 and string2. (a) Write high-level code for a function called concat that concatenates (joins together) the two strings: void concat(char string1[], char string2[], char stringconcat[]). The function does not return a value. It concatenates string1 and string2 and places the resulting string in stringconcat. You may assume that the character array stringconcat is large enough to accommodate the concatenated string. Clearly comment your code. (b) Convert the function from part (a) into RISC-V assembly language. Clearly comment your code."

Write part (b): `string1` is in `a0`, `string2` in `a1` and `stringconcat` in `a2`. The output area starts out full of junk bytes (0x7F), so a missing terminator will show.

~~~starter
.data
str1: .asciz "Hi"
str2: .asciz "Bob"
e: .asciz ""
dst: .word 0x7F7F7F7F, 0x7F7F7F7F, 0x7F7F7F7F
.text
concat:
  ret
~~~
~~~check
case: concat("Hi", "Bob") gives "HiBob"
  la a0, str1
  la a1, str2
  la a2, dst
  call concat
  la t0, dst
  lbu a0, 0(t0)
  lbu a1, 1(t0)
  lbu a2, 2(t0)
  lbu a3, 3(t0)
  lbu a4, 4(t0)
  lbu a5, 5(t0)
expect a0 = 0x48
expect a1 = 0x69
expect a2 = 0x42
expect a3 = 0x6F
expect a4 = 0x62
expect a5 = 0
case: concat("", "Bob") gives "Bob"
  la a0, e
  la a1, str2
  la a2, dst
  call concat
  la t0, dst
  lbu a0, 0(t0)
  lbu a1, 1(t0)
  lbu a2, 2(t0)
  lbu a3, 3(t0)
expect a0 = 0x42
expect a1 = 0x6F
expect a2 = 0x62
expect a3 = 0
case: concat("Hi", "") gives "Hi"
  la a0, str1
  la a1, e
  la a2, dst
  call concat
  la t0, dst
  lbu a0, 0(t0)
  lbu a1, 1(t0)
  lbu a2, 2(t0)
expect a0 = 0x48
expect a1 = 0x69
expect a2 = 0
~~~
~~~solution
.data
str1: .asciz "Hi"
str2: .asciz "Bob"
e: .asciz ""
dst: .word 0x7F7F7F7F, 0x7F7F7F7F, 0x7F7F7F7F
.text
concat:
copy1:
  lbu t0, 0(a0)       # next character of string1
  beqz t0, copy2      # its 0: switch to string2
  sb t0, 0(a2)
  addi a0, a0, 1
  addi a2, a2, 1
  j copy1
copy2:
  lbu t0, 0(a1)       # next character of string2
  sb t0, 0(a2)        # copy it, including the final 0
  beqz t0, done
  addi a1, a1, 1
  addi a2, a2, 1
  j copy2
done:
  ret
~~~
```

```code
title: Question 6.4: count the ones
lang: riscv
hint: Look at one bit at a time: `andi` with 1 gives the lowest bit, and `srli` by 1 moves the next bit down.
hint: Do this 32 times, adding the low bit to a count. A logical shift, `srli`, brings in zeros behind the bits.
hint: `li t0, 0`, `li t1, 32`, `loop:`, `beqz t1, done`, `andi t2, a0, 1`, `add t0, t0, t2`, `srli a0, a0, 1`, `addi t1, t1, -1`, `j loop`, `done:`, `mv a0, t0`, `ret`.
From DDCA Question 6.4: "Write a RISC-V assembly language program to count the number of ones in a 32-bit number." Write it as a function: the number is in `a0`, and the count comes back in `a0`.

~~~starter
ones:
  li a0, 0
  ret
~~~
~~~check
case: ones(0xFF00FF00) = 16
  li a0, 0xFF00FF00
  call ones
expect a0 = 16
case: ones(0xFFFFFFFF) = 32
  li a0, 0xFFFFFFFF
  call ones
expect a0 = 32
case: ones(0) = 0
  li a0, 0
  call ones
expect a0 = 0
case: ones(1) = 1
  li a0, 1
  call ones
expect a0 = 1
case: ones(0x80000000) = 1
  li a0, 0x80000000
  call ones
expect a0 = 1
case: ones(0x7FFFFFFF) = 31
  li a0, 0x7FFFFFFF
  call ones
expect a0 = 31
~~~
~~~solution
ones:
  li t0, 0            # count
  li t1, 32           # bits left
loop:
  beqz t1, done
  andi t2, a0, 1      # the lowest bit
  add t0, t0, t2
  srli a0, a0, 1      # next bit down
  addi t1, t1, -1
  j loop
done:
  mv a0, t0
  ret
~~~
```

```code
title: Question 6.5: reverse the bits
lang: riscv
hint: Build the answer one bit at a time: shift the answer left by 1 and put the lowest bit of the input in at the bottom.
hint: Repeat for all 32 bits and test the count at the top of the loop. The textbook's loop quits at 0 and never processes the last bit, so a lone 1 gets lost.
hint: `li t0, 0`, `li t1, 32`, `loop:`, `beqz t1, done`, `slli t0, t0, 1`, `andi t2, a0, 1`, `or t0, t0, t2`, `srli a0, a0, 1`, `addi t1, t1, -1`, `j loop`, `done:`, `mv a0, t0`, `ret`.
From DDCA Question 6.5: "Write a RISC-V assembly language program to reverse the bits in a register. Use as few instructions as possible." Write it as a function: the register is `a0`, and the reversed value comes back in `a0`.

The printed answer in the textbook's solutions has a bug. Its loop counts `t1` from 31 down and leaves when it reaches 0, so bit 0 is never moved. The check includes the case that the printed answer gets wrong: 1 should become 0x80000000.

~~~starter
rev:
  ret
~~~
~~~check
case: rev(1) = 0x80000000
  li a0, 1
  call rev
expect a0 = -2147483648
case: rev(0x80000000) = 1
  li a0, 0x80000000
  call rev
expect a0 = 1
case: rev(0xF0000000) = 0x0000000F
  li a0, 0xF0000000
  call rev
expect a0 = 0xF
case: rev(0x12345678) = 0x1E6A2C48
  li a0, 0x12345678
  call rev
expect a0 = 0x1E6A2C48
case: rev(0) = 0
  li a0, 0
  call rev
expect a0 = 0
case: rev(0xFFFFFFFF) = 0xFFFFFFFF
  li a0, 0xFFFFFFFF
  call rev
expect a0 = 0xFFFFFFFF
~~~
~~~solution
rev:
  li t0, 0            # result
  li t1, 32           # bits left
loop:
  beqz t1, done
  slli t0, t0, 1      # make room at the bottom
  andi t2, a0, 1      # the input's lowest bit
  or t0, t0, t2       # put it in
  srli a0, a0, 1
  addi t1, t1, -1
  j loop
done:
  mv a0, t0
  ret
~~~
```

```code
title: Question 6.7: palindrome
lang: riscv
hint: Use two pointers: one at the first character and one at the last. Compare, move them towards each other, and stop when they meet or cross.
hint: Find the end first. The last character is one byte before the 0. The empty string and one-letter strings are palindromes, and the same stop test covers them. Compare addresses as unsigned numbers.
hint: After the find loop: `addi t1, t1, -1`. Then `loop:`, `bgeu t0, t1, yes`, load both, `bne t2, t3, no`, `addi t0, t0, 1`, `addi t1, t1, -1`, `j loop`.
From DDCA Question 6.7: "Write a RISC-V assembly language program for testing whether a given string is a palindrome. (Recall that a palindrome is a word that is the same forward and backward. For example, the words “wow” and “racecar” are palindromes.)" Write it as a function: the string address is in `a0`. Return 1 for a palindrome and 0 otherwise.

~~~starter
.data
wow: .asciz "wow"
race: .asciz "racecar"
abca: .asciz "abca"
ab: .asciz "ab"
abba: .asciz "abba"
one: .asciz "a"
nada: .asciz ""
.text
ispal:
  li a0, 0
  ret
~~~
~~~check
case: ispal("wow") = 1
  la a0, wow
  call ispal
expect a0 = 1
case: ispal("racecar") = 1
  la a0, race
  call ispal
expect a0 = 1
case: ispal("abba") = 1
  la a0, abba
  call ispal
expect a0 = 1
case: ispal("a") = 1
  la a0, one
  call ispal
expect a0 = 1
case: ispal("") = 1
  la a0, nada
  call ispal
expect a0 = 1
case: ispal("abca") = 0
  la a0, abca
  call ispal
expect a0 = 0
case: ispal("ab") = 0
  la a0, ab
  call ispal
expect a0 = 0
~~~
~~~solution
.data
wow: .asciz "wow"
race: .asciz "racecar"
abca: .asciz "abca"
ab: .asciz "ab"
abba: .asciz "abba"
one: .asciz "a"
nada: .asciz ""
.text
ispal:
  mv t0, a0           # front pointer
  mv t1, a0           # will become the back pointer
find:
  lbu t2, 0(t1)
  beqz t2, found
  addi t1, t1, 1
  j find
found:
  addi t1, t1, -1     # the last character
loop:
  bgeu t0, t1, yes    # met or crossed: every pair matched
  lbu t2, 0(t0)
  lbu t3, 0(t1)
  bne t2, t3, no
  addi t0, t0, 1
  addi t1, t1, -1
  j loop
yes:
  li a0, 1
  ret
no:
  li a0, 0
  ret
~~~
```

From Lecture 15 (Oct 29): RISC-V has no overflow detection for a signed add, but it can be done with the instructions you know. Here is the test:

```text
 add  t0, t1, t2
 slti t3, t2, 0         t3 = 1 if t2 is negative
 slt  t4, t0, t1        t4 = 1 if the sum is below t1 (signed)
 bne  t3, t4, overflow  overflow if they differ
```

```quiz
From Lecture 15 (Oct 29): the test above runs with `t1` = `0x7FFFFFFF` (the biggest positive number) and `t2` = 1. What happens?

- [ ] `t3` = 1 and `t4` = 1, so `bne` is not taken. :: `t3` asks if `t2` is negative. `t2` = 1 is not, so `t3` = 0.
- [x] `t3` = 0 and `t4` = 1, so `bne` is taken: the signed sum overflowed.
- [ ] `t3` = 0 and `t4` = 0, so `bne` is not taken, because adding 1 always makes a number bigger. :: Here the sum wraps to 0x80000000, which is -2^31 as a signed number, so it is *below* `t1`.
- [ ] The instruction `slt` cannot be used, because it only compares unsigned numbers. :: `slt` is the signed version. `sltu` is the unsigned one.

> Adding a non-negative number can never make a number smaller unless it wrapped. The sum 0x80000000 is -2^31, below `t1`, so `t4` = 1 while `t3` = 0. The two differ, which means overflow.
```

```quiz
Based on Lecture 15 (Oct 29): the same test with `t1` = `0x80000000` and `t2` = -1. Is `overflow` taken?

- [ ] No, because adding -1 makes the number smaller, which is exactly what a negative `t2` should do. :: It should, but the number is already the smallest one. The sum wraps around to the top instead.
- [ ] No, because `t3` and `t4` are both 1. :: `t4` = 1 only if the sum is below `t1`. Here the sum is 0x7FFFFFFF, which is above it.
- [x] Yes: `t3` = 1 but `t4` = 0, because the sum wrapped to 0x7FFFFFFF, which is above `t1`.
- [ ] Yes, because `slti` and `slt` give 1 whenever either number is negative. :: Each gives 1 only for its own comparison. `slti` looks at `t2` and `slt` at the sum.

> -2^31 + (-1) needs one bit more than 32, so it wraps to +2^31 - 1. A negative `t2` should make the sum smaller, but it came out bigger (t4 = 0 while t3 = 1), so the two differ and the test reports overflow.
```

```code
title: Question 6.2: the subset with the largest sum
lang: riscv
hint: When does adding one more number make a sum bigger? Only when the number is positive.
hint: So walk along the array once, and copy each element that is greater than 0 to the output.
hint: Keep the output pointer and the count separate from the input pointer: `lw t0, 0(a0)`, `ble t0, zero, next`, `sw t0, 0(a2)`, `addi a2, a2, 4`, `addi t1, t1, 1`.
From DDCA Question 6.2: "Suppose you are given an array of both positive and negative integers. Write RISC-V assembly code that finds the subset of the array with the largest sum. Assume that the array’s base address and the number of array elements are in a0 and a1, respectively. Your code should place the resulting subset of the array starting at the base address in a2. Write code that runs as fast as possible."

A *subset* may skip elements, so it doesn't have to be one unbroken piece. Write it as a function `maxsubset`, keep the elements in their original order, leave out zeros, and return the number of elements in the subset in `a0`.

(If an interviewer says "sub*array*", meaning one unbroken piece, that is a different and harder problem: you keep a running sum and start again whenever it drops below 0.)

~~~starter
maxsubset:
  li a0, 0
  ret
~~~
~~~check
case: {3, -1, 4, -5, 2} gives {3, 4, 2}
  addi sp, sp, -64
  li t0, 3
  sw t0, 0(sp)
  li t0, -1
  sw t0, 4(sp)
  li t0, 4
  sw t0, 8(sp)
  li t0, -5
  sw t0, 12(sp)
  li t0, 2
  sw t0, 16(sp)
  li t0, 99
  sw t0, 32(sp)
  li t0, 99
  sw t0, 36(sp)
  li t0, 99
  sw t0, 40(sp)
  li t0, 99
  sw t0, 44(sp)
  li t0, 99
  sw t0, 48(sp)
  mv a0, sp
  li a1, 5
  addi a2, sp, 32
  call maxsubset
  lw a1, 32(sp)
  lw a2, 36(sp)
  lw a3, 40(sp)
  lw a4, 44(sp)
  addi sp, sp, 64
expect a0 = 3
expect a1 = 3
expect a2 = 4
expect a3 = 2
expect a4 = 99
case: all negative: the empty subset
  addi sp, sp, -64
  li t0, -7
  sw t0, 0(sp)
  li t0, -2
  sw t0, 4(sp)
  li t0, 99
  sw t0, 32(sp)
  li t0, 99
  sw t0, 36(sp)
  li t0, 99
  sw t0, 40(sp)
  li t0, 99
  sw t0, 44(sp)
  li t0, 99
  sw t0, 48(sp)
  mv a0, sp
  li a1, 2
  addi a2, sp, 32
  call maxsubset
  lw a1, 32(sp)
  addi sp, sp, 64
expect a0 = 0
expect a1 = 99
case: one positive element
  addi sp, sp, -64
  li t0, 10
  sw t0, 0(sp)
  li t0, 99
  sw t0, 32(sp)
  li t0, 99
  sw t0, 36(sp)
  li t0, 99
  sw t0, 40(sp)
  li t0, 99
  sw t0, 44(sp)
  li t0, 99
  sw t0, 48(sp)
  mv a0, sp
  li a1, 1
  addi a2, sp, 32
  call maxsubset
  lw a1, 32(sp)
  lw a2, 36(sp)
  addi sp, sp, 64
expect a0 = 1
expect a1 = 10
expect a2 = 99
case: zeros are left out
  addi sp, sp, -64
  li t0, 0
  sw t0, 0(sp)
  li t0, 6
  sw t0, 4(sp)
  li t0, 0
  sw t0, 8(sp)
  li t0, -6
  sw t0, 12(sp)
  li t0, 99
  sw t0, 32(sp)
  li t0, 99
  sw t0, 36(sp)
  li t0, 99
  sw t0, 40(sp)
  li t0, 99
  sw t0, 44(sp)
  li t0, 99
  sw t0, 48(sp)
  mv a0, sp
  li a1, 4
  addi a2, sp, 32
  call maxsubset
  lw a1, 32(sp)
  lw a2, 36(sp)
  addi sp, sp, 64
expect a0 = 1
expect a1 = 6
expect a2 = 99
~~~
~~~solution
maxsubset:
  li   t1, 0            # how many copied
  slli t2, a1, 2
  add  t2, t2, a0       # address just past the array
msloop:
  bgeu a0, t2, msdone
  lw   t0, 0(a0)
  addi a0, a0, 4
  ble  t0, zero, msloop
  sw   t0, 0(a2)
  addi a2, a2, 4
  addi t1, t1, 1
  j    msloop
msdone:
  mv   a0, t1
  ret
~~~
```

## New questions

```quiz
A loop must compare two numbers. In one program they are two memory addresses, such as a pointer and the address where an array ends. In another they are two temperatures that can go below zero. Which branches fit?

- [x] `bltu` for the addresses and `blt` for the temperatures.
- [ ] `blt` for the addresses and `bltu` for the temperatures. :: This has the two the wrong way round. Addresses are plain positive numbers, and temperatures need a sign.
- [ ] `bltu` for both, because bigger bit patterns are always bigger numbers. :: That holds for the addresses. A temperature of -5 is the pattern 0xFFFFFFFB, which an unsigned compare calls huge.
- [ ] `blt` for both, because signed compares work on every number. :: A signed compare would call an address above 0x80000000 negative, which is smaller than every low address.

> An address is never negative, so compare it as unsigned. A temperature has a sign, so compare it as signed. The same bits give different answers under the two branches.
```

```quiz
A loop is meant to visit the elements 0 to n - 1. This is its test, with `t1` as the index and `a1` as n:

~~~text
loop:
  bgt t1, a1, done
~~~

With n = 3, how many passes does the body run, and what is the fix?

- [ ] Three passes. The test is fine, because `bgt` means "go on while less than". :: `bgt` leaves when `t1 > a1`, so the loop keeps going while `t1 <= a1`. That includes `t1` = 3.
- [ ] Two passes, because the loop leaves as soon as `t1` reaches 2, one before the bound. :: The loop only leaves once `t1` is above 3, not when it reaches 2.
- [x] Four passes, because index 3 still passes. Use `bge`.
- [ ] Four passes, but only because the first pass is a warm-up pass. Use `bgt t1, zero, done`. :: There is no warm-up pass. The problem is the bound, and comparing with zero does not remove it.

> The body runs for `t1` = 0, 1, 2 and 3. That reads one element past the end. For a count of n, the loop must leave when `t1 >= n`, which is `bge`.
```

## Recap

- The same loop tools cover arrays, strings, bit loops and two-pointer checks. Always decide the stop test first and try the smallest input, which is usually 0 or the empty string.
- Choose the branch by what the bits mean: `bltu` for addresses, `blt` for numbers that can be negative.
- A bit loop reads the lowest bit with `andi` and 1, then shifts the next bit down. Count all 32 passes, or bit 0 (or bit 31) gets left out, as in the textbook's bit reverse.
- A published solution can be wrong. Test it with the edge cases, such as 1 for a bit reverse.
