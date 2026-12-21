# Course practice: procedural combinational logic

Questions from the course's own material, plus a few new ones, on everything in this unit: `always_comb`, `if` and `else`, `case` with a `default`, inferred latches, and `casez`. Take your time and use the hints.

## From the textbook

From DDCA Exercise 4.23: "Write an HDL module implementing the days-in-month function from Question 2.2." Question 2.2 describes it: "Design a circuit that will tell whether a given month has 31 days in it. The month is specified by a 4-bit input A3:0. For example, if the inputs are 0001, the month is January, and if the inputs are 1100, the month is December. The circuit output Y should be HIGH only when the month specified by the inputs has 31 days in it."

The months with 31 days are January, March, May, July, August, October and December: 1, 3, 5, 7, 8, 10 and 12. The values 0, 13, 14 and 15 are not months. Your `default` may give them any output, but it must be the same output every time. A latch would make it depend on the month before.

```code
title: From DDCA Exercise 4.23: days in the month
lang: sv
hint: One label per month, 1 to 12, then a `default`. The labels can be decimal numbers.
hint: `y = 1'b1` for 1, 3, 5, 7, 8, 10, 12, and `1'b0` for the other months. The `default` covers 0 and 13 to 15.
hint: `8: y = 1'b1;` `9: y = 1'b0;` ... `12: y = 1'b1;` `default: y = 1'b0;`
Write `month31days` with a `case` inside `always_comb`. The starter has January to March only. The check tries months 1 to 12, then each non-month value right after a 31-day month and right after a shorter one, and expects the same answer both times.

~~~starter
module month31days(input  logic [3:0] month,
                   output logic       y);
  always_comb
    case (month)
      1: y = 1'b1;
      2: y = 1'b0;
      3: y = 1'b1;
    endcase
endmodule
~~~
~~~check
logic [3:0] month; logic y, after_long, after_short;
month31days dut(.month(month), .y(y));
initial begin
  for (int m = 1; m <= 12; m++) begin
    month = m[3:0]; #1
    `CHECK($sformatf("month=%0d", m), y, (m == 1 || m == 3 || m == 5 || m == 7 || m == 8 || m == 10 || m == 12))
  end
  for (int v = 0; v < 16; v++) begin
    if (v >= 1 && v <= 12) continue;
    month = 4'd1; #1 month = v[3:0]; #1 after_long = y;
    month = 4'd2; #1 month = v[3:0]; #1 after_short = y;
    `CHECK_TRUE($sformatf("month=%0d (not a month) gives one answer", v),
      after_long === after_short,
      $sformatf("after January it gave %b, after February %b: the output remembers the month before (a latch)", after_long, after_short))
  end
  $finish;
end
~~~
~~~solution
module month31days(input  logic [3:0] month,
                   output logic       y);
  always_comb
    case (month)
      1:  y = 1'b1;
      2:  y = 1'b0;
      3:  y = 1'b1;
      4:  y = 1'b0;
      5:  y = 1'b1;
      6:  y = 1'b0;
      7:  y = 1'b1;
      8:  y = 1'b1;
      9:  y = 1'b0;
      10: y = 1'b1;
      11: y = 1'b0;
      12: y = 1'b1;
      default: y = 1'b0;
    endcase
endmodule
~~~
```

