# Transfer characteristics: why gates clean up signals

```video
wcz1vHHI_dw | CMOS Inverter, Voltage Transfer Characteristics of CMOS Inverter, Working & Circuit of CMOS Inverter · Engineering Funda · 17 min
```

By the end of this lesson you can read a gate's input-to-output voltage curve, find VIL and VIH from it, and explain why a noisy signal comes out of a gate cleaner than it went in.

The video also draws the transistor circuit behind the curve. Unit 5 teaches that circuit. For now, watch the shape of the curves.

## Step 1: The ideal buffer

A **buffer** is a gate whose output equals its input: a 1 in gives a 1 out. Its **DC transfer characteristic** (DC means "voltage held steady") is a plot of output voltage against input voltage. The ideal buffer is a perfect step:

```text
Vout
3.3 V |            ___________
      |           |
      |           |
  0 V |___________|
      +-----------+----------- Vin
      0 V       1.65 V       3.3 V
```

Any input below the halfway point of 1.65 V gives 0 V out. At 1.65 V or more it gives 3.3 V. Here VIL and VIH are both VDD/2 = 1.65 V, and the driver's outputs are 0 V and 3.3 V. So the noise margins are huge: 3.3 − 1.65 = 1.65 V each.

To describe this in SystemVerilog you need a choice: "if the input is high enough then 3300 else 0". The **conditional operator** does that:

```text
condition ? value_if_true : value_if_false
```

Worked example: `assign y = (a >= 5) ? 10 : 20;` gives 10 when `a` is 5 or more, and 20 otherwise. The key part is the `?` and the `:`: read the `?` as "then" and the `:` as "otherwise".

