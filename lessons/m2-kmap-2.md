# Minimizing with K-maps

```video
j0tcU67SNQE | Karnaugh Map Rules: Cell Grouping and Boolean Function Formation · Engineering Funda · 14 min
```

By the end of this lesson you can minimize a 4-input function with a K-map, and tell which circles the answer really needs.

## Step 1: A 4 × 4 map and the rules

With four inputs there are 16 rows, so the map is 4 × 4. AB goes across the top and CD goes down the side, **both** in Gray order: 00, 01, 11, 10. You met that order in [Karnaugh maps: combining on a grid](#/m2-kmap-1).

Now the map wraps both ways. The left and right columns are neighbours, and so are the top and bottom rows (`CD=00` and `CD=10` differ only in C). So the four **corners** are one block of four: `0000`, `0010`, `1000`, `1010`. B is 0 and D is 0 in all of them, so the corners circle reads `B'D'`.

To see it, roll the map: move the last column to the front and the last row to the top. Each label still differs from the next by one bit, so it is the same map, and the corners meet as an ordinary square:

```text
Y       AB=00  AB=01  AB=11  AB=10
CD=00      1a     0      0      1a
CD=01      0      0      0      0
CD=11      0      0      0      0
CD=10      1a     0      0      1a

a: B'D'
```

Rolled:

```text
Y       AB=10  AB=00  AB=01  AB=11
CD=10      1a     1a     0      0
CD=00      1a     1a     0      0
CD=01      0      0      0      0
CD=11      0      0      0      0

a: B'D'
```

The rules, from Lecture 5 (Sep 24), slide 47, and the textbook:

- Every 1 is inside at least one circle. A 1 may be in several.
- A circle holds only 1s.
- A circle is a rectangle 1, 2 or 4 squares tall and 1, 2 or 4 squares wide, so it holds 1, 2, 4, 8 or 16 squares. It may wrap around the edges.
- Each circle is as large as possible.
- Use as few circles as possible.

Each doubling drops one more input: a pair keeps 3 letters, a block of four keeps 2, a block of eight keeps 1. Here the middle block of four is circled:

```text
Y       AB=00  AB=01  AB=11  AB=10
CD=00      0      0      0      0
CD=01      0      1a     1a     0
CD=11      0      1a     1a     0
CD=10      0      0      0      0

a: BD
```

B=1 and D=1 in all four squares. A and C change, so they drop: `a` reads `BD`.

```quiz
In a 4-input map, which squares are neighbours of the top-left square, `AB=00, CD=00`? Select all that apply.

- [x] `AB=01, CD=00`, the square to its right.
- [x] `AB=00, CD=01`, the square below it.
- [x] `AB=10, CD=00`, at the far right end of the top row.
- [x] `AB=00, CD=10`, at the bottom of the first column.
- [ ] `AB=01, CD=01`, the square diagonally below it. :: Diagonal squares differ in two inputs (B and D here). Only squares in the same row or column can be neighbours.
- [ ] `AB=11, CD=00`, two squares along the top row. :: `00` and `11` differ in both A and B. That square is two steps away in either direction.

> Every square has exactly four neighbours: up, down, left and right, counting the wrap. For `0000` they are `0100`, `0001`, `1000` and `0010`. Each one differs from `0000` in exactly one input.
```

```code
title: Read a column and the corners
lang: sv
hint: Circle `a` is the whole column `AB=10`. A=1 and B=0 in all four squares, and C and D both change.
hint: Circle `b` is the four corners. Which two inputs are the same in `0000`, `0010`, `1000` and `1010`?
hint: `assign g1 = a & ~b;` and `assign g2 = ~b & ~d;`
Write the product for circle `a` as `g1`, and for circle `b` as `g2`, in the module `two_circles`.

~~~text
Y       AB=00  AB=01  AB=11  AB=10
CD=00      1b     0      0      1ab
CD=01      0      0      0      1a
CD=11      0      0      0      1a
CD=10      1b     0      0      1ab

a: ?
b: ?
~~~

The starter wrote one minterm for each circle instead of reading the whole circle.

~~~starter
module two_circles(input logic a, b, c, d, output logic g1, g2);
  assign g1 = a & ~b & ~c & ~d;
  assign g2 = ~a & ~b & ~c & ~d;
endmodule
~~~
~~~check
logic a, b, c, d, g1, g2;
int bad1 = 0, bad2 = 0;
string first1 = "", first2 = "";
two_circles dut(.a(a), .b(b), .c(c), .d(d), .g1(g1), .g2(g2));
initial begin
  for (int i = 0; i < 16; i++) begin
    {a, b, c, d} = i[3:0]; #1
    if (g1 !== (a & ~b)) begin
      if (bad1 == 0) first1 = $sformatf("a=%b b=%b c=%b d=%b: expected %b, got %b", a, b, c, d, a & ~b, g1);
      bad1++;
    end
    if (g2 !== (~b & ~d)) begin
      if (bad2 == 0) first2 = $sformatf("a=%b b=%b c=%b d=%b: expected %b, got %b", a, b, c, d, ~b & ~d, g2);
      bad2++;
    end
  end
  `CHECK_TRUE("g1 (the column) is right on all 16 rows", bad1 == 0, $sformatf("%0d rows wrong. First wrong row: %s", bad1, first1))
  `CHECK_TRUE("g2 (the corners) is right on all 16 rows", bad2 == 0, $sformatf("%0d rows wrong. First wrong row: %s", bad2, first2))
  {a, b, c, d} = 4'b1011; #1 `CHECK("a=1 b=0 c=1 d=1 -> g1", g1, 1'b1)
  {a, b, c, d} = 4'b0010; #1 `CHECK("a=0 b=0 c=1 d=0 -> g2", g2, 1'b1)
  $finish;
end
~~~
~~~solution
module two_circles(input logic a, b, c, d, output logic g1, g2);
  assign g1 = a & ~b;
  assign g2 = ~b & ~d;
endmodule
~~~
```

## Step 2: A whole 4-input map

From Lecture 5 (Sep 24), slides 48-49. The 1s are on rows 0, 2, 3, 5, 6, 7, 8, 9 and 10 of the truth table. Copied into the map and circled:

```text
Y       AB=00  AB=01  AB=11  AB=10
CD=00      1d     0      0      1cd
CD=01      0      1b     0      1c
CD=11      1a     1ab    0      0
CD=10      1ad    1a     0      1d

a: A'C
b: A'BD
c: AB'C'
d: B'D'
```

- `a`: the block of four in columns `00`, `01` and rows `11`, `10`. A=0 and C=1 throughout, so `A'C`.
- `b`: the 1 at `0101` has 0s above, to the left and to the right. Its only neighbouring 1 is `0111` below it, so it gets a pair: `A'BD`. It can't grow to four: every block of four holding both squares also takes in a 0 (`0100`, `0001` or `1101`).
- `c`: `1001` pairs with `1000` above it: `AB'C'`.
- `d`: the four corners, `B'D'`. This covers the last 1, at `1010`.

So `Y = A'BD + A'C + AB'C' + B'D'`. A good order: start with the 1s that have only one way to be circled (like `0101`), then cover what is left with the biggest circles. In the lecture, the instructor first tried a circle of three (not allowed: no product covers three squares) and circles that could still grow (allowed, but not minimal).

```code
title: A row, a column and a square
lang: sv
hint: The top row (`CD=00`) is all 1s: one circle of four. The column `AB=01` is all 1s: another circle of four.
hint: That leaves `1101`. The biggest circle holding it is the block of four in columns `01`, `11` and rows `00`, `01`: B=1 and C=0 throughout.
hint: `assign y = ~a & b | b & ~c | ~c & ~d;`
Minimize this map and write the result as the module `row_col`. With 16 rows, the check counts the rows that don't match and shows you the first one.

~~~text
Y       AB=00  AB=01  AB=11  AB=10
CD=00      1      1      1      1
CD=01      0      1      1      0
CD=11      0      1      0      0
CD=10      0      1      0      0
~~~

~~~starter
module row_col(input logic a, b, c, d, output logic y);
  assign y = ~a & b | ~c & ~d;
endmodule
~~~
~~~check
logic a, b, c, d, y;
logic [15:0] col = 16'b1000_1111_1000_1100;  // Y for rows 0..15
int bad = 0;
string first = "";
row_col dut(.a(a), .b(b), .c(c), .d(d), .y(y));
initial begin
  for (int i = 0; i < 16; i++) begin
    {a, b, c, d} = i[3:0]; #1
    if (y !== col[15-i]) begin
      if (bad == 0) first = $sformatf("a=%b b=%b c=%b d=%b: expected %b, got %b", a, b, c, d, col[15-i], y);
      bad++;
    end
  end
  `CHECK_TRUE("all 16 rows match the map", bad == 0, $sformatf("%0d rows wrong. First wrong row: %s", bad, first))
  {a, b, c, d} = 4'b1101; #1 `CHECK("a=1 b=1 c=0 d=1", y, 1'b1)
  {a, b, c, d} = 4'b1001; #1 `CHECK("a=1 b=0 c=0 d=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module row_col(input logic a, b, c, d, output logic y);
  assign y = ~a & b | b & ~c | ~c & ~d;