Once it passes, try replacing the whole `case` with one line, `assign y = month[3] ^ month[0];`. It passes too. Of the real months, the 31-day ones are exactly those where bit 3 and bit 0 differ: January is `0001`, August is `1000`, and February (`0010`) has both bits 0. The values 0 and 13 to 15 are don't cares, so they may come out either way (see [Don't cares](#/m2-kmap-3)). Question 2.2 has no official solution. This equation is our own answer, found with a K-map that uses those don't cares, and checked on all 12 months.

## From the lectures

```quiz
From Lecture 7 (Oct 1), the `sevenseg` module (active-high, bits in `abc_defg` order, as in [case statements and inferred latches](#/m2-proc-2)). For `data = 7` it sets `segments = 7'b111_0000`. Which segments light? Type their letters in order.

= abc
= a b c
hint: The leftmost bit is segment `a`, then `b`, `c`, and so on to `g` on the right.
hint: A 1 lights a segment on this display. Which positions hold a 1?

> `111_0000` has 1s in the first three positions, `a`, `b` and `c`: the top bar and the two right-hand bars. That draws a 7.
```

```quiz
Based on a point from Lecture 7 (Oct 1): in simulation, the `data` input of `sevenseg` is connected to a wire nothing drives yet, so `data` is `4'bxxxx`. What does `segments` show?

- [x] `000_0000`, from the `default` line.
- [ ] `xxx_xxxx`, since an unknown input gives an unknown output :: `case` compares `data` with each label exactly, and `xxxx` equals none of 0 to 9. So the `default` line runs and sets a real value.
- [ ] `111_1110` (a 0), since the simulator reads `x` as 0 :: The simulator does not round `x` to 0. It just finds that `xxxx` is not equal to the label `0`.
- [ ] The last digit shown, since no label matched :: That is what happens with no `default`. With one, a value that matches nothing still sets `segments`.

> In the lecture, the instructor points out that `x` and `z` values can reach a `case` in simulation, match none of the labels, and fall through to the `default`. On a real chip there is no `x`: the wire sits at 0 or 1. The `default` keeps the simulation sensible and the hardware free of latches.
```

## New questions

This decoder is based on the Lab 2 ALU Decoder idea, with a new, smaller table. A 2-bit `op` and a 1-bit `f` choose a 3-bit control code `ctl` for an arithmetic unit:

| op | f | ctl | operation |
|---|---|---|---|
| 00 | x | 000 | add |
| 01 | x | 001 | subtract |
| 10 | 0 | 011 | OR |
| 10 | 1 | 010 | AND |
| 11 | 0 | 101 | set if less than |
| 11 | 1 | 000 | (unused) |

```code
title: The operation decoder as a case
lang: sv
hint: Join the inputs into one 3-bit value, `{op, f}`, and switch on it with `casez`. An `x` in the table becomes a `?` in the label.
hint: `3'b00?: ctl = 3'b000;` covers both rows with `op = 00`. Keep a `default`.
hint: `3'b01?: ctl = 3'b001;` `3'b100: ctl = 3'b011;` `3'b101: ctl = 3'b010;` `3'b110: ctl = 3'b101;` `default: ctl = 3'b000;`
Write `opdec` from the table with `casez ({op, f})`. The starter has the first row. The check tries all 8 input rows, then repeats some right after others, so a latch fails.

~~~starter
module opdec(input  logic [1:0] op,
             input  logic       f,
             output logic [2:0] ctl);
  always_comb
    casez ({op, f})
      3'b00?: ctl = 3'b000;
    endcase
endmodule
~~~
~~~check
logic [1:0] op; logic f; logic [2:0] ctl;
logic [2:0] tbl [0:7] = '{3'b000, 3'b000, 3'b001, 3'b001, 3'b011, 3'b010, 3'b101, 3'b000};
opdec dut(.op(op), .f(f), .ctl(ctl));
initial begin
  for (int i = 0; i < 8; i++) begin
    {op, f} = i[2:0]; #1
    `CHECK($sformatf("op=%b f=%b", op, f), ctl, tbl[i])
  end
  op = 2'b11; f = 0; #1
  op = 2'b11; f = 1; #1 `CHECK("op=11 f=1 right after op=11 f=0", ctl, 3'b000)
  op = 2'b10; f = 0; #1
  op = 2'b00; f = 1; #1 `CHECK("op=00 f=1 right after op=10 f=0", ctl, 3'b000)
  $finish;
end
~~~
~~~solution
module opdec(input  logic [1:0] op,
             input  logic       f,
             output logic [2:0] ctl);
  always_comb
    casez ({op, f})
      3'b00?: ctl = 3'b000;   // add
      3'b01?: ctl = 3'b001;   // subtract
      3'b100: ctl = 3'b011;   // OR
      3'b101: ctl = 3'b010;   // AND
      3'b110: ctl = 3'b101;   // set if less than
      default: ctl = 3'b000;  // unused
    endcase
endmodule
~~~
```

Lab 2 asks for Boolean equations, not a `case`. Here is the same decoder that way. Each output bit is its own column of the table. For example, `ctl[1]` is 1 only in the `op = 10` rows, so `ctl[1] = op1 op0'`.

```code
title: The operation decoder as equations
lang: sv
hint: Read one column of the table at a time. `ctl[2]` is 1 in one row only: `op = 11`, `f = 0`.
hint: `ctl[0]` is 1 in four rows: both `op = 01` rows, and the `f = 0` rows of `op = 10` and `op = 11`. Two products cover them.
hint: `assign ctl[2] = op[1] & op[0] & ~f;` and `assign ctl[0] = (~op[1] & op[0]) | (op[1] & ~f);`
Write `opdec_eq` with three `assign` lines, one per output bit. No `always_comb` this time. The starter has `ctl[1]`. The check tries all 8 rows.

~~~starter
module opdec_eq(input  logic [1:0] op,
                input  logic       f,
                output logic [2:0] ctl);
  assign ctl[1] = op[1] & ~op[0];
  assign ctl[2] = 1'b0;
  assign ctl[0] = 1'b0;
endmodule
~~~
~~~check
logic [1:0] op; logic f; logic [2:0] ctl;
logic [2:0] tbl [0:7] = '{3'b000, 3'b000, 3'b001, 3'b001, 3'b011, 3'b010, 3'b101, 3'b000};
opdec_eq dut(.op(op), .f(f), .ctl(ctl));
initial begin
  for (int i = 0; i < 8; i++) begin
    {op, f} = i[2:0]; #1
    `CHECK($sformatf("op=%b f=%b", op, f), ctl, tbl[i])
  end
  $finish;
end
~~~
~~~solution
module opdec_eq(input  logic [1:0] op,
                input  logic       f,
                output logic [2:0] ctl);
  assign ctl[1] = op[1] & ~op[0];
  assign ctl[2] = op[1] & op[0] & ~f;
  assign ctl[0] = (~op[1] & op[0]) | (op[1] & ~f);
endmodule
~~~
```

```quiz
Which of these blocks build an inferred latch? Select all that do.

~~~systemverilog
// Block A
always_comb begin
  y = 1'b0;
  if (a) y = b;
end

// Block B
always_comb
  case (s)          // s is 2 bits
    2'd0: y = a;
    2'd1: y = b;
    2'd2: y = c;
  endcase

// Block C
always_comb
  if (en) begin
    y = a;
    z = b;
  end else
    y = 1'b0;
~~~

- [ ] Block A :: The default line sets `y` before the `if`, so every path gives `y` a value. This is a mux, with no memory.
- [x] Block B
- [x] Block C

> Block B has no label for `s = 3` and no `default`, so `y` must keep its old value there. Block C sets `y` on both paths, but `z` only when `en` is 1, so `z` needs a latch. The rule covers **every output on every path**, not just one. Block A is safe because its first line sets `y`.
```

```code
title: Two outputs, one forgotten
lang: sv
hint: Run the starter and look at which rows fail. They all involve `light`.
hint: In mode 1, the code sets `speed` but never `light`. Give `light` a value there too, or set both outputs with default lines before the `case`.
hint: `1: begin speed = 2'd1; light = 1'b0; end`
A fan controller has a 2-bit `mode`. Write `fan` so that:

| mode | speed | light |
|---|---|---|
| 0 | 0 | 0 |
| 1 | 1 | 0 |
| 2 | 3 | 1 |
| 3 | 3 | 1 |

The starter forgets `light` in one branch. Fix it. The check visits modes 1 and 0 right after a mode that turns the light on.

~~~starter
module fan(input  logic [1:0] mode,
           output logic [1:0] speed,
           output logic       light);
  always_comb
    case (mode)
      0: begin speed = 2'd0; light = 1'b0; end
      1: speed = 2'd1;
      2: begin speed = 2'd3; light = 1'b1; end
      default: begin speed = 2'd3; light = 1'b1; end
    endcase
endmodule
~~~
~~~check
logic [1:0] mode, speed; logic light;
fan dut(.mode(mode), .speed(speed), .light(light));
initial begin
  mode = 2'd2; #1 `CHECK("mode=2: speed", speed, 2'd3)
  `CHECK("mode=2: light", light, 1'b1)
  mode = 2'd1; #1 `CHECK("mode=1 right after mode=2: speed", speed, 2'd1)
  `CHECK("mode=1 right after mode=2: light", light, 1'b0)
  mode = 2'd3; #1 `CHECK("mode=3: light", light, 1'b1)
  mode = 2'd1; #1 `CHECK("mode=1 right after mode=3: light", light, 1'b0)
  mode = 2'd2; #1
  mode = 2'd0; #1 `CHECK("mode=0 right after mode=2: speed", speed, 2'd0)
  `CHECK("mode=0 right after mode=2: light", light, 1'b0)
  $finish;
end
~~~
~~~solution
module fan(input  logic [1:0] mode,
           output logic [1:0] speed,
           output logic       light);
  always_comb
    case (mode)
      0: begin speed = 2'd0; light = 1'b0; end
      1: begin speed = 2'd1; light = 1'b0; end
      2: begin speed = 2'd3; light = 1'b1; end
      default: begin speed = 2'd3; light = 1'b1; end
    endcase
endmodule
~~~
```

```quiz
What is `y` for `a = 3'b110`?

~~~systemverilog
always_comb
  casez (a)
    3'b??1: y = 2'd1;
    3'b?1?: y = 2'd2;
    3'b1??: y = 2'd3;
    default: y = 2'd0;
  endcase
~~~

- [ ] `3`, since bit 2 is the highest 1 in `110` :: That would be true if `1??` came first. The labels are tried top to bottom, and `?1?` comes before it.
- [x] `2`, as the first label to match is `?1?`.
- [ ] `1`, since `??1` is the first label in the list :: `??1` needs bit 0 to be 1, and in `110` bit 0 is 0. It does not match, so the next label is tried.
- [ ] `0`, since more than one of the labels matches :: The `default` runs only when no label matches. When several match, the first one wins.

> `110` fails `??1` (bit 0 is 0), then matches `?1?` (bit 1 is 1), so `y = 2`. The labels overlap, so their order is the priority: here the **lowest** 1 wins, the opposite of Lecture 7's priority circuit.
```
