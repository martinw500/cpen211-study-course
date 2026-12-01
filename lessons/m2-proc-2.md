# case statements and inferred latches

```video
Kem8Stb3dcc | Verilog Tutorial 8 -- if-else and case statement · EDA Playground · 15 min
```

By the end of this lesson you can write a truth table as a `case` statement inside `always_comb`, and explain why a missing `default` or `else` builds memory you never asked for.

The video uses Verilog. If it writes `always @(*)` or `reg`, read them as `always_comb` and `logic`, as in [always_comb and if](#/m2-proc-1).

## Step 1: case is a truth table in code

A **7-segment display** is seven LEDs, called `a` to `g`, arranged to draw a digit:

```text
  aaa
 f   b
 f   b
  ggg
 e   c
 e   c
  ddd
```

Lecture 7 (and DDCA's HDL Example 4.24) drives one with a `case` statement. Here a 1 lights a segment, and the bits are in the order `abc_defg`: bit 6 is `a`, bit 0 is `g`. (The slide's comment says `gfe_dcba`, but its patterns are `abc_defg`. Look at the 7, `111_0000`: in `abc_defg` order it lights `a`, `b` and `c`, which draws a 7. In `gfe_dcba` order it would light `g`, `f` and `e`, which is not a digit.)

```systemverilog
module sevenseg(input  logic [3:0] data,
                output logic [6:0] segments);
  always_comb
    case (data)
      0: segments = 7'b111_1110;
      1: segments = 7'b011_0000;
      2: segments = 7'b110_1101;
      3: segments = 7'b111_1001;
      4: segments = 7'b011_0011;
      5: segments = 7'b101_1011;
      6: segments = 7'b101_1111;
      7: segments = 7'b111_0000;
      8: segments = 7'b111_1111;
      9: segments = 7'b111_0011;
      default: segments = 7'b000_0000;   // required
    endcase
endmodule
```

- `case (data)` compares `data` with each **label** in turn: `0`, `1`, and so on. The labels here are decimal numbers. `4'b0011` would mean the same as `3`.
- The first label that matches runs its statement. `default:` runs when no label matches, here for 10 to 15.
- `endcase` closes it. Like `if`, `case` only works inside an always block.

Trace `data = 4'b0100`: it matches the label `4`, so `segments = 011_0011`, which lights `b`, `c`, `f` and `g`: a 4.

On the chip, nothing searches through the labels. Synthesis builds the gates for a 16-row truth table, one output column per segment. The `case` is just an easy way to write that table.

```code
title: A 2:4 decoder with case
lang: sv
hint: One label per input value, 0 to 3, each with its own one-hot pattern.
hint: Input 2 lights bit 2 of `y`, so `2: y = 4'b0100;`.
hint: Add `2: y = 4'b0100;` and `3: y = 4'b1000;` above the `default`.
Write the 2:4 decoder from [Decoders](#/m2-block-3) as a `case`: output bit `y[a]` is 1 and the other three are 0. Keep the `default`. The starter has the first two labels.

~~~starter
module dec2to4(input logic [1:0] a, output logic [3:0] y);
  always_comb
    case (a)
      0: y = 4'b0001;
      1: y = 4'b0010;
      default: y = 4'b0000;
    endcase
endmodule
~~~
~~~check
logic [1:0] a; logic [3:0] y;
dec2to4 dut(.a(a), .y(y));
initial begin
  a = 2'd0; #1 `CHECK("a=0", y, 4'b0001)
  a = 2'd1; #1 `CHECK("a=1", y, 4'b0010)
  a = 2'd2; #1 `CHECK("a=2", y, 4'b0100)
  a = 2'd3; #1 `CHECK("a=3", y, 4'b1000)
  $finish;
end
~~~
~~~solution
module dec2to4(input logic [1:0] a, output logic [3:0] y);
  always_comb
    case (a)
      0: y = 4'b0001;
      1: y = 4'b0010;
      2: y = 4'b0100;
      3: y = 4'b1000;
      default: y = 4'b0000;
    endcase
