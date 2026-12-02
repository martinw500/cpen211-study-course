# Review: SimpleCPU to RISC-V instructions and memory

By the end of this lesson you can read a SimpleCPU instruction, run it edge by edge, add an instruction to it, split a constant the way the assembler does, pick the right byte out of memory, and build a word from bytes with shifts and masks.

## Step 1: One word, two ways to read it

A SimpleCPU instruction is ten control bits, `{wA, rA, rB, aluOp, imm, selR}`, and each group steers one piece of the loop ([An instruction is a set of control bits](#/m5-cpu-1)). Hardware reads the groups with wires. Software can read them with shifts and masks ([Bits: logic and shift instructions](#/m5-rv-3)). The two are the same slicing.

```text
bit:     9    8 7   6 5   4 3    2    1 0
field:   wA   rA    rB    aluOp  imm  selR

ADD R3, R2  =  1 11 10 00 0 01  =  0x3C1

rA in software:  0x3C1 >> 7 = 0b111   (wA and rA are left)
                 0b111 AND 3 = 0b11 = 3   (R3)
```

Lab 7's aluOp numbering is `00` +, `01` -, `10` x, `11` AND. It is not Module 4's ALUControl, where `011` was OR.

```quiz
The switches hold `1 00 01 11 0 01` and the registers are R0 = 0xF6 and R1 = 0x3C. One clock edge happens. What changed?

- [ ] R0 = 0xFE, because aluOp `11` is OR. :: That is Module 4's numbering, where `011` was OR. In SimpleCPU, `11` is AND.
- [ ] R1 = 0x34, because the result is stored in rB. :: The register that is written is rA (bits 8:7). rB (bits 6:5) is only read.
- [x] R0 = 0x34, and R1 is unchanged.
- [ ] Nothing changed, because imm = 0 turns the write off. :: The write is turned on by wA (bit 9), which is 1. The imm bit is a don't-care when selR picks the ALU.

> wA = 1 writes a register, rA = 00 is R0, rB = 01 is R1, aluOp = 11 is AND, and selR = 01 sends the ALU result back. 0xF6 AND 0x3C = 0x34 goes into R0.
```

```code
title: Slice a SimpleCPU word
lang: riscv
hint: Press Check. Each field needs a shift to bring it to the bottom and a mask to cut off what is above it.
hint: rA is bits 8:7: shift right by 7, then keep 2 bits with `andi ..., 3`. rB is bits 6:5 and aluOp is bits 4:3.
hint: `srli t0, a0, 7`, `andi t0, t0, 3`, then the same with 5 and 3. Move the answers into `a0`, `a1`, `a2` last, because `a0` still holds the word until then.
Write `fields`: `a0` is a 10-bit SimpleCPU word. Return rA in `a0`, rB in `a1` and aluOp in `a2`, each as a number from 0 to 3.

~~~starter
fields:
  srli t0, a0, 7
  srli t1, a0, 5
  srli a2, a0, 3
  mv   a0, t0
  mv   a1, t1
  ret
~~~
~~~check
case: ADD R3, R2 = 0x3C1
  li a0, 0x3C1
  call fields
expect a0 = 3
expect a1 = 2
expect a2 = 0
case: MUL R0, R3 = 0x271
  li a0, 0x271
  call fields
expect a0 = 0
expect a1 = 3
expect a2 = 2
case: SUB R1, R2 = 0x2C9
  li a0, 0x2C9
  call fields
expect a0 = 1
expect a1 = 2
expect a2 = 1
case: AND R0, R1 = 0x239
  li a0, 0x239
  call fields
expect a0 = 0
expect a1 = 1
expect a2 = 3
~~~
~~~solution
fields:
  srli t0, a0, 7
  andi t0, t0, 3
  srli t1, a0, 5
  andi t1, t1, 3
  srli t2, a0, 3
  andi a2, t2, 3
  mv   a0, t0
  mv   a1, t1
  ret
~~~
```

## Step 2: The loop, one edge at a time, and one new instruction

The register file only stores at the rising clock edge ([Register files](#/m4-mem-3)). Between edges the ALU's answer just waits on the wires. So if you leave the switches alone and keep pressing the clock key, the same instruction runs once per press. Every register is 8 bits, so a sum that needs a ninth bit loses it.

```quiz
R0 = 1. The switches are left at `ADD R0, R0` (`1 00 00 00 0 01`) and you press the clock key again and again. After how many edges is R0 first 0?

- [x] 8: R0 goes 2, 4, ..., 128, and 128 + 128 = 256 needs a ninth bit, so 0 is stored.
- [ ] 7: R0 reaches 128 after seven edges, the largest power of two that fits in 8 bits. :: 128 is not 0. One more edge stores 128 + 128 = 256, whose low 8 bits are 0.
- [ ] Never: doubling a number that is not 0 can only give a bigger number, never 0. :: That is true for unlimited numbers. R0 has 8 bits, and 256 is 1 0000 0000, so the 1 is lost.
- [ ] 1: while the switches are held, the sum keeps feeding back until it runs out of bits. :: The register copies only at a rising edge. Holding the switches between edges changes nothing.

> Edge k stores 2^k, kept to 8 bits: 2, 4, 8, 16, 32, 64, 128, then 256, whose low 8 bits are 0. Each edge is exactly one trip around the loop.
```

Now a new instruction. Adding one means giving the result mux one more thing to choose, but all four `selR` values are used. So this block gives a job to a bit that had none. For `MOV rA, rB` (selR `10`), `imm` is a don't-care ([More instructions from one mux: MOV and constants](#/m5-cpu-2)). Make `imm = 1` mean `NOT rA, rB`: the result is every bit of `dataB` flipped.

This is our own extension, not part of Lab 7. It changes the rules: a MOV word that used to have `imm = 1` now does NOT. A bit is a don't-care only until someone gives it a job. The `imm` wire already reaches the mux (`.imm(instr[2])` in [LOAD, STORE and the output register](#/m5-cpu-3)), so only `resultmux` changes.

```text
NOT R2, R1  =  1 10 01 xx 1 10      R1 = 0x5A = 0101 1010
selR = 10, imm = 1  ->  result = ~dataB = 1010 0101 = 0xA5 -> R2
```

```code
title: A NOT instruction from a spare bit
lang: sv
hint: Press Check. Only the MOV rows fail: the starter ignores `imm` for selR `10`.
hint: Inside `case (selR)`, the `2'b10` line must now look at `imm`. Use `?:` and the operator `~`.
hint: `2'b10:   result = imm ? ~dataB : dataB;`
Change `resultmux` so that with `selR = 10` the result is `dataB` when `imm = 0` and `~dataB` when `imm = 1`. The other three selR values must behave exactly as before.

~~~starter
module resultmux(input logic [1:0] selR, input logic imm,
                 input logic [7:0] mdata, aluY, dataB,
                 output logic [7:0] result);
  always_comb
    case (selR)
      2'b00:   result = mdata;
      2'b01:   result = aluY;
      2'b10:   result = dataB;
      default: result = imm ? 8'hFF : 8'h01;
    endcase
endmodule
~~~
~~~check
logic [1:0] selR;
logic imm;
logic [7:0] mdata, aluY, dataB, result;
resultmux dut(.selR(selR), .imm(imm), .mdata(mdata), .aluY(aluY), .dataB(dataB), .result(result));
initial begin
  mdata = 8'h11; aluY = 8'h22; dataB = 8'h5A;
  selR = 2'b00; imm = 0; #1 `CHECK("LOAD, imm=0", result, 8'h11)
  selR = 2'b00; imm = 1; #1 `CHECK("LOAD, imm=1", result, 8'h11)
  selR = 2'b01; imm = 0; #1 `CHECK("ALU, imm=0", result, 8'h22)
  selR = 2'b01; imm = 1; #1 `CHECK("ALU, imm=1", result, 8'h22)
  selR = 2'b10; imm = 0; #1 `CHECK("MOV, imm=0", result, 8'h5A)
  selR = 2'b10; imm = 1; #1 `CHECK("NOT, dataB=0x5A", result, 8'hA5)
  dataB = 8'h00;
  selR = 2'b10; imm = 1; #1 `CHECK("NOT, dataB=0x00", result, 8'hFF)
  dataB = 8'hFF;
  selR = 2'b10; imm = 1; #1 `CHECK("NOT, dataB=0xFF", result, 8'h00)
  selR = 2'b10; imm = 0; #1 `CHECK("MOV, dataB=0xFF", result, 8'hFF)
  selR = 2'b11; imm = 0; #1 `CHECK("constant +1", result, 8'h01)
  selR = 2'b11; imm = 1; #1 `CHECK("constant -1", result, 8'hFF)
  $finish;