```code
title: The ideal buffer
lang: sv
hint: The condition is "the input is at least halfway": 1650 mV or more.
hint: If true the output is 3300, otherwise 0.
hint: `assign vout = (vin >= 1650) ? 3300 : 0;`
Write the module `ideal_buf`. Input `vin` and output `vout` are voltages in millivolts. When `vin` is 1650 or more, `vout` is 3300. Otherwise it is 0.

~~~starter
module ideal_buf(input logic [11:0] vin, output logic [11:0] vout);
  assign vout = vin;
endmodule
~~~
~~~check
logic [11:0] vin, vout;
ideal_buf dut(.vin(vin), .vout(vout));
initial begin
  vin = 0;    #1 `CHECK("vin=0", vout, 12'd0)
  vin = 1000; #1 `CHECK("vin=1000", vout, 12'd0)
  vin = 1649; #1 `CHECK("vin=1649", vout, 12'd0)
  vin = 1650; #1 `CHECK("vin=1650", vout, 12'd3300)
  vin = 2000; #1 `CHECK("vin=2000", vout, 12'd3300)
  vin = 3300; #1 `CHECK("vin=3300", vout, 12'd3300)
  $finish;
end
~~~
~~~solution
module ideal_buf(input logic [11:0] vin, output logic [11:0] vout);
  assign vout = (vin >= 1650) ? 3300 : 0;
endmodule
~~~
```

Real gates cannot do this. From Lecture 2: any input right next to the halfway point would flip between the two outputs with every tiny bit of noise. And no real circuit can switch at one exact voltage.

```quiz
For the ideal buffer at VDD = 3.3 V, VIL = VIH = 1.65 V, VOL = 0 V and VOH = 3.3 V. What is its high noise margin NMH, in volts?

= 1.65
= 1.650
hint: NMH = VOH − VIH.
hint: 3.3 minus 1.65.

> NMH = VOH − VIH = 3.3 − 1.65 = 1.65 V. NML = VIL − VOL = 1.65 − 0 = 1.65 V too. No real gate does this well, but it shows the best case: both margins are half the supply.
```

## Step 2: Real curves and the unity-gain points

A real buffer or inverter changes gradually. Here is an inverter (a NOT gate) as a table of points. It is made up for this lesson, not measured course data, with numbers chosen to land on HCMOS's levels. Between the points, the curve is a straight line.

```text
Vin (V)   0.0   0.5   1.0   1.5   2.0   2.3   2.8   3.3
Vout (V)  3.3   3.25  3.2   1.9   0.5   0.1   0.05  0.0
```

Near both ends, the output barely moves when the input does (3.3 V to 3.2 V while the input goes from 0 V to 1.0 V). In the middle it moves a lot (3.2 V to 1.9 V for an input change of only 0.5 V).

The ratio of output change to input change is the **gain** (the slope of the curve). On this inverter the slope is negative, because an inverter's output falls as the input rises, so the size of the slope is what matters. Where the size is below 1, noise on the input comes out smaller. Where it is above 1, a small change on the input becomes a larger change on the output.

The textbook chooses VIL and VIH where the slope is exactly -1 (the **unity gain points**). Outside them, the gain is less than 1, so noise is suppressed. The steep part in between is the forbidden zone. For this curve, that puts them at about VIL = 1.0 V and VIH = 2.3 V.

```quiz
In the table above, between which two neighbouring Vin points is the output changing **fastest** for each volt of input?

- [ ] 0.0 V to 0.5 V, because that is where the input starts to change. :: The output moves from 3.3 V to 3.25 V, only 0.05 V, over that whole half volt.
- [ ] 2.3 V to 2.8 V, because the output ends at 0 V there. :: The output only moves from 0.1 V to 0.05 V over that range. The curve is nearly flat here.
- [x] 1.5 V to 2.0 V, where the output drops from 1.9 V to 0.5 V.
- [ ] 1.0 V to 1.5 V, because VIL = 1.0 V is where it starts. :: The output falls 1.3 V over 0.5 V of input there, a slope of about -2.6. The 1.5 V to 2.0 V step falls 1.4 V, which is steeper.

> The slope is output change divided by input change. 1.5 V to 2.0 V: (0.5 − 1.9) / 0.5 = −2.8, the steepest. 1.0 V to 1.5 V gives −2.6, and the end segments have slopes near −0.1. The steep middle is where gain is more than 1.
```

```code
title: Is the gain more than 1?
lang: sv
hint: Compare how far the output moved with how far the input moved.
hint: The output falls from `o1` to `o2`, so its change is `o1 - o2`. The input rises from `v1` to `v2`, so its change is `v2 - v1`.
hint: `assign gain_gt1 = ((o1 - o2) > (v2 - v1));`
Two points on an inverter's curve: input `v1` gives output `o1`, and a higher input `v2` gives a lower output `o2` (all in millivolts). Write the module `gain_check`. Output `gain_gt1` is 1 when the size of the slope is **more than** 1, so the output falls by more than the input rises.

~~~starter
module gain_check(input logic [11:0] v1, o1, v2, o2, output logic gain_gt1);
  assign gain_gt1 = ((o1 - o2) >= (v2 - v1));
endmodule
~~~
~~~check
logic [11:0] v1, o1, v2, o2;
logic gain_gt1;
gain_check dut(.v1(v1), .o1(o1), .v2(v2), .o2(o2), .gain_gt1(gain_gt1));
initial begin
  v1 = 0;    o1 = 3300; v2 = 500;  o2 = 3250; #1 `CHECK("0.0-0.5 V (flat end)", gain_gt1, 1'b0)
  v1 = 1000; o1 = 3200; v2 = 1500; o2 = 1900; #1 `CHECK("1.0-1.5 V (steep)", gain_gt1, 1'b1)
  v1 = 2000; o1 = 500;  v2 = 2300; o2 = 100;  #1 `CHECK("2.0-2.3 V (steep)", gain_gt1, 1'b1)
  v1 = 2300; o1 = 100;  v2 = 2800; o2 = 50;   #1 `CHECK("2.3-2.8 V (flat end)", gain_gt1, 1'b0)
  v1 = 1000; o1 = 3000; v2 = 1500; o2 = 2500; #1 `CHECK("slope exactly -1", gain_gt1, 1'b0)
  $finish;
end
~~~
~~~solution
module gain_check(input logic [11:0] v1, o1, v2, o2, output logic gain_gt1);
  assign gain_gt1 = ((o1 - o2) > (v2 - v1));
endmodule
~~~
```

## Step 3: Signals get better through a gate

The steep middle is what makes a gate clean up a signal. Take the made-up inverter from Step 2 and feed it the weakest 1 it accepts, 2.3 V. The table says the output is 0.1 V, a good 0, much closer to GND than the input was to VDD. Feed it the weakest 0, 1.0 V, and the output is 3.2 V. Each pass through a gate moves the voltage nearer to 0 V or VDD. In the lecture: "even though the input is a crappy signal, the output gets better."

This works because the flat ends squash noise (gain below 1), and the steep middle pushes anything in the forbidden zone toward one end or the other.

Here is a model: an ideal buffer (from Step 1), then a noisy wire that damages the signal, then a second buffer.

```text
vin --> [buffer] --> mid --> [noisy wire] --> noisy --> [buffer] --> vout
                      3300 -> 2500           (1: loses 800 mV)
                         0 ->  800           (0: gains 800 mV)
```

```code
title: A buffer repairs a noisy wire
lang: sv
hint: The first buffer and the wire are already written. `vout` should be the second buffer.
hint: Apply the same step as `ideal_buf` to the wire's output, `noisy`.
hint: `assign vout = (noisy >= 1650) ? 3300 : 0;`
In `repair`, the first buffer makes `mid`, and the noisy wire makes `noisy` from it (a 1 loses 800 mV and a 0 gains 800 mV). Finish the module: `vout` is a second ideal buffer on `noisy`, so the output is a clean 0 mV or 3300 mV again. Check what happens when 2.0 V goes in.

~~~starter
module repair(input logic [11:0] vin, output logic [11:0] vout);
  logic [11:0] mid, noisy;
  assign mid = (vin >= 1650) ? 3300 : 0;
  assign noisy = (mid == 3300) ? 2500 : 800;
  assign vout = noisy;
endmodule
~~~
~~~check
logic [11:0] vin, vout;
repair dut(.vin(vin), .vout(vout));
initial begin
  vin = 3300; #1 `CHECK("vin=3300", vout, 12'd3300)
  vin = 2000; #1 `CHECK("vin=2000 (a weak 1)", vout, 12'd3300)
  vin = 1000; #1 `CHECK("vin=1000 (a weak 0)", vout, 12'd0)
  vin = 0;    #1 `CHECK("vin=0", vout, 12'd0)
  $finish;
end
~~~
~~~solution
module repair(input logic [11:0] vin, output logic [11:0] vout);
  logic [11:0] mid, noisy;
  assign mid = (vin >= 1650) ? 3300 : 0;
  assign noisy = (mid == 3300) ? 2500 : 800;
  assign vout = (noisy >= 1650) ? 3300 : 0;
endmodule
~~~
```

```quiz
Why does a real gate need a gain of **more than 1** in the middle of its curve, and **less than 1** near the two ends?

- [ ] Gain more than 1 everywhere would give the signal extra energy, which is always better for a long chain of gates. :: A gain above 1 near the ends would stretch noise too: a small bump on a good 1 would become a bigger one at the output.
- [x] Gain below 1 at the ends shrinks noise. Gain above 1 in the middle pushes doubtful voltages away.
- [ ] The gain only matters for inverters. A buffer needs a gain of exactly 1 everywhere. :: A buffer needs the same two regions. A gain of exactly 1 would copy noise forward without ever cleaning it.
- [ ] Gain below 1 is needed in the middle so that gates stay stable. :: It is the opposite. In the middle the gate must amplify, or doubtful voltages would stay doubtful.

> With gain below 1 at the ends, any noise on a valid input comes out smaller. In the middle, gain above 1 means a doubtful input comes out well away from the middle, nearer to 0 V or VDD. Together they restore a signal to a valid level at every gate. This is how long chains of gates keep working.
```

## Step 4: A curve that cannot be an inverter

**From DDCA Exercise 1.79** (figure redrawn). "Repeat Exercise 1.78 for the transfer characteristics shown in Figure 1.46." Exercise 1.78 asks: "Is it possible to assign logic levels so that a device with the transfer characteristics shown in Figure 1.45 would serve as an inverter? If so, what are the input and output low and high levels (VIL, VOL, VIH, and VOH) and noise margins (NML and NH)? If not, explain why not." (The book prints NH; it means NMH.) Here is Figure 1.46, in volts. The output is 3.5 V from 0 V to 1 V of input, then falls in a straight line, and is flat at 1 V from 3.5 V of input.

```text
Vout (V)
  5 |
    |
  4 |
3.5 |_____
  3 |     \\
    |       \\
  2 |         \\
    |           \\
  1 |             \_______
    |
  0 +----+---+---+---+---+ Vin (V)
    0    1   2   3   4   5
```

Write the curve as a circuit. When a `?:` is the "otherwise" part of another `?:`, you get three outcomes. Worked example: `assign y = (a < 5) ? 1 : (a < 10) ? 2 : 3;` gives 1 below 5, 2 from 5 to 9, and 3 from 10 up. Look at the key part: the second `?:` is the "otherwise" of the first. The curve is 3500 mV up to 1000 mV of input, then `4500 - vin`, and 1000 mV from 3500 mV of input.

```code
title: Model Figure 1.46
lang: sv
hint: Three regions. Up to 1000 mV of input the output is 3500.
hint: From 3500 mV of input up the output is 1000. In between it is `4500 - vin`.
hint: `assign vout = (vin <= 1000) ? 3500 : (vin >= 3500) ? 1000 : 4500 - vin;`
Write `fig146`. Input `vin` and output `vout` are millivolts in 13-bit buses (the figure goes up to 5 V, which needs 13 bits). `vout` is 3500 when `vin <= 1000`, 1000 when `vin >= 3500`, and `4500 - vin` in between.

~~~starter
module fig146(input logic [12:0] vin, output logic [12:0] vout);
  assign vout = (vin <= 1000) ? 3500 : 1000;
endmodule
~~~
~~~check
logic [12:0] vin, vout;
fig146 dut(.vin(vin), .vout(vout));
initial begin
  vin = 0;    #1 `CHECK("vin=0", vout, 13'd3500)
  vin = 1000; #1 `CHECK("vin=1000", vout, 13'd3500)
  vin = 2000; #1 `CHECK("vin=2000", vout, 13'd2500)
  vin = 3000; #1 `CHECK("vin=3000", vout, 13'd1500)
  vin = 3500; #1 `CHECK("vin=3500", vout, 13'd1000)
  vin = 5000; #1 `CHECK("vin=5000", vout, 13'd1000)
  $finish;
end
~~~
~~~solution
module fig146(input logic [12:0] vin, output logic [12:0] vout);
  assign vout = (vin <= 1000) ? 3500 : (vin >= 3500) ? 1000 : 4500 - vin;
endmodule
~~~
```

Now look at the model. In the middle, 2000 mV in gives 2500 mV out, and 3000 mV in gives 1500 mV out: every 1000 mV more input gives 1000 mV less output. A slope of exactly -1, which is a gain of exactly 1.

```quiz
From DDCA Exercise 1.79: can the device with the Figure 1.46 curve serve as an inverter?

- [ ] Yes. Choose VIL = 1 V and VIH = 3.5 V, which are the corners of the curve. :: Then the outputs would be VOH = 3.5 V and VOL = 1 V, equal to VIH and VIL, so both noise margins would be 0 V. Any noise at all would put a signal in the forbidden zone.
- [ ] Yes. Choose VIL = VIH = 2.25 V in the middle, like the ideal inverter. :: Then a 0 input at 2.25 V gives 2.25 V out, so VOH = 2.25 V = VIH and NMH is 0. A slope of −1 never makes the output better than the input.
- [ ] No, because the output never reaches 0 V, and an inverter's output has to go all the way to GND. :: VOL does not have to be 0 V. A family can have VOL = 1 V as long as it obeys the static discipline.
- [x] No. The slope is never steeper than -1, so there is no gain to make up for noise.

> The curve is flat at the ends and has a slope of exactly -1 in the middle. There is no steep region with gain above 1, so every choice of VIL and VIH leaves outputs that are not better than inputs. No levels obey the static discipline with a noise margin above zero. The official answer: "No, there is no legal set of logic levels. The slope of the transfer characteristic never is better than −1, so the system never has any gain to compensate for noise."
```

## Step 5: Put it together

Now a three-region inverter, with the three regions of a real curve. This is a toy inverter with easy numbers: VIL = 1.0 V, VIH = 2.0 V, VOH = 3.2 V and VOL = 0.2 V, and in the middle a straight line of slope −3. Check this: at 1000 mV the line gives 3200 mV and at 2000 mV it gives 200 mV, a drop of 3000 mV over 1000 mV of input. The line is `6200 - 3 * vin`. (`*` multiplies.)

```code
title: A three-region inverter
lang: sv
hint: Same shape as `fig146`: a `?:` inside the otherwise-part of another.
hint: Up to 1000 mV out is 3200. From 2000 mV up out is 200. In between use `6200 - 3 * vin`.
hint: `assign vout = (vin <= 1000) ? 3200 : (vin >= 2000) ? 200 : 6200 - 3 * vin;`
Write `toy_inv`. `vin` and `vout` are 12-bit millivolts. Output 3200 when `vin <= 1000`, 200 when `vin >= 2000`, and `6200 - 3 * vin` in between.

~~~starter
module toy_inv(input logic [11:0] vin, output logic [11:0] vout);
  assign vout = (vin <= 1000) ? 3200 : 200;
endmodule
~~~
~~~check
logic [11:0] vin, vout;
toy_inv dut(.vin(vin), .vout(vout));
initial begin
  vin = 0;    #1 `CHECK("vin=0", vout, 12'd3200)
  vin = 1000; #1 `CHECK("vin=1000 (VIL)", vout, 12'd3200)
  vin = 1100; #1 `CHECK("vin=1100", vout, 12'd2900)
  vin = 1500; #1 `CHECK("vin=1500", vout, 12'd1700)
  vin = 1700; #1 `CHECK("vin=1700", vout, 12'd1100)
  vin = 2000; #1 `CHECK("vin=2000 (VIH)", vout, 12'd200)
  vin = 3300; #1 `CHECK("vin=3300", vout, 12'd200)
  $finish;
end
~~~
~~~solution
module toy_inv(input logic [11:0] vin, output logic [11:0] vout);
  assign vout = (vin <= 1000) ? 3200 : (vin >= 2000) ? 200 : 6200 - 3 * vin;
endmodule
~~~
```

Now chain the gates. A wire sitting at 1500 mV is deep in the forbidden zone. Feed it through three of these inverters in a row.

```quiz
A wire at 1500 mV (forbidden) goes through three `toy_inv` inverters in a row. What is the voltage after the third one, in millivolts?

= 2900
hint: Work one inverter at a time. The output of one is the input of the next. For the middle region use 6200 − 3 × vin.
hint: 1500 gives 6200 − 4500 = 1700. Then 1700 gives 6200 − 5100 = 1100.
hint: Third: 1100 gives 6200 − 3300.

> 1500 → 1700 → 1100 → 2900. After one more inverter 2900 would give 200 mV, a clean 0. Each inverter amplifies the doubt (the gain of 3 pushes the signal away from the middle), and after a few gates the signal lands on a clean level. Only a wire exactly at 1550 mV, where `6200 − 3 × vin` equals `vin`, would stay put, and real noise moves it.
```

## Recap

- A **DC transfer characteristic** plots output voltage against input voltage. The ideal buffer is a step at VDD/2, giving noise margins of VDD/2.
- Real curves are smooth. VIL and VIH sit at the **unity-gain points**, where the slope is −1. Between them the gain is more than 1, and outside them it is less than 1.
- Gain below 1 at the ends shrinks noise. Gain above 1 in the middle pushes doubtful voltages to a clean 0 or 1. So a gate's output is cleaner than its input.
- If a curve never has a slope steeper than −1 (DDCA Exercise 1.79), no logic levels obey the static discipline, and it cannot serve as a gate.
- `condition ? a : b` picks a value. A `?:` inside another `?:` makes three or more regions.
