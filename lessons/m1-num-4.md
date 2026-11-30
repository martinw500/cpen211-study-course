# Bytes, words and big powers of two

```video
1GSjbWt0c9M | Representing Numbers and Letters with Binary: Crash Course Computer Science #4 · CrashCourse · 11 min
```

By the end of this lesson you can use the names for groups of bits, join and split buses in SystemVerilog, and estimate sizes such as 2^24 without a calculator.

## Step 1: Names for groups of bits, and joining them

Groups of bits have standard names:

```text
name      bits   what it is
bit         1    one binary digit
nibble      4    one hex digit
byte        8    two hex digits, 256 values (0 to 255)
word       32    the natural size of data in the CPU you will study (a 32-bit word)
```

A word is whatever size a given processor handles in one go. In this course it is 32 bits, which is 4 bytes or 8 nibbles. Inside any number, the leftmost bit is the **most significant bit** (msb), because it has the biggest column value. The rightmost bit is the **least significant bit** (lsb). The same names apply to bytes: the leftmost byte of a word is its most significant byte.

```quiz
From DDCA Exercise 1.43: "How many bytes are in a 32-bit word? How many nibbles are in the 32-bit word?" Type the two numbers separated by a comma, bytes first.

= 4,8
hint: A byte is 8 bits. How many times does 8 go into 32?
hint: A nibble is 4 bits.

> 32 ÷ 8 = 4 bytes and 32 ÷ 4 = 8 nibbles. That also matches hex: a 32-bit word is 8 hex digits, and every pair of digits is a byte.
```

SystemVerilog joins buses with curly braces. `{a, b}` is the **concatenation** of `a` and `b`: a wider bus with `a`'s wires on the left (the most significant side) and `b`'s on the right. Its width is the width of `a` plus the width of `b`.

```systemverilog
module combine(input logic [3:0] hi, lo, output logic [7:0] byte_out);
  assign byte_out = {hi, lo};
endmodule
```

With `hi = 4'hA` and `lo = 4'h5`, `byte_out` is `8'hA5`. Nothing is added or computed. The wires are just lined up side by side.

```code
title: Join two nibbles
lang: sv
hint: The upper nibble goes on the left of the braces.
hint: `{a, b}` puts `a` in the upper four bits.
hint: `assign y = {hi, lo};`
Write the module `join_nibbles`: the 8-bit output `y` has `hi` in its upper four bits and `lo` in its lower four bits.

~~~starter
module join_nibbles(input logic [3:0] hi, lo, output logic [7:0] y);
  assign y = {lo, hi};
endmodule
~~~
~~~check
logic [3:0] hi, lo;
logic [7:0] y;
join_nibbles dut(.hi(hi), .lo(lo), .y(y));
initial begin
  hi = 4'hA; lo = 4'h5; #1 `CHECK("hi=A lo=5", y, 8'hA5)
  hi = 4'h0; lo = 4'hF; #1 `CHECK("hi=0 lo=F", y, 8'h0F)
  hi = 4'h3; lo = 4'hC; #1 `CHECK("hi=3 lo=C", y, 8'h3C)
  $finish;
end
~~~
~~~solution
module join_nibbles(input logic [3:0] hi, lo, output logic [7:0] y);
  assign y = {hi, lo};
endmodule
~~~
```

A part can be a single bit too. The next module builds a 4-bit number from one extra wire and a 3-bit bus.

```code
title: One bit in front
lang: sv
hint: The single bit `top` is the leftmost wire, then the 3-bit bus.
hint: The result is 1 + 3 = 4 bits wide.
hint: `assign y = {top, rest};`
Write the module `put_in_front`: the 4-bit output `y` is the wire `top` as its most significant bit, followed by the three bits of `rest`.

~~~starter
module put_in_front(input logic top, input logic [2:0] rest, output logic [3:0] y);
  assign y = {rest, top};
endmodule
~~~
~~~check
logic top;
logic [2:0] rest;
logic [3:0] y;
put_in_front dut(.top(top), .rest(rest), .y(y));
initial begin
  top = 1; rest = 3'b010; #1 `CHECK("top=1 rest=010", y, 4'b1010)
  top = 0; rest = 3'b111; #1 `CHECK("top=0 rest=111", y, 4'b0111)
  top = 1; rest = 3'b000; #1 `CHECK("top=1 rest=000", y, 4'b1000)
  $finish;
