# From a sentence to an equation

```video
FUBcVn_zkUE | Digital Design 2: Truth Table and Boolean Expression from a simple problem description · ENGRTUTOR · 13 min
```

By the end of this lesson you can tell whether a circuit is combinational, turn a rule written in plain English into a Boolean equation, and write that equation as one SystemVerilog `assign`.

## Step 1: Combinational means no memory

A **combinational** circuit is one whose outputs depend only on its inputs **right now**. Think about what is on the wires. A gate's output is pulled up or down by transistors whose gates are its input wires. Change an input and, after a short delay, the output follows. Nothing inside is holding on to an old value.

A **sequential** circuit also depends on **past** inputs: it has memory. Module 3 builds those. For now, everything is combinational.

Lecture 4 gives three rules. If a circuit follows all three, it is combinational:

1. Every part inside it is itself combinational (a gate, or a smaller combinational circuit).
2. Every wire is either an input, or it connects to **exactly one** output. Two outputs on one wire fight: if one pulls it to VDD and the other to GND, you get a [short](#/m1-cmos-1), and the wire reads `x`.
3. There are **no cycles**: you can't follow wires from a gate's output back to its own input. A loop can store a bit or, like the [ring oscillator](#/m1-time-2), never settle.

```figure
circuit
(a) Two NOT outputs tied to one wire
in a b=1
p = NOT a
q = NOT b
y = WIRE p q
label p ""
label q ""
out y
```

```figure
circuit
(b) y loops back into the AND that makes it
in a=1
n1 = AND a y
y = NOT n1
out y
```

```figure
circuit
(c) An AND, then an OR
in a=1 b=1 c
n1 = AND a b
y = OR n1 c
out y
```

- (a) breaks rule 2: two NOT outputs drive one wire `y`.
- (b) breaks rule 3: `y` loops back into the AND that makes it.
- (c) follows all three: `n1` has one driver, and the wires only go forward.

```quiz
A circuit has two gates. Gate G1's output drives wire `n1`. Gate G2 reads `n1` and `c`, and its output `y` is wired back to one of G1's inputs. Is it combinational?

- [ ] Yes. Every wire has exactly one driver, so all the rules hold. :: That is only rule 2. Rule 3 also needs no cycles, and `y` feeds G1, which makes `n1`, which makes `y`.
- [x] No. Following the wires from `y` leads back to `y`, so there is a cycle.
- [ ] Yes. Both parts are gates, and gates are always combinational. :: Rule 1 holds, but it is not enough. Two combinational gates wired in a loop can remember a bit.
- [ ] No. A gate's output can never drive another gate's input. :: Gates feed gates all the time. That is what an internal wire like `n1` is for.

> The rules ask three things: combinational parts, one driver per wire, and no cycles. Here `y → G1 → n1 → G2 → y` is a loop, so the circuit breaks rule 3. Module 3 shows that a loop like this can hold a bit: that is how memory is built.
```

Circuit (c) is the shape you will write all through this unit. It needs an internal wire, which you met in [Building gates from other gates](#/m1-gate-5): declare it with `logic`, then give it exactly one `assign`.

```code
title: Circuit (c) with an internal wire
lang: sv
hint: `n1` is the AND of `a` and `b`. `y` is the OR of `n1` and `c`.
hint: Each wire gets one `assign`. You need two lines.
hint: `assign n1 = a & b;` and `assign y = n1 | c;`
Write the module `circuit_c` from drawing (c) above. Use the internal wire `n1` for the AND gate's output.

~~~starter
module circuit_c(input logic a, b, c, output logic y);
  logic n1;
  assign y = n1;
endmodule
~~~
~~~check
logic a, b, c, y;
circuit_c dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, 1'((a & b) | c))
  end
  $finish;
end
~~~
~~~solution
module circuit_c(input logic a, b, c, output logic y);
  logic n1;
  assign n1 = a & b;
  assign y = n1 | c;
endmodule
~~~
```

The check above runs all 8 input rows, in binary order, with a short loop. You only read it; the loop tries every row so a wrong answer can't hide.

## Step 2: Words become AND, OR and NOT

A **Boolean equation** says how an output depends on inputs, using only AND, OR and NOT. This unit writes them the way the textbook does:

| Meaning | Equation | SystemVerilog |
| --- | --- | --- |
| A AND B | `AB` (or `A·B`) | `a & b` |
| A OR B | `A + B` | `a \| b` |
| NOT A | `A'` | `~a` |

`A'` is read "A prime" or "A bar". The textbook draws a bar over the letter. Typed notes use the prime, because a bar is easy to lose.

To turn a sentence into an equation, give each condition a letter, then translate the joining words: "and" becomes AND, "or" becomes OR, "not" becomes a prime.

From Lecture 4 (Sep 22), three examples:

- "We go to the **P**ark if it's not **R**aining and we have **S**andwiches." `P = R'S`.
- "You're a **W**inner if we send you a **M**illion dollars or a small **N**otepad." `W = M + N`.
- "You can **E**at well if you **M**ake it yourself, or you have a **C**hef who is **T**alented but not e**X**pensive." `E = M + CTX'`.

The first one in SystemVerilog is one line:

```systemverilog
module park(input logic r, s, output logic p);
  assign p = ~r & s;   // P = R'S
endmodule
```

```code
title: The winner
lang: sv
hint: "or" becomes OR, which is `|`.
hint: `W = M + N`.
hint: `assign w = m | n;`
Write the module `winner`: `w` is 1 if you get the million dollars `m`, or the notepad `n`, or both.

~~~starter
module winner(input logic m, n, output logic w);
  assign w = m & n;
endmodule
~~~
~~~check
logic m, n, w;
winner dut(.m(m), .n(n), .w(w));
initial begin
  m = 0; n = 0; #1 `CHECK("m=0 n=0", w, 1'b0)
  m = 0; n = 1; #1 `CHECK("m=0 n=1", w, 1'b1)
  m = 1; n = 0; #1 `CHECK("m=1 n=0", w, 1'b1)
  m = 1; n = 1; #1 `CHECK("m=1 n=1", w, 1'b1)
  $finish;
end
~~~
~~~solution
module winner(input logic m, n, output logic w);
  assign w = m | n;
endmodule
~~~
```

```code
title: Eating well
lang: sv
hint: The chef part is three conditions joined by AND: `c`, `t`, and not `x`.
hint: Put the chef part in parentheses, then OR it with `m`.
hint: `assign e = m | (c & t & ~x);`
Write the module `eat`: `E = M + CTX'`. You eat well if you make it yourself, or you have a chef who is talented and not expensive. Use parentheses around the chef part.

~~~starter
module eat(input logic m, c, t, x, output logic e);
  assign e = m | (c & t & x);
endmodule
~~~
~~~check
logic m, c, t, x, e;
eat dut(.m(m), .c(c), .t(t), .x(x), .e(e));
initial begin
  for (int i = 0; i < 16; i++) begin
    {m, c, t, x} = i[3:0]; #1
    `CHECK($sformatf("m=%b c=%b t=%b x=%b", m, c, t, x), e, 1'(m | (c & t & ~x)))
  end
  $finish;
end
~~~
~~~solution
module eat(input logic m, c, t, x, output logic e);
  assign e = m | (c & t & ~x);
endmodule
~~~
```

```quiz
"The alarm **A** sounds if the **D**oor is open and the system is armed (**R**), or if the panic button **P** is pressed." Which equation matches?

- [x] `A = DR + P`
- [ ] `A = D + RP` :: This groups the wrong words. It sounds the alarm for an open door even when the system is not armed.
- [ ] `A = DRP` :: That needs all three at once. The panic button alone should be enough.
- [ ] `A = (D + R)P` :: This needs the panic button every time. The sentence says the door and the arming are enough on their own.

> Split the sentence at its "or": (door open AND armed) OR panic. That is `DR + P`. Each side of the "or" becomes one product, and the products are ORed.
```

## Step 3: Which operator goes first

In `assign e = m | (c & t & ~x);`, are the parentheses needed? That depends on **precedence**: which operator SystemVerilog applies first when there are no parentheses.

You already know `~` binds tightest: it flips only what is right next to it ([NAND, NOR, XOR and XNOR](#/m1-gate-3)). The new part is the rest of the order:

| first | ~ | NOT |
|---|---|---|
|  | & | AND |
|  | ^ | XOR |
| last | \| | OR |

So `m | c & t & ~x` means `m | (c & t & (~x))`. The ANDs are done before the OR, exactly like `M + CTX'` on paper, where you multiply before you add. That is why AND-then-OR equations need no parentheses.

Trace `~a & b | c` with `a=0, b=0, c=0`:

```text
~a        = ~0     = 1
~a & b    = 1 & 0  = 0
... | c   = 0 | 0  = 0
```

The output is 0. If you misread it as "NOT of everything", `~(a & b | c)`, you'd get `~(0) = 1`.

```quiz
With `a=0, b=0, c=0`, what is `y` in `assign y = ~a & b | c;`?

- [ ] 1, because `~` flips the whole expression `a & b | c`. :: `~` flips only `a`, the thing right next to it. To flip the whole thing you need `~(a & b | c)`.
- [x] 0, because it means `((~a) & b) | c`.
- [ ] 1, because `~a` is 1, and a 1 makes an AND and OR true. :: A 1 makes OR true, but AND needs both inputs. `1 & b` with `b=0` is 0.
- [ ] It is ambiguous, so the simulator gives `x`. :: It is not ambiguous. Precedence fixes the order: `~`, then `&`, then `|`.

> Apply the order: `~a = 1`, then `1 & b = 1 & 0 = 0`, then `0 | c = 0 | 0 = 0`. The `~` stopped at `a`.
```

```quiz
With `a=1, b=0, c=0`, what is `y` in `assign y = a | b & c;`?

- [x] 1, because the AND goes first: `a | (b & c)` is `1 | 0`.
- [ ] 0, because it is read left to right: `(a | b) & c` is `1 & 0`. :: SystemVerilog does not go left to right here. `&` always goes before `|`, like multiplying before adding.
- [ ] 0, because `b & c` is 0 and a 0 makes the whole thing 0. :: A 0 forces an AND to 0, but this 0 is going into an OR. `1 | 0` is 1.
- [ ] 1, because any input that is 1 makes the output 1. :: True for this row, but not as a rule. With `a=0, b=1, c=0` the output is 0 even though `b` is 1.

> `&` before `|`, so `b & c = 0` first, then `a | 0 = 1`. If you wanted `(A + B)C`, you'd need the parentheses.
```

When the equation needs the OR first, parentheses are not optional.

```code
title: The parentheses are missing
lang: sv
hint: The rule is `Y = (A + B)C`: the OR must happen before the AND.
hint: Without parentheses, `a | b & c` means `a | (b & c)`. Add parentheses to force the OR first.
hint: `assign y = (a | b) & c;`
A lamp `y` is on when the power switch `c` is on and either motion sensor `a` or `b` sees something: `Y = (A + B)C`. Someone wrote it without parentheses. Press Check, see which row is wrong, and fix it.

~~~starter
module lamp(input logic a, b, c, output logic y);
  assign y = a | b & c;
endmodule
~~~
~~~check
logic a, b, c, y;
lamp dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, 1'((a | b) & c))
  end
  $finish;
end
~~~
~~~solution
module lamp(input logic a, b, c, output logic y);
  assign y = (a | b) & c;
endmodule
~~~
```

## Step 4: Two sentences, one meaning

Sometimes a long sentence means something short. From Lecture 4 (Sep 22):

- "You can **E**nter if you have a **H**at and **S**hoes on, or if you have a **H**at on." `E = HS + H`.
- "You can **E**nter if you have a **H**at and **S**hoes on, or a **H**at and no **S**hoes on." `E = HS + HS'`.

Fill in the truth table for both:

| H | S | HS | HS' | HS + H | HS + HS' |
|---|---|---|---|---|---|
| 0 | 0 | 0 | 0 | 0 | 0 |
| 0 | 1 | 0 | 0 | 0 | 0 |
| 1 | 0 | 0 | 1 | 1 | 1 |
| 1 | 1 | 1 | 0 | 1 | 1 |

Both output columns read `0011`, which is the column of `H` alone. In both rules, the shoes don't matter: having a hat is enough. So `E = H`, and the circuit is one wire. Two equations are **equal** when they give the same output on every row. The rest of this unit is about getting from a long equation to its shortest equal form without writing the table.

```code
title: The hat rule, long and short
lang: sv
hint: `e_long` is the sentence as written: hat and shoes, or hat. `e_short` is just the hat.
hint: `assign e_long = h & s | h;` and `e_short` is a plain wire.
hint: `assign e_short = h;`
Write the module `hat_rule` with two outputs. `e_long` follows the first sentence word for word, `E = HS + H`. `e_short` is the one-wire version. The check tests that both match the rule on every row.

~~~starter
module hat_rule(input logic h, s, output logic e_long, e_short);
  assign e_long = h & s;
  assign e_short = s;
endmodule
~~~
~~~check
logic h, s, e_long, e_short;
hat_rule dut(.h(h), .s(s), .e_long(e_long), .e_short(e_short));
initial begin
  for (int i = 0; i < 4; i++) begin
    {h, s} = i[1:0]; #1
    `CHECK($sformatf("h=%b s=%b -> e_long", h, s), e_long, h)
    `CHECK($sformatf("h=%b s=%b -> e_short", h, s), e_short, h)
  end
  $finish;
end
~~~
~~~solution
module hat_rule(input logic h, s, output logic e_long, e_short);
  assign e_long = h & s | h;
  assign e_short = h;
endmodule
~~~
```

```quiz
A third rule: "You can enter if you have a hat and shoes on, or shoes and no hat on." That is `E = HS + H'S`. Type its output column for the rows `HS = 00, 01, 10, 11`, as four bits like `0110`.

= 0101
hint: Work out `HS` and `H'S` for each row, then OR them.
hint: `H'S` is 1 only in row `H=0 S=1`. `HS` is 1 only in row `H=1 S=1`.

> `HS` is 1 in row 11, and `H'S` is 1 in row 01. ORed: `0101`. That is the column of `S`, so this time the hat doesn't matter, and `E = S`.
```

## Step 5: Put it together

From Lecture 4 (Sep 22): "You are going to the cafeteria for lunch. You won't eat lunch (E = 0) if it's not clean (C = 0) or if they only serve meatloaf (M = 1)." Write a truth table for E.

Turn it around: you **do** eat when it is clean and it isn't meatloaf. So `E = CM'`.

```quiz
Type E's output column for the rows `CM = 00, 01, 10, 11`, as four bits.

= 0010
hint: You eat only when C is 1 and M is 0.
hint: That is one row out of the four.

> Rows `00` and `01` are not clean, so you don't eat. Row `11` is meatloaf, so you don't eat. Only row `10` (clean, no meatloaf) gives `E = 1`: the column is `0010`.
```

```code
title: From Lecture 4: the cafeteria
lang: sv
hint: You eat when it is clean AND it is NOT meatloaf.
hint: `E = CM'`. The prime becomes `~`.
hint: `assign e = c & ~m;`
Write the module `lunch` for the cafeteria rule: `e` is 1 when you eat lunch.

~~~starter
module lunch(input logic c, m, output logic e);
  assign e = c & m;
endmodule
~~~
~~~check
logic c, m, e;
lunch dut(.c(c), .m(m), .e(e));
initial begin
  c = 0; m = 0; #1 `CHECK("c=0 m=0", e, 1'b0)
  c = 0; m = 1; #1 `CHECK("c=0 m=1", e, 1'b0)
  c = 1; m = 0; #1 `CHECK("c=1 m=0", e, 1'b1)
  c = 1; m = 1; #1 `CHECK("c=1 m=1", e, 1'b0)
  $finish;
end
~~~
~~~solution
module lunch(input logic c, m, output logic e);
  assign e = c & ~m;
endmodule
~~~
```

Now a rule with three inputs. A room fan `f` turns on if it is **h**ot and the **w**indow is not open, or if someone presses the override **b**utton. Write the equation first, then the `assign` with no extra parentheses.

```code
title: The fan
lang: sv
hint: Split at the "or": (hot AND window not open) OR button.
hint: `F = HW' + B`. AND goes before OR, so no parentheses are needed.
hint: `assign f = h & ~w | b;`
Write the module `fan`. Inputs: `h` (it is hot), `w` (the window is open), `b` (the override button is pressed). Output `f` is 1 when the fan runs.

~~~starter
module fan(input logic h, w, b, output logic f);
  assign f = h & w | b;
endmodule
~~~
~~~check
logic h, w, b, f;
fan dut(.h(h), .w(w), .b(b), .f(f));
initial begin
  for (int i = 0; i < 8; i++) begin
    {h, w, b} = i[2:0]; #1
    `CHECK($sformatf("h=%b w=%b b=%b", h, w, b), f, 1'((h & ~w) | b))
  end
  $finish;
end
~~~
~~~solution
module fan(input logic h, w, b, output logic f);
  assign f = h & ~w | b;
endmodule
~~~
```

## Recap

- A circuit is **combinational** when its outputs depend only on its inputs right now: combinational parts, one driver per wire, and no cycles.
- In equations, `AB` is AND, `A + B` is OR, and `A'` is NOT. In SystemVerilog they are `&`, `|` and `~`.
- To write an equation from a sentence, name each condition, then turn "and", "or" and "not" into AND, OR and a prime. Split at the "or".
- SystemVerilog applies `~` first, then `&`, then `^`, then `|`. So `a & b | c` is `(a & b) | c`, but `(A + B)C` needs parentheses.
- Two equations are equal when they agree on every row. `HS + H` and `HS + HS'` are both just `H`.
