# Practice final, Part A: short answers

Sixteen new questions across the whole course, in the style of a Canvas test. Give yourself **40 minutes**, with blank paper and no notes. Finish all sixteen before opening any links.

These are practice questions written for this course, not official ones. The real final may look different.

## Step 1: Numbers and arithmetic

```quiz
**1.** A byte holds `0xB7`. What is its value as a signed (two's complement) number? Type it in decimal.

= -73
hint: 0xB7 = 1011 0111. The top column is worth −128.

> −128 + 32 + 16 + 4 + 2 + 1 = −73. Or: unsigned 183, minus 256 ([Two's complement](#/m1-sign-2)).
```

```quiz
**2.** An 8-bit ALU adds `0x70` and `0x25`. Type the four flags N, Z, C, V as four bits, such as `0110`.

= 1001
hint: The result is 0x95. Is its top bit 1? Did the addition go past 8 bits?
hint: Both inputs are positive as signed numbers. Is the result?

> 0x70 + 0x25 = 0x95. N = 1 (top bit), Z = 0, C = 0 (149 fits in 8 bits), V = 1 (112 + 37 = 149 is above 127, so two positives gave a negative) ([The flags N, Z, C and V](#/m4-alu-3)).
```

```quiz
**3.** Write −12.5 as an IEEE single-precision number. Type the 8 hex digits, without 0x.

= C1480000
= 0xC1480000
hint: 12.5 = 1100.1 in binary = 1.1001 × 2³.
hint: Sign 1, exponent 3 + 127 = 130 = 1000 0010, fraction 1001 and then zeros.

> 1 10000010 1001000... regrouped: 1100 0001 0100 1000 0... = C1480000.
```

## Step 2: Combinational logic

```quiz
**4.** F(A, B, C) is 1 for rows 0, 2, 4, 5 and 6 of its truth table (A is the top bit of the row number). Type the minimal sum of products, with `'` for NOT.

= C' + AB'
= AB' + C'
= C' + B'A
hint: Rows 0, 2, 4 and 6 have something in common. That is a circle of four.
hint: Only row 5 = 101 is left. Pair it with row 4.

