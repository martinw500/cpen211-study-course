# Course practice: Karnaugh maps

Questions from the course's own material, plus a few new ones, on everything in this unit: drawing maps in Gray order, circling, prime implicants and don't cares. The checks compare your equation with the truth table on every row that matters, so they tell you it is **right**. Whether it is as **short** as it can be is up to you, and the typed answers test that.

## From the textbook: primes and multiples of 3

From DDCA Exercise 2.35: "A circuit has four inputs and two outputs. The inputs A3:0 represent a number from 0 to 15. Output P should be TRUE if the number is prime (0 and 1 are not prime, but 2, 3, 5, and so on, are prime). Output D should be TRUE if the number is divisible by 3. Give simplified Boolean equations for each output and sketch a circuit."

And DDCA Exercise 4.19: "Write an HDL module that implements the functions from Exercise 2.35."

One detail about 0. In math, 0 **is** divisible by 3 (0 = 3 × 0, remainder 0), so the exercise's words alone would make D = 1 for the number 0. The textbook's solution table sets D = 0 there anyway, so its D is 1 only for 3, 6, 9, 12 and 15. It doesn't say why; it reads "divisible by 3" as "a nonzero multiple of 3". This page follows the solution so your answer matches it. Counting 0 would add just one more lone 1 to D's map (`0000` has no neighbour that is a multiple of 3), so D would be six minterms instead of five.

```code
title: From DDCA Exercises 2.35 and 4.19
lang: sv
hint: Draw two maps, with `a[3:2]` across and `a[1:0]` down. P has 1s at 2, 3, 5, 7, 11 and 13. D has 1s at 3, 6, 9, 12 and 15.
hint: P needs four pairs, for example: `A3'A2'A1` (2, 3), `A3'A2A0` (5, 7), `A2'A1A0` (3, 11, wrapping) and `A2A1'A0` (5, 13). D's 1s have no neighbours, so it stays five minterms.
hint: `assign p = ~a[3] & ~a[2] & a[1] | ~a[3] & a[2] & a[0] | ~a[2] & a[1] & a[0] | a[2] & ~a[1] & a[0];` D is the OR of its five minterms.
Write the module `ex4_19` with outputs `p` (prime) and `d` (the solution's D: 1 for 3, 6, 9, 12 and 15). The check runs all 16 rows for both outputs.

~~~starter
module ex4_19(input logic [3:0] a, output logic p, d);
  assign p = ~a[3] & ~a[2] & a[1];
  assign d = 1'b0;
endmodule
~~~
~~~check
logic [3:0] a;
logic p, d;
logic [15:0] pcol = 16'b0010_1000_1010_1100;  // P for 15 down to 0
logic [15:0] dcol = 16'b1001_0010_0100_1000;  // D for 15 down to 0
int badp = 0, badd = 0;
string firstp = "", firstd = "";
ex4_19 dut(.a(a), .p(p), .d(d));
initial begin
  for (int i = 0; i < 16; i++) begin
    a = i[3:0]; #1
    if (p !== pcol[i]) begin
      if (badp == 0) firstp = $sformatf("a=%0d (%b): expected %b, got %b", i, a, pcol[i], p);
      badp++;
    end
    if (d !== dcol[i]) begin
      if (badd == 0) firstd = $sformatf("a=%0d (%b): expected %b, got %b", i, a, dcol[i], d);
      badd++;
    end
  end
  `CHECK_TRUE("p is right on all 16 numbers", badp == 0, $sformatf("%0d numbers wrong. First: %s", badp, firstp))
  `CHECK_TRUE("d is right on all 16 numbers", badd == 0, $sformatf("%0d numbers wrong. First: %s", badd, firstd))
  a = 4'd13; #1 `CHECK("a=13 -> p", p, 1'b1)
  a = 4'd9;  #1 `CHECK("a=9 -> p", p, 1'b0)
  a = 4'd12; #1 `CHECK("a=12 -> d", d, 1'b1)
  $finish;
