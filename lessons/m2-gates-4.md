# Operators on whole buses: bitwise and reduction

By the end of this lesson you can apply `&`, `|`, `^` and `~` to whole buses, use a constant as a mask, squash a bus into one bit with the reduction operators, and write octal and unsized numbers correctly.

You already know buses (`logic [3:0] a`), bit selects (`a[3]`), part selects (`a[7:4]`), literals, concatenation and replication from Module 1 ([Place value](#/m1-num-1), [Hexadecimal](#/m1-num-3), [Bytes, words and big powers of two](#/m1-num-4)). This lesson is about operators that work on a whole bus at once.

## Step 1: One gate per bit

[Reversing the sign](#/m1-sign-3) used `~a` on a whole bus: it flips every bit. The two-input operators work the same way. `a & b` on two 4-bit buses is **four AND gates side by side**: bit 0 with bit 0, bit 1 with bit 1, and so on. The result is a bus too.

```text
a = 1100     a[3] a[2] a[1] a[0]
b = 1010     b[3] b[2] b[1] b[0]
a & b = 1000   (each column ANDed on its own)
a | b = 1110
a ^ b = 0110
```

Lecture 3's `gates` module does this with five gates at once:

```systemverilog
module gates(input logic [3:0] a, b,
             output logic [3:0] y1, y2, y3, y4, y5);
  assign y1 = a & b;        // AND
  assign y2 = a | b;        // OR
  assign y3 = a ^ b;        // XOR
  assign y4 = ~(a & b);     // NAND
  assign y5 = ~(a | b);     // NOR
endmodule
```

The ports `y1` to `y5` are 4 bits wide each, so each line is four gates. That is 20 gates from five lines of code.

```quiz
For `a = 4'b1100` and `b = 4'b1010`, what is `y4 = ~(a & b)` in the `gates` module? Type the four bits.

= 0111
hint: First find `a & b` column by column. That is 1000.
hint: Then flip every bit of 1000.

> `a & b` is `1000`, and `~` flips each bit to `0111`. The other outputs are `y1 = 1000`, `y2 = 1110`, `y3 = 0110` and `y5 = 0001`.
```

```code
title: From Lecture 3 (Sep 17): the gates module
lang: sv
hint: Each output is one bitwise operator. They work on all four bits at once.
hint: `y2` is OR, `y3` is XOR, `y4` is the NAND and `y5` is the NOR of `a` and `b`.
hint: `assign y3 = a ^ b;` `assign y4 = ~(a & b);` `assign y5 = ~(a | b);`
From Lecture 3 (Sep 17): write the module `gates` for 4-bit buses, as shown above. The starter has the first two outputs and the other three are wrong.

~~~starter
module gates(input logic [3:0] a, b,
             output logic [3:0] y1, y2, y3, y4, y5);
  assign y1 = a & b;
  assign y2 = a | b;
  assign y3 = a & b;
  assign y4 = a & b;
  assign y5 = a & b;
endmodule
~~~
~~~check
logic [3:0] a, b, y1, y2, y3, y4, y5;
gates dut(.a(a), .b(b), .y1(y1), .y2(y2), .y3(y3), .y4(y4), .y5(y5));
initial begin
  a = 4'b1100; b = 4'b1010; #1
  `CHECK("y1 (AND)", y1, 4'b1000)
  `CHECK("y2 (OR)", y2, 4'b1110)
  `CHECK("y3 (XOR)", y3, 4'b0110)
  `CHECK("y4 (NAND)", y4, 4'b0111)
  `CHECK("y5 (NOR)", y5, 4'b0001)
  a = 4'b0101; b = 4'b0011; #1
  `CHECK("a=0101 b=0011: y3", y3, 4'b0110)
  `CHECK("a=0101 b=0011: y5", y5, 4'b1000)
  $finish;
end
~~~
~~~solution
module gates(input logic [3:0] a, b,
             output logic [3:0] y1, y2, y3, y4, y5);
  assign y1 = a & b;
  assign y2 = a | b;
  assign y3 = a ^ b;
  assign y4 = ~(a & b);
  assign y5 = ~(a | b);
endmodule
~~~
```

## Step 2: Masks

A **mask** is a constant you combine with a bus to pick out, set or flip chosen bits. It works because of what each gate does with a fixed input:

- `x & 1 = x` and `x & 0 = 0`. So AND with a mask **keeps** the bits where the mask is 1 and **clears** the others.
- `x | 1 = 1` and `x | 0 = x`. So OR **sets** the bits where the mask is 1.
- `x ^ 1 = ~x` and `x ^ 0 = x`. So XOR **flips** the bits where the mask is 1. (`a ^ {4{a[3]}}` in [Course practice: negative numbers](#/m1-sign-practice) was this.)

```text
a          = 0010_0101   (8'h25)
a & 8'h0F  = 0000_0101   keep the low nibble        (8'h05)
a | 8'h80  = 1010_0101   set the top bit            (8'hA5)
a ^ 8'hFF  = 1101_1010   flip every bit             (8'hDA)
```

```code
title: Keep, set and flip
lang: sv
hint: The mask for "keep the low nibble" is `8'h0F`. Use `&`.
hint: Set the top bit with `|` and `8'h80`. Flip all bits with `^` and `8'hFF`.
hint: `assign keep = a & 8'h0F;` `assign set = a | 8'h80;` `assign flip = a ^ 8'hFF;`
Write `masks`: `keep` is the low four bits of `a` with the top four cleared, `set` is `a` with its top bit forced to 1, and `flip` is `a` with every bit inverted. The starter returns `a` for all three.

~~~starter
module masks(input logic [7:0] a, output logic [7:0] keep, set, flip);
  assign keep = a;
  assign set = a;
  assign flip = a;
endmodule
~~~
~~~check
logic [7:0] a, keep, set, flip;
masks dut(.a(a), .keep(keep), .set(set), .flip(flip));
initial begin
  a = 8'h25; #1
  `CHECK("a=25 keep", keep, 8'h05)
  `CHECK("a=25 set", set, 8'hA5)
  `CHECK("a=25 flip", flip, 8'hDA)
  a = 8'hFF; #1
  `CHECK("a=FF keep", keep, 8'h0F)
  `CHECK("a=FF flip", flip, 8'h00)
  a = 8'h00; #1
  `CHECK("a=00 set", set, 8'h80)
  $finish;
end
~~~
~~~solution
module masks(input logic [7:0] a, output logic [7:0] keep, set, flip);
  assign keep = a & 8'h0F;
  assign set = a | 8'h80;
  assign flip = a ^ 8'hFF;
endmodule
~~~
```

Now a use of masking from a job interview. From DDCA Question 4.1: "Write a line of HDL code that gates a 32-bit bus called `data` with another signal called `sel` to produce a 32-bit result. If `sel` is TRUE, `result = data`. Otherwise, `result` should be all 0's." The mask is `sel` copied 32 times: replication, from [Sign extension](#/m1-sign-5). When `sel` is 1 the mask is all ones, so `data` is kept. When `sel` is 0 the mask is all zeros, so the result is 0.

```code
title: From DDCA Question 4.1: gate a bus
lang: sv
hint: Make a 32-bit mask from `sel` with replication.
hint: `{32{sel}}` is 32 copies of `sel`. AND it with `data`.
hint: `assign result = data & {32{sel}};` (`sel ? data : 32'b0` also works.)
Write the line that sets `result` to `data` when `sel` is 1 and to all zeros when `sel` is 0.

~~~starter
module gate_bus(input logic [31:0] data, input logic sel, output logic [31:0] result);
  assign result = data;
endmodule
~~~
~~~check
logic [31:0] data, result; logic sel;
gate_bus dut(.data(data), .sel(sel), .result(result));
initial begin
  data = 32'hDEADBEEF; sel = 1; #1 `CHECK("sel=1 passes data", result, 32'hDEADBEEF)
  data = 32'hDEADBEEF; sel = 0; #1 `CHECK("sel=0 gives zeros", result, 32'h0)
  data = 32'h00000001; sel = 1; #1 `CHECK("sel=1 data=1", result, 32'h1)
  $finish;
end
~~~
~~~solution
module gate_bus(input logic [31:0] data, input logic sel, output logic [31:0] result);
  assign result = data & {32{sel}};
endmodule
~~~
```

```quiz
`a = 8'b1100_1010`. You want to clear the top nibble and leave the low nibble alone. Which line does it?

- [ ] `a | 8'h0F` :: OR with ones sets bits. That would make the low nibble all ones, and the top nibble would stay as it was.
- [x] `a & 8'h0F`
- [ ] `a ^ 8'hF0` :: XOR flips the top nibble. It does not clear it, so `1100` would become `0011`.
- [ ] `a & 8'hF0` :: This keeps the top nibble and clears the low one, the opposite of what you want.

> AND with a 1 keeps a bit and AND with a 0 clears it. The mask `8'h0F` has zeros over the top nibble, so those bits are cleared, and ones over the low nibble, so those are kept.
```

## Step 3: Reduction: a whole bus into one bit

A **reduction operator** puts one operator across every bit of a bus and gives **one bit**. It is written with the operator in front of the bus, with no second operand:

| Written | Meaning | Result is 1 when |
| --- | --- | --- |
| `&a` | AND of every bit | every bit is 1 |
| `\|a` | OR of every bit | at least one bit is 1 |
| `^a` | XOR of every bit | an odd number of bits are 1 |
| `~&a` | NAND of every bit | not every bit is 1 |
| `~\|a` | NOR of every bit | every bit is 0 |

`&a` for an 8-bit `a` replaces `a[7] & a[6] & a[5] & a[4] & a[3] & a[2] & a[1] & a[0]`, which is a lot to type. Compare the two ways of using `&`:

- `a & b`: two operands, so a bitwise AND, and the result is as wide as the buses.
- `&a`: one operand, so a reduction, and the result is **one bit**.

`^a` is the odd-parity chain from [Gates with three or more inputs](#/m1-gate-4) in one symbol. For `a = 4'b1011` there are three 1s, which is odd, so `^a = 1`.

```quiz
`a` and `b` are both 4-bit buses. Which of these expressions give a **1-bit** result? Select all that apply.

- [x] `&a`
- [ ] `a & b` :: Two operands make a bitwise AND, so the result is a 4-bit bus.
- [x] `^a`
- [ ] `a ^ b` :: This is a bitwise XOR of two buses, so the result is 4 bits wide.
- [ ] `~a` :: A single `~` inverts each bit and keeps the width. It is not a reduction.

> A reduction has one operand and gives one bit: `&a`, `|a`, `^a`. A bitwise operator with two operands keeps the width of its buses.
```

```code
title: From DDCA Exercise 4.3: four-input XOR
lang: sv
hint: A four-input XOR is the odd-parity of all four bits.
hint: Use the reduction XOR on the whole bus.
hint: `assign y = ^a;`
From DDCA Exercise 4.3: "Write an HDL module that computes a four-input XOR function." Take the four inputs as one 4-bit bus `a`, and write it with the reduction `^a`. The starter uses only two bits.

~~~starter
module xor_4(input logic [3:0] a, output logic y);
  assign y = a[0] ^ a[1];
endmodule
~~~
~~~check
logic [3:0] a; logic y;
xor_4 dut(.a(a), .y(y));
initial begin
  for (int i = 0; i < 16; i++) begin
    a = i[3:0]; #1
    `CHECK($sformatf("a=%b", a), y, (a[0] ^ a[1] ^ a[2] ^ a[3]))
  end
  $finish;
end
~~~
~~~solution
module xor_4(input logic [3:0] a, output logic y);
  assign y = ^a;
endmodule
~~~
```

```code
title: All ones, any one
lang: sv
hint: `all` needs every bit to be 1, so it is an AND of every bit.
hint: `any` needs at least one bit to be 1, so it is an OR of every bit.
hint: `assign all = &a;` and `assign any = |a;`
Write `detect` with two 1-bit outputs: `all` is 1 only when every bit of the 8-bit `a` is 1, and `any` is 1 when at least one bit of `a` is 1. Use reduction operators.

~~~starter
module detect(input logic [7:0] a, output logic all, any);
  assign all = a[0];
  assign any = a[0];
endmodule
~~~
~~~check
logic [7:0] a; logic all, any;
detect dut(.a(a), .all(all), .any(any));
initial begin
  a = 8'hFF; #1 `CHECK("a=FF all", all, 1'b1)
  a = 8'hFF; #1 `CHECK("a=FF any", any, 1'b1)
  a = 8'hFE; #1 `CHECK("a=FE all", all, 1'b0)
  a = 8'hFE; #1 `CHECK("a=FE any", any, 1'b1)
  a = 8'h00; #1 `CHECK("a=00 any", any, 1'b0)
  a = 8'h10; #1 `CHECK("a=10 all", all, 1'b0)
  $finish;
