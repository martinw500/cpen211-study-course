# Logic from a lookup table

```video
KBLery-6LKU | DDCA Ch5 - Part 15: ROMs (Read Only Memories) · Sarah Harris · 9 min
```

By the end of this lesson you can read a ROM drawn in dot notation, use a ROM to build any small combinational function (the inputs are the address and the outputs are the stored word), and say when that is a bad idea.

## Step 1: Dot notation

A ROM's contents are fixed when it is built. To draw one, you do not draw every bit cell. You draw a **dot** where a cell holds a 1.

The reason is physical. Recall from [Memory arrays](#/m4-mem-1) that a bitline is pulled HIGH, and a cell that holds 0 has a transistor that pulls its bitline LOW when its wordline is on. So where there is **no transistor** the bitline stays HIGH and reads 1. In Lecture 11's notation, a dot means no transistor, so the bit cell holds 1. No dot means 0.

Here is the ROM from Lecture 11 (slide 46): a 2:4 decoder on the left makes one wordline for each address, and the dots sit where a bit is 1.

```text
               Data2  Data1  Data0
address 11            ●
address 10     ●
address 01     ●      ●
address 00            ●      ●
```

Read each row left to right, a dot as 1 and a gap as 0: address 11 holds 010, address 10 holds 100, address 01 holds 110, address 00 holds 011. These are the same four words as the array in the first lesson of this unit.

```code
title: Read the dots into a ROM
lang: sv
hint: Press Check. The starter has the array but no contents.
hint: Row by row, a dot is 1 and a gap is 0. Address 11 has dots under Data2 and Data0, so it holds 101.
hint: `ROM[3] = 3'b101; ROM[2] = 3'b001; ROM[1] = 3'b111; ROM[0] = 3'b010;`
Write `dotrom`, the ROM drawn below, by filling the array in an `initial` block. Address 3 is the top row (11), address 0 the bottom row (00).

~~~text
               Data2  Data1  Data0
address 11     ●             ●
address 10                   ●
address 01     ●      ●      ●
address 00            ●
~~~

~~~starter
module dotrom(input logic [1:0] a, output logic [2:0] rd);
  logic [2:0] ROM [3:0];
  assign rd = ROM[a];
endmodule
~~~
~~~check
logic [1:0] a;
logic [2:0] rd;
dotrom dut(.a(a), .rd(rd));
initial begin
  a = 2'b11; #1 `CHECK("address 11", rd, 3'b101)
  a = 2'b10; #1 `CHECK("address 10", rd, 3'b001)
  a = 2'b01; #1 `CHECK("address 01", rd, 3'b111)
  a = 2'b00; #1 `CHECK("address 00", rd, 3'b010)
  $finish;
end
~~~
~~~solution
module dotrom(input logic [1:0] a, output logic [2:0] rd);
  logic [2:0] ROM [3:0];
  initial begin
    ROM[3] = 3'b101;
    ROM[2] = 3'b001;
    ROM[1] = 3'b111;
    ROM[0] = 3'b010;
  end
  assign rd = ROM[a];
endmodule
~~~
```

```quiz
In the slide-46 ROM above, read the Data1 column from address 11 at the top down to address 00. Type it as four bits.

= 1011
hint: Look only at the middle column. Which rows have a dot there?
hint: Dots at addresses 11, 01 and 00; a gap at address 10.

> The Data1 column has a dot at 11, a gap at 10, and dots at 01 and 00. Reading a dot as 1 gives 1, 0, 1, 1 from top to bottom. That column is the truth table of the function Data1 = A1' + A0.
```

## Step 2: A truth table is a ROM

Here is what makes a ROM useful for logic. Look at the slide-46 ROM again, with the address as the *input* of a function and each column as an *output*:

```text
A1 A0 | Data2 Data1 Data0
 0  0 |   0     1     1
 0  1 |   1     1     0
 1  0 |   1     0     0
 1  1 |   0     1     0
