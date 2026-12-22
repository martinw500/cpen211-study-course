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
