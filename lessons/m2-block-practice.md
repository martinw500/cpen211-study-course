# Course practice: building blocks and timing

Questions from the course's own material, plus a few new ones, on everything in this unit: multiplexers, decoders, logic from building blocks, contamination and propagation delay, and glitches. Take your time and use the hints.

## From the textbook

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

## From the lectures

These two come from the Lecture 5 slides on multiplexers and decoders.

```code
title: From Lecture 5 (Sep 24): the mux as a lookup table
lang: sv
hint: The slide's table has one 1, on the row `A=0, B=1`, which is data input `D1`.
hint: Nest on `a` and then `b`, with the constants 0, 1, 0, 0 for `D0` to `D3`.
hint: `assign y = a ? (b ? 1'b0 : 1'b0) : (b ? 1'b1 : 1'b0);`
Slide 58 builds `Y = A'B` from a 4:1 mux with `A` and `B` on the select and constants on the data inputs. Write `slide58` the same way, using `? :` and only constants as data inputs. The starter always gives 0.

~~~starter
module slide58(input logic a, b, output logic y);
  assign y = 1'b0;
endmodule
~~~
~~~check
logic a, b, y;
slide58 dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0", y, 1'b0)
  a = 0; b = 1; #1 `CHECK("a=0 b=1", y, 1'b1)
  a = 1; b = 0; #1 `CHECK("a=1 b=0", y, 1'b0)
  a = 1; b = 1; #1 `CHECK("a=1 b=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module slide58(input logic a, b, output logic y);
  assign y = a ? (b ? 1'b0 : 1'b0) : (b ? 1'b1 : 1'b0);
endmodule
~~~
```

```quiz
From Lecture 5 (Sep 24): slide 62 makes a function by ORing two outputs of a 2:4 decoder, the outputs for `AB = 11` and `AB = 00`. That gives `Y = AB + A'B'`. Which function is this? Type its name, XOR or XNOR.

= XNOR
hint: `Y` is 1 when `A` and `B` are the same.
hint: XOR is 1 when they differ.

> `AB + A'B'` is 1 for `00` and `11`, when the inputs are equal. That is XNOR (the slide writes it as a bar over `A ⊕ B`). The two decoder outputs are minterms, so ORing them is a sum of products.
```

The next three questions use the delay module from Lecture 3 (slides 26 to 31). Its inputs go through an inverter (1), then ANDs (2 each), then an OR (4):

```figure
circuit
Lecture 3's circuit, with each gate's delay under it
ab = NOT a {delay 1}
bb = NOT b {delay 1}
cb = NOT c {delay 1}
n1 = AND ab bb cb {delay 2}
n2 = AND a bb cb {delay 2}
n3 = AND a bb c {delay 2}
y = OR n1 n2 n3 {delay 4}
out y
```

```systemverilog
module example(input logic a, b, c, output logic y);
  logic ab, bb, cb, n1, n2, n3;
  assign #1 {ab, bb, cb} = ~{a, b, c};
  assign #2 n1 = ab & bb & cb;
  assign #2 n2 = a  & bb & cb;
  assign #2 n3 = a  & bb & c;
  assign #4 y = n1 | n2 | n3;
endmodule
```

`n1` is 1 for `abc = 000`, `n2` for `100`, and `n3` for `101`. `y` is the OR of the three.

```quiz
From Lecture 3 (Sep 17), slides 27 to 31: the simulation starts with every signal unknown (`x`). At time 0 the inputs are set to `abc = 000`. At what time does `y` first become 1? Type the number.

= 7
hint: Follow the path that turns on: the inverters, then `n1`'s AND, then the OR.
hint: 1 + 2 + 4.

