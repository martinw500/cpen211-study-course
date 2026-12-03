# Forwarding

```video
zuegcg6ZSFQ | DDCA Ch7 - Part 14: Pipelined Processor Data Hazards · Sarah Harris · 14 min
```

By the end of this lesson you can say where a dependent instruction gets its value from (the Memory stage, the Writeback stage or the register file), set ForwardAE and ForwardBE for any cycle, and build the logic that picks them.

In [Data hazards](#/m7-haz-1), `sub s2, s8, s3` needed two nops after `add s8, s4, s5`, because it read s8 in cycle 3 and the register file only got the new value in cycle 5. This lesson removes those nops with two multiplexers and some comparators. **Forwarding** (also called bypassing) means sending a result straight from a later pipeline stage back to the ALU's inputs, before it has been written into the register file.

The same program and values as last lesson:

```text
 program   add s8, s4, s5      sub s2, s8, s3      or s9, t6, s8      and s7, s8, t2
 before    s4 (x20) = 5   s5 (x21) = 7   s8 (x24) = 1   s3 (x19) = 2   t6 (x31) = 8   t2 (x7) = 6
 after     s8 = 12        s2 = 10        s9 = 12        s7 = 4        no nops, no lost cycles
```

## Step 1: The value is already on a wire

Look at where 12 is during each cycle. The ALU computes 5 + 7 = 12 during cycle 3, while `add` is in Execute. At the edge ending cycle 3, 12 is copied into the pipeline register after Execute. During cycle 4 it sits on that register's output wire, called `ALUResultM` (the M is for the Memory stage). During cycle 5, `add` is in Writeback and 12 is on the wire `ResultW`, which runs back to the register file.

```text
 cycle:            1   2   3   4   5   6   7   8
 add s8, s4, s5    F   D   E   M   W
 sub s2, s8, s3        F   D   E   M   W         cycle 4: needs s8 in E; 12 is on ALUResultM (add in M)
 or  s9, t6, s8            F   D   E   M   W     cycle 5: needs s8 in E; 12 is on ResultW    (add in W)
 and s7, s8, t2                F   D   E   M   W cycle 5: reads x24 = 12 in D (half-cycle trick)
```

`sub` still reads the stale 1 in Decode, in cycle 3. That's fine: it doesn't *use* s8 until its ALU runs, in cycle 4. In cycle 4 the right value is on `ALUResultM`, a wire a few millimetres away on the same chip. The lecture asks: "Am I violating causality?" No. Both wires exist in cycle 4. They just need connecting through a mux. "The actual value we want is just sitting there on some wires."

```quiz
A student says: "Forwarding can't work, because `add` only produces its result in Writeback, two cycles after `sub` needs it." What is wrong with that?

- [ ] Nothing. Forwarding works only because the register file writes in the first half of the cycle. :: The half-cycle trick only helps a reader three instructions later. `sub` is the very next instruction.
- [x] The sum is made in Execute, cycle 3. Writeback only stores it, so in cycle 4 it sits on ALUResultM.
- [ ] Forwarding lets `sub` wait in Decode until Writeback, so the value arrives in time after all. :: Forwarding has no waiting at all. `sub` runs its ALU in cycle 4, the same as with no hazard.
- [ ] The result appears in Memory, cycle 4, because that is where an instruction's value is first produced. :: Memory is where a *load* gets its value. An `add` has its sum at the end of Execute, cycle 3.

> An R-type result exists from the end of Execute onward. It then rides along the pipeline registers (ALUResultM in cycle 4, ResultW in cycle 5) until Writeback copies it into the register file. "Available in Writeback" describes the register file, not the processor. Forwarding takes the value from the wire it is already on.
```

How old is the writer when the reader is in Execute? One instruction ahead is in Memory, two ahead is in Writeback, and three or more ahead has already written the register file.

```code
title: Where does the value come from?
lang: c
hint: Press Check. The starter takes everything from the register file, as if there were no hazards.
hint: Distance 1: the writer is in Memory, code 10 (2 in decimal). Distance 2: the writer is in Writeback, code 01 (1). Distance 3 or more: the register file already has it, code 00.
hint: `if (dist == 1) return 2; if (dist == 2) return 1; return 0;`
Write `int fwd_code(int dist)`: the reader is in Execute and reads a register written by the instruction `dist` places before it (`dist` = 1 is the instruction right before). Return the forward code as a number: 2 for 10 (from Memory), 1 for 01 (from Writeback), 0 for 00 (the register file).

~~~starter
int fwd_code(int dist) {
  return 0;
}
~~~
~~~check
CHECK("sub, right after add (dist 1): from Memory, 10", 2, fwd_code(1));
CHECK("or, two after add (dist 2): from Writeback, 01", 1, fwd_code(2));
CHECK("and, three after add (dist 3): register file, 00", 0, fwd_code(3));
CHECK("dist 4: register file", 0, fwd_code(4));
CHECK("dist 9: register file", 0, fwd_code(9));
~~~
~~~solution
int fwd_code(int dist) {
  if (dist == 1) return 2;   // 10: writer is in Memory
  if (dist == 2) return 1;   // 01: writer is in Writeback
  return 0;                  // 00: the register file has it
}
~~~
```

## Step 2: The forwarding multiplexers

Each ALU source gets a 3-input mux in the Execute stage. The slides number the inputs like this:

```text
                  ForwardAE (2 bits)
                       |
 RD1E ---------> 00 +-----+
 ResultW ------> 01 | mux |---> SrcAE  (to the ALU's A input)
 ALUResultM ---> 10 +-----+

                  ForwardBE (2 bits)
                       |
 RD2E ---------> 00 +-----+
 ResultW ------> 01 | mux |---> WriteDataE  (to the SrcB mux, and to memory for sw)
 ALUResultM ---> 10 +-----+
```

`RD1E` and `RD2E` are the values read in Decode, carried in the pipeline register. For B, the forwarded value is called `WriteDataE` because the same wire is the data a `sw` stores. The ALUSrc mux after it still chooses between `WriteDataE` and the immediate.

In cycle 4 of the lecture's program, `sub` is in Execute: RD1E = 1 (stale), RD2E = 2, ALUResultM = 12. With ForwardAE = 10, SrcAE = 12 and the ALU computes 12 - 2 = 10.

```quiz
What are ForwardAE when `sub s2, s8, s3` is in Execute (cycle 4), and ForwardBE when `or s9, t6, s8` is in Execute (cycle 5)? Type both codes as two-bit binary, `sub`'s first, with a space between them.

= 10 01
= 10, 01
hint: s8 is `sub`'s rs1, so it uses the A side. Where is `add` in cycle 4?
hint: s8 is `or`'s rs2, so it uses the B side. In cycle 5 `add` is in Writeback.

> `sub` reads s8 as rs1, and in cycle 4 `add` is in Memory: ForwardAE = 10, from ALUResultM. `or` reads s8 as rs2 (t6 is its rs1), and in cycle 5 `add` is in Writeback: ForwardBE = 01, from ResultW. `or`'s ForwardAE is 00, because t6 needs nothing.
```

```code
title: The forwarding mux
lang: sv
hint: Press Check. The starter swaps inputs 01 and 10, so `sub` in cycle 4 gets ResultW instead of ALUResultM.
hint: 00 picks `RD`, 01 picks `ResultW`, 10 picks `ALUResultM`. Code 11 is never used; give `RD`.
hint: `case (Forward) 2'b01: Src = ResultW; 2'b10: Src = ALUResultM; default: Src = RD; endcase`
Write `fwdmux`, one forwarding mux. The same module serves A (with `RD1E`) and B (with `RD2E`).

~~~starter
module fwdmux(input  logic [1:0]  Forward,
              input  logic [31:0] RD, ResultW, ALUResultM,
              output logic [31:0] Src);
  always_comb
    case (Forward)
      2'b01:   Src = ALUResultM;
      2'b10:   Src = ResultW;
      default: Src = RD;
    endcase
endmodule
~~~
~~~check
logic [1:0] Forward; logic [31:0] RD, ResultW, ALUResultM, Src;
fwdmux dut(.Forward(Forward), .RD(RD), .ResultW(ResultW), .ALUResultM(ALUResultM), .Src(Src));
initial begin
  RD = 32'd1; ResultW = 32'hDEAD; ALUResultM = 32'd12;
  Forward = 2'b10; #1 `CHECK("cycle 4, sub s2,s8,s3: 10 picks ALUResultM = 12", Src, 32'd12)
  RD = 32'd1; ResultW = 32'd12; ALUResultM = 32'd10;
  Forward = 2'b01; #1 `CHECK("cycle 5, or s9,t6,s8: 01 picks ResultW = 12", Src, 32'd12)
  RD = 32'd6; ResultW = 32'd10; ALUResultM = 32'd12;
  Forward = 2'b00; #1 `CHECK("cycle 6, and's t2: 00 picks RD = 6", Src, 32'd6)
  RD = 32'h00002004; ResultW = 32'h1; ALUResultM = 32'h2;
  Forward = 2'b00; #1 `CHECK("00 with a big RD", Src, 32'h00002004)
  $finish;
