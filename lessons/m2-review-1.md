# Review: from a word problem to tested hardware

By the end of this lesson you can take one written specification all the way: write down its truth table with don't cares, minimize it on a K-map, describe it in SystemVerilog two ways, and write a self-checking testbench that is proved to catch a bug.

## Step 1: The specification and its truth table

Here is the problem. A small clock shows the day of the week as a 4-bit number `day`: 1 is Monday, 2 is Tuesday, and so on up to 7 for Sunday. The counter never shows 0, and never shows 8 to 15. A lecture happens on Monday, Wednesday and Friday. The output `lecture` must be 1 on days 1, 3 and 5.

The rows `0000` and `1000` to `1111` can never happen, so they are **don't cares** ([Don't cares](#/m2-kmap-3)): nobody will ever see what the circuit does there. Sunday (`0111`) is different. It can happen, and `lecture` must be 0 on it.

```text
day (ABCD)   lecture
0000         X          never happens
0001         1          Monday
0010         0          Tuesday
0011         1          Wednesday
0100         0          Thursday
0101         1          Friday
0110         0          Saturday
0111         0          Sunday
1000-1111    X          never happen
```

The first job is to say, in hardware, which rows are impossible. Write a circuit whose output `bad` is 1 exactly on those nine rows. The row `0000` is one case. For the others, look at one bit of `day`: all of `1000` to `1111` share it.

```code
title: Spot the impossible days
lang: sv
hint: The eight rows 8 to 15 all have the top bit, `day[3]`, set to 1.
hint: Row 0 is the case `day == 4'd0`. Join the two conditions with `|`.
hint: `assign bad = day[3] | (day == 4'd0);`
Write the module `no_day`. `bad` is 1 when `day` is 0 or in the range 8 to 15, and 0 for days 1 to 7. The starter only catches the top bit.

~~~starter
module no_day(input logic [3:0] day, output logic bad);
  assign bad = day[3];
endmodule
~~~
~~~check
logic [3:0] day;
logic bad;
no_day dut(.day(day), .bad(bad));
initial begin
  for (int i = 0; i < 16; i++) begin
    day = i[3:0]; #1
    `CHECK($sformatf("day=%0d (%b)", i, day), bad, 1'(i == 0 || i >= 8))
  end
  $finish;
end
~~~
~~~solution
module no_day(input logic [3:0] day, output logic bad);
  assign bad = day[3] | (day == 4'd0);
endmodule
~~~
```

Now the truth-table column. Write the output for rows 0 to 7 in order, as eight characters, using `X` for a don't care.

```quiz
This question is new. Write the `lecture` column for rows 0 to 7 (`0000` to `0111`) as eight characters, using X for a don't care. Type them with no spaces.

= X1010100
hint: Row 0 never happens. Rows 1, 3 and 5 are the lecture days.
hint: Row 7 is Sunday. It can happen, so it is a real 0, not an X.

> Row 0 is X, rows 1, 3 and 5 are 1, rows 2, 4, 6 and 7 are 0. Row 7 is the tempting mistake: it is the biggest day number, but Sunday is a real day, so its output is a care 0. Only the nine impossible rows are X.
```

## Step 2: Minimize with a K-map

A K-map puts the rows on a grid in Gray-code order, so that neighbouring squares differ by one bit ([Karnaugh maps](#/m2-kmap-1)). Here `A B C D` are the bits of `day`, `A` first. The columns are `AB = 00, 01, 11, 10`, and the rows are `CD = 00, 01, 11, 10`. So row `CD = 01` in column `AB = 01` is `ABCD = 0101`, day 5. One row is left blank:

```text
L       AB=00  AB=01  AB=11  AB=10
CD=00     X      0      X      X
CD=01     1      1      X      X
CD=11     ?      ?      ?      ?
CD=10     0      0      X      X
```

```quiz
This question is new. Fill in the blank row `CD = 11` from left to right, in the column order AB = 00, 01, 11, 10. Use 1, 0 and X.

= 10XX
hint: The four squares are ABCD = 0011, 0111, 1111 and 1011. The third column is AB = 11, not 10.
hint: 0011 is Wednesday, 0111 is Sunday, and the last two never happen.

> `0011` is Wednesday (1), `0111` is Sunday (0), and `1111` and `1011` are impossible (X, X): `10XX`. The column order is Gray code, so the third column is `AB = 11`, not `10`.
```

Now circle the 1s. The rules from [Minimizing with K-maps](#/m2-kmap-2) and [Don't cares](#/m2-kmap-3): circles hold 1, 2, 4 or 8 squares, they may wrap from one edge to the other, an X joins a circle only when it makes the circle bigger, and a care 0 never joins.

Write each circle as a signal. `p` is the biggest circle that holds the 1 at `0011`. `q` is the biggest circle that holds the 1 at `0101`. Together they cover all three 1s. The check tries `y` only on the days that happen, but it tries `p` and `q` on all 16 rows, to see that each circle is as big as the X's allow.

```code
title: One signal per circle
lang: sv
hint: Grow from `0011`: the left and right columns are neighbours, and the X's at `1001` and `1011` may join. Grow from `0101`: its whole row has no 0 in it.
hint: `p` is the squares `0001`, `0011`, `1001`, `1011`, where B = 0 and D = 1. `q` is the whole `CD = 01` row, where C = 0 and D = 1.
hint: `assign p = ~b & d;` and `assign q = ~c & d;`
Write the module `circles` with `p`, `q` and `y = p | q`. The starter's circles stop at the `AB = 00` and `AB = 01` columns (they keep A' in each product), so they are too small.

~~~starter
module circles(input logic a, b, c, d, output logic p, q, y);
  assign p = ~a & ~b & d;
  assign q = ~a & ~c & d;
  assign y = p | q;
endmodule
~~~
~~~check
logic a, b, c, d, p, q, y;
circles dut(.a(a), .b(b), .c(c), .d(d), .p(p), .q(q), .y(y));
int badp = 0, badq = 0, bady = 0;
string fp = "", fq = "", fy = "";
initial begin
  for (int i = 0; i < 16; i++) begin
    {a, b, c, d} = i[3:0]; #1
    if (p !== (~b & d)) begin
      if (badp == 0) fp = $sformatf("abcd=%b: expected %b, got %b", {a, b, c, d}, ~b & d, p);
      badp++;
    end
    if (q !== (~c & d)) begin
      if (badq == 0) fq = $sformatf("abcd=%b: expected %b, got %b", {a, b, c, d}, ~c & d, q);
      badq++;
    end
    if (i >= 1 && i <= 7 && y !== 1'(i == 1 || i == 3 || i == 5)) begin
      if (bady == 0) fy = $sformatf("abcd=%b: expected %b, got %b", {a, b, c, d}, 1'(i == 1 || i == 3 || i == 5), y);
      bady++;
    end
  end
  `CHECK_TRUE("y is right on days 1 to 7", bady == 0, $sformatf("%0d days wrong. First: %s", bady, fy))
  `CHECK_TRUE("p is the biggest circle holding 0011", badp == 0, $sformatf("%0d rows differ. First: %s. Which X's can join the circle?", badp, fp))
  `CHECK_TRUE("q is the biggest circle holding 0101", badq == 0, $sformatf("%0d rows differ. First: %s", badq, fq))
  $finish;
end
~~~
~~~solution
module circles(input logic a, b, c, d, output logic p, q, y);
  assign p = ~b & d;
  assign q = ~c & d;
  assign y = p | q;
endmodule
~~~
```

```quiz
This question is new. Type the minimal sum of products for `lecture`, with `'` for NOT and the products in alphabetical order, like `AB + C'D`.

= B'D + C'D
= C'D + B'D
hint: Read the two circles: `p` keeps B' and D, `q` keeps C' and D.
hint: Each product is one circle. Join them with +.

> Circle `p` is B'D (B = 0 and D = 1 in all four squares) and circle `q` is C'D, so `lecture = B'D + C'D`. Neither uses A, because the X's in the right-hand columns let both circles stretch over it. The other X's (`0000`, `1000`, `1010`, `1100`, `1110`, `1111`) stay outside, so they come out 0. Why not one circle for all eight `D = 1` squares, and just `D`? It would hold `0111`, Sunday, a care 0.
```

## Step 3: Two ways to write it in SystemVerilog

First as an `assign`, straight from the equation: `B'D + C'D` with `A B C D` = `day[3] day[2] day[1] day[0]`, so B is `day[2]`, C is `day[1]` and D is `day[0]`. The check tries only days 1 to 7.

```code
title: lecture as an assign
lang: sv
hint: B is `day[2]`, C is `day[1]` and D is `day[0]`. The equation is `B'D + C'D`.
hint: Prime means `~`. Each product is an `&`, and the two products are joined with `|`.
hint: `assign lecture = (~day[2] & day[0]) | (~day[1] & day[0]);`
Write `lecture_a` from the minimal equation. The starter is just `D`, the big circle that covered Sunday.

~~~starter
module lecture_a(input logic [3:0] day, output logic lecture);
  assign lecture = day[0];
endmodule
~~~
~~~check
logic [3:0] day;
logic lecture;
lecture_a dut(.day(day), .lecture(lecture));
initial begin
  day = 4'd1; #1 `CHECK("day=1 (Mon)", lecture, 1'b1)
  day = 4'd2; #1 `CHECK("day=2 (Tue)", lecture, 1'b0)
  day = 4'd3; #1 `CHECK("day=3 (Wed)", lecture, 1'b1)
  day = 4'd4; #1 `CHECK("day=4 (Thu)", lecture, 1'b0)
  day = 4'd5; #1 `CHECK("day=5 (Fri)", lecture, 1'b1)
  day = 4'd6; #1 `CHECK("day=6 (Sat)", lecture, 1'b0)
  day = 4'd7; #1 `CHECK("day=7 (Sun)", lecture, 1'b0)
  $finish;
