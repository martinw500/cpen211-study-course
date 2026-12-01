# Course practice: counters and shift registers

Questions from the course's own material, plus new ones, on everything in this unit: counters with a step or a load, shift registers with a load, Johnson counters, clock dividers and clock enables. Take your time and use the hints.

## From the lecture

### The saturating counter, in a different order

**Based on Lecture 10 (Oct 13):** the slide for the counter that stops at a limit nests the `if` for the limit inside the `else` of the reset. Here is a new counter, a decade counter that counts 0 to 9 and wraps, written with the lines at the same level. One line is wrong.

```quiz
This decade counter should reset to 0, and otherwise count 0, 1, ..., 9, 0, 1, .... When `reset = 1` and `q = 4`, it goes to 5 instead of 0. Which fix is right?

~~~systemverilog
always_ff @(posedge clk) begin
  if (reset)    q <= 0;
  if (q != 9)   q <= q + 1;
  else          q <= 0;
end
~~~

- [ ] Delete the first line, because the last line already takes care of the clearing. :: The last line clears only at 9. Without the first line, nothing would clear `q` on reset at all.
- [ ] Change the last line to `else q <= 9;`, so that the counter saturates at 9 and stops. :: That changes what the counter does at 9, and does nothing about reset. With `reset = 1` and `q = 4` the second `if` still wins.
- [x] Change the second line to `else if (q != 9)`.
- [ ] Swap the values `q + 1` and `0` between the two lines, so that the counter counts the other way. :: The counting direction is not the problem. The bug is that two assignments run in the same edge and the later one wins.

> With two separate `if`s, both lines run when `reset = 1`: the reset says 0, then the count says 5, and the later one wins. Joining them into one `else if` chain makes only the first true branch run, so reset wins.
```

### Counting by P

**From Lecture 10 (Oct 13):** "How to generate a fout = 200 Hz signal?" from a 50 MHz clock, using f_out = f_clk x P / 2^N. The slide used N = 24 and N = 32. Here is a new target.

```quiz
The clock is 50 MHz and N = 32. You want a tone of 440 Hz (the note A). What whole number P is closest to the right value? Type it.

= 37796
hint: P = 440 x 2^32 / 50,000,000.
hint: 2^32 = 4,294,967,296. The result is about 37795.7.

> P = 440 x 4,294,967,296 / 50,000,000 = 37795.7, so P = 37796. The real frequency is 50,000,000 x 37796 / 2^32 = 440.0 Hz to one decimal place. With 32 bits the error is tiny.
```

## From the textbook problem set

### Exercise 5.54

**From DDCA Exercise 5.54 (no solution in the book):** "(c) Design a decimal counter using a 5-bit Johnson counter, ten AND gates, and inverters. The decimal counter has a clock, a reset, and ten one-hot outputs Y9:0. When the counter is reset, Y0 is asserted. On each subsequent cycle, the next output should be asserted. After ten cycles, the counter should repeat. Sketch a schematic of the decimal counter. (d) What advantages might a Johnson counter have over a conventional counter?"