end
~~~
~~~solution
module fwdmux(input  logic [1:0]  Forward,
              input  logic [31:0] RD, ResultW, ALUResultM,
              output logic [31:0] Src);
  always_comb
    case (Forward)
      2'b01:   Src = ResultW;      // from the Writeback stage
      2'b10:   Src = ALUResultM;   // from the Memory stage
      default: Src = RD;           // the register file
    endcase
endmodule
~~~
```

## Step 3: When to forward, and which stage wins

The select comes from comparing register numbers, as in `raw_dep` last lesson: the Execute instruction's source `Rs1E` against `RdM` (the destination of the instruction in Memory) and `RdW` (the one in Writeback). Slide 25's rule for A:

```text
 if      (Rs1E == RdM) and RegWriteM     ForwardAE = 10    case 1: from Memory
 else if (Rs1E == RdW) and RegWriteW     ForwardAE = 01    case 2: from Writeback
 else                                    ForwardAE = 00    case 3: the register file
```

ForwardBE is the same with `Rs2E`. Two details matter:

- **RegWrite.** A `sw` or `beq` in Memory writes no register. Its "RdM" is immediate bits that may match by accident, and its ALUResultM is an address or a difference, not a register value. "If you're not writing the register, there's no value there to forward."
- **The order.** If both Memory and Writeback hold a writer of the same register, Memory wins. It is the more recent instruction, so its value is the one the program meant. The lecture: "Because one is the most recent instruction. Two is an older instruction that might have been replaced by instruction number one." An `if` / `else if` gives that priority for free.

```text
 add  t0, s1, s2     t0 = 3         in W during cycle 5: ResultW    = 3
 addi t0, t0, 10     t0 = 13        in M during cycle 5: ALUResultM = 13
 sub  t1, t0, s3                    in E during cycle 5: Rs1E = 5 matches RdM = 5 and RdW = 5
                                    ForwardAE = 10, SrcAE = 13