end
~~~
~~~solution
module ex4_19(input logic [3:0] a, output logic p, d);
  assign p = ~a[3] & ~a[2] & a[1] | ~a[3] & a[2] & a[0] | ~a[2] & a[1] & a[0] | a[2] & ~a[1] & a[0];
  assign d = ~a[3] & ~a[2] & a[1] & a[0] | ~a[3] & a[2] & a[1] & ~a[0] | a[3] & ~a[2] & ~a[1] & a[0]
           | a[3] & a[2] & ~a[1] & ~a[0] | a[3] & a[2] & a[1] & a[0];
endmodule
~~~
```

```quiz
In the K-map for D, no two 1s are neighbours, so its minimal SOP is all five minterms. Why can two multiples of 3 never sit in neighbouring squares?

- [ ] Multiples of 3 are odd, and odd numbers sit in alternate squares. :: 6 and 12 are multiples of 3 and are even. Odd or even is not the reason.
- [x] Neighbours differ by a power of 2, and no power of 2 is a multiple of 3.
- [ ] The Gray order puts numbers that are 3 apart far away from each other. :: 3 (`0011`) and 6 (`0110`) are 3 apart, but what matters is how many bits differ. They differ in two.
- [ ] Two multiples of 3 can be neighbours, but the textbook chose not to circle them. :: If two 1s were neighbours, the minimal SOP would circle them. The map has no such pair.

> Neighbouring squares differ in exactly one bit, so their numbers differ by 1, 2, 4 or 8. If both were multiples of 3, their difference would be a multiple of 3 too, and none of 1, 2, 4, 8 is. So every 1 of D sits alone, like the even-parity table (e) in the [Unit 1 practice](#/m2-bool-practice).
```

## From the textbook: a circuit from a map with don't cares

DDCA Exercise 2.28 asks: "Find a minimal Boolean equation for the function in Figure 2.85. Remember to take advantage of the don't care entries." Here is Figure 2.85 as a map, circled (this part is worked for you):

```text
Y       AB=00  AB=01  AB=11  AB=10
CD=00      X      0      1ac    1c
CD=01      X      X      1a     0
CD=11      0      X      1ab    1b
CD=10      X      0      Xabc   Xbc

a: AB
b: AC
c: AD'
```

So `Y = AB + AC + AD'`. (Other choices are just as short, such as `AB + AC + B'D'`; the X's allow several.) Factoring out A with distributivity gives `Y = A(B + C + D')`: one NOT, one 3-input OR and one 2-input AND.

