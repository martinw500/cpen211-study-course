# Where the power goes

By the end of this lesson you can compute a chip's dynamic and static power, estimate a phone's battery life, and explain why a lower supply voltage saves so much power.

## Step 1: Dynamic power: charging wires

**Power** is energy used per second. It is measured in watts (W). Every time a gate's output goes from 0 to 1, the supply has to charge the tiny capacitance of the wire and the gates it drives. A **capacitance**, C, is how much charge a wire holds for each volt, like the size of a bucket. Each charge from 0 V up to VDD draws C × VDD² of energy from the supply. Half turns into heat in the pMOS on the way up. The other half is stored in the wire and turns into heat in the nMOS when the wire drains to 0. So each **toggle** (one change, up or down) costs ½ × C × VDD² on average.

Energy per toggle, times how many toggles happen each second, gives the **dynamic power**, the power used when signals switch. The course writes it as:

```text
P_dynamic = ½ × a × C × VDD² × f
```

- `f` is the clock frequency, in hertz (cycles per second).
- `a` is the **activity factor**: how many times the wire toggles per cycle. A clock toggles twice per cycle, so a = 2.0. Random data is about 0.5. Typical chip data is 0.1 to 0.2.
- C in farads (F), VDD in volts. Small units: n (nano) = 10⁻⁹, G (giga) = 10⁹.

