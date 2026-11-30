# Signed overflow

```video
igfRNfPC6Wo | Carry Out vs. Overflow (Binary Addition Explained) · Balbir Singh · 4 min
```

By the end of this lesson you can add two's complement numbers with an ordinary adder, build a circuit that flags when the signed answer is wrong, and explain why that flag is not the carry out.

## Step 1: The same adder works

The big win of two's complement is that it needs no special adder. The plain adder from [Adding binary numbers](#/m1-num-5), `assign s = a + b;`, gives the right two's complement answer. It adds columns, and it never needs to know which system you are using. From Lecture 1 (Sep 10), slide 43:

```text
     0110    (6)              1110    (-2)
   + 1010    (-6)           + 0011    (3)
   ------                   ------
   1 0000    keep 0000 = 0  1 0001    keep 0001 = 1
```

In both sums a carry comes out of the top column. The output has only four wires, so that carry is simply dropped, and the four bits kept are the right answer. In the lecture: "with two's complement numbers I can do addition the exact same way as I do it for unsigned numbers ... All I do is add it."

For unsigned numbers it is the very same adder. Read as unsigned, 1110 + 0011 is 14 + 3 = 17. That needs five bits, so the four wires keep 0001, and the carry out warns that it didn't fit. Either way, the adder makes one bit pattern. You decide which rule to read it with.

```quiz
A 4-bit adder adds −3 (1101) and 5 (0101). Give the 4 bits it outputs.

= 0010
hint: Add column by column from the right, carrying as you go. You get five bits.
hint: 1101 + 0101 = 1 0010. Keep the lower four.

> 1101 + 0101 = 1 0010. The carry out of the top is dropped, leaving 0010 = 2. And −3 + 5 is 2, so the plain adder got the signed answer right.
```

```code
title: Step back by 2
lang: sv
hint: Adding −2 is the same as subtracting 2. So you only need the 8-bit pattern for −2.
hint: Reverse the sign of 2: 0000_0010 inverted is 1111_1101, plus 1.
hint: `assign y = a + 8'b1111_1110;`
Write the module `back2`: `y` is `a − 2` for an 8-bit two's complement `a`. Do it with the plain adder and one constant. The check shows bits as unsigned.

~~~starter
module back2(input logic [7:0] a, output logic [7:0] y);
  assign y = a + 8'b1000_0010;
endmodule
~~~
~~~check
logic [7:0] a, y;
back2 dut(.a(a), .y(y));
initial begin
  a = 8'b0000_0101; #1 `CHECK("a=0000_0101 (5)", y, 8'b0000_0011)
  a = 8'b0000_0001; #1 `CHECK("a=0000_0001 (1)", y, 8'b1111_1111)
  a = 8'b1111_1100; #1 `CHECK("a=1111_1100 (-4)", y, 8'b1111_1010)
  a = 8'b0111_1111; #1 `CHECK("a=0111_1111 (127)", y, 8'b0111_1101)
  $finish;
end
~~~
~~~solution
module back2(input logic [7:0] a, output logic [7:0] y);
  assign y = a + 8'b1111_1110;
endmodule
~~~
```

The starter's 1000 0010 is −2 in sign/magnitude. In two's complement those bits are −128 + 2 = −126.

## Step 2: When the answer doesn't fit

Four wires hold only −8 to 7. If the true sum is outside that range, no 4-bit pattern can carry it, and the adder outputs some other number. This is **signed overflow**. Try 5 + 4:

```text
     0101    (5)
   + 0100    (4)
   ------
     1001    = -8 + 1 = -7, but 5 + 4 = 9
