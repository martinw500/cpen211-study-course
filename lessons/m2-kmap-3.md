# Don't cares

```video
ZayoUTi2tsA | Don't Care Conditions in Karnaugh Map (with Solved Examples) · ALL ABOUT ELECTRONICS · 12 min
```

By the end of this lesson you can use don't-care entries (X) in a K-map to get a smaller circuit, and test that circuit only on the inputs that can really happen.

## Step 1: Inputs that can never happen

Picture a water tank with three float switches on its wall: `s1` near the bottom, `s2` in the middle, `s3` near the top. A float switch closes, and puts a 1 on its wire, when the water is above it. Water above the top switch is also above the other two. So only four input rows can ever happen (written `s3 s2 s1`): `000` (nearly empty), `001`, `011` and `111` (full).

The other four rows, `010`, `100`, `101` and `110`, never happen. Whatever the circuit outputs on them, nobody will ever see it. In the truth table you write their output as **X**, a **don't care**: the designer may treat it as 0 or as 1, whichever makes the circuit smaller.

Lecture 5 (Sep 24) gives two more: a car's brake and accelerator are built so they can't both be pressed, and a vending machine's slot takes only one coin at a time. The spec says which inputs are impossible. You never invent a don't care yourself.

Worked: `refill` is 1 when the water is below the middle switch. Let A = `s3`, B = `s2`, C = `s1`:

```text
Y      AB=00  AB=01  AB=11  AB=10
C=0      1a     X      X      Xa
C=1      1a     0      0      Xa

a: B'
```

Circling the two X's in column `AB=10` along with the two 1s makes a block of four, which wraps: `B'`. So `refill = s2'`. That makes physical sense: if the middle switch is dry, the water is below it.

```quiz
Why is `s3 s2 s1 = 010` a don't care for the tank?

- [x] The water can't cover the middle switch without covering the bottom one.
- [ ] Its output would show as `x` in simulation, so no value can be given. :: A don't care is a choice the designer gets to make. The real circuit still outputs a 0 or a 1 there.
- [ ] Only one switch is closed, and the tank counts that as empty. :: Row `001` also has one switch closed, and it is a real, possible row. What matters is *which* switch.
- [ ] The designer picks rows with mixed 0s and 1s to make the circuit cheaper. :: The designer does not choose which rows are impossible. The physics of the tank decides.

> `s2 = 1` means water is above the middle switch, so it is also above `s1`, and `s1` must be 1. The row `010` can never happen, so its output is a don't care.
```

```code
title: The middle of the tank
lang: sv
hint: `mid` is 1 only on row `011`. Its neighbour `010` is an X. Circle the pair.
hint: In the pair `011` and `010`, `s3` = 0 and `s2` = 1 in both, and `s1` changes.
hint: `assign mid = s2 & ~s3;`
`mid` is 1 when the water is above the middle switch but below the top one. Use a K-map with don't cares, and write the module `tank_mid`. The check tries only the four rows that can happen.

~~~starter
module tank_mid(input logic s3, s2, s1, output logic mid);
  assign mid = s2;
endmodule
~~~
~~~check
logic s3, s2, s1, mid;
tank_mid dut(.s3(s3), .s2(s2), .s1(s1), .mid(mid));
initial begin
  {s3, s2, s1} = 3'b000; #1 `CHECK("s3=0 s2=0 s1=0 (low)", mid, 1'b0)
  {s3, s2, s1} = 3'b001; #1 `CHECK("s3=0 s2=0 s1=1", mid, 1'b0)
  {s3, s2, s1} = 3'b011; #1 `CHECK("s3=0 s2=1 s1=1", mid, 1'b1)
  {s3, s2, s1} = 3'b111; #1 `CHECK("s3=1 s2=1 s1=1 (full)", mid, 1'b0)
  $finish;
end
~~~
~~~solution
module tank_mid(input logic s3, s2, s1, output logic mid);
  assign mid = s2 & ~s3;
