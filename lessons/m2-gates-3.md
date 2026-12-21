# Two drivers on one wire: contention and tristates

```video
X03SlfFg104 | Logic Design || Three-State Buffers - Why do we need them? · Ahmed Ewaisha · 10 min
```

By the end of this lesson you can say why two gate outputs must never be joined, predict what the simulator shows when you do it, and share one wire between several sources safely with tristate buffers.

## Step 1: Why two outputs must never touch

[The transistor is a switch](#/m1-cmos-1) and [CMOS NAND and NOR](#/m1-cmos-3) showed two bad cases for a wire inside one gate. If a pull-up and a pull-down are both on, the wire is **shorted** (`x`). If neither is on, the wire **floats** (`z`).

The new point: you can make the same short by joining the outputs of two *working* gates. Take two CMOS NOT gates and tie their output wires into one wire `y`:

```figure
circuit
Two NOT outputs on one wire
in a b
p = NOT a {gate 1}
q = NOT b {gate 2}
y = WIRE p q
label p ""
label q ""
out y
```

Each NOT output is pulled hard to VDD (when its input is 0) or to GND (when its input is 1). Trace every row:

```text
a  b | gate 1 pulls y to | gate 2 pulls y to | y
0  0 | VDD (1)           | VDD (1)           | 1   they agree
0  1 | VDD (1)           | GND (0)           | x   short: a path from VDD to GND
1  0 | GND (0)           | VDD (1)           | x   short
1  1 | GND (0)           | GND (0)           | 0   they agree
```

In row `a=0, b=1`, gate 1's pMOS is on and gate 2's nMOS is on. Together they make a wire from VDD straight to GND. A big current flows, the chip heats up, and the voltage on `y` often lands in the forbidden zone ([Logic levels](#/m1-volt-1)). This is the instructor's rule: **never connect two outputs together**. It is on the test.

```quiz
Now change gate 2 into a plain buffer: `y` is driven by a NOT gate on `a` **and** by a buffer on `b` (a buffer copies its input). Which input rows make `y` unreliable (`x`)?

- [ ] `a = 0, b = 1` and `a = 1, b = 0` :: That was the answer for two NOT gates. Here gate 2 drives `b` itself, not `b'`. Check each row: for `a = 0, b = 1`, both gates push 1.
- [x] `a = 0, b = 0` and `a = 1, b = 1`
- [ ] Only `a = 0, b = 0`, because a buffer cannot drive a 0. :: A buffer drives 0 just as hard as 1. In `a = 1, b = 1` the NOT pushes 0 and the buffer pushes 1, so that row fights too.
- [ ] None, because a buffer does not invert, so it never fights the NOT. :: Fighting does not depend on the gate type. Any two outputs fight in a row where one wants 0 and the other wants 1.

> Gate 1 wants `a'` and gate 2 wants `b`. They disagree when `a' ≠ b`, which is when `a = b`: rows `00` and `11`. In each of those rows one gate pulls `y` to VDD and the other to GND.
```

The simulator can model this too. A `wire` may have several drivers ([The transistor is a switch](#/m1-cmos-1)), so two `assign`s on one `wire` are two gates tied together. Step 2 looks at that closely. For now, build the drawing above.

```code
title: Tie two NOT gates together
lang: sv
hint: There are two gates, so two `assign` lines. Both drive the same wire `y`.
hint: Gate 1 is `~a` and gate 2 is `~b`. Where they disagree, the simulator shows `x`.
hint: `assign y = ~a;` and `assign y = ~b;`
Write `tied_nots` from the drawing: two NOT gates, one with input `a` and one with input `b`, whose outputs are the same wire `y`. The check expects `x` in the rows you found in the table (and a clean bit in the other rows). The starter has only gate 1.

~~~starter
module tied_nots(input logic a, b, output wire y);
  assign y = ~a;
endmodule
~~~
~~~check
logic a, b; wire y;
tied_nots dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0 (agree)", y, 1'b1)
  a = 0; b = 1; #1 `CHECK("a=0 b=1 (disagree)", y, 1'bx)
  a = 1; b = 0; #1 `CHECK("a=1 b=0 (disagree)", y, 1'bx)
  a = 1; b = 1; #1 `CHECK("a=1 b=1 (agree)", y, 1'b0)
  $finish;
end
~~~
~~~solution
module tied_nots(input logic a, b, output wire y);
  assign y = ~a;
  assign y = ~b;
endmodule
~~~
```

```quiz
In a disagreeing row, why does the chip get hot?

- [ ] The gates switch much faster, and fast switching makes a lot of heat. :: Nothing switches here. The inputs are steady, and the heat comes from a steady current.
- [x] A pMOS and an nMOS are both on, so current flows from VDD to GND.
- [ ] The output wire is floating, and floating wires slowly build up heat. :: A floating wire (`z`) has no current at all. Heat comes from a short, where a lot of current flows.
- [ ] The two gates add their two voltages together to make 6.6 V. :: The supply is 3.3 V and nothing can raise it. Current is the problem, not extra voltage.

> A short is a path from VDD to GND with almost no resistance. A large steady current flows through it, and that wastes power and can destroy the chip. It is the same "short" from Module 1.
```

## Step 2: Two drivers in SystemVerilog

You just wrote the same mistake in code: two `assign` lines driving one signal. What happens depends on the type of the signal. (A `logic` takes one driver and a `wire` may have several, as in [The transistor is a switch](#/m1-cmos-1).)

**On a `logic`**, the compiler stops you. It prints:

```text
error: Variable 'y' cannot have multiple drivers.
```

**On a `wire`**, it compiles, and the simulator works out the result like the wire in Step 1:

```systemverilog
module two_drivers(input logic a, b, output wire y);
  assign y = a;
  assign y = b;
endmodule
```

When `a` and `b` agree, `y` takes that value. When they disagree, `y` is `x`. So this module gives `y = x` in the rows `a=0 b=1` and `a=1 b=0`.

This gives a second meaning to `x`. In [A bit on a wire](#/m1-gate-1), `got x` meant "nothing drives this wire". Now it can also mean "two drivers are fighting". The check message cannot tell you which one it is. Look at the code and count the drivers.

(`tri` is another word for `wire`. The lecture uses it for buses that can float.)

Run the warm-up. It already passes. It expects `x` in the two rows where `a` and `b` disagree.

```code
title: Watch two drivers fight
lang: sv
starter: passes
hint: Press Check. Every row should pass, even the rows that expect `x`.
Press Check on `two_drivers`. Read the four rows. In which rows is `y` equal to `x`, and why?

~~~starter
module two_drivers(input logic a, b, output wire y);
  assign y = a;
  assign y = b;
endmodule
~~~
~~~check
logic a, b; wire y;
two_drivers dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0 (agree)", y, 1'b0)
  a = 0; b = 1; #1 `CHECK("a=0 b=1 (disagree)", y, 1'bx)
  a = 1; b = 0; #1 `CHECK("a=1 b=0 (disagree)", y, 1'bx)
  a = 1; b = 1; #1 `CHECK("a=1 b=1 (agree)", y, 1'b1)
  $finish;
end
~~~
~~~solution
module two_drivers(input logic a, b, output wire y);
  assign y = a;
  assign y = b;
endmodule
~~~
```

Now fix it. The designer wanted `y` to be 1 when either input is 1, and tried to get that by joining two `assign`s. The module uses a `logic`, so the compiler refuses. An OR is a gate, so use one gate with one `assign`.

```code
title: Give the wire one driver
lang: sv
hint: Press Check and read the compile error. It names the signal with two drivers.
hint: Two gates cannot share a wire. One gate with both inputs can: an OR.
hint: `assign y = a | b;`
Fix `either`: `y` is 1 when `a` or `b` is 1. Use exactly one `assign`.

~~~starter
module either(input logic a, b, output logic y);
  assign y = a;
  assign y = b;
endmodule
~~~
~~~check
logic a, b, y;
either dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("a=0 b=0", y, 1'b0)
  a = 0; b = 1; #1 `CHECK("a=0 b=1", y, 1'b1)
  a = 1; b = 0; #1 `CHECK("a=1 b=0", y, 1'b1)
  a = 1; b = 1; #1 `CHECK("a=1 b=1", y, 1'b1)
  $finish;
end
~~~
~~~solution
module either(input logic a, b, output logic y);
  assign y = a | b;
endmodule
~~~
```

## Step 3: The tristate buffer

Sometimes you *do* want several sources on one wire, taking turns. For example, a CPU, a memory and a keyboard might all send data to one shared bus. For that you need a gate that can **let go** of the wire.

A **tristate buffer** has a data input `a` and an enable input `en`. When `en = 1`, it copies `a` to the output. When `en = 0`, it does not drive the output at all, and the output floats (`z`). It has three possible output states: 0, 1 and floating.

```text
a  en | y
-  0  | z     (a does not matter when the buffer is off)
0  1  | 0
1  1  | 1
```

In SystemVerilog, with the `? :` you know from [Transfer characteristics](#/m1-volt-3):

```systemverilog
assign y = en ? a : 1'bz;
```

When `en` is 0 the output is `1'bz`. The buffer acts like a [transmission gate](#/m1-cmos-5) that is switched off: nothing touches the wire. For a bus, `4'bz` is four floating wires.

```code
title: A 4-bit tristate buffer
lang: sv
hint: The output is a `wire`, because it can float.
hint: When `en` is 1 pass `a`. When `en` is 0 give `4'bz`.
hint: `assign y = en ? a : 4'bz;`
Write `tri_buf`: it copies the 4-bit `a` to `y` when `en` is 1, and floats all four bits (`4'bz`) when `en` is 0. The starter always drives `a`.

~~~starter
module tri_buf(input logic [3:0] a, input logic en, output wire [3:0] y);
  assign y = a;
endmodule
~~~
~~~check
logic [3:0] a; logic en; wire [3:0] y;
tri_buf dut(.a(a), .en(en), .y(y));
initial begin
  a = 4'b1010; en = 1; #1 `CHECK("en=1 a=1010", y, 4'b1010)
  a = 4'b0110; en = 1; #1 `CHECK("en=1 a=0110", y, 4'b0110)
  a = 4'b1010; en = 0; #1 `CHECK("en=0 floats", y, 4'bzzzz)
  a = 4'b0000; en = 0; #1 `CHECK("en=0 floats, a=0000", y, 4'bzzzz)
  $finish;
