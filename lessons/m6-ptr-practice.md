# Course practice: arrays, strings and pointers

Questions from the course's own material, plus new ones, on everything in this unit: arrays, strings and their 0 terminator, `&` and `*`, pointer parameters, pointer arithmetic and structs. Take your time and use the hints.

## Official questions

DDCA Exercise 1.69 asks for a whole program: "Write a program in your favorite language (e.g., C, Java, Perl) to convert numbers from binary to decimal. The user should type in an unsigned binary number. The program should print the decimal equivalent." The page has no keyboard to type into, so here the "typed" number arrives as a string, and the function returns the value instead of printing it.

Each character is an ASCII code: '0' is 48 and '1' is 49. So `c - '0'` turns the character into the digit 0 or 1. Reading left to right, each new digit doubles everything before it (shifting it one place left) and then adds itself: "101" is ((1) × 2 + 0) × 2 + 1 = 5.

```code
title: Binary text to a number
lang: c
hint: Press Check. The starter adds up the digits, so it counts the 1s instead of weighing them.
hint: Before adding each new digit, double the value so far: every earlier digit moves one place left.
hint: In the loop: `value = value * 2 + (*s - '0');` then `s++`.
From DDCA Exercise 1.69, quoted above, as a function. Write `unsigned bin2dec(const char *s)`: `s` holds only the characters '0' and '1' (at most 32 of them), and the function returns the value of that unsigned binary number. An empty string gives 0.

~~~starter
unsigned bin2dec(const char *s) {
  unsigned value = 0;
  while (*s != '\0') {
    value = value + (*s - '0');
    s++;
  }
  return value;
}
~~~
~~~check
CHECK("bin2dec(\"1011\")", 11, bin2dec("1011"));
CHECK("bin2dec(\"11111111\")", 255, bin2dec("11111111"));
CHECK("bin2dec(\"0\")", 0, bin2dec("0"));
CHECK("bin2dec(\"\")", 0, bin2dec(""));
CHECK("bin2dec(\"100\")", 4, bin2dec("100"));
CHECK("bin2dec(\"0010\") (leading zeros)", 2, bin2dec("0010"));
CHECK("bin2dec of 1 and 31 zeros = 2147483648", 2147483648LL, bin2dec("10000000000000000000000000000000"));
~~~
~~~solution
unsigned bin2dec(const char *s) {
  unsigned value = 0;
  while (*s != '\0') {               // walk to the terminator
    value = value * 2 + (*s - '0');  // shift the old digits left, add the new one
    s++;
  }
  return value;
}
~~~
```

