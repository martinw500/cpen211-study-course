# Text is bytes: ASCII and strings

```video
H4l42nbYmrU | ASCII Code and Binary · The Organic Chemistry Tutor · 8 min
```

By the end of this lesson you can write text as ASCII bytes, put a string in memory with `.ascii` or `.asciz`, and say why a string needs a 0 byte at the end and where `.ascii` does not add one.

## Step 1: Letters are numbers: ASCII

A memory holds bytes, and a byte is a number. To store text, every character gets a number. **ASCII** is the table everyone uses: one byte per character. A few entries, in hex:

```text
 ' ' (space) = 0x20       '0' = 0x30  ...  '9' = 0x39
 'A' = 0x41  ...  'Z' = 0x5A
 'a' = 0x61  ...  'z' = 0x7A
```

Three facts are worth remembering:

- The letters run in order, so 'B' is 0x42 and 'C' is 0x43. From 'a' = 0x61, the letter 'e' is 0x61 + 4 = 0x65.
- A capital and its lower-case letter differ by 0x20 (32): 'A' = 0x41 and 'a' = 0x61.
- The digit character '0' is **0x30 = 48**, not 0. The character '7' is 0x37, and the number 7 is just 7. To turn the character into the number, subtract 48.

In assembly you can write a character in single quotes where a number goes. The assembler turns it into its ASCII code, so `li t0, 'A'` is the same as `li t0, 65`.

```asm
li   t0, 'A'         # t0 = 0x41 = 65
addi t1, t0, 2       # t1 = 0x43, which is 'C'
```

```code
title: The nth capital letter
lang: riscv
hint: The letters are in order, so the nth letter is 'A' plus n.
hint: `addi` can take a character in quotes as its constant.
hint: `addi a0, a0, 'A'` and then `ret`.
Write `nth_letter`: `a0` is a number n from 0 to 25. Return the ASCII code of the capital letter at position n (0 gives 'A', 1 gives 'B').

~~~starter
nth_letter:
  ret
~~~
~~~check
case: nth_letter(0) = 'A' (65)
  li a0, 0
  call nth_letter
expect a0 = 65
case: nth_letter(2) = 'C' (67)
  li a0, 2
  call nth_letter
expect a0 = 67
case: nth_letter(25) = 'Z' (90)
  li a0, 25
  call nth_letter
expect a0 = 90
~~~
~~~solution
nth_letter:
  addi a0, a0, 'A'
  ret
~~~
```

```code
title: Digit character to number
lang: riscv
hint: The character '0' is 0x30, which is 48. The character '7' is 48 + 7.
hint: Subtract 48 from the character.
hint: `addi a0, a0, -48` and then `ret`.
Write `digit_value`: `a0` is the ASCII code of a digit character, '0' to '9'. Return the number it stands for (for '7', return 7).

~~~starter
digit_value:
  ret
~~~
~~~check
case: digit_value('7') = 7
  li a0, '7'
  call digit_value
expect a0 = 7
case: digit_value('0') = 0
  li a0, '0'
  call digit_value
expect a0 = 0
case: digit_value('9') = 9
  li a0, '9'
  call digit_value
expect a0 = 9
~~~
~~~solution
digit_value:
  addi a0, a0, -48
  ret
~~~
```

## Step 2: Spelling out words

A string is written in memory one character per byte, so to find its bytes you look up each character. Spaces count: a space is the character 0x20. Here is one from a problem set.

```quiz
From DDCA Exercise 6.3 (a): Write the following strings using ASCII encoding. Write your final answers in hexadecimal.

(a) hello there

Type the bytes with no spaces and no `0x`. (The textbook's answer adds a final `00` byte. You will see why in Step 3, and both ways are accepted.)

= 68656C6C6F207468657265
= 68656C6C6F20746865726500
hint: 'h' is 0x68, 'e' is 0x65, 'l' is 0x6C. Count each letter and the space.
hint: The space between the words is 0x20. 'o' is 0x6F, 't' is 0x74, 'r' is 0x72.

> h e l l o (space) t h e r e is 68 65 6C 6C 6F 20 74 68 65 72 65: 11 characters, 11 bytes. You can find any letter from the first: 'a' = 0x61, so 'h' is 0x61 + 7 = 0x68.
```

```quiz
From DDCA Exercise 6.3 (c): Write the following strings using ASCII encoding. Write your final answers in hexadecimal.

(c) To the rescue!

Type the bytes with no spaces and no `0x`. (A final `00` is accepted too.)

= 546F207468652072657363756521
= 546F20746865207265736375652100
hint: A capital 'T' is 0x54. The punctuation '!' is 0x21.
hint: The words are separated by 0x20: 'T' 'o' (space) 't' 'h' 'e' (space) 'r' 'e' 's' 'c' 'u' 'e' '!'.

> T o (space) t h e (space) r e s c u e ! is 54 6F 20 74 68 65 20 72 65 73 63 75 65 21: 14 characters, 14 bytes. The capital 'T' (0x54) and lower-case 't' (0x74) differ by 0x20.
```

