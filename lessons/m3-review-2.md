# Review: FSMs and timing

By the end of this lesson you can take one written specification all the way to a tested FSM (words, diagram, table, SystemVerilog, a test that takes every arrow), and then check the clocking of the circuit around it.

## Step 1: The parking gate, in words and in a diagram

A car park has a barrier arm. Three sensors feed the controller, which runs on one clock:

- `car`: 1 while a car stands at the pay post.
- `paid`: 1 while the payment machine says the ticket is paid.
- `under`: 1 while something is under the barrier arm.

The controller drives `lift` (1 raises the arm) and `alarm`. The rules:

1. Wait (state `IDLE`) until a car arrives at the post. Then wait for payment (`WAIT`). If the car drives away before paying, go back to `IDLE`.
2. Once `paid` is 1, raise the arm (`RAISED`) and wait until the car is under it. While a car is under the arm (`PASSING`), the arm must stay up. When `under` goes back to 0, the car has passed: go to `IDLE`.
3. If anything is under the arm while the barrier is down (in `IDLE` or `WAIT`), go to `ALARM` and sound the alarm until `under` is 0 again, then go to `IDLE`. The `under` sensor wins over every other input.

To keep it small, there is no timeout. The five states are `IDLE`, `WAIT`, `RAISED`, `PASSING` and `ALARM`. The main route is a loop, and `ALARM` is a side trip:

```figure
states
The parking gate. Waiting arrows (self-loops) are left out here.
IDLE*@0,0 : car -> WAIT; under -> ALARM
WAIT@1,0 : paid -> RAISED; ~car -> IDLE; under -> ALARM
RAISED@2,0 : under -> PASSING
PASSING@2,1 : ~under -> IDLE
ALARM@0,1 : ~under -> IDLE
```

Every state needs an arrow for every combination of the three inputs, 8 in all, and each combination must have exactly one arrow. A state that waits uses a self-loop for "nothing happens". Here is the whole table. `lift` is 1 in `RAISED` and `PASSING`, and `alarm` is 1 in `ALARM`.

```text
state     condition (car paid under)       next      lift alarm
IDLE      under                            ALARM       0    0
IDLE      ~under & car                     WAIT        0    0
IDLE      ~under & ~car                    IDLE        0    0
WAIT      under                            ALARM       0    0
WAIT      ~under & paid                    RAISED      0    0
WAIT      ~under & ~paid & ~car            IDLE        0    0
WAIT      ~under & ~paid & car             WAIT        0    0
RAISED    under                            PASSING     1    0
RAISED    ~under                           RAISED      1    0
PASSING   under                            PASSING     1    0
PASSING   ~under                           IDLE        1    0
ALARM     under                            ALARM       0    1
ALARM     ~under                           IDLE        0    1
```

That is 13 arrows. The condition of one arrow can cover several of the 8 input combinations. In `IDLE`, `under` covers 4 of them.

```quiz
A student lists `WAIT`'s arrows for the controller. Each state must have exactly one arrow for each of the 8 combinations of `car`, `paid` and `under`. Which list does that?

- [ ] `under` to ALARM, `paid` to RAISED, `~car` to IDLE, and `car` for the self-loop that stays in WAIT. :: These overlap. With `under = 1` and `paid = 1` two arrows apply, and `paid` and `car` can both be 1 as well.
- [ ] `under` to ALARM; `~under & paid` to RAISED; `~under & ~paid & ~car` to IDLE; and nothing else is needed. :: One combination has no arrow: `car = 1`, `paid = 0`, `under = 0`. The machine must say what happens when a car just waits.
- [x] `under` to ALARM; `~under & paid` to RAISED; `~under & ~paid & ~car` to IDLE; `~under & ~paid & car` stays.
- [ ] `under` to ALARM; `~under & paid` to RAISED; `~paid & ~car` to IDLE; `~paid & car` for the self-loop in WAIT. :: These overlap. With `under = 1` and `paid = 0`, both the ALARM arrow and one of the last two apply.

> Count the combinations: `under` covers 4, `~under & paid` covers 2, and the last two cover 1 each, 8 in total with nothing twice. A fast check for any state is to add up how many of the 8 each arrow covers: the sum must be 8, and no two arrows may share a combination.
```

Next, how many flip-flops does the table need?

