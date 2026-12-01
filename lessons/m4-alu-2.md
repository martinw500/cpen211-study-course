# The ALU: one box, four operations

```video
1I5ZMmrOfnA | How Computers Calculate - the ALU: Crash Course Computer Science #5 · CrashCourse · 11 min
```

By the end of this lesson you can build an ALU that adds, subtracts, ANDs and ORs, from one adder-subtractor, AND and OR gates and a 4:1 mux, and trace which wires carry the answer for each value of its control input.

The video also shows flags (zero, negative, overflow). They come in the next lesson.

## Step 1: Several answers at once, and a mux picks one

A processor adds, subtracts and does bitwise logic, often one right after another. It does not have a separate circuit for each instruction's output. It has one **ALU** (arithmetic/logic unit): a block with two data inputs, A and B, one output, Result, and a control input, **ALUControl**, that says which operation to do.

```text
 ALUControl   Function
     00       Add       Result = A + B
     01       Subtract  Result = A - B
     10       AND       Result = A & B
     11       OR        Result = A | B
```

It is drawn as the "upside-down pair of pants" from Lecture 10 (Oct 13): two legs on top for A and B, the waist at the bottom for Result, and ALUControl coming in from the side.

Inside, there is no magic. Each operation has its own hardware, and all of it works **all the time**, on the same A and B. A mux at the bottom ([Multiplexers](#/m2-block-1)) passes on the one result that ALUControl asks for, and the others are simply not used.

Here is the idea with only two operations. `op` picks between an AND and an OR:

```systemverilog
assign y = op ? (a | b) : (a & b);   // op = 0: AND, op = 1: OR
```

With `a = 1100`, `b = 1010`: the AND gates make `1000`, the OR gates make `1110`, both at once. With `op = 1` the mux passes `1110`.

```code
title: Two operations, one output
lang: sv
hint: Press Check. With `op = 0` the starter gives the OR, not the AND.
hint: In `s ? x : y`, `x` is chosen when `s` is 1.
hint: `assign y = op ? (a | b) : (a & b);`
Write `andor4`: `y` is `a & b` when `op = 0` and `a | b` when `op = 1`.

~~~starter
module andor4(input logic [3:0] a, b, input logic op, output logic [3:0] y);
  assign y = op ? (a & b) : (a | b);
endmodule
~~~
~~~check
logic [3:0] a, b, y;
logic op;
andor4 dut(.a(a), .b(b), .op(op), .y(y));
initial begin
  a = 4'b1100; b = 4'b1010; op = 0; #1 `CHECK("a=1100 b=1010 op=0 (AND)", y, 4'b1000)
  a = 4'b1100; b = 4'b1010; op = 1; #1 `CHECK("a=1100 b=1010 op=1 (OR)", y, 4'b1110)
  a = 4'b0101; b = 4'b0011; op = 0; #1 `CHECK("a=0101 b=0011 op=0 (AND)", y, 4'b0001)
  a = 4'b0101; b = 4'b0011; op = 1; #1 `CHECK("a=0101 b=0011 op=1 (OR)", y, 4'b0111)
  $finish;
end
~~~
~~~solution
module andor4(input logic [3:0] a, b, input logic op, output logic [3:0] y);
  assign y = op ? (a | b) : (a & b);
endmodule
~~~
```

```quiz
An ALU is set to ALUControl = 10 (AND). At that moment, which of its circuits are working on A and B?

- [ ] Only the AND gates. The other circuits switch off until they are picked. :: Gates have no "off" switch. Whenever their inputs have values, they drive an output.
- [x] All of them. The mux just passes one of their results on.
- [ ] The AND gates and the mux. The adder waits for ALUControl = 00 or 01. :: The adder is combinational. It adds whatever reaches its inputs, all the time.
- [ ] Only the mux. It computes the AND itself from A and B. :: A mux only picks one of its inputs. The AND is made by AND gates in front of it.

> Every circuit inside is combinational: it works continuously on whatever A and B are. The adder adds, the AND gates AND, the OR gates OR. ALUControl only steers the mux, which passes one of those results to Result.
```

## Step 2: Trace ALUControl = 11

Here is the inside of the ALU (DDCA Figure 5.15):

```text
                         ALUControl[0]
                           │        │
 B ──► [ mux: B or ~B ] ◄──┘        │  (Cin)
              │                     ▼
 A ─────────► [         adder          ] ──► Sum ──┬──► mux input 00
                                                   └──► mux input 01
 A, B ──► [ AND gates ] ──► A & B ──────────────────► mux input 10
 A, B ──► [ OR gates  ] ──► A | B ──────────────────► mux input 11
                                     4:1 mux ◄── ALUControl[1:0]
                                        │
                                      Result
```

Notice that Sum goes into **two** mux inputs, 00 and 01. Adding and subtracting both come out of the same adder.

Trace ALUControl = 11 with A = 0101, B = 0011 (slide 13: "Mux selects output of OR gate as Result"):

```text
AND gates:  0101 & 0011 = 0001
OR gates:   0101 | 0011 = 0111
adder:      ALUControl[0] = 1, so it gets ~B = 1100 and Cin = 1
            0101 + 1100 + 1 = 1 0010  ->  Sum = 0010
mux, 11:    Result = 0111
```

The adder computed 5 − 3 = 2 the whole time. Nobody used it.

```quiz
ALUControl = 10 (AND), A = 1001, B = 0100. What is on the adder's Sum wire?

- [ ] 0000, the same as Result, since the operation is AND. :: 0000 is the AND result. The adder makes its own value from A and B.
- [x] 1101, which is A + B. It is computed but not picked.
- [ ] 0101, which is A − B, because the adder subtracts during AND. :: ALUControl[0] is 0, so the adder gets B itself and Cin = 0. It adds.
- [ ] Nothing: the adder's output is `x` while it is not picked. :: Combinational logic always drives a value. Not picked only means the mux ignores it.

> With ALUControl = 10, bit 0 is 0, so the adder gets B and Cin = 0: 1001 + 0100 = 1101. The AND gates give 1001 & 0100 = 0000, and the mux passes that to Result. The 1101 is real, just unused.
```

```code
title: The output mux
lang: sv
hint: Press Check. ALUControl = 01 (subtract) gives 0000. Subtraction has no separate result: it comes out of the adder too.
hint: Both 00 and 01 must pass `sum`.
hint: `assign result = alucontrol[1] ? (alucontrol[0] ? orab : andab) : sum;`
Write `resultmux`, the 4:1 mux at the bottom of the ALU. Its inputs are the three results already computed: `sum` (from the adder), `andab` and `orab`. Use nested `?:` as in [Multiplexers](#/m2-block-1).

~~~starter
module resultmux(input logic [3:0] sum, andab, orab, input logic [1:0] alucontrol,
                 output logic [3:0] result);
  assign result = alucontrol[1] ? (alucontrol[0] ? orab : andab)
                                : (alucontrol[0] ? 4'b0000 : sum);
endmodule
~~~
~~~check
logic [3:0] sum, andab, orab, result;
logic [1:0] alucontrol;
resultmux dut(.sum(sum), .andab(andab), .orab(orab), .alucontrol(alucontrol), .result(result));
initial begin
  sum = 4'b0010; andab = 4'b0001; orab = 4'b0111;
  alucontrol = 2'b00; #1 `CHECK("alucontrol=00: result is sum", result, 4'b0010)
  alucontrol = 2'b01; #1 `CHECK("alucontrol=01: result is sum", result, 4'b0010)
  alucontrol = 2'b10; #1 `CHECK("alucontrol=10: result is andab", result, 4'b0001)
  alucontrol = 2'b11; #1 `CHECK("alucontrol=11: result is orab", result, 4'b0111)
  sum = 4'b1101;
  alucontrol = 2'b01; #1 `CHECK("alucontrol=01, sum=1101: result is sum", result, 4'b1101)
  $finish;
