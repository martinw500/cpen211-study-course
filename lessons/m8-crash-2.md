# Crash 2: Combinational logic and SystemVerilog from zero

```video
W4KICOSIQGs | De Morgan's Laws / Theorems | Boolean Algebra & Logic Gates · Simple Snippets · 4 min
UfZKvPQku8w | Karnaugh Maps – Simplify Boolean Expressions · Computer Science Lessons · 7 min
bs-IApefvPM | 2x1 MUX - What's a Multiplexer? (Built and Explained from 3 NAND Gates) · CircuitLab · 6 min
Hu9V0_ffp30 | How to Write a SystemVerilog TestBench (SystemVerilog Tutorial #3) · Charles Clayton · 5 min
```

This lesson covers Module 2 from zero. You'll learn to turn a description into an equation, make it shorter, build it from gates, use a few standard building blocks, see why gates take time, and write and test it all in SystemVerilog. Take it one step at a time.

**New to SystemVerilog code?** Do [Crash 1½: SystemVerilog from zero](#/m8-crash-sv) first. It teaches every piece of code this lesson uses, one at a time.

## Step 1: Combinational logic and Boolean equations

**What "combinational" means.** Some circuits just react: the output depends only on what the inputs are *right now*. A light switch and a bulb work like that. Switch up, light on. Switch down, light off. The circuit has no memory of what happened before. A circuit like that is called **combinational**. (Crash 3 adds circuits that remember.)

**Writing it as an equation.** We describe these circuits with **Boolean equations**. They use three operations on 0s and 1s:

- `AB` means A AND B: 1 only when both are 1.
- `A + B` means A OR B: 1 when at least one is 1.
- `A'` means NOT A: the opposite of A.

NOT happens first, then AND, then OR, just as × comes before + in normal maths. So `AB + C` means `(AB) + C`.

**From a truth table to an equation.** A truth table lists every input combination and the output for each one. To turn it into an equation:

1. Find each row where the output is 1.
2. For that row, write an AND term that is 1 on that row only. Use the plain letter where the input is 1 and the primed letter where it is 0. This term is called a **minterm**.
3. OR all those terms together.

Example: Y is 1 when exactly one of A and B is 1.

| A | B | Y | minterm for that row |
|---|---|---|---|
| 0 | 0 | 0 | |
| 0 | 1 | 1 | A'B |
| 1 | 0 | 1 | AB' |
| 1 | 1 | 0 | |

So `Y = A'B + AB'`. (This gate is called XOR.) ANDs joined by ORs like this are a **sum of products** (**SOP**).

There's also a mirror image, the **product of sums** (**POS**): one OR term for each 0 row, all ANDed together. Use whichever gives fewer terms.

**Making it shorter.** The equation you read off a truth table is usually longer than it needs to be, and every extra letter costs a gate input. The most useful rule for shrinking it is **combining**:

`AB + AB' = A`

Why it works: both terms need A = 1. One covers B = 1 and the other covers B = 0, so B doesn't matter. When two terms differ in only one letter, they merge and that letter drops out.

A few more rules. Check each one by trying A = 0 and A = 1:

- `A + A = A` and `A · A = A`
- `A + 1 = 1` and `A · 0 = 0`
- `A + A' = 1` and `A · A' = 0`
- `A + AB = A` (if A is 1, the whole thing is already 1). This one is called **covering**.

**De Morgan's theorem: moving a NOT bar.** A NOT over a whole AND can be moved onto each letter, as long as you also turn the AND into an OR. The same works with OR turning into AND:

- `(AB)' = A' + B'`. "Not both" means "at least one is not".
- `(A + B)' = A'B'`. "Not either" means "neither".

In everyday words: "not (raining AND cold)" is the same as "not raining OR not cold".

For a bigger expression, work from the outside in: `(AB + C)'` = `(AB)' · C'` = `(A' + B')C'`.

```quiz
Simplify `Y = AB'C + ABC + A'BC`. Which is the simplest equal form?

- [ ] `Y = C`: all three terms contain C, so every other letter cancels out completely. :: Sharing C isn't enough. Y is 0 when A = 0, B = 0, C = 1 (no term covers that row), so Y can't just be C.
- [x] `Y = AC + BC`: combine `AB'C + ABC` into `AC`, and reuse `ABC` with `A'BC` to get `BC`.
- [ ] `Y = AC + A'BC`: only the first two terms differ in one letter, and the third has no partner. :: The third does have a partner: `ABC` differs from `A'BC` only in A, and a term may be reused.
- [ ] `Y = ABC`: it is the only term that has every letter plain, so it covers the other two. :: Covering works the other way: a *shorter* term covers longer ones. ABC covers nothing else here.

> `AB'C + ABC = AC(B' + B) = AC`. Since `X + X = X`, you can copy `ABC` and also combine it with `A'BC` to get `BC`. So Y = AC + BC = C(A + B).
```

**Your turn: from a sentence to a circuit.** This is the whole Step 1 process in one go, and you write the code from an empty editor. The module format is the one from Crash 1, Step 4: `module name(input logic ..., output logic ...);`, then `assign`, then `endmodule`.

```code
title: From scratch: the club vote
lang: sv
hint: First the truth table. y is 1 on the rows a b c = 101, 110 and 111, and 0 on the other five.
hint: SOP: `AB'C + ABC' + ABC`. Combine the last two into `AB`, and `AB'C + ABC` into `AC`. So Y = AB + AC = A(B + C).
hint: `module vote(input logic a, b, c, output logic y);` then `assign y = a & (b | c);` then `endmodule`.
A club vote passes (y = 1) when the chair (`a`) votes yes **and** at least one of the other two members (`b`, `c`) votes yes. Write the truth table, read off the equation, simplify it, then write the module `vote` with inputs `a`, `b`, `c` and output `y`. The check tries all 8 rows.

~~~starter
// Write the module vote here, from scratch.
// Inputs: a (the chair), b, c.  Output: y.
~~~
~~~check
logic a, b, c, y;
vote dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, a & (b | c))
  end
  $finish;
end
~~~
~~~solution
module vote(input logic a, b, c, output logic y);
  assign y = a & (b | c);
endmodule
~~~
```

## Step 2: Karnaugh maps

**What it's for.** Combining needs two terms that differ in only one letter. In a long equation, those pairs are hard to spot. A **Karnaugh map** (**K-map**) draws the truth table as a grid where those pairs sit right next to each other, so you can see them.

**How the grid is laid out.** For 3 inputs, the columns are the values of AB and the rows are the values of C. Each square holds Y for that input combination. The columns go 00, 01, 11, 10, not 00, 01, 10, 11. In this order each step changes only one bit (it's called **Gray code** order), so any two squares side by side differ in exactly one input.

This is the Y from the quiz above, `Y = AB'C + ABC + A'BC`. Its three 1s are in the bottom row:

```figure
kmap
The Y from Step 1 as a K-map. Press Next to circle one group at a time.
cols AB
rows C
0 0 0 0
0 1 1 1
circle 1 1-2 | BC | Across this circle AB goes 01 → 11. A changes, so it drops out. B = 1 and C = 1 stay.
circle 1 2-3 | AC | Across this circle AB goes 11 → 10. B changes, so it drops out. A = 1 and C = 1 stay. The circles overlap on ABC, which is fine.
```

**How to read it.**

1. Circle groups of 1s that sit next to each other. A group must be a rectangle of 1, 2, 4 or 8 squares.
2. Make each group as big as you can. Groups may overlap.
3. In each group, look at one input at a time. If it changes inside the group, it drops out. If it stays the same, it stays in the term: plain if it's 1, primed if it's 0.
4. OR the terms together.

Trace it with the map. The first circle covers AB = 01 and 11 in row C = 1. A changes (0, then 1), so A drops out. B stays 1 and C stays 1, so the term is `BC`. The second circle covers AB = 11 and 10. Now B changes, while A and C stay 1, so the term is `AC`. Together, `Y = BC + AC`.

Two more rules:

- The map **wraps around**. The left and right edges are neighbours, because 00 and 10 differ in one bit. On a 4 × 4 map the top and bottom are neighbours too, so even the four corners can make one group.
- A **don't care**, written X, is an input combination that can never happen, so you don't care what Y is there. Treat an X as a 1 if it helps make a bigger group, and as a 0 if it doesn't.

```quiz
On this 4-input K-map, the four corner squares are 1 and everything else is 0. What is the simplest equation?