```quiz
The controller has 5 states. Type three numbers separated by commas: the flip-flops needed with binary codes, the flip-flops needed with one-hot codes, and the number of rows in its encoded next-state table that use a state code that really exists (the table has one row per state code and per input combination).

= 3,5,40
hint: Binary: how many bits count up to 5 different values? One-hot: one flip-flop per state.
hint: Each of the 5 states has 8 input combinations. The other state codes (5, 6, 7 in binary) never happen.

> Binary needs 3 flip-flops (2 bits give only 4 codes) and one-hot needs 5. With binary codes the table has 3 state bits plus 3 inputs, so 64 rows, but only 5 × 8 = 40 of them use a code that exists. The other 24 rows are don't cares for a K-map, and are the reason SystemVerilog needs a `default` ([Designing an FSM in SystemVerilog](#/m3-hdl-1)).
```

## Step 2: From the table to SystemVerilog

Use the course's three parts ([The three-block FSM](#/m3-hdl-1)): a state register, a next-state block, and outputs. The module `gate_ctl` below has the next-state block done already, written straight from the table. It starts with `nextstate = state;` (stay unless an arrow says otherwise) and uses `if`/`else if`, so the `under` arrow wins. Two lines are yours: the state register with a **synchronous** reset to `IDLE`, and the two Moore outputs. `receipt` comes in Step 3, so keep it 0 for now.

Write the register and the outputs.

