# Logic levels and the forbidden zone

```video
n00XBZ5fpEU | Noise Margin and Fan-out of Logic Gate Explained · ALL ABOUT ELECTRONICS · 16 min
```

By the end of this lesson you can say how a gate decides whether a voltage is a 0 or a 1, and write a SystemVerilog receiver that sorts a voltage into 0, 1 or forbidden.

The video also covers noise margins and fan-out. Noise margins are the next lesson, and you can skip fan-out for now.

## Step 1: Real wires carry any voltage

In [A bit on a wire](#/m1-gate-1) a wire at 0 V was a 0 and a wire at 3.3 V was a 1. A real wire is not that tidy. A long wire loses a little voltage, a battery drains, and radio signals and neighbouring wires add small bumps. A wire meant to carry 5 V might arrive at 4.99 V, or 4.5 V, or 2.5 V. Which of those is a 1?

You could draw the line halfway and say "above 2.5 V is a 1". The trouble is a wire sitting near 2.5 V: a tiny bump of noise flips the reading from 1 to 0 and back. So the rule is different. The gate that **receives** a signal (the **receiver**) has two limits:

- **VIL**, the highest input voltage it still reads as 0. The "I" is for input and the "L" for low.
- **VIH**, the lowest input voltage it already reads as 1.

Between them is the **forbidden zone**: voltages the receiver is not promised to read either way. A well-built circuit never lets a signal rest there.

This course uses a family of chips called **HCMOS** at 3.3 V. Its limits are VIL = 1.0 V and VIH = 2.3 V.

```text
 3.3 V  +------------------------+
        |  reads as 1            |
 2.3 V  +---------- VIH ---------+
        |  forbidden zone        |
 1.0 V  +---------- VIL ---------+
        |  reads as 0            |
 0.0 V  +------------------------+
```

Worked example: 2.6 V is at least 2.3 V, so the receiver reads 1. 0.7 V is at most 1.0 V, so it reads 0. And 1.6 V is above VIL and below VIH, so it is forbidden. Notice that 1.6 V is below the halfway point of 1.65 V. "Closer to 0" does not make it a 0.

Lecture 2 (Sep 15), slide 59 asks the same three questions with a family whose limits are VIL = 0.8 V and VIH = 2.0 V: 4.99 V is a 1, 0.6 V is a 0, and 1.6 V is in the forbidden zone. The quizzes below are new ones that use this course's HCMOS numbers.

```quiz
An HCMOS receiver (VIL = 1.0 V, VIH = 2.3 V) sees a wire at 1.6 V. What does it read?

- [ ] 0, because 1.6 V is below the halfway point of 1.65 V and so is closer to 0 V. :: The receiver does not split the range in half. A voltage between VIL and VIH is in the forbidden zone, whichever side of the middle it is on.
- [ ] 1, because 1.6 V is far above 0 V. :: Being above 0 V is not enough. The receiver only promises a 1 from VIH (2.3 V) upward.
- [x] Nothing is promised, because 1.6 V is in the forbidden zone.
- [ ] It rounds 1.6 V up to 2 V and reads 1. :: Receivers do not round. They compare the voltage with VIL and VIH only.

> VIL = 1.0 V and VIH = 2.3 V. At 1.6 V the input is above one and below the other, so it is in the forbidden zone. The gate's behaviour there is unpredictable. A wire left there can read 0 one moment and 1 the next.
```

```quiz
Select **every** voltage that an HCMOS receiver (VIL = 1.0 V, VIH = 2.3 V) is guaranteed to read as a **1**.

- [x] 3.3 V
- [x] 2.5 V
- [x] 2.3 V
- [ ] 2.0 V :: 2.0 V is below VIH, so it is in the forbidden zone. It might read as 1, but nothing promises it.
- [ ] 1.0 V :: 1.0 V is VIL, the top of the range that reads as 0.
- [ ] 0.2 V :: Close to GND, so it reads as 0.

> A 1 is guaranteed from VIH upward, and 2.3 V counts because the rule is "at least VIH". 2.0 V is forbidden. 1.0 V and 0.2 V are both low enough to read as 0.
```

## Step 2: Comparisons in SystemVerilog

Let us write the receiver as a module. Its input is a voltage, so the module needs a number for it. A bus of wires holds a number, as in [Place value](#/m1-num-1). We measure in **millivolts** (mV), thousandths of a volt, so that the number is a whole number: 1.0 V is 1000 mV, and 3.3 V is 3300 mV. A 12-bit bus holds 0 to 4095, which is enough.

SystemVerilog can **compare** two numbers. A comparison gives a single bit: 1 if it is true and 0 if it is false.

```text
a >= b    a is greater than or equal to b      a <= b    less than or equal
a >  b    greater than                          a <  b    less than
a == b    equal (two equals signs)             a != b    not equal
```

A plain number such as `2300` in a comparison means the decimal number 2300. Here is a one-bit output that is 1 when the voltage is exactly at the supply:

```systemverilog
module at_vdd(input logic [11:0] mv, output logic yes);
  assign yes = (mv == 3300);
endmodule
```

The key line is `assign yes = (mv == 3300);`. `==` asks "are these equal?", and the answer, 1 or 0, is wired to `yes`. A single `=` is the `assign`, which connects. So `==` is the question and `=` is the wire.

```code
title: Does the receiver read a 1?
lang: sv
hint: An HCMOS receiver reads a 1 from VIH, 2.3 V, upward. In millivolts that is 2300.
hint: "At least 2300" is `>=`. The starter used `>` and so misses 2300 itself.
hint: `assign is1 = (mv >= 2300);`
Write the module `hc_is1`. The input `mv` is a voltage in millivolts. The output `is1` is 1 when an HCMOS receiver (VIH = 2.3 V) is guaranteed to read a 1.

~~~starter
module hc_is1(input logic [11:0] mv, output logic is1);
  assign is1 = (mv > 2300);
endmodule
~~~
~~~check
logic [11:0] mv;
logic is1;
hc_is1 dut(.mv(mv), .is1(is1));
initial begin
  mv = 3300; #1 `CHECK("mv=3300", is1, 1'b1)
  mv = 2300; #1 `CHECK("mv=2300 (exactly VIH)", is1, 1'b1)
  mv = 2299; #1 `CHECK("mv=2299", is1, 1'b0)
  mv = 1600; #1 `CHECK("mv=1600", is1, 1'b0)
  mv = 0;    #1 `CHECK("mv=0", is1, 1'b0)
  $finish;
end
~~~
~~~solution
module hc_is1(input logic [11:0] mv, output logic is1);
  assign is1 = (mv >= 2300);
endmodule
~~~
```

Now the 0 side and the forbidden zone, in one module. You can build the forbidden output from the two you already have: it is 1 when the voltage is neither a 0 nor a 1. A bit that is not 1 is `~`: for example `~is1`.

```code
title: Receiver for HCMOS: 0, 1 or forbidden
lang: sv
hint: A 0 is read up to VIL, 1.0 V, so `is0` uses `<=` and 1000.
hint: Forbidden means "not is0 and not is1": use `&` with `~` on each.
hint: `assign is0 = (mv <= 1000);`, `assign is1 = (mv >= 2300);`, `assign forbidden = ~is0 & ~is1;`
Write the module `hc_rx`. Input `mv` is the voltage in millivolts. `is0` is 1 when the receiver reads a 0 (VIL = 1.0 V), `is1` is 1 when it reads a 1 (VIH = 2.3 V), and `forbidden` is 1 when the voltage is in between.

~~~starter
module hc_rx(input logic [11:0] mv, output logic is0, is1, forbidden);
  assign is1 = (mv >= 2300);
endmodule
~~~
~~~check
logic [11:0] mv;
logic is0, is1, forbidden;
hc_rx dut(.mv(mv), .is0(is0), .is1(is1), .forbidden(forbidden));
initial begin
  mv = 0;    #1 `CHECK("mv=0 is0", is0, 1'b1) `CHECK("mv=0 is1", is1, 1'b0) `CHECK("mv=0 forbidden", forbidden, 1'b0)
  mv = 1000; #1 `CHECK("mv=1000 is0", is0, 1'b1) `CHECK("mv=1000 forbidden", forbidden, 1'b0)
  mv = 1001; #1 `CHECK("mv=1001 is0", is0, 1'b0) `CHECK("mv=1001 forbidden", forbidden, 1'b1)
  mv = 1650; #1 `CHECK("mv=1650 is0", is0, 1'b0) `CHECK("mv=1650 is1", is1, 1'b0) `CHECK("mv=1650 forbidden", forbidden, 1'b1)
  mv = 2299; #1 `CHECK("mv=2299 forbidden", forbidden, 1'b1)
  mv = 2300; #1 `CHECK("mv=2300 is1", is1, 1'b1) `CHECK("mv=2300 forbidden", forbidden, 1'b0)
  mv = 3300; #1 `CHECK("mv=3300 is1", is1, 1'b1) `CHECK("mv=3300 is0", is0, 1'b0)
  $finish;
end
~~~
~~~solution
module hc_rx(input logic [11:0] mv, output logic is0, is1, forbidden);
  assign is0 = (mv <= 1000);
  assign is1 = (mv >= 2300);
  assign forbidden = ~is0 & ~is1;
endmodule
~~~
```

## Step 3: Logic families and falling supply voltages

Why does a gate that runs at 3.3 V have these particular numbers? Because each chip design has its own. A set of chips built so that they work together, with agreed limits, is a **logic family**. The limits come in four numbers. Two are for what a gate **receives**: VIL and VIH. Two are for what it **sends**: VOL, the highest voltage its output has for a 0, and VOH, the lowest it has for a 1. The next lesson uses the output pair. From Lecture 2 (Sep 15), slide 71:

```text
Family       VDD (V)          VIL    VIH    VOL    VOH
TTL          5 (4.75-5.25)    0.8    2.0    0.4    2.4
CMOS         5 (4.5-6)        1.35   3.15   0.33   3.84
HCMOS        3.3 (2-6)        1.0    2.3    0.1    3.2     <- this course
LVTTL        3.3 (3-3.6)      0.8    2.0    0.4    2.4
LVCMOS       3.3 (3-3.6)      0.9    1.8    0.36   2.7
```

In the 1970s and 1980s chips ran at 5 V. Since then VDD has fallen: 3.3 V, 2.5 V, 1.8 V, 1.5 V, 1.2 V, and about 1.0 V in today's processors. Smaller transistors can be damaged by a high voltage, and a lower voltage saves power. The same voltage can mean different bits in different families. 2.1 V is above LVTTL's VIH of 2.0 V, so it reads 1. In HCMOS it is below 2.3 V, so it is forbidden. This is why the lecture warns: be careful connecting chips with different supply voltages.

```quiz
In which family is a wire at **2.1 V** guaranteed to read as a 1?

- [ ] HCMOS, because 2.1 V is more than half of 3.3 V. :: Halfway is not the rule. HCMOS needs 2.3 V, so 2.1 V is forbidden there.
- [ ] Both, because both run from the same 3.3 V supply. :: Same supply does not mean same limits. HCMOS has VIH = 2.3 V and LVTTL has 2.0 V.
- [x] LVTTL, because its VIH is only 2.0 V.
- [ ] Neither, because a 1 needs the full 3.3 V. :: A receiver reads a 1 from VIH upward. It does not need the full supply.

> LVTTL has VIH = 2.0 V, and 2.1 V is above it. HCMOS has VIH = 2.3 V, so 2.1 V is in its forbidden zone. The same number of volts means a 1 to one chip and an undefined input to another.
```

```code
title: Receiver for LVTTL
lang: sv
hint: Same module as before with different limits. LVTTL has VIL = 0.8 V and VIH = 2.0 V.
hint: In millivolts that is 800 and 2000.
hint: `assign is0 = (mv <= 800);`, `assign is1 = (mv >= 2000);`, and forbidden is neither.
Write `lvttl_rx` for the LVTTL family (VIL = 0.8 V, VIH = 2.0 V, row 4 of the table). The ports are the same as `hc_rx`.

~~~starter
module lvttl_rx(input logic [11:0] mv, output logic is0, is1, forbidden);
  assign is0 = (mv <= 1000);
  assign is1 = (mv >= 2300);
  assign forbidden = ~is0 & ~is1;
endmodule
~~~
~~~check
logic [11:0] mv;
logic is0, is1, forbidden;
lvttl_rx dut(.mv(mv), .is0(is0), .is1(is1), .forbidden(forbidden));
initial begin
  mv = 800;  #1 `CHECK("mv=800 is0", is0, 1'b1) `CHECK("mv=800 forbidden", forbidden, 1'b0)
  mv = 900;  #1 `CHECK("mv=900 is0", is0, 1'b0) `CHECK("mv=900 forbidden", forbidden, 1'b1)
  mv = 1000; #1 `CHECK("mv=1000 forbidden", forbidden, 1'b1)
  mv = 2000; #1 `CHECK("mv=2000 is1", is1, 1'b1) `CHECK("mv=2000 forbidden", forbidden, 1'b0)
  mv = 2100; #1 `CHECK("mv=2100 is1", is1, 1'b1)
  mv = 1999; #1 `CHECK("mv=1999 is1", is1, 1'b0) `CHECK("mv=1999 forbidden", forbidden, 1'b1)
  $finish;
end
~~~
~~~solution
module lvttl_rx(input logic [11:0] mv, output logic is0, is1, forbidden);
  assign is0 = (mv <= 800);
  assign is1 = (mv >= 2000);
  assign forbidden = ~is0 & ~is1;
endmodule
~~~
```

## Step 4: Put it together

A single module that sorts a voltage into one of three answers needs only two output bits: `valid` says whether the voltage is a clean 0 or 1, and `value` says which one. If `valid` is 0, `value` means nothing, so the checks only look at `value` when `valid` is 1.

Use the voltages on Lab 1's wire n2, from [A bit on a wire](#/m1-gate-1). With the switch closed, n2 sits at 3.3 V, and with it open, the pull-down resistor holds it at 0 V. Add a mystery wire at 1.6 V.

```code
title: Classify a measured voltage
lang: sv
hint: `valid` is 1 when the voltage is a clean 0 or a clean 1, so `valid = is0 | is1`.
hint: `value` is the bit it reads, which is the same as `is1`.
hint: Make `is0` and `is1` as in `hc_rx`, then `assign valid = is0 | is1;` and `assign value = is1;`.
Write the module `classify` for HCMOS (VIL = 1.0 V, VIH = 2.3 V). Input `mv` is the voltage in millivolts. `valid` is 1 when it is a clean 0 or 1, and `value` is the bit it reads. The check tries Lab 1's n2 (open switch 0 V, closed switch 3.3 V) and a 1.6 V wire.

~~~starter
module classify(input logic [11:0] mv, output logic valid, value);
  assign valid = 1'b1;
  assign value = 1'b0;
endmodule
~~~
~~~check
logic [11:0] mv;
logic valid, value;
classify dut(.mv(mv), .valid(valid), .value(value));
initial begin
  mv = 0;    #1 `CHECK("n2, switch open (0 V): valid", valid, 1'b1) `CHECK("n2, switch open (0 V): value", value, 1'b0)
  mv = 3300; #1 `CHECK("n2, switch closed (3.3 V): valid", valid, 1'b1) `CHECK("n2, switch closed (3.3 V): value", value, 1'b1)
  mv = 1600; #1 `CHECK("1.6 V: valid", valid, 1'b0)
  mv = 1000; #1 `CHECK("1.0 V: valid", valid, 1'b1) `CHECK("1.0 V: value", value, 1'b0)
  mv = 2300; #1 `CHECK("2.3 V: valid", valid, 1'b1) `CHECK("2.3 V: value", value, 1'b1)
  mv = 2299; #1 `CHECK("2.299 V: valid", valid, 1'b0)
  $finish;
end
~~~
~~~solution
module classify(input logic [11:0] mv, output logic valid, value);
  logic is0, is1;
  assign is0 = (mv <= 1000);
  assign is1 = (mv >= 2300);
  assign valid = is0 | is1;
  assign value = is1;
endmodule
~~~
```

```quiz
In Lab 1, you remove the pull-down resistor from n2, and the switch is open. A voltmeter on n2 shows 1.4 V and slowly wandering. Why is this a problem?

- [ ] The gate will read a 0 for sure, because 1.4 V is below the supply. :: Being below the supply is not what makes a 0. A 0 is guaranteed only at or below VIL, 1.0 V.
- [x] n2 floats in the forbidden zone, so the gate's reading is unreliable.
- [ ] Nothing is wrong. Any voltage between 0 V and 3.3 V is fine for a gate. :: The gate only promises an answer below VIL or above VIH. In between, the answer is unpredictable.
- [ ] The gate will read a 1 for sure, because the wire is at a nonzero voltage. :: A nonzero voltage is not enough. A 1 needs at least VIH, 2.3 V.

> With nothing driving n2, its voltage floats and can drift anywhere, including into the forbidden zone between 1.0 V and 2.3 V. The pull-down resistor ties it firmly to 0 V so that the receiver always sees a clean 0 when the switch is open.
```

## Recap

- A receiver reads a voltage at or below **VIL** as 0 and at or above **VIH** as 1. Between them is the **forbidden zone**, where nothing is promised. HCMOS at 3.3 V has VIL = 1.0 V and VIH = 2.3 V.
- Halfway is not the rule: 1.6 V is below the middle and still forbidden.
- Each **logic family** has its own VIL, VIH, VOL and VOH, and VDD has dropped over the years from 5 V to about 1 V. The same voltage can be a 1 in one family and forbidden in another.
- SystemVerilog comparisons `>=`, `<=`, `>`, `<`, `==` and `!=` give one bit. Use millivolts to keep voltages whole numbers.
- A floating wire can drift into the forbidden zone, which is why Lab 1 has a pull-down resistor.
