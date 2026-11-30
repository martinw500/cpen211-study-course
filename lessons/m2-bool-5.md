# Simplifying an equation

```video
0as464WmfCo | Example Problems Boolean Expression Simplification · ENGRTUTOR · 10 min
```

By the end of this lesson you can shrink a sum-of-products equation to fewer, shorter terms with the theorems from [the last lesson](#/m2-bool-4), and label each step.

## Step 1: What "simpler" means, and combining

Every product in an SOP is an AND gate, and every literal is one wire into it. Fewer products means fewer gates. Fewer literals means fewer wires and smaller gates. So Lecture 4 defines the goal like this: the **minimal SOP** has the fewest implicants (products), and each of those has the fewest literals.

For example, `A'B'C + A'BC + ABC` has 3 implicants and 9 literals. It equals `A'C + BC`, with 2 implicants and 4 literals. That is three 3-input AND gates shrunk to two 2-input ones.

(The lecture adds a warning: "simpler" can also mean fewer gates or less power. `A'B + AB'` is a minimal SOP, but one XOR gate is cheaper.)

The most useful move is **combining**, T10: `PA + PA' = P`. Two products that are the same except for **one** literal, plain in one and primed in the other, merge into one product without that literal. Why: on any row where P is 1, A is either 1 or 0, so exactly one of the two AND gates fires. A doesn't matter.

From Lecture 4 (Sep 22), Example 1:

```text
Y = A'B + AB
  = B          T10: Combining (P = B, and A appears both ways)
```

Here is a second: `ABC + AB'C`. The two products differ only in B, so drop B: `ABC + AB'C = AC`.

```quiz
Lecture 5 lists common errors. What is `ABC + AB'C`?

- [ ] `B`, because B is the letter that changes. :: Combining drops the letter that changes and keeps the rest. Keeping only B is backwards.
- [x] `AC`, because the two products differ only in B.
- [ ] `C`, because both A and B can be dropped. :: A appears plain in both products, so it does not change and must stay. Only B appears both ways.
- [ ] It can't be combined, since one term has a prime. :: The prime is exactly what makes combining work: `B` in one product, `B'` in the other.

> Combining needs two products that agree on every literal but one, and that one appears plain in one product and primed in the other. Here A and C agree, and B flips. So B drops out: `AC(B + B') = AC·1 = AC`. Check row `A=1, B=0, C=1`: the original is `0 + 1 = 1`, and `AC = 1`. Good.
```

```code
title: Combine two products
lang: sv
hint: `AB'C'` and `AB'C` agree on `A` and `B'`. Only C flips.
hint: Drop C: `Y = AB'`.
hint: `assign y = a & ~b;`
Simplify `Y = AB'C' + AB'C` by combining, and write the result as the module `comb1`. The starter dropped the wrong letter. The check compares your `y` with the original on all 8 rows.

~~~starter
module comb1(input logic a, b, c, output logic y);
  assign y = a & ~c;
endmodule
~~~
~~~check
logic a, b, c, y;
comb1 dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, 1'((a & ~b & ~c) | (a & ~b & c)))
  end
  $finish;
end
~~~
~~~solution
module comb1(input logic a, b, c, output logic y);
  assign y = a & ~b;
endmodule
~~~
```

## Step 2: Copy a term to combine it twice

Sometimes one product could combine with two different partners. You can use it twice, because of idempotency, T3': `X = X + X`. An OR gate with the same wire on two inputs gives the same output as one input.

From Lecture 4 (Sep 22), Example 2:

```text
Y = AB'C + ABC + A'BC
  = AB'C + ABC + ABC + A'BC         T3': Idempotency (copy ABC)
  = (AB'C + ABC) + (ABC + A'BC)     T7': Associativity
  = AC + BC                         T10: Combining, twice
```

`ABC` pairs with `AB'C` (they differ in B) and also with `A'BC` (they differ in A). Copying it lets both pairs combine. Three 3-literal products become two 2-literal ones.

```code
title: From Lecture 4: Example 2
lang: sv
hint: Copy `ABC`, then combine it with each neighbour.
hint: `AB'C + ABC = AC` and `ABC + A'BC = BC`.
hint: `assign y = a & c | b & c;`
Write the simplified form of `Y = AB'C + ABC + A'BC` as the module `ex2`. The check compares it with the original on all 8 rows.

~~~starter
module ex2(input logic a, b, c, output logic y);
  assign y = a & c;
endmodule
~~~
~~~check
logic a, b, c, y;
ex2 dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, 1'((a & ~b & c) | (a & b & c) | (~a & b & c)))
  end
  $finish;
end
~~~
~~~solution
module ex2(input logic a, b, c, output logic y);
  assign y = a & c | b & c;
endmodule
~~~
```

```quiz
Simplify `Y = A'B'C' + A'B'C + A'BC` the same way. Type the minimal SOP, using primes, with the products in alphabetical order, like `AB + B'C`.

= A'B' + A'C
= A'C + A'B'
hint: Which product has two partners? Look for the one that differs from each of the others in a single literal.
hint: `A'B'C` differs from `A'B'C'` only in C, and from `A'BC` only in B. Copy it.

> Copy `A'B'C`. Then `A'B'C' + A'B'C = A'B'` (C drops), and `A'B'C + A'BC = A'C` (B drops). So `Y = A'B' + A'C`.
```

## Step 3: Covering, and the "simplification" theorem

**Covering**, T9': `A + AP = A`. The product `AP` can only be 1 when A is already 1, and then the OR is 1 anyway. So `AP` never changes the output. Delete it.

From Lecture 4 (Sep 22), Example 4:

```text
Y = A'BC + A'
  = A'          T9': Covering (A'BC is 1 only when A' is already 1)
```

The **"simplification" theorem** looks similar but keeps something: `A + A'P = A + P`. Split on A. If A = 1, both sides are 1. If A = 0, then `A' = 1`, so the left side is `0 + P = P`, and the right side is `0 + P = P`. The prime on A is what makes the A disappear from the second term. Its twin is `A' + AP = A' + P`.

Lecture 5's list of common errors includes this one: `ABC = B` is wrong. You can only delete a term when another term **covers** it: `B + ABC = B` is right, because the term `B` is there to do the covering.

```quiz
Which of these steps are correct? Select all that apply.

- [x] `B + ABC = B`
- [ ] `ABC = B` :: Nothing covers anything here: there is only one term. On row `A=0, B=1, C=0`, `ABC = 0` but `B = 1`.
- [x] `A + A'B = A + B`
- [ ] `A + AB = A + B` :: That is the simplification theorem used without its prime. `A + AB` is covering, so it equals just `A`. Row `A=0, B=1`: `A + AB = 0` but `A + B = 1`.
- [x] `A' + AC = A' + C`

> Covering deletes a term that has the whole of another term in it (`B` inside `ABC`). The simplification theorem deletes one **primed** literal (`A'` from `A'B`) when the plain letter is a term on its own. Mixing them up gives the two wrong steps.
```

```code
title: Simplify step by step
lang: sv
hint: First `A + A'B = A + B`. Now you have `A + B + A'B'C`.
hint: `B + B'(A'C) = B + A'C`, then `A + A'C = A + C`.
hint: `assign y = a | b | c;`
Simplify `Y = A + A'B + A'B'C` with the simplification theorem (it is used three times) and write the result as the module `simp3`. The check compares it with the original on all 8 rows.

~~~starter
module simp3(input logic a, b, c, output logic y);
  assign y = a | b;
endmodule
~~~
~~~check
logic a, b, c, y;
simp3 dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, 1'(a | (~a & b) | (~a & ~b & c)))
  end
  $finish;
end
~~~
~~~solution
module simp3(input logic a, b, c, output logic y);
  assign y = a | b | c;
endmodule
~~~
```

## Step 4: Consensus, and multiplying out

**Consensus**, T11: `BC + B'D + CD = BC + B'D`. When two products have one variable plain in one and primed in the other (here `B` and `B'`), their **consensus term** is what's left when you AND the other literals: `C·D`. That term is always covered by the pair, so you can delete it, or add it when that helps.

From Lecture 4 (Sep 22), Example 7, the second method (add a consensus term first):

```text
Y = AB + BC + B'D' + AC'D'
  = AB + BC + B'D' + AC'D' + AD'     T11: add the consensus of AB and B'D'
  = AB + BC + B'D' + AD'             T9': AD' covers AC'D'
  = AB + BC + B'D'                   T11: AD' is a consensus term, remove it
```

The other direction is **multiplying out**, for an equation with ORs inside ANDs. T8' is the quick tool: `(W + X)(W + Z) = W + XZ`. From Lecture 4, Example 6:

```text
Y = (A + BC)(A + DE)
  = A + BCDE          T8': Distributivity (W = A, X = BC, Z = DE)
```

```quiz
What is the consensus term of `AB` and `A'C`?

- [ ] `A`, because A is the letter that appears both ways. :: The letter that appears both ways is the one that drops out. The consensus is made of everything else.
- [x] `BC`, the AND of what is left once A drops out.
- [ ] `ABC`, the AND of every literal in both terms. :: There is no A in a consensus term. Including it would need A and A' at once.
- [ ] There is none, since the two terms share no letter. :: They share A, once plain and once primed. That is exactly what a consensus needs.

> `AB + A'C`: A is plain in one and primed in the other. Drop it and AND the rest: `B·C`. So `AB + A'C + BC = AB + A'C`: whenever `BC = 1`, either A = 1 (so `AB = 1`) or A = 0 (so `A'C = 1`).
```

```code
title: Multiply out with T8'
lang: sv
hint: `(A + C + D + E)(A + B)` has the shape `(W + X)(W + Z)` with W = A.
hint: T8' gives `A + (C + D + E)B`, and then T8 gives `A + BC + BD + BE`.
hint: `assign y = a | b & c | b & d | b & e;`
From Lecture 4 (Sep 22), Example 5: multiply out `Y = (A + C + D + E)(A + B)` into SOP form, and write it as the module `ex5`. The check compares it with the original on all 32 rows.

~~~starter
module ex5(input logic a, b, c, d, e, output logic y);
  assign y = a | b | c | d | e;
endmodule
~~~
~~~check
logic a, b, c, d, e, y;
int bad = 0;
string first = "";
ex5 dut(.a(a), .b(b), .c(c), .d(d), .e(e), .y(y));
initial begin
  for (int i = 0; i < 32; i++) begin
    {a, b, c, d, e} = i[4:0]; #1
    if (y !== 1'((a | c | d | e) & (a | b))) begin
      if (bad == 0) first = $sformatf("a=%b b=%b c=%b d=%b e=%b: expected %b, got %b", a, b, c, d, e, 1'((a | c | d | e) & (a | b)), y);
      bad++;
    end
  end
  `CHECK_TRUE("all 32 rows match the original", bad == 0, $sformatf("%0d rows wrong. First wrong row: %s", bad, first))
  {a, b, c, d, e} = 5'b00000; #1 `CHECK("a=0 b=0 c=0 d=0 e=0", y, 1'b0)
  {a, b, c, d, e} = 5'b00100; #1 `CHECK("a=0 b=0 c=1 d=0 e=0", y, 1'b0)
  {a, b, c, d, e} = 5'b01001; #1 `CHECK("a=0 b=1 c=0 d=0 e=1", y, 1'b1)
  $finish;
end
~~~
~~~solution
module ex5(input logic a, b, c, d, e, output logic y);
  assign y = a | b & c | b & d | b & e;
endmodule
~~~
```

## Step 5: Put it together

From DDCA Exercise 2.13: "Simplify the following Boolean equations using Boolean theorems. Check for correctness using a truth table or K-map." (A K-map is a grid for simplifying, coming in Unit 3.) And from DDCA Exercise 4.15: "Write HDL modules that implement the Boolean equations from Exercise 2.13." On this page, the check is your truth table.

```text
(a)  Y = AC + A'B'C
(b)  Y = A'B' + A'BC' + (A + C')'
(c)  Y = A'B'C'D' + AB'C' + AB'CD' + ABD + A'B'CD' + BC'D + A'
```

For (b), the last term has a bar over a sum. You proved T12 in [the last lesson](#/m2-bool-4): `(A + C')' = A'·(C')' = A'C`. The next lesson practises that move.

```code
title: From DDCA Exercises 2.13 (a) and 4.15
lang: sv
hint: Factor out C: `C(A + A'B')`.
hint: The simplification theorem turns `A + A'B'` into `A + B'`. Multiply back out.
hint: `assign y = a & c | ~b & c;`
Simplify `Y = AC + A'B'C` and write it as the module `ex2_13a`. The starter tried to combine the two products, but they differ in more than one literal.

~~~starter
module ex2_13a(input logic a, b, c, output logic y);
  assign y = c;
endmodule
~~~
~~~check
logic a, b, c, y;
ex2_13a dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, 1'((a & c) | (~a & ~b & c)))
  end
  $finish;
end
~~~
~~~solution
module ex2_13a(input logic a, b, c, output logic y);
  assign y = a & c | ~b & c;
endmodule
~~~
```

The check proves you didn't change the function, but not that your answer is as short as it can be. So type it too.

```quiz
Type the minimal SOP of 2.13(a), `Y = AC + A'B'C`, with the products in alphabetical order.

= AC + B'C
= B'C + AC
hint: Factor out C first: `Y = C(A + A'B')`.
hint: `A + A'B' = A + B'` (the simplification theorem).

> `AC + A'B'C = C(A + A'B')` (T8) `= C(A + B')` (simplification theorem) `= AC + B'C` (T8). Two 2-input AND gates instead of a 2-input and a 3-input one.
```

```code
title: From DDCA Exercises 2.13 (b) and 4.15
lang: sv
hint: Replace `(A + C')'` with `A'C`. Now every product has `A'` in it: factor it out.
hint: Inside you get `B' + BC' + C`. `B' + BC' = B' + C'`, and `C' + C = 1`.
hint: `assign y = ~a;`
Simplify `Y = A'B' + A'BC' + (A + C')'` and write it as the module `ex2_13b`. Keep going until it is a single literal: the check only proves your answer is equal, not that it is that short.

~~~starter
module ex2_13b(input logic a, b, c, output logic y);
  assign y = ~a & ~b | ~a & b & ~c;
endmodule
~~~
~~~check
logic a, b, c, y;
ex2_13b dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, 1'((~a & ~b) | (~a & b & ~c) | ~(a | ~c)))
  end
  $finish;
end
~~~
~~~solution
module ex2_13b(input logic a, b, c, output logic y);
  assign y = ~a;
endmodule
~~~
```

```code
title: From DDCA Exercises 2.13 (c) and 4.15
lang: sv
hint: Start with the lone `A'`. By the twin simplification theorem, `A' + AP = A' + P`: delete every `A'` product (covered) and drop `A` from every other product.
hint: That leaves `A' + B'C' + B'CD' + BD + BC'D`. Now `B'C' + B'CD' = B'C' + B'D'`, and `BD` covers `BC'D`.
hint: `assign y = ~a | ~b & ~c | ~b & ~d | b & d;`
Simplify `Y = A'B'C'D' + AB'C' + AB'CD' + ABD + A'B'CD' + BC'D + A'` to four products and write it as the module `ex2_13c`. With 16 rows, the check counts the rows that don't match and shows you the first one.

~~~starter
module ex2_13c(input logic a, b, c, d, output logic y);
  assign y = ~a | ~b & ~c;
endmodule
~~~
~~~check
logic a, b, c, d, y, want;
int bad = 0;
string first = "";
ex2_13c dut(.a(a), .b(b), .c(c), .d(d), .y(y));
assign want = (~a & ~b & ~c & ~d) | (a & ~b & ~c) | (a & ~b & c & ~d) | (a & b & d) | (~a & ~b & c & ~d) | (b & ~c & d) | ~a;
initial begin
  for (int i = 0; i < 16; i++) begin
    {a, b, c, d} = i[3:0]; #1
    if (y !== want) begin
      if (bad == 0) first = $sformatf("a=%b b=%b c=%b d=%b: expected %b, got %b", a, b, c, d, want, y);
      bad++;
    end
  end
  `CHECK_TRUE("all 16 rows match the original", bad == 0, $sformatf("%0d rows wrong. First wrong row: %s", bad, first))
  {a, b, c, d} = 4'b1010; #1 `CHECK("a=1 b=0 c=1 d=0", y, 1'b1)
  {a, b, c, d} = 4'b1011; #1 `CHECK("a=1 b=0 c=1 d=1", y, 1'b0)
  {a, b, c, d} = 4'b1100; #1 `CHECK("a=1 b=1 c=0 d=0", y, 1'b0)
  $finish;
end
~~~
~~~solution
module ex2_13c(input logic a, b, c, d, output logic y);
  assign y = ~a | ~b & ~c | ~b & ~d | b & d;
endmodule
~~~
```

## Recap

- The **minimal SOP** has the fewest products, each with the fewest literals.
- **Combining**: `PA + PA' = P`. The two products must differ in exactly one literal. `ABC + AB'C = AC`, not `B`.
- **Idempotency** lets you copy a term so it can combine with two partners.
- **Covering**: `A + AP = A`. **Simplification**: `A + A'P = A + P`. One needs the term inside another; the other needs the prime.
- **Consensus**: in `AB + A'C + BC`, the `BC` term is redundant. **Multiplying out**: `(W + X)(W + Z) = W + XZ`.
- The page's check proves your answer is equal to the original on every row. Being minimal is up to you.
