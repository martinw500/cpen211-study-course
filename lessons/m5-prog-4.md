# Nested loops: rows and columns

By the end of this lesson you can put one loop inside another, keep a separate counter for each in its own `t` register, and print a grid.

## Step 1: A loop inside a loop

A grid is rows, and each row is a line of cells. So it takes two loops. The **outer** loop counts rows. The **inner** loop runs once for every row and counts the cells in it. Each loop gets its own counter in its own register, and one rule decides everything: **the inner counter is set back to its start at the beginning of every row**, because the inner loop leaves it at 0 when it finishes.

Here is the pattern for a grid `w` cells wide and `h` rows high. This version only counts, to show the shape without printing:

```asm
  mv   t1, a1            # t1 = rows left        (outer counter)
rows:
  beqz t1, done
  mv   t2, a0            # t2 = cells left       (inner counter, reset every row)
cols:
  beqz t2, next
  # ... one cell ...
  addi t2, t2, -1
  j    cols
next:
  addi t1, t1, -1
  j    rows
done:
```

Trace for w = 3 and h = 2:

```text
 rows left  cells left   what happens
    2          3         cell
    2          2         cell
    2          1         cell
    2          0         inner loop ends; rows left becomes 1; reset cells left to 3
    1          3         cell
    1          2         cell
    1          1         cell
    1          0         inner loop ends; rows left becomes 0
    0                    outer loop ends
```

The inner body ran 3 times in each of 2 rows: 6 times.

```quiz
A nested loop has the outer counter set to 3 and the inner counter reset to 4 at the start of every outer pass. How many times does the inner body run in total?

- [ ] 4, because the inner counter starts at 4 and that is how long the inner loop lasts. :: That is one row. The inner loop starts again for each of the 3 rows.
- [ ] 7, because the two counters add up. :: The loops multiply. Each of the 3 outer passes runs the whole inner loop.
- [x] 12: 4 inner passes for each of the 3 outer passes.
- [ ] 3, because only the outer loop decides. :: The inner body is the most-run line of the program. It runs once for every cell.

> Nested loops multiply: rows times cells per row. That is why a printing grid needs both counters and why each row restarts the inner count.
```

```code
title: Count the cells
lang: riscv
hint: Two counters: `t1` for the rows and `t2` for the cells. Count into `t0`.
hint: Put `mv t2, a0` inside the outer loop, at the top of each row.
hint: `li t0, 0`, `mv t1, a1`, `rows:`, `beqz t1, done`, `mv t2, a0`, `cols:`, `beqz t2, next`, `addi t0, t0, 1`, `addi t2, t2, -1`, `j cols`, `next:`, `addi t1, t1, -1`, `j rows`, `done:`, `mv a0, t0`, `ret`.
Write `cells(w, h)` with `w` in `a0` and `h` in `a1`. Use two nested loops (no multiplying) and add 1 to a total for every cell. Return the total in `a0`.

~~~starter
cells:
  li a0, 0
  ret
~~~
~~~check
case: cells(3, 2) = 6
  li a0, 3
  li a1, 2
  call cells
expect a0 = 6
case: cells(5, 1) = 5
  li a0, 5
  li a1, 1
  call cells
expect a0 = 5
case: cells(0, 4) = 0
  li a0, 0
  li a1, 4
  call cells
expect a0 = 0
case: cells(4, 0) = 0
  li a0, 4
  li a1, 0
  call cells
expect a0 = 0
~~~
~~~solution
cells:
  li   t0, 0
  mv   t1, a1
rows:
  beqz t1, done
  mv   t2, a0
cols:
  beqz t2, next
  addi t0, t0, 1
  addi t2, t2, -1
  j    cols
next:
  addi t1, t1, -1
  j    rows
done:
  mv   a0, t0
  ret
~~~
```

## Step 2: Print a grid of column numbers

Now each cell prints something: its **column number**, as a digit. Row after row shows `123`, so you can see the inner counter at work. That means the inner counter counts **up** this time, 1, 2, 3, because its value is what gets printed. It is reset to 1 at the start of every row.

