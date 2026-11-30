# Course practice: Boolean equations and algebra

Questions from the course's own material, plus a few new ones, on everything in this unit: sum-of-products, product-of-sums, the theorems, simplifying and De Morgan. The checks compare your equation with the original on every row, so they tell you it is **equal**. Whether it is as **short** as it can be is up to you, and the typed answers test that.

## From the textbook: canonical forms

From DDCA Exercise 2.1: "Write a Boolean equation in sum-of-products canonical form for each of the truth tables in Figure 2.80." [Sum of products](#/m2-bool-2) did parts (a) to (c). Here are the 4-input tables, (d) and (e):

```text
         (d)   (e)
A B C D | Y  | Y
0 0 0 0 | 1  | 1
0 0 0 1 | 1  | 0
0 0 1 0 | 1  | 0
0 0 1 1 | 1  | 1
0 1 0 0 | 0  | 0
0 1 0 1 | 0  | 1
0 1 1 0 | 0  | 1
0 1 1 1 | 0  | 0
1 0 0 0 | 1  | 0
1 0 0 1 | 0  | 1
1 0 1 0 | 1  | 1
1 0 1 1 | 0  | 0
1 1 0 0 | 0  | 1
1 1 0 1 | 0  | 0
1 1 1 0 | 1  | 0
1 1 1 1 | 0  | 1
```

```code
title: From DDCA Exercise 2.1 (d)
lang: sv
hint: Y is 1 on rows 0, 1, 2, 3, 8, 10 and 14. Write one 4-literal minterm for each.
hint: Row 8 is `1000`: `AB'C'D'`. Row 14 is `1110`: `ABCD'`.
hint: `~a&~b&~c&~d | ~a&~b&~c&d | ~a&~b&c&~d | ~a&~b&c&d | a&~b&~c&~d | a&~b&c&~d | a&b&c&~d`
Write the canonical SOP for table (d) as the module `ex2_1d`.

~~~starter
module ex2_1d(input logic a, b, c, d, output logic y);
  assign y = ~a & ~b & ~c & ~d;
endmodule
~~~
~~~check
logic a, b, c, d, y;
logic [15:0] col = 16'b1111_0000_1010_0010;  // Y for rows 0..15, top to bottom
int bad = 0;
string first = "";
ex2_1d dut(.a(a), .b(b), .c(c), .d(d), .y(y));
initial begin
  for (int i = 0; i < 16; i++) begin
    {a, b, c, d} = i[3:0]; #1
    if (y !== col[15-i]) begin
      if (bad == 0) first = $sformatf("a=%b b=%b c=%b d=%b: expected %b, got %b", a, b, c, d, col[15-i], y);
      bad++;
    end
  end
  `CHECK_TRUE("all 16 rows match table (d)", bad == 0, $sformatf("%0d rows wrong. First wrong row: %s", bad, first))
  {a, b, c, d} = 4'b1010; #1 `CHECK("a=1 b=0 c=1 d=0", y, 1'b1)
  {a, b, c, d} = 4'b1110; #1 `CHECK("a=1 b=1 c=1 d=0", y, 1'b1)
  $finish;
end
~~~
~~~solution
module ex2_1d(input logic a, b, c, d, output logic y);
  assign y = ~a&~b&~c&~d | ~a&~b&~c&d | ~a&~b&c&~d | ~a&~b&c&d | a&~b&~c&~d | a&~b&c&~d | a&b&c&~d;
endmodule
~~~
```

```quiz
From DDCA Exercise 2.1 (e): table (e) has eight 1s, so its canonical SOP has eight 4-literal minterms. Instead of writing them all, type its Σ list, with commas.

= 0, 3, 5, 6, 9, 10, 12, 15
= 0,3,5,6,9,10,12,15
hint: Read the (e) column from row 0 to row 15 and list each row number where Y is 1.
hint: The first four are 0, 3, 5 and 6.

