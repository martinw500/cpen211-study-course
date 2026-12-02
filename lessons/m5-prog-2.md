# Printing with the write system call

```video
aktMxFqK-qA | RISC-V Assembly Hello World (Part 2) · LaurieWired · 11 min
```

By the end of this lesson you can print text with the Linux `write` call, print two messages in a row, and say why `a0` has to be loaded again before the second `ecall`.

## Step 1: The `write` call

[Step 2 of the last lesson](#/m5-prog-1) used `ecall` to ask Linux to exit (`a7` = 93). Printing is another service. `a7` = 64 means **write**, and Linux reads three more registers to know what to write:

```text
 a7 = 64     which service: write
 a0 = 1      where to write: 1 is the screen (standard output)
 a1 = ...    the address of the first byte to write
 a2 = ...    how many bytes to write
```

Why does Linux need an address and a count? It cannot see your program's variables. It only sees bytes in memory. And `.ascii` puts no 0 byte at the end ([Text is bytes: ASCII and strings](#/m5-mem-3)), so Linux has no way to find the end of the text by itself. You count the bytes and tell it.

A worked example that prints `Hi` and a new line (3 bytes: `H`, `i` and the new-line character):

```asm
.data
msg: .ascii "Hi\n"          # 3 bytes, no 0 at the end

.text
  li   a0, 1                # screen
  la   a1, msg              # address of the first byte
  li   a2, 3                # three bytes
  li   a7, 64               # service 64: write
  ecall                     # Linux prints H, i, new line
```

The `\n` in the quotes is written as two characters in your file, but the assembler turns them into **one** byte, the new-line character (you will see which one in step 3). Count it as one when you count the length.

```quiz
How many bytes is the string `"Hello world!\n"`, so what goes in `a2`? Count the space and the new-line character.

= 13
hint: Count the letters of Hello (5), the space (1), then world! with its exclamation mark (6).
hint: That is 12 characters so far. The `\n` is one more byte, not two.

> H e l l o (5), space (6), w o r l d ! (12), new line (13). The two typed characters `\n` make a single byte, so the total is 13. The lecturer says it out loud: "a magic number 13. I know it's not great." You count by hand because `.ascii` gives no terminator.
```

```code
title: Hello, whole program
lang: riscv
mode: program
hint: Set the four registers in any order, then run `ecall`. The exit part is already there.
hint: `a0` is 1, `a1` is the address of `mystring` (use `la`), `a2` is 13 and `a7` is 64.
hint: `li a0, 1`, `la a1, mystring`, `li a2, 13`, `li a7, LX_WRITE`, `ecall`.
Based on Lecture 14 (Oct 27). Print `Hello world!` followed by a new line. The string, the exit, and a final print of a `|` are given. (The `|` shows exactly where your text ended, because a new line at the very end of the output would otherwise be easy to miss.) Write the first print.

~~~starter
.equ LX_WRITE, 64
.equ LX_EXIT, 93

.global _start
.text
_start:
  # print mystring here

  li   a0, 1
  la   a1, bar
  li   a2, 1
  li   a7, LX_WRITE
  ecall

  li   a0, 0
  li   a7, LX_EXIT
  ecall

.data
mystring: .ascii "Hello world!\n"
bar:      .ascii "|"
~~~
~~~check
expect out = Hello world!\n|
expect a7 = 93
~~~
~~~solution
.equ LX_WRITE, 64
.equ LX_EXIT, 93

.global _start
.text
_start:
  li   a0, 1
  la   a1, mystring
  li   a2, 13
  li   a7, LX_WRITE
  ecall

  li   a0, 1
  la   a1, bar
  li   a2, 1
  li   a7, LX_WRITE
  ecall

  li   a0, 0
  li   a7, LX_EXIT
  ecall

.data
mystring: .ascii "Hello world!\n"
bar:      .ascii "|"
~~~
```

## Step 2: `write` changes `a0`

A service call is like a function call: it can hand back an answer. `write` answers with **the number of bytes it wrote**, and it puts that number in `a0`. So after the `ecall` above, `a0` is 3, not 1.

```text
 before ecall:  a0 = 1  (the screen)
 after  ecall:  a0 = 3  (3 bytes were written)
```

That has two sides. You can use it on purpose, and you can be hurt by it. The hurt: a second print that forgets to set `a0` again asks Linux to write to **file number 3**. Nothing is open there, so nothing appears on the screen and `write` returns an error number. `a0`, `a1` and `a2` are also where a function's arguments arrive, so a function that makes a `write` call must save any argument it still needs before the `ecall`.

On purpose first. `write` has told us how many bytes it wrote, so we can keep that.

```code
title: Keep the byte count
lang: riscv
mode: program
hint: The count arrives in `a0` right after the `ecall`. Copy it before anything else changes `a0`.
hint: Use `mv s0, a0` straight after `ecall`.
hint: After the write `ecall`: `mv s0, a0`, then the exit.
This program prints `Hello` and a new line (6 bytes). Right after the print, copy the byte count that Linux handed back into `s0`.

~~~starter
.equ LX_WRITE, 64
.equ LX_EXIT, 93

.global _start
.text
_start:
  li   a0, 1
  la   a1, msg
  li   a2, 6
  li   a7, LX_WRITE
  ecall

  li   a0, 0
  li   a7, LX_EXIT
  ecall

.data
msg: .ascii "Hello\n"
~~~
~~~check
expect out = Hello\n
expect s0 = 6
expect a7 = 93
~~~
~~~solution
.equ LX_WRITE, 64
.equ LX_EXIT, 93

.global _start
.text
_start:
  li   a0, 1
  la   a1, msg
  li   a2, 6
  li   a7, LX_WRITE
  ecall
  mv   s0, a0

  li   a0, 0
  li   a7, LX_EXIT
  ecall

.data
msg: .ascii "Hello\n"
~~~
```

Now the hurt. This program should print two lines, and the second print forgot `a0`:

```code
title: Print two lines
lang: riscv
mode: program
hint: After the first `ecall`, `a0` holds 3 (the byte count), not 1. Where should the second print write to?
hint: Before the second `ecall`, set `a0` back to 1. `a1`, `a2` and `a7` you already set again.
hint: Add `li a0, 1` just before `la a1, second`.
Print `Hi` on one line and `Bye` on the next (with no new line after `Bye`). The first print is right. The second print shows nothing. Fix it, changing as little as possible.

~~~starter
.equ LX_WRITE, 64
.equ LX_EXIT, 93

.global _start
.text
_start:
  li   a0, 1
  la   a1, first
  li   a2, 3
  li   a7, LX_WRITE
  ecall

  la   a1, second
  li   a2, 3
  li   a7, LX_WRITE
  ecall

  li   a0, 0
  li   a7, LX_EXIT
  ecall

.data
first:  .ascii "Hi\n"
second: .ascii "Bye"
~~~
~~~check
expect out = Hi\nBye
expect a7 = 93
~~~
~~~solution
.equ LX_WRITE, 64
.equ LX_EXIT, 93

.global _start
.text
_start:
  li   a0, 1
  la   a1, first
  li   a2, 3
  li   a7, LX_WRITE
  ecall

  li   a0, 1
  la   a1, second
  li   a2, 3
  li   a7, LX_WRITE
  ecall

  li   a0, 0
  li   a7, LX_EXIT
  ecall

.data
first:  .ascii "Hi\n"
second: .ascii "Bye"
~~~
```

```quiz
A first `write` printed 3 bytes. The code then sets `a1`, `a2` and `a7` for a second message, but not `a0`, and runs `ecall`. What does Linux do?

- [ ] It prints the second message normally, since `a0` was set to 1 at the start of the program and still holds it. :: A register keeps the last value written to it. The `ecall` wrote 3 into `a0`, so the old 1 is gone.
- [x] It writes to file number 3, which is not open, so nothing appears and `a0` gets an error number.
- [ ] It prints only the first 3 bytes of the second message. :: `a0` is not a length. The length is `a2`. The 3 is being read as the place to write to.
- [ ] It stops the program, because a register was changed by Linux. :: Linux is allowed to change `a0`. That is how it hands back the count. The program carries on with nothing printed.

> `a0` is both an input of `write` (where) and its output (how many). Every `write` needs a fresh `li a0, 1`. The same register is also where a function's first argument arrives, so a function must copy the argument somewhere safe (a `t` register) before it prints.
```

## Step 3: What the end of the string is

Two questions from Lab 8 Part A, quoted word for word, show what the length and the new line really are.

```quiz
From Lab 8: "What happens when you delete the two characters `\n' at the end of the string? Hint: don't forget to change the string length (unlike C, strings in assembly are not null-terminated by default.)" Assume you change the length from 13 to 12.

- [ ] The program crashes, because Linux expects every string to end in a `\n` and checks the last byte of it. :: Nothing in `write` looks for `\n`. It just sends the bytes you asked for.
- [ ] Nothing prints, because Linux waits for a whole line before printing. :: `write` sends the bytes at once. Only the terminal decides where the line ends.
- [x] The text still prints, but the cursor stays on that line, so the prompt appears right after it.
- [ ] It prints the same as before, because the length 13 is still counted. :: You changed the length to 12. If you forgot and left 13, the thirteenth byte would be whatever happens to sit after the string in memory.

> The new-line is just another byte. Without it the characters still go out, but nothing moves the cursor to the next line. If you keep the old length 13, `write` reads one byte past the end of the string and prints a stray character.
```

```quiz
From Lab 8: "These two characters represent a single, non-printable ASCII character – what is the decimal and hexadecimal value of this non-printable character?"

- [ ] 13 and 0x0D :: That is carriage return `\r`, the other half of the Windows line ending. The Unix new line is a different code.
- [ ] 0 and 0x00 :: That is the null byte, the end marker of a C string. A new line is not zero.
- [ ] 92 and 0x5C :: That is the code of the backslash character `\` as it is typed in the file. The assembler replaces the pair `\n` by a single byte of a different value.
- [x] 10 and 0x0A

> `\n` (line feed) is ASCII 10, which is 0x0A. Two characters in your file, one byte in memory.
```

```code
title: No new line, then a marker
lang: riscv
mode: program
hint: A string with no `\n` is shorter. How many bytes is `Hello` now?
hint: Delete the `\n` from the string, and change the length in `a2` to match.
hint: The string is `"Hello"` and the length is `li a2, 5`.
This program should print `Hello` with no new line, then print `|` on the same line. As written it prints a new line between them, so the output is `Hello`, new line, `|`. Fix the string and its length.

~~~starter
.equ LX_WRITE, 64
.equ LX_EXIT, 93

.global _start
.text
_start:
  li   a0, 1
  la   a1, word
  li   a2, 6
  li   a7, LX_WRITE
  ecall

  li   a0, 1
  la   a1, bar
  li   a2, 1
  li   a7, LX_WRITE
  ecall

  li   a0, 0
  li   a7, LX_EXIT
  ecall

.data
word: .ascii "Hello\n"
bar:  .ascii "|"
~~~
~~~check
expect out = Hello|
expect a7 = 93
~~~
~~~solution
.equ LX_WRITE, 64
.equ LX_EXIT, 93

.global _start
.text
_start:
  li   a0, 1
  la   a1, word
  li   a2, 5
  li   a7, LX_WRITE
  ecall

  li   a0, 1
  la   a1, bar
  li   a2, 1
  li   a7, LX_WRITE
  ecall

  li   a0, 0
  li   a7, LX_EXIT
  ecall

.data
word: .ascii "Hello"
bar:  .ascii "|"
~~~
```

## Step 4: Printing one character

To print one character, `write` still needs an **address** of a byte holding it. A register is not an address. So a function that prints a character must first store the character into memory, and then point `a1` at that byte.

There is a trap. The character arrives in `a0` (the first argument), and `write` wants `a0` = 1. If you load 1 into `a0` first, the character is gone. Store the byte first.

```text
 putc('A'):   a0 = 65
   step 1:  sb a0, 0(t0)     the byte 65 goes into buf
   step 2:  li a0, 1         now a0 may be changed
   step 3:  a1 = buf, a2 = 1, a7 = 64, ecall
```

```code
title: Print one character
lang: riscv
hint: `write` needs an address, so keep a one-byte home for the character in `.data`. A word, `buf: .word 0`, has room for it.
hint: Store the byte before you load 1 into `a0`: `la t0, buf`, then `sb a0, 0(t0)`.
hint: `la t0, buf`, `sb a0, 0(t0)`, `li a0, 1`, `mv a1, t0`, `li a2, 1`, `li a7, 64`, `ecall`, `ret`.
Write `putc`: the character's ASCII code arrives in `a0`, and your function prints that one character with no new line. Space for the byte is given.

~~~starter
putc:
  ret

.data
buf: .word 0
~~~
~~~check
case: putc('A')
  li a0, 'A'
  call putc
expect out = A
case: putc('H') then putc('i')
  li a0, 'H'
  call putc
  li a0, 'i'
  call putc
expect out = Hi
case: putc('#')
  li a0, '#'
  call putc
expect out = #
~~~
~~~solution
putc:
  la   t0, buf
  sb   a0, 0(t0)
  li   a0, 1
  mv   a1, t0
  li   a2, 1
  li   a7, 64
  ecall
  ret

.data
buf: .word 0
~~~
```

```quiz
A student writes `putc` with `li a0, 1` as the very first line, then `sb a0, 0(t0)`. For `putc('A')`, what gets printed?

- [ ] `A`, because the argument was already copied by the call. :: Nothing copies it. The character was only in `a0`, and `li a0, 1` overwrote it before the `sb`.
- [x] The byte with value 1 (an invisible control character), not an `A`.
- [ ] Nothing, because `write` needs `a0` to be a letter. :: `write` does not look at `a0` for the letter. It sends the byte at `a1`, and that byte now holds 1.
- [ ] The program stops with an error, since `a0` was changed in the middle. :: Any instruction may change `a0`. The CPU does not know it held an argument.

> The order of the two writes to `a0` matters. Use the argument first (store it), then reuse the register for the file number.
```

## Step 5: Put it together

```code
title: Yes or no
lang: riscv
hint: Decide first, using `n` in `a0`, and only then set up a print. After an `ecall` the number is gone.
hint: `n > 0` is false when `n` is 0 or negative, so `bgt` or `blt` against zero picks the "yes" path. Each branch sets up its own `a1` and `a2` and then both reach the same `ecall`.
hint: `ble a0, zero, no`, then `la a1, yes_msg`, `li a2, 4`, `j go`, `no:`, `la a1, no_msg`, `li a2, 3`, `go:`, `li a0, 1`, `li a7, 64`, `ecall`, `ret`.
Write `say(n)` with `n` in `a0`. If `n` is greater than 0 it prints `yes` and a new line, otherwise (0 or negative) it prints `no` and a new line. The messages are given. The check prints a `|` after each call so that a missing new line shows up.

~~~starter
say:
  ret

.data
yes_msg: .ascii "yes\n"
no_msg:  .ascii "no\n"
~~~
~~~check
case: say(5)
  li a0, 5
  call say
  li a0, 1
  addi sp, sp, -4
  li t0, 124
  sb t0, 0(sp)
  mv a1, sp
  li a2, 1
  li a7, 64
  ecall
  addi sp, sp, 4
expect out = yes\n|
case: say(0)
  li a0, 0
  call say
  li a0, 1
  addi sp, sp, -4
  li t0, 124
  sb t0, 0(sp)
  mv a1, sp
  li a2, 1
  li a7, 64
  ecall
  addi sp, sp, 4
expect out = no\n|
case: say(-3)
  li a0, -3
  call say
  li a0, 1
  addi sp, sp, -4
  li t0, 124
  sb t0, 0(sp)
  mv a1, sp
  li a2, 1
  li a7, 64
  ecall
  addi sp, sp, 4
expect out = no\n|
case: say(1)
  li a0, 1
  call say
  li a0, 1
  addi sp, sp, -4
  li t0, 124
  sb t0, 0(sp)
  mv a1, sp
  li a2, 1
  li a7, 64
  ecall
  addi sp, sp, 4
expect out = yes\n|
~~~
~~~solution
say:
  ble  a0, zero, no
  la   a1, yes_msg
  li   a2, 4
  j    go
no:
  la   a1, no_msg
  li   a2, 3
go:
  li   a0, 1
  li   a7, 64
  ecall
  ret

.data
yes_msg: .ascii "yes\n"
no_msg:  .ascii "no\n"
~~~
```

```quiz
In `say`, why is the test of `n` done before any `write` set-up, and not after the `ecall`?

- [ ] `ecall` clears every register, so no test could look at any of them after the call has run. :: It does not clear every register. It changes `a0` (and Linux may use a few more), and the `t` registers keep their values.
- [x] `n` arrives in `a0`, and `write` needs `a0` for the screen number, then replaces it with the count.
- [ ] Branches only work when they come before the first `ecall` in a file, since later ones are ignored. :: A branch is an ordinary instruction and can be used anywhere.
- [ ] The assembler rejects a branch placed after an `ecall`. :: The assembler checks the spelling of each line, not what ran before it.

> The argument lives in `a0`, the same register `write` uses. Decide while `n` is still there, or copy `n` into a `t` register first.
```

## Recap

- `write` is service 64: `a0` = 1 (screen), `a1` = address, `a2` = byte count, `a7` = 64, then `ecall`.
- `.ascii` has no 0 byte, so you pass the length yourself and count `\n` as one byte (ASCII 10, 0x0A).
- `write` returns the number of bytes written in `a0`, so set `a0` to 1 again before every print.
- `a0` is also where a function's first argument arrives. Save or use it before you load 1 into it.
- To print one character, store it in a byte in memory first. `write` needs an address, not a register.
