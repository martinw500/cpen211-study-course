# Karnaugh maps: combining on a grid

```video
UfZKvPQku8w | Karnaugh Maps – Simplify Boolean Expressions · Computer Science Lessons · 7 min
```

By the end of this lesson you can redraw a 3-input truth table as a Karnaugh map and read a short equation off it by circling neighbouring 1s.

If the video puts the inputs on different sides of the map, that is fine: any layout works as long as neighbouring squares differ in one input. This course puts AB across the top and C down the side, like Lecture 5 and the textbook.

## Step 1: A truth table folded into a grid

In [Simplifying an equation](#/m2-bool-5), the main move was **combining**: `PA + PA' = P`. Two products that differ in exactly one literal merge, and that literal drops out. The hard part was spotting which products pair up in a long list.

A **Karnaugh map** (K-map) is the truth table redrawn as a grid, so that the pairs sit next to each other. A 3-input map has 8 squares, one per row of the table. The columns are the values of AB, the rows are the values of C, and each square holds Y for that row.

From Lecture 5 (Sep 24), slide 42. Y is 1 only on rows `000` and `001`:

```text
Y      AB=00  AB=01  AB=11  AB=10
C=0      1      0      0      0
C=1      1      0      0      0
```

Look at the column order: 00, 01, 11, 10, not 00, 01, 10, 11. From each column to the next, only **one** bit changes: 00→01 flips B, 01→11 flips A, 11→10 flips B. In counting order, 01→10 would flip both. An order where each step changes one bit is called a **Gray code**. Here is the minterm in each square:

```text
        AB=00    AB=01    AB=11    AB=10
C=0     A'B'C'   A'BC'    ABC'     AB'C'
C=1     A'B'C    A'BC     ABC      AB'C
```

Any two squares side by side (or one above the other) share every literal but one. That is exactly the pair that combining needs.

```quiz
In a 3-input K-map laid out like the one above, which square holds the truth-table row `A=1, B=1, C=0`?

- [x] The third column (`AB=11`), top row (`C=0`).
- [ ] The fourth column, top row, since `11` is the largest. :: The columns are in Gray order, not counting order. The fourth column is `AB=10`.
- [ ] The third column, bottom row, since it is row 6. :: The map's row is set by C alone. Here C=0, so it is the top row.
- [ ] The fourth column, bottom row: 110 is near the end. :: Squares are not in truth-table order. Find the column from AB and the row from C.

> Read AB for the column and C for the row. `AB=11` is the third column, because the order is 00, 01, 11, 10. `C=0` is the top row. The square holds the minterm `ABC'`.
```

```code
title: Read a map back into an equation
lang: sv
hint: The two 1s are in columns `AB=11` (row C=0) and `AB=10` (row C=1). Remember the columns go 00, 01, 11, 10.
hint: The squares are rows `110` and `101` of the truth table. Their minterms are `ABC'` and `AB'C`.
hint: `assign y = a & b & ~c | a & ~b & c;`
Here is a K-map. Write `y` as a sum of minterms, one per 1, in the module `read_map`.

~~~text
Y      AB=00  AB=01  AB=11  AB=10
C=0      0      0      1      0
C=1      0      0      0      1
~~~

The starter read the columns in counting order (00, 01, 10, 11). Press Check to see which rows that breaks.

~~~starter
module read_map(input logic a, b, c, output logic y);
  assign y = a & ~b & ~c | a & b & c;
endmodule
~~~
~~~check
logic a, b, c, y;
read_map dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, 1'(i == 6 || i == 5))
  end
  $finish;
end
~~~
~~~solution
module read_map(input logic a, b, c, output logic y);
  assign y = a & b & ~c | a & ~b & c;
endmodule
~~~
```

## Step 2: A circle of two drops one letter

Now circle the two 1s from slide 42. They are one above the other, in column `AB=00`:

```text
Y      AB=00  AB=01  AB=11  AB=10
C=0      1a     0      0      0
C=1      1a     0      0      0

a: A'B'
```

The letter `a` marks the squares inside the circle. To read a circle, look at each input across its squares:

- A is 0 in both squares. It stays, as `A'`.
- B is 0 in both. It stays, as `B'`.
- C is 0 in one and 1 in the other. It **changes**, so it drops out.

So `Y = A'B'`. That is the combining theorem done by eye: `A'B'C' + A'B'C = A'B'`. The rule: an input that has the same value everywhere in the circle stays (plain for 1, primed for 0). An input that changes inside the circle drops out.

Think of the hardware. Each circle becomes one AND gate, and the letters you keep are its input wires. Two separate minterms needed two 3-input AND gates. One circle of two needs a single 2-input AND gate.

```quiz
A circle holds the two squares `AB=11` and `AB=10`, both in row `C=0`. Which input drops out?

- [ ] A, because it is the first letter of the column label. :: A is 1 in both squares (`11` and `10`), so it stays.
- [x] B, because it is 1 in one square and 0 in the other.
- [ ] C, because both squares are in the C=0 row. :: Being 0 in both squares means C stays, as `C'`.
- [ ] None of them, because the two squares sit in different columns. :: Neighbouring columns differ in one input. That one input is what drops out.

> A is 1 in both squares and C is 0 in both, so they stay. B is 1 in `AB=11` and 0 in `AB=10`, so it drops. The circle reads `AC'`.
```

```code
title: Read one circle
lang: sv
hint: The circle covers `AB=00` and `AB=01` in row C=1. Check each input across those two squares.
hint: A is 0 in both, C is 1 in both, and B changes. So keep `A'` and `C`, and drop B.
hint: `assign g = ~a & c;`
Write the product for the circle `a` as the module `circle_g`.

~~~text
Y      AB=00  AB=01  AB=11  AB=10
C=0      0      0      0      0
C=1      1a     1a     0      0

a: ?
~~~

The starter wrote the minterm of one square only, so it misses the other.

~~~starter
module circle_g(input logic a, b, c, output logic g);
  assign g = ~a & ~b & c;
endmodule
~~~
~~~check
logic a, b, c, g;
circle_g dut(.a(a), .b(b), .c(c), .g(g));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), g, 1'(~a & c))
  end
  $finish;