endmodule
~~~
```

## Step 2: Circle an X only when it helps

Lecture 5 (slide 51) adds one rule to the K-map rules from [Minimizing with K-maps](#/m2-kmap-2): circle a don't care only if it helps, that is, if it makes a circle bigger or saves a circle. An X you do not circle just becomes 0.

From Lecture 5 (Sep 24), slides 52-53. The 1s are rows 0, 2, 3, 6, 7, 8 and 9; rows 5 and 10 to 15 are don't cares:

```text
Y       AB=00  AB=01  AB=11  AB=10
CD=00      1c     0      Xb     1bc
CD=01      0      X      Xb     1b
CD=11      1a     1a     Xab    Xab
CD=10      1ac    1a     Xab    Xabc

a: C
b: A
c: B'D'
```

- `a`: treating the four X's in the bottom two rows as 1s makes a block of **eight**: both rows where C=1. It reads `C`.
- `b`: the 1s at `1000` and `1001` join the six X's in columns `11` and `10`: another block of eight, `A`.
- `c`: the 1 at `0000` is still uncovered. The corners give `B'D'`.

So `Y = A + B'D' + C`: three products, four letters. Without the don't cares (every X treated as 0), the best you can do with the same 1s is `A'C + AB'C' + B'C'D'`: three products, eight letters, and bigger AND gates.

```quiz
In that map, the X at `0101` was left uncircled. Why not circle it?

- [ ] An X may only be circled if it touches the edge of the map. :: Position does not matter. Xs anywhere can join a circle.
- [x] Its only circle, `BD`, would cover no 1 that isn't already covered.
- [ ] Circling it would make that row output 1 and 0 at once. :: A circled X becomes 1; an uncircled one becomes 0. It is always just one of the two.
- [ ] Its neighbours above and to the left are 0s, so no circle can hold it. :: Its other neighbours, `0111` and `1101`, hold a 1 and an X, so a circle like `BD` is legal. It is just not useful.

> The largest circle holding `0101` is `BD` (`0101`, `0111`, `1101`, `1111`). Its only real 1 is `0111`, which `C` already covers. Adding `BD` would add an AND gate and change nothing on the rows that matter. So the X stays out and becomes a 0, as the instructor says in the lecture.
```

```code
title: Let the X's fill a column
lang: sv
hint: The whole column `AB=11` is X's. Use them: the bottom row (`CD=10`) becomes a full row of four.
hint: `1001` joins the X's at `1101`, `1111` and `1011` in a block of four: A=1 and D=1 throughout.
hint: `assign p = a & d;`, `assign q = c & ~d;` and `assign y = p | q;`
Minimize this map using its don't cares, as the module `dc_col`. Write each circle as its own signal: `p` is the circle holding the 1 at `1001`, `q` is the circle holding the 1 at `0010`, and `y = p | q`.

~~~text
Y       AB=00  AB=01  AB=11  AB=10
CD=00      0      0      0      0
CD=01      0      0      X      1
CD=11      0      0      X      X
CD=10      1      1      X      1
~~~

The check tests `y` only on the care rows (the 0s and 1s). It tests `p` and `q` on all 16 rows: once you pick a circle, it is a fixed product, so its value on every row is set. That is how the check sees whether your circles are as big as the X's allow. The starter's `y` is right on every care row, but its `p` ignores the X's.

~~~starter
module dc_col(input logic a, b, c, d, output logic p, q, y);
  assign p = a & ~b & ~c & d;
  assign q = c & ~d;
  assign y = p | q;
