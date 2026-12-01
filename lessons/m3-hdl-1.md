# The three-block FSM

```video
ENH-8zZLbK8 | How to Write an FSM in SystemVerilog (SystemVerilog Tutorial #1) · Charles Clayton · 6 min
```

By the end of this lesson you can write an FSM in SystemVerilog the way the course does: state names from an `enum`, a state register with a synchronous reset, a next-state `always_comb` with `case` and `default`, and an output `assign`.

The video uses `always_ff @(posedge clk or posedge reset)`. This course uses a synchronous reset instead, as [Enable and reset](#/m3-reg-3) explained. Step 1 shows the course's version.

## Step 1: Three blocks for three parts of the diagram

Recall from [What an FSM is](#/m3-fsm-1) that every FSM is a state register, next-state logic, and output logic. In Unit 3 you wrote the state as bits `y` and `Y`, and you picked every code by hand. Now the code uses **names** for the states, and each part of the diagram gets its own block.

Lecture 9 (Oct 8) used a machine with no inputs that goes S0 → S1 → S2 → S0 and outputs 1 in S0. Every third cycle `q` is 1, so it divides the clock frequency by 3:

```text
 reset ─> (S0*/1) ───> (S1/0) ───> (S2/0)
             ^                       │
             └───────────────────────┘
```

Here is the slide's code (Ch4C slide 5), with the reset made synchronous. The slide has `@(posedge clk, posedge reset)`. In the lecture the instructor said "remember, no asynchronous resets" and took it out.

```systemverilog
module divideby3(input logic clk, reset, output logic q);
  typedef enum logic [1:0] {S0, S1, S2} statetype;   // the state names (Step 2)
  statetype state, nextstate;

  always_ff @(posedge clk)          // block 1: state register
    if (reset) state <= S0;
    else       state <= nextstate;

  always_comb                       // block 2: next-state logic
    case (state)
      S0:      nextstate = S1;
      S1:      nextstate = S2;
      S2:      nextstate = S0;
      default: nextstate = S0;      // Step 3 explains this line
    endcase

  assign q = (state == S0);         // block 3: output logic
endmodule
```

On the wires: `state` is two flip-flops. The `always_comb` is gates. They read `state` and put the next code on the flip-flops' D pins, where it waits for the edge. `q` is one more gate that is 1 when both state bits are 0. The instructor said block 1 "is almost always the same in almost all state machines". Only blocks 2 and 3 change from machine to machine.

```code
title: Divide by 3
lang: sv
hint: Press Check. The starter goes S0 → S1 → S0, so `q` is 1 every second cycle instead of every third.
hint: Add one `case` item for S1 and one for S2. Each says where its arrow goes.
hint: `S1: nextstate = S2;` and `S2: nextstate = S0;`
Finish `divideby3`. The state register and the output are done. Write the next-state block so the machine follows the diagram above.

~~~starter
module divideby3(input logic clk, reset, output logic q);
  typedef enum logic [1:0] {S0, S1, S2} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= S0;
    else       state <= nextstate;

  always_comb
    case (state)
      S0:      nextstate = S1;
      default: nextstate = S0;
    endcase

  assign q = (state == S0);
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, q;
logic [1:7] qs = 7'b0010010;
divideby3 dut(.clk(clk), .reset(reset), .q(q));
initial begin
  reset = 1;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset (S0): q", q, 1'b1)
  for (int i = 1; i <= 7; i++) begin
    @(posedge clk); #1 `CHECK($sformatf("edge %0d after reset: q", i), q, qs[i])
  end
  $finish;
end
~~~
~~~solution
module divideby3(input logic clk, reset, output logic q);
  typedef enum logic [1:0] {S0, S1, S2} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= S0;
    else       state <= nextstate;

  always_comb
    case (state)
      S0:      nextstate = S1;
      S1:      nextstate = S2;
      S2:      nextstate = S0;
      default: nextstate = S0;
    endcase

  assign q = (state == S0);
endmodule
~~~
```

```quiz
The `always_comb` block reads `state` and writes `nextstate`. Where is the FSM's memory?

- [ ] In `nextstate`, because it holds the value the machine moves to next. :: `nextstate` is the output of gates. It changes as soon as `state` changes, and it holds nothing on its own.
- [x] Only in `state`, the flip-flops of the `always_ff` block.
- [ ] In both, because each one is declared as a `statetype` variable. :: The type gives the variable names, not memory. What makes flip-flops is `always_ff @(posedge clk)`.
- [ ] In the `case` statement, which remembers the branch it took. :: A `case` in `always_comb` is a mux built from gates. It has no memory of earlier branches.

> Only `always_ff @(posedge clk)` builds flip-flops. `nextstate` is the D input of those flip-flops: gates compute it from `state`, and it waits there until the edge copies it into `state`. It is the capital `Y` from Unit 3, and `state` is the lowercase `y`.
```

## Step 2: Names for the states: `typedef enum`

The first line of the module makes a new **type**, a kind of value, the way `logic` is a type:

```systemverilog
typedef enum logic [1:0] {S0, S1, S2} statetype;
statetype state, nextstate;
```

- `enum` means "enumeration", a list of names. A variable of this type can hold only these names.
- `logic [1:0]` says each name is stored in 2 bits, so the hardware is still 2 flip-flops.
- With no codes given, the tool numbers the names in order: S0 = 00, S1 = 01, S2 = 10.
- `statetype` is the name of the new type. The second line declares two variables of that type.

The lecture's reason for names: the simulator shows `S1` instead of `01`, which makes waveforms easy to read. In a check, `state.name()` prints the name as text.

You can also choose the codes yourself, as in [State tables and state encoding](#/m3-fsm-2):

```systemverilog
typedef enum logic [2:0] {IDLE = 3'b001, LOAD = 3'b010, DONE = 3'b100} statetype;
```

That is one-hot, one bit per state. A handy trick: if each code is exactly the output you want, the output logic is just `assign out = state;`.

Lab 5 writes the same idea a little differently: `enum int unsigned { STATE_A=0, STATE_B=1 } present_state, next_state;`. That declares the variables in the same line, with 32-bit codes that Quartus trims. You only need to read it.

```code
title: A traffic light whose state is its lamps
lang: sv
hint: Press Check. With the default codes, RED is 000, so no lamp is on.
hint: Give each name its own code, `NAME = 3'b...`, so that the 3 bits are `{red, yellow, green}`.
hint: `typedef enum logic [2:0] {RED = 3'b100, GREEN = 3'b001, YELLOW = 3'b010} statetype;`
`lamps` is `{red, yellow, green}`, one bit per lamp. The light goes RED → GREEN → YELLOW → RED, one state per clock cycle (a real light would wait seconds, which [FSMs that drive registers and counters](#/m3-hdl-4) adds). Change only the `typedef` line so that `assign lamps = state;` lights the right lamp.

~~~starter
module traffic(input logic clk, reset, output logic [2:0] lamps);
  typedef enum logic [2:0] {RED, GREEN, YELLOW} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= RED;
    else       state <= nextstate;

  always_comb
    case (state)
      RED:     nextstate = GREEN;
      GREEN:   nextstate = YELLOW;
      YELLOW:  nextstate = RED;
      default: nextstate = RED;
    endcase

  assign lamps = state;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset;
logic [2:0] lamps;
logic [2:0] ls [1:6] = '{3'b001, 3'b010, 3'b100, 3'b001, 3'b010, 3'b100};
traffic dut(.clk(clk), .reset(reset), .lamps(lamps));
initial begin
  reset = 1;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset (RED): lamps", lamps, 3'b100)
  for (int i = 1; i <= 6; i++) begin
    @(posedge clk); #1 `CHECK($sformatf("edge %0d after reset: lamps", i), lamps, ls[i])
  end
  $finish;
end
~~~
~~~solution
module traffic(input logic clk, reset, output logic [2:0] lamps);
  typedef enum logic [2:0] {RED = 3'b100, GREEN = 3'b001, YELLOW = 3'b010} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= RED;
    else       state <= nextstate;

  always_comb
    case (state)
      RED:     nextstate = GREEN;
      GREEN:   nextstate = YELLOW;
      YELLOW:  nextstate = RED;
      default: nextstate = RED;
    endcase

  assign lamps = state;
endmodule
~~~
```

An enum variable is strict about what it accepts. In iverilog, `nextstate = start ? RUN : IDLE;` fails with "This assignment requires an explicit cast": the `?:` result is no longer treated as a `statetype`. Write each arrow with `if` / `else` instead, which is also how the course slides write them:

```systemverilog
IDLE: if (start) nextstate = RUN;
      else       nextstate = IDLE;
```

```code
title: Arrows with if and else
lang: sv
hint: Press Check. The compiler stops at the `?:` lines with "requires an explicit cast".
hint: Rewrite each `?:` as an `if` and an `else`, one arrow each.
hint: `IDLE: if (start) nextstate = RUN; else nextstate = IDLE;` and `RUN: if (stop) nextstate = IDLE; else nextstate = RUN;`
`standby` has two states. In IDLE, `start = 1` moves it to RUN. In RUN, `stop = 1` moves it back to IDLE. Otherwise it stays. `busy` is 1 in RUN. Make it compile.

~~~starter
module standby(input logic clk, reset, start, stop, output logic busy);
  typedef enum logic {IDLE, RUN} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= IDLE;
    else       state <= nextstate;

  always_comb
    case (state)
      IDLE:    nextstate = start ? RUN : IDLE;
      RUN:     nextstate = stop ? IDLE : RUN;
      default: nextstate = IDLE;
    endcase

  assign busy = (state == RUN);
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, start, stop, busy;
logic [1:7] starts = 7'b0110100;
logic [1:7] stops  = 7'b0001001;
logic [1:7] bs     = 7'b0110110;
standby dut(.clk(clk), .reset(reset), .start(start), .stop(stop), .busy(busy));
initial begin
  reset = 1; start = 0; stop = 0;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: busy", busy, 1'b0)
  for (int i = 1; i <= 7; i++) begin
    start = starts[i]; stop = stops[i];
    @(posedge clk); #1 `CHECK($sformatf("edge %0d (start=%b stop=%b): busy", i, starts[i], stops[i]), busy, bs[i])
  end
  $finish;
end
~~~
~~~solution
module standby(input logic clk, reset, start, stop, output logic busy);
  typedef enum logic {IDLE, RUN} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= IDLE;
    else       state <= nextstate;

  always_comb
    case (state)
      IDLE:    if (start) nextstate = RUN;
               else       nextstate = IDLE;
      RUN:     if (stop)  nextstate = IDLE;
               else       nextstate = RUN;
      default: nextstate = IDLE;
    endcase

  assign busy = (state == RUN);
endmodule
~~~
```

## Step 3: `default` goes to a safe state

The traffic light stores its state in 3 flip-flops. 3 bits have 8 codes, and only 3 are used. So what happens if the flip-flops ever hold one of the other 5, such as 000?

It can happen. Before reset, flip-flops power up holding whatever 0s and 1s they happen to settle to. A timing error or a noise spike can also flip a bit. In Lecture 9 the instructor's rule: cover all cases, "so you need to have a default. And you go to a safe place."

Three ways to write the next-state block, and what each does with code 000:

| next-state block | from code 000 |
| --- | --- |
| `case` with a `default: nextstate = RED;` | goes to RED at the next edge. Safe. |
| `case` with no `default`, nothing before it | no line assigns `nextstate`, so it keeps its old value. That is the inferred latch from [case statements and inferred latches](#/m2-proc-2). |
| `nextstate = state;` first, no `default` | no latch, but 000 goes to 000 forever. All lamps dark, for good. |

Lab 5 starts every next-state block with `nextstate = state;`, read as "stay unless an arrow says otherwise". It is a good habit: you write only the arrows that leave a state, and there is never a latch. But as the last row shows, it does not get you out of an unused code. Use both: the habit at the top, and a `default` that goes to the reset state.

```systemverilog
always_comb begin
  nextstate = state;                  // stay, unless told otherwise
  case (state)
    IDLE:    if (go) nextstate = RUN;
    RUN:     if (done) nextstate = IDLE;
    default: nextstate = IDLE;        // unused codes go somewhere safe
  endcase
end
```

`begin` and `end` group the two statements into one block, as in [always_comb and if](#/m2-proc-1).

```code
title: Get out of an unused code
lang: sv
hint: Press Check. The check puts the flip-flops into code 000, and the starter stays there.
hint: The habit line keeps an unused code where it is. Add one more `case` item that catches every code not listed.
hint: `default: nextstate = RED;` as the last item of the `case`.
This is the traffic light with Lab 5's habit added. The check forces the state into an unused code (it writes the bits of `state` directly, so keep that name) and expects the light to be RED one edge later. Fix it.

~~~starter
module traffic(input logic clk, reset, output logic [2:0] lamps);
  typedef enum logic [2:0] {RED = 3'b100, GREEN = 3'b001, YELLOW = 3'b010} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= RED;
    else       state <= nextstate;

  always_comb begin
    nextstate = state;
    case (state)
      RED:    nextstate = GREEN;
      GREEN:  nextstate = YELLOW;
      YELLOW: nextstate = RED;
    endcase
  end

  assign lamps = state;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset;
logic [2:0] lamps;
traffic dut(.clk(clk), .reset(reset), .lamps(lamps));
initial begin
  reset = 1;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset (RED): lamps", lamps, 3'b100)
  @(posedge clk); #1 `CHECK("edge 1 (GREEN): lamps", lamps, 3'b001)
  dut.state[2] = 0; dut.state[1] = 0; dut.state[0] = 0;
  #1 `CHECK("state forced to unused code 000: lamps all off", lamps, 3'b000)
  @(posedge clk); #1 `CHECK("one edge after code 000: back to RED", lamps, 3'b100)
  @(posedge clk); #1 `CHECK("next edge (GREEN): lamps", lamps, 3'b001)
  dut.state[2] = 1; dut.state[1] = 1; dut.state[0] = 1;
  #1 `CHECK("state forced to unused code 111: all lamps on", lamps, 3'b111)
  @(posedge clk); #1 `CHECK("one edge after code 111: back to RED", lamps, 3'b100)
  $finish;
end
~~~
~~~solution
module traffic(input logic clk, reset, output logic [2:0] lamps);
  typedef enum logic [2:0] {RED = 3'b100, GREEN = 3'b001, YELLOW = 3'b010} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= RED;
    else       state <= nextstate;

  always_comb begin
    nextstate = state;
    case (state)
      RED:     nextstate = GREEN;
      GREEN:   nextstate = YELLOW;
      YELLOW:  nextstate = RED;
      default: nextstate = RED;
    endcase
  end

  assign lamps = state;
endmodule
~~~
```

```quiz
`divideby3` from Step 1 loses both its `default` line and the Lab 5 habit. Then a noise spike puts its 2 flip-flops into the unused code 11, just after the machine went S0 → S1. What happens at the next edge?

- [ ] It goes to S0, because an unlisted code always falls back to the first name. :: Nothing in the code says so. Without a `default`, no line assigns `nextstate` for code 11.
- [ ] It stays at 11 forever, because no arrow leaves the unused code. :: That is what the `nextstate = state;` habit alone would do. Here there is no line at all for 11, so `nextstate` is simply not written.
- [x] It goes wherever `nextstate` last pointed, here S2: `nextstate` is a latch.
- [ ] Nothing changes, because the compiler fills in the missing case with a default. :: The compiler does not invent a `default`. It builds a latch to remember `nextstate`, and iverilog does not even warn.

> In S1, `nextstate` was S2. In code 11 no line writes it, so the block keeps S2: a latch, as in [case statements and inferred latches](#/m2-proc-2). The machine lands in S2 by luck. With a different history it would land somewhere else, and on real hardware a latch inside the next-state logic is a timing bug of its own. The `default` makes the answer fixed: S0.
```

## Step 4: Reading code back into a diagram

From DDCA Exercise 4.25 (the textbook has a solution): "Sketch the state transition diagram for the FSM described by the following HDL code. An FSM of this nature is used in a branch predictor on some microprocessors."

~~~systemverilog
module fsm1(input  logic clk, reset,
            input  logic taken, back,
            output logic predicttaken);

  logic [4:0] state, nextstate;

  parameter S0 = 5'b00001;
  parameter S1 = 5'b00010;
  parameter S2 = 5'b00100;
  parameter S3 = 5'b01000;
  parameter S4 = 5'b10000;

  always_ff @(posedge clk, posedge reset)
    if (reset) state <= S2;
    else       state <= nextstate;

  always_comb
    case (state)
      S0: if (taken) nextstate = S1;
          else       nextstate = S0;
      S1: if (taken) nextstate = S2;
          else       nextstate = S0;
      S2: if (taken) nextstate = S3;
          else       nextstate = S1;
      S3: if (taken) nextstate = S4;
          else       nextstate = S2;
      S4: if (taken) nextstate = S4;
          else       nextstate = S3;
      default:       nextstate = S2;
    endcase

  assign predicttaken = (state == S4) |
                        (state == S3) |
                        (state == S2 & back);
endmodule
~~~

Two things look different from Step 1. The names come from `parameter` lines: here `parameter` is just a named constant, and the codes are one-hot. And the reset is asynchronous; the course's version would use `always_ff @(posedge clk)` with the same `if (reset)`. Note the reset state is **S2**, the middle, not S0.

How to read it: each `case` item is one bubble, and each `if` / `else` is its pair of arrows. A processor uses this to guess whether a branch instruction will jump ("taken"). Every taken branch moves the state one step right, toward S4, and every not-taken one moves it one step left, toward S0.

```quiz
Draw the arrows. For S0, S1, S2, S3, S4 in that order, type the next state's number when `taken = 0` and then when `taken = 1` (10 digits).

= 0102132434
= 01 02 13 24 34
hint: S0: `taken = 0` stays in S0, `taken = 1` goes to S1. So S0 gives "01".
hint: S4 is the right end: `taken = 0` goes to S3, `taken = 1` stays in S4.

> S0: 0, 1. S1: 0, 2. S2: 1, 3. S3: 2, 4. S4: 3, 4. It is a 5-state saturating counter: each input moves one step, and the ends hold. This matches the textbook's Figure 4.1.
```

```quiz
`predicttaken` is 1 in S3 and S4, and in S2 only when `back = 1`. What does that make this machine?

- [ ] A Moore machine, because `predicttaken` is written in an `assign`, outside the `case`. :: Where the line sits doesn't decide it. What it reads does: `back` is an input.
- [x] A Mealy machine, because in S2 the output reads the input `back`.
- [ ] A Moore machine, because `back` does not affect the next state. :: Moore or Mealy is about the outputs only. An output that reads an input makes it Mealy.
- [ ] A Mealy machine, because its output changes in S3, S4 and S2. :: Moore outputs also differ from state to state. The test is whether an input appears in the output logic.

> The output logic reads `back`, an input, so in S2 the output can change in the middle of a cycle without a state change. That is Mealy, as in [Moore and Mealy machines](#/m3-fsm-4). The textbook's figure shows it by writing "if (back) predicttaken" inside S2.
```

```code
title: From DDCA Exercise 4.25: the course's version
lang: sv
hint: One `case` item per state, each with an `if (taken)` / `else`. The arrows are the ones you just typed.
hint: Reset goes to S2, and so does the `default`. The output is `(state == S4) | (state == S3) | (state == S2 & back)`.
hint: `S2: if (taken) nextstate = S3; else nextstate = S1;` and so on for S0, S1, S3, S4.
Write `predictor`, the same machine with an `enum` (default codes are fine) and a synchronous reset to S2.

~~~starter
module predictor(input  logic clk, reset, taken, back,
                 output logic predicttaken);
  typedef enum logic [2:0] {S0, S1, S2, S3, S4} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= S0;
    else       state <= nextstate;

  always_comb
    case (state)
      default: nextstate = S2;
    endcase

  assign predicttaken = 1'b0;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, taken, back, predicttaken;
logic [1:12] ts = 12'b111100001100;
// state after each edge: 3 4 4 4 3 2 1 0 1 2 1 0
logic [1:12] p0 = 12'b111110000000;   // predicttaken with back = 0
predictor dut(.clk(clk), .reset(reset), .taken(taken), .back(back), .predicttaken(predicttaken));
initial begin
  reset = 1; taken = 0; back = 0;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset (S2), back=0: predicttaken", predicttaken, 1'b0)
  back = 1; #1 `CHECK("after reset (S2), back=1: predicttaken", predicttaken, 1'b1)
  back = 0;
  for (int i = 1; i <= 12; i++) begin
    taken = ts[i];
    @(posedge clk); #1 `CHECK($sformatf("edge %0d (taken=%b), back=0: predicttaken", i, ts[i]), predicttaken, p0[i])
  end
  back = 1; #1 `CHECK("in S0, back=1: predicttaken", predicttaken, 1'b0)
  taken = 1; @(posedge clk); #1 `CHECK("S0 -> S1, back=1: predicttaken", predicttaken, 1'b0)
  @(posedge clk); #1 `CHECK("S1 -> S2, back=1: predicttaken", predicttaken, 1'b1)
  $finish;
end
~~~
~~~solution
module predictor(input  logic clk, reset, taken, back,
                 output logic predicttaken);
  typedef enum logic [2:0] {S0, S1, S2, S3, S4} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= S2;
    else       state <= nextstate;

  always_comb
    case (state)
      S0: if (taken) nextstate = S1;
          else       nextstate = S0;
      S1: if (taken) nextstate = S2;
          else       nextstate = S0;
      S2: if (taken) nextstate = S3;
          else       nextstate = S1;
      S3: if (taken) nextstate = S4;
          else       nextstate = S2;
      S4: if (taken) nextstate = S4;
          else       nextstate = S3;
      default:       nextstate = S2;
    endcase

  assign predicttaken = (state == S4) | (state == S3) | (state == S2 & back);
endmodule
~~~
```

## Step 5: Put it together

From DDCA Exercise 4.37 (the textbook has a solution): "Write an HDL module for the Gray code counter from Exercise 3.27."

You built that counter in [State tables and state encoding](#/m3-fsm-2): no inputs, output `q` starts at 000 after reset and steps through the 3-bit Gray code each edge, wrapping after 100:

```text
number:     0    1    2    3    4    5    6    7
Gray code: 000  001  011  010  110  111  101  100
```

There you wrote a `case` on raw codes. Now name the states G0 to G7 (G for the Gray number) and give each one its Gray code as its own code, as the traffic light did. Then the output block is one line, and the next-state block reads like the diagram: G0 → G1 → ... → G7 → G0.

```code
title: From DDCA Exercise 4.37
lang: sv
hint: `typedef enum logic [2:0] {G0 = 3'b000, G1 = 3'b001, G2 = 3'b011, ...} statetype;` then `statetype state, nextstate;`.
hint: The next-state `case` has one item per name, `G0: nextstate = G1;` and so on, with `G7: nextstate = G0;` and a `default`.
hint: Reset: `if (reset) state <= G0; else state <= nextstate;`. Output: `assign q = state;`.
Write `gray_fsm` with all three blocks: names with Gray codes, a synchronous reset to G0, a next-state `case` with a `default`, and `q`.

~~~starter
module gray_fsm(input logic clk, reset, output logic [2:0] q);
  // your three blocks here
  assign q = 3'b000;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset;
logic [2:0] q;
logic [2:0] gs [1:10] = '{3'b001, 3'b011, 3'b010, 3'b110, 3'b111, 3'b101, 3'b100, 3'b000, 3'b001, 3'b011};
gray_fsm dut(.clk(clk), .reset(reset), .q(q));
initial begin
  reset = 1;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: q", q, 3'b000)
  for (int i = 1; i <= 10; i++) begin
    @(posedge clk); #1 `CHECK($sformatf("edge %0d: q", i), q, gs[i])
  end
  reset = 1;
  @(posedge clk); #1 `CHECK("reset again: q", q, 3'b000)
  $finish;
end
~~~
~~~solution
module gray_fsm(input logic clk, reset, output logic [2:0] q);
  typedef enum logic [2:0] {G0 = 3'b000, G1 = 3'b001, G2 = 3'b011, G3 = 3'b010,
                            G4 = 3'b110, G5 = 3'b111, G6 = 3'b101, G7 = 3'b100} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= G0;
    else       state <= nextstate;

  always_comb
    case (state)
      G0:      nextstate = G1;
      G1:      nextstate = G2;
      G2:      nextstate = G3;
      G3:      nextstate = G4;
      G4:      nextstate = G5;
      G5:      nextstate = G6;
      G6:      nextstate = G7;
      G7:      nextstate = G0;
      default: nextstate = G0;
    endcase

  assign q = state;
endmodule
~~~
```

```quiz
Suppose you left the codes out, `typedef enum logic [2:0] {G0, G1, ..., G7} statetype;`, so G3 is stored as 011. What would have to change?

- [ ] Nothing: the tool sees the names and outputs Gray codes anyway. :: The tool only knows the codes you give. Without them, G3 is 011, the binary for 3.
- [ ] The next-state block, because the arrows would now point to different states. :: The arrows are written with names, G3 → G4, so they don't change at all.
- [x] The output block: it needs a `case` turning each name into its Gray code.
- [ ] The state register, which would need 8 flip-flops for 8 states. :: 8 states fit in 3 bits either way. The register is the same.

> With default codes the state holds the binary count, so `assign q = state;` would count 000, 001, 010, 011, ... The output block would need an 8-row `case` (G0: q = 3'b000; G1: q = 3'b001; G2: q = 3'b011; ...). Choosing the codes moved that table into the `typedef` line. Either way, the next-state block only talks about names.
```

## Recap

- An FSM in SystemVerilog is three blocks: `always_ff @(posedge clk)` for the state register (synchronous reset), `always_comb` with a `case` for the next state, and an `assign` (or `always_comb`) for the outputs.
- `typedef enum logic [1:0] {S0, S1, S2} statetype;` names the states. The tool numbers them 0, 1, 2 unless you give codes, and codes equal to the outputs make the output logic a wire.
- Write arrows with `if` / `else`. iverilog rejects `?:` between enum names.
- Start the next-state block with `nextstate = state;` (no latch, only leaving arrows to write) and end the `case` with a `default` that goes to the reset state, so an unused code can't trap the machine.
- To read code as a diagram: each `case` item is a bubble, each `if` / `else` is a pair of arrows.
