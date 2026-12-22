# Cram: everything for the final on one page

This page is the whole course in one place, for the last hours before the final. Each step gives what you must know in short lines, a picture, and one or two exam-style questions. Every term is explained the first time it appears.

How to use it: read a step, then do its questions. If a question goes wrong, click the **Go deeper** link. It opens the crash lesson at the exact step that teaches that idea slowly, with more examples. Then come back here.

## Step 1: Numbers: binary, hex, negatives, fractions

**What a bit is.** A **bit** is one wire. Near 0 V it means 0, and near the supply voltage (called **VDD**, 3.3 V on the board) it means 1. A number is just several wires side by side, called a **bus**. A **register** is a small storage box inside a chip that holds one such number (Step 5 shows how it's built).

**Binary.** Each column is worth double the one on its right: 1, 2, 4, 8, 16, ... So `1011` = 8 + 2 + 1 = 11. With N bits there are 2^N patterns, so **unsigned** numbers (no negatives) go from 0 to 2^N − 1. 8 bits: 0 to 255.

**Hex.** One hex digit stands for exactly 4 bits (0–9, then A = 10 up to F = 15). `0xB7` is `1011 0111`. The `0x` only says "this is hex".

**Negative numbers: two's complement.** The top column counts as **negative**. In 8 bits the columns are −128, 64, 32, 16, 8, 4, 2, 1:

```figure
fields
0xB7 as an 8-bit two's complement number. The top column weighs −128.
7:7 −128, 6:6 64, 5:5 32, 4:4 16, 3:3 8, 2:2 4, 1:1 2, 0:0 1
value 0xB7
```

`1011 0111` = −128 + 32 + 16 + 4 + 2 + 1 = −73.

- The top bit is the **sign**: 1 means negative.
- 8-bit range: −128 to 127. N bits: −2^(N−1) to 2^(N−1) − 1.
- **To negate:** flip every bit, then add 1. 5 = `0000 0101` → flip → `1111 1010` → add 1 → `1111 1011` = −5.
- **Sign extension:** to make a number wider, copy the top bit into the new bits. −5 in 4 bits is `1011`; in 8 bits it is `1111 1011`.

**Overflow: the answer didn't fit.** An N-bit adder keeps only N bits.

- **Unsigned overflow:** a **carry out** of the top column (the 1 that would go into a column that doesn't exist).
- **Signed overflow:** two numbers with the *same* sign give a result with the *other* sign. In 4 bits, 0101 + 0100 = 1001: 5 + 4 gave −7.

**Fractions: fixed point.** Everyone agrees where the **binary point** is (it isn't stored). Columns after it weigh 1/2, 1/4, 1/8, ... **Ua.b** means unsigned with a bits before the point and b after; **Qa.b** is the two's complement version. Quick way to read one: take the whole bus as an integer and divide by 2^b. U4.4 `0110 1100` = 108 / 16 = 6.75.

**Floating point** (32-bit `float`): 1 sign bit, an 8-bit exponent stored with 127 added, and 23 fraction bits. Value = ±1.fraction × 2^(exponent − 127).

```quiz
An 8-bit register holds `0xF6`. Read as a two's complement number, what is it? Type a decimal number.

= -10
hint: `0xF6` = `1111 0110`. The top column is −128; add every other column that has a 1.
hint: Or flip the bits and add 1 to find the size, then put a minus sign on it.

> `1111 0110` = −128 + 64 + 32 + 16 + 4 + 2 = −10. Check by negating: flip → `0000 1001`, add 1 → `0000 1010` = 10, so the original is −10. Faster still: unsigned it is 246, and 246 − 256 = −10.
```

```quiz
A 4-bit adder adds `0110` and `0011` and outputs `1001`. Which statement is true?

- [ ] No overflow of any kind: the carry out of the top column is 0, so the 4-bit answer is correct. :: The carry out only tells you about *unsigned* numbers. As signed numbers, two positives gave a result with top bit 1, which is negative.
- [x] Signed overflow only: 6 + 3 = 9 is above the signed top, 7. Unsigned, 9 fits: no carry out.
- [ ] Both kinds overflowed: the top bit of the answer is 1, so it is too big to fit either way. :: Unsigned 4-bit numbers go up to 15, and 9 fits. Only the signed reading (−8 to 7) overflows.
- [ ] Unsigned overflow only: the top bit came out 1. As signed numbers, `1001` is simply −7. :: Swapped. Unsigned overflow needs a carry out, and there isn't one. Signed: 6 + 3 should be 9, and −7 is wrong.

> Signed range in 4 bits is −8 to 7, so 9 can't fit; the sign flipped from + to −. That is signed overflow (the ALU's **V** flag). Unsigned range is 0 to 15, and 9 fits; the carry out (the **C** flag) is 0.
```

```quiz
A Q4.4 bus holds `1110 1000`. What value is it? Type a decimal number.

= -1.5
hint: Read all 8 bits as a two's complement integer, then divide by 16 (4 bits after the point).

> As an 8-bit two's complement integer, `1110 1000` = −128 + 64 + 32 + 8 = −24. Four bits after the point means divide by 2^4 = 16: −24 / 16 = −1.5. Column by column: −8 + 4 + 2 + 0.5 = −1.5.
```

**Go deeper:** [Crash 1 Step 2: binary and hex](#/m8-crash-1/2) · [Crash 1 Step 3: two's complement and overflow](#/m8-crash-1/3) · [Crash 8 Step 1: fixed point](#/m8-crash-8/1) · [Crash 4 Step 4: floating point](#/m8-crash-4/4)

## Step 2: Gates, transistors and power

**Gates.** AND is 1 only when every input is 1. OR is 1 when any input is 1. XOR is 1 when the inputs differ. NOT flips. A small circle (a **bubble**) on a gate means NOT, so NAND = NOT AND, NOR = NOT OR. Click the inputs:

```figure
gates
Click A or B to flip it. Blue wires carry a 1.
```

**Transistors are switches controlled by a voltage.** A **MOSFET** has a **gate** input that opens or closes a switch between its other two ends.

- **nMOS:** closes when its gate is 1. Used to connect the output to **GND** (0 V), because it passes a 0 well.
- **pMOS:** closes when its gate is 0. Used to connect the output to **VDD**, because it passes a 1 well.
- A **CMOS** gate has a **pull-up network** of pMOS from VDD to the output and a **pull-down network** of nMOS from the output to GND. For every input, exactly one of them is on. Both on would short VDD to GND; neither on leaves the output floating.
- **NAND:** nMOS in **series** (output pulled to 0 only when A *and* B are 1), pMOS in **parallel**. **NOR** is the opposite: nMOS in parallel, pMOS in series. An N-input NAND or NOR uses 2N transistors.
- A single CMOS stage always inverts. So AND = NAND followed by NOT (6 transistors).

```figure
cmos
Click A to flip the input and watch which switch closes. Then try NAND and NOR.
```

**Noise margins.** A driver guarantees its 1 is at least **VOH** and its 0 at most **VOL**. A receiver reads anything above **VIH** as 1 and below **VIL** as 0. The room for noise is **NMH = VOH − VIH** and **NML = VIL − VOL**.

**Delay.** **tpd** (propagation delay) is the *longest* time from an input change until the output is surely correct, along the slowest path. **tcd** (contamination delay) is the *shortest* time until the output might start changing.

**Power.** Every time a wire switches, a tiny capacitor charges or empties.

- **Dynamic power** = α × C × VDD² × f. α (alpha) is the fraction of the time a wire switches each cycle (a clock wire switches every cycle, α = 1), C is the capacitance, f the clock frequency.
- **Static power** = IDD × VDD: the small current that leaks even when nothing switches.
- VDD is squared: halving VDD cuts dynamic power to a quarter.

**Transmission gate:** an nMOS and a pMOS side by side, with opposite gate signals. Together they pass both 0 and 1 well, so it is a good on/off switch for a signal.

```quiz
You build a 3-input NOR gate in CMOS. How are its transistors arranged?

- [ ] Three nMOS in series to GND and three pMOS in parallel to VDD, six transistors in total. :: That is a NAND: the output reaches 0 only when all three nMOS are on, which is when every input is 1.
- [x] Three nMOS in parallel to GND and three pMOS in series to VDD, six transistors in total.
- [ ] Three nMOS in parallel to GND and three pMOS in parallel to VDD, six transistors in total. :: With all inputs mixed, some nMOS and some pMOS are on together, joining VDD to GND: a short circuit.
- [ ] Three nMOS in parallel to GND, then a NOT gate after them, eight transistors in total. :: A single CMOS stage already inverts. NOR is one stage; it's OR that needs the extra NOT.

> NOR is 0 when *any* input is 1, so any one nMOS must be able to pull the output down: they go in parallel. It is 1 only when *every* input is 0, so the pMOS (each on when its input is 0) must all be on to connect VDD: they go in series.
```

```quiz
A chip has activity factor α = 0.5, capacitance C = 1 nF, VDD = 1.2 V and a 1 GHz clock. What is its dynamic power, in watts? Type a number.

= 0.72
hint: P = α × C × VDD² × f. Write 1 nF as 1 × 10⁻⁹ and 1 GHz as 1 × 10⁹.

> P = 0.5 × (1 × 10⁻⁹) × 1.2² × (1 × 10⁹) = 0.5 × 1.44 = 0.72 W. The 10⁻⁹ and 10⁹ cancel. At VDD = 0.6 V it would be a quarter of that, 0.18 W.
```

**Go deeper:** [Crash 1 Step 4: gates](#/m8-crash-1/4) · [Crash 1 Step 5: transistors](#/m8-crash-1/5) · [Crash 1 Step 6: voltages, delay and power](#/m8-crash-1/6) · [Crash 8 Step 4: transmission gates and power](#/m8-crash-8/4)

## Step 3: Boolean equations and K-maps

**From a truth table to an equation.** A **truth table** lists the output for every input combination. **Sum of products (SOP):** for each row where the output is 1, write an AND term that is 1 only on that row (a letter plain if it's 1 in that row, with a prime ' if it's 0). Then OR all those terms. A' means NOT A.

**De Morgan's theorem** moves a NOT across an AND or OR, swapping the two: (AB)' = A' + B', and (A + B)' = A'B'. In a drawing, a bubble can slide from a gate's output to all its inputs if AND and OR swap.

**K-maps make the equation short.** A **Karnaugh map** is the truth table folded into a grid. The labels go 00, 01, 11, 10 (only one bit changes between neighbours), so squares that touch differ in one input. Then:

1. Circle groups of 1s that touch. A group is a rectangle of 1, 2, 4, 8 or 16 squares.
2. Make each group as big as you can. Groups may overlap, and they **wrap around** the edges (left meets right, top meets bottom).
3. In each group, an input that changes inside the group drops out. One that stays is kept: plain if it stays 1, primed if it stays 0.
4. OR the groups' terms. An **X** (don't care) may be counted as a 1 if it makes a group bigger.

```figure
kmap
Press Next to circle one group at a time.
cols AB
rows C
0 0 0 0
0 1 1 1
circle 1 1-2 | BC | Across this circle AB goes 01 → 11. A changes, so it drops out. B = 1 and C = 1 stay.
circle 1 2-3 | AC | Across this circle AB goes 11 → 10. B changes, so it drops out. A = 1 and C = 1 stay. The circles overlap on ABC, which is fine.
```

So Y = BC + AC.

- A **prime implicant** is a circle that can't be made any bigger. An **essential** one is the only circle covering some 1, so it must be in the answer.
- **Product of sums (POS):** circle the **0s** instead. Each group gives an OR term with the letters flipped (plain if it stays 0, primed if it stays 1), and you AND the terms.

```quiz
Minimize this 4-input K-map as a sum of products.

~~~figure
kmap all
-
name Y
cols AB
rows CD
1 0 0 1
0 1 1 0
0 1 1 0
0 0 0 0
~~~

- [ ] Y = BD + C'D' :: C'D' is the whole top row, but two squares in it (AB = 01 and 11) are 0. A circle may only cover 1s.
- [ ] Y = BD + A'B'C'D' :: Correct but not minimal: that corner 1 can join the other top corner, because the left and right edges wrap around.
- [x] Y = BD + B'C'D'
- [ ] Y = BD + B'D' :: B'D' would be all four corners, but the bottom corners (CD = 10) are 0.

> The middle four 1s (AB = 01, 11 and CD = 01, 11) are one group of 4: A changes and C changes, so they drop out, leaving BD. The top two corners touch by wrapping around: across them A changes, while B = 0, C = 0 and D = 0 stay, giving B'C'D'. So Y = BD + B'C'D'.
```

**Go deeper:** [Crash 2 Step 1: Boolean equations and De Morgan](#/m8-crash-2/1) · [Crash 2 Step 2: K-maps](#/m8-crash-2/2) · [Crash 8 Step 2: product of sums and prime implicants](#/m8-crash-8/2)

## Step 4: SystemVerilog and the combinational building blocks

**Combinational** means the outputs depend only on the inputs right now: no memory. You describe the circuit in **SystemVerilog**, and the tool builds the gates.

**A module** is one box with named wires going in and out (its **ports**). `logic [3:0] a` is a **bus** of 4 wires, `a[3]` (top) down to `a[0]`.

```systemverilog
module mux2(input  logic [3:0] d0, d1,
            input  logic       s,
            output logic [3:0] y);
  assign y = s ? d1 : d0;   // s = 1 picks d1, s = 0 picks d0
endmodule
```

- `assign` is a permanent wire connection. All `assign` lines work at once; their order doesn't matter.
- `? :` reads "if s then d1 else d0".
- Operators: `&` AND, `|` OR, `^` XOR, `~` NOT, `+`, `-`, `==`. `{a, b}` joins buses side by side. `4'b1010` is a 4-bit binary number, `8'hFF` an 8-bit hex one.

**`always_comb`** lets you use `if` and `case` for combinational logic. Use `=` inside it. **The latch trap:** if some path through the block doesn't give an output a value, the output must *remember* its old value, so the tool builds a **latch** (unwanted memory). Fix: give every output a value at the top of the block, or end a `case` with `default:`. `begin ... end` is only needed around 2 or more lines.

**The blocks:**

- **Mux** (multiplexer): picks one of several inputs, chosen by **select** bits. 2 inputs need 1 select bit, 4 need 2, 8 need 3.
- **Decoder:** N input bits turn on exactly one of 2^N outputs (the others are 0). A 2:4 decoder with input `10` makes output 2 the only 1.
- **Tristate buffer:** has an **enable**. Enable 1 passes its input through; enable 0 disconnects, leaving the wire **floating** (`z`). Several tristates can share one wire as long as only one is enabled at a time.

```figure
mux
Click s to change which input is connected.
```

**Using a module inside another** (an **instance**): `mux2 lo(.d0(a), .d1(b), .s(s0), .y(t));` makes a copy of `mux2` named `lo`. Each `.port(wire)` plugs one of `mux2`'s ports into a wire of the bigger module: its `d0` into `a`, its `y` into `t`, and so on.

**Testbench:** a module with no ports that tests another. Its `initial begin ... end` block runs once, top to bottom: set the inputs, wait (`#10` waits 10 time units), then check the output with `if (y !== 4'd5) $display("wrong");`. **Test vectors** put each test (inputs and expected outputs) on one line of a file, read into an array with `$readmemb`, and a loop applies them one per clock.

```quiz
What does this block build?

~~~systemverilog
always_comb begin
  if (en) y = d;
end
~~~

- [ ] A plain wire from `d` to `y`, because `always_comb` always makes combinational logic, whatever is inside it. :: `always_comb` asks for combinational logic, but this code can't be built that way: with `en = 0` nothing says what `y` is.
- [ ] An AND gate, so `y = d & en`: whenever `en` is 0, the output `y` is simply 0. :: Nothing in the code says "0 when `en` is 0". It says nothing at all for that case.
- [x] A latch: when `en` is 0, no line gives `y` a value, so `y` has to remember its old value.
- [ ] A flip-flop on the rising edge of `en`, since `en` is the only signal that the `if` checks. :: A flip-flop needs `always_ff @(posedge ...)`. Here `y` follows `d` the whole time `en` is 1, not only at an edge.

> Memory in a block meant to be combinational is a latch. Fix it by adding `else y = 0;`, or by writing `y = 0;` as the first line of the block.
```

```code
title: From scratch: a 4-input mux with case
lang: sv
hint: The module line: `module mux4(input logic [3:0] d0, d1, d2, d3, input logic [1:0] s, output logic [3:0] y);`
hint: Inside: `always_comb case (s) 2'b00: y = d0; 2'b01: y = d1; 2'b10: y = d2; 2'b11: y = d3; endcase`
Write `mux4`: four 4-bit inputs `d0` to `d3`, a 2-bit select `s`, and a 4-bit output `y`. `s = 0` picks `d0`, `s = 1` picks `d1`, and so on. Use `always_comb` with a `case`.

~~~starter
// Write the module mux4 here, from scratch.
~~~
~~~check
logic [3:0] d0 = 4'd3, d1 = 4'd7, d2 = 4'd9, d3 = 4'd12, y; logic [1:0] s;
mux4 dut(.d0(d0), .d1(d1), .d2(d2), .d3(d3), .s(s), .y(y));
initial begin
  s = 2'd0; #1 `CHECK("s=0 picks d0", y, 4'd3)
  s = 2'd1; #1 `CHECK("s=1 picks d1", y, 4'd7)
  s = 2'd2; #1 `CHECK("s=2 picks d2", y, 4'd9)
  s = 2'd3; #1 `CHECK("s=3 picks d3", y, 4'd12)
  $finish;
end
~~~
~~~solution
module mux4(input  logic [3:0] d0, d1, d2, d3,
            input  logic [1:0] s,
            output logic [3:0] y);
  always_comb
    case (s)
      2'b00: y = d0;
      2'b01: y = d1;
      2'b10: y = d2;
      2'b11: y = d3;
    endcase
endmodule
~~~
```

**Go deeper:** [Crash 1½: SystemVerilog from zero](#/m8-crash-sv/1) · [Crash 2 Step 4: muxes, decoders and timing](#/m8-crash-2/4) · [Crash 2 Step 5: always_comb and latches](#/m8-crash-2/5) · [Crash 2 Step 6: modules and testbenches](#/m8-crash-2/6)

## Step 5: Flip-flops, registers and FSMs

**A flip-flop remembers one bit.** At each **rising edge** of the clock (the moment `clk` goes 0 → 1), a **D flip-flop** copies its input D to its output Q, and holds Q steady until the next rising edge, whatever D does in between. A **latch** is different: it lets D straight through the whole time the clock is 1.

```figure
dff
A latch and a flip-flop watching the same D.
```

A **register** is several flip-flops sharing one clock. An **enable** input makes it load only when `en` is 1; otherwise it keeps its value.

```systemverilog
always_ff @(posedge clk)
  if (reset)   q <= 4'd0;   // synchronous reset: waits for the edge
  else if (en) q <= d;
```

- **`<=` (nonblocking)**: at the edge, every right-hand side is read first (old values), then all update together. `a <= b; b <= a;` swaps them. **`always_ff` uses `<=`, `always_comb` uses `=`.**
- **Asynchronous reset:** `always_ff @(posedge clk, posedge reset)` resets the moment `reset` rises, without waiting for a clock edge.

**FSM (finite state machine):** a register holding the **state** (which step of a job you're on), plus logic that picks the **next state** from the state and the inputs. At each edge the state register loads the next state.

- **Moore** machine: outputs depend only on the state (written inside the state's circle).
- **Mealy** machine: outputs depend on the state *and* the inputs (written on the arrows). It can react in the same cycle.
- **Number of flip-flops:** k states need ⌈log₂ k⌉ bits. 5 states need 3 flip-flops.
- In code: one `always_ff` for the state register, one `always_comb` for the next state, and `assign` for the outputs. Start the `always_comb` with `nextstate = state;` (stay unless an arrow says otherwise) and add a `default:` that goes to the reset state.
- **Naming the states:** `typedef enum logic [1:0] {S0, S1, S2} statetype;` makes a new type whose values are the names S0, S1, S2, stored as the 2-bit codes 00, 01, 10. Then `statetype state, nextstate;` makes two 2-bit buses of that type, and you write `state == S2` instead of `state == 2'b10`.

```figure
fsm
This machine outputs 1 after it sees 1, 0, 1. Set the input, then press Clock edge.
```

```quiz
Registers start with a = 1 and b = 2. At one rising edge this runs:

~~~systemverilog
always_ff @(posedge clk) begin
  a <= b;
  b <= a + b;
end
~~~

What are a and b after the edge?

- [ ] a = 2 and b = 4, because the second line sees the new a, which is already 2. :: That is what blocking `=` would do. With `<=`, every right side uses the values from before the edge.
- [x] a = 2 and b = 3, because both right sides use the old values, a = 1 and b = 2.
- [ ] a = 2 and b = 2, because both lines write at once, and the first one written wins. :: They don't fight: each line writes a different register. a gets old b (2), b gets old a + old b (3).
- [ ] a = 1 and b = 2, because `<=` waits until the next edge before anything changes. :: The update happens at this edge. `<=` only means "read everything first, then update together".

> With `<=`, the right sides are read first: b = 2 and a + b = 1 + 2 = 3. Then both registers update together, so a = 2 and b = 3. This is how real flip-flops behave: they all sample at the same instant.
```

```code
title: From scratch: an FSM that spots two 1s in a row
lang: sv
hint: Three states are enough: S0 (last input was 0), S1 (one 1 so far), S2 (two or more 1s). Output `y = (state == S2)`.
hint: `typedef enum logic [1:0] {S0, S1, S2} statetype; statetype state, nextstate;` then `always_ff @(posedge clk) if (reset) state <= S0; else state <= nextstate;`
hint: In `always_comb`: `case (state) S0: if (a) nextstate = S1; else nextstate = S0;` and the same shape for S1 (to S2 or S0) and S2 (stay in S2 or go to S0), then `default: nextstate = S0; endcase`
Write the Moore machine `two1s`. Inputs `clk`, `reset` (synchronous, back to the start state) and `a`. Output `y` is 1 when the last two values of `a` sampled at rising edges were both 1.

~~~starter
// Write the module two1s here, from scratch.
// Inputs: clk, reset, a.  Output: y.
~~~
~~~check
logic clk = 0, reset, a, y;
two1s dut(.clk(clk), .reset(reset), .a(a), .y(y));
always #5 clk = ~clk;
initial begin
  reset = 1; a = 1;
  @(posedge clk); #1 `CHECK("after reset y=0", y, 1'b0)
  reset = 0; a = 1;
  @(posedge clk); #1 `CHECK("one 1: y=0", y, 1'b0)
  @(posedge clk); #1 `CHECK("two 1s: y=1", y, 1'b1)
  @(posedge clk); #1 `CHECK("three 1s: still 1", y, 1'b1)
  a = 0;
  @(posedge clk); #1 `CHECK("a 0 clears it", y, 1'b0)
  a = 1;
  @(posedge clk); #1 `CHECK("1 after 0: y=0", y, 1'b0)
  a = 0;
  @(posedge clk); #1 `CHECK("1,0: y=0", y, 1'b0)
  a = 1;
  @(posedge clk); @(posedge clk); #1 `CHECK("1,1 again: y=1", y, 1'b1)
  a = 1; #2 `CHECK("Moore: y does not change between edges", y, 1'b1)
  a = 0; #2 `CHECK("Moore: input alone doesn't change y", y, 1'b1)
  $finish;
end
~~~
~~~solution
module two1s(input  logic clk, reset, a,
             output logic y);
  typedef enum logic [1:0] {S0, S1, S2} statetype;
  statetype state, nextstate;
  always_ff @(posedge clk)
    if (reset) state <= S0;
    else       state <= nextstate;
  always_comb
    case (state)
      S0:      if (a) nextstate = S1; else nextstate = S0;
      S1:      if (a) nextstate = S2; else nextstate = S0;
      S2:      if (a) nextstate = S2; else nextstate = S0;
      default: nextstate = S0;
    endcase
  assign y = (state == S2);
endmodule
~~~
```

**Go deeper:** [Crash 3 Step 1: how a circuit remembers](#/m8-crash-3/1) · [Crash 3 Step 2: clocked SystemVerilog and `<=`](#/m8-crash-3/2) · [Crash 3 Step 3: FSMs](#/m8-crash-3/3) · [Crash 3 Step 4: FSMs in code](#/m8-crash-3/4) · [Crash 8 Step 3: asynchronous reset](#/m8-crash-8/3)

## Step 6: Timing: how fast can the clock go?

**The window around the edge.** A flip-flop needs D steady for a short time **before** the edge (**tsetup**) and **after** it (**thold**). After the edge its Q is surely new by **tpcq** (clock-to-Q delay), and might start changing as early as **tccq**.

**Between two registers:** a new value leaves register 1 at the edge, passes through logic, and must reach register 2 before the next edge.

```figure
setup
Drag the sliders until it breaks. (tpcq = 50 ps, tsetup = 50 ps)
```

- **Setup rule:** Tc ≥ tpcq + tpd + tsetup. Tc is the clock period; tpd is the logic's *slowest* path. The fastest clock is f = 1 / Tc. A setup problem is fixed by slowing the clock.
- **Hold rule:** tccq + tcd ≥ thold, with tcd the logic's *fastest* path. Tc isn't in it, so a slower clock **can't** fix hold. Add delay (buffers) on the fast path.
- **Clock skew** (the clock arriving at different flip-flops at different times) makes both rules harder.
- **Metastability:** an outside input (a button) can change inside the window, and the flip-flop may hang halfway between 0 and 1 for a while. A **synchronizer** (two flip-flops in a row) gives it a whole cycle to settle.
- Units: 1 ns = 1000 ps. A period of 500 ps is 2 GHz; 1 ns is 1 GHz; 20 ns is 50 MHz (the board's clock).

```quiz
Register 1 has tpcq = 40 ps. The slowest path through the logic is tpd = 350 ps. Register 2 has tsetup = 60 ps. What is the fastest clock, in GHz? Type a number.

= 2.22
hint: First the smallest period: Tc = tpcq + tpd + tsetup.
hint: Then f = 1 / Tc. 1 / (1 ns) = 1 GHz, so 1 / (0.45 ns) = ? GHz. Round to two decimal places.

> Tc = 40 + 350 + 60 = 450 ps = 0.45 ns. f = 1 / 0.45 ns ≈ 2.22 GHz.
```

```quiz
A circuit fails its hold check. Which fix works?

- [ ] Halve the clock frequency, so that every signal has twice as long to settle before the next edge comes. :: More time per cycle helps setup. Hold compares delays from one single edge, and Tc isn't in the hold rule.
- [ ] Use faster gates on the short path, so that the new value reaches register 2 sooner after the edge. :: That makes it worse. Hold fails because the new value arrives *too soon*, while register 2 is still taking in the old one.
- [x] Add buffers (gates that just copy their input) on the short path, so the new value arrives a little later.
- [ ] Add a second flip-flop after register 2, so that it has a whole extra cycle to settle on a value. :: That is a synchronizer, the fix for metastability from an outside input. It doesn't stop a fast path inside the circuit.

> Hold rule: tccq + tcd ≥ thold. The only things you can change are the delays, so lengthen the shortest path (more tcd). Clock speed has no effect on hold.
```

**Go deeper:** [Crash 3 Step 5: setup, hold and the clock](#/m8-crash-3/5) · [Crash 2 Step 4: tpd and tcd](#/m8-crash-2/4)
