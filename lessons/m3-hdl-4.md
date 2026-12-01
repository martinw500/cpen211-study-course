# FSMs that drive registers and counters

```video
vu2ag7NN0ec | DDCA Ch3 - Part 12: Factored FSMs · Sarah Harris · 5 min
```

By the end of this lesson you can split a design into a small controller FSM and the registers and counters it drives: the FSM's outputs become enables and clears, and a counter tells the FSM when time is up.

## Step 1: The FSM decides when, the registers hold what

A stopwatch shows a count of clock ticks. You could try to make every count value a state: "running at 0", "running at 1", ... With an 8-bit count and two modes (running, stopped) that is 2 × 256 = 512 states, and every one needs arrows. Nobody draws that.

Instead, split the design in two:

```text
            start, stop                run
 inputs ─────────────────> [ FSM ] ──────────> [ counter t ] ──> t
                         IDLE / RUN    enable
```

- The **controller** is a small FSM. It decides *when* things happen. Here it has two states, IDLE and RUN, and one output, `run`.
- The **datapath** is registers and counters. They hold *what* is being worked on. Here it is one counter, `t`, whose enable is `run` ([Enable and reset](#/m3-reg-3)).

Lab 5's safe is built the same way. Its FSM never stores a password. It only raises `savePW` or `saveAT` at the right moment, and those are the enables of the PASSWORD and ATTEMPT registers. A comparator on the registers sends `MATCH` back to the FSM. The textbook calls splitting a machine into smaller ones that talk to each other **factoring** (DDCA section 3.4.4), which is what the video shows.

```systemverilog
// controller
always_comb begin
  nextstate = state;
  case (state)
    IDLE:    if (start) nextstate = RUN;
    RUN:     if (stop)  nextstate = IDLE;
    default: nextstate = IDLE;
  endcase
end
assign run = (state == RUN);

// datapath
always_ff @(posedge clk)
  if (reset)    t <= 0;
  else if (run) t <= t + 1;
```

```code
title: A stopwatch
lang: sv
hint: Press Check. The starter's counter counts all the time, even in IDLE.
hint: The counter should add 1 only when the FSM's output `run` is 1: an enable.
hint: `if (reset) t <= 0; else if (run) t <= t + 1;`
The controller of `stopwatch` is done. Fix the datapath so that `t` counts only while the FSM is in RUN.

~~~starter
module stopwatch(input logic clk, reset, start, stop, output logic [7:0] t);
  typedef enum logic {IDLE, RUN} statetype;
  statetype state, nextstate;
  logic run;

  always_ff @(posedge clk)
    if (reset) state <= IDLE;
    else       state <= nextstate;

  always_comb begin
    nextstate = state;
    case (state)
      IDLE:    if (start) nextstate = RUN;
      RUN:     if (stop)  nextstate = IDLE;
      default: nextstate = IDLE;
    endcase
  end
  assign run = (state == RUN);

  always_ff @(posedge clk)
    if (reset) t <= 0;
    else       t <= t + 1;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, start, stop;
logic [7:0] t;
stopwatch dut(.clk(clk), .reset(reset), .start(start), .stop(stop), .t(t));
initial begin
  reset = 1; start = 0; stop = 0;
  @(posedge clk); #1 reset = 0;
  repeat (3) @(posedge clk);
  #1 `CHECK("3 edges in IDLE: t", t, 8'd0)
  start = 1; @(posedge clk); #1 start = 0;
  `CHECK("start seen (now in RUN): t", t, 8'd0)
  repeat (5) @(posedge clk);
  #1 `CHECK("5 edges in RUN: t", t, 8'd5)
  stop = 1; @(posedge clk); #1 stop = 0;
  `CHECK("stop seen at the next edge (that edge still counted): t", t, 8'd6)
  repeat (4) @(posedge clk);
  #1 `CHECK("4 edges back in IDLE: t holds", t, 8'd6)
  start = 1; @(posedge clk); #1 start = 0;
  repeat (2) @(posedge clk);
  #1 `CHECK("started again, 2 edges: t", t, 8'd8)
  $finish;
end
~~~
~~~solution
module stopwatch(input logic clk, reset, start, stop, output logic [7:0] t);
  typedef enum logic {IDLE, RUN} statetype;
  statetype state, nextstate;
  logic run;

  always_ff @(posedge clk)
    if (reset) state <= IDLE;
    else       state <= nextstate;

  always_comb begin
    nextstate = state;
    case (state)
      IDLE:    if (start) nextstate = RUN;
      RUN:     if (stop)  nextstate = IDLE;
      default: nextstate = IDLE;
    endcase
  end
  assign run = (state == RUN);

  always_ff @(posedge clk)
    if (reset)    t <= 0;
    else if (run) t <= t + 1;
endmodule
~~~
```

```quiz
Why is the count kept in a separate counter instead of being part of the FSM's state?

- [ ] Because an FSM with many states won't compile. :: An FSM may have thousands of states. The problem is writing and checking them, not compiling.
- [ ] Because a counter is faster than a state register with the same number of bits. :: Both are flip-flops. Speed isn't the reason.
- [x] Because then the FSM needs 2 states, not 512, and the count is one line.
- [ ] Because the FSM's outputs must not depend on the count, as in a Moore machine. :: A Moore output may depend on any part of the state. The split is about size, not about Moore rules.

> The full machine really does have 512 states: 2 modes × 256 counts. But the count part is simple and regular, so a counter describes it in one line. The FSM keeps only the part that needs decisions: are we running? Each half is small enough to get right and to test on its own.
```

## Step 2: A counter tells the FSM when time is up

The traffic light in [The three-block FSM](#/m3-hdl-1) changed every clock cycle. A real FSM often has to stay in a state for a number of cycles. Again, a counter does the counting:

- The counter `cnt` counts the cycles spent in the current state.
- A signal `done` says "this state's time is up". The FSM leaves on `done`.
- On `done`, the counter also clears, so it starts from 0 in the next state.

Worked example: an LED that is on for 2 cycles and off for 3. In ON, `cnt` goes 0, 1, and `done` must be 1 when `cnt` is 1. In OFF it goes 0, 1, 2, and `done` is 1 when `cnt` is 2. So the compare value is "cycles minus 1":

```systemverilog
assign done = (state == ON  & cnt == 1) |    // on for 2 cycles
              (state == OFF & cnt == 2);     // off for 3 cycles

always_ff @(posedge clk)                     // the timer
  if (reset | done) cnt <= 0;
  else              cnt <= cnt + 1;
```

| cycle after reset | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| state | ON | ON | OFF | OFF | OFF | ON | ON |
| `cnt` | 0 | 1 | 0 | 1 | 2 | 0 | 1 |
| `done` | 0 | 1 | 0 | 0 | 1 | 0 | 1 |

In cycle 2, `done` is 1, so at the end of that cycle the state goes to OFF and `cnt` clears, at the same edge.

```code
title: On for 3, off for 5
lang: sv
hint: Press Check. With `done` always 1, the LED changes every cycle.
hint: ON lasts 3 cycles (`cnt` 0, 1, 2) and OFF lasts 5 (`cnt` 0 to 4). `done` is 1 in the last cycle of each.
hint: `assign done = (state == ON & cnt == 2) | (state == OFF & cnt == 4);`
`blinker` has the FSM and the timer. Write `done` so that `led` is on for 3 cycles, then off for 5, and repeats. After reset it starts in ON.

~~~starter
module blinker(input logic clk, reset, output logic led);
  typedef enum logic {ON, OFF} statetype;
  statetype state, nextstate;
  logic [2:0] cnt;
  logic done;

  always_ff @(posedge clk)
    if (reset) state <= ON;
    else       state <= nextstate;

  always_comb begin
    nextstate = state;
    case (state)
      ON:      if (done) nextstate = OFF;
      OFF:     if (done) nextstate = ON;
      default: nextstate = ON;
    endcase
  end

  assign done = 1'b1;

  always_ff @(posedge clk)
    if (reset | done) cnt <= 0;
    else              cnt <= cnt + 1;

  assign led = (state == ON);
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, led;
logic [1:20] ls = 20'b11100000111000001110;
blinker dut(.clk(clk), .reset(reset), .led(led));
initial begin
  reset = 1;
  @(posedge clk); #1 reset = 0;
  for (int i = 1; i <= 20; i++) begin
    `CHECK($sformatf("cycle %0d after reset: led", i), led, ls[i])
    @(posedge clk); #1;
  end
  $finish;
end
~~~
~~~solution
module blinker(input logic clk, reset, output logic led);
  typedef enum logic {ON, OFF} statetype;
  statetype state, nextstate;
  logic [2:0] cnt;
  logic done;

  always_ff @(posedge clk)
    if (reset) state <= ON;
    else       state <= nextstate;

  always_comb begin
    nextstate = state;
    case (state)
      ON:      if (done) nextstate = OFF;
      OFF:     if (done) nextstate = ON;
      default: nextstate = ON;
    endcase
  end

  assign done = (state == ON & cnt == 2) | (state == OFF & cnt == 4);

  always_ff @(posedge clk)
    if (reset | done) cnt <= 0;
    else              cnt <= cnt + 1;

  assign led = (state == ON);
endmodule
~~~
```

```quiz
In `blinker`, someone writes ON's part of `done` as `cnt == 3` instead of `cnt == 2`. For how many cycles is the LED on now? Type a number.

= 4
hint: In ON, `cnt` starts at 0 and goes up by 1 each cycle until `done`.
hint: Count the values of `cnt` seen in ON: 0, 1, 2, 3.

> ON now lasts while `cnt` is 0, 1, 2 and 3: four cycles. The state is in ON for "compare value + 1" cycles, because the counter starts at 0. That off-by-one is the most common timer bug.
```

## Step 3: Stepping through outputs, N cycles each

A 3-digit 7-segment display has 7 segment wires (plus the dot) **shared** by all three digits, and one select wire per digit. A digit lights only while its select wire is active. To show three different digits, a controller lights one digit at a time: select digit 0 and put its pattern on the segment wires, then digit 1, then digit 2, then around again. Done every millisecond or so, your eye sees all three lit at once. This is called **multiplexing** a display.

On this display the select wires are **active-low**, named `dig_n`: the one 0 marks the lit digit. So the controller steps through `110 → 101 → 011 → 110 ...`, holding each for N clock cycles. That is a 3-state FSM (D0, D1, D2) plus the timer from Step 2, with `done` when `cnt == N - 1`. N is a parameter ([Parameters](#/m2-hier-2)), so the same module works at 50 MHz (N = 50,000 for 1 ms) and in a short simulation (N = 3).

The same pattern drives the rows of Lab 6's keypad: one row driven low at a time. Lab 6 says to hold each row "8 to 16 times longer than the debounce period", because changing the row restarts the debounce counter, which must finish before the columns can be read.

```code
title: A display digit scanner
lang: sv
hint: Same shape as `blinker`: a timer `cnt` that clears on `done`, and an FSM that leaves each state on `done`. Here `done` is the same for every state.
hint: `assign done = (cnt == N - 1);` Next state: D0 → D1 → D2 → D0, each `if (done)`.
hint: `D0: if (done) nextstate = D1;` `D1: if (done) nextstate = D2;` `D2: if (done) nextstate = D0;` and the timer `if (reset | done) cnt <= 0; else cnt <= cnt + 1;`
Finish `digit_scan`. The state register and the output are done. Write `done`, the timer and the next-state arrows. The check runs two copies, one with N = 3 and one with N = 2.

~~~starter
module digit_scan #(parameter N = 4)
                   (input logic clk, reset, output logic [2:0] dig_n);
  typedef enum logic [1:0] {D0, D1, D2} statetype;
  statetype state, nextstate;
  logic [15:0] cnt;
  logic done;

  always_ff @(posedge clk)
    if (reset) state <= D0;
    else       state <= nextstate;

  assign done = 1'b0;

  always_comb begin
    nextstate = state;
    case (state)
      default: nextstate = D0;
    endcase
  end

  always_comb
    case (state)
      D0:      dig_n = 3'b110;
      D1:      dig_n = 3'b101;
      D2:      dig_n = 3'b011;
      default: dig_n = 3'b111;
    endcase
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset;
logic [2:0] dig_n;
logic [2:0] ds [1:10] = '{3'b110, 3'b110, 3'b110, 3'b101, 3'b101, 3'b101, 3'b011, 3'b011, 3'b011, 3'b110};
logic [2:0] dig2;
logic [2:0] d2 [1:7] = '{3'b110, 3'b110, 3'b101, 3'b101, 3'b011, 3'b011, 3'b110};
digit_scan #(.N(3)) dut(.clk(clk), .reset(reset), .dig_n(dig_n));
digit_scan #(.N(2)) dut2(.clk(clk), .reset(reset), .dig_n(dig2));
initial begin
  reset = 1;
  @(posedge clk); #1 reset = 0;
  for (int i = 1; i <= 10; i++) begin
    `CHECK($sformatf("N=3, cycle %0d after reset: dig_n", i), dig_n, ds[i])
    if (i <= 7) `CHECK($sformatf("N=2, cycle %0d after reset: dig_n", i), dig2, d2[i])
    @(posedge clk); #1;
  end
  reset = 1;
  @(posedge clk); #1 reset = 0;
  `CHECK("reset again: dig_n", dig_n, 3'b110)
  @(posedge clk); #1 `CHECK("cycle 2 after the new reset (timer cleared too): dig_n", dig_n, 3'b110)
  @(posedge clk); #1 `CHECK("cycle 3 after the new reset: dig_n", dig_n, 3'b110)
  @(posedge clk); #1 `CHECK("cycle 4 after the new reset: dig_n", dig_n, 3'b101)
  $finish;
end
~~~
~~~solution
module digit_scan #(parameter N = 4)
                   (input logic clk, reset, output logic [2:0] dig_n);
  typedef enum logic [1:0] {D0, D1, D2} statetype;
  statetype state, nextstate;
  logic [15:0] cnt;
  logic done;

  always_ff @(posedge clk)
    if (reset) state <= D0;
    else       state <= nextstate;

  assign done = (cnt == N - 1);

  always_ff @(posedge clk)
    if (reset | done) cnt <= 0;
    else              cnt <= cnt + 1;

  always_comb begin
    nextstate = state;
    case (state)
      D0:      if (done) nextstate = D1;
      D1:      if (done) nextstate = D2;
      D2:      if (done) nextstate = D0;
      default: nextstate = D0;
    endcase
  end

  always_comb
    case (state)
      D0:      dig_n = 3'b110;
      D1:      dig_n = 3'b101;
      D2:      dig_n = 3'b011;
      default: dig_n = 3'b111;
    endcase
endmodule
~~~
```

```quiz
Someone forgets that `dig_n` is active-low and writes D0's output as `3'b001`, D1's as `3'b010`, D2's as `3'b100`. What does the display show?

- [ ] Nothing: all three digits are switched off. :: Look at each pattern: there are two 0s in each, and a 0 lights a digit.
- [x] Two digits lit at once, both showing the same pattern.
- [ ] The right picture, because the FSM still steps through the same three states. :: The states are fine, but each output now selects the wrong digits.
- [ ] Each digit lit by itself, in reverse order: digit 2, then 1, then 0. :: With active-low selects, `001` selects two digits (the two 0s), not one.

> On active-low wires a 0 means "on". `001` turns on digits 2 and 1, and both show whatever the segment wires carry at that moment, which was meant for digit 0 only. Every pattern has two digits lit, so the display shows doubled, wrong numbers. Say "active-low" out loud when you write the output table.
```

## Step 4: Capture once, one cycle after valid

A kitchen scale sends its reading to your board on 8 wires, `grams[7:0]`, plus a wire `done` that goes to 1 when a new reading is ready. `done` stays 1 for several cycles. Your board must copy `grams` into a register `weight`, **once per reading**.

Two rules, the same ones Lab 6 gives for data between two boards:

- Load the data **one cycle after** you first see `done = 1`. After a synchronizer, the data bits can arrive a cycle later than `done`. [Metastability and synchronizers](#/m3-time-4) shows why; here, just follow the rule.
- Load it **once**. Then wait for `done` to go back to 0 before looking for the next reading. That is the wait-for-release idea from [Buttons: waiting for the release](#/m3-hdl-3), with `done` in place of a button.

So the controller has three states, and one Moore output, `load`, which is the enable of the `weight` register:

```text
             done=1                     done=0
 reset ─> (IDLE*/0) ───> (SEEN/load=1) ───> (WAIT/0) ──┐ done=1
             ^              │ (always leaves)   │ ^    │
             │              └──────> WAIT       │ └────┘
             └──────────────────────────────────┘ done=0
```

SEEN always leaves at the next edge, so `load` is 1 for exactly one cycle, the cycle after `done` was first seen. The register loads at the edge that ends that cycle.

```code
title: Capture a reading
lang: sv
hint: IDLE leaves when `done` is 1. SEEN always goes to WAIT. WAIT leaves when `done` is 0.
hint: `load` is a Moore output: 1 in SEEN only. The datapath already uses it as the enable of `weight`.
hint: `IDLE: if (done) nextstate = SEEN;` `SEEN: nextstate = WAIT;` `WAIT: if (~done) nextstate = IDLE;` and `assign load = (state == SEEN);`
Write the controller of `scale_rx`: the next-state block and `load`. The datapath is done.

~~~starter
module scale_rx(input logic clk, reset, done, input logic [7:0] grams,
                output logic [7:0] weight);
  typedef enum logic [1:0] {IDLE, SEEN, WAIT} statetype;
  statetype state, nextstate;
  logic load;

  always_ff @(posedge clk)
    if (reset) state <= IDLE;
    else       state <= nextstate;

  always_comb begin
    nextstate = state;
    case (state)
      default: nextstate = IDLE;
    endcase
  end

  assign load = done;

  always_ff @(posedge clk)
    if (reset)     weight <= 0;
    else if (load) weight <= grams;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, done;
logic [7:0] grams, weight;
scale_rx dut(.clk(clk), .reset(reset), .done(done), .grams(grams), .weight(weight));
initial begin
  reset = 1; done = 0; grams = 0;
  @(posedge clk); #1 reset = 0;
  repeat (2) @(posedge clk);
  #1 done = 1; grams = 8'd120;
  repeat (4) @(posedge clk);
  #1 done = 0;
  repeat (3) @(posedge clk);
  #1 `CHECK("reading 1 (120 g, sent with done)", weight, 8'd120)
  done = 1;
  @(posedge clk); #1 grams = 8'd75;
  `CHECK("reading 2, first edge with done=1 (IDLE -> SEEN): weight not loaded yet", weight, 8'd120)
  @(posedge clk); #1 `CHECK("reading 2, the next edge ends the SEEN cycle and loads: weight", weight, 8'd75)
  repeat (3) @(posedge clk);
  #1 done = 0;
  repeat (3) @(posedge clk);
  #1 `CHECK("reading 2 (75 g, arriving a cycle after done)", weight, 8'd75)
  done = 1; grams = 8'd200;
  repeat (3) @(posedge clk);
  #1 grams = 8'd13;
  repeat (3) @(posedge clk);
  #1 `CHECK("reading 3 (200 g), grams changed while done was still 1: weight keeps 200", weight, 8'd200)
  done = 0;
  repeat (3) @(posedge clk);
  #1 `CHECK("after reading 3 ends: weight", weight, 8'd200)
  $finish;
end
~~~
~~~solution
module scale_rx(input logic clk, reset, done, input logic [7:0] grams,
                output logic [7:0] weight);
  typedef enum logic [1:0] {IDLE, SEEN, WAIT} statetype;
  statetype state, nextstate;
  logic load;

  always_ff @(posedge clk)
    if (reset) state <= IDLE;
    else       state <= nextstate;

  always_comb begin
    nextstate = state;
    case (state)
      IDLE:    if (done)  nextstate = SEEN;
      SEEN:    nextstate = WAIT;
      WAIT:    if (~done) nextstate = IDLE;
      default: nextstate = IDLE;
    endcase
  end

  assign load = (state == SEEN);

  always_ff @(posedge clk)
    if (reset)     weight <= 0;
    else if (load) weight <= grams;
endmodule
~~~
```

```quiz
Why not skip the FSM and write `else if (done) weight <= grams;`?

- [ ] An input such as `done` may not drive an enable. :: Any signal can be an enable. The problem is how many times this one loads.
- [x] It reloads at every edge while `done` is 1, so later values overwrite it.
- [ ] It would load one cycle too late, after `done` has already gone back to 0. :: It loads at the first edge where `done` is 1: if anything, too early, not too late.
- [ ] It works the same way, but needs more flip-flops than the FSM version does. :: It needs fewer flip-flops. It is just wrong: it loads many times.

> With `done` as the enable, `weight` reloads at every edge while `done` is 1. The last value of `grams` before `done` falls wins, which in reading 3 is 13, not 200. The FSM turns a long `done` into one `load` pulse, at the right cycle. It's the same reason a held button needed wait states.
```

## Step 5: Put it together: a rotary dial

An old rotary phone sends a digit as **pulses**: dial a 3 and a switch inside opens and closes 3 times, then the line goes quiet until the next digit. Build a receiver that turns pulses into a 2-digit number.

The input `pulse` is clean and in step with the clock. Each pulse is high for one or more cycles. Between pulses of one digit it is low for at most GAP cycles. After the last pulse of a digit it stays low for longer than that. Only digits 1 to 9 are sent.

The datapath:

- `cnt` counts the pulses of the current digit.
- `quiet` counts the cycles spent in LOW. It clears in every other state.
- `number[7:0]` holds the last two digits, 4 bits each. A finished digit shifts in from the right, as in [Shift registers and counters](#/m3-reg-5): `number <= {number[3:0], cnt};`, and `cnt` clears at the same edge.

The controller has three states and two **Mealy** outputs, `inc` and `store`, written on the arrows:

```text
               pulse=1 / inc=1
 reset ─> (IDLE*) ──────────────> (HIGH) ──┐ pulse=1
             ^                     │ ^ ^   │ (no inc)
             │                     │ │ └───┘
             │         pulse=0     v │ pulse=1 / inc=1
             └─────────────────── (LOW)
           quiet == GAP-1, pulse=0 / store=1
```

`inc` is on the arrow *into* HIGH, so a pulse counts once, however long it stays high. HIGH is a wait-for-release state. In LOW, a new pulse wins; otherwise, when `quiet` reaches GAP − 1 the digit is finished, so store it and go back to IDLE. (The first low cycle is spent in HIGH, and `quiet` starts at 0 in LOW, so this is low cycle number GAP + 1: longer than any gap inside a digit.)

```code
title: A rotary dial receiver
lang: sv
hint: Start the `always_comb` with `nextstate = state; inc = 1'b0; store = 1'b0;`. IDLE goes to HIGH with `inc = 1'b1;` when `pulse` is 1. HIGH goes to LOW when `pulse` is 0.
hint: LOW has two leaving arrows: a new pulse (to HIGH, with `inc`), or `quiet == GAP - 1` (to IDLE, with `store`). Test `pulse` first.
hint: `LOW: if (pulse) begin nextstate = HIGH; inc = 1'b1; end else if (quiet == GAP - 1) begin nextstate = IDLE; store = 1'b1; end`
Finish `dial_rx`. The state register, the `quiet` timer and the datapath are done. Write the controller's `always_comb`: the next state and the Mealy outputs `inc` and `store`, each with a default first. The check uses GAP = 4 and tries gaps of exactly 4 low cycles inside a digit.

~~~starter
module dial_rx #(parameter GAP = 8)
                (input logic clk, reset, pulse, output logic [7:0] number);
  typedef enum logic [1:0] {IDLE, HIGH, LOW} statetype;
  statetype state, nextstate;
  logic inc, store;
  logic [3:0] cnt;
  logic [15:0] quiet;

  always_ff @(posedge clk)
    if (reset) state <= IDLE;
    else       state <= nextstate;

  always_ff @(posedge clk)
    if (reset | state != LOW) quiet <= 0;
    else                      quiet <= quiet + 1;

  // datapath (done): count pulses, shift in a finished digit
  always_ff @(posedge clk)
    if (reset) begin
      cnt <= 0;
      number <= 0;
    end
    else if (store) begin
      number <= {number[3:0], cnt};
      cnt <= 0;
    end
    else if (inc) cnt <= cnt + 1;

  // controller: next state, inc, store

endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, pulse;
logic [7:0] number;
dial_rx #(.GAP(4)) dut(.clk(clk), .reset(reset), .pulse(pulse), .number(number));
task automatic send(input int high, input int low);   // one pulse, then low cycles
  pulse = 1; repeat (high) @(posedge clk); #1;
  pulse = 0; repeat (low) @(posedge clk); #1;
endtask
initial begin
  reset = 1; pulse = 0;
  @(posedge clk); #1 reset = 0;
  repeat (2) @(posedge clk); #1;
  send(2, 2); send(3, 4); send(1, 4);
  `CHECK("dial 3, low for 4 cycles (= GAP): digit not finished yet", number, 8'h00)
  @(posedge clk); #1 `CHECK("dial 3, low for a 5th cycle: number", number, 8'h03)
  repeat (3) @(posedge clk); #1;
  send(2, 1); send(4, 3); send(1, 4); send(2, 2); send(3, 5);
  `CHECK("dial 5 (one pulse held 4 cycles, gaps of 1 to 4): number", number, 8'h35)
  send(2, 2); send(2, 4);
  `CHECK("dial 2, mid-gap: number still 35", number, 8'h35)
  @(posedge clk); #1 `CHECK("dial 2, after the gap: number", number, 8'h52)
  repeat (20) @(posedge clk); #1;
  `CHECK("a long quiet line changes nothing: number", number, 8'h52)
  send(1, 5);
  `CHECK("dial 1 (one 1-cycle pulse): number", number, 8'h21)
  $finish;
end
~~~
~~~solution
module dial_rx #(parameter GAP = 8)
                (input logic clk, reset, pulse, output logic [7:0] number);
  typedef enum logic [1:0] {IDLE, HIGH, LOW} statetype;
  statetype state, nextstate;
  logic inc, store;
  logic [3:0] cnt;
  logic [15:0] quiet;

  always_ff @(posedge clk)
    if (reset) state <= IDLE;
    else       state <= nextstate;

  always_ff @(posedge clk)
    if (reset | state != LOW) quiet <= 0;
    else                      quiet <= quiet + 1;

  always_comb begin
    nextstate = state;
    inc = 1'b0;
    store = 1'b0;
    case (state)
      IDLE:    if (pulse) begin
                 nextstate = HIGH;
                 inc = 1'b1;
               end
      HIGH:    if (~pulse) nextstate = LOW;
      LOW:     if (pulse) begin
                 nextstate = HIGH;
                 inc = 1'b1;
               end
               else if (quiet == GAP - 1) begin
                 nextstate = IDLE;
                 store = 1'b1;
               end
      default: nextstate = IDLE;
    endcase
  end

  always_ff @(posedge clk)
    if (reset) begin
      cnt <= 0;
      number <= 0;
    end
    else if (store) begin
      number <= {number[3:0], cnt};
      cnt <= 0;
    end
    else if (inc) cnt <= cnt + 1;
endmodule
~~~
```

```quiz
Why is `inc` a Mealy output on the arrow into HIGH, and not a Moore output `assign inc = (state == HIGH);`?

- [ ] A Moore `inc` would count one cycle late, so the last pulse of a digit would be lost. :: It would be late by a cycle, but the store waits GAP cycles, so lateness alone loses nothing. The real problem is how often it counts.
- [x] HIGH lasts as long as the pulse, so it would count every cycle.
- [ ] Only a Mealy output may drive a counter's enable. :: Any output can drive an enable. Step 1's `run` was Moore.
- [ ] A Moore `inc` would make `inc` and `store` both 1 in the same cycle. :: `store` is only 1 on LOW's arrow to IDLE. They would still never overlap.

> A pulse held for 4 cycles keeps the machine in HIGH for 4 cycles, so a Moore `inc` would add 4. The arrow into HIGH is taken once per pulse, which is exactly once per count. (A Moore version would need a one-cycle "just rose" state, like S1 in DDCA Question 3.5.)
```

## Recap

- Split a design into a controller FSM (when) and a datapath of registers and counters (what). The FSM stays small, and the datapath is a few lines.
- FSM outputs become the datapath's enables, clears and shift controls. Signals like `done` or `MATCH` go back from the datapath to the FSM.
- A timer is a counter that clears when its `done` fires. A state lasts "compare value + 1" cycles, because the counter starts at 0.
- Stepping through outputs (display digits, keypad rows) is an FSM plus a timer, often with active-low outputs.
- To take data once per valid signal: wait a cycle after valid, load once (a one-cycle `load`), then wait for valid to fall.
