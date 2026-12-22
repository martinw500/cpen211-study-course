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