end
~~~
~~~solution
module resultmux(input logic [1:0] selR, input logic imm,
                 input logic [7:0] mdata, aluY, dataB,
                 output logic [7:0] result);
  always_comb
    case (selR)
      2'b00:   result = mdata;
      2'b01:   result = aluY;
      2'b10:   result = imm ? ~dataB : dataB;
      default: result = imm ? 8'hFF : 8'h01;
    endcase
endmodule
~~~
```

## Step 3: Constants the way the assembler splits them

`lui` loads the top 20 bits and `addi` adds a signed 12-bit number ([Constants: addi, li, mv and lui](#/m5-rv-2)). When the low part has bit 11 set, `addi` subtracts, and the `lui` number has to be one higher to make up for it.

```quiz
Predict the result in hex (8 digits, no `0x`):

~~~asm
lui  t0, 0x12345
addi t0, t0, -1
~~~

= 12344FFF
= 0x12344FFF
hint: `lui` puts 0x12345000 in `t0`. Then `addi` subtracts 1.
hint: Subtracting 1 from ...000 borrows from the digit on its left, all the way along the zeros.

> 0x12345000 - 1 = 0x12344FFF. The low 12 bits become FFF and the borrow runs into the upper digits. It is the same borrow that makes `li` choose a `lui` number one higher when the low part has bit 11 set.
```

The assembler has to do that arithmetic for every `li`. You do it now, from the other direction. Given any 32-bit number `x`, find the `lui` number `hi` and the `addi` number `lo` that rebuild it.

Trace with `x` = 0x12345FFF. The low 12 bits are 0xFFF, which as a 12-bit signed number is -1, so `lo` = -1. Then `x - lo` = 0x12346000, and its top 20 bits are `hi` = 0x12346. To get a signed 12-bit number from the low bits, shift left by 20 so bit 11 sits in the sign position, then shift right with `srai` ([Sign extension and zero extension](#/m1-sign-5) did the same job in hardware).

```code
title: Split a constant into lui and addi parts
lang: riscv
hint: Press Check. The starter's low part is 0..4095, but `addi` can only add -2048..2047.
hint: To sign-extend the low 12 bits: `slli t0, a0, 20`, then `srai t0, t0, 20`. That is `lo`. Then `hi` = (x - lo) >> 12, a logical shift.
hint: `slli t0, a0, 20`, `srai t0, t0, 20`, `sub t1, a0, t0`, `srli a0, t1, 12`, `mv a1, t0`, `ret`.
Write `splitconst`: `a0` is a 32-bit number `x`. Return `hi` in `a0` (the 20-bit `lui` number, 0 to 0xFFFFF) and `lo` in `a1` (the `addi` number, -2048 to 2047), so that `hi` x 4096 + `lo` gives `x` back.

