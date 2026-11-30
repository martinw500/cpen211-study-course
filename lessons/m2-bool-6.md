# De Morgan's theorem

```video
W4KICOSIQGs | De Morgan's Laws / Theorems | Boolean Algebra & Logic Gates · Simple Snippets · 4 min
```

By the end of this lesson you can remove every bar from an equation like `((AC)'E + D' + B)'` with De Morgan's theorem, working from the outside in, until only single letters have primes.

## Step 1: A NAND is an OR with inverted inputs

De Morgan's theorem, T12, has two halves:

```text
(AB)'    = A' + B'       a bar over a product becomes a sum of barred letters
(A + B)' = A'B'          a bar over a sum becomes a product of barred letters
```

You proved the three-variable version by checking every row in [the rules lesson](#/m2-bool-4). Here is why it is true, gate by gate. A [NAND](#/m1-gate-3) outputs 0 only when both inputs are 1. Put the other way: it outputs 1 when **at least one input is 0**. "A is 0 or B is 0" is `A' + B'`. So a NAND is the same circuit as an OR gate with a bubble on each input:

```text
     ____                       ____
A --|    \                 A -o\    \
    |     )o-- Y    ==          )    >-- Y
B --|____/                 B -o/____/

NAND: (AB)'                OR of inverted inputs: A' + B'
```

In the same way, a NOR outputs 1 only when both inputs are 0: "A is 0 and B is 0", `A'B'`. A NOR is an AND gate with a bubble on each input.

The pattern: the bar **flips the operator** (AND ↔ OR) and **moves onto each letter**.

```quiz
Lecture 5 lists these two as common errors. Which pair is correct?

- [ ] `(AC)' = A'C'` and `(A + C)' = A' + C'` :: This moves the bar onto each letter but forgets to flip the operator. Row `A=1, C=0`: `(AC)' = 1`, but `A'C' = 0·1 = 0`.
- [x] `(AC)' = A' + C'` and `(A + C)' = A'C'`
- [ ] `(AC)' = A + C` and `(A + C)' = AC` :: This flips the operator but drops the bars. Row `A=1, C=1`: `(AC)' = 0`, but `A + C = 1`.
- [ ] `(AC)' = A'C` and `(A + C)' = A + C'` :: A bar over a group applies to every letter in it, not just one.

> Both changes happen together: AND becomes OR (or OR becomes AND), and every letter gets a bar. Leaving out either one is the error.
```

```code
title: A NOR as an AND with bubbles
lang: sv
hint: `(A + B)' = A'B'`. Write the right side, with no `|` at all.
hint: Each input gets its own `~`, and the gate between them is `&`.
hint: `assign y = ~a & ~b;`
Write the module `nor_dm`: a NOR gate, built as an AND gate with both inputs inverted. Don't use `|`.

~~~starter
module nor_dm(input logic a, b, output logic y);
  assign y = ~a | ~b;
endmodule
~~~
~~~check
logic a, b, y;
nor_dm dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0", y, 1'b1)
  a = 0; b = 1; #1 `CHECK("a=0 b=1", y, 1'b0)
  a = 1; b = 0; #1 `CHECK("a=1 b=0", y, 1'b0)
  a = 1; b = 1; #1 `CHECK("a=1 b=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module nor_dm(input logic a, b, output logic y);
  assign y = ~a & ~b;
endmodule
~~~
```

## Step 2: The three-step recipe

Lecture 5 says to apply De Morgan to one bar in three steps. For a product under a bar:

1. Change the ANDs to ORs (for a sum under a bar, ORs to ANDs).
2. Bring the terms down, keeping each one whole.
3. Put a bar over each term.

Then tidy up with involution, T4: `(X')' = X`, a double bar cancels.

From Lecture 5 (Sep 24), Example 10: `Y = ((A + (BD)')C')'`. The top bar covers a product of two terms, `(A + (BD)')` and `C'`.

```text
Y = ((A + (BD)')·C')'
  = (A + (BD)')' + (C')'      De Morgan on the top bar: · becomes +, bar each term
  = (A + (BD)')' + C          T4: double bar
  = A'·((BD)')' + C           De Morgan on the next bar: + becomes ·, bar each term
  = A'BD + C                  T4: double bar
```

Each step removes one bar and the result has bars only on single letters.

```quiz
In the first step above, why does `C'` become `(C')'` and not `C'`?

- [ ] It is a mistake; the bar should skip terms that already have one. :: Step 3 puts a bar over **every** term, with no exceptions. That is why the next line can cancel the double bar.
- [x] Step 3 bars every term, and `C'` is one of the terms.
- [ ] De Morgan always adds two bars, one for the gate and one for the input. :: De Morgan adds one bar per term. The second bar was already there in `C'`.
- [ ] `(C')'` and `C'` are equal, so it doesn't matter which is written. :: They are opposites. `(C')' = C`, by involution.

