# Review: C, pointers and the machine

By the end of this lesson you can predict what C's types and operators really do, follow two pointers through an array, hand-compile a small C loop into RISC-V, and write a C function that hands back two results through pointers.

## Step 1: Types and bits

C widens small types before it does arithmetic, and it never checks that you meant `&` when you wrote `&&` ([Types and sizes](#/m6-c-2), [Operators, bits and shifts](#/m6-c-3)).

- `uint8_t` and `uint16_t` values are widened to `int` before `+`, `-` or `<`. Only storing the result back into the small type chops it.
- `&&` asks "is each side nonzero?" and gives 0 or 1. `&` works on every bit. `==` binds tighter than `&`, so `x & 5 == 5` is not what it looks like.

```quiz
Which of these tests are true exactly when bit 0 **and** bit 2 of `x` are both 1? Select all.

- [ ] `x & 5 == 5` :: `==` binds tighter than `&`. This is `x & (5 == 5)`, which is `x & 1`, true whenever bit 0 is set, whatever bit 2 is.
- [x] `(x & 5) == 5`
- [ ] `x & 5` :: This is nonzero when bit 0 or bit 2 is set. For x = 1 it gives 1 (true) although bit 2 is 0.
- [x] `(x & 1) && (x & 4)`
- [ ] `x && 5` :: Both sides only need to be nonzero. For x = 2 it is true, and neither bit 0 nor bit 2 is set.

> The mask 5 is 0b101. `(x & 5) == 5` keeps just those two bits and asks whether both survived. `(x & 1) && (x & 4)` tests each bit and combines the two answers with a logical AND. Without brackets, `&` loses to `==`.
```

```quiz
What does this print? (`int` is 32 bits.)

~~~c
uint8_t  a = 3;
uint32_t b = 3;
printf("%d %d\n", a - 5 < 0, b - 5 < 0);
~~~

- [ ] `0 0` :: The 8-bit `a` is widened to a signed `int` first, so `a - 5` is -2 and the test is true.
- [ ] `1 1` :: `b` is already as wide as an `int` and unsigned, so `b - 5` stays unsigned. 3 - 5 wraps to 4294967294, which is not below 0.
- [ ] `0 1` :: Backwards: the signed-looking one is the small type `a`, and the one that wraps is the 32-bit unsigned `b`.
- [x] `1 0`

> `a` is widened to `int` before the subtraction, so `a - 5` is -2 and `-2 < 0` is 1. `b` is `uint32_t`, so `b - 5` is computed unsigned and wraps to 4294967294, and the test gives 0. The same minus sign gave two different answers because of the types.
```

An audio volume is stored in a `uint8_t`, from 0 to 255. Adding two volumes must stop at 255 and not wrap round to something quiet. Do the sum in a wider type, where it still fits, and decide before you narrow it.

```code
title: A volume that stops at the top
lang: c
hint: Press Check. The starter adds in the narrow type, so 200 + 100 wraps to 44.
hint: The sum `a + b` is computed as an `int` anyway. Keep it in a wider variable, compare it with 255, and only then return a `uint8_t`.
hint: `unsigned s = a + b; if (s > 255) { return 255; } return (uint8_t)s;`
Write `uint8_t sat_add(uint8_t a, uint8_t b)`: return a + b, or 255 if the sum is more than 255.

~~~starter
uint8_t sat_add(uint8_t a, uint8_t b) {
  return a + b;
}
~~~
~~~check
CHECK("sat_add(100, 100) = 200", 200, sat_add(100, 100));
CHECK("sat_add(200, 100) = 255, not 44", 255, sat_add(200, 100));
CHECK("sat_add(255, 1) = 255, not 0", 255, sat_add(255, 1));
CHECK("sat_add(255, 255) = 255", 255, sat_add(255, 255));
CHECK("sat_add(128, 127) = 255 exactly", 255, sat_add(128, 127));
CHECK("sat_add(0, 0) = 0", 0, sat_add(0, 0));
CHECK("sat_add(1, 254) = 255", 255, sat_add(1, 254));
~~~
~~~solution
uint8_t sat_add(uint8_t a, uint8_t b) {
  unsigned s = a + b;
  if (s > 255) {
    return 255;
  }
  return (uint8_t)s;
}
~~~
```

## Step 2: Arrays, strings and pointers

An array is boxes in a row, a string is bytes ending in a 0, and `p + 1` moves one *element* ([Arrays and strings](#/m6-ptr-1), [Addresses and pointers](#/m6-ptr-2), [Pointer arithmetic](#/m6-ptr-4)). Two pointers can point into the same array and write over each other's view of it.

```quiz
After this code, what is in `a`?

~~~c
int a[5] = {4, 8, 15, 16, 23};
int *p = a;
int *q = a + 4;
*p = *q;
q = q - 2;
*q = *q + *p;
p = q;
p++;
*p = p - a;
~~~

- [ ] `{23, 8, 38, 12, 23}` :: Close, but `p - a` counts elements, not bytes. p is 3 elements past a, so the value stored is 3, not 12.
- [ ] `{23, 8, 15, 3, 23}` :: `*q = *q + *p` wrote into a[2], so a[2] is 15 + 23 = 38. It did not stay 15.
- [x] `{23, 8, 38, 3, 23}`
- [ ] `{4, 8, 38, 3, 23}` :: The first line, `*p = *q`, copied 23 into a[0], where p pointed. a[0] is no longer 4.

> Follow where each pointer points. `*p = *q` puts 23 in a[0]. q moves back to a[2], and `*q = *q + *p` makes a[2] = 15 + 23 = 38. `p = q` copies the address, so p is at a[2], and `p++` moves it to a[3]. Last, `p - a` is the distance in elements: 3.
```

Device registers are often a row of pairs: a data word, then a status word right after it. Walking them is pointer arithmetic over `volatile` words. The page uses an array in place of the real registers, as in [Memory-mapped I/O](#/m6-io-1).

```code
title: Add up the ready ports
lang: c
hint: Press Check. The starter adds every data word, ready or not.
hint: Each port takes 2 words: `port[0]` is the data and `port[1]` is the status, whose bit 0 is READY. Test the bit, then move the pointer on by 2 words.
hint: `uint32_t total = 0; for (int i = 0; i < n; i++) { if (port[1] & 1u) total += port[0]; port += 2; } return total;`
Write `uint32_t sum_ready(volatile uint32_t *port, int n)`: there are `n` ports, each a data word followed by a status word. Add up the data words of the ports whose READY bit (bit 0 of the status) is 1.

~~~starter
uint32_t fake_ports[10];                 /* stands in for a row of data/status pairs */
volatile uint32_t *const PORTS = fake_ports;

uint32_t sum_ready(volatile uint32_t *port, int n) {
  uint32_t total = 0;
  for (int i = 0; i < n; i++) {
    total += port[0];
    port += 2;
  }
  return total;
}
~~~
~~~check
uint32_t v[10] = {10, 1, 20, 0, 30, 1, 40, 3, 7, 1};
for (int i = 0; i < 10; i++) fake_ports[i] = v[i];
CHECK("4 ports, 1 and 3 and 4 are ready", 80, sum_ready(PORTS, 4));
CHECK("first 2 ports: only the first is ready", 10, sum_ready(PORTS, 2));
CHECK("no ports", 0, sum_ready(PORTS, 0));
CHECK("5 ports reaches the pair after", 87, sum_ready(PORTS, 5));
fake_ports[1] = 0xFFFFFFFE;           /* bit 0 clear, every other status bit set */
CHECK("only bit 0 means ready", 70, sum_ready(PORTS, 4));
fake_ports[3] = 0x1;
fake_ports[2] = 0x1;                  /* data with bit 0 set, but status ready now */
CHECK("data word with bit 0 set counts when the status is ready", 71, sum_ready(PORTS, 4));
fake_ports[3] = 0x0;
CHECK("a status of 0 is never ready, even if the data's bit 0 is 1", 70, sum_ready(PORTS, 4));
~~~
~~~solution
uint32_t fake_ports[10];                 /* stands in for a row of data/status pairs */
volatile uint32_t *const PORTS = fake_ports;

uint32_t sum_ready(volatile uint32_t *port, int n) {
  uint32_t total = 0;
  for (int i = 0; i < n; i++) {
    if (port[1] & 1u) {
      total += port[0];
    }
    port += 2;
  }
  return total;
}
~~~
```

Now a string loop. Words are separated by one or more spaces, and the text may start or end with spaces. A word *starts* at a non-space whose left neighbour was a space (or that is first). Count the starts. A flag that remembers "was the last character inside a word?" does the job.

```code
title: How many words?
lang: c
hint: Press Check. The starter counts spaces and adds 1, which is wrong for an empty string and for runs of spaces.
hint: Keep `in_word`, 0 at the start. For each character: a non-space while `in_word` is 0 starts a word (count it). Then set `in_word` to whether this character is a non-space.
hint: `if (*s != ' ' && !in_word) { n++; } in_word = (*s != ' '); s++;`
Write `int count_words(const char *s)`: the number of words in the string. The check puts a few extra letters after each string's 0, so a loop that reads past the end counts them and fails.

~~~starter
int count_words(const char *s) {
  int n = 1;
  while (*s != '\0') {
    if (*s == ' ') {
      n++;
    }
    s++;
  }
  return n;
}
~~~
~~~check
char s0[] = "\0ghost";                  /* each string has junk after its 0 */
char s1[] = "hello\0 junk";
char s2[] = "one two three\0 junk";
char s3[] = "a b c d e\0 junk";
char s4[] = "two  words\0 junk";
char s5[] = "   two   words  \0 junk";
char s6[] = "     \0 junk";
char s7[] = "x\0 junk";
CHECK_TRUE("empty string: 0 words", count_words(s0) == 0, "an empty string has no words (and the loop must stop at its 0)");
CHECK("hello: 1 (2 means you read past the 0)", 1, count_words(s1));
CHECK("one two three: 3", 3, count_words(s2));
CHECK("a b c d e: 5", 5, count_words(s3));
CHECK("two spaces between words: 2", 2, count_words(s4));
CHECK("spaces around: 2", 2, count_words(s5));
CHECK("only spaces: 0", 0, count_words(s6));
CHECK("one letter: 1", 1, count_words(s7));
~~~
~~~solution
int count_words(const char *s) {
  int n = 0;
  int in_word = 0;
  while (*s != '\0') {
    if (*s != ' ' && !in_word) {
      n++;
    }
    in_word = (*s != ' ');
    s++;
  }
  return n;
}
~~~
```

## Step 3: The same loop in RISC-V

The compiler turns `n`, `in_word` and `*s` into registers, the `while` into a branch at the top, and `s++` into `addi a0, a0, 1` for a `char` pointer ([Compiled loops and pointers](#/m6-asm-1)). A `char` is one byte, so the load is `lbu`.

```text
C                        register
s  (the pointer)         a0, moved on by 1 each pass
*s (the character)       t2    lbu t2, 0(a0)
n                        t0
in_word                  t1
' ' (32)                 t3
```

```code
title: count_words in assembly
lang: riscv
hint: Press Check. The starter returns without looking at the string.
hint: Same shape as the C: `lbu t2, 0(a0)`; `beqz t2` leaves; `beq t2, t3` goes to the space case, which sets `t1` to 0. A non-space with `t1` already 1 skips the count. Otherwise `t0` goes up by 1 and `t1` becomes 1.
hint: `li t0, 0`, `li t1, 0`, `li t3, 32`, loop: `lbu t2, 0(a0)`, `beqz t2, done`, `beq t2, t3, space`, `bnez t1, next`, `addi t0, t0, 1`, `li t1, 1`, `j next`. At `space:` `li t1, 0`. At `next:` `addi a0, a0, 1`, `j loop`. At `done:` `mv a0, t0`, `ret`.
Write `count_words`: `a0` is the address of a null-terminated string. Return the number of words in `a0`, exactly as the C function does.

~~~starter
count_words:
  li   a0, 0
  ret

.data
s_none:  .asciz ""
s_one:   .asciz "hello"
s_three: .asciz "one two three"
s_gaps:  .asciz "  to   be  "
s_blank: .asciz "    "
~~~
~~~check
case: the empty string
  la a0, s_none
  call count_words
expect a0 = 0
case: one word
  la a0, s_one
  call count_words
expect a0 = 1
case: three words
  la a0, s_three
  call count_words
expect a0 = 3
case: runs of spaces around and between
  la a0, s_gaps
  call count_words
expect a0 = 2
case: only spaces
  la a0, s_blank
  call count_words
expect a0 = 0
~~~
~~~solution
count_words:
  li   t0, 0              # n
  li   t1, 0              # in_word
  li   t3, 32             # ' '
cw_loop:
  lbu  t2, 0(a0)          # *s
  beqz t2, cw_done        # the terminator: leave
  beq  t2, t3, cw_space
  bnez t1, cw_next        # already inside a word: no new start
  addi t0, t0, 1          # a word starts here
  li   t1, 1
  j    cw_next
cw_space:
  li   t1, 0              # outside a word now
cw_next:
  addi a0, a0, 1          # s++
  j    cw_loop
cw_done:
  mv   a0, t0
  ret

.data
s_none:  .asciz ""
s_one:   .asciz "hello"
s_three: .asciz "one two three"
s_gaps:  .asciz "  to   be  "
s_blank: .asciz "    "
~~~
```

Your `count_words` is a leaf: it calls nothing, so `t` registers are free to use ([Who may change which register](#/m5-fn-2)). Change one thing about the program and that stops being true.

```quiz
A new version of `count_words` calls a helper `is_space(c)` once per character. The helper may change any `t` register. Where must `n` and the pointer now live, and what must `count_words` do first?

- [ ] Keep both in `t` registers, because `t` registers are the fast ones. :: Nothing in the convention makes `t` registers fast. They are simply the ones any called function may overwrite, so `is_space` can destroy them.
- [ ] Keep both in `a` registers, because `is_space` receives its argument in `a0`. :: `a0` carries the argument in and the answer out, so the pointer would be overwritten at once. The `a` registers are not kept safe across a call either.
- [ ] Keep them in `ra`, since it already holds an address and a count is small. :: `call is_space` overwrites `ra` with the return address. `ra` must itself be saved, not used for data.
- [x] Keep both in `s` registers, after pushing `ra` and those `s` registers.

> A value that has to survive a `call` goes in an `s` register, because a called function must give those back. Using `s0` and `s1` means the caller's copies must be saved on the stack first and restored before `ret`, and `ra` must be saved too, since each `call` overwrites it.
```

## Step 4: Put it together: the biggest jump

A weather logger stores readings in an array. The biggest *jump* is the largest difference between two neighbouring readings, whichever way it goes, and you want both its size and where it happens. A function can only return one value, so two results come back through pointers ([Pointers as parameters](#/m6-ptr-3)).

Write `void biggest_jump(const int a[], int n, int *jump, int *at)`:
- `*jump` is the largest of `|a[i + 1] - a[i]|` over the neighbouring pairs, and `*at` is the first `i` where that largest value happens.
- With fewer than 2 readings there are no pairs: `*jump` is 0 and `*at` is -1.
- Write only to `*jump` and `*at`. Never change the array, and never read past its end.

```code
title: The biggest jump
lang: c
hint: Press Check. The starter writes 0 into both results, so every answer is wrong.
hint: Start `*jump = 0` and `*at = -1`. Loop `i` while `i + 1 < n`, compute the gap `a[i + 1] - a[i]`, flip its sign if it is negative, and update only when it is strictly bigger than `*jump` (so a tie keeps the first). Set `*at = i` at the same time.
hint: `*jump = 0; *at = -1; for (int i = 0; i + 1 < n; i++) { int d = a[i + 1] - a[i]; if (d < 0) d = -d; if (d > *jump || *at < 0) { *jump = d; *at = i; } }`
Write `biggest_jump`. A gap of 0 still counts as a gap, so for `{5, 5, 5}` the answer is a jump of 0 at index 0. Each test array has an extra 1000 after its last reading, so a loop that reads one past the end finds a huge jump.

~~~starter
void biggest_jump(const int a[], int n, int *jump, int *at) {
  *jump = 0;
  *at = 0;
}
~~~
~~~check
int j, w;
int a1[7] = {3, 9, 4, 4, 20, 1, 1000};   /* the last value is past the end */
j = 99; w = 99;
biggest_jump(a1, 6, &j, &w);
CHECK("{3,9,4,4,20,1}: jump 19 (999 means you read the 1000 past the end)", 19, j);
CHECK("{3,9,4,4,20,1}: at index 4", 4, w);
int a2[4] = {5, 5, 5, 1000};
j = 99; w = 99;
biggest_jump(a2, 3, &j, &w);
CHECK("{5,5,5}: jump 0", 0, j);
CHECK("{5,5,5}: at index 0", 0, w);
int a3[5] = {0, 4, 0, 4, 1000};
j = 99; w = 99;
biggest_jump(a3, 4, &j, &w);
CHECK("{0,4,0,4}: a tie keeps the first, index 0", 0, w);
CHECK("{0,4,0,4}: jump 4", 4, j);
int a4[3] = {10, 2, 1000};
j = 99; w = 99;
biggest_jump(a4, 2, &j, &w);
CHECK("{10,2}: a drop counts, 8", 8, j);
CHECK("{10,2}: at index 0", 0, w);
int a5[6] = {1, 2, 3, 4, 50, 1000};
j = 99; w = 99;
biggest_jump(a5, 5, &j, &w);
CHECK("last pair is checked: jump 46", 46, j);
CHECK("last pair is checked: at 3", 3, w);
int a6[2] = {7, 1000};
j = 99; w = 99;
biggest_jump(a6, 1, &j, &w);
CHECK("one reading: jump 0 (993 means you read past the end)", 0, j);
CHECK("one reading: at -1", -1, w);
j = 99; w = 99;
biggest_jump(a6, 0, &j, &w);
CHECK("no readings: jump 0", 0, j);
CHECK("no readings: at -1", -1, w);
int out[4] = {-7, -7, -7, -7};
biggest_jump(a1, 6, &out[1], &out[2]);
CHECK("result 1 written to out[1]", 19, out[1]);
CHECK("result 2 written to out[2]", 4, out[2]);
CHECK("nothing else written (out[0])", -7, out[0]);
CHECK("nothing else written (out[3])", -7, out[3]);
CHECK("the input array is untouched", 20, a1[4]);
~~~
~~~solution
void biggest_jump(const int a[], int n, int *jump, int *at) {
  *jump = 0;
  *at = -1;
  for (int i = 0; i + 1 < n; i++) {
    int d = a[i + 1] - a[i];
    if (d < 0) {
      d = -d;
    }
    if (d > *jump || *at < 0) {
      *jump = d;
      *at = i;
    }
  }
}
~~~
```

## Recap

- Small types are widened to `int` before arithmetic, so `uint8_t` minus 5 can go negative while `uint32_t` minus 5 wraps. Narrow only at the end, on purpose.
- `&&` is for conditions and `&` for bits, and `==` beats `&`, so bracket every mask test: `(x & 5) == 5`.
- `p + 1` moves one element and `p - q` counts elements. A walk over device registers is the same arithmetic on `volatile` words.
- A C loop becomes registers and a branch at the top: the pointer in `a0`, `lbu` for a `char`, and a flag such as `in_word` becomes one more register.
- A value that must survive a `call` lives in an `s` register that was saved first. Two results come back through two pointers, and the function writes to nothing else.