## Step 3: Strings in memory and the 0 at the end

A string is stored as its characters at increasing addresses, one byte each. The assembler has two directives for this:

```asm
.ascii "Hi\n"     # 3 bytes:  0x48 0x69 0x0A
.asciz "Hi\n"     # 4 bytes:  0x48 0x69 0x0A 0x00
```

`\n` inside quotes is **one** character, the newline, and its code is 0x0A = 10. It makes the next text start on a new line. `.asciz` ("ASCII, zero") adds a **0 byte** at the end. RARS and the course servers also accept `.string` as another name for `.asciz`.

```text
 .asciz "CAT":    address   +0     +1     +2     +3
                  byte      0x43   0x41   0x54   0x00
                            'C'    'A'    'T'    (end)
```

Why a 0? A function given only the *address* of a string has to find where it stops. No letter, digit, space or symbol uses the code 0 (ASCII calls code 0 NUL, "nothing"), so the byte 0 can safely mark the end. This is how C strings work, so `"CAT"` takes 4 bytes. `.ascii` is different: it adds **no** 0. Whatever data comes next in memory follows the last letter, and a function that looks for the end would run on past it. A program that prints an `.ascii` string is told its length by hand instead.

```quiz
From Lab 8 (Part A): the program's string ends with the two characters `\n`. "These two characters represent a single, non-printable ASCII character – what is the decimal and hexadecimal value of this non-printable character?"

Type the decimal value, a comma, then the hex value. For example, a character with code 0x05 would be typed `5,05`.

= 10,0A
= 10,0x0A
= 10,A
= 10,0xA
hint: It is the newline character from the step above.
hint: 0x0A in decimal is 10.

> `\n` is the newline character, code 10 decimal or 0x0A in hex. Two characters in the source (a backslash and an n) become one byte in memory.
```

```quiz
A function looks for the end of a string by reading bytes until it finds a 0. It is given `.ascii "CAT"`, with other data right after it. What goes wrong?

- [ ] It stops after the 'T', because the last letter of a string always ends the search for the function. :: Memory doesn't know where letters end. Only a 0 byte tells the function to stop.
- [ ] It reads a 0 anyway, because the assembler always pads the memory after a string with zero bytes. :: The assembler adds a 0 only with `.asciz`. With `.ascii` the next byte is whatever comes next.
- [x] There is no 0 after the 'T', so the function reads on into the next bytes and never stops there.
- [ ] The assembler refuses to assemble it, because every string in a program needs a terminator byte. :: `.ascii` is allowed. The problem only shows up later, in code that expects a 0.

> `.ascii` stores just the characters. A function that waits for a 0 has no signal to stop at the 'T'. Use `.asciz` when code needs to find the end.
```

```code
title: Store a string with its terminator
lang: riscv
hint: The check reads bytes starting at `greet`, one by one.
hint: You need a string of the three characters H, i, newline, plus the end marker. Which directive adds the 0?
hint: `.asciz "Hi\n"`
In the starter, `greet` has no data yet, and the data after it (`after`) is `.ascii "ZZZZ"`. Add one line under `greet:` that stores the string `Hi` and a newline, **with** a 0 at the end. No function is needed.

~~~starter
.data
greet:
after: .ascii "ZZZZ"
~~~
~~~check
case: bytes of greet
  la t0, greet
  lbu a0, 0(t0)
  lbu a3, 1(t0)
  lbu a1, 2(t0)
  lbu a2, 3(t0)
expect a0 = 0x48
expect a3 = 0x69
expect a1 = 0x0A
expect a2 = 0
~~~
~~~solution
.data
greet:
  .asciz "Hi\n"
after: .ascii "ZZZZ"
~~~
```

## Step 4: Changing and reading characters

