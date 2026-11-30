# Course practice: delay, clocks and power

Questions from Lab 1, Lab 3 and the textbook on this unit's ideas: propagation delay, the ring oscillator, clocks and bounce, and power. The lab numbers are made up here, so none of them are anyone's own measurements. Use the hints.

## From Lab 1

```quiz
From Lab 1 (Step 5, method 1; report blanks 4a and 4c; numbers made up). The scope shows a buffer made of two NOT gates. Measured between the **rising** edges of input and output, the delay is 9 ns. What is one NOT gate's delay, in ns? Type the number.

= 4.5
hint: The buffer has two NOT gates in a row.
hint: Divide 9 by 2.

> Two equal gates share the 9 ns, so each takes 4.5 ns.
```

```quiz
From Lab 1 (Step 5, method 1; report blanks 4b and 4d; numbers made up). Between the **falling** edges the same buffer shows 11 ns. What is one NOT gate's delay from this measurement, in ns? Type the number.

= 5.5
hint: The falling edge also passes through two NOT gates.
hint: Divide 11 by 2.

> 11 / 2 = 5.5 ns. The rising edges gave 4.5 ns. Real gates are often a little faster in one direction than the other, so the two answers differ. Their average, (4.5 + 5.5) / 2 = 5 ns, is the gate's typical delay.
```

```quiz
From Lab 1 (Step 5, method 2; report blanks 5a and 5c; numbers made up). A ring of 9 NOT gates has a period of 90 ns on Channel 1. What is one NOT gate's delay, in ns? Type the number.

= 5
hint: T = 2 × N × t, so t = T / (2 × N).
hint: 90 / 18.

> A full period is two trips round all 9 gates: 90 = 2 × 9 × t, so t = 5 ns.
```

```quiz
From Lab 1 (Step 5, method 2; report blank 5b). You put Channel 2 on a different NOT gate's output in the same ring. What period should you see, compared with Channel 1?

- [ ] Shorter, since that wire is nearer the start of the loop. :: A ring has no start. Every wire in it goes through the same wave, just a little later.
- [ ] Longer, since the signal there has been through more gates. :: Each wire sees one full trip round the loop between rising edges, wherever you look.
- [x] The same period, just shifted a little in time.
- [ ] It depends on which gate it is, since every gate has a different period. :: A gate does not have its own period. The whole ring has one.

> Every wire in the ring carries the same wave, one gate delay later than the wire before it. The period is the same everywhere. The two channels only differ by a shift in time, and that is what the lab says the results should match.
```

```code
title: A ring of 15 gates
lang: sv
hint: One trip around is N × t and a full period is two trips: T = 2 × N × t.
hint: 2 × 15 × 1 = 30.
hint: The ring has 15 gates in all: the NAND `n1`, the NOTs `n2` to `n14`, and `out`.
hint: Each NOT reads the wire before it: `assign #1 n2 = ~n1;` and so on up to `out = ~n14`.
Write `ring15` with a NAND (the enable) and 14 NOT gates, all with delay 1, so the period is 30. It needs fifteen `assign` lines.

~~~starter
module ring15(input logic en, output logic out);
  logic n1, n2, n3, n4, n5, n6, n7, n8, n9, n10, n11, n12, n13, n14;
  assign #1 n1 = ~(en & out);
  assign #1 out = ~n1;
endmodule
~~~
~~~check
logic en, out;
ring15 dut(.en(en), .out(out));
integer t0 = 0, period = 0;
always @(posedge out) begin period = $time - t0; t0 = $time; end
initial begin
  en = 0; #60;
  en = 1; #300;
  `CHECK("period", period, 30)
  $finish;
end
~~~
~~~solution
module ring15(input logic en, output logic out);
  logic n1, n2, n3, n4, n5, n6, n7, n8, n9, n10, n11, n12, n13, n14;
  assign #1 n1 = ~(en & out);
  assign #1 n2 = ~n1;
  assign #1 n3 = ~n2;
  assign #1 n4 = ~n3;
  assign #1 n5 = ~n4;
  assign #1 n6 = ~n5;
  assign #1 n7 = ~n6;
  assign #1 n8 = ~n7;
  assign #1 n9 = ~n8;
  assign #1 n10 = ~n9;
  assign #1 n11 = ~n10;
  assign #1 n12 = ~n11;
  assign #1 n13 = ~n12;
  assign #1 n14 = ~n13;
  assign #1 out = ~n14;
endmodule
~~~
```

```quiz
A ring of 15 NOT gates (delay 1 ns each) has T = 30 ns. What is its frequency, in MHz, to one decimal place? Type the number.

= 33.3
= 33.33
= 33.333
= 33
hint: f = 1 / T. With T in ns, f in MHz is 1000 / T.
hint: 1000 / 30.

> 1000 / 30 = 33.3 MHz. More gates in the ring make it slower, because a full cycle is two trips through more delays.
```

## From Lab 3

```quiz
From Lab 3 (Part 3: "How many times does it glitch when you push the button?"; trace made up). A scope shows the button wire when it is pressed, one character per 20 ns:

~~~text
time (ns)  0         200       400
btn        ‾‾‾‾‾_‾‾_‾___________
~~~

After the first fall, how many times does the wire come back **up** (rising edges)? Type the number.

= 2
hint: Look for each `_` followed by `‾` after the first fall.
hint: There is one at the 6th character and one at the 9th.

> The wire falls at the 6th character, bounces up at the 7th (a glitch two characters wide), falls, and bounces up again at the 10th (one character wide) before staying low. Two rising edges, so a flip-flop clocked on rising edges could update twice from this one press.
```

