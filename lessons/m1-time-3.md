# Clock signals, and why a button is a bad clock

```video
i_4iEXOl68M | Why Does a Digital Circuit Need a Clock? · Yahya Niazi · 7 min
9_JxMi2vz50 | Measuring Switch Debounce - #thebytesizedengineer · DigiKey · 1 min
```

By the end of this lesson you can describe a clock signal, write one in SystemVerilog, and explain why a pushbutton makes a bad clock.

## Step 1: What a clock is

A **clock** is a signal that flips between 0 and 1 again and again, at a steady pace. Later circuits (Module 3) use it to decide **when** to act: they do their work on an **edge**, the moment the clock changes. A **rising edge** is 0 to 1, a **falling edge** is 1 to 0. The ring oscillator from [the ring oscillator](#/m1-time-2) makes such a wave. The words to know:

- **Period** T: time from one rising edge to the next.
- **Frequency** f = 1 / T: cycles per second. Units are hertz (Hz), and MHz = million Hz, GHz = billion Hz.
- **Duty cycle**: the share of each period the clock is high. A clock high for half of each cycle has a 50% duty cycle.

```figure
wave
A 50 MHz clock: period T = 20 ns, from one rising edge to the next
axis 0 10 ns
clk: 0*10 1*10 0*10 1*10 0*10
mark 10 rising edge
mark 30 rising edge
shade 10 30
```

It is high for 10 ns of every 20 ns, so the duty cycle is 50%.

Worked example: the DE10-Lite board you will use in Module 3 has a 50 MHz clock. T = 1 / 50 MHz = 20 ns, which is the diagram above.

```quiz
A clock has a period of 10 ns. What is its frequency in MHz? Type the number.

= 100
hint: f = 1 / T. With T in ns, f in MHz is 1000 / T.
hint: 1000 / 10.

> 1 / 10 ns = 100 million cycles per second = 100 MHz.
```

```quiz
A clock is high for 3 ns and low for 7 ns in every cycle. What is its duty cycle, as a percentage? Type the number.

= 30
= 30%
hint: The duty cycle is the time high divided by the whole period.
hint: The period is 3 + 7 = 10 ns. Then 3 / 10.

> High time over period: 3 / 10 = 30%.
```

## Step 2: A clock in simulation

In a simulation you can make a clock with two lines. `initial` runs once, at the start. `always` repeats forever. (These are simulation tricks. A real clock comes from an oscillator, such as a ring or a quartz crystal.)

```systemverilog
logic clk;
initial clk = 0;
always #5 clk = ~clk;
```

The key line is `always #5 clk = ~clk;`: every 5 time units, flip `clk`. Flipping every 5 gives low for 5, high for 5, so the **period is 10**, not 5. The wait is **half** a period.

Later checks write the same clock in one line, `logic clk = 0; always #5 clk = ~clk;`. The `= 0` in the declaration gives `clk` its starting value, which does the job of the `initial` line.

```code
title: A clock with period 8
lang: sv
hint: A flip happens every half period. Half of 8 is 4.
hint: Change the `#` number.
hint: `always #4 clk = ~clk;`
Write the module `clockgen`: output `clk` starts at 0 and has a period of 8 time units. The starter flips too slowly.

~~~starter
module clockgen(output logic clk);
  initial clk = 0;
  always #8 clk = ~clk;
endmodule
~~~
~~~check
logic clk;
clockgen dut(.clk(clk));
initial begin
  #2 `CHECK("t=2", clk, 1'b0)
  #4 `CHECK("t=6", clk, 1'b1)
  #4 `CHECK("t=10", clk, 1'b0)
  #4 `CHECK("t=14", clk, 1'b1)
  $finish;
end
~~~
~~~solution
module clockgen(output logic clk);
  initial clk = 0;
  always #4 clk = ~clk;
endmodule
~~~
```

```code
title: The 50 MHz clock, in nanoseconds
lang: sv
hint: 50 MHz means T = 1000 / 50 = 20 ns.
hint: Half of 20 is 10.
hint: `always #10 clk = ~clk;`
Take one time unit to be 1 ns. Write `clk50`, a clock with frequency 50 MHz that starts at 0.

~~~starter
module clk50(output logic clk);
  initial clk = 0;
  always #50 clk = ~clk;
endmodule
~~~
~~~check
logic clk;
clk50 dut(.clk(clk));
initial begin
  #5 `CHECK("t=5", clk, 1'b0)
  #10 `CHECK("t=15", clk, 1'b1)
  #10 `CHECK("t=25", clk, 1'b0)
  #10 `CHECK("t=35", clk, 1'b1)
  $finish;
end
~~~
~~~solution
module clk50(output logic clk);
  initial clk = 0;
  always #10 clk = ~clk;
endmodule
~~~
```

## Step 3: Duty cycle

`always #5 clk = ~clk;` is always 50% duty. For a different duty cycle, write the high and low times separately. A `begin ... end` block runs its lines **in order**, and a `#` in it waits before the next line:

```systemverilog
always begin
  clk = 1; #2;    // high for 2
  clk = 0; #6;    // low for 6
end
```

When it reaches `end` it starts again. The period is 2 + 6 = 8, and the duty cycle is 2 / 8 = 25%.

```code
title: A clock with 25% duty cycle
lang: sv
hint: Set `clk = 1` and wait the high time, then `clk = 0` and wait the low time.
hint: The period is 8 and the duty cycle is 25%, so high for 2 and low for 6.
hint: `always begin clk = 1; #2; clk = 0; #6; end`
Write `clk25`: period 8, high for 2 and low for 6, starting with the high part. The starter is high for 4.

~~~starter
module clk25(output logic clk);
  always begin
    clk = 1; #4;
    clk = 0; #4;
  end
endmodule
~~~
~~~check
logic clk;
clk25 dut(.clk(clk));
initial begin
  #1 `CHECK("t=1", clk, 1'b1)
  #2 `CHECK("t=3", clk, 1'b0)
  #4 `CHECK("t=7", clk, 1'b0)
  #2 `CHECK("t=9", clk, 1'b1)
  #2 `CHECK("t=11", clk, 1'b0)
  #6 `CHECK("t=17", clk, 1'b1)
  $finish;
end
~~~
~~~solution
module clk25(output logic clk);
  always begin
    clk = 1; #2;
    clk = 0; #6;
  end
endmodule
~~~
```

```quiz
A clock is written `always begin clk = 1; #3; clk = 0; #9; end`. What are its period and duty cycle?

- [x] Period 12, duty 25%.
- [ ] Period 3, duty 25%. :: 3 is only the high time. One full cycle includes the low time too.
- [ ] Period 12, duty 75%. :: The period is right, but the clock is high for 3 of the 12, not 9. The 9 is the low time.
- [ ] Period 9, duty 33%. :: 9 is only the low time. The period is high time plus low time.

> The clock is high for 3 and low for 9, so one cycle is 3 + 9 = 12. It is high for 3 of the 12, which is 25%.
```

## Step 4: From Lab 3: a button is a bad clock

In Lab 3 you try to use a pushbutton as a clock: one press, one rising edge. It does not work. A button is a metal contact that touches and bounces. For a moment the contact makes and breaks, so the wire goes up and down several times before it settles. Each glitch can be very short (Lab 3 asks you to measure its width in ns), and the whole bounce is usually over within a few milliseconds. This is **switch bounce**, and on the scope it looks like this (the wire is pulled high, a press pulls it low, and a release lets it rise again):

```figure
wave
One press and one release of a real button
btn: 1*5 0 1 0 1 0*12 1 0 1 0 1*4
shade 5 9 press: bounces
shade 9 21 held low
shade 21 25 release: bounces
```

The flip-flops of Module 3 update on **every** rising edge. Lab 3's shift register is clocked on the button's release, because letting go makes the wire rise. A bouncing release has several rising edges, so one press can move the data several steps. The lab then asks how many times the button glitches, and how wide the glitch is. A later lesson shows the SR-latch fix.

```quiz
Count the rising edges (0 to 1) in the waveform above, in the whole line. How many are there? Type the number.

= 5
hint: A rising edge is a place where the line steps from low up to high.
hint: Go left to right and count only the steps up, not the steps down.
hint: The press part has 2 of them, the release part has 3.

> The press falls, bounces up twice on its way down (2 rising edges) and settles low. The release bounces up and down too, ending with 3 rising edges. In all there are 5 steps up. A flip-flop clocked on rising edges would update 5 times for this one press.
```

You can generate a bouncy button yourself. An `initial begin ... end` block runs its lines once, in order. A `#` can sit in front of a line: `#10 btn = 1;` means "wait 10, then set `btn` to 1".

```code
title: A bouncing button
lang: sv
hint: After the starting 0 at time 0, `btn` rises at time 10, then flips every 2 units.
hint: Wait 10, set 1, then wait 2 and set 0, wait 2 and set 1, wait 2 and set 0, wait 2 and set 1.
hint: `#10 btn = 1; #2 btn = 0; #2 btn = 1; #2 btn = 0; #2 btn = 1;`
Write `bouncy`: `btn` is 0 until time 10. Then it goes 1 at 10, 0 at 12, 1 at 14, 0 at 16 and 1 at 18, and stays 1. That is three rising edges from one press. The starter has just one rising edge.

~~~starter
module bouncy(output logic btn);
  initial begin
    btn = 0;
    #10 btn = 1;
  end
endmodule
~~~
~~~check
logic btn;
bouncy dut(.btn(btn));
integer rises = 0;
always @(posedge btn) rises = rises + 1;
initial begin
  #9 `CHECK("t=9", btn, 1'b0)
  #2 `CHECK("t=11", btn, 1'b1)
  #2 `CHECK("t=13", btn, 1'b0)
  #2 `CHECK("t=15", btn, 1'b1)
  #2 `CHECK("t=17", btn, 1'b0)
  #2 `CHECK("t=19", btn, 1'b1)
  #20 `CHECK("rising edges", rises, 3)
  $finish;
end
~~~
~~~solution
module bouncy(output logic btn);
  initial begin
    btn = 0;
    #10 btn = 1;
    #2 btn = 0;
    #2 btn = 1;
    #2 btn = 0;
    #2 btn = 1;
  end
endmodule
~~~
```

## Step 5: Put it together

What would a clean button do? Idle high, press: fall to 0 and stay there, release: rise to 1. One press gives exactly one rising edge. For several presses use `repeat`, which runs a block a set number of times:

```systemverilog
repeat (3) begin
  ...
end
```

```code
title: Three clean presses
lang: sv
hint: The button idles at 1. Each press waits 10, goes to 0, waits 6, and goes to 1.
hint: Put those four lines inside `repeat (3) begin ... end`.
hint: `repeat (3) begin #10 btn = 0; #6 btn = 1; end`
Write `three_presses`: `btn` starts at 1. Three times it falls to 0 after 10 units and rises back to 1 after 6 more. The starter does only one press.

~~~starter
module three_presses(output logic btn);
  initial begin
    btn = 1;
    #10 btn = 0;
    #6 btn = 1;
  end
endmodule
~~~
~~~check
logic btn;
three_presses dut(.btn(btn));
integer rises = 0;
always @(posedge btn) rises = rises + 1;
initial begin
  #1 rises = 0;
  #70;
  `CHECK("rising edges (one per press)", rises, 3)
  `CHECK("ends released", btn, 1'b1)
  $finish;
end
~~~
~~~solution
module three_presses(output logic btn);
  initial begin
    btn = 1;
    repeat (3) begin
      #10 btn = 0;
      #6 btn = 1;
    end
  end
endmodule
~~~
```

```quiz
Lab 3 connects the button to a flip-flop's clock pin through a pull-up resistor, so the pin sits at 1. When does the flip-flop update, on the press or on the release?

- [ ] On the press, because the wire is pushed and that makes the edge. :: Pressing connects the wire to ground, so it goes **down**, a falling edge. The flip-flop only looks at rising edges.
- [x] On the release, when the wire rises back to 1.
- [ ] On both, since both change the wire. :: A flip-flop clocked on the rising edge ignores falling edges.
- [ ] Never, a button wire is too slow for a flip-flop. :: The wire is fast enough. That is exactly why it picks up every bounce.

> Idle: 1. Press: the wire is pulled to 0 (falling edge, ignored). Release: the wire rises to 1 (rising edge, update). With bounce, the release produces several rising edges, so one press can update the flip-flops more than once.
```

## Recap

- A clock flips steadily between 0 and 1. Period T is time between rising edges, and f = 1 / T. Duty cycle is the share of each period it is high.
- `always #5 clk = ~clk;` flips every half period, so its period is 10.
- For another duty cycle, write the high and low times with `#` in an `always begin ... end` block.
- A pushbutton bounces: one press makes several edges, so a flip-flop that updates on each rising edge would update more than once. Lab 3 fixes this with an SR latch (a later lesson).