endmodule
~~~
```

The check proves your equation matches the map, not that it is the shortest. A pair or a single square in place of a block of four would pass too. So type it.

```quiz
Type the minimal SOP for the map in "A row, a column and a square", with the literals in each product and the products in alphabetical order.

= A'B + BC' + C'D'
= C'D' + A'B + BC'
hint: Three circles, each a block of four, so each keeps two letters.
hint: The top row reads `C'D'` and the column `AB=01` reads `A'B`. The 1 at `1101` needs a third block of four.

> The top row is a block of four: C=0 and D=0 throughout, so `C'D'`. The column `AB=01` is a block of four: `A'B`. The 1 at `1101` has two neighbouring 1s, `1100` and `0101`, and together with `0100` they make a block of four where B=1 and C=0: `BC'`. Three blocks of four, six letters. If you wrote a pair such as `ABC'` there, it covers the same 1 but keeps a letter it could drop.
```

## Step 3: Prime implicants

Recall from [Sum of products](#/m2-bool-2) that an **implicant** is a product of literals. On a K-map, any legal circle of 1s is an implicant. From Lecture 5, slide 46: a **prime implicant** is an implicant whose circle is as large as possible. You cannot double it in any direction and still have only 1s inside.

Why it matters: a circle that is not prime keeps a letter it could drop. Its AND gate has an input it does not need. So every circle in a minimal answer is a prime implicant.

From the textbook (Figure 2.52), a common error: circling a lone 1 as a single square when it has a neighbouring 1. The single square is an implicant, but not prime. Joining it with the neighbour drops a letter.

Example, from the map in Step 2: a pair holding `0011` and `0010` reads `A'B'C`. It is an implicant, but not prime: it doubles into the block `0011`, `0010`, `0111`, `0110`, which is all 1s. That block is circle `a`, `A'C`.

