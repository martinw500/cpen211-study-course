# always_comb and if

```video
rXsb1MkBxz4 | The SystemVerilog Procedural block : always_comb · VLSI@OneRupeeST · 5 min
```

By the end of this lesson you can describe combinational logic as statements inside `always_comb`, choose between values with `if` and `else`, and explain why the course never uses a plain `always` for logic.

## Step 1: The same gates, written as statements

So far every circuit has been a list of `assign` lines, one per gate. SystemVerilog has a second way to describe the same gates: **statements** inside an **`always_comb`** block. "Comb" is short for combinational: the outputs depend only on the inputs right now, with no memory.

Here is the `gates` module from [Operators on whole buses](#/m2-gates-4), the way Lecture 7 writes it:

```systemverilog
module gates(input logic [3:0] a, b,
             output logic [3:0] y1, y2, y3, y4, y5);
  always_comb
    begin           // begin/end: more than one statement
      y1 = a & b;      // AND
      y2 = a | b;      // OR
      y3 = a ^ b;      // XOR
      y4 = ~(a & b);   // NAND
      y5 = ~(a | b);   // NOR
    end
endmodule
```

- `always_comb` takes one statement. `begin ... end` groups several into one, as in the clock testbenches of [Clock signals](#/m1-time-3).
- Inside the block there is no `assign`. Each line is just `output = expression;`.
- The simulator runs the block top to bottom at the start, then again **every time an input it reads changes**. Change `b`, and all five lines run again. So `y1` always equals `a & b`, exactly like `assign y1 = a & b;`.

This looks like a program, but it is not one. When Quartus builds the chip (synthesis, from [Contamination delay and the critical path](#/m2-block-4)), it makes the same 20 gates as the five `assign` lines. No processor steps through the lines. The block only says what each output is, for every input, at every moment.

The slide's own advice: when `assign` is shorter, as it is here, use `assign`. `always_comb` pays off with `if` and `case`, which only work inside an always block.

```quiz
Quartus builds the `always_comb` version of `gates` above. Compared with the five-`assign` version from Lecture 3, what is on the chip?

- [x] The same 20 gates, all working at the same time.
- [ ] A tiny processor that runs the five lines in order. :: There is no processor. Synthesis turns the statements into gates, and those gates react to their inputs all the time.
- [ ] The 20 gates, plus memory to hold each output between runs. :: Every output is set every time the block runs, so nothing needs to be held. The outputs depend only on the inputs right now.
- [ ] Five gates, one after another, each feeding the next. :: No line uses another line's output. The five outputs are five separate groups of gates, side by side.

> `always_comb` describes combinational logic, so it builds the same gates as `assign`. "Runs again when an input changes" is how the *simulator* imitates gates. On the chip, the gates simply react, all at once.
```

```code
title: A 1-bit comparator in always_comb
lang: sv
hint: Three outputs, so three lines inside `begin ... end`. The starter has one.
hint: `gt` is 1 when `a` is 1 and `b` is 0. `lt` is the other way round.
hint: `gt = a & ~b;` and `lt = ~a & b;`
Write `cmp1` with one `always_comb` block. For 1-bit inputs `a` and `b`: `eq` is 1 when they are equal, `gt` when `a` is bigger, and `lt` when `a` is smaller. The starter has `eq` only, so the other outputs show `x`.

~~~starter
module cmp1(input logic a, b, output logic eq, gt, lt);
  always_comb
    begin
      eq = ~(a ^ b);
    end
endmodule
~~~
~~~check
logic a, b, eq, gt, lt;
cmp1 dut(.a(a), .b(b), .eq(eq), .gt(gt), .lt(lt));
initial begin
  for (int i = 0; i < 4; i++) begin
    {a, b} = i[1:0]; #1
    `CHECK($sformatf("a=%b b=%b: eq", a, b), eq, ~(a ^ b))
    `CHECK($sformatf("a=%b b=%b: gt", a, b), gt, a & ~b)
    `CHECK($sformatf("a=%b b=%b: lt", a, b), lt, ~a & b)
  end
  $finish;
end
~~~
~~~solution
module cmp1(input logic a, b, output logic eq, gt, lt);
  always_comb
    begin
      eq = ~(a ^ b);
      gt = a & ~b;
      lt = ~a & b;
    end
endmodule
~~~
```

## Step 2: if and else

`if` and `else` are only allowed inside an always block (Lecture 7). Outside one, the compiler rejects them. Here is the 2:1 mux from [Multiplexers](#/m2-block-1), written with `if`:

```systemverilog
module mux2(input logic s, d0, d1, output logic y);
  always_comb
    if (s) y = d1;
    else   y = d0;
endmodule
```

Trace it with `s = 1`, `d0 = 1`, `d1 = 0`: `s` is 1, so `y = d1`, and `y` is 0. Now `d0` changes to 0. It is an input the block reads, so the block runs again, and `s` still picks `d1`.

In software, an `if` chooses which line runs, and the other line does nothing. In hardware, `d0` and `d1` are both wires carrying a voltage all the time. The `if` becomes a **mux** with `s` on its select. So `if (s) y = d1; else y = d0;` builds the same circuit as `assign y = s ? d1 : d0;`.

The condition can be any 1-bit expression, such as `a > b` from [Logic levels and the forbidden zone](#/m1-volt-1). If a branch needs more than one statement, wrap them in `begin ... end`:

```systemverilog
if (s) begin
  y = d1;
  z = 1'b1;
end else begin
  y = d0;
  z = 1'b0;
end
```

```code
title: The 4-bit mux with if
lang: sv
hint: Only the condition and two branches are missing. The buses are 4 bits, but the `if` looks the same as in `mux2`.
hint: `if (s)` picks `d1`. `else` picks `d0`.
hint: `if (s) y = d1; else y = d0;`
Rewrite `mux2_4` from [Multiplexers](#/m2-block-1) with `if` and `else` inside `always_comb`: when `s` is 0, `y` is `d0`, and when `s` is 1, `y` is `d1`. The starter always gives `d0`.

~~~starter
module mux2_4(input logic s, input logic [3:0] d0, d1,
              output logic [3:0] y);
  always_comb
    y = d0;
endmodule
~~~
~~~check
logic s; logic [3:0] d0, d1, y;
mux2_4 dut(.s(s), .d0(d0), .d1(d1), .y(y));
initial begin
  d0 = 4'b0110; d1 = 4'b1010;
  s = 0; #1 `CHECK("s=0 d0=0110 d1=1010", y, 4'b0110)
  s = 1; #1 `CHECK("s=1 d0=0110 d1=1010", y, 4'b1010)
  d1 = 4'b0001; #1 `CHECK("s=1, then d1 changes to 0001", y, 4'b0001)
  s = 0; d0 = 4'b1111; #1 `CHECK("s=0 d0=1111 d1=0001", y, 4'b1111)
  $finish;
end
~~~
~~~solution
module mux2_4(input logic s, input logic [3:0] d0, d1,
              output logic [3:0] y);
  always_comb
    if (s) y = d1;
    else   y = d0;
endmodule
~~~
```

```quiz
What hardware does this build?

~~~systemverilog
always_comb
  if (a > b) m = a;
  else       m = b;
~~~

- [x] A comparator whose output drives the select of a mux.
- [ ] A circuit that compares first, then copies a moment later. :: There are no "first" and "later" steps. The comparator and the mux are both there and both work all the time. The only wait is the gates' own delay.
- [ ] Only the gates for whichever branch is true right now. :: The chip is built once, before any inputs arrive. It must handle both cases, so both paths are built.
- [ ] A memory that holds `m` until `a > b` changes. :: Both branches set `m`, so `m` always depends only on `a` and `b` right now. Nothing needs to be held.

> The condition `a > b` becomes a comparator: a circuit with one output bit. That bit drives the select of a mux whose inputs are `a` and `b`. Both data wires are always there. The `if` only decides which one reaches `m`. This module outputs the bigger of the two numbers.
```

## Step 3: Why not plain `always`?

Older code writes `always @(a, b)` instead of `always_comb`. `@( )` means "wait until one of these signals changes, then run the block". The list is called the **sensitivity list**, and you must list every input the block reads. Forget one, and things go wrong.

From DDCA Exercise 4.50: "The following SystemVerilog modules show errors that the authors have seen students make in the laboratory. Explain the error in each module and show how to fix it." Part (b):

```systemverilog
module gates(input  logic [3:0] a, b,
             output logic [3:0] y1, y2, y3, y4, y5);
  always @(a)
    begin
      y1 = a & b;
      y2 = a | b;
      y3 = a ^ b;
      y4 = ~(a & b);
      y5 = ~(a | b);
    end
endmodule
```

Trace it. Start with `a = 1100`, `b = 1010`: `a` changed, so the block runs and `y1 = 1000`. Now only `b` changes, to `1111`. The block waits for `a` only, so it does not run. `y1` stays `1000`, but `a & b` is now `1100`. The simulated circuit is holding an old answer, which real gates never do. Lecture 7 says a missing signal can build wrong logic, even memory. DDCA adds that some synthesis tools build the correct gates anyway. Then the chip and the simulation you tested do different things.

`always_comb` builds the list itself, from every signal the block reads, so you cannot forget one. It also promises "no memory". Lecture 7 says that if your code ever needs memory, Quartus stops with an error instead of building it (the next lesson shows how that happens). The instructor also warns that if you use plain `always` for logic, there is "about a 40% chance you're going to get it wrong", and he will mark it wrong on a test. Use `always_comb`.

```quiz
In Exercise 4.50(b) above, `a = 4'b1100` and `b = 4'b1010`, and the outputs have settled. Then `b` changes to `4'b0000` and `a` stays the same. What does the simulator show for `y2` (the OR)?

- [ ] `1100`, the new value of `a | b` :: That is what real OR gates would give. But the block only runs when `a` changes, and `a` did not change.
- [x] `1110`, the same as before `b` changed.
- [ ] `xxxx`, since the block did not run this time :: The block ran before, when `a` was set, so `y2` has a value. Not running leaves the old value in place.
- [ ] `0000`, since a block that does not run outputs 0 :: Nothing resets the outputs. They keep whatever the last run set.

> Before the change, `y2 = 1100 | 1010 = 1110`. Only `b` changes, and `b` is not in `@(a)`, so the block does not run again and `y2` stays `1110`. Real OR gates would show `1100 | 0000 = 1100`. The simulation no longer matches the hardware.
```

```code
title: From DDCA Exercise 4.50(b): fix the sensitivity list
lang: sv
hint: Run the starter first. The rows that change only `b` fail, because the outputs keep their old values.
hint: Replace `always @(a)` with the block that builds its own sensitivity list.
hint: `always_comb` in place of `always @(a)`. Keep the `begin ... end` and the five lines.
This is Exercise 4.50(b) as printed. Fix it so every output follows both inputs. The check changes `b` on its own, then `a` on its own, and expects the outputs to follow.

~~~starter
module gates(input  logic [3:0] a, b,
             output logic [3:0] y1, y2, y3, y4, y5);
  always @(a)
    begin
      y1 = a & b;
      y2 = a | b;
      y3 = a ^ b;
      y4 = ~(a & b);
      y5 = ~(a | b);
    end
endmodule
~~~
~~~check
logic [3:0] a, b, y1, y2, y3, y4, y5;
gates dut(.a(a), .b(b), .y1(y1), .y2(y2), .y3(y3), .y4(y4), .y5(y5));
initial begin
  a = 4'b1100; b = 4'b1010; #1
  `CHECK("a=1100 b=1010: y1", y1, 4'b1000)
  b = 4'b0000; #1
  `CHECK("then only b changes to 0000: y1 (AND)", y1, 4'b0000)
  `CHECK("then only b changes to 0000: y2 (OR)", y2, 4'b1100)
  b = 4'b0011; #1
  `CHECK("then only b changes to 0011: y3 (XOR)", y3, 4'b1111)
  `CHECK("then only b changes to 0011: y4 (NAND)", y4, 4'b1111)
  `CHECK("then only b changes to 0011: y5 (NOR)", y5, 4'b0000)
  a = 4'b0101; #1
  `CHECK("then only a changes to 0101: y1 (AND)", y1, 4'b0001)
  $finish;
end
~~~
~~~solution
module gates(input  logic [3:0] a, b,
             output logic [3:0] y1, y2, y3, y4, y5);
  always_comb
    begin
      y1 = a & b;
      y2 = a | b;
      y3 = a ^ b;
      y4 = ~(a & b);
      y5 = ~(a | b);
    end
endmodule
~~~
```

## Step 4: Top to bottom: a default first, then override

Each time the block runs, its statements run **in order**, top to bottom. If one output is set twice, the later value is the one that leaves the block. That gives a useful pattern: set a default first, then override it when a condition holds.

```systemverilog
always_comb begin
  y = 4'b0000;        // default
  if (en) y = a;      // override when en is 1
end
```

Trace it with `a = 0110`:

- `en = 0`: `y = 0000`, the `if` is false, so `y` leaves the block as `0000`.
- `en = 1`: `y = 0000`, then `y = 0110`. Only the final value, `0110`, leaves the block.

On the chip there is no in-between moment at all. The hardware is a mux again: `a` on one input, `0000` on the other, and `en` on the select.

Compare this with [Two drivers on one wire](#/m2-gates-3): two `assign`s on one `logic` is an error, because two gates would fight over the wire. Here there is still one driver, the block, and the order of the lines decides the answer. So order matters inside `always_comb`, while `assign` lines can go in any order.

```code
title: Clamp to 9
lang: sv
hint: Start with the default: `y` is just `a`.
hint: Then override when `a` is too big: `if (a > 4'd9)`.
hint: `y = a;` then `if (a > 4'd9) y = 4'd9;`
A single display digit can only show 0 to 9. Write `clamp9`: `y` is `a` when `a` is 9 or less, and `9` when `a` is bigger. Use a default line, then an `if` that overrides it. The check tries all 16 values of `a`.

~~~starter
module clamp9(input logic [3:0] a, output logic [3:0] y);
  always_comb begin
    y = a;
  end
endmodule
~~~
~~~check
logic [3:0] a, y;
clamp9 dut(.a(a), .y(y));
initial begin
  for (int i = 0; i < 16; i++) begin
    a = i[3:0]; #1
    `CHECK($sformatf("a=%0d", a), y, (a > 4'd9) ? 4'd9 : a)
  end
  $finish;
end
~~~
~~~solution
module clamp9(input logic [3:0] a, output logic [3:0] y);
  always_comb begin
    y = a;
    if (a > 4'd9) y = 4'd9;
  end
endmodule
~~~
```

```quiz
Someone writes the clamp with the two lines swapped:

~~~systemverilog
always_comb begin
  if (a > 4'd9) y = 4'd9;
  y = a;
end
~~~

What does `y` show when `a = 12`?

- [ ] `9`, because the `if` matches and sets `y` to 9 :: The `if` does set `y` to 9, but the next line runs after it and sets `y` to `a`. The last value set is what leaves the block.
- [x] `12`, because `y = a` runs last and wins.
- [ ] `x`, because `y` is set twice in one block :: Setting one output twice inside `always_comb` is allowed. It is two `assign`s on one `logic` that is an error.
- [ ] `9` and then `12`, a short glitch on the wire :: There are no steps on the chip, just a mux. Only the final value leaves the block.

> Inside `always_comb`, the lines run in order and the last value set wins. With `y = a;` last, the clamp never shows. The default must come first, then the override. With two `assign` lines the order would not matter. Inside `always_comb` it does.
```

## Step 5: Put it together: which alarm wins

An `if` can have an `else if`: a second test that is only tried when the first one is false. A chain picks the **first** true condition, so the order is a priority:

```systemverilog
if (fast)      speed = 2'd3;   // checked first
else if (slow) speed = 2'd1;   // only if fast is 0
else           speed = 2'd0;   // neither
```

With `fast = 1` and `slow = 1`, `speed` is 3: the first test is true, so the others are never reached. In hardware this is a chain of muxes, with the first test's mux nearest the output.

The final `else` matters. It makes sure every input combination sets `speed`. The next lesson shows what happens without it.

```code
title: Which alarm wins
lang: sv
hint: Use one `if`, two `else if`s and an `else`, in order: fire, smoke, door.
hint: For `siren`, set a default of `1'b0` first, then set it to 1 in the fire and smoke branches. Or give every branch its own `siren` line.
hint: `if (fire) begin code = 2'd3; siren = 1'b1; end else if (smoke) begin code = 2'd2; siren = 1'b1; end else if (door) code = 2'd1; else code = 2'd0;` with `siren = 1'b0;` at the top.
A building panel has three sensors: `fire`, `smoke` and `door`. Write `alarm`:

- `code` names the most urgent sensor that is on: fire is 3, smoke is 2, door is 1, and none is 0.
- `siren` is 1 when the most urgent alarm is fire or smoke. An open door alone only shows on the panel.

The check tries all 8 input rows.

~~~starter
module alarm(input logic fire, smoke, door,
             output logic [1:0] code, output logic siren);
  always_comb begin
    siren = 1'b0;
    if (door) code = 2'd1;
    else      code = 2'd0;
  end
endmodule
~~~
~~~check
logic fire, smoke, door, siren; logic [1:0] code;
alarm dut(.fire(fire), .smoke(smoke), .door(door), .code(code), .siren(siren));
logic [1:0] ec;
initial begin
  for (int i = 0; i < 8; i++) begin
    {fire, smoke, door} = i[2:0]; #1
    ec = fire ? 2'd3 : smoke ? 2'd2 : door ? 2'd1 : 2'd0;
    `CHECK($sformatf("fire=%b smoke=%b door=%b: code", fire, smoke, door), code, ec)
    `CHECK($sformatf("fire=%b smoke=%b door=%b: siren", fire, smoke, door), siren, fire | smoke)
  end
  {fire, smoke, door} = 3'b000; #1
  `CHECK("back to fire=0 smoke=0 door=0: code", code, 2'd0)
  `CHECK("back to fire=0 smoke=0 door=0: siren", siren, 1'b0)
  $finish;
end
~~~
~~~solution
module alarm(input logic fire, smoke, door,
             output logic [1:0] code, output logic siren);
  always_comb begin
    siren = 1'b0;
    if (fire) begin
      code = 2'd3;
      siren = 1'b1;
    end else if (smoke) begin
      code = 2'd2;
      siren = 1'b1;
    end else if (door)
      code = 2'd1;
    else
      code = 2'd0;
  end
endmodule
~~~
```

```quiz
In your `alarm`, you move the `door` test to the top of the chain, above `fire`. Fire and the door are both on. What does `code` show?

- [x] `1`, since the door test is now first and it is true.
- [ ] `3`, since fire is still the most urgent sensor :: The chain does not know which is "most urgent". It takes the first true test, and the door test now comes first.
- [ ] `3` then `1`, as each test runs in turn :: Only the final value leaves the block, and in hardware the chain of muxes settles to one answer.
- [ ] `x`, since two tests are true at once :: Two true conditions are fine. The chain takes the first one and never looks at the rest.

> An `if` / `else if` chain is a priority: the first true test wins, whatever comes after. That is why the order of the tests is part of the design. Here fire would be hidden behind an open door, which is a real bug.
```

## Recap

- `always_comb begin ... end` describes combinational logic as statements with `=`. It builds the same gates as `assign`. The simulator reruns it whenever an input it reads changes.
- `if` and `else` only work inside an always block. An `if` / `else` becomes a mux, and both branches are built.
- Never use plain `always @(...)` for logic: a missing signal in the list makes the simulation hold old values. `always_comb` builds the list itself.
- Inside `always_comb`, lines run in order and the last value set wins. Set a default first, then override it.
- An `else if` chain is a priority: the first true test wins. End it with an `else`.
