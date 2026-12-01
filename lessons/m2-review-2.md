# Review: Module 2 mixed practice

By the end of this lesson you can spot a bad algebra step, build and push bubbles through gates, use buses with masks, reason about delays and glitches, and read and write `always_comb`, `casez` and parameterized modules. The steps follow the units, but every question is new, so each one asks you to pick the right tool.

## Step 1: Algebra

The Boolean rules differ from school algebra ([The rules of Boolean algebra](#/m2-bool-4)), and the mistakes come from using the old rules. Here is a chain of steps. Exactly one is wrong. The rules to check against: `X + X' = 1`, factoring `AB + AC = A(B + C)`, and `X + X'Y = X + Y` ([Simplifying an equation](#/m2-bool-5)).

```quiz
This question is new. A student simplifies `Y = A'BC' + A'BC + ABC` in four lines. Which line is the first wrong one?

~~~text
1.  Y = A'B(C' + C) + ABC
2.    = A'B + ABC
3.    = B(A' + AC)
4.    = B(A'C)
~~~

- [ ] Line 1, because `A'B` is not a common factor of the first two products. :: It is. Both products have A'B, and what is left in the brackets is `C' + C`.
- [ ] Line 2, because `C' + C` should give `0`, not `1`. :: `C' + C` is 1: one of the two is always true. The product `A'B · 1` is `A'B`.
- [ ] Line 3, because B cannot be pulled out of `A'B + ABC`. :: Both products contain B, so factoring it out is allowed.
- [x] Line 4, because `A' + AC` is not `A'C`.

> `A' + AC` equals `A' + C` (the rule `X + X'Y = X + Y` with X as A'), not `A'C`. A sum is not a product. The right ending is `B(A' + C) = A'B + BC`. Line 4 is the ordinary-algebra habit of "the A' just multiplies in".
```

Now do a whole simplification with a product of sums. `Y = (A + B')(A' + C)`. Multiply out all four pairs: `AA' + AC + A'B' + B'C`. `AA'` is 0 ([The rules of Boolean algebra](#/m2-bool-4)). The product `B'C` is the consensus of `AC` and `A'B'` (the letter A flips between them, and what is left is B'C), so it is redundant and can go. What remains is two products.

```code
title: Multiply out, then drop the extra
lang: sv
hint: The four products are `AA'`, `AC`, `A'B'` and `B'C`. `AA'` is always 0.
hint: `B'C` is the consensus term of `AC` and `A'B'`, so only `AC` and `A'B'` stay.
hint: `assign p = a & c;` `assign q = ~a & ~b;` `assign y = p | q;`
Write `pos_to_sop`: `y` equals `(A + B')(A' + C)`. Use `p` for the product that contains A and `q` for the product that contains A'. The check tries `y` on all 8 rows, and `p` and `q` too. The starter has the right `p` but its `q` is wrong.

~~~starter
module pos_to_sop(input logic a, b, c, output logic p, q, y);
  assign p = a & c;
  assign q = ~a & c;
  assign y = p | q;
endmodule
~~~
~~~check
logic a, b, c, p, q, y;
pos_to_sop dut(.a(a), .b(b), .c(c), .p(p), .q(q), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b: y", a, b, c), y, ((a | ~b) & (~a | c)))
    `CHECK($sformatf("a=%b b=%b c=%b: p", a, b, c), p, (a & c))
    `CHECK($sformatf("a=%b b=%b c=%b: q", a, b, c), q, (~a & ~b))
  end
  $finish;
end
~~~
~~~solution
module pos_to_sop(input logic a, b, c, output logic p, q, y);
  assign p = a & c;
  assign q = ~a & ~b;
  assign y = p | q;
endmodule
~~~
```

Next, De Morgan ([De Morgan's theorem](#/m2-bool-6)): break the bar over a group, flip AND and OR, and put a bar on each piece. Worked: `(AB' + C')' = (AB')' · C'' = (A' + B) · C = A'C + BC`. The bar over `C'` gives `C'' = C`, and the last step multiplies out.

```code
title: Remove the long bar
lang: sv
hint: Break the first bar: `(AB')' · (C')'`. Then `(AB')'` is `A' + B` and `(C')'` is `C`.
hint: `(A' + B) · C` multiplies out to `A'C + BC`: two products.
hint: `assign p1 = ~a & c;` `assign p2 = b & c;` `assign y = p1 | p2;`
Write `no_bar`: `y` equals `(AB' + C')'`, written as a sum of products with no bar over a group. The first product, `p1`, is the one with A'. The second, `p2`, is the one without it. The check tries all 8 rows. The starter keeps the pieces but just puts a bar over them.

~~~starter
module no_bar(input logic a, b, c, output logic p1, p2, y);
  assign p1 = a & ~b;
  assign p2 = ~c;
  assign y = ~(p1 | p2);
endmodule
~~~
~~~check
logic a, b, c, p1, p2, y;
no_bar dut(.a(a), .b(b), .c(c), .p1(p1), .p2(p2), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b: y", a, b, c), y, ~((a & ~b) | ~c))
    `CHECK($sformatf("a=%b b=%b c=%b: p1", a, b, c), p1, (~a & c))
    `CHECK($sformatf("a=%b b=%b c=%b: p2", a, b, c), p2, (b & c))
  end
  $finish;
end
~~~
~~~solution
module no_bar(input logic a, b, c, output logic p1, p2, y);
  assign p1 = ~a & c;
  assign p2 = b & c;
  assign y = p1 | p2;
endmodule
~~~
```

## Step 2: Gates and wires

A NAND with its output bubble moved to the inputs is an OR ([Bubble pushing and NAND-only circuits](#/m2-gates-2)). The same trick works backwards from a function with a bar on the outside. Worked: `Y = (AB)'` is a NAND. `Y = (AB + CD)'` is the OR of two ANDs with a bar on top. By De Morgan it is `(AB)' · (CD)'`: two NANDs, then an AND (not a NAND, because the outer bar is already used up).

```code
title: An AND-OR-INVERT from primitives
lang: sv
hint: `(AB + CD)'` equals `(AB)' · (CD)'`, so the first layer is two NANDs.
hint: The last gate must AND the two NAND outputs, with no bubble, as the starter's last gate has.
hint: `and g3(y, n1, n2);`
Build `y = (AB + CD)'` with primitives, output first ([Bubble pushing and NAND-only circuits](#/m2-gates-2)). The first layer's outputs are the wires `n1` and `n2`. The check also looks at them. The starter's last gate has a bubble it should not have.

~~~starter
module aoi22(input logic a, b, c, d, output wire y);
  wire n1, n2;
  nand g1(n1, a, b);
  nand g2(n2, c, d);
  nand g3(y, n1, n2);
endmodule
~~~
~~~check
logic a, b, c, d, y;
aoi22 dut(.a(a), .b(b), .c(c), .d(d), .y(y));
initial begin
  for (int i = 0; i < 16; i++) begin
    {a, b, c, d} = i[3:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b d=%b: n1", a, b, c, d), dut.n1, ~(a & b))
    `CHECK($sformatf("a=%b b=%b c=%b d=%b: n2", a, b, c, d), dut.n2, ~(c & d))
    `CHECK($sformatf("a=%b b=%b c=%b d=%b: y", a, b, c, d), y, ~((a & b) | (c & d)))
  end
  $finish;
end
~~~
~~~solution
module aoi22(input logic a, b, c, d, output wire y);
  wire n1, n2;
  nand g1(n1, a, b);
  nand g2(n2, c, d);
  and g3(y, n1, n2);
endmodule
~~~
```

Buses and masks ([Operators on whole buses](#/m2-gates-4)): `a | ~m` is 1 everywhere the mask `m` is 0 (those bits are ignored) and copies `a` where `m` is 1. Then the reduction `&` is 1 only if every bit of the result is 1. Worked: `a = 8'b1011_0110`, `m = 8'b0010_0110`. The mask has 1s at bits 5, 2 and 1, and `a` has 1s in all three, so `a | ~m` is all ones and `&(a | ~m)` is 1. With `a = 8'b1011_0010`, bit 2 is 0, so the result is 0.

```code
title: Are all the wanted bits on?
lang: sv
hint: Where `m` is 0 the bit must not matter, so make it 1: `a | ~m`.
hint: Then ask whether every bit is 1 with the reduction `&`.
hint: `assign ok = &(a | ~m);`
Write `all_on`: `ok` is 1 when every bit that is 1 in the mask `m` is also 1 in `a`. Bits where `m` is 0 do not matter. The starter ignores the mask.

~~~starter
module all_on(input logic [7:0] a, m, output logic ok);
  assign ok = &a;
endmodule
~~~
~~~check
logic [7:0] a, m;
logic ok;
all_on dut(.a(a), .m(m), .ok(ok));
int bad = 0;
string first = "";
initial begin
  a = 8'b1011_0110; m = 8'b0010_0110; #1 `CHECK("a=10110110 m=00100110", ok, 1'b1)
  a = 8'b1011_0010; m = 8'b0010_0110; #1 `CHECK("a=10110010 m=00100110", ok, 1'b0)
  a = 8'b0000_0000; m = 8'b0000_0000; #1 `CHECK("a=00000000 m=00000000 (no wanted bits)", ok, 1'b1)
  for (int j = 0; j < 4; j++) begin
    m = (j == 0) ? 8'h00 : (j == 1) ? 8'h81 : (j == 2) ? 8'h3C : 8'hFF;
    for (int i = 0; i < 256; i++) begin
      a = i[7:0]; #1
      if (ok !== ((a & m) === m)) begin
        if (bad == 0) first = $sformatf("a=%b m=%b: expected %b, got %b", a, m, ((a & m) === m), ok);
        bad++;
      end
    end
  end
  `CHECK_TRUE("1024 more (a, m) pairs", bad == 0, $sformatf("%0d pairs wrong. First: %s", bad, first))
  $finish;
end
~~~
~~~solution
module all_on(input logic [7:0] a, m, output logic ok);
  assign ok = &(a | ~m);
endmodule
~~~
```

Now contention ([Two drivers on one wire](#/m2-gates-3)). Three tristate drivers share the wire `y`:

```systemverilog
wire y;
assign y = e1 ? a : 1'bz;
assign y = e2 ? b : 1'bz;
assign y = e3 ? c : 1'bz;
```

A driver that is off lets go of the wire (`z`). Two drivers that are on and agree give that value. Two that are on and disagree make `x`. Three that are off leave `z`.

```quiz
This question is new. For which of these settings is `y` a clean 1 (not `x` and not `z`)? Select all that apply.

- [x] `e1 e2 e3 = 1 0 0` with `a = 1`, `b = 0`, `c = 0`
- [ ] `e1 e2 e3 = 1 0 1` with `a = 1`, `b = 1`, `c = 0` :: Drivers 1 and 3 are both on and disagree (1 against 0), so `y` is `x`.
- [x] `e1 e2 e3 = 0 1 1` with `a = 0`, `b = 1`, `c = 1`
- [ ] `e1 e2 e3 = 0 0 0` with `a = 1`, `b = 1`, `c = 1` :: Every driver is off. Nothing drives the wire, so it floats (`z`).
- [x] `e1 e2 e3 = 1 1 1` with `a = 1`, `b = 1`, `c = 1`

> Count only the drivers that are on. One on-driver sets the value. Several on-drivers that all give 1 also set it: nothing disagrees. Any 0 against a 1 gives `x`, and no on-driver gives `z`. Drivers that are off never matter, which is why the second setting fails only because of driver 3.
```

## Step 3: Blocks and timing

A decoder turns a binary number into one-hot wires: exactly one of them is 1 ([Decoders](#/m2-block-3)). A one-hot value is also a ready-made set of select lines for a mux ([Multiplexers](#/m2-block-1)): AND each data byte with its select wire and OR the results. `{8{d[0]}}` copies the bit `d[0]` eight times ([Sign extension](#/m1-sign-5)), so it works as an 8-bit mask. Worked: `sel = 2` gives `d = 0100`, so only the third byte survives its mask and `y = x2`.

```code
title: A mux from a decoder and masks
lang: sv
hint: Each byte needs its own select wire: `x0` goes with `d[0]`, `x1` with `d[1]`, `x2` with `d[2]` and `x3` with `d[3]`.
hint: Mask each byte with 8 copies of its select bit, then OR the four masked bytes together.
hint: `assign y = ({8{d[0]}} & x0) | ({8{d[1]}} & x1) | ({8{d[2]}} & x2) | ({8{d[3]}} & x3);`
Write the last line of `pick4`. The decoder line `d = 4'b1 << sel` is written for you. The starter uses `d[0]` for every byte, so only select 0 works.

~~~starter
module pick4(input logic [1:0] sel, input logic [7:0] x0, x1, x2, x3, output logic [7:0] y);
  logic [3:0] d;
  assign d = 4'b1 << sel;
  assign y = ({8{d[0]}} & x0) | ({8{d[0]}} & x1) | ({8{d[0]}} & x2) | ({8{d[0]}} & x3);
endmodule
~~~
~~~check
logic [1:0] sel;
logic [7:0] x0, x1, x2, x3, y;
pick4 dut(.sel(sel), .x0(x0), .x1(x1), .x2(x2), .x3(x3), .y(y));
initial begin
  x0 = 8'hA5; x1 = 8'h3C; x2 = 8'hF0; x3 = 8'h0F;
  sel = 2'd0; #1 `CHECK("sel=0", y, 8'hA5)
  sel = 2'd1; #1 `CHECK("sel=1", y, 8'h3C)
  sel = 2'd2; #1 `CHECK("sel=2", y, 8'hF0)
  sel = 2'd3; #1 `CHECK("sel=3", y, 8'h0F)
  x2 = 8'h81; #1 `CHECK("sel=3 after x2 changes", y, 8'h0F)
  sel = 2'd2; #1 `CHECK("sel=2 with x2 = 81", y, 8'h81)
  $finish;
end
~~~
~~~solution
module pick4(input logic [1:0] sel, input logic [7:0] x0, x1, x2, x3, output logic [7:0] y);
  logic [3:0] d;
  assign d = 4'b1 << sel;
  assign y = ({8{d[0]}} & x0) | ({8{d[1]}} & x1) | ({8{d[2]}} & x2) | ({8{d[3]}} & x3);
endmodule
~~~
```

Timing ([Contamination delay and the critical path](#/m2-block-4)). Every input-to-output path has a `tpd` (output certainly settled) and a `tcd` (output may already start to change). For the whole circuit, `tpd` is the **longest** path and `tcd` is the **shortest**.

```text
A ──┐
    AND (G1) ──┐
B ──┘          │
               OR3 (G2) ── Y
C ─────────────┤
D ── NOT (G3) ─┘

gate        tpd    tcd
G1  AND      30     15
G2  OR3      20     10
G3  NOT      10      5
```

```quiz
This question is new. After an input changes, `Y` may be wrong from the moment `Y` can first move until the moment it is certain to be final. For the circuit above, how many ps long is that window? Type the number.

= 40
hint: The window starts at the circuit's `tcd` (its shortest path) and ends at its `tpd` (its longest).
hint: Longest path: A or B through G1 then G2, 30 + 20 for `tpd`. Shortest path: C straight into G2, 10 for `tcd`.

> The longest path is A (or B) through G1 and G2: `tpd` = 30 + 20 = 50 ps. The shortest is C straight into G2: `tcd` = 10 ps. The paths through D take 30 for `tpd` and 15 for `tcd`, and neither is the extreme. So the output can start moving at 10 ps and is only certain at 50 ps: 40 ps of doubt. A circuit that reads `Y` must wait the full 50.
```

Glitches ([Glitches](#/m2-block-5)): a one-bit input change that moves between two squares of a K-map covered by **different** circles can make `Y` blink, even though `Y` is 1 before and after. Take `Y = A'B' + BC`:

```text
Y        AB=00  AB=01  AB=11  AB=10
C=0       1a     0      0      0
C=1       1a     1b     1b     0

a: A'B'
b: BC
```

Squares `001` and `011` are both 1 and next to each other, but `001` is only in circle `a` and `011` only in `b`. If B changes there, one AND gate turns off while the other turns on, and for a moment both may be 0.

```quiz
This question is new. For `Y = A'B' + BC` built as two AND gates feeding an OR, which single input change can make `Y` blink even though `Y` should stay at the same value?

- [ ] `A = 1`, `C = 0`, and B changes. :: `Y` is 0 on both squares, 100 and 110. A sum of products can only blink while it should stay at 1.
- [ ] `A = 0`, `B = 0`, and C changes. :: Squares 000 and 001 are in the same circle `a`, so one gate stays on throughout.
- [x] `A = 0`, `C = 1`, and B changes.
- [ ] `B = 1`, `C = 1`, and A changes. :: Squares 011 and 111 are in the same circle `b`, so that gate stays on throughout.

> The only pair of neighbouring 1s that share no circle is `001` and `011`, so B changing with A = 0 and C = 1 is the one risk. The fix is the extra product that covers both squares, A'C. Its job is to hold `Y` at 1 while the other two switch.
```

## Step 4: SystemVerilog: latches, parameters and `casez`

A latch appears when some path through an `always_comb` does not set an output ([case statements and inferred latches](#/m2-proc-2)). Check each output on each path, one at a time. Worked: in `if (go) y = 1; else z = 0;` the output `y` is set only when `go` is 1, and `z` only when `go` is 0, so both keep their old value on some path.

```quiz
This question is new. Look at this block, and think about each output separately.

~~~systemverilog
always_comb begin
  if (req) begin
    grant = 1'b1;
    code  = 2'b01;
  end else
    grant = 1'b0;
end
~~~

- [ ] Both outputs are fine, because there is an `else` branch. :: The `else` sets only `grant`. It leaves `code` alone.
- [ ] `grant` is the latch, since it is set in two places. :: Setting an output on every path is exactly what avoids a latch. `grant` is set whether `req` is 0 or 1.
- [x] `code` is a latch: when `req` is 0 it keeps its old value.
- [ ] Both are latches, because the `else` has no `begin` and `end`. :: Without `begin`/`end` the `else` has one statement, `grant = 1'b0;`, and that is fine for `grant`. It is not why anything is a latch.

> `grant` is set on both paths. `code` is set only when `req` is 1, so on the other path it holds its value: a latch. The fix is one more line, `code = 2'b00;`, in the `else`, or a default at the top of the block.
```

Parameters ([Parameterized modules](#/m2-hier-2)): a `#( )` sets the **width** of one instance, not how many copies there are. Worked: with `mux2 #(parameter width = 8)`, the instance `mux2 #(5) u(...)` has 5-bit data ports.

```quiz
This question is new. The module `mux2 #(parameter width = 8)(input logic [width-1:0] d0, d1, input logic s, output logic [width-1:0] y);` is given. You need a 24-bit 2:1 mux for `d0[23:0]`, `d1[23:0]` and `y[23:0]`. Which placements work? Select all that apply.

- [x] `mux2 #(24) m(d0, d1, s, y);`
- [ ] `mux2 m(d0, d1, s, y);` :: With no `#( )` the default `width = 8` applies. The ports are 8 bits wide, so the upper 16 bits never go through.
- [x] Three copies, `mux2 m0(d0[7:0], d1[7:0], s, y[7:0]);` and likewise for bits 15:8 and 23:16.
- [ ] `mux2 #(3) m(d0, d1, s, y);` :: The 3 is the width, so this is a 3-bit mux, not three copies.

> Either one wide instance (`#(24)`) or three default copies that share `s` and take a slice each. A parameter changes the size of one instance. It never makes more instances.
```

Last, `casez` and the order of its lines ([casez and priority](#/m2-proc-3)). The first matching label wins. When labels overlap, put the most specific one first. A memory map uses this. The address `addr` picks one of four blocks:

```text
addr     sel   block
1 1 1 1   3    reset register
1 1 ? ?   2    video
1 ? ? ?   1    input/output
else      0    memory
```

Trace `addr = 1110`. `1111` does not match (the last bit differs). `11??` matches, so `sel = 2`. If `1???` came first, it would match first and give 1, and `11??` would be unreachable. The three overlapping labels must go from the narrowest to the widest.

```code
title: Narrowest label first
lang: sv
hint: `1111` matches the fewest addresses, then `11??`, then `1???`.
hint: Put the labels in that order and keep the `default` last.
hint: `4'b1111: sel = 2'd3;` then `4'b11??: sel = 2'd2;` then `4'b1???: sel = 2'd1;`
Write `memmap` with the three labels in the right order. The starter has the same labels in the wrong order. The check tries all 16 addresses.

~~~starter
module memmap(input logic [3:0] addr, output logic [1:0] sel);
  always_comb
    casez (addr)
      4'b1???: sel = 2'd1;
      4'b11??: sel = 2'd2;
      4'b1111: sel = 2'd3;
      default: sel = 2'd0;
    endcase
endmodule
~~~
~~~check
logic [3:0] addr;
logic [1:0] sel, e;
memmap dut(.addr(addr), .sel(sel));
int bad = 0;
string first = "";
initial begin
  for (int i = 0; i < 16; i++) begin
    addr = i[3:0]; #1
    e = (i == 15) ? 2'd3 : (i >= 12) ? 2'd2 : (i >= 8) ? 2'd1 : 2'd0;
    if (sel !== e) begin
      if (bad == 0) first = $sformatf("addr=%b: expected sel=%0d, got %0d", addr, e, sel);
      bad++;
    end
  end
  `CHECK_TRUE("all 16 addresses", bad == 0, $sformatf("%0d addresses wrong. First: %s", bad, first))
  addr = 4'b1111; #1 `CHECK("addr=1111", sel, 2'd3)
  addr = 4'b1100; #1 `CHECK("addr=1100", sel, 2'd2)
  addr = 4'b1001; #1 `CHECK("addr=1001", sel, 2'd1)
  addr = 4'b0111; #1 `CHECK("addr=0111", sel, 2'd0)
  $finish;
end
~~~
~~~solution
module memmap(input logic [3:0] addr, output logic [1:0] sel);
  always_comb
    casez (addr)
      4'b1111: sel = 2'd3;
      4'b11??: sel = 2'd2;
      4'b1???: sel = 2'd1;
      default: sel = 2'd0;
    endcase
endmodule
~~~
```

## Recap

- Check every algebra line with a rule. `A' + AC` is `A' + C`, not `A'C`. A product of sums is multiplied out, then redundant products are dropped.
- A bar over a group becomes an AND or an OR of barred pieces. A mask with `a | ~m` ignores the bits where `m` is 0, and a reduction operator turns the bus into one bit.
- Drivers that are off do not matter. On-drivers that agree set the wire, and ones that disagree make `x`.
- The circuit's `tpd` is its longest path and `tcd` its shortest. A glitch can happen only between neighbouring 1s that share no circle.
- A latch is any output left unset on some path. `#(24)` sets one instance's width. In `casez`, put the narrowest label first.
