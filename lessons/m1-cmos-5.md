# Transmission gates

```video
wPs9hjrQd08 | CMOS Transmission Gate Explained: Symbols, Circuit Design, Working & Truth Table · Engineering Funda · 8 min
```

By the end of this lesson you can build a transmission gate, a switch that passes both 0s and 1s well, and use two of them to choose between two signals.

## Step 1: A switch that passes both values

[The transistor is a switch](#/m1-cmos-1) showed that one transistor is a poor general switch: an nMOS passes a good 0 but a weak 1 (about 2.6 V), and a pMOS passes a good 1 but a weak 0 (about 0.7 V). So put one of each **in parallel** between the same two wires:

```text
            EN
            |
        +---[---+        nMOS: closed when EN = 1
        |       |
  A ----+       +---- B
        |       |
        +--o[---+        pMOS: closed when EN_b = 0
            |
           EN_b
```

This is a **transmission gate** (or pass gate). Its control is two wires: **EN** (enable) on the nMOS gate and **EN_b** (EN with a bar, its NOT) on the pMOS gate.

- **EN = 1, EN_b = 0:** both transistors closed. The switch is ON.
  - Passing a 1: the nMOS gives up at 2.6 V, but the pMOS keeps pulling B up to 3.3 V.
  - Passing a 0: the pMOS gives up at 0.7 V, but the nMOS keeps pulling B down to 0 V.
- **EN = 0, EN_b = 1:** both open. The switch is OFF, and B floats.

Each value always has one transistor that passes it well.

```quiz
A transmission gate is ON and A = 0 V. As B falls toward 0 V, which transistor carries it the last part of the way, from 0.7 V down to 0 V?

- [ ] The pMOS, because it is the one that passes 0s well. :: It is the other way round. A pMOS passes 1s well, and it stops conducting near 0.7 V when passing a 0.
- [ ] Neither, so B stops at 0.7 V. :: That would happen with a pMOS alone. The nMOS in parallel is there for exactly this case.
- [ ] Both, equally, all the way down to 0 V. :: Near 0 V, the pMOS's gate (0 V) is no longer below the channel by Vt, so its channel pinches off.
- [x] The nMOS, because an nMOS passes good 0s.

> Both transistors start carrying the 0. Below about 0.7 V the pMOS pinches off, but the nMOS, with 3.3 V on its gate, stays strongly closed and pulls B all the way to 0 V. The two transistors cover each other's weak value.
```

```quiz
Someone wires EN to the nMOS and forgets the NOT, so the pMOS gate is **also** EN. With EN = 1, what reaches B?

- [x] Good 0s but weak 1s: only the nMOS is closed.
- [ ] Good 0s and good 1s, since the gate is still ON. :: A 1 on a pMOS gate opens it. Only the nMOS is closed, so a 1 comes through weak.
- [ ] Nothing at all, since the two transistors cancel out. :: Transistors in parallel don't cancel. The nMOS alone still connects A to B.
- [ ] A short, since VDD reaches GND through the pair. :: A transmission gate has no supply wires at all. It only connects A to B.

> With EN on both gates, EN = 1 closes the nMOS and opens the pMOS. The switch is now a lone nMOS: a 0 passes well and a 1 arrives at about 2.6 V. The pMOS gate needs the **opposite** of EN, which is why the control is a pair, EN and EN_b.
```

## Step 2: The transmission gate in SystemVerilog

Two transistors, both passing `a` onto `b`, one gate each:

```systemverilog
nmos n1(b, a, en);     // closed when en = 1
pmos p1(b, a, en_b);   // closed when en_b = 0
```

There are no supply wires, since the gate passes a signal, not VDD or GND. A real transmission gate works in both directions. The simulator's `nmos` and `pmos` pass only from their second wire to their first, so put the input `a` second.

```code
title: A transmission gate
lang: sv
hint: Both transistors pass `a` onto `b`. The nMOS gate is `en` and the pMOS gate is `en_b`.
hint: The starter has only the nMOS. Add the pMOS in parallel.
hint: `pmos p1(b, a, en_b);`
Write the module `tgate`. When `en` = 1 and `en_b` = 0, `b` follows `a`. When `en` = 0 and `en_b` = 1, `b` floats.

~~~starter
module tgate(input logic a, en, en_b, output wire b);
  nmos n1(b, a, en_b);
endmodule
~~~
~~~check
logic a, en, en_b; wire b;
tgate dut(.a(a), .en(en), .en_b(en_b), .b(b));
initial begin
  en = 1; en_b = 0; a = 0; #1 `CHECK("on, a=0", b, 1'b0)
  en = 1; en_b = 0; a = 1; #1 `CHECK("on, a=1", b, 1'b1)
  en = 0; en_b = 1; a = 0; #1 `CHECK("off, a=0 (floating)", b, 1'bz)
  en = 0; en_b = 1; a = 1; #1 `CHECK("off, a=1 (floating)", b, 1'bz)
  $finish;
end
~~~
~~~solution
module tgate(input logic a, en, en_b, output wire b);
  nmos n1(b, a, en);
  pmos p1(b, a, en_b);
endmodule
~~~
```

Two control wires are a nuisance for whoever uses the switch. Most of the time `en_b` is made inside, from `en`, by a NOT. A `logic` wire from an `assign` can drive a transistor gate, as in the Lab 1 circuit of [The CMOS NOT gate](#/m1-cmos-2):

```systemverilog
logic en_b;
assign en_b = ~en;
```

```code
title: A transmission gate with one enable
lang: sv
hint: Make `en_b` from `en` with an `assign` and `~`.
hint: Then the same two transistors as `tgate`: the nMOS gate is `en`, the pMOS gate is `en_b`.
hint: `assign en_b = ~en;` then `nmos n1(b, a, en);` and `pmos p1(b, a, en_b);`
Write the module `tgate1`: it has only one control input, `en`. Make `en_b` inside the module.

~~~starter
module tgate1(input logic a, en, output wire b);
  logic en_b;
  nmos n1(b, a, en);
  pmos p1(b, a, en);
endmodule
~~~
~~~check
logic a, en; wire b;
tgate1 dut(.a(a), .en(en), .b(b));
initial begin
  en = 1; a = 0; #1 `CHECK("en=1 a=0", b, 1'b0)
  en = 1; a = 1; #1 `CHECK("en=1 a=1", b, 1'b1)
  en = 0; a = 0; #1 `CHECK("en=0 a=0 (floating)", b, 1'bz)
  en = 0; a = 1; #1 `CHECK("en=0 a=1 (floating)", b, 1'bz)
  $finish;
end
~~~
~~~solution
module tgate1(input logic a, en, output wire b);
  logic en_b;
  assign en_b = ~en;
  nmos n1(b, a, en);
  pmos p1(b, a, en_b);
endmodule
~~~
```

(In the starter the simulator shows `b` passing correctly when `en` = 1 because it doesn't model weak values, but it fails the OFF rows: with the pMOS gate at 0, the switch never turns off.)

## Step 3: Two switches make a chooser

Put two transmission gates side by side, both feeding the same output `y`, and control them with a select wire `s` and its NOT `s_b`:

```text
                 s_b
                  |
              +---[---+
   A ---------+       +-------+
              +--o[---+       |
                  |           |
                  s           |
                              +------ y
                  s           |
                  |           |
              +---[---+       |
   B ---------+       +-------+
              +--o[---+
                  |
                 s_b
```

- Gate A: nMOS gate `s_b`, pMOS gate `s`. It is ON when `s` = 0.
- Gate B: nMOS gate `s`, pMOS gate `s_b`. It is ON when `s` = 1.

For each value of `s`, exactly one switch is ON, so `y` is never floating and never shorted: `s` = 0 passes A, `s` = 1 passes B. This chooser is called a **multiplexer**. Module 2 builds one from gates.

```code
title: A transmission-gate chooser
lang: sv
hint: Four transistors, all driving `y`. Two pass `a`, two pass `b`.
hint: The A switch is ON when `s` = 0, so its nMOS gate is `s_b` and its pMOS gate is `s`. The B switch is the other way round.
hint: `nmos na(y, a, s_b); pmos pa(y, a, s); nmos nb(y, b, s); pmos pb(y, b, s_b);`
Write the module `tg_mux`: `y` = `a` when `s` = 0, and `y` = `b` when `s` = 1. The check always sets `s_b` to the NOT of `s`.

~~~starter
module tg_mux(input logic a, b, s, s_b, output wire y);
  nmos na(y, a, s_b);
  pmos pa(y, a, s);
endmodule
~~~
~~~check
logic a, b, s, s_b; wire y;
tg_mux dut(.a(a), .b(b), .s(s), .s_b(s_b), .y(y));
integer i;
initial begin
  for (i = 0; i < 8; i = i + 1) begin
    {s, a, b} = i[2:0]; s_b = ~s; #1
    `CHECK($sformatf("s=%b a=%b b=%b", s, a, b), y, s ? b : a)
  end
  $finish;
end
~~~
~~~solution
module tg_mux(input logic a, b, s, s_b, output wire y);
  nmos na(y, a, s_b);
  pmos pa(y, a, s);
  nmos nb(y, b, s);
  pmos pb(y, b, s_b);
endmodule
~~~
```

```quiz
In `tg_mux`, a wiring mistake makes `s` = 0 **and** `s_b` = 0. With A = 1 and B = 0, what does the simulator show for `y`?

- [ ] `1`, since `s` = 0 selects A. :: `s_b` = 0 does not match `s` = 0. The B switch's pMOS (gate `s_b`) is closed too.
- [ ] `z`, since both switches are OFF. :: A 0 closes a pMOS. Both pMOS gates are 0 here, so both switches are partly ON.
- [x] `x`, since both pMOS close and A fights B.
- [ ] `0`, since B wins because it is listed last. :: The order of lines never decides a fight. Two closed paths with different values give `x`.

> With `s` = 0 the pMOS of the A switch closes, and with `s_b` = 0 the pMOS of the B switch closes. Now A (1) and B (0) are both joined to `y`: a short between two signals. The simulator shows `x`. If A and B happened to be equal, `y` would read fine, which makes this bug easy to miss.
```

## Step 4: Put it together

A chooser that needs both `s` and `s_b` from outside is a nuisance. Build `s_b` inside, from `s`, with a [CMOS NOT gate](#/m1-cmos-2). Now everything is transistors: two for the NOT and four for the two switches.

```text
s -> [ CMOS NOT: P1, N1 ] -> s_b
a -> [ switch A: ON when s = 0 ] --+
                                   +-- y
b -> [ switch B: ON when s = 1 ] --+
```

The NOT needs the supplies, and `s_b` is driven by transistors, so it is a `wire`.

```code
title: A six-transistor chooser
lang: sv
hint: First the NOT: `pmos p1(s_b, vdd, s);` and `nmos n1(s_b, gnd, s);`.
hint: Then the four switch transistors from `tg_mux`, using your own `s_b`.
hint: `nmos na(y, a, s_b); pmos pa(y, a, s); nmos nb(y, b, s); pmos pb(y, b, s_b);`
Write the module `tg_mux6`: only `a`, `b` and `s` come in. Make `s_b` with a CMOS NOT, then the two transmission gates.

~~~starter
module tg_mux6(input logic a, b, s, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire s_b;
  // CMOS NOT: s -> s_b
  // two transmission gates: a when s = 0, b when s = 1
endmodule
~~~
~~~check
logic a, b, s; wire y;
tg_mux6 dut(.a(a), .b(b), .s(s), .y(y));
integer i;
initial begin
  for (i = 0; i < 8; i = i + 1) begin
    {s, a, b} = i[2:0]; #1
    `CHECK($sformatf("s=%b a=%b b=%b", s, a, b), y, s ? b : a)
  end
  $finish;
end
~~~
~~~solution
module tg_mux6(input logic a, b, s, output wire y);
  supply1 vdd;
  supply0 gnd;
  wire s_b;
  pmos p1(s_b, vdd, s);
  nmos n1(s_b, gnd, s);
  nmos na(y, a, s_b);
  pmos pa(y, a, s);
  nmos nb(y, b, s);
  pmos pb(y, b, s_b);
endmodule
~~~
```

```quiz
In `tg_mux6`, `s` = 1, A = 1 and B = 0. Which of the four switch transistors are closed, and what is `y`?

- [ ] `na` and `pa`, so `y` = A = 1. :: Those belong to the A switch, which is ON only when `s` = 0. With `s` = 1, `pa` (gate `s`) is open, and `na` (gate `s_b` = 0) is open.
- [ ] `nb` only, so `y` is a weak 0. :: `pb`'s gate is `s_b`, which the NOT makes 0, and a 0 closes a pMOS. Both B transistors are closed.
- [ ] All four, so `y` shows `x`. :: The A switch's gates are `s_b` = 0 on the nMOS and `s` = 1 on the pMOS: both open.
- [x] `nb` and `pb`, so `y` = 0.

> The NOT makes `s_b` = 0. The B switch has `s` = 1 on its nMOS and `s_b` = 0 on its pMOS: both closed. The A switch has the opposite: both open. So `y` = B = 0, and the nMOS `nb` carries that 0 all the way to 0 V.
```

## Recap

- One transistor is a poor general switch: nMOS passes weak 1s, pMOS passes weak 0s.
- A transmission gate is an nMOS and a pMOS in parallel, with EN on the nMOS gate and EN_b on the pMOS gate. ON, it passes both values well. OFF, the output floats.
- EN_b must be the NOT of EN. Without it, only one transistor closes and one value comes through weak.
- Two transmission gates with opposite controls make a chooser (a multiplexer): exactly one is ON for each value of the select.
- With a CMOS NOT making `s_b`, the chooser is six transistors.