end
~~~
~~~solution
module tri_buf(input logic [3:0] a, input logic en, output wire [3:0] y);
  assign y = en ? a : 4'bz;
endmodule
~~~
```

```quiz
A wire is floating (`z`). You touch a voltmeter to it. What does it read?

- [ ] It reads 0 V, because nothing is pushing the wire up. :: Nothing is pulling it down either. A floating wire has no fixed voltage.
- [ ] It reads 3.3 V, because that is the supply voltage of the chip. :: Nothing connects it to the supply. It is not held at 1 either.
- [x] It can read anything, and it can change when you touch it.
- [ ] It reads exactly 1.65 V, halfway between a 0 and a 1. :: It does not settle at the middle. Nothing holds it, so noise and stray charge move it around.

> A floating wire is connected to nothing, so its voltage is not decided by the circuit. A real gate input reading it might see 0 or 1. That is why a circuit must never *depend* on a floating wire. A tristate output is fine only because some other buffer will drive the wire when it matters.
```

## Step 4: A shared bus, one driver at a time

Now two sources can share one wire. The rule: **at any moment, exactly one buffer is enabled**. The enabled one drives the wire, and the disabled one floats, so there is no fight:

```figure
circuit
A bus with two tristate buffers. The circle on the lower en pin is a NOT.
in a=1 en=1 b
p = TRI a en
q = TRI b ~en
bus = WIRE p q
label p ""
label q ""
out bus
```

When `en = 1`, the top buffer drives `a` and the bottom floats. When `en = 0`, the bottom buffer drives `b` and the top floats. Together they act like the two-input chooser from [Transmission gates](#/m1-cmos-5).

In SystemVerilog, both buffers are `assign`s on a `wire`:

```systemverilog
assign bus = en ? a : 1'bz;
assign bus = ~en ? b : 1'bz;
```

A wire resolves its drivers like this: a driver that floats is ignored, and a value beats a float. So `bus` is `a` when `en` is 1, and `b` when `en` is 0. The two `assign`s of Step 2 broke the rule, because both drove a value at the same time. Here, one always floats.

```code
title: Two sources, one wire
lang: sv
hint: The starter has only the first buffer, so the wire floats when `en` is 0.
hint: The second buffer drives `b` when `en` is 0, so its enable is `~en`.
hint: `assign y = ~en ? b : 1'bz;`
Add the second tristate buffer to `bus2`, so `y` is `a` when `en` is 1 and `b` when `en` is 0. The check shows that `y` is never `x` or `z`.