Parts (a) and (b) are what [Shift registers and counters](#/m3-reg-5) worked out for the twisted-tail counter: (a) 0000, 0001, 0011, 0111, 1111, 1110, 1100, 1000, then 0000 again; (b) 2N cycles, N to fill with 1s and N to empty. Parts (c) and (d) are new.

The idea for (c): a 5-bit Johnson counter has 10 states, and in each state a block of 1s touches one end. Each state can be recognised by looking at just **two** neighbouring bits, where the 1s turn into 0s (or the other way round). So each output needs just one two-input AND gate, plus inverters on the inputs that must be 0. Work out which two bits.

```code
title: From DDCA Exercise 5.54 (c): a decade counter
lang: sv
hint: Press Check. The starter has the Johnson counter, but no outputs.
hint: State 0 (00000) is when `q[4]` and `q[0]` are both 0. State 1 (00001) is `q[0]` = 1 and `q[1]` = 0. State 2 is `q[1]` = 1 and `q[2]` = 0, and so on up to state 4. After the register fills (state 5 is 11111), the same pairs appear the other way round.
hint: `y[0] = ~q[4] & ~q[0]`, `y[1] = q[0] & ~q[1]`, ..., `y[4] = q[3] & ~q[4]`, `y[5] = q[4] & q[0]`, `y[6] = ~q[0] & q[1]`, ..., `y[9] = ~q[3] & q[4]`.
Write `decade`: the Johnson counter is given (reset loads 00000, then it shifts left feeding `~q[4]` into `q[0]`). Add ten AND gates so that exactly one of `y[9:0]` is 1 in each state: `y[0]` after reset, then `y[1]`, `y[2]`, ... one per cycle, then back to `y[0]`.

~~~starter
module decade(input logic clk, reset, output logic [9:0] y);
  logic [4:0] q;
  always_ff @(posedge clk)
    if (reset) q <= 5'b00000;
    else       q <= {q[3:0], ~q[4]};
  assign y = 10'b0;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset;
logic [9:0] y;
decade dut(.clk(clk), .reset(reset), .y(y));
initial begin
  reset = 1;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: y", y, 10'b0000000001)
  for (int e = 1; e <= 12; e++) begin
    @(posedge clk); #1
    `CHECK($sformatf("edge %0d: y", e), y, 10'b1 << (e % 10))
  end
  $finish;
end
~~~
~~~solution
module decade(input logic clk, reset, output logic [9:0] y);
  logic [4:0] q;
  always_ff @(posedge clk)
    if (reset) q <= 5'b00000;
    else       q <= {q[3:0], ~q[4]};
  assign y[0] = ~q[4] & ~q[0];
  assign y[1] =  q[0] & ~q[1];
  assign y[2] =  q[1] & ~q[2];
  assign y[3] =  q[2] & ~q[3];
  assign y[4] =  q[3] & ~q[4];
  assign y[5] =  q[4] &  q[0];
  assign y[6] = ~q[0] &  q[1];
  assign y[7] = ~q[1] &  q[2];
  assign y[8] = ~q[2] &  q[3];
  assign y[9] = ~q[3] &  q[4];
endmodule
~~~
```

```quiz
Part (d): what advantages might a Johnson counter have over a conventional binary counter? Pick all that are true.

- [x] Each state is decoded by one two-input gate, instead of by comparing every bit.
- [x] Only one bit changes per step, so there are no brief wrong values between states.
- [x] It needs no adder: a shift register and one inverter are enough.
- [ ] It has more states for the same number of flip-flops. :: The opposite: N flip-flops give 2N states, while a binary counter gives 2^N.
- [ ] It counts faster, because it needs fewer flip-flops. :: It uses more flip-flops for the same count, and its speed depends on the clock-to-Q delay, not on the number of bits.

> A binary counter changes several bits at once on some steps (0111 to 1000), and a decoder looking at those bits may glitch. A Johnson counter changes one bit per step and needs only an inverter, but it needs many more flip-flops for the same number of states.
```

## New questions

### An up/down counter

```code
title: An up/down counter with enable
lang: sv
hint: Press Check. The starter always counts up.
hint: With `en` = 1, count up when `up` is 1 and down when `up` is 0. With `en` = 0, hold.
hint: `else if (en) q <= up ? q + 4'd1 : q - 4'd1;`
Write `updown`: a 4-bit counter. Reset (synchronous, active high) loads 0 and wins over everything. Otherwise, if `en` is 1, `q` goes up by 1 when `up` is 1 and down by 1 when `up` is 0. If `en` is 0, `q` holds. Both directions wrap around.

~~~starter
module updown(input logic clk, reset, en, up, output logic [3:0] q);
  always_ff @(posedge clk)
    if (reset)   q <= 0;
    else if (en) q <= q + 4'd1;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, en, up;
logic [3:0] q;
updown dut(.clk(clk), .reset(reset), .en(en), .up(up), .q(q));
initial begin
  reset = 1; en = 1; up = 1;
  @(posedge clk); #1 `CHECK("cycle 1 (reset, en=1): q", q, 4'd0)
  reset = 0;
  @(posedge clk); #1 `CHECK("cycle 2, up: q", q, 4'd1)
  up = 0;
  @(posedge clk); #1 `CHECK("cycle 3, down: q", q, 4'd0)
  @(posedge clk); #1 `CHECK("cycle 4, down: 0 wraps to 15", q, 4'd15)
  en = 0;
  @(posedge clk); #1 `CHECK("cycle 5, en=0: q holds", q, 4'd15)
  en = 1; up = 1;
  @(posedge clk); #1 `CHECK("cycle 6, up: 15 wraps to 0", q, 4'd0)
  $finish;
end
~~~
~~~solution
module updown(input logic clk, reset, en, up, output logic [3:0] q);
  always_ff @(posedge clk)
    if (reset)   q <= 0;
    else if (en) q <= up ? q + 4'd1 : q - 4'd1;
endmodule
~~~
```

### A ring counter

A **ring counter** is a shift register whose output goes straight back into its input, with a single 1 inside. The 1 goes round and round.

```code
title: A one-hot ring counter
lang: sv
hint: Press Check. The starter shifts in a 0, so the 1 falls off the end.
hint: Feed the top bit back into the bottom.
hint: `else q <= {q[2:0], q[3]};`
Write `ring4`: reset loads `0001`. Otherwise each edge rotates `q` left by one place, so the top bit comes back in at `q[0]`.

~~~starter
module ring4(input logic clk, reset, output logic [3:0] q);
  always_ff @(posedge clk)
    if (reset) q <= 4'b0001;
    else       q <= {q[2:0], 1'b0};
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset;
logic [3:0] q;
logic [3:0] want [0:5];
ring4 dut(.clk(clk), .reset(reset), .q(q));
initial begin
  want[0] = 4'b0001; want[1] = 4'b0010; want[2] = 4'b0100;
  want[3] = 4'b1000; want[4] = 4'b0001; want[5] = 4'b0010;
  reset = 1;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: q", q, want[0])
  for (int e = 1; e <= 5; e++) begin
    @(posedge clk); #1
    `CHECK($sformatf("edge %0d: q", e), q, want[e])
  end
  $finish;
end
~~~
~~~solution
module ring4(input logic clk, reset, output logic [3:0] q);
  always_ff @(posedge clk)
    if (reset) q <= 4'b0001;
    else       q <= {q[2:0], q[3]};
endmodule
~~~
```

### Timing of a shift register with load

```quiz
`shiftreg #(4)` (reset 0, then load, then shift left with `sin` entering at `q[0]`) is at `0000`. At the next edge `load = 1` and `d = 1010`. At each of the next three edges `load = 0`, and `sin` is 1, 1, 0 in that order. Type `q` as four bits after all four edges.

= 0110
hint: After the load, `q` is 1010. Then shift left three times, putting in 1, 1, 0.
hint: 1010 shifted gives 0101, then 1011, then 0110.

> The load gives 1010. Edge by edge: shifting left drops the top bit and puts `sin` in at the bottom, so 1010 becomes 0101 (sin = 1), then 1011 (sin = 1), then 0110 (sin = 0).
```

### Which clock, which enable

```quiz
Why does a counter-based blinker use the top bit as its output?

- [ ] The top bit is the only bit of the counter that an LED pin can be connected to. :: Any bit can drive an LED. The choice is about how fast the bit changes.
- [ ] The top bit is the first bit to change after reset, so the LED reacts soonest. :: It is the opposite. Bit 0 changes first, at every edge. The top bit changes least often.
- [x] It changes least often, so it is the slowest bit and slow enough to see.
- [ ] It is the carry out of the counter, so it is only 1 when the count wraps around. :: A carry out would be a one-cycle pulse. The top bit stays high for half the period, which a person can see.

> Bit k has a period of 2^(k+1) cycles, so the top bit has the longest period, 2^N cycles. At 24 bits and 50 MHz that is a 2.98 Hz blink; any lower bit is faster and looks like a steady glow.
```

```quiz
The clock is 50 MHz. A `ticker #(M)` should produce a one-cycle `tick` once every 1 millisecond, which then enables a slow register. What should M be? Type the number.

= 50000
hint: 1 ms is 0.001 s. How many 20 ns clock cycles fit in it?
hint: 50,000,000 cycles per second x 0.001 s.

> 50,000,000 x 0.001 = 50,000 cycles per millisecond, so M = 50000 and the ticker's counter counts 0 to 49,999. The slow register still runs on the one real 50 MHz clock; `tick` only decides which edges it uses.
```

## Recap

- Two separate `if`s let a later `<=` undo an earlier one. Use an `else if` chain when reset must win.
- A counter with P as the step has f_out = f_clk x P / 2^N. A ring counter rotates a single 1.
- A 5-bit Johnson counter has 10 states, and each state is spotted by two neighbouring bits.
- To slow logic down, count M clock cycles into a `tick` and use it as an enable. Never use a divided counter bit as a clock.