~~~figure
kmap
-
cols AB
rows CD
1 0 0 1
0 0 0 0
0 0 0 0
1 0 0 1
~~~

- [ ] Four separate terms, one per corner: the corners are far apart and no two of them touch. :: The map wraps both left-right and top-bottom, so the four corners are all neighbours: one circle of four.
- [ ] `A'B'C'D' + AB'CD'`: only the top-left and bottom-right corners lie on the same diagonal. :: Diagonals never combine on a K-map. And all four corners can join, giving a much shorter answer.
- [x] `B'D'`: in all four corners B = 0 and D = 0, while A and C both change, so they drop out.
- [ ] `A'C'`: the top-left corner is A = 0, C = 0, and the other corners are copies of it by wrapping. :: In the corners, A and C take both values. The inputs that stay fixed are B = 0 and D = 0.

> The corner columns are AB = 00 and 10 (B = 0 in both) and the corner rows are CD = 00 and 10 (D = 0 in both). With wrapping, they form one group of four: `B'D'`.
```

## Step 3: Gates, wires and shared buses

**From equation to gates.** An SOP equation draws straight as gates: one AND gate per term, all feeding one OR gate. This is called **two-level logic**. Here is `Y = BC + AC` from Step 2. Click the inputs:

```figure
circuit
Y = BC + AC as two-level logic
in a b=1 c=1
t1 = AND b c
t2 = AND a c
y = OR t1 t2
out y
```

(Real chips usually build this with NAND gates only. It uses fewer transistors and gives the same result, by De Morgan.)

**One driver per wire.** A wire carries one value. Suppose two gate outputs are joined, and one tries to make the wire 1 while the other makes it 0. They fight: one pulls the wire up to the supply voltage and the other pulls it down to ground. That's a **short circuit**. Lots of current flows, and the wire ends up at a voltage that is neither 0 nor 1. Simulation shows it as `x`. So every wire must have exactly one driver.

**Tristate buffers: taking turns on one wire.** Sometimes several sources *do* need to share one wire, like people sharing one phone line. A **tristate buffer** makes that safe. It has a data input and an **enable** input:

- enable = 1: it copies its data onto the wire.
- enable = 0: it lets go of the wire completely, as if unplugged. Its output is then `z`, which means "floating".

As long as only one buffer is enabled at a time, nothing fights. A wire shared like this is also called a **bus**. It's the same word as Crash 1½'s group of wires, because in a real computer the shared connection is many wires wide. Click the enables, and turn both on with different data to see the fight:

```figure
circuit
Two tristate buffers sharing one wire
in a=1 b ena=1 enb
ya = TRI a ena
yb = TRI b enb
y = WIRE ya yb
out y
```

In SystemVerilog: `assign y = en ? a : 1'bz;`.

```quiz
Two tristate buffers drive one bus wire. Buffer A is enabled and drives 1. Buffer B is enabled too and drives 0. What does the simulator show on the wire?

- [ ] `z`: two drivers that disagree cancel out and leave the wire floating with nothing on it. :: `z` means *nobody* drives the wire. Here two drivers push at once.
- [ ] `1`: a buffer that drives 1 always beats one that drives 0 when they are both enabled. :: Neither wins. One pulls up and one pulls down, so current flows straight through them.
- [x] `x`: one pulls the wire up and the other pulls it down, so it sits between 0 and 1.
- [ ] `0`: the buffer that was enabled last takes over the wire and the earlier one lets go. :: A buffer only lets go when its own enable goes to 0. Both stay on.

> Only one enable may be 1 at a time. If none is on, the wire is `z` (floating). If two disagree, it's `x` (a short circuit).
```

Now write a tristate buffer yourself, 4 bits wide. 4 bits means 4 wires side by side, written `logic [3:0]`. `4'bzzzz` lets go of all four.

```code
title: From scratch: a 4-bit tristate buffer
lang: sv
hint: One `assign` with `? :`, like the one above. Use `4'bzzzz` for "let go".
hint: When `en` is 1, `y` copies `a`. When `en` is 0, all four wires are `z`.
hint: `module tri4(input logic [3:0] a, input logic en, output logic [3:0] y);` then `assign y = en ? a : 4'bzzzz;` then `endmodule`.
Write the module `tri4` with a 4-bit input `a`, a 1-bit input `en`, and a 4-bit output `y`. When `en` = 1, `y` copies `a`. When `en` = 0, `y` lets go of the bus (`z` on every wire).

~~~starter
// Write the module tri4 here, from scratch.
// Inputs: a (4 bits), en.  Output: y (4 bits).
~~~
~~~check
logic [3:0] a, y; logic en;
tri4 dut(.a(a), .en(en), .y(y));
initial begin
  en = 1; a = 4'b1010; #1 `CHECK("en=1, a=1010", y, 4'b1010)
  a = 4'b0111; #1 `CHECK("en=1, a=0111", y, 4'b0111)
  en = 0; #1 `CHECK("en=0: let go of all four wires", y, 4'bzzzz)
  a = 4'b0000; #1 `CHECK("en=0, a=0000: still let go", y, 4'bzzzz)
  $finish;
end
~~~
~~~solution
module tri4(input logic [3:0] a, input logic en, output logic [3:0] y);
  assign y = en ? a : 4'bzzzz;
endmodule
~~~
```

**Many wires at once.** An 8-bit number travels on 8 wires, and that group of wires is also called a bus. On two 8-bit buses, `a & b` is 8 AND gates, one per bit. That lets you pick out bits with a **mask**:

- `x & 8'b0000_1111` keeps the low 4 bits and makes the top 4 bits 0. AND with 0 always gives 0, and AND with 1 keeps the bit.
- `x | mask` sets to 1 the bits where the mask has 1s.
- `x ^ mask` flips the bits where the mask has 1s.

Example: `1010_1100 & 0000_1111` = `0000_1100`.

