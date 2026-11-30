# Course practice: gates

Questions from the course's own material, plus a few new ones, on everything in this unit: gate truth tables, writing gates as `assign`, and building gates from other gates. Take your time and use the hints.

## From the textbook

```code
title: From DDCA Exercise 1.75: OR-AND-INVERT
lang: sv
hint: Start from the words: Y is FALSE (0) if C is TRUE and (A or B) is TRUE.
hint: The inside is `(a | b) & c`. Y is the opposite of that.
hint: `assign y = ~((a | b) & c);`
From DDCA Exercise 1.75: "A three-input OR-AND-INVERT (OAI) gate produces a FALSE output if C is TRUE and A or B is TRUE. Otherwise, it produces a TRUE output." Write the module `oai`.

~~~starter
module oai(input logic a, b, c, output logic y);
  assign y = (a | b) & c;
endmodule
~~~
~~~check
logic a, b, c, y;
oai dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  a = 0; b = 0; c = 0; #1 `CHECK("a=0 b=0 c=0", y, 1'b1)
  a = 0; b = 0; c = 1; #1 `CHECK("a=0 b=0 c=1", y, 1'b1)
  a = 0; b = 1; c = 0; #1 `CHECK("a=0 b=1 c=0", y, 1'b1)
  a = 0; b = 1; c = 1; #1 `CHECK("a=0 b=1 c=1", y, 1'b0)
  a = 1; b = 0; c = 0; #1 `CHECK("a=1 b=0 c=0", y, 1'b1)
  a = 1; b = 0; c = 1; #1 `CHECK("a=1 b=0 c=1", y, 1'b0)
  a = 1; b = 1; c = 0; #1 `CHECK("a=1 b=1 c=0", y, 1'b1)
  a = 1; b = 1; c = 1; #1 `CHECK("a=1 b=1 c=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module oai(input logic a, b, c, output logic y);
  assign y = ~((a | b) & c);
endmodule
~~~
```

```quiz
From DDCA Exercise 1.77: "How many different truth tables exist for Boolean functions of N variables?"

Type your answer as a formula in N, such as `2^(N+1)`.

= 2^(2^N)
= 2^2^N
hint: Start with N = 1. A one-input truth table has 2 rows. Each row's output can be 0 or 1, independently. How many different output columns is that?
hint: With N = 2 there are 4 rows, and each can be 0 or 1: 2 × 2 × 2 × 2 = 16 tables. That is 2 to the power 4, and 4 is 2^2.
hint: With N inputs there are 2^N rows. Each row's output has 2 choices.

> A table with N inputs has 2^N rows, and each row's output can be chosen as 0 or 1 on its own. That gives 2 choices multiplied together 2^N times, which is 2^(2^N). For N = 1 that is 4 tables (0, 1, wire, NOT). For N = 2 it is 16 tables. This is why there are 16 two-input gates in the lecture's count, and six of them have names.
```

## From the lecture

```code
title: From Lecture 2 (Sep 15), slide 56: the gates module
lang: sv
hint: Slide 56 builds each output with a gate primitive. Each one becomes one `assign`.
hint: `not` is `~`. `and` is `&`. `or` takes three inputs here. `nand` takes `b` and `c`. `xor` takes `a` and `c`.
hint: `assign y3 = a | b | c;` and `assign y4 = ~(b & c);` and `assign y5 = a ^ c;`
The lecture's `gates` module wires five outputs from three inputs with primitives: `not g1(y1, a);` `and g2(y2, a, b);` `or g3(y3, a, b, c);` `nand g4(y4, b, c);` `xor g5(y5, a, c);`. Write the same module with `assign` lines.

~~~starter
module gates(input logic a, b, c, output logic y1, y2, y3, y4, y5);
  assign y1 = ~a;
endmodule
~~~
~~~check
logic a, b, c, y1, y2, y3, y4, y5;
gates dut(.a(a), .b(b), .c(c), .y1(y1), .y2(y2), .y3(y3), .y4(y4), .y5(y5));
integer i;
initial begin
  for (i = 0; i < 8; i = i + 1) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b -> y1", a, b, c), y1, 1'(~a))
    `CHECK($sformatf("a=%b b=%b c=%b -> y2", a, b, c), y2, 1'(a & b))
    `CHECK($sformatf("a=%b b=%b c=%b -> y3", a, b, c), y3, 1'(a | b | c))
    `CHECK($sformatf("a=%b b=%b c=%b -> y4", a, b, c), y4, 1'(~(b & c)))
    `CHECK($sformatf("a=%b b=%b c=%b -> y5", a, b, c), y5, 1'(a ^ c))
  end
  $finish;
end
~~~
~~~solution
module gates(input logic a, b, c, output logic y1, y2, y3, y4, y5);
  assign y1 = ~a;
  assign y2 = a & b;
  assign y3 = a | b | c;
  assign y4 = ~(b & c);
  assign y5 = a ^ c;
endmodule
~~~
```

## From Lab 1

```quiz
From Lab 1, Step 3. The circuit is a NOT gate on each switch, followed by a NAND gate that drives the LED. An open switch gives the gate a 0 and a closed switch gives a 1. Write the LED output (1 = on, 0 = off) for the four settings in this order: SW3 open / SW4 open, SW3 open / SW4 closed, SW3 closed / SW4 open, SW3 closed / SW4 closed. Type the four bits with no spaces.

= 0111
hint: Work out each row: NOT each switch, then NAND the two results.
hint: Open and open: both NOTs give 1, and NAND of 1 and 1 is 0.
hint: The NAND is 0 only when both NOT outputs are 1, which happens only when both switches are open. In the other three rows it is 1.

> Open/open: `1 1` into the NAND gives 0 (off). Open/closed: the NOTs give `1 0`, so the NAND gives 1 (on). Closed/open: `0 1` gives 1 (on). Closed/closed: `0 0` gives 1 (on). The column is `0111`, so the circuit is an OR gate.
```

## New questions

```quiz
A gate's output column, for the rows `00`, `01`, `10`, `11`, reads `1000`. Which gate is it?

- [ ] NAND :: NAND is `1110`: 1 in every row except `11`.
- [x] NOR
- [ ] XNOR :: XNOR is `1001`. It also gives 1 for `11`, where the bits are equal.
- [ ] AND :: AND is `0001`, the same pattern backwards. AND's only 1 is in the last row.

> The only 1 is in row `00`: the output is 1 only when both inputs are 0. That is NOR, OR with a NOT on the end.
```

```code
title: Exactly one input is 1
lang: sv
hint: List the three cases that make the output 1, and OR them together.
hint: Case one: `a` is 1 and `b`, `c` are 0, which is `a & ~b & ~c`. Write the other two the same way.
hint: `assign y = (a & ~b & ~c) | (~a & b & ~c) | (~a & ~b & c);`
Write the module `one_hot3`. The output `y` is 1 when **exactly one** of `a`, `b`, `c` is 1, and 0 otherwise. (This is not the same as a 3-input XOR, which also gives 1 for `1 1 1`.)

~~~starter
module one_hot3(input logic a, b, c, output logic y);
  assign y = a ^ b ^ c;
endmodule
~~~
~~~check
logic a, b, c, y;
one_hot3 dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  a = 0; b = 0; c = 0; #1 `CHECK("a=0 b=0 c=0", y, 1'b0)
  a = 0; b = 0; c = 1; #1 `CHECK("a=0 b=0 c=1", y, 1'b1)
  a = 0; b = 1; c = 0; #1 `CHECK("a=0 b=1 c=0", y, 1'b1)
  a = 0; b = 1; c = 1; #1 `CHECK("a=0 b=1 c=1", y, 1'b0)
  a = 1; b = 0; c = 0; #1 `CHECK("a=1 b=0 c=0", y, 1'b1)
  a = 1; b = 0; c = 1; #1 `CHECK("a=1 b=0 c=1", y, 1'b0)
  a = 1; b = 1; c = 0; #1 `CHECK("a=1 b=1 c=0", y, 1'b0)
  a = 1; b = 1; c = 1; #1 `CHECK("a=1 b=1 c=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module one_hot3(input logic a, b, c, output logic y);
  assign y = (a & ~b & ~c) | (~a & b & ~c) | (~a & ~b & c);
endmodule
~~~
```

```code
title: All three bits the same
lang: sv
hint: There are two cases: all three are 1, or all three are 0.
hint: All 1 is `a & b & c`. All 0 is `~(a | b | c)`.
hint: `assign y = (a & b & c) | ~(a | b | c);`
Write the module `all_same`. The output `y` is 1 when `a`, `b` and `c` are all equal (all 0 or all 1), and 0 otherwise.

~~~starter
module all_same(input logic a, b, c, output logic y);
  assign y = a & b & c;
endmodule
~~~
~~~check
logic a, b, c, y;
all_same dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  a = 0; b = 0; c = 0; #1 `CHECK("a=0 b=0 c=0", y, 1'b1)
  a = 0; b = 0; c = 1; #1 `CHECK("a=0 b=0 c=1", y, 1'b0)
  a = 0; b = 1; c = 0; #1 `CHECK("a=0 b=1 c=0", y, 1'b0)
  a = 0; b = 1; c = 1; #1 `CHECK("a=0 b=1 c=1", y, 1'b0)
  a = 1; b = 0; c = 0; #1 `CHECK("a=1 b=0 c=0", y, 1'b0)
  a = 1; b = 0; c = 1; #1 `CHECK("a=1 b=0 c=1", y, 1'b0)
  a = 1; b = 1; c = 0; #1 `CHECK("a=1 b=1 c=0", y, 1'b0)
  a = 1; b = 1; c = 1; #1 `CHECK("a=1 b=1 c=1", y, 1'b1)
  $finish;
end
~~~
~~~solution
module all_same(input logic a, b, c, output logic y);
  assign y = (a & b & c) | ~(a | b | c);
endmodule
~~~
```

```quiz
NAND is universal, so NAND gates alone can build any circuit. XOR gates alone cannot build an AND gate. Why not?

- [ ] XOR gives 1 for `1 1`, but AND gives 0 there. :: It is the other way round. AND gives 1 for `1 1`, and XOR gives 0. But a difference in one row does not prove nothing could fix it by adding more gates.
- [ ] XOR has no bubble, and only gates with a bubble are universal. :: A bubble just means NOT. NOR also has one, but the reason here is about how XOR behaves, not about bubbles.
- [x] Flipping one input of an XOR circuit always flips its output, but flipping `a` in an AND sometimes changes nothing.
- [ ] XOR gates can only be used with two inputs. :: XOR chains to any number of inputs, as in the parity lesson. The limit is in what they can compute.

> Take any circuit built only from XOR gates, where the output depends on input `a`. Flipping `a` flips the output every time, because each XOR passes a flip along. In AND, flipping `a` changes the output only when `b = 1`. (When `b = 0`, the output stays 0.) No XOR circuit behaves that way. A NAND does not have this problem, which is why it can build NOT, AND and OR.
```

## Recap

- Gates are fully described by their truth tables: AND `0001`, OR `0111`, NAND `1110`, NOR `1000`, XOR `0110`, XNOR `1001`.
- A gate described in words becomes a truth table, then an `assign` with parentheses.
- With N inputs there are 2^N rows and 2^(2^N) possible truth tables.
- NAND alone can build NOT, AND, OR and NOR.