```

The true answer, 9, is too big, so the sum spilled into the top column, the one worth −8. Two positives gave a negative. The same thing happens below the range: −6 + −5 = 1010 + 1011 = 1 0101, which keeps 0101 = +5. Two negatives gave a positive.

The rule: **signed overflow happens only when both inputs have the same sign and the sum has the other sign.**

Why only the same sign? A positive plus a negative always lands between the two. For example, 7 + (−8) = −1, which is between −8 and 7. Both inputs fit, so anything between them fits too.

If both inputs are known to be 0 or positive, overflow shows up as a 1 in the top bit of the sum. The sum is an internal wire, like the ones in [Building gates from other gates](#/m1-gate-5), but it is an output here so you can see it.

```code
title: Overflow when both inputs are positive
lang: sv
hint: First make the sum: `assign s = a + b;`.
hint: Two positives (top bit 0) should give a positive sum. If the sum's top bit is 1, it overflowed.
hint: `assign ovf = s[3];`
Write the module `ovf_pos`. Both inputs are 4-bit two's complement numbers that are 0 or positive (the check only gives such inputs). Output the sum `s`, and `ovf`, which is 1 when the true sum doesn't fit in 4 bits.

~~~starter
module ovf_pos(input logic [3:0] a, b, output logic [3:0] s, output logic ovf);
  assign s = a + b;
  assign ovf = 1'b0;
endmodule
~~~
~~~check
logic [3:0] a, b, s;
logic ovf;
ovf_pos dut(.a(a), .b(b), .s(s), .ovf(ovf));
initial begin
  a = 4'b0011; b = 4'b0010; #1 `CHECK("3+2: s", s, 4'b0101) `CHECK("3+2: ovf", ovf, 1'b0)
  a = 4'b0101; b = 4'b0100; #1 `CHECK("5+4: s", s, 4'b1001) `CHECK("5+4: ovf", ovf, 1'b1)
  a = 4'b0111; b = 4'b0000; #1 `CHECK("7+0: s", s, 4'b0111) `CHECK("7+0: ovf", ovf, 1'b0)
  a = 4'b0111; b = 4'b0111; #1 `CHECK("7+7: s", s, 4'b1110) `CHECK("7+7: ovf", ovf, 1'b1)
  $finish;
end
~~~
~~~solution
module ovf_pos(input logic [3:0] a, b, output logic [3:0] s, output logic ovf);
  assign s = a + b;
  assign ovf = s[3];
endmodule
~~~
```

```quiz
Can adding a positive 4-bit number to a negative 4-bit number ever overflow?

- [ ] Yes, when the positive one is large, like 7 + (−1). :: 7 + (−1) = 6, which fits. Adding a negative number moves you toward zero, never past the range.
- [ ] Yes, whenever a carry comes out of the top column. :: 0110 + 1010 carries out and gives 0000 = 0, which is right. A carry out is not a sign of signed overflow.
- [x] No. The sum lands between the inputs, so it fits.
- [ ] Only when one input is −8, the number with no partner. :: The worst case, 7 + (−8) = −1, still fits. Even −8 can't push a mixed-sign sum out of range.

> Adding a negative number to a positive one moves it toward zero, so the sum lands between the two inputs. Both inputs are in −8 to 7, so the sum is too. Overflow needs two inputs of the same sign, pushing the same way.
```

## Step 3: An overflow detector for any inputs

Now drop the "both positive" limit. The rule has two parts, and each is one gate from [NAND, NOR, XOR and XNOR](#/m1-gate-3):

- "a and b have the same sign" is an XNOR of the two sign bits: `~(a[3] ^ b[3])`.
- "the sum's sign differs from a's" is an XOR: `s[3] ^ a[3]`.

Overflow is both at once, so AND them. Here is the first part on its own:

```systemverilog
module same_sign(input logic [3:0] a, b, output logic same);
  assign same = ~(a[3] ^ b[3]);   // 1 when the sign bits are equal