end
~~~
~~~solution
module detect(input logic [7:0] a, output logic all, any);
  assign all = &a;
  assign any = |a;
endmodule
~~~
```

## Step 4: Two number rules: octal and unsized

Lecture 3's table of number formats has two things Module 1 left out.

**Octal** is base 8, with the letter `o`. Each octal digit stands for three bits, like each hex digit stands for four ([Hexadecimal](#/m1-num-3)). So `6'o42` has digits 4 and 2: `100` and `010`, which are stored as `100010`. (That is 34 in decimal.)

**Unsized numbers** have no width, like the plain `42`. They are treated as **32 bits** wide. That is fine when the signal is 32 bits, but in a narrower or wider context it can surprise you. Give a size whenever the width matters.

```text
Written    | Bits | Base    | Decimal | Stored
3'b101     |  3   | binary  |   5     | 101
6'o42      |  6   | octal   |  34     | 100010
8'hAB      |  8   | hex     | 171     | 10101011
42         | 32   | decimal |  42     | 00000000000000000000000000101010
```

```quiz
What bits are stored for `6'o42`? Type the six bits.

= 100010
hint: Each octal digit is three bits. The digit 4 is 100.
hint: The digit 2 is 010. Put the two groups together.

> Octal 4 is `100` and octal 2 is `010`, so `6'o42` stores `100 010`.
```

```quiz
What bits are stored for `8'hAB`? Type the eight bits.

