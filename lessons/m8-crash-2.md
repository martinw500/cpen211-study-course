# Crash 2: Combinational logic and SystemVerilog from zero

```video
W4KICOSIQGs | De Morgan's Laws / Theorems | Boolean Algebra & Logic Gates · Simple Snippets · 4 min
UfZKvPQku8w | Karnaugh Maps – Simplify Boolean Expressions · Computer Science Lessons · 7 min
bs-IApefvPM | 2x1 MUX - What's a Multiplexer? (Built and Explained from 3 NAND Gates) · CircuitLab · 6 min
Hu9V0_ffp30 | How to Write a SystemVerilog TestBench (SystemVerilog Tutorial #3) · Charles Clayton · 5 min
```

This lesson covers Module 2 from zero. You'll learn to turn a description into an equation, make it shorter, build it from gates, use a few standard building blocks, see why gates take time, and write and test it all in SystemVerilog. Take it one step at a time.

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

- [ ] `Y = C`, because all three terms contain C, so every other letter cancels out completely. :: Sharing C isn't enough. Y is 0 when A = 0, B = 0, C = 1 (no term covers that row), so Y can't just be C.
- [x] `Y = AC + BC`: combine `AB'C + ABC` into `AC`, and `ABC + A'BC` into `BC` (ABC can be used twice).
- [ ] `Y = AC + A'BC`, because only the first two terms differ in one letter, and the third has no partner. :: The third does have a partner: `ABC` differs from `A'BC` only in A, and a term may be reused.
- [ ] `Y = ABC`, because it is the only term that has every letter plain, so it covers the other two. :: Covering works the other way: a *shorter* term covers longer ones. ABC covers nothing else here.

> `AB'C + ABC = AC(B' + B) = AC`. Since `X + X = X`, you can copy `ABC` and also combine it with `A'BC` to get `BC`. So Y = AC + BC = C(A + B).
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

- [ ] Four separate terms, one per corner, because the corners are far apart and no two of them touch. :: The map wraps both left-right and top-bottom, so the four corners are all neighbours: one circle of four.
- [ ] `A'B'C'D' + AB'CD'`, because only the top-left and bottom-right corners lie on the same diagonal. :: Diagonals never combine on a K-map. And all four corners can join, giving a much shorter answer.
- [x] `B'D'`: in all four corners B = 0 and D = 0, while A and C change and drop out.
- [ ] `A'C'`, because the top-left corner is A = 0, C = 0, and the other corners are copies of it by wrapping. :: In the corners, A and C take both values. The inputs that stay fixed are B = 0 and D = 0.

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

As long as only one buffer is enabled at a time, nothing fights. A shared wire like this is called a **bus**. Click the enables, and turn both on with different data to see the fight:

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

**Many wires at once.** An 8-bit number travels on 8 wires, and that group of wires is also called a bus. On two 8-bit buses, `a & b` is 8 AND gates, one per bit. That lets you pick out bits with a **mask**:

- `x & 8'b0000_1111` keeps the low 4 bits and makes the top 4 bits 0. AND with 0 always gives 0, and AND with 1 keeps the bit.
- `x | mask` sets to 1 the bits where the mask has 1s.
- `x ^ mask` flips the bits where the mask has 1s.

Example: `1010_1100 & 0000_1111` = `0000_1100`.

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

**3. Timing: gates aren't instant**

Every gate takes a little time, a few picoseconds (ps), before its output follows its inputs. So when an input changes, the output is wrong for a moment, then settles.

- **tpd** (propagation delay) is how long until the output is surely right. Find the slowest path from input to output and add up its gate delays. That slowest path is the **critical path**.
- **tcd** (contamination delay) is how soon the output might *start* to change. Add up the fastest path.

Example: one path goes through 3 gates of 40 ps (120 ps), and another goes through 1 gate of 40 ps. Then tpd = 120 ps and tcd = 40 ps.

Only a faster gate on the critical path makes the circuit faster. When two paths take different times, the output can blip to a wrong value for a moment before it settles. That blip is a **glitch**.

```quiz
A circuit's paths from input to output pass through: path 1, two gates of 30 ps; path 2, four gates of 30 ps; path 3, one gate of 20 ps. What are tpd and tcd, if each gate's tpd and tcd are the numbers given?

- [ ] tpd = 120 ps and tcd = 120 ps, because both delays are set by the slowest path through the circuit. :: tcd is about how *soon* the output can start changing, which is the fastest path.
- [ ] tpd = 240 ps and tcd = 20 ps, because tpd adds every gate in the circuit and tcd takes the smallest gate. :: tpd follows one path (the longest), not the sum of all gates in the circuit.
- [ ] tpd = 60 ps and tcd = 20 ps, because the output is ready as soon as most of the paths have arrived. :: The output isn't correct until the *last* path has arrived: that's path 2.
- [x] tpd = 120 ps (path 2, the longest: 4 × 30) and tcd = 20 ps (path 3, the shortest).

> tpd is the critical path: 4 × 30 = 120 ps. tcd is the shortest path: 20 ps. Both matter in Module 3: tpd limits the clock speed, and tcd decides whether hold time is met.
```

