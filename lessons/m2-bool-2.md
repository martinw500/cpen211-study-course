# Sum of products: cover the ones

```video
xnLBbOYYnHM | Sum of Products (Part 1) · Neso Academy · 13 min
```

By the end of this lesson you can read any truth table as an equation, by ORing together one AND term for each row where the output is 1.

## Step 1: A minterm is an AND gate that spots one row

[Truth tables](#/m1-gate-2) list every input row. Now you go the other way: from a table to an equation. First, four words from Lecture 4:

- A **complement** is a variable with a bar (here, a prime): `A'`, `B'`.
- A **literal** is a variable or its complement: `A`, `A'`, `B`, `B'` are four different literals.
- An **implicant** is a product (AND) of literals: `ABC`, `AC`, `BC'`.
- A **minterm** is a product that uses **every** input exactly once. With inputs A, B, C, `AB'C` is a minterm, but `AC` is not (B is missing).

Here is why minterms matter. A 3-input AND gate outputs 1 only when all three of its inputs are 1. Feed it `A`, `B'` and `C`, and its inputs are all 1 only when `A=1`, `B=0`, `C=1`. On every other row, at least one input is 0, and the gate outputs 0. So the minterm `AB'C` is a detector for exactly one row:

```text
A B C | AB'C
1 0 1 |  1     <- the only row where A=1, B'=1 and C=1
any other row |  0
```

The recipe: for each input, use the plain letter if it is 1 in that row, and the primed letter if it is 0.

```quiz
Inputs are A, B, C. Which minterm is 1 only on the row `A=0, B=1, C=1`?

- [ ] `AB'C'` :: This flips every literal. A plain letter means "this input is 1", so it spots row `A=1, B=0, C=0`.
- [x] `A'BC`
- [ ] `BC` :: `BC` is an implicant, not a minterm. It is 1 on two rows: `011` and `111`.
- [ ] `A' + B + C` :: That is a sum (OR), not a product. It is 1 on seven of the eight rows.

> In row `011`, A is 0, so use `A'`. B and C are 1, so use `B` and `C`. The AND gate `A'BC` has all three inputs at 1 only on that row.
```

```code
title: A one-row detector
lang: sv
hint: The row is `a=1, b=1, c=0`. Use the plain input when it is 1 in that row, and `~` when it is 0.
hint: The minterm is `ABC'`.
hint: `assign y = a & b & ~c;`
Write the module `row6`: `y` is 1 only on the row `a=1, b=1, c=0` (row number 6, since `110` is 6 in binary), and 0 on every other row.

~~~starter
module row6(input logic a, b, c, output logic y);
  assign y = a & b & c;
endmodule
~~~
~~~check
logic a, b, c, y;
row6 dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, 1'(i == 6))
  end
  $finish;
end
~~~
~~~solution
module row6(input logic a, b, c, output logic y);
  assign y = a & b & ~c;
endmodule
~~~
```

## Step 2: OR one minterm per 1-row

Number the rows by their binary value: row `00` is 0, row `01` is 1, and so on. The minterm for row *i* is called **m*i***. Here is a 2-input table from Lecture 4 with each row's minterm:

| A | B | Y | minterm |
|---|---|---|---|
| 0 | 0 | 0 | A'B'   m0 |
| 0 | 1 | 1 | A'B    m1 |
| 1 | 0 | 0 | AB'    m2 |
| 1 | 1 | 1 | AB     m3 |

Y is 1 on rows 1 and 3. So OR those two detectors: `Y = A'B + AB`. On row 1, the `A'B` gate fires, so Y = 1. On row 3, `AB` fires. On rows 0 and 2, neither fires, so Y = 0. That is exactly the table.

An OR of AND terms is called **sum-of-products** (**SOP**): "sum" for OR, "product" for AND. When every term is a minterm, it is the **canonical** SOP. The short way to write it is the list of 1-rows: `Y = Σ(1, 3)`, read "the sum of minterms 1 and 3". Lecture 5 calls this **covering the ones**.

```code
title: SOP from a 2-input table
lang: sv
hint: Y is 1 on rows `00` and `11`. Write one minterm for each.
hint: Row `00` is `A'B'`, row `11` is `AB`. OR them.
hint: `assign y = ~a & ~b | a & b;`
Write the canonical SOP for this table as the module `same2`:

| A | B | Y |
|---|---|---|
| 0 | 0 | 1 |
| 0 | 1 | 0 |
| 1 | 0 | 0 |
| 1 | 1 | 1 |

~~~starter
module same2(input logic a, b, output logic y);
  assign y = ~a & ~b;
endmodule
~~~
~~~check
logic a, b, y;
same2 dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0", y, 1'b1)
  a = 0; b = 1; #1 `CHECK("a=0 b=1", y, 1'b0)
  a = 1; b = 0; #1 `CHECK("a=1 b=0", y, 1'b0)
  a = 1; b = 1; #1 `CHECK("a=1 b=1", y, 1'b1)
  $finish;
end
~~~
~~~solution
module same2(input logic a, b, output logic y);
  assign y = ~a & ~b | a & b;
endmodule
~~~
```

Look at its column, `1001`: that is [XNOR](#/m1-gate-3). SOP rebuilt it out of only AND, OR and NOT. Every truth table can be built this way.

```quiz
A 2-input table has Y = 1 on rows `01` and `10` only. Type its Σ list, with commas, like `0, 3`.

= 1, 2
= 1,2
hint: Each row's number is its binary value.
hint: `01` is 1 and `10` is 2.

> The 1-rows are `01` = row 1 and `10` = row 2, so `Y = Σ(1, 2) = A'B + AB'`. Its column is `0110`: that's XOR.
```

## Step 3: Three inputs, same recipe

With three inputs there are 8 rows and 8 minterms, `m0` = `A'B'C'` up to `m7` = `ABC`. The recipe does not change: find every row with a 1, write its minterm, OR them all.

From Lecture 3 (Sep 17), the first SystemVerilog example of the course was this line:

```systemverilog
assign y = ~a & ~b & ~c | a & ~b & ~c | a & ~b & c;
```

It is a canonical SOP: three minterms, `A'B'C'`, `AB'C'` and `AB'C`. Each one marks a row where y is 1.

```quiz
What truth table did that line come from? Type y's column for rows 0 to 7 (`000` to `111`), as eight bits.

= 10001100
= 1000_1100
hint: Turn each minterm back into a row: a plain letter is a 1, a primed letter is a 0.
hint: `A'B'C'` is row `000` = 0. `AB'C'` is row `100` = 4. `AB'C` is row `101` = 5.

> The minterms are rows 0, 4 and 5, so `y = Σ(0, 4, 5)`. Write a 1 in positions 0, 4 and 5 and 0 elsewhere: `10001100`.
```

You met the majority gate in [Gates with three or more inputs](#/m1-gate-4): its output is 1 when at least two of its three inputs are 1.

```code
title: Majority as a sum of products
lang: sv
hint: Find the rows with two or more 1s: `011`, `101`, `110`, `111`.
hint: Their minterms are `A'BC`, `AB'C`, `ABC'` and `ABC`.
hint: `assign y = ~a & b & c | a & ~b & c | a & b & ~c | a & b & c;`
Write the canonical SOP for the majority function as the module `maj_sop`. Use one minterm per 1-row (four of them).

~~~starter
module maj_sop(input logic a, b, c, output logic y);
  assign y = a & b & c;
endmodule
~~~
~~~check
logic a, b, c, y;
maj_sop dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, 1'(a + b + c >= 2))
  end
  $finish;
end
~~~
~~~solution
module maj_sop(input logic a, b, c, output logic y);
  assign y = ~a & b & c | a & ~b & c | a & b & ~c | a & b & c;
endmodule
~~~
```

## Step 4: Why it always works, and why it is long

Canonical SOP never fails, for a physical reason. On any row, **exactly one** of the 8 minterm AND gates outputs 1: the one built for that row. If that row is a 1-row, its gate is in the OR, so Y = 1. If it is a 0-row, its gate was left out, every gate in the OR outputs 0, and Y = 0.

The price is size. A table with six 1s needs six 3-input AND gates and a 6-input OR. And many of those gates are not needed: from [the last lesson](#/m2-bool-1), `A'B + AB` has the column of plain `B`. The rest of this unit shrinks SOPs like that.

```quiz
`Y = Σ(1, 4, 6)` with inputs A, B, C. The inputs are set to row 4 (`A=1, B=0, C=0`). How many of the minterm gates in Y's SOP output 1 right now?

- [ ] Three, because every minterm in the list is part of Y. :: Each minterm is a detector for its own row. Only one of them can match the inputs at a time.
- [x] One: `AB'C'`, the gate for row 4.
- [ ] None, because a minterm is 1 only when all inputs are 1. :: A minterm uses primes. `AB'C'` has all three of its AND inputs at 1 when `A=1, B=0, C=0`.
- [ ] Two: `AB'C'` for row 4 and `ABC'` for row 6. :: Row 6 needs `B=1`. With `B=0`, the `ABC'` gate gets a 0 and outputs 0.

> At most one minterm gate fires on any row. Row 4 is in the list, so its gate `AB'C'` fires and the OR outputs 1. On row 2, say, no gate in the list fires, and Y = 0.
```

```quiz
This table has five 1s. Type its Σ list, with commas.

| A | B | C | Y |
|---|---|---|---|
| 0 | 0 | 0 | 1 |
| 0 | 0 | 1 | 0 |
| 0 | 1 | 0 | 1 |
| 0 | 1 | 1 | 0 |
| 1 | 0 | 0 | 1 |
| 1 | 0 | 1 | 1 |
| 1 | 1 | 0 | 0 |
| 1 | 1 | 1 | 1 |

= 0, 2, 4, 5, 7
= 0,2,4,5,7
hint: List the row numbers (0 to 7, top to bottom) where Y is 1.
hint: Rows 0, 2 and 4 are three of them. There are two more near the bottom.

> Y is 1 on rows 0, 2, 4, 5 and 7, so `Y = Σ(0, 2, 4, 5, 7)`. That is five 3-input AND gates. You will write it out in the next step.
```

## Step 5: Put it together

From DDCA Exercise 2.1: "Write a Boolean equation in sum-of-products canonical form for each of the truth tables in Figure 2.80." Here are parts (a) to (c) of Figure 2.80. On the page, the check proves your equation gives the right output on every row.

```text
(a)          (b)              (c)
A B | Y      A B C | Y        A B C | Y
0 0 | 1      0 0 0 | 1        0 0 0 | 1
0 1 | 0      0 0 1 | 0        0 0 1 | 0
1 0 | 1      0 1 0 | 0        0 1 0 | 1
1 1 | 1      0 1 1 | 0        0 1 1 | 0
             1 0 0 | 0        1 0 0 | 1
             1 0 1 | 0        1 0 1 | 1
             1 1 0 | 0        1 1 0 | 0
             1 1 1 | 1        1 1 1 | 1
```

```code
title: From DDCA Exercise 2.1 (a)
lang: sv
hint: Y is 1 on rows `00`, `10` and `11`.
hint: The minterms are `A'B'`, `AB'` and `AB`.
hint: `assign y = ~a & ~b | a & ~b | a & b;`
Write the canonical SOP for table (a) as the module `ex2_1a`.

~~~starter
module ex2_1a(input logic a, b, output logic y);
  assign y = ~a & ~b;
endmodule
~~~
~~~check
logic a, b, y;
ex2_1a dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0", y, 1'b1)
  a = 0; b = 1; #1 `CHECK("a=0 b=1", y, 1'b0)
  a = 1; b = 0; #1 `CHECK("a=1 b=0", y, 1'b1)
  a = 1; b = 1; #1 `CHECK("a=1 b=1", y, 1'b1)
  $finish;
end
~~~
~~~solution
module ex2_1a(input logic a, b, output logic y);
  assign y = ~a & ~b | a & ~b | a & b;
endmodule
~~~
```

```code
title: From DDCA Exercise 2.1 (b)
lang: sv
hint: Only two rows are 1: `000` and `111`.
hint: The minterms are `A'B'C'` and `ABC`.
hint: `assign y = ~a & ~b & ~c | a & b & c;`
Write the canonical SOP for table (b) as the module `ex2_1b`.

~~~starter
module ex2_1b(input logic a, b, c, output logic y);
  assign y = a & b & c;
endmodule
~~~
~~~check
logic a, b, c, y;
logic [7:0] col = 8'b1000_0001;  // Y for rows 0..7, top to bottom
ex2_1b dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, col[7-i])
  end
  $finish;
end
~~~
~~~solution
module ex2_1b(input logic a, b, c, output logic y);
  assign y = ~a & ~b & ~c | a & b & c;
endmodule
~~~
```

```code
title: From DDCA Exercise 2.1 (c)
lang: sv
hint: This is the table from Step 4: `Σ(0, 2, 4, 5, 7)`. You need five minterms.
hint: Rows 0, 2, 4 are `A'B'C'`, `A'BC'`, `AB'C'`. Rows 5 and 7 are `AB'C` and `ABC`.
hint: `assign y = ~a & ~b & ~c | ~a & b & ~c | a & ~b & ~c | a & ~b & c | a & b & c;`
Write the canonical SOP for table (c) as the module `ex2_1c`.

~~~starter
module ex2_1c(input logic a, b, c, output logic y);
  assign y = ~a & ~b & ~c | a & b & c;
endmodule
~~~
~~~check
logic a, b, c, y;
logic [7:0] col = 8'b1010_1101;  // Y for rows 0..7, top to bottom
ex2_1c dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, col[7-i])
  end
  $finish;
end
~~~
~~~solution
module ex2_1c(input logic a, b, c, output logic y);
  assign y = ~a & ~b & ~c | ~a & b & ~c | a & ~b & ~c | a & ~b & c | a & b & c;
endmodule
~~~
```

## Recap

- A **literal** is a variable or its complement. An **implicant** is an AND of literals. A **minterm** is an AND that uses every input once.
- A minterm is 1 on exactly one row: plain letter where that row has a 1, primed letter where it has a 0.
- **Sum-of-products** (SOP) covers the ones: OR together the minterm of every row where Y is 1. `Y = A'B + AB = Σ(1, 3)`.
- Canonical SOP always works, because exactly one minterm fires on each row. But it can be much longer than it needs to be.
