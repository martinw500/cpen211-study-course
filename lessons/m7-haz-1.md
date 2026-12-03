# Data hazards

```video
zuegcg6ZSFQ | DDCA Ch7 - Part 14: Pipelined Processor Data Hazards · Sarah Harris · 14 min
```

By the end of this lesson you can look at a pipeline diagram and say which instructions read a register too early, and fix the program before it runs by adding nops or by moving instructions around.

A **hazard** happens when an instruction needs something that an earlier instruction, still inside the pipeline, has not produced yet. The slides name two kinds. A **data hazard** is a register value that has not been written back yet. A **control hazard** is a next instruction that has not been decided yet, because of a branch ([Control hazards: flushing](#/m7-haz-4)). This lesson and the next three deal with data hazards. This lesson uses no extra hardware at all: only the program changes.

Here is the program from Lecture 21 (Nov 24). The lecture gave no register values, so this lesson picks some:

```text
 program      add s8, s4, s5      sub s2, s8, s3      or s9, t6, s8      and s7, s8, t2
 before       s4 (x20) = 5    s5 (x21) = 7    s8 (x24) = 1 (an old value)
              s3 (x19) = 2    t6 (x31) = 8    t2 (x7) = 6
 meant        s8 = 12         s2 = 12 - 2 = 10     s9 = 8 | 12 = 12     s7 = 12 & 6 = 4
 the pipeline s8 = 12         s2 =  1 - 2 = -1     s9 = 8 |  1 =  9     s7 = 4 (right, see Step 2)
```

## Step 1: Who reads s8 too early?

In [Overlapping instructions](#/m7-pipe-1) a new instruction entered the pipeline every cycle. Two stages touch the register file: Decode (D) reads rs1 and rs2, and Writeback (W) writes rd. They are four cycles apart:

```text
 cycle:            1   2   3   4   5   6   7   8
 add s8, s4, s5    F   D   E   M   W                  writes s8 (x24) in cycle 5
 sub s2, s8, s3        F   D   E   M   W              reads  s8 in cycle 3   too early
 or  s9, t6, s8            F   D   E   M   W          reads  s8 in cycle 4   too early
 and s7, s8, t2                F   D   E   M   W      reads  s8 in cycle 5   the same cycle as the write
```

What is on the wires in cycle 3? `sub` is in D, so its rs1 field, 11000 (24), sits on the register file's read address `asel` (A1). The flip-flops of x24 still hold 1, so `qa` (RD1) shows 1. At that very moment `add` is in Execute, and the ALU is only now working out 5 + 7 = 12. At the edge that ends cycle 3, `sub` carries the 1 into the next pipeline register. Nothing later corrects it, so `sub` computes 1 - 2 = -1.

This is a **read after write (RAW) hazard**: a later instruction reads a register before an earlier instruction has written it. The lecture: "The problem is, when I read a register that was written to one, 2 or 3 clock cycles earlier."

```quiz
A program starts with `addi t0, zero, 9`, fetched in cycle 1, followed straight away by `add t1, t0, t0`. In which cycle does the `add` read t0, and in which cycle does the `addi` write it? Type the two cycle numbers, read first, with a space between them.

= 3 5
= 3, 5
hint: The `add` is fetched in cycle 2. Its Decode stage, where it reads registers, comes one cycle later.
hint: The `addi` is fetched in cycle 1 and writes in its fifth stage, Writeback.

> The `add` is fetched in cycle 2 and reads t0 in Decode in cycle 3. The `addi` writes t0 in Writeback in cycle 5, two cycles later. So the `add` gets t0's old value, not 9. The very next instruction always reads two cycles before the write.
```

To spot a hazard, the hardware (or a compiler) compares register numbers: the reader's rs1 and rs2 against the writer's rd, five bits each. Two cases never count:

- The writer writes no register. `sw` and `beq` have RegWrite = 0. Their bits 11:7 hold immediate bits instead of an rd, and those can match by accident. `sw s3, 24(s4)` has 24 = 11000 in bits 11:7, the same bits as s8.
- The register is x0. Writing x0 changes nothing and reading it always gives 0 ([RISC-V registers and your first instructions](#/m5-rv-1)), so no value is ever waiting for x0.

```text
 writer add s8, s4, s5   rd = 24   RegWrite = 1
 reader sub s2, s8, s3   rs1 = 24  rs2 = 19     rs1 == rd, rd != 0, RegWrite = 1   ->  dep = 1
 writer sw  s3, 24(s4)   bits 11:7 = 24   RegWrite = 0                          ->  dep = 0 for any reader
```

```code
title: Does the reader depend on the writer?
lang: sv
hint: Press Check. The starter compares the numbers only, so it is fooled by `sw s3, 24(s4)` and by x0.
hint: Three things must all be true: one of the two sources matches rd, the writer has RegWrite = 1, and rd is not 0.
hint: `assign dep = ((rs1 == rd) | (rs2 == rd)) & RegWrite & (rd != 5'd0);`
Write `raw_dep`: `dep` is 1 when a reader with sources `rs1` and `rs2` reads the register that a writer with destination `rd` and enable `RegWrite` writes.

~~~starter
module raw_dep(input  logic [4:0] rd, rs1, rs2,
               input  logic       RegWrite,
               output logic       dep);
  assign dep = (rs1 == rd) | (rs2 == rd);
endmodule
~~~
~~~check
logic [4:0] rd, rs1, rs2; logic RegWrite, dep;
raw_dep dut(.rd(rd), .rs1(rs1), .rs2(rs2), .RegWrite(RegWrite), .dep(dep));
initial begin
  rd = 24; RegWrite = 1;
  rs1 = 24; rs2 = 19; #1 `CHECK("add s8,s4,s5 then sub s2,s8,s3 (rs1 = x24)", dep, 1'b1)
  rs1 = 31; rs2 = 24; #1 `CHECK("add s8,s4,s5 then or s9,t6,s8 (rs2 = x24)", dep, 1'b1)
  rs1 = 24; rs2 = 24; #1 `CHECK("add s8,s4,s5 then add s9,s8,s8 (both)", dep, 1'b1)
  rs1 = 20; rs2 = 21; #1 `CHECK("add s8,s4,s5 then add s10,s4,s5 (no x24)", dep, 1'b0)
  RegWrite = 0;
  rs1 = 24; rs2 = 19; #1 `CHECK("sw s3,24(s4) (bits 11:7 = 24, RegWrite 0) then sub s2,s8,s3", dep, 1'b0)
  rd = 0; RegWrite = 1;
  rs1 = 0; rs2 = 19; #1 `CHECK("add zero,s4,s5 then add s2,zero,s3 (x0)", dep, 1'b0)
  rs1 = 19; rs2 = 0; #1 `CHECK("add zero,s4,s5 then sub s2,s3,zero (x0)", dep, 1'b0)
  rd = 7;
  rs1 = 28; rs2 = 7; #1 `CHECK("lw t2,0(s0) then and s8,t3,t2 (rs2 = x7)", dep, 1'b1)
  $finish;
end
~~~
~~~solution
module raw_dep(input  logic [4:0] rd, rs1, rs2,
               input  logic       RegWrite,
               output logic       dep);
  assign dep = ((rs1 == rd) | (rs2 == rd)) & RegWrite & (rd != 5'd0);
endmodule
~~~
```

## Step 2: The half-cycle trick saves the third reader

`and` reads s8 in cycle 5, the same cycle `add` writes it. Whether it gets 1 or 12 depends on how the register file is built. In [Pipeline registers](#/m7-pipe-2) it writes on the *falling* edge, in the middle of the cycle, and its read port is just wires and a mux. So in cycle 5:

```text
 time         rising edge          falling edge                 rising edge
              (cycle 5 starts)     (middle of cycle 5)          (cycle 5 ends)
 clk          ‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾|______________________________|‾‾‾
 x24 (s8)     1                     12  (written here by add)
 and's qa     1                     12  (the read mux follows x24)
 D/E register                                                   captures 12
```

The only moment that matters for `and` is the edge at the end of cycle 5, when its value is copied into the next pipeline register. By then the read has settled on 12. The lecture calls this "a little trick. It is not a good trick in general, but it happens to work here."

So the rule, with no extra hardware: a reader gets the new value only if it is at least **3 instructions** after its writer. The next instruction (distance 1) and the one after it (distance 2) get the old value.

```quiz
Suppose the register file were built the other way round: it writes at the rising edge that *ends* the cycle, like `regbank` in [Register files](#/m4-mem-3), so a read in the same cycle sees the old value. Of `sub`, `or` and `and`, how many now read the old s8? Type a number.

= 3
hint: `and` reads in cycle 5. When would x24 change now?
hint: x24 changes only at the edge that ends cycle 5, after `and` has already captured its value.

> All 3. `sub` (cycle 3) and `or` (cycle 4) were too early anyway. `and` reads in cycle 5, but now x24 only changes at the edge that ends cycle 5, and that same edge captures `and`'s old value. A reader would have to be 4 instructions after its writer. The half-cycle trick moves the write half a cycle earlier, which saves exactly one instruction: the third one.
```

```code
title: Does it read the old value?
lang: c
hint: Press Check. The starter thinks only the very next instruction has a problem, but the one after it reads too early as well.
hint: With the half-cycle register file, distances 1 and 2 read the old value. Distance 3 or more reads the new one.
hint: `return dist <= 2;`
Write `int reads_old(int dist)`. An instruction reads a register written by the instruction `dist` places before it (`dist` = 1 is the very next instruction). Return 1 if it reads the old value, 0 if the new one. The register file writes in the first half of the cycle and reads in the second, and there is no other help.

~~~starter
int reads_old(int dist) {
  return dist == 1;
}
~~~
~~~check
CHECK("sub right after add (dist 1)", 1, reads_old(1));
CHECK("or two after add (dist 2)", 1, reads_old(2));
CHECK("and three after add (dist 3, same cycle as the write)", 0, reads_old(3));
CHECK("dist 4", 0, reads_old(4));
CHECK("dist 10", 0, reads_old(10));
~~~
~~~solution
int reads_old(int dist) {
  return dist <= 2;
}
~~~
```

## Step 3: Fix it with nops

The simplest fix is to push `sub` later until it reads in cycle 5. A **nop** ("no operation") is an instruction that changes nothing. In RISC-V it is the pseudoinstruction `nop`, which is really `addi x0, x0, 0` ([What the assembler really emits: pseudoinstructions](#/m5-enc-1)). Two nops after `add` move `sub` from distance 1 to distance 3:

```text
 cycle:            1   2   3   4   5   6   7   8   9  10
 add s8, s4, s5    F   D   E   M   W                       writes s8 in cycle 5
 nop                   F   D   E   M   W
 nop                       F   D   E   M   W
 sub s2, s8, s3                F   D   E   M   W           reads s8 in cycle 5: 12
 or  s9, t6, s8                    F   D   E   M   W       reads s8 in cycle 6: 12
```

`or` and `and` are now at distances 4 and 5, so they are fixed too. The cost: the program takes two extra cycles. The compiler, or the person writing assembly, has to count. The slides call this a fix "at compile time". 

Spotting where a nop is needed is a hardware question as well. When an instruction is in Decode, the instruction one ahead of it is in Execute (distance 1) and the one two ahead is in Memory (distance 2). The one three ahead is in Writeback, and the half-cycle trick covers it. A CPU can insert the nops itself when it sees a match. The lecture: "The CPU inserts them automatically upon detecting ... reading from the register that was written earlier. That's called a stall." [The lw stall](#/m7-haz-3) shows how the stages are held.

```quiz
How many nops must go between the first and the last instruction here? Type a number.

~~~asm
addi t0, zero, 5      # writes t0
xor  t2, t3, t4       # does not touch t0
add  t1, t0, t0       # reads t0
~~~

= 1
hint: How far after the `addi` is the `add`? Count the `xor`.
hint: The `add` is at distance 2. It needs distance 3.

> The `add` is two instructions after the `addi`, so it reads t0 one cycle before the write. One nop moves it to distance 3, where it reads in the same cycle as the write and gets 5. The `xor` already does the job of one nop, because it is a real instruction that doesn't use t0.
```

```code
title: Does Decode need a nop in front?
lang: sv
hint: Press Check. The starter only looks at the instruction in Execute, so it misses a writer two ahead, in Memory.
hint: Use one `raw_dep` for the Execute instruction and one for the Memory instruction, and OR their outputs. The Writeback instruction is covered by the half-cycle trick, so it never needs a nop.
hint: `raw_dep de(.rd(RdE), .rs1(Rs1D), .rs2(Rs2D), .RegWrite(RegWriteE), .dep(depE));` and the same for M, then `assign nop = depE | depM;`
Write `needs_nop`: `nop` is 1 when the instruction in Decode (sources `Rs1D`, `Rs2D`) would read a stale value without help. The destinations and RegWrite of the instructions in Execute, Memory and Writeback are all wired in; decide which ones matter. Your `raw_dep` is given.

~~~starter
module raw_dep(input  logic [4:0] rd, rs1, rs2,
               input  logic       RegWrite,
               output logic       dep);
  assign dep = ((rs1 == rd) | (rs2 == rd)) & RegWrite & (rd != 5'd0);
endmodule

module needs_nop(input  logic [4:0] Rs1D, Rs2D, RdE, RdM, RdW,
                 input  logic       RegWriteE, RegWriteM, RegWriteW,
                 output logic       nop);
  logic depE;
  raw_dep de(.rd(RdE), .rs1(Rs1D), .rs2(Rs2D), .RegWrite(RegWriteE), .dep(depE));
  assign nop = depE;
endmodule
~~~
~~~check
logic [4:0] Rs1D, Rs2D, RdE, RdM, RdW; logic RegWriteE, RegWriteM, RegWriteW, nop;
needs_nop dut(.Rs1D(Rs1D), .Rs2D(Rs2D), .RdE(RdE), .RdM(RdM), .RdW(RdW),
              .RegWriteE(RegWriteE), .RegWriteM(RegWriteM), .RegWriteW(RegWriteW), .nop(nop));
initial begin
  // cycle 3: sub s2,s8,s3 in D, add s8,s4,s5 in E
  Rs1D = 24; Rs2D = 19; RdE = 24; RegWriteE = 1; RdM = 0; RegWriteM = 0; RdW = 0; RegWriteW = 0;
  #1 `CHECK("cycle 3: sub s2,s8,s3 in D, add s8 in E", nop, 1'b1)
  // cycle 4 (no fix): or s9,t6,s8 in D, sub s2 in E, add s8 in M
  Rs1D = 31; Rs2D = 24; RdE = 18; RegWriteE = 1; RdM = 24; RegWriteM = 1;
  #1 `CHECK("cycle 4: or s9,t6,s8 in D, sub s2 in E, add s8 in M", nop, 1'b1)
  // cycle 5: and s7,s8,t2 in D, or s9 in E, sub s2 in M, add s8 in W
  Rs1D = 24; Rs2D = 7; RdE = 25; RdM = 18; RdW = 24; RegWriteW = 1;
  #1 `CHECK("cycle 5: and s7,s8,t2 in D, add s8 in W (half-cycle trick)", nop, 1'b0)
  // sw in E writes nothing
  Rs1D = 24; Rs2D = 19; RdE = 24; RegWriteE = 0; RdM = 5; RdW = 6;
  #1 `CHECK("sub s2,s8,s3 in D, sw s3,24(s4) in E (RegWrite 0)", nop, 1'b0)
  // x0 in M
  Rs1D = 0; Rs2D = 19; RdE = 9; RegWriteE = 1; RdM = 0; RegWriteM = 1;
  #1 `CHECK("add s2,zero,s3 in D, add zero,... in M (x0)", nop, 1'b0)
  // writer two ahead, reader uses it as rs2
  Rs1D = 28; Rs2D = 7; RdE = 9; RdM = 7; RegWriteM = 1;
  #1 `CHECK("and s8,t3,t2 in D, addi t2 in M", nop, 1'b1)
  // sw in M writes nothing either
  Rs1D = 24; Rs2D = 19; RdE = 9; RegWriteE = 1; RdM = 24; RegWriteM = 0;
  #1 `CHECK("sub s2,s8,s3 in D, sw s3,24(s4) in M (RegWrite 0)", nop, 1'b0)
  $finish;
end
~~~
~~~solution
module raw_dep(input  logic [4:0] rd, rs1, rs2,
               input  logic       RegWrite,
               output logic       dep);
  assign dep = ((rs1 == rd) | (rs2 == rd)) & RegWrite & (rd != 5'd0);
endmodule

module needs_nop(input  logic [4:0] Rs1D, Rs2D, RdE, RdM, RdW,
                 input  logic       RegWriteE, RegWriteM, RegWriteW,
                 output logic       nop);
  logic depE, depM;
  raw_dep de(.rd(RdE), .rs1(Rs1D), .rs2(Rs2D), .RegWrite(RegWriteE), .dep(depE));
  raw_dep dm(.rd(RdM), .rs1(Rs1D), .rs2(Rs2D), .RegWrite(RegWriteM), .dep(depM));
  assign nop = depE | depM;   // a writer in W is fine: it writes in the first half
endmodule
~~~
```

## Step 4: Fix it by reordering

A nop does no work. The slides' better idea: "Replace nops with independent, useful instructions if possible." An instruction is **independent** if it neither reads nor writes the registers in question, so moving it doesn't change any result. In Lecture 21 a student suggested exactly this, and the instructor agreed: "That's what the compiler can do. Absolutely. But when no such instruction exists, this has to happen." In the lecture's program all three later instructions read s8, so there is nothing to move.

Here is a program where there is. The letters name the instructions:

```asm
calc:
  add  a0, a0, a1     # A: a0 = a0 + a1
  slli a0, a0, 1      # B: a0 = a0 * 2         reads a0 from A
  sub  a2, a2, a3     # C: a2 = a2 - a3
  andi a2, a2, 15     # D: a2 = a2 & 15        reads a2 from C
  addi a4, a4, 100    # E: independent
  xori a5, a5, 1      # F: independent
  ret
```

B is at distance 1 from A, and D at distance 1 from C. Without fixes that costs 2 + 2 = 4 nops. With a good order it costs none: every reader must come at least 3 places after its writer, and must still come *after* it.

```quiz
Which order of A to F needs no nops and still gives the same results?

- [ ] A C B D E F :: B is only 2 places after A, so it reads the old a0. D has the same problem with C.
- [ ] A E C B D F :: B is 3 after A, which is fine, but D is only 2 after C and reads the old a2.
- [x] A C E B F D
- [ ] A D C E B F :: No reader is too close, but D now runs before C, so it masks a2 before the subtraction. The result changes.

> In A C E B F D, B is 3 places after A and D is 4 places after C, so both read new values, and every reader still comes after its writer. The last option is the trap: moving an instruction above the one it depends on changes the result, so a hazard-free order must keep each reader after its writer.
```

```code
title: Reorder without breaking it
lang: riscv
hint: Press Check. The starter has D (`andi a2`) above C (`sub a2`), so a2 is masked before the subtraction and the result is wrong.
hint: Every reader must still come after its writer, and at least 3 places after it. Fill the gaps with C, E and F.
hint: One order that works: A, C, E, B, F, D.
Someone reordered `calc` from above to remove the nops, but broke it. Put the six instructions in an order that gives the same results as the original *and* needs no nops. The check runs your function and compares a0, a2, a4 and a5. It can't see the timing, so check your distances by hand.

~~~starter
calc:
  add  a0, a0, a1     # A
  andi a2, a2, 15     # D
  addi a4, a4, 100    # E
  slli a0, a0, 1      # B
  sub  a2, a2, a3     # C
  xori a5, a5, 1      # F
  ret
~~~
~~~check
case: calc(a0=3, a1=4, a2=20, a3=7, a4=1, a5=6)
  li a0, 3
  li a1, 4
  li a2, 20
  li a3, 7
  li a4, 1
  li a5, 6
  call calc
expect a0 = 14
expect a2 = 13
expect a4 = 101
expect a5 = 7
case: calc(a0=-5, a1=2, a2=50, a3=3, a4=-100, a5=0)
  li a0, -5
  li a1, 2
  li a2, 50
  li a3, 3
  li a4, -100
  li a5, 0
  call calc
expect a0 = -6
expect a2 = 15
expect a4 = 0
expect a5 = 1
~~~
~~~solution
calc:
  add  a0, a0, a1     # A
  sub  a2, a2, a3     # C
  addi a4, a4, 100    # E
  slli a0, a0, 1      # B  (3 after A)
  xori a5, a5, 1      # F
  andi a2, a2, 15     # D  (4 after C)
  ret
~~~
```

## Step 5: Put it together

A compiler that inserts nops must count them for a whole program. It can't just check each reader against its distance in the original program, because nops added earlier push later instructions apart. In the lecture's program, the two nops for `sub` also fix `or`, which needs no extra nop of its own.

One way to count: give each instruction the cycle in which it reads its registers (its Decode cycle). Each instruction goes at least one cycle after the one before it. It must also go at least 3 cycles after any earlier instruction whose register it reads. The nops are the cycles left empty.

```text
 instruction        reads    earliest Decode cycle            nops before it
 add s8, s4, s5     s4, s5   2                                0
 sub s2, s8, s3     s8       max(2 + 1, 2 + 3 for add) = 5    2
 or  s9, t6, s8     t6, s8   max(5 + 1, 2 + 3 for add) = 6    0
 and s7, s8, t2     s8, t2   max(6 + 1, 2 + 3 for add) = 7    0
                                                       total  2
```

```quiz
Count the nops this program needs, with no hardware help. Type a number.

~~~asm
add  s1, s2, s3      # writes s1
addi s4, s1, 1       # reads s1
sub  s5, s1, s6      # reads s1
and  s6, s4, s5      # reads s4 and s5
~~~

= 4
hint: Use the table method: one Decode cycle per instruction, at least 1 after the one before it, and at least 3 after each writer it reads.
hint: Decode cycles: add 2, addi 5 (2 nops), sub 6 (its writer `add` was at 2, so 6 is fine), and: at least 3 after sub's 6.

> Decode cycles: `add` 2. `addi` reads s1, so at least 2 + 3 = 5: 2 nops. `sub` also reads s1, but 6 is already more than 3 after `add`, so no nop. `and` reads s4 (`addi` at 5, needs 8) and s5 (`sub` at 6, needs 9), so it goes at 9: 2 nops. Total 4. Counting each reader against the original distances gives 2 + 1 + 2 + 1 = 6, which is too many: it forgets that the first nops also pushed `sub` and `and` further away.
```

```code
title: Count the nops for a whole program
lang: c
hint: Press Check. The starter only compares each instruction with the one right before it and gives it 2 nops, so it misses readers at distance 2 and over-counts when earlier nops already helped.
hint: Keep an array `dec[i]`: instruction i's Decode cycle. `dec[i]` is at least `dec[i-1] + 1`, and for every earlier j with `rd[j] != 0` and `rd[j] == rs1[i]` or `rd[j] == rs2[i]`, at least `dec[j] + 3`. The nops are `dec[n-1] - dec[0] - (n - 1)`.
hint: Inside `for (int i = 1; i < n; i++)`: start with `int c = dec[i-1] + 1;`, then a loop over j < i that sets `c = dec[j] + 3` when that is bigger and there is a match, then `dec[i] = c;`.
Write `int count_nops(int n, const int rd[], const int rs1[], const int rs2[])`. Instruction i writes register `rd[i]` (0 if it writes none, as for `sw` and `beq`) and reads `rs1[i]` and `rs2[i]` (0 for an unused source). Return how many nops must be inserted so that no instruction reads a stale value, with the half-cycle register file and no other help. Programs have at most 32 instructions.

~~~starter
int count_nops(int n, const int rd[], const int rs1[], const int rs2[]) {
  int nops = 0;
  for (int i = 1; i < n; i++)
    if (rd[i-1] != 0 && (rs1[i] == rd[i-1] || rs2[i] == rd[i-1]))
      nops += 2;
  return nops;
}
~~~
~~~check
// Lecture 21: add s8,s4,s5 / sub s2,s8,s3 / or s9,t6,s8 / and s7,s8,t2
int rdA[] = {24, 18, 25, 23}, s1A[] = {20, 24, 31, 24}, s2A[] = {21, 19, 24, 7};
CHECK("Lecture 21 program (add s8; sub, or, and read s8)", 2, count_nops(4, rdA, s1A, s2A));
// add s1,s2,s3 / addi s4,s1,1 / sub s5,s1,s6 / and s6,s4,s5
int rdB[] = {9, 20, 21, 22}, s1B[] = {18, 9, 9, 20}, s2B[] = {19, 0, 22, 21};
CHECK("add s1 / addi s4,s1 / sub s5,s1,s6 / and s6,s4,s5", 4, count_nops(4, rdB, s1B, s2B));
// addi t0,zero,5 / xor t2,t3,t4 / add t1,t0,t0
int rdC[] = {5, 7, 6}, s1C[] = {0, 28, 5}, s2C[] = {0, 29, 5};
CHECK("addi t0 / xor t2 / add t1,t0,t0 (reader at distance 2)", 1, count_nops(3, rdC, s1C, s2C));
// the calc program in the order A C E B F D (registers a0=10 .. a5=15)
int rdD[] = {10, 12, 14, 10, 15, 12}, s1D[] = {10, 12, 14, 10, 15, 12}, s2D[] = {11, 13, 0, 0, 0, 0};
CHECK("calc in the order A C E B F D", 0, count_nops(6, rdD, s1D, s2D));
// sw s3,24(s4) (rd 0) / sub s2,zero,s3 / add zero,s4,s5 / add s2,zero,s3
int rdE[] = {0, 18, 0, 18}, s1E[] = {20, 0, 20, 0}, s2E[] = {19, 19, 21, 19};
CHECK("sw and writes to x0 never need nops", 0, count_nops(4, rdE, s1E, s2E));
// lw t0,0(a0) / addi t1,t0,4 / add t2,t0,t1 / sw t2,8(a0)
int rdF[] = {5, 6, 7, 0}, s1F[] = {10, 5, 5, 10}, s2F[] = {0, 0, 6, 7};
CHECK("lw t0 / addi t1,t0 / add t2,t0,t1 / sw t2", 6, count_nops(4, rdF, s1F, s2F));
~~~
~~~solution
int count_nops(int n, const int rd[], const int rs1[], const int rs2[]) {
  int dec[32];
  dec[0] = 0;
  for (int i = 1; i < n; i++) {
    int c = dec[i-1] + 1;
    for (int j = 0; j < i; j++)
      if (rd[j] != 0 && (rs1[i] == rd[j] || rs2[i] == rd[j]) && dec[j] + 3 > c)
        c = dec[j] + 3;
    dec[i] = c;
  }
  return dec[n-1] - dec[0] - (n - 1);
}
~~~
```

The next lesson, [Forwarding](#/m7-haz-2), removes almost all of these nops with two multiplexers, because the value `sub` needs already exists on a wire inside the processor.

## Recap

- A data hazard (read after write) happens when an instruction reads a register in Decode before an earlier instruction has written it in Writeback, four stages later.
- Comparing register numbers finds it: rs1 or rs2 equals the writer's rd, the writer has RegWrite = 1, and rd is not x0.
- The register file writes in the first half of the cycle and reads in the second, so a reader 3 instructions after its writer is safe. Readers at distance 1 and 2 get the old value.
- Without extra hardware, the fix happens before the program runs: insert nops, or better, move independent instructions into the gaps, keeping every reader after its writer.
- When counting nops for a whole program, remember that earlier nops push later instructions apart.
