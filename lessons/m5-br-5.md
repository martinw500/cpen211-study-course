# Walking through strings

By the end of this lesson you can loop over a string byte by byte until its 0 terminator, and write small string functions: length, count a character, change case, check the last character, count words.

## Step 1: The length of a string

A string is bytes in memory, ending with a 0 byte when it was made with `.asciz` ([Text is bytes: ASCII and strings](#/m5-mem-3)). A function that gets a string gets only its **address**. It has no length, so it must walk along the bytes until it meets the 0.

That is exactly the array loop of the last lesson, with two differences. Each element is one byte, so `lbu` loads it ([Bytes, sign extension and little-endian](#/m5-mem-2)), and the pointer moves by **1**, not 4. And the loop stops at a byte value instead of a count.

From Lecture 15 (Oct 29), the length of "CAT" (the slide uses `lb`; for ASCII text it behaves the same, because every character's top bit is 0):

```text
 address:   s    s+1   s+2   s+3
 byte:      'C'  'A'   'T'   0          len = 0, 1, 2, then at s+3 the byte is 0: stop
 pass 1: len = 0  byte at s+0 = 'C'  not 0, len = 1
 pass 2: len = 1  byte at s+1 = 'A'  not 0, len = 2
 pass 3: len = 2  byte at s+2 = 'T'  not 0, len = 3
 pass 4: len = 3  byte at s+3 = 0    leave. The answer is 3.
```

The count and the offset are the same number, so one register `len` is both: the address of the next byte is `s + len`.

```quiz
In the string loop the pointer moves with `addi t0, t0, 1`. The word loop used `addi t0, t0, 4`. Why?

- [ ] Strings are stored in a different part of memory that counts in ones. :: Memory is numbered by byte everywhere. The `.data` section holds both kinds.
- [ ] A string loop has no count, so it can only move one step at a time. :: The step size comes from the size of the element, not from how the loop ends.
- [x] A character is one byte, so the next one is 1 byte on, not 4.
- [ ] `lbu` can only read from addresses that go up by 1. :: `lbu` can read any address. The step is the loop's choice.

> The step is always the size of one element in bytes: 4 for a word, 1 for a character.
```

```code
title: String length
lang: riscv
hint: Walk a counter along the string. Load the byte at `s + len` and leave when it is 0.
hint: `add t1, a0, t0` makes the address, then `lbu t2, 0(t1)` loads the byte, then `beqz t2, done`.
hint: `li t0, 0`, `loop:`, `add t1, a0, t0`, `lbu t2, 0(t1)`, `beqz t2, done`, `addi t0, t0, 1`, `j loop`, `done:`, `mv a0, t0`, `ret`.
Write `strlen(s)`: `a0` is the address of a string that ends in a 0 byte. Return the number of characters before the 0.

~~~starter
.data
cat: .asciz "CAT"
empty: .asciz ""
risc: .asciz "RISC-V"
ab: .ascii "AB"
cd: .asciz "CD"
.text
strlen:
  li a0, 0
  ret
~~~
~~~check
case: strlen("CAT") = 3
  la a0, cat
  call strlen
expect a0 = 3
case: strlen("") = 0
  la a0, empty
  call strlen
expect a0 = 0
case: strlen("RISC-V") = 6
  la a0, risc
  call strlen
expect a0 = 6
case: strlen("CD") = 2
  la a0, cd
  call strlen
expect a0 = 2
~~~
~~~solution
.data
cat: .asciz "CAT"
empty: .asciz ""
risc: .asciz "RISC-V"
ab: .ascii "AB"
cd: .asciz "CD"
.text
strlen:
  li t0, 0            # len
loop:
  add t1, a0, t0      # address of s[len]
  lbu t2, 0(t1)       # the byte there
  beqz t2, done       # 0 terminator: stop
  addi t0, t0, 1      # len++
  j loop
done:
  mv a0, t0
  ret
~~~
```

The editor above also holds `ab: .ascii "AB"` followed by `cd: .asciz "CD"`. `.ascii` adds no 0, so the bytes in memory are `A B C D 0`, one after the other.

```quiz
With the data above, what does `strlen` return when it is given the address `ab`?

- [ ] 2, because the label `ab` only covers the two letters A and B, and the rest is not its business. :: A label is an address, not a size. The loop keeps reading until it sees a 0.
- [ ] 0, because there is no 0 after "AB", so the loop stops at once and counts nothing. :: The loop stops *at* a 0. With no 0 in the way it carries on reading.
- [x] 4, because the loop runs on through the "CD" and stops at its 0 byte.
- [ ] It never finishes, because it can't find any 0 anywhere in memory. :: There is one: `.asciz "CD"` puts a 0 right after the D.

> `.ascii` does not end a string. The bytes after "AB" are "CD" and then 0, so the loop sees four characters before the 0.
```

```code
title: Skip the spaces
lang: riscv
hint: Move the pointer forward while the byte is a space. The first byte that is not a space ends the loop.
hint: You do not need a separate test for the 0: a 0 byte is not a space, so it stops the loop too. Return the pointer itself.
hint: `li t1, ' '`, `loop:`, `lbu t0, 0(a0)`, `bne t0, t1, done`, `addi a0, a0, 1`, `j loop`, `done:`, `ret`.
Write `skipspaces(s)`: `a0` is a string. Return the address of its first character that is not a space. If the string is all spaces (or empty), return the address of its 0.

~~~starter
.data
lead: .asciz "   hi"
plain: .asciz "hi"
blanks: .asciz "   "
nothing: .asciz ""
.text
skipspaces:
  ret
~~~
~~~check
case: skipspaces("   hi") is 3 bytes in
  la a0, lead
  call skipspaces
  la t0, lead
  sub a0, a0, t0
expect a0 = 3
case: skipspaces("hi") is 0 bytes in
  la a0, plain
  call skipspaces
  la t0, plain
  sub a0, a0, t0
expect a0 = 0
case: skipspaces("   ") stops on the 0, 3 bytes in
  la a0, blanks
  call skipspaces
  la t0, blanks
  sub a0, a0, t0
expect a0 = 3
case: skipspaces("") is 0 bytes in
  la a0, nothing
  call skipspaces
  la t0, nothing
  sub a0, a0, t0
expect a0 = 0
~~~
~~~solution
.data
lead: .asciz "   hi"
plain: .asciz "hi"
blanks: .asciz "   "
nothing: .asciz ""
.text
skipspaces:
  li t1, ' '
loop:
  lbu t0, 0(a0)
  bne t0, t1, done    # not a space (or the 0): stop here
  addi a0, a0, 1
  j loop
done:
  ret
~~~
```

## Step 2: Count a character

Now the loop does something at each byte. The shape is a walk with a pointer, plus an `if` inside ([Labels and branches: if](#/m5-br-1)): **skip** the `addi` when the byte is not the one you want. The pointer moves on every pass, whether or not it matched.

```text
 "banana", count 'a':    b   a   n   a   n   a   0
                         .   +1  .   +1  .   +1  stop        count = 3
```

A single character is just a number, so comparing it is a plain `beq` or `bne`, with the character in a register. In the check, the driver passes `'a'` in `a1`.

```code
title: Count a character
lang: riscv
hint: Walk a pointer along the string and leave when the byte is 0.
hint: When the byte equals `a1`, add 1 to the count. The pointer must move whether or not it matched.
hint: `li t0, 0`, `loop:`, `lbu t1, 0(a0)`, `beqz t1, done`, `bne t1, a1, skip`, `addi t0, t0, 1`, `skip:`, `addi a0, a0, 1`, `j loop`, `done:`, `mv a0, t0`, `ret`.
Write `count(s, c)`: `a0` is the string and `a1` is a character code. Return how many times that character appears in the string.

~~~starter
.data
banana: .asciz "banana"
blank: .asciz ""
triple: .asciz "aaa"
.text
count:
  li a0, 0
  ret
~~~
~~~check
case: count("banana", 'a') = 3
  la a0, banana
  li a1, 'a'
  call count
expect a0 = 3
case: count("banana", 'n') = 2
  la a0, banana
  li a1, 'n'
  call count
expect a0 = 2
case: count("banana", 'b') = 1
  la a0, banana
  li a1, 'b'
  call count
expect a0 = 1
case: count("banana", 'z') = 0
  la a0, banana
  li a1, 'z'
  call count
expect a0 = 0
case: count("", 'a') = 0
  la a0, blank
  li a1, 'a'
  call count
expect a0 = 0
case: count("aaa", 'a') = 3
  la a0, triple
  li a1, 'a'
  call count
expect a0 = 3
~~~
~~~solution
.data
banana: .asciz "banana"
blank: .asciz ""
triple: .asciz "aaa"
.text
count:
  li t0, 0            # how many so far
loop:
  lbu t1, 0(a0)
  beqz t1, done       # end of the string
  bne t1, a1, skip    # not the character: don't count it
  addi t0, t0, 1
skip:
  addi a0, a0, 1      # next byte, matched or not
  j loop
done:
  mv a0, t0
  ret
~~~
```

```code
title: Is the character in the string
lang: riscv
hint: This is like `count`, but you can stop as soon as you find one.
hint: Leave with 1 at the first match and with 0 when the byte is the terminator.
hint: `loop:`, `lbu t0, 0(a0)`, `beqz t0, no`, `beq t0, a1, yes`, `addi a0, a0, 1`, `j loop`, `yes:`, `li a0, 1`, `ret`, `no:`, `li a0, 0`, `ret`.
Write `has(s, c)`: `a0` is a string and `a1` a character code. Return 1 if the character appears in the string, otherwise 0. Stop looking as soon as it is found.

~~~starter
.data
banana: .asciz "banana"
blank: .asciz ""
.text
has:
  li a0, 0
  ret
~~~
~~~check
case: has("banana", 'n') = 1
  la a0, banana
  li a1, 'n'
  call has
expect a0 = 1
case: has("banana", 'b') = 1
  la a0, banana
  li a1, 'b'
  call has
expect a0 = 1
case: has("banana", 'z') = 0
  la a0, banana
  li a1, 'z'
  call has
expect a0 = 0
case: has("", 'a') = 0
  la a0, blank
  li a1, 'a'
  call has
expect a0 = 0
~~~
~~~solution
.data
banana: .asciz "banana"
blank: .asciz ""
.text
has:
loop:
  lbu t0, 0(a0)
  beqz t0, no         # end of the string, not found
  beq t0, a1, yes     # found it: stop early
  addi a0, a0, 1
  j loop
yes:
  li a0, 1
  ret
no:
  li a0, 0
  ret
~~~
```

```quiz
A student puts the pointer step inside the matching case, like this:

~~~text
loop:
  lbu  t1, 0(a0)
  beqz t1, done
  bne  t1, a1, loop
  addi t0, t0, 1
  addi a0, a0, 1
  j    loop
~~~

What happens on "banana" when counting 'a'?

- [ ] It counts 3, the same as the correct version. :: The pointer only moves after a match, so it never gets past the first 'b'.
- [ ] It counts 0 and stops at the first letter that is not an 'a', which is the 'b'. :: It does not stop. It jumps back to `loop` and looks at the same letter again.
- [ ] It stops with an error because it reads past the end of the string. :: It never moves past the start.
- [x] It never finishes: a 'b' jumps back with the pointer unchanged.

> The pointer must move on every pass. Here a non-matching byte jumps straight back to `loop` without moving, and the next pass loads the same byte and takes the same branch.
```

## Step 3: Changing a string in place

To change a string, load a byte, work out the new one and store it back with `sb` ([Bytes, sign extension and little-endian](#/m5-mem-2)), to the **same address**.

In ASCII a lower-case letter is 0x20 (32) above its capital: 'a' is 0x61 and 'A' is 0x41 ([Text is bytes: ASCII and strings](#/m5-mem-3)). So to make a letter a capital, subtract 32. But only letters between 'a' and 'z' may change. Digits, spaces and punctuation stay as they are. That needs **two** tests: not below 'a', and not above 'z'.

```text
 c = 'g' (0x67):   0x67 >= 0x61 and 0x67 <= 0x7A   change: 0x67 - 32 = 0x47 = 'G'
 c = '9' (0x39):   0x39 <  0x61                    leave it
 c = '{' (0x7B):   0x7B >  0x7A                    leave it
```

The checks include characters just outside the range on both sides: the backtick (0x60) just below 'a', and `{` (0x7B) just above 'z'.

```quiz
A student tests only `c >= 'a'` and skips the test against 'z'. Which of these characters in the string is changed wrongly?

- [ ] `9`, a digit, because digits sit close to the letters in the table. :: 9 is 0x39, below 'a', so the `c >= 'a'` test already leaves it alone.
- [ ] A space, because a space sits next to the letters in the table. :: A space is 0x20, below 'a'. It is already skipped.
- [ ] `A`, a capital that is already upper case but close to 'a'. :: 'A' is 0x41, below 'a', so it is skipped.
- [x] `{`, because 0x7B is above 'a' and so it gets 32 taken off.

> Every character above 'z' (`{`, `|`, `}`, `~`) passes a test of "at least 'a'", so it needs the upper bound as well. `{` would become `[`.
```

```code
title: To upper case
lang: riscv
hint: Load each byte, and skip it if it is below 'a' or above 'z'. Otherwise subtract 32 and store it back.
hint: Compare with `blt t0, t2, next` and `bgt t0, t3, next`, where `t2` holds 'a' and `t3` holds 'z'. Store with `sb t0, 0(a0)`.
hint: `li t2, 'a'`, `li t3, 'z'`, `loop:`, `lbu t0, 0(a0)`, `beqz t0, done`, `blt t0, t2, next`, `bgt t0, t3, next`, `addi t0, t0, -32`, `sb t0, 0(a0)`, `next:`, `addi a0, a0, 1`, `j loop`, `done:`, `ret`.
Write `toupper(s)`: `a0` is a string in `.data`. Change every lower-case letter `a` to `z` into a capital, in place. Leave every other character alone. The check reads the bytes back.

~~~starter
.data
buf1: .asciz "az`{9"
buf2: .asciz "Hello W"
.text
toupper:
  ret
~~~
~~~check
case: toupper("az`{9") gives "AZ`{9"
  la a0, buf1
  call toupper
  la t0, buf1
  lbu a0, 0(t0)
  lbu a1, 1(t0)
  lbu a2, 2(t0)
  lbu a3, 3(t0)
  lbu a4, 4(t0)
  lbu a5, 5(t0)
expect a0 = 0x41
expect a1 = 0x5A
expect a2 = 0x60
expect a3 = 0x7B
expect a4 = 0x39
expect a5 = 0
case: toupper("Hello W") gives "HELLO W"
  la a0, buf2
  call toupper
  la t0, buf2
  lbu a0, 0(t0)
  lbu a1, 1(t0)
  lbu a2, 2(t0)
  lbu a3, 3(t0)
  lbu a4, 4(t0)
  lbu a5, 5(t0)
  lbu a6, 6(t0)
expect a0 = 0x48
expect a1 = 0x45
expect a2 = 0x4C
expect a3 = 0x4C
expect a4 = 0x4F
expect a5 = 0x20
expect a6 = 0x57
~~~
~~~solution
.data
buf1: .asciz "az`{9"
buf2: .asciz "Hello W"
.text
toupper:
  li t2, 'a'
  li t3, 'z'
loop:
  lbu t0, 0(a0)
  beqz t0, done       # end of the string
  blt t0, t2, next    # below 'a': leave it
  bgt t0, t3, next    # above 'z': leave it
  addi t0, t0, -32    # lower case to capital
  sb t0, 0(a0)        # store it back, same address
next:
  addi a0, a0, 1
  j loop
done:
  ret
~~~
```

## Step 4: Two pointers, and the end of the string

Some jobs need two places at once. Here is one: does the string end with `!`? Find the end first, then look at the character just **before** the terminator.

```text
 "wow!"  address:  s   s+1  s+2  s+3  s+4
         byte:     w    o    w    !    0
                                        ^ p stops here, on the 0
                                   ^ the last character is at p - 1
```

`s` marks the start and `p` walks to the end. After the loop `p` points at the **0**, which is *not* part of the string. The last real character is at `p - 1`, which you can read with `lbu t1, -1(p)`. The offset may be negative ([Memory is a numbered list of bytes: lw and sw](#/m5-mem-1)).

The empty string needs care. Then `p` is equal to `s`, and `p - 1` is the byte **before the string**, which is someone else's data. So compare `p` with `s` first.

```quiz
After the loop, `t0` holds the address of the terminator of "wow!". Which address holds the `!`?

- [ ] `t0`, because the pointer stops on the last character. :: The loop stops on the byte that is 0. That is the terminator, not a character.
- [x] `t0 - 1`, one byte before the terminator.
- [ ] `t0 + 1`, the byte after the terminator. :: That is past the end of the string, and unrelated data.
- [ ] `t0 - 4`, one word back from the terminator. :: A character is one byte, so the one before is 1 back. Words are not involved.

> The terminator marks the end but is not a character. The last character sits one byte before it, at `-1(t0)`.
```

```code
title: Does it end with an exclamation mark
lang: riscv
hint: First walk a pointer to the terminator. Keep the start address in `a0` for later.
hint: At the end, if the pointer equals the start, the string is empty: answer 0. Otherwise load the byte at `-1(p)` and compare it with `'!'`.
hint: `mv t0, a0`, `find:`, `lbu t1, 0(t0)`, `beqz t1, found`, `addi t0, t0, 1`, `j find`, `found:`, `beq t0, a0, no`, `lbu t1, -1(t0)`, `li t2, '!'`, `bne t1, t2, no`, `li a0, 1`, `ret`, `no:`, `li a0, 0`, `ret`.
Write `endswith_bang(s)`: return 1 if the string ends with the character `!`, otherwise 0. The empty string gives 0.

~~~starter
.data
wow1: .asciz "wow!"
wow2: .asciz "wow"
lead: .asciz "!wow"
solo: .ascii "!"
nothing: .asciz ""
.text
endswith_bang:
  li a0, 0
  ret
~~~
~~~check
case: endswith_bang("wow!") = 1
  la a0, wow1
  call endswith_bang
expect a0 = 1
case: endswith_bang("wow") = 0
  la a0, wow2
  call endswith_bang
expect a0 = 0
case: endswith_bang("!wow") = 0
  la a0, lead
  call endswith_bang
expect a0 = 0
case: endswith_bang("!") = 1
  la a0, solo
  call endswith_bang
expect a0 = 1
case: endswith_bang("") = 0
  la a0, nothing
  call endswith_bang
expect a0 = 0
~~~
~~~solution
.data
wow1: .asciz "wow!"
wow2: .asciz "wow"
lead: .asciz "!wow"
solo: .ascii "!"
nothing: .asciz ""
.text
endswith_bang:
  mv t0, a0           # p walks, a0 stays the start
find:
  lbu t1, 0(t0)
  beqz t1, found
  addi t0, t0, 1
  j find
found:
  beq t0, a0, no      # p == start: empty string
  lbu t1, -1(t0)      # the last character
  li t2, '!'
  bne t1, t2, no
  li a0, 1
  ret
no:
  li a0, 0
  ret
~~~
```

The data holds a trap on purpose: `solo` is `.ascii "!"` with no 0, and `nothing`, the empty string, comes right after it. So the byte just before `nothing` is a `!` that belongs to a different string.

```quiz
Someone leaves out the test `beq t0, a0, no` and reads `-1(t0)` straight away. With the data above, which call now gives a wrong answer?

- [ ] `endswith_bang("wow")`, because the byte before the terminator is a letter. :: That reads the final 'w', which is not '!', so the answer 0 is right.
- [ ] `endswith_bang("!wow")`, because the '!' is at the start, not the end. :: The function only looks at the last character, the 'w', so 0 is right.
- [ ] `endswith_bang("wow!")`, because the loop stops one byte too early. :: This one is read correctly. The last character is the '!' at `-1(t0)`.
- [x] `endswith_bang("")`, which reads the `!` just before the empty string.

> For the empty string, `p - 1` is the byte before the string starts. Here that byte is a `!` from another string, so the answer comes out as 1 instead of 0. A string function must handle length 0 on purpose.
```

## Step 5: Put it together: count the words

Take "hello world": two words, separated by one space. With single spaces, the number of words is the number of spaces **plus one**. Except for the empty string, which has no spaces and no words. The same N = 0 trap as in [Loops: while and for](#/m5-br-3), now in a string.

```code
title: Count the words
lang: riscv
hint: Handle the empty string first: if the first byte is 0, return 0.
hint: Otherwise start the count at 1 and add 1 for every space byte (0x20) in the string.
hint: `lbu t0, 0(a0)`, `beqz t0, none`, `li t1, 1`, `loop:`, `lbu t0, 0(a0)`, `beqz t0, done`, `li t2, ' '`, `bne t0, t2, next`, `addi t1, t1, 1`, `next:`, `addi a0, a0, 1`, `j loop`, `done:`, `mv a0, t1`, `ret`, `none:`, `li a0, 0`, `ret`.
Write `wordcount(s)`: `a0` is a string whose words are separated by single spaces (never at the start, never at the end, never two in a row). Return the number of words.

~~~starter
.data
hello: .asciz "hello world"
three: .asciz "one two three"
single: .asciz "a"
blank: .asciz ""
.text
wordcount:
  li a0, 0
  ret
~~~
~~~check
case: wordcount("hello world") = 2
  la a0, hello
  call wordcount
expect a0 = 2
case: wordcount("one two three") = 3
  la a0, three
  call wordcount
expect a0 = 3
case: wordcount("a") = 1
  la a0, single
  call wordcount
expect a0 = 1
case: wordcount("") = 0
  la a0, blank
  call wordcount
expect a0 = 0
~~~
~~~solution
.data
hello: .asciz "hello world"
three: .asciz "one two three"
single: .asciz "a"
blank: .asciz ""
.text
wordcount:
  lbu t0, 0(a0)
  beqz t0, none       # empty string: no words
  li t1, 1            # one word more than the spaces
loop:
  lbu t0, 0(a0)
  beqz t0, done
  li t2, ' '
  bne t0, t2, next    # not a space
  addi t1, t1, 1      # a space starts another word
next:
  addi a0, a0, 1
  j loop
done:
  mv a0, t1
  ret
none:
  li a0, 0
  ret
~~~
```

```quiz
A first version of `wordcount` starts the count at 1 and has no special case for the empty string. Which input does it get wrong?

- [ ] "hello world", because the space is in the middle and is easy to miss. :: The one space gives 1 + 1 = 2, which is right.
- [ ] "a", because there are no spaces at all in it to count. :: With no spaces the count stays at its starting value, 1, which is right for one word.
- [ ] "one two three", because there is more than one space to count. :: Two spaces give 1 + 2 = 3, which is right.
- [x] "", because it has no words but the count still starts at 1.

> "Spaces plus one" assumes there is at least one word. The empty string has none, so it returns 1 unless the code checks for it first.
```

## Recap

- A string function gets an address and walks it with `lbu`, moving the pointer by 1 each pass and stopping on the 0 byte. The 0 is not part of the string.
- Make a decision for each character with an `if` inside the loop. The pointer must move on every pass, matched or not.
- To change a string, `sb` the new byte back to the same address. Test both ends of a range such as 'a' to 'z'.
- The last character is at `p - 1` when `p` is on the terminator. Always test the empty string, because an empty string has no `p - 1`.