> `ab`, `bb` and `cb` become 1 at time 1. `n1 = ab & bb & cb` becomes 1 two units later, at 3. The OR adds 4 more, so `y` becomes 1 at time 7. Until then `y` is `x`, because the simulator does not know `n1` yet. That is the lecture's trace: `y` lags the inputs by 1 + 2 + 4 = 7.
```

```quiz
A new question based on Lecture 3's circuit: the inputs have been `abc = 000` for a long time, so `y = 1`. At time 0, `b` rises to 1 (so `abc = 010`). `y` falls to 0. At what time? Type the number.

= 7
hint: Follow the path from `b`: the inverter, then `n1`'s AND, then the OR.
hint: 1 + 2 + 4.

> `b` rises, `bb` falls after 1, `n1` falls 2 later (at 3), and `y` falls 4 later, at time 7. The other two ANDs were already 0, so nothing keeps `y` at 1.
```

```quiz
Another new question based on Lecture 3's circuit: `abc = 000` for a long time. At time 0, `a` rises to 1 (so `abc = 100`). How many times does `y` change? Type the number.

= 0
hint: `n1` turns off and `n2` turns on. Which happens first?
hint: `n2` turns on at 2, because `a` has no inverter. `n1` turns off at 1 + 2 = 3.

> `n2` rises at time 2 and `n1` falls at time 3, so the OR always sees at least one 1 and `y` stays at 1. A hand-over where the new term arrives before the old one leaves cannot glitch.
```

## New questions

```code
title: A 4-input function from a decoder
lang: sv
hint: The rows where `x` is 0, 5, 10 or 15 are the ones.
hint: The decoder `d` is already there: OR the outputs for those four rows.
hint: `assign y = d[0] | d[5] | d[10] | d[15];`
Write `mult5`: `y` is 1 when the 4-bit number `x` is 0, 5, 10 or 15. The starter has a 4:16 decoder. Use it with one OR.

~~~starter
module mult5(input logic [3:0] x, output logic y);
  logic [15:0] d;
  assign d = 16'b1 << x;
  assign y = 1'b0;
endmodule
~~~
~~~check
logic [3:0] x; logic y;
mult5 dut(.x(x), .y(y));
initial begin
  for (int i = 0; i < 16; i++) begin
    x = i[3:0]; #1
    `CHECK($sformatf("x=%0d", i), y, (i % 5 == 0))
  end
  $finish;
end
~~~
~~~solution
module mult5(input logic [3:0] x, output logic y);
  logic [15:0] d;
  assign d = 16'b1 << x;
  assign y = d[0] | d[5] | d[10] | d[15];
endmodule
~~~
```

```code
title: Majority with a 4:1 mux
lang: sv
hint: Put `a` and `b` on the select. For each pair of rows, what does the output do as `c` changes?
hint: `ab = 00` gives 0. `ab = 01` and `10` give `c`. `ab = 11` gives 1.
hint: `assign y = a ? (b ? 1'b1 : c) : (b ? c : 1'b0);`
Write `maj`: `y` is 1 when at least two of `a`, `b` and `c` are 1. Use a nested `? :` with `a` and `b` on the select and only `c`, `1'b0` or `1'b1` as the data inputs.

~~~starter
module maj(input logic a, b, c, output logic y);
  assign y = a ? (b ? 1'b1 : 1'b0) : 1'b0;
endmodule
~~~
~~~check
logic a, b, c, y;
maj dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, ((a&b) | (b&c) | (a&c)))
  end
  $finish;
end
~~~
~~~solution
module maj(input logic a, b, c, output logic y);
  assign y = a ? (b ? 1'b1 : c) : (b ? c : 1'b0);
endmodule
~~~
```

```quiz
You need a mux with 12 data inputs. How many select bits does it need at least? Type the number.

= 4
hint: `k` select bits can name `2^k` inputs. 3 bits name 8, which is too few.
hint: Try 4 bits.

> 3 bits name only 8 inputs, and 4 bits name 16. So you need 4 select bits. Four of the 16 select values would be unused.
```

Now the delay questions. Here is a new circuit, with `tpd` / `tcd` in ps: NOT 15 / 10, 2-input NAND 20 / 15, 2-input NOR 30 / 25.