```

It is a truth table. Column Data2 is 1 when `A1` and `A0` differ, so Data2 = A1 ⊕ A0. Column Data1 is 0 only for `10`, so Data1 = A1' + A0. Column Data0 is 1 only for `00`, so Data0 = A1'A0'.

To go the other way, write the truth table of what you want, and store each row's outputs as the word at that address. The inputs are the address, so the ROM needs no gates. For `Y = A XNOR B`: the rows `00` and `11` give 1, so the ROM words (at addresses 00, 01, 10, 11) are 1, 0, 0, 1.

The next block is a lecture example. The address is `{A, B}` (so address 10 means `A = 1, B = 0`), and the word is `{X, Y, Z}`.

```code
title: From Lecture 11 (Oct 15): logic with a ROM
lang: sv
hint: Press Check. The starter has the array, but nothing is stored.
hint: Write the truth table first. Address 00: X=0, Y=0, Z=0. Address 01 (A=0, B=1): X=0, Y=1, Z=0. Then 10 and 11.
hint: `ROM[0] = 3'b000; ROM[1] = 3'b010; ROM[2] = 3'b011; ROM[3] = 3'b110;`
Slide 47 asks for `X = AB`, `Y = A + B` and `Z = A B'` from one 2^2 x 3 ROM. Fill the ROM so that `x`, `y`, `z` are those functions of `a` and `b`. The word is `{X, Y, Z}`.

~~~starter
module rom_xyz(input logic a, b, output logic x, y, z);
  logic [2:0] ROM [3:0];
  assign {x, y, z} = ROM[{a, b}];
endmodule
~~~
~~~check
logic a, b, x, y, z;
rom_xyz dut(.a(a), .b(b), .x(x), .y(y), .z(z));
initial begin
  for (int i = 0; i < 4; i++) begin
    {a, b} = i[1:0]; #1
    `CHECK($sformatf("a=%b b=%b: x (AB)", a, b), x, a & b)
    `CHECK($sformatf("a=%b b=%b: y (A+B)", a, b), y, a | b)
    `CHECK($sformatf("a=%b b=%b: z (AB')", a, b), z, a & ~b)
  end
  $finish;
end
~~~
~~~solution
module rom_xyz(input logic a, b, output logic x, y, z);
  logic [2:0] ROM [3:0];
  initial begin
    ROM[0] = 3'b000;
    ROM[1] = 3'b010;
    ROM[2] = 3'b011;
    ROM[3] = 3'b110;
  end
  assign {x, y, z} = ROM[{a, b}];
endmodule
~~~
```