From DDCA Exercise 6.43(a) (Module 5 did not use this exercise; part (b), the assembly, is in Unit 3's [Course practice: C and assembly](#/m6-asm-practice), coming soon):

> Consider a function that sorts a 10-element array called scores from lowest to highest. After the function completes, scores[0] holds the smallest value and scores[9] holds the highest value.
> (a) Write a high-level sort function that performs the function above. sort receives a single argument, the address of the scores array. Clearly comment your code.

The function gets only the address, so it changes the caller's array in place, with no copy ([Arrays and strings](#/m6-ptr-1)). Any correct sorting method is fine.

```code
title: Sort ten scores
lang: c
hint: Press Check. The starter makes one pass, which moves only the largest value to the end.
hint: One pass of "swap neighbours that are out of order" puts the largest at the end. Repeat the pass until everything is in order: 9 passes are always enough for 10 elements.
hint: Wrap the starter's loop in `for (int pass = 0; pass < 9; pass++) { ... }`.
DDCA Exercise 6.43(a), quoted above. Write `void sort(int scores[])` for exactly 10 elements, lowest first.

~~~starter
void sort(int scores[]) {
  for (int i = 0; i < 9; i++) {
    if (scores[i] > scores[i + 1]) {
      int t = scores[i];
      scores[i] = scores[i + 1];
      scores[i + 1] = t;
    }
  }
}
~~~
~~~check
int a[10] = {88, 12, 95, 47, 60, 3, 71, 29, 100, 54};
sort(a);
int ok = 1;
for (int i = 0; i < 9; i++) { if (a[i] > a[i + 1]) ok = 0; }
CHECK_TRUE("{88, 12, 95, 47, 60, 3, 71, 29, 100, 54} is sorted", ok, "some neighbours are still out of order");
CHECK("smallest first: scores[0]", 3, a[0]);
CHECK("largest last: scores[9]", 100, a[9]);
CHECK("scores[4]", 54, a[4]);
int b[10] = {9, 8, 7, 6, 5, 4, 3, 2, 1, 0};
sort(b);
CHECK("reversed input: scores[0]", 0, b[0]);
CHECK("reversed input: scores[1]", 1, b[1]);
int c[10] = {5, -2, 5, 0, -2, 7, 7, 1, 0, 5};
sort(c);
CHECK("with repeats and negatives: scores[0]", -2, c[0]);
CHECK("with repeats and negatives: scores[1]", -2, c[1]);
CHECK("with repeats and negatives: scores[6]", 5, c[6]);
CHECK("with repeats and negatives: scores[9]", 7, c[9]);
~~~
~~~solution
// Bubble sort: each pass swaps neighbours that are out of order, which carries
// the largest remaining value to the end. 9 passes sort 10 elements.
void sort(int scores[]) {
  for (int pass = 0; pass < 9; pass++) {
    for (int i = 0; i < 9; i++) {
      if (scores[i] > scores[i + 1]) {    // out of order: swap them
        int t = scores[i];
        scores[i] = scores[i + 1];
        scores[i + 1] = t;
      }
    }
  }
}
~~~
```

From DDCA Exercise 6.39(a) (Module 5 did part (b), the assembly):

> Consider a function that takes a 10-entry array of 32-bit integers stored in little-endian format and converts it to big-endian format.
> (a) Write this function in high-level code.

A 32-bit word is 4 bytes. RISC-V stores the least significant byte at the lowest address (**little-endian**); a big-endian machine puts the most significant byte first ([Bytes, sign extension and little-endian](#/m5-mem-2)). Converting one to the other means reversing the 4 bytes of each word: 0x12345678 becomes 0x78563412. Pull each byte out with a shift and a mask, and put it back in its new place ([Operators, bits and shifts](#/m6-c-3)).

```code
title: Little-endian to big-endian
lang: c
hint: Press Check. The starter swaps only the outer two bytes and loses the middle two.
hint: Byte 0 (bits 7-0) goes to bits 31-24, byte 1 to bits 23-16, byte 2 to bits 15-8, byte 3 to bits 7-0.
hint: `((x & 0xFF) << 24) | (((x >> 8) & 0xFF) << 16) | (((x >> 16) & 0xFF) << 8) | (x >> 24)`
DDCA Exercise 6.39(a), quoted above. Write `void to_big_endian(uint32_t a[])`: reverse the byte order of each of the 10 words, in place.

~~~starter
void to_big_endian(uint32_t a[]) {
  for (int i = 0; i < 10; i++) {
    uint32_t x = a[i];
    a[i] = (x << 24) | (x >> 24);
  }
}
~~~
~~~check
uint32_t w[10] = {0x12345678u, 0x000000FFu, 0xAABBCCDDu, 0, 0xFFFFFFFFu, 0x01000000u, 0x00FF00FFu, 0x11223344u, 0x80000001u, 0xDEADBEEFu};
to_big_endian(w);
CHECK("0x12345678 -> 0x78563412", 0x78563412u, w[0]);
CHECK("0x000000FF -> 0xFF000000", 0xFF000000u, w[1]);
CHECK("0xAABBCCDD -> 0xDDCCBBAA", 0xDDCCBBAAu, w[2]);
CHECK("0 -> 0", 0, w[3]);
CHECK("0xFFFFFFFF -> 0xFFFFFFFF", 0xFFFFFFFFu, w[4]);
CHECK("0x01000000 -> 0x00000001", 0x00000001u, w[5]);
CHECK("0x00FF00FF -> 0xFF00FF00", 0xFF00FF00u, w[6]);
CHECK("0x11223344 -> 0x44332211", 0x44332211u, w[7]);
CHECK("0x80000001 -> 0x01000080", 0x01000080u, w[8]);
CHECK("0xDEADBEEF -> 0xEFBEADDE (the last entry)", 0xEFBEADDEu, w[9]);
~~~
~~~solution
// Reverses the 4 bytes of each of the 10 words.
void to_big_endian(uint32_t a[]) {
  for (int i = 0; i < 10; i++) {
    uint32_t x = a[i];
    a[i] = ((x & 0xFF) << 24)            // byte 0 -> byte 3
         | (((x >> 8) & 0xFF) << 16)     // byte 1 -> byte 2
         | (((x >> 16) & 0xFF) << 8)     // byte 2 -> byte 1
         | (x >> 24);                    // byte 3 -> byte 0
  }
}
~~~
```

Based on Lecture 16 (Nov 3): the slide's memory table, with two lines added at the end. `c` is at address 4, `pc` at 8, `pb` at 12 and `b` at 16.

~~~c
int c = 14;
int *pc = &c;
int *pb = pc;
int b = *pc;
*pc = 42;
pb = &b;       // added
*pb = 7;       // added
~~~

```quiz
Based on Lecture 16 (Nov 3), the code above. What number is in `pb`'s box (address 12) at the end? Type a number.

= 16
hint: `pb = &b` has no `*` and is not a declaration. It changes `pb` itself.
hint: What is the address of `b`?

> `pb` started as a copy of `pc` (4). Then `pb = &b` put `b`'s address, 16, in it. `pb` now points at `b`, while `pc` still points at `c`.
```

```quiz
Same code. What is the value of `b` at the end, and of `c`? Type the two numbers with a space between them (b first).

= 7 42
hint: `b` was set to 14 by `b = *pc`. Which later line writes to the box at address 16?
hint: `*pc = 42` wrote to address 4. `*pb = 7` ran after `pb` held 16.

> `b = *pc` copied 14 into `b`. `*pc = 42` changed only `c` (box 4), not `b`, because `b` holds a copy, not a link. Then `*pb = 7` wrote into box 16, which is `b`. So `b` is 7 and `c` is 42.
```

From DDCA Appendix C (C.11, Mistakes eC.1 and eC.5), "Missing & in scanf" and "Using an uninitialized variable". The two mistakes together:

~~~c
int a;               // no starting value
scanf("%d", a);      // missing & before a
~~~

```quiz
From DDCA Appendix C (C.11), Mistakes eC.1 and eC.5 together, as above. The user types 12. Where does `scanf` try to store the 12?

- [ ] In `a`, because `scanf` finds the variable by its name. :: A function never sees the caller's variable names. It only gets the values it is passed.
- [ ] Nowhere: `scanf` notices the missing `&` and skips the store. :: `scanf` can't tell an address from any other number. It uses what it gets.
- [x] At whatever address happens to equal the leftover number in `a`.
- [ ] At address 0, because a variable with no starting value is 0. :: A local variable with no starting value holds whatever bits were left in its box. It is not reliably 0.

> `scanf` was passed `a`'s value, and it treats that value as an address. `a` was never given a value, so it holds leftover bits from earlier, an unpredictable address. The 12 goes there, or the program crashes. `scanf("%d", &a)` passes where `a` lives.
```

From DDCA Appendix C (C.11, Mistake eC.3), "Indexing past last element of array". The textbook's fix for `array[10] = 42;` is `array[9] = 42;`. A student "fixes" a loop over `int array[10]` differently:

~~~c
for (int i = 1; i <= 10; i++) {
  array[i] = 0;
}
~~~

```quiz
From DDCA Appendix C (C.11, Mistake eC.3), the loop above. What does it do?

- [x] It clears `array[1]` to `array[9]`, misses `array[0]`, and writes past the end.
- [ ] It clears all 10 elements, because it runs exactly 10 times. :: It runs 10 times, but for `i` = 1 to 10. Element 0 is never written.
- [ ] It clears `array[1]` to `array[9]`, and C quietly skips the `i` = 10 step. :: C never skips a step. `array[10]` is written like any other.
- [ ] It does not compile, because the compiler sees that `array[10]` does not exist. :: The compiler does not check index values. The loop compiles.

> C arrays start at index 0, so the 10 elements are `array[0]` to `array[9]`. This loop leaves `array[0]` alone and writes a 0 into the 4 bytes just after the array, possibly another variable. The usual loop is `for (int i = 0; i < 10; i++)`.
```

```quiz
From DDCA Appendix C (C.11, Mistake eC.5), "Using an uninitialized variable": `int i;` and then `if (i == 10) ...` inside a function. What does the `if` do?

- [ ] It is always false, because a new `int` starts at 0. :: Java sets new fields to 0. A C local variable starts with whatever bits are in its box.
- [ ] It is always true, because `i` takes the value it is compared with. :: A comparison only reads `i`. It never stores anything into it.
- [ ] The compiler fills in 10 for you, since that is the only value tested. :: The compiler never invents a starting value. At most it warns you.
- [x] It may be true or false, depending on what was left in `i`'s box.

> A local variable gets a box but no value. The box holds whatever an earlier function left there, so the test can change from run to run. The fix: `int i = 10;` (or whatever start value you mean).
```

## New questions

```code
title: Reverse a string in place
lang: c
hint: Press Check. "abc" comes back unchanged: the loop swaps every pair twice.
hint: Swap the first and last characters, then the second and second-to-last, and stop at the middle.
hint: Find the length `n` first. Then `for (int i = 0; i < n / 2; i++)` swap `s[i]` with `s[n - 1 - i]`.
Write `void reverse_in_place(char s[])`: reverse the characters of `s` in its own array. The terminator stays where it is.

~~~starter
void reverse_in_place(char s[]) {
  int n = 0;
  while (s[n] != '\0') {
    n++;
  }
  for (int i = 0; i < n; i++) {
    char t = s[i];
    s[i] = s[n - 1 - i];
    s[n - 1 - i] = t;
  }
}
~~~
~~~check
char a[] = "abc";
reverse_in_place(a);
CHECK_STR("\"abc\" reversed", "cba", a);
char b[] = "hello";
reverse_in_place(b);
CHECK_STR("\"hello\" reversed", "olleh", b);
char c[] = "ab";
reverse_in_place(c);
CHECK_STR("\"ab\" reversed", "ba", c);
char d[] = "";
reverse_in_place(d);
CHECK_STR("\"\" stays empty", "", d);
char e[] = "x";
reverse_in_place(e);
CHECK_STR("\"x\" stays \"x\"", "x", e);
~~~
~~~solution
void reverse_in_place(char s[]) {
  int n = 0;
  while (s[n] != '\0') {
    n++;
  }
  for (int i = 0; i < n / 2; i++) {    // only up to the middle
    char t = s[i];
    s[i] = s[n - 1 - i];
    s[n - 1 - i] = t;
  }
}
~~~
```

```code
title: Count a character
lang: c
hint: Press Check. The starter stops at the first match.
hint: Walk the whole string with the pointer. Add 1 each time `*s == c`, and keep going until the 0.
hint: `while (*s != '\0') { if (*s == c) { count++; } s++; }`
Write `int count_char(const char *s, char c)`: how many times `c` appears in `s`. Walk with the pointer `s`.

~~~starter
int count_char(const char *s, char c) {
  int count = 0;
  while (*s != '\0' && *s != c) {
    s++;
  }
  if (*s == c) {
    count++;
  }
  return count;
}
~~~
~~~check
CHECK("count_char(\"banana\", 'a')", 3, count_char("banana", 'a'));
CHECK("count_char(\"banana\", 'n')", 2, count_char("banana", 'n'));
CHECK("count_char(\"banana\", 'z')", 0, count_char("banana", 'z'));
CHECK("count_char(\"\", 'a')", 0, count_char("", 'a'));
CHECK("count_char(\"a b c\", ' ')", 2, count_char("a b c", ' '));
CHECK("count_char(\"Aa\", 'a') (case matters)", 1, count_char("Aa", 'a'));
~~~
~~~solution
int count_char(const char *s, char c) {
  int count = 0;
  while (*s != '\0') {
    if (*s == c) {
      count++;
    }
    s++;
  }
  return count;
}
~~~
```

Two pointers, and one of them moves:

~~~c
int x = 1, y = 2;
int *p = &x;
int *q = p;
*q = 10;
q = &y;
*q = *p + 5;
~~~

```quiz
After the code above, what is `y`? Type a number.

= 15
hint: Follow `q`: it points at `x` for `*q = 10`, and then at `y`. Where does `p` point the whole time?
hint: `*p` is `x`, which is 10 by then.

> `*q = 10` wrote into `x` (because `q` was a copy of `p`, the address of `x`). `q = &y` moved only `q`. Then `*q = *p + 5` reads `x` (10), adds 5, and writes 15 into `y`. So `x` is 10 and `y` is 15.
```

```quiz
`char *c`, `uint16_t *h` and `uint32_t *w` all hold the address 0x1000. What do `c + 1`, `h + 1` and `w + 1` hold?

- [x] 0x1001, 0x1002 and 0x1004, one element of each type.
- [ ] 0x1001, 0x1001 and 0x1001, since adding 1 moves one byte. :: That is only true for `char *`. A pointer moves by the size of its element type.
- [ ] 0x1004, 0x1004 and 0x1004, since every pointer is 4 bytes. :: The size of the *pointer* doesn't matter. The size of what it points at does.
- [ ] 0x1008, 0x1010 and 0x1020, one element counted in bits. :: Addresses count bytes, not bits. One `char` is 1 address, not 8.

> `p + 1` moves one element: 1 byte for `char`, 2 for `uint16_t`, 4 for `uint32_t`. That is why `pVGA + 1` is the next pixel, 2 bytes on.
```

## Recap

- A string walk stops at the 0 byte. Building a number from left to right means "double, then add the digit".
- A function that gets an array's address sorts or changes it in place: the caller sees the change.
- Reversing a word's bytes is shifts and masks. A swap loop over a whole string runs twice as far as it should.
- `pb = &b` moves the pointer; `*pb = 7` writes through it. Keep the two apart in every trace.
- Uninitialized variables and missing `&` both hand a function a garbage number; indexes run 0 to n − 1.