> Rows 0, 2, 4, 6 are all the rows with C = 0: C'. Row 5 (101) pairs with row 4 (100) to make AB' ([Minimizing with K-maps](#/m2-kmap-2)).
```

```quiz
**5.** What hardware does this block describe?

~~~systemverilog
always_comb
  if (en) y = a;
~~~

- [ ] A 2:1 mux that gives `a` when `en` is 1, and 0 when `en` is 0. :: Nothing in the code says 0. That would need `else y = 0;`.
- [ ] A flip-flop that loads `a` on the rising edge of `en`. :: There is no edge here. While `en` is 1, `y` follows every change of `a`.
- [x] A latch: while `en` is 0, `y` has to keep its old value.
- [ ] An AND gate, since `y` can be 1 only when `en` and `a` are both 1. :: If `y` was 1 when `en` dropped to 0, it stays 1. An AND gate would give 0.

> The code doesn't say what `y` is when `en` = 0, so it must remember. Remembering needs storage, and a level-controlled one is a latch. Tools complain about it inside `always_comb`.
```

## Step 3: Clocked logic

```quiz
**6.** `q1`, `q2` and `q3` are all 0, and `d` is 1. After **one** rising edge, what are `q1`, `q2`, `q3`?

~~~systemverilog
always_ff @(posedge clk) begin
  q1 = d;
  q2 = q1;
  q3 = q2;
end
~~~

- [x] 1, 1, 1
- [ ] 1, 0, 0 :: That is what `<=` would give. With `=`, each line finishes before the next one reads its result.
- [ ] 0, 0, 1 :: Data enters at `q1`, so `q1` can't be behind `q3`.
- [ ] 1, 1, 0 :: The third line runs too, and by then `q2` is already 1.

> Blocking `=` updates at once, so the 1 runs through all three lines in the same edge. A three-stage shift register needs `<=`, where every right side is read before anything changes.
```

```quiz
**7.** Flip-flops have clock-to-Q 35 ps (contamination 20 ps), setup 25 ps and hold 45 ps. The longest path between two of them goes through 4 gates and the shortest through 1. Each gate takes 40 ps (contamination 30 ps). Type the minimum clock period with no skew, and then the largest skew that hold allows, both in ps.

= 220 5
hint: Period: 35 + 4 × 40 + 25.
hint: Skew: 20 + 30 − 45.

> Tc = 35 + 160 + 25 = 220 ps. For hold, the new data arrives at 20 + 30 = 50 ps at the earliest, and it must wait 45 ps plus the skew, so 5 ps is left.
```

```quiz
**8.** The real skew on that chip turns out to be 12 ps, and it fails. What fixes it?

- [ ] Run the chip at a lower clock frequency. :: That gives setup more time. The hold check compares two things at the same edge, so the period isn't in it.
- [ ] Use faster gates on the shortest path. :: That makes the data change even earlier, which is worse for hold.
- [x] Add a buffer to the shortest path.
- [ ] Remove one gate from the longest path. :: The longest path is about setup. The failure is on the shortest one.

> Hold is broken because new data arrives too soon. Delaying the short path fixes it, and it doesn't slow the chip down as long as that path stays shorter than the longest one ([Hold time and clock skew](#/m3-time-3)).
```

## Step 4: RISC-V assembly

```quiz
**9.** What is in `t0` when this loop ends? Type it in decimal.

~~~asm
      li   t0, 0
      li   t1, 10
loop: addi t1, t1, -3
      add  t0, t0, t1
      bgt  t1, zero, loop
~~~

= 10
hint: The test is at the bottom, so the subtraction and the addition happen before each check.
hint: t1 goes 7, 4, 1, −2. All four are added.

> 7 + 4 + 1 + (−2) = 10. The loop doesn't stop at 1 because 1 > 0, so it goes round once more and adds −2.
```

```quiz
**10.** `A: .word 0x80FF7F01` is in memory. What do `lb t0, 2(A)` and `lbu t1, 3(A)` load? (Read `2(A)` as "address A plus 2".) Type both in decimal, with a space between them.

= -1 128
hint: Little-endian: the lowest byte, 01, is at A. So A + 2 holds FF and A + 3 holds 80.
hint: `lb` copies the sign bit upward. `lbu` fills with zeros.

> 0xFF as a signed byte is −1. 0x80 with zeros above is 128.
```

```quiz
**11.** Encode `sw t1, -4(s0)`. S-type is imm[11:5], rs2, rs1, funct3, imm[4:0], op, with funct3 = 010 and op = 0100011. `t1` is x6 and `s0` is x8. Type the 8 hex digits, without 0x.

= FE642E23
= 0xFE642E23
hint: −4 as 12 bits is 1111 1111 1100. The top 7 bits are 1111111 and the bottom 5 are 11100.
hint: 1111111 00110 01000 010 11100 0100011. Now regroup in fours.

> 1111 1110 0110 0100 0010 1110 0010 0011 = FE642E23. The immediate is split so that rs1 and rs2 stay in the same place as in R-type.
```

```quiz
**12.** `f` uses `s1` as its loop counter and calls `g` inside the loop. `g` also uses `s1`, without saving it. `f`'s loop runs the wrong number of times. Whose bug is it?

- [ ] `f`'s: it should have saved `s1` on the stack before calling `g`, and restored it after. :: `f` may rely on `s` registers surviving a call. That is what makes them different from `t` registers.
- [x] `g`'s: a function that changes an `s` register must save and restore it.
- [ ] Both: two functions in the same program must never use the same register. :: They may. The calling convention exists so that functions can share registers safely.
- [ ] Neither: `call` should have saved `s1`, so it is a bug in the assembler. :: `call` writes only `ra` (and may use `t1`). It saves nothing.

> `s` registers are callee-saved: after any call, the caller must find them unchanged ([functions and the stack](#/m5-fn-2)).
```

## Step 5: C and devices

```quiz
**13.** This loop should wait for a key press, but the program hangs even when the key is pressed. `KEY_EDGE` is declared as `uint32_t *KEY_EDGE = (uint32_t *)0xFF20005C;`

~~~c
while (*KEY_EDGE == 0) { }
~~~

What is the best explanation?

- [ ] The pointer should be `uint32_t KEY_EDGE`, because device registers aren't memory. :: Memory-mapped registers are used exactly through pointers. That part is right.
- [ ] A loop with an empty body is removed from the program by every C compiler. :: If it were removed, the program would run on instead of hanging.
- [ ] The loop reads the register too quickly for the key's hardware to set the bit. :: The hardware sets the bit by itself, however often it is read.
- [x] Without `volatile`, the register may be read once and never again.

> Nothing in the loop writes `*KEY_EDGE`, so the compiler may assume it can't change. `volatile` makes it load the register every time ([volatile](#/m6-io-2)).
```

```quiz
**14.** An interrupt handler uses `t0` without saving it. Ordinary functions may do that. Why is it a bug here?

- [x] The interrupted code made no call, so `t0` may hold something it needs.
- [ ] Interrupt handlers run in a special mode where the `t` registers don't exist. :: They are the same registers. That is exactly the problem.
- [ ] `mret` checks every register, and stops with an error if one of them has changed. :: `mret` only restores the PC and the interrupt-enable state. It checks nothing.
- [ ] `t0` holds the return address during an interrupt, so `mret` would jump to the wrong place. :: The return address is in the `mepc` register, not in `t0`.

> Before a `call`, the caller knows that its `t` registers may be lost. An interrupt can arrive between *any* two instructions, with no warning. So the handler must leave every register as it found it ([interrupt lessons](#/m6-irq-1)).
```

## Step 6: The processor

```quiz
**15.** In a single-cycle processor, ALUSrc is stuck at 0 by a manufacturing fault, so the ALU's second input is always the register rs2 and never the immediate. Which of these still work correctly? Choose all that apply.

- [x] `add`
- [ ] `lw` :: Its address is rs1 + the immediate, which the ALU no longer gets.
- [x] `beq`
- [ ] `addi` :: It needs the immediate as the second operand.
- [ ] `sw` :: Its address also needs the immediate.

> `add` and `beq` use two registers at the ALU, so they want ALUSrc = 0 anyway. The `beq` target comes from a separate adder, so it isn't affected.
```

```quiz
**16.** On a pipelined processor, 25% of instructions are loads, and 40% of those loads are followed at once by an instruction that uses the result (1 stall). 12% of instructions are branches, half of them are taken, and a taken branch costs 2 cycles. Type the average CPI, and then how many times faster this processor is than a single-cycle one, if the clock periods are 250 ps and 800 ps. Round both to 2 decimals.

= 1.22 2.62
hint: CPI = 1 + 0.25 × 0.40 × 1 + 0.12 × 0.5 × 2.
hint: Time per instruction: 1.22 × 250 ps, against 1 × 800 ps.

> CPI = 1 + 0.10 + 0.12 = 1.22, so 305 ps per instruction. 800 / 305 = 2.62. It isn't 5 times faster, because the stages aren't equal, the registers cost time, and hazards waste cycles ([performance](#/m7-haz-6)).
```

## Recap

Count how many of the 16 you got on the first try, and list the numbers you missed.

- 1 to 3: [Crash 1](#/m8-crash-1) and [Crash 4](#/m8-crash-4)
- 4 and 5: [Crash 2](#/m8-crash-2)
- 6 to 8: [Crash 3](#/m8-crash-3)
- 9 to 12: [Crash 5](#/m8-crash-5)
- 13 and 14: [Crash 6](#/m8-crash-6)
- 15 and 16: [Crash 7](#/m8-crash-7)

Then take [Part B: write the code](#/m10-mock-2).