```quiz
In the Step 2 map, circle `c` holds `1000` and `1001` (`AB'C'`). Is it a prime implicant?

- [ ] No: `1000` is also a corner, so `c` belongs in the corners block. :: The corners block is a different circle, `d`. The question is whether `c` itself can double, and every doubling of it takes in a 0.
- [x] Yes: every way of doubling it takes in a 0.
- [ ] No: it is only a pair, and a prime implicant must hold four. :: A prime can be any size, even a single square. It only has to be unable to grow.
- [ ] Yes: any circle that is in the final answer is prime by definition. :: That is backwards: a minimal answer uses only primes, but being chosen does not make a circle prime. Check whether it can grow.

> Try every doubling of `{1000, 1001}`. Add column `00`: `0001` is 0. Add column `11`: `1100` and `1101` are 0. Make it four tall: `1011` is 0. Each try hits a 0, so `AB'C'` is prime.
```

```code
title: Grow the circle
lang: sv
hint: Can the circle `a` double? Look along its row, `CD=11`.
hint: The whole row `CD=11` is 1s. A row of four keeps only the two inputs that never change there: C=1 and D=1.
hint: `assign g = c & d;`
Someone circled the pair `a` (`ACD`) in this map. It is not prime. Write the prime implicant it grows into as the module `grow`.

~~~text
Y       AB=00  AB=01  AB=11  AB=10
CD=00      0      0      0      0
CD=01      0      0      0      0
CD=11      1      1      1a     1a
CD=10      1      1      0      1

a: ACD
~~~

~~~starter
module grow(input logic a, b, c, d, output logic g);
  assign g = a & c & d;
endmodule
~~~
~~~check
logic a, b, c, d, g;
int bad = 0;
string first = "";
grow dut(.a(a), .b(b), .c(c), .d(d), .g(g));
initial begin
  for (int i = 0; i < 16; i++) begin
    {a, b, c, d} = i[3:0]; #1
    if (g !== (c & d)) begin
      if (bad == 0) first = $sformatf("a=%b b=%b c=%b d=%b: expected %b, got %b", a, b, c, d, c & d, g);
      bad++;
    end
  end
  `CHECK_TRUE("g is the grown circle on all 16 rows", bad == 0, $sformatf("%0d rows wrong. First wrong row: %s", bad, first))
  {a, b, c, d} = 4'b0011; #1 `CHECK("a=0 b=0 c=1 d=1", g, 1'b1)
  {a, b, c, d} = 4'b0010; #1 `CHECK("a=0 b=0 c=1 d=0", g, 1'b0)
  $finish;
