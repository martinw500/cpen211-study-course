# Past exam questions: logic, timing and FSMs

Real questions from Harvey Mudd's E85 (the textbook author's own course), plus this term's Test 3. Try each one on paper before you answer. The exams come without answer keys; every answer here was checked by simulation or by a script.

## Step 1: One bit pattern, three meanings

From the E85 midterm, Fall 2019: "Determine the decimal value of 10010₂ interpreted as: an unsigned binary number, a two's complement binary number, a sign/magnitude binary number."

```quiz
Type the three values in that order, with a space between them.

= 18 -14 -2
hint: The columns are worth 16, 8, 4, 2, 1. Only the top column changes its meaning.
hint: In two's complement the top column is worth −16. In sign/magnitude it is only a minus sign in front of 0010.

> Unsigned: 16 + 2 = 18. Two's complement: −16 + 2 = −14. Sign/magnitude: the sign bit is 1 and the size is 0010 = 2, so −2. The wires are the same each time; only the reading changes ([Two's complement: the top bit is negative](#/m1-sign-2)).
```

## Step 2: One gate that can do anything

From the E85 final, Fall 2019: "An AND-OR-INVERT-22 (AOI22) gate computes Y = ~(AB + CD). ... Is it possible to perform any arbitrary function of 2 variables using a single AOI22 gate and as many inverters as you want?"

```quiz
Which answer would get full marks?

- [ ] No. XOR needs at least three gates, so one AOI22 can never make it. :: The AOI22 already holds two ANDs and an OR. With inverters on its inputs that is enough for XOR.
- [x] Yes. Any such function, or its inverse, fits the form AB + CD.
- [ ] No. The output is always inverted, so AND and OR are out of reach. :: An inverter on the output removes the inversion.
- [ ] Yes. Every gate can make any function once you are allowed enough inverters. :: A single AND gate with inverters can never make XOR.

> A truth table with 2 inputs has 4 rows. If two or fewer rows are 1, write those rows as AB + CD and invert the output. If three or more are 1, then at most one row is 0, so build the zeros and let the gate's own inversion give Y. A script tried every wiring and found all 16 functions.
```

## Step 3: A mystery circuit