end
~~~
~~~solution
module resultmux(input logic [3:0] sum, andab, orab, input logic [1:0] alucontrol,
                 output logic [3:0] result);
  assign result = alucontrol[1] ? (alucontrol[0] ? orab : andab) : sum;
endmodule
~~~
```

## Step 3: Trace 00 and 01: one bit chooses add or subtract

The adder part is the adder-subtractor from [One adder that also subtracts](#/m4-add-3): `sub` flipped B (with XOR) and fed the carry-in. In the ALU, the `sub` signal is **ALUControl[0]**, which drives both the B/~B mux and Cin. In Lecture 10 the instructor said: "lo and behold, one of the bits of ALU control exactly matches that requirement."

Trace A = 0101, B = 0011 (slides 14-15):

```text
ALUControl = 00:  bit 0 = 0, adder gets B = 0011,  Cin = 0
                  0101 + 0011 + 0 = 1000       mux 00 -> Result = 1000  (5 + 3)
ALUControl = 01:  bit 0 = 1, adder gets ~B = 1100, Cin = 1
                  0101 + 1100 + 1 = 1 0010     mux 01 -> Result = 0010  (5 - 3)
```

The lecture draws a mux between B and ~B. XOR with ALUControl[0], as in m4-add-3, does the same job.

```quiz
Why is ALUControl[0], and not ALUControl[1], wired to the B/~B choice and to Cin?

