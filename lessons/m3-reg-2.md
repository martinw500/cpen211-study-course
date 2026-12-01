# Synchronous design: logic between registers

```video
HRX75LSF9vg | DDCA Ch3 - Part 7: Introduction to Synchronous Sequential Logic · Sarah Harris · 4 min
```

By the end of this lesson you can say the rules that make a circuit synchronous, check a drawing against them, and build a feedback loop (an accumulator) that obeys them.

## Step 1: Registers are barriers

Real circuits mix registers and combinational logic. Lecture 6 (Sep 29) pictured it as runners in a room. Signals race through the logic at different speeds, and some arrive early, some late, with glitches on the way. A register is a barrier: nothing gets past it until the next clock edge, and then everyone steps through together.

That picture gives the rules of a **synchronous sequential circuit** (DDCA 3.3, Lecture 7):

1. Every part is either a register or combinational logic.
2. At least one part is a register.
3. All registers get the **same** clock.
4. Every loop (a path that comes back to where it started) passes through at least one register.

A circuit with memory that breaks these rules is called **asynchronous**. This course builds only synchronous circuits.

The barrier has a useful side effect. A **glitch** is a short wrong pulse on a logic output while its inputs settle ([Glitches](#/m2-block-5)). If that output feeds a register, the register only looks at the edge. By then the logic has settled, so the glitch never gets in. This is the promise Module 2 made: synchronous design makes most glitches harmless.

Worked trace. The logic below is a 2:1 mux built from gates with 1 unit of delay each. With a = b = 1, switching `s` from 1 to 0 at t = 6 gives a glitch on `raw`:

```text
time   5    6    7    8    9    10       15
s      ‾‾‾‾‾|____________________________
raw    ‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾|____|‾‾‾‾‾‾‾‾‾‾‾‾‾   glitch: 0 from t=8 to t=9
y      ‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾   register: looks at t=5 and t=15 only
```

```code
title: Block a glitch with a register
lang: sv
hint: Press Check. The row counting changes on `y` fails: the glitch on `raw` goes straight out.
hint: Replace `assign y = raw;` with a register that loads `raw` at each rising edge.
hint: `always_ff @(posedge clk) y <= raw;`
The logic in `clean` glitches. Put a register between `raw` and the output `y`, so `y` changes only at rising edges.

~~~starter
module clean(input logic clk, a, b, s, output logic y);
  logic sn, t1, t2, raw;
  assign #1 sn  = ~s;
  assign #1 t1  = a & sn;
  assign #1 t2  = b & s;
  assign #1 raw = t1 | t2;
  assign y = raw;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic a, b, s, y;
int changes = 0;
clean dut(.clk(clk), .a(a), .b(b), .s(s), .y(y));
always @(y) changes = changes + 1;
initial begin
  a = 1; b = 1; s = 1;
  @(posedge clk); #1 `CHECK("edge 1 (a=1 b=1 s=1): y", y, 1'b1)
  changes = 0;
  s = 0;
  @(posedge clk); #1
  `CHECK("s switched 1 to 0 (a=b=1): y", y, 1'b1)
  `CHECK("s switched 1 to 0 (a=b=1): number of changes on y", changes, 0)
  a = 0; #6
  `CHECK("a=0 set at t=16, t=22 (before the edge): y still 1", y, 1'b1)
  @(posedge clk); #1
  `CHECK("edge 3 (a=0 s=0): y", y, 1'b0)
  `CHECK("edge 3: y changed exactly once", changes, 1)
  $finish;
end
~~~
~~~solution
module clean(input logic clk, a, b, s, output logic y);
  logic sn, t1, t2, raw;
  assign #1 sn  = ~s;
  assign #1 t1  = a & sn;
  assign #1 t2  = b & s;
  assign #1 raw = t1 | t2;
  always_ff @(posedge clk)
    y <= raw;
endmodule
~~~
```

```quiz
In the circuit above, the clock period is 10. Suppose the gates were much slower, so `raw` only settled 12 time units after `s` changes. What goes wrong?

- [ ] Nothing. The register always blocks glitches, however slow the logic is. :: The register looks at the edge. If the logic is still settling at that moment, the register can catch a wrong or glitching value.
- [x] The edge can catch `raw` before it settles and store a wrong value.
- [ ] The register waits for `raw` to settle before it loads. :: A register has no idea whether its input is settled. It loads at the edge, ready or not.
- [ ] The glitch passes through the register, but only for 1 time unit. :: A register's output changes only at edges. What can go wrong is that the edge captures the wrong value.

> The barrier works only if the logic settles before the next edge. If the logic needs 12 units and the edge comes after 10, the register takes its photo while `raw` is still changing. How long the logic may take is exactly what limits clock speed, the topic of [How fast can the clock go?](#/m3-time-2).
```

## Step 2: Checking a drawing against the rules

In drawings, a box marked **CL** is any combinational logic, a slash on a wire means a bus, and a box with a triangle is a register. Check each loop: does it pass through a register?

From DDCA Exercise 3.18 (no solution in the book): "Which of the circuits in Figure 3.68 are synchronous sequential circuits? Explain." (Figure redrawn.)

```text
(a)                                   (b)
in --+--[CL]----[CL]--> out           +----------+
     |                                v          |
     +----------[CL]--> out      in -[CL]--------+--[CL]--[REG]--> out
                                                            ^ CLK

(c)                                   (d)
     +--------------------------------+     +-------------------+
     |                                |     v                   |
in --+--+--[CL]--[REG]--[CL]--> out   | in -[CL]--[REG]---------+--> out
        |          ^ CLK              |             ^ CLK
        +--[CL]--[REG]----------------+
                   ^ CLK
```

In (c), the input and the lower register's output both feed both CL boxes, and both registers share CLK.

```quiz
Select every circuit in the figure that is a synchronous sequential circuit.

- [ ] (a) :: It has no register and no loop, so it has no memory. It is combinational, and rule 2 needs at least one register.
- [ ] (b) :: The first CL box's output loops straight back to its own input with no register in the loop. That breaks rule 4. The register after it does not help, because it is not in the loop.
- [x] (c)
- [x] (d)

> (c) and (d) follow every rule: each part is a register or CL, both registers share CLK, and the only loop (out of the lower register and back into the CL boxes) passes through a register. (d) is the simplest loop with memory: logic computes the next value from the current one, and the register holds it. (a) is plain combinational logic. (b) has a loop with no register, so it could oscillate like a ring oscillator.
```

DDCA Example 3.5 makes one more point. A circuit whose second register's clock first passes through two NOT gates is not synchronous, strictly speaking. Its registers no longer get the same clock: the second one gets it two gate delays late.

```quiz
To save power, you feed one register's clock through an AND gate: `gclk = clk & en`, so that register sees edges only while `en` is 1. Which rule does this break?

- [x] Rule 3: that register no longer shares the others' clock.
- [ ] Rule 4: the AND gate makes a loop with no register in it. :: There is no loop here. The AND gate sits on the clock wire, not in a feedback path.
- [ ] Rule 1: an AND gate on a clock is neither logic nor a register. :: An AND gate is combinational logic. The problem is where its output goes: into a clock input.
- [ ] None, as long as `en` only changes while `clk` is low. :: Even then the gated clock arrives one gate delay later than everyone else's. Rule 3 asks for the same clock.

> The gated clock arrives a gate delay late, and if `en` ever changes while `clk` is 1, it makes an extra edge. Lecture 6 called forcing a change on the clock "a really, really ... bad idea". [Enable and reset](#/m3-reg-3) shows the safe way to make a register skip edges.
```

## Step 3: A loop with a register in it

Rule 4 doesn't ban loops. It bans loops *without a register*. Loops are useful: they let a circuit compute its next value from its current one.

An **accumulator** keeps a running total. At each edge it adds the input `x` to what it already holds:

```systemverilog
always_ff @(posedge clk)
  if (reset) acc <= 0;
  else       acc <= acc + x;
```

The adder reads the register's output and the register loads the adder's output: a loop through a register, exactly like (d) in the figure. The `reset` line clears the total; [Enable and reset](#/m3-reg-3) explains it. For now: while `reset` is 1, each edge loads 0.

Trace, with `reset = 1` for edge 1 and then x = 5, 3, 10:

| edge | reset | x | acc before | acc after |
| --- | --- | --- | --- | --- |
| 1 | 1 | - | x | 0 |
| 2 | 0 | 5 | 0 | 5 |
| 3 | 0 | 3 | 5 | 8 |
| 4 | 0 | 10 | 8 | 18 |

Between edges the adder already shows the next total, but `acc` holds still.

```code
title: An accumulator
lang: sv
hint: The reset part is done. The `else` branch should load the old total plus `x`.
hint: The right side reads `acc` itself: the value from the last edge.
hint: `else acc <= acc + x;`
Finish `accum`: an 8-bit running total. At each rising edge, if `reset` is 1 it loads 0, otherwise it adds `x`.

~~~starter
module accum(input logic clk, reset, input logic [7:0] x,
             output logic [7:0] acc);
  always_ff @(posedge clk)
    if (reset) acc <= 0;
    else       acc <= x;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset;
logic [7:0] x, acc;
accum dut(.clk(clk), .reset(reset), .x(x), .acc(acc));
initial begin
  reset = 1; x = 8'd0;
  @(posedge clk); #1 `CHECK("edge 1 (reset=1): acc", acc, 8'd0)
  reset = 0; x = 8'd5;
  @(posedge clk); #1 `CHECK("edge 2 (x=5): acc", acc, 8'd5)
  x = 8'd3;
  @(posedge clk); #1 `CHECK("edge 3 (x=3): acc", acc, 8'd8)
  x = 8'd10;
  @(posedge clk); #1 `CHECK("edge 4 (x=10): acc", acc, 8'd18)
  x = 8'd0;
  @(posedge clk); #1 `CHECK("edge 5 (x=0): acc holds", acc, 8'd18)
  reset = 1;
  @(posedge clk); #1 `CHECK("edge 6 (reset=1): acc", acc, 8'd0)
  $finish;
end
~~~
~~~solution
module accum(input logic clk, reset, input logic [7:0] x,
             output logic [7:0] acc);
  always_ff @(posedge clk)
    if (reset) acc <= 0;
    else       acc <= acc + x;
endmodule
~~~
```

The logic in the loop can be anything combinational. A **running maximum** remembers the biggest input seen so far. Its logic is a comparator and a mux ([Multiplexers](#/m2-block-1)): if `x` is bigger than what is stored, pick `x`, else pick the stored value.

```code
title: A running maximum
lang: sv
hint: The register should load either `x` or its own value, whichever is bigger.
hint: Use the conditional operator: `(x > mx) ? x : mx`.
hint: `else mx <= (x > mx) ? x : mx;`
Finish `runmax`: `mx` is the largest `x` seen since the last reset (8 bits, unsigned). Reset loads 0.

~~~starter
module runmax(input logic clk, reset, input logic [7:0] x,
              output logic [7:0] mx);
  always_ff @(posedge clk)
    if (reset) mx <= 0;
    else       mx <= x;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset;
logic [7:0] x, mx;
runmax dut(.clk(clk), .reset(reset), .x(x), .mx(mx));
initial begin
  reset = 1; x = 8'd0;
  @(posedge clk); #1 `CHECK("edge 1 (reset=1): mx", mx, 8'd0)
  reset = 0; x = 8'd40;
  @(posedge clk); #1 `CHECK("edge 2 (x=40): mx", mx, 8'd40)
  x = 8'd12;
  @(posedge clk); #1 `CHECK("edge 3 (x=12): mx stays 40", mx, 8'd40)
  x = 8'd200;
  @(posedge clk); #1 `CHECK("edge 4 (x=200): mx", mx, 8'd200)
  x = 8'd199;
  @(posedge clk); #1 `CHECK("edge 5 (x=199): mx stays 200", mx, 8'd200)
  $finish;
end
~~~
~~~solution
module runmax(input logic clk, reset, input logic [7:0] x,
              output logic [7:0] mx);
  always_ff @(posedge clk)
    if (reset) mx <= 0;
    else       mx <= (x > mx) ? x : mx;
endmodule
~~~
```

## Step 4: A loop without a register

Why not skip the register and write `assign acc = acc + x;`? Picture the wires. The adder's output is wired back to its own input. Say acc = 5 and x = 3. The adder makes 8, which arrives at its input, so it makes 11, then 14, then 17, as fast as the gates can go. There is no value where the loop agrees with itself, just like the odd loop of NOTs in [The ring oscillator](#/m1-time-2). (While it runs, carries ripple at different speeds, so the outputs aren't even clean sums.)

The register breaks the loop into steps. The adder can show 8 for as long as it likes. The register only takes it at the edge, and then the adder starts on the next sum.

In simulation, the register-free loop starts as `x` and `x + 3` is still `x`, so it stays `x` forever.

```quiz
On a real chip, what does `assign acc = acc + x;` do once `x` is not 0?

- [ ] It adds `x` once and then holds the sum, like the accumulator. :: Nothing tells it when to stop. The new sum is at the adder's input at once, so it adds again.
- [ ] It adds `x` once per clock cycle, because the chip has a clock. :: There is no register in the loop, so the clock never touches it. Only a register makes the loop wait for an edge.
- [x] It keeps adding as fast as the gates go and never settles.
- [ ] The tool quietly adds a register to the loop, so it works anyway. :: The tool builds what you wrote: an adder wired to itself. It does not add a register you didn't ask for.

> With no register, the adder's output feeds its own input immediately, so the value keeps changing, like a ring oscillator. That is rule 4: every loop needs a register, so the loop moves one step per edge.
```

```code
title: Break the loop with a register
lang: sv
hint: Press Check. `got x` means the loop never had a value: an adder wired to itself.
hint: Replace the `assign` with an `always_ff` block, so `count` updates once per edge. Clear it when `reset` is 1.
hint: `always_ff @(posedge clk) if (reset) count <= 0; else count <= count + tick;`
`tally` should count the edges at which `tick` is 1 (4 bits). The starter loops with no register. Fix it, with reset loading 0.

~~~starter
module tally(input logic clk, reset, tick, output logic [3:0] count);
  assign count = count + tick;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, tick;
logic [3:0] count;
tally dut(.clk(clk), .reset(reset), .tick(tick), .count(count));
initial begin
  reset = 1; tick = 0;
  @(posedge clk); #1 `CHECK("edge 1 (reset=1): count", count, 4'd0)
  reset = 0; tick = 1;
  @(posedge clk); #1 `CHECK("edge 2 (tick=1): count", count, 4'd1)
  @(posedge clk); #1 `CHECK("edge 3 (tick=1): count", count, 4'd2)
  tick = 0;
  @(posedge clk); #1 `CHECK("edge 4 (tick=0): count holds", count, 4'd2)
  tick = 1;
  @(posedge clk); #1 `CHECK("edge 5 (tick=1): count", count, 4'd3)
  $finish;
end
~~~
~~~solution
module tally(input logic clk, reset, tick, output logic [3:0] count);
  always_ff @(posedge clk)
    if (reset) count <= 0;
    else       count <= count + tick;
endmodule
~~~
```

## Step 5: Put it together

From DDCA Exercise 4.31 (solution in the book): "Write an HDL module describing the circuit in Figure 3.42." (Figure redrawn.)

```text
        CLK                                CLK
 a --[REG]-- areg --+                       |
                    [AND]-- n1 --+          |
 b --[REG]-- breg --+            [OR]-- n2 -+--[REG]--> x
                                 |          |
 c --[REG]-- creg ---------------+          +--[NOR]--[REG]--> y
                                               |
 d --[REG]-- dreg -----------------------------+
```

All six registers share CLK. The four inputs are registered first. Between the registers sit three gates: `n1 = areg & breg`, `n2 = n1 | creg`, and the NOR of `n2` and `dreg`. Then `x` and `y` are registered. This exact circuit comes back in [How fast can the clock go?](#/m3-time-2), where you find its fastest clock.

```code
title: From DDCA Exercise 4.31: the circuit of Figure 3.42
lang: sv
hint: You need six registers: four for the inputs and two for the outputs. They can all go in one `always_ff` block.
hint: Use `assign` for the gates between the registers: `n1 = areg & breg`, `n2 = n1 | creg`. Then `x <= n2` and `y <= ~(dreg | n2)` in the `always_ff`.
hint: In the `always_ff`: `areg <= a; breg <= b; creg <= c; dreg <= d; x <= n2; y <= ~(dreg | n2);` (wrap them in `begin ... end`).
Write `fig3_42`. The starter has the gates but none of the registers, so its outputs change too early. The check looks two edges after each input, because a value needs two edges to cross the circuit.

~~~starter
module fig3_42(input logic clk, a, b, c, d, output logic x, y);
  logic n1, n2;
  assign n1 = a & b;
  assign n2 = n1 | c;
  assign x = n2;
  assign y = ~(d | n2);
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic a, b, c, d, x, y;
fig3_42 dut(.clk(clk), .a(a), .b(b), .c(c), .d(d), .x(x), .y(y));
initial begin
  a = 1; b = 1; c = 0; d = 0;
  @(posedge clk); #1  a = 0; b = 1; c = 0; d = 0;
  @(posedge clk); #1
  `CHECK("edge 2 shows inputs from edge 1 (a=1 b=1 c=0 d=0): x", x, 1'b1)
  `CHECK("edge 2 shows inputs from edge 1 (a=1 b=1 c=0 d=0): y", y, 1'b0)
  a = 0; b = 0; c = 1; d = 0;
  @(posedge clk); #1
  `CHECK("edge 3 shows inputs from edge 2 (a=0 b=1 c=0 d=0): x", x, 1'b0)
  `CHECK("edge 3 shows inputs from edge 2 (a=0 b=1 c=0 d=0): y", y, 1'b1)
  a = 0; b = 0; c = 0; d = 1;
  @(posedge clk); #1
  `CHECK("edge 4 shows inputs from edge 3 (a=0 b=0 c=1 d=0): x", x, 1'b1)
  `CHECK("edge 4 shows inputs from edge 3 (a=0 b=0 c=1 d=0): y", y, 1'b0)
  a = 1; b = 0; c = 0; d = 0;
  @(posedge clk); #1
  `CHECK("edge 5 shows inputs from edge 4 (a=0 b=0 c=0 d=1): x", x, 1'b0)
  `CHECK("edge 5 shows inputs from edge 4 (a=0 b=0 c=0 d=1): y", y, 1'b0)
  @(posedge clk); #1
  `CHECK("edge 6 shows inputs from edge 5 (a=1 b=0 c=0 d=0): x", x, 1'b0)
  `CHECK("edge 6 shows inputs from edge 5 (a=1 b=0 c=0 d=0): y", y, 1'b1)
  $finish;
end
~~~
~~~solution
module fig3_42(input logic clk, a, b, c, d, output logic x, y);
  logic n1, n2;
  logic areg, breg, creg, dreg;
  always_ff @(posedge clk) begin
    areg <= a;
    breg <= b;
    creg <= c;
    dreg <= d;
    x <= n2;
    y <= ~(dreg | n2);
  end
  assign n1 = areg & breg;
  assign n2 = n1 | creg;
endmodule
~~~
```

```quiz
In `fig3_42`, input `c` changes from 0 to 1 at t = 6, just after edge 1 (edges at t = 5, 15, 25, 35), while a = b = 0. At which edge does `x` first become 1? Type the edge number.

= 3
= edge 3
hint: First `creg` must load the new `c`. Which edge does that?
hint: `creg` loads 1 at edge 2 (t = 15). Then `n2` becomes 1 right away, and the `x` register needs one more edge.

> Edge 2 (t = 15) loads `c = 1` into `creg`. The OR gate makes `n2 = 1` a moment later, but `x` is a register, so it waits for edge 3 (t = 25). Each register on the path adds one cycle: two registers, two edges.
```

## Recap

- A synchronous sequential circuit: every part is a register or combinational logic, all registers share one clock, and every loop passes through a register.
- Registers are barriers: the logic may glitch between edges, but a register only looks at the edge, so glitches don't get in, as long as the logic settles before the next edge.
- A loop through a register (accumulator, running maximum, counter) moves one step per edge.
- A loop with no register has no stable value: it keeps changing, and simulates as `x`.
- Each register on a path adds one clock cycle of delay.
