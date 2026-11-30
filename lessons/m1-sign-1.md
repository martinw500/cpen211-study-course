# Sign/magnitude: the obvious way, and why it fails

```video
3QnUhlnDCp0 | Sign Magnitude Representation: It's Not That Great · Jacob Schrum · 5 min
```

By the end of this lesson you can read and write sign/magnitude numbers, give their range, and explain the two problems that make computers avoid them.

## Step 1: The wires don't say how to read them

A 4-bit number is four wires. Each wire is near 0 V (a 0) or near 3.3 V (a 1). Say wires `a[3]`, `a[2]`, `a[1]`, `a[0]` sit at 3.3 V, 3.3 V, 3.3 V and 0 V. The bits are 1110.

In [Place value](#/m1-num-1) you read bits like these as an **unsigned** number: a number with no minus sign, so it is 0 or more. The columns weigh 8, 4, 2 and 1, so 1110 is 8 + 4 + 2 = 14.

A computer needs negative numbers too, like a temperature of −6 degrees. But there is no "minus wire". Every wire is only near 0 V or near 3.3 V. So we agree on a rule that lets some bit patterns stand for negative numbers. A number system with negative numbers is called **signed**.

Here is the catch: nothing on the wires says which rule is in use. In Lecture 1 a student asked how you can tell that 1110 means −6 and not 14. The instructor's answer was that you can't, from the bits alone: "The bits don't tell us how to interpret them. The program says I'm going to interpret them this way." The circuit or program that reads the wires must know the rule. If one part stores a number with one rule and another part reads it with a different rule, you get a wrong answer and no error message.

```code
title: From voltages to bits
lang: sv
hint: A wire near 3.3 V carries a 1, and a wire near 0 V carries a 0.
hint: In a `4'b` literal the leftmost digit is bit `[3]` and the rightmost is bit `[0]`. The starter wrote `p` in the wrong order.
hint: `assign p = 4'b1110;` and `assign q = 4'b0101;`
Two 4-bit buses come off a breadboard. Write the module `probe`, whose outputs carry the same bits as the measured wires, as `4'b` literals.

| bus | wire [3] | wire [2] | wire [1] | wire [0] |
| --- | --- | --- | --- | --- |
| `p` | 3.3 V | 3.3 V | 3.3 V | 0 V |
| `q` | 0 V | 3.3 V | 0 V | 3.3 V |

The check prints every value as an unsigned number, so `1110` shows as `14 (binary 1110)`. It does that whatever rule you have in mind, so read the binary part.

~~~starter
module probe(output logic [3:0] p, q);
  assign p = 4'b0111;
  assign q = 4'b0000;
endmodule
~~~
~~~check
logic [3:0] p, q;
probe dut(.p(p), .q(q));
initial begin
  #1
  `CHECK("p", p, 4'b1110)
  `CHECK("q", q, 4'b0101)
  $finish;
end
~~~
~~~solution
module probe(output logic [3:0] p, q);
  assign p = 4'b1110;
  assign q = 4'b0101;
endmodule
~~~
```

```quiz
Two parts of one circuit read the same four wires, 1110. Part A says the number is 14. Part B says it is −6. Which part is right?

- [ ] Part A, because 1110 is 14 in binary, so −6 must be a misreading. :: 14 is the reading under the unsigned rule. Under a signed rule the same four bits can mean −6.
- [ ] Part B, because a 1 in the top bit always marks a negative. :: Only if the rule says so. Read as unsigned, a top bit of 1 just means "8 or more".
- [x] Either one. It depends on which rule that part was built to use.
- [ ] Neither, because the wires also carry a sign that both ignored. :: A wire carries only a voltage, near 0 V or near 3.3 V. There is no extra sign on it.

> The four wires hold 3.3 V, 3.3 V, 3.3 V, 0 V, and that is all. Part A uses the unsigned rule and gets 14. Part B uses a signed rule and gets −6. Both read the bits correctly for their own rule. The bug would be if A stored a number and B read it back, because then the two parts disagree about what the bits mean.
```

## Step 2: Sign/magnitude: a sign bit and a size

The most obvious signed rule copies how you write numbers on paper: a sign, then a size. It is called **sign/magnitude**. The **magnitude** is the size: how far the number is from zero, ignoring the sign.

- The leftmost bit, the **most significant bit** (msb), is the **sign bit**. 0 means plus, 1 means minus.
- The other N − 1 bits are the magnitude, read as an unsigned number.

From Lecture 1 (Sep 10), slide 37, in 4 bits:

```text
+6 = 0 110     sign 0 = plus,  magnitude 110 = 6
-6 = 1 110     sign 1 = minus, magnitude 110 = 6
```

To read 1101: the sign bit is 1, so it is negative. The magnitude 101 is 5. So 1101 is −5.

**Range.** The magnitude has N − 1 bits, so the largest magnitude is 2^(N−1) − 1. In 4 bits that is 111 = 7, so 4-bit sign/magnitude runs from −7 to +7. In general, an N-bit sign/magnitude number is in [−(2^(N−1) − 1), 2^(N−1) − 1].

```quiz
**From DDCA Exercise 1.23 (a).** Exercise 1.21 says: "Convert the following two's complement binary numbers to decimal. (a) 1010₂ ..." Exercise 1.23 says: "Repeat Exercise 1.21, assuming that the binary numbers are in sign/magnitude form rather than two's complement representation."

You meet two's complement in the next lesson. Here, read (a) 1010₂ as sign/magnitude and give its decimal value.

= -2
hint: Split it into the sign bit and the other three bits.
hint: The sign bit is 1, so the number is negative. What is 010 as an unsigned number?

> The sign bit is 1, so the number is negative. The magnitude 010 is 2. So 1010 in sign/magnitude is −2. (Read as unsigned, the same bits would be 10.)
```

Writing a negative number is the same steps backwards: write the magnitude in N − 1 bits, then put a 1 in front. For −20 in 8 bits: 20 in 7 bits is 001 0100, so −20 is 1001 0100.

```code
title: Write sign/magnitude numbers
lang: sv
hint: Write the magnitude first, then put the sign bit in front of it. A 4-bit number has 3 magnitude bits, an 8-bit number has 7.
hint: 5 in three bits is 101. 7 is 111. 35 in seven bits is 010 0011.
hint: `m5 = 4'b1101`, `m7 = 4'b1111`, `m35 = 8'b1010_0011`.
Write the module `sm_consts`. Each output is a sign/magnitude number: `m5` is −5 in 4 bits, `m7` is −7 in 4 bits, and `m35` is −35 in 8 bits.

The check shows the bits as an unsigned number, so −5 written correctly appears as `13 (binary 1101)`.

~~~starter
module sm_consts(output logic [3:0] m5, m7, output logic [7:0] m35);
  assign m5  = 4'b0101;
  assign m7  = 4'b0111;
  assign m35 = 8'b0010_0011;
endmodule
~~~
~~~check
logic [3:0] m5, m7;
logic [7:0] m35;
sm_consts dut(.m5(m5), .m7(m7), .m35(m35));
initial begin
  #1
  `CHECK("m5 (-5)", m5, 4'b1101)
  `CHECK("m7 (-7)", m7, 4'b1111)
  `CHECK("m35 (-35)", m35, 8'b1010_0011)
  $finish;
end
~~~
~~~solution
module sm_consts(output logic [3:0] m5, m7, output logic [7:0] m35);
  assign m5  = 4'b1101;
  assign m7  = 4'b1111;
  assign m35 = 8'b1010_0011;
endmodule
~~~
```

Flipping the sign is easy in sign/magnitude: change the sign bit and keep the magnitude. In SystemVerilog, `a[3]` is the sign wire and `a[2:0]` is the three magnitude wires. Concatenation `{ }`, from [Bytes, words and big powers of two](#/m1-num-4), glues them back together. This line rebuilds `a` with nothing changed:

```systemverilog
assign y = {a[3], a[2:0]};   // same sign wire, same magnitude wires
```

```code
title: Flip the sign
lang: sv
hint: Only the sign wire changes. The three magnitude wires pass straight through.
hint: Put a NOT on `a[3]` inside the concatenation.
hint: `assign y = {~a[3], a[2:0]};`
Write the module `sm_neg`: `y` is `a` with its sign reversed, for a 4-bit sign/magnitude number. So +6 (0110) becomes −6 (1110), and −3 (1011) becomes +3 (0011).

~~~starter
module sm_neg(input logic [3:0] a, output logic [3:0] y);
  assign y = {a[3], a[2:0]};
endmodule
~~~
~~~check
logic [3:0] a, y;
sm_neg dut(.a(a), .y(y));
initial begin
  a = 4'b0110; #1 `CHECK("a=0110 (+6)", y, 4'b1110)
  a = 4'b1011; #1 `CHECK("a=1011 (-3)", y, 4'b0011)
  a = 4'b0001; #1 `CHECK("a=0001 (+1)", y, 4'b1001)
  a = 4'b1111; #1 `CHECK("a=1111 (-7)", y, 4'b0111)
  $finish;
end
~~~
~~~solution
module sm_neg(input logic [3:0] a, output logic [3:0] y);
  assign y = {~a[3], a[2:0]};
endmodule
~~~
```

## Step 3: Problem 1: two zeros

Flip the sign of 0000 (+0) and you get 1000. Its sign bit says minus and its magnitude is 0. That is −0, which is just zero. So 4-bit sign/magnitude has **two patterns for zero**: 0000 and 1000.

Why does that hurt? Picture a circuit that answers "is this number zero?". The obvious one checks that all four wires are 0, an AND of four NOTs:

```systemverilog
assign z = ~a[3] & ~a[2] & ~a[1] & ~a[0];
```

Trace it with a = 1000. Wire `a[3]` is at 3.3 V, so `~a[3]` is 0, and the AND gives z = 0: "not zero". But 1000 *is* zero. In Lecture 1 the instructor put it like this: you write "if a equals zero, do this", but what if a was −0?

Every zero test and every "are these equal?" test has to know about both zeros. It also wastes a pattern: 16 patterns, but only 15 different values.

```code
title: A zero detector that catches both zeros
lang: sv
hint: Press Check first. The starter is the obvious detector from above. Which row fails?
hint: Whether the number is zero depends only on the magnitude. The sign bit doesn't matter.
hint: `assign z = ~a[2] & ~a[1] & ~a[0];`
Write the module `sm_is_zero`: `z` is 1 when the 4-bit sign/magnitude number `a` is zero (+0 or −0), and 0 otherwise. The check tries all 16 patterns.

~~~starter
module sm_is_zero(input logic [3:0] a, output logic z);
  assign z = ~a[3] & ~a[2] & ~a[1] & ~a[0];
endmodule
~~~
~~~check
logic [3:0] a;
logic z;
sm_is_zero dut(.a(a), .z(z));
initial begin
  for (int i = 0; i < 16; i++) begin
    a = i; #1 `CHECK($sformatf("a=%b", a), z, (i == 0 || i == 8))
  end
  $finish;
end
~~~
~~~solution
module sm_is_zero(input logic [3:0] a, output logic z);
  assign z = ~a[2] & ~a[1] & ~a[0];
endmodule
~~~
```

```quiz
Four wires give 16 different bit patterns. How many different **values** can a 4-bit sign/magnitude number hold?

= 15
hint: List the range: from −7 up to +7. How many whole numbers is that?
hint: 0000 and 1000 are two patterns for one value.

> The values are −7 to +7: seven negatives, seven positives and zero, which is 15. Sixteen patterns give only 15 values because two patterns, 0000 and 1000, both mean zero.
```

## Step 4: Problem 2: the adder gives wrong answers

In [Adding binary numbers](#/m1-num-5) you built an adder with `assign s = a + b;`. It adds column by column, with carries. It has no idea that the top wire is meant to be a sign. From Lecture 1 (Sep 10), slide 38, here is −6 + 6 in sign/magnitude:

```text
   1110     (-6)
 + 0110     (+6)
 ------
  10100     4 bits kept: 0100 = +4, but the answer should be 0
```

The adder added the sign bit as if it were a column worth 8. So sign/magnitude needs its own adder:

- **Same signs:** add the magnitudes and keep the sign. −2 + −3: both signs are 1, and 010 + 011 = 101, so the sum is 1101 = −5.
- **Different signs:** subtract the smaller magnitude from the bigger one and take the sign of the bigger one. That needs a comparator, a subtractor and a choice between them.

That is a lot more hardware than one plain adder. The next lesson's system needs only the plain adder.

Inside `{ }`, an expression like `a[2:0] + b[2:0]` is a 3-bit sum. The sign wire can sit in front of it, just as `a[3]` sat in front of `a[2:0]` in Step 2.

```code
title: The easy half of a sign/magnitude adder
lang: sv
hint: The sign of the sum is the sign both inputs share, so it can come from `a[3]`.
hint: The magnitude of the sum is `a[2:0] + b[2:0]`. Glue the sign in front with `{ }`.
hint: `assign s = {a[3], a[2:0] + b[2:0]};`
Write the module `sm_add_same`: it adds two 4-bit sign/magnitude numbers that **have the same sign**. The check only gives same-sign inputs whose sum fits. The starter is a plain adder. Press Check to see where it goes wrong.

~~~starter
module sm_add_same(input logic [3:0] a, b, output logic [3:0] s);
  assign s = a + b;
endmodule
~~~
~~~check
logic [3:0] a, b, s;
sm_add_same dut(.a(a), .b(b), .s(s));
initial begin
  a = 4'b0010; b = 4'b0011; #1 `CHECK("a=0010 (+2) b=0011 (+3)", s, 4'b0101)
  a = 4'b1010; b = 4'b1011; #1 `CHECK("a=1010 (-2) b=1011 (-3)", s, 4'b1101)
  a = 4'b1001; b = 4'b1100; #1 `CHECK("a=1001 (-1) b=1100 (-4)", s, 4'b1101)
  a = 4'b1110; b = 4'b1001; #1 `CHECK("a=1110 (-6) b=1001 (-1)", s, 4'b1111)
  $finish;
end
~~~
~~~solution
module sm_add_same(input logic [3:0] a, b, output logic [3:0] s);
  assign s = {a[3], a[2:0] + b[2:0]};
endmodule
~~~
```

```quiz
A plain 4-bit adder, `assign s = a + b;`, is given two sign/magnitude numbers: −1 (1001) and +1 (0001). What does it output?

- [ ] 0000, which is 0, because the two signs cancel out. :: The adder never looks at signs. It adds the columns: 1001 + 0001 = 1010.
- [x] 1010, which reads as −2 in sign/magnitude.
- [ ] 1000, which is −0, still a correct zero. :: That would need the adder to treat the top bit as a sign. It adds it as an ordinary column instead.
- [ ] 0010, which is +2, because the top carry is lost. :: There is no carry out of the top here. The top column is 1 + 0 = 1, so the top bit stays 1.

> Add the columns: 1 + 1 = 10 in the right column (write 0, carry 1), then 0 + 0 + 1 = 1, then 0 + 0 = 0, then 1 + 0 = 1. The result is 1010, which sign/magnitude reads as −2. The true answer is 0. A plain adder only works on sign/magnitude when the extra hardware from this step is added around it.
```

## Step 5: Put it together

This circuit uses two ideas from this lesson: reading the magnitude, and treating −0 as zero. For a 4-bit sign/magnitude input `a` it gives two answers:

- `mag`, the magnitude as a 4-bit unsigned number: a 0 in front of the three magnitude bits. For 1101 (−5), `mag` is 0101 (5).
- `neg`, which is 1 only for a number that is really below zero. The sign bit must be 1 **and** the magnitude must not be zero. For 1101, `neg` is 1. For 1000 (−0), `neg` is 0, because −0 is zero, not a negative number.

"The magnitude is not zero" means at least one magnitude wire is 1: an OR of the three wires.

A constant can sit inside `{ }` too. `{1'b0, a[2:0]}` is a 4-wire bus: one wire tied to 0, then the three magnitude wires.

```code
title: Magnitude and a true "is negative" flag
lang: sv
hint: `mag` is a 0 wire glued in front of the three magnitude wires, as in the example above.
hint: `neg` is the sign bit AND "the magnitude is not zero". The magnitude is not zero when `a[2]`, `a[1]` or `a[0]` is 1.
hint: `assign mag = {1'b0, a[2:0]};` and `assign neg = a[3] & (a[2] | a[1] | a[0]);`
Write the module `sm_info` as described above. The check tries all 16 patterns. Watch the row for `a=1000`.

~~~starter
module sm_info(input logic [3:0] a, output logic [3:0] mag, output logic neg);
  assign mag = a;
  assign neg = a[3];
endmodule
~~~
~~~check
logic [3:0] a, mag;
logic neg;
sm_info dut(.a(a), .mag(mag), .neg(neg));
initial begin
  for (int i = 0; i < 16; i++) begin
    a = i; #1
    `CHECK($sformatf("a=%b mag", a), mag, 4'(i % 8))
    `CHECK($sformatf("a=%b neg", a), neg, (i > 8))
  end
  $finish;
end
~~~
~~~solution
module sm_info(input logic [3:0] a, output logic [3:0] mag, output logic neg);
  assign mag = {1'b0, a[2:0]};
  assign neg = a[3] & (a[2] | a[1] | a[0]);
endmodule
~~~
```

```quiz
What is the most negative number an **8-bit** sign/magnitude number can hold? Give it in decimal.

= -127
hint: An 8-bit sign/magnitude number has 1 sign bit and 7 magnitude bits.
hint: The largest 7-bit magnitude is 111 1111. What is that in decimal?

> The most negative number has sign bit 1 and the largest magnitude, 111 1111 = 127. So it is 1111 1111 = −127. The range is −127 to +127, which is [−(2^7 − 1), 2^7 − 1]. There is no −128, because one of the 256 patterns is spent on −0.
```

## Recap

- The bits on the wires don't say how to read them. The circuit or program that reads them must know the rule: unsigned, or a signed rule.
- Sign/magnitude: the msb is the sign (0 plus, 1 minus) and the other N − 1 bits are the magnitude. ±6 in 4 bits is 0110 and 1110.
- An N-bit sign/magnitude number is in [−(2^(N−1) − 1), 2^(N−1) − 1], so 4 bits give −7 to +7.
- Problem 1: two zeros, 0000 and 1000. Every zero test must catch both.
- Problem 2: a plain adder gives wrong answers (−6 + 6 → 0100). Sign/magnitude needs extra hardware to add, which is why computers use two's complement instead.
