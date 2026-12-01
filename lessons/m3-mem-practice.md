# Course practice: latches and flip-flops

Questions from the course's own material, plus a few new ones, on everything in this unit: the SR latch, the D latch and the master-slave flip-flop. Typed answers take characters with no spaces.

## From the textbook

From DDCA Exercise 3.1: "Given the input waveforms shown in Figure 3.61, sketch the output, Q, of an SR latch." The textbook has a solution. Here is the figure redrawn on a grid, one character per time unit. The edges are moved a little so they land on whole units, but the order of every rise and fall is the book's. Treat it as a NOR latch, with Q unknown before the first set:

```text
unit  0         1         2         3
      012345678901234567890123456789012345
S     __‾‾‾‾‾___________‾‾_____‾‾‾‾‾‾_____
R     _________‾‾‾__‾‾___‾‾‾‾‾‾‾‾_________
```

Read the waveform in the middle of each unit. S is high in units 2-6, 18-19 and 25-30. R is high in units 9-11, 14-15 and 19-26. The latch is a NOR latch ([A loop that remembers](#/m3-mem-1)), so S=R=1 gives Q=0.

```quiz
Type Q (0 or 1) in units 2, 9, 13, 18, 19, 26, 27 and 31, eight characters in a row.

= 10010011
hint: Unit 2: S=1, R=0, so Q is set. Unit 9: R=1, so Q is reset. Unit 13: both are 0, so Q holds.
hint: Unit 18: S=1, R=0 sets Q. Unit 19: S=1 and R=1 together, so Q=0. Unit 26: still both 1.
hint: Unit 27: R fell, S is still 1, so Q is set. Unit 31: both 0, so Q holds 1.

> The units give: set 1, reset 0, hold 0, set 1, invalid 0, invalid 0, set 1, hold 1. At units 19 and 26 both S and R are 1, so both outputs are 0. In unit 27 only S is still 1, so Q rises. Because S and R do not drop at the same moment there, the latch does not oscillate.
```

From DDCA Exercise 3.7: "Is the circuit in Figure 3.65 combinational logic or sequential logic? Explain in a simple fashion what the relationship is between the inputs and outputs. What would you call this circuit?" The textbook has a solution. Here is the figure redrawn. Each NAND's output feeds the other NAND's second input; the two feedback wires cross in the middle.

```text
               +------+
 S̄ ------------|      |
               | NAND |o--+-------> Q
          +----|      |   |
          |    +------+   |
          |               |
          +------.  .-----+
                  \/
                  /\
          +------'  '-----+
          |               |
          |    +------+   |
          +----|      |   |
               | NAND |o--+-------> Q̄
 R̄ ------------|      |
               +------+
```

Follow the crossed wires: the top NAND's inputs are S̄ and Q̄, and the bottom NAND's inputs are R̄ and Q. S̄ and R̄ are the only free inputs.

```quiz
What is the circuit in Figure 3.65, and what does it do?

- [ ] Combinational: Q is just some AND or OR of the two inputs S̄ and R̄, nothing more. :: The two outputs feed back into the gates, so the output depends on the past as well.
- [ ] Sequential: Q flips to the opposite value each time S̄ or R̄ goes to 0, like a T flip-flop. :: S̄=0 always sets Q to 1. It never toggles.
- [x] Sequential: an SR latch. S̄=0 sets Q, R̄=0 resets Q, both 1 holds.
- [ ] Sequential. It is a D flip-flop, because any circuit that holds a bit is one. :: A flip-flop needs a clock and copies D at the edge. This circuit has neither.

> The feedback makes the output depend on previous inputs, so it is sequential. S̄=0 and R̄=1 sets Q to 1. S̄=1 and R̄=0 resets it. Both 1 holds. Both 0 drives both outputs to 1, the invalid input. This is the NAND latch from the lesson, seen from the outside.
```

From DDCA Exercise 3.17: "Why must N be odd in Exercise 3.16?" (the ring oscillator with N inverters; the textbook has a solution).

```quiz
Why must N be odd in a ring oscillator?

- [ ] An even loop oscillates too, just at twice the speed of an odd loop of the same gates. :: An even loop does not oscillate. It is stable.
- [x] With N even the loop agrees with itself, so it sits still.
- [ ] An even loop has no feedback path back to the start, so nothing can change in it. :: It has the same feedback path. The difference is whether the loop agrees with itself.
- [ ] Gates in a ring only work in odd numbers, otherwise the delays add up wrongly. :: Any number of gates can be wired in a ring. Only the parity matters.

> Following a change once around the ring, an odd number of inversions comes back opposite, so the start is told to flip again, forever ([The ring oscillator](#/m1-time-2)). With an even number the change comes back the same, so the loop is stable. That stable even loop is the memory of this whole unit: the SR latch is two inverting gates (NORs or NANDs) in a loop, with a spare input on each to change the stored bit.
```

## From the lectures

From Lecture 6 (Sep 29): right after the two-inverter loop, a student asked whether one buffer in a loop would also work as memory. (The recording is auto-transcribed, so this is the question in our words. A buffer is a gate whose output simply copies its input.)

```quiz
What is the answer?

- [ ] No. A buffer just copies its input, so the loop has nothing to flip and cannot store anything. :: A buffer is two inverters in a row, so a loop of one buffer is a loop of two inverters.
- [x] Yes. A buffer is two inverters, so the loop has two stable states.
- [ ] No. A buffer loop oscillates all the time, just like an odd ring of NOT gates does. :: One buffer is two inversions, an even number. It does not oscillate.
- [ ] Yes, but only if the buffer has a special input that sets it to a value first. :: It would hold a value, but without any input you cannot set it. That is the problem the SR latch solves.

> Buffer = two NOTs, so the loop has an even number of inversions and holds either 0 or 1. Like the two-NOT loop, it cannot be changed, so you need the NOR or NAND with a spare input to make it useful.
```

## Challenge: an asynchronously resettable flip-flop

From DDCA Exercise 3.13: "Design an asynchronously resettable D flip-flop, using logic gates." The textbook has a solution (a drawing). Its drawing resets a different flip-flop circuit, built from six NAND gates; here you do the same job on the master-slave flip-flop from this unit. The course never uses an asynchronous reset in SystemVerilog ([Enable and reset](#/m3-reg-3) says why), but this is how one works inside: reset forces the NOR gate that makes Q to 0, in **both** latches. The `dff_r` below is the master-slave flip-flop with a `rst` input wired to every latch. Add `rst` to the NOR that makes `q`.

```code
title: Challenge: add a reset to the NOR
lang: sv
hint: Q must be forced to 0 whenever `rst` is 1, so `rst` is another input of the Q NOR.
hint: A NOR is 0 as soon as any one input is 1.
hint: `assign q = ~(r | qb | rst);`
In `srlatch_r`, add `rst` to the NOR that makes `q`. Then `dff_r` has an asynchronous reset: Q becomes 0 as soon as `rst` is 1, with no clock edge.

~~~starter
module srlatch_r(input logic s, r, rst, output logic q, qb);
  assign q  = ~(r | qb);
  assign qb = ~(s | q);
endmodule

module dlatch_r(input logic clk, d, rst, output logic q, qb);
  logic s, r;
  assign s = clk & d;
  assign r = clk & ~d;
  srlatch_r core(.s(s), .r(r), .rst(rst), .q(q), .qb(qb));
endmodule

module dff_r(input logic clk, d, rst, output logic q);
  logic qm;
  dlatch_r master(.clk(~clk), .d(d), .rst(rst), .q(qm), .qb());
  dlatch_r slave(.clk(clk), .d(qm), .rst(rst), .q(q), .qb());
endmodule
~~~
~~~check
logic clk, d, rst, q;
dff_r dut(.clk(clk), .d(d), .rst(rst), .q(q));
initial begin
  clk = 0; d = 1; rst = 1; #2 `CHECK("rst=1, clk=0, no edge yet: q", q, 1'b0)
  clk = 1; #2 `CHECK("rst=1 through an edge with d=1: q still 0", q, 1'b0)
  rst = 0; #2 `CHECK("rst released, clk still high: q stays 0", q, 1'b0)
  clk = 0; #2 clk = 1; #2 `CHECK("edge, d=1, rst=0: q", q, 1'b1)
  rst = 1; #2 `CHECK("rst=1 while clk is high: q goes 0 at once", q, 1'b0)
  rst = 0; #2 `CHECK("rst released, clk still high: q stays 0 (the master was reset too)", q, 1'b0)
  clk = 0; #2 rst = 1; #2 `CHECK("rst=1 while clk is low: q", q, 1'b0)
  rst = 0; #2 clk = 1; #2 `CHECK("edge, d=1 after reset: q", q, 1'b1)
  d = 0; #1 clk = 0; #2 clk = 1; #2 `CHECK("edge, d=0: q", q, 1'b0)
  $finish;
end
~~~
~~~solution
module srlatch_r(input logic s, r, rst, output logic q, qb);
  assign q  = ~(r | qb | rst);
  assign qb = ~(s | q);
endmodule

module dlatch_r(input logic clk, d, rst, output logic q, qb);
  logic s, r;
  assign s = clk & d;
  assign r = clk & ~d;
  srlatch_r core(.s(s), .r(r), .rst(rst), .q(q), .qb(qb));
endmodule

module dff_r(input logic clk, d, rst, output logic q);
  logic qm;
  dlatch_r master(.clk(~clk), .d(d), .rst(rst), .q(qm), .qb());
  dlatch_r slave(.clk(clk), .d(qm), .rst(rst), .q(q), .qb());
endmodule
~~~
```

From DDCA Exercise 3.15: "Design an asynchronously settable D flip-flop, using logic gates." The textbook has a solution (a drawing). This is the mirror image of the reset: a set must force Q to **1** at once. In an SR latch, Q is 1 exactly when Qb is 0, so the set input goes into the other NOR, the one that makes `qb`.

```code
title: Challenge: an asynchronous set
lang: sv
hint: Q becomes 1 when Qb is forced to 0, and Qb comes from the NOR of `s` and `q`.
hint: Add `set` as a third input of the NOR that makes `qb`. Leave the `q` line alone.
hint: `assign qb = ~(s | q | set);`
In `srlatch_s`, add `set` to one NOR so that `dff_s` has an asynchronous set: Q becomes 1 as soon as `set` is 1, with no clock edge.

~~~starter
module srlatch_s(input logic s, r, set, output logic q, qb);
  assign q  = ~(r | qb);
  assign qb = ~(s | q);
endmodule

module dlatch_s(input logic clk, d, set, output logic q, qb);
  logic s, r;
  assign s = clk & d;
  assign r = clk & ~d;
  srlatch_s core(.s(s), .r(r), .set(set), .q(q), .qb(qb));
endmodule

module dff_s(input logic clk, d, set, output logic q);
  logic qm;
  dlatch_s master(.clk(~clk), .d(d), .set(set), .q(qm), .qb());
  dlatch_s slave(.clk(clk), .d(qm), .set(set), .q(q), .qb());
endmodule
~~~
~~~check
logic clk, d, set, q;
dff_s dut(.clk(clk), .d(d), .set(set), .q(q));
initial begin
  clk = 0; d = 0; set = 1; #2 `CHECK("set=1, clk=0, no edge yet: q", q, 1'b1)
  clk = 1; #2 `CHECK("set=1 through an edge with d=0: q still 1", q, 1'b1)
  set = 0; #2 `CHECK("set released, clk still high: q stays 1", q, 1'b1)
  clk = 0; #2 clk = 1; #2 `CHECK("edge, d=0, set=0: q", q, 1'b0)
  set = 1; #2 `CHECK("set=1 while clk is high: q goes 1 at once", q, 1'b1)
  set = 0; #2 `CHECK("set released, clk still high: q stays 1", q, 1'b1)
  clk = 0; #2 clk = 1; #2 `CHECK("edge, d=0 after set: q", q, 1'b0)
  $finish;
end
~~~
~~~solution
module srlatch_s(input logic s, r, set, output logic q, qb);
  assign q  = ~(r | qb);
  assign qb = ~(s | q | set);
endmodule

module dlatch_s(input logic clk, d, set, output logic q, qb);
  logic s, r;
  assign s = clk & d;
  assign r = clk & ~d;
  srlatch_s core(.s(s), .r(r), .set(set), .q(q), .qb(qb));
endmodule

module dff_s(input logic clk, d, set, output logic q);
  logic qm;
  dlatch_s master(.clk(~clk), .d(d), .set(set), .q(qm), .qb());
  dlatch_s slave(.clk(clk), .d(qm), .set(set), .q(q), .qb());
endmodule
~~~
```

## New questions

A select-all quiz on what the SR latch does. Q starts at 0. Each sequence lists (S, R) pairs, one after another.

```quiz
Which sequences end with Q = 1? Q starts at 0. Pairs are (S,R).

- [x] (0,1), (0,0), (1,0), (0,0)
- [ ] (1,0), (0,0), (0,1), (0,0) :: S sets Q to 1, it holds, then R resets it to 0, and it holds that 0.
- [ ] (1,0), (0,1), (0,0) :: S sets Q, then R resets it. The last pair holds the 0.
- [x] (0,1), (1,0), (0,0), (0,0)

> Follow Q step by step. First: R resets (0), hold (0), S sets (1), hold (1). Last: reset (0), set (1), hold, hold: 1. In the other two, an R comes after the last S, so Q ends at 0.
```

The enable of a latch can be active-low. The `dlatch` is in the editor. Write `dlatch_n`: transparent when `en_n` is 0 and holding when `en_n` is 1 (active-low).

```code
title: A D latch with an active-low enable
lang: sv
hint: `dlatch` is transparent when its `clk` input is 1. Here, transparent means `en_n` is 0.
hint: Feed the latch the opposite of `en_n`.
hint: `dlatch l(.clk(~en_n), .d(d), .q(q), .qb());`
Write `dlatch_n`: Q follows `d` while `en_n` is 0 (active-low enable), and holds while `en_n` is 1. The starter uses `en_n` the wrong way round.

~~~starter
module srlatch(input logic s, r, output logic q, qb);
  assign q  = ~(r | qb);
  assign qb = ~(s | q);
endmodule

module dlatch(input logic clk, d, output logic q, qb);
  logic s, r;
  assign s = clk & d;
  assign r = clk & ~d;
  srlatch core(.s(s), .r(r), .q(q), .qb(qb));
endmodule

module dlatch_n(input logic en_n, d, output logic q);
  dlatch l(.clk(en_n), .d(d), .q(q), .qb());
endmodule
~~~
~~~check
logic en_n, d, q;
dlatch_n dut(.en_n(en_n), .d(d), .q(q));
initial begin
  en_n = 0; d = 1; #1 `CHECK("en_n=0 d=1: transparent", q, 1'b1)
  d = 0; #1 `CHECK("en_n=0 d=0: transparent", q, 1'b0)
  en_n = 1; #1 d = 1; #1 `CHECK("en_n=1 d=1: holds 0", q, 1'b0)
  en_n = 0; #1 `CHECK("en_n=0 again, d=1: q follows", q, 1'b1)
  en_n = 1; #1 d = 0; #1 `CHECK("en_n=1 d=0: holds 1", q, 1'b1)
  $finish;
end
~~~
~~~solution
module srlatch(input logic s, r, output logic q, qb);
  assign q  = ~(r | qb);
  assign qb = ~(s | q);
endmodule

module dlatch(input logic clk, d, output logic q, qb);
  logic s, r;
  assign s = clk & d;
  assign r = clk & ~d;
  srlatch core(.s(s), .r(r), .q(q), .qb(qb));
endmodule

module dlatch_n(input logic en_n, d, output logic q);
  dlatch l(.clk(~en_n), .d(d), .q(q), .qb());
endmodule
~~~
```

A new waveform for a latch and a flip-flop (units 0 to 23, CLK high at units 2-5, 10-13 and 18-21; the flip-flop's rising edges are at units 2, 10 and 18):

```text
unit  000000000011111111112222
      012345678901234567890123
CLK   __‾‾‾‾____‾‾‾‾____‾‾‾‾__
D     ___‾‾__‾‾‾‾____‾‾__‾‾‾‾‾
```

D is high at units 3-4, 7-10, 15-16 and 19-23, and low at the rest. D never changes at a rising edge. Both devices are unknown before the first edge.

```quiz
Type Q of the **D latch** at units 6, 12, 20 and 22, four characters in a row.

= 0011
hint: A latch copies D while CLK is high, and holds when CLK is low.
hint: Unit 6: CLK is low, so it holds the last value, which was D at unit 5 (0). Unit 12: CLK is high and D is 0.
hint: Unit 20: CLK high, D is 1. Unit 22: CLK is low, so it holds 1.

> Unit 6 holds 0 (D fell back to 0 at unit 5). Unit 12 is in the second high phase and D=0 there, so Q is 0 (D was 1 at unit 10, so Q rose and fell during that phase). Unit 20: D=1, so Q=1. Unit 22 holds 1.
```

```quiz
Now type Q of the **D flip-flop** at the same units, 6, 12, 20 and 22.

= 0100
hint: The flip-flop copies D only at the rising edges, units 2, 10 and 18.
hint: D at the edges: unit 2 is 0, unit 10 is 1, unit 18 is 0.
hint: Q holds the sampled value until the next edge: units 2-9 are 0, 10-17 are 1, 18-23 are 0.

> D is sampled as 0, 1, 0 at the three edges. So Q is 0 at unit 6, 1 at unit 12, and 0 at units 20 and 22. The latch and the flip-flop disagree at units 12, 20 and 22, even though they had the same inputs.
```

```quiz
Later, [Enable and reset](#/m3-reg-3) adds an enable to a flip-flop. A classmate says: "Just stop the clock when you do not want the register to load." What is wrong with that?

- [ ] Nothing is wrong, since a stopped clock never changes Q, and a flip-flop only reacts to the clock. :: It works only if you can restart it without making an edge. That is the problem.
- [x] Switching the clock back on makes an edge you cannot time, and the registers lose their shared clock.
- [ ] A flip-flop has no clock input at all, so it ignores whatever happens to the clock wire. :: A flip-flop is defined by its clock input, the triangle on its symbol.
- [ ] Stopping the clock makes the flip-flop forget its value, so Q goes back to `x`. :: Q keeps its value when the clock stops. The danger is the edge when it restarts.

> The lecture's advice: forcing the clock is a bad idea because you do not control when the edge comes back, and the registers no longer share one clock. A feedback mux makes D=Q when loading is off, so the flip-flop keeps its value and the clock keeps running.
```

## Recap

- An SR latch with both inputs 1 gives Q=0 (NOR), and the release decides what happens next, so avoid it.
- A D latch follows D while CLK is high. A flip-flop samples D at the rising edge.
- An even loop of inverting gates is the memory. An odd loop is the oscillator.
- An asynchronous reset forces Q to 0 inside the latches, with no clock. The course avoids it in code.