Upper and lower case differ by one bit. 'A' = 0100 0001 and 'a' = 0110 0001: bit 5 (0x20) is 0 for capitals and 1 for lower case. [An OR sets a bit](#/m2-gates-4), so an `ori` with 0x20 turns a capital into lower case. An AND with a mask that has a 0 in bit 5, `0xDF` = 1101 1111, clears it and goes the other way.

```asm
ori  t0, t0, 0x20     # 'A' (0x41) becomes 'a' (0x61)
andi t0, t0, 0xDF     # 'a' (0x61) becomes 'A' (0x41)
```

Both leave a letter alone if it is already the right case. `ori` on 'q' (0x71) changes nothing, because bit 5 is already 1. Adding or subtracting 32 instead would wreck a letter that is already in the right case: 'I' (0x49) minus 32 is 0x29, the character ')'.

To read a character from a string, use `lbu`: label's address with `la`, then the offset of the character you want.

```asm
.data
txt: .asciz "RISCV"
.text
...
la  t0, txt
lbu a0, 2(t0)      # a0 = 'S' = 0x53, the third character
```

```quiz
`a0` holds the character 'q' (0x71), which is already lower case. What does `ori a0, a0, 0x20` leave in `a0`?

- [ ] 'Q' (0x51), because the OR switches the case. :: `ori` can only set bits to 1. It never clears bit 5, so it can't turn a letter into a capital.
- [x] 'q' (0x71) unchanged, because bit 5 was already 1.
- [ ] 0x91, because 0x20 is added to 0x71. :: `ori` is an OR, not an add. 0x71 OR 0x20 is still 0x71.
- [ ] An error, because the letter is already lower case. :: Nothing checks the case. The instruction just ORs the bits.

> 0x71 is 0111 0001, with bit 5 already 1. OR with 0010 0000 gives 0111 0001, the same letter. That is why one `ori` handles letters of both cases.
```

```code
title: To lower case
lang: riscv
hint: A capital letter has bit 5 (0x20) equal to 0. A lower-case letter has it equal to 1.
hint: An OR with 0x20 sets that bit.
hint: `ori a0, a0, 0x20` and then `ret`.
Write `lower`: `a0` is a capital letter, 'A' to 'Z'. Return the same letter in lower case.

~~~starter
lower:
  ret
~~~
~~~check
case: lower('A') = 'a'
  li a0, 'A'
  call lower
expect a0 = 97
case: lower('Z') = 'z'
  li a0, 'Z'
  call lower
expect a0 = 122
case: lower('M') = 'm'
  li a0, 'M'
  call lower
expect a0 = 109
~~~
~~~solution
lower:
  ori a0, a0, 0x20
  ret
~~~
```

```code
title: The third character
lang: riscv
hint: The third character is character number 2, since counting starts at 0.
hint: Characters are one byte each, so the offset is 2. Load it with `lbu`.
hint: `la t0, txt`, `lbu a0, 2(t0)`, then `ret`.
Write `third_char`: return the third character of the string `txt` as its ASCII code.

~~~starter
.data
txt: .asciz "RISCV"
.text
third_char:
  la t0, txt
  lbu a0, 0(t0)
  ret
~~~
~~~check
case: third_char() = 'S' (0x53)
  call third_char
expect a0 = 0x53
~~~
~~~solution
.data
txt: .asciz "RISCV"
.text
third_char:
  la t0, txt
  lbu a0, 2(t0)
  ret
~~~
```

## Step 5: Put it together

Rewriting a string in place takes all three pieces: read a byte with `lbu`, change it with a mask, write it back with `sb` ([Bytes, sign extension and little-endian](#/m5-mem-2)). For one character:

```asm
la   t0, txt
lbu  t1, 0(t0)       # read character 0
andi t1, t1, 0xDF    # make it a capital (clear bit 5)
sb   t1, 0(t0)       # write it back to memory
```

```code
title: Capitalise three characters
lang: riscv
hint: Do the read, the AND and the write-back once for each of characters 0, 1 and 2.
hint: One letter is already a capital and must stay one. Use `andi` with 0xDF rather than subtracting. Put each result in `a0`, `a1`, `a2` as you go.
hint: For each character n: `lbu aN, n(t0)`, `andi aN, aN, 0xDF`, `sb aN, n(t0)`. Then `ret`.
Write `upper3`: turn the first three characters of the string `txt` into capitals **in memory**, and return the three capitals in `a0`, `a1` and `a2`. The other characters must not change.

~~~starter
.data
txt: .asciz "rIscv"
.text
upper3:
  la t0, txt
  lbu a0, 0(t0)
  ret
~~~
~~~check
case: upper3() returns R, I, S and changes memory
  call upper3
  la t0, txt
  lbu a3, 0(t0)
  lbu a4, 2(t0)
  lbu a5, 3(t0)
expect a0 = 0x52
expect a1 = 0x49
expect a2 = 0x53
expect a3 = 0x52
expect a4 = 0x53
expect a5 = 0x63
~~~
~~~solution
.data
txt: .asciz "rIscv"
.text
upper3:
  la t0, txt
  lbu a0, 0(t0)
  andi a0, a0, 0xDF
  sb a0, 0(t0)
  lbu a1, 1(t0)
  andi a1, a1, 0xDF
  sb a1, 1(t0)
  lbu a2, 2(t0)
  andi a2, a2, 0xDF
  sb a2, 2(t0)
  ret
~~~
```

## Recap

- ASCII gives each character a one-byte number: 'A' = 0x41, 'a' = 0x61, '0' = 0x30 (not 0), space = 0x20. A capital and its lower-case letter differ by 0x20.
- In assembly a character in quotes, like `'A'`, means its ASCII code. `\n` is one byte, 0x0A.
- A string is its characters at increasing addresses. `.asciz` adds a 0 byte at the end, so code can find the end. `.ascii` adds none.
- `lbu` reads a character, `sb` writes one, and `ori 0x20` or `andi 0xDF` changes its case by setting or clearing bit 5.
