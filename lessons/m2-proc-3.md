# casez and priority

By the end of this lesson you can write a priority circuit in a few lines with `casez`, using `?` for input bits that do not matter, and say which line wins when several patterns match.

## Step 1: Patterns with `?`

Recall the priority circuit from [From an equation to a schematic](#/m2-gates-1): four requests `a[3:0]`, and the output lights the highest one that is 1.

| a3 | a2 | a1 | a0 | y |  |
|---|---|---|---|---|---|
| 1 | x | x | x | 1000 | x = 0 or 1, it does not matter |
| 0 | 1 | x | x | 0100 |  |
| 0 | 0 | 1 | x | 0010 |  |
| 0 | 0 | 0 | 1 | 0001 |  |
| 0 | 0 | 0 | 0 | 0000 |  |

A plain `case` needs one label per input value: 16 lines, 8 of them giving `1000`. But the table has only five rows, because an `x` row covers many inputs at once. **`casez`** lets you write those rows directly. In its labels, a **`?`** means "this bit can be 0 or 1". Lecture 7's version:

```systemverilog
module priority_casez(input  logic [3:0] a,
                      output logic [3:0] y);
  always_comb
    casez (a)
      4'b1???: y = 4'b1000;   // ? = don't care
      4'b01??: y = 4'b0100;
      4'b001?: y = 4'b0010;
      4'b0001: y = 4'b0001;
      default: y = 4'b0000;
    endcase
endmodule
```

Trace `a = 0110`. The label `1???` needs bit 3 to be 1, and it is 0: no match. `01??` needs bits 3 and 2 to be `0` and `1`. They are, and bits 1 and 0 can be anything. It matches, so `y = 0100`.

Like `case`, `casez` takes the **first** label that matches, top to bottom. It is still a `case`, so keep the `default` (from [case statements and inferred latches](#/m2-proc-2)). And it must be `casez`: in a plain `case`, a `?` label never matches a real 0 or 1, so `1???` would never match `1000`.

```quiz
In `priority_casez`, you move the `4'b01??` line above the `4'b1???` line. What changes?

- [ ] `a = 1100` now gives `0100`, since `01??` is checked first :: `01??` needs bit 3 to be 0. In `1100` bit 3 is 1, so `01??` does not match, and `1???` still does.
- [x] Nothing. No input can match both labels.
- [ ] Every input with bit 3 set now gives `0000` :: Those inputs still match `1???`, which is still in the list. Moving a line does not remove it.
- [ ] The circuit gains a latch, since the labels are out of order :: A latch comes from an input that reaches no line. Every input still matches a line or the `default`.

> `1???` needs bit 3 = 1, and `01??` needs bit 3 = 0. No input can match both, so their order does not matter. In Lecture 7's version each label starts with a different number of 0s and then a 1, so no two labels overlap, and any order works.
```

```code
title: From Lecture 7 (Oct 1): priority with casez
lang: sv
hint: Each label has a run of 0s, then one 1, then `?`s for the bits below it.
hint: The two missing labels are `4'b001?` and `4'b0001`.
hint: `4'b001?: y = 4'b0010;` and `4'b0001: y = 4'b0001;`
Finish Lecture 7's `priority_casez`. The starter has the first two labels and the `default`. The check tries all 16 inputs against the equations from [From an equation to a schematic](#/m2-gates-1) and reports the first wrong row.

~~~starter
module priority_casez(input  logic [3:0] a,
                      output logic [3:0] y);
  always_comb
    casez (a)
      4'b1???: y = 4'b1000;
      4'b01??: y = 4'b0100;
      default: y = 4'b0000;
    endcase
endmodule
~~~
~~~check
logic [3:0] a, y, e;
priority_casez dut(.a(a), .y(y));
int bad = 0;
string first = "";
initial begin
  for (int i = 0; i < 16; i++) begin
    a = i[3:0]; #1
    e = {a[3], ~a[3] & a[2], ~a[3] & ~a[2] & a[1], ~a[3] & ~a[2] & ~a[1] & a[0]};
    if (y !== e) begin
      if (bad == 0) first = $sformatf("a=%b: expected y=%b, got %b", a, e, y);
      bad++;
    end
  end
  `CHECK_TRUE("all 16 rows", bad == 0, first)
  a = 4'b0011; #1 `CHECK("a=0011", y, 4'b0010)
  a = 4'b0001; #1 `CHECK("a=0001", y, 4'b0001)
  a = 4'b0000; #1 `CHECK("a=0000", y, 4'b0000)
  $finish;
