# Product of sums: cover the zeros

```video
nXsiLPJfDZ4 | Product of Sums (Part 1) | POS Form · Neso Academy · 11 min
```

By the end of this lesson you can write any truth table as an AND of OR terms, one for each row where the output is 0, and pick whichever of the two forms is shorter.

## Step 1: A maxterm is an OR gate that spots one row

[Sum of products](#/m2-bool-2) used AND gates that are 1 on one row. Now flip it around. An OR gate outputs 0 only when **all** of its inputs are 0. So an OR gate whose inputs are all 0 on one row, and only that row, is a detector that outputs **0** on that row and 1 everywhere else.

A **maxterm** is a sum (OR) that uses every input exactly once and is 0 on exactly one row. Take row `A=0, B=1`. You need each OR input to be 0 there:

- A is 0 in this row, so use plain `A` (it is 0).
- B is 1 in this row, so use `B'` (it is 0).

The maxterm is `(A + B')`. Check it: on row `01`, it is `0 + 0 = 0`. On any other row, A is 1 or B is 0, so one OR input is 1 and the output is 1.

This is the **opposite** of the minterm rule:

| row has | minterm uses | maxterm uses |
|---|---|---|
| 0 | A' | A |
| 1 | A | A' |

```quiz
Inputs are A, B, C. Which maxterm is 0 only on the row `A=1, B=0, C=1`?

- [ ] `(A + B' + C)` :: That is the minterm habit: plain letter for a 1. In a maxterm, every OR input must be 0 on the row, so a 1 needs a prime.
- [x] `(A' + B + C')`
- [ ] `AB'C` :: That is the minterm for this row. It is a product that is **1** on the row, not a sum that is 0.
- [ ] `(A' + B' + C')` :: B is 0 in this row, so `B'` is 1 there and the OR outputs 1. This sum is 0 only on row `111`.

> On row `101`, `A' = 0`, `B = 0` and `C' = 0`, so `A' + B + C' = 0`. On every other row at least one of the three is 1. A 1 in the row gets a prime; a 0 stays plain.
```

```code
title: A one-row zero detector
lang: sv
hint: The row is `a=1, b=1, c=0`. Each OR input must be 0 on that row.
hint: `a` is 1 there, so use `~a`. `b` is 1, so `~b`. `c` is 0, so plain `c`.
hint: `assign y = ~a | ~b | c;`
Write the module `not_row6`: `y` is 0 only on the row `a=1, b=1, c=0`, and 1 on every other row. Use one maxterm.

~~~starter
module not_row6(input logic a, b, c, output logic y);
  assign y = a | b | ~c;
endmodule
~~~
~~~check
logic a, b, c, y;
not_row6 dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, 1'(i != 6))
  end
  $finish;
end
~~~
~~~solution
module not_row6(input logic a, b, c, output logic y);
  assign y = ~a | ~b | c;
endmodule
~~~
```

## Step 2: AND one maxterm per 0-row

**Product-of-sums** (**POS**) covers the zeros: AND together the maxterm of every row where Y is 0. Here is the table from the last lesson again, with each row's maxterm:

| A | B | Y | maxterm |  |
|---|---|---|---|---|
| 0 | 0 | 0 | A + B | M0 |
| 0 | 1 | 1 | A + B' | M1 |
| 1 | 0 | 0 | A' + B | M2 |
| 1 | 1 | 1 | A' + B' | M3 |

Y is 0 on rows 0 and 2, so `Y = (A + B)(A' + B)`. The short way is the list of 0-rows: `Y = Π(0, 2)`, read "the product of maxterms 0 and 2". It is the same function as the SOP `A'B + AB = Σ(1, 3)`, just built from the zeros.

Why it works: on row 0, the `(A + B)` gate outputs 0, and one 0 into an AND makes Y = 0. On row 1, every maxterm outputs 1, so the AND gives 1.

In SystemVerilog each maxterm needs **parentheses**. From [the precedence rule](#/m2-bool-1), `&` goes before `|`, so without them the ANDs grab the wrong letters:

```systemverilog
assign y = (a | b) & (~a | b);   // Y = (A + B)(A' + B)
```

```quiz
Someone drops the parentheses: `assign y = a | b & ~a | b;`. On which row does it give the wrong output? The right column, for `(A + B)(A' + B)`, is `0101`.

- [ ] None. The same letters and operators are there, so it is the same circuit. :: The order matters. Without parentheses, `b & ~a` is done first, and the result is a different function.
- [x] Row `a=1 b=0`, where it gives 1 instead of 0.
- [ ] Row `a=0 b=1`, where it gives 0 instead of 1. :: Here `a | (b & ~a) | b` is `0 | 1 | 1`, which is 1. That row is right.
- [ ] Every row, because a missing parenthesis is a syntax error. :: It is legal SystemVerilog. It just means `a | (b & ~a) | b`.

> With `&` first, the line means `a | (b & ~a) | b`, which is `A + B`, column `0111`. That differs from `0101` only in row `10`: `a=1` makes the OR output 1, but the right answer is 0.
```

```code
title: POS from a 2-input table
lang: sv
hint: Y is 0 on rows `01` and `10`. Write one maxterm for each.
hint: Row `01` is `(A + B')`. Row `10` is `(A' + B)`. AND them, with parentheses.
hint: `assign y = (a | ~b) & (~a | b);`
Write the canonical POS for this table as the module `same2_pos`:

| A | B | Y |
|---|---|---|
| 0 | 0 | 1 |
| 0 | 1 | 0 |
| 1 | 0 | 0 |
| 1 | 1 | 1 |

~~~starter
module same2_pos(input logic a, b, output logic y);
  assign y = (a | ~b);
endmodule
~~~
~~~check
logic a, b, y;
same2_pos dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0", y, 1'b1)
  a = 0; b = 1; #1 `CHECK("a=0 b=1", y, 1'b0)
  a = 1; b = 0; #1 `CHECK("a=1 b=0", y, 1'b0)
  a = 1; b = 1; #1 `CHECK("a=1 b=1", y, 1'b1)
  $finish;
end
~~~
~~~solution
module same2_pos(input logic a, b, output logic y);
  assign y = (a | ~b) & (~a | b);
endmodule
~~~
```

That is XNOR again, the same table you wrote as an SOP last lesson. Both forms always exist for any table.

## Step 3: Pick the form with fewer terms

From Lecture 4 (Sep 22), the cafeteria rule both ways. Lunch `E` is 1 only when it is clean and not meatloaf:

| C | M | E | minterm | maxterm |
|---|---|---|---|---|
| 0 | 0 | 0 | C'M' | C + M |
| 0 | 1 | 0 | C'M | C + M' |
| 1 | 0 | 1 | CM' | C' + M |
| 1 | 1 | 0 | CM | C' + M' |

- SOP covers the single 1: `E = CM' = Σ(2)`. One AND gate.
- POS covers the three 0s: `E = (C + M)(C + M')(C' + M') = Π(0, 1, 3)`. Three OR gates and an AND.

Both are correct. SOP is shorter here because the table has fewer 1s than 0s. The rule: **few ones → SOP, few zeros → POS**.

```quiz
A 3-input table has Y = 1 on seven rows and Y = 0 on row 5 only. Which canonical form is shorter, and how long is it?

- [ ] SOP, with one minterm, because SOP is the standard form. :: SOP needs one minterm per **1**-row. This table has seven 1s, so its SOP has seven minterms.
- [x] POS, with one maxterm, `(A' + B + C')`, for the single 0.
- [ ] They are the same size, since both forms describe the same table. :: Same function, different size. The SOP needs seven terms and the POS needs one.
- [ ] POS, with seven maxterms, one for each row where Y is 1. :: POS uses the **0**-rows, not the 1-rows. There is one 0, so one maxterm.

> POS has one maxterm per 0-row. There is only one 0, at row `101`, so `Y = (A' + B + C')`: a single 3-input OR gate. The SOP would need seven 3-input AND gates.
```

```code
title: One zero, one maxterm
lang: sv
hint: Y is 0 only on row `101`. One maxterm covers it.
hint: On row `101`: `a` is 1 so `~a`, `b` is 0 so `b`, `c` is 1 so `~c`.
hint: `assign y = ~a | b | ~c;`
Write the module `one_zero`: Y is 1 on every row except `a=1, b=0, c=1`. Use the shorter form.

~~~starter
module one_zero(input logic a, b, c, output logic y);
  assign y = a & ~b & c;
endmodule
~~~
~~~check
logic a, b, c, y;
one_zero dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, 1'(i != 5))
  end
  $finish;
end
~~~
~~~solution
module one_zero(input logic a, b, c, output logic y);
  assign y = ~a | b | ~c;
endmodule
~~~
```

## Step 4: Put it together

From DDCA Exercise 2.3: "Write a Boolean equation in product-of-sums canonical form for the truth tables in Figure 2.80." These are the same tables (a) to (c) you used for SOP in the last lesson:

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
title: From DDCA Exercise 2.3 (a)
lang: sv
hint: There is one 0, on row `01`.
hint: `a` is 0 there (plain), `b` is 1 there (primed).
hint: `assign y = a | ~b;`
Write the canonical POS for table (a) as the module `ex2_3a`.

~~~starter
module ex2_3a(input logic a, b, output logic y);
  assign y = ~a | b;
endmodule
~~~
~~~check
logic a, b, y;
ex2_3a dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0", y, 1'b1)
  a = 0; b = 1; #1 `CHECK("a=0 b=1", y, 1'b0)
  a = 1; b = 0; #1 `CHECK("a=1 b=0", y, 1'b1)
  a = 1; b = 1; #1 `CHECK("a=1 b=1", y, 1'b1)
  $finish;
end
~~~
~~~solution
module ex2_3a(input logic a, b, output logic y);
  assign y = a | ~b;
endmodule
~~~
```

```code
title: From DDCA Exercise 2.3 (b)
lang: sv
hint: Y is 0 on rows 1 to 6. You need six maxterms, each in parentheses.
hint: Row 1 (`001`) is `(a | b | ~c)`. Row 6 (`110`) is `(~a | ~b | c)`.
hint: `assign y = (a | b | ~c) & (a | ~b | c) & (a | ~b | ~c) & (~a | b | c) & (~a | b | ~c) & (~a | ~b | c);`
Write the canonical POS for table (b) as the module `ex2_3b`.

~~~starter
module ex2_3b(input logic a, b, c, output logic y);
  assign y = (a | b | ~c);
endmodule
~~~
~~~check
logic a, b, c, y;
logic [7:0] col = 8'b1000_0001;  // Y for rows 0..7, top to bottom
ex2_3b dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, col[7-i])
  end
  $finish;
end
~~~
~~~solution
module ex2_3b(input logic a, b, c, output logic y);
  assign y = (a | b | ~c) & (a | ~b | c) & (a | ~b | ~c) & (~a | b | c) & (~a | b | ~c) & (~a | ~b | c);
endmodule
~~~
```

```code
title: From DDCA Exercise 2.3 (c)
lang: sv
hint: Y is 0 on rows 1, 3 and 6.
hint: Row 1 is `001`, row 3 is `011`, row 6 is `110`. Turn each into a maxterm.
hint: `assign y = (a | b | ~c) & (a | ~b | ~c) & (~a | ~b | c);`
Write the canonical POS for table (c) as the module `ex2_3c`.

~~~starter
module ex2_3c(input logic a, b, c, output logic y);
  assign y = (a | b | ~c) & (a | ~b | ~c);
endmodule
~~~
~~~check
logic a, b, c, y;
logic [7:0] col = 8'b1010_1101;  // Y for rows 0..7, top to bottom
ex2_3c dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, col[7-i])
  end
  $finish;
end
~~~
~~~solution
module ex2_3c(input logic a, b, c, output logic y);
  assign y = (a | b | ~c) & (a | ~b | ~c) & (~a | ~b | c);
endmodule
~~~
```

```quiz
For which of the three tables is the canonical POS shorter (fewer terms) than the canonical SOP? Select all that apply.

- [x] (a)
- [ ] (b) :: Table (b) has two 1s and six 0s. Its SOP has two minterms, and its POS has six maxterms.
- [x] (c)

> Count the rows. (a) has three 1s and one 0: SOP 3 terms, POS 1. (b) has two 1s and six 0s: SOP 2, POS 6. (c) has five 1s and three 0s: SOP 5, POS 3. POS wins whenever there are fewer 0s than 1s.
```

## Recap

- A **maxterm** is an OR that uses every input once and is 0 on exactly one row: plain letter where that row has a 0, primed letter where it has a 1.
- **Product-of-sums** (POS) covers the zeros: AND together the maxterm of every 0-row. `Y = (A + B)(A' + B) = Π(0, 2)`.
- In SystemVerilog, put each maxterm in parentheses: `(a | b) & (~a | b)`. Without them, `&` goes first and the circuit changes.
- Any table has both forms. Few ones → SOP is shorter. Few zeros → POS is shorter.