end
~~~
~~~solution
module put_in_front(input logic top, input logic [2:0] rest, output logic [3:0] y);
  assign y = {top, rest};
endmodule
~~~
```

## Step 2: Bytes inside a word

A 32-bit word has bit numbers 31 down to 0. Its four bytes sit in fixed places:

```text
bit numbers:  31 ... 24   23 ... 16   15 ... 8   7 ... 0
byte:           byte 3      byte 2      byte 1    byte 0
              (most sig.)                       (least sig.)
```

You already know the part select, `w[31:24]`, from the last lesson. It gives the most significant byte. A whole number such as `32'h1234_5678` has these bytes: byte 3 is `12`, byte 2 is `34`, byte 1 is `56` and byte 0 is `78`.

You can take a bus apart with part selects and put it back together with braces, in a different order. Reordering bytes this way is something real hardware does when two machines disagree about which byte comes first.

```code
title: Pick out two bytes
lang: sv
hint: Byte 3 is the leftmost eight bits, and byte 0 is the rightmost eight.
hint: Byte 3 is bits 31 down to 24. Byte 0 is bits 7 down to 0.
hint: `assign msb_byte = w[31:24];` and `assign lsb_byte = w[7:0];`
Write the module `end_bytes`: for the 32-bit input `w`, output `msb_byte` is the most significant byte and `lsb_byte` is the least significant byte.

~~~starter
module end_bytes(input logic [31:0] w, output logic [7:0] msb_byte, lsb_byte);
  assign msb_byte = w[7:0];
  assign lsb_byte = w[31:24];
endmodule
~~~
~~~check
logic [31:0] w;
logic [7:0] msb_byte, lsb_byte;
end_bytes dut(.w(w), .msb_byte(msb_byte), .lsb_byte(lsb_byte));
initial begin
  w = 32'h1234_5678; #1
  `CHECK("w=12345678 -> msb_byte", msb_byte, 8'h12)
  `CHECK("w=12345678 -> lsb_byte", lsb_byte, 8'h78)
  w = 32'hDEAD_BEEF; #1
  `CHECK("w=DEADBEEF -> msb_byte", msb_byte, 8'hDE)
  `CHECK("w=DEADBEEF -> lsb_byte", lsb_byte, 8'hEF)
  $finish;
end
~~~
~~~solution
module end_bytes(input logic [31:0] w, output logic [7:0] msb_byte, lsb_byte);
  assign msb_byte = w[31:24];
  assign lsb_byte = w[7:0];
endmodule
~~~
```

```code
title: Swap two bytes
lang: sv
hint: Take each byte with a part select, then join them in the opposite order.
hint: The upper byte is `a[15:8]` and the lower byte is `a[7:0]`. The result needs the lower byte on the left.
hint: `assign y = {a[7:0], a[15:8]};`
Write the module `swap16`: the 16-bit output `y` is the input `a` with its two bytes swapped. `16'h1234` becomes `16'h3412`.

~~~starter
module swap16(input logic [15:0] a, output logic [15:0] y);
  assign y = a;
endmodule
~~~
~~~check
logic [15:0] a, y;
swap16 dut(.a(a), .y(y));
initial begin
  a = 16'h1234; #1 `CHECK("a=1234", y, 16'h3412)
  a = 16'hA500; #1 `CHECK("a=A500", y, 16'h00A5)
  a = 16'hFFFF; #1 `CHECK("a=FFFF", y, 16'hFFFF)
  $finish;
end
~~~
~~~solution
module swap16(input logic [15:0] a, output logic [15:0] y);
  assign y = {a[7:0], a[15:8]};
endmodule
~~~
```

## Step 3: Kilo, mega and giga, and estimating

Computers count in powers of two, so the prefixes mean powers of two too:

```text
2^10 = 1,024              about a thousand      kilo  (K)
2^20 = 1,048,576          about a million       mega  (M)
2^30 = 1,073,741,824      about a billion       giga  (G)
```

2^10 is 1024, which is close to 1000. That is why the prefixes are borrowed. It also gives you a way to **estimate** a big power of two with no calculator: split the exponent into a multiple of 10 and a small remainder, and multiply.

```text
2^24 = 2^4 × 2^20 = 16 × (about a million) = about 16 million
2^32 = 2^2 × 2^30 =  4 × (about a billion) = about 4 billion
```

So a 32-bit number has about 4 billion different values, and 2^24 is about 16 million. This is the estimate from Lecture 1 (Sep 10), slide 30.

```quiz
Estimate 2^26 without a calculator. Which is closest?

- [ ] About 26 million :: The exponent is not the answer. Splitting gives 2^6 × 2^20, so multiply by 64, not by 26.
- [x] About 64 million
- [ ] About 6 million :: 2^6 = 64, not 6. Then multiply it by about a million.
- [ ] About 640 thousand :: 2^20 is about a million, not a thousand, so the answer is millions.

> 2^26 = 2^6 × 2^20 = 64 × (about a million) = about 64 million. The exact value is 67,108,864. Split the exponent into tens and a small remainder.
```

```quiz
From DDCA Exercise 1.49: "A memory on the Pentium II microprocessor is organized as a rectangular array of bits with 2^8 rows and 2^9 columns. Estimate how many bits it has without using a calculator." Type the exponent N so that the answer is 2^N.

= 17
hint: The array has rows × columns bits. When you multiply powers of two, add the exponents.
hint: 2^8 × 2^9 = 2^(8+9).

> Rows times columns is 2^8 × 2^9 = 2^17. Splitting: 2^17 = 2^7 × 2^10 = 128 × (about a thousand), so about 128 thousand bits (128 Kbits). Multiplying powers of two just adds their exponents.
```

## Step 4: KB, KiB and the size on the box

There is a catch. Hard drive makers use **kilo = 1000** and **giga = 10^9**, because it sounds bigger and it is easier for them. Your operating system counts in powers of two, where a "gigabyte" means 2^30 bytes. To avoid confusion, the powers-of-two units have their own names: **KiB, MiB, GiB** (the "i" stands for binary). So:

```text
1 GB  (drive maker) = 1,000,000,000 bytes
1 GiB (computer)    = 1,073,741,824 bytes   (2^30)
```

A drive sold as "50 GB" holds 50 × 10^9 bytes. In GiB that is 50 × 10^9 ÷ 2^30, a bit less than 50. This is why a new drive looks smaller than its box says.

```quiz
From DDCA Exercise 1.47: "Hard drive manufacturers use the term "megabyte" to mean 10^6 bytes and "gigabyte" to mean 10^9 bytes. How many real GBs (i.e., GiBs) of music can you store on a 50 GB hard drive?"

- [ ] Exactly 50 GiB. :: The drive's 50 GB is 50 × 10^9 bytes, but a GiB is 2^30 = 1.074 × 10^9 bytes. They are not the same size.
- [ ] About 53.7 GiB. :: That multiplies by 1.074 instead of dividing. A GiB is the bigger unit, so you get fewer of them.
- [x] About 46.6 GiB.
- [ ] About 40 GiB. :: The two units differ by about 7 percent, not 20 percent.

> 50 × 10^9 bytes ÷ 1,073,741,824 bytes per GiB = 46.566 GiB. A GiB is bigger than a GB (about 7 percent), so the same number of bytes is a smaller number of GiB.
```

```quiz
From DDCA Exercise 1.45: "A particular DSL modem operates at 768 kbits/sec. How many bytes can it receive in 1 minute?" Use kilo = 1000. Type the number with no commas.

= 5760000
hint: First, how many bits in one minute? 768,000 bits per second, 60 seconds.
hint: Then divide by 8 to turn bits into bytes.

> 768,000 bits/s × 60 s = 46,080,000 bits. Dividing by 8 bits per byte gives 5,760,000 bytes, about 5.76 megabytes. Data rates are in bits per second, but sizes are in bytes, so remember the factor of 8.
```

## Step 5: Put it together

A 32-bit word is four bytes. A common job in hardware is to build a word from four separate bytes, or to reverse the order of its bytes when two machines disagree about which end comes first.

```code
title: Four bytes make a word
lang: sv
hint: The most significant byte goes on the left of the braces.
hint: `{b3, b2, b1, b0}` is 8 + 8 + 8 + 8 = 32 bits wide.
hint: `assign w = {b3, b2, b1, b0};`
Write the module `make_word`: the 32-bit output `w` joins the four 8-bit inputs, with `b3` as its most significant byte and `b0` as its least significant byte.

~~~starter
module make_word(input logic [7:0] b3, b2, b1, b0, output logic [31:0] w);
  assign w = {b0, b1, b2, b3};
endmodule
~~~
~~~check
logic [7:0] b3, b2, b1, b0;
logic [31:0] w;
make_word dut(.b3(b3), .b2(b2), .b1(b1), .b0(b0), .w(w));
initial begin
  b3 = 8'h12; b2 = 8'h34; b1 = 8'h56; b0 = 8'h78; #1
  `CHECK("bytes 12 34 56 78", w, 32'h1234_5678)
  b3 = 8'hDE; b2 = 8'hAD; b1 = 8'hBE; b0 = 8'hEF; #1
  `CHECK("bytes DE AD BE EF", w, 32'hDEAD_BEEF)
  b3 = 8'h00; b2 = 8'h00; b1 = 8'h00; b0 = 8'hFF; #1
  `CHECK("bytes 00 00 00 FF", w, 32'h0000_00FF)
  $finish;
end
~~~
~~~solution
module make_word(input logic [7:0] b3, b2, b1, b0, output logic [31:0] w);
  assign w = {b3, b2, b1, b0};
endmodule
~~~
```

```code
title: Reverse the bytes of a word
lang: sv
hint: Take the four bytes with part selects, then join them in the opposite order.
hint: Byte 0 (bits 7:0) must end up on the left, and byte 3 (bits 31:24) on the right.
hint: `assign y = {w[7:0], w[15:8], w[23:16], w[31:24]};`
Write the module `reverse_bytes`: the 32-bit output `y` has the bytes of `w` in the opposite order. `32'h1234_5678` becomes `32'h7856_3412`.

~~~starter
module reverse_bytes(input logic [31:0] w, output logic [31:0] y);
  assign y = w;
endmodule
~~~
~~~check
logic [31:0] w, y;
reverse_bytes dut(.w(w), .y(y));
initial begin
  w = 32'h1234_5678; #1 `CHECK("w=12345678", y, 32'h7856_3412)
  w = 32'hDEAD_BEEF; #1 `CHECK("w=DEADBEEF", y, 32'hEFBE_ADDE)
  w = 32'h0000_00FF; #1 `CHECK("w=000000FF", y, 32'hFF00_0000)
  $finish;
end
~~~
~~~solution
module reverse_bytes(input logic [31:0] w, output logic [31:0] y);
  assign y = {w[7:0], w[15:8], w[23:16], w[31:24]};
endmodule
~~~
```

## Recap

- A nibble is 4 bits (one hex digit), a byte is 8 bits (256 values), and a word in this course is 32 bits. The leftmost bit or byte is the most significant.
- `{a, b}` joins buses side by side, `a` on the left. The width is the sum of the widths. `w[31:24]` picks the top byte of a word.
- 2^10 is about a thousand, 2^20 about a million, 2^30 about a billion. To estimate 2^N, split N into tens plus a remainder: 2^24 ≈ 16 million.
- Drive makers use GB = 10^9 bytes. A GiB is 2^30 bytes, so the same drive holds fewer GiB than its GB label says.