endmodule
~~~
~~~check
logic a, b, c, d, p, q, y;
logic [15:0] col = 16'b0010_0010_0110_0000;  // Y for rows 0..15 (X rows set to 0, not tested)
logic [15:0] dc  = 16'b0000_0000_0001_0111;  // 1 = don't care
int bad = 0, badp = 0, badq = 0;
string first = "", firstp = "", firstq = "";
dc_col dut(.a(a), .b(b), .c(c), .d(d), .p(p), .q(q), .y(y));
initial begin
  for (int i = 0; i < 16; i++) begin
    {a, b, c, d} = i[3:0]; #1
    if (!dc[15-i] && y !== col[15-i]) begin
      if (bad == 0) first = $sformatf("a=%b b=%b c=%b d=%b: expected %b, got %b", a, b, c, d, col[15-i], y);
      bad++;
    end
    if (p !== (a & d)) begin
      if (badp == 0) firstp = $sformatf("a=%b b=%b c=%b d=%b: expected %b, got %b", a, b, c, d, a & d, p);
      badp++;
    end
    if (q !== (c & ~d)) begin
      if (badq == 0) firstq = $sformatf("a=%b b=%b c=%b d=%b: expected %b, got %b", a, b, c, d, c & ~d, q);
      badq++;
    end
  end
  `CHECK_TRUE("y matches the map on every care row", bad == 0, $sformatf("%0d rows wrong. First wrong row: %s", bad, first))
  `CHECK_TRUE("p is the biggest circle holding 1001", badp == 0, $sformatf("%0d rows differ from the biggest circle. First: %s. Which X's can join 1001?", badp, firstp))
  `CHECK_TRUE("q is the biggest circle holding 0010", badq == 0, $sformatf("%0d rows differ from the biggest circle. First: %s", badq, firstq))
  $finish;
end
~~~
~~~solution
module dc_col(input logic a, b, c, d, output logic p, q, y);
  assign p = a & d;
  assign q = c & ~d;
  assign y = p | q;
endmodule
~~~
```

## Step 3: Every X ends up a real 0 or 1

A don't care is a freedom you have while designing. It is not a value the circuit outputs. Once you pick the circles, you have built real AND and OR gates, and they give a definite 0 or 1 on every row, impossible or not. A circled X comes out 1. An uncircled X comes out 0.

So an `assign` never "outputs a don't care". It outputs whatever your equation gives. That is why the checks in this lesson skip the X rows: on those rows, any value is right.

Another common source of don't cares is **BCD** (binary-coded decimal): one decimal digit, 0 to 9, stored in 4 bits, `0000` to `1001`. The codes `1010` to `1111` (10 to 15) are never used, so a circuit that reads a BCD digit can treat those six rows as don't cares.

