# Structs and typedef

```video
oKXP1HZ8xIs | C structs · Bro Code · 4 min
CI9dRTvzgqE | C typedef · Bro Code · 4 min
```

By the end of this lesson you can group related values in a `struct`, give types short names with `typedef`, reach fields through a pointer with `->`, and lay a struct over a block of device registers the way device drivers do.

## Step 1: `typedef` gives a type a second name

`typedef` makes a new **name** for a type that already exists. Based on Lecture 16 (Nov 3):

```c
typedef uint16_t pixel_t;     // pixel_t now means uint16_t
pixel_t colour = 0xF800;      // exactly the same as: uint16_t colour = 0xF800;
```

The slide writes `typedef unsigned short pixel_t;`. An `unsigned short` is 16 bits on the board, the same type as `uint16_t` ([Types and sizes](#/m6-c-2)); the lab code uses the `uint16_t` spelling. The instructor: "pixel_t is now a type ... an alias for unsigned short." Nothing new is created. The compiler swaps `pixel_t` for `uint16_t` wherever it appears. It is still 2 bytes, and a `uint16_t *` still moves 2 bytes per step ([Pointer arithmetic](#/m6-ptr-4)). Why bother? The name says what the number *means*, and if the board changed to 32-bit pixels, one line would change. The `_t` at the end is only a naming habit for types, the same as in `uint16_t`.

```quiz
After `typedef uint16_t pixel_t;`, which statement is true?

- [ ] `pixel_t` is a new type, so a `pixel_t` can't be added to a `uint16_t`. :: `typedef` only adds a name. The two names mean one type, and they mix freely.
- [ ] `typedef` reserves 2 bytes of memory for one pixel called `pixel_t`. :: No memory is used. `pixel_t` is a type name, not a variable. `pixel_t c;` would make a variable.
- [x] `pixel_t` and `uint16_t` are two names for the same 2-byte type.
- [ ] The `_t` ending is what tells the compiler that `pixel_t` names a type. :: `typedef` is what makes it a type name. `_t` is only a habit; `typedef uint16_t colour;` works too.

> `typedef` is a nickname. The compiler treats `pixel_t` exactly as `uint16_t`: same size, same arithmetic, same pointer steps.
```

```code
title: Fix the pixel type
lang: c
hint: Press Check. `white()` comes back as 255, and the pixel is 1 byte.
hint: A pixel on the board is 16 bits (5 red, 6 green, 5 blue). Only the `typedef` line needs to change.
hint: `typedef uint16_t pixel_t;`
The colour functions below are right, but the `typedef` gives pixels the wrong size, so the top bits are cut off. Fix the one `typedef` line.

~~~starter
typedef uint8_t pixel_t;

pixel_t red(void)   { return 0xF800; }
pixel_t white(void) { return 0xFFFF; }
int pixel_bytes(void) { return (int)sizeof(pixel_t); }
~~~
~~~check
CHECK("red() = 0xF800", 0xF800, red());
CHECK("white() = 0xFFFF", 0xFFFF, white());
CHECK("a pixel_t is 2 bytes", 2, pixel_bytes());
~~~
~~~solution
typedef uint16_t pixel_t;

pixel_t red(void)   { return 0xF800; }
pixel_t white(void) { return 0xFFFF; }
int pixel_bytes(void) { return (int)sizeof(pixel_t); }
~~~
```

## Step 2: A struct groups values

A **struct** is a group of variables (its **fields**) stored side by side under one name. Think of a Java class with only public fields and no methods.

```c
struct point {
  int x;
  int y;
};

struct point p = {3, 4};     // p.x = 3, p.y = 4
p.x = p.x + 1;               // the dot picks a field, as in Java
```

Writing `struct point` every time is long, so code usually names the struct with `typedef`:

```c
typedef struct {
  int x;
  int y;
} point_t;

point_t p = {3, 4};
```

In memory a struct is its fields in order: `p.x` in the first 4 bytes and `p.y` in the next 4.

Here is the big difference from Java. A Java variable holds a *reference*, so `b = a` makes two names for one object. A C struct variable holds the fields themselves. `b = a` copies all the fields into `b`'s own boxes, and passing a struct to a function copies it too, just like an `int` ([Pointers as parameters](#/m6-ptr-3)).

```quiz
What does this print?

~~~c
point_t a = {1, 2};
point_t b = a;
b.x = 9;
printf("%d\n", a.x);
~~~

- [x] 1, because `b = a` copied the fields into `b`'s own boxes.
- [ ] 9, because `b` and `a` now refer to the same point. :: That is Java's rule for objects. A C struct variable holds its own copy of the fields.
- [ ] 2, because `b = a` copies the fields in reverse order. :: Fields are copied in place: `b.x` gets `a.x` and `b.y` gets `a.y`.
- [ ] It does not compile, because one struct can't be assigned to another. :: Structs can be assigned with `=`. (Arrays can't, but structs can.)

> `point_t b = a;` makes a second point with copies of 1 and 2. Changing `b.x` touches only `b`. `a.x` is still 1.
```

```code
title: Add two points
lang: c
hint: Press Check. The starter adds the `x` fields but forgets the `y` fields.
hint: Make a new `point_t`, set both of its fields, and return it.
hint: `r.x = a.x + b.x;` and `r.y = a.y + b.y;`
Write `point_t add_points(point_t a, point_t b)`: a new point whose `x` is the sum of the two `x` fields and whose `y` is the sum of the two `y` fields.

~~~starter
typedef struct {
  int x;
  int y;
} point_t;

point_t add_points(point_t a, point_t b) {
  point_t r = a;
  r.x = a.x + b.x;
  return r;
}
~~~
~~~check
point_t a = {3, 4}, b = {10, -1};
point_t r = add_points(a, b);
CHECK("(3, 4) + (10, -1): x", 13, r.x);
CHECK("(3, 4) + (10, -1): y", 3, r.y);
CHECK("a is unchanged: a.x", 3, a.x);
point_t z = {0, 0};
r = add_points(z, b);
CHECK("(0, 0) + (10, -1): y", -1, r.y);
~~~
~~~solution
typedef struct {
  int x;
  int y;
} point_t;

point_t add_points(point_t a, point_t b) {
  point_t r;
  r.x = a.x + b.x;
  r.y = a.y + b.y;
  return r;
}
~~~
```

## Step 3: Pointers to structs and `->`

To let a function change a caller's struct, pass its address, as with an `int`. Then reach a field through the pointer:

```c
void move_right(point_t *p) {
  (*p).x = (*p).x + 1;     // go to the struct, then pick the field
  p->x = p->x + 1;         // the same thing, the way everyone writes it
}
```

`p->x` means `(*p).x`: follow the pointer to the struct, then take field `x`. The brackets in `(*p).x` are needed, because `.` binds tighter than `*`. That is why C has the `->` shortcut.

```code
title: Move a point in place
lang: c
hint: Press Check. The starter moves a copy of the point, then throws it away.
hint: Change the caller's struct through the pointer, with `->`.
hint: `p->x = p->x + dx;` and `p->y = p->y + dy;`
Write `void move_by(point_t *p, int dx, int dy)`: it adds `dx` to the point's `x` and `dy` to its `y`, changing the caller's point.

~~~starter
typedef struct {
  int x;
  int y;
} point_t;

void move_by(point_t *p, int dx, int dy) {
  point_t q = *p;
  q.x = q.x + dx;
  q.y = q.y + dy;
}
~~~
~~~check
point_t a = {3, 4};
move_by(&a, 2, -1);
CHECK("(3, 4) moved by (2, -1): x", 5, a.x);
CHECK("(3, 4) moved by (2, -1): y", 3, a.y);
move_by(&a, -5, 0);
CHECK("then moved by (-5, 0): x", 0, a.x);
CHECK("then moved by (-5, 0): y", 3, a.y);
~~~
~~~solution
typedef struct {
  int x;
  int y;
} point_t;

void move_by(point_t *p, int dx, int dy) {
  p->x = p->x + dx;
  p->y = p->y + dy;
}
~~~
```

```quiz
`p` is a `point_t *`. A student writes `*p.x = 5;`. What happens?

- [ ] It sets the field `x` of the point, the same as `p->x = 5`. :: That needs brackets: `(*p).x`. Without them the `.` goes first.
- [ ] It sets `x` in a copy of the point, so the caller sees no change. :: No copy is made. The line does not compile at all.
- [ ] It writes 5 to the address held in `p`, overwriting the whole point. :: That would be `*p = ...` with a whole `point_t`. Here the `.x` is applied to `p` first.
- [x] It does not compile: `.` goes first, and a pointer has no fields.

> `.` binds tighter than `*`, so `*p.x` means `*(p.x)`, and `p` is a pointer, not a struct. The compiler reports an error. Write `p->x` (or `(*p).x`).
```

## Step 4: A struct laid over device registers

A device often has several 32-bit registers at neighbouring addresses. A struct has fields at neighbouring addresses too, 4 bytes apart for `uint32_t` fields. So put a struct "over" the device: point a struct pointer at the device's first address, and each field lands on one register. From DDCA Code Example e9.2 (start of the struct, quoted):

```c
typedef struct {
     volatile uint32_t input_val;     // (GPIO offset 0x00) Pin value
     volatile uint32_t input_en;      // (GPIO offset 0x04) Pin input enable*
     volatile uint32_t output_en;     // (GPIO offset 0x08) Pin output enable*
     volatile uint32_t output_val;    // (GPIO offset 0x0C) Output value
     ...
} GPIO;
#define GPIO0_BASE (0x10012000U)
#define GPIO0 ((GPIO*) GPIO0_BASE)
```

Then `GPIO0->output_val` is the register at 0x10012000 + 0x0C. `volatile` tells the compiler that the device can change these values by itself, so every read and write must really happen. Unit 4's [volatile](#/m6-io-2), coming soon, explains why that matters. You can ignore it here: the page's checks use a plain struct variable, which nothing else changes.

The DE10-Lite's pushbutton (KEY) port works the same way. It starts at 0xFF200050 and has four registers in a row: data at offset 0, an unused word at 4, the interrupt mask at 8, and the edge-capture register at 12 (0xFF20005C). The unused word must still be in the struct, or every field after it shifts down by 4 bytes.

```quiz
A `keyport_t` struct is placed at 0xFF200050, with fields `data`, `unused`, `mask`, `edge`, each a `uint32_t`. What is the address of its `edge` field? Type it in hex, with or without `0x`.

= 0xFF20005C
= ff20005c
hint: `edge` is the fourth field. Each field before it is 4 bytes.
hint: 0xFF200050 + 12. 12 in hex is C.

> Three 4-byte fields come before `edge`, so it is 12 bytes in: 0xFF200050 + 0xC = 0xFF20005C, the KEY edge-capture register.
```

```code
title: The KEY port as a struct
lang: c
hint: Press Check. `mask` and `edge` are 4 bytes too early.
hint: The real port has an unused word at offset 4. Put a field there, even though nothing uses it.
hint: Fields in order: `data`, `unused`, `mask`, `edge`. Then `read_edge` returns `kp->edge`.
Finish `keyport_t` so its fields sit at the KEY port's offsets: `data` at 0, `mask` at 8, `edge` at 12, each a `uint32_t`. Then write `uint32_t read_edge(keyport_t *kp)`, which returns the edge-capture register. (The check uses a plain struct variable; on the board the pointer would be `(keyport_t *)0xFF200050`.)

~~~starter
typedef struct {
  uint32_t data;
  uint32_t mask;
  uint32_t edge;
} keyport_t;

uint32_t read_edge(keyport_t *kp) {
  return kp->data;
}
~~~
~~~check
keyport_t k = {0};
CHECK("data is at offset 0", 0, (char *)&k.data - (char *)&k);
CHECK("mask is at offset 8", 8, (char *)&k.mask - (char *)&k);
CHECK("edge is at offset 12 (0xFF20005C - 0xFF200050)", 12, (char *)&k.edge - (char *)&k);
k.data = 0x3; k.edge = 0x2;
CHECK("read_edge gets the edge register (0x2)", 0x2, read_edge(&k));
~~~
~~~solution
typedef struct {
  uint32_t data;      // offset 0
  uint32_t unused;    // offset 4: nothing here, but it takes the space
  uint32_t mask;      // offset 8
  uint32_t edge;      // offset 12
} keyport_t;

uint32_t read_edge(keyport_t *kp) {
  return kp->edge;
}
~~~
```

## Step 5: Put it together

Based on Lab 9 (this is a much smaller piece of one lab requirement, not the lab itself). In Lab 9 you would write a Snake game where the player "controls whether the snake is moving up, down, left, or right by turning its head". Here is only the snake's head as a struct, with turning and one step forward. Directions are numbered so that turning left adds 1: up → left → down → right → up. Screen rows grow downward, so moving up makes `y` smaller.

```code
title: Steer the snake's head
lang: c
hint: Press Check. Turning right from UP gives -1, which is not a direction, and `advance` does nothing yet.
hint: In C, `-1 % 4` is -1, not 3. Turning right is the same as turning left three times: add 3, then take `% 4`.
hint: `s->dir = (s->dir + 3) % 4;`. In `advance`: UP is `s->y--`, DOWN `s->y++`, LEFT `s->x--`, RIGHT `s->x++`.
Write `turn_right` and `advance`. `turn_left` is done. `advance(s)` moves the head one pixel in its direction. (No wrapping or drawing here.)

~~~starter
#define UP    0
#define LEFT  1
#define DOWN  2
#define RIGHT 3

typedef struct {
  int x, y;      // head position
  int dir;       // UP, LEFT, DOWN or RIGHT
  int length;    // body length in pixels
} snake_t;

void turn_left(snake_t *s) {
  s->dir = (s->dir + 1) % 4;
}

void turn_right(snake_t *s) {
  s->dir = (s->dir - 1) % 4;
}

void advance(snake_t *s) {
}
~~~
~~~check
snake_t s = {53, 60, UP, 1};
turn_left(&s);
CHECK("UP, turn left: LEFT (1)", LEFT, s.dir);
turn_right(&s);
CHECK("LEFT, turn right: UP (0)", UP, s.dir);
turn_right(&s);
CHECK("UP, turn right: RIGHT (3)", RIGHT, s.dir);
turn_right(&s);
CHECK("RIGHT, turn right: DOWN (2)", DOWN, s.dir);
snake_t h = {53, 60, UP, 1};
advance(&h);
CHECK("(53, 60) facing UP, advance: y", 59, h.y);
CHECK("(53, 60) facing UP, advance: x", 53, h.x);
h.dir = RIGHT; advance(&h);
CHECK("then facing RIGHT, advance: x", 54, h.x);
h.dir = DOWN; advance(&h); advance(&h);
CHECK("then facing DOWN, advance twice: y", 61, h.y);
h.dir = LEFT; advance(&h);
CHECK("then facing LEFT, advance: x", 53, h.x);
CHECK("length is untouched", 1, h.length);
~~~
~~~solution
#define UP    0
#define LEFT  1
#define DOWN  2
#define RIGHT 3

typedef struct {
  int x, y;      // head position
  int dir;       // UP, LEFT, DOWN or RIGHT
  int length;    // body length in pixels
} snake_t;

void turn_left(snake_t *s) {
  s->dir = (s->dir + 1) % 4;
}

void turn_right(snake_t *s) {
  s->dir = (s->dir + 3) % 4;     // three left turns
}

void advance(snake_t *s) {
  if (s->dir == UP)    { s->y--; }
  if (s->dir == DOWN)  { s->y++; }
  if (s->dir == LEFT)  { s->x--; }
  if (s->dir == RIGHT) { s->x++; }
}
~~~
```

```quiz
Suppose `turn_left` were written as `void turn_left(snake_t s) { s.dir = (s.dir + 1) % 4; }`, taking the struct itself instead of a pointer. The game calls `turn_left(head)`. What happens to `head.dir`?

- [ ] It turns left, since a struct is shared with the function like a Java object. :: That is Java's rule. A C struct argument is a full copy of the fields.
- [x] Nothing: the function turns its own copy, which is then thrown away.
- [ ] It turns left twice, once in the copy and once in the original. :: Only the copy is ever changed. The original is never touched.
- [ ] It does not compile, because a struct can't be passed to a function. :: Structs can be passed. They are copied, field by field.

> Passing a struct copies all its fields, just as passing an `int` copies the number. To change the caller's snake, the function needs its address: `snake_t *s` and `s->dir`.
```

## Recap

- `typedef old new;` adds a name for a type. `pixel_t` is `uint16_t`, nothing more.
- A struct is fields side by side in memory. `.` picks a field. `typedef struct { ... } name_t;` names it.
- Assigning or passing a struct copies every field. Unlike a Java object, there is no sharing.
- Through a pointer, `p->x` means `(*p).x`. Use a pointer to let a function change a caller's struct.
- A struct of `uint32_t` fields matches a block of 32-bit device registers, one field every 4 bytes. Keep unused words as fields so the offsets stay right.
