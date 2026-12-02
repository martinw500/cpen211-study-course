# Pointers as parameters

```video
LW8Rfh6TzGg | Pointers as function arguments - call by reference · mycodeschool · 14 min
```

By the end of this lesson you can write functions that change their caller's variables by taking their addresses, as Lecture 16's `ball(&x, &y)` does, and you can tell when a function needs a pointer parameter.

## Step 1: Pass the address, not the value

In [Loops and functions](#/m6-c-4), `void bump(int x) { x = x + 1; }` changed nothing, because `x` was a copy of the caller's number. A copy can't reach back. But an *address* can: if the function knows where the caller's variable lives, it can write into that box ([Addresses and pointers](#/m6-ptr-2)).

```c
void bump(int *p) {      // p holds the address of the caller's int
  *p = *p + 1;           // read the box at p, add 1, write it back
}

int n = 5;
bump(&n);                // pass where n lives, not what is in it
printf("%d\n", n);       // prints 6
```

Each call gets its own boxes for its parameters and local variables. Picture the two functions' boxes while `bump` runs (the addresses are made up, but the shape is real):

```text
address   value   name
0x7F0       5     n     main's box
0x7E0   0x7F0     p     bump's box: holds the address of n
```

`*p = *p + 1` reads `p` (0x7F0), reads box 0x7F0 (5), and writes 6 back into box 0x7F0. That box is `n`. The argument is still a copy, as always in C: `p` is a copy of the *address*. A copy of an address points at the same box, which is all you need.

```code
title: Bump it for real
lang: c
hint: Press Check. The starter copies the value into a local variable and changes the copy.
hint: Write the new value back into the box that `p` points at.
hint: `*p = *p + 1;`
Write `void bump(int *p)`: it adds 1 to the `int` that `p` points at.

~~~starter
void bump(int *p) {
  int x = *p;
  x = x + 1;
}
~~~
~~~check
int n = 5;
bump(&n);
CHECK("n = 5, after bump(&n)", 6, n);
bump(&n);
bump(&n);
CHECK("after two more bumps", 8, n);
int m = -1;
bump(&m);
CHECK("m = -1, after bump(&m)", 0, m);
CHECK("n is not changed by bump(&m)", 8, n);
~~~
~~~solution
void bump(int *p) {
  *p = *p + 1;
}
~~~
```

```quiz
`bump` takes `int *p`. Someone calls it as `bump(n)` with `int n = 5;`, forgetting the `&`. What is wrong?

- [x] `bump` gets the number 5 as an address, so it writes to box 5.
- [ ] Nothing, because C adds the `&` for you when the parameter is a pointer. :: C never adds `&` by itself. Java hides addresses, but C makes you write them.
- [ ] It works, but it adds 1 to a copy of `n`, as the old `bump` did. :: The function never received a copy of `n` to work on. It received 5 *as an address*.
- [ ] It adds 1 to the address of `n`, so `n` moves to a new place in memory. :: Variables never move. `*p = *p + 1` changes a value, never where a variable lives.

> `bump` uses whatever number it gets as an address. Passing `n` hands it 5, so `*p` would read and write box 5, some unknown memory. The compiler catches this one: an `int` is not an `int *`, and it complains. Read its message instead of forcing the call through.
```

## Step 2: Swap

The classic function that needs pointers swaps two variables. With plain `int` parameters it can't work: the function would swap its two copies and then throw them away. With pointers, the function writes into the caller's boxes:

```c
int t = *a;    // save the value at a
*a = *b;       // overwrite it with the value at b
*b = t;        // put the saved value at b
```

The temporary `t` matters. Without it, `*a = *b` would destroy the value at `a` before it was saved.

```code
title: Swap two ints
lang: c
hint: Press Check. The starter swaps the two pointers, which are only copies.
hint: Swap the values in the boxes: work with `*a` and `*b`, not `a` and `b`.
hint: `int t = *a; *a = *b; *b = t;`
Write `void swap(int *a, int *b)`: after it runs, the two variables have traded values.

~~~starter
void swap(int *a, int *b) {
  int *t = a;
  a = b;
  b = t;
}
~~~
~~~check
int x = 3, y = 8;
swap(&x, &y);
CHECK("x = 3, y = 8: x after swap", 8, x);
CHECK("x = 3, y = 8: y after swap", 3, y);
int v[3] = {10, 20, 30};
swap(&v[0], &v[2]);
CHECK("swap(&v[0], &v[2]): v[0]", 30, v[0]);
CHECK("swap(&v[0], &v[2]): v[1] untouched", 20, v[1]);
CHECK("swap(&v[0], &v[2]): v[2]", 10, v[2]);
int z = 7;
swap(&z, &z);
CHECK("swap(&z, &z) leaves z = 7", 7, z);
~~~
~~~solution
void swap(int *a, int *b) {
  int t = *a;
  *a = *b;
  *b = t;
}
~~~
```

```quiz
A student writes `void swap(int a, int b) { int t = a; a = b; b = t; }` and calls `swap(x, y)` with `x` = 3, `y` = 8. What are `x` and `y` afterwards?

- [ ] `x` = 8 and `y` = 3, because the swap runs correctly inside. :: It does run correctly, on the copies `a` and `b`. They disappear when the function returns.
- [x] `x` = 3 and `y` = 8, because only the copies were swapped.
- [ ] `x` = 8 and `y` = 8, because `a = b` overwrites before the swap is done. :: The temporary `t` saves `a` first, so the copies do swap properly.
- [ ] It does not compile, because a swap needs to return two values. :: It compiles. It just has no effect on `x` and `y`.

> `a` and `b` are new boxes holding copies of 3 and 8. The function swaps those boxes, then they are thrown away. `x` and `y` were never touched. Only addresses let a function reach the caller's boxes.
```

## Step 3: Copy in, work, copy out

From Lecture 16 (Nov 3), a ball that moves one pixel down and to the right each time it is called (quoted from the slide):

```c
void ball( int *pX, int *pY ) {
        int x=*pX, y=*pY;       // copy of x,y
        drawPixel( x++, y++, blk );
        if( x>=vga_width ) { x=0; }
        if( y>vga_height ) { y=0; }
        drawPixel( x, y, whi );
        *pX = x; *pY = y; // update original x,y
}
```

`main` keeps `int x = 0, y = 0;` and calls `ball(&x, &y)` in a loop. The pattern is common: copy the values in (`x = *pX`), work on the plain local copies, and write them back at the end (`*pX = x`). `drawPixel(x++, ...)` erases the old dot using `x` and then adds 1. The screen is `vga_width` = 160 by `vga_height` = 120, so columns are 0 to 159 and rows 0 to 119. (The slide's `drawPixel` takes x first; the Lab 9 template's `drawPixel` takes y first.)

Trace one call with `x` = 159, `y` = 50: the copy gets 159, `x++` makes it 160, `160 >= 160` wraps it to 0, and `*pX = 0` writes it back. The ball reappears on the left edge.

```quiz
From Lecture 16 (Nov 3), the slide's `ball` above. It is called with `x` = 10 and `y` = 119, the last row on the screen. What is `y` in `main` after the call? Type a number.

= 120
hint: `y++` makes the copy 120. Now look closely at the test for `y`: is it `>=` like the test for `x`?
hint: `120 > 120` is false.

> The copy becomes 120, and `120 > vga_height` (120 > 120) is false, so it is not wrapped. `main`'s `y` becomes 120, a row that does not exist. The test for `y` should be `>=`, like the test for `x`. A slide bug, and a classic off-by-one.
```

```code
title: Move a point and wrap
lang: c
hint: Press Check. The starter moves the local copies but never writes them back.
hint: At the end, write the copies back through the pointers: `*px = x;` and `*py = y;`.
hint: Also check the wrap at both edges: `>= 160` goes to 0, and below 0 goes to 159 (or 119 for `y`).
Write `void step(int *px, int *py, int dx, int dy)`: move the point by `dx` and `dy` (each is -1, 0 or 1) on a 160 × 120 screen. A point that leaves one edge comes back on the opposite edge: column 160 becomes 0, column -1 becomes 159, and the same for rows with 120 and 119. Use the copy-in, copy-out pattern from the slide.

~~~starter
#define WIDTH 160
#define HEIGHT 120

void step(int *px, int *py, int dx, int dy) {
  int x = *px + dx;
  int y = *py + dy;
  if (x >= WIDTH) { x = 0; }
  if (x < 0) { x = WIDTH - 1; }
  if (y >= HEIGHT) { y = 0; }
  if (y < 0) { y = HEIGHT - 1; }
}
~~~
~~~check
int x = 10, y = 20;
step(&x, &y, 1, 1);
CHECK("(10, 20) + (1, 1): x", 11, x);
CHECK("(10, 20) + (1, 1): y", 21, y);
x = 159; y = 50;
step(&x, &y, 1, 0);
CHECK("(159, 50) + (1, 0): x wraps to 0", 0, x);
CHECK("(159, 50) + (1, 0): y stays 50", 50, y);
x = 0; y = 119;
step(&x, &y, -1, 1);
CHECK("(0, 119) + (-1, 1): x wraps to 159", 159, x);
CHECK("(0, 119) + (-1, 1): y wraps to 0", 0, y);
x = 5; y = 0;
step(&x, &y, 0, -1);
CHECK("(5, 0) + (0, -1): y wraps to 119", 119, y);
~~~
~~~solution
#define WIDTH 160
#define HEIGHT 120

void step(int *px, int *py, int dx, int dy) {
  int x = *px + dx;          // copy in, and move
  int y = *py + dy;
  if (x >= WIDTH) { x = 0; }
  if (x < 0) { x = WIDTH - 1; }
  if (y >= HEIGHT) { y = 0; }
  if (y < 0) { y = HEIGHT - 1; }
  *px = x;                   // copy out
  *py = y;
}
~~~
```

## Step 4: "Returning" two values

A C function returns at most one value. When you need two, return them through pointers: the caller passes the addresses of two boxes, and the function fills them.

```c
int q, r;
divmod(17, 5, &q, &r);     // afterwards q = 3 and r = 2
```

C's own input function `scanf` works this way. `scanf("%d", &a)` reads a number typed by the user and stores it into `a`, so it needs to know where `a` lives. (The page has no keyboard, so we only read about it.) From DDCA Appendix C (C.11, Mistake eC.1), "Missing & in scanf":

```c
int a;
printf("Enter an integer:\t");
scanf("%d", a); // missing & before a
```

```quiz
From DDCA Appendix C (C.11, Mistake eC.1), the code above. Why does `scanf` need `&a` and not `a`?

- [ ] `&a` tells `scanf` that the number should be an `int`. :: The `%d` says it is an `int`. The `&` is about where to put it.
- [ ] `a` would work too, but `&a` makes the program a little faster. :: With plain `a`, `scanf` gets a copy of an unknown value and has nowhere to store the result.
- [ ] `&a` makes `a` start at 0 before the user types. :: `&a` changes nothing about `a`. It is just the box number, handed to `scanf`.
- [x] `scanf` must write into `a`, so it needs where `a` lives.

> Like `divmod`, `scanf` "returns" its result through a pointer. Passing `a` hands it whatever garbage `a` holds, and `scanf` would write the typed number to that garbage address.
```

```code
title: Quotient and remainder
lang: c
hint: Press Check. The starter fills its own copies `q` and `r`, not the caller's boxes.
hint: `q` and `r` are addresses. Store through them with `*`.
hint: `*q = a / b;` and `*r = a % b;`
Write `void divmod(int a, int b, int *q, int *r)`: it stores `a / b` in the `int` at `q` and `a % b` in the `int` at `r`. (`b` is never 0.)

~~~starter
void divmod(int a, int b, int *q, int *r) {
  int quot = a / b;
  int rem = a % b;
  q = &quot;
  r = &rem;
}
~~~
~~~check
int q = 0, r = 0;
divmod(17, 5, &q, &r);
CHECK("divmod(17, 5): quotient", 3, q);
CHECK("divmod(17, 5): remainder", 2, r);
divmod(20, 4, &q, &r);
CHECK("divmod(20, 4): quotient", 5, q);
CHECK("divmod(20, 4): remainder", 0, r);
divmod(3, 10, &q, &r);
CHECK("divmod(3, 10): quotient", 0, q);
CHECK("divmod(3, 10): remainder", 3, r);
~~~
~~~solution
void divmod(int a, int b, int *q, int *r) {
  *q = a / b;
  *r = a % b;
}
~~~
```

## Step 5: Put it together

One pass over an array, two answers out. `const int a[]` means the function only reads the array.

```code
title: Smallest and largest
lang: c
hint: Press Check. The starter writes the first element into both answers and stops.
hint: Keep the smallest and largest seen so far in two locals, starting from `a[0]`. Loop over the rest, then write both out.
hint: In the loop: `if (a[i] < lo) { lo = a[i]; }` and `if (a[i] > hi) { hi = a[i]; }`. After it: `*min = lo; *max = hi;`
Write `void min_max(const int a[], int n, int *min, int *max)`: store the smallest of the `n` elements at `min` and the largest at `max`. `n` is at least 1.

~~~starter
void min_max(const int a[], int n, int *min, int *max) {
  *min = a[0];
  *max = a[0];
}
~~~
~~~check
int lo = 0, hi = 0;
int a[5] = {4, -2, 9, 0, 7};
min_max(a, 5, &lo, &hi);
CHECK("{4, -2, 9, 0, 7}: min", -2, lo);
CHECK("{4, -2, 9, 0, 7}: max", 9, hi);
int b[1] = {6};
min_max(b, 1, &lo, &hi);
CHECK("{6}: min", 6, lo);
CHECK("{6}: max", 6, hi);
int c[4] = {-5, -9, -1, -3};
min_max(c, 4, &lo, &hi);
CHECK("{-5, -9, -1, -3}: min", -9, lo);
CHECK("{-5, -9, -1, -3}: max", -1, hi);
min_max(a, 2, &lo, &hi);
CHECK("first 2 of {4, -2, 9, 0, 7}: max", 4, hi);
int d[3] = {3, 1, 8};
min_max(d, 3, &lo, &hi);
CHECK("{3, 1, 8}: max is the last element", 8, hi);
CHECK("{3, 1, 8}: min", 1, lo);
~~~
~~~solution
void min_max(const int a[], int n, int *min, int *max) {
  int lo = a[0];
  int hi = a[0];
  for (int i = 1; i < n; i++) {
    if (a[i] < lo) { lo = a[i]; }
    if (a[i] > hi) { hi = a[i]; }
  }
  *min = lo;
  *max = hi;
}
~~~
```

```quiz
A student's `min_max` finds a smaller element and runs `min = &a[i];` instead of storing a value. The caller had `int lo = 0;` and called `min_max(a, n, &lo, &hi)`. What is `lo` afterwards?

- [ ] The smallest element, because `min` now points at it. :: `min` is the function's own copy of the address. Pointing the copy elsewhere never writes into `lo`.
- [x] Still 0, because only the function's copy of the pointer moved.
- [ ] The address of the smallest element, stored as a number. :: Nothing is written to `lo` at all. That would need `*min = ...`.
- [ ] It does not compile, since `min` is a parameter and can't change. :: A parameter is an ordinary local variable. Changing it compiles; it just has no effect outside.

> `min = &a[i]` changes the local box `min`. `lo` changes only when something writes to the box `min` points at: `*min = a[i]` or `*min = lo` at the end.
```

## Recap

- Every argument is a copy. To let a function change a caller's variable, pass its address (`bump(&n)`) and write through it (`*p = ...`).
- A copy of an address points at the same box, so the function reaches the caller's variable.
- Swap needs pointers and a temporary. Swapping plain `int` parameters only swaps copies.
- Copy in (`x = *pX`), work on the local, copy out (`*pX = x`). Forgetting the copy out changes nothing.
- To "return" two values, the caller passes two addresses and the function fills them, as `scanf("%d", &a)` does.
