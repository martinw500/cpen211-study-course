# Course practice: hierarchy and testbenches

Questions from the course's own material, plus a few new ones, on everything in this unit: instances, named and positional ports, parameters, and testbenches. Take your time and use the hints.

## From the lectures

```quiz
From Lecture 3 (Sep 17), slide 23: this module builds an 8-bit mux from two 4-bit ones.

~~~systemverilog
module mux2_8(input logic [7:0] d0, d1, input logic s,
              output logic [7:0] y);
  mux2 lsbmux(d0[3:0], d1[3:0], s, y[3:0]);
  mux2 msbmux(d0[7:4], d1[7:4], s, y[7:4]);
endmodule
~~~

With `s = 1`, `d0 = 8'h12` and `d1 = 8'hAB`, what is `y`? Type two hex digits.

= AB
hint: With `s = 1` each small mux passes its `d1` part.
hint: The low nibble of `y` is `d1[3:0] = B` and the high nibble is `d1[7:4] = A`.

> Both muxes share `s`, so both pick `d1`. The low mux gives `B`, the high mux gives `A`, so `y = 8'hAB`.
```

```quiz
From Lecture 7 (Oct 1), page 30: a `mux2` module is written with `#(parameter width = 8)`, and the slide places two copies:

~~~systemverilog
mux2 myMux(d0, d1, s, out);
mux2 #(12) lowmux(d0, d1, s, out);
~~~

Rewrite the first line so that `myMux` is 16 bits wide. Type the whole line.

= mux2 #(16) myMux(d0, d1, s, out);
= mux2 #(.width(16)) myMux(d0, d1, s, out);
= mux2 #(16) myMux(d0, d1, s, out)
= mux2 #(.width(16)) myMux(d0, d1, s, out)
hint: The width goes in `#( )`, as in the `lowmux` line.
hint: `#( )` sits between the module type `mux2` and the instance name `myMux`.

> `mux2 #(16) myMux(d0, d1, s, out);` sets `width` to 16 for this copy only (the named form `#(.width(16))` works too). With no `#( )`, as on the slide, `myMux` uses the default, 8.
```

## From Lab 2, smaller

The lab's `fulladder` is built from gate primitives, and its testbench reads the vectors `000_00` to `111_11` (columns `a b cin _ cout s`). Both come with the handout's tutorial part; what Lab 2 hands in is a different circuit, the ALU Decoder. Here the DUT is given (with two extra lines the page uses to build faulty copies, so its last gate drives `c_good`). You write the vector testbench, with the table inside it instead of a file.

```code
title: A vector testbench for the lab's full adder
lang: sv
hint: Fill in the 8 vectors from the table: `000_00`, `001_01`, `010_01`, `011_10`, `100_01`, `101_10`, `110_10`, `111_11`.
hint: The loop splits `{a, b, cin, coutexp, sexp} = tv[i];`, waits `#10;`, and compares both outputs with `!==`.
hint: `for (int i = 0; i < 8; i++) begin {a, b, cin, coutexp, sexp} = tv[i]; #10; if (s !== sexp || cout !== coutexp) errors = errors + 1; end`
Complete `tb`. Write the 8 vectors (the starter has `00` as the expected pair everywhere) and the loop. The page runs your testbench on a correct `fulladder` and on 16 faulty copies: 8 with `sum` wrong on one row, and 8 with `cout` wrong on one row. Keep the names `tb`, `errors` and `dut`, with no `$finish`.