- [ ] Bit 0 is the least significant bit, so it reaches the adder first. :: Both bits arrive at the same time. The choice comes from the encoding, not from timing.
- [x] Add (00) and subtract (01) differ only in bit 0.
- [ ] Bit 1 is busy choosing Cin, so bit 0 is the only bit left for B. :: Cin and the B/~B choice are driven by the same bit, bit 0.
- [ ] Bit 0 is 1 for subtract and OR, and both of those need ~B. :: OR uses B itself. Its result comes from the OR gates, not the adder.

> The encoding was chosen so that the two arithmetic operations, 00 and 01, differ in bit 0 only. So bit 0 can drive "invert B and add 1" directly, with no extra logic. For 10 and 11 the adder's output is not used, so it doesn't matter what bit 0 does to it.
```

```code
title: The arithmetic half
lang: sv
hint: Press Check. The starter drives `sub` with bit 1, so 00 and 01 both add.
hint: The bit that tells add (00) from subtract (01) is bit 0.
hint: `addsub4 as4(a, b, alucontrol[0], sum, cout);`
Write `arith4`: `sum` is `a + b` when `alucontrol` is 00 and `a − b` when it is 01. Use the `addsub4` from m4-add-3, already written. Its adder is one line, `{cout, y} = a + bx + sub`, instead of a `ripple4` instance: `+` with a carry-in builds the same ripple-carry adder ([Full adders and the ripple-carry adder](#/m4-add-1)), and one line saves pasting `ripple4` into every block from here on. Connect its `sub` input to the right bit of `alucontrol`.

~~~starter
module addsub4(input logic [3:0] a, b, input logic sub,
               output logic [3:0] y, output logic cout);
  logic [3:0] bx;
  assign bx = b ^ {4{sub}};
  assign {cout, y} = a + bx + sub;
endmodule

module arith4(input logic [3:0] a, b, input logic [1:0] alucontrol,
              output logic [3:0] sum);
  logic cout;
  addsub4 as4(a, b, alucontrol[1], sum, cout);
endmodule
~~~
~~~check
logic [3:0] a, b, sum;
logic [1:0] alucontrol;
arith4 dut(.a(a), .b(b), .alucontrol(alucontrol), .sum(sum));
initial begin
  a = 4'b0101; b = 4'b0011; alucontrol = 2'b00; #1 `CHECK("a=0101 b=0011 alucontrol=00 (5 + 3)", sum, 4'b1000)
  a = 4'b0101; b = 4'b0011; alucontrol = 2'b01; #1 `CHECK("a=0101 b=0011 alucontrol=01 (5 - 3)", sum, 4'b0010)
  a = 4'b0010; b = 4'b0110; alucontrol = 2'b01; #1 `CHECK("a=0010 b=0110 alucontrol=01 (2 - 6)", sum, 4'b1100)
  a = 4'b1001; b = 4'b0100; alucontrol = 2'b00; #1 `CHECK("a=1001 b=0100 alucontrol=00 (9 + 4)", sum, 4'b1101)
  $finish;
end
~~~
~~~solution
module addsub4(input logic [3:0] a, b, input logic sub,
               output logic [3:0] y, output logic cout);
  logic [3:0] bx;
  assign bx = b ^ {4{sub}};
  assign {cout, y} = a + bx + sub;
endmodule

module arith4(input logic [3:0] a, b, input logic [1:0] alucontrol,
              output logic [3:0] sum);
  logic cout;
  addsub4 as4(a, b, alucontrol[0], sum, cout);
endmodule
~~~
```

## Step 4: The whole ALU in SystemVerilog

Now put the adder and the output mux in one module. The mux is easiest to read as a `case` inside `always_comb` ([case statements and inferred latches](#/m2-proc-2)). Here is the shape, for a different unit that picks between XOR, NOR and a pass-through:

```systemverilog
always_comb
  case (op)
    2'b00:   y = a ^ b;
    2'b01:   y = ~(a | b);
    default: y = a;
  endcase
```

Each label is one mux input. The `default` covers every value not listed, so `y` gets a value for every `op` and no latch is built.

```code
title: A 4-bit ALU
lang: sv
hint: Press Check. The starter wires up the adder correctly but always outputs `sum`, so AND and OR fail.
hint: Inside `always_comb`, write a `case (alucontrol)` with one label for each of 00, 01, 10 and 11. Both 00 and 01 give `sum`.
hint: `2'b00: result = sum; 2'b01: result = sum; 2'b10: result = a & b; default: result = a | b;`
Write `alu4`, the ALU of Step 2: `result` is `a + b`, `a − b`, `a & b` or `a | b` for `alucontrol` = 00, 01, 10, 11. The `addsub4` and its wiring are done. Write the output mux as a `case`.