endmodule
~~~
```

```quiz
In Lecture 7's `sevenseg`, `data` is `4'b1100` (12). What does the display show?

- [ ] A 2, since only the low bits `10` are used :: `case` compares all four bits of `data`. No label is 12, and none drops bits.
- [x] A blank display, from the `default` line.
- [ ] The digit from before, since no label matches 12 :: That is what would happen with no `default` (the next step). Here `default` sets `segments` to `000_0000`.
- [ ] An 8, since a pattern of all 1s is the closest match :: `case` never looks for a close match. A label matches exactly, or `default` runs.

> 12 is not one of the labels 0 to 9, so the `default` line runs and sets all seven bits to 0. With this active-high display, 0 means "off", so the display is blank.
```

## Step 2: What if no label matches?

Lecture 7's next slide says: "case statement implies combinational logic only if all possible input combinations described". Here is a bar-graph display with no `default`. It shows a level from 0 to 4 as a row of four lights:

```systemverilog
module bar(input logic [2:0] n, output logic [3:0] y);
  always_comb
    case (n)
      0: y = 4'b0000;
      1: y = 4'b0001;
      2: y = 4'b0011;
      3: y = 4'b0111;
      4: y = 4'b1111;
    endcase      // no default: 5, 6 and 7 are not listed
endmodule
```

Trace it. `n = 3`, so `y = 0111`. Now `n` changes to 6. No label matches, so no line sets `y`. In software, "nothing happens" sounds harmless. But `y` is four real wires, and each must sit at some voltage. The code says `y` was not changed, so it must still be `0111`. The circuit has to **remember** the last value.

Remembering needs memory. Synthesis adds a **latch**: a small loop of gates that holds a bit (Module 3 builds one). Memory that the tool adds because your code implied it is called an **inferred latch**.

That is a bug. The output now depends on the past, not only on the inputs, so this is no longer combinational logic. If `n` starts at 6, there is no past value at all, and the simulator shows `x`. Latches are also hard to time, and DDCA warns that not all tools handle them well. Lecture 7 says that with `always_comb`, Quartus stops with an "inferred latch" error. With plain `always`, it cannot tell you meant no memory, so it builds the latch without a word.

```quiz
In `bar` with no `default`, `n` takes the values 2, then 7, then 4, then 5, waiting after each. What is `y` at the end?

- [ ] `0000`, since no line sets `y` when `n` is 5 :: Nothing assigning `y` does not make it 0. It keeps the last value it was given.
- [ ] `xxxx`, since 5 has no label in the `case` :: `x` appears only when `y` has never been set. Here it was set when `n` was 4.
- [x] `1111`, the value from `n = 4`.
- [ ] `0011`, the value set by the first input, `n = 2` :: The 2 was replaced by 4. A 7 or a 5 leaves `y` alone, but a listed value updates it.

> 2 sets `y = 0011`. 7 is not listed, so `y` stays `0011`. 4 sets `y = 1111`. 5 is not listed, so `y` stays `1111`. The output depends on what happened before, which is memory: an inferred latch.
```

```quiz
Why doesn't synthesis just output `0000` for the unlisted values 5, 6 and 7, and skip the latch?

- [ ] It would, but only if the inputs 5 to 7 never happen :: Synthesis cannot know which inputs will happen. It builds a circuit for every input value.
- [x] The code says `y` keeps its value there, and synthesis builds what the code says.
- [ ] A 0 output would short the four LED wires to ground :: An output of 0 is an ordinary driven value, not a short. The problem is about what the code asks for.
- [ ] Unlisted values are don't cares, so it picks a latch to save gates :: A missing label is not a don't care. And a latch costs more hardware than plain gates, not less.

> Synthesis does not guess what you meant. An unlisted value runs no line, and "no line sets `y`" means "`y` stays as it was". The tool builds exactly that, which takes memory. If you want 0 there, write it: `default: y = 4'b0000;`.
```

## Step 3: See the latch, then remove it

Quartus would stop on the code above. This page's simulator (iverilog) does not report latches. It just simulates the memory. So checks on this page catch a latch by its behavior: they set a listed input first, then an unlisted one, and see whether the old value is still there.

Press Check on this block without changing it. The check is written to describe what the simulator actually does, so every row passes. Read the rows.

```code
title: Watch the latch
lang: sv
starter: passes
hint: Nothing to fix here. Read the row names: the output for 6 and 7 depends on what came before.
Press Check and read each row. This is `bar` from Step 2, with no `default`.