> The top bar is over `(A + (BD)')·C'`. Its two terms are `(A + (BD)')` and `C'`, and each one gets a new bar. On `C'` that makes `(C')'`, which cancels to `C`. Losing that bar is one of Lecture 5's common errors.
```

```code
title: From Lecture 5: Example 10
lang: sv
hint: Work the bars from the top down, as in the steps above.
hint: The result has two products: `A'BD` and `C`.
hint: `assign y = ~a & b & d | c;`
Write the bar-free form of `Y = ((A + (BD)')C')'` as the module `ex10`. Use `~` only on single inputs. The check compares it with the original on all 16 rows.

~~~starter
module ex10(input logic a, b, c, d, output logic y);
  assign y = a | b & d | ~c;
endmodule
~~~
~~~check
logic a, b, c, d, y;
ex10 dut(.a(a), .b(b), .c(c), .d(d), .y(y));
initial begin
  for (int i = 0; i < 16; i++) begin
    {a, b, c, d} = i[3:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b d=%b", a, b, c, d), y, 1'(~((a | ~(b & d)) & ~c)))
  end
  $finish;
end
~~~
~~~solution
module ex10(input logic a, b, c, d, output logic y);
  assign y = ~a & b & d | c;
endmodule
~~~
```

## Step 3: Outside in, and keep the parentheses

Always start at the **top** bar (the longest one) and work inward. A bar under another bar is just part of a term until its turn comes.

From Lecture 5 (Sep 24), Example D2: `Y = (A + (BC)' + A'B')'`.

```text
Y = (A + (BC)' + A'B')'
  = A'·((BC)')'·(A'B')'      top bar: + becomes ·, bar each of the three terms
  = A'·BC·(A'B')'            T4: double bar
  = A'·BC·(A + B)            De Morgan on (A'B')', then T4 on each letter
  = A'BCA + A'BCB            T8: Distributivity
  = A'BC                     A'A = 0 kills the first product; BB = B in the second
```

Notice the parentheses in `(A + B)`. A bar over a product turns into a **sum**, and that sum must stay in parentheses when it sits next to other terms. Lecture 5 shows what happens if you drop them:

```text
right:   (ABC)'C + D' = (A' + B' + C')C + D' = A'C + B'C + D'
wrong:   (ABC)'C + D' =  A' + B' + C'C + D'  = A' + B' + D'
```

```quiz
Why is the "wrong" line above wrong?

- [ ] De Morgan was applied to the wrong bar. :: There is only one bar to remove, over `ABC`, and it was turned into `A' + B' + C'` correctly.
- [x] Without parentheses, the `C` ANDs with only `C'`, not the whole sum.
- [ ] `C'C` should be 1, not 0, so the final answer is off. :: `C'C = 0` is right (T5). The error came one step earlier.
- [ ] `D'` should have become `D` when the bar was removed. :: The bar was only over `ABC`. `D'` was never under it.

> `(ABC)'` is one term in the product `(ABC)'·C`. Once it becomes a sum, that sum must stay grouped: `(A' + B' + C')·C`. Dropping the parentheses means AND binds only to the nearest letter, which is a different function. Try row `A=0, B=0, C=0, D=1`: the original is `1·0 + 0 = 0`, but `A' + B' + D' = 1`.
```

```code
title: From Lecture 5: Example D2
lang: sv
hint: Top bar first: `A'·BC·(A'B')'`. Then `(A'B')' = A + B`, in parentheses.
hint: Multiply out. One product has `A'A = 0` in it.
hint: `assign y = ~a & b & c;`
Write the bar-free form of `Y = (A + (BC)' + A'B')'` as the module `exd2`. The check compares it with the original on all 8 rows.

~~~starter
module exd2(input logic a, b, c, output logic y);
  assign y = ~a & ~b & ~c;
endmodule
~~~
~~~check
logic a, b, c, y;
exd2 dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, 1'(~(a | ~(b & c) | (~a & ~b))))
  end
  $finish;
end
~~~
~~~solution
module exd2(input logic a, b, c, output logic y);
  assign y = ~a & b & c;
endmodule
~~~
```

## Step 4: One operation at a time

De Morgan applies to a bar over **one kind** of operation: a product of terms, or a sum of terms. Lecture 5 warns against applying it to a mix all at once.

Take `(A + BC)'`. The top bar covers a **sum** of two terms, `A` and `BC`. So that is what you flip: the `+` becomes `·`, and each term gets a bar. The `BC` inside is a term, and it stays whole:

```text
(A + BC)' = A'·(BC)'           the + flips; A and BC each get a bar
          = A'·(B' + C')       now De Morgan on (BC)'
          = A'B' + A'C'        T8: Distributivity
```

Why go one level at a time? If you flip every operator and bar every letter in one go, it is easy to lose a group. On `(AB + C)'` that shortcut usually comes out as `A' + B'C'`. The new `+` from inside `AB` has no parentheses, so the `·` grabs only `B'`, and that is a different function. One bar at a time keeps each term whole, so the parentheses come out right.

```quiz
What is `(AB + C)'` with no bars over groups?

- [ ] `A' + B'C'`, flipping each operator and barring each letter at once. :: Doing it all at once lost a group: `(AB)'` becomes `A' + B'`, and that sum needs parentheses before it is ANDed with `C'`. Row `A=0, B=1, C=1`: the original is `(0 + 1)' = 0`, and this gives `1 + 0 = 1`.
- [ ] `A'B'C'`, since every letter gets a bar and every operator becomes AND. :: A bar over a sum gives a product of the **terms'** bars. `(AB)'` is not `A'B'`.
- [x] `A'C' + B'C'`, from `(AB)'·C'` and then `(A' + B')C'`.
- [ ] `(A' + B')C`, from `(AB)'·C`. :: Step 3 bars every term, so `C` must become `C'`.

> The top bar covers a sum of two terms, `AB` and `C`. Flip the `+` and bar each term: `(AB)'·C'`. Then `(AB)' = A' + B'`, in parentheses: `(A' + B')C'`. Multiply out: `A'C' + B'C'`.
```

```code
title: A bar over a mix
lang: sv
hint: The top bar covers a sum of two terms, `A` and `BC`.
hint: `(A + BC)' = A'(BC)' = A'(B' + C')`. Multiply out.
hint: `assign y = ~a & ~b | ~a & ~c;`
Write `Y = (A + BC)'` as a sum of products with bars only on single letters, as the module `mix`. The starter barred every letter and made every operator an AND.

~~~starter
module mix(input logic a, b, c, output logic y);
  assign y = ~a & ~b & ~c;
endmodule
~~~
~~~check
logic a, b, c, y;
mix dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, 1'(~(a | (b & c))))
  end
  $finish;
end
~~~
~~~solution
module mix(input logic a, b, c, output logic y);
  assign y = ~a & ~b | ~a & ~c;
endmodule
~~~
```

## Step 5: Put it together

From Lecture 5 (Sep 24), Example 11: `Y = ((AC)'E + D' + B)'`. The top bar covers everything.

```text
Y = ((AC)'E + D' + B)'
  = ((AC)'E)'·(D')'·B'        top bar: + becomes ·, bar each of the three terms
  = ((AC)'E)'·D·B'            T4
  = (((AC)')' + E')·D·B'      De Morgan on ((AC)'E)'; keep the parentheses
  = (AC + E')·D·B'            T4
  = ACD·B' + DE'·B'           T8
  = AB'CD + B'DE'             T6: literals in alphabetical order
```

```code
title: From Lecture 5: Example 11
lang: sv
hint: Follow the steps above. The final SOP has two products.
hint: `AB'CD` and `B'DE'`.
hint: `assign y = a & ~b & c & d | ~b & d & ~e;`
Write the bar-free SOP of `Y = ((AC)'E + D' + B)'` as the module `ex11`. The check compares it with the original on all 32 rows.

~~~starter
module ex11(input logic a, b, c, d, e, output logic y);
  assign y = a & c & e | d | ~b;
endmodule
~~~
~~~check
logic a, b, c, d, e, y, want;
int bad = 0;
string first = "";
ex11 dut(.a(a), .b(b), .c(c), .d(d), .e(e), .y(y));
assign want = ~(~(a & c) & e | ~d | b);
initial begin
  for (int i = 0; i < 32; i++) begin
    {a, b, c, d, e} = i[4:0]; #1
    if (y !== want) begin
      if (bad == 0) first = $sformatf("a=%b b=%b c=%b d=%b e=%b: expected %b, got %b", a, b, c, d, e, want, y);
      bad++;
    end
  end
  `CHECK_TRUE("all 32 rows match the original", bad == 0, $sformatf("%0d rows wrong. First wrong row: %s", bad, first))
  {a, b, c, d, e} = 5'b10110; #1 `CHECK("a=1 b=0 c=1 d=1 e=0", y, 1'b1)
  {a, b, c, d, e} = 5'b00011; #1 `CHECK("a=0 b=0 c=0 d=1 e=1", y, 1'b0)
  {a, b, c, d, e} = 5'b11111; #1 `CHECK("a=1 b=1 c=1 d=1 e=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module ex11(input logic a, b, c, d, e, output logic y);
  assign y = a & ~b & c & d | ~b & d & ~e;
endmodule
~~~
```

Now one of the same shape, with no worked steps. `Y = ((A + B')C + D)'`.

```quiz
What does the top bar turn `((A + B')C + D)'` into, in the first step?

- [ ] `(A + B')'C' + D'` :: This bars each piece but leaves the `+` between the two terms as it was. The top bar covers a sum, so that `+` must become `·`.
- [x] `((A + B')C)'·D'`
- [ ] `(A' + B)C'·D'` :: This works on the inner groups before the top bar. Outside in: first flip only the top `+`.
- [ ] `(A + B')'·C'·D'` :: `(A + B')C` is one term of the sum. It gets one bar as a whole; you can't split it yet.

> The top bar covers a sum of two terms: `(A + B')C` and `D`. Flip the `+` to `·` and bar each whole term: `((A + B')C)'·D'`. The next bar down is over a product, and its turn comes next.
```

```code
title: Your turn
lang: sv
hint: `((A + B')C)'·D'`, then `((A + B')' + C')·D'`.
hint: `(A + B')' = A'B`. Then multiply out by `D'`.
hint: `assign y = ~a & b & ~d | ~c & ~d;`
Write `Y = ((A + B')C + D)'` as a bar-free SOP in the module `turn`. The check compares it with the original on all 16 rows.

~~~starter
module turn(input logic a, b, c, d, output logic y);
  assign y = (~a | b) & ~c & ~d;
endmodule
~~~
~~~check
logic a, b, c, d, y;
turn dut(.a(a), .b(b), .c(c), .d(d), .y(y));
initial begin
  for (int i = 0; i < 16; i++) begin
    {a, b, c, d} = i[3:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b d=%b", a, b, c, d), y, 1'(~((a | ~b) & c | d)))
  end
  $finish;
end
~~~
~~~solution
module turn(input logic a, b, c, d, output logic y);
  assign y = ~a & b & ~d | ~c & ~d;
endmodule
~~~
```

## Recap

- De Morgan: `(AB)' = A' + B'` and `(A + B)' = A'B'`. The operator flips **and** every term gets a bar.
- In gates: a NAND is an OR with bubbles on its inputs, and a NOR is an AND with bubbles on its inputs.
- The recipe for one bar: flip the operator, bring the terms down whole, bar each term. Then cancel double bars with `(X')' = X`.
- Work from the **outside in**, one bar at a time, and keep the parentheses around any sum that came from a bar.
- Never apply De Morgan to a mix of AND and OR at once. `(AB + C)' = (AB)'C'`, not `A' + B'C'`.