end
~~~
~~~solution
module grow(input logic a, b, c, d, output logic g);
  assign g = c & d;
endmodule
~~~
```

## Step 4: Not every prime implicant is needed

From DDCA Exercise 2.21: "Alyssa P. Hacker says that any Boolean function can be written in minimal sum-of-products form as the sum of all of the prime implicants of the function. Ben Bitdiddle says that there are some functions whose minimal equation does not involve all of the prime implicants. Explain why Alyssa is right or provide a counterexample demonstrating Ben's point."

The textbook's solution uses this map. It has four prime implicants:

```text
Y       AB=00  AB=01  AB=11  AB=10
CD=00      1ad    0      1bc    1cd
CD=01      0      0      1b     0
CD=11      0      0      0      0
CD=10      1a     0      0      0

a: A'B'D'
b: ABC'
c: AC'D'
d: B'C'D'
```

Start with the 1s that only one prime covers. `0010` is only in `a`, and `1101` is only in `b`, so both are needed. Together they cover `0000`, `0010`, `1100` and `1101`. Only `1000` is left, and **either** `c` or `d` covers it. Take one. The other is a prime implicant whose 1s are all covered already, so it would add a gate for nothing.

```code
title: From DDCA Exercise 2.21: three circles
lang: sv
hint: `A'B'D'` and `ABC'` are both needed. Which 1 do they leave uncovered?
hint: `1000` is left. Cover it with `AC'D'` or with `B'C'D'`, either one.
hint: `assign y = ~a & ~b & ~d | a & b & ~c | a & ~c & ~d;`
Write a minimal SOP for the map above as the module `ex2_21`: the two primes every answer needs, plus one of the other two. That is three products in all.

~~~starter
module ex2_21(input logic a, b, c, d, output logic y);
  assign y = ~a & ~b & ~d | a & b & ~c;
endmodule
~~~
~~~check
logic a, b, c, d, y;
logic [15:0] col = 16'b1010_0000_1000_1100;  // Y for rows 0..15
int bad = 0;
string first = "";
ex2_21 dut(.a(a), .b(b), .c(c), .d(d), .y(y));
initial begin
  for (int i = 0; i < 16; i++) begin
    {a, b, c, d} = i[3:0]; #1
    if (y !== col[15-i]) begin
      if (bad == 0) first = $sformatf("a=%b b=%b c=%b d=%b: expected %b, got %b", a, b, c, d, col[15-i], y);
      bad++;
    end
  end
  `CHECK_TRUE("all 16 rows match the map", bad == 0, $sformatf("%0d rows wrong. First wrong row: %s", bad, first))
  {a, b, c, d} = 4'b1000; #1 `CHECK("a=1 b=0 c=0 d=0", y, 1'b1)
  {a, b, c, d} = 4'b0100; #1 `CHECK("a=0 b=1 c=0 d=0", y, 1'b0)
  $finish;
end
~~~
~~~solution
module ex2_21(input logic a, b, c, d, output logic y);
  assign y = ~a & ~b & ~d | a & b & ~c | a & ~c & ~d;
endmodule
~~~
```

```quiz
So who is right in DDCA Exercise 2.21?