From the E85 midterm, Spring 2023. An engineer was fired and "left no documentation". The circuit has four resettable flip-flops Q3 to Q0 (the reset wire isn't drawn):

```figure
circuit
The exam's circuit, redrawn. All four flip-flops share one clock.
q0 = REG d0 {Q0}
d0 = XOR q0 "1"
t1 = AND q0 "1"
q1 = REG d1 {Q1}
d1 = XOR q1 t1
t2 = AND q1 t1
q2 = REG d2 {Q2}
d2 = XOR q2 t2
t3 = AND q2 t2
q3 = REG d3 {Q3}
d3 = XOR q3 t3
out q3@Q3 q2@Q2 q1@Q1 q0@Q0
```

As equations: `D0 = Q0 XOR 1`, `t1 = Q0 AND 1`, and for each bit above that, `Dk = Qk XOR tk` and `tk+1 = Qk AND tk`.

| component | propagation | contamination | other |
|---|---|---|---|
| AND2 | 35 ps | 25 ps | |
| XOR2 | 40 ps | 30 ps | |
| flip-flop | 32 ps | 15 ps | setup 22 ps, hold 28 ps |

```quiz
"Describe what the circuit does as clearly and concisely as possible."

- [ ] It shifts Q one place to the left at every clock edge and brings in a 1. :: In a shift register D1 would be plain Q0. Here Q1 flips when Q0 is 1.
- [ ] It compares the four bits and stores a 1 in Q3 when they are all equal. :: Nothing compares the bits with each other. Each one is only flipped or kept.
- [ ] It stores the number once, then holds it until the reset input is used. :: D0 is always the opposite of Q0, so the value changes at every edge.
- [x] It counts up by 1 at every clock edge and wraps from 15 to 0.

> A bit flips when every bit below it is 1: that is how you add 1 by hand. The chain of ANDs carries "all the bits below are 1" upward, and each XOR does the flip ([Shift registers and counters](#/m3-reg-5)).
```

```quiz
"What is the minimum clock period at which the circuit will operate correctly if there is no skew?" Type the number of ps.

= 199
hint: Find the slowest path from a Q back to a D. It goes through all the ANDs and then one XOR.
hint: clock-to-Q + 3 ANDs + 1 XOR + setup.

> 32 + 3 × 35 + 40 + 22 = 199 ps. The slow path starts at Q0, ripples through t1, t2 and t3, and ends at D3 ([How fast can the clock go?](#/m3-time-2)).
```

```quiz
"How much clock skew can the circuit withstand and still operate correctly if the clock period is 500 ps?" Type the number of ps.

= 17
hint: With a 500 ps period, setup has 500 − 199 = 301 ps to spare. Now check hold.
hint: The fastest path is a flip-flop and one XOR, using contamination delays: 15 + 30. It must last for the hold time plus the skew.

> Setup would allow 301 ps, but hold allows only 15 + 30 − 28 = 17 ps. The smaller limit wins. Hold doesn't contain the clock period, so a slower clock doesn't help ([Hold time and clock skew](#/m3-time-3)).
```

```code
title: The mystery circuit in as few lines as possible
lang: sv
hint: You worked out what the circuit does. Describe that, not the gates.
hint: On each rising edge: 0 if `reset`, otherwise one more than before.
hint: `always_ff @(posedge clk) if (reset) Q <= 0; else Q <= Q + 1;`
From the same exam: "Write the shortest and simplest Verilog code that you can to describe the circuit." Use a synchronous reset.

~~~starter
module mystery(input logic clk, reset, output logic [3:0] Q);
  assign Q = 0;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset;
logic [3:0] Q;
mystery dut(.clk(clk), .reset(reset), .Q(Q));
initial begin
  reset = 1;
  @(posedge clk); #1 `CHECK("after reset", Q, 4'd0)
  reset = 0;
  for (int i = 1; i <= 17; i++) begin
    @(posedge clk); #1 `CHECK($sformatf("%0d edges after reset", i), Q, i[3:0])
  end
  reset = 1; #2 `CHECK("reset between edges changes nothing yet", Q, 4'd1)
  @(posedge clk); #1 `CHECK("reset at the next edge", Q, 4'd0)
  $finish;
end
~~~
~~~solution
module mystery(input logic clk, reset, output logic [3:0] Q);
  always_ff @(posedge clk)
    if (reset) Q <= 0;
    else       Q <= Q + 1;
endmodule
~~~
```

## Step 4: A state machine, from diagram to code

From the E85 midterm, Fall 2019. The diagram has four states, input `a` and output `y` (written under the state name). Reset goes to S0.

```figure
states
The exam's state diagram, redrawn. Press the buttons to follow the arrows.
S0*/0 : a=0 -> S0, a=1 -> S1
S1/0 : a=0 -> S2, a=1 -> S1
S2/0 : a=0 -> S0, a=1 -> S3
S3/1 : a=0 -> S2, a=1 -> S1
```

```quiz
"Suppose that after the system is reset, the input sequence is 11010100100101011. On how many cycles will the output Y be 1?"

= 4
hint: Walk the first few inputs: S0 −1→ S1 −1→ S1 −0→ S2 −1→ S3. Which three inputs got you from S0 to S3?
hint: The machine detects `101`, and a match may share its last 1 with the next match. Count every `101`, overlaps included.

> S3 is reached each time the last three inputs were 1, 0, 1. Overlaps count because S3 goes to S2 on a 0, remembering the 1 it just saw. In 1 1 0 1 0 1 0 0 1 0 0 1 0 1 0 1 1 the pattern ends at inputs 4, 6, 14 and 16 ([What an FSM is](#/m3-fsm-1)).
```

```code
title: Write the 101 detector
lang: sv
hint: Three parts: a register for `state`, an `always_comb` that picks `nextstate`, and an `assign` for `y`.
hint: In the `always_comb`, start with a `case (state)` and give one if/else per state, straight from the table.
hint: `S2: if (a) nextstate = S3; else nextstate = S0;` and `assign y = (state == S3);`
From the same exam: "Write a succinct behavioral SystemVerilog description of the FSM." The exam gives you the module header and the `typedef`. Use a synchronous reset.

~~~starter
module fsm(input  logic clk, reset,
           input  logic a,
           output logic y);

  typedef enum logic [1:0] {S0, S1, S2, S3} statetype;
  statetype state, nextstate;

  assign y = 0;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, a, y;
logic [1:17] as = 17'b11010100100101011;
logic [1:17] ys = 17'b00010100000001010;
fsm dut(.clk(clk), .reset(reset), .a(a), .y(y));
initial begin
  reset = 1; a = 0;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: y", y, 1'b0)
  for (int i = 1; i <= 17; i++) begin
    a = as[i];
    #1 `CHECK($sformatf("input %0d set to %b: y waits for the edge", i, a), y, (i == 1) ? 1'b0 : ys[i-1])
    @(posedge clk); #1 `CHECK($sformatf("after input %0d (%b)", i, as[i]), y, ys[i])
  end
  $finish;
end
~~~
~~~solution
module fsm(input  logic clk, reset,
           input  logic a,
           output logic y);

  typedef enum logic [1:0] {S0, S1, S2, S3} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= S0;
    else       state <= nextstate;

  always_comb
    case (state)
      S0:      if (a) nextstate = S1; else nextstate = S0;
      S1:      if (a) nextstate = S1; else nextstate = S2;
      S2:      if (a) nextstate = S3; else nextstate = S0;
      S3:      if (a) nextstate = S1; else nextstate = S2;
      default: nextstate = S0;
    endcase

  assign y = (state == S3);
endmodule
~~~
```

## Step 5: From gates back to meaning

From the E85 final, Spring 2020. The FSM is drawn as gates, with input P, output W and flip-flops Q1 and Q0, both 0 after reset (the reset wire isn't drawn):

```figure
circuit
The exam's schematic, redrawn. Both flip-flops share one clock.
q1 = REG d1 {Q1}
q0 = REG d0 {Q0}
n = NOR q1 q0
d1 = XNOR P n
x = NOT n
y = AND q1 P
d0 = OR x y
W = XOR q1 q0
out W
```

As equations: `n = NOR(Q1, Q0)`, `D1 = XNOR(P, n)`, `D0 = (NOT n) OR (Q1 AND P)`, `W = Q1 XOR Q0`.

The exam asks for the state diagram first. Fill in a next-state table on paper for all four states, with P = 0 and P = 1.

```quiz
Look at your table. What does this machine do?

- [x] W is simply P from one cycle earlier.
- [ ] W is 1 once P has been 1 twice in a row. :: From 00, a single P = 1 already goes to state 10, where W = 1.
- [ ] W flips each time P is 1 at a clock edge. :: From 01 (W = 1), P = 1 stays in 01. W doesn't flip.
- [ ] W is 1 for one cycle when P rises from 0 to 1. :: With P held at 1 the machine sits in state 01, where W stays 1.

> From 00: P = 0 stays in 00 (W = 0), P = 1 goes to 10 (W = 1). From every other state: P = 0 goes to 11 (W = 0), P = 1 goes to 01 (W = 1). So after each edge W equals the P that was there at the edge. All that logic is one flip-flop.
```

```code
title: The same machine, simplified
lang: sv
hint: You don't need Q1 and Q0. Which single value does W have to remember?
hint: One flip-flop: on each edge, W takes P.
hint: `always_ff @(posedge clk) if (reset) W <= 0; else W <= P;`
From the same exam: "Write a simplified behavioral Verilog description of the FSM." Use a synchronous reset.

~~~starter
module fsm(input  logic clk, reset,
           input  logic P,
           output logic W);
  assign W = P;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, P, W;
logic [1:12] ps = 12'b101100111010;
fsm dut(.clk(clk), .reset(reset), .P(P), .W(W));
initial begin
  reset = 1; P = 1;
  @(posedge clk); #1 `CHECK("after reset, with P = 1", W, 1'b0)
  reset = 0; P = 0;
  @(posedge clk); #1 `CHECK("first edge, P = 0", W, 1'b0)
  for (int i = 1; i <= 12; i++) begin
    P = ps[i];
    #1 `CHECK($sformatf("P set to %b, no edge yet", P), W, (i == 1) ? 1'b0 : ps[i-1])
    @(posedge clk); #1 `CHECK($sformatf("edge with P = %b", ps[i]), W, ps[i])
  end
  $finish;
end
~~~
~~~solution
module fsm(input  logic clk, reset,
           input  logic P,
           output logic W);
  always_ff @(posedge clk)
    if (reset) W <= 0;
    else       W <= P;
endmodule
~~~
```

The exam then gives delays for the original gates: each 2-input gate takes 20 ps (contamination 10 ps). The flip-flop has clock-to-Q 40 ps (contamination 25 ps), setup 30 ps and hold 17 ps. Every path from a Q to a D goes through exactly two gates.

```quiz
"If the clock skew is 15 ps, what is the minimum clock period?" And "How much clock skew may the system experience before it becomes unreliable at low frequencies?" Type both numbers in ps, with a space between them.

= 125 28
hint: Period: clock-to-Q + two gates + setup + skew.
hint: "At low frequencies" means setup is never the problem, so only hold matters: 25 + two contamination delays − hold.

> Period: 40 + 2 × 20 + 30 + 15 = 125 ps. Skew: 25 + 2 × 10 − 17 = 28 ps. Skew eats into both constraints, but only the first one can be fixed by slowing the clock.
```

## Step 6: Timing through a bigger datapath

From the E85 midterm, Fall 2019. A signal-processing circuit sits between two registers. Its longest path goes through one multiplier and then two adders or subtractors. Its shortest path goes through one adder only.

```figure
circuit
The exam's figure isn't reproduced here. This layout fits its description: the longest path runs from a or b through all three blocks, the shortest from d through the subtractor alone.
a = REG "a" {reg}
b = REG "b" {reg}
c = REG "c" {reg}
d = REG "d" {reg}
m = [×] a@A b@B
s1 = [+] m@A c@B
s2 = [−] s1@A d@B
y = REG s2 {reg}
out y
```

| block | propagation | contamination | other |
|---|---|---|---|
| multiplier | 250 ps | 20 ps | |
| adder/subtract | 100 ps | 15 ps | |
| register | 27 ps | 22 ps | setup 23 ps, hold 11 ps |

```quiz
"If there is no clock skew, find the minimum clock period of the circuit." And "If the clock period is long, how much clock skew can the system tolerate reliably?" Type both numbers in ps, with a space between them.

= 500 26
hint: Longest path: register + multiplier + adder + adder + setup, all with propagation delays.
hint: Shortest path: register + adder with contamination delays, minus the hold time.

> 27 + 250 + 100 + 100 + 23 = 500 ps, and 22 + 15 − 11 = 26 ps. Use propagation delays for "is it ready in time?" and contamination delays for "does it change too soon?".
```

## Step 7: Building a memory out of smaller ones

From the E85 final, Spring 2020: "Design a 2048 × 8 Read Only Memory (ROM) with input terminals A[10:0] and output terminals RD[7:0] using 256 × 32 ROMs ... and N-bit 2:1 multiplexers. ... Use no more hardware than necessary."

```quiz
How many 256 × 32 ROMs and how many 2:1 multiplexers (of any width) does the smallest design need? Type both numbers with a space between them.

= 2 3
hint: Count bits: 2048 × 8 against 256 × 32.
hint: Two ROMs give you 2 × 32 = 64 bits at once, and you want 8 of them. Each 2:1 mux halves the number of bits.

> 2048 × 8 = 16384 bits, and one ROM holds 8192, so two ROMs. Eight address bits go to both ROMs, and the other three steer muxes: 64 → 32 bits (which ROM), 32 → 16 (which half), 16 → 8 (which byte).
```

## Step 8: This term's Test 3

Prof. Lemieux posted the instructions with the task blacked out. Later he described it on Piazza: "the task is to continuously move a lit LED, either up or down by SW[0]." The visible part says KEY[0] is RESET_N, and KEY[1] is CLK, "a MANUAL CLOCK (pressed by human)". The marking list says "Releasing KEY[1] while pressing KEY[0] RESETs".

The keys read 0 while pressed. So *releasing* KEY[1] takes the wire from 0 to 1, which is a rising edge. And since the reset happens when KEY[1] is released, it is a synchronous reset.

```code
title: Based on Test 3: the moving LED
lang: sv
hint: One 10-bit register, `LEDR`, with exactly one 1 in it. Its clock is `KEY[1]`.
hint: Moving the light is a rotate: all ten bits shift one place, and the bit that falls off comes back at the other end.
hint: Up: `LEDR <= {LEDR[8:0], LEDR[9]};` Down: `LEDR <= {LEDR[0], LEDR[9:1]};` Reset when `KEY[0]` is 0.
Write `ledmove`. Each time KEY[1] is released, the lit LED moves one place: up (towards LEDR[9]) if SW[0] is 1, down if it is 0. It wraps around at both ends. Releasing KEY[1] while KEY[0] is held down lights only LEDR[0].

The header is the one from the test. The wrap-around and the reset position are this version's choices.

~~~starter
module ledmove(
  input  logic [1:0] KEY,
  input  logic [9:0] SW,
  output logic [9:0] LEDR
);

  // insert your code here

endmodule
~~~
~~~check
logic [1:0] KEY;
logic [9:0] SW, LEDR;
logic [9:0] want;
ledmove dut(.KEY(KEY), .SW(SW), .LEDR(LEDR));
initial begin
  KEY = 2'b11; SW = 0; #5;
  KEY[0] = 0; #5 KEY[1] = 0; #5 KEY[1] = 1;
  #1 `CHECK("reset: only LEDR[0] is lit", LEDR, 10'b0000000001)
  #5 KEY[0] = 1;
  SW = 10'b1; want = 10'b1;
  for (int i = 1; i <= 11; i++) begin
    #5 KEY[1] = 0; #1 `CHECK($sformatf("up %0d: pressing KEY[1] changes nothing", i), LEDR, want)
    #5 KEY[1] = 1; want = {want[8:0], want[9]};
    #1 `CHECK($sformatf("up %0d: after the release", i), LEDR, want)
  end
  SW = 10'b1111111110;
  for (int i = 1; i <= 4; i++) begin
    #5 KEY[1] = 0; #5 KEY[1] = 1; want = {want[0], want[9:1]};
    #1 `CHECK($sformatf("down %0d: after the release", i), LEDR, want)
  end
  #5 KEY[0] = 0; #1 `CHECK("pressing KEY[0] alone changes nothing", LEDR, want)
  #5 KEY[1] = 0; #5 KEY[1] = 1;
  #1 `CHECK("reset again", LEDR, 10'b0000000001)
  $finish;
end
~~~
~~~solution
module ledmove(
  input  logic [1:0] KEY,
  input  logic [9:0] SW,
  output logic [9:0] LEDR
);

  always_ff @(posedge KEY[1])
    if (!KEY[0])    LEDR <= 10'b0000000001;
    else if (SW[0]) LEDR <= {LEDR[8:0], LEDR[9]};
    else            LEDR <= {LEDR[0], LEDR[9:1]};

endmodule
~~~
```

## Recap

- Exams like to hide something simple inside gates. Make the next-state table first, then ask what it means.
- Setup uses propagation delays and the clock period. Hold uses contamination delays and has no period in it.
- "How much skew?" means checking both limits and giving the smaller one.
- For any FSM: a state register, next-state logic, output logic. Write them in that order every time.
