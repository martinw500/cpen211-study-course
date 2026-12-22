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
