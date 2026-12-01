# Parameterized modules

```video
8awFO9UkCC8 | Verilog Tutorial 9 -- Parameters · EDA Playground · 13 min
```

By the end of this lesson you can write a module whose width is a **parameter**, use its default, and change the width when you place a copy.

The video says "Verilog" and writes parameters the older way, inside the module body. This course puts them in `#( ... )` before the ports, as shown below.

## Step 1: The same hardware at three widths

A 4-bit mux, an 8-bit mux and a 12-bit mux are the same circuit: one 2:1 mux per bit, all sharing a select. Only the number of bits changes. Writing `mux2_4`, `mux2_8` and `mux2_12` as three modules would copy the same line three times, and a bug fixed in one would stay in the others.

A **parameter** is a constant that you choose when you place a copy of a module. The module is written once, with the width left as a name. Here is the lecture's 2:1 mux:

```systemverilog
module mux2
  #(parameter width = 8)           // name and default value
   (input  logic [width-1:0] d0, d1,
    input  logic             s,
    output logic [width-1:0] y);
  assign y = s ? d1 : d0;
endmodule
```

- `#(parameter width = 8)` sits between the module name and the port list. It makes a constant called `width` with the **default** value 8.
- `[width-1:0]` is a bus `width` bits wide. With `width = 8` that is `[7:0]`, with 12 it is `[11:0]`.

Placing it (From Lecture 7, Oct 1):

```systemverilog
mux2 myMux(d0, d1, s, out);          // no #: uses the default, 8 bits
mux2 #(12) lowmux(d0, d1, s, out);   // #(12): width is 12 for this copy
```

Each copy has its own width. The `#(12)` goes between the module type and the instance name, and its value replaces the default.

```quiz
Given the module above, how wide is the port `d0` of this copy?

~~~systemverilog
mux2 #(12) lowmux(d0, d1, s, out);
~~~

Type the number of bits.

= 12
hint: The number inside `#( )` replaces the default.

> `#(12)` sets `width` to 12 for this copy, so `[width-1:0]` is `[11:0]`: 12 bits. The default of 8 only applies when you write no `#( )`.
```

```quiz
You place `mux2 myMux(d0, d1, s, out);` with no `#( )`. How wide are the data ports of this copy? Type the number of bits.

= 8
hint: With no `#( )`, the module uses the default value in its header.

> No `#( )` means "use the default", and the header says `width = 8`. That is why a parameter always has a default: it lets you place the module without thinking about the width when the default is what you want.
```

## Step 2: Writing a parameterized module

To make a module parameterized, do two things: add `#(parameter name = default)` to the header, and use the name wherever a number was. Here is a bus gate. It lets `data` through when `en` is 1 and gives all 0s otherwise. The mask `{width{en}}` repeats `en` `width` times ([Sign extension and zero extension](#/m1-sign-5) taught replication), so the one-bit `en` becomes a mask of the right width:

```systemverilog
module gate_bus #(parameter width = 8)
  (input logic [width-1:0] data, input logic en,
   output logic [width-1:0] y);
  assign y = data & {width{en}};
endmodule
```

Trace `width = 4`, `data = 4'b1011`, `en = 0`: the mask is `4'b0000`, so `y = 4'b0000`. With `en = 1` the mask is `4'b1111` and `y = 4'b1011`.

The first starter below has the right circuit, but the width 8 is written into the ports as `[7:0]`. Placed at 16 bits, it cuts off the upper half. The check places your module twice, once with no `#( )` and once with `#(16)`, so a fixed width fails.

```code
title: A mux that works at any width
lang: sv
hint: Press Check and look at the 16-bit rows. A fixed `[7:0]` loses the upper 8 bits.
hint: Add `#(parameter width = 8)` after the module name, and write `[width-1:0]` in place of `[7:0]`.
hint: `module mux2 #(parameter width = 8) (input logic [width-1:0] d0, d1, input logic s, output logic [width-1:0] y);`
Make `mux2` work at any width. It needs the parameter `width` with default 8, used in all three buses.

~~~starter
module mux2(input logic [7:0] d0, d1, input logic s,
            output logic [7:0] y);
  assign y = s ? d1 : d0;