end
~~~
~~~solution
module lecture_a(input logic [3:0] day, output logic lecture);
  assign lecture = (~day[2] & day[0]) | (~day[1] & day[0]);
endmodule
~~~
```

Second as an `always_comb` with a `case` ([case statements and inferred latches](#/m2-proc-2)): one line per lecture day. This version skips the K-map. It states the table, and synthesis finds the gates. Keep the `default`: without it, any day with no label keeps the previous output (a latch). That matters even on the impossible days. There the output may be 0 or 1, but it must not be `x`, and it must not depend on the day before. The check visits days 0 and 9 to test that.

```code
title: lecture as a case
lang: sv
hint: List the lecture days as labels: `1`, `3` and `5` each set `lecture = 1'b1`.
hint: The `default` already sets 0, so you do not need lines for the other days.
hint: Add `1: lecture = 1'b1;` `3: lecture = 1'b1;` `5: lecture = 1'b1;` above the `default`.
Write `lecture_b` as a `case` on `day`. Give `lecture = 1'b1` on Monday, Wednesday and Friday and keep the `default`.

~~~starter
module lecture_b(input logic [3:0] day, output logic lecture);
  always_comb
    case (day)
      default: lecture = 1'b0;
    endcase
endmodule
~~~
~~~check
logic [3:0] day;
logic lecture, after1, after2;
lecture_b dut(.day(day), .lecture(lecture));
initial begin
  day = 4'd0; #1 `CHECK_TRUE("day=0 (never happens) gives 0 or 1", lecture === 1'b0 || lecture === 1'b1, "lecture is x on day 0: no line of your case set it. Keep the default.")
  day = 4'd1; #1 `CHECK("day=1 (Mon)", lecture, 1'b1)
  day = 4'd2; #1 `CHECK("day=2 (Tue)", lecture, 1'b0)
  day = 4'd3; #1 `CHECK("day=3 (Wed)", lecture, 1'b1)
  day = 4'd4; #1 `CHECK("day=4 (Thu)", lecture, 1'b0)
  day = 4'd5; #1 `CHECK("day=5 (Fri)", lecture, 1'b1)
  day = 4'd6; #1 `CHECK("day=6 (Sat)", lecture, 1'b0)
  day = 4'd7; #1 `CHECK("day=7 (Sun)", lecture, 1'b0)
  day = 4'd1; #1 day = 4'd9; #1 after1 = lecture;
  day = 4'd2; #1 day = 4'd9; #1 after2 = lecture;
  `CHECK_TRUE("day=9 gives the same output whatever came before", after1 === after2, $sformatf("day 9 gave %b after Monday but %b after Tuesday: the output remembers the last day, which is a latch. Keep the default.", after1, after2))
  $finish;
end
~~~
~~~solution
module lecture_b(input logic [3:0] day, output logic lecture);
  always_comb
    case (day)
      4'd1: lecture = 1'b1;
      4'd3: lecture = 1'b1;
      4'd5: lecture = 1'b1;
      default: lecture = 1'b0;
    endcase
endmodule
~~~
```