- [ ] Alyssa: a minimal SOP must use every prime, or some 1 is left out. :: Leaving out `c` here loses no 1: `1000` is still covered by `d`, and `1100` by `b`.
- [x] Ben: this map needs only three of its four primes.
- [ ] Alyssa: Ben's map has a fifth prime that makes all of them needed. :: List them: `A'B'D'`, `ABC'`, `AC'D'`, `B'C'D'`. No other block of 1s is as large as possible.
- [ ] Ben, but only because the map wraps; flat maps use every prime. :: Wrapping is not the reason. Any map where a prime's 1s are all covered by others has a prime you can drop.

> A prime is needed only if it covers some 1 that no chosen circle covers. Here `A'B'D'` and `ABC'` are forced, and then `AC'D'` and `B'C'D'` each cover just the one leftover 1, `1000`. Pick one: `Y = A'B'D' + ABC' + AC'D'` or `Y = A'B'D' + ABC' + B'C'D'`. Both are minimal, and neither uses all four primes.
```

## Step 5: Put it together

From DDCA Exercise 2.5 (d): "Minimize each of the Boolean equations from Exercise 2.1." In the [Unit 1 practice](#/m2-bool-practice) you did table (d) by algebra. Now do it with a K-map. Here is table (d), in two halves (A=0 on the left, A=1 on the right):

```text
A B C D | Y        A B C D | Y
0 0 0 0 | 1        1 0 0 0 | 1
0 0 0 1 | 1        1 0 0 1 | 0
0 0 1 0 | 1        1 0 1 0 | 1
0 0 1 1 | 1        1 0 1 1 | 0
0 1 0 0 | 0        1 1 0 0 | 0
0 1 0 1 | 0        1 1 0 1 | 0
0 1 1 0 | 0        1 1 1 0 | 1
0 1 1 1 | 0        1 1 1 1 | 0
```

On paper: draw the 4 × 4 map with both sides in Gray order, copy the 1s, then circle. Watch for a circle that wraps.

```code
title: From DDCA Exercise 2.5 (d), with a K-map
lang: sv
hint: The whole column `AB=00` is 1s: one circle of four.
hint: The four corners are all 1s too. That leaves `1110`, which pairs with `1010` to its right.
hint: `assign y = ~a & ~b | ~b & ~d | a & c & ~d;`
Write the minimal SOP for table (d) as the module `ex2_5d_kmap`.

~~~starter
module ex2_5d_kmap(input logic a, b, c, d, output logic y);
  assign y = ~a & ~b;
endmodule
~~~
~~~check
logic a, b, c, d, y;
logic [15:0] col = 16'b1111_0000_1010_0010;  // Y for rows 0..15
int bad = 0;
string first = "";
ex2_5d_kmap dut(.a(a), .b(b), .c(c), .d(d), .y(y));
initial begin
  for (int i = 0; i < 16; i++) begin
    {a, b, c, d} = i[3:0]; #1
    if (y !== col[15-i]) begin
      if (bad == 0) first = $sformatf("a=%b b=%b c=%b d=%b: expected %b, got %b", a, b, c, d, col[15-i], y);
      bad++;
    end
  end
  `CHECK_TRUE("all 16 rows match table (d)", bad == 0, $sformatf("%0d rows wrong. First wrong row: %s", bad, first))
  {a, b, c, d} = 4'b1110; #1 `CHECK("a=1 b=1 c=1 d=0", y, 1'b1)
  {a, b, c, d} = 4'b1011; #1 `CHECK("a=1 b=0 c=1 d=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module ex2_5d_kmap(input logic a, b, c, d, output logic y);
  assign y = ~a & ~b | ~b & ~d | a & c & ~d;
endmodule
~~~
```

```quiz
Type the minimal SOP for table (d), with the literals in each product and the products in alphabetical order.

= A'B' + ACD' + B'D'
hint: Three circles: a column of four, the four corners, and one pair.
hint: The pair is `1110` with `1010`: A=1, C=1 and D=0 in both.

> Column `AB=00` is all 1s, so `A'B'`; the four corners are all 1s, so `B'D'`; and `1110` pairs with `1010` in the bottom row, so `ACD'`. That is the same answer the algebra gave, `A'B' + ACD' + B'D'`, but the map shows at a glance that no circle can grow and none can be dropped.
```

## Recap

- A 4-input map has AB across and CD down, both in Gray order. It wraps left-right **and** top-bottom, so the four corners form one block.
- Circles are rectangles of 1, 2, 4, 8 or 16 squares holding only 1s. Each doubling drops one more input.
- A **prime implicant** is a circle that cannot grow. A minimal SOP uses only primes.
- Not every prime is needed. Start with the 1s that only one prime covers; then cover what is left with as few circles as possible.