```code
title: Masks: keep, set and flip bits
lang: sv
hint: AND with 1 keeps a bit, OR with 1 sets it, XOR with 1 flips it. Put 1s in the mask only where you want the change.
hint: Setting bit 7 needs the mask `8'b1000_0000`. Flipping the low 4 bits needs `8'b0000_1111`.
hint: `assign top_on = x | 8'b1000_0000;` and `assign flipped = x ^ 8'b0000_1111;`
`low` is done for you. Finish the other two lines. `top_on` is `x` with bit 7 (the leftmost) set to 1. `flipped` is `x` with its low 4 bits flipped and its top 4 bits kept. Example: x = `1010_1100` gives low = `0000_1100`, top_on = `1010_1100`, flipped = `1010_0011`.

~~~starter
module masks(input  logic [7:0] x,
             output logic [7:0] low, top_on, flipped);
  assign low     = x & 8'b0000_1111;   // done: keep only the low 4 bits
  assign top_on  = x;                  // set bit 7, keep the rest
  assign flipped = x;                  // flip the low 4 bits, keep the rest
endmodule
~~~
~~~check
logic [7:0] x, low, top_on, flipped;
masks dut(.x(x), .low(low), .top_on(top_on), .flipped(flipped));
initial begin
  for (int v = 0; v < 256; v += 37) begin
    x = v[7:0]; #1
    `CHECK($sformatf("x=%b: low", x), low, x & 8'h0F)
    `CHECK($sformatf("x=%b: top_on", x), top_on, x | 8'h80)
    `CHECK($sformatf("x=%b: flipped", x), flipped, x ^ 8'h0F)
  end
  $finish;
end
~~~
~~~solution
module masks(input  logic [7:0] x,
             output logic [7:0] low, top_on, flipped);
  assign low     = x & 8'b0000_1111;
  assign top_on  = x | 8'b1000_0000;
  assign flipped = x ^ 8'b0000_1111;
endmodule
~~~
```

## Step 4: Muxes, decoders and timing

Three small building blocks that come back all through the course. One at a time.

**1. The mux: a switch that picks one wire**

Think of the input button on a TV. Two things are plugged in, and the button picks which one reaches the screen. A **multiplexer** (**mux**) does the same with wires.

A 2:1 mux has two data wires `d0` and `d1`, one output `y`, and one **select** wire `s`:

- `s = 0`: `y` is joined to `d0`.
- `s = 1`: `y` is joined to `d1`.

The other data wire just isn't connected. Try it:

```figure
mux
Click s to change which input is connected.
```

In SystemVerilog it's one line: `assign y = s ? d1 : d0;`. Read it as "if s, then d1, else d0".

With more data wires you need more select wires: 4 data wires need 2 select wires, because 2 bits make 4 patterns (00, 01, 10, 11), one per data wire.

**Your turn: a 4:1 mux.** Four data inputs need two select bits, `s[1]` and `s[0]`. One way to think of it: `s[1]` picks which pair (d0/d1 or d2/d3), and `s[0]` picks within the pair. Each `? :` is one 2:1 mux, and you can put one inside another.

```code
title: A 4:1 mux with ? :
lang: sv
hint: Press Check. The starter only looks at `s[0]`, so s = 10 and 11 give the wrong input.
hint: When `s[1]` is 1 the answer comes from d2 or d3; when it's 0, from d0 or d1. Then `s[0]` chooses inside that pair.
hint: `assign y = s[1] ? (s[0] ? d3 : d2) : (s[0] ? d1 : d0);`
Fix the `assign` so that s = 0, 1, 2, 3 (binary 00, 01, 10, 11) connects d0, d1, d2, d3 to `y`.

~~~starter
module mux4(input  logic [3:0] d0, d1, d2, d3,
            input  logic [1:0] s,
            output logic [3:0] y);
  assign y = s[0] ? d1 : d0;    // only right for s = 00 and 01
endmodule
~~~
~~~check
logic [3:0] d0, d1, d2, d3, y; logic [1:0] s;
mux4 dut(.d0(d0), .d1(d1), .d2(d2), .d3(d3), .s(s), .y(y));
initial begin
  d0 = 4'd3; d1 = 4'd7; d2 = 4'd9; d3 = 4'd12;
  s = 2'b00; #1 `CHECK("s=00 picks d0 (3)", y, 4'd3)
  s = 2'b01; #1 `CHECK("s=01 picks d1 (7)", y, 4'd7)
  s = 2'b10; #1 `CHECK("s=10 picks d2 (9)", y, 4'd9)
  s = 2'b11; #1 `CHECK("s=11 picks d3 (12)", y, 4'd12)
  $finish;
end
~~~
~~~solution
module mux4(input  logic [3:0] d0, d1, d2, d3,
            input  logic [1:0] s,
            output logic [3:0] y);
  assign y = s[1] ? (s[0] ? d3 : d2) : (s[0] ? d1 : d0);
endmodule
~~~
```

**2. The decoder: a number goes in, one wire lights up**

First, what's an "N-bit number"? It's a number written in binary on N wires, one bit per wire. Two wires can show 00, 01, 10 or 11: the numbers 0 to 3. Three wires show 0 to 7. "N-bit" just says how many wires the number uses.

A **decoder** turns that number into "light up wire number so-and-so". Picture four lamps numbered 0 to 3. You send the number 2, as the bits `10`. The decoder turns on lamp 2 and keeps lamps 0, 1 and 3 off.

A 2:4 decoder has 2 input wires and 4 output wires:

| input | output that is 1 |
|---|---|
| 00 | y0 |
| 01 | y1 |
| 10 | y2 |
| 11 | y3 |

Exactly one output is 1 at a time. Inside, each output is an AND gate that spots its own input pattern. Click the inputs:

```figure
circuit
A 2:4 decoder. Click a1 and a0: exactly one output is 1.
in a1=1 a0
y0 = AND ~a1 ~a0
y1 = AND ~a1 a0
y2 = AND a1 ~a0
y3 = AND a1 a0
out y0 y1 y2 y3
```

What it's for: a memory gets an address (a number) and must switch on exactly one of its rows. Later, the processor uses one to choose which device answers. Both are a decoder.

Now build the decoder from the picture, from an empty editor. Each output is one AND gate that spots its own input pattern. `~a[1] & a[0]` is 1 only when the input is `01`.

```code
title: From scratch: a 2:4 decoder
lang: sv
hint: Four `assign` lines, one per output bit, each an AND of `a[1]` and `a[0]` with the right ones flipped.
hint: `y[0]` spots 00: `~a[1] & ~a[0]`. `y[3]` spots 11: `a[1] & a[0]`.
hint: `module dec2to4(input logic [1:0] a, output logic [3:0] y);` then `assign y[0] = ~a[1] & ~a[0];` `assign y[1] = ~a[1] & a[0];` `assign y[2] = a[1] & ~a[0];` `assign y[3] = a[1] & a[0];` then `endmodule`.
Write `dec2to4` with a 2-bit input `a` and a 4-bit output `y`. Exactly one bit of `y` is 1: bit number `a`. So `a` = `10` (2) gives `y` = `0100`.

~~~starter
// Write the module dec2to4 here, from scratch.
// Input: a (2 bits).  Output: y (4 bits).
~~~
~~~check
logic [1:0] a; logic [3:0] y;
dec2to4 dut(.a(a), .y(y));
initial begin
  a = 2'b00; #1 `CHECK("a=00 lights y[0]", y, 4'b0001)
  a = 2'b01; #1 `CHECK("a=01 lights y[1]", y, 4'b0010)
  a = 2'b10; #1 `CHECK("a=10 lights y[2]", y, 4'b0100)
  a = 2'b11; #1 `CHECK("a=11 lights y[3]", y, 4'b1000)
  $finish;
end
~~~
~~~solution
module dec2to4(input logic [1:0] a, output logic [3:0] y);
  assign y[0] = ~a[1] & ~a[0];
  assign y[1] = ~a[1] &  a[0];
  assign y[2] =  a[1] & ~a[0];
  assign y[3] =  a[1] &  a[0];