```

```quiz
In the example above, what goes wrong if the logic checks Writeback first?

- [ ] Nothing, because both stages hold the value of t0 and either one is fine. :: They hold two different values of t0: 3 from the `add` and 13 from the `addi`.
- [ ] The processor stalls `sub` for a cycle, because two forwards at once is a conflict. :: There is no conflict and no stall. The mux has one select, and the `if` order decides.
- [ ] `sub` gets 13 anyway, because the `addi` has already overwritten t0 in the register file. :: The `addi` is still in Memory. It writes the register file only in cycle 6.
- [x] `sub` gets 3, the value from before the `addi`, so it computes with the wrong t0.

> Checking Writeback first would pick ResultW = 3, the value the `add` produced. But the program's order says `sub` must see the `addi`'s 13. The instruction in Memory is always newer than the one in Writeback, so Memory is checked first.
```

```code
title: The select for one source
lang: sv
hint: Press Check. The starter checks Writeback before Memory and ignores RegWrite.
hint: Check Memory first, and require `RegWriteM`: `if ((RsE == RdM) & RegWriteM)`. Then Writeback with `RegWriteW`. Otherwise 00.
hint: `if ((RsE == RdM) & RegWriteM) Forward = 2'b10; else if ((RsE == RdW) & RegWriteW) Forward = 2'b01; else Forward = 2'b00;`
Write `fwdsel`: the 2-bit select for one ALU source `RsE` (it is `Rs1E` for the A mux and `Rs2E` for the B mux).

