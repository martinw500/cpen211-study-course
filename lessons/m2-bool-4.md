# The rules of Boolean algebra

```video
OjWmVCG8PLA | Introduction to Boolean Algebra (Part 2) · Neso Academy · 10 min
```

By the end of this lesson you can use the theorems of Boolean algebra (T1 to T12), and prove that two expressions are equal in two ways: by checking every row, and by a chain of labelled theorem steps.

## Step 1: Axioms, duals and one-variable theorems

Boolean algebra is the algebra of wires that carry 0 or 1. It starts from **axioms**: facts we assume, because they are just what the gates do. Lecture 4 lists them:

```text
      Axiom          Dual           Name
A1    B = 0 if B≠1   B = 1 if B≠0   a variable is only 0 or 1
A2    0' = 1         1' = 0         NOT
A3    0·0 = 0        1 + 1 = 1      AND / OR
A4    1·1 = 1        0 + 0 = 0      AND / OR
A5    0·1 = 1·0 = 0  1 + 0 = 0 + 1 = 1
```

Each row has a **dual**: swap every `·` with `+`, and every 0 with 1. The dual of a true statement is always true too, so every theorem below comes in a pair.

Notice A3's dual, `1 + 1 = 1`. This is not ordinary arithmetic. `+` means OR: "is at least one input on?" Two wires at 3.3 V into an OR gate give one wire at 3.3 V, not 6.6 V.

From the axioms come five theorems with one variable `B`. Each one is the gate table read aloud:

```text
      Theorem        Dual           Name
T1    B·1 = B        B + 0 = B      Identity
T2    B·0 = 0        B + 1 = 1      Null element
T3    B·B = B        B + B = B      Idempotency
T4    (B')' = B                     Involution
T5    B·B' = 0       B + B' = 1     Complements
```

For example, T2's dual `B + 1 = 1`: an OR gate with one input tied to VDD outputs 1, whatever `B` does.

```quiz
What is `B + 1`?

- [ ] `B + 1`, since you can't add a variable to a number. :: That is ordinary algebra. Here `+` is OR, and an OR with a 1 input always outputs 1.
- [x] `1`, since an OR with a 1 input always gives 1.
- [ ] `B`, because adding 1 to a bit flips it. :: Flipping is NOT (or XOR with 1). OR with 1 never gives 0, so it can't flip a 1 into a 0.
- [ ] `0`, because 1 + 1 overflows to 0 in binary. :: That is binary **addition**. Boolean `+` is OR, and `1 + 1 = 1` (axiom A3's dual).

> T2' (null element): `B + 1 = 1`. If B = 0, `0 + 1 = 1`. If B = 1, `1 + 1 = 1`. Either way, 1.
```

```quiz
What is `B · B'`?

- [x] `0`, because one of `B` and `B'` is always 0.
- [ ] `1`, because a number times its inverse is 1. :: That is ordinary arithmetic, `x · (1/x) = 1`. `B'` is NOT B, and an AND of a bit with its opposite always has a 0 input.
- [ ] `B`, because ANDing with anything keeps `B`. :: That is T1, `B·1 = B`, which only works with a constant 1. `B'` is 0 whenever B is 1.
- [ ] `B'`, because the prime wins over the plain letter. :: Nothing "wins". If B = 1, the AND gets `1·0`. If B = 0, it gets `0·1`. Both are 0.

> T5 (complements): `B·B' = 0`. The two AND inputs are always opposite, so one is always 0. Its dual is `B + B' = 1`: one OR input is always 1.
```

```code
title: Fix the ordinary-algebra guesses
lang: sv
hint: Each answer is `1'b0`, `1'b1` or `b`. Ask: what does the gate do for B = 0, and for B = 1?
hint: `B + 1` is T2'. `B·B'` is T5. `B + B` is T3'. `B + B'` is T5'.
hint: `y1 = 1'b1`, `y2 = 1'b0`, `y3 = b`, `y4 = 1'b1`.
Each comment is a Boolean expression. The line under it is a guess someone made from ordinary arithmetic, and every guess is wrong. Replace each right-hand side with what the expression really equals: `1'b0`, `1'b1` or `b`. The check runs both values of `b`.