endmodule
~~~
```

**3. Timing: gates aren't instant**

Every gate takes a little time, a few picoseconds (ps), before its output follows its inputs. So when an input changes, the output is wrong for a moment, then settles.

- **tpd** (propagation delay) is how long until the output is surely right. Find the slowest path from input to output and add up its gate delays. That slowest path is the **critical path**.
- **tcd** (contamination delay) is how soon the output might *start* to change. Add up the fastest path.

Example: one path goes through 3 gates of 40 ps (120 ps), and another goes through 1 gate of 40 ps. Then tpd = 120 ps and tcd = 40 ps.

Only a faster gate on the critical path makes the circuit faster. When two paths take different times, the output can blip to a wrong value for a moment before it settles. That blip is a **glitch**.

```quiz
Every gate in this circuit is labelled with its delay. Use them for both tpd and tcd (each gate's fastest and slowest time are the same here).

~~~figure
circuit
Five gates, each with its delay written under it
n1 = NOT a {30 ps}
n2 = AND n1 b {30 ps}
n3 = NAND n2 c {30 ps}
m1 = AND c d {20 ps}
y = OR n3 m1 {30 ps}
out y
~~~

What are the circuit's tpd (propagation delay) and tcd (contamination delay)?

- [x] tpd = 120 ps and tcd = 50 ps: the slowest path starts at a, the quickest starts at c or d.
- [ ] tpd = 120 ps and tcd = 20 ps: the slowest path starts at a, and the quickest gate sets tcd. :: tcd is a whole path from an input to the output. Every path here also goes through the 30 ps OR, so the quickest is 20 + 30 = 50 ps.
- [ ] tpd = 170 ps and tcd = 50 ps: tpd adds up every gate, and tcd takes the quickest path. :: tpd follows one path, the slowest one, not every gate in the circuit. A signal only goes through the gates on its own path.
- [ ] tpd = 120 ps and tcd = 120 ps: both delays are set by the one slowest path from a. :: tcd asks how *soon* the output can start to change. That's the quickest path, not the slowest.

> List the paths and add the delays on each. a → NOT → AND → NAND → OR = 30 + 30 + 30 + 30 = 120 ps, the slowest, so tpd = 120 ps (the **critical path**). b → AND → NAND → OR = 90 ps. c → NAND → OR = 60 ps. c or d → the 20 ps AND → OR = 20 + 30 = 50 ps, the quickest, so tcd = 50 ps. Crash 3 uses both: tpd limits how fast the clock can go, and tcd matters for a timing rule called hold time.
```

## Step 5: Logic in SystemVerilog: always_comb, case, and latches

**What it's for.** `assign` is fine for one equation. For "if this, then that", or a whole table of cases, there's **`always_comb`**. Inside it you write `if` and `case` like a program, but the tool still builds gates from it. Nothing runs line by line on the chip.

**The seven-segment display.** These are the HEX digits on the DE10-Lite board (HEX0 to HEX5), which Lab 4 drives. Each digit is 7 bar-shaped LEDs called **segments**, named a to g. Each segment has its own wire. So one digit needs 7 bits, one per segment: bit 0 is a, bit 1 is b, and so on up to bit 6, which is g.

On the board's HEX pins the segments are **active-low**: a segment lights when its bit is **0**, and goes dark on a 1. The picture starts on the pattern for the digit 0, `7'b100_0000`. Only bit 6 (g, the middle bar) is 1, so it is the only dark segment. Click segments to see the bits change:

```figure
sevenseg low=1 s0=0 s1=0 s2=0 s3=0 s4=0 s5=0 s6=1
The digit 0 on an active-low display: bits g to a are 100_0000
```

Example: a 2-bit number `n` picks a pattern for the display:

```systemverilog
module seg(input logic [1:0] n, output logic [6:0] s);
  always_comb
    case (n)
      2'd0: s = 7'b100_0000;
      2'd1: s = 7'b111_1001;
      2'd2: s = 7'b010_0100;
      default: s = 7'b111_1111;   // every other input: all segments off
    endcase
endmodule
```

Reading it line by line:

- `logic [1:0] n` is a bus of 2 wires, so `n` is 0 to 3. `2'd2` is the number 2 written in 2 bits. `7'b100_0000` is 7 binary bits; the `_` is only there to help you read.
- `case (n)` is a truth table, one line per input value.
- Inside `always_comb`, use `=`. If two lines set the same output, the last one wins.
- An `if`/`else` becomes a mux.

**Reading a pattern.** The bits are written g first, a last. Since 0 means lit, `7'b111_1111` turns every segment off, and in `7'b111_1001` (the digit 1) only bits 1 and 2, segments b and c, are lit. Set those bits to 0 in the picture above to check.

**Your turn.** The digit 3 lights segments a, b, c, d and g. The bits are written in the order g f e d c b a, and 0 means lit. So 3 is `7'b011_0000`: only f and e are off.

```code
title: Add the digit 3 to the display
lang: sv
hint: Press Check. Input 3 falls into `default`, so every segment is off.
hint: Add one line before `default`: the label `2'd3`, then the pattern. Lit segments are 0.
hint: `2'd3: s = 7'b011_0000;`
This is the example module from above. Add a line so that `n` = 3 shows the digit 3.

~~~starter
module seg(input logic [1:0] n, output logic [6:0] s);
  always_comb
    case (n)
      2'd0: s = 7'b100_0000;
      2'd1: s = 7'b111_1001;
      2'd2: s = 7'b010_0100;
      default: s = 7'b111_1111;
    endcase
endmodule
~~~
~~~check
logic [1:0] n; logic [6:0] s;
seg dut(.n(n), .s(s));
initial begin
  n = 2'd0; #1 `CHECK("0", s, 7'b100_0000)
  n = 2'd1; #1 `CHECK("1", s, 7'b111_1001)
  n = 2'd2; #1 `CHECK("2", s, 7'b010_0100)
  n = 2'd3; #1 `CHECK("3 lights a, b, c, d and g", s, 7'b011_0000)
  $finish;
end
~~~
~~~solution
module seg(input logic [1:0] n, output logic [6:0] s);
  always_comb
    case (n)
      2'd0: s = 7'b100_0000;
      2'd1: s = 7'b111_1001;
      2'd2: s = 7'b010_0100;
      2'd3: s = 7'b011_0000;
      default: s = 7'b111_1111;
    endcase
endmodule
~~~
```

**The classic bug: an inferred latch.** Suppose some input value reaches no line that sets `s`. What should `s` be then? The only possible answer is "whatever it was before", and that needs memory. So the tool quietly builds a memory element (a **latch**), and the circuit isn't combinational any more. The fix is to cover every case: a `default` in every `case`, an `else` for every `if`, or a value for every output at the top of the block.

```quiz
In `always_comb`, a designer writes `if (en) y = a;` with no `else`. What does this build?

- [ ] A wire from `a` to `y` that is cut when `en` is 0, so `y` floats (z) while `en` is 0. :: A floating output needs a tristate (`1'bz`). A missing `else` doesn't build one.
- [ ] An AND gate, because `y` gets `a` only when `en` is 1, which is the same as `y = en & a`. :: When `en` is 0 the code doesn't set `y` to 0. It doesn't set it at all, so it keeps its old value.
- [x] A latch: when `en` is 0 nothing sets `y`, so the hardware must remember its last value.
- [ ] A flip-flop clocked by `en`, so `y` takes the value of `a` on every rising edge of `en`. :: A flip-flop needs `always_ff` and an edge. This is level-sensitive memory: a latch, and a bug in `always_comb`.

> Combinational logic must give every output a value on every path. Add `else y = 0;` (or a default before the `if`) and it's a plain AND gate again.
```

Now fix one. The check sets `en` = 1, then `en` = 0, and looks at whether `y` still remembers the old `a`.

```code
title: Fix the latch
lang: sv
hint: Press Check. With `en` = 0 nothing sets `y`, so it keeps the last value: a latch.
hint: Give `y` a value on the other path too: an `else`.
hint: `if (en) y = a; else y = 4'b0000;`
When `en` is 1, `y` copies `a`. When `en` is 0, `y` must be 0. Change the block so it is plain combinational logic.

~~~starter
module pass_or_zero(input  logic       en,
                    input  logic [3:0] a,
                    output logic [3:0] y);
  always_comb
    if (en) y = a;
endmodule
~~~
~~~check
logic en; logic [3:0] a, y;
pass_or_zero dut(.en(en), .a(a), .y(y));
initial begin
  en = 1; a = 4'd5; #1 `CHECK("en=1, a=5", y, 4'd5)
  en = 0; #1 `CHECK("en=0 gives 0 (not the old 5)", y, 4'd0)
  a = 4'd9; #1 `CHECK("en=0, a=9 still gives 0", y, 4'd0)
  en = 1; #1 `CHECK("en=1, a=9", y, 4'd9)
  $finish;
end
~~~
~~~solution
module pass_or_zero(input  logic       en,
                    input  logic [3:0] a,
                    output logic [3:0] y);
  always_comb
    if (en) y = a;
    else    y = 4'b0000;
endmodule
~~~
```

## Step 6: Building from modules, and testing

**What it's for.** On a breadboard you build a big circuit by plugging in chips you already have. SystemVerilog works the same way. You write a small module once, then put copies of it inside a bigger module. Each copy is called an **instance**. You'll see this in every lab from Lab 4 on, and in all the textbook's processor code.

**The chip we'll copy.** Here is a 4-bit 2:1 mux written as its own module. It has three inputs, `d0`, `d1` and `s`, and one output, `y`. These names are its **ports**: the pins of the chip.

```systemverilog
module mux2(input  logic [3:0] d0, d1,
            input  logic       s,
            output logic [3:0] y);
  assign y = s ? d1 : d0;
