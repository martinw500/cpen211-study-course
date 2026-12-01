# Course practice: C basics

Questions from the course's own material, plus new ones, on everything in this unit: the shape of a C program, `printf`, types, bit operators, loops and functions. Take your time and use the hints.

## Official questions

```code
title: Fibonacci in C
lang: c
hint: Press Check. The starter only handles n = 0 and n = 1.
hint: Keep the last two numbers in two variables. In each step the new one is their sum, and then the two variables move along.
hint: Start with `a = 0` (fib 0) and `b = 1` (fib 1). Repeat `n` times: `int next = a + b; a = b; b = next;` Return `a`.
From DDCA Exercise 6.19(b): "Write a function called fib in a high-level language that returns the Fibonacci number for any nonnegative value of n. Hint: You probably will want to use a loop. Clearly comment your code." (The textbook's table starts with fib(1) = 1, fib(2) = 1, fib(3) = 2, and part (a) gives fib(0) = 0. Part (c) of the exercise turns it into assembly; that is Module 5's half. Here it is in C.) Write `int fib(int n)`.

~~~starter
int fib(int n) {
  if (n <= 1) {
    return n;
  }
  return 1;
}
~~~
~~~check
CHECK("fib(0)", 0, fib(0));
CHECK("fib(1)", 1, fib(1));
CHECK("fib(2)", 1, fib(2));
CHECK("fib(3)", 2, fib(3));
CHECK("fib(9)", 34, fib(9));
CHECK("fib(10)", 55, fib(10));
CHECK("fib(30)", 832040, fib(30));
~~~
~~~solution
int fib(int n) {
  int a = 0;   // fib(0)
  int b = 1;   // fib(1)
  for (int i = 0; i < n; i++) {
    int next = a + b;   // the next number is the sum of the last two
    a = b;
    b = next;
  }
  return a;
}
~~~
```

```code
title: The staircase upside down
lang: c
hint: Press Check. The starter prints the rows in the wrong order.
hint: Count the rows down: start the outer loop at `n` and stop at 1.
hint: `for (int y = n; y >= 1; y--)` with an inner loop that prints `y` stars.
Based on Lecture 16 (Nov 3), whose slide printed a staircase that grows. Write `void flipped(int n)`: it prints `n` rows. The first row has `n` stars, and each next row has one less, ending with one star. Each row ends with a newline. `flipped(0)` prints nothing.

~~~starter
void flipped(int n) {
  for (int y = 1; y <= n; y++) {
    for (int x = 0; x < y; x++) {
      printf("*");
    }
    printf("\n");
  }
}
~~~
~~~check
int dup(int); int dup2(int, int); int close(int); int fileno(FILE *);
char buf[300];
#define CAPTURE(call) do { fflush(stdout); int sv_ = dup(1); FILE *f_ = fopen("cap.txt", "w"); \
  dup2(fileno(f_), 1); call; fflush(stdout); dup2(sv_, 1); close(sv_); fclose(f_); \
  f_ = fopen("cap.txt", "r"); buf[fread(buf, 1, sizeof buf - 1, f_)] = 0; fclose(f_); } while (0)
CAPTURE(flipped(4));
CHECK_STR("flipped(4)", "****\n***\n**\n*\n", buf);
CAPTURE(flipped(1));
CHECK_STR("flipped(1)", "*\n", buf);
CAPTURE(flipped(0));
CHECK_STR("flipped(0) prints nothing", "", buf);
~~~
~~~solution
void flipped(int n) {
  for (int y = n; y >= 1; y--) {
    for (int x = 0; x < y; x++) {
      printf("*");
    }
    printf("\n");
  }
}
~~~
```