end
~~~
~~~solution
module priority_casez(input  logic [3:0] a,
                      output logic [3:0] y);
  always_comb
    casez (a)
      4'b1???: y = 4'b1000;
      4'b01??: y = 4'b0100;
      4'b001?: y = 4'b0010;
      4'b0001: y = 4'b0001;
      default: y = 4'b0000;
    endcase
endmodule
~~~
```

## Step 2: `?` is about inputs, not outputs

[Don't cares](#/m2-kmap-3) also used an X, so it is easy to mix the two up. They are different.

- A **`?` in a `casez` label** is about the **inputs**. It says which input rows one line covers. `4'b01??` covers four rows: `0100`, `0101`, `0110`, `0111`. On all four, the output is set exactly, to `0100`.
- A **don't care** in a K-map is about the **output**. The input never happens, so you may choose 0 or 1 for the output, whichever makes the circles bigger.

A `?` never leaves an output undecided. Every input still gets one definite output from the first matching line.

`casez` is how real decoders read machine instructions: a few bits say what kind of instruction it is, and the other bits do not matter yet. Here is a toy one:

| op | kind |
|---|---|
| 0 ? ? ? | 1   (arithmetic) |
| 1 0 ? ? | 2   (load) |
| 1 1 0 ? | 3   (store) |
| 1 1 1 0 | 4   (branch) |
| 1 1 1 1 | 0   (not an instruction) |

The rows cover 8 + 4 + 2 + 1 + 1 = 16 values, so every `op` has exactly one kind.

```quiz
In `4'b01??: y = 4'b0100;`, what do the two `?` marks mean?

- [x] Bits 1 and 0 can be anything, and `y` is `0100` on all four.
- [ ] On those inputs the output is a don't care, so synthesis may pick any `y` :: That is an X in a K-map's output column. Here the output is written out: `0100`, fixed.
- [ ] The line matches only while bits 1 and 0 are undriven (`z`) :: In a `casez` label, `?` is a wildcard that matches 0, 1 or `z`. A real 0 or 1 matches it too.
- [ ] Bits 1 and 0 are ignored, so `y` keeps its old value for them :: Nothing is remembered. The line sets all four bits of `y` whenever it matches.

> A `?` widens the set of **inputs** a label matches. It says nothing loose about the output: the statement on that line sets `y` to one exact value. Don't cares are the other way round: a fixed input row whose **output** you may choose.
```

```code
title: A toy instruction decoder
lang: sv
hint: Write the table as five lines: four `casez` labels with `?`, then a `default`.
hint: The labels are `4'b0???`, `4'b10??`, `4'b110?` and `4'b1110`. `1111` is left for the `default`.
hint: `4'b110?: kind = 3'd3;` `4'b1110: kind = 3'd4;` `default: kind = 3'd0;`
Write `idec` from the table above with `casez`. The starter has the first label only. The check tries all 16 values of `op`, then `op = 1111` right after a valid one, so a latch fails.

~~~starter
module idec(input logic [3:0] op, output logic [2:0] kind);
  always_comb
    casez (op)
      4'b0???: kind = 3'd1;
    endcase
endmodule
~~~
~~~check
logic [3:0] op; logic [2:0] kind, e;
idec dut(.op(op), .kind(kind));
initial begin
  for (int i = 0; i < 16; i++) begin
    op = i[3:0]; #1
    e = !op[3] ? 3'd1 : !op[2] ? 3'd2 : !op[1] ? 3'd3 : !op[0] ? 3'd4 : 3'd0;
    `CHECK($sformatf("op=%b", op), kind, e)
  end
  op = 4'b1101; #1 `CHECK("op=1101", kind, 3'd3)
  op = 4'b1111; #1 `CHECK("op=1111 right after 1101", kind, 3'd0)
  $finish;
end
~~~
~~~solution
module idec(input logic [3:0] op, output logic [2:0] kind);
  always_comb
    casez (op)
      4'b0???: kind = 3'd1;
      4'b10??: kind = 3'd2;
      4'b110?: kind = 3'd3;
      4'b1110: kind = 3'd4;
      default: kind = 3'd0;
    endcase
endmodule
~~~
```

## Step 3: When labels overlap, order decides

The labels so far never overlap, so their order did not matter. You can also write the priority circuit with labels that **do** overlap:

```systemverilog
casez (a)
  4'b1???: y = 4'b1000;
  4'b?1??: y = 4'b0100;
  4'b??1?: y = 4'b0010;
  4'b???1: y = 4'b0001;
  default: y = 4'b0000;