```code
title: A half adder as a ROM
lang: sv
hint: Press Check. The starter has the array but nothing is stored.
hint: The word is the 2-bit sum `{cout, s}` of `a + b`: 0+0=00, 0+1=01, 1+0=01, 1+1=10.
hint: `ROM[0] = 2'b00; ROM[1] = 2'b01; ROM[2] = 2'b01; ROM[3] = 2'b10;`
Fill the ROM of `rom_ha` so that `s` is the sum bit and `cout` the carry of adding the bits `a` and `b`. The address is `{a, b}` and the word is `{cout, s}`.

~~~starter
module rom_ha(input logic a, b, output logic cout, s);
  logic [1:0] ROM [3:0];
  assign {cout, s} = ROM[{a, b}];
endmodule
~~~
~~~check
logic a, b, cout, s;
rom_ha dut(.a(a), .b(b), .cout(cout), .s(s));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0: s", s, 1'b0)
  `CHECK("a=0 b=0: cout", cout, 1'b0)
  a = 0; b = 1; #1 `CHECK("a=0 b=1: s", s, 1'b1)
  `CHECK("a=0 b=1: cout", cout, 1'b0)
  a = 1; b = 0; #1 `CHECK("a=1 b=0: s", s, 1'b1)
  `CHECK("a=1 b=0: cout", cout, 1'b0)
  a = 1; b = 1; #1 `CHECK("a=1 b=1: s", s, 1'b0)
  `CHECK("a=1 b=1: cout", cout, 1'b1)
  $finish;
end
~~~
~~~solution
module rom_ha(input logic a, b, output logic cout, s);
  logic [1:0] ROM [3:0];
  initial begin
    ROM[0] = 2'b00;
    ROM[1] = 2'b01;
    ROM[2] = 2'b01;
    ROM[3] = 2'b10;
  end
  assign {cout, s} = ROM[{a, b}];
endmodule
~~~
```

## Step 3: Any memory is a lookup table

[Logic from multiplexers](#/m2-block-2) already used a mux as a lookup table: the inputs went on the select and the truth table's output column went on the data inputs. A ROM is the same idea, with the mux's data inputs turned into stored bits and the select into an address decoder. Several functions can share one decoder, one column each.

Nothing in this needs the memory to be read-only. A RAM that is loaded with the same words does the same job, and can be re-loaded with a different function. Any memory used this way is called a **lookup table** (LUT): you look up the output at each input combination. [The next lesson](#/m4-mem-5) shows that this is what an FPGA is built from.

Notice that a ROM for a function of N inputs always has 2^N words, however simple the function is. You fill it by working out each row, so a loop in the `initial` block can work it out for you.

```code
title: From DDCA Exercise 5.59: three functions, one ROM
lang: sv
hint: Press Check. The starter reads a ROM that holds nothing.
hint: Loop over all 16 addresses. The address bits are A = i[3], B = i[2], C = i[1], D = i[0]. Store the three outputs in one word.
hint: `ROM[i] = {A & B | B & ~C & D | ~A & ~B, A & B | B & D, A | B | C | D};` with `A = i[3]` and so on.
**From DDCA Exercise 5.59:** "Implement the following functions using a single 16 × 3 ROM. Use dot notation to indicate the ROM contents. (a) X = AB + BC'D + A'B' (b) Y = AB + BD (c) Z = A + B + C + D." The book has a solution (a drawing). Here the ROM is written as code: fill it with a `for` loop that works out each row, with the word `{X, Y, Z}`. The address is `{A, B, C, D}`.

~~~starter
module ex559(input logic [3:0] abcd, output logic [2:0] xyz);
  logic [2:0] ROM [15:0];
  assign xyz = ROM[abcd];
endmodule
~~~
~~~check
logic [3:0] abcd;
logic [2:0] xyz;
ex559 dut(.abcd(abcd), .xyz(xyz));
logic A, B, C, D, X, Y, Z;
initial begin
  for (int i = 0; i < 16; i++) begin
    abcd = i[3:0]; #1
    {A, B, C, D} = abcd;
    X = (A & B) | (B & ~C & D) | (~A & ~B);
    Y = (A & B) | (B & D);
    Z = A | B | C | D;
    `CHECK($sformatf("ABCD=%b%b%b%b", A, B, C, D), xyz, {X, Y, Z})
  end
  $finish;
end
~~~
~~~solution
module ex559(input logic [3:0] abcd, output logic [2:0] xyz);
  logic [2:0] ROM [15:0];
  initial
    for (int i = 0; i < 16; i++) begin
      logic A, B, C, D;
      {A, B, C, D} = i[3:0];
      ROM[i] = {A & B | B & ~C & D | ~A & ~B, A & B | B & D, A | B | C | D};
    end
  assign xyz = ROM[abcd];
endmodule
~~~
```

```quiz
You want one ROM to compute two functions of five inputs. What size is it, as words x bits per word?

- [ ] 5 words x 2 bits :: Words are counted by input combinations, not by the number of inputs. Five inputs give 2^5 words.
- [ ] 4 words x 5 bits :: This swaps the roles: the inputs are the address, so 5 address bits give 32 words, and 2 outputs give a 2-bit word.
- [x] 32 words x 2 bits
- [ ] 10 words x 32 bits :: The number of outputs is the word width and the number of inputs sets the address width. Neither is 10 or 32 here.

> The five inputs are the address, so there are 2^5 = 32 words. The two outputs are the data, so each word is 2 bits wide. In general a function of N inputs and M outputs needs a 2^N x M ROM.
```

## Step 4: When a ROM is a bad idea

Every extra input doubles the ROM. That makes it fine for 4 inputs and ruinous for 33. **From DDCA Exercise 5.61:** "Specify the size of a ROM that you could use to program each of the following combinational circuits. Is using a ROM to implement these functions a good design choice? Explain why or why not. (a) a 16-bit adder/subtractor with Cin and Cout (b) an 8 × 8 multiplier (c) a 16-bit priority encoder". The book's answers are 2^33 x 17 for (a), 2^16 x 16 for (b) and 2^16 x 4 for (c), and none is a good choice, because discrete gates need far less hardware.

Why does the (a) ROM have 33 address bits? The inputs are the two 16-bit numbers and the carry-in. And 2^33 is about 8.6 billion words. A tiny model of the same idea: adding two 2-bit numbers and a carry-in has 5 inputs, so the ROM has 32 words of 3 bits, which is fine. Each extra bit of each number multiplies the table by four.

```code
title: A 2-bit adder as a ROM
lang: sv
hint: Press Check. The starter reads a ROM that holds nothing.
hint: Loop over all 32 addresses. The address is `{a, b, cin}`: bits 4:3, 2:1 and 0. Store their sum, which is 3 bits.
hint: `ROM[i] = i[4:3] + i[2:1] + i[0];` inside `for (int i = 0; i < 32; i++)`.
Write `romadd2`: a 2-bit adder with carry-in, as a ROM. The address is `{a, b, cin}` (5 bits) and the word is the 3-bit result `{cout, sum[1:0]}` of `a + b + cin`. Fill the ROM with a loop.

~~~starter
module romadd2(input logic [1:0] a, b, input logic cin,
               output logic cout, output logic [1:0] sum);
  logic [2:0] ROM [31:0];
  assign {cout, sum} = ROM[{a, b, cin}];
endmodule
~~~
~~~check
logic [1:0] a, b, sum;
logic cin, cout;
romadd2 dut(.a(a), .b(b), .cin(cin), .cout(cout), .sum(sum));
initial begin
  for (int i = 0; i < 32; i++) begin
    {a, b, cin} = i[4:0]; #1
    `CHECK($sformatf("a=%0d b=%0d cin=%b", a, b, cin), {cout, sum}, 3'(a + b + cin))
  end
  $finish;
end
~~~
~~~solution
module romadd2(input logic [1:0] a, b, input logic cin,
               output logic cout, output logic [1:0] sum);
  logic [2:0] ROM [31:0];
  initial
    for (int i = 0; i < 32; i++)
      ROM[i] = i[4:3] + i[2:1] + i[0];
  assign {cout, sum} = ROM[{a, b, cin}];
endmodule
~~~
```

```quiz
From DDCA Exercise 5.61 (b): an 8 x 8 multiplier built as a ROM has 16 inputs (the two 8-bit numbers). How many words does the ROM have? Type the number.

= 65536
hint: Each of the 16 inputs doubles the table.
hint: 2^16.

> 16 inputs mean 2^16 = 65,536 words. The product is 16 bits wide, so the ROM is 2^16 x 16, about a million bits. All of that to do what a few hundred gates do.
```

```quiz
A ROM for a 16-bit adder with carry-in has 33 address bits. Where do the 33 bits come from?

- [ ] 16 bits for the sum, plus 17 for the carries. :: The sum is an output, so it is in the word and not in the address. The address has only inputs.
- [ ] 17 bits for the result (the sum and carry-out), plus 16 for one of the inputs. :: The result is the stored word. The address is made only of the circuit's inputs.
- [ ] One address bit for each bit of the answer, doubled to make room for the carry. :: The address has nothing to do with the answer's size. Inputs set the address, outputs set the word width.
- [x] 16 bits of `A`, 16 bits of `B`, and 1 bit of carry-in.

> The inputs are the address: A has 16 bits, B has 16, and the carry-in is 1, so 33. The 17 output bits (16 sum bits and the carry-out) are the width of each stored word. That is why the ROM is 2^33 x 17.
```

## Step 5: Put it together: a function as 16 words

Fill a 16-word ROM for a function of one 4-bit number `n`, by writing every word yourself. It has three outputs: `prime` (n is 2, 3, 5, 7, 11 or 13), `mult3` (n is a multiple of 3, counting 0) and `pow2` (n is 1, 2, 4 or 8). The word is `{prime, mult3, pow2}`:

```text
n  | prime mult3 pow2     n  | prime mult3 pow2
 0 |   0     1     0       8 |   0     0     1
 1 |   0     0     1       9 |   0     1     0
 2 |   1     0     1      10 |   0     0     0
 3 |   1     1     0      11 |   1     0     0
 4 |   0     0     1      12 |   0     1     0
 5 |   1     0     0      13 |   1     0     0
 6 |   0     1     0      14 |   0     0     0
 7 |   1     0     0      15 |   0     1     0
```

No Boolean algebra is needed. Doing this with gates would mean a K-map for each column. Here the truth table is the circuit.

```code
title: Prime, multiple of 3 and power of 2
lang: sv
hint: Press Check. The starter has the array but nothing is stored.
hint: One line per row. Row 2 is `{prime, mult3, pow2}` = 1, 0, 1, so `ROM[2] = 3'b101;`.
hint: `ROM[0] = 3'b010; ROM[1] = 3'b001; ROM[2] = 3'b101; ROM[3] = 3'b110;` and so on up to `ROM[15] = 3'b010;`
Write `numprops`: fill all 16 words of the ROM from the table above, and read it with `n` as the address. The output is `{prime, mult3, pow2}`.

~~~starter
module numprops(input logic [3:0] n, output logic prime, mult3, pow2);
  logic [2:0] ROM [15:0];
  assign {prime, mult3, pow2} = ROM[n];
endmodule
~~~
~~~check
logic [3:0] n;
logic prime, mult3, pow2;
numprops dut(.n(n), .prime(prime), .mult3(mult3), .pow2(pow2));
logic [2:0] want [15:0];
initial begin
  want[0]  = 3'b010; want[1]  = 3'b001; want[2]  = 3'b101; want[3]  = 3'b110;
  want[4]  = 3'b001; want[5]  = 3'b100; want[6]  = 3'b010; want[7]  = 3'b100;
  want[8]  = 3'b001; want[9]  = 3'b010; want[10] = 3'b000; want[11] = 3'b100;
  want[12] = 3'b010; want[13] = 3'b100; want[14] = 3'b000; want[15] = 3'b010;
  for (int i = 0; i < 16; i++) begin
    n = i[3:0]; #1
    `CHECK($sformatf("n=%0d", i), {prime, mult3, pow2}, want[i])
  end
  $finish;
end
~~~
~~~solution
module numprops(input logic [3:0] n, output logic prime, mult3, pow2);
  logic [2:0] ROM [15:0];
  initial begin
    ROM[0]  = 3'b010; ROM[1]  = 3'b001; ROM[2]  = 3'b101; ROM[3]  = 3'b110;
    ROM[4]  = 3'b001; ROM[5]  = 3'b100; ROM[6]  = 3'b010; ROM[7]  = 3'b100;
    ROM[8]  = 3'b001; ROM[9]  = 3'b010; ROM[10] = 3'b000; ROM[11] = 3'b100;
    ROM[12] = 3'b010; ROM[13] = 3'b100; ROM[14] = 3'b000; ROM[15] = 3'b010;
  end
  assign {prime, mult3, pow2} = ROM[n];
endmodule
~~~
```

```quiz
Later you decide that 0 should also count as a power of 2. What do you change in `numprops`?

- [ ] Redraw the logic for `pow2` with a new K-map and new gates. :: With a ROM there are no gates to redraw. The function is stored as data.
- [ ] Add a seventeenth word to the ROM, for the new case. :: There are exactly 16 inputs, and each already has a word. No new word is needed.
- [x] Change one stored bit: the `pow2` bit of the word at address 0.
- [ ] Widen the ROM, since `pow2` now takes more bits. :: The output is still one bit. Only its value at one address changes.

> The ROM's wiring is the same for every function of 4 inputs and 3 outputs. A different function means different contents. Here that is one bit in one word. This is why a ROM, or any memory used as a lookup table, makes it easy to change a design without changing hardware.
```

## Recap

- A dot in a ROM drawing means "no transistor", so the cell reads 1. Read each row left to right, a dot as 1.
- A ROM computes a function when the inputs are the address and the outputs are the stored word. The truth table is the memory contents.
- Any memory, ROM or RAM, used this way is a lookup table. It needs 2^N words for N inputs and as many bits per word as there are outputs.
- Each extra input doubles the table, so a 16-bit adder (2^33 words) or an 8 x 8 multiplier (2^16 words) is a bad use of a ROM, and gates are far smaller.
- Changing the function means changing the contents, not the hardware.
