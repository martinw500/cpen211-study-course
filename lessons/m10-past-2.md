# Past exam questions: numbers, assembly and C

Real questions from Harvey Mudd's E85 finals: floating point, C memory layout, machine code, two assembly programs and a device driver. One of the assembly questions was written for ARM, so it is adapted to RISC-V here.

## Step 1: Floating point

An IEEE single-precision number is 1 sign bit, 8 exponent bits (stored with 127 added) and 23 fraction bits with a hidden leading 1 ([the lesson](#/m4-num-3)).

```quiz
From the E85 final, Spring 2020: "Express the IEEE 754 floating point number C1BE0000 in base 10."

= -23.75
hint: 1100 0001 1011 1110 0...: the sign is 1, the exponent is 1000 0011, and the fraction starts 0111 11.
hint: The exponent is 131 − 127 = 4. So the number is −1.011111 × 2⁴ = −10111.11 in binary.

> 10111.11 in binary is 16 + 4 + 2 + 1 + 0.5 + 0.25 = 23.75, and the sign bit makes it −23.75.
```

```quiz
From the E85 final, Spring 2023: "Compute 0x3FA00000 * 0xC0600000, treating both numbers as IEEE single-precision floating point. Express your result in hexadecimal." Type the 8 hex digits, without 0x.

= C08C0000
= 0xC08C0000
hint: Turn each one into decimal first. 0x3FA00000 has exponent 0 and fraction .01, so it is 1.25.
hint: 0xC0600000 is −1.11 × 2¹ = −3.5. The product is −4.375 = −100.011 in binary. Now pack it again.

> 1.25 × −3.5 = −4.375 = −1.00011 × 2². Sign 1, exponent 2 + 127 = 129 = 1000 0001, fraction 00011 and then zeros: 1100 0000 1000 1100 0... = C08C0000.
```

```quiz
From the E85 final, Fall 2019: "Interpret A = 0x40D40000 and B = 0xC0C80000 as IEEE single-precision floating point numbers. Compute their sum C = A + B, and write the result as a floating-point number in hexadecimal." Type the 8 hex digits, without 0x.

= 3EC00000
= 0x3EC00000
hint: A = 6.625 and B = −6.25.
hint: The sum is 0.375 = 0.011 in binary = 1.1 × 2⁻². The stored exponent is −2 + 127 = 125.

> 0.375 = 1.1 × 2⁻². Sign 0, exponent 125 = 0111 1101, fraction 1 and then zeros: 0011 1110 1100 0... = 3EC00000. Two close numbers nearly cancel, so the exponent drops a lot: that is the renormalizing step.
```

## Step 2: Where things sit in memory

From the E85 final, Spring 2020: "Assume the array c is initialized at a base memory address of 0x2000_0000 and is running on a 32-bit architecture". On such a machine `unsigned int` and `unsigned long` both take 4 bytes.

```c
typedef struct car {
  char make[56];
  char model[16];
  unsigned int year;
  unsigned long num_seats;
} car;

car myCar;
unsigned long carSize = sizeof(myCar);
car c[10];
unsigned long *y = &c[5].year;
```

```quiz
"(a) What is the value of carSize? (b) What is the value of y?" Type carSize in decimal, then y in hex as `0x` and 8 digits, with a space between them.

= 80 0x200001D8
hint: carSize: 56 + 16 + 4 + 4. Every field already sits at a multiple of 4, so there is no padding.
hint: c[5] starts 5 × 80 = 400 bytes in, and `year` is 56 + 16 = 72 bytes further. Turn 472 into hex.

> carSize = 80. y = 0x20000000 + 5 × 80 + 72 = 0x20000000 + 472, and 472 = 0x1D8. The `&` means nothing is loaded: y is only an address ([structs](#/m6-ptr-5)).
```

## Step 3: Machine code back to assembly

From the E85 final, Spring 2020: "Translate the following RISC-V instruction from machine code to its corresponding assembly instruction. ... 0x012E1A93". The exam attaches the instruction tables. You need the I-type format:

```figure
fields
An I-type instruction. Click a field to see its bits.
31:20 imm[11:0], 19:15 rs1, 14:12 funct3, 11:7 rd, 6:0 op
```

With op = 0010011, funct3 picks the operation: 000 is `addi`, 001 is `slli`, 100 is `xori`.

```quiz
Type the instruction using `x` register numbers, such as `addi x1, x2, 3`.

= slli x21, x28, 18
= slli x21,x28,18
= slli s5, t3, 18
hint: In binary: 000000010010 11100 001 10101 0010011.
hint: funct3 = 001 is `slli`. rd = 10101 = 21, rs1 = 11100 = 28, and the shift amount is in the low 5 bits of the immediate.

> Cut the 32 bits from the right: op = 0010011, rd = 21, funct3 = 001, rs1 = 28, imm = 18. So `slli x21, x28, 18`, which is `slli s5, t3, 18` ([encoding lessons](#/m5-enc-2)).
```

## Step 4: Nested loops in assembly

```code
title: From the E85 final, Spring 2020: matrix times vector
lang: riscv
hint: A[i][j] is word 3·i + j of A, so its address is s3 + 4·(3i + j). x[j] is at s4 + 4j and y[i] is at s5 + 4i.
hint: Outer loop: `s2 = 0`, run the inner loop for j = 0..2, then store s2 in y[i]. Set j back to 0 *inside* the outer loop.
hint: Inner body: `slli t0, s0, 1`, `add t0, t0, s0` (3i), `add t0, t0, s1`, `slli t0, t0, 2`, `add t0, t0, s3`, `lw t1, 0(t0)`, then the same idea for x[j], `mul`, and `add s2, s2, t1`.
"Write RISC-V assembly code to implement the following function, which performs matrix-vector multiplication. ... Use s0 for i, s1 for j, and s2 for temp. The base address of A is stored in s3, the base address of x is stored in s4, and the base address of y is stored in s5."

~~~c
int A[3][3];
int x[3];
int y[3];
int i, j, temp;
for (i = 0; i < 3; i++)
{
    temp = 0;
    for (j = 0; j < 3; j++)
    {
        temp += A[i][j]*x[j];
    }
    y[i] = temp;
}
~~~

Here it is called as `matvec`, so end with `ret`. As in the exam, the addresses are already in s3 to s5, and you may change s0 to s2 without saving them.

~~~starter
matvec:
  li s0, 0          # i = 0
  ret
~~~
~~~check
case: A = 1..9, x = (1, 0, 2)
  addi sp, sp, -64
  li t0, 1
  sw t0, 0(sp)
  li t0, 2
  sw t0, 4(sp)
  li t0, 3
  sw t0, 8(sp)
  li t0, 4
  sw t0, 12(sp)
  li t0, 5
  sw t0, 16(sp)
  li t0, 6
  sw t0, 20(sp)
  li t0, 7
  sw t0, 24(sp)
  li t0, 8
  sw t0, 28(sp)
  li t0, 9
  sw t0, 32(sp)
  li t0, 1
  sw t0, 36(sp)
  li t0, 0
  sw t0, 40(sp)
  li t0, 2
  sw t0, 44(sp)
  li t0, 99
  sw t0, 48(sp)
  li t0, 99
  sw t0, 52(sp)
  li t0, 99
  sw t0, 56(sp)
  mv s3, sp
  addi s4, sp, 36
  addi s5, sp, 48
  call matvec
  lw a0, 48(sp)
  lw a1, 52(sp)
  lw a2, 56(sp)
  addi sp, sp, 64
expect a0 = 7
expect a1 = 16
expect a2 = 25
case: A with a negative, x = (5, 6, -7)
  addi sp, sp, -64
  li t0, 2
  sw t0, 0(sp)
  li t0, 0
  sw t0, 4(sp)
  li t0, 0
  sw t0, 8(sp)
  li t0, 0
  sw t0, 12(sp)
  li t0, -3
  sw t0, 16(sp)
  li t0, 0
  sw t0, 20(sp)
  li t0, 1
  sw t0, 24(sp)
  li t0, 1
  sw t0, 28(sp)
  li t0, 1
  sw t0, 32(sp)
  li t0, 5
  sw t0, 36(sp)
  li t0, 6
  sw t0, 40(sp)
  li t0, -7
  sw t0, 44(sp)
  li t0, 99
  sw t0, 48(sp)
  li t0, 99
  sw t0, 52(sp)
  li t0, 99
  sw t0, 56(sp)
  mv s3, sp
  addi s4, sp, 36
  addi s5, sp, 48
  call matvec
  lw a0, 48(sp)
  lw a1, 52(sp)
  lw a2, 56(sp)
  addi sp, sp, 64
expect a0 = 10
expect a1 = -18
expect a2 = 4
~~~
~~~solution
matvec:
  li   s0, 0            # i = 0
outer:
  li   s2, 0            # temp = 0
  li   s1, 0            # j = 0
inner:
  slli t0, s0, 1
  add  t0, t0, s0       # 3i
  add  t0, t0, s1       # 3i + j
  slli t0, t0, 2
  add  t0, t0, s3
  lw   t1, 0(t0)        # A[i][j]
  slli t0, s1, 2
  add  t0, t0, s4
  lw   t2, 0(t0)        # x[j]
  mul  t1, t1, t2
  add  s2, s2, t1
  addi s1, s1, 1
  li   t3, 3
  blt  s1, t3, inner
  slli t0, s0, 2
  add  t0, t0, s5
  sw   s2, 0(t0)        # y[i] = temp
  addi s0, s0, 1
  blt  s0, t3, outer
  ret
~~~
```

## Step 5: Comparing two strings

```code
title: Based on the E85 final, Fall 2019: strcmp
lang: riscv
hint: Load one byte from each string with `lbu`. What are the two ways the loop can stop?
hint: If the bytes differ, decide 1 or −1. If they are the same and are 0, both strings ended together: return 0. Otherwise move both pointers on by 1.
hint: The 0 at the end of a string is smaller than every letter, so "E85" against "E85A" needs no special case: 0 is less than 'A', so the first string comes earlier.
The original question was for ARM. This is the same task for RISC-V: "Write an assembly language function to compare two strings. The answer should be 1 if the first string comes earlier in alphabetical (ASCII) order than the second, -1 if the first string comes later than the second, and 0 if the strings are identical."

`a0` and `a1` hold the addresses of two null-terminated strings. Return the result in `a0`. The exam's examples:

~~~text
strcmp("Alicia", "Ben") = 1
strcmp("MIT", "HMC") = -1
strcmp("Finals", "Finals") = 0
strcmp("E85A", "E85") = -1
strcmp("cash", "ca$h") = -1     's' is 115 and '$' is 36
~~~

(C's own `strcmp` uses the opposite signs.)

~~~starter
strcmp:
  li a0, 0
  ret
~~~
~~~check
case: strcmp("Alicia", "Ben") = 1
  addi sp, sp, -64
  li t0, 0x63696c41
  sw t0, 0(sp)
  li t0, 0x6169
  sw t0, 4(sp)
  li t0, 0x6e6542
  sw t0, 32(sp)
  mv a0, sp
  addi a1, sp, 32
  call strcmp
  addi sp, sp, 64
expect a0 = 1
case: strcmp("MIT", "HMC") = -1
  addi sp, sp, -64
  li t0, 0x54494d
  sw t0, 0(sp)
  li t0, 0x434d48
  sw t0, 32(sp)
  mv a0, sp
  addi a1, sp, 32
  call strcmp
  addi sp, sp, 64
expect a0 = -1
case: strcmp("Finals", "Finals") = 0
  addi sp, sp, -64
  li t0, 0x616e6946
  sw t0, 0(sp)
  li t0, 0x736c
  sw t0, 4(sp)
  li t0, 0x616e6946
  sw t0, 32(sp)
  li t0, 0x736c
  sw t0, 36(sp)
  mv a0, sp
  addi a1, sp, 32
  call strcmp
  addi sp, sp, 64
expect a0 = 0
case: strcmp("E85A", "E85") = -1
  addi sp, sp, -64
  li t0, 0x41353845
  sw t0, 0(sp)
  li t0, 0
  sw t0, 4(sp)
  li t0, 0x353845
  sw t0, 32(sp)
  mv a0, sp
  addi a1, sp, 32
  call strcmp
  addi sp, sp, 64
expect a0 = -1
case: strcmp("E85", "E85A") = 1
  addi sp, sp, -64
  li t0, 0x353845
  sw t0, 0(sp)
  li t0, 0x41353845
  sw t0, 32(sp)
  li t0, 0
  sw t0, 36(sp)
  mv a0, sp
  addi a1, sp, 32
  call strcmp
  addi sp, sp, 64
expect a0 = 1
case: strcmp("cash", "ca$h") = -1
  addi sp, sp, -64
  li t0, 0x68736163
  sw t0, 0(sp)
  li t0, 0
  sw t0, 4(sp)
  li t0, 0x68246163
  sw t0, 32(sp)
  li t0, 0
  sw t0, 36(sp)
  mv a0, sp
  addi a1, sp, 32
  call strcmp
  addi sp, sp, 64
expect a0 = -1
case: strcmp("", "") = 0
  addi sp, sp, -64
  li t0, 0
  sw t0, 0(sp)
  li t0, 0
  sw t0, 32(sp)
  mv a0, sp
  addi a1, sp, 32
  call strcmp
  addi sp, sp, 64
expect a0 = 0
~~~
~~~solution
strcmp:
  lbu  t0, 0(a0)
  lbu  t1, 0(a1)
  bltu t0, t1, earlier
  bltu t1, t0, later
  beq  t0, zero, same
  addi a0, a0, 1
  addi a1, a1, 1
  j    strcmp
earlier:
  li   a0, 1
  ret
later:
  li   a0, -1
  ret
same:
  li   a0, 0
  ret
~~~
```

## Step 6: Talking to a device in C

From the E85 final, Spring 2023: an analog-to-digital converter (ADC) has two 32-bit registers, starting at address 0x10019000.

```figure
map
The two registers in memory
0x10019000 | ADCCON | control and status
0x10019004 | ADCVAL | the result
```

```figure
fields
The bits of ADCCON. Click a field.
31:3 Reserved - Do Not Modify, 2 DONE, 1 START, 0 ON
```

"Before using the converter, initialize it by writing a 1 to the ON bit of ADCCON. To take a reading, write a 1 to the START bit. Wait for the DONE bit to become 1, then read the result from ADCVAL."

```quiz
"Write C code declaring pointers ADCCON and ADCVAL to access the peripheral." Which declaration of ADCVAL is right?

- [ ] `uint32_t ADCVAL = 0x10019004;` :: This is a number, not a pointer. Nothing is ever read from the device.
- [ ] `volatile uint32_t *ADCVAL = (uint32_t *)0x10019000 + 4;` :: Pointer arithmetic counts in elements, so + 4 on a `uint32_t *` adds 16 bytes: 0x10019010.
- [x] `volatile uint32_t *ADCVAL = (uint32_t *)0x10019004;`
- [ ] `uint32_t *ADCVAL = (uint32_t *)0x10019004;` :: The address is right, but without `volatile` the compiler may read a register once and reuse the old value.

> The register is at base + 4 bytes = 0x10019004. `volatile` tells the compiler that every read must really happen, because the device changes the value by itself ([volatile](#/m6-io-2)).
```

```code
title: From the E85 final, Spring 2023: the ADC driver
lang: c
hint: "Do Not Modify" the other bits means: change one bit and keep the rest. Use `|=` with a mask, not `=`.
hint: ON is bit 0, so its mask is `1 << 0`. START is `1 << 1` and DONE is `1 << 2`.
hint: Read: `*ADCCON |= (1 << 1);` then `while ((*ADCCON & (1 << 2)) == 0) { }` then `return *ADCVAL;`
"Write a C function to initialize the ADC" and "Write a C function to read the ADC."

There is no ADC on your laptop, so the array `fake_adc` stands in for the two registers, and the check sets DONE for you before calling `ADCRead`.

~~~starter
uint32_t fake_adc[2];                          /* stands in for 0x10019000 */
volatile uint32_t *ADCCON = &fake_adc[0];
volatile uint32_t *ADCVAL = &fake_adc[1];

void ADCInit(void) {
}

uint32_t ADCRead(void) {
  return 0;
}
~~~
~~~check
fake_adc[0] = 0xABCD0000;
ADCInit();
CHECK("ADCInit sets ON and keeps the reserved bits: 0xABCD0001", 0xABCD0001, fake_adc[0]);
fake_adc[0] = 0xABCD0005;
fake_adc[1] = 1234;
CHECK("ADCRead returns ADCVAL", 1234, ADCRead());
CHECK_TRUE("ADCRead set START (bit 1)", (fake_adc[0] & 2) != 0, "bit 1 of ADCCON is still 0");
CHECK("ADCRead kept ON and the reserved bits", 0xABCD0001, fake_adc[0] & ~6u);
fake_adc[0] = 5;
fake_adc[1] = 77;
CHECK("a second reading", 77, ADCRead());
~~~
~~~solution
uint32_t fake_adc[2];                          /* stands in for 0x10019000 */
volatile uint32_t *ADCCON = &fake_adc[0];
volatile uint32_t *ADCVAL = &fake_adc[1];

void ADCInit(void) {
  *ADCCON |= (1 << 0);
}

uint32_t ADCRead(void) {
  *ADCCON |= (1 << 1);
  while ((*ADCCON & (1 << 2)) == 0) { }
  return *ADCVAL;
}
~~~
```

```quiz
A student leaves `volatile` off both pointers. The driver works in a debug build, but hangs in `ADCRead` when compiled with optimization, even though the ADC finishes. Why?

- [ ] The optimizer removes `*ADCCON |= (1 << 1);`, so the conversion never starts at all. :: A store through an ordinary pointer may be moved or merged, but this one is still needed by the read that follows.
- [x] The condition is loaded once, and that old value is then tested forever.
- [ ] The optimizer makes the loop run so fast that the ADC never gets a chance to set DONE. :: The ADC runs on its own hardware. A loop on the processor can't slow it down.
- [ ] Optimized code reads ADCVAL first, so the DONE bit is cleared before the loop begins. :: Nothing in the loop's condition depends on ADCVAL, and reading early would give a wrong value, not a hang.

> Nothing in the loop changes `*ADCCON`, so the compiler may keep its value in a register and never load it again. `volatile` forces a fresh `lw` on every pass.
```

## Recap

- Floats: unpack to binary scientific form, do the arithmetic in decimal or binary, then pack again.
- Addresses in C: base + index × size + offset of the field. `&` never loads.
- In assembly, write the address formula first. Most bugs in nested loops are a missing × 4 or an inner counter that isn't reset.
- Devices: `volatile`, a mask per bit, `|=` to set one bit, and a loop that waits for "done".
