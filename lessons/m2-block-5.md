# Glitches

```video
szzCfM6xowk | 14.20. Static hazards in logic equations · Electron Tube · 10 min
```

By the end of this lesson you can explain why one input change can make an output briefly flip and flip back, find the risky change on a K-map, and remove the glitch with one extra product.

## Step 1: An output that blinks

A circuit's output should go from the old value to the new one and stay there. Sometimes it does not. If an input change reaches the output along two paths with different delays, the output can flip to the wrong value for a moment and then come back. This brief false pulse is called a **glitch**. (Textbooks also call the risk a **hazard**.)

Take `Y = A'B' + BC`. Hold `A = 0` and `C = 1`. Then:

- `B = 1`: `Y = BC = 1`.
- `B = 0`: `Y = A'B' = 1`.

So `Y` should stay at 1 when `B` falls. But the two products turn on and off by different routes. Here are the gate delays. The inverters take 3 time units, each AND takes 2, and the OR takes 1:

```figure
circuit
Each gate's delay is under it. Click an input to try the steady values.
in a b=1 c=1
na = NOT a {delay 3}
nb = NOT b {delay 3}
n1 = AND na nb {delay 2}
n2 = AND b c {delay 2}
y = OR n1 n2 {delay 1}
out y
```

Trace `B` falling at time 1:

```figure
wave
B falls at 1. Click anywhere to read every wire at that moment.
axis 0 1
b: 1*1 0*8
nb: 0*4 1*5
n2: 1*3 0*6
n1: 0*6 1*3
y: 1*4 0*3 1*2
shade 4 7 glitch
```

- `nb` rises at 1 + 3 = 4.
- `n2 = b AND c` falls at 1 + 2 = 3.
- `n1` rises at 4 + 2 = 6.
- `y` falls at 3 + 1 = 4 and rises again at 6 + 1 = 7.

The `BC` product turns off at time 3. The `A'B'` product only turns on at time 6, because its signal must pass through the slow inverter. For the time in between (3 to 6) both products are 0, so `Y` dips to 0. That dip is the glitch.

```quiz
In the trace above, `Y` is 1 before `B` falls and 1 at the end. What does `Y` do in between?

- [ ] It stays at 1 the whole time, because `Y` is 1 before and after. :: The final and starting values are the same, but that does not mean the output stayed there. The two product terms are 0 at the same time for a while.
- [x] It goes 1, then 0, then 1 again.
- [ ] It goes from 1 to 0 and stays at 0. :: It ends at 1, because `A'B'` is 1 once `nb` has risen and `n1` has risen.
- [ ] It becomes `x` for a while. :: Every signal always has a value 0 or 1 in this trace. There is a wrong value for a short time, not an unknown one.

> For a short time neither product is on, so the OR gives 0. `BC` has fallen, and `A'B'` has not risen yet. Then the slower path arrives and `Y` returns to 1.
```

Now build the circuit and have the simulator confirm the trace. The check lets `b` fall and records when `y` falls and rises again.

```code
title: Build the glitchy circuit
lang: sv
hint: Each gate gets its own delay: the NOTs are 3, the ANDs are 2 and the OR is 1.
hint: There are two inverters, `na` and `nb`, two ANDs, `n1` and `n2`, and one OR.
hint: `assign #3 na = ~a;` `assign #3 nb = ~b;` `assign #2 n1 = na & nb;` `assign #2 n2 = b & c;` `assign #1 y = n1 | n2;`
Write `glitchy` for `Y = A'B' + BC` with the gate delays above. The starter has the gates but no delays. The check makes `b` fall with `a = 0` and `c = 1`, and measures when `y` falls and rises.

~~~starter
module glitchy(input logic a, b, c, output logic y);
  logic na, nb, n1, n2;
  assign na = ~a;
  assign nb = ~b;
  assign n1 = na & nb;
  assign n2 = b & c;
  assign y = n1 | n2;
