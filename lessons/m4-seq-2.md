# Counters as clock dividers

```video
ts4g_NUuHAc | Ep 061: D Flip-Flop Binary Counter/Timer Circuit · Intermation · 14 min
```

By the end of this lesson you can use a counter to make something happen much slower than the clock (a blinking LED, a 200 Hz signal), and do it the safe way, with a clock-enable pulse instead of a new clock.

## Step 1: Each counter bit runs at half the speed of the one below

The DE10-Lite's clock ticks 50 million times a second. An LED switched at that rate looks permanently half lit. To see it blink, something must happen much less often than every cycle. A counter is the tool.

Count up in binary: 000, 001, 010, 011, 100, 101, 110, 111, 000. Look at one column at a time. Bit 0 changes at every edge. Bit 1 changes every 2 edges. Bit 2 changes every 4 edges. In general, **bit k changes every 2^k edges**, because it flips when the lower bits all roll over.

```text
edge:   0 1 2 3 4 5 6 7 8 9 ...
q[0]:   _ ‾ _ ‾ _ ‾ _ ‾ _ ‾     period 2 edges
q[1]:   _ _ ‾ ‾ _ _ ‾ ‾ _ _     period 4 edges
q[2]:   _ _ _ _ ‾ ‾ ‾ ‾ _ _     period 8 edges
```

