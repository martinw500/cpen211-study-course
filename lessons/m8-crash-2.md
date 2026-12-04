# Crash 2: Combinational logic and SystemVerilog from zero

```video
W4KICOSIQGs | De Morgan's Laws / Theorems | Boolean Algebra & Logic Gates · Simple Snippets · 4 min
UfZKvPQku8w | Karnaugh Maps – Simplify Boolean Expressions · Computer Science Lessons · 7 min
bs-IApefvPM | 2x1 MUX - What's a Multiplexer? (Built and Explained from 3 NAND Gates) · CircuitLab · 6 min
Hu9V0_ffp30 | How to Write a SystemVerilog TestBench (SystemVerilog Tutorial #3) · Charles Clayton · 5 min
```

This lesson covers Module 2, assuming you know none of it: how to turn a description into an equation, simplify it, draw it as gates, the standard building blocks (muxes and decoders), timing, and how to write and test it all in SystemVerilog.

## Step 1: Combinational logic and Boolean equations

A circuit is **combinational** when its outputs depend only on its inputs *right now*. No memory: same inputs, same outputs, every time. (Module 3 adds memory.)

We write such circuits as **Boolean equations**:

- `AB` means A AND B. `A + B` means A OR B. `A'` (or A with a bar) means NOT A.
- Precedence: NOT first, then AND, then OR. So `AB + C` is `(AB) + C`.

**From a truth table to an equation: sum of products (SOP).** For every row where the output is 1, write one AND term that is 1 on exactly that row (a **minterm**): a plain letter where the row has a 1, a primed letter where it has a 0. Then OR them together.

```text
 A B | Y
 0 0 | 0
 0 1 | 1    → A'B
 1 0 | 1    → AB'
 1 1 | 0
Y = A'B + AB'          (this is XOR)
```

**Product of sums (POS)** is the mirror image: one OR term per 0 row, ANDed together. Use whichever has fewer terms.

**Simplifying.** Boolean algebra has some rules ordinary algebra doesn't:

- `A + A = A`, `A · A = A`, `A + 1 = 1`, `A · 0 = 0`, `A + A' = 1`, `A · A' = 0`.
- **Combining:** `AB + AB' = A`. Two terms that differ in only one letter merge, and that letter disappears.
- **Covering:** `A + AB = A`.

**De Morgan's theorem** moves a bar across an operator, flipping it:

- `(AB)' = A' + B'`  and  `(A + B)' = A'B'`.
- In gates: a NAND is the same as an OR with bubbles on its inputs.
- Work from the outside in: `(AB + C)'` = `(AB)' · C'` = `(A' + B')C'`.

```quiz
Simplify `Y = AB'C + ABC + A'BC`. Which is the simplest equal form?

- [ ] `Y = C`, because all three terms contain C, so every other letter cancels out completely. :: Sharing C isn't enough. Y is 0 when A = 0, B = 0, C = 1 (no term covers that row), so Y can't just be C.
- [x] `Y = AC + BC`: combine `AB'C + ABC` into `AC`, and `ABC + A'BC` into `BC` (ABC can be used twice).
- [ ] `Y = AC + A'BC`, because only the first two terms differ in one letter, and the third has no partner. :: The third does have a partner: `ABC` differs from `A'BC` only in A, and a term may be reused.
- [ ] `Y = ABC`, because it is the only term that has every letter plain, so it covers the other two. :: Covering works the other way: a *shorter* term covers longer ones. ABC covers nothing else here.

> `AB'C + ABC = AC(B' + B) = AC`. Since `X + X = X`, you can copy `ABC` and also combine it with `A'BC` to get `BC`. So Y = AC + BC = C(A + B).
```

## Step 2: Karnaugh maps

A **K-map** does the simplifying visually. It's the truth table drawn as a grid, with rows and columns in **Gray code order** (00, 01, 11, 10), so neighbouring squares differ in exactly one input.

```text
          AB
        00  01  11  10
 C  0 |  0   0   0   0
    1 |  0   1   1   1          (the Y from Step 1)
```

- Circle groups of neighbouring 1s, in sizes 1, 2, 4, 8 (rectangles only). Make them as big as possible; they may overlap.
- In a circle, any input that changes value drops out. The circle over AB = 01, 11 (with C = 1) keeps B and C: `BC`. The circle over AB = 11, 10 keeps A and C: `AC`.
- The map **wraps**: the left and right edges are neighbours (and top and bottom, on a 4×4 map).
- A **don't care** (X) is a row that can never happen. Circle it only if it makes a circle bigger.

```quiz
On a 4-input K-map, the four corner squares are all 1 and everything else is 0. What is the simplest equation? (AB is across the top and CD down the side, both in the order 00, 01, 11, 10.)

