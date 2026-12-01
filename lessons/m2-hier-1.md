# Building a module from modules

```video
4rSLlrzKDuU | Verilog Tutorial 4 -- Port Declaration & Connection · EDA Playground · 13 min
```

By the end of this lesson you can place copies of one module inside another, connect their ports by name, and build a bigger block (a wider mux, a 4:1 mux, a whole function) from small ones.

The video says "Verilog" and uses older port styles. The idea of connecting ports by position or by name is the same here.

## Step 1: Describe once, build many copies

Until now each module held `assign` lines. That is the **behavioral** style: it says what the module does. The other style is **structural**: it says how the module is built from simpler modules, like a board built from chips. The lecture's motto: describe a block once, then build as many copies as you need.

Here are two small modules and a bigger one built from them:

```systemverilog
module and3(input logic a, b, c, output logic y);
  assign y = a & b & c;
endmodule

module inv(input logic a, output logic y);
  assign y = ~a;
endmodule

module nand3(input logic a, b, c, output logic y);
  logic n1;                       // internal wire between the two blocks
  and3 andgate(a, b, c, n1);      // an instance of and3 named andgate
  inv inverter(n1, y);            // an instance of inv named inverter
endmodule
```

A line like `and3 andgate(a, b, c, n1);` places one **instance**: one copy of the module `and3`. It has three parts: the **module type** (`and3`), a **name** you choose for this copy (`andgate`), and the wires that go to its ports, in brackets. The name lets you have two `and3` copies in one design.

