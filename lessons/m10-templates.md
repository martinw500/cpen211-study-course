# Code templates to save in EDA Playground and CPUlator

The final lets you keep saved code in EDA Playground. This page has the course's own example code, gathered in one place: the SystemVerilog from the lectures and labs, the three kinds of testbench from Lecture 7, and the RISC-V and C examples from Lectures 14, 16 and 18. Nothing here goes beyond what the course taught; each piece says which lecture or lab it is from. Each box has a **Copy** button (top right).

Everything was run before it went on this page: the SystemVerilog modules and testbenches were simulated, the assembly functions were run in a RISC-V simulator (edge cases included: an empty array, negative numbers, 0!), and the C functions were compiled and tested. The board parts (LEDs, switches, HEX, VGA, the timer interrupt) can't run in those simulators, so they copy the lecture code. Run them once in CPUlator before the exam.

The same files are in the course folder under `templates/`.

## Step 1: Save them in EDA Playground

1. Log in to EDA Playground (you'll need your login by heart in Lockdown Browser).
2. Paste `design.sv` into the **right** pane and one testbench into the **left** pane. For the test-vector testbench, press **+** to add a file named `testbench.tv` and paste the vectors in.
3. Pick a simulator (Siemens Questa or Icarus Verilog) and press **Run**.
4. Give the playground a name at the bottom, set it to **Private**, and press **Save**. Your saved playgrounds are listed under your account.
5. For the assembly and C, save a second playground: press **+** to add files named `riscv.s`, `c-templates.c` and so on, and paste each one in. EDA Playground won't run them; they are your notes. To run them, paste them into CPUlator.

**One trap to remember.** The seven-segment displays are **active-low** on the raw FPGA pins (SystemVerilog in Quartus: a 0 lights a segment, digit 0 is `7'b1000000`). In CPUlator and C on the board's computer system they are **active-high** (a 1 lights a segment, digit 0 is `0x3f`).

## Step 2: SystemVerilog modules (design.sv)

The lecture examples: gates, a 2:1 mux and a 4:1 mux built from three of them, the full adder, a tristate buffer, the priority circuit, the seven-segment decoder (board version), the ALU; flip-flops with and without reset and enable, the synchronizer, a counter, a shift register; the three FSMs from Lecture 9 (divide by 3, and the Moore and Mealy sequence detectors); RAM and the register file; the single-cycle processor's extend unit, main decoder and ALU decoder; and Test 6's LEDR register.

```systemverilog
// ============================================================================
// CPEN 211: the course's own SystemVerilog examples, in one file.
// Paste into the RIGHT pane of EDA Playground. Each module says where it is from.
// ============================================================================

// ---------------------------------------------------------------- COMBINATIONAL

// Lecture 7: the testbench examples test this one. y = b'c' + ab'
module sillyfunction(input  logic a, b, c,
                     output logic y);
  assign y = ~b & ~c | a & ~b;
endmodule

// Lecture 2: gates with assign.
module gates(input  logic [3:0] a, b,
             output logic [3:0] y1, y2, y3, y4, y5);
  assign y1 = a & b;      // AND
  assign y2 = a | b;      // OR
  assign y3 = a ^ b;      // XOR
  assign y4 = ~(a & b);   // NAND
  assign y5 = ~(a | b);   // NOR
endmodule

// Lecture 3: 2:1 mux. ? : picks d1 when s = 1, else d0.
module mux2(input  logic [3:0] d0, d1,
            input  logic       s,
            output logic [3:0] y);
  assign y = s ? d1 : d0;
endmodule

// 4:1 mux built from three mux2s (structural: modules inside a module).
module mux4(input  logic [3:0] d0, d1, d2, d3,
            input  logic [1:0] s,
            output logic [3:0] y);
  logic [3:0] low, high;
  mux2 lowmux(d0, d1, s[0], low);
  mux2 highmux(d2, d3, s[0], high);
  mux2 finalmux(low, high, s[1], y);
endmodule

// Lecture 3: full adder (Lab 2 builds and tests this one).
module fulladder(input  logic a, b, cin,
                 output logic s, cout);
  logic p, g;   // internal nodes
  assign p = a ^ b;
  assign g = a & b;
  assign s = p ^ cin;
  assign cout = g | (p & cin);
endmodule

// Lecture 3: tristate buffer. en = 0 lets go of the wire (z = floating).
module tristate(input  logic [3:0] a,
                input  logic       en,
                output tri   [3:0] y);
  assign y = en ? a : 4'bz;
endmodule

// Lecture 7: priority circuit with casez (? = don't care).
module priority_casez(input  logic [3:0] a,
                      output logic [3:0] y);
  always_comb
    casez (a)
      4'b1???: y = 4'b1000;
      4'b01??: y = 4'b0100;
      4'b001?: y = 4'b0010;
      4'b0001: y = 4'b0001;
      default: y = 4'b0000;
    endcase
endmodule

// Lecture 7 / Lab 4: seven-segment decoder, bits {g,f,e,d,c,b,a}.
// This is the BOARD version: the DE10-Lite's HEX pins are ACTIVE-LOW (0 lights a segment).
module sevenseg(input  logic [3:0] data,
                output logic [6:0] segments);
  always_comb
    case (data)
      //                     gfe_dcba
      4'h0: segments = 7'b100_0000;
      4'h1: segments = 7'b111_1001;
      4'h2: segments = 7'b010_0100;
      4'h3: segments = 7'b011_0000;
      4'h4: segments = 7'b001_1001;
      4'h5: segments = 7'b001_0010;
      4'h6: segments = 7'b000_0010;
      4'h7: segments = 7'b111_1000;
      4'h8: segments = 7'b000_0000;
      4'h9: segments = 7'b001_0000;
      4'hA: segments = 7'b000_1000;
      4'hB: segments = 7'b000_0011;
      4'hC: segments = 7'b100_0110;
      4'hD: segments = 7'b010_0001;
      4'hE: segments = 7'b000_0110;
      default: segments = 7'b000_1110;   // F
    endcase
endmodule

// Chapter 5 / the ALU the course's processor uses, with the flags.
// ALUControl: 000 add, 001 subtract, 010 and, 011 or, 101 slt (1 if a < b, signed)
module alu(input  logic [31:0] a, b,
           input  logic [2:0]  ALUControl,
           output logic [31:0] result,
           output logic        Zero);
  logic [31:0] sum;
  logic        sub, v;
  assign sub = ALUControl[0];                         // 1 for subtract and slt
  assign sum = a + (sub ? ~b : b) + sub;              // a - b = a + ~b + 1
  assign v   = ~(a[31] ^ b[31] ^ sub) & (a[31] ^ sum[31]);   // signed overflow
  always_comb
    case (ALUControl)
      3'b000, 3'b001: result = sum;
      3'b010:         result = a & b;
      3'b011:         result = a | b;
      3'b101:         result = {31'b0, sum[31] ^ v};  // a < b
      default:        result = 32'b0;
    endcase
  assign Zero = (result == 32'b0);
endmodule

// ---------------------------------------------------------------- SEQUENTIAL

// Lecture 7: flip-flop (register). q gets d at every rising clock edge.
module flop(input  logic       clk,
            input  logic [3:0] d,
            output logic [3:0] q);
  always_ff @(posedge clk)
    q <= d;
endmodule

// Lecture 7: with a synchronous reset (reset waits for the clock edge).
module flopr(input  logic       clk,
             input  logic       reset,
             input  logic [3:0] d,
             output logic [3:0] q);
  always_ff @(posedge clk)
    if (reset) q <= 4'b0;
    else       q <= d;
endmodule

// Lecture 7: with an enable and an asynchronous reset (resets the moment reset rises).
module flopren(input  logic       clk,
               input  logic       reset,
               input  logic       en,
               input  logic [3:0] d,
               output logic [3:0] q);
  always_ff @(posedge clk, posedge reset)
    if      (reset) q <= 4'b0;
    else if (en)    q <= d;
endmodule

// Lecture 7: synchronizer. Nonblocking <= makes two flip-flops in a row.
// (With blocking = it would be ONE flip-flop: the "syncbad" example.)
module syncgood(input  logic clk,
                input  logic d,
                output logic q);
  logic n1;
  always_ff @(posedge clk)
    begin
      n1 <= d;
      q  <= n1;
    end
endmodule

// Lecture 10: counter.
module counter(input  logic       clk, reset,
               output logic [7:0] q);
  always_ff @(posedge clk)
    if (reset) q <= 0;
    else       q <= q + 1;
endmodule

// Lecture 10: shift register with parallel load.
module shiftreg #(parameter N = 8)
                 (input  logic         clk,
                  input  logic         reset, load,
                  input  logic         sin,
                  input  logic [N-1:0] d,
                  output logic [N-1:0] q,
                  output logic         sout);
  always_ff @(posedge clk, posedge reset)
    if (reset)     q <= 0;
    else if (load) q <= d;
    else           q <= {q[N-2:0], sin};
  assign sout = q[N-1];
endmodule

// ---------------------------------------------------------------- FSMs (Lecture 9)

// Divide by 3: q = 1 every third clock. Three parts: state register,
// next-state logic, output logic.
module divideby3FSM(input  logic clk,
                    input  logic reset,
                    output logic q);
  typedef enum logic [1:0] {S0, S1, S2} statetype;
  statetype state, nextstate;

  // state register
  always_ff @(posedge clk, posedge reset)
    if (reset) state <= S0;
    else       state <= nextstate;

  // next state logic
  always_comb
    case (state)
      S0:      nextstate = S1;
      S1:      nextstate = S2;
      S2:      nextstate = S0;
      default: nextstate = S0;
    endcase

  // output logic
  assign q = (state == S0);
endmodule

// Moore: smile = 1 after the input pattern 0 then 1. The output depends on the state only.
module seqDetectMoore(input  logic clk, reset, a,
                      output logic smile);
  typedef enum logic [1:0] {S0, S1, S2} statetype;
  statetype state, nextstate;

  // state register
  always_ff @(posedge clk, posedge reset)
    if (reset) state <= S0;
    else       state <= nextstate;

  // next state logic
  always_comb
    case (state)
      S0:      if (a) nextstate = S0;
               else   nextstate = S1;
      S1:      if (a) nextstate = S2;
               else   nextstate = S1;
      S2:      if (a) nextstate = S0;
               else   nextstate = S1;
      default:        nextstate = S0;
    endcase

  // output logic
  assign smile = (state == S2);
endmodule

// Mealy: the same pattern, but smile = 1 in the same cycle the 1 arrives.
// The output depends on the state AND the input.
module seqDetectMealy(input  logic clk, reset, a,
                      output logic smile);
  typedef enum logic {S0, S1} statetype;
  statetype state, nextstate;

  // state register
  always_ff @(posedge clk, posedge reset)
    if (reset) state <= S0;
    else       state <= nextstate;

  // next state and output logic
  always_comb begin
    smile = 1'b0;
    case (state)
      S0:      if (a) nextstate = S0;
               else   nextstate = S1;
      S1:      if (a) begin
                 nextstate = S0;
                 smile = 1'b1;
               end
               else   nextstate = S1;
      default:        nextstate = S0;
    endcase
  end
endmodule

// ---------------------------------------------------------------- MEMORY (Lecture 11)

// RAM: write at the clock edge when we = 1; read any time.
module ram(input  logic       clk, we,
           input  logic [7:0] a,
           input  logic [2:0] wd,
           output logic [2:0] rd);
  logic [2:0] RAM[255:0];
  assign rd = RAM[a];
  always_ff @(posedge clk)
    if (we) RAM[a] <= wd;
endmodule

// Register file: 32 registers of 32 bits, 2 read ports, 1 write port. x0 always reads 0.
module regfile(input  logic        clk,
               input  logic        we3,
               input  logic [4:0]  ra1, ra2, wa3,
               input  logic [31:0] wd3,
               output logic [31:0] rd1, rd2);
  logic [31:0] rf[31:0];
  always_ff @(posedge clk)
    if (we3) rf[wa3] <= wd3;
  assign rd1 = (ra1 != 0) ? rf[ra1] : 0;
  assign rd2 = (ra2 != 0) ? rf[ra2] : 0;
endmodule

// ------------------------------------------- SINGLE-CYCLE RISC-V PIECES (Lectures 19-20)

// Extend unit. ImmSrc: 00 I-type, 01 S-type, 10 B-type, 11 J-type.
module extend(input  logic [31:7] instr,
              input  logic [1:0]  immsrc,
              output logic [31:0] immext);
  always_comb
    case (immsrc)
      2'b00:   immext = {{20{instr[31]}}, instr[31:20]};                                // I
      2'b01:   immext = {{20{instr[31]}}, instr[31:25], instr[11:7]};                   // S
      2'b10:   immext = {{20{instr[31]}}, instr[7], instr[30:25], instr[11:8], 1'b0};   // B
      default: immext = {{12{instr[31]}}, instr[19:12], instr[20], instr[30:21], 1'b0}; // J
    endcase
endmodule

// Main decoder: opcode -> control signals.
module maindec(input  logic [6:0] op,
               output logic [1:0] ResultSrc,
               output logic       MemWrite, Branch, ALUSrc, RegWrite, Jump,
               output logic [1:0] ImmSrc, ALUOp);
  logic [10:0] controls;
  assign {RegWrite, ImmSrc, ALUSrc, MemWrite, ResultSrc, Branch, ALUOp, Jump} = controls;
  always_comb
    case (op)
      // RegWrite_ImmSrc_ALUSrc_MemWrite_ResultSrc_Branch_ALUOp_Jump
      7'b0000011: controls = 11'b1_00_1_0_01_0_00_0;   // lw
      7'b0100011: controls = 11'b0_01_1_1_00_0_00_0;   // sw
      7'b0110011: controls = 11'b1_xx_0_0_00_0_10_0;   // R-type
      7'b1100011: controls = 11'b0_10_0_0_00_1_01_0;   // beq
      7'b0010011: controls = 11'b1_00_1_0_00_0_10_0;   // I-type ALU (addi ...)
      7'b1101111: controls = 11'b1_11_0_0_10_0_00_1;   // jal
      default:    controls = 11'bx_xx_x_x_xx_x_xx_x;
    endcase
endmodule

// ALU decoder: ALUOp + funct3 + funct7 bit 5 -> ALUControl.
module aludec(input  logic       opb5,
              input  logic [2:0] funct3,
              input  logic       funct7b5,
              input  logic [1:0] ALUOp,
              output logic [2:0] ALUControl);
  logic RtypeSub;
  assign RtypeSub = funct7b5 & opb5;   // sub only for R-type, not addi
  always_comb
    case (ALUOp)
      2'b00:   ALUControl = 3'b000;    // add (lw, sw)
      2'b01:   ALUControl = 3'b001;    // subtract (beq)
      default: case (funct3)           // R-type or I-type ALU
                 3'b000:  if (RtypeSub) ALUControl = 3'b001;   // sub
                          else          ALUControl = 3'b000;   // add, addi
                 3'b010:  ALUControl = 3'b101;    // slt, slti
                 3'b110:  ALUControl = 3'b011;    // or, ori
                 3'b111:  ALUControl = 3'b010;    // and, andi
                 default: ALUControl = 3'bxxx;
               endcase
    endcase
endmodule

// Test 6: a sw to address 8 also loads LEDR from bit 0 of the stored data.
module ledr_reg(input  logic        clk, MemWrite,
                input  logic [31:0] ALUResult, WriteData,
                output logic        LEDR);
  always_ff @(posedge clk)
    if (MemWrite && ALUResult[3:0] == 4'b1000) LEDR <= WriteData[0];
endmodule
```

## Step 3: Testbench 1, simple (tb_simple.sv)

Lecture 7's first testbench: it applies every input with `#10` between them, and you read the outputs in the waveform. Nothing is checked for you.

```systemverilog
// Lecture 7, testbench 1: SIMPLE. Apply every input, then look at y in the waves.
// (Nothing is checked automatically: you read the waveform yourself.)
module testbench1();
  logic a, b, c, y;

  sillyfunction dut(a, b, c, y);   // instantiate the device under test (dut)

  initial begin                    // apply inputs one at a time, 10 time units apart
    a = 0; b = 0; c = 0; #10;
    c = 1; #10;
    b = 1; c = 0; #10;
    c = 1; #10;
    a = 1; b = 0; c = 0; #10;
    c = 1; #10;
    b = 1; c = 0; #10;
    c = 1; #10;
  end
endmodule
```

## Step 4: Testbench 2, self-checking (tb_selfcheck.sv)

Lecture 7's second testbench: after each input, an `if` compares the output with the truth table and prints a message when it's wrong.

```systemverilog
// Lecture 7, testbench 2: SELF-CHECKING. After each input, compare y with
// the answer from the truth table and print a message if it's wrong.
module testbench2();
  logic a, b, c, y;

  sillyfunction dut(a, b, c, y);

  initial begin
    a = 0; b = 0; c = 0; #10;
    if (y !== 1) $display("000 failed.");
    c = 1; #10;
    if (y !== 0) $display("001 failed.");
    b = 1; c = 0; #10;
    if (y !== 0) $display("010 failed.");
    c = 1; #10;
    if (y !== 0) $display("011 failed.");
    a = 1; b = 0; c = 0; #10;
    if (y !== 1) $display("100 failed.");
    c = 1; #10;
    if (y !== 1) $display("101 failed.");
    b = 1; c = 0; #10;
    if (y !== 0) $display("110 failed.");
    c = 1; #10;
    if (y !== 0) $display("111 failed.");
    $display("done");
  end
endmodule
```

## Step 5: Testbench 3, test vectors (testbench.sv and testbench.tv)

The one Labs 2 and 4 used (Lecture 7's third testbench): the inputs and expected outputs are lines in a file, one test per clock cycle. Running it prints `8 tests completed with 0 errors`. The comment at the top says what to change to test a different module.

```systemverilog
// Lab 2 / Lecture 7, testbench 3: TEST VECTORS from a file.
// testbench.tv holds one line per test: the inputs, then the expected outputs.
// In EDA Playground: press + to add a file named testbench.tv and paste the vectors in.
//
// To test a different module:
//   1. change the signals and the dut line,
//   2. change the width of testvectors (inputs + outputs),
//   3. change the line that splits a vector into inputs and expected outputs,
//   4. change the if that compares outputs.
// For a clocked module (a counter, an FSM), also give the dut clk and reset:
// each vector is then one clock cycle.
module testbench();
  logic        clk, reset;
  logic        a, b, cin, s, cout, sexpected, coutexpected;
  logic [31:0] vectornum, errors;
  logic [4:0]  testvectors[10000:0];   // 5 bits = 3 inputs + 2 outputs

  fulladder dut(a, b, cin, s, cout);

  // clock: 10 time units per cycle
  always
    begin
      clk = 1; #5;
      clk = 0; #5;
    end

  // at the start: load the vectors, pulse reset
  initial
    begin
      $readmemb("testbench.tv", testvectors);
      vectornum = 0;
      errors = 0;
      reset = 1; #22;
      reset = 0;
    end

  // apply a vector just after each rising edge
  always @(posedge clk)
    begin
      #1;
      {a, b, cin, sexpected, coutexpected} = testvectors[vectornum];
    end

  // check the outputs at each falling edge
  always @(negedge clk)
    if (~reset) begin
      if (s !== sexpected || cout !== coutexpected) begin
        $display("Error: inputs = %b", {a, b, cin});
        $display("  outputs = %b %b (%b %b expected)", s, cout, sexpected, coutexpected);
        errors = errors + 1;
      end
      vectornum = vectornum + 1;
      if (testvectors[vectornum] === 5'bx) begin   // no more vectors
        $display("%d tests completed with %d errors", vectornum, errors);
        $stop;
      end
    end
endmodule
```

`testbench.tv` (inputs a, b, cin, then the expected s and cout; `_` is ignored):

```text
000_00
001_10
010_10
011_01
100_10
101_01
110_01
111_11
```

## Step 6: RISC-V assembly (riscv.s)

Lecture 14's device code (printing through the JTAG UART while waiting for space, the LEDs, the switches, the HEX display, the delay loop) and two functions: a loop over an array, and a recursive factorial that saves `ra` on the stack.

```asm
# ============================================================================
# CPEN 211: the course's RISC-V examples as one program for CPUlator
# (pick the RISC-V RV32 system, paste, Compile and Load, then Continue).
# It prints "CPEN 211", shows 21 (the array sum) on LEDR, then 120 (5!),
# writes 211 on HEX2..HEX0, and then copies the switches to the LEDs forever.
# ============================================================================

# Lecture 14: device addresses (from address_map_niosv.s)
.equ LEDR_BASE,       0xFF200000
.equ HEX3_HEX0_BASE,  0xFF200020
.equ SW_BASE,         0xFF200040
.equ KEY_BASE,        0xFF200050      # KEY[1:0]: 1 = pressed
.equ JTAG_UART_BASE,  0xFF201000
.equ SDRAM_END,       0x03FFFFFF

# Lecture 14: 7-segment patterns, 1 = segment on (CPUlator / the board's computer)
.equ DIGIT1, 0x06
.equ DIGIT2, 0x5b

.data
array:  .word 5, -3, 12, 7, 0         # element i is at array + 4*i
N:      .word 5
S:      .ascii "CPEN 211\n"           # .ascii has no 0 at the end, so T marks the end
T:

.text
.global _start
_start:
        li    sp, SDRAM_END-3         # the stack starts at the top of memory

# ---- Lecture 14: print a string through the JTAG UART, waiting for space ----
        li    t0, JTAG_UART_BASE
        la    t2, S                   # t2 walks through the string
        la    t1, T                   # stop when t2 reaches T
wait_space:
        lw    t3, 4(t0)               # read the control register
        srli  t3, t3, 16              # WSPACE = bits 31-16 = room left
        beq   t3, zero, wait_space    # no room: ask again
        lb    t3, 0(t2)               # read a character
        sw    t3, 0(t0)               # send it
        addi  t2, t2, 1
        blt   t2, t1, wait_space      # next character

# ---- a loop over an array, as a function: a0 = sum_array(array, N) ----
        la    a0, array
        la    t0, N
        lw    a1, 0(t0)
        call  sum_array               # a0 = 5 - 3 + 12 + 7 + 0 = 21
        li    t0, LEDR_BASE
        sw    a0, 0(t0)               # show it on the red LEDs
        call  delay

# ---- a recursive function, using the stack: a0 = fact(5) ----
        li    a0, 5
        call  fact                    # a0 = 120
        li    t0, LEDR_BASE
        sw    a0, 0(t0)
        call  delay

# ---- Lecture 14: 211 on the HEX displays (8 bits per digit, HEX0 lowest) ----
        li    t0, HEX3_HEX0_BASE
        li    t1, DIGIT2*256*256 + DIGIT1*256 + DIGIT1
        sw    t1, 0(t0)

# ---- Lecture 14: copy the switches to the LEDs, forever ----
        li    t0, SW_BASE
        li    t2, LEDR_BASE
loop:   lw    t1, 0(t0)
        sw    t1, 0(t2)
        j     loop

# ============================================================================
# Functions. Arguments arrive in a0, a1, ...; the answer goes back in a0.
# ============================================================================

# sum_array(a0 = address of the array, a1 = number of elements)
sum_array:
        li    t0, 0                   # sum = 0
        li    t1, 0                   # i = 0
sa_loop:
        bge   t1, a1, sa_done         # i >= n: stop (also right when n = 0)
        slli  t2, t1, 2               # byte offset = 4*i
        add   t2, a0, t2              # address of array[i]
        lw    t3, 0(t2)
        add   t0, t0, t3              # sum += array[i]
        addi  t1, t1, 1               # i++
        j     sa_loop
sa_done:
        mv    a0, t0
        ret

# fact(a0 = n): n! = n * fact(n-1), and fact(n) = 1 when n <= 1.
# It calls itself, so it must save ra (and its n) on the stack first.
fact:
        addi  sp, sp, -8              # make room for 2 words
        sw    a0, 4(sp)               # save n
        sw    ra, 0(sp)               # save the return address
        li    t0, 1
        bgt   a0, t0, f_else          # n > 1: recurse
        li    a0, 1                   # n <= 1: answer 1
        addi  sp, sp, 8
        ret
f_else:
        addi  a0, a0, -1
        call  fact                    # a0 = fact(n-1)
        lw    t1, 4(sp)               # n back
        lw    ra, 0(sp)               # return address back
        addi  sp, sp, 8
        mul   a0, t1, a0              # n * fact(n-1)
        ret

# Lecture 14: delay loop: 30 million instructions, about 1.5 s in CPUlator, 0.3 s on the board.
delay:
        li    t3, 10000000
d_loop: nop
        addi  t3, t3, -1
        bgt   t3, zero, d_loop
        ret
```

## Step 7: A timer interrupt in assembly (riscv-timer-irq.s)

Lecture 18's example as one program: device setup, CPU setup in the safe order, the handler (save, check `mcause`, call the ISR, restore, `mret`), and the ISR.

```asm
# ============================================================================
# CPEN 211 template: a timer interrupt in RISC-V assembly (CPUlator, RISC-V RV32)
# This is Lecture 18's example (slides 22-28), put together as one program.
# Every 100 ms the timer interrupts; the ISR adds 1 to `counter`; main shows it on the LEDs.
# The order that matters: set up the device, then the CPU (master switch on LAST).
# ============================================================================
.equ LEDR_BASE,   0xFF200000
.equ MTIMER_BASE, 0xFF202100     # +0 mtime lo, +4 mtime hi, +8 mtimecmp lo, +12 mtimecmp hi
.equ SDRAM_END,   0x03FFFFFF

.text
.global _start
# ---- Part 1: main program ----
_start:      li     sp, SDRAM_END-3
             li     a0, 10000000        # 10M ticks of 10 ns = 100 ms
             jal    setup_mtimer        # set up the device
             li     a0, 0x00080         # mie bit 7 = machine timer interrupt
             jal    setup_cpu_irqs      # set up the CPU

main:        # t0, t1 in the loop are safe: the handler saves what it uses
             la     t0, counter
             la     t1, LEDR_BASE
loop:        lw     t2, 0(t0)           # read counter (the ISR changes it)
             sw     t2, 0(t1)           # show it on the LEDs
             j      loop

# ---- Part 2: CPU setup (the safe order) ----
setup_cpu_irqs:
             csrci  mstatus, 0x8        # 1. master interrupt switch OFF (mstatus bit 3)
             la     t0, handler
             csrw   mtvec, t0           # 2. install the handler's address
             csrr   t0, mie             # 3. read the enables that are on...
             csrc   mie, t0             #    ...and clear them all
             csrs   mie, a0             # 4. enable only the ones in a0
             csrsi  mstatus, 0x8        # 5. master switch ON, last
             ret

# ---- Part 3: device setup ----
setup_mtimer:
             la     t0, MTIMER_BASE
             sw     a0, 8(t0)           # mtimecmp lo = period
             sw     x0, 12(t0)          # mtimecmp hi = 0
             sw     x0, 0(t0)           # mtime lo = 0
             sw     x0, 4(t0)           # mtime hi = 0
             ret

# ---- Part 4: the exception handler: save, find the cause, call the ISR, restore, mret ----
handler:     addi   sp, sp, -12
             sw     ra, 8(sp)           # it interrupts ANY instruction, so it must
             sw     t1, 4(sp)           # save every register it changes
             sw     t0, 0(sp)
             csrr   t0, mcause          # why are we here?
chk_mtimer:  li     t1, 0x80000007      # top bit 1 = interrupt; 7 = machine timer
             bne    t0, t1, chk_next
             jal    MTIMER_ISR
             j      handler_end
chk_next:    # check other causes here (e.g. KEY interrupt = 0x80000012 = IRQ 18)
handler_end: lw     t0, 0(sp)
             lw     t1, 4(sp)
             lw     ra, 8(sp)
             addi   sp, sp, 12
             mret                       # back to the interrupted instruction (mepc)

# ---- Part 5: the timer ISR: remove the cause, then do the job ----
MTIMER_ISR:  la     t0, MTIMER_BASE
             sw     x0, 0(t0)           # mtime = 0, so mtime < mtimecmp again:
             sw     x0, 4(t0)           # the request goes away (lecture's simple way)
             la     t0, counter
             lw     t1, 0(t0)
             addi   t1, t1, 1           # counter++
             sw     t1, 0(t0)
             ret

.data
counter:     .word 0
```

## Step 8: C (c-templates.c)

Lecture 16's C: `volatile` pointers to the devices, arrays and pointers (`swap`), and the VGA drawing functions (`drawPixel`, `box`, `ball`).

```c
/* ============================================================================
 * CPEN 211: the course's C examples (Lecture 16) as one program for CPUlator
 * (pick the RISC-V RV32 system, language C, paste, Compile and Load, Continue).
 * It shows 21 (the array sum) on LEDR, swaps two numbers through pointers,
 * draws on the VGA screen, then bounces a ball and copies SW to LEDR forever.
 * ============================================================================ */

/* Lecture 16: a device is just an address. volatile = really read/write it
 * every time (the compiler may not keep an old copy). */
volatile unsigned int *pLEDR = (unsigned int *) 0xFF200000;   /* red LEDs */
volatile unsigned int *pHEX  = (unsigned int *) 0xFF200020;   /* HEX3..HEX0, 1 = segment on */
volatile unsigned int *pSW   = (unsigned int *) 0xFF200040;   /* switches */
volatile unsigned int *pKEY  = (unsigned int *) 0xFF200050;   /* KEY[1:0], 1 = pressed */

/* Lecture 16: VGA. Each pixel is 2 bytes, colour = {5 red, 6 green, 5 blue} bits. */
typedef unsigned short pixel_t;
const pixel_t blk = 0x0000;
const pixel_t whi = 0xffff;
const pixel_t red = 0xf800;   /* upper 5 bits */
const pixel_t grn = 0x07e0;   /* middle 6 bits */
const pixel_t blu = 0x001f;   /* lower 5 bits */
volatile pixel_t *pVGA = (pixel_t *) 0x08000000;
const int vga_width   = 160;   /* DE10-Lite */
const int vga_height  = 120;
const int vga_y_shift = 8;     /* pixel (x, y) is pixel number (y << 8) + x */

/* An array is a pointer to its first element: a[i] is *(a + i). */
int sum_array(int *a, int n) {
  int sum = 0;
  for (int i = 0; i < n; i++)
    sum = sum + a[i];
  return sum;
}

/* Pass ADDRESSES, so the function can change the caller's variables. */
void swap(int *pa, int *pb) {
  int t = *pa;
  *pa = *pb;
  *pb = t;
}

void drawPixel(int x, int y, pixel_t colour) {
  *(pVGA + (y << vga_y_shift) + x) = colour;
}

/* Fill the rectangle from (0,0) to (max_x-1, max_y-1). */
void box(int max_x, int max_y, pixel_t colour) {
  for (int y = 0; y < max_y; y++)
    for (int x = 0; x < max_x; x++)
      drawPixel(x, y, colour);
}

/* Move the ball one step diagonally; pX and pY point to the caller's x and y. */
void ball(int *pX, int *pY) {
  int x = *pX, y = *pY;        /* copy of x, y */
  drawPixel(x++, y++, blk);    /* erase the old ball */
  if (x >= vga_width)  { x = 0; }
  if (y >= vga_height) { y = 0; }
  drawPixel(x, y, whi);
  *pX = x; *pY = y;            /* update the original x, y */
}

int main() {
  int a[5] = {5, -3, 12, 7, 0};
  *pLEDR = sum_array(a, 5);    /* 21 = 0b10101 on the LEDs */

  int x = 3, y = 7;
  swap(&x, &y);                /* now x = 7, y = 3 */
  *pHEX = 0x07;                /* the digit 7 on HEX0 (it's x) */

  box(vga_width, vga_height, blk);   /* clear the screen */
  box(20, 40, red);                  /* a red box in the corner */

  int bx = 0, by = 0;
  while (1) {                        /* bare metal: main never returns */
    ball(&bx, &by);
    *pLEDR = *pSW;                   /* copy the switches to the LEDs */
    for (volatile int i = 0; i < 100000; i++) ;   /* delay (volatile, or the compiler removes it) */
  }
}
```

## Step 9: A timer interrupt in C (c-timer-irq.c)

Lecture 18's C version: reading and writing the 64-bit timer 32 bits at a time, the ISR that sets the next deadline with `+= PERIOD`, the handler with `__attribute__ ((interrupt ("machine")))`, and the CSR setup with inline assembly.

```c
/* ============================================================================
 * CPEN 211 template: a timer interrupt in C (CPUlator, RISC-V RV32, language C)
 * This is Lecture 18's example (slides 30-36), put together as one program.
 * Every second the timer interrupts; the ISR adds 1 to counter; main shows it on the LEDs.
 * ============================================================================ */
#include <stdint.h>

#define LEDR_BASE   0xFF200000
#define MTIMER_BASE 0xFF202100      /* [0] mtime lo, [1] hi, [2] mtimecmp lo, [3] hi */
#define CLOCK_RATE  100000000       /* mtime ticks per second */

volatile int counter = 0;           /* shared with the ISR: volatile */
volatile uint32_t *mtime_ptr = (uint32_t *) MTIMER_BASE;
const uint64_t PERIOD = (uint64_t) CLOCK_RATE;

/* Part 1: write a 64-bit mtime or mtimecmp, 32 bits at a time */
void set_mtimer(volatile uint32_t *time_ptr, uint64_t new_time64) {
  *(time_ptr + 0) = (uint32_t) 0;                   /* stop hi from changing before lo is set */
  *(time_ptr + 1) = (uint32_t)(new_time64 >> 32);   /* hi */
  *(time_ptr + 0) = (uint32_t) new_time64;          /* lo */
}

/* Part 2: read the 64-bit value; re-read if hi changed in between */
uint64_t get_mtimer(volatile uint32_t *time_ptr) {
  uint32_t mtime_h, mtime_l;
  do {
    mtime_h = *(time_ptr + 1);
    mtime_l = *(time_ptr + 0);
  } while (mtime_h != *(time_ptr + 1));
  return ((uint64_t) mtime_h << 32) | mtime_l;
}

/* Part 3: first deadline = the end of the next PERIOD */
void setup_mtimecmp(void) {
  uint64_t mtime64 = get_mtimer(mtime_ptr);
  mtime64 = (mtime64 / PERIOD + 1) * PERIOD;
  set_mtimer(mtime_ptr + 2, mtime64);              /* +2 = mtimecmp */
}

/* Part 5: the ISR: remove the cause (next deadline = old one + PERIOD), then do the job */
void mtimer_ISR(void) {
  uint64_t mtimecmp64 = get_mtimer(mtime_ptr + 2);
  mtimecmp64 += PERIOD;                            /* += : no drift. "= PERIOD" would fire forever */
  set_mtimer(mtime_ptr + 2, mtimecmp64);
  counter = counter + 1;
}

/* Part 6: the handler. The attribute makes the compiler save registers and end with mret. */
static void handler(void) __attribute__ ((interrupt ("machine")));
void handler(void) {
  int mcause_value;
  __asm__ volatile( "csrr %0, mcause" : "=r"(mcause_value) );
  if (mcause_value == 0x80000007)                  /* machine timer */
    mtimer_ISR();
}

/* Part 7: CPU setup, in the safe order (master switch on last) */
void setup_cpu_irqs(uint32_t new_mie_value) {
  uint32_t mstatus_value, mtvec_value, old_mie_value;
  mstatus_value = 0b1000;                          /* mstatus bit 3 = MIE */
  mtvec_value   = (uint32_t) &handler;
  __asm__ volatile( "csrc mstatus, %0" :: "r"(mstatus_value) );   /* master off */
  __asm__ volatile( "csrw mtvec, %0"   :: "r"(mtvec_value) );     /* install handler */
  __asm__ volatile( "csrr %0, mie"     : "=r"(old_mie_value) );
  __asm__ volatile( "csrc mie, %0"     :: "r"(old_mie_value) );   /* clear old enables */
  __asm__ volatile( "csrs mie, %0"     :: "r"(new_mie_value) );   /* enable the new ones */
  __asm__ volatile( "csrs mstatus, %0" :: "r"(mstatus_value) );   /* master on */
}

/* Part 4: main */
int main(void) {
  volatile int *LEDR_ptr = (int *) LEDR_BASE;
  setup_mtimecmp();
  setup_cpu_irqs(0x80);                            /* mie bit 7: machine timer */
  while (1) {
    *LEDR_ptr = counter;
  }
}
```