- [ ] Four separate terms, one per corner, because the corners are far apart and no two of them touch. :: The map wraps both left-right and top-bottom, so the four corners are all neighbours: one circle of four.
- [ ] `A'B'C'D' + AB'CD'`, because only the top-left and bottom-right corners lie on the same diagonal. :: Diagonals never combine on a K-map. And all four corners can join, giving a much shorter answer.
- [x] `B'D'`: the corners are A = 0 or 1 with B = 0, and C = 0 or 1 with D = 0. A and C change, so they drop out.
- [ ] `A'C'`, because the top-left corner is A = 0, C = 0, and the other corners are copies of it by wrapping. :: In the corners, A and C take both values. The inputs that stay fixed are B = 0 and D = 0.

> The corner columns are AB = 00 and 10 (B = 0 in both) and the corner rows are CD = 00 and 10 (D = 0 in both). With wrapping, they form one group of four: `B'D'`.
```

## Step 3: Gates, wires and shared buses

- Drawing a circuit from an SOP equation gives **two-level logic**: AND gates feeding one OR gate. Bubble pushing turns it into NAND-NAND, which CMOS builds cheaply.
- **Every wire must have exactly one driver.** If two gate outputs are joined and disagree, one pulls up and the other pulls down: a **short** (lots of current; `x` in simulation).
- A **tristate buffer** has an enable. When enabled it drives its input onto the wire; when disabled it **disconnects** (output `z`, "floating"). Many tristates can share one wire (a **bus**) as long as only one is enabled at a time. In SystemVerilog: `assign y = en ? a : 1'bz;`.
- On multi-bit wires (buses), `a & b` is one AND gate per bit. A **mask** picks bits: `x & 8'b0000_1111` keeps the low 4 bits and clears the rest; `|` sets bits; `^` flips them.

## Step 4: Muxes, decoders and timing

**Multiplexer (mux):** a selector. It connects one of its data inputs to the output; the **select** input says which. N inputs need log2(N) select bits.

```systemverilog
assign y = s ? d1 : d0;    // 2:1 mux: s = 1 picks d1, s = 0 picks d0
```

A mux can compute any truth table: put the inputs on the select lines and the output column on the data inputs.

**Decoder:** turns an N-bit number into 2^N wires, exactly one of which is 1 (**one-hot**). A 2:4 decoder with input `10` drives output 2 high and the others low. Decoders pick which memory row or device is active.

**Timing.** Gates take time, so outputs settle a while after inputs change.

- **tpd** (propagation delay): the *longest* time until the output is correct. Add the delays along the **longest path** (the **critical path**).
- **tcd** (contamination delay): the *shortest* time before the output might start changing. Add along the shortest path.
- To make a circuit faster, speed up a gate on the critical path. Speeding up any other gate does nothing to tpd.
- A **glitch** is a brief wrong pulse on an output when two paths have different delays. It goes away once everything settles.

```quiz
A circuit's paths from input to output pass through: path 1, two gates of 30 ps; path 2, four gates of 30 ps; path 3, one gate of 20 ps. What are tpd and tcd, if each gate's tpd and tcd are the numbers given?

- [ ] tpd = 120 ps and tcd = 120 ps, because both delays are set by the slowest path through the circuit. :: tcd is about how *soon* the output can start changing, which is the fastest path.
- [ ] tpd = 240 ps and tcd = 20 ps, because tpd adds every gate in the circuit and tcd takes the smallest gate. :: tpd follows one path (the longest), not the sum of all gates in the circuit.
- [ ] tpd = 60 ps and tcd = 20 ps, because the output is ready as soon as most of the paths have arrived. :: The output isn't correct until the *last* path has arrived: that's path 2.
- [x] tpd = 120 ps (path 2, the longest: 4 × 30) and tcd = 20 ps (path 3, the shortest).

> tpd is the critical path: 4 × 30 = 120 ps. tcd is the shortest path: 20 ps. Both matter in Module 3: tpd limits the clock speed, and tcd decides whether hold time is met.
```

## Step 5: Logic in SystemVerilog: always_comb, case, and latches