~~~starter
module fwdsel(input  logic [4:0] RsE, RdM, RdW,
              input  logic       RegWriteM, RegWriteW,
              output logic [1:0] Forward);
  always_comb
    if      (RsE == RdW) Forward = 2'b01;
    else if (RsE == RdM) Forward = 2'b10;
    else                 Forward = 2'b00;
endmodule
~~~
~~~check
logic [4:0] RsE, RdM, RdW; logic RegWriteM, RegWriteW; logic [1:0] Forward;
fwdsel dut(.RsE(RsE), .RdM(RdM), .RdW(RdW), .RegWriteM(RegWriteM), .RegWriteW(RegWriteW), .Forward(Forward));
initial begin
  RegWriteM = 1; RegWriteW = 1;
  RsE = 24; RdM = 24; RdW = 5;  #1 `CHECK("cycle 4: sub's s8 (x24), add s8 in M", Forward, 2'b10)
  RsE = 24; RdM = 18; RdW = 24; #1 `CHECK("cycle 5: or's s8, sub s2 in M, add s8 in W", Forward, 2'b01)
  RsE = 24; RdM = 25; RdW = 18; #1 `CHECK("cycle 6: and's s8, nobody in M or W writes x24", Forward, 2'b00)
  RsE = 5;  RdM = 5;  RdW = 5;  #1 `CHECK("sub t1,t0,s3: addi t0 in M and add t0 in W: M wins", Forward, 2'b10)
  RegWriteM = 0;
  RsE = 5;  RdM = 5;  RdW = 5;  #1 `CHECK("sw in M (bits 11:7 = 5, RegWrite 0), add t0 in W", Forward, 2'b01)
  RsE = 5;  RdM = 5;  RdW = 9;  #1 `CHECK("sw in M (bits 11:7 = 5, RegWrite 0), nothing in W", Forward, 2'b00)
  RegWriteM = 1; RegWriteW = 0;
  RsE = 7;  RdM = 9;  RdW = 7;  #1 `CHECK("beq in W (bits 11:7 = 7, RegWrite 0)", Forward, 2'b00)
  $finish;
end
~~~
~~~solution
module fwdsel(input  logic [4:0] RsE, RdM, RdW,
              input  logic       RegWriteM, RegWriteW,
              output logic [1:0] Forward);
  always_comb
    if      ((RsE == RdM) & RegWriteM) Forward = 2'b10;   // newest first
    else if ((RsE == RdW) & RegWriteW) Forward = 2'b01;
    else                               Forward = 2'b00;