```code
title: Is the digit 5 or more?
lang: sv
hint: The 1s are digits 5 to 9. Rows 10 to 15 are X's: the whole column `AB=11`, and the bottom two squares of column `AB=10`.
hint: With the X's, columns `11` and `10` form a block of eight: `A`. Digits 5, 6 and 7 are left. Two blocks of four, `BD` and `BC`, cover them using the X's in column `11`.
hint: `assign ge5 = a | b & c | b & d;`
The inputs `a b c d` are one BCD digit (`a` is the most significant bit). Write `ge5`, which is 1 when the digit is 5 or more. Use the don't cares to make it small. The check tries digits 0 to 9 only.

~~~starter
module bcd_ge5(input logic a, b, c, d, output logic ge5);
  assign ge5 = a | b & d;
endmodule
~~~
~~~check
logic a, b, c, d, ge5;
bcd_ge5 dut(.a(a), .b(b), .c(c), .d(d), .ge5(ge5));
initial begin
  for (int i = 0; i < 10; i++) begin
    {a, b, c, d} = i[3:0]; #1
    `CHECK($sformatf("digit %0d (a=%b b=%b c=%b d=%b)", i, a, b, c, d), ge5, 1'(i >= 5))
  end
  $finish;
end
~~~
~~~solution
module bcd_ge5(input logic a, b, c, d, output logic ge5);
  assign ge5 = a | b & c | b & d;
endmodule
~~~
```

```quiz
The Lecture 5 map from Step 2 was minimized to `Y = A + B'D' + C`. Its don't-care rows are 5, 10, 11, 12, 13, 14 and 15. What does the real circuit output on those rows? Type the seven bits in that order.

= 0111111
hint: Plug each row into the equation. Row 5 is `0101`.
hint: For rows 10 to 15, A is 1.

> Row 5 (`0101`): A=0, B'D' = 0 (B is 1), C=0, so 0. That X was not circled. Rows 10 to 15 all have A=1, so the `A` term makes them 1: those X's were inside circle `b`. Every X became a definite value, set by the circles you chose.
```

## Step 4: Put it together

A **seven-segment display** is seven LED bars, called segments `a` to `g`, laid out as a figure 8:

```text
  aaaa
 f    b
 f    b
  gggg
 e    c
 e    c
  dddd
```

A **seven-segment decoder** takes a BCD digit `D[3:0]` and has one output per segment. In DDCA Example 2.10, an output is 1 to light its segment. That is **active-high**. Recall [active-low](#/m1-cmos-1): a signal that does its job when it is 0. The DE10-Lite board's segments are active-low (a segment lights when its bit is 0). This step uses the textbook's active-high convention.

Worked: DDCA Example 2.11, segment `Sa` (the top bar), with inputs 10 to 15 as don't cares. Here A, B, C, D stand for `D[3]`, `D[2]`, `D[1]`, `D[0]`. `Sa` is lit for digits 0, 2, 3, 5, 6, 7, 8 and 9:

```text
Sa      AB=00  AB=01  AB=11  AB=10
CD=00      1c     0      Xb     1bc
CD=01      0      1d     Xbd    1b
CD=11      1a     1ad    Xabd   Xab
CD=10      1ac    1a     Xab    Xabc

a: C
b: A
c: B'D'
d: BD
```

So `Sa = A + B'D' + BD + C`, in the textbook's names `Sa = D3 + D2'D0' + D2D0 + D1`. The corner block `c` is the wrap-around circle the textbook points out.

Segment `f` (the top-left bar) is lit for digits 0, 4, 5, 6, 8 and 9:

```text
digit   D[3:0] | Sf
  0     0000   | 1
  1     0001   | 0
  2     0010   | 0
  3     0011   | 0
  4     0100   | 1
  5     0101   | 1
  6     0110   | 1
  7     0111   | 0
  8     1000   | 1
  9     1001   | 1
 10-15         | X
```

```code
title: One more segment
lang: sv
hint: Draw the 4 × 4 map with AB = `D[3:2]` across and CD = `D[1:0]` down. Fill column `AB=11` and the bottom two squares of `AB=10` with X.
hint: Columns `11` and `10` give `A` (block of eight). The top row (`CD=00`) is a row of four: `C'D'`. Digits 5 and 6 still need circles: `BC'` and `BD'`, each a block of four using X's in column `11`.
hint: `assign sf = d[3] | d[2] & ~d[1] | d[2] & ~d[0] | ~d[1] & ~d[0];`
Write the active-high segment `f` of a seven-segment decoder as the module `seg_f`. The check tries digits 0 to 9 only.

~~~starter
module seg_f(input logic [3:0] d, output logic sf);
  assign sf = d[3] | ~d[1] & ~d[0];
endmodule
~~~
~~~check
logic [3:0] d;
logic sf;
logic [9:0] col = 10'b11_0111_0001;  // Sf for digit 9 down to digit 0
seg_f dut(.d(d), .sf(sf));
initial begin
  for (int i = 0; i < 10; i++) begin
    d = i[3:0]; #1
    `CHECK($sformatf("digit %0d (d=%b)", i, d), sf, col[i])
  end
  $finish;
end
~~~
~~~solution
module seg_f(input logic [3:0] d, output logic sf);
  assign sf = d[3] | d[2] & ~d[1] | d[2] & ~d[0] | ~d[1] & ~d[0];
endmodule
~~~
```

```quiz
You move `seg_f` to the DE10-Lite, whose segments are active-low. Digit 1 should leave segment `f` dark. What value must the board's `f` wire get for digit 1?

- [ ] 0, the same bit that `sf` gives, because a dark segment is dark on any board. :: On an active-low segment, a 0 lights it. Sending the same 0 would turn `f` on for digit 1.
- [x] 1, the inverse of `sf`, because an active-low segment lights on 0.
- [ ] X, because digit 1 is outside the decoder's don't-care rows. :: Digit 1 is a care row, and a wire to an LED always carries a real 0 or 1.
- [ ] 0, but only after re-doing the K-map with the 0s circled instead. :: The K-map gives the same function either way. Going active-low only flips each output bit.

> Active-low means the segment does its job (lights) when its wire is 0. For digit 1, `f` must stay dark, so its wire must be 1, the opposite of the active-high `sf`. In SystemVerilog that is one more `~`: `assign f_n = ~sf;`.
```

From DDCA Exercise 2.31: "Find a minimal Boolean equation for the function in Figure 2.86. Remember to take advantage of the don't care entries." Here is Figure 2.86 as a map:

```text
Y       AB=00  AB=01  AB=11  AB=10
CD=00      0      0      0      1
CD=01      1      X      1      0
CD=11      X      X      1      1
CD=10      X      X      X      0
```

```code
title: From DDCA Exercise 2.31
lang: sv
hint: `1000` has no neighbouring 1 or X (`0000`, `1100`, `1001` and `1010` are all 0). It stays a single square: `AB'C'D'`.
hint: Use X's to make blocks of four: columns `00` and `01` in rows `01` and `11` give `A'D`; the middle block gives `BD`; row `CD=11` gives `CD`.
hint: `assign y = ~a & d | a & ~b & ~c & ~d | b & d | c & d;`
Write the minimal equation as the module `ex2_31`. It needs four products. The check tries only the care rows.

~~~starter
module ex2_31(input logic a, b, c, d, output logic y);
  assign y = b & d | c & d;
endmodule
~~~
~~~check
logic a, b, c, d, y;
logic [15:0] col = 16'b0100_0000_1001_0101;  // Y for rows 0..15 (X rows set to 0, not tested)
logic [15:0] dc  = 16'b0011_0111_0000_0010;  // 1 = don't care
int bad = 0;
string first = "";
ex2_31 dut(.a(a), .b(b), .c(c), .d(d), .y(y));
initial begin
  for (int i = 0; i < 16; i++) begin
    {a, b, c, d} = i[3:0]; #1
    if (!dc[15-i] && y !== col[15-i]) begin
      if (bad == 0) first = $sformatf("a=%b b=%b c=%b d=%b: expected %b, got %b", a, b, c, d, col[15-i], y);
      bad++;
    end
  end
  `CHECK_TRUE("every care row matches Figure 2.86", bad == 0, $sformatf("%0d rows wrong. First wrong row: %s", bad, first))
  {a, b, c, d} = 4'b1000; #1 `CHECK("a=1 b=0 c=0 d=0", y, 1'b1)
  {a, b, c, d} = 4'b1001; #1 `CHECK("a=1 b=0 c=0 d=1", y, 1'b0)
  $finish;