= 10101011
hint: Each hex digit is four bits. A is ten, which is 1010.
hint: B is eleven, which is 1011.

> Hex A is `1010` and hex B is `1011`, so `8'hAB` stores `1010 1011`.
```

```quiz
How many bits wide is the unsized number `42`?

= 32
hint: Lecture 3's table lists the width of a number with no size in front of it.

> A number with no size is 32 bits wide. `42` is stored as 26 zeros followed by `101010`. When the width matters, write the size: `8'd42`.
```

```code
title: Write the literals
lang: sv
hint: Group the bits in threes for octal, and in fours for hex. Start from the right.
hint: `101 011` is octal digits 5 and 3. `1001 1110` is hex digits 9 and E.
hint: `assign o = 6'o53;` and `assign h = 8'h9E;`
The module `lits` must output `o` = the six bits `101011`, written as an octal literal, and `h` = the eight bits `1001_1110`, written as a hex literal. The starter has zeros.

~~~starter
module lits(output logic [5:0] o, output logic [7:0] h);
  assign o = 6'o0;
  assign h = 8'h0;
endmodule
~~~
~~~check
logic [5:0] o; logic [7:0] h;
lits dut(.o(o), .h(h));
initial begin
  #1
  `CHECK("o has the bits 101011", o, 6'b101011)
  `CHECK("h has the bits 10011110", h, 8'b1001_1110)
  $finish;
end
~~~
~~~solution
module lits(output logic [5:0] o, output logic [7:0] h);
  assign o = 6'o53;
  assign h = 8'h9E;
endmodule
~~~
```

## Step 5: Put it together

**From DDCA Exercise 2.19:** "Give an example of a truth table requiring between 3 billion and 5 billion rows that can be constructed using fewer than 40 (but at least 1) two-input gates." A truth table with N inputs has 2^N rows ([AND, OR and the truth table](#/m1-gate-2)). 2^32 is about 4.3 billion, so you need a function of **32 inputs**. An example is a 32-input AND: it is 1 only on the last row. It takes 31 two-input ANDs, because each two-input AND joins two wires into one, and you must join 32 wires into 1.

In SystemVerilog the whole thing is one reduction:

```code
title: A 32-input AND
lang: sv
hint: The output is 1 only when every bit of the 32-bit bus is 1.
hint: Use the reduction operator that ANDs every bit.
hint: `assign y = &a;`
Write `and32`: `y` is 1 only when all 32 bits of `a` are 1. The starter looks at one bit only.

~~~starter
module and32(input logic [31:0] a, output logic y);
  assign y = a[31];
endmodule
~~~
~~~check
logic [31:0] a; logic y;
and32 dut(.a(a), .y(y));
initial begin
  a = 32'hFFFFFFFF; #1 `CHECK("all ones", y, 1'b1)
  a = 32'h7FFFFFFF; #1 `CHECK("top bit 0", y, 1'b0)
  a = 32'hFFFFFFFE; #1 `CHECK("bottom bit 0", y, 1'b0)
  a = 32'h00000000; #1 `CHECK("all zeros", y, 1'b0)
  $finish;