~~~starter
module bar(input logic [2:0] n, output logic [3:0] y);
  always_comb
    case (n)
      0: y = 4'b0000;
      1: y = 4'b0001;
      2: y = 4'b0011;
      3: y = 4'b0111;
      4: y = 4'b1111;
    endcase
endmodule
~~~
~~~check
logic [2:0] n; logic [3:0] y;
bar dut(.n(n), .y(y));
initial begin
  n = 3'd6; #1 `CHECK("n=6 first: never set, so x", y, 4'bxxxx)
  n = 3'd3; #1 `CHECK("n=3: 0111", y, 4'b0111)
  n = 3'd6; #1 `CHECK("n=6 after n=3: still 0111", y, 4'b0111)
  n = 3'd1; #1 `CHECK("n=1: 0001", y, 4'b0001)
  n = 3'd6; #1 `CHECK("n=6 after n=1: still 0001", y, 4'b0001)
  $finish;
end
~~~
~~~solution
module bar(input logic [2:0] n, output logic [3:0] y);
  always_comb
    case (n)
      0: y = 4'b0000;
      1: y = 4'b0001;
      2: y = 4'b0011;
      3: y = 4'b0111;
      4: y = 4'b1111;
    endcase
endmodule
~~~
```

The same input, 6, gave three different outputs. A combinational circuit can never do that. Its output depends only on the inputs right now.

The fix is one line: a `default` that says what to show for every unlisted value. Then every input sets `y`, and nothing needs remembering.

```code
title: Add the default
lang: sv
hint: Add one line before `endcase` for every value that has no label.
hint: The `default` should blank the bar: all four lights off.
hint: `default: y = 4'b0000;`
Make `bar` combinational: for `n` from 5 to 7 the bar shows nothing (`0000`). The check sets a listed value and then an unlisted one, so a latch fails here.

~~~starter
module bar(input logic [2:0] n, output logic [3:0] y);
  always_comb
    case (n)
      0: y = 4'b0000;
      1: y = 4'b0001;
      2: y = 4'b0011;
      3: y = 4'b0111;
      4: y = 4'b1111;
    endcase
endmodule
~~~
~~~check
logic [2:0] n; logic [3:0] y;
bar dut(.n(n), .y(y));
initial begin
  n = 3'd3; #1 `CHECK("n=3", y, 4'b0111)
  n = 3'd6; #1 `CHECK("n=6 right after n=3", y, 4'b0000)
  n = 3'd4; #1 `CHECK("n=4", y, 4'b1111)
  n = 3'd5; #1 `CHECK("n=5 right after n=4", y, 4'b0000)
  n = 3'd2; #1 `CHECK("n=2", y, 4'b0011)
  n = 3'd7; #1 `CHECK("n=7 right after n=2", y, 4'b0000)
  n = 3'd0; #1 `CHECK("n=0", y, 4'b0000)
  n = 3'd1; #1 `CHECK("n=1", y, 4'b0001)
  $finish;
end
~~~
~~~solution
module bar(input logic [2:0] n, output logic [3:0] y);
  always_comb
    case (n)
      0: y = 4'b0000;
      1: y = 4'b0001;
      2: y = 4'b0011;
      3: y = 4'b0111;
      4: y = 4'b1111;
      default: y = 4'b0000;
    endcase
endmodule
~~~
```

## Step 4: The same bug with if

A latch does not need a `case`. Any path through the block that leaves an output unset builds one.

From DDCA Exercise 4.50 ("Explain the error in each module and show how to fix it"), part (f):

```systemverilog
module priority(input  logic [3:0] a,
                output logic [3:0] y);
  always_comb
    if      (a[3]) y = 4'b1000;
    else if (a[2]) y = 4'b0100;
    else if (a[1]) y = 4'b0010;
    else if (a[0]) y = 4'b0001;
