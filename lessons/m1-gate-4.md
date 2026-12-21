# Gates with three or more inputs

By the end of this lesson you can write gates with three or more inputs, and build a gate that is described in words.

## Step 1: More inputs, more rows

Gates are not limited to two inputs. [AND, OR and the truth table](#/m1-gate-2) showed that a table has 2^N rows for N inputs, so three inputs give 8 rows, still in binary order:

| A | B | C | AND3 | NOR3 |
|---|---|---|---|---|
| 0 | 0 | 0 | 0 | 1 |
| 0 | 0 | 1 | 0 | 0 |
| 0 | 1 | 0 | 0 | 0 |
| 0 | 1 | 1 | 0 | 0 |
| 1 | 0 | 0 | 0 | 0 |
| 1 | 0 | 1 | 0 | 0 |
| 1 | 1 | 0 | 0 | 0 |
| 1 | 1 | 1 | 1 | 0 |

The idea does not change:

- A 3-input **AND** is 1 only when **all three** inputs are 1. That is one row, the last.
- A 3-input **NOR** is 1 only when **all three** inputs are 0. That is one row, the first.

In SystemVerilog, chain the operator: `a & b & c`. For NOR, put the OR in parentheses and flip it:

```systemverilog
module nor3_demo(input logic a, b, c, output logic y);
  assign y = ~(a | b | c);
endmodule
```

The key line is `assign y = ~(a | b | c);`: if any input is 1, the OR inside is 1, and the NOT makes the output 0.

```code
title: A 3-input AND gate
lang: sv
hint: The output is 1 only when all three inputs are 1.
hint: Chain `&` between the three inputs.
hint: `assign y = a & b & c;`
Write the module `and3`. The starter only looks at two inputs, so some rows fail.

~~~starter
module and3(input logic a, b, c, output logic y);
  assign y = a & b;
endmodule
~~~
~~~check
logic a, b, c, y;
and3 dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  a = 0; b = 0; c = 0; #1 `CHECK("a=0 b=0 c=0", y, 1'b0)
  a = 0; b = 1; c = 1; #1 `CHECK("a=0 b=1 c=1", y, 1'b0)
  a = 1; b = 0; c = 1; #1 `CHECK("a=1 b=0 c=1", y, 1'b0)
  a = 1; b = 1; c = 0; #1 `CHECK("a=1 b=1 c=0", y, 1'b0)
  a = 1; b = 1; c = 1; #1 `CHECK("a=1 b=1 c=1", y, 1'b1)
  $finish;
end
~~~
~~~solution
module and3(input logic a, b, c, output logic y);
  assign y = a & b & c;
endmodule
~~~
```

```code
title: A 3-input NOR gate
lang: sv
hint: NOR is 1 only when every input is 0.
hint: OR the three inputs together, in parentheses, then flip.
hint: `assign y = ~(a | b | c);`
Write the module `nor3`. The starter is a 3-input OR, so it is wrong in every row.

~~~starter
module nor3(input logic a, b, c, output logic y);
  assign y = a | b | c;
endmodule
~~~
~~~check
logic a, b, c, y;
nor3 dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  a = 0; b = 0; c = 0; #1 `CHECK("a=0 b=0 c=0", y, 1'b1)
  a = 0; b = 0; c = 1; #1 `CHECK("a=0 b=0 c=1", y, 1'b0)
  a = 0; b = 1; c = 0; #1 `CHECK("a=0 b=1 c=0", y, 1'b0)
  a = 1; b = 0; c = 0; #1 `CHECK("a=1 b=0 c=0", y, 1'b0)
  a = 1; b = 1; c = 1; #1 `CHECK("a=1 b=1 c=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module nor3(input logic a, b, c, output logic y);
  assign y = ~(a | b | c);
endmodule
~~~
```

```quiz
A 3-input OR gate has 8 rows in its truth table. In how many of them is the output 1?

= 7
hint: OR is 0 only when every input is 0.
hint: Only one row has all inputs at 0. The rest are 1.

> OR is 0 in exactly one row (`0 0 0`), so the other 7 rows give 1. That mirrors AND, which is 1 in exactly one row and 0 in the other 7.
```

## Step 2: Many-input XOR is odd parity

A 2-input XOR is 1 when the inputs **differ**. That reading does not stretch to three inputs. What does "differ" mean for `1 1 1`? A better rule works for any number of inputs: **XOR is 1 when the number of 1s is odd.** This is called **odd parity**.

Check it on two inputs: `0 1` has one 1 (odd), so XOR is 1. `1 1` has two (even), so XOR is 0. Now three inputs:

| A | B | C | ones | XOR3 |
|---|---|---|---|---|
| 0 | 0 | 0 | 0 | 0 |
| 0 | 0 | 1 | 1 | 1 |
| 0 | 1 | 0 | 1 | 1 |
| 0 | 1 | 1 | 2 | 0 |
| 1 | 0 | 0 | 1 | 1 |
| 1 | 0 | 1 | 2 | 0 |
| 1 | 1 | 0 | 2 | 0 |
| 1 | 1 | 1 | 3 | 1 |

Notice the last row: `1 1 1` gives 1, because three is odd. In SystemVerilog, chain `^`:

```systemverilog
module xor3_demo(input logic a, b, c, output logic y);
  assign y = a ^ b ^ c;
endmodule
```

The key line is `assign y = a ^ b ^ c;`. As the lecture puts it, the gate counts the number of ones and tells you whether it is odd.

```code
title: A 3-input XOR gate
lang: sv
hint: XOR is 1 when an odd number of inputs are 1.
hint: Chain `^` between the three inputs.
hint: `assign y = a ^ b ^ c;`
Write the module `xor3`. The starter is a 3-input OR. It gets `1 1 1` wrong, and some more rows.

~~~starter
module xor3(input logic a, b, c, output logic y);
  assign y = a | b | c;
endmodule
~~~
~~~check
logic a, b, c, y;
xor3 dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  a = 0; b = 0; c = 0; #1 `CHECK("a=0 b=0 c=0", y, 1'b0)
  a = 0; b = 0; c = 1; #1 `CHECK("a=0 b=0 c=1", y, 1'b1)
  a = 0; b = 1; c = 1; #1 `CHECK("a=0 b=1 c=1", y, 1'b0)
  a = 1; b = 0; c = 0; #1 `CHECK("a=1 b=0 c=0", y, 1'b1)
  a = 1; b = 0; c = 1; #1 `CHECK("a=1 b=0 c=1", y, 1'b0)
  a = 1; b = 1; c = 0; #1 `CHECK("a=1 b=1 c=0", y, 1'b0)
  a = 1; b = 1; c = 1; #1 `CHECK("a=1 b=1 c=1", y, 1'b1)
  $finish;
end
~~~
~~~solution
module xor3(input logic a, b, c, output logic y);
  assign y = a ^ b ^ c;
endmodule
~~~
```

```quiz
A 4-input XOR gate gets the inputs `1 0 1 1`. What does it output?

= 1
hint: Count the 1s in the input.
hint: There are three 1s. Is three odd or even?

> There are three 1s, and three is odd, so the XOR is 1. You can also check it two inputs at a time: `1 ^ 0 = 1`, then `1 ^ 1 = 0`, then `0 ^ 1 = 1`.
```

```quiz
Someone says a 3-input XOR is "1 when exactly one input is 1". Which row proves they are wrong?

- [ ] `0 0 0`, because zero ones is a special case. :: Zero ones is an even count, so XOR3 is 0. Their rule also gives 0, so they agree here.
- [ ] `0 1 1`, because two inputs are 1 at once. :: Two ones is an even count, so XOR3 is 0. Their rule also gives 0, so they agree here.
- [x] `1 1 1`, because three ones is an odd count.
- [ ] `0 0 1`, because only the last input is 1. :: One 1 is an odd count, so XOR3 is 1. Their rule also gives 1, so they agree here.

> "Exactly one" and "an odd number" agree for 0, 1 and 2 ones, but not at 3 ones. `1 1 1` has three ones (odd), so XOR3 is 1 even though it is not exactly one.
```

## Step 3: A gate described in words

Some gates are defined by a sentence instead of a table. You turn the sentence into a truth table, then into an `assign`.

From DDCA Exercise 1.73: "A majority gate produces a TRUE output if and only if more than half of its inputs are TRUE." (TRUE means 1.) The exercise asks you to complete its truth table; here you build it as hardware. With three inputs, more than half means **at least two** of the three are 1. The rows are `0 1 1`, `1 0 1`, `1 1 0` and `1 1 1`. In words: `A` and `B` are both 1, **or** `A` and `C` are, **or** `B` and `C` are. In SystemVerilog, put each AND pair in parentheses and join them with `|`:

```systemverilog
assign y = (a & b) | (a & c) | (b & c);
```

The key line pairs up every two inputs. Try `a=0 b=1 c=1`: only `(b & c)` is 1, so the OR is 1.

```code
title: From DDCA Exercise 1.73: majority gate
lang: sv
hint: At least two of the three inputs must be 1.
hint: List each pair: A and B, A and C, B and C. The output is 1 if any pair is both 1.
hint: `assign y = (a & b) | (a & c) | (b & c);`
From DDCA Exercise 1.73: write the three-input majority gate `maj3`. Its output `y` is 1 if and only if more than half of the inputs are 1. The starter handles only one pair.

~~~starter
module maj3(input logic a, b, c, output logic y);
  assign y = a & b;
endmodule
~~~
~~~check
logic a, b, c, y;
maj3 dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  a = 0; b = 0; c = 0; #1 `CHECK("a=0 b=0 c=0", y, 1'b0)
  a = 0; b = 0; c = 1; #1 `CHECK("a=0 b=0 c=1", y, 1'b0)
  a = 0; b = 1; c = 0; #1 `CHECK("a=0 b=1 c=0", y, 1'b0)
  a = 0; b = 1; c = 1; #1 `CHECK("a=0 b=1 c=1", y, 1'b1)
  a = 1; b = 0; c = 0; #1 `CHECK("a=1 b=0 c=0", y, 1'b0)
  a = 1; b = 0; c = 1; #1 `CHECK("a=1 b=0 c=1", y, 1'b1)
  a = 1; b = 1; c = 0; #1 `CHECK("a=1 b=1 c=0", y, 1'b1)
  a = 1; b = 1; c = 1; #1 `CHECK("a=1 b=1 c=1", y, 1'b1)
  $finish;
end
~~~
~~~solution
module maj3(input logic a, b, c, output logic y);
  assign y = (a & b) | (a & c) | (b & c);
endmodule
~~~
```

Another gate from words (this one is a new question, not an official one): an **AND-OR** gate is 1 if both `A` and `B` are 1, **or** if `C` is 1. Read it left to right: the AND of `A` and `B` comes first, then the OR with `C`.

```code
title: An AND-OR gate
lang: sv
hint: There are two cases that make the output 1: `a` and `b` together, or `c` alone.
hint: AND the first two in parentheses, then OR with `c`.
hint: `assign y = (a & b) | c;`
Write the module `ao3`. The output `y` is 1 if both `a` and `b` are 1, or if `c` is 1.

~~~starter
module ao3(input logic a, b, c, output logic y);
  assign y = a & b;
endmodule
~~~
~~~check
logic a, b, c, y;
ao3 dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  a = 0; b = 0; c = 0; #1 `CHECK("a=0 b=0 c=0", y, 1'b0)
  a = 0; b = 0; c = 1; #1 `CHECK("a=0 b=0 c=1", y, 1'b1)
  a = 0; b = 1; c = 0; #1 `CHECK("a=0 b=1 c=0", y, 1'b0)
  a = 1; b = 0; c = 0; #1 `CHECK("a=1 b=0 c=0", y, 1'b0)
  a = 1; b = 1; c = 0; #1 `CHECK("a=1 b=1 c=0", y, 1'b1)
  a = 1; b = 0; c = 1; #1 `CHECK("a=1 b=0 c=1", y, 1'b1)
  a = 1; b = 1; c = 1; #1 `CHECK("a=1 b=1 c=1", y, 1'b1)
  $finish;
end
~~~
~~~solution
module ao3(input logic a, b, c, output logic y);
  assign y = (a & b) | c;
endmodule
~~~
```

```quiz
A majority gate has three inputs, `a=1`, `b=0`, `c=1`. A student says the output is 0 "because `b` is 0". What is wrong with that?

- [ ] Nothing. A single 0 input always forces a majority gate to 0. :: That is how AND works. A majority gate only needs more than half of its inputs to be 1.
- [x] Two of the three inputs are 1, so the output is 1.
- [ ] The output is 1 because the inputs `a` and `c` are equal. :: Equality is not the rule. `0 0 1` has `a` equal to `b`, but a majority gate gives 0 there. Count the 1s instead.
- [ ] The output is 1 because `a`, the first input, is 1. :: No input decides alone. `a=1 b=0 c=0` has the same first input and gives 0, since only one input is 1.

> Count the ones: `a` and `c` are 1, so 2 of 3 inputs are 1. That is more than half, so the majority output is 1. One 0 does not decide it.
```

## Step 4: Put it together

Last, three gates of different sizes in one module. From DDCA Exercise 1.71: "Draw the symbol, Boolean equation, and truth table for (a) a three-input OR gate (b) a three-input exclusive OR (XOR) gate (c) a four-input XNOR gate". You know how each of these behaves from this lesson, so here you write them as hardware instead of drawing them.

The four-input XNOR is the NOT of the four-input XOR. XOR is 1 when the count of ones is odd, so XNOR is 1 when the count is **even** (including zero).

```code
title: From DDCA Exercise 1.71
lang: sv
hint: Three outputs, three `assign` lines.
hint: `y_or3` chains `|`. `y_xor3` chains `^`. `y_xnor4` is `~` in front of a chain of four `^`.
hint: `assign y_xnor4 = ~(a ^ b ^ c ^ d);`
From DDCA Exercise 1.71: write the module `gates_171`. Output `y_or3` is a three-input OR of `a`, `b`, `c`. Output `y_xor3` is a three-input XOR of `a`, `b`, `c`. Output `y_xnor4` is a four-input XNOR of `a`, `b`, `c`, `d`.

~~~starter
module gates_171(input logic a, b, c, d,
                 output logic y_or3, y_xor3, y_xnor4);
  assign y_or3 = a | b | c;
endmodule
~~~
~~~check
logic a, b, c, d, y_or3, y_xor3, y_xnor4;
gates_171 dut(.a(a), .b(b), .c(c), .d(d), .y_or3(y_or3), .y_xor3(y_xor3), .y_xnor4(y_xnor4));
integer i;
initial begin
  for (i = 0; i < 16; i = i + 1) begin
    {a, b, c, d} = i[3:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b d=%b -> y_or3", a, b, c, d), y_or3, 1'(a | b | c))
    `CHECK($sformatf("a=%b b=%b c=%b d=%b -> y_xor3", a, b, c, d), y_xor3, 1'((a + b + c) % 2))
    `CHECK($sformatf("a=%b b=%b c=%b d=%b -> y_xnor4", a, b, c, d), y_xnor4, 1'(((a + b + c + d) % 2) == 0))
  end
  $finish;
end
~~~
~~~solution
module gates_171(input logic a, b, c, d,
                 output logic y_or3, y_xor3, y_xnor4);
  assign y_or3 = a | b | c;
  assign y_xor3 = a ^ b ^ c;
  assign y_xnor4 = ~(a ^ b ^ c ^ d);
endmodule
~~~
```

```quiz
The four-input XNOR from the exercise gets `0 1 1 1`. What does it output?

= 0
hint: First find the XOR: count the ones and ask if the count is odd.
hint: Three ones is odd, so the XOR is 1. XNOR is the opposite.

> Three ones is an odd count, so the 4-input XOR is 1. XNOR flips that, so the output is 0. XNOR is 1 only when the count of ones is even.
```

## Recap

- A gate with N inputs has 2^N truth-table rows. Chain the operator: `a & b & c`, `a | b | c`, and flip a chain with `~( ... )`.
- AND is 1 only when every input is 1. OR is 0 only when every input is 0.
- Many-input XOR is **odd parity**: 1 when the number of 1s is odd. XNOR is 1 when it is even.
- A gate described in words becomes a truth table, then an `assign`. Majority is `(a & b) | (a & c) | (b & c)`. AND-OR is `(a & b) | c`.