endmodule
```

Trace −6 + −5: a = 1010, b = 1011, s = 0101. The signs are 1 and 1, so `same` is 1. Then s[3] = 0 and a[3] = 1 differ, so the XOR is 1. Both are 1, so `ovf` is 1.

```code
title: A 4-bit signed overflow detector
lang: sv
hint: Make the sum first with `assign s = a + b;`.
hint: AND together "a and b have the same sign" and "s's sign differs from a's".
hint: `assign ovf = ~(a[3] ^ b[3]) & (s[3] ^ a[3]);`
Write the module `ovf4`: it outputs the 4-bit sum `s` of two 4-bit two's complement numbers, and `ovf`, which is 1 exactly when that sum has signed overflow.

~~~starter
module ovf4(input logic [3:0] a, b, output logic [3:0] s, output logic ovf);
  assign s = a + b;
  assign ovf = s[3];
endmodule
~~~
~~~check
logic [3:0] a, b, s;
logic ovf;
ovf4 dut(.a(a), .b(b), .s(s), .ovf(ovf));
initial begin
  a = 4'b0101; b = 4'b0100; #1 `CHECK("5 + 4: a=0101 b=0100", ovf, 1'b1)
  a = 4'b1010; b = 4'b1011; #1 `CHECK("-6 + -5: a=1010 b=1011", ovf, 1'b1)
  a = 4'b0111; b = 4'b1000; #1 `CHECK("7 + -8: a=0111 b=1000", ovf, 1'b0)
  a = 4'b1110; b = 4'b1101; #1 `CHECK("-2 + -3: a=1110 b=1101", ovf, 1'b0)
  a = 4'b0010; b = 4'b0011; #1 `CHECK("2 + 3: a=0010 b=0011", ovf, 1'b0)
  a = 4'b1000; b = 4'b1000; #1 `CHECK("-8 + -8: a=1000 b=1000", ovf, 1'b1)
  a = 4'b1110; b = 4'b0011; #1 `CHECK("-2 + 3: a=1110 b=0011 (sum)", s, 4'b0001)
  $finish;
end
~~~
~~~solution
module ovf4(input logic [3:0] a, b, output logic [3:0] s, output logic ovf);
  assign s = a + b;
  assign ovf = ~(a[3] ^ b[3]) & (s[3] ^ a[3]);
endmodule
~~~
```

```quiz
The detector compares the sum's sign with `a[3]`. Would `s[3] ^ b[3]` work just as well?

- [ ] No. Overflow depends on a's sign only, since a is the first input. :: Addition doesn't care about order: a + b and b + a are the same sum. Neither input is special.
- [x] Yes. It only matters when the signs match, and then a[3] = b[3].
- [ ] No. It flags mixed-sign sums, which never overflow. :: The XNOR part is 0 for every mixed-sign sum, so the AND is 0 whatever the second part says.
- [ ] Yes, but only for positive inputs. For negatives you need a[3]. :: For two negatives, a[3] and b[3] are both 1, so the two versions see the same bit.

> The AND makes `ovf` 0 whenever the signs differ, so the second part only matters when a[3] = b[3]. In that case comparing s[3] with a[3] or with b[3] is the same comparison.
```

## Step 4: Carry out is not overflow

An adder can report two different "it didn't fit" signals. With `assign {cout, s} = a + b;`, the fifth bit goes to `cout`, the **carry out**.

- **Carry out** says the **unsigned** sum didn't fit (from [Adding binary numbers](#/m1-num-5)).
- **Signed overflow** says the **two's complement** sum didn't fit (the rule from Step 2).

They are separate questions, and they can disagree:

```text
  1111 + 0001 = 1 0000   cout = 1   signed: -1 + 1 = 0, correct      ovf = 0
                                    unsigned: 15 + 1 = 0, wrong
  0111 + 0001 = 0 1000   cout = 0   signed: 7 + 1 = -8, wrong        ovf = 1
                                    unsigned: 7 + 1 = 8, correct
