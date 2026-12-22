// ============================================================================
// CPEN 211 templates: design.sv (paste into the RIGHT pane of EDA Playground)
// Every module here compiles together; testbench.sv tests them.
// Copy the one you need, rename it, change it.
// ============================================================================

// ---------------------------------------------------------------- COMBINATIONAL

// A gate with assign: a permanent wire connection.
module gates(input  logic a, b,
             output logic y_and, y_or, y_xor, y_nand, y_not_a);
  assign y_and   = a & b;
  assign y_or    = a | b;
  assign y_xor   = a ^ b;
  assign y_nand  = ~(a & b);
  assign y_not_a = ~a;
endmodule

// 2:1 mux, any width. Use: mux2 #(8) m(.d0(x), .d1(y), .s(sel), .y(out));
module mux2 #(parameter N = 4)
             (input  logic [N-1:0] d0, d1,
              input  logic         s,
              output logic [N-1:0] y);
  assign y = s ? d1 : d0;
endmodule

// 4:1 mux with case. 2 select bits pick one of 4.
module mux4 #(parameter N = 4)
             (input  logic [N-1:0] d0, d1, d2, d3,
              input  logic [1:0]   s,
              output logic [N-1:0] y);
  always_comb
    case (s)
      2'b00: y = d0;
      2'b01: y = d1;
      2'b10: y = d2;
      default: y = d3;
    endcase
endmodule

// 2:4 decoder: exactly one output is 1 (one-hot).
module dec2to4(input  logic [1:0] a,
               output logic [3:0] y);
  assign y = 4'b0001 << a;
endmodule

// Priority encoder: number of the highest input that is 1. valid = any input 1.
module prio4(input  logic [3:0] a,
             output logic [1:0] y,
             output logic       valid);
  always_comb begin
    valid = 1'b1;
    if      (a[3]) y = 2'd3;
    else if (a[2]) y = 2'd2;
    else if (a[1]) y = 2'd1;
    else if (a[0]) y = 2'd0;
    else begin y = 2'd0; valid = 1'b0; end
  end
endmodule

// Hex digit to the DE10-Lite's 7-segment display. ACTIVE-LOW: 0 lights a segment.
// Bits are {g, f, e, d, c, b, a}. Digit 0 is 7'b1000000.
module sevenseg(input  logic [3:0] x,
                output logic [6:0] hex);
  always_comb
    case (x)
      4'h0: hex = 7'b1000000;
      4'h1: hex = 7'b1111001;
      4'h2: hex = 7'b0100100;
      4'h3: hex = 7'b0110000;
      4'h4: hex = 7'b0011001;
      4'h5: hex = 7'b0010010;
      4'h6: hex = 7'b0000010;
      4'h7: hex = 7'b1111000;
      4'h8: hex = 7'b0000000;
      4'h9: hex = 7'b0010000;
      4'hA: hex = 7'b0001000;
      4'hB: hex = 7'b0000011;
      4'hC: hex = 7'b1000110;
      4'hD: hex = 7'b0100001;
      4'hE: hex = 7'b0000110;
      default: hex = 7'b0001110;   // F
    endcase
endmodule

// Full adder: one column of an addition.
module fulladder(input  logic a, b, cin,
                 output logic s, cout);
  assign s    = a ^ b ^ cin;
  assign cout = (a & b) | (a & cin) | (b & cin);
endmodule

// N-bit adder with carry in and carry out. {cout, s} is N+1 bits.
module adder #(parameter N = 8)
              (input  logic [N-1:0] a, b,
               input  logic         cin,
               output logic [N-1:0] s,
               output logic         cout);
  assign {cout, s} = a + b + cin;
endmodule

// Ripple-carry adder built from full adders, with generate (shows hierarchy).
module ripple4(input  logic [3:0] a, b,
               input  logic       cin,
               output logic [3:0] s,
               output logic       cout);
  logic [4:0] c;
  assign c[0] = cin;
  genvar i;
  generate
    for (i = 0; i < 4; i++) begin : col
      fulladder fa(.a(a[i]), .b(b[i]), .cin(c[i]), .s(s[i]), .cout(c[i+1]));
    end
  endgenerate
  assign cout = c[4];