~~~starter
module addsub4(input logic [3:0] a, b, input logic sub,
               output logic [3:0] y, output logic cout);
  logic [3:0] bx;
  assign bx = b ^ {4{sub}};
  assign {cout, y} = a + bx + sub;
endmodule

module alu4(input logic [3:0] a, b, input logic [1:0] alucontrol,
            output logic [3:0] result);
  logic [3:0] sum;
  logic cout;
  addsub4 as4(a, b, alucontrol[0], sum, cout);
  always_comb
    result = sum;
endmodule
~~~
~~~check
logic [3:0] a, b, result, expect_r;
logic [1:0] alucontrol;
alu4 dut(.a(a), .b(b), .alucontrol(alucontrol), .result(result));
int errs = 0;
initial begin
  a = 4'b0101; b = 4'b0011;
  alucontrol = 2'b00; #1 `CHECK("a=0101 b=0011 alucontrol=00 (add)", result, 4'b1000)
  alucontrol = 2'b01; #1 `CHECK("a=0101 b=0011 alucontrol=01 (subtract)", result, 4'b0010)
  alucontrol = 2'b10; #1 `CHECK("a=0101 b=0011 alucontrol=10 (AND)", result, 4'b0001)
  alucontrol = 2'b11; #1 `CHECK("a=0101 b=0011 alucontrol=11 (OR)", result, 4'b0111)
  for (int i = 0; i < 1024; i++) begin
    {alucontrol, a, b} = i[9:0];
    case (alucontrol)
      2'b00: expect_r = a + b;
      2'b01: expect_r = a - b;
      2'b10: expect_r = a & b;
      default: expect_r = a | b;
    endcase
    #1 if (result !== expect_r) errs = errs + 1;
  end
  `CHECK_TRUE("all 4 operations on all 256 pairs", errs == 0, "result is wrong for some input")
  $finish;
end
~~~
~~~solution
module addsub4(input logic [3:0] a, b, input logic sub,
               output logic [3:0] y, output logic cout);
  logic [3:0] bx;
  assign bx = b ^ {4{sub}};
  assign {cout, y} = a + bx + sub;
endmodule

module alu4(input logic [3:0] a, b, input logic [1:0] alucontrol,
            output logic [3:0] result);
  logic [3:0] sum;
  logic cout;
  addsub4 as4(a, b, alucontrol[0], sum, cout);
  always_comb
    case (alucontrol)
      2'b00:   result = sum;
      2'b01:   result = sum;
      2'b10:   result = a & b;
      default: result = a | b;
    endcase
endmodule
~~~
```

```quiz
In `alu4`, someone deletes the `2'b01` label and changes `default` into `2'b11:`. Now no line assigns `result` when ALUControl = 01. What happens when the ALU is asked to subtract?

- [ ] Result is 0000, since nothing drives it. :: A signal in `always_comb` that gets no new value keeps its old one. Nothing sets it to 0.
- [ ] The adder still subtracts, so Result shows the difference anyway. :: The adder does subtract, but no `case` line copies `sum` to `result` for 01.
- [x] Result keeps its old value: a latch is built, so subtract breaks.
- [ ] The simulator stops with an error at the missing label. :: SystemVerilog accepts a `case` with no match. It quietly builds memory instead.

> When no label matches and there is no `default`, `result` is not assigned, so it must remember its old value. That is an inferred latch. Subtract would show whatever the ALU did before. A `default` (or a label for every value) gives `result` a value every time.
```

## Step 5: Put it together: an ALU of any width

A real processor's ALU is 32 bits wide. Make the width a parameter, as in [Parameterized modules](#/m2-hier-2): `#(parameter N = 32)`, buses `[N-1:0]`, and replication `{N{...}}` for the XOR mask.

For an N-bit adder, write the add/subtract in two lines instead of using the 4-bit `addsub4`:

```systemverilog
assign bx  = b ^ {N{alucontrol[0]}};    // B or ~B
assign sum = a + bx + alucontrol[0];    // Cin = ALUControl[0]
```