Printing a digit is the trick from [Printing in a loop](#/m5-prog-3): add `'0'` to make the character, store the byte in `buf`, then `write` 1 byte from there. Two more things from the last lessons matter. The width and height arrive in `a0` and `a1`, and `write` replaces `a0`, so copy both into `t` registers first. And `a0`, `a1`, `a2`, `a7` are set up again for every `write`.

The new line belongs to the **outer** loop, after the inner loop ends: once per row, not once per cell.

```text
 grid(3, 2):   row 1: column 1, 2, 3 -> "123", then "\n"
               row 2: column reset to 1 -> "123", then "\n"
 prints:
 123
 123
```

```quiz
`grid(w, h)` prints `h` lines, each with the column numbers 1 to `w`, and the new line is written once per row after the inner loop. What does `grid(0, 3)` print?

- [x] Three new lines: the inner loop runs zero times, but each of the 3 rows still ends its line.
- [ ] Nothing at all, because the width is 0 and so there is nothing to print in any row. :: Each row still ends with its new line. The new-line `write` is in the outer loop, which runs 3 times.
- [ ] `123`, because the inner loop always prints the first few columns. :: Nothing in the code has a default. With width 0 the inner test `column > width` is true at once, so no digit prints.
- [ ] It loops forever, because the column counter starts at 1 and never equals 0. :: The inner loop stops when the column is greater than the width, not when it reaches 0. 1 > 0 stops it at once.

> Nothing in the loops says "skip the rows if the width is 0", so the rows are printed empty. A rule like "N = 0 prints nothing" needs an extra test, as in `laughter` ([Printing in a loop](#/m5-prog-3)).
```

```code
title: Print a grid of column numbers
lang: riscv
hint: Copy `a1` into `t0` (rows left) and `a0` into `t2` (the width) before any `write`. Keep the address of `buf` in `t5`.
hint: Outer loop on `t0`. At the top of each row `li t1, 1`. Inner loop while `t1` is not greater than `t2`: make the character with `addi t4, t1, '0'`, store it in `buf`, write it, then `addi t1, t1, 1`. After the inner loop write the new line.
hint: `mv t0, a1`, `mv t2, a0`, `la t5, buf`, `rows:`, `beqz t0, done`, `li t1, 1`, `cols:`, `bgt t1, t2, endrow`, `addi t4, t1, '0'`, `sb t4, 0(t5)`, write 1 byte from `t5`, `addi t1, t1, 1`, `j cols`, `endrow:`, write `nl`, `addi t0, t0, -1`, `j rows`, `done:`, `ret`.
Write `grid(w, h)` for `w` from 0 to 9, with `w` in `a0` and `h` in `a1`. It prints `h` lines, and each line is the column numbers `1` to `w` (for `grid(3, 2)`: `123`, new line, `123`, new line). When `w` is 0 it prints `h` empty lines. A byte of space `buf` and the new-line string are given. A `|` is printed after the grid in the empty cases so you can see exactly what was printed.

~~~starter
grid:
  ret

.data
buf: .word 0
nl:  .ascii "\n"
~~~
~~~check
case: grid(3, 2)
  li a0, 3
  li a1, 2
  call grid
expect out = 123\n123\n
case: grid(1, 4)
  li a0, 1
  li a1, 4
  call grid
expect out = 1\n1\n1\n1\n
case: grid(5, 1)
  li a0, 5
  li a1, 1
  call grid
expect out = 12345\n
case: grid(0, 3) prints three empty lines
  li a0, 0
  li a1, 3
  call grid
  li a0, 1
  addi sp, sp, -4
  li t0, 124
  sb t0, 0(sp)
  mv a1, sp
  li a2, 1
  li a7, 64
  ecall
  addi sp, sp, 4
expect out = \n\n\n|
case: grid(4, 0) prints nothing
  li a0, 4
  li a1, 0
  call grid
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
grid:
  mv   t0, a1
  mv   t2, a0
  la   t5, buf
rows:
  beqz t0, done
  li   t1, 1
cols:
  bgt  t1, t2, endrow
  addi t4, t1, '0'
  sb   t4, 0(t5)
  li   a0, 1
  mv   a1, t5
  li   a2, 1
  li   a7, 64
  ecall
  addi t1, t1, 1
  j    cols
endrow:
  li   a0, 1
  la   a1, nl
  li   a2, 1
  li   a7, 64
  ecall
  addi t0, t0, -1
  j    rows
done:
  ret

.data
buf: .word 0
nl:  .ascii "\n"
~~~
```

## Step 3: The classic bug: resetting in the wrong place

The most common mistake is to set the inner counter once, **before** the outer loop. The first row works. Then the column counter is left at 4 (one past the width), and it stays 4, because nothing puts it back:

```text
 rows left  column
    2          1, 2, 3   prints 1, 2, 3          <- row 1 fine
    2          4         4 > 3: end of row 1, new line
    1          4         4 > 3 at once: only a new line   <- row 2 empty
```

```quiz
In this `grid(3, 2)` the line `li t1, 1` was put just before the label `rows:` instead of just after it. What is printed?

~~~text
 li t1, 1         <- wrong place
 rows:
   beqz t0, done
   cols:   (while t1 <= 3: print the digit t1, add 1 to t1)
   endrow: (writes "\n", counts t0 down)
~~~

- [ ] `123` and `123`, the same two full rows as the correct version, since the loops are the same. :: The column counter is only set once. After row 1 it is 4, and nobody puts it back to 1.
- [ ] `123` on one line and nothing else. :: There are two rows, and each row writes its new line, so two lines come out.
- [x] `123`, then an empty line: row 1 is full, row 2 gets no digits but still ends its line.
- [ ] `123` then `456`, because the column keeps counting up into the next row. :: The inner test stops as soon as the column is greater than 3. At 4 it stops at once, so nothing more prints.

> The inner counter is used up by the first row. It has to be reloaded at the **top of every outer pass**, which means inside the outer loop.
```

```code
title: Reset in the right place
lang: riscv
hint: Compare the output for a 3 by 2 grid with what it should be. Only the first row has digits.
hint: The line `li t1, 1` runs once. It should run at the start of every row.
hint: Move `li t1, 1` to just after the `rows:` label and the `beqz t0, done` line.
This `grid(w, h)` has the bug from above: it prints only the first row. Move one line to fix it. Change nothing else.

~~~starter
grid:
  mv   t0, a1
  mv   t2, a0
  la   t5, buf
  li   t1, 1
rows:
  beqz t0, done
cols:
  bgt  t1, t2, endrow
  addi t4, t1, '0'
  sb   t4, 0(t5)
  li   a0, 1
  mv   a1, t5
  li   a2, 1
  li   a7, 64
  ecall
  addi t1, t1, 1
  j    cols
endrow:
  li   a0, 1
  la   a1, nl
  li   a2, 1
  li   a7, 64
  ecall
  addi t0, t0, -1
  j    rows
done:
  ret

.data
buf: .word 0
nl:  .ascii "\n"
~~~
~~~check
case: grid(3, 2)
  li a0, 3
  li a1, 2
  call grid
expect out = 123\n123\n
case: grid(2, 3)
  li a0, 2
  li a1, 3
  call grid
expect out = 12\n12\n12\n
case: grid(1, 1)
  li a0, 1
  li a1, 1
  call grid
expect out = 1\n
~~~
~~~solution
grid:
  mv   t0, a1
  mv   t2, a0
  la   t5, buf
rows:
  beqz t0, done
  li   t1, 1
cols:
  bgt  t1, t2, endrow
  addi t4, t1, '0'
  sb   t4, 0(t5)
  li   a0, 1
  mv   a1, t5
  li   a2, 1
  li   a7, 64
  ecall
  addi t1, t1, 1
  j    cols
endrow:
  li   a0, 1
  la   a1, nl
  li   a2, 1
  li   a7, 64
  ecall
  addi t0, t0, -1
  j    rows
done:
  ret

.data
buf: .word 0
nl:  .ascii "\n"
~~~
```

## Step 4: When the inner loop depends on the row

So far every row had the same length. Often the inner counter's start depends on which row you are on. Then the "reset" line is not a plain copy: it computes the new count from the row number.

Say row `y` prints the digit `y`, `y` times (the digit changes per row, the length grows per row). Rows are numbered 1, 2, 3 and the inner count starts at `y` itself. For 3 rows:

```text
 1
 22
 333
```

Now the reverse. For `n` = 3, row `y` prints the digit `y` **(n - y + 1)** times, so rows get shorter:

```text
 111      y = 1: 3 - 1 + 1 = 3 copies
 22       y = 2: 3 - 2 + 1 = 2 copies
 3        y = 3: 3 - 3 + 1 = 1 copy
```

The reset line becomes `sub t1, t3, t0` (n minus y) and `addi t1, t1, 1`.

```quiz
A program has an outer loop with `y` going 1, 2, 3, 4 and an inner loop whose counter is reset to `y` each row. Each inner pass prints the digit `y`. What does it print for 4 rows?

- [ ] `1234` on one line, four rows' worth of digits. :: The outer loop ends each row with a new line, so they are on four lines.
- [ ] `1`, `12`, `123`, `1234`, each on its own line. :: The digit printed is `y`, the row number, not the position in the row. Every cell in a row shows the same digit.
- [ ] `1111`, `2222`, `3333`, `4444`, a square. :: The inner counter starts at `y`, not at 4, so the rows get longer.
- [x] `1`, `22`, `333`, `4444`, each on its own line.

> The inner counter starts at `y` so row y has y cells. The digit is `y` as well, so row y is the digit y printed y times. Only the reset line decides the row length.
```

```code
title: A shrinking staircase
lang: riscv
hint: Count the rows up with `t0` from 1 to `n`. Each row, set the inner counter to `n - t0 + 1`.
hint: Make the digit's character with `addi t4, t0, '0'` and store it in `buf` before the inner loop. The new line goes after the inner loop.
hint: `mv t3, a0`, `li t0, 1`, `la t5, buf`, `rows:`, `bgt t0, t3, done`, `addi t4, t0, '0'`, `sb t4, 0(t5)`, `sub t1, t3, t0`, `addi t1, t1, 1`, `cols:`, `beqz t1, endrow`, write 1 byte from `t5`, `addi t1, t1, -1`, `j cols`, `endrow:`, write `nl`, `addi t0, t0, 1`, `j rows`, `done:`, `ret`.
Write `shrink(n)` for n from 0 to 9. Row `y` (for y = 1 to n) prints the digit `y` `n - y + 1` times and ends its line. For n = 3 it prints `111`, `22`, `3`. For n = 0 it prints nothing. The two strings are given.

~~~starter
shrink:
  ret

.data
buf: .word 0
nl:  .ascii "\n"
~~~
~~~check
case: shrink(3)
  li a0, 3
  call shrink
expect out = 111\n22\n3\n
case: shrink(1)
  li a0, 1
  call shrink
expect out = 1\n
case: shrink(4)
  li a0, 4
  call shrink
expect out = 1111\n222\n33\n4\n
case: shrink(0) prints nothing
  li a0, 0
  call shrink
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
shrink:
  mv   t3, a0
  li   t0, 1
  la   t5, buf
rows:
  bgt  t0, t3, done
  addi t4, t0, '0'
  sb   t4, 0(t5)
  sub  t1, t3, t0
  addi t1, t1, 1
cols:
  beqz t1, endrow
  li   a0, 1
  mv   a1, t5
  li   a2, 1
  li   a7, 64
  ecall
  addi t1, t1, -1
  j    cols
endrow:
  li   a0, 1
  la   a1, nl
  li   a2, 1
  li   a7, 64
  ecall
  addi t0, t0, 1
  j    rows
done:
  ret

.data
buf: .word 0
nl:  .ascii "\n"
~~~
```

## Step 5: Put it together

A checkerboard has `#` where the row number plus the column number is even, and `.` where it is odd. Moving one cell right flips it, and moving one row down flips it too. The low bit of `row + column` is 0 for `#` and 1 for `.`, and `andi x, x, 1` keeps just that bit ([Bits: logic and shift instructions](#/m5-rv-3) used the same mask idea).

```text
 checker(3) prints:        r+c:   0 1 2
 #.#                              1 2 3
 .#.                              2 3 4
 #.#
```

```quiz
To choose `#` or `.` for the cell in row `t0`, column `t1`, the code does `add t4, t0, t1`. What should come next to get 1 for a dot?

- [ ] `andi t4, t0, 1`, the low bit of the row number alone. :: That ignores the column. Every cell in a row would be the same, so you would print stripes.
- [x] `andi t4, t4, 1`, the low bit of row plus column.
- [ ] `slli t4, t4, 1`, shift the sum left one bit. :: A left shift doubles the sum. It never gives a 0 or 1 flag.
- [ ] `srli t4, t4, 31`, the top bit of the sum. :: The top bit of a small positive sum is always 0, so every cell would be a `#`.

> A low bit is the "odd or even" bit. Row plus column is odd exactly when the cell is a dot, so the low bit of the sum is the flag.
```

```code
title: A checkerboard
lang: riscv
hint: Count rows with `t0` and columns with `t1`, both from 0 up to `n - 1`. Reset `t1` to 0 at the start of every row.
hint: For each cell, `add t4, t0, t1`, `andi t4, t4, 1`, then pick `hash` or `dot` for `a1`. The new line goes at the end of each row.
hint: `mv t3, a0`, `li t0, 0`, `rows:`, `bge t0, t3, done`, `li t1, 0`, `cols:`, `bge t1, t3, endrow`, `add t4, t0, t1`, `andi t4, t4, 1`, `la a1, hash`, `beqz t4, put`, `la a1, dot`, `put:`, `li a0, 1`, `li a2, 1`, `li a7, 64`, `ecall`, `addi t1, t1, 1`, `j cols`, `endrow:`, write `nl`, `addi t0, t0, 1`, `j rows`, `done:`, `ret`.
Write `checker(n)` with `n` in `a0`: it prints an `n` by `n` checkerboard with `#` in the top-left corner, one row per line. `checker(0)` prints nothing. The three strings are given.

~~~starter
checker:
  ret

.data
hash: .ascii "#"
dot:  .ascii "."
nl:   .ascii "\n"
~~~
~~~check
case: checker(3)
  li a0, 3
  call checker
expect out = #.#\n.#.\n#.#\n
case: checker(2)
  li a0, 2
  call checker
expect out = #.\n.#\n
case: checker(1)
  li a0, 1
  call checker
expect out = #\n
case: checker(0) prints nothing
  li a0, 0
  call checker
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
checker:
  mv   t3, a0
  li   t0, 0
rows:
  bge  t0, t3, done
  li   t1, 0
cols:
  bge  t1, t3, endrow
  add  t4, t0, t1
  andi t4, t4, 1
  la   a1, hash
  beqz t4, put
  la   a1, dot
put:
  li   a0, 1
  li   a2, 1
  li   a7, 64
  ecall
  addi t1, t1, 1
  j    cols
endrow:
  li   a0, 1
  la   a1, nl
  li   a2, 1
  li   a7, 64
  ecall
  addi t0, t0, 1
  j    rows
done:
  ret

.data
hash: .ascii "#"
dot:  .ascii "."
nl:   .ascii "\n"
~~~
```

Lab 8 Parts C and D go on from here. The loops get a different inner length per row, and then the whole thing moves into a subroutine, `tri(NX, NY)`, that `main` calls twice. That is the lab itself, so this course does not write it. The skills it needs are covered in [Calling a function and coming back](#/m5-fn-1) and [Functions that call functions](#/m5-fn-4).

## Recap

- Nested loops multiply: the inner body runs rows times cells per row.
- Each loop needs its own counter in its own `t` register. The width and height arrive in `a0` and `a1`, so copy them out before the first `write`.
- Reset the inner counter at the top of every outer pass, inside the outer loop. Doing it once before the outer loop prints only the first row.
- The new line at the end of a row belongs to the outer loop, after the inner loop.
- When the row length depends on the row, the reset line computes it (`n - y + 1`).