endmodule

// RISC-V style ALU with the four flags.
// ALUControl: 000 add, 001 sub, 010 and, 011 or, 101 slt (set if a < b, signed)
module alu #(parameter N = 32)
            (input  logic [N-1:0] a, b,
             input  logic [2:0]   ALUControl,
             output logic [N-1:0] result,
             output logic         N_flag, Z, C, V);
  logic [N-1:0] bb, sum;
  logic         cout, sub, ovf;
  assign sub         = (ALUControl == 3'b001) | (ALUControl == 3'b101);
  assign bb          = sub ? ~b : b;                 // a - b = a + ~b + 1
  assign {cout, sum} = a + bb + sub;
  // signed overflow: a and bb have the same sign, and sum's sign differs
  assign ovf = ~(a[N-1] ^ bb[N-1]) & (a[N-1] ^ sum[N-1]);
  assign V   = (ALUControl[2:1] == 2'b00) & ovf;       // flag only for add and sub
  always_comb
    case (ALUControl)
      3'b000, 3'b001: result = sum;
      3'b010:         result = a & b;
      3'b011:         result = a | b;
      3'b101:         result = {{(N-1){1'b0}}, sum[N-1] ^ ovf}; // slt: a < b if N xor V of a - b
      default:        result = '0;
    endcase
  assign N_flag = result[N-1];
  assign Z      = (result == '0);
  assign C      = (ALUControl[2:1] == 2'b00) & cout;   // after sub: C = 1 means no borrow
endmodule

// Comparator.
module compare #(parameter N = 8)
                (input  logic [N-1:0] a, b,
                 output logic eq, lt_u, lt_s);
  assign eq   = (a == b);
  assign lt_u = (a < b);                    // unsigned
  assign lt_s = ($signed(a) < $signed(b));  // signed (two's complement)
endmodule

// Shifts. >>> on a signed value copies the sign bit (arithmetic shift).
module shifts(input  logic [7:0] a,
              input  logic [2:0] k,
              output logic [7:0] sll, srl, sra);
  assign sll = a << k;
  assign srl = a >> k;
  assign sra = $signed(a) >>> k;
endmodule

// Tristate buffer: en = 0 leaves the wire floating (z).
module tristate #(parameter N = 4)
                 (input  logic [N-1:0] a,
                  input  logic         en,
                  output tri   [N-1:0] y);
  assign y = en ? a : 'z;
endmodule

// Saturating unsigned adder: on overflow, stick at the largest value.
module sat_add #(parameter N = 8)
                (input  logic [N-1:0] a, b,
                 output logic [N-1:0] y);
  logic [N:0] full;
  assign full = a + b;
  assign y    = full[N] ? '1 : full[N-1:0];
endmodule

// ---------------------------------------------------------------- SEQUENTIAL

// D flip-flop, synchronous reset (reset waits for the clock edge).
module dff_sync(input  logic clk, reset, d,
                output logic q);
  always_ff @(posedge clk)
    if (reset) q <= 1'b0;
    else       q <= d;
endmodule

// D flip-flop, asynchronous reset (resets the moment reset rises).
module dff_async(input  logic clk, reset, d,
                 output logic q);
  always_ff @(posedge clk, posedge reset)
    if (reset) q <= 1'b0;
    else       q <= d;
endmodule

// Register with reset and enable: loads d only when en = 1.
module regen #(parameter N = 8)
              (input  logic         clk, reset, en,
               input  logic [N-1:0] d,
               output logic [N-1:0] q);
  always_ff @(posedge clk)
    if (reset)   q <= '0;
    else if (en) q <= d;
endmodule

// Up counter with enable. Wraps from all 1s back to 0.
module counter #(parameter N = 4)
                (input  logic         clk, reset, en,
                 output logic [N-1:0] q);
  always_ff @(posedge clk)
    if (reset)   q <= '0;
    else if (en) q <= q + 1'b1;
endmodule

// Up/down counter with parallel load.
module updown #(parameter N = 4)
               (input  logic         clk, reset, load, up,
                input  logic [N-1:0] d,
                output logic [N-1:0] q);
  always_ff @(posedge clk)
    if (reset)     q <= '0;
    else if (load) q <= d;
    else if (up)   q <= q + 1'b1;
    else           q <= q - 1'b1;
endmodule

// Tick every M clocks: tick = 1 for one cycle, then the count restarts.
// On the 50 MHz board, M = 50_000_000 gives one tick per second.
module tick #(parameter M = 5, parameter W = 32)
             (input  logic clk, reset,
              output logic tick);
  logic [W-1:0] cnt;
  always_ff @(posedge clk)
    if (reset || cnt == M - 1) cnt <= '0;
    else                       cnt <= cnt + 1'b1;
  assign tick = (cnt == M - 1);
endmodule

// Counter that counts up and stops (saturates) at its top value.
module sat_counter #(parameter N = 3)
                    (input  logic         clk, reset,
                     output logic [N-1:0] q,
                     output logic         done);
  assign done = (q == '1);
  always_ff @(posedge clk)
    if (reset)      q <= '0;
    else if (!done) q <= q + 1'b1;
endmodule

// Shift register: serial in at the bottom, every bit moves up one place per edge.
module shiftreg #(parameter N = 4)
                 (input  logic         clk, reset, sin,
                  output logic [N-1:0] q);
  always_ff @(posedge clk)
    if (reset) q <= '0;
    else       q <= {q[N-2:0], sin};
endmodule

// Synchronizer: two flip-flops for an input from outside (a button).
module sync2(input  logic clk, d,
             output logic q);
  logic mid;
  always_ff @(posedge clk) begin
    mid <= d;
    q   <= mid;
  end
endmodule

// Rising-edge detector: pulse = 1 for one cycle when x goes 0 -> 1.
module rise_detect(input  logic clk, x,
                   output logic pulse);
  logic prev;
  always_ff @(posedge clk) prev <= x;
  assign pulse = x & ~prev;
endmodule

// ---------------------------------------------------------------- FSMs

// MOORE FSM template: output depends only on the state.
// Detects the pattern 1, 0, 1 on input a (overlapping): y = 1 for one cycle after it.
module moore101(input  logic clk, reset, a,
                output logic y);
  typedef enum logic [1:0] {S0, S1, S10, S101} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)                  // 1. state register
    if (reset) state <= S0;
    else       state <= nextstate;

  always_comb begin                         // 2. next-state logic
    nextstate = state;                      // stay unless an arrow says otherwise
    case (state)
      S0:   if (a) nextstate = S1;   else nextstate = S0;
      S1:   if (a) nextstate = S1;   else nextstate = S10;
      S10:  if (a) nextstate = S101; else nextstate = S0;
      S101: if (a) nextstate = S1;   else nextstate = S10;
      default:     nextstate = S0;
    endcase
  end

  assign y = (state == S101);               // 3. output logic (Moore: state only)
endmodule

// MEALY FSM template: output depends on the state AND the input.
// Same pattern 1, 0, 1: y = 1 in the same cycle as the last 1 arrives.
module mealy101(input  logic clk, reset, a,
                output logic y);
  typedef enum logic [1:0] {S0, S1, S10} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= S0;
    else       state <= nextstate;

  always_comb begin
    nextstate = state;
    case (state)
      S0:  if (a) nextstate = S1; else nextstate = S0;
      S1:  if (a) nextstate = S1; else nextstate = S10;
      S10: if (a) nextstate = S1; else nextstate = S0;
      default:    nextstate = S0;
    endcase
  end

  assign y = (state == S10) & a;            // Mealy: state and input
endmodule

// Traffic-light style FSM with a timer: stays in each state for a set number of ticks.
module light(input  logic       clk, reset,
             output logic [1:0] lamp);      // 0 green, 1 yellow, 2 red
  typedef enum logic [1:0] {GREEN, YELLOW, RED} statetype;
  statetype state, nextstate;
  logic [3:0] t;                            // cycles spent in this state
  logic       done;

  always_comb
    case (state)
      GREEN:   done = (t == 4'd3);          // green lasts 4 cycles
      YELLOW:  done = (t == 4'd0);          // yellow lasts 1 cycle
      default: done = (t == 4'd2);          // red lasts 3 cycles
    endcase

  always_ff @(posedge clk)
    if (reset) begin state <= GREEN; t <= '0; end
    else begin
      state <= nextstate;
      t     <= done ? 4'd0 : t + 4'd1;
    end

  always_comb begin
    nextstate = state;
    if (done)
      case (state)
        GREEN:   nextstate = YELLOW;
        YELLOW:  nextstate = RED;
        default: nextstate = GREEN;
      endcase
  end

  assign lamp = state;
endmodule

// ---------------------------------------------------------------- MEMORY

// RAM: write at the clock edge when we = 1, read any time (combinational read).
// To fill it from a file: add a file "ram.hex" in EDA Playground and uncomment:
//   initial $readmemh("ram.hex", mem);
module ram #(parameter AW = 4, parameter DW = 8)
            (input  logic          clk, we,
             input  logic [AW-1:0] a,
             input  logic [DW-1:0] wd,
             output logic [DW-1:0] rd);
  logic [DW-1:0] mem [0:2**AW-1];
  always_ff @(posedge clk)
    if (we) mem[a] <= wd;
  assign rd = mem[a];
endmodule

// ROM as a case statement.
module rom(input  logic [1:0] a,
           output logic [7:0] d);
  always_comb
    case (a)
      2'd0: d = 8'h11;
      2'd1: d = 8'h22;
      2'd2: d = 8'h33;
      default: d = 8'h44;
    endcase
endmodule

// RISC-V register file: 32 x 32 bits, two read ports, one write port, x0 is always 0.
module regfile(input  logic        clk, we3,
               input  logic [4:0]  a1, a2, a3,
               input  logic [31:0] wd3,
               output logic [31:0] rd1, rd2);
  logic [31:0] rf [31:0];
  always_ff @(posedge clk)
    if (we3) rf[a3] <= wd3;
  assign rd1 = (a1 != 0) ? rf[a1] : 32'b0;
  assign rd2 = (a2 != 0) ? rf[a2] : 32'b0;
endmodule

// ------------------------------------------------- RISC-V SINGLE-CYCLE PIECES (DDCA)

// Immediate extender. ImmSrc: 00 I-type, 01 S-type, 10 B-type, 11 J-type.
module extend(input  logic [31:7] instr,
              input  logic [1:0]  immsrc,
              output logic [31:0] immext);
  always_comb
    case (immsrc)
      2'b00: immext = {{20{instr[31]}}, instr[31:20]};                                  // I
      2'b01: immext = {{20{instr[31]}}, instr[31:25], instr[11:7]};                     // S
      2'b10: immext = {{20{instr[31]}}, instr[7], instr[30:25], instr[11:8], 1'b0};     // B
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
  assign RtypeSub = funct7b5 & opb5;        // sub only for R-type, not addi
  always_comb
    case (ALUOp)
      2'b00: ALUControl = 3'b000;           // add (lw, sw)
      2'b01: ALUControl = 3'b001;           // subtract (beq)
      default:
        case (funct3)
          3'b000:  if (RtypeSub) ALUControl = 3'b001; else ALUControl = 3'b000;  // sub / add, addi
          3'b010:  ALUControl = 3'b101;     // slt, slti
          3'b110:  ALUControl = 3'b011;     // or, ori
          3'b111:  ALUControl = 3'b010;     // and, andi
          default: ALUControl = 3'bxxx;
        endcase
    endcase
endmodule

// Memory-mapped output register (the Test 6 LEDR idea):
// a sw to address 8 also loads LEDR from bit 0 of the stored data.
module ledr_reg(input  logic        clk, reset, MemWrite,
                input  logic [31:0] ALUResult, WriteData,
                output logic        LEDR);
  always_ff @(posedge clk)
    if (reset)                                    LEDR <= 1'b0;
    else if (MemWrite && ALUResult[3:0] == 4'h8)  LEDR <= WriteData[0];
endmodule
