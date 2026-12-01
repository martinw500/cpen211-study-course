# Test vectors

```video
I804SUu1fw4 | Self-Checking Testbench with readmemb (Combinational Circuit) [My HDL Workflow | Tutorial 3] · Tan En De · 12 min
```

By the end of this lesson you can keep a testbench's inputs and expected outputs as a table of **test vectors**, loop over the table with a `for` loop, and read the testbench that Lab 2 uses.

The video and Lab 2 read the vectors from a file with `$readmemb`. That cannot work on this page: your code runs in a folder that holds only your code and the page's check, so there is no `.tv` file to read. Your testbenches below keep the same table inside the code, in an array. Everything else works the same, and Step 2 shows the file version in full, to read.

## Step 1: A test vector is a truth-table row

[Self-checking testbenches](#/m2-hier-3) wrote one `if` per row. For 8 rows that was long, and for 16 rows it would be longer. The fix is to keep the rows as data. A **test vector** is one row of the truth table: the inputs, then the expected output, glued into one binary number.

For the lecture's circuit `y = b'c' + ab'`, the row `a=1, b=0, c=0` expects `y = 1`, so its vector is `1001`. The lab files write it as `100_1`. An underscore in a binary number is ignored ([Decimal to binary, and how many bits you need](#/m1-num-2) used it for readability), so `100_1` and `1001` are the same. The underscore only marks where the inputs end and the expected output begins.

The whole circuit's vector file is its truth table, one vector per row:

```text
// abc_y
000_1
001_0
010_0
011_0
100_1
101_1
110_0
111_0
```

A vector is just the inputs and the answer joined with the concatenation braces `{ }` from [Bytes, words and big powers of two](#/m1-num-4).

```code
title: Build a vector
lang: sv
hint: Press Check. The starter always puts 0 at the end, so rows where `y` is 1 fail.
hint: The last bit is the expected output `y = b'c' + ab'`, which is `~b & ~c | a & ~b`.
hint: `assign v = {a, b, c, ~b & ~c | a & ~b};`
Write `row_vec`. Its inputs are one row, `a`, `b` and `c`, and its output `v` is the 4-bit test vector for that row: the three inputs, then the expected `y = b'c' + ab'`.

~~~starter
module row_vec(input logic a, b, c, output logic [3:0] v);
  assign v = {a, b, c, 1'b0};
endmodule
~~~
~~~check
logic a, b, c;
logic [3:0] v;
row_vec dut(.a(a), .b(b), .c(c), .v(v));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), v, {a, b, c, (~b & ~c) | (a & ~b)})
  end
  $finish;
end
~~~
~~~solution
module row_vec(input logic a, b, c, output logic [3:0] v);
  assign v = {a, b, c, ~b & ~c | a & ~b};
endmodule
~~~
```

```quiz
In the Lab 2 test-vector file for the full adder, each line is `a b cin _ cout s`. What is the expected `s` for the line `101_10`? Type 0 or 1.

= 0
hint: Split the line: the inputs `a b cin` are `101`, and the expected outputs `cout s` are `10`.
hint: The expected outputs are written `cout` first, then `s`.