endmodule
```

**A bigger module that uses two copies.** `pick3` chooses one of three 4-bit inputs `a`, `b`, `c`. The first copy picks `a` or `b`. The second copy picks between that result and `c`. A wire `t` inside `pick3` joins the two copies:

```figure
circuit
pick3: two copies of mux2, joined by the wire t
t = MUX2 a b s0 {first}
y = MUX2 t c s1 {second}
label s0 "s[0]"
label s1 "s[1]"
out y
```

```systemverilog
module pick3(input  logic [3:0] a, b, c,
             input  logic [1:0] s,
             output logic [3:0] y);
  logic [3:0] t;                                   // the wire between the two copies
  mux2 first (.d0(a), .d1(b), .s(s[0]), .y(t));    // copy 1
  mux2 second(.d0(t), .d1(c), .s(s[1]), .y(y));    // copy 2
endmodule
```

**Reading one instance line, piece by piece:**

| Piece | What it means |
|---|---|
| `mux2` | which module to copy: the type of chip |
| `first` | this copy's own name. Pick any name, but two copies need different names |
| `.d0(a)` | plug the copy's pin `d0` into the wire `a` of `pick3` |
| `.s(s[0])` | plug its pin `s` into bit 0 of `pick3`'s bus `s` |
| `.y(t)` | the copy's output drives the wire `t` |

The name after the dot is always the **chip's** pin. The name in brackets is always a wire of the module you're writing. They are allowed to be the same word: `.s(s)` is very common.

**A trace.** Say `a` = 1, `b` = 4, `c` = 9 and `s` = `01`. Copy `first` sees `s[0]` = 1, so it passes `b`: `t` = 4. Copy `second` sees `s[1]` = 0, so it passes `t`: `y` = 4.

```quiz
Same `pick3`, with `a` = 1, `b` = 4, `c` = 9, but now `s` = `10`. What is `y`?

= 9
hint: Do copy `first` on its own: which bit of `s` does it look at, and is that bit 0 or 1?
hint: `s[0]` = 0, so `first` passes `a` and `t` = 1. Now copy `second` looks at `s[1]`.

> `s` = `10` means `s[1]` = 1 and `s[0]` = 0. Copy `first` passes `a`, so `t` = 1. Copy `second` has its select at 1, so it passes `c`: `y` = 9. With `s[1]` = 1 the answer is `c` whatever `t` is.
```

**Your turn: one instance.** An `and2` chip is given. `and3` should AND three inputs, using two `and2` copies: the first ANDs `a` and `b` into the wire `t`, and the second ANDs `t` with `c`. The first copy is written. Write the second.

```figure
circuit
and3: two copies of and2, joined by the wire t
t = AND a b {g1}
y = AND t c {g2}
out y
```

```code
title: Finish and3 from two and2 copies
lang: sv
hint: Press Check. Nothing drives `y` yet, so it's `z`, not a number.
hint: Copy the line of `g1`, give it a new name such as `g2`, and change what goes into each pin: `t` and `c` in, `y` out.
hint: `and2 g2(.a(t), .b(c), .y(y));`
~~~starter
module and2(input logic a, b, output logic y);
  assign y = a & b;
endmodule

module and3(input logic a, b, c, output logic y);
  logic t;                         // the wire between the two copies
  and2 g1(.a(a), .b(b), .y(t));    // copy 1: t = a & b
  // copy 2 here: y = t & c
endmodule
~~~
~~~check
logic a, b, c, y;
and3 dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, 1'(a & b & c))
  end
  $finish;
end
~~~
~~~solution
module and2(input logic a, b, output logic y);
  assign y = a & b;
endmodule

module and3(input logic a, b, c, output logic y);
  logic t;
  and2 g1(.a(a), .b(b), .y(t));
  and2 g2(.a(t), .b(c), .y(y));
endmodule
~~~
```

**Your turn: build a big mux from small ones.** The `mux2` module is given. Write `mux4` underneath it, with no `? :` of your own: place three `mux2` instances. Two of them pick within each pair using `s[0]`, and the third picks between their outputs using `s[1]`. You'll need two inside wires for the middle results: declare them with `logic [3:0] lo_y, hi_y;`.

```code
title: From scratch: a 4:1 mux from three 2:1 muxes
lang: sv
hint: Three lines that each start with `mux2`. The first: `mux2 lo(.d0(d0), .d1(d1), .s(s[0]), .y(lo_y));`
hint: The second is the same for d2 and d3, into `hi_y`. The third picks between `lo_y` and `hi_y` with `s[1]`, into `y`.
hint: `mux2 hi(.d0(d2), .d1(d3), .s(s[0]), .y(hi_y));` and `mux2 top(.d0(lo_y), .d1(hi_y), .s(s[1]), .y(y));`
Write the module `mux4` with the same ports as before: four 4-bit inputs `d0` to `d3`, a 2-bit select `s`, and a 4-bit output `y`.

~~~starter
module mux2(input  logic [3:0] d0, d1,
            input  logic       s,
            output logic [3:0] y);
  assign y = s ? d1 : d0;
endmodule

// Write the module mux4 here, using three mux2 instances.
~~~
~~~check
logic [3:0] d0, d1, d2, d3, y; logic [1:0] s;
mux4 dut(.d0(d0), .d1(d1), .d2(d2), .d3(d3), .s(s), .y(y));
initial begin
  d0 = 4'd1; d1 = 4'd4; d2 = 4'd10; d3 = 4'd15;
  s = 2'b00; #1 `CHECK("s=00 picks d0 (1)", y, 4'd1)
  s = 2'b01; #1 `CHECK("s=01 picks d1 (4)", y, 4'd4)
  s = 2'b10; #1 `CHECK("s=10 picks d2 (10)", y, 4'd10)
  s = 2'b11; #1 `CHECK("s=11 picks d3 (15)", y, 4'd15)
  $finish;
end
~~~
~~~solution
module mux2(input  logic [3:0] d0, d1,
            input  logic       s,
            output logic [3:0] y);
  assign y = s ? d1 : d0;
endmodule

module mux4(input  logic [3:0] d0, d1, d2, d3,
            input  logic [1:0] s,
            output logic [3:0] y);
  logic [3:0] lo_y, hi_y;
  mux2 lo (.d0(d0),   .d1(d1),   .s(s[0]), .y(lo_y));
  mux2 hi (.d0(d2),   .d1(d3),   .s(s[0]), .y(hi_y));
  mux2 top(.d0(lo_y), .d1(hi_y), .s(s[1]), .y(y));
endmodule
~~~
```

**Parameters: one module, any width.** You'll meet this in textbook and lab code. Our `mux2` is fixed at 4 bits. To get an 8-bit or a 32-bit mux you'd have to write the module again. A **parameter** avoids that: it is a number you choose when you place a copy. It is not a wire, and it can't change while the circuit runs.

```systemverilog
module mux2 #(parameter W = 8)                // W is the width, 8 unless the copy says otherwise
            (input  logic [W-1:0] d0, d1,     // W wires each: bits W-1 down to 0
             input  logic         s,
             output logic [W-1:0] y);
  assign y = s ? d1 : d0;
endmodule
```

- `mux2 #(32) pc_mux(.d0(p), .d1(q), .s(sel), .y(r));` places a 32-bit copy. The `#(32)` sets `W` = 32 for this copy only.
- `mux2 small(...);` with no `#` gets the default, `W` = 8.

**Testbenches: checking your circuit automatically.** You can't look at a circuit and know it's right. A **testbench** is a module that only exists in the simulator. It is never built into gates. It plays the person at the switches: it sets the inputs, waits, and checks the outputs for you. The circuit being tested is called the **DUT** (device under test).

Here is a complete testbench for a 2-input AND gate, `and2`, checking two of its rows:

