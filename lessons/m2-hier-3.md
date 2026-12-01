# Self-checking testbenches

```video
sGQoBnFcmwc | Writing a Verilog Testbench · aldecinc · 9 min
Hu9V0_ffp30 | How to Write a SystemVerilog TestBench (SystemVerilog Tutorial #3) · Charles Clayton · 5 min
```

By the end of this lesson you can write a testbench that applies inputs to a circuit, checks every output by itself, and counts the errors.

## Step 1: A testbench is a module with no ports

Every Check button on this site has been a **testbench**: a module that plugs in your circuit (the **device under test**, or **DUT**), sets its inputs, waits, and compares its outputs with the right answers. [A bit on a wire](#/m1-gate-1) taught you to read one, with `initial begin`, `#1`, `dut(.a(a), .y(y))` and `` `CHECK ``. Now you write the whole thing yourself.

A testbench is only for simulation. It is never turned into gates. That is why it can do things hardware cannot, like waiting `#10` and printing text. Unlike a circuit, it has **no ports**: there is nothing outside it to drive its inputs, so it drives them itself.

Here is the circuit used in the lecture, `y = b'c' + ab'`, and the outline of its testbench (From Lecture 7, Oct 1):

```systemverilog
module sillyfunction(input logic a, b, c, output logic y);
  assign y = ~b & ~c | a & ~b;
endmodule

module tb;                                  // no ports
  logic a, b, c, y;                         // the testbench's own wires
  sillyfunction dut(.a(a), .b(b), .c(c), .y(y));    // plug in the DUT
  initial begin
    // set inputs, wait, check outputs
  end
endmodule
```

The testbench owns the wires `a`, `b`, `c` and `y`. It sets `a`, `b` and `c` with `=` inside `initial`. The DUT drives `y`. Nothing else is needed.

In the code on this page, the DUT has two extra things. Its last line has a delay, `#3`, like a real gate. And it has a parameter `BAD` ([Parameterized modules](#/m2-hier-2)): the page uses it to build faulty copies of the circuit, to see whether your testbench notices. Leave both alone.

```quiz
In `tb` above, who sets the value of the wire `a`?

- [ ] The DUT, because `a` is one of its ports and the DUT is the circuit that uses it. :: `a` is an input port of the DUT. The DUT only reads it.
- [ ] Nobody. Its value must be passed in from outside the testbench, through its header. :: A testbench has no ports, so nothing outside it can pass anything in.
- [ ] The `assign` inside `sillyfunction`, because that line mentions `a` on its right side. :: That `assign` reads `a` and drives `y`. It never writes `a`.
- [x] The `initial` block of the testbench, with a line like `a = 1;`, since the testbench owns `a`.

> A circuit gets its inputs from outside through ports. A testbench is the outside, so it sets the inputs itself, in an `initial` block. The DUT drives only `y`.
```

```quiz
Which of these can only be in a testbench, never in a circuit that is turned into gates?

- [ ] `assign y = ~a;`, a continuous assignment that connects one wire to another. :: This is a gate. It is exactly what circuits are made of.
- [ ] A module with input and output ports that connect it to the rest of a design. :: Every circuit module has ports. They are how it connects to the rest of the design.
- [x] `#10;` inside an `initial` block, which pauses for 10 time units before the next line runs.
- [ ] A named instance of another module, such as `sillyfunction dut(...)`, placed inside a module. :: Circuits are built from instances too, as in [Building a module from modules](#/m2-hier-1).

> A delay like `#10;` is something a simulator can do and a wire cannot: wires do not wait for you. Delays and `initial` blocks are for simulation only. The lecture says the same: a testbench is **not synthesizable**.
```

## Step 2: Apply the inputs one at a time

The simplest testbench only applies inputs. It goes through every row of the truth table, and you watch the outputs in a waveform. Here is the lecture's first testbench, rewritten with named ports:

```systemverilog
module tb;
  logic a, b, c, y;
  sillyfunction dut(.a(a), .b(b), .c(c), .y(y));
  initial begin
    a = 0; b = 0; c = 0; #10;     // row 000, hold for 10 time units
    c = 1; #10;                   // row 001
    b = 1; c = 0; #10;            // row 010
    c = 1; #10;                   // row 011
    a = 1; b = 0; c = 0; #10;     // row 100
    // ...and so on
  end
endmodule
```

Each `#10;` holds the row for 10 time units. The wait is needed because a real circuit takes time to settle ([Gates take time: propagation delay](#/m1-time-1)). The slowest delay from input to output is `tpd` ([Contamination delay and the critical path](#/m2-block-4)), so you wait longer than that before you look at `y`. The DUT on this page takes 3 time units, so 10 is plenty.

```quiz
A DUT has `assign #3 y = ~a;`. Your testbench sets `a = 1;`, waits `#1;`, and then reads `y`, which was 1 before. What does it see?

- [ ] 0, because a gate reacts immediately to the new input and has no delay of its own. :: The `#3` says the output changes 3 units after the input. After 1 unit the gate has not changed yet.
- [x] 1, the old value, because the gate has not yet changed its output.
- [ ] `x`, because the simulator never lets you read a signal while it is still changing. :: A signal can be read at any time. It simply shows its current value, which here is still the old one.
- [ ] 0, because `#1` is long enough for one gate. :: One gate is not always one time unit. The gate here has a delay of 3, so 1 is too short.

> The output changes only after its delay. Checking too early reads the old value, and a correct circuit looks broken. So the wait must be longer than `tpd`. (Waiting exactly `tpd` is a tie: the output changes at that same instant, and the simulator may run your check just before or just after the change.)
```

```code
title: Visit every row
lang: sv
hint: There are 8 rows, so after the first row you need seven more lines of the form `a = ...; b = ...; c = ...; #10;`.
hint: Write the rows in binary order: 001, 010, 011, 100, 101, 110, 111.
hint: `a = 0; b = 0; c = 1; #10;` then `a = 0; b = 1; c = 0; #10;` and so on up to `a = 1; b = 1; c = 1; #10;`
Finish this testbench so it applies all 8 input rows, each held for 10 time units. Only the first row is written. The page watches the DUT's inputs and tells you which rows it never saw. Do not write `$finish` (the line that ends a simulation, which every check so far ended with): the page ends the simulation for you.

~~~starter
module sillyfunction #(parameter BAD = 8)(input logic a, b, c, output logic y);
  logic good;
  assign good = ~b & ~c | a & ~b;
  assign #3 y = (BAD == {1'b0, a, b, c}) ? ~good : good;
endmodule

module tb;
  logic a, b, c, y;
  sillyfunction dut(.a(a), .b(b), .c(c), .y(y));
  initial begin
    a = 0; b = 0; c = 0; #10;
    // the other 7 rows
  end
endmodule
~~~
~~~check
tb t();
logic [7:0] seen = 0;
initial #1 seen[{t.dut.a, t.dut.b, t.dut.c}] = 1'b1;
always @(t.dut.a, t.dut.b, t.dut.c) #1 seen[{t.dut.a, t.dut.b, t.dut.c}] = 1'b1;
initial #1000 $finish;
final begin
  for (int i = 0; i < 8; i++)
    `CHECK_TRUE($sformatf("row a=%b b=%b c=%b applied", i[2], i[1], i[0]), seen[i] === 1'b1, "your testbench never applied this row")
end
~~~
~~~solution
module sillyfunction #(parameter BAD = 8)(input logic a, b, c, output logic y);
  logic good;
  assign good = ~b & ~c | a & ~b;
  assign #3 y = (BAD == {1'b0, a, b, c}) ? ~good : good;
endmodule

module tb;
  logic a, b, c, y;
  sillyfunction dut(.a(a), .b(b), .c(c), .y(y));
  initial begin
    a = 0; b = 0; c = 0; #10;
    c = 1; #10;
    b = 1; c = 0; #10;
    c = 1; #10;
    a = 1; b = 0; c = 0; #10;
    c = 1; #10;
    b = 1; c = 0; #10;
    c = 1; #10;
  end
endmodule
~~~
```

## Step 3: Make it check itself

Watching a waveform does not scale. A **self-checking testbench** compares the output with the expected value and reports a failure itself. From Lecture 7 (Oct 1):

```systemverilog
a = 0; b = 0; c = 0; #10;
if (y !== 1'b1) $display("000 failed.");
c = 1; #10;
if (y !== 1'b0) $display("001 failed.");
```

After each row, wait, then ask: is `y` different from what it should be? If so, print a message with `$display`, which writes a line of text to the simulator's output. To count failures, add a variable and increase it in the same `if`:

```systemverilog
int errors = 0;    // declared next to the other signals; 0 means no failure yet
...
if (y !== 1'b1) begin
  $display("000 failed.");
  errors = errors + 1;
end
```

`int` is a whole-number variable, as in [Contamination delay and the critical path](#/m2-block-4). The page shows only the check rows, not what `$display` prints, so it reads your `errors` variable instead. A good testbench ends with `errors` equal to 0 for a correct circuit and above 0 for a faulty one.

**Why `!==`?** The three-character `!==` (and `===`) treats `x` and `z` as values that can be compared. With `!=`, comparing `x` with 1 gives `x` ("unknown"), and an `if` treats unknown as false, so an `x` output would **not** be reported. Recall from [Two drivers on one wire: contention and tristates](#/m2-gates-3) that `x` is how a broken circuit shows up, and that every `CHECK` on this site uses `===` for the same reason.

```quiz
Your DUT output `y` is `x` because nothing drives it. The testbench has `if (y != 1'b1) errors = errors + 1;`. How many errors does it count?

- [ ] One, because `x` is not equal to 1, so the two sides differ and the `if` runs. :: Comparing with `x` does not give "true". The result is unknown, and an `if` treats unknown as false.
- [x] None: `x != 1` is unknown, so the `if` is skipped and the bug goes unreported.
- [ ] None, because a signal with no driver is skipped by the simulator and never compared. :: Nothing is skipped. The comparison runs, and its answer is unknown.
- [ ] The simulator stops with an error as soon as it compares a value that is `x`. :: It does not stop. The simulation carries on and the `if` simply fails to fire.

> `!=` only compares clean 0s and 1s. With `x` on one side the answer is unknown, and the bug is not counted. `y !== 1'b1` is true when `y` is `x`, so the error is counted. A testbench that cannot see `x` can pass a circuit that is not even connected.
```

```code
title: Self-checking, all 8 rows
lang: sv
hint: Every line after `#10;` is `if (y !== expected) begin $display(...); errors = errors + 1; end`.
hint: The remaining expected values are: 100 gives 1, 101 gives 1, 110 gives 0, 111 gives 0. Compute each as `y = b'c' + ab'`.
hint: `a = 1; b = 0; c = 0; #10;` then `if (y !== 1'b1) begin $display("100 failed."); errors = errors + 1; end`
The first four rows (000 to 011) are checked below. Add the checks for rows 100, 101, 110 and 111, using `y = b'c' + ab'`. The page runs your testbench on a correct DUT and on eight faulty copies, each with the wrong output on one row, and reads your variable `errors` from each one. It must stay at 0 on the first and rise on all the others. So keep the names `tb`, `errors` and `dut`, and do not add `$finish`.

~~~starter
module sillyfunction #(parameter BAD = 8)(input logic a, b, c, output logic y);
  logic good;
  assign good = ~b & ~c | a & ~b;
  assign #3 y = (BAD == {1'b0, a, b, c}) ? ~good : good;
endmodule

module tb;
  logic a, b, c, y;
  int errors = 0;
  sillyfunction dut(.a(a), .b(b), .c(c), .y(y));
  initial begin
    a = 0; b = 0; c = 0; #10;
    if (y !== 1'b1) begin $display("000 failed."); errors = errors + 1; end
    c = 1; #10;
    if (y !== 1'b0) begin $display("001 failed."); errors = errors + 1; end
    b = 1; c = 0; #10;
    if (y !== 1'b0) begin $display("010 failed."); errors = errors + 1; end
    c = 1; #10;
    if (y !== 1'b0) begin $display("011 failed."); errors = errors + 1; end
    // rows 100 to 111
  end
endmodule
~~~
~~~check
tb t_ok();
wire dut_found = t_ok.dut.y;  // no such wire if the DUT instance is not called dut
for (genvar i = 0; i < 8; i++) begin : g
  tb t();
  defparam t.dut.BAD = i;
  final `CHECK_TRUE($sformatf("catches a wrong y at a=%b b=%b c=%b", i[2], i[1], i[0]), t.errors > 0, "your testbench reported no error when y was wrong on this row. Does it check this row?")
end
initial #10000 $finish;
final `CHECK_TRUE("your testbench runs until the page stops it", $time >= 10000, "your testbench ended the simulation early. Delete $finish (or $stop) from it: the page stops the simulation itself.")
final `CHECK_TRUE("a correct circuit gives no errors", t_ok.errors == 0, "your testbench reported errors for a correct circuit. Is each expected value right, and do you wait long enough after setting the inputs?")
~~~
~~~solution
module sillyfunction #(parameter BAD = 8)(input logic a, b, c, output logic y);
  logic good;
  assign good = ~b & ~c | a & ~b;
  assign #3 y = (BAD == {1'b0, a, b, c}) ? ~good : good;
endmodule

module tb;
  logic a, b, c, y;
  int errors = 0;
  sillyfunction dut(.a(a), .b(b), .c(c), .y(y));
  initial begin
    a = 0; b = 0; c = 0; #10;
    if (y !== 1'b1) begin $display("000 failed."); errors = errors + 1; end
    c = 1; #10;
    if (y !== 1'b0) begin $display("001 failed."); errors = errors + 1; end
    b = 1; c = 0; #10;
    if (y !== 1'b0) begin $display("010 failed."); errors = errors + 1; end
    c = 1; #10;
    if (y !== 1'b0) begin $display("011 failed."); errors = errors + 1; end
    a = 1; b = 0; c = 0; #10;
    if (y !== 1'b1) begin $display("100 failed."); errors = errors + 1; end
    c = 1; #10;
    if (y !== 1'b1) begin $display("101 failed."); errors = errors + 1; end
    b = 1; c = 0; #10;
    if (y !== 1'b0) begin $display("110 failed."); errors = errors + 1; end
    c = 1; #10;
    if (y !== 1'b0) begin $display("111 failed."); errors = errors + 1; end
  end
endmodule
~~~
```

## Step 4: Write a whole testbench

Now you write the testbench from the header down. Here is the checklist:

1. `module tb;` with no ports. The name must be `tb`.
2. Declare a `logic` wire for each DUT input and output.
3. Declare `int errors = 0;`. The name must be `errors`.
4. Place the DUT with named ports. The instance name must be `dut`.
5. In `initial begin ... end`, for each input row: set the inputs, wait `#10;`, check with `!==`, and count.
6. No `$finish` at the end.

Why these rules? The page places several copies of your `tb`. In each copy it swaps in a correct or a faulty DUT by reaching inside to `dut`, and at the end it reads each copy's `errors`. So it needs those exact names. It also needs every copy to run to the end, which is why only the page may stop the simulation. If a name is wrong, the page shows an error such as ``Unknown module type: tb`` or ``Unable to bind wire/reg/memory `t.errors'``, which means "I could not find this name".

```code
title: A testbench for a two-way hall light
lang: sv
hint: Press Check once. The message says what the page could not find: you need `int errors`, `dut` and the signals.
hint: The light is on when exactly one switch is on: `lit = sw1 ^ sw2`. There are four rows to check.
hint: `hall dut(.sw1(sw1), .sw2(sw2), .lit(lit));` and then rows like `sw1 = 0; sw2 = 1; #10; if (lit !== 1'b1) begin ... errors = errors + 1; end`
A hall light has two switches, one at each end. The light is on when the two switches disagree: `lit = sw1 ^ sw2`. The DUT `hall` is written for you. Write the whole testbench `tb` from the checklist above: signals, `int errors = 0;`, the instance called `dut`, and an `initial` block that checks all four rows and counts failures. The starter is empty, so the page's first message will say what it could not find.

~~~starter
module hall #(parameter BAD = 4)(input logic sw1, sw2, output logic lit);
  logic good;
  assign good = sw1 ^ sw2;
  assign #3 lit = (BAD == {1'b0, sw1, sw2}) ? ~good : good;
endmodule

module tb;
  // your testbench
endmodule
~~~
~~~check
tb t_ok();
wire dut_found = t_ok.dut.lit;  // no such wire if the DUT instance is not called dut
for (genvar i = 0; i < 4; i++) begin : g
  tb t();
  defparam t.dut.BAD = i;
  final `CHECK_TRUE($sformatf("catches a wrong lit at sw1=%b sw2=%b", i[1], i[0]), t.errors > 0, "your testbench reported no error when lit was wrong on this row. Does it check this row?")
end
initial #10000 $finish;
final `CHECK_TRUE("your testbench runs until the page stops it", $time >= 10000, "your testbench ended the simulation early. Delete $finish (or $stop) from it: the page stops the simulation itself.")
final `CHECK_TRUE("a correct circuit gives no errors", t_ok.errors == 0, "your testbench reported errors for a correct circuit. Is each expected value right, and do you wait long enough after setting the inputs?")
~~~
~~~solution
module hall #(parameter BAD = 4)(input logic sw1, sw2, output logic lit);
  logic good;
  assign good = sw1 ^ sw2;
  assign #3 lit = (BAD == {1'b0, sw1, sw2}) ? ~good : good;
endmodule

module tb;
  logic sw1, sw2, lit;
  int errors = 0;
  hall dut(.sw1(sw1), .sw2(sw2), .lit(lit));
  initial begin
    sw1 = 0; sw2 = 0; #10;
    if (lit !== 1'b0) begin $display("00 failed."); errors = errors + 1; end
    sw2 = 1; #10;
    if (lit !== 1'b1) begin $display("01 failed."); errors = errors + 1; end
    sw1 = 1; sw2 = 0; #10;
    if (lit !== 1'b1) begin $display("10 failed."); errors = errors + 1; end
    sw2 = 1; #10;
    if (lit !== 1'b0) begin $display("11 failed."); errors = errors + 1; end
  end
endmodule
~~~
```

```quiz
Your testbench for `hall` checks only the rows `00` and `01`, and it reports `errors = 0` on a correct `hall`. Does that show your testbench is good?

- [ ] Yes. Zero errors on a correct circuit is all a testbench has to show about itself. :: A testbench that checks nothing also reports zero errors on a correct circuit. Zero errors only means no failure was seen.
- [ ] Yes, because the other two rows follow from the first two by symmetry of the switches. :: Rows `10` and `11` are separate cases. A bug in one of them says nothing about the others.
- [x] No. A `hall` that is wrong only on row `10` or `11` would also pass, with 0 errors.
- [ ] No, because `errors` must equal the number of rows that the testbench applies. :: `errors` counts failures, not rows. A correct circuit should give 0.

> A testbench has to be tested too. The test of a testbench is a faulty circuit: if it can pass a broken circuit, it is not checking enough. That is what the page did to your testbench just now, one wrong row at a time.
```

## Step 5: Put it together: a letter decoder

A testbench is how you trust a circuit before it goes on a board. Here is the HELP display from [case statements and inferred latches](#/m2-proc-2), cut down to a 2-bit `sel` with no blank rows. It uses the same patterns: the DE10-Lite display is active-low ([Don't cares](#/m2-kmap-3)), so a segment lights when its bit is 0, and the bits are in `gfe_dcba` order (bit 6 is `g`, bit 0 is `a`). You wrote the decoder there. Here you only test it.

```text
sel   letter   lit segments   seg (gfe_dcba, 0 = lit)
00    H        b c e f g      000_1001
01    E        a d e f g      000_0110
10    L        d e f          100_0111
11    P        a b e f g      000_1100
```

Trace `sel = 2'b10`: the letter is L, which lights segments d, e and f. Those are bits 3, 4 and 5, so they are 0 and the other four bits are 1: `seg = 7'b100_0111`.

```code
title: Test every letter
lang: sv
hint: Four rows, one per `sel`. Set `sel = 2'b00;` wait `#10;`, then compare `seg` with `7'b000_1001`.
hint: Use `!==` and count into `errors`. The page runs your testbench on a correct decoder and on four faulty copies, each with one bit of one letter wrong.
hint: `if (seg !== 7'b000_1001) begin $display("H failed."); errors = errors + 1; end`
Write the testbench `tb` for `letters`. Check all four letters against the table. The decoder is written for you; ignore its last line, which the page uses to build faulty copies. The signals, `errors` and `dut` are declared for you. You write the `initial` block, with no `$finish`.

~~~starter
module letters #(parameter BAD = 4)(input logic [1:0] sel, output logic [6:0] seg);
  logic [6:0] good;
  always_comb begin
    case (sel)
      2'b00: good = 7'b000_1001;   // H
      2'b01: good = 7'b000_0110;   // E
      2'b10: good = 7'b100_0111;   // L
      2'b11: good = 7'b000_1100;   // P
      default: good = 7'b111_1111; // blank
    endcase
  end
  assign seg = (sel == BAD) ? good ^ 7'b000_0100 : good;
endmodule

module tb;
  logic [1:0] sel;
  logic [6:0] seg;
  int errors = 0;
  letters dut(.sel(sel), .seg(seg));
  initial begin
    // check H, E, L and P
  end
endmodule
~~~
~~~check
tb t_ok();
wire dut_found = t_ok.dut.seg;  // no such wire if the DUT instance is not called dut
for (genvar i = 0; i < 4; i++) begin : g
  tb t();
  defparam t.dut.BAD = i;
  final `CHECK_TRUE($sformatf("catches a wrong seg for sel=%b", i[1:0]), t.errors > 0, "your testbench reported no error when seg was wrong for this sel. Does it check this letter?")
end
initial #10000 $finish;
final `CHECK_TRUE("your testbench runs until the page stops it", $time >= 10000, "your testbench ended the simulation early. Delete $finish (or $stop) from it: the page stops the simulation itself.")
final `CHECK_TRUE("a correct decoder gives no errors", t_ok.errors == 0, "your testbench reported errors for a correct decoder. Is each expected pattern right, and do you wait long enough after setting sel?")
~~~
~~~solution
module letters #(parameter BAD = 4)(input logic [1:0] sel, output logic [6:0] seg);
  logic [6:0] good;
  always_comb begin
    case (sel)
      2'b00: good = 7'b000_1001;   // H
      2'b01: good = 7'b000_0110;   // E
      2'b10: good = 7'b100_0111;   // L
      2'b11: good = 7'b000_1100;   // P
      default: good = 7'b111_1111; // blank
    endcase
  end
  assign seg = (sel == BAD) ? good ^ 7'b000_0100 : good;
endmodule

module tb;
  logic [1:0] sel;
  logic [6:0] seg;
  int errors = 0;
  letters dut(.sel(sel), .seg(seg));
  initial begin
    sel = 2'b00; #10;
    if (seg !== 7'b000_1001) begin $display("H failed."); errors = errors + 1; end
    sel = 2'b01; #10;
    if (seg !== 7'b000_0110) begin $display("E failed."); errors = errors + 1; end
    sel = 2'b10; #10;
    if (seg !== 7'b100_0111) begin $display("L failed."); errors = errors + 1; end
    sel = 2'b11; #10;
    if (seg !== 7'b000_1100) begin $display("P failed."); errors = errors + 1; end
  end
endmodule
~~~
```

Last, do it the other way round. A testbench is only proven when it catches a bug, so plant one yourself. The testbench below is finished and correct. Break the **decoder**, in exactly one place, and watch the testbench report it.

```code
title: Break one segment on purpose
lang: sv
hint: Change one bit in one of the four `seg =` patterns in `letters_b`. Do not touch the testbench.
hint: Change exactly one bit of exactly one letter. If you change two letters, the testbench counts two errors.
hint: For example, change the L line to `7'b100_0110`.
The testbench here is complete and checks all four letters. Edit **one** pattern in the decoder `letters_b`, changing one bit, so that the testbench reports exactly one error. The page also checks that the other three letters are still right, so the testbench itself must stay as it is.

~~~starter
module letters_b(input logic [1:0] sel, output logic [6:0] seg);
  always_comb begin
    case (sel)
      2'b00: seg = 7'b000_1001;   // H
      2'b01: seg = 7'b000_0110;   // E
      2'b10: seg = 7'b100_0111;   // L
      2'b11: seg = 7'b000_1100;   // P
      default: seg = 7'b111_1111;
    endcase
  end
endmodule

module tb;
  logic [1:0] sel;
  logic [6:0] seg;
  int errors = 0;
  letters_b dut(.sel(sel), .seg(seg));
  initial begin
    sel = 2'b00; #10;
    if (seg !== 7'b000_1001) begin $display("H failed."); errors = errors + 1; end
    sel = 2'b01; #10;
    if (seg !== 7'b000_0110) begin $display("E failed."); errors = errors + 1; end
    sel = 2'b10; #10;
    if (seg !== 7'b100_0111) begin $display("L failed."); errors = errors + 1; end
    sel = 2'b11; #10;
    if (seg !== 7'b000_1100) begin $display("P failed."); errors = errors + 1; end
  end
endmodule
~~~
~~~check
tb t();
logic [1:0] rs;
logic [6:0] rseg;
letters_b ref_dec(.sel(rs), .seg(rseg));
logic [6:0] want [0:3] = '{7'b000_1001, 7'b000_0110, 7'b100_0111, 7'b000_1100};
int right = 0;
initial begin
  for (int i = 0; i < 4; i++) begin
    rs = i[1:0]; #1;
    if (rseg === want[i]) right++;
  end
end
initial #1000 $finish;
final begin
  `CHECK_TRUE("the testbench reports exactly one error", t.errors == 1, $sformatf("the testbench reported %0d errors, not 1", t.errors))
  `CHECK_TRUE("the other three letters are still right", right == 3, $sformatf("%0d of 4 letters are right: change exactly one letter, and leave the testbench alone", right))
end
~~~
~~~solution
module letters_b(input logic [1:0] sel, output logic [6:0] seg);
  always_comb begin
    case (sel)
      2'b00: seg = 7'b000_1001;   // H
      2'b01: seg = 7'b000_0110;   // E
      2'b10: seg = 7'b100_0110;   // L
      2'b11: seg = 7'b000_1100;   // P
      default: seg = 7'b111_1111;
    endcase
  end
endmodule

module tb;
  logic [1:0] sel;
  logic [6:0] seg;
  int errors = 0;
  letters_b dut(.sel(sel), .seg(seg));
  initial begin
    sel = 2'b00; #10;
    if (seg !== 7'b000_1001) begin $display("H failed."); errors = errors + 1; end
    sel = 2'b01; #10;
    if (seg !== 7'b000_0110) begin $display("E failed."); errors = errors + 1; end
    sel = 2'b10; #10;
    if (seg !== 7'b100_0111) begin $display("L failed."); errors = errors + 1; end
    sel = 2'b11; #10;
    if (seg !== 7'b000_1100) begin $display("P failed."); errors = errors + 1; end
  end
endmodule
~~~
```

## Recap

- A testbench is a module with **no ports** that is only for simulation. It declares its own wires, places the DUT, and drives the inputs in an `initial` block.
- Wait (`#10;`) after setting inputs so the output can settle: longer than `tpd`.
- A **self-checking** testbench compares each output with `!==` and counts failures in `int errors`. `!==` also catches `x` and `z`; `!=` does not.
- Zero errors on a correct circuit proves little. A testbench is only good if it also reports errors on faulty circuits, so test the testbench.
- The page runs copies of your `tb` on correct and faulty DUTs, so it needs the names `tb`, `errors` and `dut`, and no `$finish`.