end
~~~
~~~solution
module and32(input logic [31:0] a, output logic y);
  assign y = &a;
endmodule
~~~
```

```quiz
`assign y = &a;` with a 32-bit `a` stands for a tree of two-input AND gates. How many two-input gates does it take? Type the number.

= 31
hint: Each two-input AND turns two wires into one wire.
hint: You start with 32 wires and end with 1, so you must remove 31 wires.

> Each two-input AND reduces the number of wires by one. Going from 32 wires to 1 takes 31 gates, which is fewer than 40, so it fits Exercise 2.19. The truth table has 2^32 rows, about 4.3 billion, and you do not need to write it down.
```

**From DDCA Question 4.3:** "What does the following SystemVerilog statement do?"

```systemverilog
assign result = |(data[15:0] & 16'hC820);
```

```quiz
From DDCA Question 4.3: what does `assign result = |(data[15:0] & 16'hC820);` do?

- [ ] It sets bits 15, 14, 11 and 5 of `data` to 1 and gives the 16-bit result. :: The `&` with a mask keeps bits, it does not set them. And the `|` in front makes the result one bit.
- [ ] It is 1 only when bits 15, 14, 11 and 5 are all 1. :: That would need an AND of the masked bits. The reduction here is an OR, so one bit is enough.
- [x] It is 1 when any of bits 15, 14, 11 or 5 of `data` is 1, otherwise 0.
- [ ] It counts how many of the masked bits are 1 and stores the count. :: A reduction gives a single bit, not a count.

> The mask `16'hC820` is `1100_1000_0010_0000`, which has 1s at bits 15, 14, 11 and 5. The AND keeps only those four bits of `data[15:0]` and clears the rest. The reduction OR then gives 1 if at least one kept bit is 1. The official answer says the same: a bitwise AND of the 16 low bits with 0xC820, then an OR to a 1-bit result.
```

Last, use all three ideas in one module. A **parity bit** is an extra bit added to a byte so that the total number of 1s is even. It is used to catch a single flipped bit. The parity bit is `^d`, because that is 1 exactly when `d` has an odd number of 1s, and adding it makes the count even. You append it with concatenation: `{^d, d}`.

```code
title: Flag and parity
lang: sv
hint: `top_any` is the reduction OR of the top four bits, `d[7:4]`.
hint: The 9-bit `word` is the parity bit `^d` in front of the byte `d`, joined with `{ , }`.
hint: `assign top_any = |d[7:4];` and `assign word = {^d, d};`
Write `frame`: `top_any` is 1 when any of the top four bits `d[7:4]` is 1. `word` is the 9-bit value made of the parity bit `^d` followed by the eight bits of `d`. The starter puts a 0 in front.

~~~starter
module frame(input logic [7:0] d, output logic top_any, output logic [8:0] word);
  assign top_any = d[7];
  assign word = {1'b0, d};
endmodule
~~~
~~~check
logic [7:0] d; logic top_any; logic [8:0] word;
frame dut(.d(d), .top_any(top_any), .word(word));
initial begin
  d = 8'b0000_0111; #1
  `CHECK("d=00000111 top_any", top_any, 1'b0)
  `CHECK("d=00000111 word (3 ones, parity 1)", word, 9'b1_0000_0111)
  d = 8'b0100_0011; #1
  `CHECK("d=01000011 top_any", top_any, 1'b1)
  `CHECK("d=01000011 word (3 ones, parity 1)", word, 9'b1_0100_0011)
  d = 8'b0011_0000; #1
  `CHECK("d=00110000 top_any", top_any, 1'b1)
  `CHECK("d=00110000 word (2 ones, parity 0)", word, 9'b0_0011_0000)
  $finish;
end
~~~
~~~solution
module frame(input logic [7:0] d, output logic top_any, output logic [8:0] word);
  assign top_any = |d[7:4];
  assign word = {^d, d};
endmodule
~~~
```

## Recap

- `a & b`, `a | b`, `a ^ b` and `~a` on buses are one gate per bit, so the result is as wide as the buses.
- A mask picks bits: AND keeps (or clears), OR sets, XOR flips. `data & {32{sel}}` gates a whole bus with one bit.
- `&a`, `|a`, `^a`, `~&a`, `~|a` squash a bus into **one bit**. `a & b` and `&a` are different things.
- `6'o42` is octal: each digit is three bits. A number with no size, like `42`, is 32 bits wide, so give sizes when the width matters.