> `Y = Σ(0, 3, 5, 6, 9, 10, 12, 15)`. Look at those rows in binary: `0000`, `0011`, `0101`, `0110`, ... Each has an **even** number of 1s. Table (e) is a 4-input even-parity detector, the opposite of the [XOR as odd parity](#/m1-gate-4) idea.
```

From DDCA Exercise 2.3: "Write a Boolean equation in product-of-sums canonical form for the truth tables in Figure 2.80." [Product of sums](#/m2-bool-3) did (a) to (c).

```code
title: From DDCA Exercise 2.3 (d)
lang: sv
hint: Y is 0 on rows 4, 5, 6, 7, 9, 11, 12, 13 and 15. That is nine maxterms, each in parentheses.
hint: A 0 in the row stays plain, a 1 gets `~`. Row 4 (`0100`) is `(a | ~b | c | d)`.
hint: Rows 9, 11, 13 and 15 all have `a=1` and `d=1`, so each of those maxterms has `~a` and `~d`.
Write the canonical POS for table (d) as the module `ex2_3d`.

~~~starter
module ex2_3d(input logic a, b, c, d, output logic y);
  assign y = (a | ~b | c | d);
endmodule
~~~
~~~check
logic a, b, c, d, y;
logic [15:0] col = 16'b1111_0000_1010_0010;  // Y for rows 0..15, top to bottom
int bad = 0;
string first = "";
ex2_3d dut(.a(a), .b(b), .c(c), .d(d), .y(y));
initial begin
  for (int i = 0; i < 16; i++) begin
    {a, b, c, d} = i[3:0]; #1
    if (y !== col[15-i]) begin
      if (bad == 0) first = $sformatf("a=%b b=%b c=%b d=%b: expected %b, got %b", a, b, c, d, col[15-i], y);
      bad++;
    end
  end
  `CHECK_TRUE("all 16 rows match table (d)", bad == 0, $sformatf("%0d rows wrong. First wrong row: %s", bad, first))
  {a, b, c, d} = 4'b1001; #1 `CHECK("a=1 b=0 c=0 d=1", y, 1'b0)
  {a, b, c, d} = 4'b0111; #1 `CHECK("a=0 b=1 c=1 d=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module ex2_3d(input logic a, b, c, d, output logic y);
  assign y = (a | ~b | c | d) & (a | ~b | c | ~d) & (a | ~b | ~c | d) & (a | ~b | ~c | ~d)
           & (~a | b | c | ~d) & (~a | b | ~c | ~d)
           & (~a | ~b | c | d) & (~a | ~b | c | ~d) & (~a | ~b | ~c | ~d);
endmodule
~~~
```

```quiz
From DDCA Exercise 2.3 (e): type the Π list for table (e), with commas.

= 1, 2, 4, 7, 8, 11, 13, 14
= 1,2,4,7,8,11,13,14
hint: List the row numbers where Y is **0**.
hint: It is every row that is not in the Σ list `0, 3, 5, 6, 9, 10, 12, 15`.

> `Y = Π(1, 2, 4, 7, 8, 11, 13, 14)`. The Σ list and the Π list of one table always split the row numbers between them: every row is either a 1 or a 0.
```

## From the textbook: minimizing

From DDCA Exercise 2.5 (the course's problem set says to do it "using algebra"): "Minimize each of the Boolean equations from Exercise 2.1."

```quiz
2.1(a) is `Y = A'B' + AB' + AB`. Type its minimal SOP, with the products in alphabetical order.

= A + B'
= B' + A
hint: `AB'` can combine with `A'B'` (B' stays) and with `AB` (A stays). Copy it with T3'.
hint: `A'B' + AB' = B'` and `AB' + AB = A`.

> Copy `AB'`, then combine twice: `(A'B' + AB') + (AB' + AB) = B' + A`. One OR gate and one NOT, instead of three ANDs.
```

```code
title: From DDCA Exercise 2.5 (c) and (d)
lang: sv
hint: (c) is `Σ(0, 2, 4, 5, 7)`. Combine rows 0 and 2, rows 4 and 5, and rows 5 and 7 (copy row 5's minterm).
hint: (d) is `Σ(0, 1, 2, 3, 8, 10, 14)`. Rows 0-3 combine to `A'B'`. Rows 0, 2, 8, 10 combine to `B'D'`. Rows 10 and 14 combine to `ACD'`.
hint: `ex2_5c`: `~a & ~c | a & ~b | a & c`. `ex2_5d`: `~a & ~b | ~b & ~d | a & c & ~d`.
Minimize 2.1(c) as `ex2_5c` (three products of two literals) and 2.1(d) as `ex2_5d` (three products). Both modules go in this editor.

~~~starter
module ex2_5c(input logic a, b, c, output logic y);
  assign y = ~a & ~c | a & c;
endmodule

module ex2_5d(input logic a, b, c, d, output logic y);
  assign y = ~a & ~b;
endmodule
~~~
~~~check
logic a, b, c, d, yc, yd;
logic [7:0] colc = 8'b1010_1101;
logic [15:0] cold = 16'b1111_0000_1010_0010;
ex2_5c dc(.a(a), .b(b), .c(c), .y(yc));
ex2_5d dd(.a(a), .b(b), .c(c), .d(d), .y(yd));
initial begin
  d = 0;
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("(c) a=%b b=%b c=%b", a, b, c), yc, colc[7-i])
  end
  for (int i = 0; i < 16; i++) begin
    {a, b, c, d} = i[3:0]; #1
    `CHECK($sformatf("(d) a=%b b=%b c=%b d=%b", a, b, c, d), yd, cold[15-i])
  end
  $finish;
end
~~~
~~~solution
module ex2_5c(input logic a, b, c, output logic y);
  assign y = ~a & ~c | a & ~b | a & c;
endmodule

module ex2_5d(input logic a, b, c, d, output logic y);
  assign y = ~a & ~b | ~b & ~d | a & c & ~d;
endmodule
~~~
```

```quiz
2.1(e) is the even-parity table, `Σ(0, 3, 5, 6, 9, 10, 12, 15)`. Its minimal SOP is the canonical one: all eight minterms, no shorter. Why can't combining shrink it?

- [ ] Four-input equations need a computer tool; algebra can't handle them. :: Algebra works for any number of inputs. (d), also four inputs, shrank from seven products to three.
- [x] No two of its 1-rows differ in just one bit, so none combine.
- [ ] Its minterms all have four literals, and combining needs a 3-literal term. :: Combining works on two products of any size, as long as they differ in exactly one literal.
- [ ] An even-parity table has as many 0s as 1s, so SOP and POS tie. :: Tying with POS says nothing about whether the SOP can get shorter.

> Combining needs two products that differ in exactly one literal, which means two 1-rows that differ in one bit. Change one bit of an even-parity row and the count of 1s becomes odd, so that row is a 0. No two 1-rows are neighbours, and no product can be dropped or shortened. In hardware you'd use XOR gates instead.
```

From DDCA Exercise 2.17: "Simplify each of the following Boolean equations." (The exercise also asks you to sketch a circuit; here the `assign` is your circuit.)

```text
(a)  Y = BC + A'B'C' + BC'
(b)  Y = (A + A'B + A'B')' + (A + B')'
(c)  Y = ABC + ABD + ABE + ACD + ACE + (A + D + E)' + B'C'D + B'C'E + B'D'E' + C'D'E'
```

```code
title: From DDCA Exercise 2.17 (a) and (b)
lang: sv
hint: (a): `BC + BC' = B` by combining. Then `B + A'B'C' = B + A'C'` by the simplification theorem.
hint: (b): inside the first bar, `A + A'B + A'B'` is `A + A'(B + B') = A + A' = 1`, so its bar gives 0. The second bar: `(A + B')' = A'B`.
hint: `ex2_17a`: `b | ~a & ~c`. `ex2_17b`: `~a & b`.
Write the simplified (a) as `ex2_17a` (two products) and (b) as `ex2_17b` (one product).

~~~starter
module ex2_17a(input logic a, b, c, output logic y);
  assign y = b & c | b & ~c;
endmodule

module ex2_17b(input logic a, b, output logic y);
  assign y = ~a & ~b;
endmodule
~~~
~~~check
logic a, b, c, ya, yb;
ex2_17a da(.a(a), .b(b), .c(c), .y(ya));
ex2_17b db(.a(a), .b(b), .y(yb));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("(a) a=%b b=%b c=%b", a, b, c), ya, 1'((b & c) | (~a & ~b & ~c) | (b & ~c)))
  end
  for (int i = 0; i < 4; i++) begin
    {a, b} = i[1:0]; #1
    `CHECK($sformatf("(b) a=%b b=%b", a, b), yb, 1'(~(a | (~a & b) | (~a & ~b)) | ~(a | ~b)))
  end
  $finish;
end
~~~
~~~solution
module ex2_17a(input logic a, b, c, output logic y);
  assign y = b | ~a & ~c;
endmodule

module ex2_17b(input logic a, b, output logic y);
  assign y = ~a & b;
endmodule
~~~
```

```code
title: From DDCA Exercise 2.17 (c)
lang: sv
hint: Split on A, the way the rules lesson checked T8'. With A = 1, try the four cases of B and C: Y is 1 every time (for example B = 1, C = 0 leaves `D + E + D'E'`, which is 1). So `A` is a term of the answer.
hint: With A = 0, De Morgan gives `(A + D + E)' = D'E'`, and every product with A in it is 0. That leaves `D'E' + B'C'D + B'C'E + B'D'E' + C'D'E'`. `D'E'` covers the last two. `B'C'D + B'C'E = B'C'(D + E)`, and `D + E = (D'E')'`, so the simplification theorem gives `D'E' + B'C'`.
hint: A = 1 gives 1 and A = 0 gives `B'C' + D'E'`, which is exactly `A + B'C' + D'E'` on both halves. Answer: `a | ~b & ~c | ~d & ~e`.
Simplify (c) to three products and write it as the module `ex2_17c`. The check counts the rows (out of 32) that don't match the original.

~~~starter
module ex2_17c(input logic a, b, c, d, e, output logic y);
  assign y = a | ~d & ~e;
endmodule
~~~
~~~check
logic a, b, c, d, e, y, want;
int bad = 0;
string first = "";
ex2_17c dut(.a(a), .b(b), .c(c), .d(d), .e(e), .y(y));
assign want = (a&b&c) | (a&b&d) | (a&b&e) | (a&c&d) | (a&c&e) | ~(a|d|e) | (~b&~c&d) | (~b&~c&e) | (~b&~d&~e) | (~c&~d&~e);
initial begin
  for (int i = 0; i < 32; i++) begin
    {a, b, c, d, e} = i[4:0]; #1
    if (y !== want) begin
      if (bad == 0) first = $sformatf("a=%b b=%b c=%b d=%b e=%b: expected %b, got %b", a, b, c, d, e, want, y);
      bad++;
    end
  end
  `CHECK_TRUE("all 32 rows match the original", bad == 0, $sformatf("%0d rows wrong. First wrong row: %s", bad, first))
  {a, b, c, d, e} = 5'b00001; #1 `CHECK("a=0 b=0 c=0 d=0 e=1", y, 1'b1)
  {a, b, c, d, e} = 5'b01001; #1 `CHECK("a=0 b=1 c=0 d=0 e=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module ex2_17c(input logic a, b, c, d, e, output logic y);
  assign y = a | ~b & ~c | ~d & ~e;
endmodule
~~~
```

## From the lectures: factoring into POS

From Lecture 5 (Sep 24), Examples 8 and 9 go the other way from multiplying out: they turn an SOP into a **POS** by using T8' forwards, `W + XZ = (W + X)(W + Z)`.

```text
Example 8:  Y = A + B'CDE          substitute X = B'C, Z = DE
              = (A + B'C)(A + DE)   T8'
              = (A + B')(A + C)(A + D)(A + E)   T8' on each factor
```

```code
title: From Lecture 5 (Sep 24): Examples 8 and 9
lang: sv
hint: Example 8 is worked above. For Example 9, `Y = AB + C'DE + F`, first treat `F` as riding along: `W = AB`, `X = C'`, `Z = DE`.
hint: `(AB + C')(AB + DE) + F`. Each of these splits again with T8' (`AB + C' = (A + C')(B + C')`), and then `+ F` goes into every factor.
hint: Example 9: `(a | ~c | f) & (b | ~c | f) & (a | d | f) & (a | e | f) & (b | d | f) & (b | e | f)`.
Write Example 8 as a POS in `ex8` (four sums of two literals) and Example 9, `Y = AB + C'DE + F`, as a POS in `ex9` (six sums of three literals). The check compares each with its original on every row.

~~~starter
module ex8(input logic a, b, c, d, e, output logic y);
  assign y = (a | ~b) & (a | c);
endmodule

module ex9(input logic a, b, c, d, e, f, output logic y);
  assign y = (a | b) & (~c | d | e) & f;
endmodule
~~~
~~~check
logic a, b, c, d, e, f, y8, y9;
int bad8 = 0, bad9 = 0;
ex8 d8(.a(a), .b(b), .c(c), .d(d), .e(e), .y(y8));
ex9 d9(.a(a), .b(b), .c(c), .d(d), .e(e), .f(f), .y(y9));
initial begin
  for (int i = 0; i < 64; i++) begin
    {a, b, c, d, e, f} = i[5:0]; #1
    if (y8 !== 1'(a | (~b & c & d & e))) bad8++;
    if (y9 !== 1'((a & b) | (~c & d & e) | f)) bad9++;
  end
  `CHECK_TRUE("Example 8 matches A + B'CDE on every row", bad8 == 0, $sformatf("%0d of 64 rows wrong", bad8))
  `CHECK_TRUE("Example 9 matches AB + C'DE + F on every row", bad9 == 0, $sformatf("%0d of 64 rows wrong", bad9))
  {a, b, c, d, e, f} = 6'b010111; #1 `CHECK("ex8 a=0 b=1 c=0 d=1 e=1", y8, 1'b0)
  {a, b, c, d, e, f} = 6'b100000; #1 `CHECK("ex9 a=1 b=0 c=0 d=0 e=0 f=0", y9, 1'b0)
  $finish;
end
~~~
~~~solution
module ex8(input logic a, b, c, d, e, output logic y);
  assign y = (a | ~b) & (a | c) & (a | d) & (a | e);
endmodule

module ex9(input logic a, b, c, d, e, f, output logic y);
  assign y = (a | ~c | f) & (b | ~c | f) & (a | d | f) & (a | e | f) & (b | d | f) & (b | e | f);
endmodule
~~~
```

## New questions

```quiz
Inputs are A, B, C. For the row `A=0, B=1, C=1`, which pair is right?

- [ ] Minterm `A + B' + C'`, maxterm `A'BC` :: These are swapped. A minterm is a product (1 on its row); a maxterm is a sum (0 on its row).
- [ ] Minterm `A'BC`, maxterm `A' + B + C` :: The maxterm uses the same primes as the minterm here. For a maxterm the rule flips: a 0 in the row stays plain.
- [x] Minterm `A'BC`, maxterm `A + B' + C'`
- [ ] Minterm `AB'C'`, maxterm `A + B' + C'` :: That minterm is 1 on row `100`. A minterm takes a prime where the row has a 0.

> The minterm must be 1 on `011`: `A'BC` (prime on the 0). The maxterm must be 0 on `011`: `A + B' + C'` (prime on the 1s). For the same row, they are complements of each other: `(A'BC)' = A + B' + C'` by De Morgan.
```

```quiz
From Lecture 4 (Sep 22), slide 59, and Lecture 5 (Sep 24), slide 3: which of these is **neither** a sum-of-products nor a product-of-sums?

- [ ] `AB + BC' + DE` :: Each term is a product of literals, and the terms are ORed. That is SOP.
- [ ] `(A + B)(C + D)(E' + F)` :: Each factor is a sum of literals, and the factors are ANDed. That is POS.
- [x] `DF + E(A' + B)`
- [ ] `A(B + C)(D + E')` :: A single literal like `A` counts as a one-literal sum, so this is POS.

> In `DF + E(A' + B)`, the term `E(A' + B)` has an OR inside an AND inside the top-level OR: three levels. Multiply it out, `DF + A'E + BE`, and it becomes SOP.
```

```code
title: Four inputs, one sentence
lang: sv
hint: Split at the "or": (key in AND belt not buckled) OR (door open AND lights on).
hint: `C = KS' + DL`.
hint: `assign chime = k & ~s | d & l;`
A car's chime sounds if the key is in (`k`) and the seatbelt is not buckled (`s`), or if the door is open (`d`) and the headlights are on (`l`). Write the module `car_chime`.

~~~starter
module car_chime(input logic k, s, d, l, output logic chime);
  assign chime = k & s | d & l;
endmodule
~~~
~~~check
logic k, s, d, l, chime;
car_chime dut(.k(k), .s(s), .d(d), .l(l), .chime(chime));
initial begin
  for (int i = 0; i < 16; i++) begin
    {k, s, d, l} = i[3:0]; #1
    `CHECK($sformatf("k=%b s=%b d=%b l=%b", k, s, d, l), chime, 1'((k & ~s) | (d & l)))
  end
  $finish;
end
~~~
~~~solution
module car_chime(input logic k, s, d, l, output logic chime);
  assign chime = k & ~s | d & l;
endmodule
~~~
```

## Recap

- Canonical SOP: one minterm per 1-row, `Σ(...)`. Canonical POS: one maxterm per 0-row, `Π(...)`. The two lists split the rows between them.
- Minimize with combining, copying a term, covering, the simplification theorem and consensus. Check each answer on every row.
- A table where no two 1-rows differ in one bit (like even parity) has no shorter SOP.
- `W + XZ = (W + X)(W + Z)` turns an SOP into a POS; used backwards, it multiplies out.
