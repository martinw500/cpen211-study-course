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

A K-map puts the rows on a grid in Gray-code order, so that neighbouring squares differ by one bit ([Karnaugh maps](#/m2-kmap-1)). Here `A B C D` are the bits of `day`, `A` first. The columns are `AB = 00, 01, 11, 10`, and the rows are `CD = 00, 01, 11, 10`. Row `CD = 01` in column `AB = 01` is `ABCD = 0101`, which is day 5.

Here is the map, already circled. The rule from [Minimizing with K-maps](#/m2-kmap-2) and [Don't cares](#/m2-kmap-3): circle an X only when it makes a circle bigger.

```text
L       AB=00  AB=01  AB=11  AB=10
CD=00     X      0      X      X
CD=01     1ab    1b     Xb     Xab
CD=11     1a     0      X      Xa
CD=10     0      0      X      X

a: B'D
b: C'D
```

Circle `a` is the four squares `0001`, `0011`, `1001` and `1011`: it wraps from the left column to the right one, and the two X's on the right join the two 1s. In all four, B = 0 and D = 1. Circle `b` is the whole `CD = 01` row: C = 0 and D = 1 throughout. The 1 at `0001` is in both circles, which is allowed. Rows `0000`, `1100` and `1110` are X's left uncircled, so they come out 0. Nothing is lost.

Why not one big circle for the whole `D = 1` set (eight squares: `0001`, `0011`, `0101`, `0111`, `1001`, `1011`, `1101`, `1111`) and a final answer of just `D`? That would be smaller. But it includes `0111`, which is Sunday, a care 0. A circle may never contain a 0 that matters.

First read the map yourself. Type the row `CD = 11`, from left to right (`AB = 00, 01, 11, 10`).

```quiz
This question is new. Type the row `CD = 11` of the map from left to right, in the column order AB = 00, 01, 11, 10. Use 1, 0 and X.

= 10XX
hint: The squares are ABCD = 0011, 0111, 1111 and 1011.
hint: 0011 is Wednesday, 0111 is Sunday, and the last two never happen.

> `0011` is Wednesday (1), `0111` is Sunday (0), and `1111` and `1011` are impossible (X, X): `10XX`. The column order is Gray code, so the third column is `AB = 11`, not `10`.
```

Now write the two circles as signals. `p` is circle `a`, which holds the 1s at `0001` and `0011`. `q` is circle `b`, which holds the 1 at `0101`. The check tries `y` only on the days that can happen, but it tries `p` and `q` on all 16 rows, to see that your circles are as big as the X's allow.

```code
title: One signal per circle
lang: sv
hint: Circle `p` has B = 0 and D = 1 in every square, so A and C are not in it.
hint: Circle `q` has C = 0 and D = 1. Both are bigger than they look because X's fill in the rest.
hint: `assign p = ~b & d;` and `assign q = ~c & d;`
Write the module `circles`: `p` and `q` are the two circles above and `y = p | q`. The starter gives each circle one literal too many, so each only covers the squares with A = 0.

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
  `CHECK_TRUE("p is the biggest circle holding 0001 and 0011", badp == 0, $sformatf("%0d rows differ. First: %s. Which X's can join the circle?", badp, fp))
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
hint: Read the two circles: `a` keeps B' and D, `b` keeps C' and D.
hint: Each product is one circle. Join them with +.

> Circle `a` is B'D and circle `b` is C'D, so `lecture = B'D + C'D`: two products of two letters each. Neither uses A, because the X's in the right-hand columns let both circles stretch over it. The page checked that your equation is **right** on the days that happen. Only this typed answer checks that it is **small**.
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

Second as an `always_comb` with a `case` ([case statements and inferred latches](#/m2-proc-2)): a table with one line per day that matters. This version does not use the K-map at all. It says the table, and synthesis finds the gates. Remember the `default`: without it, the days left out would keep the previous output (a latch). The check goes through the days in order, so a latch fails. The starter has only the `default`.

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
logic lecture;
lecture_b dut(.day(day), .lecture(lecture));
initial begin
  day = 4'd1; #1 `CHECK("day=1 (Mon)", lecture, 1'b1)
  day = 4'd2; #1 `CHECK("day=2 (Tue) right after 1", lecture, 1'b0)
  day = 4'd3; #1 `CHECK("day=3 (Wed)", lecture, 1'b1)
  day = 4'd4; #1 `CHECK("day=4 (Thu) right after 3", lecture, 1'b0)
  day = 4'd5; #1 `CHECK("day=5 (Fri)", lecture, 1'b1)
  day = 4'd6; #1 `CHECK("day=6 (Sat) right after 5", lecture, 1'b0)
  day = 4'd7; #1 `CHECK("day=7 (Sun)", lecture, 1'b0)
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

You now have two circuits that should agree on every day that happens. Last, write the testbench that checks both, using the idea from [Self-checking testbenches](#/m2-hier-3) and [Test vectors](#/m2-hier-4). Each test vector is `{day, expected lecture}`, and a `for` loop applies each one and compares.

The page will test your testbench the way it did in [Self-checking testbenches](#/m2-hier-3): it runs it on the correct circuits, then on faulty copies where a parameter `BAD` flips the output on one day, once in `lecture_a` and once in `lecture_b`. It expects `errors` to stay 0 on the correct pair and to rise on every faulty copy. Two things to decide:

- Which days go in the table? Only the days that can happen.
- What if your testbench also tried day 9? The two correct circuits give different answers there, so one of them would be reported as wrong.

Fill in the expected bits (the starter has 0 everywhere) and write the loop. Both circuits' outputs are `ya` and `yb`, and the expected value is `ye`.

```code
title: Test both circuits on the days that happen
lang: sv
hint: The vectors are `5'b0001_1`, `5'b0010_0`, and so on: the 4 bits of `day`, then the expected `lecture`. Days 1, 3 and 5 expect 1.
hint: Loop `i` from 0 to 6. Split with `{day, ye} = tv[i];`, wait `#10;`, then compare both `ya` and `yb` with `ye` using `!==`.
hint: `for (int i = 0; i < 7; i++) begin {day, ye} = tv[i]; #10; if (ya !== ye || yb !== ye) errors = errors + 1; end`
Complete `tb` so it reports an error whenever either circuit is wrong on one of the seven days, and no error on the correct pair. Do not write `$finish`.

~~~starter
module lecture_a #(parameter BAD = 16)(input logic [3:0] day, output logic lecture);
  logic good;
  assign good = (~day[2] & day[0]) | (~day[1] & day[0]);
  assign lecture = (BAD == day) ? ~good : good;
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
  assign lecture = (BAD == day) ? ~good : good;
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
final `CHECK_TRUE("the correct pair gives no errors", t_ok.errors == 0, "your testbench reported errors for the correct circuits. Check the expected bits, and do not test days 0 or 8 to 15: the two circuits may differ there.")
~~~
~~~solution
module lecture_a #(parameter BAD = 16)(input logic [3:0] day, output logic lecture);
  logic good;
  assign good = (~day[2] & day[0]) | (~day[1] & day[0]);
  assign lecture = (BAD == day) ? ~good : good;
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
  assign lecture = (BAD == day) ? ~good : good;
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