```

Same adder, same bits out. Which flag matters depends on which rule you read the numbers with.

```code
title: Both flags from one adder
lang: sv
hint: `assign {cout, s} = a + b;` gives the sum and the carry out together.
hint: The overflow line is the same as in `ovf4`.
hint: `assign ovf = ~(a[3] ^ b[3]) & (s[3] ^ a[3]);`
Write the module `flags4`: the 4-bit sum `s`, the carry out `cout`, and the signed overflow flag `ovf`. The check uses cases where the two flags disagree.

~~~starter
module flags4(input logic [3:0] a, b, output logic [3:0] s, output logic cout, ovf);
  assign {cout, s} = a + b;
  assign ovf = cout;
endmodule
~~~
~~~check
logic [3:0] a, b, s;
logic cout, ovf;
flags4 dut(.a(a), .b(b), .s(s), .cout(cout), .ovf(ovf));
initial begin
  a = 4'b1111; b = 4'b0001; #1
  `CHECK("a=1111 b=0001: s", s, 4'b0000) `CHECK("a=1111 b=0001: cout", cout, 1'b1) `CHECK("a=1111 b=0001: ovf", ovf, 1'b0)
  a = 4'b0111; b = 4'b0001; #1
  `CHECK("a=0111 b=0001: s", s, 4'b1000) `CHECK("a=0111 b=0001: cout", cout, 1'b0) `CHECK("a=0111 b=0001: ovf", ovf, 1'b1)
  a = 4'b1110; b = 4'b1101; #1
  `CHECK("a=1110 b=1101: cout", cout, 1'b1) `CHECK("a=1110 b=1101: ovf", ovf, 1'b0)
  a = 4'b1000; b = 4'b1000; #1
  `CHECK("a=1000 b=1000: cout", cout, 1'b1) `CHECK("a=1000 b=1000: ovf", ovf, 1'b1)
  a = 4'b0010; b = 4'b0011; #1
  `CHECK("a=0010 b=0011: cout", cout, 1'b0) `CHECK("a=0010 b=0011: ovf", ovf, 1'b0)
  $finish;
end
~~~
~~~solution
module flags4(input logic [3:0] a, b, output logic [3:0] s, output logic cout, ovf);
  assign {cout, s} = a + b;
  assign ovf = ~(a[3] ^ b[3]) & (s[3] ^ a[3]);
endmodule
~~~
```

```quiz
A 4-bit adder adds two numbers and gives `cout = 1` and `ovf = 0`. What does that tell you about the 4-bit sum `s`?

- [ ] It is wrong both ways, because a carry fell off the top. :: The dropped carry only matters for unsigned numbers. `ovf = 0` says the two's complement answer fits.
- [ ] It is right both ways, because `ovf = 0` means nothing went wrong. :: `ovf` only covers the signed reading. `cout = 1` says the unsigned sum needed a fifth bit.
- [x] Read as signed it is right. Read as unsigned it is wrong.
- [ ] Read as unsigned it is right. Read as signed it is wrong. :: That would be `cout = 0` and `ovf = 1`, like 0111 + 0001.

> Each flag answers one question. `cout = 1` means the unsigned sum needed five bits, so the unsigned reading of `s` is wrong. `ovf = 0` means the two's complement sum fits, so the signed reading is right. An example is 1111 + 0001 = 0000: −1 + 1 = 0 is right, but 15 + 1 = 0 is not.
```

## Step 5: Put it together

**From DDCA Exercise 1.57.** It repeats Exercise 1.56, which says: "Convert the following decimal numbers to 6-bit two's complement binary numbers and add them. Indicate whether the sum overflows a 6-bit result." Exercise 1.57's numbers are: "(a) 7₁₀ + 13₁₀ (b) 17₁₀ + 25₁₀ (c) −26₁₀ + 8₁₀ (d) 31₁₀ + −14₁₀ (e) −19₁₀ + −22₁₀ (f) −2₁₀ + −29₁₀"

In 6 bits the top column weighs −32, so the range is −32 to 31. Worked (a): 7 = 000111 and 13 = 001101. The sum is 010100 = 20. Both inputs are positive and so is the sum, so there is no overflow.

```code
title: A 6-bit adder with an overflow flag
lang: sv
hint: It is `ovf4` with 6-bit buses. The sign bit is now bit 5.
hint: Change every `[3]` to `[5]`.
hint: `assign s = a + b;` and `assign ovf = ~(a[5] ^ b[5]) & (s[5] ^ a[5]);`
Write the module `add6v`: the 6-bit sum `s` and the signed overflow flag `ovf`. The check runs all six parts of Exercise 1.57, with the inputs already converted. It shows bits as unsigned.

~~~starter
module add6v(input logic [5:0] a, b, output logic [5:0] s, output logic ovf);
  assign s = a + b;
  assign ovf = ~(a[3] ^ b[3]) & (s[3] ^ a[3]);
endmodule
~~~
~~~check
logic [5:0] a, b, s;
logic ovf;
add6v dut(.a(a), .b(b), .s(s), .ovf(ovf));
initial begin
  a = 6'b000111; b = 6'b001101; #1 `CHECK("(a) 7 + 13: s", s, 6'b010100)   `CHECK("(a) ovf", ovf, 1'b0)
  a = 6'b010001; b = 6'b011001; #1 `CHECK("(b) 17 + 25: s", s, 6'b101010)  `CHECK("(b) ovf", ovf, 1'b1)
  a = 6'b100110; b = 6'b001000; #1 `CHECK("(c) -26 + 8: s", s, 6'b101110)  `CHECK("(c) ovf", ovf, 1'b0)
  a = 6'b011111; b = 6'b110010; #1 `CHECK("(d) 31 + -14: s", s, 6'b010001) `CHECK("(d) ovf", ovf, 1'b0)
  a = 6'b101101; b = 6'b101010; #1 `CHECK("(e) -19 + -22: s", s, 6'b010111) `CHECK("(e) ovf", ovf, 1'b1)
  a = 6'b111110; b = 6'b100011; #1 `CHECK("(f) -2 + -29: s", s, 6'b100001)  `CHECK("(f) ovf", ovf, 1'b0)
  $finish;
end
~~~
~~~solution
module add6v(input logic [5:0] a, b, output logic [5:0] s, output logic ovf);
  assign s = a + b;
  assign ovf = ~(a[5] ^ b[5]) & (s[5] ^ a[5]);
endmodule
~~~
```

```quiz
In part (e), −19 + −22 gives 6 bits of 010111, which is +23. What went wrong?

- [ ] The conversion of −19 or −22 must be wrong, since the adder can't make that mistake. :: 101101 is −19 and 101010 is −22. The adder did its job; the true sum just has no 6-bit pattern.
- [x] The true sum, −41, is below −32, so it can't fit in 6 bits.
- [ ] A carry came out of the top, and dropping it made the answer positive. :: In (f) a carry also comes out and is dropped, and the answer is right. The dropped carry is not what broke (e).
- [ ] Nothing. 010111 is the correct 6-bit pattern for −41. :: 010111 has top bit 0, so it is positive: 16 + 4 + 2 + 1 = 23. No 6-bit pattern means −41.

> −19 + −22 = −41, and 6 bits only reach down to −32. Two negatives gave a positive, which is exactly what the overflow rule catches. Parts (b) and (e) overflow. In (d) and (f) a carry comes out of the top too, but those answers are right.
```

## Recap

- Two's complement numbers add with the same plain adder as unsigned ones. A carry out of the top is dropped, and the bits kept are the answer.
- Signed overflow: the true sum doesn't fit, so it shows up with the wrong sign. It happens only when both inputs have the same sign and the sum's sign differs.
- A positive plus a negative can never overflow.
- In SystemVerilog: `assign ovf = ~(a[3] ^ b[3]) & (s[3] ^ a[3]);`
- Carry out flags unsigned overflow. `ovf` flags signed overflow. They are different questions about the same bits, and they can disagree.