endcase
```

`a = 1100` matches both `1???` and `?1??`. The first match wins, so `y = 1000`, which is right. `?1??` is only reached when bit 3 is 0. That is exactly "a2 wins only if a3 is 0", so the order of the lines does the work of the `0`s in the Lecture 7 labels.

In hardware, this is the same idea as the `else if` chain from [always_comb and if](#/m2-proc-1): the line nearest the top has the highest priority. Shorter labels, but now moving a line changes the circuit.

```quiz
In the overlapping version above, you move `4'b???1: y = 4'b0001;` to the top. What is `y` for `a = 0101`?

- [ ] `0100`, since `a2` is still the highest 1 :: That is what a priority circuit should give. But the lines are tried in order, and `???1` is now first.
- [x] `0001`, since `???1` matches first now.
- [ ] `0101`, since two labels match and both outputs are set :: Only the first matching line runs. The other matching labels are never reached.
- [ ] `0000`, since overlapping labels cancel each other out :: Overlap is allowed. The first match wins, and nothing cancels.

> `0101` has bit 0 set, so `???1` matches, and it is now the first line, so `y = 0001`. With overlapping labels, the line order is the priority. Lecture 7's labels spell out the 0s, so they are safe in any order.
```

```code
title: Lowest request wins
lang: sv
hint: Now `a[0]` is the most important input, so its label goes first.
hint: Use overlapping labels: `4'b???1` first, then `4'b??1?`, and so on. Order does the work.
hint: `4'b???1: y = 4'b0001;` `4'b??1?: y = 4'b0010;` `4'b?1??: y = 4'b0100;` `4'b1???: y = 4'b1000;` then the `default`.
Write `lowfirst`: the same idea, but the **lowest**-numbered request wins. For `a = 0110`, `y = 0010`. No input gives `0000`. Use `casez`. The check tries all 16 inputs.

~~~starter
module lowfirst(input  logic [3:0] a,
                output logic [3:0] y);
  always_comb
    casez (a)
      4'b1???: y = 4'b1000;
      4'b?1??: y = 4'b0100;
      4'b??1?: y = 4'b0010;
      4'b???1: y = 4'b0001;
      default: y = 4'b0000;
    endcase
endmodule
~~~
~~~check
logic [3:0] a, y, e;
lowfirst dut(.a(a), .y(y));
int bad = 0;
string first = "";
initial begin
  for (int i = 0; i < 16; i++) begin
    a = i[3:0]; #1
    e = a & (~a + 4'd1);   // keeps only the lowest 1
    if (y !== e) begin
      if (bad == 0) first = $sformatf("a=%b: expected y=%b, got %b", a, e, y);
      bad++;
    end
  end
  `CHECK_TRUE("all 16 rows", bad == 0, first)
  a = 4'b0110; #1 `CHECK("a=0110", y, 4'b0010)
  a = 4'b1111; #1 `CHECK("a=1111", y, 4'b0001)
  a = 4'b0000; #1 `CHECK("a=0000", y, 4'b0000)
  $finish;
end
~~~
~~~solution
module lowfirst(input  logic [3:0] a,
                output logic [3:0] y);
  always_comb
    casez (a)
      4'b???1: y = 4'b0001;
      4'b??1?: y = 4'b0010;
      4'b?1??: y = 4'b0100;
      4'b1???: y = 4'b1000;
      default: y = 4'b0000;
    endcase
