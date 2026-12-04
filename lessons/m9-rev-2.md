# Module 2 in brief: combinational logic and SystemVerilog

The core ideas of Module 2 in a few minutes: Boolean equations, schematics, K-maps, muxes and decoders, timing, `always_comb`, and testing. Each step links to the full lessons.

## Step 1: Boolean equations

- A circuit is **combinational** when its outputs depend only on its inputs right now ([From a sentence to an equation](#/m2-bool-1)).
- Notation: `AB` is AND, `A + B` is OR, `A'` is NOT. In SystemVerilog: `&`, `|`, `~`.
- **Sum of products** covers the ones: OR together one AND term (a minterm) for every row where the output is 1 ([Sum of products](#/m2-bool-2)). **Product of sums** covers the zeros instead ([Product of sums](#/m2-bool-3)).
- Boolean algebra has rules ordinary algebra doesn't: `B + B = B`, `B + BC = B` ([The rules of Boolean algebra](#/m2-bool-4)). Combining, `PA + PA' = P`, is the main tool for simplifying ([Simplifying an equation](#/m2-bool-5)).
- **De Morgan:** `(AB)' = A' + B'` and `(A + B)' = A'B'`. Flip the operator and bar every term ([De Morgan's theorem](#/m2-bool-6)).

```quiz
What is `(AB + C)'`?

- [ ] `A' + B'C'`, by putting a bar on every letter and flipping every operator in the expression. :: De Morgan works on one operator at a time from the outside in. Flipping everything at once loses the grouping.
- [ ] `A'B' + C'`, by applying De Morgan to the `AB` term first and then putting the `+` back. :: The outer `+` is the operator under the bar, so it must flip first: the result is an AND of two things.
- [x] `(A' + B')C'`: the outer `+` becomes AND, giving `(AB)'C'`, then `(AB)'` becomes `A' + B'`.
- [ ] `A'B'C'`, because a bar over a whole expression turns every one of its operators into an AND. :: A bar flips each operator it crosses: AND to OR and OR to AND. The inner AND becomes an OR.

> Outside in: `(AB + C)'` is a bar over an OR, so it becomes `(AB)' · C'`. Then `(AB)'` is a bar over an AND: `A' + B'`. Keep the parentheses: `(A' + B')C'` ([De Morgan's theorem](#/m2-bool-6)).
```

## Step 2: Schematics, bubbles and shared wires

- Every wire has exactly one driver. ANDs feeding one OR is two-level logic, a sum of products ([From an equation to a schematic](#/m2-gates-1)).
- **Bubble pushing:** a NAND is also an OR with bubbles on its inputs. So AND-OR can be drawn as NAND-NAND, which CMOS builds cheaply ([Bubble pushing](#/m2-gates-2)).
- Two outputs on one wire that disagree make a short: in simulation, `x`. A **tristate buffer** (`en ? a : 1'bz`) lets go of the wire when off, so many sources can share a bus if exactly one is on at a time ([Contention and tristates](#/m2-gates-3)).
- On buses, `a & b` is one gate per bit. `&a` squashes a bus to one bit. Masks: AND clears, OR sets, XOR flips ([Operators on whole buses](#/m2-gates-4)).

```quiz
Why can four tristate buffers share one bus wire, when four ordinary gate outputs can't?

- [x] An off tristate disconnects from the wire (z), so with exactly one on, the bus has only one driver.
- [ ] Tristate buffers have weaker outputs, so when two of them disagree neither one wins and nothing breaks. :: Two enabled tristates that disagree still short the wire. The point is that the off ones let go.
- [ ] The bus wire averages the four outputs, and a tristate buffer outputs a third voltage halfway between 0 and 1. :: z is not a middle voltage. It means "not connected", and a halfway voltage would be in the forbidden zone.
- [ ] Tristate buffers take turns automatically, each one driving the wire for a quarter of every clock cycle. :: Nothing takes turns by itself. The enables decide, and the designer must make only one of them 1.

> An ordinary gate always drives its output to 0 or 1, so two of them on one wire fight. A tristate with `en = 0` is like a switch opened: it is simply not there. The rule "one driver per wire" still holds; it is just the one that is enabled ([Contention and tristates](#/m2-gates-3)).
```

## Step 3: Karnaugh maps

- A K-map is a truth table drawn as a grid in Gray order (00, 01, 11, 10), so neighbouring squares differ in exactly one input. The edges wrap around ([Karnaugh maps](#/m2-kmap-1)).
- Circle groups of 1, 2, 4 or 8 neighbouring 1s, as big as possible. In each circle, the inputs that change drop out ([Minimizing with K-maps](#/m2-kmap-2)).
- A **don't care** (X) is a row that never happens or whose output nobody reads. Circle it only if it makes a circle bigger ([Don't cares](#/m2-kmap-3)).
- **Active-low** means 0 is "on". The DE10-Lite's seven-segment displays are active-low.

```quiz
A K-map has a don't care in one square. You draw your circles and leave that square out of all of them. What does the circuit output on that row?

- [ ] An `x`, because the circuit was told that row doesn't matter and so it drives no value at all. :: Real gates always output 0 or 1. A don't care is freedom for the designer, not an `x` in the hardware.
- [ ] It depends on the clock: the output for that row is random each time the row comes up. :: Combinational logic is not random. The equation you wrote gives one fixed value for every row.
- [ ] A 1, because don't cares are treated as 1s once the map is finished and the equation is read off. :: Only the don't cares you circle become 1s. The rest become 0s.
- [x] A 0, because no product term in your equation covers that square, so the OR of them is 0 there.

> Each don't care ends up a real value: 1 if some circle covers it, 0 if none does. You choose by circling only where it helps ([Don't cares](#/m2-kmap-3)).
```

## Step 4: Building blocks and timing

- A **mux** connects one of its inputs to the output; the select picks which. N inputs need log2(N) select bits. `assign y = s ? d1 : d0;` ([Multiplexers](#/m2-block-1)). Put a function's inputs on the select and its truth table on the data inputs, and a mux computes any function ([Logic from multiplexers](#/m2-block-2)).
- A **decoder** turns on exactly one of its 2^N outputs, the one numbered by the input (one-hot) ([Decoders](#/m2-block-3)).
- **tpd** (propagation delay) is the longest time to settle: add along the longest path (the critical path). **tcd** (contamination delay) is the earliest an output may start to change: add along the shortest path ([Contamination delay and the critical path](#/m2-block-4)).
- A **glitch** is a brief wrong pulse when two paths have different delays. An extra consensus term removes it ([Glitches](#/m2-block-5)).

```quiz
A circuit has two paths from input to output: one through gates totalling 3 ns, one totalling 5 ns. You replace a gate on the **3 ns** path with a faster one. What happens to the circuit's tpd?

- [ ] It drops, because any faster gate makes the whole circuit settle sooner by the time it saved. :: The output is settled only when the slowest path is done, and the slow path didn't change.
- [ ] It drops to the average of the two paths, because the output settles when most of the paths have finished. :: There is no averaging. The output isn't settled until the very last path has arrived.
- [x] It stays at 5 ns, because tpd is set by the longest path, and you didn't touch that one.
- [ ] It rises, because the two paths now differ more, and a bigger difference adds a glitch to the delay. :: A bigger difference can make glitches worse, but tpd is still just the longest path: 5 ns.

> tpd is the critical (longest) path. Only speeding up a gate on that path helps. Speeding up the short path changes tcd instead, which matters for hold time in Module 3 ([Contamination delay and the critical path](#/m2-block-4)).
```

## Step 5: always_comb, case and latches

- `always_comb` describes combinational logic as statements with `=`. An `if` / `else` becomes a mux. Lines run in order and the last value set wins ([always_comb and if](#/m2-proc-1)).
- `case` is a truth table in code. If some input reaches no line that sets an output, the output must remember: that is an **inferred latch**, a bug ([case statements and inferred latches](#/m2-proc-2)).
- Fix: a `default` in every `case`, an `else` on every `if` chain, or set every output to a default first.
- `casez` lets `?` match either bit, and overlapping labels give a priority: the first match wins ([casez and priority](#/m2-proc-3)).

```quiz
This block is meant to be a 3-input mux. What does it build when `sel` is 3?

~~~systemverilog
always_comb
  case (sel)
    2'd0: y = a;
    2'd1: y = b;
    2'd2: y = c;
  endcase
~~~

- [ ] `y` becomes 0, because an output with no line that sets it is always cleared to zero by default. :: Nothing clears it. With no line for 3, the code says "leave `y` as it was".
- [x] `y` keeps whatever it had before, so the tool must add a latch to remember it: a bug.
- [ ] `y` becomes `x`, and the hardware outputs a random value until `sel` changes back to 0, 1 or 2. :: The real circuit is a latch holding the last value, not a random one.
- [ ] `y` follows `a`, because when no label matches, a `case` runs its first label as a fallback. :: A `case` with no match runs nothing. That is exactly why `y` has to be remembered.

> Combinational logic must give every output a value on every path. Add `default: y = 0;` (or anything) and the latch goes away ([case statements and inferred latches](#/m2-proc-2)).
```

## Step 6: Hierarchy and testbenches

- A module can place **instances** of other modules. Named connections, `.port(wire)`, don't depend on order ([Building a module from modules](#/m2-hier-1)).
- A **parameter** is a constant chosen per copy: `mux2 #(12) m(...)` makes a 12-bit copy ([Parameterized modules](#/m2-hier-2)).
- A **testbench** is a module with no ports that drives the inputs, waits for the output to settle, and compares. Compare with `!==`, which also catches `x` and `z` ([Self-checking testbenches](#/m2-hier-3)).
- **Test vectors** are truth-table rows (inputs, then expected outputs) read from a file and applied one per clock ([Test vectors](#/m2-hier-4)).

```quiz
A testbench checks `if (y != expected) errors++;`. The circuit's output `y` is never connected, so it reads `x`. What does the testbench report?

- [x] Zero errors: `x != 1` is not true (it is `x`), so the `if` never fires and the broken circuit passes.
- [ ] One error per row, because `x` is never equal to a real expected value and so every test fails. :: That would be true with `!==`. With `!=`, comparing with `x` gives `x`, which an `if` treats as false.
- [ ] A compile error, because `!=` cannot be used on a signal whose value has not yet been set by the circuit. :: It compiles fine. That is the danger: the comparison silently gives `x`.
- [ ] Errors only on the rows that expect 1, because `x` is treated as 0 when the testbench compares it. :: `x` is not treated as 0. `!=` with an `x` gives `x`, so no row counts as an error.

> `!==` compares the four values 0, 1, `x`, `z` exactly, so `x !== 1` is 1 and the error is counted. A testbench is only good if it fails on a broken circuit, so test the testbench ([Self-checking testbenches](#/m2-hier-3)).
```

## Recap

- SOP covers the ones; POS covers the zeros. De Morgan flips the operator and bars each term, outside in.
- One driver per wire; tristates let go of a shared bus.
- K-maps circle neighbours in Gray order; don't cares are circled only when they help.
- A mux picks one input; a decoder turns on one output. tpd is the longest path, tcd the shortest.
- Every output on every path in `always_comb`, or you get a latch.
- Testbenches compare with `!==`, and must fail on a broken circuit.
- Next: [Module 3 in brief](#/m9-rev-3).