endmodule
~~~
```

## Step 4: Never forward x0

Slide 26 adds one more condition to both cases: `(Rs1E != 0)`. Here is why, with real values:

```text
 add zero, s4, s5     rd = 0, RegWrite = 1 (an add always has RegWrite = 1). ALUResultM = 5 + 7 = 12
 sub s2, zero, s3     Rs1E = 0 matches RdM = 0, RegWriteM = 1
   without the rule:  ForwardAE = 10, SrcAE = 12,  s2 = 12 - 2 = 10   (wrong)
   with the rule:     ForwardAE = 00, SrcAE = RD1E = 0 (x0 always reads 0),  s2 = 0 - 2 = -2
```

The register file throws away writes to x0 and always reads it as 0. But the forwarding wires go around the register file, so they need their own rule. The lecture: "register zero is always zero. You don't need to forward a zero ... Take this path if the register specifiers are zero."

```quiz
Why does the forwarding logic need `(Rs1E != 0)` when the register file already makes x0 read as 0?

- [x] Forwarding wires bypass the register file, and a writer of x0 still carries its result on them.
- [ ] Without it, the register file would store the 12 in x0, and later reads of x0 would give 12. :: The register file still ignores writes to x0. The danger is only on the forwarding path.
- [ ] It saves power, because comparing every source register against x0 each cycle would waste energy. :: It is about correctness. Without it, `sub s2, zero, s3` gets 12 instead of 0.
- [ ] It is only needed for `lw`, because a load into x0 still puts the memory data on the result bus. :: Any instruction with rd = x0 and RegWrite = 1 does it, as `add zero, s4, s5` shows.

> An instruction like `add zero, s4, s5` still computes 12 and still has RegWrite = 1, so 12 travels down the pipeline. The register file drops it at the end, but the forwarding mux would pick it up on the way. Checking `!= 0` keeps x0 coming from the register file, which always gives 0.
```

```code
title: Add the x0 rule
lang: sv
hint: Press Check. This is your `fwdsel` from Step 3; it forwards x0.
hint: Both cases need `& (RsE != 0)`. A writer of x0 in Memory or in Writeback must never be forwarded.
hint: `if ((RsE == RdM) & RegWriteM & (RsE != 0)) ... else if ((RsE == RdW) & RegWriteW & (RsE != 0)) ...`
Add slide 26's x0 rule to `fwdsel`. Everything that passed in Step 3 must still pass.

~~~starter
module fwdsel(input  logic [4:0] RsE, RdM, RdW,
              input  logic       RegWriteM, RegWriteW,
              output logic [1:0] Forward);
  always_comb
    if      ((RsE == RdM) & RegWriteM) Forward = 2'b10;
    else if ((RsE == RdW) & RegWriteW) Forward = 2'b01;
    else                               Forward = 2'b00;
endmodule
~~~
~~~check
logic [4:0] RsE, RdM, RdW; logic RegWriteM, RegWriteW; logic [1:0] Forward;
fwdsel dut(.RsE(RsE), .RdM(RdM), .RdW(RdW), .RegWriteM(RegWriteM), .RegWriteW(RegWriteW), .Forward(Forward));
initial begin
  RegWriteM = 1; RegWriteW = 1;
  RsE = 0;  RdM = 0;  RdW = 9;  #1 `CHECK("sub s2,zero,s3 with add zero,s4,s5 in M: x0 not forwarded", Forward, 2'b00)
  RsE = 0;  RdM = 9;  RdW = 0;  #1 `CHECK("sub s2,zero,s3 with add zero,s4,s5 in W: x0 not forwarded", Forward, 2'b00)
  RsE = 0;  RdM = 0;  RdW = 0;  #1 `CHECK("x0 written in both M and W: still 00", Forward, 2'b00)
  RsE = 24; RdM = 24; RdW = 5;  #1 `CHECK("cycle 4: sub's s8, add s8 in M", Forward, 2'b10)
  RsE = 24; RdM = 18; RdW = 24; #1 `CHECK("cycle 5: or's s8, add s8 in W", Forward, 2'b01)
  RsE = 5;  RdM = 5;  RdW = 5;  #1 `CHECK("t0 written in M and W: M wins", Forward, 2'b10)
  RegWriteM = 0;
  RsE = 5;  RdM = 5;  RdW = 5;  #1 `CHECK("sw in M (RegWrite 0), add t0 in W", Forward, 2'b01)
  RegWriteM = 1; RegWriteW = 0;
  RsE = 7;  RdM = 9;  RdW = 7;  #1 `CHECK("beq in W (RegWrite 0)", Forward, 2'b00)
  $finish;
