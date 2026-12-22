# A loop that remembers: the SR latch

```video
KM0DdEaY5sY | SR latch · Ben Eater · 13 min
```

By the end of this lesson you can trace an SR latch through set, hold, reset and the invalid input, and use one to turn a bouncing button into a single clean edge.

## Step 1: Why a circuit needs memory

Every circuit so far was **combinational**: its output depends only on the inputs right now ([From a sentence to an equation](#/m2-bool-1)). A vending machine cannot work that way. It must remember that you already put in a quarter. What a circuit remembers about the past is its **state**. A circuit whose output depends on the inputs now *and* on its state is **sequential**.

You already met the seed of memory. Two NOT gates in a loop hold one of two values ([The ring oscillator](#/m1-time-2)). A circuit with two stable states is called **bistable**.

```figure
circuit
Two NOT gates in a loop, here holding a = 0 and b = 1
b = NOT a
a = NOT b
```

| a | b = NOT a | a = NOT b | agrees? |
| --- | --- | --- | --- |
| 0 V (0) | 3.3 V (1) | 0 V (0) | yes, stable |
| 3.3 V (1) | 0 V (0) | 3.3 V (1) | yes, stable |

Both rows agree with themselves, so the loop stays in whichever row it is in. That is one bit of memory. But there is a problem: the loop has no input, so nothing can change which row it is in.

A fresh loop in the simulator holds neither value. Its gates have never computed anything, so the wires show `z` (no value, as in [The transistor is a switch](#/m1-cmos-1)). The check below pokes wire `a` with `force`, which holds a wire at a value like a probe touching it. Then `release` lets go. You never write these two words yourself; they are only in the check. If the loop remembers, the value stays after the probe is gone.

```code
title: Two NOTs that hold a bit
lang: sv
hint: There are two wires, `a` and `b`. Each is the NOT of the other.
hint: The starter only has the `b` line. Add the line that drives `a`.
hint: `assign a = ~b;`
Write the module `loop2`: `b` is NOT `a`, and `a` is NOT `b`. The check kicks `a` to 1, lets go, and expects both wires to keep their values. Then it does the same with 0.

~~~starter
module loop2(output logic a, b);
  assign b = ~a;
endmodule
~~~
~~~check
logic a, b;
loop2 dut(.a(a), .b(b));
initial begin
  force a = 1; #1 release a; #1
  `CHECK("kick a=1, let go: a", a, 1'b1)
  `CHECK("kick a=1, let go: b", b, 1'b0)
  force a = 0; #1 release a; #1
  `CHECK("kick a=0, let go: a", a, 1'b0)
  `CHECK("kick a=0, let go: b", b, 1'b1)
  $finish;
end
~~~
~~~solution
module loop2(output logic a, b);
  assign b = ~a;
  assign a = ~b;
endmodule
~~~
```

```quiz
Which of these needs state (memory) to do its job?

- [ ] A 3-input AND gate that lights an LED when all three switches are on. :: Its output depends only on the three switches right now.
- [x] Elevator floor buttons, which stay lit after you take your finger off them.
- [ ] A multiplexer that picks one of two inputs using a select wire, all in one go. :: The output follows the inputs and the select at every moment. Nothing from the past matters.
- [ ] A switch wired through a NOT gate to an LED, all in one go. :: Flip the switch and the LED follows. It has no past.

> The floor button is released, yet the light stays on. Something remembers that it was pressed. The other three are combinational: change the inputs and the output follows, whatever happened before.
```

## Step 2: Replace the NOTs with NOR gates

A NOR gate (see [NAND, NOR, XOR and XNOR](#/m1-gate-3)) outputs 1 only when both inputs are 0. If one input is 0, a NOR acts like a NOT on its other input. So take the two-NOT loop, swap each NOT for a NOR, and use the spare input of each as a way in:

```text
top gate:     inputs R and Qb  ->  output Q
bottom gate:  inputs S and Q   ->  output Qb
```

Each output feeds the other gate. This is the **SR latch** (S for set, R for reset). The two outputs are Q (the stored bit) and Qb (its opposite, "Q bar").

Start with Q=0, Qb=1 stored:

| S | R | what happens | Q | Qb |
| --- | --- | --- | --- | --- |
| 0 | 0 | top: NOR(0,1)=0. bottom: NOR(0,0)=1. Nothing moves: **hold**. | 0 | 1 |
| 1 | 0 | bottom: NOR(1,0)=0, so Qb falls. Then top: NOR(0,0)=1, so Q rises: **set**. | 1 | 0 |
| 1 → 0 | 0 | bottom: NOR(0,1)=0, top: NOR(0,0)=1. Still holds: **memory**. | 1 | 0 |
| 0 | 1 | top: NOR(1,0)=0, so Q falls. Then bottom: NOR(0,0)=1: **reset**. | 0 | 1 |

S=1 forces Q=1. R=1 forces Q=0. With both 0, the latch keeps what it had. A real latch powers up in one state or the other and you cannot tell which. In the simulator it starts as `x` until the first set or reset.

```code
title: The NOR SR latch
lang: sv
hint: Q comes from a NOR of `r` and `qb`.
hint: Qb comes from a NOR of `s` and `q`. The starter just inverts `q`, so `s` does nothing.
hint: `assign q = ~(r | qb);` and `assign qb = ~(s | q);`
Write the module `srlatch` from two NOR gates, with the wiring in the table above.

~~~starter
module srlatch(input logic s, r, output logic q, qb);
  assign q  = ~(r | qb);
  assign qb = ~q;
endmodule
~~~
~~~check
logic s, r, q, qb;
srlatch dut(.s(s), .r(r), .q(q), .qb(qb));
initial begin
  s = 0; r = 0; #1
  s = 1; #1 `CHECK("set: s=1 r=0, q", q, 1'b1)
  `CHECK("set: s=1 r=0, qb", qb, 1'b0)
  s = 0; #1 `CHECK("hold after set: s=0 r=0", q, 1'b1)
  r = 1; #1 `CHECK("reset: s=0 r=1, q", q, 1'b0)
  `CHECK("reset: s=0 r=1, qb", qb, 1'b1)
  r = 0; #1 `CHECK("hold after reset: s=0 r=0", q, 1'b0)
  s = 1; #1 s = 0; #1 `CHECK("set, let go, still 1", q, 1'b1)
  $finish;
end
~~~
~~~solution
module srlatch(input logic s, r, output logic q, qb);
  assign q  = ~(r | qb);
  assign qb = ~(s | q);
endmodule
~~~
```

```quiz
The latch holds Q=1, Qb=0. Now R goes to 1 (S stays 0). What happens, in order?

- [ ] Qb rises first, and then Q falls a moment later, because Qb reacts to R first. :: Qb's gate has inputs S=0 and Q=1, so its output stays 0. Only the gate that sees R can react first.
- [x] R=1 makes Q fall to 0. Then the bottom gate sees S=0 and Q=0, so Qb rises.
- [ ] Nothing happens, because R only matters while S is also 1 at the same time. :: R and S are separate ways in. R=1 forces the top NOR to output 0.
- [ ] Q and Qb flip at exactly the same moment, since the gates work in parallel. :: Each change waits for the other gate. The top gate must fall before the bottom gate has a reason to rise.

> R=1 makes the top NOR output 0, so Q=0. That 0 reaches the bottom gate, whose inputs are now S=0 and Q=0, so it outputs 1. The change travels around the loop once and stops.
```

## Step 3: Why S=R=1 is not allowed

What if S=1 and R=1 together? Both NORs see a 1 on an input, so both outputs go to 0. Now Qb is not the opposite of Q, which breaks the idea of the latch. Worse, releasing both at the same moment is a trap. Each gate then sees two 0s and wants to output 1. When they do, each sees a 1 and wants 0. Like the ring oscillator ([The ring oscillator](#/m1-time-2)), the loop never settles: both gates flip together, once per gate delay. In real hardware, tiny differences between the two gates decide which side wins, so you cannot predict the result.

Here is the simulation with a delay of 2 on each gate. Both inputs drop to 0 at t = 30, and the testbench prints Q at t = 31, 33, 35 and 37:

```systemverilog
assign #2 q  = ~(r | qb);
assign #2 qb = ~(s | q);
```

```quiz
The delayed latch has S=R=1, so Q=0 and Qb=0. At t = 30 both S and R drop to 0 together. Q is printed at t = 31, 33, 35 and 37. Type the four values with nothing between them.

= 0101
hint: At t=31 the gates have not yet reacted, so Q still shows the old value.
hint: Both gates see (0, 0) at t=30 and flip to 1 at t=32. Then both see a 1 and flip back at t=34.
hint: The values alternate. The first one is 0.

> At t=31 nothing has changed yet: 0. The gates output 1 at t=32, so t=33 reads 1. Each now sees a 1 and flips back to 0 at t=34, so t=35 reads 0. Then 1 again at t=37. Qb does exactly the same, so Q and Qb are equal every time. Never apply S=R=1.
```

Now build that delayed latch and watch it fail to decide for yourself.

```code
title: Watch the latch fail to decide
lang: sv
hint: It is the same NOR latch as in Step 2, with a delay on each gate.
hint: A delay goes right after `assign`, as in `assign #3 y = ~a;`. The starter uses 1. The step uses 2.
hint: `assign #2 q = ~(r | qb);` and `assign #2 qb = ~(s | q);`
Write `srlatch_d`: the NOR latch with a delay of 2 on each gate. The check holds S=R=1, drops both to 0 together at t = 30, and records the times Q changes. It expects Q to flip at t = 32, 34, 36 and 38, with Qb equal to Q each time. (Without any delay the simulation would flip forever at t = 30 and never finish.)

~~~starter
module srlatch_d(input logic s, r, output logic q, qb);
  assign #1 q  = ~(r | qb);
  assign #1 qb = ~(s | q);
endmodule
~~~
~~~check
logic s, r, q, qb;
srlatch_d dut(.s(s), .r(r), .q(q), .qb(qb));
integer n = 0;
integer t[0:3];
always @(q) if ($time > 30 && n < 4) begin t[n] = $time; n = n + 1; end
initial begin
  s = 1; r = 1; #29
  `CHECK("t=29, S=R=1: q", q, 1'b0)
  `CHECK("t=29, S=R=1: qb", qb, 1'b0)
  #1 s = 0; r = 0;
  #3 `CHECK("t=33: q", q, 1'b1)
  `CHECK("t=33: qb equals q", qb, 1'b1)
  #2 `CHECK("t=35: q", q, 1'b0)
  `CHECK("t=35: qb equals q", qb, 1'b0)
  #5
  `CHECK("number of q changes after t=30 (up to 4)", n, 4)
  `CHECK("1st change of q, time", t[0], 32)
  `CHECK("2nd change of q, time", t[1], 34)
  `CHECK("4th change of q, time", t[3], 38)
  $finish;
end
~~~
~~~solution
module srlatch_d(input logic s, r, output logic q, qb);
  assign #2 q  = ~(r | qb);
  assign #2 qb = ~(s | q);
endmodule
~~~
```

## Step 4: The NAND version and active-low inputs

Lab 3 builds the latch from NAND gates. A NAND outputs 0 only when both inputs are 1, so a 0 on an input forces the output to 1. The inputs now do their job when they are **0**: they are **active-low**, so we name them `sn` and `rn` (the `n` means active-low). Idle, both sit at 1.

```text
Q  = NAND(sn, Qb)
Qb = NAND(rn, Q)
```

| sn | rn | result |
| --- | --- | --- |
| 1 | 1 | hold |
| 0 | 1 | set: Q=1 |
| 1 | 0 | reset: Q=0 |
| 0 | 0 | invalid: both outputs 1 |

On the lab boards, each button input is pulled up to 3.3 V through a 1 kΩ resistor, and a button pulls it to ground. This is the opposite of the pull-down switch ([A bit on a wire](#/m1-gate-1)). Pressing a button gives a 0, the active-low action.

```code
title: The NAND SR latch
lang: sv
hint: A NAND is `~(a & b)`.
hint: Q uses `sn` and `qb`. Qb uses `rn` and `q`.
hint: `assign q = ~(sn & qb);` and `assign qb = ~(rn & q);`
Write `srlatch_n` from two NANDs. The inputs `sn` and `rn` are active-low. The starter is the NOR latch, which does not fit.

~~~starter
module srlatch_n(input logic sn, rn, output logic q, qb);
  assign q  = ~(rn | qb);
  assign qb = ~(sn | q);
endmodule
~~~
~~~check
logic sn, rn, q, qb;
srlatch_n dut(.sn(sn), .rn(rn), .q(q), .qb(qb));
initial begin
  sn = 1; rn = 1; #1
  sn = 0; #1 `CHECK("sn=0 rn=1 (set), q", q, 1'b1)
  `CHECK("sn=0 rn=1 (set), qb", qb, 1'b0)
  sn = 1; #1 `CHECK("sn=1 rn=1 (hold), q", q, 1'b1)
  rn = 0; #1 `CHECK("sn=1 rn=0 (reset), q", q, 1'b0)
  `CHECK("sn=1 rn=0 (reset), qb", qb, 1'b1)
  rn = 1; #1 `CHECK("sn=1 rn=1 (hold), q", q, 1'b0)
  $finish;
end
~~~
~~~solution
module srlatch_n(input logic sn, rn, output logic q, qb);
  assign q  = ~(sn & qb);
  assign qb = ~(rn & q);
endmodule
~~~
```

```quiz
From Lab 3: the NAND latch has an S button on one gate and an R button on the other, and an LED on Q. "Which button is the S input? After pushing it, does the LED turn on? Does the LED then turn off after pushing the R button?"

- [ ] S is the button on the gate whose output is Qb. Pushing it lights the LED and it stays lit. :: The button on the Qb gate is R. Pulling its input to 0 forces Qb to 1, which makes Q 0.
- [x] S is on the LED's gate. Pushing it turns the LED on for good. Pushing R turns it off.
- [ ] S is on the LED's gate, but the LED goes off again as soon as S is let go of. :: Let go, and both inputs are 1 again. That is hold, so Q keeps its 1.
- [ ] Pushing S lights the LED only while it is held down. Pushing R toggles the LED. :: The latch never toggles. S sets, R resets, and no button pushed holds.

> The set button is on the gate whose output is Q. Pushing it pulls that input to 0, so Q=1 and the LED lights. Letting go is hold, so the LED stays lit. Pushing R sets Qb=1 and so Q=0, and the LED goes off.
```

## Step 5: Put it together: a clean clock from a bouncing button

A button bounces: one press gives several rising edges, and a flip-flop clocked by it updates on every one ([Clock signals, and why a button is a bad clock](#/m1-time-3) promised this fix). The latch gives it. Its output moves only one way per push: S can only set Q to 1, so bouncing `sn` 0,1,0,1,0 still gives **one** rising edge on Q. To bring the clock back to 0, press R first.

Connect the button S to `sn` and R to `rn`, and use Q as the clock. The module `srlatch_n` is already in the editor. An instance looks like `srlatch_n u(.sn(sn), .rn(rn), .q(clk), .qb(unused));` ([Building a module from modules](#/m2-hier-1)).

```code
title: A clock from a bouncy button
lang: sv
hint: Declare a spare wire for `qb`, since nothing needs it.
hint: Instance `srlatch_n`, with `.q(clk)` so Q is the output clock.
hint: `logic unused;` then `srlatch_n u(.sn(sn), .rn(rn), .q(clk), .qb(unused));`
Write `clean_press`: a latch whose Q is the output `clk`. The starter connects the raw button to the clock, which bounces.

~~~starter
module srlatch_n(input logic sn, rn, output logic q, qb);
  assign q  = ~(sn & qb);
  assign qb = ~(rn & q);
endmodule

module clean_press(input logic sn, rn, output logic clk);
  assign clk = sn;
endmodule
~~~
~~~check
logic sn, rn, clk;
clean_press dut(.sn(sn), .rn(rn), .clk(clk));
integer rises = 0;
always @(posedge clk) rises = rises + 1;
initial begin
  sn = 1; rn = 1; #1
  rn = 0; #2 rn = 1; #2
  `CHECK("R pressed first: clock is 0", clk, 1'b0)
  rises = 0;
  sn = 0; #2 sn = 1; #2 sn = 0; #2 sn = 1; #2 sn = 0; #10
  `CHECK("S pressed with bounce: clock is 1", clk, 1'b1)
  `CHECK("S pressed with bounce: one rising edge", rises, 1)
  sn = 1; #2 sn = 0; #2 sn = 1; #10
  `CHECK("S released with bounce: clock still 1", clk, 1'b1)
  `CHECK("S released with bounce: still one rising edge", rises, 1)
  rn = 0; #2 rn = 1; #2
  `CHECK("R pressed again: clock is 0", clk, 1'b0)
  $finish;
end
~~~
~~~solution
module srlatch_n(input logic sn, rn, output logic q, qb);
  assign q  = ~(sn & qb);
  assign qb = ~(rn & q);
endmodule

module clean_press(input logic sn, rn, output logic clk);
  logic unused;
  srlatch_n u(.sn(sn), .rn(rn), .q(clk), .qb(unused));
endmodule
~~~
```

```quiz
Q is already 1. You forget to press R and press S, bouncing 0,1,0,1,0. How many rising edges does Q make?

- [ ] One, because the press itself is one clean edge on Q. :: Q is already 1. A press cannot raise it further.
- [ ] Three, one for each time `sn` goes back to 1. :: Those are rising edges on `sn`. Q only moves when the latch changes, and it is already set.
- [x] None. S can only set Q to 1, and it is already 1.
- [ ] One, but delayed until the button is released. :: Nothing about a release changes Q. Only R can bring it back to 0.

> The latch's output moves only one way per button. Q is already 1, so setting it again changes nothing. That is why Lab 3 says to press R first: it brings the clock back to 0, so the next S press can raise it.
```

## Recap

- State is what a circuit remembers. A circuit with state is sequential.
- Two cross-coupled NORs make an SR latch: S=1 sets Q to 1, R=1 resets Q to 0, both 0 holds.
- S=R=1 is invalid: both outputs go to 0, and releasing both together can flip forever.
- The NAND latch has active-low inputs `sn` and `rn`: idle at 1, pulse to 0.
- A latch's output moves one way per button, so a bouncing S still gives one clean rising edge on Q.