Besides `assign`, you can describe combinational logic with **`always_comb`**, which uses `if` and `case` like a program, but builds hardware:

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

- `logic [1:0] n` is a 2-wire bus. `2'd2` is the number 2 written in 2 bits; `7'b100_0000` is 7 binary bits (`_` is just for reading).
- Inside `always_comb`, use `=`. The lines run in order and the last value set wins.
- An `if`/`else` becomes a mux. A `case` becomes a truth table.
- **Inferred latch (a classic bug):** if some input combination reaches no line that sets an output, the hardware must *remember* the old value, so the tool builds a memory element (a latch). That's not combinational any more. Fix: a `default` in every `case`, an `else` for every `if`, or set every output to a default value at the top.
- **Active-low** means 0 = on. The DE10-Lite's seven-segment display segments light up on a 0, so "all off" is all 1s.

```quiz
In `always_comb`, a designer writes `if (en) y = a;` with no `else`. What does this build?

- [ ] A wire from `a` to `y` that is cut when `en` is 0, so `y` floats (z) while `en` is 0. :: A floating output needs a tristate (`1'bz`). A missing `else` doesn't build one.
- [ ] An AND gate, because `y` gets `a` only when `en` is 1, which is the same as `y = en & a`. :: When `en` is 0 the code doesn't set `y` to 0. It doesn't set it at all, so it keeps its old value.
- [x] A latch: when `en` is 0 nothing sets `y`, so `y` must remember its last value, and that needs memory.
- [ ] A flip-flop clocked by `en`, so `y` takes the value of `a` on every rising edge of `en`. :: A flip-flop needs `always_ff` and an edge. This is level-sensitive memory: a latch, and a bug in `always_comb`.

> Combinational logic must give every output a value on every path. Add `else y = 0;` (or a default before the `if`) and it's a plain AND gate again.
```

## Step 6: Building from modules, and testing

**Hierarchy:** a module can contain copies (**instances**) of other modules:

```systemverilog
mux2 lo(.d0(a), .d1(b), .s(s[0]), .y(t0));   // named connections: .port(wire)
```

A **parameter** makes one module work for any width: `module mux2 #(parameter W = 8) (...)`, then `mux2 #(16) m(...)` makes a 16-bit copy.

**Testbenches.** A testbench is a SystemVerilog module with no ports, used only in simulation. It:

1. places the circuit under test (the **DUT**),
2. sets the inputs,
3. waits for the outputs to settle (`#10;` waits 10 time units),
4. compares the output with the expected value and counts errors.

```systemverilog
a = 1; b = 0; #10;
if (y !== 1'b1) errors = errors + 1;
```

- Use `!==`, not `!=`. Wires can be `x` (unknown) or `z` (floating), and `x != 1` gives `x`, which an `if` treats as false, so a broken circuit would pass.
- **Test vectors** are truth-table rows stored in a file, read with `$readmemb` and applied one per clock cycle.
- A testbench is only useful if it *fails* on a broken circuit.

```quiz
A testbench sets the inputs and checks the output on the very same line, with no `#` delay in between. The circuit has a 3-unit delay. What happens?

- [ ] The check passes, because simulation is instant and the output updates at the same moment as the inputs. :: The circuit's `#3` delay is simulated. Right after the inputs change, the output still has its old value.
- [x] The check compares the *old* output, before the circuit has reacted, so correct circuits can fail and broken ones can pass.
- [ ] The simulator waits automatically until the output has settled before it runs the comparison line. :: Nothing waits unless you write a delay. That's why testbenches put `#10;` before each check.
- [ ] The simulator stops with an error, because a value can't be read in the same time step it is written in. :: Reading in the same step is allowed. It just gives the old value, silently.

> Always wait longer than the circuit's tpd before comparing. The page's checks wait `#1` for the same reason.
```

## Recap

- Combinational = outputs depend only on current inputs.
- SOP: one AND term per 1 row, ORed. Combine terms that differ in one letter. De Morgan flips the operator and bars each term.
- K-maps: Gray order, circle 1, 2, 4, 8 neighbours, the map wraps; changing inputs drop out.
- One driver per wire; tristates let go (`z`).
- Mux = selector; decoder = one-hot. tpd = longest path; tcd = shortest path.
- `always_comb` with `=`; every output set on every path, or you get a latch.
- Testbenches wait, then compare with `!==`.
- Next: [Crash 3: Memory, clocks and FSMs](#/m8-crash-3).