end
~~~
~~~solution
module fwdsel(input  logic [4:0] RsE, RdM, RdW,
              input  logic       RegWriteM, RegWriteW,
              output logic [1:0] Forward);
  always_comb
    if      ((RsE == RdM) & RegWriteM & (RsE != 0)) Forward = 2'b10;   // from Memory
    else if ((RsE == RdW) & RegWriteW & (RsE != 0)) Forward = 2'b01;   // from Writeback
    else                                            Forward = 2'b00;   // register file
endmodule
~~~
```

## Step 5: Put it together

Here is a new program. Work out every forward before reading on:

```text
 before   s1 (x9) = 0   s3 (x19) = 4
 cycle:              1   2   3   4   5   6   7   8
 addi s1, zero, 5    F   D   E   M   W                 s1 = 5
 add  s1, s1, s1         F   D   E   M   W             s1 = 10
 sub  s2, s1, s3             F   D   E   M   W         s2 = 6
 or   s4, s2, s1                 F   D   E   M   W     s4 = 14
```

```quiz
What are ForwardAE and ForwardBE when the `or` is in Execute (cycle 6)? Type both codes, A first, with a space between them.

= 10 01
= 10, 01
hint: In cycle 6, `sub` is in Memory and `add` is in Writeback. Which register does each write?
hint: A is s2 (written by `sub`, in Memory). B is s1 (written by `add`, in Writeback; the `addi` has already left the pipeline).

> In cycle 6, `sub` (writes s2) is in Memory and `add` (writes s1) is in Writeback. `or`'s rs1 is s2: ForwardAE = 10, SrcAE = 6. Its rs2 is s1: ForwardBE = 01, WriteDataE = 10. So s4 = 6 | 10 = 14. One cycle earlier, `sub` needed s1 with *both* the `add` (in M) and the `addi` (in W) writing it: Memory wins, ForwardAE = 10, value 10, not 5.
```

```code
title: Both ALU sources, forwarded
lang: sv
hint: Press Check. The starter passes the register file values straight through, as if there were no forwarding.
hint: Make two `fwdsel` instances (one with `Rs1E`, one with `Rs2E`) giving `ForwardAE` and `ForwardBE`, and two `fwdmux` instances (one with `RD1E`, one with `RD2E`).
hint: `fwdsel sa(.RsE(Rs1E), .RdM(RdM), .RdW(RdW), .RegWriteM(RegWriteM), .RegWriteW(RegWriteW), .Forward(ForwardAE));` and `fwdmux ma(.Forward(ForwardAE), .RD(RD1E), .ResultW(ResultW), .ALUResultM(ALUResultM), .Src(SrcAE));`, then the same for B.
Write `fwd_unit`: the forwarding for both ALU sources of the Execute stage. Your `fwdsel` and `fwdmux` are given. It outputs `SrcAE` and `WriteDataE`.

~~~starter
module fwdsel(input  logic [4:0] RsE, RdM, RdW,
              input  logic       RegWriteM, RegWriteW,
              output logic [1:0] Forward);
  always_comb
    if      ((RsE == RdM) & RegWriteM & (RsE != 0)) Forward = 2'b10;
    else if ((RsE == RdW) & RegWriteW & (RsE != 0)) Forward = 2'b01;
    else                                            Forward = 2'b00;
endmodule