```systemverilog
module tb;                              // no pins: nothing is outside the test bench
  logic a, b, y;                        // wires to plug into the DUT
  int errors = 0;                       // a counter (a plain number, simulation only)

  and2 dut(.a(a), .b(b), .y(y));        // place the DUT, named dut

  initial begin                         // runs once, top to bottom, from time 0
    a = 1; b = 1; #10;                  // set a row, then wait 10 time units
    if (y !== 1'b1) errors = errors + 1;
    a = 1; b = 0; #10;
    if (y !== 1'b0) errors = errors + 1;
    $display("errors = %0d", errors);   // print the count
  end
endmodule
```

Reading the new pieces:

| Piece | What it means |
|---|---|
| `module tb;` | a module with no pins. It *is* the whole test bench |
| `int errors = 0;` | an `int` is a plain whole number, like in a program. It only exists in simulation |
| `initial begin ... end` | the one place where lines **do** run in order, top to bottom, once, starting at time 0. `begin` and `end` group the lines |
| `#10;` | wait 10 time units. Gates take time (Step 4), so let the output settle before you look |
| `if (y !== 1'b1) ...` | if `y` is not exactly 1, count an error |
| `$display("...", errors)` | print a line. `%0d` is replaced by the number |

Why `!==` and not `!=`? A broken wire can be `x` (unknown) or `z` (floating). `y != 1` with `y` = `x` gives `x`, not "true", and `if` treats that as false, so a broken circuit would pass. `!==` compares exactly, `x` and `z` included.

**A loop instead of one block per row.** With 3 inputs there are 8 rows. A `for` loop counts `i` = 0, 1, ... 7 and does one row each time round:

```systemverilog
for (int i = 0; i < 8; i++) begin      // i = 0, then 1, ... up to 7
  {a, b, c} = i[2:0];                  // the 3 bits of i become the 3 inputs
  #10;
  if (y !== (a & b & c)) errors = errors + 1;
end
```

`i++` means "add 1 to `i`". With `i` = 5 = `101`, the line `{a, b, c} = i[2:0];` sets a = 1, b = 0, c = 1. So the loop visits every row of the truth table in order.

A testbench is only useful if it *fails* when the circuit is wrong, so try it once on a broken circuit.

```quiz
A testbench sets the inputs and checks the output on the very same line, with no `#` delay in between. The circuit has a 3-unit delay. What happens?

- [ ] The check passes, because simulation is instant and the output updates at the same moment as the inputs. :: The circuit's `#3` delay is simulated. Right after the inputs change, the output still has its old value.
- [x] It compares the *old* output, from before the change, so good circuits can fail and broken ones pass.
- [ ] The simulator waits automatically until the output has settled before it runs the comparison line. :: Nothing waits unless you write a delay. That's why testbenches put `#10;` before each check.
- [ ] The simulator stops with an error, because a value can't be read in the same time step it is written in. :: Reading in the same step is allowed. It just gives the old value, silently.

> Always wait longer than the circuit's tpd before comparing. The page's checks wait `#1` for the same reason.
```

**Your turn: write a testbench.** Now you are the checker. The DUT `mux2` is given. Write the testbench module `tb` from scratch, the same way as the `and2` example above:

1. Declare the signals: `logic d0, d1, s, y;` and a counter `int errors = 0;`.
2. Place the DUT and call the instance `dut`: `mux2 dut(.d0(d0), .d1(d1), .s(s), .y(y));`
3. In an `initial` block, set the inputs for one row, wait `#10;`, and compare `y` with what it should be, using `!==`. Add 1 to `errors` when it's wrong.
4. Do that for all 8 rows (3 inputs, so 2³ = 8).

The given `mux2` has two things you haven't seen in a module: `#(parameter BAD = 8)` lets the page make broken copies of it (parameters are explained just after this exercise, and you don't need them here), and `assign #3 y = ...` makes `y` change 3 time units after the inputs, like a real gate's delay. That is why your testbench has to wait.

How the page tests *your* testbench: it runs it on a correct `mux2`, where it must count 0 errors. Then it runs it on 8 broken copies, each wrong on one row, where it must count at least 1. Don't use `$finish`: the page stops the simulation itself.

```code
title: From scratch: a self-checking testbench
lang: sv
hint: Press Check once with the empty `tb`. The message says what the page couldn't find.
hint: One row looks like `s = 0; d1 = 0; d0 = 1; #10; if (y !== 1'b1) errors = errors + 1;`. When s = 0, y should be d0; when s = 1, y should be d1.
hint: A loop saves typing: `for (int i = 0; i < 8; i++) begin {s, d1, d0} = i[2:0]; #10; if (y !== (s ? d1 : d0)) errors = errors + 1; end`
Write `tb`: it checks every row of `mux2` and counts the wrong ones in `errors`.

~~~starter
module mux2 #(parameter BAD = 8)(input logic d0, d1, s, output logic y);
  logic good;
  assign good = s ? d1 : d0;
  assign #3 y = (BAD == {s, d1, d0}) ? ~good : good;   // BAD picks one row to get wrong
endmodule

module tb;
  // your testbench
endmodule
~~~
~~~check
tb t_ok();
wire dut_found = t_ok.dut.y;  // no such wire if the DUT instance is not called dut
for (genvar i = 0; i < 8; i++) begin : g
  tb t();
  defparam t.dut.BAD = i;
  final `CHECK_TRUE($sformatf("catches a wrong y at s=%b d1=%b d0=%b", i[2], i[1], i[0]), t.errors > 0, "your testbench reported no error when y was wrong on this row. Does it check this row?")
end
initial #10000 $finish;
final `CHECK_TRUE("your testbench runs until the page stops it", $time >= 10000, "your testbench ended the simulation early. Delete $finish (or $stop) from it: the page stops the simulation itself.")
final `CHECK_TRUE("a correct mux gives no errors", t_ok.errors == 0, "your testbench reported errors for a correct mux. Is each expected value right, and do you wait #10 after setting the inputs?")
~~~
~~~solution
module mux2 #(parameter BAD = 8)(input logic d0, d1, s, output logic y);
  logic good;
  assign good = s ? d1 : d0;
  assign #3 y = (BAD == {s, d1, d0}) ? ~good : good;
endmodule

module tb;
  logic d0, d1, s, y;
  int errors = 0;
  mux2 dut(.d0(d0), .d1(d1), .s(s), .y(y));
  initial
    for (int i = 0; i < 8; i++) begin
      {s, d1, d0} = i[2:0];
      #10;
      if (y !== (s ? d1 : d0)) begin
        $display("row s=%b d1=%b d0=%b failed: y=%b", s, d1, d0, y);
        errors = errors + 1;
      end
    end
endmodule
~~~
```

**Test vectors.** In the loop above, the right answer was a formula (`a & b & c`). Often there is no simple formula, only the truth table. A **test vector** is one row of the truth table packed into one number: the inputs, then the outputs it should give.

The circuit for this exercise is a **full adder** (Crash 4 builds one): it adds three 1-bit inputs `a`, `b` and `cin`, and gives the answer as a 2-bit number, `cout s`. For example, 1 + 0 + 1 = 2 = `10`, so the row a = 1, b = 0, cin = 1 should give cout = 1 and s = 0. Its vector is the inputs `101` followed by the outputs `10`: `101_10`.

The testbench keeps the 8 vectors in an **array**, a numbered list of values:

| Piece | What it means |
|---|---|
| `logic [4:0] tv [0:7]` | a list called `tv` with 8 items, numbered 0 to 7, each 5 bits wide |
| `'{5'b000_00, 5'b001_01, ...}` | the starting values of the list, item 0 first |
| `tv[i]` | item number `i` of the list |
| `{a, b, cin, coute, se} = tv[i];` | splits item `i`: the first 3 bits go into the inputs, the last 2 into `coute` and `se`, the outputs it *should* give |
| `if (s !== se \|\| cout !== coute)` | `\|\|` means "or" between two conditions: count an error if either output is wrong |