> After the underscore the order is `cout` then `s`, so `10` means `cout = 1` and `s = 0`. (The inputs 1, 0, 1 add up to two ones, which is `10` in binary, so this fits.) Always read a vector with its column order in mind.
```

## Step 2: How the Lab 2 testbench uses them

Here is the testbench the lecture and Lab 2 use, as the Lab 2 handout gives it, with the comments and one extra print line removed. It tests the lab's full adder, whose vector file is the table above with five columns:

```text
// a b cin _ cout s
000_00
001_01
010_01
011_10
100_01
101_10
110_10
111_11
```

```systemverilog
module testbench();
  logic        clk, reset;
  logic        a, b, cin, s, cout, sexpected, coutexpected;
  logic [31:0] vectornum, errors;
  logic [4:0]  testvectors [10000:0];       // room for 10001 vectors

  fulladder dut(a, b, cin, s, cout);        // the device under test

  always begin                              // generate a clock
    clk = 1; #5; clk = 0; #5;
  end

  initial begin
    $readmemb("testbench.tv", testvectors); // load the file into the array
    vectornum = 0; errors = 0;
    reset = 1; #22; reset = 0;
  end

  always @(posedge clk) begin               // apply on the rising edge
    #1;
    {a, b, cin, coutexpected, sexpected} = testvectors[vectornum];
  end

  always @(negedge clk)                     // check on the falling edge
    if (~reset) begin
      if (s !== sexpected || cout !== coutexpected) begin
        $display("Error: inputs = %b", {a, b, cin});
        errors = errors + 1;
      end
      vectornum = vectornum + 1;
      if (testvectors[vectornum] === 5'bx) begin   // all x: no more vectors
        $display("%d tests completed with %d errors", vectornum, errors);
        $stop;
      end
    end
endmodule
```

Part by part:

- `testvectors [10000:0]` is an **array** of 10001 slots, each a 5-bit number. A file with 8 lines fills 8 slots. The unused slots stay `x`.
- `always begin clk = 1; #5; clk = 0; #5; end` makes a clock, as in [Clock signals, and why a button is a bad clock](#/m1-time-3). Here it only **paces** the test, like a metronome. No flip-flop is involved; those are the next module.
- `$readmemb("testbench.tv", testvectors)` reads a text file of binary numbers into the array. (`$readmemh` reads hex.) The `_` and `//` lines in the file are ignored.
- `always @(posedge clk)` runs its block each time `clk` rises. It waits `#1`, then splits the next vector with `{a, b, cin, coutexpected, sexpected} = testvectors[vectornum];`. The braces are on the **left**, as in `{cout, s} = a + b` from [Adding binary numbers, and overflow](#/m1-num-5). Inputs are applied just after the rising edge.
- `always @(negedge clk)` runs on each falling edge, half a period later. The outputs have settled, so it compares them with `!==` and counts errors. `~reset` skips the first cycles.
- When the next slot is all `x`, the vectors have run out, so it prints the totals and stops.

```quiz
Why does this testbench apply the inputs on the rising edge but check the outputs on the falling edge?

- [ ] The circuit only works on rising edges, so it has to be fed new inputs only then. :: The full adder is combinational. It has no clock and reacts whenever its inputs change.
- [x] Half a clock period passes between them, which lets the circuit settle.
- [ ] It makes the testbench run twice as many tests in each clock period. :: Each period applies exactly one vector and checks exactly one vector. Nothing doubles.
- [ ] It saves the expected value so the output cannot change after the check. :: Nothing is saved. The expected value comes from the table and does not change.

> It is the same lesson as the `#10` wait in the last lesson: change the inputs, give the circuit time to settle (longer than `tpd`), then look. Rising edge applies, falling edge checks, so five time units pass in between.
```

```code
title: Split a vector
lang: sv
hint: Press Check. The row `011_10` fails: `s` and `cout` came out swapped.
hint: The file's order after the underscore is `cout` then `s`.
hint: `assign {a, b, cin, cout, s} = v;`
Write the one line of `split_vec`. The 5-bit vector `v` is in the Lab 2 order, `a b cin _ cout s`. Split it onto the five outputs with a concatenation on the left. The starter has the last two swapped.

~~~starter
module split_vec(input logic [4:0] v,
                 output logic a, b, cin, cout, s);
  assign {a, b, cin, s, cout} = v;
endmodule
~~~
~~~check
logic [4:0] v;
logic a, b, cin, cout, s;
split_vec dut(.v(v), .a(a), .b(b), .cin(cin), .cout(cout), .s(s));
initial begin
  v = 5'b001_01; #1 `CHECK("001_01", {a, b, cin, cout, s}, 5'b00101)
  v = 5'b011_10; #1 `CHECK("011_10", {a, b, cin, cout, s}, 5'b01110)
  v = 5'b101_10; #1 `CHECK("101_10", {a, b, cin, cout, s}, 5'b10110)
  v = 5'b111_11; #1 `CHECK("111_11", {a, b, cin, cout, s}, 5'b11111)
  $finish;
end
~~~
~~~solution
module split_vec(input logic [4:0] v,
                 output logic a, b, cin, cout, s);
  assign {a, b, cin, cout, s} = v;