```figure
circuit
Under each gate: its tpd and tcd in ps
in A B=1 C
n1 = NOT A {15, 10}
n2 = NAND n1 B {20, 15}
Y = NOR n2 C {30, 25}
out Y
```

```code
title: Bounds of a three-input circuit
lang: sv
hint: List the three paths: from `A` (NOT, NAND, NOR), from `B` (NAND, NOR) and from `C` (NOR only).
hint: `tpd` is the longest path (from `A`). `tcd` is the shortest path (from `C`, one gate).
hint: `assign tpd = NOT_P + NAND_P + NOR_P;` and `assign tcd = NOR_C;`
Complete `bounds3` for the circuit above.

~~~starter
module bounds3(output int tpd, tcd);
  localparam NOT_P = 15, NOT_C = 10;
  localparam NAND_P = 20, NAND_C = 15;
  localparam NOR_P = 30, NOR_C = 25;
  assign tpd = 0;
  assign tcd = 0;
endmodule
~~~
~~~check
int tpd, tcd;
bounds3 dut(.tpd(tpd), .tcd(tcd));
initial begin
  #1;
  `CHECK("tpd (A -> NOT -> NAND -> NOR)", tpd, 65)
  `CHECK("tcd (C -> NOR)", tcd, 25)
  $finish;
end
~~~
~~~solution
module bounds3(output int tpd, tcd);
  localparam NOT_P = 15, NOT_C = 10;
  localparam NAND_P = 20, NAND_C = 15;
  localparam NOR_P = 30, NOR_C = 25;
  assign tpd = NOT_P + NAND_P + NOR_P;
  assign tcd = NOR_C;
endmodule
~~~
```

```quiz
The circuit has `tcd = 25` ps. A friend says: "The critical path is the one from `A`, so `tcd` is the `tcd` of that path, 50 ps." What is wrong?

- [ ] Nothing. `tcd` always belongs to the critical path, the one with the most gates. :: `tcd` is the shortest time to the first change, so it belongs to the shortest path, not the critical one.
- [ ] The friend should have used the `tpd` values along the shortest path, not `tcd`. :: `tpd` is for settling, and it uses the longest path. The shortest path gives `tcd`, using its `tcd` values.
- [x] `C` reaches the output through the NOR alone, which takes 25 ps.
- [ ] The NOR gate should not be counted, because it is the last gate. :: Every gate on the path counts, including the last one.

> The output may start to change as soon as the fastest path delivers a change. `C` goes through only the NOR, so a change in `C` can move `Y` after 25 ps. The critical path from `A` is not the shortest path.
```

```quiz
Which of these circuits can blink (glitch) when **one** input changes?

- [ ] `Y = AB + BC`, whichever single input changes :: The two products share `B`, and the neighbouring 1-squares are always in a common circle, so one product stays on while the other changes.
- [x] `Y = AB + A'C`, when `A` changes with `B = 1` and `C = 1`
- [ ] `Y = AB`, a single AND gate, when `A` changes while `B` is 1 and `Y` follows `A` :: One gate has no second path to hand over to. `Y` changes cleanly (for real) from 0 to 1.
- [ ] `Y = A + B`, when `A` changes while `B = 1` and the OR gate sees both inputs :: `B` holds the OR at 1 the whole time, so `A` changing cannot move `Y`.

> With `B = 1` and `C = 1`, `Y` is 1 on both sides of the change: `AB` covers `A = 1`, and `A'C` covers `A = 0`. One product turns off while the other turns on, so there can be a gap. Adding the consensus term `BC` removes it.
```

## Recap

- A mux or decoder can build any small function. A mux uses the table as data inputs. A decoder gives one minterm per output, and you OR the ones you need.
- `N` data inputs need enough select bits to name them all (round up).
- `tpd` uses the longest path and `tcd` uses the shortest. They are different paths.
- A glitch needs two neighbouring 1s in different product terms. A consensus term closes the gap.