In the labs the vectors live in a file and `$readmemb("fa.tv", tv);` loads them into the array. The page has no files, so here they're written straight into the array. The loop is the same either way.

```code
title: A test vector testbench for a full adder
lang: sv
hint: Work out each row's expected `cout s`: the sum a + b + cin as a 2-bit number. 0 ones gives `00`, 1 one gives `01`, 2 ones give `10`, 3 ones give `11`.
hint: So the 8 vectors are `000_00`, `001_01`, `010_01`, `011_10`, `100_01`, `101_10`, `110_10`, `111_11`.
hint: The loop: `for (int i = 0; i < 8; i++) begin {a, b, cin, coute, se} = tv[i]; #10; if (s !== se || cout !== coute) errors = errors + 1; end`
Complete `tb`. Fill in the expected `cout s` pairs (the starter has `00` everywhere), and write the loop that checks both outputs. The page runs it on a correct full adder and on 16 broken ones: for each row, one with a wrong `s` and one with a wrong `cout`.

~~~starter
module fulladder #(parameter BADS = 8, BADC = 8)(input logic a, b, cin, output logic s, cout);
  logic gs, gc;
  assign gs = a ^ b ^ cin;
  assign gc = (a & b) | (a & cin) | (b & cin);
  assign s    = (BADS == {a, b, cin}) ? ~gs : gs;
  assign cout = (BADC == {a, b, cin}) ? ~gc : gc;
endmodule

module tb;
  logic a, b, cin, s, cout, se, coute;
  logic [4:0] tv [0:7] = '{5'b000_00, 5'b001_00, 5'b010_00, 5'b011_00,
                           5'b100_00, 5'b101_00, 5'b110_00, 5'b111_00};
  int errors = 0;
  fulladder dut(.a(a), .b(b), .cin(cin), .s(s), .cout(cout));
  initial begin
    // loop over the 8 vectors
  end
endmodule
~~~
~~~check
tb t_ok();
wire dut_found = t_ok.dut.s;  // no such wire if the DUT instance is not called dut
wire [7:0] caught_s, caught_c;
for (genvar i = 0; i < 8; i++) begin : g
  tb ts();
  defparam ts.dut.BADS = i;
  assign caught_s[i] = ts.errors > 0;
  tb tc();
  defparam tc.dut.BADC = i;
  assign caught_c[i] = tc.errors > 0;
end
initial #10000 $finish;
final `CHECK_TRUE("your testbench runs until the page stops it", $time >= 10000, "your testbench ended the simulation early. Delete $finish (or $stop) from it: the page stops the simulation itself.")
final begin
  `CHECK_TRUE("a correct full adder gives no errors", t_ok.errors == 0, "your testbench reported errors for a correct full adder. Check the 8 expected pairs.")
  `CHECK_TRUE("catches a wrong s on every row", caught_s === 8'hFF, $sformatf("rows where a wrong s went unnoticed (1 = missed, row 111 on the left): %b", ~caught_s))
  `CHECK_TRUE("catches a wrong cout on every row", caught_c === 8'hFF, $sformatf("rows where a wrong cout went unnoticed (1 = missed, row 111 on the left): %b. Does your loop compare cout too?", ~caught_c))
end
~~~
~~~solution
module fulladder #(parameter BADS = 8, BADC = 8)(input logic a, b, cin, output logic s, cout);
  logic gs, gc;
  assign gs = a ^ b ^ cin;
  assign gc = (a & b) | (a & cin) | (b & cin);
  assign s    = (BADS == {a, b, cin}) ? ~gs : gs;
  assign cout = (BADC == {a, b, cin}) ? ~gc : gc;
endmodule

module tb;
  logic a, b, cin, s, cout, se, coute;
  logic [4:0] tv [0:7] = '{5'b000_00, 5'b001_01, 5'b010_01, 5'b011_10,
                           5'b100_01, 5'b101_10, 5'b110_10, 5'b111_11};
  int errors = 0;
  fulladder dut(.a(a), .b(b), .cin(cin), .s(s), .cout(cout));
  initial begin
    for (int i = 0; i < 8; i++) begin
      {a, b, cin, coute, se} = tv[i];
      #10;
      if (s !== se || cout !== coute) errors = errors + 1;
    end
  end