endmodule
~~~
~~~check
logic [7:0] a8, b8, y8;
logic [15:0] a16, b16, y16;
logic s;
mux2 dut8(.d0(a8), .d1(b8), .s(s), .y(y8));
mux2 #(16) dut16(.d0(a16), .d1(b16), .s(s), .y(y16));
initial begin
  a8 = 8'h3C; b8 = 8'hA5; a16 = 16'h1234; b16 = 16'hABCD;
  s = 0; #1
  `CHECK("default width, s=0", y8, 8'h3C)
  `CHECK("16 bits, s=0", y16, 16'h1234)
  s = 1; #1
  `CHECK("default width, s=1", y8, 8'hA5)
  `CHECK("16 bits, s=1", y16, 16'hABCD)
  $finish;
end
~~~
~~~solution
module mux2 #(parameter width = 8)
  (input logic [width-1:0] d0, d1, input logic s,
   output logic [width-1:0] y);
  assign y = s ? d1 : d0;
endmodule
~~~
```

```code
title: A bus gate with a width parameter
lang: sv
hint: The mask should be `en` repeated `width` times, not just one bit.
hint: Replication with a parameter: `{width{en}}`.
hint: `assign y = data & {width{en}};`
Write the body of `gate_bus`. When `en` is 1, `y` is `data`. When `en` is 0, `y` is all zeros. The header with `width` is written for you. The starter lets `data` through always.

~~~starter
module gate_bus #(parameter width = 8)
  (input logic [width-1:0] data, input logic en,
   output logic [width-1:0] y);
  assign y = data;
endmodule
~~~
~~~check
logic [7:0] d8, y8;
logic [15:0] d16, y16;
logic en;
gate_bus dut8(.data(d8), .en(en), .y(y8));
gate_bus #(16) dut16(.data(d16), .en(en), .y(y16));
initial begin
  d8 = 8'hB6; d16 = 16'hF00F;
  en = 1; #1
  `CHECK("default width, en=1", y8, 8'hB6)
  `CHECK("16 bits, en=1", y16, 16'hF00F)
  en = 0; #1
  `CHECK("default width, en=0", y8, 8'h00)
  `CHECK("16 bits, en=0", y16, 16'h0000)
  $finish;
end
~~~
~~~solution
module gate_bus #(parameter width = 8)
  (input logic [width-1:0] data, input logic en,
   output logic [width-1:0] y);
  assign y = data & {width{en}};
endmodule
~~~
```

## Step 3: Overriding the width, and building with it

You already saw `#(12)` in Step 1. A module may have several parameters, so there is a second, named form, like named ports:

```systemverilog
mux2 #(12) lowmux(d0, d1, s, out);          // positional: first parameter
mux2 #(.width(12)) lowmux(d0, d1, s, out);  // named: same thing
```

The named form says which parameter you mean, so it stays correct if a parameter is later added to the module. It is the safer choice when a module has more than one.

A parameterized module also lets you build a wide block from copies of one narrow block, as in [Building a module from modules](#/m2-hier-1). Here is the book's 8-bit 4:1 mux (from DDCA HDL Example 4.34, the same example as the `mux2` above), built from three 8-bit 2:1 muxes with the default width, and `low` and `hi` the 8-bit results of the first layer:

```systemverilog
module mux4_8(input logic [7:0] d0, d1, d2, d3,
              input logic [1:0] s,
              output logic [7:0] y);
  logic [7:0] low, hi;
  mux2 lowmux(d0, d1, s[0], low);
  mux2 himux(d2, d3, s[0], hi);
  mux2 outmux(low, hi, s[1], y);
endmodule
```

What if the wires are wider than the module's width? The ports keep their declared width, so the extra bits are lost. Say `d0 = 16'hAAAA`, `d1 = 16'h1234`, `s = 1`, and all three wires are 16 bits, but you write `mux2 m(d0, d1, s, out);` with no `#( )`. The ports are 8 bits wide, so `d1` is cut to its low 8 bits, `34`. The 8-bit result is padded with zeros up to 16 bits when it reaches `out`. This is not an error: the tool at most prints a warning, which is easy to miss (and this page shows warnings only when something fails to compile).

```quiz
You place `mux2 m(d0, d1, s, out);` with no `#( )`, and `d0`, `d1` and `out` are 16-bit wires. With `d0 = 16'hAAAA`, `d1 = 16'h1234` and `s = 1`, what is `out`? Type four hex digits.

= 0034
hint: The default width is 8, so the instance sees only the low 8 bits of `d1`.
hint: The low 8 bits of `16'h1234` are `34`, and the upper half of `out` is padded with 0s.

> The ports are 8 bits wide because `#( )` was left out, so only `d1[7:0] = 34` goes through. The 8-bit result is zero-padded to 16 bits, giving `16'h0034`. It still compiles. To get the whole value you write `mux2 #(16) m(d0, d1, s, out);`.
```

```code
title: From DDCA HDL Example 4.34: a 12-bit 4:1 mux
lang: sv
hint: Each instance of `mux2` needs `#(12)` between the module type and the instance name.
hint: `low` and `hi` are 12 bits wide here, so they must be declared as `logic [11:0]`.
hint: `mux2 #(12) lowmux(d0, d1, s[0], low);` then the same for `himux` with `d2, d3, s[0], hi`, and `outmux` with `low, hi, s[1], y`.
Write `mux4_12`, a 12-bit 4:1 mux built from three copies of the parameterized `mux2`, with `#(12)` on each. The first layer uses `s[0]` and the last uses `s[1]`. The starter places them at the default width of 8, so the upper 4 bits are lost.

~~~starter
module mux2 #(parameter width = 8)
  (input logic [width-1:0] d0, d1, input logic s,
   output logic [width-1:0] y);
  assign y = s ? d1 : d0;
endmodule

module mux4_12(input logic [11:0] d0, d1, d2, d3,
               input logic [1:0] s,
               output logic [11:0] y);
  logic [11:0] low, hi;
  mux2 lowmux(d0, d1, s[0], low);
  mux2 himux(d2, d3, s[0], hi);
  mux2 outmux(low, hi, s[1], y);
endmodule
~~~
~~~check
logic [11:0] d0, d1, d2, d3, y;
logic [1:0] s;
mux4_12 dut(.d0(d0), .d1(d1), .d2(d2), .d3(d3), .s(s), .y(y));
initial begin
  d0 = 12'h111; d1 = 12'h2A2; d2 = 12'h4B4; d3 = 12'h8C8;
  s = 2'b00; #1 `CHECK("s=0 picks d0", y, 12'h111)
  s = 2'b01; #1 `CHECK("s=1 picks d1", y, 12'h2A2)
  s = 2'b10; #1 `CHECK("s=2 picks d2", y, 12'h4B4)
  s = 2'b11; #1 `CHECK("s=3 picks d3", y, 12'h8C8)
  $finish;
end
~~~
~~~solution
module mux2 #(parameter width = 8)
  (input logic [width-1:0] d0, d1, input logic s,
   output logic [width-1:0] y);
  assign y = s ? d1 : d0;
endmodule

module mux4_12(input logic [11:0] d0, d1, d2, d3,
               input logic [1:0] s,
               output logic [11:0] y);
  logic [11:0] low, hi;
  mux2 #(12) lowmux(d0, d1, s[0], low);
  mux2 #(12) himux(d2, d3, s[0], hi);
  mux2 #(12) outmux(low, hi, s[1], y);
endmodule
~~~
```

## Step 4: Put it together: an "all bits equal" detector

Make a module that says whether every bit of a bus is the same: all 0s or all 1s. From [Operators on whole buses](#/m2-gates-4), `&a` is 1 when every bit of `a` is 1, and `~|a` is 1 when every bit is 0. So the detector is `&a | ~|a`.

Trace `a = 4'b1111`: `&a = 1`, so `y = 1`. `a = 4'b0000`: `~|a = 1`, so `y = 1`. `a = 4'b0100`: `&a = 0` and `~|a = 0`, so `y = 0`.

```code
title: An all-bits-equal detector at any width
lang: sv
hint: Press Check. The starter only notices all 1s. Add the all-0s case.
hint: `~|a` is 1 when every bit of `a` is 0. OR it with `&a`.
hint: `assign y = &a | ~|a;`
Write the body of `alleq`: `y` is 1 when every bit of `a` is the same, and the width is a parameter with default 8. The check places it with 4 bits and with 16 bits.

~~~starter
module alleq #(parameter width = 8)
  (input logic [width-1:0] a, output logic y);
  assign y = &a;
endmodule
~~~
~~~check
logic [3:0] a4;
logic [15:0] a16;
logic y4, y16;
alleq #(4) dut4(.a(a4), .y(y4));
alleq #(16) dut16(.a(a16), .y(y16));
initial begin
  a4 = 4'b1111; a16 = 16'hFFFF; #1
  `CHECK("4 bits, all 1s", y4, 1'b1)
  `CHECK("16 bits, all 1s", y16, 1'b1)
  a4 = 4'b0000; a16 = 16'h0000; #1
  `CHECK("4 bits, all 0s", y4, 1'b1)
  `CHECK("16 bits, all 0s", y16, 1'b1)
  a4 = 4'b0100; a16 = 16'h8000; #1
  `CHECK("4 bits, mixed", y4, 1'b0)
  `CHECK("16 bits, one 1", y16, 1'b0)
  $finish;
end
~~~
~~~solution
module alleq #(parameter width = 8)
  (input logic [width-1:0] a, output logic y);
  assign y = &a | ~|a;
endmodule
~~~
```

Now use it. A 16-bit value is "byte-flat" when each of its two bytes is all-equal: the high byte is all 0s or all 1s, and so is the low byte. `alleq` already does one byte at a time, so you place it twice with the named override `#(.width(8))`, once per byte.

```code
title: Both bytes flat
lang: sv
hint: Use one `alleq` for `v[15:8]` and one for `v[7:0]`. Each needs its own output wire.
hint: Declare `logic hi_ok, lo_ok;`, place the two instances, then `assign y = hi_ok & lo_ok;`.
hint: `alleq #(.width(8)) hi_flat(.a(v[15:8]), .y(hi_ok));`
Write `byte_flat`: `y` is 1 when the high byte of `v` is all-equal and the low byte of `v` is all-equal. Place two `alleq` copies with `#(.width(8))`. The `alleq` module is written for you.

~~~starter
module alleq #(parameter width = 8)
  (input logic [width-1:0] a, output logic y);
  assign y = &a | ~|a;
endmodule

module byte_flat(input logic [15:0] v, output logic y);
  logic hi_ok, lo_ok;
  // two alleq instances, then combine them
  assign y = 1'b0;
endmodule
~~~
~~~check
logic [15:0] v;
logic y;
byte_flat dut(.v(v), .y(y));
initial begin
  v = 16'hFF00; #1 `CHECK("FF00: both flat", y, 1'b1)
  v = 16'h0000; #1 `CHECK("0000: both flat", y, 1'b1)
  v = 16'hFFFF; #1 `CHECK("FFFF: both flat", y, 1'b1)
  v = 16'hFF0F; #1 `CHECK("FF0F: low byte mixed", y, 1'b0)
  v = 16'hF000; #1 `CHECK("F000: high byte mixed", y, 1'b0)
  $finish;
end
~~~
~~~solution
module alleq #(parameter width = 8)
  (input logic [width-1:0] a, output logic y);
  assign y = &a | ~|a;
endmodule

module byte_flat(input logic [15:0] v, output logic y);
  logic hi_ok, lo_ok;
  alleq #(.width(8)) hi_flat(.a(v[15:8]), .y(hi_ok));
  alleq #(.width(8)) lo_flat(.a(v[7:0]), .y(lo_ok));
  assign y = hi_ok & lo_ok;
endmodule
~~~
```

## Recap

- A **parameter** is a constant chosen when a copy is placed: `#(parameter width = 8)` goes between the module name and the ports.
- Use the name in bus declarations (`[width-1:0]`) and in replication (`{width{en}}`).
- `mux2 m(...)` uses the default width. `mux2 #(12) m(...)` or `mux2 #(.width(12)) m(...)` changes the width for that copy only.
- A wire wider than the instance's width loses its upper bits with at most a warning, never an error, so match the `#( )` to the wires you connect.
- One parameterized module replaces a whole family of copies, and a fix to it is a fix for all of them.