```quiz
From Lab 3 (Part 3: "What is the time scale of the glitch (how wide is it, in ns)?"; same made-up trace). How wide is the **first** glitch, the first time the wire bounces back up? Type the number of ns.

= 40
hint: Count the `‾` characters in the first bounce, after the first `_`.
hint: It is 2 characters wide, and each character is 20 ns.

> The first bounce is high for 2 characters: 2 × 20 = 40 ns. The second is 1 character, 20 ns. Glitches this short are far too fast to see with your eyes, but a flip-flop sees every one.
```

## From the textbook

From DDCA Example 1.23: "A particular cell phone has an 8 W-hr battery and operates at 0.707 V. Suppose that, when it is in use, the cell phone operates at 2 GHz. The total capacitance of the circuitry is 10 nF (10⁻⁸ Farads), and the activity factor is 0.05. When voice or data are active (10% of its time in use), it also broadcasts 3 W of power out of its antenna. When the phone is not in use, the dynamic power drops to almost zero because the signal processing is turned off. But the phone also draws 100 mA of quiescent current whether it is in use or not. Determine the battery life of the phone (a) if it is not being used and (b) if it is being used continuously."

The book's formula is P = αCVDD²f. This course writes ½ a C VDD² f, with a twice the book's α. So the book's 0.05 is a = 0.1 here.

```quiz
From DDCA Example 1.23 (a): the phone is not being used. Only static power is used. What is the battery life in hours, to the nearest hour? Type the number.

= 113
= 113.1
= 113.2
hint: Static power is IDD × VDD = 0.1 A × 0.707 V.
hint: That is about 0.0707 W. Battery life is 8 W-hr divided by that.

> P = 0.1 × 0.707 = 0.0707 W. 8 / 0.0707 = 113 hours, about 5 days.
```

```code
title: From DDCA Example 1.23 (b): power in use
lang: sv
hint: There are three parts: dynamic power, static power and the antenna.
hint: The antenna broadcasts 3 W for 10% of the time, so its average is a given input `bcast`.
hint: `assign p = 0.5 * a * c * v * v * f + i * v + bcast;`
Write `phone_active`: total power from `a`, `c` (farads), `v`, `f`, `i` (leakage, amps) and `bcast` (average broadcast power, W). Here a = 0.1 in this course's formula.

~~~starter
module phone_active(input real a, c, v, f, i, bcast, output real p);
  assign p = 0.5 * a * c * v * v * f + i * v;
endmodule
~~~
~~~check
real a, c, v, f, i, bcast, p;
phone_active dut(.a(a), .c(c), .v(v), .f(f), .i(i), .bcast(bcast), .p(p));
initial begin
  a = 0.1; c = 1e-8; v = 0.707; f = 2e9; i = 0.1; bcast = 0.3; #1
  `CHECK_TRUE("Example 1.23 (b)", p > 0.86 && p < 0.88, "expected about 0.871 W")
  $finish;
end
~~~
~~~solution
module phone_active(input real a, c, v, f, i, bcast, output real p);
  assign p = 0.5 * a * c * v * v * f + i * v + bcast;
endmodule
~~~
```

```quiz
From DDCA Example 1.23 (b): the phone is used continuously, at 0.871 W in all. What is its battery life in hours, to one decimal place? Type the number.

= 9.2
= 9.18
= 9.19
= 9.185
hint: Battery life is capacity divided by power.
hint: 8 / 0.871.

> 8 W-hr / 0.871 W = 9.2 hours. Using the phone is about twelve times harder on the battery than leaving it idle (113 hours).
```

## New questions

A gate's delay can make a circuit do something its logic says is impossible. In `a & ~a` the output should always be 0. But if the NOT is slower than the AND, the AND sees the old inverted `a` for a moment.

```code
title: A glitch from delay
lang: sv
hint: `na` is the NOT of `a`, delayed by 2. Then AND `a` with `na` with no delay.
hint: When `a` rises, `na` is still 1 for 2 units, so `y` is 1 for 2 units.
hint: `assign #2 na = ~a;` and `assign y = a & na;`
Write `glitch`: the internal wire `na` is `~a` with delay 2, and `y` is `a & na` with no delay. When `a` rises, `y` should briefly be 1 (for 2 units), then 0. The starter has `a & ~a`, which is never 1.

~~~starter
module glitch(input logic a, output logic y);
  logic na;
  assign y = a & ~a;
endmodule
~~~
~~~check
logic a, y;
glitch dut(.a(a), .y(y));
initial begin
  a = 0; #10;
  `CHECK("a=0 settled", y, 1'b0)
  a = 1; #1 `CHECK("1 after a rises: glitch", y, 1'b1)
  #2 `CHECK("3 after a rises: gone", y, 1'b0)
  $finish;
end
~~~
~~~solution
module glitch(input logic a, output logic y);
  logic na;
  assign #2 na = ~a;
  assign y = a & na;
endmodule
~~~
```

```quiz
Which statement about the glitch circuit is right?

- [ ] It is a bug in the simulator, since `a & ~a` is always 0. :: In pure logic it is always 0, but real gates take time, and the simulator shows what a real circuit does.
- [ ] The glitch appears when `a` falls, because the NOT is slower on falling edges. :: When `a` falls, the AND sees `a` = 0 at once, so `y` stays 0. Only the rising edge makes the glitch.
- [x] Real: for the NOT's delay, the AND sees `a` = 1 and `na` = 1.
- [ ] It happens only because `y` has no delay of its own. :: The cause is the AND's two inputs disagreeing for 2 units. A small delay on `y` would only shift the glitch later.

> Right after `a` rises, `na` has not caught up, so for 2 units both AND inputs are 1. Circuits with paths of different lengths can glitch like this. Module 2 comes back to it.
```