Keep `bx` as its own signal. Written inline, `a + ~b + 1` can widen `b` with zeros *before* inverting it, which flips those extra zeros into ones. Here `sum` is only N bits, so it would still come out right. In [The flags N, Z, C and V](#/m4-alu-3) you will also take the carry out, and there it matters.

```code
title: An N-bit ALU
lang: sv
hint: Press Check. The 4-bit case passes, but the 32-bit one is cut down to 4 bits.
hint: Every `[3:0]` becomes `[N-1:0]`, and `{4{...}}` becomes `{N{...}}`.
hint: `logic [N-1:0] bx, sum; assign bx = b ^ {N{alucontrol[0]}};` and change the port widths to `[N-1:0]`.
Write `alu`: the same four operations as `alu4`, with the width a parameter `N` (default 32). The starter is `alu4` with the parameter added, but the widths are still 4. The check places it at the default width and with `#(4)`.

~~~starter
module alu #(parameter N = 32)
  (input logic [3:0] a, b, input logic [1:0] alucontrol,
   output logic [3:0] result);
  logic [3:0] bx, sum;
  assign bx  = b ^ {4{alucontrol[0]}};
  assign sum = a + bx + alucontrol[0];
  always_comb
    case (alucontrol)
      2'b00:   result = sum;
      2'b01:   result = sum;
      2'b10:   result = a & b;
      default: result = a | b;
    endcase
endmodule
~~~
~~~check
logic [31:0] a, b, result;
logic [3:0] a4, b4, r4, e4;
logic [1:0] alucontrol, c4;
alu dut(.a(a), .b(b), .alucontrol(alucontrol), .result(result));
alu #(4) dut4(.a(a4), .b(b4), .alucontrol(c4), .result(r4));
int errs = 0;
initial begin
  a = 32'h7FFF_FFFF; b = 32'h0000_0001;
  alucontrol = 2'b00; #1 `CHECK("32-bit: 7FFFFFFF + 1", result, 32'h8000_0000)
  a = 32'h0000_0005; b = 32'h0000_0007;
  alucontrol = 2'b01; #1 `CHECK("32-bit: 5 - 7", result, 32'hFFFF_FFFE)
  a = 32'hF0F0_1234; b = 32'h0FF0_FF00;
  alucontrol = 2'b10; #1 `CHECK("32-bit: F0F01234 AND 0FF0FF00", result, 32'h00F0_1200)
  alucontrol = 2'b11; #1 `CHECK("32-bit: F0F01234 OR 0FF0FF00", result, 32'hFFF0_FF34)
  for (int i = 0; i < 1024; i++) begin
    {c4, a4, b4} = i[9:0];
    case (c4)
      2'b00: e4 = a4 + b4;
      2'b01: e4 = a4 - b4;
      2'b10: e4 = a4 & b4;
      default: e4 = a4 | b4;
    endcase
    #1 if (r4 !== e4) errs = errs + 1;
  end
  `CHECK_TRUE("#(4): all 4 operations on all 256 pairs", errs == 0, "the 4-bit ALU is wrong for some input")
  $finish;
end
~~~
~~~solution
module alu #(parameter N = 32)
  (input logic [N-1:0] a, b, input logic [1:0] alucontrol,
   output logic [N-1:0] result);
  logic [N-1:0] bx, sum;
  assign bx  = b ^ {N{alucontrol[0]}};
  assign sum = a + bx + alucontrol[0];
  always_comb
    case (alucontrol)
      2'b00:   result = sum;
      2'b01:   result = sum;
      2'b10:   result = a & b;
      default: result = a | b;
    endcase
endmodule
~~~
```

```quiz
The 32-bit ALU computes 5 − 7 (ALUControl = 01). Type the 32-bit Result in hex, 8 digits.

= FFFFFFFE
= 0xFFFFFFFE
= 32'hFFFFFFFE
= FFFF_FFFE
hint: 5 − 7 = −2. What is −2 in 32-bit two's complement?
hint: −1 is all ones, `FFFFFFFF`. −2 is one less.

> 5 − 7 = −2. In 32 bits, −1 is `FFFFFFFF` and −2 is `FFFFFFFE`. The ALU makes it as 5 + ~7 + 1 = `00000005` + `FFFFFFF8` + 1 = `FFFFFFFE`, with no carry out.
```

## Recap

- An ALU computes every operation at once, and a mux picks one by ALUControl: 00 add, 01 subtract, 10 AND, 11 OR.
- Add and subtract share one adder. ALUControl[0] picks B or ~B and is also the carry-in.
- The adder keeps working during AND and OR. Its output is real, just not selected.
- In SystemVerilog the output mux is an `always_comb` `case` with a value for every ALUControl, so no latch.
- A parameter `N` makes the same ALU any width.
