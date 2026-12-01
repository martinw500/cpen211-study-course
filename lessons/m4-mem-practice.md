# Course practice: memories and logic arrays

Questions from the course's own material, plus new ones, on everything in this unit: memory arrays, RAM and ROM, register files, lookup tables, PLAs and FPGA logic elements. Take your time and use the hints. Exercises 5.59 and 5.61 and the lecture's LE examples were already used in [Logic from a lookup table](#/m4-mem-4) and [Logic arrays: PLAs and FPGAs](#/m4-mem-5), so they are not repeated here.

## From the textbook problem set

### Exercise 5.56: a code that fixes a flipped bit

**From DDCA Exercise 5.56 (no solution in the book):** "The English language has a good deal of redundancy that allows us to reconstruct garbled transmissions. Binary data can also be transmitted in redundant form to allow error correction. For example, the number 0 could be coded as 00000 and the number 1 could be coded as 11111. The value could then be sent over a noisy channel that might flip up to two of the bits. The receiver could reconstruct the original data because a 0 will have at least three of the five received bits as 0's; similarly, a 1 will have at least three 1's. (a) Propose an encoding to send 00, 01, 10, or 11 encoded using five bits of information such that all errors that corrupt one bit of the encoded data can be corrected. Hint: the encodings 00000 and 11111 for 00 and 11, respectively, will not work. (b) Design a circuit that receives your five-bit encoded data and decodes it to 00, 01, 10, or 11, even if one bit of the transmitted data has been changed. (c) Suppose you wanted to change to an alternative 5-bit encoding. How might you implement your design to make it easy to change the encoding without having to use different hardware?"

For (a): the receiver can fix any one flipped bit when every pair of codewords differs in **at least 3 bits**. Then a word with one flipped bit is 1 bit from its own codeword, and at least 2 bits from every other. If two codewords differed in only 2 bits, a word in between would be 1 bit from both, and the receiver could not tell which was sent.

```quiz
Part (a): which set of five-bit codewords for 00, 01, 10 and 11 lets the receiver fix any single flipped bit?

- [ ] 00 = 00000, 01 = 00111, 10 = 11000, 11 = 11111 :: 00000 and 11000 differ in only 2 bits. If 10000 arrives, it is one flip from both, so it cannot be fixed.
- [ ] 00 = 00000, 01 = 00011, 10 = 11100, 11 = 11111 :: 00000 and 00011 differ in only 2 bits. If 00001 arrives, it is one flip from both, so it cannot be fixed.
- [x] 00 = 00000, 01 = 01011, 10 = 10101, 11 = 11110
- [ ] 00 = 00000, 01 = 01010, 10 = 10101, 11 = 11111 :: 00000 and 01010 differ in only 2 bits. If 00010 arrives, it is one flip from both, so it cannot be fixed.

> Every pair in the third set differs in at least 3 bits (checked: the smallest difference is 3, between 00000 and 01011). So a single flipped bit leaves the word nearest to what was sent. The other sets each have a pair of codewords only 2 bits apart.
```

Now (b), using the third code: 00 = 00000, 01 = 01011, 10 = 10101, 11 = 11110.

```code
title: From DDCA Exercise 5.56 (b): a decoder that fixes one flip
lang: sv
hint: Press Check. The starter always answers 00, so only the cases for 00 pass.
hint: `r ^ c` has a 1 wherever `r` and the codeword `c` differ. The word is within one flip of `c` when `r ^ c` has at most one 1. A number `e` has at most one 1 bit when `(e & (e - 1)) == 0`.
hint: Make `e1 = r ^ 5'b01011`, `e2 = r ^ 5'b10101`, `e3 = r ^ 5'b11110`. Answer 01 if `e1` has at most one 1, 10 if `e2` does, 11 if `e3` does, and 00 otherwise.
Write `decode5`: the received word `r` is a codeword (00 = 00000, 01 = 01011, 10 = 10101, 11 = 11110) with at most one bit flipped. Output the two-bit value that was sent.

~~~starter
module decode5(input logic [4:0] r, output logic [1:0] d);
  assign d = 2'b00;
endmodule
~~~
~~~check
logic [4:0] r;
logic [1:0] d;
decode5 dut(.r(r), .d(d));
logic [4:0] code [3:0];
initial begin
  code[0] = 5'b00000; code[1] = 5'b01011; code[2] = 5'b10101; code[3] = 5'b11110;
  for (int k = 0; k < 4; k++) begin
    r = code[k]; #1
    `CHECK($sformatf("sent %b, no flip", code[k]), d, k[1:0])
    for (int bit_i = 0; bit_i < 5; bit_i++) begin
      r = code[k] ^ (5'b1 << bit_i); #1
      `CHECK($sformatf("sent %b, bit %0d flipped (received %b)", code[k], bit_i, r), d, k[1:0])
    end
  end
  $finish;
end
~~~
~~~solution
module decode5(input logic [4:0] r, output logic [1:0] d);
  logic [4:0] e1, e2, e3;
  assign e1 = r ^ 5'b01011;
  assign e2 = r ^ 5'b10101;
  assign e3 = r ^ 5'b11110;
  assign d = ((e1 & (e1 - 5'd1)) == 0) ? 2'b01 :
             ((e2 & (e2 - 5'd1)) == 0) ? 2'b10 :
             ((e3 & (e3 - 5'd1)) == 0) ? 2'b11 : 2'b00;
endmodule
~~~
```

```quiz
Part (c): you want to be able to change the 5-bit encoding without changing hardware. Pick every point that belongs in a good answer. Try writing your own answer first.

- [x] Build the decoder as a lookup table: the 5-bit received word is the address, and the stored word is the 2-bit answer.
- [x] A memory of 2^5 = 32 words of 2 bits is enough, because there are only 32 possible received words.
- [x] To switch to another encoding, load different contents into the memory. The memory and its wiring stay the same.
- [ ] Use one comparator per codeword, with each codeword as a constant. :: Changing a codeword then changes the constants, which means rebuilding that hardware. That is what part (b) did.
- [ ] Add a sixth bit to the code, so that two flipped bits can be fixed. :: That makes the code stronger, but it does not make the encoding easier to change.

> Model answer: store the decoder in a ROM (or any memory, a lookup table). The received 5-bit word is the address and the stored word is the decoded 2 bits, so a table of 32 words covers every case, flipped bits included. To use another encoding you only change the contents of the table, not the circuit. This is the idea from [Logic from a lookup table](#/m4-mem-4).
```

### Exercise 5.57: how Flash works

**From DDCA Exercise 5.57:** "Flash EEPROM, simply called Flash memory, is a fairly recent invention that has revolutionized consumer electronics. Research and explain how Flash memory works. Use a diagram illustrating the floating gate. Describe how a bit in the memory is programmed. Properly cite your sources." The book has a solution. In Lecture 11 (slide 45) the inventor, Fujio Masuoka, is said to have named it after a camera flash, because erasing the memory reminded him of one.

```quiz
Explain in your own words how a Flash bit is stored and programmed, then pick every point that belongs in a good answer.

- [x] The cell is a transistor with an extra **floating gate**, completely surrounded by insulating oxide, between the control gate and the channel.
- [x] Programming puts electrons on the floating gate: a large voltage on the control gate makes them tunnel through the thin oxide.
- [x] The trapped electrons block the effect of the control gate, so a programmed cell stays OFF when the wordline is HIGH, and reads as 0.
- [x] Erasing reverses the process with the opposite voltage. The charge stays on the floating gate with the power off, so Flash is non-volatile.
- [ ] The bit is a charge on a capacitor that a small circuit refreshes every few milliseconds. :: That is DRAM. Flash needs no refresh and no power to keep its bit.
- [ ] The bit is a loop of two inverters that holds its value while power is on. :: That is SRAM, which loses its bit when power goes off.

> Model answer: a Flash cell is a transistor with a floating gate, a piece of conductor completely surrounded by insulating oxide. To program a bit, a large voltage on the control gate makes electrons tunnel onto the floating gate. Because the gate is insulated, the charge stays for years with no power. Those electrons block the effect of the control gate, so when the wordline is HIGH the programmed cell does not conduct (it reads 0), while an unprogrammed cell does conduct (it reads 1). Erasing removes the electrons with the opposite voltage. This is the book's explanation (Exercise 5.57's solution), and it is why Flash is non-volatile but slow to write.
```

## New questions

These are not official course questions.

### RAM timing

```quiz
A 8 x 4 RAM has rising edges at t = 5, 15, 25 and 35. Its inputs are set as follows, and they stay at those values until the next row:

~~~text
t = 1:   we = 1, a = 2, wd = 9
t = 11:  we = 1, a = 5, wd = 3
t = 21:  we = 0, a = 2, wd = 7
t = 31:  we = 1, a = 2, wd = 12
~~~

The read is `assign rd = RAM[a];`. What does `rd` show at t = 33? Type one decimal number.

= 9
hint: Which edges wrote to address 2? Remember that a write is stored at the rising edge, not when the inputs are set.
hint: The edge at t = 25 has `we = 0`, so it stores nothing. The write of 12 happens at t = 35, after the question.

> Address 2 was written at the edge at t = 5 with 9. The edge at t = 25 had `we = 0`, so the 7 was never stored. The write of 12 comes at t = 35, so at t = 33 the word is still 9. At t = 36 it would show 12.
```

### Register file

```quiz
A register file has 4 registers of 4 bits, two read ports and one write port, and register 0 reads as 0. Its inputs, with edges at t = 5 and t = 15:

~~~text
t = 1:   wen = 1, wsel = 2, din = 7        (then the edge at t = 5)
t = 6:   wen = 1, wsel = 0, din = 5        (then the edge at t = 15)
t = 16:  wen = 1, wsel = 2, din = 3        (edge at t = 25 comes later)
~~~

At t = 20, port A reads register 0 and port B reads register 2. Type `qa` then `qb` as two decimal digits.

= 07
hint: What is in register 2 just before the edge at t = 25, and what does a read of register 0 give?
hint: The write of 3 into register 2 happens at t = 25. Register 0 was written 5 at t = 15, but reads of register 0 give 0.

> `qa` is 0: reading register 0 always gives 0, even though a 5 was written to it. `qb` is 7: register 2 was loaded with 7 at t = 5, and the write of 3 does not happen until the edge at t = 25. So the answer is 07.
```

### Which memory?

```quiz
A phone camera saves photos. The photos must still be there when the battery is flat for a month, and they are written only now and then. Which memory fits?

- [ ] SRAM, because it is the fastest memory there is. :: SRAM is fast, but it loses its contents when power is lost. A flat battery would lose every photo.
- [x] Flash, which can be rewritten and is non-volatile.
- [ ] DRAM, because it is cheap and dense, so photos fit. :: DRAM is cheap, but its charge leaks within milliseconds even with power, and it is lost when the power is off.
- [ ] ROM, because its contents can never be lost. :: ROM keeps its contents, but the camera could never write new photos to it.

> Photos need non-volatile storage that can be rewritten: Flash. SRAM and DRAM are volatile. A ROM cannot be written after it is built. Flash writes slowly, which is fine for photos.
```

```quiz
A processor needs a small, very fast memory right next to its logic, for the data it used most recently. Cost per bit matters less than speed. Which memory fits?

- [ ] DRAM, because one transistor per bit means the smallest cell. :: DRAM is dense, but a read drains it and it needs refreshing, so it is slower. It is used for the large main memory.
- [ ] Flash, because it keeps the data when the power goes off. :: Flash is slow to write, and speed is the point here. Keeping data with no power is not needed for a cache.
- [ ] ROM, because its read is only a lookup. :: A cache must be written all the time, with newly used data. A ROM cannot be written.
- [x] SRAM, because it is fast and needs no refresh.

> Fast and small points to SRAM. The lecture says SRAM sits inside the processor in small amounts, while the slower, cheaper DRAM is the large main memory outside the chip.
```

### Counting logic elements

```quiz
How many Cyclone IV LEs does a 12-input XOR need? Type the number.

= 4
hint: One LE takes four inputs. Each LE after the first can take three new inputs, because one of its four inputs is the previous result.
hint: 4 + 3 + 3 = 10, which is too few. 4 + 3 + 3 + 3 = 13 covers 12.

> The first LE XORs 4 inputs (4 covered). Each next LE XORs the previous result with 3 more inputs: 7, 10, and 13 inputs after the fourth LE. Three LEs cover only 10 inputs, so 12 inputs need 4 LEs.
```

```quiz
An 8-bit register has a clock enable `en` and a synchronous reset `rst`. Each bit's next value is: 0 if `rst`, else `d` if `en`, else its own current value. How many LEs does the whole register need? Type the number.

= 8
hint: How many inputs does one bit's next-value function have? List them: `rst`, `en`, `d`, and its current value.
hint: That is four inputs, so each bit's function fits in a single LE, and the LE has a flip-flop of its own for the stored bit.

> One bit's next value depends on four things: `rst`, `en`, `d` and its own current value. A function of four inputs fits one LE, whose flip-flop holds the bit. Eight bits take 8 LEs. Adding the enable and reset cost nothing extra.
```

```code
title: Configure an LE as a majority gate
lang: sv
hint: Press Check. The starter's `cfg` is all zeros, so the output never becomes 1.
hint: The majority of `in[0]`, `in[1]` and `in[2]` is 1 at addresses 3, 5, 6 and 7 (and the same with `in[3]` = 1, which is ignored).
hint: Those bits make the low byte 11101000, and the high byte repeats it: `.cfg(16'hE8E8)`.
Fix `maj_le`: `y` is 1 when at least two of `a`, `b`, `c` are 1. The LE `le` is given, used as a plain gate. The inputs are `in[0] = a`, `in[1] = b`, `in[2] = c`, and `in[3]` is tied to 0. Only `cfg` needs to change.

~~~starter
module le(input logic clk, use_ff, input logic [15:0] cfg,
          input logic [3:0] in, output logic y);
  logic q = 1'b0;
  logic lut_out;
  assign lut_out = cfg[in];
  always_ff @(posedge clk) q <= lut_out;
  assign y = use_ff ? q : lut_out;
endmodule

module maj_le(input logic a, b, c, output logic y);
  le u(.clk(1'b0), .use_ff(1'b0), .cfg(16'h0000), .in({1'b0, c, b, a}), .y(y));
endmodule
~~~
~~~check
logic a, b, c, y;
maj_le dut(.a(a), .b(b), .c(c), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {c, b, a} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, (a & b) | (a & c) | (b & c))
  end
  $finish;
end
~~~
~~~solution
module le(input logic clk, use_ff, input logic [15:0] cfg,
          input logic [3:0] in, output logic y);
  logic q = 1'b0;
  logic lut_out;
  assign lut_out = cfg[in];
  always_ff @(posedge clk) q <= lut_out;
  assign y = use_ff ? q : lut_out;
endmodule

module maj_le(input logic a, b, c, output logic y);
  le u(.clk(1'b0), .use_ff(1'b0), .cfg(16'hE8E8), .in({1'b0, c, b, a}), .y(y));
endmodule
~~~
```

## Recap

- A code corrects one flipped bit when every two codewords differ in at least 3 bits. Storing the decoder in a memory lets you change the code by changing contents.
- Flash stores a bit as charge on a floating gate, which keeps it with no power. DRAM leaks and needs refresh, SRAM is fast but loses its bit without power, and ROM cannot be written.
- A RAM write lands at the rising edge only if `we = 1`. A read shows the old word until then.
- A register file reads register 0 as 0 whatever was written to it, and a read in a cycle with a write to the same register sees the old value.
- A 4-input LE holds any function of up to 4 inputs, and chained LEs cover bigger ones.