endmodule
```

(The code blocks below rename it `prio`: `priority` is a reserved word in SystemVerilog, so the simulator rejects it as a module name.) This is the priority circuit from [From an equation to a schematic](#/m2-gates-1). Trace `a = 0100`: the second test is true, so `y = 0100`. Now `a = 0000`: all four tests are false, and there is no final `else`, so nothing sets `y`. It keeps `0100`: an inferred latch.

There are two fixes, and both make every path set `y`:

- add a last line, `else y = 4'b0000;`, or
- put a default first, `y = 4'b0000;`, before the `if`, the pattern from [always_comb and if](#/m2-proc-1).

So the rule for `always_comb` is: **every output gets a value on every path.** End every `case` with a `default` and every `if` chain with an `else`, or start with a default line.

```quiz
In Exercise 4.50(f), which input leaves `y` unset, so the latch keeps an old value?

- [ ] `a = 4'b1111`, since all four tests are true at once :: The first test, `a[3]`, is true, so `y = 1000`. A true test always sets `y`.
- [ ] `a = 4'b0001`, since `a[0]` is tested last :: The last test is still a test. `a[0]` is 1, so `y = 0001`.
- [x] `a = 4'b0000`, where every test is false.
- [ ] None of them, since `always_comb` fills in a 0 :: `always_comb` does not fill anything in. In Quartus it stops with an error. In simulation `y` just keeps its old value.

> Only `0000` makes all four tests false. With no final `else`, no line runs, so `y` must remember its last value. Any input with at least one 1 reaches a branch that sets `y`.
```

```code
title: From DDCA Exercise 4.50(f): fix the latch
lang: sv
hint: Find the input where none of the four branches runs.
hint: For `a = 0000` the output should be `0000`. Add a branch for "none of the above", or set a default before the `if`.
hint: Add `else y = 4'b0000;` as the last line, or put `y = 4'b0000;` before the `if` inside `begin ... end`.
Fix Exercise 4.50(f) so that `y` is `0000` when no input is 1. The check sets an input that lights an output, then `0000`.

~~~starter
module prio(input  logic [3:0] a,
            output logic [3:0] y);
  always_comb
    if      (a[3]) y = 4'b1000;
    else if (a[2]) y = 4'b0100;
    else if (a[1]) y = 4'b0010;
    else if (a[0]) y = 4'b0001;
endmodule
~~~
~~~check
logic [3:0] a, y;
prio dut(.a(a), .y(y));
initial begin
  a = 4'b0110; #1 `CHECK("a=0110", y, 4'b0100)
  a = 4'b0000; #1 `CHECK("a=0000 right after a=0110", y, 4'b0000)
  a = 4'b1011; #1 `CHECK("a=1011", y, 4'b1000)
  a = 4'b0000; #1 `CHECK("a=0000 right after a=1011", y, 4'b0000)
  a = 4'b0001; #1 `CHECK("a=0001", y, 4'b0001)
  a = 4'b0011; #1 `CHECK("a=0011", y, 4'b0010)
  $finish;
end
~~~
~~~solution
module prio(input  logic [3:0] a,
            output logic [3:0] y);
  always_comb
    if      (a[3]) y = 4'b1000;
    else if (a[2]) y = 4'b0100;
    else if (a[1]) y = 4'b0010;
    else if (a[0]) y = 4'b0001;
    else           y = 4'b0000;
endmodule
~~~
```

## Step 5: Put it together: a HELP display

The 7-segment display on the DE10-Lite board (used in Lab 4) is **active-low**, as in [Don't cares](#/m2-kmap-3): a segment lights when its bit is **0**. Lab 4 also orders the bits `gfe_dcba`: bit 6 is `g` and bit 0 is `a`. So the digit 0 (every segment except `g`) is `7'b100_0000`, and a blank display is `7'b111_1111`.

Lab 4 notes that the display can show some letters too. This decoder spells HELP:

```text
 sel   letter   lit segments   segments (gfe_dcba, 0 = lit)
  0      H      b c e f g      000_1001
  1      E      a d e f g      000_0110
  2      L      d e f          100_0111
  3      P      a b e f g      000_1100
 4-7   blank    none           111_1111
```

The board also has a decimal point, `dp`, active-low too. A footnote in Lab 4 says, "for fun, make the dot turn ON when the input is ODD." That is one line, and an `assign` is the shortest way to write it (Lecture 7's advice from [always_comb and if](#/m2-proc-1)).

```code
title: HELP on one digit (based on Lab 4)
lang: sv
hint: One `case (sel)` with four labels and a `default`. Copy the patterns from the table.
hint: The `default` blanks the display: `7'b111_1111`. For `dp`, odd means bit 0 of `sel` is 1, and the dot lights on a 0.
hint: `3: segments = 7'b000_1100;` and `default: segments = 7'b111_1111;`, and `assign dp = ~sel[0];`
Write `help_disp`, based on the Lab 4 display decoder (a smaller cousin with letters, not the lab itself). Use the table above: `sel` from 0 to 3 shows H, E, L, P, and every other value blanks the display. The decimal point `dp` lights when `sel` is odd. Everything is active-low. The check sets a letter, then a blank value, so a missing `default` fails.

