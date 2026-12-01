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
From Lecture 7 (Oct 1), page 30: a `mux2` module is written with `#(parameter width = 8)`. How many bits wide is each data port of the copy `mux2 #(12) lowmux(d0, d1, s, out);`? Type the number.

= 12
hint: The number in `#( )` replaces the default.

> `#(12)` sets `width` to 12 for this copy only. A copy written without `#( )` would be 8 bits wide.
```

## From Lab 2, smaller

The lab's `fulladder` is built from gate primitives and its testbench reads the vectors `000_00` to `111_11` (columns `a b cin _ cout s`). The handout's tutorial part is not graded, and here the DUT is given. You write the vector testbench. Here is the DUT, with the table inside your testbench instead of a file.

```code
title: A vector testbench for the lab's full adder
lang: sv
hint: Fill in the 8 vectors from the table: `000_00`, `001_01`, `010_01`, `011_10`, `100_01`, `101_10`, `110_10`, `111_11`.
hint: The loop splits `{a, b, cin, coutexp, sexp} = tv[i];`, waits `#10;`, and compares both outputs with `!==`.
hint: `for (int i = 0; i < 8; i++) begin {a, b, cin, coutexp, sexp} = tv[i]; #10; if (s !== sexp || cout !== coutexp) errors = errors + 1; end`
Complete `tb`. Write the 8 vectors (the starter has `00` as the expected pair everywhere) and the loop. The page runs your testbench on a correct `fulladder` and on 8 faulty copies, each wrong on one row of `sum`.

~~~starter
module fulladder #(parameter BAD = 8)(input logic a, b, cin, output logic sum, output wire cout);
  wire ns, n1, n2, n3, n4, s_good;
  xor x1(ns, a, b);
  xor x2(s_good, ns, cin);
  and a1(n1, a, b);
  and a2(n2, a, cin);
  and a3(n3, b, cin);
  or o1(n4, n1, n2);
  or o2(cout, n3, n4);
  assign sum = (BAD == {a, b, cin}) ? ~s_good : s_good;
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
wire [7:0] caught;
for (genvar i = 0; i < 8; i++) begin : g
  tb t();
  defparam t.dut.BAD = i;
  assign caught[i] = t.errors > 0;
end
initial #10000 $finish;
final begin
  `CHECK_TRUE("a correct circuit gives no errors", t_ok.errors == 0, "your testbench reported errors for a correct circuit. Check the expected pairs: columns are cout then s.")
  `CHECK_TRUE("catches a wrong sum on every row", caught === 8'hFF, $sformatf("rows missed (1 = missed, row 7 on the left): %b", ~caught))
end
~~~
~~~solution
module fulladder #(parameter BAD = 8)(input logic a, b, cin, output logic sum, output wire cout);
  wire ns, n1, n2, n3, n4, s_good;
  xor x1(ns, a, b);
  xor x2(s_good, ns, cin);
  and a1(n1, a, b);
  and a2(n2, a, cin);
  and a3(n3, b, cin);
  or o1(n4, n1, n2);
  or o2(cout, n3, n4);
  assign sum = (BAD == {a, b, cin}) ? ~s_good : s_good;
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
hint: Make the wait after each input change at least as long as the delay, for example `#10`.
hint: Change every `#1;` before a check to `#10;`.
This testbench is wrong: it checks before the DUT's output has settled, so it reports errors for a correct circuit. The DUT `slow_not` has a delay of 5. Fix the testbench only, by changing the waits.

~~~starter
module slow_not(input logic a, output logic y);
  assign #5 y = ~a;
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
initial #1000 $finish;
final `CHECK_TRUE("a correct circuit gives no errors", t_ok.errors == 0, "your testbench still reports errors for a correct circuit. Wait longer than the gate's delay before checking.")
~~~
~~~solution
module slow_not(input logic a, output logic y);
  assign #5 y = ~a;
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
