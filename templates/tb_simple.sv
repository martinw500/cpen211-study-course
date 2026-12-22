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