```quiz
This question is new. For `day = 9`, `lecture_a` gives 1 (B'D is true: B = 0 and D = 1) and `lecture_b` gives 0 (the `default`). A teammate says one of them has a bug. Who is right?

- [ ] `lecture_b`: nine is not a lecture day, so 1 is the only wrong output. :: Day 9 is not a day at all. The spec never says what the output is there.
- [ ] `lecture_a`, because two circuits for one spec must agree on every row. :: They must agree only where the spec says something. Rows the spec leaves open can differ.
- [x] Neither. Day 9 never happens, so both outputs are allowed.
- [ ] Both, because an impossible input should give `x` in simulation. :: A real circuit gives 0 or 1 on every row. The spec just does not care which.

> The K-map circled the X at `1001` because that made the circle bigger, so `lecture_a` is 1 there. The case sends it to `default`, which is 0. Both choices are correct, since a don't care is a freedom, not a value. It also means a testbench must not test day 9, a point the next step puts to work.
```

## Step 4: Put it together: a testbench for both

Last, write one testbench that checks both circuits, as in [Self-checking testbenches](#/m2-hier-3) and [Test vectors](#/m2-hier-4). Each vector is `{day, expected lecture}`. A `for` loop applies each one, waits, and compares both outputs, `ya` and `yb`, with the expected value `ye`.

Which days go in the table? Only the days that can happen. On day 9 the two correct circuits disagree, so any fixed answer there would call one of them wrong.

The page grades your testbench by running copies of it:

- on the correct pair, and on a second correct pair that answers the impossible days the other way. Both must give `errors = 0`;
- on 14 faulty copies, each wrong on one day from 1 to 7, in `lecture_a` or in `lecture_b`. Each must give `errors` above 0.

The page reaches inside each copy by name, so keep `tb`, `errors`, `dut_a` and `dut_b`. Leave out `$finish`: the page stops the simulation itself. Each circuit's output changes 3 time units after its input (the `#3` in its last line), so wait longer than that, for example `#10`. That last line is also the page's switch for the faulty copies; leave it alone.

```code
title: Test both circuits on the days that happen
lang: sv
hint: The vectors are `5'b0001_1`, `5'b0010_0`, and so on: the 4 bits of `day`, then the expected `lecture`. Days 1, 3 and 5 expect 1.
hint: Loop `i` from 0 to 6. Split with `{day, ye} = tv[i];`, wait `#10;`, then compare both `ya` and `yb` with `ye` using `!==`.
hint: `for (int i = 0; i < 7; i++) begin {day, ye} = tv[i]; #10; if (ya !== ye || yb !== ye) errors = errors + 1; end`
Fill in the expected bits (the starter has 0 everywhere) and write the loop, so that `tb` counts an error whenever either circuit is wrong on one of the seven days, and no error for a correct pair. Keep the names `tb`, `errors`, `dut_a` and `dut_b`, wait longer than 3 after each vector, and do not write `$finish`.

~~~starter
module lecture_a #(parameter BAD = 16)(input logic [3:0] day, output logic lecture);
  logic good;
  assign good = (~day[2] & day[0]) | (~day[1] & day[0]);
  // the page's switch: BAD = 1 to 7 breaks that day, BAD = 17 flips the impossible days
  assign #3 lecture = ((BAD == day) | ((BAD == 17) & ((day == 0) | day[3]))) ? ~good : good;
endmodule

module lecture_b #(parameter BAD = 16)(input logic [3:0] day, output logic lecture);
  logic good;
  always_comb
    case (day)
      4'd1: good = 1'b1;
      4'd3: good = 1'b1;
      4'd5: good = 1'b1;
      default: good = 1'b0;
    endcase
  assign #3 lecture = ((BAD == day) | ((BAD == 17) & ((day == 0) | day[3]))) ? ~good : good;
endmodule

module tb;
  logic [3:0] day;
  logic ya, yb, ye;
  logic [4:0] tv [0:6] = '{5'b0001_0, 5'b0010_0, 5'b0011_0, 5'b0100_0,
                           5'b0101_0, 5'b0110_0, 5'b0111_0};   // {day, expected}
  int errors = 0;
  lecture_a dut_a(.day(day), .lecture(ya));
  lecture_b dut_b(.day(day), .lecture(yb));
  initial begin
    // loop over the 7 vectors
  end
endmodule
~~~
~~~check
tb t_ok();
wire found_a = t_ok.dut_a.lecture;  // no such wire if the instance is not called dut_a
wire found_b = t_ok.dut_b.lecture;  // no such wire if the instance is not called dut_b
tb t_dc();
defparam t_dc.dut_a.BAD = 17;
defparam t_dc.dut_b.BAD = 17;
for (genvar i = 1; i <= 7; i++) begin : ga
  tb t();
  defparam t.dut_a.BAD = i;
  final `CHECK_TRUE($sformatf("catches lecture_a wrong on day %0d", i), t.errors > 0, "your testbench reported no error when lecture_a was wrong on this day. Is the day in your table, and does the loop reach it?")
end
for (genvar i = 1; i <= 7; i++) begin : gb
  tb t();
  defparam t.dut_b.BAD = i;
  final `CHECK_TRUE($sformatf("catches lecture_b wrong on day %0d", i), t.errors > 0, "your testbench reported no error when lecture_b was wrong on this day. Is the day in your table, and does the loop reach it?")
end
initial #10000 $finish;
final `CHECK_TRUE("your testbench runs until the page stops it", $time >= 10000, "your testbench ended the simulation early. Delete $finish (or $stop) from it: the page stops the simulation itself.")
final `CHECK_TRUE("the correct pair gives no errors", t_ok.errors == 0, "your testbench reported errors for the correct circuits. Check the expected bits, and wait longer than 3 after setting day.")
final `CHECK_TRUE("a correct pair that answers the impossible days the other way gives no errors", t_dc.errors == 0, "your testbench reported errors for correct circuits that differ only on days that never happen. Test only days 1 to 7.")
~~~
~~~solution
module lecture_a #(parameter BAD = 16)(input logic [3:0] day, output logic lecture);
  logic good;
  assign good = (~day[2] & day[0]) | (~day[1] & day[0]);
  // the page's switch: BAD = 1 to 7 breaks that day, BAD = 17 flips the impossible days
  assign #3 lecture = ((BAD == day) | ((BAD == 17) & ((day == 0) | day[3]))) ? ~good : good;
endmodule

module lecture_b #(parameter BAD = 16)(input logic [3:0] day, output logic lecture);
  logic good;
  always_comb
    case (day)
      4'd1: good = 1'b1;
      4'd3: good = 1'b1;
      4'd5: good = 1'b1;
      default: good = 1'b0;
    endcase
  assign #3 lecture = ((BAD == day) | ((BAD == 17) & ((day == 0) | day[3]))) ? ~good : good;
endmodule

module tb;
  logic [3:0] day;
  logic ya, yb, ye;
  logic [4:0] tv [0:6] = '{5'b0001_1, 5'b0010_0, 5'b0011_1, 5'b0100_0,
                           5'b0101_1, 5'b0110_0, 5'b0111_0};   // {day, expected}
  int errors = 0;
  lecture_a dut_a(.day(day), .lecture(ya));
  lecture_b dut_b(.day(day), .lecture(yb));
  initial begin
    for (int i = 0; i < 7; i++) begin
      {day, ye} = tv[i];
      #10;
      if (ya !== ye || yb !== ye) begin
        $display("Error: day = %0d", day);
        errors = errors + 1;
      end
    end
  end
endmodule
~~~
```

```quiz
This question is new. A student's testbench loops over all 16 values of `day`, expecting `lecture` to be 1 on days 1, 3 and 5 and 0 on every other value from 0 to 15. On the correct `lecture_a` and `lecture_b` together, what does it report?

- [ ] No errors, because both circuits are correct, so they pass any test. :: Correct means correct on the days that happen. The test asks about day 9 as well, and the circuits answer differently there.
- [ ] Errors on days 9, 11, 13 and 15 for `lecture_b`, which is wrong there. :: `lecture_b` is not wrong. The test is, for demanding 0 where the spec lets the circuit choose.
- [x] Errors on `lecture_a` for days 9, 11 and 13, which it makes 1.
- [ ] An error on day 7, the one care day whose output is 0 and circled. :: Day 7 is not in any circle. Both circuits give 0 there, as the test expects.

> The test wrongly demands 0 on rows the spec leaves free. `lecture_a` gives 1 on days 9, 11 and 13, because the don't cares made its circles bigger. (On day 15 both B' and C' are 0, so it gives 0 there and matches.) A good test is as loose as the spec: only the days that happen. That is why Step 1 started by listing the impossible rows.
```

## Recap

- A spec says which inputs can happen. Everything else is a don't care, and Sunday (`0111`) shows the difference: a real day gets a real 0.
- On a K-map, circle X's only when they enlarge a circle, and never include a care 0. The equation was `B'D + C'D`, with no A in it.
- The same spec can be an `assign` from the minimal equation or a `case` with a `default`. They may differ on don't-care rows, and that is fine.
- A test-vector testbench loops over a table and counts errors with `!==`. Its table holds only the rows the spec fixes.
- A testbench is tested by planting bugs: it must report an error for every faulty copy and none for the correct circuits.