~~~starter
splitconst:
  srli t0, a0, 12
  slli t1, a0, 20
  srli t1, t1, 20
  mv   a0, t0
  mv   a1, t1
  ret
~~~
~~~check
case: splitconst(0x12345678)
  li a0, 0x12345678
  call splitconst
expect a0 = 0x12345
expect a1 = 0x678
case: splitconst(0x12345FFF)
  li a0, 0x12345FFF
  call splitconst
expect a0 = 0x12346
expect a1 = -1
case: splitconst(0x800)
  li a0, 0x800
  call splitconst
expect a0 = 1
expect a1 = -2048
case: splitconst(0x7FFFF800)
  li a0, 0x7FFFF800
  call splitconst
expect a0 = 0x80000
expect a1 = -2048
case: splitconst(0xFFFFFFFF)
  li a0, 0xFFFFFFFF
  call splitconst
expect a0 = 0
expect a1 = -1
~~~
~~~solution
splitconst:
  slli t0, a0, 20
  srai t0, t0, 20
  sub  t1, a0, t0
  srli a0, t1, 12
  mv   a1, t0
  ret
~~~
```

## Step 4: Bytes in a word

A word is four bytes, and a little-endian machine puts the least significant byte at the lowest address ([Bytes, sign extension and little-endian](#/m5-mem-2)). `lb` extends a byte as a signed number and `lbu` as an unsigned one.

```quiz
`a0` holds the address of a word that was stored with `sw` from the value 0xFF80A1C2 (little-endian). After `lb t0, 2(a0)`, `lbu t1, 3(a0)` and `sub t2, t1, t0`, what is `t2`?

