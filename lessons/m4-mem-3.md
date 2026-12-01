# Register files

By the end of this lesson you can build a register file, a small memory with two read ports and one write port where register 0 always reads as zero, and trace a cycle that reads two registers and writes a third.

A **register file** is a small, fast memory inside a CPU that holds the numbers the CPU is working on right now. This lesson builds a small one (8 registers of 8 bits) and then a version that works at any size. Module 7 uses a 32-register, 32-bit one, built from the same ideas.

## Step 1: Ports, and why two reads at once

A **port** is one way into a memory: an address plus the data that goes with it. The RAM at the end of [RAM and ROM in SystemVerilog](#/m4-mem-2) had two ports, a read port (`ra`, `rd`) and a write port (`wa`, `wd`, `we`).

A register file has **three ports**: two read ports and one write port.

```text
                +-----------------+
 asel (3) ----->|                 |-----> qa   (read port A)
 bsel (3) ----->|   8 registers   |-----> qb   (read port B)
 wsel (3) ----->|   of 8 bits     |
 din  (8) ----->|                 |
 wen      ----->|                 |
 clk      ----->|                 |
                +-----------------+
```

Why two reads? A CPU instruction such as "add register 3 = register 1 + register 2" needs both operands at the same time: register 1 on port A and register 2 on port B. It also needs one write, to put the sum in register 3. Module 5 uses this in earnest. One read port would take two cycles, and a CPU that is meant to be fast cannot spend them.

Each read port is its own plain read, like the `assign rd = RAM[ra];` you already know. The two ports can name the same register, or different ones.

```code
title: Two read ports
lang: sv
hint: Press Check. The starter drives both outputs with 0.
hint: Each port is its own read: port A uses `asel`, port B uses `bsel`.
hint: `assign qa = r[asel];` and `assign qb = r[bsel];`
Write the reads of `peek2`. The registers are pre-filled so that register i holds `10 * i` (0, 10, 20, ... 70). Port A reads the register named by `asel`, and port B the one named by `bsel`.

~~~starter
module peek2(input logic [2:0] asel, bsel, output logic [7:0] qa, qb);
  logic [7:0] r [7:0];
  initial
    for (int i = 0; i < 8; i++)
      r[i] = 10 * i;
  assign qa = 8'd0;
  assign qb = 8'd0;
endmodule
~~~
~~~check
logic [2:0] asel, bsel;
logic [7:0] qa, qb;
peek2 dut(.asel(asel), .bsel(bsel), .qa(qa), .qb(qb));
initial begin
  asel = 3'd2; bsel = 3'd5; #1
  `CHECK("A=2, B=5: qa", qa, 8'd20)
  `CHECK("A=2, B=5: qb", qb, 8'd50)
  asel = 3'd7; bsel = 3'd1; #1
  `CHECK("A=7, B=1: qa", qa, 8'd70)
  `CHECK("A=7, B=1: qb", qb, 8'd10)
  asel = 3'd4; bsel = 3'd4; #1
  `CHECK("A=4, B=4 (same register): qa", qa, 8'd40)
  `CHECK("A=4, B=4 (same register): qb", qb, 8'd40)
  $finish;
end
~~~
~~~solution
module peek2(input logic [2:0] asel, bsel, output logic [7:0] qa, qb);
  logic [7:0] r [7:0];
  initial
    for (int i = 0; i < 8; i++)
      r[i] = 10 * i;
  assign qa = r[asel];
  assign qb = r[bsel];
endmodule
~~~
```

```quiz
A CPU runs "register 3 = register 1 + register 2" in one clock cycle. How many register-file reads and writes does it need in that cycle?

- [ ] One read and one write, because the add does the rest. :: The adder needs both operands at its inputs at once. Reading them one after the other would take two cycles.
- [ ] Three reads and one write, one read for each register name. :: Register 3 is only written, never read. The instruction reads registers 1 and 2.
- [ ] Two reads and two writes, because the result needs a second copy. :: The result goes to one place, register 3. One write port is enough.
- [x] Two reads (registers 1 and 2) and one write (register 3).

> The add needs both operands (two reads) and puts one result back (one write). That is why a register file has two read ports and one write port.
```

## Step 2: The write port

Writing works as in the RAM: a clock edge, an enable, and one register picked by the write address. Here the enable is `wen`, the address `wsel`, and the data `din`. Only the register named by `wsel` changes, and only when `wen` is 1:

```systemverilog
always_ff @(posedge clk)
  if (wen) r[wsel] <= din;
```

The reads are untouched: they are plain wiring, so they show whatever the registers hold, at all times, with no clock.

Trace with `wen = 1`, `wsel = 3`, `din = 42`, port A reading register 5 (which holds 7) and port B reading register 3 (which holds 99 before the edge):

```text
before the edge:  qa = 7,  qb = 99
at the edge:      r[3] gets 42
after the edge:   qa = 7,  qb = 42
```

```code
title: Add the write port
lang: sv
hint: Press Check. The starter reads fine, but nothing is ever written.
hint: Write on the rising edge, only when `wen` is 1, into the register named by `wsel`.
hint: `always_ff @(posedge clk) if (wen) r[wsel] <= din;`
Complete `regs8`: add the write port. When `wen` is 1, at the rising edge, register `wsel` loads `din`. The two reads are already there.

~~~starter
module regs8(input logic clk, wen, input logic [2:0] wsel, asel, bsel,
             input logic [7:0] din, output logic [7:0] qa, qb);
  logic [7:0] r [7:0];
  assign qa = r[asel];
  assign qb = r[bsel];
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic wen; logic [2:0] wsel, asel, bsel; logic [7:0] din, qa, qb;
regs8 dut(.clk(clk), .wen(wen), .wsel(wsel), .asel(asel), .bsel(bsel),
          .din(din), .qa(qa), .qb(qb));
initial begin
  wen = 1; wsel = 3'd1; din = 8'h11; asel = 3'd1; bsel = 3'd1;
  @(posedge clk); #1 `CHECK("edge 1: wrote 11 to r1, qa", qa, 8'h11)
  din = 8'h99; #1 `CHECK("din=99 set, no edge yet: r1 must still hold 11", qa, 8'h11)
  wsel = 3'd4; din = 8'h44; bsel = 3'd4;
  @(posedge clk); #1 `CHECK("edge 2: wrote 44 to r4, qb", qb, 8'h44)
  `CHECK("edge 2: r1 untouched, qa", qa, 8'h11)
  wen = 0; wsel = 3'd1; din = 8'hEE;
  @(posedge clk); #1 `CHECK("edge 3: wen=0, r1 must keep 11, qa", qa, 8'h11)
  $finish;
end
~~~
~~~solution
module regs8(input logic clk, wen, input logic [2:0] wsel, asel, bsel,
             input logic [7:0] din, output logic [7:0] qa, qb);
  logic [7:0] r [7:0];
  always_ff @(posedge clk)
    if (wen) r[wsel] <= din;
  assign qa = r[asel];
  assign qb = r[bsel];
endmodule
~~~
```

```quiz
At a rising edge, `wen = 1`, `wsel = 2`, `din = 30`. Port A reads register 2, which holds 5 before the edge. Port B reads register 6, which holds 11. After the edge, what do `qa` and `qb` show?

- [x] `qa` = 30 and `qb` = 11, because only register 2 was written.
- [ ] `qa` = 30 and `qb` = 30, because the write data goes to both ports. :: A write changes only the register named by `wsel`. Port B reads register 6, which was not written.
- [ ] `qa` = 5 and `qb` = 11, as reads show old values until the next edge. :: A read is plain wiring. After the edge register 2 holds 30, and port A shows it at once.
- [ ] `qa` = 11 and `qb` = 30, because a write swaps the two ports. :: Ports are never swapped. Port A names register 2, so it shows what register 2 now holds.

> Only register 2 changed, and port A names register 2, so `qa` shows 30 right after the edge. Port B reads register 6, which was untouched, so `qb` stays 11.
```

## Step 3: Register 0 is always zero

In a RISC-V CPU, register 0 (`x0`) is special: reading it always gives 0, whatever was written. Programs use it as a ready-made zero, for example to copy a value (add something to zero) or to compare against zero. The hardware gets this for free. Instead of building a register that cannot be changed, the register file simply replaces the read value with 0 when the address is 0:

```systemverilog
assign qa = (asel == 3'd0) ? 8'd0 : r[asel];
```

The `? :` here is the 2:1 mux from [Multiplexers](#/m2-block-1). When `asel` is 0 it passes the constant 0. Otherwise it passes the register. A write to register 0 is still accepted, and goes into the flip-flops. It can never be seen, because every read of register 0 is replaced by 0.

```code
title: Hard-wire register 0 to zero
lang: sv
hint: Press Check. Register 0 reads `x` before a write, and the written value afterwards.
hint: Change both reads: when the select is 0, return 0, otherwise the register.
hint: `assign qa = (asel == 3'd0) ? 8'd0 : r[asel];` and the same for `qb` with `bsel`.
Change the two reads of `regs8` so that register 0 always reads as 0, even right after a write to it. The write port stays as it is.

~~~starter
module regs8(input logic clk, wen, input logic [2:0] wsel, asel, bsel,
             input logic [7:0] din, output logic [7:0] qa, qb);
  logic [7:0] r [7:0];
  always_ff @(posedge clk)
    if (wen) r[wsel] <= din;
  assign qa = r[asel];
  assign qb = r[bsel];
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic wen; logic [2:0] wsel, asel, bsel; logic [7:0] din, qa, qb;
regs8 dut(.clk(clk), .wen(wen), .wsel(wsel), .asel(asel), .bsel(bsel),
          .din(din), .qa(qa), .qb(qb));
initial begin
  wen = 0; wsel = 3'd0; din = 8'h55; asel = 3'd0; bsel = 3'd0; #1
  `CHECK("before any write: qa reads r0 as 0", qa, 8'h00)
  `CHECK("before any write: qb reads r0 as 0", qb, 8'h00)
  wen = 1;
  @(posedge clk); #1 `CHECK("edge 1: wrote 55 to r0, qa still 0", qa, 8'h00)
  `CHECK("edge 1: wrote 55 to r0, qb still 0", qb, 8'h00)
  wsel = 3'd2; din = 8'h77; asel = 3'd2; bsel = 3'd0;
  @(posedge clk); #1 `CHECK("edge 2: wrote 77 to r2, qa", qa, 8'h77)
  `CHECK("edge 2: qb reads r0 as 0 while qa reads r2", qb, 8'h00)
  $finish;
end
~~~
~~~solution
module regs8(input logic clk, wen, input logic [2:0] wsel, asel, bsel,
             input logic [7:0] din, output logic [7:0] qa, qb);
  logic [7:0] r [7:0];
  always_ff @(posedge clk)
    if (wen) r[wsel] <= din;
  assign qa = (asel == 3'd0) ? 8'd0 : r[asel];
  assign qb = (bsel == 3'd0) ? 8'd0 : r[bsel];
endmodule
~~~
```

```quiz
In the register file above, a program writes 5 to register 0 and then reads register 0 on port A. What does `qa` show, and why?

- [ ] 5, because the write was accepted and nothing changed it. :: The write is accepted, but the read multiplexer replaces the value with 0 whenever `asel` is 0.
- [x] 0, because every read of register 0 is replaced by the constant 0.
- [ ] `x`, because a write to register 0 is blocked and leaves it unknown. :: The write is not blocked. The read just never uses the stored value.
- [ ] 0, because the write to register 0 is refused by the write enable. :: `wen` is 1 and the write does go through. The 0 comes from the read side, not the write side.

> The flip-flops of register 0 do load the 5. But the read side swaps in a 0 whenever the address is 0, so no read can ever see the 5. The 0 is made on the read side, which costs one mux per port and no special register.
```

## Step 4: Read and write in the same cycle

What if a cycle reads and writes the same register? Say `wsel = 3`, `asel = 3`, `wen = 1`, `din = 9`, and register 3 holds 4 before the edge.

The reads are plain wiring and the write happens at the edge. So before the edge `qa` shows the old value, 4. At the edge register 3 loads 9, and right after the edge `qa` shows the new value, 9.

```text
time     before edge     edge        after edge
r[3]     4               loads 9     9
qa       4                           9
```

Every register works like this ([Blocking and nonblocking assignment](#/m3-reg-4)): it takes a photo of its input at the edge, and the old value is what everything else sees up to then. A line such as `r[3] <= r[3] + 1` therefore reads the **old** `r[3]`, adds 1, and stores the sum at the edge. That is how a counter lives in a register file: read it, add one, write it back, all in the same cycle.

```code
title: A counter that lives in a register file
lang: sv
hint: Press Check. The starter reads a register but never writes it.
hint: On an edge with `inc = 1`, register `sel` should load its own value plus 1.
hint: `always_ff @(posedge clk) if (inc) r[sel] <= r[sel] + 4'd1;`
Write `tally`: four 4-bit registers, all starting at 0. On a rising edge with `inc = 1`, register `sel` is increased by 1. `q` always shows register `sel`.

~~~starter
module tally(input logic clk, inc, input logic [1:0] sel, output logic [3:0] q);
  logic [3:0] r [3:0];
  initial
    for (int i = 0; i < 4; i++)
      r[i] = 4'd0;
  assign q = r[sel];
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic inc; logic [1:0] sel; logic [3:0] q;
tally dut(.clk(clk), .inc(inc), .sel(sel), .q(q));
initial begin
  sel = 2'd2; inc = 1;
  @(posedge clk); #1 `CHECK("edge 1: r2 counts to 1", q, 4'd1)
  @(posedge clk); #1 `CHECK("edge 2: r2 counts to 2", q, 4'd2)
  @(posedge clk); #1 `CHECK("edge 3: r2 counts to 3", q, 4'd3)
  inc = 0; sel = 2'd0; #1 `CHECK("r0 was never incremented", q, 4'd0)
  @(posedge clk); #1 `CHECK("edge 4: inc=0, r0 unchanged", q, 4'd0)
  sel = 2'd2; #1 `CHECK("r2 kept its 3", q, 4'd3)
  $finish;
end
~~~
~~~solution
module tally(input logic clk, inc, input logic [1:0] sel, output logic [3:0] q);
  logic [3:0] r [3:0];
  initial
    for (int i = 0; i < 4; i++)
      r[i] = 4'd0;
  always_ff @(posedge clk)
    if (inc) r[sel] <= r[sel] + 4'd1;
  assign q = r[sel];
endmodule
~~~
```

```quiz
In `tally`, `sel = 1` and `inc = 1`, and register 1 holds 5 at t = 20. Rising edges come at t = 25 and t = 35. What does `q` show at t = 24, t = 26 and t = 36?

- [ ] 5, 5, 6, because the new value appears one cycle after its edge. :: The register loads at the edge itself, and the read follows at once. At t = 26 it already holds 6.
- [ ] 6, 7, 8, because `inc = 1` adds one as soon as it is set. :: Nothing is stored until a rising edge. `inc = 1` only says that the next edge will add one.
- [x] 5, 6, 7, because each edge stores the old value plus 1.
- [ ] 5, 6, 6, because the second edge reads the 6 it just wrote. :: At the edge at t = 35 the old value is 6, so it stores 6 + 1 = 7. Each edge works from the value before it.

> Up to the edge at t = 25 the register holds 5, so `q` = 5 at t = 24. That edge stores 5 + 1 = 6, worked out from the old value, so `q` = 6 at t = 26. The edge at t = 35 stores 6 + 1 = 7. A reader always sees the old value up to an edge and the new one after it.
```

## Step 5: Put it together: a register file of any size

Make the register file parameterized ([Parameterized modules](#/m2-hier-2)): `AW` bits per register number, `DW` bits per register. The array then has `1 << AW` registers of `DW` bits. All the parts are ones you have just written: the array, the write port with its enable, two reads that return 0 for register 0.

A 32-register, 32-bit register file is just the case `AW = 5` and `DW = 32`. The check below tries two small sizes: 8 registers of 8 bits, and 16 registers of 4 bits.

```code
title: A register file of any size
lang: sv
hint: Press Check. The starter has the ports but returns 0 on both reads.
hint: Declare `logic [DW-1:0] r [(1 << AW) - 1:0];`, add the write, and make each read return 0 when its select is 0.
hint: `always_ff @(posedge clk) if (wen) r[wsel] <= din;` and `assign qa = (asel == 0) ? '0 : r[asel];`
Write `regbank #(AW, DW)`: two read ports (`asel` to `qa`, `bsel` to `qb`), one write port (`wsel`, `din`, `wen`, on the rising edge), and register 0 always reads as 0.

~~~starter
module regbank #(parameter AW = 3, DW = 8)
                (input logic clk, wen, input logic [AW-1:0] wsel, asel, bsel,
                 input logic [DW-1:0] din, output logic [DW-1:0] qa, qb);
  assign qa = '0;
  assign qb = '0;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic wen1; logic [2:0] ws1, as1, bs1; logic [7:0] di1, qa1, qb1;
logic wen2; logic [3:0] ws2, as2, bs2; logic [3:0] di2, qa2, qb2;
regbank #(.AW(3), .DW(8)) u1(.clk(clk), .wen(wen1), .wsel(ws1), .asel(as1),
                             .bsel(bs1), .din(di1), .qa(qa1), .qb(qb1));
regbank #(.AW(4), .DW(4)) u2(.clk(clk), .wen(wen2), .wsel(ws2), .asel(as2),
                             .bsel(bs2), .din(di2), .qa(qa2), .qb(qb2));
initial begin
  wen1 = 1; ws1 = 3'd3; di1 = 8'hA5; as1 = 3'd3; bs1 = 0;
  wen2 = 1; ws2 = 4'd9; di2 = 4'h9;  as2 = 4'd9; bs2 = 0;
  @(posedge clk); #1
  di1 = 8'h77; di2 = 4'h7; #1
  `CHECK("8x8, din=77 set, no edge yet: r3 must still hold A5", qa1, 8'hA5)
  `CHECK("16x4, din=7 set, no edge yet: r9 must still hold 9", qa2, 4'h9)
  ws1 = 3'd5; di1 = 8'h3C; ws2 = 4'd14; di2 = 4'h6;
  @(posedge clk); #1
  ws1 = 3'd0; di1 = 8'hFF; ws2 = 4'd0; di2 = 4'hF;
  @(posedge clk); #1
  wen1 = 0; wen2 = 0; ws1 = 3'd3; di1 = 8'h11; ws2 = 4'd9; di2 = 4'h1;
  @(posedge clk); #1
  as1 = 3'd3; bs1 = 3'd5; as2 = 4'd9; bs2 = 4'd14; #1
  `CHECK("8x8, A=3 B=5: qa (the edge with wen=0 must not write)", qa1, 8'hA5)
  `CHECK("8x8, A=3 B=5: qb", qb1, 8'h3C)
  `CHECK("16x4, A=9 B=14: qa (the edge with wen=0 must not write)", qa2, 4'h9)
  `CHECK("16x4, A=9 B=14: qb", qb2, 4'h6)
  as1 = 3'd0; bs1 = 3'd3; as2 = 4'd14; bs2 = 4'd0; #1
  `CHECK("8x8, A=0 B=3: qa (register 0 was written FF)", qa1, 8'h00)
  `CHECK("8x8, A=0 B=3: qb", qb1, 8'hA5)
  `CHECK("16x4, A=14 B=0: qa", qa2, 4'h6)
  `CHECK("16x4, A=14 B=0: qb (register 0 was written F)", qb2, 4'h0)
  bs1 = 3'd5; as1 = 3'd5; #1
  `CHECK("8x8, A=5 B=5: qa", qa1, 8'h3C)
  `CHECK("8x8, A=5 B=5: qb", qb1, 8'h3C)
  $finish;
end
~~~
~~~solution
module regbank #(parameter AW = 3, DW = 8)
                (input logic clk, wen, input logic [AW-1:0] wsel, asel, bsel,
                 input logic [DW-1:0] din, output logic [DW-1:0] qa, qb);
  logic [DW-1:0] r [(1 << AW) - 1:0];
  always_ff @(posedge clk)
    if (wen) r[wsel] <= din;
  assign qa = (asel == 0) ? '0 : r[asel];
  assign qb = (bsel == 0) ? '0 : r[bsel];
endmodule
~~~
```

```quiz
A register file has 5-bit register numbers and 32-bit registers. How many bits of storage does its array hold (counting register 0)? Type the number.

= 1024
hint: 5 address bits name how many registers?
hint: 32 registers times 32 bits each.

> 5 bits name 2^5 = 32 registers, and each holds 32 bits: 32 x 32 = 1024 bits. Register 0 still has flip-flops in this design, because the `? :` on the read side hides its contents instead of removing them.
```

## Recap

- A port is an address plus its data. A register file has three: two read ports and one write port.
- Two read ports give a CPU both operands of an operation at the same time. The write port stores the result.
- Reads are plain wiring and follow the registers at all times. The write happens only at a rising edge when `wen` is 1, and only to the register named by `wsel`.
- Register 0 always reads as 0: each read is `(sel == 0) ? 0 : r[sel]`. A write to register 0 is accepted but can never be seen.
- When one cycle reads and writes the same register, the read shows the old value until the edge and the new one after it.