~~~starter
module one_var(input logic b, output logic y1, y2, y3, y4);
  assign y1 = ~b;      // B + 1    (guess: adding 1 flips the bit)
  assign y2 = 1'b1;    // B·B'     (guess: x times its inverse is 1)
  assign y3 = 1'b0;    // B + B    (guess: 1 + 1 = 10, keep the 0)
  assign y4 = 1'b0;    // B + B'   (guess: x plus its negative is 0)
endmodule
~~~
~~~check
logic b, y1, y2, y3, y4;
one_var dut(.b(b), .y1(y1), .y2(y2), .y3(y3), .y4(y4));
initial begin
  b = 0; #1
  `CHECK("b=0 -> y1 (B + 1)", y1, 1'b1)
  `CHECK("b=0 -> y2 (B·B')", y2, 1'b0)
  `CHECK("b=0 -> y3 (B + B)", y3, 1'b0)
  `CHECK("b=0 -> y4 (B + B')", y4, 1'b1)
  b = 1; #1
  `CHECK("b=1 -> y1 (B + 1)", y1, 1'b1)
  `CHECK("b=1 -> y2 (B·B')", y2, 1'b0)
  `CHECK("b=1 -> y3 (B + B)", y3, 1'b1)
  `CHECK("b=1 -> y4 (B + B')", y4, 1'b1)
  $finish;
end
~~~
~~~solution
module one_var(input logic b, output logic y1, y2, y3, y4);
  assign y1 = 1'b1;
  assign y2 = 1'b0;
  assign y3 = b;
  assign y4 = 1'b1;
endmodule
~~~
```

## Step 2: Theorems with several variables

Six more theorems, from Lecture 4. Most look like ordinary algebra. Two do not.

```text
      Theorem                         Dual                                Name
T6    B·C = C·B                       B + C = C + B                       Commutativity
T7    (B·C)·D = B·(C·D)               (B + C) + D = B + (C + D)           Associativity
T8    B·(C + D) = B·C + B·D           B + C·D = (B + C)·(B + D)           Distributivity
T9    B·(B + C) = B                   B + B·C = B                         Covering
T10   B·C + B·C' = B                  (B + C)·(B + C') = B                Combining
T11   B·C + B'·D + C·D = B·C + B'·D   (B + C)(B' + D)(C + D)
                                         = (B + C)(B' + D)                Consensus
T12   (B·C·D...)' = B' + C' + D'...   (B + C + D...)' = B'·C'·D'...       De Morgan
```

T8's dual, `B + CD = (B + C)(B + D)`, is false for ordinary numbers (try B = C = D = 1: 2 ≠ 4). In Boolean algebra it holds. You can see why by splitting on B:

- If B = 1: the left side is `1 + CD = 1`. The right side is `(1 + C)(1 + D) = 1·1 = 1`.
- If B = 0: the left side is `CD`. The right side is `(0 + C)(0 + D) = CD`.

Same output in both cases, so the two sides are equal. Splitting on one variable like this is a quick way to check any theorem in your head.

```quiz
Which of these are true in Boolean algebra but **false** for ordinary numbers? Select all that apply.

- [x] `B + CD = (B + C)(B + D)`
- [x] `B·B = B`
- [ ] `B(C + D) = BC + BD` :: This is distributivity the ordinary way round. It holds for numbers too: 2·(3 + 4) = 2·3 + 2·4.
- [x] `B + B·C = B`
- [ ] `B·C = C·B` :: Commutativity holds for ordinary multiplication as well.

> Three of them break ordinary algebra: T8' (`B + CD = (B + C)(B + D)`), T3 (`B·B = B`, but 3·3 ≠ 3) and T9' (`B + BC = B`, but 2 + 2·3 ≠ 2). The two you can trust from school are T8 and T6. The others are new tools.
```

```code
title: Both sides of T8'
lang: sv
hint: `y_left` is `B + CD`, and `y_right` is `(B + C)(B + D)`.
hint: The right side needs parentheses around each sum, since `&` goes before `|`.
hint: `assign y_left = b | c & d;` and `assign y_right = (b | c) & (b | d);`
Write the module `t8_dual` with two outputs: `y_left` is the left side of T8', `B + CD`, and `y_right` is the right side, `(B + C)(B + D)`. The check runs all 8 rows and checks that both outputs are right on each.

~~~starter
module t8_dual(input logic b, c, d, output logic y_left, y_right);
  assign y_left = b | c & d;
  assign y_right = b | c & b | d;
endmodule
~~~
~~~check
logic b, c, d, y_left, y_right;
t8_dual dut(.b(b), .c(c), .d(d), .y_left(y_left), .y_right(y_right));
initial begin
  for (int i = 0; i < 8; i++) begin
    {b, c, d} = i[2:0]; #1
    `CHECK($sformatf("b=%b c=%b d=%b -> y_left", b, c, d), y_left, 1'(b | (c & d)))
    `CHECK($sformatf("b=%b c=%b d=%b -> y_right", b, c, d), y_right, 1'(b | (c & d)))
  end
  $finish;
end
~~~
~~~solution
module t8_dual(input logic b, c, d, output logic y_left, y_right);
  assign y_left = b | c & d;
  assign y_right = (b | c) & (b | d);
endmodule
~~~
```

## Step 3: Proof by perfect induction

How do you **prove** a theorem? Lecture 4 gives two methods. The first is **perfect induction**: check every possible input row. If both sides agree on every row, they are equal. Nothing is left to chance, because a variable can only be 0 or 1 (axiom A1).

From Lecture 4 (Sep 22), T9, covering: `B(B + C) = B`.

```text
B C | B + C | B(B + C) | B
0 0 |   0   |    0     | 0
0 1 |   1   |    0     | 0
1 0 |   1   |    1     | 1
1 1 |   1   |    1     | 1
```

The last two columns match on all four rows, so T9 is proved. Why does it hold physically? If B is 0, the AND has a 0 input, so the output is 0 = B. If B is 1, then `B + C` is 1 too, and the AND outputs 1 = B. C never matters.

The check on this page does perfect induction for you: it runs every row. So you can prove a theorem by writing both sides as outputs.

```code
title: Prove T10, combining
lang: sv
hint: `y_left` is the left side `BC + BC'`. `y_right` is just `B`.
hint: `assign y_left = b & c | b & ~c;`
hint: `assign y_right = b;`
Prove T10, `BC + BC' = B`, by perfect induction. Write both sides as outputs of the module `t10`. The check runs all 4 rows and checks that `y_left` and `y_right` agree with each other and with `B`.

~~~starter
module t10(input logic b, c, output logic y_left, y_right);
  assign y_left = b & c;
  assign y_right = c;
endmodule
~~~
~~~check
logic b, c, y_left, y_right;
t10 dut(.b(b), .c(c), .y_left(y_left), .y_right(y_right));
initial begin
  for (int i = 0; i < 4; i++) begin
    {b, c} = i[1:0]; #1
    `CHECK($sformatf("b=%b c=%b -> y_left", b, c), y_left, b)
    `CHECK($sformatf("b=%b c=%b -> y_right", b, c), y_right, b)
  end
  $finish;
end
~~~
~~~solution
module t10(input logic b, c, output logic y_left, y_right);
  assign y_left = b & c | b & ~c;
  assign y_right = b;
endmodule
~~~
```

```quiz
T11, consensus, says `BC + B'D + CD = BC + B'D`: the `CD` term adds nothing. Take a row where `CD = 1`, so C = 1 and D = 1. Why is the right side already 1 there?

- [ ] Because `CD` is the longest term, so the others cover it. :: Length has nothing to do with it. What matters is which terms are 1 on that row.
- [x] If B = 1, `BC` is 1. If B = 0, `B'D` is 1.
- [ ] Because `BC + B'D` simplifies to `C + D` by combining. :: Combining needs two products that differ only in one literal, like `BC + BC'`. `BC` and `B'D` differ in two places.
- [ ] Because C = 1 and D = 1 make every term equal to 1. :: Not every term: with B = 1, `B'D` is `0·1 = 0`. But one term being 1 is enough for an OR.

> Split on B. With C = D = 1: if B = 1, `BC = 1·1 = 1`; if B = 0, `B'D = 1·1 = 1`. So whenever `CD` is 1, the other two terms have already made the output 1. Removing `CD` changes no row.
```

```code
title: Prove T11, consensus
lang: sv
hint: `y_left` has three products: `BC`, `B'D` and `CD`. `y_right` has only the first two.
hint: `B'` is `~b`. No parentheses are needed, since `&` goes before `|`.
hint: `assign y_left = b & c | ~b & d | c & d;` and `assign y_right = b & c | ~b & d;`
Prove T11 by perfect induction. In the module `t11`, `y_left` is `BC + B'D + CD` and `y_right` is `BC + B'D`. The check runs all 8 rows and checks both outputs on each.

~~~starter
module t11(input logic b, c, d, output logic y_left, y_right);
  assign y_left = b & c | ~b & d | c & d;
  assign y_right = b & c | b & d;
endmodule
~~~
~~~check
logic b, c, d, y_left, y_right;
t11 dut(.b(b), .c(c), .d(d), .y_left(y_left), .y_right(y_right));
initial begin
  for (int i = 0; i < 8; i++) begin
    {b, c, d} = i[2:0]; #1
    `CHECK($sformatf("b=%b c=%b d=%b -> y_left", b, c, d), y_left, 1'((b & c) | (~b & d)))
    `CHECK($sformatf("b=%b c=%b d=%b -> y_right", b, c, d), y_right, 1'((b & c) | (~b & d)))
  end
  $finish;
end
~~~
~~~solution
module t11(input logic b, c, d, output logic y_left, y_right);
  assign y_left = b & c | ~b & d | c & d;
  assign y_right = b & c | ~b & d;
endmodule
~~~
```

## Step 4: Proof by theorems, one labelled step at a time

The second method is to turn the left side into the right side one theorem at a time, and write which theorem each step uses. On a test, you may be asked for this, with each step labelled. From Lecture 4 (Sep 22), T9 again:

```text
B(B + C) = B·B + B·C      T8:  Distributivity
         = B + B·C        T3:  Idempotency
         = B·1 + B·C      T1:  Identity
         = B·(1 + C)      T8:  Distributivity
         = B·(1)          T2': Null element
         = B              T1:  Identity
```

Each line is **equal** to the one before it, so every line has the same truth table as the start. That gives you a way to catch a bad step: if one line's truth table differs from the start, the step that produced it is wrong.

```quiz
In the proof above, which theorem turns `B·B + B·C` into `B + B·C`?

- [ ] T5, complements: `B·B = 0`. :: T5 is about `B·B'`, a bit and its opposite. `B·B` is a bit ANDed with itself.
- [x] T3, idempotency: `B·B = B`.
- [ ] T9, covering: `B + B·C = B`. :: Covering is the theorem being proved. Using it in its own proof would be circular. And this step does not remove `B·C`.
- [ ] T1, identity: `B·1 = B`. :: Identity needs a constant 1. There is no 1 in `B·B`.

> Only the first product changes, from `B·B` to `B`. An AND gate with both inputs on the same wire just copies that wire: T3, `B·B = B`.
```

Here is the dual, T9' `B + BC = B`, with the middle missing.

```code
title: Every line of a proof is equal
lang: sv
hint: Each output is one line of the proof. Every line must have the same truth table as `B`.
hint: `s1` is `B·1 + B·C` (T1). `s2` is `B·(1 + C)` (T8). `s3` is `B·1` (T2').
hint: `assign s1 = b & 1'b1 | b & c;` `assign s2 = b & (1'b1 | c);` `assign s3 = b & 1'b1;`
Prove T9' by theorems. `s0` is the start and `s4` is the end. Fill in the three middle lines, using the theorem named in each comment. The check tests that **every** line equals `B` on all 4 rows, the same way a bad step would show up on paper.

~~~starter
module t9_proof(input logic b, c, output logic s0, s1, s2, s3, s4);
  assign s0 = b | b & c;            // B + B·C
  assign s1 = 1'b0;                 // T1:  write B as B·1
  assign s2 = 1'b0;                 // T8:  factor out B
  assign s3 = 1'b0;                 // T2': 1 + C = 1
  assign s4 = b;                    // T1:  B·1 = B
endmodule
~~~
~~~check
logic b, c, s0, s1, s2, s3, s4;
t9_proof dut(.b(b), .c(c), .s0(s0), .s1(s1), .s2(s2), .s3(s3), .s4(s4));
initial begin
  for (int i = 0; i < 4; i++) begin
    {b, c} = i[1:0]; #1
    `CHECK($sformatf("b=%b c=%b -> s1", b, c), s1, b)
    `CHECK($sformatf("b=%b c=%b -> s2", b, c), s2, b)
    `CHECK($sformatf("b=%b c=%b -> s3", b, c), s3, b)
  end
  $finish;
end
~~~
~~~solution
module t9_proof(input logic b, c, output logic s0, s1, s2, s3, s4);
  assign s0 = b | b & c;            // B + B·C
  assign s1 = b & 1'b1 | b & c;     // T1:  write B as B·1
  assign s2 = b & (1'b1 | c);       // T8:  factor out B
  assign s3 = b & 1'b1;             // T2': 1 + C = 1
  assign s4 = b;                    // T1:  B·1 = B
endmodule
~~~
```

```quiz
A student writes this proof. Which line is the first wrong step?

~~~text
Y = A + AB + A'C
  = A + B + A'C     (step 1)
  = A + B + C       (step 2)
~~~

- [x] Step 1. `A + AB` is `A` by covering, not `A + B`.
- [ ] Step 2. `A + A'C` is not `A + C`; the `A'` can't just vanish. :: Step 2 is fine. `A + A'C = A + C` is a real theorem (Lecture 4 calls it the "simplification" theorem). Split on A: if A = 1 both sides are 1; if A = 0 both are C.
- [ ] Neither. Both steps follow theorems, so the proof is correct. :: Check step 1 with a row: `A=0, B=1, C=0`. `A + AB = 0`, but `A + B = 1`. The step changed the function.
- [ ] Both. Each step drops a literal, which is never allowed. :: Dropping a literal is allowed when a theorem says so. Step 2 drops `A'` correctly; step 1 drops `A` from `AB` with no theorem behind it.

> Step 1 used a "personal theorem". Covering says `A + AB = A`: the `AB` term vanishes. The student confused it with `A + A'B = A + B`, which needs the prime. The row `A=0, B=1, C=0` gives 0 before step 1 and 1 after, so the step is wrong. The right answer is `A + C`.
```

```code
title: Finish the proof correctly
lang: sv
hint: Covering first: `A + AB = A`. That leaves `A + A'C`.
hint: Then the "simplification" theorem: `A + A'C = A + C`.
hint: `assign y = a | c;`
Simplify `Y = A + AB + A'C` correctly and write the result as the module `fixed_proof`. The check compares your `y` with the original on all 8 rows.

~~~starter
module fixed_proof(input logic a, b, c, output logic y);
  assign y = a | b | c;
endmodule
~~~
~~~check
logic a, b, c, y;
fixed_proof dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, 1'(a | (a & b) | (~a & c)))
  end
  $finish;
end
~~~
~~~solution
module fixed_proof(input logic a, b, c, output logic y);
  assign y = a | c;
endmodule
~~~
```

## Step 5: Put it together

From DDCA Exercise 2.23: "Prove De Morgan's Theorem (T12) for three variables, A, B, and C, using perfect induction."

T12 for three variables says `(ABC)' = A' + B' + C'`, and its dual says `(A + B + C)' = A'B'C'`. The next lessons show how to use it. Here you only prove it.

```quiz
Start with the first column. Type the column of `(ABC)'` for rows 0 to 7 (`000` to `111`), as eight bits.

= 11111110
= 1111_1110
hint: `ABC` is 1 only on row `111`.
hint: The bar flips every bit of the `ABC` column, `00000001`.

> `ABC` is 1 only on row 7, so `(ABC)'` is 1 on rows 0 to 6 and 0 on row 7: `11111110`. `A' + B' + C'` gives the same column, because it is 0 only when all three primes are 0, which means A = B = C = 1.
```

```code
title: From DDCA Exercise 2.23: De Morgan for three variables
lang: sv
hint: `y1` is `(ABC)'`, `y2` is `A' + B' + C'`, `z1` is `(A + B + C)'`, `z2` is `A'B'C'`.
hint: Put the AND (or the OR) in parentheses before the `~` in `y1` and `z1`.
hint: `y1 = ~(a & b & c)`, `y2 = ~a | ~b | ~c`, `z1 = ~(a | b | c)`, `z2 = ~a & ~b & ~c`.
Prove both halves of T12 by perfect induction. Write the four outputs of the module `demorgan3`: `y1 = (ABC)'`, `y2 = A' + B' + C'`, `z1 = (A + B + C)'` and `z2 = A'B'C'`. The check runs all 8 rows and checks that `y1` and `y2` both equal the NAND column, and `z1` and `z2` both equal the NOR column.

~~~starter
module demorgan3(input logic a, b, c, output logic y1, y2, z1, z2);
  assign y1 = ~(a & b & c);
  assign y2 = ~a & ~b & ~c;
  assign z1 = ~a | b | c;
  assign z2 = ~a | ~b | ~c;
endmodule
~~~
~~~check
logic a, b, c, y1, y2, z1, z2;
demorgan3 dut(.a(a), .b(b), .c(c), .y1(y1), .y2(y2), .z1(z1), .z2(z2));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b -> y1", a, b, c), y1, 1'(i != 7))
    `CHECK($sformatf("a=%b b=%b c=%b -> y2", a, b, c), y2, 1'(i != 7))
    `CHECK($sformatf("a=%b b=%b c=%b -> z1", a, b, c), z1, 1'(i == 0))
    `CHECK($sformatf("a=%b b=%b c=%b -> z2", a, b, c), z2, 1'(i == 0))
  end
  $finish;
end
~~~
~~~solution
module demorgan3(input logic a, b, c, output logic y1, y2, z1, z2);
  assign y1 = ~(a & b & c);
  assign y2 = ~a | ~b | ~c;
  assign z1 = ~(a | b | c);
  assign z2 = ~a & ~b & ~c;
endmodule
~~~
```

## Recap

- The **axioms** are the gate tables. Every axiom and theorem has a **dual**: swap `·` with `+` and 0 with 1.
- One-variable theorems: `B·1 = B`, `B + 1 = 1`, `B·B = B`, `(B')' = B`, `B·B' = 0`, `B + B' = 1`.
- Some theorems break ordinary algebra: `B + B = B`, `B + BC = B` (covering), `B + CD = (B + C)(B + D)`. Split on one variable to see why.
- **Perfect induction**: two expressions are equal if they agree on every row. The page's check does this for you.
- **Proof by theorems**: change one thing per line and label the theorem. Every line must have the same truth table as the start, so a line that doesn't is a wrong step.