Trace `a=1, b=1, c=1`: `andgate` outputs 1 onto `n1`. `inverter` sees 1 and outputs 0 on `y`. That is a NAND. The internal wire `n1` is the same idea as in [Building gates from other gates](#/m1-gate-5), where gate primitives like `nand g4(y4, b, c);` had the same shape: type, name, ports.

```code
title: A NAND3 from and3 and inv
lang: sv
hint: The `and3` instance is already there. Its output goes onto `n1`.
hint: You need a second instance, of `inv`, that takes `n1` and drives `y`.
hint: `inv inverter(n1, y);`
Finish the module `nand3` by adding the inverter instance. The two small modules are written for you.

~~~starter
module and3(input logic a, b, c, output logic y);
  assign y = a & b & c;
endmodule

module inv(input logic a, output logic y);
  assign y = ~a;
endmodule

module nand3(input logic a, b, c, output logic y);
  logic n1;
  and3 andgate(a, b, c, n1);
  // add the inverter here
endmodule
~~~
~~~check
logic a, b, c, y;
nand3 dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, ~(a & b & c))
  end
  $finish;
end
~~~
~~~solution
module and3(input logic a, b, c, output logic y);
  assign y = a & b & c;
endmodule

module inv(input logic a, output logic y);
  assign y = ~a;
endmodule

module nand3(input logic a, b, c, output logic y);
  logic n1;
  and3 andgate(a, b, c, n1);
  inv inverter(n1, y);
endmodule
~~~
```

```quiz
The structural `nand3` above and the one-line `assign y = ~(a & b & c);` are two descriptions. What is the difference?

- [x] Nothing a check can see: the output is the same for every input. Only the writing differs.
- [ ] The structural one is slower in the simulator, because it has two modules to run and hand values between. :: A module boundary adds no delay. Delay only appears if you write `#` or a gate has one.
- [ ] The `assign` one is not real hardware, because it is only one line of text and has no named blocks. :: A synthesis tool turns an `assign` into gates too. Length of the text has nothing to do with it.
- [ ] The structural one needs `a`, `b` and `c` to be declared twice, once for each instance. :: The ports are declared once in the header. Each instance just connects to them.

> Both give a NAND of three inputs. Behavioral says what the module does, structural says what it is made of. Structural is also how big designs stay manageable: a processor is modules inside modules inside modules.
```

## Step 2: Connect by position or by name

In `and3 andgate(a, b, c, n1);` the wires are matched to ports by **position**: the first wire goes to the first port in `and3`'s header, the second to the second, and so on. This is how gate primitives work too, with the output first. Positional matching is short, but if two wires of the same width are in the wrong order, nothing complains.

Say `inhibit` has the header `(input logic go, stop, output logic y)` and outputs `go & ~stop`. Then:

```systemverilog
inhibit u1(stop, go, y);   // positional, and the first two are swapped
```

Trace `go=1, stop=0`. Port `go` receives the wire `stop`, which is 0. Port `stop` receives the wire `go`, which is 1. So the instance computes `0 & ~1 = 0`, but the answer should be `1 & ~0 = 1`. Both are one bit wide, so it compiles without a warning and is silently wrong.

The safer form is **named** connection: `.port(wire)`, where the port name belongs to the module being placed and the wire is one of yours.

```systemverilog
inhibit u1(.go(go), .stop(stop), .y(y));   // order no longer matters
inhibit u2(.y(y), .stop(stop), .go(go));   // same circuit
```

Every check on this site has plugged your module in by name, since [A bit on a wire](#/m1-gate-1): `dut(.a(a), .y(y))`. Now you write the instance inside your own module. The port name and the wire name may differ: `.go(start)` connects the port `go` to your wire `start`.

```quiz
You write `inhibit u1(stop, go, y);` as above, with both wires one bit wide. What does the tool tell you?

- [ ] An error, because the wire names do not match the port names of the module. :: Positional connection ignores names. Only the order matters.
- [ ] A warning that `go` and `stop` look swapped, since they are in the wrong order. :: The tool has no idea what you meant. It sees two one-bit wires going to two one-bit ports.
- [x] Nothing. It compiles, and the circuit is wrong whenever `go` and `stop` differ.
- [ ] Nothing, and the circuit is still right, because `&` gives the same answer in either order. :: Only `&` is symmetric. The `~` makes `go & ~stop` different from `stop & ~go`.

> A positional mix-up of same-width wires is a silent bug. Named connections make the mix-up impossible, which is why the checks here, and most real designs, use them.
```

```code
title: Fix the swapped ports
lang: sv
hint: Press Check first. The rows `go=1 stop=0` and `go=0 stop=1` fail because the wires are crossed.
hint: Rewrite the instance with names: `.go(go)`, `.stop(stop)` and `.y(y)`.
hint: `inhibit u1(.go(go), .stop(stop), .y(y));`
The module `alarm_gate` should output `go & ~stop`, and it does that by placing one `inhibit`. Its instance has the wires in the wrong order. Rewrite the instance with named connections.

~~~starter
module inhibit(input logic go, stop, output logic y);
  assign y = go & ~stop;
endmodule

module alarm_gate(input logic go, stop, output logic y);
  inhibit u1(stop, go, y);
endmodule
~~~
~~~check
logic go, stop, y;
alarm_gate dut(.go(go), .stop(stop), .y(y));
initial begin
  go = 0; stop = 0; #1 `CHECK("go=0 stop=0", y, 1'b0)
  go = 0; stop = 1; #1 `CHECK("go=0 stop=1", y, 1'b0)
  go = 1; stop = 0; #1 `CHECK("go=1 stop=0", y, 1'b1)
  go = 1; stop = 1; #1 `CHECK("go=1 stop=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module inhibit(input logic go, stop, output logic y);
  assign y = go & ~stop;
endmodule

module alarm_gate(input logic go, stop, output logic y);
  inhibit u1(.go(go), .stop(stop), .y(y));
endmodule
~~~
```

```code
title: Port names and wire names can differ
lang: sv
hint: The module being placed is `both_on`. Its ports are `p`, `q` and `both`.
hint: The ports go on the left of each `.( )`, and your wires `key`, `card` and `unlock` go inside the brackets.
hint: `both_on u1(.p(key), .q(card), .both(unlock));`
A door unlocks when both a key and a card are present. Place one `both_on` inside `door` with named connections: its port `p` gets `key`, `q` gets `card`, and `both` drives `unlock`.

~~~starter
module both_on(input logic p, q, output logic both);
  assign both = p & q;
endmodule

module door(input logic key, card, output logic unlock);
  // place one both_on here
endmodule
~~~
~~~check
logic key, card, unlock;
door dut(.key(key), .card(card), .unlock(unlock));
initial begin
  key = 0; card = 0; #1 `CHECK("key=0 card=0", unlock, 1'b0)
  key = 0; card = 1; #1 `CHECK("key=0 card=1", unlock, 1'b0)
  key = 1; card = 0; #1 `CHECK("key=1 card=0", unlock, 1'b0)
  key = 1; card = 1; #1 `CHECK("key=1 card=1", unlock, 1'b1)
  $finish;
end
~~~
~~~solution
module both_on(input logic p, q, output logic both);
  assign both = p & q;
endmodule

module door(input logic key, card, output logic unlock);
  both_on u1(.p(key), .q(card), .both(unlock));
endmodule
~~~
```

## Step 3: Instances on buses

An instance can be connected to part of a bus. That lets you build a wide block from narrow ones. A 4-bit 2:1 mux, `mux2_4`, is a module you can describe once ([Multiplexers](#/m2-block-1) built it with `? :`). Two copies make an 8-bit mux: one for the low nibble, one for the high nibble. Both share the same select.

```systemverilog
module mux2_8(input logic [7:0] d0, d1, input logic s,
              output logic [7:0] y);
  mux2_4 lsbmux(.s(s), .d0(d0[3:0]), .d1(d1[3:0]), .y(y[3:0]));
  mux2_4 msbmux(.s(s), .d0(d0[7:4]), .d1(d1[7:4]), .y(y[7:4]));
endmodule
```

The part selects `d0[3:0]` and `y[3:0]` are from [Hexadecimal](#/m1-num-3). The low nibble has bits 3 to 0, the high nibble bits 7 to 4. Trace `s=1`, `d1 = 8'hA5`: `lsbmux` sees `d1[3:0] = 5` and `msbmux` sees `d1[7:4] = A`, so `y = 8'hA5`. The lecture's picture of this module is two small mux boxes side by side with the select wire running to both.

```quiz
In `mux2_8`, the two `d0` connections are swapped by mistake: `lsbmux` gets `d0[7:4]` and `msbmux` gets `d0[3:0]`. With `s = 0` and `d0 = 8'h3C`, what is `y`? Type two hex digits.

= C3
hint: With `s = 0` each small mux passes its `d0` part. The low-nibble mux now passes `d0[7:4]`, which is 3.
hint: The low nibble of `y` is 3 and the high nibble is C.

> `lsbmux` drives `y[3:0]` with `d0[7:4] = 3`, and `msbmux` drives `y[7:4]` with `d0[3:0] = C`. So `y = 8'hC3`: the two nibbles trade places. A structural bug like this still compiles; only a check on real values finds it.
```

```code
title: An 8-bit mux from two 4-bit muxes
lang: sv
hint: Press Check. The high nibble fails because no instance drives `y[7:4]`.
hint: Copy the low-nibble instance and change every `[3:0]` to `[7:4]`, with a new name.
hint: `mux2_4 msbmux(.s(s), .d0(d0[7:4]), .d1(d1[7:4]), .y(y[7:4]));`
`mux2_8` has one instance for the low nibble already. Add the instance for the high nibble. `mux2_4` is written for you.

~~~starter
module mux2_4(input logic s, input logic [3:0] d0, d1,
              output logic [3:0] y);
  assign y = s ? d1 : d0;
endmodule

module mux2_8(input logic [7:0] d0, d1, input logic s,
              output logic [7:0] y);
  mux2_4 lsbmux(.s(s), .d0(d0[3:0]), .d1(d1[3:0]), .y(y[3:0]));
  // add the high nibble here
endmodule
~~~
~~~check
logic [7:0] d0, d1, y;
logic s;
mux2_8 dut(.d0(d0), .d1(d1), .s(s), .y(y));
initial begin
  d0 = 8'h3C; d1 = 8'hA5;
  s = 0; #1 `CHECK("s=0 picks d0", y, 8'h3C)
  s = 1; #1 `CHECK("s=1 picks d1", y, 8'hA5)
  d0 = 8'hF0; d1 = 8'h0F;
  s = 0; #1 `CHECK("s=0, F0 and 0F", y, 8'hF0)
  s = 1; #1 `CHECK("s=1, F0 and 0F", y, 8'h0F)
  $finish;
end
~~~
~~~solution
module mux2_4(input logic s, input logic [3:0] d0, d1,
              output logic [3:0] y);
  assign y = s ? d1 : d0;
endmodule

module mux2_8(input logic [7:0] d0, d1, input logic s,
              output logic [7:0] y);
  mux2_4 lsbmux(.s(s), .d0(d0[3:0]), .d1(d1[3:0]), .y(y[3:0]));
  mux2_4 msbmux(.s(s), .d0(d0[7:4]), .d1(d1[7:4]), .y(y[7:4]));
endmodule
~~~
```

## Step 4: A 4:1 mux from three 2:1 muxes

[Multiplexers](#/m2-block-1) built a 4:1 mux with nested `? :`. You can also build it from three copies of a 1-bit 2:1 mux, as a tree:

```text
d0 ──┐
     ├─ mux2 (lowmux, s[0]) ── low ──┐
d1 ──┘                               │
                                     ├─ mux2 (outmux, s[1]) ── y
d2 ──┐                               │
     ├─ mux2 (himux, s[0]) ─── hi ───┘
d3 ──┘
```

The first layer uses `s[0]` to choose within each pair: `low` is `d0` or `d1`, `hi` is `d2` or `d3`. The last mux uses `s[1]` to choose between the pair results. Trace `s = 2'b10`: `s[0] = 0`, so `low = d0` and `hi = d2`. Then `s[1] = 1`, so `y = hi = d2`. Input number 2 (binary `10`) was picked, as it should be.

```code
title: A 4:1 mux from three mux2 instances
lang: sv
hint: The first layer needs two instances that both use `s[0]`. The last one uses `s[1]`.
hint: `lowmux` takes `d0, d1`. `himux` takes `d2, d3`. `outmux` takes `low` and `hi`.
hint: `mux2 outmux(.s(s[1]), .d0(low), .d1(hi), .y(y));`
Write `mux4` using three `mux2` instances and the internal wires `low` and `hi`. The 1-bit `mux2` is written for you.

~~~starter
module mux2(input logic s, d0, d1, output logic y);
  assign y = s ? d1 : d0;
endmodule

module mux4(input logic [1:0] s, input logic d0, d1, d2, d3,
            output logic y);
  logic low, hi;
  // three mux2 instances go here
endmodule
~~~
~~~check
logic [1:0] s;
logic [3:0] d;
logic y;
mux4 dut(.s(s), .d0(d[0]), .d1(d[1]), .d2(d[2]), .d3(d[3]), .y(y));
initial begin
  for (int k = 0; k < 4; k++) begin
    s = k[1:0];
    d = 4'b0001 << k; #1 `CHECK($sformatf("s=%0d, only d%0d is 1", k, k), y, 1'b1)
    d = ~(4'b0001 << k); #1 `CHECK($sformatf("s=%0d, only d%0d is 0", k, k), y, 1'b0)
  end
  $finish;
end
~~~
~~~solution
module mux2(input logic s, d0, d1, output logic y);
  assign y = s ? d1 : d0;
endmodule

module mux4(input logic [1:0] s, input logic d0, d1, d2, d3,
            output logic y);
  logic low, hi;
  mux2 lowmux(.s(s[0]), .d0(d0), .d1(d1), .y(low));
  mux2 himux(.s(s[0]), .d0(d2), .d1(d3), .y(hi));
  mux2 outmux(.s(s[1]), .d0(low), .d1(hi), .y(y));
endmodule
~~~
```

```quiz
A designer swaps `s[0]` and `s[1]` in all three instances of `mux4`. Which inputs does the circuit now pick wrongly?

- [ ] None. A 4:1 mux works the same whichever select bit comes first. :: The select bits are not equal. `s[0]` chooses within pairs (`d0` or `d1`), so which layer uses which bit changes which input is reached.
- [ ] All four. Every select value reaches the wrong input once the bits are swapped. :: Look at `s = 00` and `s = 11`. Both select bits are equal there, so swapping them changes nothing.
- [x] `d1` and `d2` trade places: `s = 01` now gives `d2` and `s = 10` gives `d1`.
- [ ] `d0` and `d3` trade places: `s = 00` now gives `d3` and `s = 11` gives `d0`. :: `s = 00` and `s = 11` have equal bits, so swapping them changes nothing. `d0` and `d3` stay correct.

> After the swap the first layer is chosen by `s[1]`. For `s = 01`, `s[1] = 0` picks `d0` and `d2` in the first layer, and the last mux (now using `s[0] = 1`) picks the second one, `d2`. For `s = 10` it picks `d1`. Only the values where the two bits differ change.
```

## Step 5: Put it together: a function from an 8:1 mux

A mux is a lookup table, as in [Logic from multiplexers](#/m2-block-2): wire the truth table's outputs to the data inputs and the inputs to the select. This is the official exercise, in two parts.

From DDCA Exercise 4.8: "Write an 8:1 multiplexer module called mux8 with inputs s2:0, d0, d1, d2, d3, d4, d5, d6, d7, and output y."

From DDCA Exercise 4.9: "Write a structural module to compute the logic function y = ab' + b'c' + a'bc using multiplexer logic. Use the 8:1 multiplexer from Exercise 4.8."

Trace the table: with `{a, b, c}` as the select, `ab'` is 1 on rows 100 and 101, `b'c'` on rows 000 and 100, and `a'bc` on row 011. So `y` is 1 on rows 0, 3, 4 and 5 and 0 on rows 1, 2, 6 and 7. The data inputs `d0` to `d7` are those constants, and `{a, b, c}` goes on the select.

```code
title: From DDCA Exercises 4.8 and 4.9
lang: sv
hint: In `mux8`, a chain of `? :` on `s[2]`, then `s[1]`, then `s[0]` picks one of the eight inputs.
hint: In `func_mux`, the select is `{a, b, c}` and the data inputs are `1'b1` on rows 0, 3, 4, 5 and `1'b0` on rows 1, 2, 6, 7.
hint: `mux8 m(.s({a, b, c}), .d0(1'b1), .d1(1'b0), .d2(1'b0), .d3(1'b1), .d4(1'b1), .d5(1'b1), .d6(1'b0), .d7(1'b0), .y(y));`
Write `mux8` (an 8:1 mux that gives the data input numbered `s`), then `func_mux`, which computes `y = ab' + b'c' + a'bc` by placing one `mux8` with constants on its data inputs. Press Check first. The starter's `mux8` always gives `d0`.

~~~starter
module mux8(input logic [2:0] s, input logic d0, d1, d2, d3, d4, d5, d6, d7,
            output logic y);
  assign y = d0;
endmodule

module func_mux(input logic a, b, c, output logic y);
  // place one mux8 here
endmodule
~~~
~~~check
logic [2:0] s;
logic [7:0] d;
logic ym, a, b, c, y;
mux8 m(.s(s), .d0(d[0]), .d1(d[1]), .d2(d[2]), .d3(d[3]),
       .d4(d[4]), .d5(d[5]), .d6(d[6]), .d7(d[7]), .y(ym));
func_mux dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int k = 0; k < 8; k++) begin
    s = k[2:0]; d = 8'b1 << k; #1
    `CHECK($sformatf("mux8: s=%0d, only d%0d is 1", k, k), ym, 1'b1)
  end
  for (int k = 0; k < 8; k++) begin
    s = k[2:0]; d = ~(8'b1 << k); #1
    `CHECK($sformatf("mux8: s=%0d, only d%0d is 0", k, k), ym, 1'b0)
  end
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("func_mux: a=%b b=%b c=%b", a, b, c), y, (a & ~b) | (~b & ~c) | (~a & b & c))
  end
  $finish;
end
~~~
~~~solution
module mux8(input logic [2:0] s, input logic d0, d1, d2, d3, d4, d5, d6, d7,
            output logic y);
  assign y = s[2] ? (s[1] ? (s[0] ? d7 : d6) : (s[0] ? d5 : d4))
                  : (s[1] ? (s[0] ? d3 : d2) : (s[0] ? d1 : d0));
endmodule

module func_mux(input logic a, b, c, output logic y);
  mux8 m(.s({a, b, c}), .d0(1'b1), .d1(1'b0), .d2(1'b0), .d3(1'b1),
         .d4(1'b1), .d5(1'b1), .d6(1'b0), .d7(1'b0), .y(y));
endmodule
~~~
```

```quiz
Your `func_mux` works. Now the function must also be 1 on row `110` (a=1, b=1, c=0). What is the smallest change to the structural module?

- [ ] Add an `assign` after the instance that ORs `a & b & ~c` into `y`. :: `y` is already driven by the mux, and a second driver on a `logic` is an error ([Two drivers on one wire](#/m2-gates-3)). One constant is enough.
- [x] Connect `d6` to `1'b1` instead of `1'b0`. Nothing else changes.
- [ ] Add a second `mux8` for the new row and OR the two outputs. :: One lookup table already has an entry for every row. You only have to change one entry.
- [ ] Change the select to `{b, a, c}` so row 6 moves to a row that is already 1. :: That reorders every row and breaks the other entries too.

> A mux with the inputs on its select is a lookup table with one entry per row. Row 6 is entry `d6`, so changing the function on that row means changing that one constant. This is why structural muxes are a favorite way to build arbitrary truth tables.
```

## Recap

- A **structural** description places **instances** of other modules: `module_type name(ports);`. Each instance is a separate copy.
- **Positional** connection matches wires to ports by order, and a swap of same-width wires is a silent bug. **Named** connection, `.port(wire)`, does not care about order.
- Parts of a bus connect with part selects, so two 4-bit blocks can build an 8-bit block.
- A 4:1 mux is three 2:1 muxes: the first layer uses `s[0]`, the last uses `s[1]`.
- A mux with constants on its data inputs and the function's inputs on its select computes any truth table.