end
~~~
~~~solution
module circle_g(input logic a, b, c, output logic g);
  assign g = ~a & c;
endmodule
~~~
```

## Step 3: Cover every 1, with big circles

A whole function needs every 1 inside some circle. Each circle is one product, and you OR the products. From Lecture 5 (Sep 24), slide 45. Y is 1 on rows `010`, `011` and `111`:

```text
Y      AB=00  AB=01  AB=11  AB=10
C=0      0      1a     0      0
C=1      0      1ab    1b     0

a: A'B
b: BC
```

Circle `a` is the column `AB=01`: A=0 and B=1 in both squares, C changes, so it reads `A'B`. Circle `b` is the pair in row C=1: B=1 and C=1 in both, A changes, so it reads `BC`. So `Y = A'B + BC`.

The square `011` is in both circles. That is allowed. It is the same as copying a term with idempotency (T3') before combining twice, as you did in [Simplifying an equation](#/m2-bool-5).

A circle can also hold **four** squares. Then **two** inputs change inside it, and both drop out. In this map, the four 1s fill columns `AB=01` and `AB=11`:

```text
Y      AB=00  AB=01  AB=11  AB=10
C=0      0      1a     1a     0
C=1      0      1a     1a     0

a: B
```

Only B is the same (1) in all four squares, so `Y = B`. The bigger the circle, the fewer letters it keeps, and the smaller its AND gate. A circle holds 1, 2 or 4 squares (a power of two). Three is never allowed, because no single product is 1 on exactly three rows.

```code
title: A row of four and a pair
lang: sv
hint: The whole bottom row (C=1) is 1s. That circle of four keeps only `C`.
hint: The 1 at `AB=11, C=0` still needs a circle. Pair it with the square below it: A=1 and B=1 in both, C changes.
hint: `assign y = c | a & b;`
Circle this map and write the result as the module `four_pair`. The check compares your `y` with the map on all 8 rows.