(The textbook writes P = α × C × VDD² × f. Its α counts only the 0-to-1 charges, so a clock has α = 1: half the course's a, and the same watts.)

In SystemVerilog, `*` multiplies and `/` divides. A `real` port carries a decimal number, and `5e-9` means 5 × 10⁻⁹:

```systemverilog
module half_of(input real x, output real y);
  assign y = 0.5 * x;
endmodule
```

```code
title: Dynamic power
lang: sv
hint: The formula is ½ × a × C × VDD² × f. The starter forgot the ½.
hint: VDD² is `v * v`.
hint: `assign p = 0.5 * a * c * v * v * f;`
Write `pdyn`: inputs `a`, `c` (farads), `v` (volts), `f` (hertz), output `p` in watts.

~~~starter
module pdyn(input real a, c, v, f, output real p);
  assign p = a * c * v * v * f;
endmodule
~~~
~~~check
real a, c, v, f, p;
pdyn dut(.a(a), .c(c), .v(v), .f(f), .p(p));
initial begin
  a = 0.1; c = 5e-9; v = 0.8; f = 2e9; #1
  `CHECK_TRUE("phone: a=0.1 C=5nF V=0.8 f=2GHz", p > 0.319 && p < 0.321, "expected about 0.32 W")
  a = 1.0; c = 1e-9; v = 1.0; f = 1e9; #1
  `CHECK_TRUE("a=1 C=1nF V=1 f=1GHz", p > 0.499 && p < 0.501, "expected about 0.5 W")
  $finish;
end
~~~
~~~solution
module pdyn(input real a, c, v, f, output real p);
  assign p = 0.5 * a * c * v * v * f;
endmodule
~~~
```

```quiz
A clock wire (a = 2.0) and a wire of random data (a = 0.5) have the same capacitance and the same frequency. How many times more dynamic power does the clock wire use? Type the number.

= 4
hint: Everything in the formula is the same except `a`.
hint: Divide 2.0 by 0.5.

> Power is proportional to a, and 2.0 / 0.5 = 4. The clock toggles on every edge, which is why clock wires are a big share of a chip's power.
```

## Step 2: Static power: leakage

A real transistor never switches off completely. A small **leakage current**, IDD, flows from VDD to ground even when nothing is switching. The power it uses is the **static power**:

```text
P_static = IDD × VDD
```

Worked example from Lecture 2: IDD = 100 mA = 0.1 A and VDD = 0.8 V give 0.1 × 0.8 = 0.08 W. Notice that f and a are not in this formula. Static power flows whether the circuit works or sits idle.

```code
title: Static power
lang: sv
hint: Multiply the current by the voltage.
hint: Inputs `i` (amps) and `v` (volts), output `p` in watts.
hint: `assign p = i * v;`
Write `pstat`: static power from the leakage current `i` and the supply voltage `v`.

~~~starter
module pstat(input real i, v, output real p);
  assign p = 0.0;
endmodule
~~~
~~~check
real i, v, p;
pstat dut(.i(i), .v(v), .p(p));
initial begin
  i = 0.1; v = 0.8; #1
  `CHECK_TRUE("i=0.1 v=0.8", p > 0.0799 && p < 0.0801, "expected about 0.08 W")
  i = 0.05; v = 1.0; #1
  `CHECK_TRUE("i=0.05 v=1.0", p > 0.0499 && p < 0.0501, "expected about 0.05 W")
  $finish;
end
~~~
~~~solution
module pstat(input real i, v, output real p);
  assign p = i * v;
endmodule
~~~
```

```quiz
A phone sits idle in a pocket with its screen off and no program running. Why does its battery still run down?

- [ ] The clock keeps toggling at full speed. :: Idle chips mostly stop their clocks, so dynamic power nearly vanishes.
- [ ] Keeping a 1 on a wire costs power, like holding up a weight. :: A charged wire keeps its charge for free. The cost is current leaking through transistors that should be off.
- [x] Leakage current flows even when nothing switches.
- [ ] The battery loses charge faster because VDD rises when idle. :: VDD stays the same. It is the leakage current that never stops.

> Static power is IDD × VDD. It does not depend on activity, so it is the power the phone uses doing nothing.
```

## Step 3: Battery life

A battery stores energy, measured in watt-hours (W-hr): a 1 W-hr battery can supply 1 W for one hour. So:

```text
battery life (hours) = capacity (W-hr) / power (W)
```

From Lecture 2: a phone with an 8 W-hr battery, sitting idle, uses only static power, 0.08 W (from Step 2). Its life is 8 / 0.08 = 100 hours, about 4 days.

```code
title: Battery life
lang: sv
hint: Divide the capacity by the power.
hint: `wh` is the capacity in W-hr, `p` is the power in W, and `hours` is the result.
hint: `assign hours = wh / p;`
Write `battery`: the hours a battery lasts.

~~~starter
module battery(input real wh, p, output real hours);
  assign hours = wh * p;
endmodule
~~~
~~~check
real wh, p, hours;
battery dut(.wh(wh), .p(p), .hours(hours));
initial begin
  wh = 8.0; p = 0.08; #1
  `CHECK_TRUE("8 W-hr at 0.08 W", hours > 99.9 && hours < 100.1, "expected about 100 hours")
  wh = 8.0; p = 0.4; #1
  `CHECK_TRUE("8 W-hr at 0.4 W", hours > 19.9 && hours < 20.1, "expected about 20 hours")
  $finish;
end
~~~
~~~solution
module battery(input real wh, p, output real hours);
  assign hours = wh / p;
endmodule
~~~
```

```quiz
The same phone runs a game and uses 0.4 W in all (Lecture 2's Angry Birds example). How many hours does the 8 W-hr battery last? Type the number.

= 20
hint: Battery life is capacity divided by power.
hint: 8 / 0.4.

> 8 W-hr / 0.4 W = 20 hours. The game costs five times as much power as idling (0.08 W), so the battery lasts one fifth as long.
```

## Step 4: Why VDD keeps dropping

VDD appears **squared** in the dynamic power formula. Halve it and the energy per charge drops to a quarter. That is one reason chips went from 5 V to 3.3 V, and to about 1 V today (the other is that tiny transistors can't take a large voltage). It is also why you can't just raise VDD for free: Lecture 2 points out that overclocking usually needs a higher VDD, and a higher VDD makes the chip use much more power and age faster.

```code
title: Power ratio from a voltage change
lang: sv
hint: The power depends on VDD squared, so the ratio is the voltage ratio squared.
hint: The voltage ratio is `vn / vo`. Multiply it by itself.
hint: `assign r = (vn / vo) * (vn / vo);`
Write `vratio`: with the same `a`, `C` and `f`, the new dynamic power divided by the old, when VDD changes from `vo` to `vn`.

~~~starter
module vratio(input real vo, vn, output real r);
  assign r = vn / vo;
endmodule
~~~
~~~check
real vo, vn, r;
vratio dut(.vo(vo), .vn(vn), .r(r));
initial begin
  vo = 1.0; vn = 0.5; #1
  `CHECK_TRUE("1.0 V to 0.5 V", r > 0.249 && r < 0.251, "expected 0.25")
  vo = 0.8; vn = 1.0; #1
  `CHECK_TRUE("0.8 V to 1.0 V", r > 1.56 && r < 1.57, "expected about 1.56")
  $finish;
end
~~~
~~~solution
module vratio(input real vo, vn, output real r);
  assign r = (vn / vo) * (vn / vo);
endmodule
~~~
```

```quiz
A chip's supply voltage is cut from 1.0 V to 0.5 V, and nothing else changes. Its dynamic power becomes what percentage of the old one? Type the number.

= 25
= 25%
hint: Dynamic power depends on VDD squared.
hint: Half of the voltage, squared, is a quarter.

> (0.5 / 1.0)² = 0.25, so 25%. A 50% cut in voltage gives a 75% cut in dynamic power.
```

## Step 5: Put it together

Total power is dynamic plus static. Lecture 2 adds them for the phone: ½ × 0.1 × 5 nF × (0.8 V)² × 2 GHz = 0.32 W, plus 0.1 A × 0.8 V = 0.08 W, giving 0.4 W.

```code
title: A phone's total power
lang: sv
hint: Dynamic part: `0.5 * a * c * v * v * f`. Static part: `i * v`.
hint: Add them: `p = dynamic + static`.
hint: `assign p = 0.5 * a * c * v * v * f + i * v;`
Write `ptotal` with inputs `a`, `c`, `v`, `f` and `i` (leakage current in amps) and output `p`. The starter gives the dynamic part only.

~~~starter
module ptotal(input real a, c, v, f, i, output real p);
  assign p = 0.5 * a * c * v * v * f;
endmodule
~~~
~~~check
real a, c, v, f, i, p;
ptotal dut(.a(a), .c(c), .v(v), .f(f), .i(i), .p(p));
initial begin
  a = 0.1; c = 5e-9; v = 0.8; f = 2e9; i = 0.1; #1
  `CHECK_TRUE("Lecture 2 phone", p > 0.399 && p < 0.401, "expected about 0.4 W")
  a = 0.2; c = 2e-9; v = 1.0; f = 1.5e9; i = 0.05; #1
  `CHECK_TRUE("another phone", p > 0.349 && p < 0.351, "expected about 0.35 W")
  $finish;
end
~~~
~~~solution
module ptotal(input real a, c, v, f, i, output real p);
  assign p = 0.5 * a * c * v * v * f + i * v;
endmodule
~~~
```

```quiz
In Lecture 2's phone (dynamic 0.32 W, static 0.08 W), the clock frequency is halved and nothing else changes. What is the new total power in W? Type the number.

= 0.24
= .24
hint: Dynamic power is proportional to f. Static power does not depend on f.
hint: Dynamic becomes 0.16 W. Static stays 0.08 W.

> Half the frequency halves the dynamic part: 0.32 / 2 = 0.16 W. The static part is unchanged at 0.08 W, so the total is 0.24 W.
```

## Recap

- Dynamic power: P = ½ a C VDD² f, the cost of charging capacitance as signals switch. The activity factor a is 2.0 for a clock and about 0.1 to 0.2 for typical data.
- Static power: P = IDD × VDD, the leakage that flows even when idle.
- Battery life is capacity in W-hr divided by power in W.
- VDD is squared, so halving it cuts dynamic power to a quarter. That is why VDD keeps dropping.