module fwdmux(input  logic [1:0]  Forward,
              input  logic [31:0] RD, ResultW, ALUResultM,
              output logic [31:0] Src);
  always_comb
    case (Forward)
      2'b01:   Src = ResultW;
      2'b10:   Src = ALUResultM;
      default: Src = RD;
    endcase
endmodule

module fwd_unit(input  logic [4:0]  Rs1E, Rs2E, RdM, RdW,
                input  logic        RegWriteM, RegWriteW,
                input  logic [31:0] RD1E, RD2E, ALUResultM, ResultW,
                output logic [31:0] SrcAE, WriteDataE);
  assign SrcAE = RD1E;
  assign WriteDataE = RD2E;
endmodule
~~~
~~~check
logic [4:0] Rs1E, Rs2E, RdM, RdW; logic RegWriteM, RegWriteW;
logic [31:0] RD1E, RD2E, ALUResultM, ResultW, SrcAE, WriteDataE;
fwd_unit dut(.Rs1E(Rs1E), .Rs2E(Rs2E), .RdM(RdM), .RdW(RdW), .RegWriteM(RegWriteM), .RegWriteW(RegWriteW),
             .RD1E(RD1E), .RD2E(RD2E), .ALUResultM(ALUResultM), .ResultW(ResultW), .SrcAE(SrcAE), .WriteDataE(WriteDataE));