Lab 8 step 13 asks for two calls of the C function `tri` (quoted in [Loops and functions](#/m6-c-4)): `tri(5, 10)` and `tri(20, 10)`. In Lab 8 you would run the assembly version. Here you trace the C.

```quiz
From Lab 8: `tri(5, 10)` is called, so `NX` = 5 and `NY` = 10. What is the first line of output? Type the stars.

= *
hint: On row 0, `x_max` is `NX` = 5. The inner loop steps `x` by `NY` = 10, starting at 0.
hint: `x` = 0 is below 5. The next value, 10, is not.

> On row 0, `x` = 0 passes the test `x < 5`, prints one star, and then `x` becomes 10, which fails it. So the first line is a single star. The first five lines are `*`, `*`, `**`, `**`, `***`.
```

```quiz
From Lab 8: `tri(20, 10)` is called. How many stars are on the last line (row `y` = 9)? Type a number.

= 20
hint: By row 9 `x_max` has been increased by `NX` = 20 nine times, so `x_max` = 200.
hint: The inner loop steps `x` by 10 from 0, while `x` is below 200. How many values is that?

> On row 9, `x_max` = 20 + 9 x 20 = 200. The values of `x` are 0, 10, 20, ..., 190, which is 20 values. So the last line has 20 stars. In general the last line has `NX` stars, which is why `tri(8, 4)` ends in 8.
```

## New questions

```code
title: A rectangle of hashes
lang: c
hint: Press Check. The starter prints blank lines when the width is 0.
hint: If either `w` or `h` is 0, print nothing at all, then return.
hint: `if (w == 0 || h == 0) { return; }` at the top, then two loops printing `#`.
Write `void rect(int w, int h)`: `h` rows, each with `w` `#` characters and a newline. If `w` or `h` is 0, print nothing at all, not even a newline.

~~~starter
void rect(int w, int h) {
  for (int y = 0; y < h; y++) {
    for (int x = 0; x < w; x++) {
      printf("#");
    }
    printf("\n");
  }
}
~~~
~~~check
int dup(int); int dup2(int, int); int close(int); int fileno(FILE *);
char buf[300];
#define CAPTURE(call) do { fflush(stdout); int sv_ = dup(1); FILE *f_ = fopen("cap.txt", "w"); \
  dup2(fileno(f_), 1); call; fflush(stdout); dup2(sv_, 1); close(sv_); fclose(f_); \
  f_ = fopen("cap.txt", "r"); buf[fread(buf, 1, sizeof buf - 1, f_)] = 0; fclose(f_); } while (0)
CAPTURE(rect(3, 2));
CHECK_STR("rect(3, 2)", "###\n###\n", buf);
CAPTURE(rect(0, 3));
CHECK_STR("rect(0, 3) prints nothing", "", buf);
CAPTURE(rect(4, 0));
CHECK_STR("rect(4, 0) prints nothing", "", buf);
~~~
~~~solution
void rect(int w, int h) {
  if (w == 0 || h == 0) {
    return;
  }
  for (int y = 0; y < h; y++) {
    for (int x = 0; x < w; x++) {
      printf("#");
    }
    printf("\n");
  }
}
~~~
```

```code
title: Count the ones
lang: c
hint: Press Check. The starter always says 0.
hint: Test the lowest bit with `x & 1`, add it to a count, then shift `x` right by 1. Repeat while `x` is not 0.
hint: `while (x != 0) { count = count + (x & 1); x = x >> 1; }`
Write `int popcount(uint32_t x)`: how many bits of `x` are 1.

~~~starter
int popcount(uint32_t x) {
  return 0;
}
~~~
~~~check
CHECK("popcount(0)", 0, popcount(0));
CHECK("popcount(1)", 1, popcount(1));
CHECK("popcount(0xFF)", 8, popcount(0xFFu));
CHECK("popcount(0x80000000)", 1, popcount(0x80000000u));
CHECK("popcount(0xFFFFFFFF)", 32, popcount(0xFFFFFFFFu));
CHECK("popcount(0xA5A5)", 8, popcount(0xA5A5u));
~~~
~~~solution
int popcount(uint32_t x) {
  int count = 0;
  while (x != 0) {
    count = count + (x & 1);
    x = x >> 1;
  }
  return count;
}
~~~
```

```quiz
In C, what are `-7 / 2` and `-7 % 2`? Type the two numbers with a space between them.

= -3 -1
hint: C drops the fraction, so it truncates toward zero, as Java does.
hint: Check with `(-7 / 2) * 2 + (-7 % 2)`. It must give back -7.

> `-7 / 2` is -3.5 with the fraction dropped, so -3 (toward zero, not -4). The remainder must make `(-3) * 2 + r = -7`, so `r` = -1. The remainder takes the sign of the first number.
```

```quiz
`x` is 6 and `y` is 1. What are `x & y` and `x && y`? Type the two numbers with a space between them.

= 0 1
hint: 6 is 0b110 and 1 is 0b001. Do they share a 1 bit?
hint: `&&` only asks whether each side is nonzero.

> `x & y`: 110 AND 001 = 000 = 0. `x && y`: both are nonzero, so 1. The same two numbers give different answers because `&` works on bits and `&&` works on "zero or not".
```

```quiz
`int a = 2 + 3 << 1;` What is `a`?

- [x] 10, because `+` goes first: 5, then `5 << 1` doubles it.
- [ ] 8, because the shift happens first: `3 << 1` is 6, plus 2. :: `+` binds tighter than `<<`, so the addition goes first.
- [ ] 7, because `<<` adds 1 to the sum of 2 and 3 and then subtracts. :: A shift by 1 doubles a value. It never adds 1.
- [ ] 5, because the shift by 1 is a "no change" operation. :: A left shift by 1 doubles the number.

> `2 + 3 << 1` is `(2 + 3) << 1` = 5 << 1 = 10. If you mean 2 + (3 << 1) = 8, write the brackets.
```

## Recap

- Printing functions are checked by what they print, so count the newlines. A zero-size shape often must print nothing.
- Loops are Java's, but a loop inside a loop is where the off-by-one errors live. Trace one small case by hand.
- Division drops the fraction toward zero, and `%` takes the sign of the first number.
- `&` works on bits and `&&` on "zero or not". `+` binds tighter than `<<`.