endmodule
~~~
```

## Step 4: Put it together: the top two requests

From DDCA Exercise 4.21: "Write an HDL module that implements the modified priority encoder from Exercise 2.37." Exercise 2.37 describes it: "Design a modified priority encoder (see Exercise 2.36) that receives an 8-bit input, A7:0, and produces two 3-bit outputs, Y2:0 and Z2:0. Y indicates the most significant bit of the input that is TRUE. Z indicates the second most significant bit of the input that is TRUE. Y should be 0 if none of the inputs are TRUE. Z should be 0 if no more than one of the inputs is TRUE."

So `y` and `z` are bit **numbers**, not one-hot. For `a = 0010_0100`, the 1s are bits 5 and 2, so `y = 5` and `z = 2`.

The plan has three pieces, in order:

1. A priority encoder finds `y`: a `casez` with labels from `8'b1???????` (7) down to `8'b0000001?` (1), and a `default` of 0.
2. A mask clears bit `y` from `a`: `rest = a & ~(8'b1 << y);`. `8'b1 << y` has a single 1, in bit `y` ([Decoders](#/m2-block-3)). Flip it and AND it with `a` to clear that one bit ([masks](#/m2-gates-4)). For `0010_0100`, the mask is `1101_1111`, so `rest = 0000_0100`.
3. The same encoder, run on `rest`, finds `z`: the top 1 that is left.

The lines run top to bottom, so piece 2 can use the `y` that piece 1 just set. DDCA's own solution lists every pair of bits for `z` instead. The mask lets you reuse the same 8 labels.

```quiz
Trace the plan for `a = 8'b0100_1010`. What is `rest`? Type the 8 bits.

= 00001010
= 0000_1010
hint: First find `y`: the highest 1 in `0100_1010` is bit 6.
hint: `8'b1 << 6` is `0100_0000`, so the mask `~(8'b1 << 6)` is `1011_1111`. AND it with `a`.

> The top 1 is bit 6, so `y = 6`. The mask has a 0 only in bit 6, so `rest = 0100_1010 & 1011_1111 = 0000_1010`. The highest 1 left in `rest` is bit 3, so `z = 3`.
```

```code
title: From DDCA Exercise 4.21: the modified priority encoder
lang: sv
hint: Finish the first `casez`: one label per bit position, from `8'b1???????` (7) down to `8'b0000001?` (1). The `default` covers both `0000_0001` and `0000_0000`, which give 0.
hint: The second `casez` is the same eight lines, but it looks at `rest` and sets `z`.
hint: `8'b0001????: y = 3'd4;` ... `8'b0000001?: y = 3'd1;` then `casez (rest)` with `8'b1???????: z = 3'd7;` ... `default: z = 3'd0;`
Write `priority_encoder2` as planned above. The starter has steps 1 and 2 begun. The check tries all 256 inputs and reports the first wrong one.

~~~starter
module priority_encoder2(input  logic [7:0] a,
                         output logic [2:0] y, z);
  logic [7:0] rest;
  always_comb begin
    casez (a)
      8'b1???????: y = 3'd7;
      8'b01??????: y = 3'd6;
      8'b001?????: y = 3'd5;
      default:     y = 3'd0;
    endcase
    rest = a & ~(8'b1 << y);
    z = 3'd0;
  end
endmodule
~~~
~~~check
logic [7:0] a, rest_ref; logic [2:0] y, z, ey, ez;
priority_encoder2 dut(.a(a), .y(y), .z(z));
int bad = 0, found;
string first = "";
initial begin
  for (int i = 0; i < 256; i++) begin
    a = i[7:0]; #1
    ey = 0; ez = 0; found = 0;
    for (int k = 7; k >= 0; k--)
      if (a[k]) begin
        if (found == 0) ey = k;
        else if (found == 1) ez = k;
        found++;
      end
    if (y !== ey || z !== ez) begin
      if (bad == 0) first = $sformatf("a=%b: expected y=%0d z=%0d, got y=%0d z=%0d", a, ey, ez, y, z);
      bad++;
    end
  end
  `CHECK_TRUE("all 256 inputs", bad == 0, first)
  a = 8'b0010_0100; #1 `CHECK("a=0010_0100: y", y, 3'd5)
  a = 8'b0010_0100; #1 `CHECK("a=0010_0100: z", z, 3'd2)
  a = 8'b1111_1111; #1 `CHECK("a=1111_1111: z", z, 3'd6)
  a = 8'b0000_1000; #1 `CHECK("a=0000_1000 (one 1): z", z, 3'd0)
  a = 8'b0000_0000; #1 `CHECK("a=0000_0000 right after: y", y, 3'd0)
  $finish;
end
~~~
~~~solution
module priority_encoder2(input  logic [7:0] a,
                         output logic [2:0] y, z);
  logic [7:0] rest;
  always_comb begin
    casez (a)
      8'b1???????: y = 3'd7;
      8'b01??????: y = 3'd6;
      8'b001?????: y = 3'd5;
      8'b0001????: y = 3'd4;
      8'b00001???: y = 3'd3;
      8'b000001??: y = 3'd2;
      8'b0000001?: y = 3'd1;
      default:     y = 3'd0;
    endcase
    rest = a & ~(8'b1 << y);
    casez (rest)
      8'b1???????: z = 3'd7;
      8'b01??????: z = 3'd6;
      8'b001?????: z = 3'd5;
      8'b0001????: z = 3'd4;
      8'b00001???: z = 3'd3;
      8'b000001??: z = 3'd2;
      8'b0000001?: z = 3'd1;
      default:     z = 3'd0;
    endcase
  end
endmodule
~~~
```

## Recap

- In a `casez` label, `?` means "this input bit can be 0 or 1", so one line covers many input rows. A plain `case` treats `?` differently, so use `casez`.
- The first matching label wins. If no two labels can match the same input, order does not matter. If they overlap, the order is the priority, like an `else if` chain.
- `?` is about inputs. A K-map don't care is about outputs. A `casez` line always sets its output exactly.
- Keep a `default` in every `casez`, as in every `case`.
- Lines in `always_comb` run in order, so a later step (a mask) can use a value an earlier step (a priority encoder) just set.