~~~starter
module help_disp(input  logic [2:0] sel,
                 output logic [6:0] segments,
                 output logic       dp);
  always_comb
    case (sel)
      0: segments = 7'b000_1001;
    endcase
  assign dp = sel[0];
endmodule
~~~
~~~check
logic [2:0] sel; logic [6:0] segments; logic dp;
help_disp dut(.sel(sel), .segments(segments), .dp(dp));
initial begin
  sel = 3'd0; #1 `CHECK("sel=0: H", segments, 7'b000_1001)
  sel = 3'd1; #1 `CHECK("sel=1: E", segments, 7'b000_0110)
  sel = 3'd2; #1 `CHECK("sel=2: L", segments, 7'b100_0111)
  sel = 3'd3; #1 `CHECK("sel=3: P", segments, 7'b000_1100)
  sel = 3'd5; #1 `CHECK("sel=5 right after P: blank", segments, 7'b111_1111)
  sel = 3'd0; #1 `CHECK("sel=0 again: H", segments, 7'b000_1001)
  sel = 3'd4; #1 `CHECK("sel=4 right after H: blank", segments, 7'b111_1111)
  sel = 3'd2; #1 `CHECK("sel=2 again: L", segments, 7'b100_0111)
  sel = 3'd7; #1 `CHECK("sel=7 right after L: blank", segments, 7'b111_1111)
  sel = 3'd6; #1 `CHECK("sel=6: blank", segments, 7'b111_1111)
  sel = 3'd1; #1 `CHECK("sel=1 (odd): dot lit", dp, 1'b0)
  sel = 3'd2; #1 `CHECK("sel=2 (even): dot off", dp, 1'b1)
  sel = 3'd7; #1 `CHECK("sel=7 (odd): dot lit", dp, 1'b0)
  $finish;
end
~~~
~~~solution
module help_disp(input  logic [2:0] sel,
                 output logic [6:0] segments,
                 output logic       dp);
  always_comb
    case (sel)
      0: segments = 7'b000_1001;   // H
      1: segments = 7'b000_0110;   // E
      2: segments = 7'b100_0111;   // L
      3: segments = 7'b000_1100;   // P
      default: segments = 7'b111_1111;   // blank
    endcase
  assign dp = ~sel[0];
endmodule
~~~
```

```quiz
A classmate's `help_disp` passes every row for `sel` from 0 to 3, but has no `default`. On the board, they set `sel` to 3 and then to 6. What does the display show, and what would Quartus have said?

- [ ] Blank. Active-low outputs rest at 1 when unset. :: Nothing sets the outputs to 1. With no `default`, `segments` keeps its last value, and that was P.
- [ ] An 8. Every bit floats to 0 when nothing sets it. :: The outputs are driven, not floating. A latch holds them at their last value.
- [x] Still P. Quartus would stop with a latch error.
- [ ] Still P. Quartus would build it with no message. :: That is what plain `always` does. With `always_comb`, Quartus refuses to build a latch and reports an error.

> No label matches 6, so nothing sets `segments`, and the latch keeps P on the display. Because the block says `always_comb`, Quartus checks that it is combinational and stops with an "inferred latch" error. That error is the reason to use `always_comb`: it turns a confusing bug into a message.
```

## Recap

- `case (x) label: statement; ... default: statement; endcase` is a truth table in code. The first matching label runs. It only works inside an always block.
- If some input reaches no line that sets an output, the output must remember its old value. That memory is an **inferred latch**, and it is a bug in combinational logic.
- Every output must get a value on every path: a `default` in every `case`, an `else` at the end of every `if` chain, or a default line first.
- With `always_comb`, Quartus stops with an "inferred latch" error. This page's simulator does not, so its checks set a listed input and then an unlisted one.
- Active-low outputs (like the DE10-Lite display) light on a 0, so "blank" is all 1s.