A full period is one high stretch plus one low stretch, so `q[0]` has a period of 2 clock cycles, `q[1]` has 4 and `q[2]` has 8. Recall from [Clock signals](#/m1-time-3) that frequency is 1 / period. So `q[0]` is the clock divided by 2, `q[1]` is divided by 4 and `q[2]` by 8.

```quiz
What is the period of `q[3]` of a free-running 4-bit counter, counted in clock cycles? Type the number.

= 16
hint: Bit 0 has period 2, bit 1 has 4, bit 2 has 8. Each bit doubles the one below.
hint: Bit 3 is high for 8 edges, then low for 8 edges.

> Bit k is high for 2^k edges and low for 2^k edges, so its period is 2^(k+1) edges. For k = 3 that is 16 cycles. Said as a frequency, `q[3]` is the clock divided by 16.
```

```code
title: Three slower signals from one counter
lang: sv
hint: Press Check. The starter wires each output to the wrong bit.
hint: `div2` is the bit that changes every edge, `div4` every 2 edges, `div8` every 4 edges.
hint: `assign div2 = q[0]; assign div4 = q[1]; assign div8 = q[2];`
`dividers` has a 3-bit counter inside (given). Connect its bits to the outputs: `div2` is the clock divided by 2, `div4` by 4 and `div8` by 8.

~~~starter
module dividers(input logic clk, reset, output logic div2, div4, div8);
  logic [2:0] q;
  always_ff @(posedge clk)
    if (reset) q <= 0;
    else       q <= q + 1;
  assign div2 = q[2];
  assign div4 = q[1];
  assign div8 = q[0];
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, div2, div4, div8;
dividers dut(.clk(clk), .reset(reset), .div2(div2), .div4(div4), .div8(div8));
initial begin
  reset = 1;
  @(posedge clk); #1 reset = 0;
  `CHECK("edge 0: div2", div2, 1'b0)
  for (int e = 1; e <= 9; e++) begin
    @(posedge clk); #1
    `CHECK($sformatf("edge %0d: div2", e), div2, ((e % 2) >= 1) ? 1'b1 : 1'b0)
    `CHECK($sformatf("edge %0d: div4", e), div4, ((e % 4) >= 2) ? 1'b1 : 1'b0)
    `CHECK($sformatf("edge %0d: div8", e), div8, ((e % 8) >= 4) ? 1'b1 : 1'b0)
  end
  $finish;
end
~~~
~~~solution
module dividers(input logic clk, reset, output logic div2, div4, div8);
  logic [2:0] q;
  always_ff @(posedge clk)
    if (reset) q <= 0;
    else       q <= q + 1;
  assign div2 = q[0];
  assign div4 = q[1];
  assign div8 = q[2];
endmodule
~~~
```

## Step 2: Divide by 2^N, to blink an LED

To divide the clock by a big number, use the top bit of a wide counter. The top bit of an N-bit counter is the clock divided by 2^N (Lecture 10, Oct 13). The slide's example:

- the clock is 50 MHz = 50,000,000 Hz
- the counter has 24 bits
- 50,000,000 / 2^24 = 50,000,000 / 16,777,216 = 2.98 Hz, so the LED blinks about 3 times per second

Why the top bit and not, say, bit 0? Bit 0 would still blink at 25 MHz. Only the top bit is slow enough to see. A wider counter is slower, by a factor of 2 for every extra bit.

```quiz
The clock is 50 MHz and the LED is driven by the top bit of a 20-bit counter. How many times per second does it blink? Type the number of Hz, rounded to the nearest whole number.

= 48
hint: Divide 50,000,000 by 2^20 = 1,048,576.
hint: 50,000,000 / 1,048,576 is about 47.7.

> 50,000,000 / 1,048,576 = 47.68, so about 48 Hz. That is still too fast to see as blinking: the eye merges anything above about 20 flashes a second. This is why the slide uses 24 bits.
```

```code
title: A blinker of any width
lang: sv
hint: Press Check. The starter uses bit 0, which changes every edge.
hint: The top bit of an N-bit counter is bit `N-1`.
hint: `assign led = q[N-1];`
Write `blink #(N)`. Reset loads 0, otherwise the counter adds 1. The output `led` is the top bit of the counter. The check uses N = 3, where `led` is high for 4 edges and low for 4 edges.

~~~starter
module blink #(parameter N = 24)
  (input logic clk, reset, output logic led);
  logic [N-1:0] q;
  always_ff @(posedge clk)
    if (reset) q <= 0;
    else       q <= q + 1;
  assign led = q[0];
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, led3, led4;
blink #(3) a(.clk(clk), .reset(reset), .led(led3));
blink #(4) b(.clk(clk), .reset(reset), .led(led4));
initial begin
  reset = 1;
  @(posedge clk); #1 reset = 0;
  for (int e = 1; e <= 17; e++) begin
    @(posedge clk); #1
    `CHECK($sformatf("edge %0d: N=3 led", e), led3, ((e % 8) >= 4) ? 1'b1 : 1'b0)
    `CHECK($sformatf("edge %0d: N=4 led", e), led4, ((e % 16) >= 8) ? 1'b1 : 1'b0)
  end
  $finish;
end
~~~
~~~solution
module blink #(parameter N = 24)
  (input logic clk, reset, output logic led);
  logic [N-1:0] q;
  always_ff @(posedge clk)
    if (reset) q <= 0;
    else       q <= q + 1;
  assign led = q[N-1];
endmodule
~~~
```

## Step 3: Count by P for a finer dial

Dividing by 2^N is coarse. You can get 2.98 Hz or 1.49 Hz, but nothing in between. The fix is the counter from [Counters and shift registers with a load](#/m4-seq-1): make it add **P** at each edge instead of 1. The counter then wraps around P times faster, so the top bit toggles at

```text
f_out = f_clk x P / 2^N
```

P can be any whole number, not just a power of two. Lecture 10's example: make 200 Hz from a 50 MHz clock. Solve for P: P = 200 x 2^N / 50,000,000.

| N | P (rounded) | f_out actually made |
| --- | --- | --- |
| 24 | 67 | 199.676 Hz |
| 32 | 17179 | 199.990 Hz |

A wider counter makes the steps finer, so P rounds with a smaller error. Check the first row: 50,000,000 x 67 / 16,777,216 = 199.676.

Try the counting part on its own first. With N = 4 bits and P = 5, the counter goes 0, 5, 10, 15, then 15 + 5 = 20, which wraps (mod 16) to 4, then 9, 14, 3, ...

```code
title: A counter that adds P
lang: sv
hint: Press Check. The starter adds 1.
hint: Add the parameter `P` instead of 1.
hint: `else q <= q + P;`
Write `countby #(P)`: a 4-bit counter. Reset loads 0, otherwise each edge adds `P`. The check uses P = 5.

~~~starter
module countby #(parameter P = 1)
  (input logic clk, reset, output logic [3:0] q);
  always_ff @(posedge clk)
    if (reset) q <= 0;
    else       q <= q + 1;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset;
logic [3:0] q;
logic [3:0] want [0:7];
countby #(5) dut(.clk(clk), .reset(reset), .q(q));
initial begin
  want[0] = 4'd0; want[1] = 4'd5; want[2] = 4'd10; want[3] = 4'd15;
  want[4] = 4'd4; want[5] = 4'd9; want[6] = 4'd14; want[7] = 4'd3;
  reset = 1;
  @(posedge clk); #1 reset = 0;
  `CHECK("edge 0: q", q, want[0])
  for (int e = 1; e <= 7; e++) begin
    @(posedge clk); #1
    `CHECK($sformatf("edge %0d: q", e), q, want[e])
  end
  $finish;
end
~~~
~~~solution
module countby #(parameter P = 1)
  (input logic clk, reset, output logic [3:0] q);
  always_ff @(posedge clk)
    if (reset) q <= 0;
    else       q <= q + P;
endmodule
~~~
```

```quiz
The clock is 50 MHz, N = 24, and you want the top bit to toggle at 1000 Hz. What whole number P is closest? Type it.

= 336
hint: P = f_out x 2^N / f_clk = 1000 x 16,777,216 / 50,000,000.
hint: The result is about 335.5.

> P = 1000 x 16,777,216 / 50,000,000 = 335.54, which rounds to 336. With P = 336 the real frequency is 50,000,000 x 336 / 16,777,216 = 1001.4 Hz, a rounding error of 0.14 percent.
```

```quiz
A counter has N = 8 bits and adds P = 128 at each edge. How does its top bit behave?

- [ ] It never changes, because 128 is not a multiple of 256. :: The count goes 0, 128, 256 = 0, 128, ... and the top bit is 1 exactly when the count is 128.
- [x] It toggles at every edge, so it runs at f_clk / 2.
- [ ] It toggles every 2 edges, at f_clk / 4. :: With P = 128 the count alternates between 0 and 128, so the top bit flips at each edge.
- [ ] It toggles 128 times in 256 edges, at 128 x f_clk. :: No signal can toggle faster than once per edge. P / 2^N = 1/2 means f_clk / 2.

> f_out = f_clk x 128 / 256 = f_clk / 2. That is the fastest the top bit can go, since it can change at most once per edge.
```

## Step 4: A digitally controlled oscillator

A counter that adds P, with P an input, is a **digitally controlled oscillator** (DCO): change the number P and the output frequency changes in proportion. It is the circuit behind a tone generator.

Count the toggles to check one. With N = 8 and P = 16, the counter goes 16, 32, 48, ..., 240, 0, so it wraps every 256 / 16 = 16 edges, and the top bit has a period of 16 edges. In 64 edges the top bit rises 4 times. With P = 32 it wraps every 8 edges and rises 8 times in 64 edges.

```code
title: A digitally controlled oscillator
lang: sv
hint: Press Check. The starter adds 1 at every edge, whatever `p` is.
hint: Add the input `p` instead of 1, and make the output the top bit.
hint: `else q <= q + p;` and `assign out = q[N-1];`
Write `dco #(N)`. Reset loads 0. Otherwise the counter adds `p` at each edge. The output `out` is the top bit. The check counts rising edges of `out` in 64 clock cycles for three values of `p`.

~~~starter
module dco #(parameter N = 8)
  (input logic clk, reset, input logic [N-1:0] p, output logic out);
  logic [N-1:0] q;
  always_ff @(posedge clk)
    if (reset) q <= 0;
    else       q <= q + 1;
  assign out = q[N-1];
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, out;
logic [7:0] p;
int rises;
dco #(8) dut(.clk(clk), .reset(reset), .p(p), .out(out));
always @(posedge out) rises++;
task automatic run(input logic [7:0] pv, input int want);
  reset = 1; p = pv;
  @(posedge clk); #1 reset = 0; rises = 0;
  repeat (64) @(posedge clk);
  #1 `CHECK($sformatf("p=%0d: rising edges of out in 64 cycles", pv), rises, want)
endtask
initial begin
  run(8'd16, 4);
  run(8'd32, 8);
  run(8'd40, 10);
  run(8'd0, 0);
  $finish;
end
~~~
~~~solution
module dco #(parameter N = 8)
  (input logic clk, reset, input logic [N-1:0] p, output logic out);
  logic [N-1:0] q;
  always_ff @(posedge clk)
    if (reset) q <= 0;
    else       q <= q + p;
  assign out = q[N-1];
endmodule
~~~
```

The output is not a perfect even square wave when P does not divide 2^N. For P = 40 the period is 6.4 edges, so real periods alternate between 6 and 7 edges. On average the frequency is right, which is all an LED blinker needs.

## Step 5: Put it together: slow the logic, not the clock

One more way to use a divided signal looks natural, and is the thing to avoid. Say you want a register to update only once every 4 cycles. You could take `q[1]` of a counter and use it as that register's clock: `always_ff @(posedge q[1])`. The simulator accepts it. But `q[1]` comes out of a flip-flop a little late, so the new register's clock arrives later than the main clock, and the data crossing between the two domains can violate setup and hold. The rules in [Synchronous design: logic between registers](#/m3-reg-2) say it plainly: never make a clock from logic. A divided counter bit is a clock made from logic.

The course's answer is the **clock enable**. Keep every register on the one real clock. Let a counter produce a one-cycle pulse, `tick`, that is 1 once every M cycles. Use `tick` as the enable of the registers that should move slowly, exactly as [Enable and reset](#/m3-reg-3) taught: `else if (tick) ...`. The clock never changes. The register is just told to ignore most edges.

```text
clk:   _|‾|_|‾|_|‾|_|‾|_|‾|_|‾|_|‾|_|‾|_|‾|_
cnt:    0   1   2   3   0   1   2   3   0     (M = 4)
tick:   _   _   _   ‾   _   _   _   ‾   _
```

The blinker in step 2 is fine for one LED that nothing else reads. A divided top bit is never wired to another register's clock. Anything that must change slowly gets an enable.

```quiz
You want a register to update once every 8 cycles. Which design follows the course rules?

- [ ] Clock it from `q[2]` of an 8-cycle counter, so that it sees only one rising edge in every 8 cycles. :: That makes a clock from logic. It arrives late and unevenly compared with the main clock, so signals between the two groups of registers can break setup and hold.
- [x] Keep it on the main clock, and use a counter's one-cycle `tick` as its enable.
- [ ] Put a delay on `clk` for this register, so that it only ever sees every 8th edge of the clock. :: A delay does not remove edges. It only shifts them, and the register would still see every one.
- [ ] Give it a second, slower clock from a PLL, and connect it to the rest of the design with plain wires. :: This is a different clock domain, with the same crossing problem as a logic-made clock. The course keeps everything on one clock.

> The clock-enable pattern keeps one clock edge everywhere and decides what the register loads. A divided clock changes the clock itself, which the synchronous design rules forbid.
```

```code
title: A tick every M cycles, and a slow counter
lang: sv
hint: Press Check. The starter's `slowcount` adds 1 at every edge, ignoring `tick`.
hint: Use `tick` as the enable: count only on the edges where `tick` is 1.
hint: `else if (tick) q <= q + 1;`
`ticker` (given) outputs `tick`, which is 1 for one cycle in every M. Write `slowcount`: a 4-bit counter on the same clock that adds 1 only when `tick` is 1. Reset loads 0. The check uses M = 3, so `q` rises once every 3 edges.

~~~starter
module ticker #(parameter M = 4)
  (input logic clk, reset, output logic tick);
  logic [$clog2(M)-1:0] cnt;
  assign tick = (cnt == M - 1);
  always_ff @(posedge clk)
    if (reset | tick) cnt <= 0;
    else              cnt <= cnt + 1;
endmodule

module slowcount #(parameter M = 4)
  (input logic clk, reset, output logic [3:0] q);
  logic tick;
  ticker #(M) t(.clk(clk), .reset(reset), .tick(tick));
  always_ff @(posedge clk)
    if (reset) q <= 0;
    else       q <= q + 1;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset;
logic [3:0] q;
slowcount #(3) dut(.clk(clk), .reset(reset), .q(q));
initial begin
  reset = 1;
  @(posedge clk); #1 reset = 0;
  `CHECK("edge 0: q", q, 4'd0)
  for (int e = 1; e <= 10; e++) begin
    @(posedge clk); #1
    `CHECK($sformatf("edge %0d: q", e), q, 4'(e / 3))
  end
  $finish;
end
~~~
~~~solution
module ticker #(parameter M = 4)
  (input logic clk, reset, output logic tick);
  logic [$clog2(M)-1:0] cnt;
  assign tick = (cnt == M - 1);
  always_ff @(posedge clk)
    if (reset | tick) cnt <= 0;
    else              cnt <= cnt + 1;
endmodule

module slowcount #(parameter M = 4)
  (input logic clk, reset, output logic [3:0] q);
  logic tick;
  ticker #(M) t(.clk(clk), .reset(reset), .tick(tick));
  always_ff @(posedge clk)
    if (reset)     q <= 0;
    else if (tick) q <= q + 1;
endmodule
~~~
```

## Recap

- Bit k of a counter has a period of 2^(k+1) clock cycles. The top bit of an N-bit counter is the clock divided by 2^N, so 50 MHz and 24 bits give 2.98 Hz.
- Adding P instead of 1 gives f_out = f_clk x P / 2^N, a finer dial. A counter with P as an input is a digitally controlled oscillator.
- A divided counter bit is fine for a signal you only look at (an LED). Never use it as another register's clock.
- To make logic act slowly, keep one clock and use a one-cycle `tick` from a counter as an enable.