initial begin
  // Lecture 21, cycle 4: sub s2,s8,s3 in E, add s8 in M
  Rs1E = 24; Rs2E = 19; RdM = 24; RegWriteM = 1; RdW = 0; RegWriteW = 0;
  RD1E = 1; RD2E = 2; ALUResultM = 12; ResultW = 32'h77;
  #1 `CHECK("cycle 4, sub s2,s8,s3: SrcAE = s8 from M", SrcAE, 32'd12)
     `CHECK("cycle 4, sub s2,s8,s3: WriteDataE = s3 from the register file", WriteDataE, 32'd2)
  // cycle 5: or s9,t6,s8 in E, sub s2 in M, add s8 in W
  Rs1E = 31; Rs2E = 24; RdM = 18; RdW = 24; RegWriteW = 1;
  RD1E = 8; RD2E = 1; ALUResultM = 10; ResultW = 12;
  #1 `CHECK("cycle 5, or s9,t6,s8: SrcAE = t6 from the register file", SrcAE, 32'd8)
     `CHECK("cycle 5, or s9,t6,s8: WriteDataE = s8 from W", WriteDataE, 32'd12)
  // cycle 6: and s7,s8,t2 in E, or s9 in M, sub s2 in W
  Rs1E = 24; Rs2E = 7; RdM = 25; RdW = 18;
  RD1E = 12; RD2E = 6; ALUResultM = 12; ResultW = 10;
  #1 `CHECK("cycle 6, and s7,s8,t2: SrcAE = s8 from the register file", SrcAE, 32'd12)
     `CHECK("cycle 6, and s7,s8,t2: WriteDataE = t2", WriteDataE, 32'd6)
  // add s1,s1,s1 in E, addi s1 in M: both sources forwarded
  Rs1E = 9; Rs2E = 9; RdM = 9; RdW = 0; RegWriteW = 0;
  RD1E = 0; RD2E = 0; ALUResultM = 5; ResultW = 32'h99;
  #1 `CHECK("add s1,s1,s1 after addi s1,zero,5: SrcAE", SrcAE, 32'd5)
     `CHECK("add s1,s1,s1 after addi s1,zero,5: WriteDataE", WriteDataE, 32'd5)
  // sub s2,s1,s3 in E, add s1 in M (10), addi s1 in W (5)
  Rs1E = 9; Rs2E = 19; RdM = 9; RdW = 9; RegWriteW = 1;
  RD1E = 0; RD2E = 4; ALUResultM = 10; ResultW = 5;
  #1 `CHECK("sub s2,s1,s3: s1 in M (10) and W (5), M wins", SrcAE, 32'd10)
  // sub s2,zero,s3 in E, add zero,s4,s5 in M
  Rs1E = 0; Rs2E = 19; RdM = 0; RdW = 0; RegWriteM = 1; RegWriteW = 1;
  RD1E = 0; RD2E = 2; ALUResultM = 12; ResultW = 12;
  #1 `CHECK("sub s2,zero,s3 after add zero,s4,s5: x0 stays 0", SrcAE, 32'd0)
  // sub t1,t0,s3 in E, sw (bits 11:7 = 5) in M, beq (bits 11:7 = 5) in W: neither writes t0
  Rs1E = 5; Rs2E = 19; RdM = 5; RdW = 5; RegWriteM = 0; RegWriteW = 0;
  RD1E = 3; RD2E = 2; ALUResultM = 32'h00002000; ResultW = 32'h1;
  #1 `CHECK("sub t1,t0,s3 with sw in M and beq in W (RegWrite 0): t0 from the register file", SrcAE, 32'd3)
  $finish;
end
~~~
~~~solution
module fwdsel(input  logic [4:0] RsE, RdM, RdW,
              input  logic       RegWriteM, RegWriteW,
              output logic [1:0] Forward);
  always_comb
    if      ((RsE == RdM) & RegWriteM & (RsE != 0)) Forward = 2'b10;
    else if ((RsE == RdW) & RegWriteW & (RsE != 0)) Forward = 2'b01;
    else                                            Forward = 2'b00;
endmodule

module fwdmux(input  logic [1:0]  Forward,
              input  logic [31:0] RD, ResultW, ALUResultM,
              output logic [31:0] Src);
  always_comb
    case (Forward)
      2'b01:   Src = ResultW;
      2'b10:   Src = ALUResultM;
      default: Src = RD;
    endcase
endmodule

module fwd_unit(input  logic [4:0]  Rs1E, Rs2E, RdM, RdW,
                input  logic        RegWriteM, RegWriteW,
                input  logic [31:0] RD1E, RD2E, ALUResultM, ResultW,
                output logic [31:0] SrcAE, WriteDataE);
  logic [1:0] ForwardAE, ForwardBE;
  fwdsel sa(.RsE(Rs1E), .RdM(RdM), .RdW(RdW), .RegWriteM(RegWriteM), .RegWriteW(RegWriteW), .Forward(ForwardAE));
  fwdsel sb(.RsE(Rs2E), .RdM(RdM), .RdW(RdW), .RegWriteM(RegWriteM), .RegWriteW(RegWriteW), .Forward(ForwardBE));
  fwdmux ma(.Forward(ForwardAE), .RD(RD1E), .ResultW(ResultW), .ALUResultM(ALUResultM), .Src(SrcAE));
  fwdmux mb(.Forward(ForwardBE), .RD(RD2E), .ResultW(ResultW), .ALUResultM(ALUResultM), .Src(WriteDataE));
endmodule
~~~
```

Forwarding fixes every hazard where the writer is an ALU instruction, with no lost cycles. It can't fix one case: a value that doesn't exist yet. [The lw stall](#/m7-haz-3) is that case.

## Recap

- An ALU result exists from the end of Execute. It then rides the pipeline: on ALUResultM during the next cycle, on ResultW the cycle after. Forwarding takes it from there, so nothing travels back in time.
- Two 3-input muxes in Execute choose each ALU source: 00 the register file value, 01 ResultW (from Writeback), 10 ALUResultM (from Memory).
- Forward from Memory if `Rs1E == RdM` and RegWriteM and `Rs1E != 0`; otherwise from Writeback with the same test on RdW; otherwise use the register file. B is the same with Rs2E.
- Memory is checked first because it holds the newer instruction. RegWrite stops `sw` and `beq` from being forwarded. The x0 rule is needed because the forwarding wires bypass the register file.
- A writer three or more instructions ahead needs no forwarding: the half-cycle register file already has the value.
