# Addresses and pointers

```video
2ybLD6_2gKM | you will never ask about pointers again after watching this video · Low Level · 8 min
```

By the end of this lesson you can get the address of a variable with `&`, store it in a pointer, and read or write the value at that address with `*`, tracing each step in a memory table.

In Lecture 16 (Nov 3) the instructor called this "the most important part of the lecture. The hardest for you to understand." Java hides addresses completely, so take it slowly and keep drawing the memory table.

## Step 1: Every variable lives at an address

Every C variable is a few bytes of memory, and memory is a row of numbered boxes ([Arrays and strings](#/m6-ptr-1) used the same picture). To read a variable, the CPU puts the box's number on the address wires, the memory's decoder lights up that one row ([Memory arrays: rows, columns and bit cells](#/m4-mem-1)), and the stored bits come back on the data wires. So a variable really has two numbers: **where** it is (its address) and **what** is in it (its value).

```c
int c = 14;
```

```text
address   value   name
   4        14     c
```

The operator `&` means "address of". `&c` is the number 4, the box number. It is not 14.

The instructor's picture: "An address is just another number. What's your street address? ... 2075." The house number is not the person who lives there; it only tells you where to knock.

You have used addresses before without seeing them in C. In assembly, `la t0, A` puts the address of the label `A` into a register, and `lw t1, 0(t0)` then reads the word at that address ([Memory is a numbered list of bytes: lw and sw](#/m5-mem-1)). Java's references are addresses too, but Java never lets you see them, print them or do sums with them. C does.

```quiz
`int c = 14;` is stored at address 4. What is the value of `&c`?

- [x] 4, the number of the box that holds `c`.
- [ ] 14, because `&c` gives the value stored in `c`. :: Plain `c` gives the value 14. The `&` asks for the box number instead.
- [ ] 8, because `c` takes the 4 bytes after address 4. :: `c` fills bytes 4, 5, 6 and 7. Its address is the first one, 4.
- [ ] It has no value; an address is a name, not a number. :: An address is an ordinary number. The CPU puts it on the address wires.

> `&c` is where `c` lives, 4. `c` itself is what lives there, 14. Keeping these two numbers apart is the whole lesson.
```

`&` also works on one element of an array. Each `int` element is 4 bytes after the one before.

```quiz
An array `int v[3]` starts at address 0x40. What is `&v[2]`? Type it in hex, with or without `0x`.

= 0x48
= 48
hint: `v[2]` is 2 elements after `v[0]`, and each element is 4 bytes.
hint: 0x40 + 8.

> `&v[2]` is the address of element 2: 0x40 + 2 × 4 = 0x48. The value stored there does not matter for this question.
```

## Step 2: A pointer is a variable that holds an address

A **pointer** is a variable whose value is an address. It gets its own box, like any variable. In Lecture 16 (Nov 3):

```c
int c = 14;
int *pc = &c;      // pc holds the address of c
```

```text
address   value   name
   4        14     c
   8         4     pc      pc's own box holds the number 4
```

Read `int *pc` as "`pc` is a **pointer to int**". The `int *` part is the *type*, like `int` or `uint8_t`. It says that the number inside `pc` is the address of an `int`.

Here is the line that confused a student in the lecture. `int *pc = &c;` does **not** store anything at the address in `pc`. It is a declaration, so it means exactly the same as these two lines:

```c
int *pc;           // make a box called pc, of type "pointer to int"
pc = &c;           // put the number 4 in it
```

The instructor's answer: "this is the equivalent of saying PC equals and C ... Because here it's a data type." The `*` belongs to the type. `c` is not touched.

```quiz
After `int c = 14; int *pc = &c;` (with `c` at address 4 and `pc` at address 8), what has changed in memory?

- [ ] The box at address 4 now holds 4, because the line stores `&c` at `*pc`. :: This is the in-class misreading. In a declaration, `int *` is the type of `pc`. Nothing is written to address 4.
- [ ] Both boxes hold 14, because `pc` becomes a second name for `c`. :: `pc` is a separate variable with its own box. It holds the address 4, not a copy of 14.
- [ ] Nothing yet, because a pointer gets its value only when you first use `*`. :: The `= &c` part runs right away, and puts 4 in `pc`.
- [x] The box at address 8 (`pc`) holds 4. The box at address 4 still holds 14.

> A pointer is an ordinary variable. `int *pc = &c;` makes a box for `pc` and puts the number 4 (the address of `c`) in it. `c` stays 14.
```

A function can return a pointer too: its return type is then `int *`.

```code
title: Return the right address
lang: c
hint: Press Check. The starter always returns the address of `left`.
hint: Use `&` to get the address of a variable. Return `&right` when `which` is 1.
hint: `if (which == 0) { return &left; } return &right;`
Two global variables `left` and `right` are given. Write `int *pick(int which)`: it returns the address of `left` when `which` is 0, and the address of `right` otherwise.

~~~starter
int left = 10;
int right = 20;

int *pick(int which) {
  return &left;
}
~~~
~~~check
CHECK_TRUE("pick(0) is &left", pick(0) == &left, "pick(0) should return the address of left");
CHECK_TRUE("pick(1) is &right", pick(1) == &right, "pick(1) should return the address of right");
CHECK_TRUE("pick(5) is &right", pick(5) == &right, "pick(5) should return the address of right");
~~~
~~~solution
int left = 10;
int right = 20;

int *pick(int which) {
  if (which == 0) {
    return &left;
  }
  return &right;
}
~~~
```

## Step 3: `*` reads the value at an address

Outside a declaration, `*pc` means "the value at the address in `pc`". The lecture calls it "value at". It takes **two** memory reads:

1. Read the box `pc` (address 8). It holds 4.
2. Use that 4 as an address. Read the box at address 4. It holds 14.

So `*pc` is 14. Reading `c` directly takes one read; reading it through `pc` takes two. The slides call the second kind **indirect** access. Here is the slide's table, from Lecture 16 (Nov 3), after these lines run (the slide's code, shortened a little):

```c
int c = 14;
int *pc = &c;      // pc = 4
int *pb = pc;      // copy the number in pc: pb = 4 too
int b = *pc;       // value at address 4
```

```text
address   value   name
   4        14     c
   8         4     pc
  12         4     pb
  16         ?     b
```

`int *pb = pc;` copies the number 4, so `pb` points at `c` too. As the instructor put it: "PB is just 2075, just like PC. And they both point to Nashwan."

```quiz
From Lecture 16 (Nov 3), the table above. What value ends up in `b`? Type a number.

= 14
hint: `*pc` first reads `pc` to get an address. What address is in `pc`?
hint: `pc` holds 4. What is stored at address 4?

> `pc` holds 4, and the box at address 4 holds 14, so `b = *pc` puts 14 in `b`. A wrong answer of 4 reads only the first step (the address) and forgets the second read.
```

```code
title: Add through two pointers
lang: c
hint: Press Check. The starter returns 0.
hint: `*p` is the value at the address in `p`. You want the two values, not the two addresses.
hint: `return *p + *q;`
Write `int sum_at(int *p, int *q)`: the sum of the two `int`s that `p` and `q` point at.

~~~starter
int sum_at(int *p, int *q) {
  return 0;
}
~~~
~~~check
int x = 5, y = 37;
CHECK("x = 5, y = 37: sum_at(&x, &y)", 42, sum_at(&x, &y));
CHECK("sum_at(&x, &x)", 10, sum_at(&x, &x));
int a[3] = {100, -4, 9};
CHECK("sum_at(&a[0], &a[2])", 109, sum_at(&a[0], &a[2]));
CHECK("sum_at(&a[1], &a[2])", 5, sum_at(&a[1], &a[2]));
~~~
~~~solution
int sum_at(int *p, int *q) {
  return *p + *q;
}
~~~
```

## Step 4: Writing through a pointer

`*pc` can also go on the left of `=`. Then the second step is a write instead of a read:

```c
*pc = 42;          // read pc (4), then write 42 into the box at address 4
```

`pc` still holds 4. The box at address 4, which is `c`, now holds 42. No line said `c = 42`, but `c` changed, because `c` *is* the box at address 4. This is how C code talks to devices: on the board the LEDs answer at address 0xFF200000, so writing to "the value at 0xFF200000" turns LEDs on. (Unit 4's [Memory-mapped I/O: devices at addresses](#/m6-io-1), coming soon, builds on exactly this.)

Address 0 is never a real variable, so C uses it as "points nowhere" and names it `NULL`. The slide starts with `int *pc = 0;` for that reason. Reading or writing `*p` when `p` is `NULL` stops the program: on this page you would see "Your program crashed". Give a pointer a real address before you use `*` on it.

```quiz
Following the table from step 3 (`c` at 4, `pc` and `pb` both holding 4), the program runs `*pb = 7;`. What is `c` now?

- [ ] Still 14, because the line used `pb`, not `pc` or `c`. :: The name you go through does not matter. Both pointers hold the same address.
- [ ] Still 14; `pb` now holds 7 instead of 4. :: That would be `pb = 7`. The `*` means the write goes to the box at the address in `pb`.
- [x] 7, because `pb` holds 4, and address 4 is `c`'s box.
- [ ] 7, and `pc` now holds 7 as well. :: `pc` is a separate box. It still holds the address 4.

> `*pb = 7` reads the 4 in `pb` and writes 7 into box 4, which is `c`. Two pointers holding the same address are two ways to reach the same box. `pc`, `pb` and their contents (4) do not change.
```

```code
title: Write through a pointer
lang: c
hint: Press Check. The starter changes only `p` itself.
hint: To change the box that `p` points at, put `*p` on the left of `=`.
hint: `*p = v;`
Write `void set_to(int *p, int v)`: it stores `v` in the `int` that `p` points at.

~~~starter
void set_to(int *p, int v) {
  p = &v;
}
~~~
~~~check
int c = 14;
set_to(&c, 42);
CHECK("c after set_to(&c, 42)", 42, c);
int a[3] = {1, 2, 3};
set_to(&a[1], -5);
CHECK("a[1] after set_to(&a[1], -5)", -5, a[1]);
CHECK("a[0] is untouched", 1, a[0]);
CHECK("a[2] is untouched", 3, a[2]);
~~~
~~~solution
void set_to(int *p, int v) {
  *p = v;
}
~~~
```

## Step 5: Put it together

Both tasks return a pointer. The check then writes through what you returned, so it is not enough to return the right *value*: you must return the right *box*.

```code
title: Point at the larger value
lang: c
hint: Press Check. The starter returns the address of the larger value only some of the time.
hint: Compare the values `*a` and `*b`, not the addresses `a` and `b`.
hint: `if (*b > *a) { return b; } return a;`
Write `int *point_at_larger(int *a, int *b)`: it returns whichever pointer points at the larger value. If the values are equal, return `a`.

~~~starter
int *point_at_larger(int *a, int *b) {
  if (b > a) {
    return b;
  }
  return a;
}
~~~
~~~check
int v[2] = {7, 3};
CHECK_TRUE("{7, 3}: points at v[0]", point_at_larger(&v[0], &v[1]) == &v[0], "7 is larger, so return the pointer to v[0]");
CHECK_TRUE("arguments swapped: still points at v[0]", point_at_larger(&v[1], &v[0]) == &v[0], "7 is larger, so return the pointer to v[0]");
int w[2] = {2, 9};
CHECK_TRUE("{2, 9}: points at w[1]", point_at_larger(&w[0], &w[1]) == &w[1], "9 is larger, so return the pointer to w[1]");
int x = 4, y = 4;
CHECK_TRUE("equal values: returns a", point_at_larger(&x, &y) == &x, "on a tie, return a");
int p = -1, q = -8;
*point_at_larger(&p, &q) = 0;
CHECK("p = -1, q = -8: writing 0 through the result changes p", 0, p);
CHECK("q is untouched", -8, q);
~~~
~~~solution
int *point_at_larger(int *a, int *b) {
  if (*b > *a) {
    return b;
  }
  return a;
}
~~~
```

```code
title: Point at the first negative
lang: c
hint: Press Check. The starter finds the right element when there is one. What does it return when none of the `n` elements is negative?
hint: When the loop runs off the end without finding a negative, there is no element to point at. Return `NULL`, the "points nowhere" address.
hint: After the loop: `if (i == n) { return NULL; }` and then `return &a[i];`
Write `int *first_negative(int a[], int n)`: a pointer to the first of the `n` elements that is below 0, or `NULL` if there is none. The caller can then fix that element by writing through the pointer.

~~~starter
int *first_negative(int a[], int n) {
  int i = 0;
  while (i < n && a[i] >= 0) {    // skip the elements that are not negative
    i++;
  }
  return &a[i];                   // the address of element i, not its value
}
~~~
~~~check
int a[5] = {4, 0, -2, 7, -9};
CHECK_TRUE("{4, 0, -2, 7, -9}: points at a[2]", first_negative(a, 5) == &a[2], "the first negative is a[2]");
CHECK_TRUE("first 2 elements: none, NULL", first_negative(a, 2) == NULL, "4 and 0 are not negative, so return NULL");
CHECK_TRUE("n = 0: NULL", first_negative(a, 0) == NULL, "no elements, so return NULL");
int b[2] = {-1, -3};
*first_negative(b, 2) = 100;
CHECK("{-1, -3}: writing 100 through the result changes b[0]", 100, b[0]);
CHECK("b[1] is untouched", -3, b[1]);
~~~
~~~solution
int *first_negative(int a[], int n) {
  int i = 0;
  while (i < n && a[i] >= 0) {    // skip the elements that are not negative
    i++;
  }
  if (i == n) {                   // ran off the end: no negative element
    return NULL;
  }
  return &a[i];                   // the address of element i, not its value
}
~~~
```

## Recap

- Every variable has an address (where it is) and a value (what is in it). `&c` gives the address.
- A pointer is a variable whose value is an address. `int *pc` declares a "pointer to int"; in a declaration the `*` is part of the type, so `int *pc = &c;` only puts the address in `pc`.
- Outside a declaration, `*pc` is the value at the address in `pc`: two memory steps. On the left of `=` it writes to that box.
- Two pointers holding the same address reach the same box. Writing through either one changes the variable.
- `NULL` (address 0) means "points nowhere". Using `*` on it crashes.