- [ ] 289 :: That comes from reading the bytes in big-endian order: byte 2 as 0xA1 (-95) and byte 3 as 0xC2 (194). RISC-V is little-endian, so byte 2 is 0x80.
- [ ] 127 :: That is 255 + (-128). But `sub` subtracts t0, and subtracting -128 adds 128: 255 + 128.
- [ ] -383 :: The order is wrong: `sub t2, t1, t0` is t1 - t0 = 255 - (-128), which is positive.
- [x] 383

> Little-endian puts C2, A1, 80, FF at addresses 0, 1, 2, 3. `lb` of byte 2 reads 0x80 and sign-extends it to -128. `lbu` of byte 3 reads 0xFF as 255. 255 - (-128) = 383.
```

```code
title: Four bytes into one word
lang: riscv
hint: Press Check. The starter does not cut the arguments down to one byte each, so a big argument leaks into the next byte.
hint: `andi` with 0xFF keeps one byte. Cut first, then shift, then `or` the four pieces together.
hint: `andi a1, a1, 0xFF`, `slli a1, a1, 8` (and the same for `a2` with 16 and `a3` with 24), then `andi a0, a0, 0xFF` and three `or`s.
Write `pack4`: the arguments `a0`, `a1`, `a2`, `a3` are bytes 0 to 3. Use only the low 8 bits of each argument. Return the word that holds them, with `a0` as the lowest-addressed byte, so that `sw` would store the arguments in memory in the order given.

~~~starter
pack4:
  slli a1, a1, 8
  slli a2, a2, 16
  slli a3, a3, 24
  or   a0, a0, a1
  or   a0, a0, a2
  or   a0, a0, a3
  ret
~~~
~~~check
case: pack4(0x78, 0x56, 0x34, 0x12)
  li a0, 0x78
  li a1, 0x56
  li a2, 0x34
  li a3, 0x12
  call pack4
expect a0 = 0x12345678
case: extra bits are cut off
  li a0, 0x1AB
  li a1, 1
  li a2, 2
  li a3, 3
  call pack4
expect a0 = 0x030201AB
case: pack4(0, 0x1FF, 0x2EE, 0) = 0x00EEFF00
  li a0, 0
  li a1, 0x1FF
  li a2, 0x2EE
  li a3, 0
  call pack4
expect a0 = 0x00EEFF00
case: pack4(-1, 0, 0, 0)
  li a0, -1
  li a1, 0
  li a2, 0
  li a3, 0
  call pack4
expect a0 = 0x000000FF
case: pack4(0, 0, 0, -1)
  li a0, 0
  li a1, 0
  li a2, 0
  li a3, -1
  call pack4
expect a0 = 0xFF000000
case: stored in the order given
  li a0, 0x11
  li a1, 0x22
  li a2, 0x33
  li a3, 0x44
  call pack4
  addi sp, sp, -4
  sw a0, 0(sp)
  lbu a1, 0(sp)
  lbu a2, 3(sp)
  addi sp, sp, 4
expect a1 = 0x11
expect a2 = 0x44
~~~
~~~solution
pack4:
  andi a0, a0, 0xFF
  andi a1, a1, 0xFF
  slli a1, a1, 8
  andi a2, a2, 0xFF
  slli a2, a2, 16
  andi a3, a3, 0xFF
  slli a3, a3, 24
  or   a0, a0, a1
  or   a0, a0, a2
  or   a0, a0, a3
  ret
~~~
```

## Step 5: Put it together: replace one byte

A mask has to clear a byte before a new one goes in. `or` alone only adds bits.

```quiz
`w` = 0x12345678. Someone puts 0xAB into byte 2 by shifting 0xAB left by 16 and using only `or`, with no clearing first. Type the result in hex (8 digits, no `0x`).

