# Logic arrays: PLAs and FPGAs

```video
fP-oQ7vz_4c | DDCA Ch5 - Part 17: Logic Arrays · Sarah Harris · 18 min
```

By the end of this lesson you can read a PLA, explain that an FPGA is made of logic elements (a 4-input lookup table, a flip-flop and a mux), configure one in code, and count how many logic elements a simple function needs.

## Step 1: A PLA: an AND plane, then an OR plane

Any function can be written as a sum of products ([Sum of products: cover the ones](#/m2-bool-2)): some AND terms ORed together. A **PLA** (programmable logic array) is a chip that is built exactly like that. It has two grids of wires:

- The **AND plane** takes the inputs and their inverses, and makes **product terms** (AND gates) from the ones you connect.
- The **OR plane** ORs together the product terms you choose, one OR gate per output.

A PLA has combinational logic only. In its drawing, a **dot is a connection**: an input wire goes into that AND gate, or a product term goes into that output's OR gate. (This is not the ROM's dot, which meant "no transistor". There the dot was a stored 1.)

Here is the PLA of Lecture 11 (slides 59 and 60). Each row is one AND gate. The two outputs are `X = A'B'C + ABC'` and `Y = AB'`:

```text
             A  A' B  B' C  C'      X  Y
A'B'C           ●     ●  ●          ●
ABC'         ●     ●        ●       ●
AB'          ●        ●                ●
```

Row `A'B'C` has dots under `A'`, `B'` and `C`, so it is `A'·B'·C`. The `X` column has dots on the first two rows, so `X` is their OR. The row `AB'` is used only by `Y`.

```code
title: A PLA written as AND gates and OR gates
lang: sv
hint: Press Check. The starter drives both outputs with 0.
hint: Each row is an AND of the inputs with a dot. Then `x` ORs the rows with a dot in its column: t0 and t1.
hint: `assign t0 = a & ~b;` `assign t1 = ~a & c;` `assign t2 = a & b & ~c;` `assign x = t0 | t1;` `assign y = t1 | t2;`
Write `pla3` from the drawing below: three product terms `t0`, `t1`, `t2` (the AND plane), then `x` and `y` as ORs of terms (the OR plane).

~~~text
             A  A' B  B' C  C'      X  Y
t0 = AB'     ●        ●             ●
t1 = A'C        ●        ●          ●  ●
t2 = ABC'    ●     ●        ●          ●
~~~

~~~starter
module pla3(input logic a, b, c, output logic x, y);
  logic t0, t1, t2;
  assign x = 1'b0;
  assign y = 1'b0;
endmodule
~~~
~~~check
logic a, b, c, x, y;
pla3 dut(.a(a), .b(b), .c(c), .x(x), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b: x", a, b, c), x, (a & ~b) | (~a & c))
    `CHECK($sformatf("a=%b b=%b c=%b: y", a, b, c), y, (~a & c) | (a & b & ~c))
  end
  $finish;
end
~~~
~~~solution
module pla3(input logic a, b, c, output logic x, y);
  logic t0, t1, t2;
  assign t0 = a & ~b;
  assign t1 = ~a & c;
  assign t2 = a & b & ~c;
  assign x = t0 | t1;
  assign y = t1 | t2;
endmodule
~~~
```

```quiz
A PLA has two product rows: `AB` and `A'B'`. A single output `Y` has a dot on both rows. Which function is `Y`?

~~~text
        A  A' B  B'     Y
AB      ●     ●         ●
A'B'       ●     ●      ●
~~~

- [ ] XOR, which is 1 when `A` and `B` differ. :: XOR needs the rows `AB'` and `A'B`. Here the rows need both inputs equal.
- [ ] AND, which is 1 only when both `A` and `B` are 1. :: AND is only the first row. The second row `A'B'` also drives `Y`.
- [ ] OR, which is 1 when either input is 1. :: OR is `A + B`. Here `A = 1, B = 0` matches neither row, so `Y` is 0.
- [x] XNOR, which is 1 when `A` and `B` are equal.

> `Y = AB + A'B'`. Row one is 1 for `A = B = 1`, row two for `A = B = 0`. The output ORs them, so `Y` is 1 exactly when the inputs are equal: XNOR.
```

## Step 2: The lookup table inside a logic element

A PLA's wiring is fixed once it is made. An **FPGA** (field-programmable gate array) can be wired up again and again. It is an array of **logic elements** (LEs), joined by programmable wires and ringed by input/output cells. Everything a design does is built from LEs.

At the heart of an LE is a **lookup table** (LUT): the memory idea from [Logic from a lookup table](#/m4-mem-4). A 2-input LUT is a decoder and four memory cells: the inputs are the address, and the stored bit at that address is the output. The four stored bits are the **configuration**, loaded when the FPGA is programmed. Change the four bits and the same LUT becomes a different gate.

In SystemVerilog, `cfg[2]` picks bit 2 of a vector. `cfg[{b, a}]` does the same, but the position is worked out from the inputs, so it is a read of one stored bit at address `{b, a}` (address 2b + a).

```text
{b,a} | y (the stored bit)        AND:  cfg = 4'b1000  (only address 3 stores a 1)
 00   | cfg[0]                    XOR:  cfg = 4'b0110  (addresses 1 and 2)
 01   | cfg[1]                    NAND: cfg = 4'b0111  (addresses 0, 1 and 2)
 10   | cfg[2]
 11   | cfg[3]
```

To configure a gate, write its truth table output column from address 3 (top bit) down to address 0.

```code
title: A 2-input LUT
lang: sv
hint: Press Check. The starter ignores `cfg` and outputs 0.
hint: The output is the stored bit at the address made from the inputs.
hint: `assign y = cfg[{b, a}];`
Write `lut2`: four configuration bits `cfg` and two inputs `a`, `b`. The output `y` is the bit of `cfg` at address `{b, a}`. The check uses it as an AND, an XOR, a NAND and `~a & b` (that last one shows whether `a` is the low address bit).

~~~starter
module lut2(input logic [3:0] cfg, input logic a, b, output logic y);
  assign y = 1'b0;
endmodule
~~~
~~~check
logic a, b, y_and, y_xor, y_nand, y_bna;
lut2 u_and (.cfg(4'b1000), .a(a), .b(b), .y(y_and));
lut2 u_bna (.cfg(4'b0100), .a(a), .b(b), .y(y_bna));
lut2 u_xor (.cfg(4'b0110), .a(a), .b(b), .y(y_xor));
lut2 u_nand(.cfg(4'b0111), .a(a), .b(b), .y(y_nand));
initial begin
  for (int i = 0; i < 4; i++) begin
    {b, a} = i[1:0]; #1
    `CHECK($sformatf("a=%b b=%b: AND config", a, b), y_and, a & b)
    `CHECK($sformatf("a=%b b=%b: XOR config", a, b), y_xor, a ^ b)
    `CHECK($sformatf("a=%b b=%b: NAND config", a, b), y_nand, ~(a & b))
    `CHECK($sformatf("a=%b b=%b: cfg 0100 (~a & b)", a, b), y_bna, ~a & b)
  end
  $finish;
end
~~~
~~~solution
module lut2(input logic [3:0] cfg, input logic a, b, output logic y);
  assign y = cfg[{b, a}];
endmodule
~~~
```

```quiz
Using the `lut2` above, with `y = cfg[{b, a}]`, what `cfg[3:0]` makes `y = a & ~b`? Type four bits, `cfg[3]` first.

= 0010
hint: `y` should be 1 only when `a = 1` and `b = 0`. What address is `{b, a}` then?
hint: `{b, a} = 01` is address 1, so only `cfg[1]` is 1.

> The only row with `a = 1, b = 0` is `{b, a} = 01`, address 1. So `cfg[1] = 1` and the other bits are 0. Written from `cfg[3]` down to `cfg[0]`, that is 0010. Note that the address is `{b, a}`, so `a` is the low bit.
```

## Step 3: The logic element: LUT, flip-flop and a mux

An LE puts three things together (Lecture 11, slides 62 to 64). The Cyclone IV LE on the course's boards has:

- a **4-input LUT**, which can compute any function of up to 4 inputs: its configuration is 16 bits (2^4 words of 1 bit);
- a **flip-flop** ([The D flip-flop](#/m3-mem-3)) that captures the LUT's answer at each rising clock edge;
- a **mux**, set when the FPGA is configured, that sends either the LUT's answer directly (combinational output) or the flip-flop's output (registered output) to the output.

```text
in[3:0] --> [ 4-input LUT, cfg[15:0] ] --> lut_out --+--> [ D flip-flop ] --> q --+
                                                     |                            |
                                                     +--------------------------> mux --> y
                                                          use_ff chooses lut_out or q
```

With `use_ff = 0` the LE is a plain gate: `y` follows the inputs right away. With `use_ff = 1`, `y` changes only at a clock edge, so the LE holds a bit of state. A flip-flop in an FPGA starts at a value fixed when it is programmed, which we take to be 0.

```code
title: A logic element
lang: sv
hint: Press Check. The starter is a LUT only, so with `use_ff = 1` the output still follows the inputs at once.
hint: Add a flip-flop `logic q = 1'b0;` loaded with `lut_out` at each rising edge, and choose between `q` and `lut_out` with `use_ff`.
hint: `always_ff @(posedge clk) q <= lut_out;` and `assign y = use_ff ? q : lut_out;`
Complete `le`. The LUT is given: `lut_out` is the bit of `cfg` at address `in`. Add a flip-flop `q` (starting at 0) that loads `lut_out` on each rising clock edge, and an output `y` that is `q` when `use_ff` is 1 and `lut_out` when it is 0.

~~~starter
module le(input logic clk, use_ff, input logic [15:0] cfg,
          input logic [3:0] in, output logic y);
  logic lut_out;
  assign lut_out = cfg[in];
  assign y = lut_out;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic use_ff; logic [15:0] cfg; logic [3:0] in; logic y;
le dut(.clk(clk), .use_ff(use_ff), .cfg(cfg), .in(in), .y(y));
initial begin
  use_ff = 0; cfg = 16'h8000;
  in = 4'b1111; #1 `CHECK("combinational AND4, in=1111", y, 1'b1)
  in = 4'b0111; #1 `CHECK("combinational AND4, in=0111", y, 1'b0)
  cfg = 16'h6996;
  in = 4'b0001; #1 `CHECK("combinational XOR4, in=0001", y, 1'b1)
  in = 4'b0011; #1 `CHECK("combinational XOR4, in=0011", y, 1'b0)
  in = 4'b0111; #1 `CHECK("combinational XOR4, in=0111", y, 1'b1)
  cfg = 16'h8000; use_ff = 1; in = 4'b0000;
  @(posedge clk); #1 `CHECK("registered AND4: edge with in=0000", y, 1'b0)
  in = 4'b1111; #6 `CHECK("registered AND4: in=1111 set, falling edge passed, no rising edge yet, y holds 0", y, 1'b0)
  @(posedge clk); #1 `CHECK("registered AND4: edge with in=1111", y, 1'b1)
  in = 4'b0000; #6 `CHECK("registered AND4: in=0000 set, falling edge passed, no rising edge yet, y holds 1", y, 1'b1)
  @(posedge clk); #1 `CHECK("registered AND4: edge with in=0000", y, 1'b0)
  $finish;
end
~~~
~~~solution
module le(input logic clk, use_ff, input logic [15:0] cfg,
          input logic [3:0] in, output logic y);
  logic q = 1'b0;
  logic lut_out;
  assign lut_out = cfg[in];
  always_ff @(posedge clk) q <= lut_out;
  assign y = use_ff ? q : lut_out;
endmodule
~~~
```

A 16-bit `cfg` is one output bit for each of the 16 input combinations. To find it, list `y` for `in = 0000` up to `in = 1111` and write the bits from `in = 1111` (the top bit, `cfg[15]`) down to `in = 0000`. A 4-input AND is 1 only for `1111`, so `cfg = 16'h8000`. A 4-input OR is 0 only for `0000`, so `cfg = 16'hFFFE`.

Now use an LE's flip-flop with the output wired back to an input. The `le` is given below. If the LE's next value is `y XOR t`, it flips every clock edge while `t = 1` and holds while `t = 0`: a toggle flip-flop. Which bits of `cfg` are 1? The function is `in[0] ^ in[1]` (with `in[0]` = `y`, `in[1]` = `t`, and the other two inputs unused). It is 1 at the addresses where bits 0 and 1 differ.

```code
title: Configure an LE as a toggle flip-flop
lang: sv
hint: Press Check. The starter's `cfg` is all zeros, so the LE never changes.
hint: The next value is `in[0] ^ in[1]`. That is 1 at addresses 1, 2, 5, 6, 9, 10, 13 and 14, the ones whose low two bits differ.
hint: Those bits make every group of four bits `0110`, so `.cfg(16'h6666)`.
Fix the `cfg` in `toggler` so that it toggles `y` at each rising edge when `t = 1`, and holds `y` when `t = 0`. The module `le` is complete. Only the `cfg` constant is wrong.

~~~starter
module le(input logic clk, use_ff, input logic [15:0] cfg,
          input logic [3:0] in, output logic y);
  logic q = 1'b0;
  logic lut_out;
  assign lut_out = cfg[in];
  always_ff @(posedge clk) q <= lut_out;
  assign y = use_ff ? q : lut_out;
endmodule

module toggler(input logic clk, t, output logic y);
  le u(.clk(clk), .use_ff(1'b1), .cfg(16'h0000), .in({2'b00, t, y}), .y(y));
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic t, y;
toggler dut(.clk(clk), .t(t), .y(y));
initial begin
  t = 1;
  @(posedge clk); #1 `CHECK("edge 1, t=1: toggles to 1", y, 1'b1)
  @(posedge clk); #1 `CHECK("edge 2, t=1: toggles to 0", y, 1'b0)
  @(posedge clk); #1 `CHECK("edge 3, t=1: toggles to 1", y, 1'b1)
  t = 0;
  @(posedge clk); #1 `CHECK("edge 4, t=0: holds 1", y, 1'b1)
  @(posedge clk); #1 `CHECK("edge 5, t=0: holds 1", y, 1'b1)
  t = 1;
  @(posedge clk); #1 `CHECK("edge 6, t=1: toggles to 0", y, 1'b0)
  $finish;
end
~~~
~~~solution
module le(input logic clk, use_ff, input logic [15:0] cfg,
          input logic [3:0] in, output logic y);
  logic q = 1'b0;
  logic lut_out;
  assign lut_out = cfg[in];
  always_ff @(posedge clk) q <= lut_out;
  assign y = use_ff ? q : lut_out;
endmodule

module toggler(input logic clk, t, output logic y);
  le u(.clk(clk), .use_ff(1'b1), .cfg(16'h6666), .in({2'b00, t, y}), .y(y));
endmodule
~~~
```

```quiz
An LE has `use_ff = 1`, and its LUT is configured as AND. The inputs are all 0 and the last rising edge has passed. Then all four inputs go to 1, and the next rising edge has not come yet. What does `y` show?

- [ ] 1, because the LUT answers at once and `y` follows its answer. :: That is the `use_ff = 0` behaviour. With `use_ff = 1` the output comes from the flip-flop.
- [x] 0, because the flip-flop still holds the last edge's answer.
- [ ] `x`, because the inputs changed in the time between two clock edges. :: A flip-flop is never unknown because of that. It simply ignores changes between edges.
- [ ] 1, because a flip-flop copies its input whenever the clock is low. :: A flip-flop copies at the rising edge only. It holds its value while the clock is low.

> With `use_ff = 1` the output is the flip-flop, which took its photo of the LUT's answer at the last edge, when the inputs were all 0 (AND gave 0). It will show 1 only after the next rising edge.
```

## Step 4: Counting logic elements

Because one LE has a 4-input LUT, **any function of up to 4 inputs fits in one LE**. A bigger function is split into pieces, and each LE's output feeds the next. Lecture 11 (slides 66 to 68) counts three examples:

- A **6-input XOR** needs **2 LEs**. The first computes the XOR of four inputs. The second XORs that result with the other two inputs (3 inputs, so it fits).
- A **32-bit 2:1 mux** needs **32 LEs**. One bit of a 2:1 mux has three inputs (two data and the select), so it fits in one LE. Thirty-two bits need thirty-two copies.
- An **FSM with 2 state bits, 2 inputs and 3 outputs** needs **5 LEs**. Each state bit's next value depends on 2 inputs and 2 state bits (4 inputs: one LE, which also holds the bit in its flip-flop), so 2 LEs. Each output depends on the 2 state bits (one LE each), so 3 more ([What an FSM is](#/m3-fsm-1) has the state bits).

A rule of thumb for a big AND, OR or XOR: each extra LE takes 3 more inputs, because one of its four inputs is used by the previous LE's output.

The first example in code: two instances of `le` (given, used without a clock) make a 6-input XOR. The first takes `a[3:0]`. The second takes the first one's output and `a[4]`, `a[5]`.

```code
title: A 6-input XOR from two LEs
lang: sv
hint: Press Check. The starter drives `y` with 0.
hint: The first LE computes the XOR of `a[3:0]` (cfg 16'h6996). The second computes the XOR of its first three inputs (cfg 16'h9696), and its fourth input is a don't-care.
hint: `le l1(.clk(1'b0), .use_ff(1'b0), .cfg(16'h6996), .in(a[3:0]), .y(y1));` then `le l2(.clk(1'b0), .use_ff(1'b0), .cfg(16'h9696), .in({1'b0, a[5], a[4], y1}), .y(y));`
Write `xor6`: `y` is the XOR of all six bits of `a`, built from two instances of `le`. Set `use_ff` to 0 (a plain gate) and tie `clk` to 0. You choose the `cfg` of each LE. Tie the second LE's unused fourth input to 0.

~~~starter
module le(input logic clk, use_ff, input logic [15:0] cfg,
          input logic [3:0] in, output logic y);
  logic q = 1'b0;
  logic lut_out;
  assign lut_out = cfg[in];
  always_ff @(posedge clk) q <= lut_out;
  assign y = use_ff ? q : lut_out;
endmodule

module xor6(input logic [5:0] a, output logic y);
  logic y1;
  assign y = 1'b0;
endmodule
~~~
~~~check
logic [5:0] a;
logic y;
xor6 dut(.a(a), .y(y));
initial begin
  for (int i = 0; i < 64; i++) begin
    a = i[5:0]; #1
    `CHECK($sformatf("a=%b", a), y, ^a)
  end
  $finish;
end
~~~
~~~solution
module le(input logic clk, use_ff, input logic [15:0] cfg,
          input logic [3:0] in, output logic y);
  logic q = 1'b0;
  logic lut_out;
  assign lut_out = cfg[in];
  always_ff @(posedge clk) q <= lut_out;
  assign y = use_ff ? q : lut_out;
endmodule

module xor6(input logic [5:0] a, output logic y);
  logic y1;
  le l1(.clk(1'b0), .use_ff(1'b0), .cfg(16'h6996), .in(a[3:0]), .y(y1));
  le l2(.clk(1'b0), .use_ff(1'b0), .cfg(16'h9696), .in({1'b0, a[5], a[4], y1}), .y(y));
endmodule
~~~
```

```quiz
How many Cyclone IV LEs does an 8-input AND need? Type the number.

= 3
hint: One LE takes 4 inputs and gives 1 output. Eight inputs must be reduced to one.
hint: LE 1 ANDs four inputs, LE 2 ANDs the other four, and then one more LE joins the two results.

> Each LE has 4 inputs. Two LEs can AND four inputs each (8 inputs in all), and a third ANDs their two outputs. Chaining also gives 3: LE 1 takes four inputs, LE 2 takes LE 1's output and three more, and LE 3 takes LE 2's output and the last input. Two LEs could only cover 7 inputs (4 + 3), so 3 is the least.
```

```quiz
A new FSM has 3 state bits, 1 input and 4 outputs, and each output depends only on the state bits. Following the lecture's counting, how many LEs does it need?

- [ ] 3, one for each state bit. :: The state bits need one LE each, but the outputs are separate functions that need LEs of their own.
- [ ] 4, one for each output. :: The outputs need one LE each, but the three state bits' next-state functions need LEs as well.
- [x] 7: 3 for the state bits, 4 for the outputs.
- [ ] 12, one for each of the 3 x 4 combinations of state bit and output. :: LEs do not multiply like that. Each next-state function and each output function is one LE (when it has at most 4 inputs).

> Each state bit's next value depends on 3 state bits and 1 input: 4 inputs, so one LE each, and the flip-flop in it holds the bit. That is 3 LEs. Each output depends on the 3 state bits only, so it also fits in one LE: 4 more. In total, 3 + 4 = 7 LEs.
```

## Step 5: Put it together: a 2-bit counter from two LEs

The design flow in an FPGA tool such as Quartus (Lecture 11, slide 69) has five steps: enter the design (schematic or HDL), simulate it, **synthesise** it (the tool turns it into LUT contents and wiring, and maps it onto LEs), download the configuration to the FPGA, and test it on the board. Quartus does all of this when you compile a lab design. In this step you do the synthesis work by hand.

A 2-bit counter with an enable `en` counts 0, 1, 2, 3, 0 on each clock edge while `en = 1`, and holds while `en = 0`. Each bit is one registered LE:

```text
q0 next = q0 ^ en                 inputs: in[0] = q0, in[1] = en
q1 next = q1 ^ (q0 & en)          inputs: in[0] = q1, in[1] = q0, in[2] = en
```

Bit 0 is the toggler you just built. Bit 1 toggles only when bit 0 is 1 and `en` is 1. You choose the `cfg` of each (the 16-bit pattern is 1 at every address where the function is 1).

```code
title: A 2-bit counter from two registered LEs
lang: sv
hint: Press Check. The starter drives `q` with 0.
hint: Both LEs use `use_ff = 1` and the real `clk`. Bit 0's `cfg` is the toggler's `16'h6666`, with `in = {2'b00, en, q[0]}`. Bit 1 reads `q[1]`, `q[0]` and `en` as `in[0]`, `in[1]`, `in[2]`.
hint: `le b0(.clk(clk), .use_ff(1'b1), .cfg(16'h6666), .in({2'b00, en, q[0]}), .y(q[0]));` and `le b1(.clk(clk), .use_ff(1'b1), .cfg(16'h6A6A), .in({1'b0, en, q[0], q[1]}), .y(q[1]));`
Write `counter2`: a 2-bit counter with enable, built from two instances of the given `le`. Bit 0 is `q[0]`, bit 1 is `q[1]`.

~~~starter
module le(input logic clk, use_ff, input logic [15:0] cfg,
          input logic [3:0] in, output logic y);
  logic q = 1'b0;
  logic lut_out;
  assign lut_out = cfg[in];
  always_ff @(posedge clk) q <= lut_out;
  assign y = use_ff ? q : lut_out;
endmodule

module counter2(input logic clk, en, output logic [1:0] q);
  assign q = 2'b00;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic en; logic [1:0] q;
counter2 dut(.clk(clk), .en(en), .q(q));
initial begin
  en = 1;
  @(posedge clk); #1 `CHECK("edge 1, en=1", q, 2'd1)
  @(posedge clk); #1 `CHECK("edge 2, en=1", q, 2'd2)
  @(posedge clk); #1 `CHECK("edge 3, en=1", q, 2'd3)
  @(posedge clk); #1 `CHECK("edge 4, en=1: wraps to 0", q, 2'd0)
  @(posedge clk); #1 `CHECK("edge 5, en=1", q, 2'd1)
  en = 0;
  @(posedge clk); #1 `CHECK("edge 6, en=0: holds", q, 2'd1)
  @(posedge clk); #1 `CHECK("edge 7, en=0: holds", q, 2'd1)
  en = 1;
  @(posedge clk); #1 `CHECK("edge 8, en=1", q, 2'd2)
  @(posedge clk); #1 `CHECK("edge 9, en=1", q, 2'd3)
  $finish;
end
~~~
~~~solution
module le(input logic clk, use_ff, input logic [15:0] cfg,
          input logic [3:0] in, output logic y);
  logic q = 1'b0;
  logic lut_out;
  assign lut_out = cfg[in];
  always_ff @(posedge clk) q <= lut_out;
  assign y = use_ff ? q : lut_out;
endmodule

module counter2(input logic clk, en, output logic [1:0] q);
  le b0(.clk(clk), .use_ff(1'b1), .cfg(16'h6666), .in({2'b00, en, q[0]}), .y(q[0]));
  le b1(.clk(clk), .use_ff(1'b1), .cfg(16'h6A6A), .in({1'b0, en, q[0], q[1]}), .y(q[1]));
endmodule
~~~
```

```quiz
In the design flow, which step turns your SystemVerilog into LUT configurations and wiring for the LEs?

- [x] Synthesise and map, because it works out the LUT bits and wiring.
- [ ] Simulate, because the simulator works out what each LE must hold. :: A simulator runs your code to show waveforms. It does not produce the FPGA's configuration.
- [ ] Download, because that is when the LUT contents are first calculated. :: Download only sends a configuration that already exists to the chip.
- [ ] Test, because the board is run until the right LUT contents are found. :: Testing checks the finished design on the board. It does not work out the contents.

> Synthesis is the step that turns your design into LUT bit patterns, flip-flops and connections, the same work you did by hand for `xor6` and `counter2`. Simulation shows behaviour, download loads the result, and testing checks it on the real chip.
```

## Recap

- A PLA is an AND plane followed by an OR plane, with fixed connections and combinational logic only. In its drawing, a dot is a connection.
- An FPGA is an array of logic elements joined by programmable wiring. Its LUT is a small memory: the inputs are the address, and the configuration bits are the stored answers.
- A Cyclone IV LE is a 4-input LUT (a 16-bit configuration), a flip-flop and a mux that picks the combinational or the registered output.
- Any function of up to 4 inputs fits one LE. Bigger functions are chained: a 6-input XOR needs 2 LEs, a 32-bit 2:1 mux 32, and an FSM with 2 state bits, 2 inputs and 3 outputs needs 5.
- The tool flow is: enter, simulate, synthesise and map, download, test.