## Step 5: Logic in SystemVerilog: always_comb, case, and latches

**What it's for.** `assign` is fine for one equation. For "if this, then that", or a whole table of cases, there's **`always_comb`**. Inside it you write `if` and `case` like a program, but the tool still builds gates from it. Nothing runs line by line on the chip.

Example: a 2-bit number `n` picks a pattern for a seven-segment display (the digit displays on the board, each made of 7 bar-shaped lights):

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

**Active-low.** The board's segments light up on a 0, not a 1. A signal like that is called **active-low**. So `7'b111_1111` means every segment is off, and the 0s in `100_0000` are the lit segments.

**The classic bug: an inferred latch.** Suppose some input value reaches no line that sets `s`. What should `s` be then? The only possible answer is "whatever it was before", and that needs memory. So the tool quietly builds a memory element (a **latch**), and the circuit isn't combinational any more. The fix is to cover every case: a `default` in every `case`, an `else` for every `if`, or a value for every output at the top of the block.

```quiz
In `always_comb`, a designer writes `if (en) y = a;` with no `else`. What does this build?

- [ ] A wire from `a` to `y` that is cut when `en` is 0, so `y` floats (z) while `en` is 0. :: A floating output needs a tristate (`1'bz`). A missing `else` doesn't build one.
- [ ] An AND gate, because `y` gets `a` only when `en` is 1, which is the same as `y = en & a`. :: When `en` is 0 the code doesn't set `y` to 0. It doesn't set it at all, so it keeps its old value.
- [x] A latch: when `en` is 0 nothing sets `y`, so `y` must remember its last value, and that needs memory.
- [ ] A flip-flop clocked by `en`, so `y` takes the value of `a` on every rising edge of `en`. :: A flip-flop needs `always_ff` and an edge. This is level-sensitive memory: a latch, and a bug in `always_comb`.

> Combinational logic must give every output a value on every path. Add `else y = 0;` (or a default before the `if`) and it's a plain AND gate again.
```

## Step 6: Building from modules, and testing

**Modules inside modules.** You build a big circuit from smaller chips. In the same way, a module can contain copies of other modules. Each copy is called an **instance**:

```systemverilog
mux2 lo(.d0(a), .d1(b), .s(s[0]), .y(t0));   // named connections: .port(wire)
```

This places one `mux2` and names it `lo`. `.d0(a)` means "connect the mux's port `d0` to my wire `a`".

A **parameter** lets one module work at any width. `module mux2 #(parameter W = 8) (...)` is 8 bits wide unless you say otherwise, and `mux2 #(16) m(...)` makes a 16-bit copy.

**Testbenches: checking your circuit automatically.** You can't look at a circuit and know it's right. A **testbench** is a module that only exists in the simulator. It tries inputs and checks the outputs for you:

1. It places the circuit being tested, called the **DUT** (device under test).
2. It sets the inputs.
3. It waits for the outputs to settle. `#10;` waits 10 time units, because gates take time (Step 4).
4. It compares the output with the right answer and counts mistakes.

```systemverilog
a = 1; b = 0; #10;
if (y !== 1'b1) errors = errors + 1;
```

- Use `!==`, not `!=`. A broken wire can be `x` (unknown) or `z` (floating). `x != 1` doesn't give "true", it gives `x`, and `if` treats that as false, so a broken circuit would pass. `!==` compares `x` and `z` exactly.
- **Test vectors**: instead of writing each check by hand, put the truth table rows in a file, read them with `$readmemb`, and apply one row per clock tick.
- A testbench is only useful if it *fails* when the circuit is wrong. Try it once on a broken circuit.

```quiz
A testbench sets the inputs and checks the output on the very same line, with no `#` delay in between. The circuit has a 3-unit delay. What happens?

- [ ] The check passes, because simulation is instant and the output updates at the same moment as the inputs. :: The circuit's `#3` delay is simulated. Right after the inputs change, the output still has its old value.
- [x] It compares the *old* output, so correct circuits can fail and broken ones can pass.
- [ ] The simulator waits automatically until the output has settled before it runs the comparison line. :: Nothing waits unless you write a delay. That's why testbenches put `#10;` before each check.
- [ ] The simulator stops with an error, because a value can't be read in the same time step it is written in. :: Reading in the same step is allowed. It just gives the old value, silently.

> Always wait longer than the circuit's tpd before comparing. The page's checks wait `#1` for the same reason.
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

A new way to write gates: `and g3(y, t, c);` is one AND gate named `g3`. The output comes first, then the inputs. `or` and `not` work the same way.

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