~~~text
Y      AB=00  AB=01  AB=11  AB=10
C=0      0      0      1      0
C=1      1      1      1      1
~~~

~~~starter
module four_pair(input logic a, b, c, output logic y);
  assign y = c;
endmodule
~~~
~~~check
logic a, b, c, y;
four_pair dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, 1'(c | (a & b & ~c)))
  end
  $finish;
end
~~~
~~~solution
module four_pair(input logic a, b, c, output logic y);
  assign y = c | a & b;
endmodule
~~~
```

The check proves your equation is equal to the map, not that it is as short as possible. So type it too.

```quiz
Type the minimal SOP for the map in "A row of four and a pair", with the products in alphabetical order.

= AB + C
= C + AB
hint: One circle is the whole bottom row: four squares, so two inputs drop out.
hint: The other circle is a vertical pair in column `AB=11`.

> The bottom row is a circle of four: A and B both change, C is 1 everywhere, so it reads `C`. The 1 at `AB=11, C=0` pairs with the square below it, which reads `AB`. So `Y = AB + C`: one 2-input AND and one 2-input OR. (Pairing it with `AB=01` or `AB=10` instead is not possible: those squares hold 0.)
```

## Step 4: The map wraps around

The column after `AB=10` would be `AB=00` again, and `10` → `00` flips only A. So the right edge and the left edge are neighbours. Picture the map rolled into a tube, with the two edge columns touching.

From DDCA Example 2.9: minimize the function with this K-map.

```text
Y      AB=00  AB=01  AB=11  AB=10
C=0      1b     0      1a     1ab
C=1      1b     0      0      1b

a: AC'
b: B'
```

- Circle `b` is a square of four that wraps: columns `AB=10` and `AB=00`, both rows. B is 0 in all four squares. A and C change. So it reads `B'`.
- Circle `a` covers the last 1, at `AB=11, C=0`. The biggest circle that fits is a pair with `AB=10`: A=1 and C=0 in both, B changes. It reads `AC'`.

To see the wrap, roll the map: move the last column (`AB=10`) to the front. Each column still differs from the next by one bit, so it is the same map, and circle `b` is now an ordinary square of four:

```text
Y      AB=10  AB=00  AB=01  AB=11
C=0      1ab    1b     0      1a
C=1      1b     1b     0      0
```

So `Y = AC' + B'`. The top-right square is in both circles, so `AC'` could be as big as possible. Without the wrap, you would need two separate pairs for the `B'` squares.

```quiz
A map has 1s only at `AB=00, C=1` and `AB=10, C=1`, at opposite ends of the bottom row. What is the minimal SOP?

- [ ] `A'B'C + AB'C`, because the two squares do not touch. :: The edges wrap around. `00` and `10` differ only in A, so the two squares are neighbours and combine.
- [x] `B'C`, one circle that wraps around the edge.
- [ ] `C`, because both squares sit in the C=1 row. :: Only two of the four squares in that row are 1. A circle of four would include `AB=01` and `AB=11`, which are 0.
- [ ] `B'`, because B is 0 in both squares. :: C is 1 in both squares too, so it stays. `B'` alone would be a circle of four, taking in the two top-row squares, which hold 0.

> `AB=00` and `AB=10` differ only in A, so the two 1s form a pair across the edge. B is 0 in both and C is 1 in both, so the circle reads `B'C`. Check: `A'B'C + AB'C = B'C(A' + A) = B'C`.
```

```code
title: A pair across the edge
lang: sv
hint: The 1 at `AB=00, C=0` looks alone, but the map wraps: its neighbour on the left is `AB=10, C=0`.
hint: The wrapping pair is `AB=00` and `AB=10` in the top row. B=0 and C=0 in both, and A changes. The other pair is `AB=11` with `AB=10`: AC'.
hint: `assign w = ~b & ~c;` and `assign y = a & ~c | w;`
Minimize this map in the module `wrap_pair`. Write the circle that holds the 1 at `AB=00` as its own signal `w`, then `y` as the OR of your circles. The check tests `w` and `y` on all 8 rows.