endmodule
~~~
```

## Step 3: A table and a loop

On this page the table lives inside the module as an array with a starting value. The `'{ ... }` form lists one value per slot:

```systemverilog
logic [3:0] tv [0:7] = '{4'b000_1, 4'b001_0, 4'b010_0, 4'b011_0,
                         4'b100_1, 4'b101_1, 4'b110_0, 4'b111_0};
```

`tv [0:7]` is 8 slots, numbered 0 to 7, each a 4-bit number. `tv[3]` is the fourth one, `4'b011_0`. Then a **`for` loop** visits each slot:

```systemverilog
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c, ye} = tv[i];     // split the vector: inputs, then expected output
    #10;                       // let the circuit settle
    if (y !== ye) errors = errors + 1;
  end
end
```

The `for` header has three parts: `int i = 0` starts a counter at 0 ([Contamination delay and the critical path](#/m2-block-4) explains `int`), `i < 8` keeps going while that is true, and `i++` adds 1 after each pass. So `i` takes the values 0 to 7, and the body runs eight times. Trace `i = 3`: `tv[3]` is `4'b011_0`, so `a=0, b=1, c=1` and `ye=0`. The loop sets the inputs, waits, and compares `y` with 0.

The table is now the only place that knows the answers. To test another circuit you change the table and the instance, and the loop stays.

```code
title: A loop over the vectors
lang: sv
hint: Fill in the table first: `y = a ? b : c`. For `abc = 001` that is `c = 1`, so the vector is `4'b001_1`.
hint: In the loop, split `tv[i]` into `{a, b, c, ye}`, wait `#10;`, then compare `y !== ye` and add 1 to `errors`.
hint: `for (int i = 0; i < 8; i++) begin {a, b, c, ye} = tv[i]; #10; if (y !== ye) errors = errors + 1; end`
The DUT `pick` outputs `b` when `a` is 1 and `c` when `a` is 0. Complete `tb`: write the expected `y` into each of the 8 vectors (the starter has 0 everywhere) and write the `for` loop. The page runs your testbench on a correct `pick` and on eight faulty copies, each wrong on one row. As in [Self-checking testbenches](#/m2-hier-3), keep the names `tb`, `errors` and `dut` (the page reads them), and write no `$finish`.

~~~starter
module pick #(parameter BAD = 8)(input logic a, b, c, output logic y);
  logic good;
  assign good = a ? b : c;
  assign y = (BAD == {1'b0, a, b, c}) ? ~good : good;
endmodule

module tb;
  logic a, b, c, y, ye;
  logic [3:0] tv [0:7] = '{4'b000_0, 4'b001_0, 4'b010_0, 4'b011_0,
                           4'b100_0, 4'b101_0, 4'b110_0, 4'b111_0};
  int errors = 0;
  pick dut(.a(a), .b(b), .c(c), .y(y));
  initial begin
    // loop over the 8 vectors
  end
endmodule
~~~
~~~check
tb t_ok();
wire dut_found = t_ok.dut.y;  // no such wire if the DUT instance is not called dut
wire [7:0] caught;
for (genvar i = 0; i < 8; i++) begin : g
  tb t();
  defparam t.dut.BAD = i;
  assign caught[i] = t.errors > 0;
end
initial #10000 $finish;
final `CHECK_TRUE("your testbench runs until the page stops it", $time >= 10000, "your testbench ended the simulation early. Delete $finish (or $stop) from it: the page stops the simulation itself.")
final begin
  `CHECK_TRUE("a correct circuit gives no errors", t_ok.errors == 0, "your testbench reported errors for a correct circuit. Check the expected values in the table.")
  `CHECK_TRUE("catches a wrong y on every row", caught === 8'hFF, $sformatf("rows it missed (1 = missed, row 7 on the left): %b. Does the loop visit every vector?", ~caught))
end
~~~
~~~solution
module pick #(parameter BAD = 8)(input logic a, b, c, output logic y);
  logic good;
  assign good = a ? b : c;
  assign y = (BAD == {1'b0, a, b, c}) ? ~good : good;
endmodule

module tb;
  logic a, b, c, y, ye;
  logic [3:0] tv [0:7] = '{4'b000_0, 4'b001_1, 4'b010_0, 4'b011_1,
                           4'b100_0, 4'b101_0, 4'b110_1, 4'b111_1};
  int errors = 0;
  pick dut(.a(a), .b(b), .c(c), .y(y));
  initial begin
    for (int i = 0; i < 8; i++) begin
      {a, b, c, ye} = tv[i];
      #10;
      if (y !== ye) begin
        $display("Error: inputs = %b", {a, b, c});
        errors = errors + 1;
      end
    end
  end
endmodule
~~~
```

```quiz
A testbench has 8 vectors but its loop says `for (int i = 0; i < 7; i++)`. The circuit has a fault only on the row `111`. What does the testbench report?

- [ ] One error, because the loop reaches the faulty row eventually. :: With `i < 7`, `i` stops at 6. The loop never reaches slot 7, where the `111` vector lives.
- [ ] An error, because 8 vectors with a 7-step loop is a mismatch. :: The simulator does not compare the loop count with the table. It just runs the loop it was given.
- [x] Zero errors. The last vector is never applied, so the fault is missed.
- [ ] Zero errors, because the first seven rows tell you the circuit is fine. :: Each row is its own case. A circuit can be right on seven rows and wrong on the eighth.

> `i < 7` runs `i = 0` to `6`: seven passes, not eight. Slot 7 is never used. An off-by-one in the loop bound is a classic way for a testbench to pass a faulty circuit, which is why the page tests your testbench against faulty circuits.
```

## Step 4: Too many rows to type

A circuit with N inputs has 2^N rows. Typing every vector is fine for 3 inputs, but not for 16 (65,536 vectors). Two ideas help:

- **Let the testbench compute the expected value**, from a short description that is obviously right, and loop over every input. The vector table disappears: the loop counter itself is the input.
- **Test only the interesting inputs** when even the loop is too big.

Here is the first idea. The circuit `two_up` has a 4-bit input `a` and outputs 1 when at least two of its bits are 1. The testbench counts the ones with `$countones(a)`, a built-in function that returns how many bits of `a` are 1, and compares. The loop counter `i` is an `int` (32 bits), so `i[3:0]` takes its low 4 bits to fit the 4-bit `a`:

```systemverilog
for (int i = 0; i < 16; i++) begin
  a = i[3:0]; #10;
  if (y !== ($countones(a) >= 2)) errors = errors + 1;
end
```

Trace `i = 6`: `a = 4'b0110`, which has two 1s, so the expected value is 1. For `i = 8`, `a = 4'b1000` has one 1, so the expected value is 0. The right side is a 1-bit true-or-false, which `!==` can compare with the 1-bit `y`.

```code
title: Compute the expected value
lang: sv
hint: Loop `i` from 0 to 15 so every 4-bit value is applied.
hint: Set `a = i[3:0];`, wait `#10;`, then compare `y` with `$countones(a) >= 2`.
hint: `for (int i = 0; i < 16; i++) begin a = i[3:0]; #10; if (y !== ($countones(a) >= 2)) errors = errors + 1; end`
Write the loop for `tb`. The DUT `two_up` is 1 when at least two bits of `a` are 1. Apply all 16 values and compare `y` with `$countones(a) >= 2`. The page checks your testbench against a correct `two_up` and 16 faulty copies, each wrong on one input value.

~~~starter
module two_up #(parameter BAD = 16)(input logic [3:0] a, output logic y);
  logic good;
  assign good = (a[0] & a[1]) | (a[0] & a[2]) | (a[0] & a[3])
              | (a[1] & a[2]) | (a[1] & a[3]) | (a[2] & a[3]);
  assign y = (BAD == a) ? ~good : good;
endmodule

module tb;
  logic [3:0] a;
  logic y;
  int errors = 0;
  two_up dut(.a(a), .y(y));
  initial begin
    // loop over all 16 values of a
  end
endmodule
~~~
~~~check
tb t_ok();
wire dut_found = t_ok.dut.y;  // no such wire if the DUT instance is not called dut
wire [15:0] caught;
for (genvar i = 0; i < 16; i++) begin : g
  tb t();
  defparam t.dut.BAD = i;
  assign caught[i] = t.errors > 0;
end
initial #10000 $finish;
final `CHECK_TRUE("your testbench runs until the page stops it", $time >= 10000, "your testbench ended the simulation early. Delete $finish (or $stop) from it: the page stops the simulation itself.")
final begin
  `CHECK_TRUE("a correct circuit gives no errors", t_ok.errors == 0, "your testbench reported errors for a correct circuit. Is each expected value right, and do you wait long enough after setting the inputs?")
  `CHECK_TRUE("catches a wrong y on every input value", caught === 16'hFFFF, $sformatf("input values it missed (1 = missed, value 15 on the left): %b", ~caught))
end
~~~
~~~solution
module two_up #(parameter BAD = 16)(input logic [3:0] a, output logic y);
  logic good;
  assign good = (a[0] & a[1]) | (a[0] & a[2]) | (a[0] & a[3])
              | (a[1] & a[2]) | (a[1] & a[3]) | (a[2] & a[3]);
  assign y = (BAD == a) ? ~good : good;
endmodule

module tb;
  logic [3:0] a;
  logic y;
  int errors = 0;
  two_up dut(.a(a), .y(y));
  initial begin
    for (int i = 0; i < 16; i++) begin
      a = i[3:0]; #10;
      if (y !== ($countones(a) >= 2)) errors = errors + 1;
    end
  end
endmodule
~~~
```

The second idea is for circuits where even a loop is too long. Lab 2's ALU decoder says to test "all the interesting inputs". The simulator can run 65,536 vectors in a blink, but 2^32 is about 4.3 billion, and 2^64 about 18 billion billion.

```quiz
Which of these circuits can you test on **every** input row in a loop?

- [x] A 7-input decoder: 2^7 = 128 rows.
- [x] A 16-input function: 2^16 = 65,536 rows.
- [ ] A 32-bit adder, whose two 32-bit inputs make 64 input bits. :: That is 2^64, about 18 billion billion rows. No simulator finishes that, so you test chosen values: zero, all ones, the carries.
- [ ] A 32-input AND gate: 2^32, about 4.3 billion rows, is fine for a simulator. :: A simulator like this page's would need hours for that. And you do not need them: it is 1 only for all ones, so test all ones and each single-zero input.

> Count the rows first. Up to a few tens of thousands, loop over everything and compute the expected value. Beyond that, test the inputs a fault is most likely to hide in: all 0s, all 1s, one bit different from the rest, the ends of the range.
```

## Step 5: Put it together: primes and multiples of 3

The circuit is the one from DDCA Exercises 2.35 and 4.19, which you built in [Course practice: Karnaugh maps](#/m2-kmap-practice). It has a 4-bit input `a` and two outputs. `p` is 1 when `a` is prime (2, 3, 5, 7, 11, 13), and `d` is 1 when `a` is divisible by 3, with 0 not counting, as in the textbook's solution (3, 6, 9, 12, 15). The task here is new: write a test-vector testbench for it.

The vector has the input first and then the two expected outputs: `aaaa_pd`. For `a = 6` it is `0110_01`: not prime, divisible by 3. For `a = 7` it is `0111_10`.

```code
title: A vector testbench for primes and multiples of 3
lang: sv
hint: Fill in the 16 vectors one row at a time: for each `aaaa`, write `p` then `d`. For example 2 is `0010_10` and 3 is `0011_11`.
hint: The loop splits `{a, pe, de} = tv[i];`, waits, then compares both outputs, `p !== pe || d !== de`.
hint: `for (int i = 0; i < 16; i++) begin {a, pe, de} = tv[i]; #10; if (p !== pe || d !== de) errors = errors + 1; end`
Complete `tb`. Each vector is `aaaa_pd`. Fill in all 16 expected `pd` pairs (the starter has `00` everywhere) and write the loop that checks both outputs. The page runs your testbench on a correct `pd_unit` and on 32 faulty copies: one for each input value where `p` is wrong, and one for each where `d` is wrong.

~~~starter
module pd_unit #(parameter BADP = 16, BADD = 16)
  (input logic [3:0] a, output logic p, d);
  logic gp, gd;
  assign gp = (a == 2) | (a == 3) | (a == 5) | (a == 7) | (a == 11) | (a == 13);
  assign gd = (a == 3) | (a == 6) | (a == 9) | (a == 12) | (a == 15);
  assign p = (BADP == a) ? ~gp : gp;
  assign d = (BADD == a) ? ~gd : gd;
endmodule

module tb;
  logic [3:0] a;
  logic p, d, pe, de;
  logic [5:0] tv [0:15] = '{6'b0000_00, 6'b0001_00, 6'b0010_00, 6'b0011_00,
                            6'b0100_00, 6'b0101_00, 6'b0110_00, 6'b0111_00,
                            6'b1000_00, 6'b1001_00, 6'b1010_00, 6'b1011_00,
                            6'b1100_00, 6'b1101_00, 6'b1110_00, 6'b1111_00};
  int errors = 0;
  pd_unit dut(.a(a), .p(p), .d(d));
  initial begin
    // loop over the 16 vectors
  end
endmodule
~~~
~~~check
tb t_ok();
wire dut_found = t_ok.dut.d;  // no such wire if the DUT instance is not called dut
wire [15:0] caught_p, caught_d;
for (genvar i = 0; i < 16; i++) begin : g
  tb tp();
  defparam tp.dut.BADP = i;
  assign caught_p[i] = tp.errors > 0;
  tb td();
  defparam td.dut.BADD = i;
  assign caught_d[i] = td.errors > 0;
end
initial #20000 $finish;
final `CHECK_TRUE("your testbench runs until the page stops it", $time >= 20000, "your testbench ended the simulation early. Delete $finish (or $stop) from it: the page stops the simulation itself.")
final begin
  `CHECK_TRUE("a correct circuit gives no errors", t_ok.errors == 0, "your testbench reported errors for a correct circuit. Check the 16 expected pairs.")
  `CHECK_TRUE("catches a wrong p on every input value", caught_p === 16'hFFFF, $sformatf("values where a wrong p went unnoticed (1 = missed, value 15 on the left): %b", ~caught_p))
  `CHECK_TRUE("catches a wrong d on every input value", caught_d === 16'hFFFF, $sformatf("values where a wrong d went unnoticed (1 = missed, value 15 on the left): %b. Does your loop compare d too?", ~caught_d))
end
~~~
~~~solution
module pd_unit #(parameter BADP = 16, BADD = 16)
  (input logic [3:0] a, output logic p, d);
  logic gp, gd;
  assign gp = (a == 2) | (a == 3) | (a == 5) | (a == 7) | (a == 11) | (a == 13);
  assign gd = (a == 3) | (a == 6) | (a == 9) | (a == 12) | (a == 15);
  assign p = (BADP == a) ? ~gp : gp;
  assign d = (BADD == a) ? ~gd : gd;
endmodule

module tb;
  logic [3:0] a;
  logic p, d, pe, de;
  logic [5:0] tv [0:15] = '{6'b0000_00, 6'b0001_00, 6'b0010_10, 6'b0011_11,
                            6'b0100_00, 6'b0101_10, 6'b0110_01, 6'b0111_10,
                            6'b1000_00, 6'b1001_01, 6'b1010_00, 6'b1011_10,
                            6'b1100_01, 6'b1101_10, 6'b1110_00, 6'b1111_01};
  int errors = 0;
  pd_unit dut(.a(a), .p(p), .d(d));
  initial begin
    for (int i = 0; i < 16; i++) begin
      {a, pe, de} = tv[i];
      #10;
      if (p !== pe || d !== de) errors = errors + 1;
    end
  end
endmodule
~~~
```

## Recap

- A **test vector** is one truth-table row, the inputs then the expected outputs, as in `100_1`. Underscores are ignored and only help reading.
- A vector is split with a concatenation on the left: `{a, b, c, ye} = tv[i];`.
- The Lab 2 testbench loads a `.tv` file with `$readmemb`, applies a vector on each rising clock edge, checks on the falling edge, and stops at an all-`x` slot. On this page the table is an inline array, because there is no file.
- A `for` loop `for (int i = 0; i < N; i++)` visits every vector. Check the bound: `i < N - 1` silently skips the last one.
- For many rows, let the testbench compute the expected value. For too many rows, test the interesting inputs: all 0s, all 1s, one bit different, the ends of the range.
