# Noise margins and the static discipline

```video
sF32VC__esY | A Brief Intro to Digital Logic - The Static Discipline & Noise Margin (DA02) · Joel Gegner · 12 min
```

By the end of this lesson you can calculate a logic family's noise margins, explain why a driver's output range is narrower than a receiver's input range, and decide whether one family can drive another.

## Step 1: Drivers, receivers and noise

[Logic levels and the forbidden zone](#/m1-volt-1) covered the receiver: the gate that reads a voltage. Every wire also has a **driver**, the gate whose output is connected to it. The driver makes promises too:

- **VOL**: a driver's 0 output is never higher than this. The "O" is for output.
- **VOH**: a driver's 1 output is never lower than this.

For HCMOS at 3.3 V: VOL = 0.1 V and VOH = 3.2 V. So a driver sending a 1 puts out at least 3.2 V, and a receiver reads at least 2.3 V as a 1.

```text
Driver output            wire             Receiver input
 1: 3.2 V to 3.3 V   ------------->    1 if at least 2.3 V
 0: 0 V to 0.1 V     ------------->    0 if at most 1.0 V
```

Why are the two numbers not the same? Because a signal gets worse on its way. **Noise** is anything that degrades it: the resistance of a long wire, a bumpy power supply, a nearby wire's signal. From Lecture 2 (Sep 15), slide 61: a driver puts out 5 V but a long wire drops it to 4.5 V at the receiver.

Worked example: the driver sends its worst 1, 3.2 V. The wire loses 0.7 V on the way, and the receiver sees 3.2 − 0.7 = 2.5 V. That is above 2.3 V, so it still reads 1. If the wire lost 1.0 V it would see 2.2 V, which is forbidden.

```quiz
An HCMOS driver sends a 1 at its worst case, 3.2 V. A noisy wire takes some voltage off before the signal reaches an HCMOS receiver (VIH = 2.3 V). What is the **most** voltage, in volts, the wire can take off and still give a guaranteed 1?

= 0.9
= 0.90
hint: The receiver needs at least 2.3 V. The driver gave 3.2 V.
hint: Subtract: 3.2 V minus 2.3 V.

> The signal can fall from 3.2 V down to 2.3 V and still be a 1. That is 3.2 − 2.3 = 0.9 V of room. This room has a name, the high noise margin, and you calculate it in the next step.
```

In SystemVerilog, `-` subtracts, just as `+` adds. Inside, it is the subtractor from [Reversing the sign](#/m1-sign-3): reverse the sign of the second number and add. On these unsigned buses there are no negative numbers, so a result below 0 wraps around to a huge number. The checks in this lesson only take a smaller number from a bigger one.

```systemverilog
assign seen = drv_mv - drop_mv;   // 3200 - 700 = 2500
```

```code
title: Does the 1 survive the wire?
lang: sv
hint: The receiver sees the driver's voltage minus the drop.
hint: It reads a 1 when that is at least 2300 mV.
hint: `assign reads1 = ((drv_mv - drop_mv) >= 2300);`
Write the module `survives`. Inputs are the driver's voltage `drv_mv` and the voltage lost on the wire `drop_mv`, both in millivolts (the check only uses drops smaller than the driver voltage). The output `reads1` is 1 when an HCMOS receiver (VIH = 2.3 V) still reads as a guaranteed 1.

~~~starter
module survives(input logic [11:0] drv_mv, drop_mv, output logic reads1);
  assign reads1 = (drv_mv >= 2300);
endmodule
~~~
~~~check
logic [11:0] drv_mv, drop_mv;
logic reads1;
survives dut(.drv_mv(drv_mv), .drop_mv(drop_mv), .reads1(reads1));
initial begin
  drv_mv = 3200; drop_mv = 0;   #1 `CHECK("3200 mV, drop 0", reads1, 1'b1)
  drv_mv = 3200; drop_mv = 700; #1 `CHECK("3200 mV, drop 700", reads1, 1'b1)
  drv_mv = 3200; drop_mv = 900; #1 `CHECK("3200 mV, drop 900", reads1, 1'b1)
  drv_mv = 3200; drop_mv = 901; #1 `CHECK("3200 mV, drop 901", reads1, 1'b0)
  drv_mv = 3200; drop_mv = 1000; #1 `CHECK("3200 mV, drop 1000", reads1, 1'b0)
  $finish;
end
~~~
~~~solution
module survives(input logic [11:0] drv_mv, drop_mv, output logic reads1);
  assign reads1 = ((drv_mv - drop_mv) >= 2300);
endmodule
~~~
```

## Step 2: Noise margins

The room you just found for a 1 is the **high noise margin**, NMH: the most noise a worst-case driver 1 can pick up and still be read as a 1. There is a matching **low noise margin**, NML, for a 0:

```text
NMH = VOH - VIH        (room for a 1 to sink)
NML = VIL - VOL        (room for a 0 to rise)
```

HCMOS: NMH = 3.2 − 2.3 = 0.9 V and NML = 1.0 − 0.1 = 0.9 V. A 0 from the driver is at most 0.1 V. It can rise by 0.9 V to 1.0 V and still be a 0.

```text
3.3 V  VDD
       ^
3.2 V  VOH  ---------------  driver's 1 starts here
       |  NMH = 0.9 V
2.3 V  VIH  ---------------  receiver reads 1 from here
       |  forbidden zone
1.0 V  VIL  ---------------  receiver reads 0 up to here
       |  NML = 0.9 V
0.1 V  VOL  ---------------  driver's 0 ends here
0 V    GND
```

```quiz
LVCMOS (3.3 V) has VIL = 0.9 V, VIH = 1.8 V, VOL = 0.36 V and VOH = 2.7 V. What is its **low** noise margin NML, in volts?

= 0.54
hint: NML uses VIL and VOL. It is the room between them.
hint: 0.9 minus 0.36.

> NML = VIL − VOL = 0.9 − 0.36 = 0.54 V. Its NMH is VOH − VIH = 2.7 − 1.8 = 0.9 V, so the two margins of this family are not equal.
```

Now do the calculation in a circuit. The check gives limits in millivolts. Because the subtraction has no negative results for a working family, the plain 12-bit subtraction is fine.

```code
title: Noise margins in millivolts
lang: sv
hint: NMH uses VOH and VIH. NML uses VIL and VOL.
hint: `nmh = voh - vih`. For the low one, subtract the output level from the input level.
hint: `assign nmh = voh - vih;` and `assign nml = vil - vol;`
Write the module `nm`. The four inputs are a family's limits in millivolts. Output `nmh = VOH − VIH` and `nml = VIL − VOL`, also in millivolts.

~~~starter
module nm(input logic [11:0] vil, vih, vol, voh, output logic [11:0] nmh, nml);
  assign nmh = voh - vih;
  assign nml = vol - vil;
endmodule
~~~
~~~check
logic [11:0] vil, vih, vol, voh, nmh, nml;
nm dut(.vil(vil), .vih(vih), .vol(vol), .voh(voh), .nmh(nmh), .nml(nml));
initial begin
  vil = 1000; vih = 2300; vol = 100; voh = 3200; #1
  `CHECK("HCMOS nmh", nmh, 12'd900) `CHECK("HCMOS nml", nml, 12'd900)
  vil = 800; vih = 2000; vol = 400; voh = 2400; #1
  `CHECK("LVTTL nmh", nmh, 12'd400) `CHECK("LVTTL nml", nml, 12'd400)
  vil = 900; vih = 1800; vol = 360; voh = 2700; #1
  `CHECK("LVCMOS nmh", nmh, 12'd900) `CHECK("LVCMOS nml", nml, 12'd540)
  vil = 1350; vih = 3150; vol = 330; voh = 3840; #1
  `CHECK("CMOS 5V nmh", nmh, 12'd690) `CHECK("CMOS 5V nml", nml, 12'd1020)
  $finish;
end
~~~
~~~solution
module nm(input logic [11:0] vil, vih, vol, voh, output logic [11:0] nmh, nml);
  assign nmh = voh - vih;
  assign nml = vil - vol;
endmodule
~~~
```

A noise margin answers a real question. From the textbook (Example 1.18): a 5 V CMOS inverter has NML = 1.02 V and NMH = 0.69 V. Can it tolerate 1 V of noise? On a 0, yes, because 1.02 is more than 1. On a 1, no, because 0.69 is less than 1. The weaker margin decides.

```code
title: Can the circuit take this much noise?
lang: sv
hint: A margin tolerates noise up to its own size, so use `<=` on the noise.
hint: Compute `nmh` and `nml` on internal wires first, then compare each with `noise`.
hint: `assign low_ok = (noise <= nml);` and `assign high_ok = (noise <= nmh);`
Write the module `can_take`. Inputs are a family's limits and a noise voltage `noise`, all in millivolts. `low_ok` is 1 if a worst-case 0 survives that much noise, and `high_ok` is 1 if a worst-case 1 does.

~~~starter
module can_take(input logic [11:0] vil, vih, vol, voh, noise, output logic low_ok, high_ok);
  logic [11:0] nmh, nml;
  assign nmh = voh - vih;
  assign nml = vil - vol;
  assign low_ok = 1'b1;
  assign high_ok = 1'b1;
endmodule
~~~
~~~check
logic [11:0] vil, vih, vol, voh, noise;
logic low_ok, high_ok;
can_take dut(.vil(vil), .vih(vih), .vol(vol), .voh(voh), .noise(noise), .low_ok(low_ok), .high_ok(high_ok));
initial begin
  vil = 1350; vih = 3150; vol = 330; voh = 3840; noise = 1000; #1
  `CHECK("CMOS 5V, 1000 mV: low_ok", low_ok, 1'b1) `CHECK("CMOS 5V, 1000 mV: high_ok", high_ok, 1'b0)
  vil = 1000; vih = 2300; vol = 100; voh = 3200; noise = 900; #1
  `CHECK("HCMOS, 900 mV: low_ok", low_ok, 1'b1) `CHECK("HCMOS, 900 mV: high_ok", high_ok, 1'b1)
  noise = 901; #1
  `CHECK("HCMOS, 901 mV: low_ok", low_ok, 1'b0) `CHECK("HCMOS, 901 mV: high_ok", high_ok, 1'b0)
  $finish;
end
~~~
~~~solution
module can_take(input logic [11:0] vil, vih, vol, voh, noise, output logic low_ok, high_ok);
  logic [11:0] nmh, nml;
  assign nmh = voh - vih;
  assign nml = vil - vol;
  assign low_ok = (noise <= nml);
  assign high_ok = (noise <= nmh);
endmodule
~~~
```

## Step 3: The static discipline

Why not give the driver and the receiver the same range, so that "a 1 is anything above 2.3 V" both ways? Then a driver's 2.3 V would reach the receiver at 2.2 V after a little noise, and a worst-case output would break the receiver. The extra room in the driver's promise (VOH above VIH, VOL below VIL) is exactly the noise margin.

This gives the rule the whole digital abstraction depends on, the **static discipline**: if every input of a gate is a valid 0 or 1, the output must also be a valid 0 or 1. Designers accept it because circuits that obey it snap together like Lego bricks, and a signal never has to be treated as an analog quantity.

```quiz
Why does a driver's output range (for a 1: VOH to VDD) sit inside a receiver's input range (VIH to VDD) instead of matching it?

- [ ] Output transistors cannot reach VIH, so VOH has to be a little different. :: Nothing stops a gate from producing exactly VIH. The gap is a deliberate choice, not a limit of the transistors.
- [x] The gap is room for noise, so a degraded output still arrives valid.
- [ ] A gap lets the receiver tell a 1 from a 0 faster. :: Speed is not the reason. The ranges are about what survives the trip along the wire.
- [ ] The receiver needs a small range so that it uses less power. :: The input range has nothing to do with power. It sets which voltages the receiver is promised to read.

> If the driver promised only VIH, any noise at all would push a worst-case output into the forbidden zone. By promising a higher VOH the driver leaves room: the signal can fall by NMH and still arrive as a 1. The same holds for a 0 below VIL.
```

A family obeys the static discipline when a gate of that family can drive another gate of the same family. In numbers: VOL must be at most VIL and VOH at least VIH.

```code
title: Does this family obey the static discipline?
lang: sv
hint: Two tests, joined by `&`: the driver's 0 must not exceed VIL, and the driver's 1 must not fall below VIH.
hint: `vol <= vil` and `voh >= vih`.
hint: `assign ok = (vol <= vil) & (voh >= vih);`
Write the module `family_ok`. The inputs are a family's limits in millivolts. Output `ok` is 1 when `vol <= vil` and `voh >= vih`.

~~~starter
module family_ok(input logic [11:0] vil, vih, vol, voh, output logic ok);
  assign ok = (voh >= vih);
endmodule
~~~
~~~check
logic [11:0] vil, vih, vol, voh;
logic ok;
family_ok dut(.vil(vil), .vih(vih), .vol(vol), .voh(voh), .ok(ok));
initial begin
  vil = 1000; vih = 2300; vol = 100; voh = 3200; #1 `CHECK("HCMOS", ok, 1'b1)
  vil = 800; vih = 2000; vol = 400; voh = 2400; #1 `CHECK("LVTTL", ok, 1'b1)
  vil = 1000; vih = 2300; vol = 100; voh = 2000; #1 `CHECK("VOH below VIH", ok, 1'b0)
  vil = 1000; vih = 2300; vol = 1100; voh = 3200; #1 `CHECK("VOL above VIL", ok, 1'b0)
  $finish;
end
~~~
~~~solution
module family_ok(input logic [11:0] vil, vih, vol, voh, output logic ok);
  assign ok = (vol <= vil) & (voh >= vih);
endmodule
~~~
```

## Step 4: Can family A drive family B?

Two different families can be wired together only if A's outputs satisfy B's inputs: A's VOH must reach B's VIH, and A's VOL must stay under B's VIL. Same test as before, with the two ranges from two different families:

```text
A can drive B  when   VOH(A) >= VIH(B)   and   VOL(A) <= VIL(B)
```

Worked example from the slide 71 table. LVTTL drives HCMOS: 2.4 V ≥ 2.3 V and 0.4 V ≤ 1.0 V, so yes, but with only 0.1 V of margin on a 1. LVTTL drives 5 V CMOS: 2.4 V ≥ 3.15 V is false, so no.

```code
title: Can the driver drive the receiver?
lang: sv
hint: Take the driver's outputs (VOL, VOH) and the receiver's inputs (VIL, VIH) and apply the two tests.
hint: The 1 test is `d_voh >= r_vih`. The 0 test is `d_vol <= r_vil`.
hint: `assign ok = (d_voh >= r_vih) & (d_vol <= r_vil);`
Write the module `compatible`. The driver's levels are `d_vol` and `d_voh`, and the receiver's are `r_vil` and `r_vih`, all in millivolts. Output `ok` is 1 when the driver can drive the receiver.

~~~starter
module compatible(input logic [11:0] d_vol, d_voh, r_vil, r_vih, output logic ok);
  assign ok = (d_voh <= r_vih) & (d_vol >= r_vil);
endmodule
~~~
~~~check
logic [11:0] d_vol, d_voh, r_vil, r_vih;
logic ok;
compatible dut(.d_vol(d_vol), .d_voh(d_voh), .r_vil(r_vil), .r_vih(r_vih), .ok(ok));
initial begin
  d_vol = 100; d_voh = 3200; r_vil = 1000; r_vih = 2300; #1 `CHECK("HCMOS -> HCMOS", ok, 1'b1)
  d_vol = 400; d_voh = 2400; r_vil = 1000; r_vih = 2300; #1 `CHECK("LVTTL -> HCMOS", ok, 1'b1)
  d_vol = 400; d_voh = 2400; r_vil = 1350; r_vih = 3150; #1 `CHECK("LVTTL -> CMOS 5V", ok, 1'b0)
  d_vol = 360; d_voh = 2700; r_vil = 1350; r_vih = 3150; #1 `CHECK("LVCMOS -> CMOS 5V", ok, 1'b0)
  d_vol = 330; d_voh = 3840; r_vil = 800; r_vih = 2000; #1 `CHECK("CMOS 5V -> LVTTL", ok, 1'b1)
  d_vol = 100; d_voh = 3200; r_vil = 1350; r_vih = 3150; #1 `CHECK("HCMOS -> CMOS 5V", ok, 1'b1)
  $finish;
end
~~~
~~~solution
module compatible(input logic [11:0] d_vol, d_voh, r_vil, r_vih, output logic ok);
  assign ok = (d_voh >= r_vih) & (d_vol <= r_vil);
endmodule
~~~
```

The logic levels are only half the story. A 5 V family such as CMOS may output close to 5 V, and that can damage a 3.3 V receiver. So "CMOS 5 V → LVTTL" passes the level test above but is not safe unless the receiver is built to tolerate 5 V.

Now the textbook exercise, **From DDCA Exercise 1.81** (figure redrawn). "Ben Bitdiddle has invented a circuit with the transfer characteristics shown in Figure 1.48 that he would like to use as a buffer. Will it work? ... He would like to advertise that it is compatible with LVCMOS and LVTTL logic. Can Ben's buffer correctly receive inputs from those logic families? Can its output properly drive those logic families?" The figure plots output voltage against input voltage. Read from the figure (the official solution gives the same numbers), Ben's buffer has VIL = 1.5 V, VIH = 1.8 V, VOL = 1.2 V and VOH = 3.0 V:

```text
Vout (V)
3.3 |                      ____________
3.0 |                  /___
    |                 |
2.4 |                 |
    |                |
1.8 |                /
    |               /
1.2 |_______________
    |
0.6 |
    |
  0 +------+-----+-----+-----+-----+--+ Vin (V)
    0     0.6   1.2   1.8   2.4   3.0
  flat near 1.2 V up to about 1.5 V in, steep jump to 3.0 V at 1.8 V in,
  then a slow rise to 3.3 V
```

```quiz
From DDCA Exercise 1.81: can Ben's buffer (VIL = 1.5 V, VIH = 1.8 V, VOL = 1.2 V, VOH = 3.0 V) correctly **receive** from an LVTTL driver (VOL = 0.4 V, VOH = 2.4 V)?

- [x] Yes. LVTTL's VOH of 2.4 V exceeds Ben's VIH, and its VOL of 0.4 V is under his VIL.
- [ ] No. Ben's VOL of 1.2 V is above LVTTL's VOL of 0.4 V, so the two do not match. :: That compares two output levels with each other. Receiving uses the driver's outputs against Ben's inputs.
- [ ] No. A buffer must have VIL equal to VOL and VIH equal to VOH, which Ben's does not. :: No gate needs this. Inputs and outputs have separate ranges, and the margins live in the gaps.
- [ ] Only if both gates run from exactly the same supply voltage and chip. :: Both are 3.3 V here, but matching supplies are not the test. The test compares the two sets of levels.

> A driver can drive a receiver when VOH(driver) ≥ VIH(receiver) and VOL(driver) ≤ VIL(receiver). Here 2.4 ≥ 1.8 and 0.4 ≤ 1.5, so Ben's input accepts LVTTL's outputs. LVCMOS (VOH 2.7 V, VOL 0.36 V) passes too.
```

```quiz
From DDCA Exercise 1.81: can Ben's buffer **drive** an LVTTL receiver (VIL = 0.8 V, VIH = 2.0 V)?

- [ ] Yes. Ben's VOH of 3.0 V is above LVTTL's VIH of 2.0 V, so it works. :: The 1 side does pass. But a driver has to satisfy both sides, and the 0 side fails.
- [ ] Yes. Ben's circuit works as a buffer, and any buffer can drive any gate. :: Being a buffer says nothing about the levels. Compatibility is checked with the actual numbers.
- [x] No. Ben's VOL (1.2 V) is above LVTTL's VIL (0.8 V).
- [ ] No. Ben's VOH of 3.0 V is higher than LVTTL's VOH of 2.4 V. :: A higher VOH is not a problem. A 1 only needs to reach VIH.

> Ben's 0 can be as high as 1.2 V, and LVTTL only promises to read a 0 up to 0.8 V, so the 1.2 V sits in LVTTL's forbidden zone. LVCMOS is no better (VIL = 0.9 V). Ben's buffer can receive from both families but cannot drive either.
```

## Step 5: Put it together

Build one module that does everything: for a driver and a receiver, it says whether the link works and, if so, how much noise margin each level has. The margins are subtractions. If the link does not work, at least one margin would be negative. A 12-bit unsigned subtraction would wrap around to a huge number, so the check only reads `nmh` and `nml` when `ok` is 1.

```code
title: A link checker
lang: sv
hint: `ok` is the same test as `compatible`.
hint: `nmh` is the driver's VOH minus the receiver's VIH, and `nml` is the receiver's VIL minus the driver's VOL.
hint: `assign nmh = d_voh - r_vih;` and `assign nml = r_vil - d_vol;`
Write the module `link`. Inputs are the driver's `d_vol`, `d_voh` and the receiver's `r_vil`, `r_vih`, all in millivolts. Outputs: `ok` (1 when the driver can drive the receiver), `nmh = d_voh − r_vih`, and `nml = r_vil − d_vol`.

~~~starter
module link(input logic [11:0] d_vol, d_voh, r_vil, r_vih,
            output logic ok, output logic [11:0] nmh, nml);
  assign ok = (d_voh >= r_vih) & (d_vol <= r_vil);
endmodule
~~~
~~~check
logic [11:0] d_vol, d_voh, r_vil, r_vih, nmh, nml;
logic ok;
link dut(.d_vol(d_vol), .d_voh(d_voh), .r_vil(r_vil), .r_vih(r_vih), .ok(ok), .nmh(nmh), .nml(nml));
initial begin
  d_vol = 100; d_voh = 3200; r_vil = 1000; r_vih = 2300; #1
  `CHECK("HCMOS -> HCMOS ok", ok, 1'b1) `CHECK("HCMOS -> HCMOS nmh", nmh, 12'd900) `CHECK("HCMOS -> HCMOS nml", nml, 12'd900)
  d_vol = 400; d_voh = 2400; r_vil = 1000; r_vih = 2300; #1
  `CHECK("LVTTL -> HCMOS ok", ok, 1'b1) `CHECK("LVTTL -> HCMOS nmh", nmh, 12'd100) `CHECK("LVTTL -> HCMOS nml", nml, 12'd600)
  d_vol = 360; d_voh = 2700; r_vil = 800; r_vih = 2000; #1
  `CHECK("LVCMOS -> LVTTL ok", ok, 1'b1) `CHECK("LVCMOS -> LVTTL nmh", nmh, 12'd700) `CHECK("LVCMOS -> LVTTL nml", nml, 12'd440)
  d_vol = 400; d_voh = 2400; r_vil = 1350; r_vih = 3150; #1
  `CHECK("LVTTL -> CMOS 5V ok", ok, 1'b0)
  $finish;
end
~~~
~~~solution
module link(input logic [11:0] d_vol, d_voh, r_vil, r_vih,
            output logic ok, output logic [11:0] nmh, nml);
  assign ok = (d_voh >= r_vih) & (d_vol <= r_vil);
  assign nmh = d_voh - r_vih;
  assign nml = r_vil - d_vol;
endmodule
~~~
```

```quiz
Your `link` module reports `ok = 1` for an LVTTL driver feeding an HCMOS receiver, with `nmh = 100` mV. What is the honest summary?

- [ ] The link has 0.9 V of margin, like any other 3.3 V family does, so no worries. :: 0.9 V is HCMOS driving HCMOS. This link's NMH is VOH(LVTTL) − VIH(HCMOS) = 2.4 − 2.3 = 0.1 V.
- [ ] It fails, because the families have different VIH values. :: Different values are fine. The test is whether the driver's levels fit the receiver's, and they do.
- [x] It works on paper, but a 1 can lose only 0.1 V: it is fragile.
- [ ] It works as well as any other link, because `ok` is 1. :: `ok` only says the margins are not negative. A margin of 0.1 V is positive but small, so a little noise breaks it.

> The 1 starts at 2.4 V and the receiver needs 2.3 V, leaving only 0.1 V for noise. A long wire or a noisy supply can use that up. The low side has 0.6 V, so the 1 is the weak side. A good design looks at the margins, not only at `ok`.
```

## Recap

- A driver promises **VOL** and **VOH** on its output. A receiver reads **VIL** and **VIH** on its input. The driver's range sits inside the receiver's.
- **NMH = VOH − VIH** and **NML = VIL − VOL**. HCMOS at 3.3 V has 0.9 V of each. The smaller margin decides how much noise a link tolerates.
- The **static discipline**: valid inputs always give valid outputs. A family obeys it when VOL ≤ VIL and VOH ≥ VIH.
- Driver A can drive receiver B when VOH(A) ≥ VIH(B) and VOL(A) ≤ VIL(B). A 5 V family driving a 3.3 V chip can still damage it.
- `ok = 1` is not enough. Read the margins too.