endmodule
~~~
```

## Step 7: Test yourself with textbook questions

These come from your textbook (DDCA) unless the label says otherwise. Try each one before you open a hint. If you get most of them, move on to the next Crash lesson.

From DDCA Exercise 2.17: "Simplify each of the following Boolean equations." (The exercise also asks you to sketch a circuit; here the `assign` is your circuit.)

```text
(a)  Y = BC + A'B'C' + BC'
(b)  Y = (A + A'B + A'B')' + (A + B')'
(c)  Y = ABC + ABD + ABE + ACD + ACE + (A + D + E)' + B'C'D + B'C'E + B'D'E' + C'D'E'
```

```code
title: From DDCA Exercise 2.17 (a) and (b)
lang: sv
hint: (a): `BC + BC' = B` by combining. Then `B + A'B'C' = B + A'C'` by the simplification theorem.
hint: (b): inside the first bar, `A + A'B + A'B'` is `A + A'(B + B') = A + A' = 1`, so its bar gives 0. The second bar: `(A + B')' = A'B`.
hint: `ex2_17a`: `b | ~a & ~c`. `ex2_17b`: `~a & b`.
Write the simplified (a) as `ex2_17a` (two products) and (b) as `ex2_17b` (one product).

~~~starter
module ex2_17a(input logic a, b, c, output logic y);
  assign y = b & c | b & ~c;
endmodule

module ex2_17b(input logic a, b, output logic y);
  assign y = ~a & ~b;
endmodule
~~~
~~~check
logic a, b, c, ya, yb;
ex2_17a da(.a(a), .b(b), .c(c), .y(ya));
ex2_17b db(.a(a), .b(b), .y(yb));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("(a) a=%b b=%b c=%b", a, b, c), ya, 1'((b & c) | (~a & ~b & ~c) | (b & ~c)))
  end
  for (int i = 0; i < 4; i++) begin
    {a, b} = i[1:0]; #1
    `CHECK($sformatf("(b) a=%b b=%b", a, b), yb, 1'(~(a | (~a & b) | (~a & ~b)) | ~(a | ~b)))
  end
  $finish;
end
~~~
~~~solution
module ex2_17a(input logic a, b, c, output logic y);
  assign y = b | ~a & ~c;
endmodule

module ex2_17b(input logic a, b, output logic y);
  assign y = ~a & b;
endmodule
~~~
```

A new way to write gates: `and g3(y, t, c);` is one AND gate named `g3`. The output comes first, then the inputs. `or` and `not` work the same way. Wires driven by gates written this way are declared with `wire` instead of `logic`. For you it means the same thing: a plain connection.

```code
title: From DDCA Exercise 2.15(a): a circuit for the simplified equation
lang: sv
hint: Exercise 2.13(a) is `Y = AC + A'B'C`. Factor out `C`: `C(A + A'B')`, and `A + A'B' = A + B'`.
hint: `Y = C(A + B')`. That is a NOT, an OR and an AND.
hint: `not g1(nb, b);` `or g2(t, a, nb);` `and g3(y, t, c);`
From DDCA Exercise 2.15: "Sketch a reasonably simple combinational circuit implementing each of the functions from Exercise 2.13." Function (a) is `Y = AC + A'B'C`. Simplify it, then build it with three gates. The starter has only the NOT gate.

~~~starter
module ex215a(input logic a, b, c, output wire y);
  wire nb, t;
  not g1(nb, b);
endmodule
~~~
~~~check
logic a, b, c; wire y;
ex215a dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, (a & c | ~a & ~b & c))
  end
  $finish;
end
~~~
~~~solution
module ex215a(input logic a, b, c, output wire y);
  wire nb, t;
  not g1(nb, b);
  or g2(t, a, nb);
  and g3(y, t, c);
endmodule
~~~
```

From DDCA Exercise 2.25 (solution in the book): "Minimize the Boolean equations from Exercise 2.24 and sketch an improved circuit with the same function."

Exercise 2.24's circuit has five AND gates feeding two OR gates. Read off the drawing, it is:

```text
Y = A'D + AC'D + AB'C + ABCD
Z = BD + AC'D
```

```code
title: From DDCA Exercise 2.25
lang: sv
hint: Draw a 4-input map for Y. Look at the squares with D = 1: how many of the eight are 1s?
hint: All eight squares with D = 1 are 1s, so `D` alone is one circle. One more 1 is left, with D = 0.
hint: `Y = D + AB'C`. Z is already as small as it gets: neither product can grow or be dropped.
Write `improved` with the minimal sum of products for both outputs. (The check can only test the function, so compare your equations with the last hint.)

~~~starter
module improved(input logic a, b, c, d, output logic y, z);
  assign y = 0;
  assign z = 0;
endmodule
~~~
~~~check
logic a, b, c, d, y, z, wy, wz;
improved dut(.a(a), .b(b), .c(c), .d(d), .y(y), .z(z));
initial begin
  for (int i = 0; i < 16; i++) begin
    {a, b, c, d} = i[3:0];
    wy = (~a & d) | (a & ~c & d) | (a & ~b & c) | (a & b & c & d);
    wz = (b & d) | (a & ~c & d);
    #1 `CHECK($sformatf("a=%b b=%b c=%b d=%b: {y, z}", a, b, c, d), {y, z}, {wy, wz})
  end
  $finish;
end
~~~
~~~solution
module improved(input logic a, b, c, d, output logic y, z);
  assign y = d | (a & ~b & c);
  assign z = (b & d) | (a & ~c & d);
endmodule
~~~
```

From DDCA Question 2.2: "Design a circuit that will tell whether a given month has 31 days in it. The month is specified by a 4-bit input A3:0. For example, if the inputs are 0001, the month is January, and if the inputs are 1100, the month is December. The circuit output Y should be HIGH only when the month specified by the inputs has 31 days in it. Write the simplified equation, and draw the circuit diagram using a minimum number of gates. (Hint: Remember to take advantage of don't cares.)"

The months with 31 days are January, March, May, July, August, October and December. Inputs 0, 13, 14 and 15 are not months, so they are don't cares.

```code
title: From DDCA Question 2.2: 31 days
lang: sv
hint: Fill the map with A3:2 across and A1:0 down. 1s at 1, 3, 5, 7, 8, 10, 12; 0s at 2, 4, 6, 9, 11; X at 0, 13, 14, 15.
hint: Months 1 to 7 have 31 days when they are odd, and months 8 to 12 when they are even. Two blocks of four: `A3'A0`, and `A3A0'` (which uses the X at 14).
hint: `assign y = ~m[3] & m[0] | m[3] & ~m[0];`
Write the module `days31`. The input `m` is the month number. The check tries months 1 to 12 only.

~~~starter
module days31(input logic [3:0] m, output logic y);
  assign y = m[0];
endmodule
~~~
~~~check
logic [3:0] m;
logic y;
logic [12:1] col = 12'b1010_1101_0101;  // month 12 down to month 1
days31 dut(.m(m), .y(y));
initial begin
  for (int i = 1; i <= 12; i++) begin
    m = i[3:0]; #1
    `CHECK($sformatf("month %0d (m=%b)", i, m), y, col[i])
  end
  $finish;
end
~~~
~~~solution
module days31(input logic [3:0] m, output logic y);
  assign y = ~m[3] & m[0] | m[3] & ~m[0];
endmodule
~~~
```

From DDCA Exercise 4.23: "Write an HDL module implementing the days-in-month function from Question 2.2." It's the same job as the question above, now with a `case`. The `default` may give 0, 13, 14 and 15 any output, but always the same one. A latch would make it depend on the month before.

```code
title: From DDCA Exercise 4.23: days in the month
lang: sv
hint: One label per month, 1 to 12, then a `default`. The labels can be decimal numbers.
hint: `y = 1'b1` for 1, 3, 5, 7, 8, 10, 12, and `1'b0` for the other months. The `default` covers 0 and 13 to 15.
hint: `8: y = 1'b1;` `9: y = 1'b0;` ... `12: y = 1'b1;` `default: y = 1'b0;`
Write `month31days` with a `case` inside `always_comb`. The starter has January to March only. The check tries months 1 to 12, then each non-month value right after a 31-day month and right after a shorter one, and expects the same answer both times.

~~~starter
module month31days(input  logic [3:0] month,
                   output logic       y);
  always_comb
    case (month)
      1: y = 1'b1;
      2: y = 1'b0;
      3: y = 1'b1;
    endcase
endmodule
~~~
~~~check
logic [3:0] month; logic y, after_long, after_short;
month31days dut(.month(month), .y(y));
initial begin
  for (int m = 1; m <= 12; m++) begin
    month = m[3:0]; #1
    `CHECK($sformatf("month=%0d", m), y, (m == 1 || m == 3 || m == 5 || m == 7 || m == 8 || m == 10 || m == 12))
  end
  for (int v = 0; v < 16; v++) begin
    if (v >= 1 && v <= 12) continue;
    month = 4'd1; #1 month = v[3:0]; #1 after_long = y;
    month = 4'd2; #1 month = v[3:0]; #1 after_short = y;
    `CHECK_TRUE($sformatf("month=%0d (not a month) gives one answer", v),
      after_long === after_short,
      $sformatf("after January it gave %b, after February %b: the output remembers the month before (a latch)", after_long, after_short))
  end
  $finish;
end
~~~
~~~solution
module month31days(input  logic [3:0] month,
                   output logic       y);
  always_comb
    case (month)
      1:  y = 1'b1;
      2:  y = 1'b0;
      3:  y = 1'b1;
      4:  y = 1'b0;
      5:  y = 1'b1;
      6:  y = 1'b0;
      7:  y = 1'b1;
      8:  y = 1'b1;
      9:  y = 1'b0;
      10: y = 1'b1;
      11: y = 1'b0;
      12: y = 1'b1;
      default: y = 1'b0;
    endcase
endmodule
~~~
```

```quiz
From DDCA Question 2.5: "Explain why a circuit's contamination delay might be less than (instead of equal to) its propagation delay."

Pick every reason that belongs in a good answer.

- [x] The chip works over a range of temperatures and supply voltages, and the gates are slower when it is hot or the voltage is low.
- [x] There are different paths from the inputs to the output, a long (critical) one and a short one.
- [x] A gate itself has different delays for different inputs and for rising and falling outputs.
- [ ] The output is measured at two different points of the clock cycle. :: Combinational logic has no clock. Both delays are measured from the same input change.
- [ ] `tcd` counts only the first gate, while `tpd` counts the whole circuit. :: Both numbers are for the whole circuit. They differ because of the fastest and slowest cases, not because of how many gates are counted.

> Model answer: the delay is not one number. A circuit may run over a range of temperatures and voltages (for example 3 to 3.6 V), and it gets slower as it heats up or the voltage drops. It also has several paths from input to output, a critical path and a short path. And one gate can have different delays for different inputs: a NAND's output falls through two nMOS transistors in series but rises through one pMOS. So the fastest case (`tcd`) is smaller than the slowest (`tpd`).
```

## Recap

- Combinational: the output depends only on the inputs right now.
- SOP: one AND term per 1 row, all ORed. Terms that differ in one letter combine, and that letter drops out. De Morgan moves a NOT bar onto each letter and flips AND and OR.
- K-maps: Gray order, circle groups of 1, 2, 4 or 8 neighbouring 1s, the map wraps, and inputs that change inside a group drop out.
- Every wire has one driver. Tristate buffers let go (`z`) so sources can take turns.
- A mux picks one input. A decoder turns a number into one lit wire. tpd adds the slowest path, tcd the fastest.
- `always_comb` uses `=`. Set every output on every path, or you get a latch.
- A testbench waits, then compares with `!==`.
- Next: [Crash 3: Memory, clocks and FSMs](#/m8-crash-3).