```code
title: The state register and the outputs
lang: sv
hint: Press Check. The starter's state never leaves its unknown value, and `lift` is missing a state.
hint: `lift` is on in two states, joined with `|`. The register is `always_ff @(posedge clk)` with `if (reset) ... else ...`.
hint: `always_ff @(posedge clk) if (reset) state <= IDLE; else state <= nextstate;` and `assign lift = (state == RAISED) | (state == PASSING);`
Finish `gate_ctl`: add the state register (synchronous reset to `IDLE`) and the outputs `lift` (1 in `RAISED` and `PASSING`) and `alarm` (1 in `ALARM`). The next-state block is given.

~~~starter
module gate_ctl(input logic clk, reset, car, paid, under,
                output logic lift, alarm, receipt);
  typedef enum logic [2:0] {IDLE, WAIT, RAISED, PASSING, ALARM} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    state <= nextstate;

  always_comb begin
    nextstate = state;
    case (state)
      IDLE:    if (under)        nextstate = ALARM;
               else if (car)     nextstate = WAIT;
      WAIT:    if (under)        nextstate = ALARM;
               else if (paid)    nextstate = RAISED;
               else if (~car)    nextstate = IDLE;
      RAISED:  if (under)        nextstate = PASSING;
      PASSING: if (~under)       nextstate = IDLE;
      ALARM:   if (~under)       nextstate = IDLE;
      default:                   nextstate = IDLE;
    endcase
  end

  assign lift    = (state == RAISED);
  assign alarm   = 1'b0;
  assign receipt = 1'b0;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, car, paid, under, lift, alarm, receipt;
gate_ctl dut(.clk(clk), .reset(reset), .car(car), .paid(paid), .under(under),
             .lift(lift), .alarm(alarm), .receipt(receipt));
task automatic go(input string name, input logic [2:0] in, input logic el, ea);
  {car, paid, under} = in;
  @(posedge clk); #1
  `CHECK($sformatf("%s: lift", name), lift, el)
  `CHECK($sformatf("%s: alarm", name), alarm, ea)
endtask
initial begin
  reset = 1; {car, paid, under} = 3'b000;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: lift", lift, 1'b0)
  `CHECK("after reset: alarm", alarm, 1'b0)
  go("after reset, paid alone does nothing, so reset went to IDLE (010)", 3'b010, 1'b0, 1'b0);
  go("car arrives (100)", 3'b100, 1'b0, 1'b0);
  paid = 1; #1 `CHECK("in WAIT, paid just rose: a Moore lift waits for the edge", lift, 1'b0)
  go("paid (010)", 3'b010, 1'b1, 1'b0);
  go("car moves under (001)", 3'b001, 1'b1, 1'b0);
  go("still under (001)", 3'b001, 1'b1, 1'b0);
  go("car has passed (000)", 3'b000, 1'b0, 1'b0);
  under = 1; #1 `CHECK("in IDLE, under just rose: a Moore alarm waits for the edge", alarm, 1'b0)
  go("someone ducks under (001)", 3'b001, 1'b0, 1'b1);
  go("still under, alarm on (001)", 3'b001, 1'b0, 1'b1);
  reset = 1; #1 `CHECK("reset rose mid-cycle: a synchronous reset waits for the edge", alarm, 1'b1)
  go("edge with reset = 1 (001)", 3'b001, 1'b0, 1'b0);
  reset = 0;
  $finish;
end
~~~
~~~solution
module gate_ctl(input logic clk, reset, car, paid, under,
                output logic lift, alarm, receipt);
  typedef enum logic [2:0] {IDLE, WAIT, RAISED, PASSING, ALARM} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= IDLE;
    else       state <= nextstate;

  always_comb begin
    nextstate = state;
    case (state)
      IDLE:    if (under)        nextstate = ALARM;
               else if (car)     nextstate = WAIT;
      WAIT:    if (under)        nextstate = ALARM;
               else if (paid)    nextstate = RAISED;
               else if (~car)    nextstate = IDLE;
      RAISED:  if (under)        nextstate = PASSING;
      PASSING: if (~under)       nextstate = IDLE;
      ALARM:   if (~under)       nextstate = IDLE;
      default:                   nextstate = IDLE;
    endcase
  end

  assign lift    = (state == RAISED) | (state == PASSING);
  assign alarm   = (state == ALARM);
  assign receipt = 1'b0;
endmodule
~~~
```

Now the other half: write the arrows yourself. The next-state block below is empty. Warning from the course notes: iverilog rejects `?:` between enum states, so use `if`/`else`. The check walks **every arrow** of the table: after a reset, each path takes one or more arrows, and a follow-up input then tells the states apart (`IDLE` and `WAIT` both show nothing, but `paid` raises the arm only from `WAIT`).

```code
title: Write the arrows
lang: sv
hint: Press Check. The failing line names the arrow by its path. Start with `IDLE`: the `under` arrow comes first.
hint: Put `under` first in every state that has it, with `else if` for the rest. `RAISED` and `PASSING` each have only two arrows. Unused codes go to `IDLE` in `default`.
hint: `IDLE: if (under) nextstate = ALARM; else if (car) nextstate = WAIT;` and `WAIT: if (under) nextstate = ALARM; else if (paid) nextstate = RAISED; else if (~car) nextstate = IDLE;`
Write the `always_comb` block of `gate_ctl` from the table. The register and the outputs are given. Remember that the unlisted arrows are self-loops, which `nextstate = state;` at the top already gives.

~~~starter
module gate_ctl(input logic clk, reset, car, paid, under,
                output logic lift, alarm, receipt);
  typedef enum logic [2:0] {IDLE, WAIT, RAISED, PASSING, ALARM} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= IDLE;
    else       state <= nextstate;

  always_comb begin
    nextstate = state;
    case (state)
      default: nextstate = IDLE;
    endcase
  end

  assign lift    = (state == RAISED) | (state == PASSING);
  assign alarm   = (state == ALARM);
  assign receipt = 1'b0;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, car, paid, under, lift, alarm, receipt;
gate_ctl dut(.clk(clk), .reset(reset), .car(car), .paid(paid), .under(under),
             .lift(lift), .alarm(alarm), .receipt(receipt));
task automatic rst;
  reset = 1; {car, paid, under} = 3'b000;
  @(posedge clk); #1 reset = 0;
endtask
task automatic go(input string name, input logic [2:0] in, input logic el, ea);
  {car, paid, under} = in;
  @(posedge clk); #1
  `CHECK($sformatf("%s: lift", name), lift, el)
  `CHECK($sformatf("%s: alarm", name), alarm, ea)
endtask
initial begin
  rst;
  go("IDLE stays (000)", 3'b000, 1'b0, 1'b0);
  go("IDLE still IDLE: paid alone does nothing (010)", 3'b010, 1'b0, 1'b0);
  go("still IDLE, not WAIT: paid again raises nothing (010)", 3'b010, 1'b0, 1'b0);
  rst;
  go("IDLE to ALARM (001)", 3'b001, 1'b0, 1'b1);
  go("ALARM stays (001)", 3'b001, 1'b0, 1'b1);
  go("ALARM stays even with a car and payment (111)", 3'b111, 1'b0, 1'b1);
  go("ALARM to IDLE (000)", 3'b000, 1'b0, 1'b0);
  go("that was IDLE, not WAIT (010)", 3'b010, 1'b0, 1'b0);
  rst;
  go("IDLE to WAIT (100)", 3'b100, 1'b0, 1'b0);
  go("WAIT to RAISED (010)", 3'b010, 1'b1, 1'b0);
  go("RAISED stays (000)", 3'b000, 1'b1, 1'b0);
  go("RAISED stays again, so it is not PASSING (000)", 3'b000, 1'b1, 1'b0);
  go("RAISED to PASSING (001)", 3'b001, 1'b1, 1'b0);
  go("PASSING stays (001)", 3'b001, 1'b1, 1'b0);
  go("PASSING to IDLE (000)", 3'b000, 1'b0, 1'b0);
  go("that was IDLE (010)", 3'b010, 1'b0, 1'b0);
  rst;
  go("IDLE to WAIT (100)", 3'b100, 1'b0, 1'b0);
  go("WAIT stays (100)", 3'b100, 1'b0, 1'b0);
  go("that was WAIT (010)", 3'b010, 1'b1, 1'b0);
  rst;
  go("IDLE to WAIT (100)", 3'b100, 1'b0, 1'b0);
  go("WAIT to IDLE (000)", 3'b000, 1'b0, 1'b0);
  go("that was IDLE (010)", 3'b010, 1'b0, 1'b0);
  rst;
  go("IDLE with a car and under: ALARM wins (101)", 3'b101, 1'b0, 1'b1);
  rst;
  go("IDLE to WAIT (100)", 3'b100, 1'b0, 1'b0);
  go("WAIT to ALARM (001)", 3'b001, 1'b0, 1'b1);
  rst;
  go("IDLE to WAIT (100)", 3'b100, 1'b0, 1'b0);
  go("WAIT with paid and under: ALARM wins (011)", 3'b011, 1'b0, 1'b1);
  $finish;
end
~~~
~~~solution
module gate_ctl(input logic clk, reset, car, paid, under,
                output logic lift, alarm, receipt);
  typedef enum logic [2:0] {IDLE, WAIT, RAISED, PASSING, ALARM} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= IDLE;
    else       state <= nextstate;

  always_comb begin
    nextstate = state;
    case (state)
      IDLE:    if (under)        nextstate = ALARM;
               else if (car)     nextstate = WAIT;
      WAIT:    if (under)        nextstate = ALARM;
               else if (paid)    nextstate = RAISED;
               else if (~car)    nextstate = IDLE;
      RAISED:  if (under)        nextstate = PASSING;
      PASSING: if (~under)       nextstate = IDLE;
      ALARM:   if (~under)       nextstate = IDLE;
      default:                   nextstate = IDLE;
    endcase
  end

  assign lift    = (state == RAISED) | (state == PASSING);
  assign alarm   = (state == ALARM);
  assign receipt = 1'b0;
endmodule
~~~
```

## Step 3: A Mealy output, and what the test really tests

The payment machine wants a receipt lamp, `receipt`, lit for exactly the cycle in which the controller accepts the payment. As a **Moore** output, `receipt` would depend only on the state, so it could only light after the machine has already moved. As a **Mealy** output, it depends on the state and the inputs, so it can light on the arrow itself: in `WAIT`, when `paid = 1` and `under = 0`. A Mealy output changes in the middle of a cycle, as soon as an input changes.

```quiz
Suppose `receipt` had to be a Moore output instead, lit for one cycle when the payment is accepted. What would the machine need?

- [ ] Nothing new: `assign receipt = (state == RAISED);` lights it on the accepting cycle. :: `RAISED` can last many cycles, until a car drives under the arm, so the lamp would stay on that long and start a cycle late.
- [x] A new one-cycle state, say `PAID`, between `WAIT` and `RAISED`: 6 states, and the arm rises a cycle later.
- [ ] Nothing new: a Moore output may also read `paid`, because `paid` is an input and not a state. :: Reading an input in the output logic is what makes an output Mealy. A Moore output depends on the state alone.
- [ ] It cannot be done: a Moore machine can only change its outputs in a state that lasts many cycles. :: A state may last just one cycle. Moving on from it is a normal arrow.

> A Moore machine can make a one-cycle pulse, but only with a state that holds for one cycle, so the extra state costs one more state and one cycle of delay. The Mealy version puts the pulse on the arrow, with no extra state. That is the usual trade: Mealy may need fewer states and answers sooner, but its output can change in the middle of a cycle if the input does ([Moore and Mealy machines](#/m3-fsm-4)).
```

Add it to the machine. The output is 1 when the machine is in `WAIT`, `paid` is 1 and `under` is 0, the arrow into `RAISED`. The check looks at `receipt` partway through a cycle, a moment after it changes an input, and again after the edge.

```code
title: The receipt lamp
lang: sv
hint: Press Check. The starter never lights the lamp. The failing line says which input combination should.
hint: Three conditions at once: the state is `WAIT`, `paid` is 1, and `under` is 0 (the ALARM arrow wins over `paid`).
hint: `assign receipt = (state == WAIT) & paid & ~under;`
Finish `gate_ctl` by writing the Mealy output `receipt`: 1 only on the arrow `WAIT`, `paid = 1`, `under = 0`, and only while the input is there. The rest of the machine is given.

~~~starter
module gate_ctl(input logic clk, reset, car, paid, under,
                output logic lift, alarm, receipt);
  typedef enum logic [2:0] {IDLE, WAIT, RAISED, PASSING, ALARM} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= IDLE;
    else       state <= nextstate;

  always_comb begin
    nextstate = state;
    case (state)
      IDLE:    if (under)        nextstate = ALARM;
               else if (car)     nextstate = WAIT;
      WAIT:    if (under)        nextstate = ALARM;
               else if (paid)    nextstate = RAISED;
               else if (~car)    nextstate = IDLE;
      RAISED:  if (under)        nextstate = PASSING;
      PASSING: if (~under)       nextstate = IDLE;
      ALARM:   if (~under)       nextstate = IDLE;
      default:                   nextstate = IDLE;
    endcase
  end

  assign lift    = (state == RAISED) | (state == PASSING);
  assign alarm   = (state == ALARM);
  assign receipt = 1'b0;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, car, paid, under, lift, alarm, receipt;
gate_ctl dut(.clk(clk), .reset(reset), .car(car), .paid(paid), .under(under),
             .lift(lift), .alarm(alarm), .receipt(receipt));
initial begin
  reset = 1; {car, paid, under} = 3'b000;
  @(posedge clk); #1 reset = 0;
  paid = 1; #1 `CHECK("IDLE with paid = 1: no receipt", receipt, 1'b0)
  paid = 0; car = 1; #1 `CHECK("IDLE with a car: no receipt", receipt, 1'b0)
  @(posedge clk); #1
  `CHECK("in WAIT, nothing paid: no receipt", receipt, 1'b0)
  paid = 1; under = 1; #1 `CHECK("WAIT, paid but under: ALARM wins, no receipt", receipt, 1'b0)
  under = 0; #1 `CHECK("WAIT, paid, nothing under: receipt at once", receipt, 1'b1)
  @(posedge clk); #1
  `CHECK("one edge later, in RAISED with paid still 1: receipt off", receipt, 1'b0)
  `CHECK("one edge later: the arm is up", lift, 1'b1)
  $finish;
end
~~~
~~~solution
module gate_ctl(input logic clk, reset, car, paid, under,
                output logic lift, alarm, receipt);
  typedef enum logic [2:0] {IDLE, WAIT, RAISED, PASSING, ALARM} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= IDLE;
    else       state <= nextstate;

  always_comb begin
    nextstate = state;
    case (state)
      IDLE:    if (under)        nextstate = ALARM;
               else if (car)     nextstate = WAIT;
      WAIT:    if (under)        nextstate = ALARM;
               else if (paid)    nextstate = RAISED;
               else if (~car)    nextstate = IDLE;
      RAISED:  if (under)        nextstate = PASSING;
      PASSING: if (~under)       nextstate = IDLE;
      ALARM:   if (~under)       nextstate = IDLE;
      default:                   nextstate = IDLE;
    endcase
  end

  assign lift    = (state == RAISED) | (state == PASSING);
  assign alarm   = (state == ALARM);
  assign receipt = (state == WAIT) & paid & ~under;
endmodule
~~~
```

Now judge a test plan. A student wants to test the 13 arrows with the paths below. Each line is one run from reset, one `car paid under` triple per cycle, and the test watches `lift` and `alarm` after each edge.

```text
run 1:  000 010
run 2:  100 010 000 001 001 000
run 3:  100 100 000 010
run 4:  001 001 000
run 5:  100 001
```

Every one of the 13 arrows is taken at least once. Even so, taking an arrow is not the same as seeing that it landed in the right place.

```quiz
Each of these bugs changes one arrow of the controller. Which one do the five runs above still miss, so that the machine passes all five? (Runs end where the list ends.)

- [ ] In `WAIT` with `paid = 1` and `under = 0`, the machine goes to `IDLE` instead of `RAISED`. :: Run 2 would notice: the arm should be up (`lift = 1`) after the `010` cycle, and it stays down.
- [ ] In `PASSING` with `under = 0`, the machine stays in `PASSING`. :: Run 2's last cycle (`000`) should drop the arm. It would still be up.
- [x] In `ALARM` with `under = 0`, the machine goes to `WAIT` instead of `IDLE`.
- [ ] In `IDLE` with `car = 1`, the machine goes to `ALARM` instead of `WAIT`. :: Every run that starts with `100` would show `alarm = 1`, and expects 0.

> After `ALARM` the next state is `IDLE` or (wrongly) `WAIT`. Both show `lift = 0` and `alarm = 0`, and run 4 ends right there. Another cycle with `paid = 1` (`010`) would tell them apart: `IDLE` ignores it, `WAIT` raises the arm. This is why every path in Step 2's check ends with one extra input. To test an arrow, you need to see the state it leads to, and states with identical outputs need an input that separates them.
```

## Step 4: The clock around the controller

The controller's registers sit in a circuit with other registers. Two things can go wrong with the clock: the logic between two registers is too slow or too fast, or the clock reaches two registers at slightly different times.

Define **skew** `d` as the arrival time of the second register's clock (R2) minus the first's (R1). A positive `d` means R2's clock is late. Then the rules from [How fast can the clock go?](#/m3-time-2) and [Hold time and clock skew](#/m3-time-3) become:

- Setup: `Tc >= tpcq + tpd + tsetup - d`. A late R2 (positive `d`) gives the data more time.
- Hold: `tccq + tcd > thold + d`. A late R2 samples later, so new data from R1 must not reach it too soon: the short path must be slower.

So the setup rule puts a lower bound on `d` and the hold rule puts an upper bound on it. Together they give a **window** of working skews. For the circuit between two of the controller's registers, with `tpcq` = 45, `tpd` = 210, `tsetup` = 35, `tccq` = 30, `tcd` = 25 and `thold` = 40 ps, and a clock period `Tc` of 300 ps: setup needs `d >= 45 + 210 + 35 - 300 = -10`, and hold needs `d < 30 + 25 - 40 = 15`, so any whole `d` from -10 to 14 ps works.

[Hold time and clock skew](#/m3-time-3) planned for the worst case, so there skew made both rules harder. With a sign on `d`, one direction helps setup and the other helps hold. Write a test for this circuit that takes the period and a signed skew.

```code
title: Does this skew work?
lang: c
hint: Press Check. The starter adds `d` on the setup side, as if a late R2 hurt setup. A late R2 gives the data more time, so `d` is subtracted.
hint: Two tests joined with `&&`: setup is `tc_ps >= 45 + 210 + 35 - d_ps`, hold is `30 + 25 > 40 + d_ps`.
hint: `return tc_ps >= 45 + 210 + 35 - d_ps && 30 + 25 > 40 + d_ps;`
Write `int skew_ok(int tc_ps, int d_ps)` for the circuit above (`tpcq` = 45, `tpd` = 210, `tsetup` = 35, `tccq` = 30, `tcd` = 25, `thold` = 40, all in ps). Return 1 if a clock period of `tc_ps` and a skew of `d_ps` (R2 late is positive) meet both setup and hold, and 0 otherwise.

~~~starter
int skew_ok(int tc_ps, int d_ps) {
  return tc_ps >= 45 + 210 + 35 + d_ps && 30 + 25 > 40 + d_ps;
}
~~~
~~~check
CHECK("Tc 300, d 0", 1, skew_ok(300, 0));
CHECK("Tc 300, d -10: setup exactly met", 1, skew_ok(300, -10));
CHECK("Tc 300, d -11: R2 too early, setup fails", 0, skew_ok(300, -11));
CHECK("Tc 300, d 14: hold met by 1 ps", 1, skew_ok(300, 14));
CHECK("Tc 300, d 15: hold needs 55 > 55, fails", 0, skew_ok(300, 15));
CHECK("Tc 290, d 12: a late R2 helps setup", 1, skew_ok(290, 12));
CHECK("Tc 400, d -20: an early R2 helps hold", 1, skew_ok(400, -20));
CHECK("Tc 250, d 40: setup met, hold fails", 0, skew_ok(250, 40));
CHECK("Tc 250, d 14: hold met, setup fails", 0, skew_ok(250, 14));
~~~
~~~solution
int skew_ok(int tc_ps, int d_ps) {
  return tc_ps >= 45 + 210 + 35 - d_ps && 30 + 25 > 40 + d_ps;
}
~~~
```

```quiz
Same circuit, but the clock is faster: `Tc` = 250 ps. Setup now needs `d >= 40`, while hold still needs `d <= 14`, so no skew works. A teammate wants R2's clock 40 ps later (`d = 40`) to fix setup. What do you say?

- [ ] Good idea: setup is met, and hold is unchanged, because skew only affects the setup rule. :: Skew moves R2's whole capture window, so it changes both constraints. Hold needs 55 > 40 + 40, which is false.
- [ ] Better to make R2's clock 40 ps earlier (`d = -40`), which fixes setup by giving the data a head start. :: An early R2 gives the data less time. That makes setup worse (it would need `d >= 40`, not `d <= -40`).
- [ ] Add 40 ps of buffers on the short path, which fixes setup because the data takes longer to settle. :: Buffers on the short path help hold. Setup depends on the long path, which the buffers do not touch.
- [x] It breaks hold by 25 ps. Use `Tc` of 290 ps or more, or cut 40 ps from the long path.

> At `d = 0` setup fails by 40 ps (250 − 290). Delaying R2's clock by 40 ps moves setup to a pass but takes the hold rule to `55 > 80`, which fails by 25. When the window is empty, no skew value rescues the circuit, so the only fixes are in the period or in the long path. Buffers go on the *short* path, and only for hold.
```

Last, the controller's `under` sensor lives outside the board: it changes at any moment, not in step with the clock. It must reach the controller through a two-flip-flop synchronizer ([Metastability and synchronizers](#/m3-time-4)). A teammate wrote `gate_top` below, which wraps the finished `gate_ctl`. They used one flip-flop and ORed the raw sensor back in, "so the alarm reacts at once". Before you press Check, ask yourself: through that OR, where does `under_raw` go without passing a flip-flop first?

```code
title: The teammate's faster synchronizer
lang: sv
hint: Press Check. The failing line says `alarm` rose one edge after the sensor changed. A real synchronizer takes three: two flip-flops, then the state register.
hint: Through the OR, `under_raw` goes straight into the next-state logic and so into the state flip-flops. A change near an edge can leave them metastable, which is what the synchronizer was there to stop. Nothing may read `under_raw` except the first flip-flop.
hint: Replace the teammate's two lines (the one-flip-flop `always_ff` and the OR) with `always_ff @(posedge clk) begin n1 <= under_raw; under <= n1; end`.
Fix `gate_top` so that `gate_ctl` sees `under_raw` only through two flip-flops in a row, with nothing between them. Leave `gate_ctl` alone. Only `under_raw` needs the synchronizer, because `car` and `paid` come from the same board.

~~~starter
module gate_ctl(input logic clk, reset, car, paid, under,
                output logic lift, alarm, receipt);
  typedef enum logic [2:0] {IDLE, WAIT, RAISED, PASSING, ALARM} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= IDLE;
    else       state <= nextstate;

  always_comb begin
    nextstate = state;
    case (state)
      IDLE:    if (under)        nextstate = ALARM;
               else if (car)     nextstate = WAIT;
      WAIT:    if (under)        nextstate = ALARM;
               else if (paid)    nextstate = RAISED;
               else if (~car)    nextstate = IDLE;
      RAISED:  if (under)        nextstate = PASSING;
      PASSING: if (~under)       nextstate = IDLE;
      ALARM:   if (~under)       nextstate = IDLE;
      default:                   nextstate = IDLE;
    endcase
  end

  assign lift    = (state == RAISED) | (state == PASSING);
  assign alarm   = (state == ALARM);
  assign receipt = (state == WAIT) & paid & ~under;
endmodule

module gate_top(input logic clk, reset, car, paid, under_raw,
                output logic lift, alarm, receipt);
  logic n1, under;
  always_ff @(posedge clk) n1 <= under_raw;
  assign under = n1 | under_raw;   // "so the alarm reacts at once"
  gate_ctl ctl(.clk(clk), .reset(reset), .car(car), .paid(paid), .under(under),
               .lift(lift), .alarm(alarm), .receipt(receipt));
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, car, paid, under_raw, lift, alarm, receipt;
gate_top dut(.clk(clk), .reset(reset), .car(car), .paid(paid), .under_raw(under_raw),
             .lift(lift), .alarm(alarm), .receipt(receipt));
initial begin
  reset = 1; car = 0; paid = 0; under_raw = 0;
  repeat (4) @(posedge clk);
  #1 reset = 0;
  @(posedge clk); #1
  `CHECK("quiet: alarm", alarm, 1'b0)
  under_raw = 1;
  @(posedge clk); #1 `CHECK("1 edge after the sensor rose: alarm", alarm, 1'b0)
  @(posedge clk); #1 `CHECK("2 edges after the sensor rose: alarm", alarm, 1'b0)
  @(posedge clk); #1 `CHECK("3 edges after the sensor rose: alarm", alarm, 1'b1)
  under_raw = 0;
  @(posedge clk); #1 `CHECK("1 edge after the sensor fell: alarm", alarm, 1'b1)
  @(posedge clk); #1 `CHECK("2 edges after the sensor fell: alarm", alarm, 1'b1)
  @(posedge clk); #1 `CHECK("3 edges after the sensor fell: alarm", alarm, 1'b0)
  $finish;
end
~~~
~~~solution
module gate_ctl(input logic clk, reset, car, paid, under,
                output logic lift, alarm, receipt);
  typedef enum logic [2:0] {IDLE, WAIT, RAISED, PASSING, ALARM} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= IDLE;
    else       state <= nextstate;

  always_comb begin
    nextstate = state;
    case (state)
      IDLE:    if (under)        nextstate = ALARM;
               else if (car)     nextstate = WAIT;
      WAIT:    if (under)        nextstate = ALARM;
               else if (paid)    nextstate = RAISED;
               else if (~car)    nextstate = IDLE;
      RAISED:  if (under)        nextstate = PASSING;
      PASSING: if (~under)       nextstate = IDLE;
      ALARM:   if (~under)       nextstate = IDLE;
      default:                   nextstate = IDLE;
    endcase
  end

  assign lift    = (state == RAISED) | (state == PASSING);
  assign alarm   = (state == ALARM);
  assign receipt = (state == WAIT) & paid & ~under;
endmodule

module gate_top(input logic clk, reset, car, paid, under_raw,
                output logic lift, alarm, receipt);
  logic n1, under;
  always_ff @(posedge clk) begin
    n1    <= under_raw;
    under <= n1;
  end
  gate_ctl ctl(.clk(clk), .reset(reset), .car(car), .paid(paid), .under(under),
               .lift(lift), .alarm(alarm), .receipt(receipt));
endmodule
~~~
```

## Recap

- Check that a state's arrows cover each of the 8 input combinations exactly once. A state's conditions must add up to 8 combinations with no overlap.
- Build the FSM in the order words, diagram, table, code, test. 5 states need 3 flip-flops in binary and 5 in one-hot, and the codes left over go to `default`.
- A Mealy output sits on an arrow and can answer a cycle sooner. The Moore version needs an extra state and a cycle of delay.
- Taking every arrow is not enough. After each arrow, apply an input that makes the next state show itself, or a wrong destination with the same outputs slips through.
- With skew `d` (R2 late is positive), setup gives a lower bound on `d` and hold an upper bound. If the window is empty, change the period or the logic, not the skew.
- An asynchronous input may reach only the first flip-flop of its synchronizer. Any path around it, even one meant to save a cycle, brings the metastability back.