end
~~~
~~~solution
module ex2_31(input logic a, b, c, d, output logic y);
  assign y = ~a & d | a & ~b & ~c & ~d | b & d | c & d;
endmodule
~~~
```

The check above passes any equation that is right on the care rows, even one that ignores every X. So type the minimal one.

```quiz
From DDCA Exercise 2.31: type the minimal equation for Figure 2.86, with the literals in each product and the products in alphabetical order.

= A'D + AB'C'D' + BD + CD
= AB'C'D' + A'D + BD + CD
hint: Three blocks of four use X's: one in columns `00` and `01`, one in the middle of the map, and the row `CD=11`.
hint: The 1 at `1000` has no neighbouring 1 or X, so it stays a single square with all four letters.

> The 1 at `0001` joins the X's at `0011`, `0101` and `0111`: `A'D`. The 1 at `1101` joins `0101`, `0111` and `1111` in the middle block: `BD`. The 1 at `1011` joins `0011`, `0111` and `1111` in row `CD=11`: `CD`. The 1 at `1000` stays alone: `AB'C'D'`. The X's at `0010`, `0110` and `1110` are not circled, so they become 0. The textbook's solution gives the same answer, and also writes it as `AB'C'D' + D(A' + B + C)`.
```

## Recap

- A **don't care** (X) is an output on an input row that can never happen, or whose output nobody uses. The spec tells you which rows; you never invent them.
- Circle an X only if it makes a circle bigger or saves a circle. Leave the rest out.
- Each X ends up a real value: 1 if circled, 0 if not. An `assign` always outputs a 0 or a 1.
- A check for a design with don't cares tests only the care rows.
- **Active-high** outputs are 1 to act; **active-low** outputs are 0 to act. The textbook's seven-segment decoder is active-high; the DE10-Lite's display is active-low.
