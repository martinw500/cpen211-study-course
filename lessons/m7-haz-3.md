# The lw stall

```video
V8YFDHft8XA | 1 3 5 Load use Data Hazard · Prof. Dr. Ben H. Juurlink · 10 min
```

By the end of this lesson you can explain why the instruction right after a `lw` that uses its result must wait one cycle, show which pipeline registers hold and which one clears, and count the cycles a program loses to these stalls.

The video may use MIPS, an older cousin of RISC-V with different register names; the idea is exactly the same.

[Forwarding](#/m7-haz-2) fixed every hazard whose writer is an ALU instruction, because the result exists at the end of Execute. A load is different. Here is the program from Lecture 21 (Nov 24), with values this lesson picks:

```text
 program   lw s7, 40(s5)     and s8, s7, t3     or t2, s6, s7     sub s3, s7, s2
 before    s5 (x21) = 0x00002000    memory word at 0x00002028 = 9
           t3 (x28) = 12    s6 (x22) = 16    s2 (x18) = 4    s7 (x23) = 0 (old)
 after     s7 = 9    s8 = 9 & 12 = 8    t2 = 16 | 9 = 25    s3 = 9 - 4 = 5
           one cycle longer than with no hazard
```

## Step 1: A value that doesn't exist yet

`lw` computes its address in Execute (0x2000 + 40 = 0x2028) and reads the data memory in Memory. The memory needs most of a cycle (200 ps in the slides' numbers) before the 9 is on `ReadDataM`. So the 9 first exists near the **end** of cycle 4.

| cycle: | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |  |
|---|---|---|---|---|---|---|---|---|---|
| lw  s7, 40(s5) | F | D | E | M | W |  |  |  | 9 appears at the END of cycle 4 |
| and s8, s7, t3 |  | F | D | E | M | W |  |  | needs s7 at the START of cycle 4   trouble |
| or  t2, s6, s7 |  |  | F | D | E | M | W |  | cycle 5: lw in W, forward 01: fine |
| sub s3, s7, s2 |  |  |  | F | D | E | M | W | cycle 5: reads x23 = 9 (half-cycle): fine |

`and`'s ALU runs during cycle 4, at the same time as the memory read. A forward from Memory would hand it `ALUResultM`, which for a `lw` is the address 0x2028, not the data. The lecture: "there's just no way to forward it. It would have to go back in time." The textbook says `lw` has a two-cycle latency: a dependent instruction can use its result only two instructions later.

```quiz
For `add s7, s5, s6` followed by `and s8, s7, t3`, forwarding from Memory works with no lost cycle. Why doesn't the same work for `lw s7, 40(s5)` followed by the same `and`?

- [ ] It does work: ForwardAE = 10 sends the loaded 9 from the Memory stage into `and`'s ALU. :: In cycle 4 the Memory stage holds the address 0x2028 on ALUResultM. The 9 is still being read.
- [ ] A load's result can only come from the register file, because memory data never goes on the forwarding wires. :: It can be forwarded, from Writeback (01), one cycle later. The problem is only the timing.
- [x] An `add` has its sum at the end of Execute; a `lw` has its data only at the end of Memory, a cycle later.
- [ ] Loads take two cycles in the Memory stage, so the data arrives at the end of cycle 5 and must wait for Writeback. :: The memory returns its data within one cycle, at the end of cycle 4.

> An ALU instruction's result exists one stage earlier than a load's. In cycle 4, `and` needs s7 at its ALU at the same moment the memory is still reading it. No wire holds the 9 yet, so no mux can pick it. The `and` must start Execute one cycle later.
```

So with forwarding, only one case still costs a cycle: a load followed straight away by an instruction that reads its result. Without forwarding ([Data hazards](#/m7-haz-1)) every dependency at distance 1 or 2 cost cycles. Mixing up the two rules is the most common counting mistake.

```text
                      writer is an ALU instruction      writer is a lw
 no forwarding        distance 1: 2,  distance 2: 1     distance 1: 2,  distance 2: 1
 with forwarding      always 0                          distance 1: 1,  distance 2 or more: 0
```

```code
title: How many cycles does the reader wait?
lang: c
hint: Press Check. The starter uses the no-forwarding rule even when forwarding is on.
hint: With forwarding, only a load at distance 1 costs a cycle. Without forwarding, the reader waits `3 - dist` cycles if that is positive, whatever the writer is.
hint: `if (forwarding) return is_load && dist == 1; return dist >= 3 ? 0 : 3 - dist;`
Write `int wait_cycles(int forwarding, int is_load, int dist)`: how many cycles an instruction must wait because it reads a register written by the instruction `dist` places before it. `forwarding` is 1 if the processor has forwarding. `is_load` is 1 if the writer is a `lw`. The register file always has the half-cycle trick.

~~~starter
int wait_cycles(int forwarding, int is_load, int dist) {
  return dist >= 3 ? 0 : 3 - dist;
}
~~~
~~~check
CHECK("no forwarding, add then a reader at dist 1", 2, wait_cycles(0, 0, 1));
CHECK("no forwarding, lw then a reader at dist 1", 2, wait_cycles(0, 1, 1));
CHECK("no forwarding, add then a reader at dist 2", 1, wait_cycles(0, 0, 2));
CHECK("no forwarding, dist 3", 0, wait_cycles(0, 1, 3));
CHECK("forwarding, add then a reader at dist 1", 0, wait_cycles(1, 0, 1));
CHECK("forwarding, lw then a reader at dist 1 (the lw stall)", 1, wait_cycles(1, 1, 1));
CHECK("forwarding, lw then a reader at dist 2 (forward from W)", 0, wait_cycles(1, 1, 2));
CHECK("forwarding, add then a reader at dist 2", 0, wait_cycles(1, 0, 2));
~~~
~~~solution
int wait_cycles(int forwarding, int is_load, int dist) {
  if (forwarding)
    return is_load && dist == 1;
  return dist >= 3 ? 0 : 3 - dist;
}
~~~
```

## Step 2: Hold F and D, clear E

The fix is a **stall**: keep `and` in Decode for one extra cycle. Then it starts Execute in cycle 5, when `lw` is in Writeback and the 9 is on `ResultW`, and forwarding (ForwardAE = 01) delivers it.

| cycle: | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
|---|---|---|---|---|---|---|---|---|---|
| lw  s7, 40(s5) | F | D | E | M | W |  |  |  |  |
| and s8, s7, t3 |  | F | D | D | E | M | W |  | stalled in D; cycle 5: s7 = 9 from W (01) |
| or  t2, s6, s7 |  |  | F | F | D | E | M | W | stalled in F; cycle 5: reads x23 = 9 in D (half-cycle) |
| sub s3, s7, s2 |  |  |  |  | F | D | E | M | W |
| (bubble) |  |  |  | E | M | W |  |  | cycle 4: Execute holds a "nop" |

Three pipeline registers do three different things at the edge that ends cycle 3:

- **The PC holds** (StallF = 1, so its enable is 0): `or` is fetched again in cycle 4.
- **The Fetch/Decode register holds** (StallD = 1): `and` stays in Decode.
- **The Decode/Execute register clears** (FlushE = 1): Execute gets all zeros in cycle 4. Zero control signals mean RegWrite = 0 and MemWrite = 0, so this **bubble** changes nothing as it moves through M and W, like a `nop`.

Everything after Execute moves on as normal, so `lw` reaches Memory on time. In [Pipeline registers](#/m7-pipe-2) `flopenrc` got exactly these two controls: an enable for holding and a clear for flushing.

Why clear E instead of holding it too? The lecture: "If we just hold this value it's just going to repeat that instruction." The Decode/Execute register holds `lw`'s signals at that moment, so holding it would run `lw` a second time. Letting it load as normal would be just as bad: `and` would enter Execute with the stale s7 *and* stay in Decode, so it would run twice.

```quiz
During a `lw` stall, what goes wrong if the Decode/Execute register is held (enable 0) instead of cleared?

- [ ] Nothing, because holding and clearing both stop the `and` from entering Execute too early. :: The `and` is stopped either way, but holding keeps the `lw`'s signals in Execute for another cycle.
- [x] The `lw` stays in Execute as well, so it runs twice and goes down the pipeline a second time.
- [ ] The `and` leaves Decode anyway, because only the Fetch/Decode register controls what stays in Decode. :: StallD holds the Fetch/Decode register, which keeps `and` in Decode. That part works.
- [ ] The `or` is lost, because a held Execute register stops the PC from holding as well. :: The PC has its own enable, StallF. Holding Execute doesn't change it.

> The register in front of Execute holds the `lw`'s control signals during cycle 3. Holding it means Execute sees the `lw` again in cycle 4, and a second copy flows into Memory and Writeback. Clearing it puts zeros there instead: a bubble with RegWrite = 0 and MemWrite = 0 that does nothing.
```

The code below tracks only the address of the instruction in each stage, with 0 standing for a bubble (no instruction lives at address 0 in these tests). The check plays the hazard unit: it raises StallF, StallD and FlushE during cycle 3, while `lw` (at 0x10) is in Execute and `and` (at 0x14) is in Decode.

```code
title: Stall the front, bubble the middle
lang: sv
hint: Press Check. The starter moves every stage on at every edge, so in cycle 4 `and` has already left Decode.
hint: The PC moves on only if `!StallF`. The Decode register loads only if `!StallD`. The Execute register loads 0 when `FlushE`, otherwise PCD. Memory always loads.
hint: `if (!StallF) PCF <= PCF + 8'd4; if (!StallD) PCD <= PCF; if (FlushE) PCE <= 8'h00; else PCE <= PCD; PCM <= PCE;`
Finish `stallpipe`. `PCF`, `PCD`, `PCE` and `PCM` hold the address of the instruction in Fetch, Decode, Execute and Memory. After reset, Fetch is at 0x10 and the other stages hold bubbles (0).

~~~starter
module stallpipe(input  logic       clk, reset, StallF, StallD, FlushE,
                 output logic [7:0] PCF, PCD, PCE, PCM);
  always_ff @(posedge clk)
    if (reset) begin
      PCF <= 8'h10; PCD <= 8'h00; PCE <= 8'h00; PCM <= 8'h00;
    end else begin
      PCF <= PCF + 8'd4;
      PCD <= PCF;
      PCE <= PCD;
      PCM <= PCE;
    end
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, StallF, StallD, FlushE; logic [7:0] PCF, PCD, PCE, PCM;
stallpipe dut(.clk(clk), .reset(reset), .StallF(StallF), .StallD(StallD), .FlushE(FlushE),
              .PCF(PCF), .PCD(PCD), .PCE(PCE), .PCM(PCM));
initial begin
  reset = 1; StallF = 0; StallD = 0; FlushE = 0;
  @(posedge clk); #1 reset = 0;
  `CHECK("cycle 1: lw (0x10) in F", PCF, 8'h10)
  @(posedge clk); #1
  `CHECK("cycle 2: and (0x14) in F", PCF, 8'h14)
  `CHECK("cycle 2: lw in D", PCD, 8'h10)
  @(posedge clk); #1
  `CHECK("cycle 3: lw in E", PCE, 8'h10)
  `CHECK("cycle 3: and in D", PCD, 8'h14)
  StallF = 1; StallD = 1; FlushE = 1;      // the hazard unit sees the lw-use pair
  @(posedge clk); #1 StallF = 0; StallD = 0; FlushE = 0;
  `CHECK("cycle 4: or (0x18) still in F (StallF)", PCF, 8'h18)
  `CHECK("cycle 4: and still in D (StallD)", PCD, 8'h14)
  `CHECK("cycle 4: bubble in E (FlushE)", PCE, 8'h00)
  `CHECK("cycle 4: lw moved on to M", PCM, 8'h10)
  @(posedge clk); #1
  `CHECK("cycle 5: sub (0x1C) in F", PCF, 8'h1C)
  `CHECK("cycle 5: or in D", PCD, 8'h18)
  `CHECK("cycle 5: and in E", PCE, 8'h14)
  `CHECK("cycle 5: bubble in M", PCM, 8'h00)
  @(posedge clk); #1
  `CHECK("cycle 6: or in E", PCE, 8'h18)
  `CHECK("cycle 6: and in M", PCM, 8'h14)
  $finish;
end
~~~
~~~solution
module stallpipe(input  logic       clk, reset, StallF, StallD, FlushE,
                 output logic [7:0] PCF, PCD, PCE, PCM);
  always_ff @(posedge clk)
    if (reset) begin
      PCF <= 8'h10; PCD <= 8'h00; PCE <= 8'h00; PCM <= 8'h00;
    end else begin
      if (!StallF) PCF <= PCF + 8'd4;   // hold the PC
      if (!StallD) PCD <= PCF;          // hold Decode
      if (FlushE)  PCE <= 8'h00;        // bubble into Execute
      else         PCE <= PCD;
      PCM <= PCE;                       // the rest moves on
    end
endmodule
~~~
```

## Step 3: When to stall

The hazard unit must raise the stall in cycle 3, while `and` is still in Decode and `lw` is in Execute, so the registers react at the edge that ends cycle 3. Slide 29:

```text
 lwStall = ((Rs1D == RdE) | (Rs2D == RdE)) & ResultSrcE0
 StallF = StallD = FlushE = lwStall
```

The first part asks "does the Decode instruction read what the Execute instruction writes?" The second part asks "is the Execute instruction a load?" ResultSrc chooses what gets written back, and its codes are 00 ALUResult, 01 ReadData, 10 PCPlus4 (from [Adding addi and jal](#/m7-ctrl-3)). Only `lw` uses 01, so bit 0 of ResultSrcE is 1 exactly when a load is in Execute. One wire, no extra decoder.

```text
 cycle 3: and s8, s7, t3 in D    Rs1D = 23, Rs2D = 28
          lw  s7, 40(s5) in E    RdE = 23, ResultSrcE = 01
          (23 == 23) | (28 == 23) = 1,   ResultSrcE0 = 1   ->   lwStall = 1
```

The textbook notes that this can stall when it doesn't need to: an I-type instruction has immediate bits where Rs2D would be, and they may match RdE by accident. That costs a cycle now and then but never gives a wrong result, so the simple logic stays.

```quiz
In the slides' program, the stall lasts one cycle. In cycle 4, `and` is still in Decode and still reads s7. Why isn't lwStall 1 again in cycle 4?

- [x] Execute now holds the bubble: ResultSrcE = 00 and RdE = 0, so nothing matches.
- [ ] The hazard unit counts one cycle after each stall and then turns itself off for a cycle. :: The hazard unit is combinational logic with no memory. It only looks at the current D and E.
- [ ] In cycle 4 the `lw` is in Writeback, so `and` can read s7 from the register file at once. :: In cycle 4 the `lw` is in Memory. It reaches Writeback in cycle 5.
- [ ] StallD holds Rs1D at 0 during a stall, so the comparison with RdE fails on purpose. :: StallD holds `and` in Decode unchanged, so Rs1D is still 23.

> FlushE cleared the Execute register, so in cycle 4 Execute holds zeros: RdE = 0 and ResultSrcE = 00. The comparison and the load test both fail, lwStall drops to 0, and at the next edge `and` moves into Execute. There the forwarding logic sees the `lw` in Writeback and sets ForwardAE = 01.
```

```code
title: The lw stall logic
lang: sv
hint: Press Check. The starter stalls whenever any instruction in Execute writes a register the Decode instruction reads. Forwarding already handles ALU writers.
hint: Use bit 0 of ResultSrcE as "a load is in Execute", not RegWriteE. Compare both Rs1D and Rs2D with RdE. All three outputs are lwStall.
hint: `assign lwStall = ((Rs1D == RdE) | (Rs2D == RdE)) & ResultSrcE[0];` then `assign StallF = lwStall;` and the same for StallD and FlushE.
Write `lwstall_unit`. Every signal of the Execute instruction that you might want is wired in; decide which ones matter.

~~~starter
module lwstall_unit(input  logic [4:0] Rs1D, Rs2D, RdE,
                    input  logic [1:0] ResultSrcE,
                    input  logic       RegWriteE,
                    output logic       StallF, StallD, FlushE);
  logic lwStall;
  assign lwStall = ((Rs1D == RdE) | (Rs2D == RdE)) & RegWriteE;
  assign StallF = lwStall;
  assign StallD = lwStall;
  assign FlushE = lwStall;
endmodule
~~~
~~~check
logic [4:0] Rs1D, Rs2D, RdE; logic [1:0] ResultSrcE; logic RegWriteE, StallF, StallD, FlushE;
lwstall_unit dut(.Rs1D(Rs1D), .Rs2D(Rs2D), .RdE(RdE), .ResultSrcE(ResultSrcE), .RegWriteE(RegWriteE),
                 .StallF(StallF), .StallD(StallD), .FlushE(FlushE));
initial begin
  Rs1D = 23; Rs2D = 28; RdE = 23; ResultSrcE = 2'b01; RegWriteE = 1;
  #1 `CHECK("cycle 3: and s8,s7,t3 in D, lw s7 in E: StallF", StallF, 1'b1)
     `CHECK("cycle 3: and s8,s7,t3 in D, lw s7 in E: StallD", StallD, 1'b1)
     `CHECK("cycle 3: and s8,s7,t3 in D, lw s7 in E: FlushE", FlushE, 1'b1)
  Rs1D = 28; Rs2D = 23;
  #1 `CHECK("add s8,t3,s7 in D (s7 is rs2), lw s7 in E", StallD, 1'b1)
  Rs1D = 22; Rs2D = 20;
  #1 `CHECK("or t2,s6,s4 in D, lw s7 in E: independent", StallD, 1'b0)
  Rs1D = 23; Rs2D = 28; ResultSrcE = 2'b00;
  #1 `CHECK("and s8,s7,t3 in D, add s7 in E: forwarding handles it", StallD, 1'b0)
     `CHECK("and s8,s7,t3 in D, add s7 in E: no bubble", FlushE, 1'b0)
  Rs1D = 1; Rs2D = 0; RdE = 1; ResultSrcE = 2'b10;
  #1 `CHECK("reader of ra in D, jal ra in E (ResultSrc 10)", StallF, 1'b0)
  Rs1D = 0; Rs2D = 0; RdE = 0; ResultSrcE = 2'b00; RegWriteE = 0;
  #1 `CHECK("cycle 4: and in D, bubble in E", StallD, 1'b0)
  $finish;
end
~~~
~~~solution
module lwstall_unit(input  logic [4:0] Rs1D, Rs2D, RdE,
                    input  logic [1:0] ResultSrcE,
                    input  logic       RegWriteE,
                    output logic       StallF, StallD, FlushE);
  logic lwStall;
  assign lwStall = ((Rs1D == RdE) | (Rs2D == RdE)) & ResultSrcE[0];   // ResultSrcE0: a load is in E
  assign StallF = lwStall;
  assign StallD = lwStall;
  assign FlushE = lwStall;
endmodule
~~~
```

## Step 4: Put it together

With forwarding, the cycles a program needs to **issue** (start) all its instructions are one per instruction, plus one for every load that is followed straight away by a reader of its result. From DDCA Exercise 7.31, the program is:

```asm
addi s1, zero, 52      # s1 = 52
addi s0, s1, -4        # s0 = s1 - 4 = 48
lw   s3, 16(s0)        # s3 = memory[64]
sw   s3, 20(s0)        # memory[68] = s3
xor  s2, s0, s3        # s2 = s0 ^ s3
or   s2, s2, s3        # s2 = s2 | s3
```

| cycle: | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 |  |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| addi s1, zero, 52 | F | D | E | M | W |  |  |  |  |  |  |  |
| addi s0, s1, -4 |  | F | D | E | M | W |  |  |  |  |  | s1 from M (ForwardAE 10) |
| lw   s3, 16(s0) |  |  | F | D | E | M | W |  |  |  |  | s0 from M (ForwardAE 10) |
| sw   s3, 20(s0) |  |  |  | F | D | D | E | M | W |  |  | stall; s3 from W (ForwardBE 01) |
| xor  s2, s0, s3 |  |  |  |  | F | F | D | E | M | W |  |  |
| or   s2, s2, s3 |  |  |  |  |  |  | F | D | E | M | W | s2 from M (ForwardAE 10) |

The `sw` needs s3 as the data to store, its rs2, so `Rs2D == RdE` triggers the stall. Every other dependency is covered by forwarding or by the register file.

```quiz
From DDCA Exercise 7.34 and 7.35. Exercise 7.34 asks: "How many cycles are required for the pipelined RISC-V processor to issue all of the instructions for the program in Exercise 7.30? What is the CPI of the processor on this program?" Exercise 7.35: "Repeat Exercise 7.34 for the instructions of the program in Exercise 7.31." For the Exercise 7.31 program above, how many cycles does it take to issue all the instructions? Type a number.

= 7
hint: 6 instructions, plus one cycle for each load followed at once by a reader of its result.
hint: Only the `lw s3` / `sw s3` pair stalls.

> 6 instructions plus 1 stall = 7 cycles, so the CPI is 7 / 6 = 1.17 (the textbook's answer). Without forwarding the same program would need many nops: `addi s0` reads s1 at distance 1, `lw` reads s0 at distance 1, and so on.
```

```code
title: Cycles to issue a program with forwarding
lang: c
hint: Press Check. The starter counts no stalls, so a lw-use pair costs nothing.
hint: Only the instruction right after a load can stall. For each i from 1, check whether instruction i-1 is a load (`is_load[i-1]`), writes a register (`rd[i-1] != 0`), and instruction i reads it as `rs1[i]` or `rs2[i]`.
hint: `int stalls = 0; for (int i = 1; i < n; i++) if (is_load[i-1] && rd[i-1] != 0 && (rs1[i] == rd[i-1] || rs2[i] == rd[i-1])) stalls++; return n + stalls;`
Write `int issue_cycles(int n, const int rd[], const int rs1[], const int rs2[], const int is_load[])`: the cycles needed to issue `n` instructions on the pipelined processor with forwarding and the lw stall. As before, `rd[i]` is 0 for an instruction that writes no register, and an unused source is 0.

~~~starter
int issue_cycles(int n, const int rd[], const int rs1[], const int rs2[], const int is_load[]) {
  return n;
}
~~~
~~~check
// Exercise 7.31: addi s1 / addi s0,s1 / lw s3,16(s0) / sw s3,20(s0) / xor s2,s0,s3 / or s2,s2,s3
int rdA[] = {9, 8, 19, 0, 18, 18}, s1A[] = {0, 9, 8, 8, 8, 18}, s2A[] = {0, 0, 0, 19, 19, 19}, ldA[] = {0, 0, 1, 0, 0, 0};
CHECK("Exercise 7.31 (sw reads s3 as rs2 right after lw s3)", 7, issue_cycles(6, rdA, s1A, s2A, ldA));
// Exercise 7.30: addi s1 / lw s2,25(s1) / lw s5,16(s2) / add s3,s2,s5 / or s4,s3,t4 / and s2,s3,s4
int rdB[] = {9, 18, 21, 19, 20, 18}, s1B[] = {0, 9, 18, 18, 19, 19}, s2B[] = {0, 0, 0, 21, 29, 20}, ldB[] = {0, 1, 1, 0, 0, 0};
CHECK("Exercise 7.30 (two lw-use pairs)", 8, issue_cycles(6, rdB, s1B, s2B, ldB));
// Lecture 21: lw s7,40(s5) / and s8,s7,t3 / or t2,s6,s7 / sub s3,s7,s2
int rdC[] = {23, 24, 7, 19}, s1C[] = {21, 23, 22, 23}, s2C[] = {0, 28, 23, 18}, ldC[] = {1, 0, 0, 0};
CHECK("Lecture 21 lw program", 5, issue_cycles(4, rdC, s1C, s2C, ldC));
// Lecture 21: add s8,s4,s5 / sub s2,s8,s3 / or s9,t6,s8 / and s7,s8,t2 (all forwarded)
int rdD[] = {24, 18, 25, 23}, s1D[] = {20, 24, 31, 24}, s2D[] = {21, 19, 24, 7}, ldD[] = {0, 0, 0, 0};
CHECK("Lecture 21 add program: forwarding, no stalls", 4, issue_cycles(4, rdD, s1D, s2D, ldD));
// lw t0,0(a0) / addi t1,t2,1 / add t3,t0,t1  (the reader is two after the load)
int rdE[] = {5, 6, 28}, s1E[] = {10, 7, 5}, s2E[] = {0, 0, 6}, ldE[] = {1, 0, 0};
CHECK("lw t0, then an independent addi, then a reader of t0", 3, issue_cycles(3, rdE, s1E, s2E, ldE));
~~~
~~~solution
int issue_cycles(int n, const int rd[], const int rs1[], const int rs2[], const int is_load[]) {
  int stalls = 0;
  for (int i = 1; i < n; i++)
    if (is_load[i-1] && rd[i-1] != 0 && (rs1[i] == rd[i-1] || rs2[i] == rd[i-1]))
      stalls++;
  return n + stalls;
}
~~~
```

The next lesson, [Control hazards: flushing](#/m7-haz-4), uses the same clear input for a different reason: throwing away instructions fetched after a taken branch.

## Recap

- A `lw` has its data only at the end of Memory, so the very next instruction can't get it by forwarding: it would need the value one cycle before it exists.
- The fix is a one-cycle stall: the PC and the Fetch/Decode register hold (StallF, StallD), and the Decode/Execute register clears (FlushE), sending a bubble down the pipeline. After the stall the value is forwarded from Writeback (01).
- E is cleared, not held: holding would run the `lw` twice, and loading would run the dependent instruction twice.
- `lwStall = ((Rs1D == RdE) | (Rs2D == RdE)) & ResultSrcE0`. ResultSrc bit 0 is 1 only for a load.
- With forwarding, a program needs one cycle per instruction plus one per lw-use pair. Exercise 7.31: 7 cycles for 6 instructions, CPI 1.17.
