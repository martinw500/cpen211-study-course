# Code templates to save in EDA Playground and CPUlator

The final lets you keep saved code in EDA Playground. This page has tested starting points for everything the course asks you to write: SystemVerilog modules and testbenches, RISC-V assembly and C. Each box has a **Copy** button (top right).

Every file here was run before it went on this page:

- The SystemVerilog was simulated: the testbench tests all 34 modules and prints `done: 0 errors`.
- The assembly was run in a RISC-V simulator and printed the right answers, edge cases included (0, negative numbers, the largest int, an empty array).
- The C functions were compiled and tested.

The only exceptions are the board-only parts (LEDs, switches, the timer interrupt). No simulator here has the board's devices, so those copy the course's lecture code. Run them once in CPUlator before the exam.

The same files are in the course folder under `templates/`.

## Step 1: Save them in EDA Playground

1. Log in to EDA Playground (you'll need your login by heart in Lockdown Browser).
2. Paste `design.sv` below into the **right** pane and `testbench.sv` into the **left** pane.
3. Pick a simulator (Siemens Questa or Icarus Verilog) and press **Run**. The log should end with `done: 0 errors`.
4. Give the playground a name at the bottom, set it to **Private**, and press **Save**. Your saved playgrounds are listed under your account.
5. For the assembly and C, save a second playground: press **+** next to the file tabs to add files named `riscv.s`, `c-templates.c` and so on, and paste each one in. EDA Playground won't run them; they are your notes. To run them, paste them into CPUlator.

**One trap to remember.** The seven-segment displays are **active-low** on the raw FPGA pins (SystemVerilog in Quartus: a 0 lights a segment, digit 0 is `7'b1000000`). In CPUlator and C on the board's computer system they are **active-high** (a 1 lights a segment, digit 0 is `0x3f`). The templates use the right one in each place.

## Step 2: SystemVerilog modules (design.sv)

Gates, muxes, a decoder, a priority encoder, the seven-segment decoder, adders, an ALU with N Z C V flags, comparators, shifts, tristate, saturating add, flip-flops (synchronous and asynchronous reset), registers with enable, counters, a tick generator, a shift register, a synchronizer, an edge detector, Moore and Mealy FSMs, an FSM with a timer, RAM, ROM, a register file, and the RISC-V single-cycle extend unit, main decoder and ALU decoder. The last one, `ledr_reg`, is the Test 6 "LEDR at address 8" register.

```systemverilog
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
```

## Step 3: The testbench (testbench.sv)

Three styles of testbench: a loop over every input, a clocked test that waits for edges, and test vectors read from a file (at the bottom, commented out, with the steps to use it).

```systemverilog
// ============================================================================
// CPEN 211 templates: testbench.sv (paste into the LEFT pane of EDA Playground)
// Tests every module in design.sv. Press Run: the last line should be "done: 0 errors".
// Three testbench styles are shown: (1) loop over every input, (2) a clocked
// test, step by step, (3) test vectors from a file (at the bottom, commented out).
// To see waveforms: tick "Open EPWave after run" (the $dumpfile lines are below).
// ============================================================================
module testbench;
  int errors = 0;

  // check: compares what we got with what we expected, and counts mistakes.
  task automatic check(string what, logic [63:0] got, logic [63:0] want);
    if (got !== want) begin
      errors++;
      $display("WRONG %s: got %0h, expected %0h", what, got, want);
    end
  endtask

  // ---- clock: flips every 5 time units, so one period is 10 ----
  logic clk = 0;
  always #5 clk = ~clk;
  logic reset;

  // ---- combinational parts ----
  logic a, b, y_and, y_or, y_xor, y_nand, y_not_a;
  gates g(.a(a), .b(b), .y_and(y_and), .y_or(y_or), .y_xor(y_xor), .y_nand(y_nand), .y_not_a(y_not_a));

  logic [3:0] d0 = 4'd3, d1 = 4'd7, d2 = 4'd9, d3 = 4'd12, m2y, m4y;
  logic       s2;
  logic [1:0] s4;
  mux2 #(4) m2(.d0(d0), .d1(d1), .s(s2), .y(m2y));
  mux4 #(4) m4(.d0(d0), .d1(d1), .d2(d2), .d3(d3), .s(s4), .y(m4y));

  logic [1:0] da; logic [3:0] dy;
  dec2to4 dec(.a(da), .y(dy));

  logic [3:0] pa; logic [1:0] py; logic pv;
  prio4 pe(.a(pa), .y(py), .valid(pv));

  logic [3:0] hx; logic [6:0] hex;
  sevenseg ss(.x(hx), .hex(hex));

  logic [3:0] ra, rb, rs; logic rcin, rcout;
  ripple4 rip(.a(ra), .b(rb), .cin(rcin), .s(rs), .cout(rcout));

  logic [7:0] aa, ab, as_; logic acin, acout;
  adder #(8) add8(.a(aa), .b(ab), .cin(acin), .s(as_), .cout(acout));

  logic [7:0] xa, xb, xr; logic [2:0] xc; logic xn, xz, xcf, xv;
  alu #(8) alu8(.a(xa), .b(xb), .ALUControl(xc), .result(xr), .N_flag(xn), .Z(xz), .C(xcf), .V(xv));

  logic [7:0] ca, cb; logic ceq, cltu, clts;
  compare #(8) cmp(.a(ca), .b(cb), .eq(ceq), .lt_u(cltu), .lt_s(clts));

  logic [7:0] sa, sll, srl, sra; logic [2:0] sk;
  shifts sh(.a(sa), .k(sk), .sll(sll), .srl(srl), .sra(sra));

  logic [3:0] ta; logic ten; tri [3:0] ty;
  tristate #(4) tb4(.a(ta), .en(ten), .y(ty));

  logic [7:0] qa, qb, qy;
  sat_add #(8) sat(.a(qa), .b(qb), .y(qy));

  // ---- sequential parts ----
  logic dd, qs, qa_;
  dff_sync  f1(.clk(clk), .reset(reset), .d(dd), .q(qs));
  dff_async f2(.clk(clk), .reset(reset), .d(dd), .q(qa_));

  logic en; logic [7:0] rd8, rq8;
  regen #(8) r8(.clk(clk), .reset(reset), .en(en), .d(rd8), .q(rq8));

  logic [3:0] cq;
  counter #(4) cnt(.clk(clk), .reset(reset), .en(en), .q(cq));

  logic ld, up; logic [3:0] ud, uq;
  updown #(4) udc(.clk(clk), .reset(reset), .load(ld), .up(up), .d(ud), .q(uq));

  logic tk;
  tick #(.M(3)) tick3(.clk(clk), .reset(reset), .tick(tk));

  logic [2:0] scq; logic scdone;
  sat_counter #(3) satc(.clk(clk), .reset(reset), .q(scq), .done(scdone));

  logic sin; logic [3:0] shq;
  shiftreg #(4) shr(.clk(clk), .reset(reset), .sin(sin), .q(shq));

  logic sx, sq, pulse;
  sync2 syn(.clk(clk), .d(sx), .q(sq));
  rise_detect rd(.clk(clk), .x(sx), .pulse(pulse));

  logic fa, moore_y, mealy_y;
  moore101 mo(.clk(clk), .reset(reset), .a(fa), .y(moore_y));
  mealy101 me(.clk(clk), .reset(reset), .a(fa), .y(mealy_y));

  logic [1:0] lamp;
  light tl(.clk(clk), .reset(reset), .lamp(lamp));

  logic we; logic [3:0] ma; logic [7:0] mwd, mrd;
  ram #(4, 8) mem(.clk(clk), .we(we), .a(ma), .wd(mwd), .rd(mrd));

  logic [1:0] roma; logic [7:0] romd;
  rom rm(.a(roma), .d(romd));

  logic we3; logic [4:0] a1, a2, a3; logic [31:0] wd3, rd1, rd2;
  regfile rf(.clk(clk), .we3(we3), .a1(a1), .a2(a2), .a3(a3), .wd3(wd3), .rd1(rd1), .rd2(rd2));

  logic [31:0] instr, immext; logic [1:0] immsrc;
  extend ext(.instr(instr[31:7]), .immsrc(immsrc), .immext(immext));

  logic [6:0] op; logic [1:0] ResultSrc, ImmSrc, ALUOp; logic MemWrite, Branch, ALUSrc, RegWrite, Jump;
  maindec md(.op(op), .ResultSrc(ResultSrc), .MemWrite(MemWrite), .Branch(Branch), .ALUSrc(ALUSrc),
             .RegWrite(RegWrite), .Jump(Jump), .ImmSrc(ImmSrc), .ALUOp(ALUOp));

  logic opb5, f7b5; logic [2:0] f3, alucontrol;
  aludec ad(.opb5(opb5), .funct3(f3), .funct7b5(f7b5), .ALUOp(ALUOp), .ALUControl(alucontrol));

  logic lmw; logic [31:0] laddr, lwd; logic ledr;
  ledr_reg lr(.clk(clk), .reset(reset), .MemWrite(lmw), .ALUResult(laddr), .WriteData(lwd), .LEDR(ledr));

  initial begin
    $dumpfile("dump.vcd"); $dumpvars(0, testbench);

    // ===== Style 1: loop over every input combination =====
    for (int i = 0; i < 4; i++) begin
      {a, b} = i; #1;
      check("and",  y_and,  a & b);
      check("or",   y_or,   a | b);
      check("xor",  y_xor,  a ^ b);
      check("nand", y_nand, !(a & b));
      check("not",  y_not_a, !a);
    end

    s2 = 0; #1 check("mux2 s=0", m2y, 3);
    s2 = 1; #1 check("mux2 s=1", m2y, 7);
    for (int i = 0; i < 4; i++) begin
      s4 = i; #1 check("mux4", m4y, i == 0 ? 3 : i == 1 ? 7 : i == 2 ? 9 : 12);
      da = i; #1 check("dec2to4", dy, 4'b0001 << i);
    end

    pa = 4'b0110; #1 check("prio 0110", py, 2); check("prio valid", pv, 1);
    pa = 4'b0000; #1 check("prio none valid", pv, 0);

    hx = 4'h0; #1 check("7seg 0", hex, 7'b1000000);
    hx = 4'h1; #1 check("7seg 1", hex, 7'b1111001);
    hx = 4'h8; #1 check("7seg 8", hex, 7'b0000000);

    for (int i = 0; i < 512; i++) begin                 // every 4-bit a, b and cin
      {ra, rb, rcin} = i; #1;
      check("ripple4", {rcout, rs}, ra + rb + rcin);
    end

    aa = 8'd200; ab = 8'd100; acin = 0; #1 check("adder 200+100 sum", as_, 44); check("adder carry", acout, 1);

    xa = 8'h80; xb = 8'h01; xc = 3'b001; #1;          // 0x80 - 0x01
    check("alu sub", xr, 8'h7F); check("N", xn, 0); check("Z", xz, 0); check("C", xcf, 1); check("V", xv, 1);
    xa = 8'd3; xb = 8'd5; xc = 3'b001; #1;
    check("3-5", xr, 8'hFE); check("3-5 N", xn, 1); check("3-5 C (borrow)", xcf, 0);
    xa = 8'd5; xb = 8'd5; #1 check("5-5 Z", xz, 1);
    xa = 8'hFF; xb = 8'd1; xc = 3'b101; #1 check("slt -1<1", xr, 1);
    xa = 8'h7F; xb = 8'h80; xc = 3'b101; #1 check("slt 127<-128", xr, 0);
    xa = 8'h0C; xb = 8'h0A; xc = 3'b010; #1 check("and", xr, 8'h08);
    xc = 3'b011; #1 check("or", xr, 8'h0E);
    xa = 8'h7F; xb = 8'h01; xc = 3'b000; #1 check("127+1 V", xv, 1);

    ca = 8'hFF; cb = 8'h01; #1 check("eq", ceq, 0); check("ltu", cltu, 0); check("lts", clts, 1);

    sa = 8'b1111_0000; sk = 2; #1;
    check("sll", sll, 8'b1100_0000); check("srl", srl, 8'b0011_1100); check("sra", sra, 8'b1111_1100);

    ta = 4'd9; ten = 1; #1 check("tristate on", ty, 9);
    ten = 0; #1 check("tristate off", ty, 4'bzzzz);

    qa = 8'd200; qb = 8'd100; #1 check("sat 200+100", qy, 255);
    qa = 8'd20;  qb = 8'd30;  #1 check("sat 20+30", qy, 50);

    // ===== Style 2: clocked test. Change inputs, wait for an edge, check. =====
    reset = 1; en = 0; dd = 1; rd8 = 0; ld = 0; up = 1; ud = 0; sin = 0; sx = 0; fa = 0;
    we = 0; we3 = 0; lmw = 0;
    @(posedge clk); #1;
    check("dff_sync reset", qs, 0); check("counter reset", cq, 0);
    reset = 0;
    @(posedge clk); #1 check("dff_sync d=1", qs, 1);
    reset = 1; #1 check("async reset is instant", qa_, 0); check("sync reset waits", qs, 1);
    @(posedge clk); #1 reset = 0;

    en = 1; rd8 = 8'd42;
    @(posedge clk); #1 check("regen load", rq8, 42); check("counter 1", cq, 1);
    en = 0; rd8 = 8'd7;
    @(posedge clk); #1 check("regen hold", rq8, 42); check("counter hold", cq, 1);

    ld = 1; ud = 4'd5; @(posedge clk); #1 check("updown load", uq, 5);
    ld = 0; up = 0;    @(posedge clk); #1 check("updown down", uq, 4);

    sin = 1; @(posedge clk); #1 sin = 0; @(posedge clk); #1 sin = 1; @(posedge clk); #1;
    check("shiftreg", shq, 4'b0101);

    sx = 1; #1 check("rise pulse", pulse, 1);
    @(posedge clk); #1 check("sync after 1 edge", sq, 0); check("pulse gone", pulse, 0);
    @(posedge clk); #1 check("sync after 2 edges", sq, 1);

    // FSM: feed 1, 0, 1
    reset = 1; @(posedge clk); #1 reset = 0;
    fa = 1; @(posedge clk); #1;
    fa = 0; @(posedge clk); #1;
    fa = 1; #1 check("mealy y=1 before the edge", mealy_y, 1); check("moore y=0 before the edge", moore_y, 0);
    @(posedge clk); #1 check("moore y=1 after the edge", moore_y, 1);
    fa = 0;

    reset = 1; @(posedge clk); #1 reset = 0;
    check("light green", lamp, 0);
    repeat (4) @(posedge clk); #1 check("light yellow", lamp, 1);
    @(posedge clk); #1 check("light red", lamp, 2);
    repeat (3) @(posedge clk); #1 check("light green again", lamp, 0);

    reset = 1; @(posedge clk); #1 reset = 0;
    check("tick", tk, 0); @(posedge clk); @(posedge clk); #1 check("tick on 3rd", tk, 1);
    repeat (7) @(posedge clk); #1 check("sat_counter stops at 7", scq, 7); check("done", scdone, 1);

    we = 1; ma = 4'd3; mwd = 8'hAB; @(posedge clk); #1 we = 0;
    ma = 4'd3; #1 check("ram read", mrd, 8'hAB);
    roma = 2'd2; #1 check("rom", romd, 8'h33);

    we3 = 1; a3 = 5'd5; wd3 = 32'd99; @(posedge clk); #1;
    a3 = 5'd0; wd3 = 32'd123; @(posedge clk); #1 we3 = 0;
    a1 = 5'd5; a2 = 5'd0; #1 check("regfile x5", rd1, 99); check("regfile x0 stays 0", rd2, 0);

    instr = 32'h00530293; immsrc = 2'b00; #1 check("I imm: addi t0,t1,5", immext, 5);
    instr = 32'hFE512E23; immsrc = 2'b01; #1 check("S imm: sw t0,-4(sp)", immext, 32'hFFFFFFFC);
    instr = 32'hFE000EE3; immsrc = 2'b10; #1 check("B imm: beq x0,x0,-4", immext, 32'hFFFFFFFC);
    instr = 32'h008000EF; immsrc = 2'b11; #1 check("J imm: jal ra,8", immext, 8);

    op = 7'b0000011; #1 check("lw RegWrite", RegWrite, 1); check("lw ResultSrc", ResultSrc, 1); check("lw ALUSrc", ALUSrc, 1);
    op = 7'b0100011; #1 check("sw MemWrite", MemWrite, 1); check("sw RegWrite", RegWrite, 0);
    op = 7'b1100011; #1 check("beq Branch", Branch, 1); check("beq ALUOp", ALUOp, 1);
    op = 7'b0110011; opb5 = 1; f3 = 3'b000; f7b5 = 1; #1 check("sub", alucontrol, 3'b001);
    f7b5 = 0; #1 check("add", alucontrol, 3'b000);
    op = 7'b0010011; opb5 = 0; f7b5 = 1; #1 check("addi with bit 30 set is still add", alucontrol, 3'b000);

    lmw = 1; laddr = 32'd8; lwd = 32'd1; @(posedge clk); #1 check("LEDR store to 8", ledr, 1);
    lmw = 0; lwd = 32'd0; @(posedge clk); #1 check("LEDR holds without a store", ledr, 1);
    lmw = 1; laddr = 32'd4; @(posedge clk); #1 check("LEDR ignores address 4", ledr, 1);
    lmw = 0;

    $display("done: %0d errors", errors);
    $finish;
  end
endmodule

// ===== Style 3: test vectors from a file (template, commented out) =====
// In EDA Playground, press "+" next to the file tabs, add a file "vectors.txt",
// one test per line: inputs then expected output, in binary, e.g. for mux2 (s d0 d1 y):
//   0_0011_0111_0011
//   1_0011_0111_0111
// Then use this as the whole testbench instead of the one above:
//
// module tb_vectors;
//   logic clk = 0;
//   always #5 clk = ~clk;
//   logic [12:0] vectors [0:99];       // 13 bits per line, up to 100 lines
//   logic [12:0] v;
//   logic s; logic [3:0] d0, d1, y, want;
//   int i, errors;
//   mux2 #(4) dut(.d0(d0), .d1(d1), .s(s), .y(y));
//   initial begin
//     $readmemb("vectors.txt", vectors);
//     i = 0; errors = 0;
//   end
//   always @(posedge clk) begin          // apply one line per clock
//     v = vectors[i];
//     if (v === 13'bx) begin $display("done: %0d errors", errors); $finish; end
//     {s, d0, d1, want} = v;
//   end
//   always @(negedge clk) begin          // check half a cycle later
//     if (y !== want) begin errors++; $display("line %0d wrong: y=%b want=%b", i, y, want); end
//     i++;
//   end
// endmodule
```

## Step 4: RISC-V assembly (riscv.s)

A whole program for CPUlator. It prints through the JTAG UART (`ecall` doesn't print there). It has `putchar`, `puts` and `print_dec`; array sum, max and count; `strlen`, `strcpy`, `abs` and `min`; a recursive factorial; an iterative Fibonacci; and helpers for the switches, LEDs, HEX display, keys and an `mtime` delay.

```asm
# ============================================================================
# CPEN 211 templates: RISC-V assembly for CPUlator (pick the RISC-V RV32 system)
# Paste the whole file, press Compile and Load, then Continue.
# The JTAG UART box should show:  sum=21 max=12 neg=1 len=5 fact=120 fib=55
# Copy any function you need. Every function follows the calling convention:
#   arguments in a0-a7, answer in a0, may change t0-t6 and a0-a7,
#   must give back s0-s11, sp and ra (save them on the stack if it changes them).
# ============================================================================

.equ LEDR_BASE,  0xFF200000      # red LEDs: write a bit pattern
.equ HEX_BASE,   0xFF200020      # HEX3..HEX0, 8 bits per digit; here 1 = segment ON (0x3f shows 0)
                                 # (the raw FPGA pins in SystemVerilog are the opposite: active-low)
.equ SW_BASE,    0xFF200040      # slide switches: read
.equ KEY_BASE,   0xFF200050      # pushbuttons: read, 1 = pressed
.equ JTAG_UART,  0xFF201000      # data register; control register is at +4
.equ MTIME_BASE, 0xFF202100      # mtime lo at +0, hi at +4; mtimecmp lo +8, hi +12
.equ SDRAM_END,  0x03FFFFFF

.data
array:   .word 5, -3, 12, 7, 0       # 5 words; element i is at array + 4*i
N:       .word 5
msg:     .asciz "Hello"              # .asciz adds the 0 byte at the end (.ascii does not)
copybuf: .space 16                   # 16 bytes of room
digits:  .byte 0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x67   # 7-seg codes 0-9 (1 = segment on)

.text
.global _start
_start:
        li    sp, SDRAM_END-3        # stack at the top of memory (word-aligned)

        # ---- call each example and print "name=value " ----
        la    a0, s_sum
        call  puts
        la    a0, array
        la    t0, N
        lw    a1, 0(t0)
        call  sum_array              # a0 = 5 - 3 + 12 + 7 + 0 = 21
        call  print_dec

        la    a0, s_max
        call  puts
        la    a0, array
        li    a1, 5
        call  max_array              # 12
        call  print_dec

        la    a0, s_neg
        call  puts
        la    a0, array
        li    a1, 5
        call  count_neg              # 1
        call  print_dec

        la    a0, s_len
        call  puts
        la    a0, msg
        call  strlen                 # 5
        call  print_dec

        la    a0, s_fact
        call  puts
        li    a0, 5
        call  fact                   # 120
        call  print_dec

        la    a0, s_fib
        call  puts
        li    a0, 10
        call  fib                    # 55
        call  print_dec

        li    a0, 10                 # '\n' (new line) is ASCII 10
        call  putchar

stop:   j     stop                   # bare metal: nothing to return to, so loop forever

.data
s_sum:  .asciz "sum="
s_max:  .asciz " max="
s_neg:  .asciz " neg="
s_len:  .asciz " len="
s_fact: .asciz " fact="
s_fib:  .asciz " fib="
.text

# ============================================================================
# PRINTING through the JTAG UART (ecall does NOT print in CPUlator)
# ============================================================================

# putchar(a0 = character). Waits until the UART has room (WSPACE, control bits 31-16).
putchar:
        li    t0, JTAG_UART
pc_wait:
        lw    t1, 4(t0)              # control register
        srli  t1, t1, 16             # WSPACE = free slots
        beq   t1, zero, pc_wait      # 0 = full: poll again
        sw    a0, 0(t0)              # send the character
        ret

# puts(a0 = address of a 0-terminated string). Calls putchar, so it saves ra and s0.
puts:
        addi  sp, sp, -8
        sw    ra, 4(sp)
        sw    s0, 0(sp)
        mv    s0, a0                 # s0 survives the calls to putchar
puts_loop:
        lbu   a0, 0(s0)              # load one byte (unsigned)
        beq   a0, zero, puts_done    # the 0 byte ends the string
        call  putchar
        addi  s0, s0, 1              # next byte
        j     puts_loop
puts_done:
        lw    s0, 0(sp)
        lw    ra, 4(sp)
        addi  sp, sp, 8
        ret

# print_dec(a0 = signed number). Prints it in decimal. No mul/div needed:
# for each power of ten, count how many times it can be subtracted.
print_dec:
        addi  sp, sp, -16
        sw    ra, 12(sp)
        sw    s0, 8(sp)
        sw    s1, 4(sp)
        sw    s2, 0(sp)
        mv    s0, a0
        bge   s0, zero, pd_pos
        li    a0, 45                 # '-' is ASCII 45
        call  putchar
        sub   s0, zero, s0           # make it positive
pd_pos:
        la    s1, pow10              # s1 walks the table 1000000000 ... 1
        li    s2, 0                  # s2 = 1 once a nonzero digit has printed
pd_next:
        lw    t1, 0(s1)              # t1 = this power of ten
        beq   t1, zero, pd_done      # table ends with 0
        li    t2, 0                  # t2 = digit
pd_sub:
        bltu  s0, t1, pd_digit
        sub   s0, s0, t1
        addi  t2, t2, 1
        j     pd_sub
pd_digit:
        li    t3, 1
        beq   t1, t3, pd_print       # always print the last digit (so 0 prints "0")
        bne   t2, zero, pd_print
        beq   s2, zero, pd_skip      # skip leading zeros
pd_print:
        li    s2, 1
        addi  a0, t2, 48             # digit -> ASCII ('0' is 48)
        call  putchar
pd_skip:
        addi  s1, s1, 4
        j     pd_next
pd_done:
        lw    s2, 0(sp)
        lw    s1, 4(sp)
        lw    s0, 8(sp)
        lw    ra, 12(sp)
        addi  sp, sp, 16
        ret

.data
pow10:  .word 1000000000, 100000000, 10000000, 1000000, 100000, 10000, 1000, 100, 10, 1, 0
.text

# ============================================================================
# ARRAYS, STRINGS, LOOPS (pure functions: no devices)
# ============================================================================

# sum_array(a0 = address, a1 = n) -> a0 = sum. Loop tested at the top, so n = 0 gives 0.
sum_array:
        li    t0, 0                  # i
        li    t1, 0                  # total
sa_loop:
        bge   t0, a1, sa_done        # while (i < n)
        lw    t2, 0(a0)              # t2 = a[i]
        add   t1, t1, t2
        addi  a0, a0, 4              # next word: +4 bytes
        addi  t0, t0, 1
        j     sa_loop
sa_done:
        mv    a0, t1
        ret

# max_array(a0 = address, a1 = n >= 1) -> a0 = largest (signed). Indexing style: a + 4*i.
max_array:
        lw    t3, 0(a0)              # best = a[0]
        li    t0, 1                  # i = 1
ma_loop:
        bge   t0, a1, ma_done
        slli  t1, t0, 2              # t1 = 4*i
        add   t1, a0, t1             # t1 = &a[i]
        lw    t2, 0(t1)
        ble   t2, t3, ma_skip        # if (a[i] > best)
        mv    t3, t2                 #     best = a[i]
ma_skip:
        addi  t0, t0, 1
        j     ma_loop
ma_done:
        mv    a0, t3
        ret

# count_neg(a0 = address, a1 = n) -> a0 = how many elements are < 0.
count_neg:
        li    t1, 0
cn_loop:
        beq   a1, zero, cn_done      # count n down to 0
        lw    t2, 0(a0)
        bge   t2, zero, cn_skip
        addi  t1, t1, 1
cn_skip:
        addi  a0, a0, 4
        addi  a1, a1, -1
        j     cn_loop
cn_done:
        mv    a0, t1
        ret

# strlen(a0 = address of 0-terminated string) -> a0 = number of characters.
strlen:
        mv    t0, a0
sl_loop:
        lbu   t1, 0(t0)
        beq   t1, zero, sl_done
        addi  t0, t0, 1
        j     sl_loop
sl_done:
        sub   a0, t0, a0             # end address - start address
        ret

# strcpy(a0 = destination, a1 = source). Copies the bytes and the final 0.
strcpy:
sc_loop:
        lbu   t0, 0(a1)
        sb    t0, 0(a0)
        beq   t0, zero, sc_done
        addi  a0, a0, 1
        addi  a1, a1, 1
        j     sc_loop
sc_done:
        ret

# abs(a0) -> |a0|.    min(a0, a1) -> smaller (signed). if/else patterns.
abs:
        bge   a0, zero, abs_done
        sub   a0, zero, a0
abs_done:
        ret

min:
        blt   a0, a1, min_done       # if (a0 < a1) keep a0
        mv    a0, a1                 # else take a1
min_done:
        ret

# fact(a0 = n) -> n!  RECURSIVE: saves ra and n on the stack for each call.
fact:
        addi  sp, sp, -8
        sw    ra, 4(sp)
        sw    a0, 0(sp)              # keep n: the call below changes a0
        li    t0, 1
        bgt   a0, t0, fact_rec       # base case: n <= 1 returns 1
        li    a0, 1
        j     fact_ret
fact_rec:
        addi  a0, a0, -1
        call  fact                   # a0 = (n-1)!
        lw    t0, 0(sp)              # t0 = n
        mv    t1, a0                 # multiply n * (n-1)! by repeated adding
        li    a0, 0
fact_mul:
        beq   t0, zero, fact_ret
        add   a0, a0, t1
        addi  t0, t0, -1
        j     fact_mul
fact_ret:
        lw    ra, 4(sp)
        addi  sp, sp, 8
        ret

# fib(a0 = n) -> the nth Fibonacci number (fib(0) = 0, fib(1) = 1). ITERATIVE.
fib:
        li    t0, 0                  # a = fib(0)
        li    t1, 1                  # b = fib(1)
fib_loop:
        beq   a0, zero, fib_done
        add   t2, t0, t1             # next = a + b
        mv    t0, t1
        mv    t1, t2
        addi  a0, a0, -1
        j     fib_loop
fib_done:
        mv    a0, t0
        ret

# ============================================================================
# BOARD DEVICES (memory-mapped I/O). Not called above; call them from _start.
# ============================================================================

# switches_to_leds(): copy the 10 switches onto the 10 red LEDs, forever.
switches_to_leds:
        li    t0, SW_BASE
        li    t1, LEDR_BASE
stl_loop:
        lw    t2, 0(t0)
        sw    t2, 0(t1)
        j     stl_loop

# show_digit(a0 = 0..9): show it on HEX0 using the digits table.
show_digit:
        la    t0, digits
        add   t0, t0, a0             # byte table: address = digits + a0
        lbu   t1, 0(t0)
        li    t2, HEX_BASE
        sw    t1, 0(t2)              # HEX0 is bits 6-0 (the 0s in bits 31-8 blank HEX3-1)
        ret

# wait_key0(): wait until KEY0 is pressed, then until it is released.
wait_key0:
        li    t0, KEY_BASE
wk_down:
        lw    t1, 0(t0)
        andi  t1, t1, 1              # bit 0 = KEY0
        beq   t1, zero, wk_down
wk_up:
        lw    t1, 0(t0)
        andi  t1, t1, 1
        bne   t1, zero, wk_up
        ret

# delay(a0 = ticks; mtime adds 1 every 10 ns, so 100000 = 1 ms, max about 42 s).
# Polls mtime. Unsigned (now - start) < ticks still works when mtime_lo wraps.
delay:
        li    t0, MTIME_BASE
        lw    t1, 0(t0)              # start = mtime_lo
dl_loop:
        lw    t2, 0(t0)              # now
        sub   t2, t2, t1
        bltu  t2, a0, dl_loop
        ret

# set_bit / clear_bit / toggle_bit on the LEDs: read, modify, write back.
# a0 = bit number.
led_set:
        li    t0, LEDR_BASE
        lw    t1, 0(t0)
        li    t2, 1
        sll   t2, t2, a0             # mask = 1 << n
        or    t1, t1, t2             # set:    | mask
        sw    t1, 0(t0)
        ret
led_clear:
        li    t0, LEDR_BASE
        lw    t1, 0(t0)
        li    t2, 1
        sll   t2, t2, a0
        not   t2, t2
        and   t1, t1, t2             # clear:  & ~mask
        sw    t1, 0(t0)
        ret
led_toggle:
        li    t0, LEDR_BASE
        lw    t1, 0(t0)
        li    t2, 1
        sll   t2, t2, a0
        xor   t1, t1, t2             # toggle: ^ mask
        sw    t1, 0(t0)
        ret
```

## Step 5: A timer interrupt in assembly (riscv-timer-irq.s)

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

## Step 6: C (c-templates.c)

Printing through the JTAG UART; arrays, strings, pointers, `swap`, `reverse`; recursion; bit set, clear, toggle and fields; a struct; and the board devices through `volatile` pointers.

```c
/* ============================================================================
 * CPEN 211 templates: C for CPUlator (pick the RISC-V RV32 system, language C)
 * Paste the whole file, Compile and Load, then Continue.
 * The JTAG UART box should show:  sum=21 max=12 neg=1 len=5 swap=7,3 bits=13 fact=120
 * Copy any function you need.
 * ============================================================================ */
#include <stdint.h>

/* ---- device addresses on the DE10-Lite (volatile: every read/write really happens) ---- */
#define LEDR_BASE  0xFF200000   /* red LEDs: write a bit pattern */
#define HEX_BASE   0xFF200020   /* HEX3..HEX0, 8 bits each; here 1 = segment ON (0x3f shows 0) */
#define SW_BASE    0xFF200040   /* switches: read */
#define KEY_BASE   0xFF200050   /* pushbuttons: read, 1 = pressed */
#define JTAG_UART  0xFF201000   /* [0] data, [1] control (WSPACE = bits 31-16) */
#define MTIME_BASE 0xFF202100   /* [0] mtime lo, [1] mtime hi, [2] mtimecmp lo, [3] mtimecmp hi */

volatile uint32_t *const LEDR = (uint32_t *) LEDR_BASE;
volatile uint32_t *const HEX  = (uint32_t *) HEX_BASE;
volatile uint32_t *const SW   = (uint32_t *) SW_BASE;
volatile uint32_t *const KEY  = (uint32_t *) KEY_BASE;
volatile uint32_t *const UART = (uint32_t *) JTAG_UART;
volatile uint32_t *const MTIME = (uint32_t *) MTIME_BASE;

/* ============================== PRINTING ============================== */

/* Send one character: wait until the UART has room, then write it. */
void put_char(char c) {
  while ((UART[1] >> 16) == 0) { }      /* WSPACE = 0 means full: poll */
  UART[0] = c;
}

/* Send a 0-terminated string. */
void put_str(const char *s) {
  while (*s != '\0') {
    put_char(*s);
    s++;
  }
}

/* Print a signed int in decimal. */
void put_int(int x) {
  char buf[12];
  int i = 0;
  unsigned u = x;
  if (x < 0) { put_char('-'); u = -(unsigned)x; }
  do {                                  /* digits come out last-first */
    buf[i++] = '0' + u % 10;
    u = u / 10;
  } while (u != 0);
  while (i > 0) put_char(buf[--i]);     /* print them in the right order */
}

/* ======================= ARRAYS, STRINGS, POINTERS ======================= */

int sum_array(const int *a, int n) {    /* a[i] is the same as *(a + i) */
  int total = 0;
  for (int i = 0; i < n; i++) total += a[i];
  return total;
}

int max_array(const int *a, int n) {    /* n >= 1 */
  int best = a[0];
  for (int i = 1; i < n; i++)
    if (a[i] > best) best = a[i];
  return best;
}

int count_neg(const int *a, int n) {
  int count = 0;
  for (int i = 0; i < n; i++)
    if (a[i] < 0) count++;
  return count;
}

int str_len(const char *s) {            /* walk a pointer to the 0 byte */
  const char *p = s;
  while (*p != '\0') p++;
  return p - s;
}

void str_copy(char *dst, const char *src) {
  while ((*dst++ = *src++) != '\0') { }
}

void swap(int *a, int *b) {             /* pass addresses so the caller's variables change */
  int t = *a;
  *a = *b;
  *b = t;
}

void reverse(int *a, int n) {
  for (int i = 0, j = n - 1; i < j; i++, j--) swap(&a[i], &a[j]);
}

int fact(int n) {                       /* recursive */
  if (n <= 1) return 1;
  return n * fact(n - 1);
}

/* ============================== BITS ============================== */

uint32_t set_bit(uint32_t x, int n)    { return x | (1u << n); }
uint32_t clear_bit(uint32_t x, int n)  { return x & ~(1u << n); }
uint32_t toggle_bit(uint32_t x, int n) { return x ^ (1u << n); }
uint32_t get_bit(uint32_t x, int n)    { return (x >> n) & 1u; }
uint32_t get_field(uint32_t x, int lo, int width) {   /* bits lo .. lo+width-1 */
  return (x >> lo) & ((1u << width) - 1u);
}

int count_ones(uint32_t x) {
  int c = 0;
  while (x != 0) { c += x & 1u; x >>= 1; }
  return c;
}

/* A struct: fields side by side in memory. p->x means (*p).x. */
struct point { int x, y; };
void move_point(struct point *p, int dx, int dy) { p->x += dx; p->y += dy; }

/* ========================== BOARD DEVICES ========================== */

const uint8_t digit_code[10] = {0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x67};

void show_digit(int d) { *HEX = digit_code[d]; }          /* on HEX0 */
void switches_to_leds(void) { *LEDR = *SW; }               /* call it in a loop */
void led_on(int n)  { *LEDR = *LEDR | (1u << n); }        /* read, modify, write back */
void led_off(int n) { *LEDR = *LEDR & ~(1u << n); }

void wait_key0(void) {                  /* wait for a press, then the release */
  while ((*KEY & 1u) == 0) { }
  while ((*KEY & 1u) != 0) { }
}

/* Busy-wait: mtime adds 1 every 10 ns, so ticks = 100000 is 1 ms. */
void delay(uint32_t ticks) {
  uint32_t start = MTIME[0];
  while ((uint32_t)(MTIME[0] - start) < ticks) { }   /* unsigned: works across a wrap */
}

/* Steady beat without drift: set the next deadline from the last one, not from now.
 *   uint32_t next = MTIME[0];
 *   while (1) { next += PERIOD; while ((int32_t)(MTIME[0] - next) < 0) { }  do_step(); }
 */

/* ============================== MAIN ============================== */

#ifndef TESTING
int main(void) {
  int a[5] = {5, -3, 12, 7, 0};
  put_str("sum=");  put_int(sum_array(a, 5));
  put_str(" max="); put_int(max_array(a, 5));
  put_str(" neg="); put_int(count_neg(a, 5));
  put_str(" len="); put_int(str_len("Hello"));
  int x = 3, y = 7;
  swap(&x, &y);
  put_str(" swap="); put_int(x); put_char(','); put_int(y);
  put_str(" bits="); put_int(set_bit(5, 3));
  put_str(" fact="); put_int(fact(5));
  put_char('\n');
  while (1) { }                         /* bare metal: never return from main */
}
#endif
```

## Step 7: A timer interrupt in C (c-timer-irq.c)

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