endmodule
~~~
~~~check
logic a, b, c, y;
integer t0, fall_t = 0, rise_t = 0;
glitchy dut(.a(a), .b(b), .c(c), .y(y));
always @(y) begin
  if (y === 1'b0) fall_t = $time;
  else if (y === 1'b1) rise_t = $time;
end
initial begin
  a = 0; c = 1; b = 1; #50;
  t0 = $time; b = 0;
  #30;
  `CHECK("y falls 3 after b falls", fall_t - t0, 3)
  `CHECK("y rises again 6 after b falls", rise_t - t0, 6)
  `CHECK("y ends at 1", y, 1'b1)
  $finish;
end
~~~
~~~solution
module glitchy(input logic a, b, c, output logic y);
  logic na, nb, n1, n2;
  assign #3 na = ~a;
  assign #3 nb = ~b;
  assign #2 n1 = na & nb;
  assign #2 n2 = b & c;
  assign #1 y = n1 | n2;
endmodule
~~~
```

## Step 2: Count the changes

A glitch is an extra pair of changes. To detect one in a check, count how many times `y` changes. In a testbench, `always @(y) changes = changes + 1;` runs once every time `y` changes. A clean transition from 1 to 1 gives 0 changes. A glitch gives 2: down and up again.

The next block already passes. Press Check and read the two rows. They show something else: the glitch happens for `B` falling, but not for `B` rising.

```code
title: Count the glitches
lang: sv
starter: passes
hint: Press Check. Both rows should pass, because the check expects 2 changes and then 0.
Press Check. When `b` falls, `y` changes twice (the glitch). When `b` rises again, `y` stays at 1.

~~~starter
module glitchy(input logic a, b, c, output logic y);
  logic na, nb, n1, n2;
  assign #3 na = ~a;
  assign #3 nb = ~b;
  assign #2 n1 = na & nb;
  assign #2 n2 = b & c;
  assign #1 y = n1 | n2;
endmodule
~~~
~~~check
logic a, b, c, y;
integer changes = 0;
glitchy dut(.a(a), .b(b), .c(c), .y(y));
always @(y) changes = changes + 1;
initial begin
  a = 0; c = 1; b = 1; #50;
  changes = 0; b = 0; #50;
  `CHECK("b falls: y changes twice (a glitch)", changes, 2)
  `CHECK("y ends at 1", y, 1'b1)
  changes = 0; b = 1; #50;
  `CHECK("b rises: y does not change", changes, 0)
  $finish;
end
~~~
~~~solution
module glitchy(input logic a, b, c, output logic y);
  logic na, nb, n1, n2;
  assign #3 na = ~a;
  assign #3 nb = ~b;
  assign #2 n1 = na & nb;
  assign #2 n2 = b & c;
  assign #1 y = n1 | n2;
endmodule
~~~
```

Why no glitch when `B` rises? Then `BC` turns on at time 3, *before* `A'B'` turns off at 6. For a while both are on. The OR gives 1 the whole time. A glitch needs the old product to go off before the new one comes on.

One more thing about the simulator. Delays are inertial ([Contamination delay and the critical path](#/m2-block-4)): a pulse narrower than the last gate's delay is swallowed.

```quiz
Suppose the OR gate in `glitchy` had a delay of 4 instead of 1. The glitch at the OR's input lasts from time 3 to 6, which is 3 units. What does `y` show in the simulator?

- [ ] The same glitch, since the OR's input still dips. :: The input dips, but only for 3 units. The OR takes 4 units to respond, so a dip shorter than that never reaches `y`.
- [x] No glitch: the 3-unit dip is shorter than the OR's 4-unit delay.
- [ ] A longer glitch, 4 units wide, because of the slower OR. :: A slower gate does not stretch a pulse. It swallows pulses shorter than its delay.
- [ ] A glitch only when `b` rises, not when it falls. :: The direction is set by which product turns off first, not by the OR's delay.

> In a simulator with inertial delays, a glitch shorter than the last gate's delay disappears. A real chip may let a narrow glitch through or not, so the hazard is still a real risk. The simulator just hides it when the final gate is slow enough.
```

## Step 3: The K-map shows the risk, and the fix

You can see the risk without a trace. Draw `Y = A'B' + BC` on a K-map (rows `A`, columns `BC`; the columns are in the K-map order 00, 01, 11, 10):

```figure
kmap
-
name Y
cols BC
rows A
1 1 1 0
0 0 1 0
circle 0 0-1 | A'B' | Squares 000 and 001.
circle 0-1 2 | BC | Squares 011 and 111.
```

The two circles touch: the square `001` is in circle 1 and the next square `011` is in circle 2. The glitch case, `A = 0, C = 1` with `B` moving, is the step from `001` to `011`. The output has to hand over from one circle to the other, and that hand-over is where it can dip.

The fix is a third circle over the two squares that are next to each other: `001` and `011`, which is `A'C`. It stays on during the whole step, so the OR always sees a 1:

```figure
kmap
The consensus circle (third) bridges the gap. Press Next.
name Y
cols BC
rows A
1 1 1 0
0 0 1 0
circle 0 0-1 | A'B'
circle 0-1 2 | BC
circle 0 1-2 | A'C | It covers 001 and 011, the step where the other two hand over.
```

`Y = A'B' + BC + A'C`

`A'C` is the **consensus** term of the other two. [Simplifying an equation](#/m2-bool-5) showed it is *logically* redundant, since it never changes the truth table. Here it is *physically* useful, because it covers the gap. Redundant for the function, useful for the timing.

```code
title: Add the consensus term
lang: sv
hint: The extra product is `A'C`, which is `na & c`.
hint: Add a third AND gate `n3` (delay 2) and feed it into the OR (now three inputs).
hint: `assign #2 n3 = na & c;` and `assign #1 y = n1 | n2 | n3;`
Add the consensus term `A'C` to `glitchy_fixed` with a new gate `n3`. The check tests all 8 input rows, then counts the changes of `y` when `b` falls with `a = 0` and `c = 1`. It must be 0.

~~~starter
module glitchy_fixed(input logic a, b, c, output logic y);
  logic na, nb, n1, n2, n3;
  assign #3 na = ~a;
  assign #3 nb = ~b;
  assign #2 n1 = na & nb;
  assign #2 n2 = b & c;
  assign #1 y = n1 | n2;
endmodule
~~~
~~~check
logic a, b, c, y;
integer changes = 0;
glitchy_fixed dut(.a(a), .b(b), .c(c), .y(y));
always @(y) changes = changes + 1;
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #50
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, (~a&~b | b&c))
  end
  a = 0; c = 1; b = 1; #50;
  changes = 0; b = 0; #50;
  `CHECK("b falls: y does not blink", changes, 0)
  `CHECK("y stays 1", y, 1'b1)
  $finish;
end
~~~
~~~solution
module glitchy_fixed(input logic a, b, c, output logic y);
  logic na, nb, n1, n2, n3;
  assign #3 na = ~a;
  assign #3 nb = ~b;
  assign #2 n1 = na & nb;
  assign #2 n2 = b & c;
  assign #2 n3 = na & c;
  assign #1 y = n1 | n2 | n3;
endmodule
~~~
```

The same method works for any function. Look at `Y = A'C' + AB`. On its K-map the squares `010` (in `A'C'`) and `110` (in `AB`) are next to each other but in different circles. That is the risky step: `A` changes while `B = 1, C = 0`.

```quiz
For `Y = A'C' + AB`, the risky step is `A` changing while `B = 1` and `C = 0`. Which extra product covers the squares `010` and `110`? Type it with `'` for a bar.

= BC'
hint: The two squares share `B = 1` and `C = 0`. `A` is the variable that changes.
hint: Keep the literals that are the same in both squares and drop `A`.

> `010` and `110` both have `B = 1` and `C = 0`, so the product is `BC'`. This is the consensus of `A'C'` and `AB`: the variable `A` appears in one as `A'` and in the other as `A`, and the term left is `C'B`, written `BC'`.
```

```code
title: Cover the second hazard
lang: sv
hint: The extra product is `B C'`, which is `b & nc`.
hint: Add a gate `n3` with delay 2 and a third input on the OR.
hint: `assign #2 n3 = b & nc;` and `assign #1 y = n1 | n2 | n3;`
Add the consensus term `BC'` to `glitchy2`. The check makes `a` fall with `b = 1` and `c = 0`, and counts the changes of `y`. It must be 0.

~~~starter
module glitchy2(input logic a, b, c, output logic y);
  logic na, nc, n1, n2, n3;
  assign #3 na = ~a;
  assign #3 nc = ~c;
  assign #2 n1 = na & nc;
  assign #2 n2 = a & b;
  assign #1 y = n1 | n2;
endmodule
~~~
~~~check
logic a, b, c, y;
integer changes = 0;
glitchy2 dut(.a(a), .b(b), .c(c), .y(y));
always @(y) changes = changes + 1;
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #50
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, (~a&~c | a&b))
  end
  a = 1; b = 1; c = 0; #50;
  changes = 0; a = 0; #50;
  `CHECK("a falls: y does not blink", changes, 0)
  `CHECK("y stays 1", y, 1'b1)
  $finish;
end
~~~
~~~solution
module glitchy2(input logic a, b, c, output logic y);
  logic na, nc, n1, n2, n3;
  assign #3 na = ~a;
  assign #3 nc = ~c;
  assign #2 n1 = na & nc;
  assign #2 n2 = a & b;
  assign #2 n3 = b & nc;
  assign #1 y = n1 | n2 | n3;
endmodule
~~~
```

## Step 4: Why it often does not matter

Should you hunt down every glitch? Usually not, for two reasons.

**Later circuits wait.** In a clocked design (Module 3 covers it), the output of a combinational block is only *read* at a clock edge, long after all signals have settled. A brief dip in the middle is never seen. What matters is `tpd`: the clock must be slower than the longest path.

**You cannot remove all of them.** The consensus term fixes a glitch when **one** input changes. When **two** inputs change together, their signals arrive at different times, and the output can blink whatever terms you add. The block below is `y = a XOR b`, where `a` rises and `b` falls at the same moment, so `y` should stay 1.

```code
title: Two inputs change together
lang: sv
starter: passes
hint: Press Check. Both rows should pass.
Press Check. `a` rises and `b` falls at the same time. The path from `b` is slower (3 against 1), so for a short while both look like 1 and the XOR gives 0. The check expects two changes of `y`.

~~~starter
module xor_glitch(input logic a, b, output logic y);
  logic ad, bd;
  assign #1 ad = a;
  assign #3 bd = b;
  assign #1 y = ad ^ bd;
endmodule
~~~
~~~check
logic a, b, y;
integer changes = 0;
xor_glitch dut(.a(a), .b(b), .y(y));
always @(y) changes = changes + 1;
initial begin
  a = 0; b = 1; #50;
  changes = 0; a = 1; b = 0; #50;
  `CHECK("a up and b down together: y changes twice", changes, 2)
  `CHECK("y ends at 1", y, 1'b1)
  $finish;
end
~~~
~~~solution
module xor_glitch(input logic a, b, output logic y);
  logic ad, bd;
  assign #1 ad = a;
  assign #3 bd = b;
  assign #1 y = ad ^ bd;
endmodule
~~~
```

```quiz
A designer says: "Every glitch in a clocked design will make the machine do something wrong." Why is that not true?

- [ ] Real chips swallow all glitches, so none reach the next part. :: Real glitches are real. They exist on a chip, and a narrow one is only sometimes filtered out.
- [ ] A glitch is only an error when the final value is also wrong. :: If the glitch is read while the output is wrong, the machine errs. The reason it does not matter is when the output is read.
- [x] The output is read only at the clock edge, after it has settled.
- [ ] Glitches only happen in simulation, because real gates have no delay. :: Real gates do have delay, and real glitches occur. They are not a simulator artefact.

> Glitches come and go within the time before `tpd`. A clocked circuit reads the output only at the clock edge, after waiting for the longest path to finish. A dip that lasted a few picoseconds in the middle has long gone.
```

## Step 5: Put it together

Here is a new function. `Y = AB' + A'C` is a "choose" function: `A = 1` picks `B'`, `A = 0` picks `C`. It is not an official question.

On its K-map, `AB'` covers `100` and `101`, and `A'C` covers `001` and `011`. Look for two neighbouring 1-squares that sit in different circles.

```quiz
For `Y = AB' + A'C`, which single input change can make `Y` blink even though `Y` should stay 1 before and after?

- [ ] `A` changes while `B = 1` and `C = 1` :: Here `Y` is 0 when `A = 1` (`AB'` needs `B = 0`) and 1 when `A = 0`. It changes for real, so a blink is not the issue.
- [ ] `B` changes while `A = 0` and `C = 0` :: With `A = 0` and `C = 0`, both products are 0 for any `B`. `Y` stays 0, so there is no blink to the wrong value.
- [x] `A` changes while `B = 0` and `C = 1`
- [ ] `C` changes while `A = 1` and `B = 1` :: With `A = 1` and `B = 1`, both products are 0 for any `C`. `Y` stays 0.

> The hazard is where `Y` is 1 on both sides of a change and a different product covers each side. With `B = 0` and `C = 1`, `A = 1` is covered by `AB'` and `A = 0` by `A'C`. One turns off and the other turns on, so there is a gap.
```

Now fix it. Cover those two squares with one extra product, the consensus term of `AB'` and `A'C`. The check makes `a` fall with `b = 0` and `c = 1` and counts the changes in `y`.

```code
title: Remove the glitch from a new function
lang: sv
hint: The consensus of `AB'` and `A'C` drops `A` and keeps `B'C`.
hint: Add a gate `n3` for `nb & c` (delay 2) and an extra input on the OR.
hint: `assign #2 n3 = nb & c;` and `assign #1 y = n1 | n2 | n3;`
Add the consensus term to `choose` so `y` does not blink when `a` falls with `b = 0` and `c = 1`. It must still compute `AB' + A'C` on every row.

~~~starter
module choose(input logic a, b, c, output logic y);
  logic na, nb, n1, n2, n3;
  assign #3 na = ~a;
  assign #3 nb = ~b;
  assign #2 n1 = a & nb;
  assign #2 n2 = na & c;
  assign #1 y = n1 | n2;
endmodule
~~~
~~~check
logic a, b, c, y;
integer changes = 0;
choose dut(.a(a), .b(b), .c(c), .y(y));
always @(y) changes = changes + 1;
initial begin
  for (int i = 0; i < 8; i++) begin
    {a, b, c} = i[2:0]; #50
    `CHECK($sformatf("a=%b b=%b c=%b", a, b, c), y, (a&~b | ~a&c))
  end
  a = 1; b = 0; c = 1; #50;
  changes = 0; a = 0; #50;
  `CHECK("a falls: y does not blink", changes, 0)
  `CHECK("y stays 1", y, 1'b1)
  $finish;
end
~~~
~~~solution
module choose(input logic a, b, c, output logic y);
  logic na, nb, n1, n2, n3;
  assign #3 na = ~a;
  assign #3 nb = ~b;
  assign #2 n1 = a & nb;
  assign #2 n2 = na & c;
  assign #2 n3 = nb & c;
  assign #1 y = n1 | n2 | n3;
endmodule
~~~
```

## Recap

- A glitch is a brief wrong pulse on an output that should stay put. It comes from two paths with different delays.
- On a K-map, a glitch risk is two neighbouring 1s that are in different circles. The output hands over from one product to the other.
- The fix is the consensus term, a product covering both squares. It is redundant for the logic but removes the gap.
- To find a glitch in a simulation, count the output changes with `always @(y)`. A clean 1-to-1 transition gives 0.
- Glitches are usually harmless in clocked designs, because outputs are read after they settle. Several inputs changing together can still blink.