~~~starter
module bus2(input logic a, b, en, output wire y);
  assign y = en ? a : 1'bz;
endmodule
~~~
~~~check
logic a, b, en; wire y;
bus2 dut(.a(a), .b(b), .en(en), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, en} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b en=%b", a, b, en), y, (en ? a : b))
  end
  $finish;
end
~~~
~~~solution
module bus2(input logic a, b, en, output wire y);
  assign y = en ? a : 1'bz;
  assign y = ~en ? b : 1'bz;
endmodule
~~~
```

```quiz
The shared bus above has two `assign`s on one `wire`, just like the broken `two_drivers` module in Step 2. Why is the bus fine and `two_drivers` not?

- [ ] The bus uses `?:`, and `?:` is allowed to have two drivers. :: The operator is not what matters. What matters is what each driver puts on the wire at that moment.
- [ ] `two_drivers` is wrong only in the simulator. Real chips never have this problem. :: Real chips have the problem too. It is the short circuit from Step 1.
- [x] On the bus, one buffer always floats, so only one driver drives a value.
- [ ] The bus is fine because both buffers always drive the same value. :: They drive different values (`a` and `b`). The reason it works is that one of them is switched off.

> The rule is not "never two `assign`s". It is "never two drivers pushing a value at the same time". A tristate buffer makes sure only one is pushing.
```

## Step 5: Put it together

From DDCA Question 2.3: "What is a tristate buffer? How and why is it used?"

```quiz
Which is the best answer to "What is a tristate buffer? How and why is it used?"

