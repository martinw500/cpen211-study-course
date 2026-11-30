# Smoke test

Temporary lesson that exercises each check language.

## Step 1: One of each

```code
title: AND gate
lang: sv
hint: `assign y = a & b;`
Write a module `and2` whose output `y` is 1 only when both inputs are 1.

~~~starter
module and2(input logic a, b, output logic y);
  assign y = a | b;
endmodule
~~~
~~~check
logic a, b, y;
and2 dut(.a(a), .b(b), .y(y));
initial begin
  a = 0; b = 0; #1 `CHECK("0 AND 0", y, 1'b0)
  a = 0; b = 1; #1 `CHECK("0 AND 1", y, 1'b0)
  a = 1; b = 1; #1 `CHECK("1 AND 1", y, 1'b1)
  $finish;
end
~~~
~~~solution
module and2(input logic a, b, output logic y);
  assign y = a & b;
endmodule
~~~
```

```code
title: Add one
lang: riscv
hint: `addi a0, a0, 1` then `ret`.
Write a function `inc` that returns its argument plus one.

~~~starter
inc:
  ret
~~~
~~~check
case: inc(4)
  li a0, 4
  call inc
expect a0 = 5
case: inc(-1)
  li a0, -1
  call inc
expect a0 = 0
~~~
~~~solution
inc:
  addi a0, a0, 1
  ret
~~~
```

```code
title: Square
lang: c
hint: `return x * x;`
Write `int sq(int x)`.

~~~starter
int sq(int x) { return x; }
~~~
~~~check
CHECK("sq(3)", 9, sq(3));
CHECK("sq(-4)", 16, sq(-4));
~~~
~~~solution
int sq(int x) { return x * x; }
~~~
```

```quiz
What is 1 AND 0?

= 0

> AND is 1 only when both inputs are 1.
```