~~~starter
module fulladder #(parameter BAD = 16)(input logic a, b, cin, output logic sum, cout);
  wire ns, n1, n2, n3, n4, s_good, c_good;   // wire: iverilog needs it for primitive outputs
  xor x1(ns, a, b);
  xor x2(s_good, ns, cin);
  and a1(n1, a, b);
  and a2(n2, a, cin);
  and a3(n3, b, cin);
  or o1(n4, n1, n2);
  or o2(c_good, n3, n4);
  assign sum  = (BAD == {1'b0, a, b, cin}) ? ~s_good : s_good;
  assign cout = (BAD == {1'b1, a, b, cin}) ? ~c_good : c_good;
endmodule

module tb;
  logic a, b, cin, s, cout, sexp, coutexp;
  logic [4:0] tv [0:7] = '{5'b000_00, 5'b001_00, 5'b010_00, 5'b011_00,
                           5'b100_00, 5'b101_00, 5'b110_00, 5'b111_00};
  int errors = 0;
  fulladder dut(.a(a), .b(b), .cin(cin), .sum(s), .cout(cout));
  initial begin
    // loop over the vectors
  end
endmodule
~~~
~~~check
tb t_ok();
wire dut_found = t_ok.dut.cout;  // no such wire if the DUT instance is not called dut
wire [15:0] caught;
for (genvar i = 0; i < 16; i++) begin : g
  tb t();
  defparam t.dut.BAD = i;
  assign caught[i] = t.errors > 0;
end
initial #10000 $finish;
final `CHECK_TRUE("your testbench runs until the page stops it", $time >= 10000, "your testbench ended the simulation early. Delete $finish (or $stop) from it: the page stops the simulation itself.")
final begin
  `CHECK_TRUE("a correct circuit gives no errors", t_ok.errors == 0, "your testbench reported errors for a correct circuit. Check the expected pairs: columns are cout then s.")
  `CHECK_TRUE("catches a wrong sum on every row", caught[7:0] === 8'hFF, $sformatf("rows missed (1 = missed, row 7 on the left): %b", ~caught[7:0]))
  `CHECK_TRUE("catches a wrong cout on every row", caught[15:8] === 8'hFF, $sformatf("rows missed (1 = missed, row 7 on the left): %b. Does your loop compare cout too?", ~caught[15:8]))
end
~~~
~~~solution
module fulladder #(parameter BAD = 16)(input logic a, b, cin, output logic sum, cout);
  wire ns, n1, n2, n3, n4, s_good, c_good;   // wire: iverilog needs it for primitive outputs
  xor x1(ns, a, b);
  xor x2(s_good, ns, cin);
  and a1(n1, a, b);
  and a2(n2, a, cin);
  and a3(n3, b, cin);
  or o1(n4, n1, n2);
  or o2(c_good, n3, n4);
  assign sum  = (BAD == {1'b0, a, b, cin}) ? ~s_good : s_good;
  assign cout = (BAD == {1'b1, a, b, cin}) ? ~c_good : c_good;
endmodule

module tb;
  logic a, b, cin, s, cout, sexp, coutexp;
  logic [4:0] tv [0:7] = '{5'b000_00, 5'b001_01, 5'b010_01, 5'b011_10,
                           5'b100_01, 5'b101_10, 5'b110_10, 5'b111_11};
  int errors = 0;
  fulladder dut(.a(a), .b(b), .cin(cin), .sum(s), .cout(cout));
  initial begin
    for (int i = 0; i < 8; i++) begin
      {a, b, cin, coutexp, sexp} = tv[i];
      #10;
      if (s !== sexp || cout !== coutexp) errors = errors + 1;
    end
  end
endmodule
~~~
```

## New questions

```quiz
A designer places `inhibit u1(stop, go, y);` for a module with the header `(input logic go, stop, output logic y)`. All three wires are one bit wide. Which edit fixes the circuit and cannot go wrong if the module's port order changes later?

- [ ] Swap the first two wires: `inhibit u1(go, stop, y);`. :: That fixes today's order, but it breaks again if someone reorders the module's ports.
- [x] Use names: `inhibit u1(.go(go), .stop(stop), .y(y));`
- [ ] Rename the wires in the parent to `go` and `stop`. :: Positional connection ignores names, so renaming changes nothing.
- [ ] Add a comment above the instance describing the port order. :: A comment is not checked by anything, so it cannot stop the mistake.

> Named connection matches by port name, so the order of the ports in either module no longer matters.
```

```quiz
A module `reg_gate` has `#(parameter width = 8)`. Which copy has a 16-bit data port?

- [ ] `reg_gate g(.data(d16));` :: With no `#( )`, the width is the default, 8, whatever wire you connect.
- [x] `reg_gate #(16) g(.data(d16));`
- [ ] `reg_gate g #(16) (.data(d16));` :: The `#( )` goes between the module type and the instance name, not after the name.
- [ ] `reg_gate [15:0] g(.data(d16));` :: A range after the type is not how parameters are set. Use `#( )`.

> Parameters are set with `#( )` between the module type and the instance name. A 16-bit wire alone does not change the module's width.
```

```code
title: The testbench that looks too early
lang: sv
hint: The DUT output arrives 5 time units after its input. The testbench looks after only 1.
hint: Make the wait after each input change longer than the delay, for example `#10`. Exactly `#5` is a tie with the output changing, so it is not safe.
hint: Change every `#1;` before a check to `#10;`.
This testbench is wrong: it checks before the DUT's output has settled, so it reports errors for a correct circuit. The DUT `slow_not` has a delay of 5. Fix the testbench only, by changing the waits. The page runs it on a correct `slow_not` and on a faulty one (ignore `BAD`), so keep both checks and the names `tb`, `errors` and `dut`, with no `$finish`.

~~~starter
module slow_not #(parameter BAD = 0)(input logic a, output logic y);
  assign #5 y = BAD ? a : ~a;   // BAD: the page uses it to build a faulty copy
endmodule

module tb;
  logic a, y;
  int errors = 0;
  slow_not dut(.a(a), .y(y));
  initial begin
    a = 0; #1;
    if (y !== 1'b1) errors = errors + 1;
    a = 1; #1;
    if (y !== 1'b0) errors = errors + 1;
  end
endmodule
~~~
~~~check
tb t_ok();
wire dut_found = t_ok.dut.y;  // no such wire if the DUT instance is not called dut
initial #1000 $finish;
final `CHECK_TRUE("your testbench runs until the page stops it", $time >= 1000, "your testbench ended the simulation early. Delete $finish (or $stop) from it: the page stops the simulation itself.")
tb t_bad();
defparam t_bad.dut.BAD = 1;
final `CHECK_TRUE("a correct circuit gives no errors", t_ok.errors == 0, "your testbench still reports errors for a correct circuit. Wait longer than the gate's delay before checking.")
final `CHECK_TRUE("a faulty circuit gives errors", t_bad.errors > 0, "your testbench reported no errors for a slow_not that outputs a instead of ~a. Keep both checks.")
~~~
~~~solution
module slow_not #(parameter BAD = 0)(input logic a, output logic y);
  assign #5 y = BAD ? a : ~a;   // BAD: the page uses it to build a faulty copy
endmodule

module tb;
  logic a, y;
  int errors = 0;
  slow_not dut(.a(a), .y(y));
  initial begin
    a = 0; #10;
    if (y !== 1'b1) errors = errors + 1;
    a = 1; #10;
    if (y !== 1'b0) errors = errors + 1;
  end
endmodule
~~~
```

## Recap

- Instances place copies of modules; connect by name so order cannot bite you.
- `#( )` sets parameters per copy, between the module type and the instance name.
- A testbench must wait past the circuit's delay, check with `!==`, and be tested against faulty circuits.