- [ ] A buffer with three inputs. It is used to compare three different signals at once. :: "Tri" means three output states, not three inputs. A tristate buffer has one data input and one enable.
- [ ] A buffer that outputs 0, 1 or x. It is used to mark signals the designer is unsure about. :: Its third state is `z` (floating), not `x`. And `z` is a deliberate state, not a note about doubt.
- [x] A buffer that outputs 0, 1 or floats. It lets sources take turns on one wire.
- [ ] A buffer that stores three bits. It is used to build small memories on a chip. :: It stores nothing. It only copies its input to the output, or lets go of the wire.

> Official answer, in short: a tristate buffer has a data input and an enable. When enabled it passes the data to the output. Otherwise the output is high impedance (`z`, floating). It lets many sources drive one wire at different times, with one and only one enabled at any moment.
```

In the last task, both buffers are on at the same time in some rows. Before you fix it, predict what the wire does. Here is the module:

```systemverilog
module bus_sel(input logic a, b, sel, output wire y);
  logic en_a, en_b;
  assign en_a = sel;
  assign en_b = 1'b1;        // the bug: this buffer is always on
  assign y = en_a ? a : 1'bz;
  assign y = en_b ? b : 1'bz;
endmodule
```

```quiz
How many of the 8 rows `(sel, a, b)` make `y` equal to `x`? Count the rows where both buffers are on and drive different values.

~~~figure
circuit
The buggy bus_sel: two tristate buffers on one wire
ya = TRI a sel
yb = TRI b "1"
y = WIRE ya yb
out y
~~~

= 2
hint: Both buffers are on only when `sel` is 1, because `en_b` is always 1.
hint: With `sel = 1`, `y` is `x` only when `a` and `b` differ. There are 2 ways for them to differ.

> With `sel = 0` only the second buffer drives, so `y = b` and nothing fights. With `sel = 1` both drive, and `y` is `x` in the rows `a=0 b=1` and `a=1 b=0`: two rows.
```

```code
title: Fix the enables
lang: sv
hint: Press Check and see which rows give `x`. They all have `sel = 1`.
hint: Exactly one buffer must be on. If `en_a` is `sel`, then `en_b` is its opposite.
hint: `assign en_b = ~sel;`
Fix `bus_sel` so that `y` is `a` when `sel` is 1 and `b` when `sel` is 0. Change only the enable of the second buffer.

~~~starter
module bus_sel(input logic a, b, sel, output wire y);
  logic en_a, en_b;
  assign en_a = sel;
  assign en_b = 1'b1;
  assign y = en_a ? a : 1'bz;
  assign y = en_b ? b : 1'bz;
endmodule
~~~
~~~check
logic a, b, sel; wire y;
bus_sel dut(.a(a), .b(b), .sel(sel), .y(y));
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, sel} = i[2:0]; #1
    `CHECK($sformatf("a=%b b=%b sel=%b", a, b, sel), y, (sel ? a : b))
  end
  $finish;
end
~~~
~~~solution
module bus_sel(input logic a, b, sel, output wire y);
  logic en_a, en_b;
  assign en_a = sel;
  assign en_b = ~sel;
  assign y = en_a ? a : 1'bz;
  assign y = en_b ? b : 1'bz;
endmodule
~~~
```

## Recap

- Never join two gate outputs. When they disagree, one pulls the wire to VDD and the other to GND. That is a short: large current, `x` in simulation.
- Two `assign`s on a `logic` is a compile error. On a `wire` the simulator resolves them: equal values stay, different values give `x`. An `x` can also mean "never driven", so read the code.
- A tristate buffer is `assign y = en ? a : 1'bz;`. With `en = 0` it lets go of the wire, which floats (`z`).
- Many sources may share a wire if exactly one is enabled at a time.