```code
title: From DDCA Exercise 2.29
lang: sv
hint: Press Check and read the row `a=1 b=0 c=0 d=0`. Which input of the OR gate should be 1 there?
hint: The OR gate needs `D'`, which is the NOT gate's output `dn`, not `d` itself.
hint: `or g2(s, b, c, dn);`
From DDCA Exercise 2.29: "Sketch a circuit for the function from Exercise 2.28." On the page, describe the factored circuit with gate primitives (output first, as in [Bubble pushing and NAND-only circuits](#/m2-gates-2)). The starter has the three gates, but one wire goes to the wrong place. The check tries only the care rows.

~~~starter
module ex2_29(input logic a, b, c, d, output wire y);
  wire dn, s;
  not g1(dn, d);
  or  g2(s, b, c, d);
  and g3(y, a, s);
endmodule
~~~
~~~check
logic a, b, c, d;
wire y;
logic [15:0] col = 16'b0000_0000_1001_1101;  // Y for rows 0..15 (X rows set to 0, not tested)
logic [15:0] dc  = 16'b1110_0101_0010_0010;  // 1 = don't care
int bad = 0;
string first = "";
ex2_29 dut(.a(a), .b(b), .c(c), .d(d), .y(y));
initial begin
  for (int i = 0; i < 16; i++) begin
    {a, b, c, d} = i[3:0]; #1
    if (!dc[15-i] && y !== col[15-i]) begin
      if (bad == 0) first = $sformatf("a=%b b=%b c=%b d=%b: expected %b, got %b", a, b, c, d, col[15-i], y);
      bad++;
    end
  end
  `CHECK_TRUE("every care row matches Figure 2.85", bad == 0, $sformatf("%0d rows wrong. First wrong row: %s", bad, first))
  {a, b, c, d} = 4'b1000; #1 `CHECK("a=1 b=0 c=0 d=0", y, 1'b1)
  {a, b, c, d} = 4'b1001; #1 `CHECK("a=1 b=0 c=0 d=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module ex2_29(input logic a, b, c, d, output wire y);
  wire dn, s;
  not g1(dn, d);
  or  g2(s, b, c, dn);
  and g3(y, a, s);
endmodule
~~~
```

## From the textbook: an interview question

From DDCA Question 2.2: "Design a circuit that will tell whether a given month has 31 days in it. The month is specified by a 4-bit input A3:0. For example, if the inputs are 0001, the month is January, and if the inputs are 1100, the month is December. The circuit output Y should be HIGH only when the month specified by the inputs has 31 days in it. Write the simplified equation, and draw the circuit diagram using a minimum number of gates. (Hint: Remember to take advantage of don't cares.)"

The months with 31 days are January, March, May, July, August, October and December. Inputs 0, 13, 14 and 15 are not months, so they are don't cares.

```code
title: From DDCA Question 2.2: 31 days
lang: sv
hint: Fill the map with A3:2 across and A1:0 down. 1s at 1, 3, 5, 7, 8, 10, 12; 0s at 2, 4, 6, 9, 11; X at 0, 13, 14, 15.
hint: Months 1 to 7 have 31 days when they are odd, and months 8 to 12 when they are even. Two blocks of four: `A3'A0`, and `A3A0'` (which uses the X at 14).
hint: `assign y = ~m[3] & m[0] | m[3] & ~m[0];`
Write the module `days31`. The input `m` is the month number. The check tries months 1 to 12 only.

~~~starter
module days31(input logic [3:0] m, output logic y);
  assign y = m[0];
endmodule
~~~
~~~check
logic [3:0] m;
logic y;
logic [12:1] col = 12'b1010_1101_0101;  // month 12 down to month 1
days31 dut(.m(m), .y(y));
initial begin
  for (int i = 1; i <= 12; i++) begin
    m = i[3:0]; #1
    `CHECK($sformatf("month %0d (m=%b)", i, m), y, col[i])
  end
  $finish;
end
~~~
~~~solution
module days31(input logic [3:0] m, output logic y);
  assign y = ~m[3] & m[0] | m[3] & ~m[0];
endmodule
~~~
```

```quiz
Type the minimal SOP for Question 2.2, using `A3` to `A0` for the inputs, with the products in order of A3 first, like `A3'A0 + ...`.

= A3'A0 + A3A0'
= A3A0' + A3'A0
hint: Only A3 and A0 matter once the don't cares are used.
hint: Odd months before August, even months from August on.

> The 1s form two blocks of four: `A3'A0` (months 1, 3, 5, 7) and `A3A0'` (months 8, 10, 12, plus the X at 14, circled as a 1). The X's at 0, 13 and 15 stay out, so they become 0. So `Y = A3'A0 + A3A0'`. That is the XOR of A3 and A0: the minimum is a single XOR gate.
```

## From the textbook: improve a circuit

From DDCA Exercise 2.25 (solution in the book): "Minimize the Boolean equations from Exercise 2.24 and sketch an improved circuit with the same function."

Exercise 2.24's circuit has five AND gates feeding two OR gates. Read off the drawing, it is:

```text
Y = A'D + AC'D + AB'C + ABCD
Z = BD + AC'D
```

```code
title: From DDCA Exercise 2.25
lang: sv
hint: Draw a 4-input map for Y. Look at the squares with D = 1: how many of the eight are 1s?
hint: All eight squares with D = 1 are 1s, so `D` alone is one circle. One more 1 is left, with D = 0.
hint: `Y = D + AB'C`. Z is already as small as it gets: neither product can grow or be dropped.
Write `improved` with the minimal sum of products for both outputs. (The check can only test the function, so compare your equations with the last hint.)

~~~starter
module improved(input logic a, b, c, d, output logic y, z);
  assign y = 0;
  assign z = 0;
endmodule
~~~
~~~check
logic a, b, c, d, y, z, wy, wz;
improved dut(.a(a), .b(b), .c(c), .d(d), .y(y), .z(z));
initial begin
  for (int i = 0; i < 16; i++) begin
    {a, b, c, d} = i[3:0];
    wy = (~a & d) | (a & ~c & d) | (a & ~b & c) | (a & b & c & d);
    wz = (b & d) | (a & ~c & d);
    #1 `CHECK($sformatf("a=%b b=%b c=%b d=%b: {y, z}", a, b, c, d), {y, z}, {wy, wz})
  end
  $finish;
end
~~~
~~~solution
module improved(input logic a, b, c, d, output logic y, z);
  assign y = d | (a & ~b & c);
  assign z = (b & d) | (a & ~c & d);
endmodule
~~~
```

## From the lectures: redo them from the truth table

The lessons worked these two maps for you. Now cover the page above them, draw each map yourself from the truth table, and type the answer.

```quiz
From Lecture 5 (Sep 24), slide 45. Y is 1 on rows `010`, `011` and `111` and 0 elsewhere. Type the minimal SOP, with the products in alphabetical order.

= A'B + BC
= BC + A'B
hint: Draw the 3-input map with AB across: 00, 01, 11, 10.
hint: Column `AB=01` has two 1s. The 1 at `111` pairs with `011`.

> The column `AB=01` reads `A'B`, and the pair `011`, `111` in row C=1 reads `BC`. The 1 at `011` is circled twice. `Y = A'B + BC`.
```

```quiz
From Lecture 5 (Sep 24), slides 48-49. Y is 1 on rows 0, 2, 3, 5, 6, 7, 8, 9 and 10 of a 4-input table. Type the minimal SOP, with the literals in each product and the products in alphabetical order.

= A'BD + A'C + AB'C' + B'D'
hint: Four circles: a block of four, the four corners, and two pairs.
hint: The block is `A'C`. Row 5 (`0101`) can only pair with row 7. Row 9 (`1001`) can only pair with row 8.

> Corners `B'D'`, the block `A'C`, and the pairs `A'BD` and `AB'C'`. In alphabetical order: `A'BD + A'C + AB'C' + B'D'`. If your circles came out different, compare each one against the rule "as large as possible".
```

## New questions

```quiz
Which of these circles break a K-map rule? Select all that apply.

- [x] A circle around three 1s in a row.
- [x] A pair of 1s that touch only at a corner.
- [x] A pair circled inside a block of four 1s that could have been circled whole.
- [ ] A block of four that wraps from the top row to the bottom row. :: Top and bottom rows are neighbours, so a wrapping block is legal.
- [ ] A 1 that is inside two different circles. :: Overlap is allowed. It is the same as copying a product before combining it twice.
- [x] A block of four that includes a square holding 0.

> A circle must hold 1, 2, 4, 8 or 16 squares in a rectangle (so not three), its squares must be neighbours in a row or column (not diagonal), it must be as large as possible, and it may hold only 1s (and X's). Wrapping and overlapping are both allowed.
```

```quiz
A 4-input map has 1s in its four corners and 0s everywhere else. What is the minimal SOP?

- [ ] `A'B'C'D' + A'B'CD' + AB'C'D' + AB'CD'`, since corners don't touch. :: The map wraps both ways, so each corner is next to two others. All four form one block.
- [ ] `B'C'D' + B'CD'`, the top pair plus the bottom pair. :: Those two pairs are neighbours of each other (top and bottom rows wrap), so they merge into one block of four.
- [x] `B'D'`, one block of four that wraps both ways.
- [ ] `A'D' + AD'`, the left pair plus the right pair. :: `A'D'` is a block of four that also takes in `0100` and `0110`, which are 0. And `A'D' + AD' = D'`, which is 1 on eight rows, not four.

> The corners are `0000`, `0010`, `1000` and `1010`. B and D are 0 in all of them, and A and C change. So the whole function is `B'D'`: one 2-input AND gate.
```

```quiz
This map has an X at `0100`. Should you circle it?

~~~text
Y       AB=00  AB=01  AB=11  AB=10
CD=00      0      X      0      0
CD=01      0      1      1      0
CD=11      0      1      1      0
CD=10      0      0      0      0
~~~

- [ ] Yes: pair it with `0101` below it, since X's should always be used. :: That pair adds a second product, `A'BC'`, but `0101` is already covered. It costs a gate and covers nothing new.
- [ ] Yes: it grows the middle block into a block of eight. :: A block of eight holding `0100` would also hold `1100`, `0110` or other 0 squares. No such block is all 1s and X's.
- [x] No: the block `BD` already covers every 1, so the X can stay 0.
- [ ] No: an X on the edge of the map may never be circled. :: X's anywhere may be circled. This one just doesn't help.

> The four 1s form the block `BD`, and that covers all of them. Circling the X would only add a product. So `Y = BD`, and the X becomes 0 in the real circuit.
```

```code
title: A block of eight
lang: sv
hint: Columns `AB=00` and `AB=10` are both all 1s, and they are neighbours (the map wraps). Together they are a block of eight.
hint: In that block of eight only B is constant (B=0): it reads `B'`. Then the bottom row (`CD=10`) is all 1s: `CD'`.
hint: `assign y = ~b | c & ~d;`
Minimize this map as the module `eight`. The check compares it with the map on all 16 rows.

~~~text
Y       AB=00  AB=01  AB=11  AB=10
CD=00      1      0      0      1
CD=01      1      0      0      1
CD=11      1      0      0      1
CD=10      1      1      1      1
~~~

~~~starter
module eight(input logic a, b, c, d, output logic y);
  assign y = ~a & ~b | a & ~b;
endmodule
~~~
~~~check
logic a, b, c, d, y;
logic [15:0] col = 16'b1111_0010_1111_0010;  // Y for rows 0..15
int bad = 0;
string first = "";
eight dut(.a(a), .b(b), .c(c), .d(d), .y(y));
initial begin
  for (int i = 0; i < 16; i++) begin
    {a, b, c, d} = i[3:0]; #1
    if (y !== col[15-i]) begin
      if (bad == 0) first = $sformatf("a=%b b=%b c=%b d=%b: expected %b, got %b", a, b, c, d, col[15-i], y);
      bad++;
    end
  end
  `CHECK_TRUE("all 16 rows match the map", bad == 0, $sformatf("%0d rows wrong. First wrong row: %s", bad, first))
  {a, b, c, d} = 4'b0110; #1 `CHECK("a=0 b=1 c=1 d=0", y, 1'b1)
  {a, b, c, d} = 4'b0111; #1 `CHECK("a=0 b=1 c=1 d=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module eight(input logic a, b, c, d, output logic y);
  assign y = ~b | c & ~d;
endmodule
~~~
```

```quiz
Type the minimal SOP for the map in "A block of eight", with the products in alphabetical order.

= B' + CD'
= CD' + B'
hint: The two outer columns wrap into one block of eight. Only one input is the same in all eight squares.
hint: After that, only `0110` and `1110` are left. The whole bottom row is 1s.

> Columns `AB=00` and `AB=10` are neighbours across the edge, so together they are a block of eight where B=0: `B'`. The 1s left over, `0110` and `1110`, sit in the bottom row, which is all 1s: a row of four, `CD'`. A pair such as `BCD'` would also cover them, but it keeps a letter the row of four drops.
```

## Recap

- Draw the map in Gray order on both sides, and copy each 1 (and X) into its square carefully: most wrong answers start with a misplaced square.
- Circles: rectangles of 1, 2, 4, 8 or 16 neighbouring squares, only 1s and X's, as large as possible, wrapping allowed, overlapping allowed.
- Use only prime implicants, and drop any prime whose 1s are already covered.
- Circle an X only when it helps. In the real circuit each X ends up a definite 0 or 1, so checks test only the care rows.