~~~text
Y      AB=00  AB=01  AB=11  AB=10
C=0      1      0      1      1
C=1      0      0      0      0
~~~

The starter's `y` gives the right outputs, but it circled the 1 at `AB=00` as a single square, as if the map had hard edges. A single square keeps all three letters, so it is not as big as it can be. Press Check to see which rows the full circle covers.

~~~starter
module wrap_pair(input logic a, b, c, output logic w, y);
  assign w = ~a & ~b & ~c;
  assign y = a & ~c | w;
endmodule
~~~
~~~check
logic a, b, c, w, y;
wrap_pair dut(.a(a), .b(b), .c(c), .w(w), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("circle w at a=%b b=%b c=%b", a, b, c), w, 1'(~b & ~c))
    `CHECK($sformatf("y at a=%b b=%b c=%b", a, b, c), y, 1'(i == 0 || i == 4 || i == 6))
  end
  $finish;
end
~~~
~~~solution
module wrap_pair(input logic a, b, c, output logic w, y);
  assign w = ~b & ~c;
  assign y = a & ~c | w;
endmodule
~~~
```

## Step 5: Put it together

From DDCA Exercise 4.5: "Write an HDL module called minority. It receives three inputs, a, b, and c. It produces one output, y, that is TRUE if at least two of the inputs are FALSE."

Do it the K-map way, on paper first:

1. Write the truth table: y is 1 on each row with two or more 0s.
2. Copy those 1s into a 3-input map, columns in the order 00, 01, 11, 10.
3. Circle every 1 with the biggest circles you can. Remember the wrap.
4. Read one product per circle, and OR them.

```code
title: From DDCA Exercise 4.5: minority
lang: sv
hint: y is 1 on rows `000`, `001`, `010` and `100`. In the map that is column `AB=00` (both rows), `AB=01` top, and `AB=10` top.
hint: Three pairs cover them: column `AB=00` reads `A'B'`; `AB=00` with `AB=01` on top reads `A'C'`; `AB=00` with `AB=10` on top (the wrap) reads `B'C'`.
hint: `assign y = ~a & ~b | ~a & ~c | ~b & ~c;`
Write the module `minority`. The check runs all 8 rows.

~~~starter
module minority(input logic a, b, c, output logic y);
  assign y = ~a & ~b;
endmodule
~~~
~~~check
logic a, b, c, y;
minority dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, 1'(!a + !b + !c >= 2))
  end
  $finish;
end
~~~
~~~solution
module minority(input logic a, b, c, output logic y);
  assign y = ~a & ~b | ~a & ~c | ~b & ~c;
endmodule
~~~
```

```quiz
Type the minimal SOP for `minority`, with the literals in each product and the products in alphabetical order.

= A'B' + A'C' + B'C'
hint: The four 1s are `000`, `001`, `010`, `100`. The square `000` is next to each of the other three.
hint: You need three pairs, and every one of them includes the square `AB=00, C=0`. One pair wraps around the edge.

> In the map, the 1s are column `AB=00` (both rows) plus `AB=01` and `AB=10` in the top row. Square `000` is circled three times, once with each neighbour: down (`A'B'`), right (`A'C'`) and across the edge (`B'C'`). No circle of four fits, since every block of four holds a 0. So `y = A'B' + A'C' + B'C'`. It mirrors the majority function, `AB + AC + BC`, with every input inverted.
```

## Recap

- A **K-map** is a truth table drawn as a grid, one square per row. Columns and rows go in **Gray code** order, 00, 01, 11, 10, so neighbouring squares differ in one input.
- Circling two neighbouring 1s is the combining theorem: the input that changes inside the circle drops out. A circle of four drops two inputs.
- Read a circle by keeping each input that has the same value in all its squares: plain for 1, primed for 0.
- Cover every 1. Make circles as big as possible (1, 2 or 4 squares), and let them overlap.
- The left and right edges are neighbours: the map wraps around.
