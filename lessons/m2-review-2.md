# Review: Module 2 mixed practice

By the end of this lesson you can use every Module 2 tool on new problems: algebra, bubble pushing, bus masks, tristates, timing, glitches, latches, parameters and `casez`. Every question is new, so each one asks you to pick the right tool.

## Step 1: Algebra

Most algebra mistakes come from school-algebra habits ([The rules of Boolean algebra](#/m2-bool-4)). Exactly one line below is wrong. The rules to check against: `X + X' = 1`, factoring `AB + AC = A(B + C)`, and `X + X'Y = X + Y` ([Simplifying an equation](#/m2-bool-5)).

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

Next, a product of sums. Multiply out every pair, drop the products that are 0, then drop any consensus term (the product left when one letter appears plain in one product and primed in another). Worked: `(A + B)(A' + C) = AA' + AC + A'B + BC`. `AA'` is 0. `BC` is the consensus of `AC` and `A'B` (A flips, and B and C are left), so it goes too. Result: `AC + A'B`.

```code
title: Multiply out, then drop the extra
lang: sv
hint: Multiply every pair: `A'A`, `A'C'`, `AB` and `BC'`. `A'A` is always 0.
hint: `BC'` is the consensus of `AB` and `A'C'`: A flips between them, and B and C' are left. So only `AB` and `A'C'` stay.
hint: `assign p = a & b;` `assign q = ~a & ~c;` `assign y = p | q;`
Write `pos_to_sop`: `y` equals `(A' + B)(A + C')` as a sum of two products. `p` is the product that contains A, and `q` is the product that contains A'. The check tries `y`, `p` and `q` on all 8 rows. The starter has the right `p` but a wrong `q`.

~~~starter
module pos_to_sop(input logic a, b, c, output logic p, q, y);
  assign p = a & b;
  assign q = ~a & b;
  assign y = p | q;
endmodule
~~~
~~~check
logic a, b, c, p, q, y;
pos_to_sop dut(.a(a), .b(b), .c(c), .p(p), .q(q), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b: y", a, b, c), y, ((~a | b) & (a | ~c)))
    `CHECK($sformatf("a=%b b=%b c=%b: p", a, b, c), p, (a & b))
    `CHECK($sformatf("a=%b b=%b c=%b: q", a, b, c), q, (~a & ~c))
  end
  $finish;
end
~~~
~~~solution
module pos_to_sop(input logic a, b, c, output logic p, q, y);
  assign p = a & b;
  assign q = ~a & ~c;
  assign y = p | q;
endmodule
~~~
```

Last, De Morgan ([De Morgan's theorem](#/m2-bool-6)): break the bar over a group, flip AND and OR, and put a bar on each piece. Worked: `(A + B'C)' = A'·(B'C)' = A'(B + C') = A'B + A'C'`. Now combine both tools: De Morgan can leave a product of sums, which you multiply out as above.

```code
title: Remove the long bar
lang: sv
hint: Break the top bar: `(AB + A'C)' = (AB)'·(A'C)'`, and then `(AB)' = A' + B'` and `(A'C)' = A + C'`.
hint: `(A' + B')(A + C')` multiplies out to `A'A + A'C' + AB' + B'C'`. `A'A` is 0, and `B'C'` is the consensus of `AB'` and `A'C'`.
hint: `assign p1 = ~a & ~c;` `assign p2 = a & ~b;` `assign y = p1 | p2;`
Write `no_bar`: `y` equals `(AB + A'C)'`, as a sum of two products with bars only on single letters. `p1` is the product with A', and `p2` is the product with A. The check tries all 8 rows. The starter stopped after De Morgan: its `y` is right, but its pieces are sums, not products.

~~~starter
module no_bar(input logic a, b, c, output logic p1, p2, y);
  assign p1 = ~a | ~b;
  assign p2 = a | ~c;
  assign y = p1 & p2;
endmodule
~~~
~~~check
logic a, b, c, p1, p2, y;
no_bar dut(.a(a), .b(b), .c(c), .p1(p1), .p2(p2), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b: y", a, b, c), y, ~((a & b) | (~a & c)))
    `CHECK($sformatf("a=%b b=%b c=%b: p1", a, b, c), p1, (~a & ~c))
    `CHECK($sformatf("a=%b b=%b c=%b: p2", a, b, c), p2, (a & ~b))
  end
  $finish;
end
~~~
~~~solution
module no_bar(input logic a, b, c, output logic p1, p2, y);
  assign p1 = ~a & ~c;
  assign p2 = a & ~b;
  assign y = p1 | p2;
endmodule
~~~
```

## Step 2: Gates and wires

A NAND with its output bubble moved to the inputs is an OR ([Bubble pushing and NAND-only circuits](#/m2-gates-2)). The same trick works from a function with a bar on the outside. Worked: `Y = (AB + CD)'`. By De Morgan it is `(AB)'·(CD)'`: two NANDs, then a plain AND. The last gate has no bubble, because the outer bar was used up making the first layer NANDs.

```code
title: An OR-AND-INVERT from primitives
lang: sv
hint: De Morgan: `((A + B)(C + D))' = (A + B)' + (C + D)'`. What gate gives `(A + B)'`?
hint: The first layer is two NORs. The last gate joins them with a plain OR, with no bubble: the outer bar was used up.
hint: `nor g2(n2, c, d);` and `or g3(y, n1, n2);`
Build `y = ((A + B)(C + D))'` with three primitives, output first ([Bubble pushing and NAND-only circuits](#/m2-gates-2)). The first layer's outputs are the wires `n1` and `n2`, and the check looks at them too. The starter has only the first gate.

~~~starter
module oai22(input logic a, b, c, d, output wire y);
  wire n1, n2;
  nor g1(n1, a, b);
endmodule
~~~
~~~check
logic a, b, c, d, y;
oai22 dut(.a(a), .b(b), .c(c), .d(d), .y(y));
initial begin
  for (int i = 0; i < 16; i++) begin
    {a, b, c, d} = i[3:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b d=%b: n1", a, b, c, d), dut.n1, ~(a | b))
    `CHECK($sformatf("a=%b b=%b c=%b d=%b: n2", a, b, c, d), dut.n2, ~(c | d))
    `CHECK($sformatf("a=%b b=%b c=%b d=%b: y", a, b, c, d), y, ~((a | b) & (c | d)))
  end
  $finish;
end
~~~
~~~solution
module oai22(input logic a, b, c, d, output wire y);
  wire n1, n2;
  nor g1(n1, a, b);
  nor g2(n2, c, d);
  or g3(y, n1, n2);
endmodule
~~~
```

Buses and masks ([Operators on whole buses](#/m2-gates-4)): OR with a mask sets bits, so `a | ~m` forces a 1 wherever the mask `m` is 0 and copies `a` where `m` is 1. The reduction `&` then says whether every bit is 1. Worked: `a = 8'b1011_0110`, `m = 8'b0010_0110`. The mask picks bits 5, 2 and 1, all 1 in `a`, so `&(a | ~m)` is 1. With `a = 8'b1011_0010`, bit 2 is 0, so it is 0.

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

A driver that is off lets go of the wire (`z`). Drivers that are on and agree give that value, and two that disagree make `x`. If all are off, the wire floats (`z`).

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

```figure
circuit
Three gates with different delays
in A B C D
p = AND A B {G1}
q = NOT D {G3}
Y = OR p C q {G2}
label p ""
label q ""
out Y
```

| gate | tpd (ps) | tcd (ps) |
|---|---|---|
| G1, AND | 30 | 15 |
| G2, OR with 3 inputs | 20 | 10 |
| G3, NOT | 10 | 5 |

```quiz
This question is new. After an input changes, `Y` may be wrong from the moment `Y` can first move until the moment it is certain to be final. For the circuit above, how many ps long is that window? Type the number.

= 40
hint: The window starts at the circuit's `tcd` (its shortest path) and ends at its `tpd` (its longest).
hint: Longest path: A or B through G1 then G2, 30 + 20 for `tpd`. Shortest path: C straight into G2, 10 for `tcd`.

> The longest path is A (or B) through G1 and G2: `tpd` = 30 + 20 = 50 ps. The shortest is C straight into G2: `tcd` = 10 ps. The paths through D take 30 for `tpd` and 15 for `tcd`, and neither is the extreme. So the output can start moving at 10 ps and is only certain at 50 ps: 40 ps of doubt. A circuit that reads `Y` must wait the full 50.
```

Glitches ([Glitches](#/m2-block-5)): in a sum of products, a one-bit input change can make `Y` blink when it moves between two neighbouring 1s on the K-map that **no single circle** holds. One AND gate turns off while another turns on, and for a moment both may be 0. In that lesson's `Y = A'B' + BC`, B changing with A = 0 and C = 1 moves from square `001` (only in `A'B'`) to `011` (only in `BC`). That is the risk.

```quiz
This question is new. Each function is built exactly as written, with one AND gate per product feeding an OR. Which ones can blink on a single input change? Select all that apply.

- [x] `Y = AC' + BC`
- [ ] `Y = AB + A'C + BC` :: The step where A changes with B = C = 1 crosses from `AB` to `A'C`, but `BC` holds both squares and stays 1 throughout. No other neighbouring pair is split.
- [ ] `Y = A'B' + AB` :: Its 1s are at `00` and `11`, which differ in two bits. No single input change moves from one to the other, so no step crosses between circles.
- [x] `Y = A'B + AB`

> `AC' + BC`: with A = B = 1 and C changing, `Y` moves between `110` (only in `AC'`) and `111` (only in `BC`). `A'B + AB` equals plain `B`, but built as written it has two circles, and A changing with B = 1 hands over from one AND gate to the other. A glitch depends on how the circuit is built, not only on its truth table. The added `BC` in the second function is the consensus term, the fix from that lesson.
```

## Step 4: SystemVerilog: latches, parameters and `casez`

A latch appears when some path through an `always_comb` does not set an output ([case statements and inferred latches](#/m2-proc-2)). Check each output on each path, one at a time. A line at the top of the block that sets an output counts for every path. Worked: in `if (go) y = 1; else z = 0;` the output `y` is set only when `go` is 1, and `z` only when `go` is 0, so both keep their old value on some path.

```quiz
This question is new. A fan has a 2-bit `mode` and a 1-bit `dark` input. Think about each output separately.

~~~systemverilog
always_comb begin
  speed = 2'd0;
  case (mode)
    2'd0: light = 1'b0;
    2'd1: begin speed = 2'd1; light = 1'b0; end
    2'd2: if (dark) light = 1'b1; else light = 1'b0;
    default: if (dark) begin speed = 2'd3; light = 1'b1; end
  endcase
end
~~~

- [ ] `speed` is a latch, since mode 3 sets it only when `dark` is 1. :: The first line sets `speed` to 0 on every path. A path that skips it later still has that 0, not an old value.
- [x] `light` is a latch: for mode 3 with `dark` = 0, no line sets it.
- [ ] `light` is a latch: for mode 2 with `dark` = 0, no line sets it. :: Mode 2's `if` has an `else`, which sets `light` to 0.
- [ ] Neither, since the `case` ends with a `default` label. :: The `default` catches mode 3, but the code inside it must still set each output on every path. Its `if` has no `else`.

> `speed` gets 0 from the first line, so it never keeps an old value. `light` is set on every path except mode 3 with `dark` = 0, where it must remember its last value: a latch. Quartus would stop with an "inferred latch" error. The fix: add `light = 1'b0;` next to `speed = 2'd0;` at the top.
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

Last, `casez` ([casez and priority](#/m2-proc-3)): the first matching label wins, so when labels overlap, their order decides. In this memory map the address `addr` picks one of four blocks:

| addr | sel | block |
|---|---|---|
| 1 1 1 1 | 3 | reset register |
| 1 1 ? ? | 2 | video |
| 1 ? ? ? | 1 | input/output |
| else | 0 | memory |

Trace `addr = 1110` through the starter below. Its first line, `1???`, matches, so `sel = 1`. But `1110` is video, `sel = 2`: the wider label took an address that a narrower one should have.

```code
title: Order the memory map
lang: sv
hint: Count how many addresses each label matches. A label must come before any wider label that also matches its addresses.
hint: `1111` matches 1 address, `11??` matches 4, and `1???` matches 8. Put them in that order and keep the `default` last.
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
- A bar over a group becomes an AND or an OR of barred pieces, and what is left is multiplied out. A mask with `a | ~m` ignores the bits where `m` is 0, and a reduction operator turns the bus into one bit.
- Drivers that are off do not matter. On-drivers that agree set the wire, and ones that disagree make `x`.
- The circuit's `tpd` is its longest path and `tcd` its shortest. A glitch can happen only between neighbouring 1s that share no circle, so it depends on how the circuit is built.
- A latch is any output left unset on some path, even inside a `default`. A line at the top of the block covers every path. `#(24)` sets one instance's width. In `casez`, put the narrowest label first.