= 12BF5678
= 0x12BF5678
hint: 0xAB shifted left by 16 is 0x00AB0000. Byte 2 of `w` is 0x34.
hint: `or` combines bit by bit: 0x34 OR 0xAB.

> 0x34 OR 0xAB = 0xBF, so the result is 0x12BF5678, not 0x12AB5678. The old bits stay. To replace a byte, first AND with a mask that has 0s over that byte, then OR the new byte in.
```

Write `setbyte(w, k, b)`: return `w` with byte `k` (0 to 3, byte 0 is the lowest) replaced by the low byte of `b`. The byte starts at bit 8k, so `slli` by 3 turns `k` into the shift. Build the mask with `li`, a shift and `not`. Here is the whole job for `setbyte(0x12345678, 2, 0xAB)`, where the shift is 16:

```text
0xFF << 16          = 0x00FF0000   ones over byte 2
not                 = 0xFF00FFFF   a hole over byte 2
w AND hole          = 0x12005678   old byte cleared
0xAB << 16          = 0x00AB0000   new byte in place
OR the two          = 0x12AB5678
```

```code
title: setbyte
lang: riscv
hint: Press Check. The starter only does the `or`, so the old byte is still there.
hint: Make a hole: `li t1, 255`, `sll t1, t1, t0`, `not t1, t1`, `and a0, a0, t1`. Then cut `b` to one byte and shift it into the hole.
hint: `slli t0, a1, 3`, the four mask lines above, `andi a2, a2, 0xFF`, `sll a2, a2, t0`, `or a0, a0, a2`, `ret`.
Write `setbyte`: `a0` = `w`, `a1` = `k`, `a2` = `b`. Return the new word in `a0`. Use only the low 8 bits of `b`.

~~~starter
setbyte:
  slli t0, a1, 3
  andi a2, a2, 0xFF
  sll  a2, a2, t0
  or   a0, a0, a2
  ret
~~~
~~~check
case: setbyte(0x12345678, 2, 0xAB) = 0x12AB5678
  li a0, 0x12345678
  li a1, 2
  li a2, 0xAB
  call setbyte
expect a0 = 0x12AB5678
case: setbyte(-1, 0, 0) = 0xFFFFFF00
  li a0, -1
  li a1, 0
  li a2, 0
  call setbyte
expect a0 = 0xFFFFFF00
case: setbyte(0x12345678, 3, 0x1CD) = 0xCD345678
  li a0, 0x12345678
  li a1, 3
  li a2, 0x1CD
  call setbyte
expect a0 = 0xCD345678
case: setbyte(0x12345678, 1, 0x1CD) = 0x1234CD78
  li a0, 0x12345678
  li a1, 1
  li a2, 0x1CD
  call setbyte
expect a0 = 0x1234CD78
case: setbyte(0xAABBCCDD, 0, 0x11) = 0xAABBCC11
  li a0, 0xAABBCCDD
  li a1, 0
  li a2, 0x11
  call setbyte
expect a0 = 0xAABBCC11
case: setbyte(0, 1, 0xFF) = 0x0000FF00
  li a0, 0
  li a1, 1
  li a2, 0xFF
  call setbyte
expect a0 = 0x0000FF00
~~~
~~~solution
setbyte:
  slli t0, a1, 3        # bit position of byte k
  li   t1, 255
  sll  t1, t1, t0       # ones over byte k
  not  t1, t1           # zeros over byte k, ones elsewhere
  and  a0, a0, t1       # clear the old byte
  andi a2, a2, 0xFF
  sll  a2, a2, t0
  or   a0, a0, a2       # put the new byte in
  ret
~~~
```

## Recap

- A SimpleCPU word is groups of bits that steer the datapath, and shifts and masks slice it the same way wires do.
- The register file stores only at the clock edge, so each edge is one trip around the loop, and an 8-bit register drops any ninth bit.
- A don't-care bit can be given a job (here `imm` turns MOV into NOT), but then it is no longer a don't-care.
- `lui` + `addi` splits a constant into a top part and a signed low part, and bit 11 of the low part forces the top part up by one.
- Little-endian puts the lowest byte at the lowest address, and `lb` / `lbu` choose how a byte is extended.
- To replace part of a word: AND with a hole mask, then OR the new bits in.
