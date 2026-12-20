# Practice final, Part B: write the code

Four programs: two in SystemVerilog, one in assembly and one in C. Give yourself **70 minutes**. Write each one fully before pressing Check, because in the exam you may not get a checker. The hints count as help, so leave them until the time is up.

These are practice questions written for this course, not official ones.

## Step 1: A state machine from a description (20 minutes)

A pump fills a water tank. The tank has two sensors, and each gives 1 while the water covers it: `lo` near the bottom and `hi` near the top.

- The pump starts when the water drops below `lo`, and then keeps running until the water reaches `hi`.
- If `hi` is 1 while `lo` is 0, a sensor is broken. From any state, the controller then goes to a fault state with the pump off, and stays there until reset.
- After reset the pump is off.

```code
title: The pump controller
lang: sv
hint: Three states: IDLE (pump off), FILL (pump on) and FAULT. Why can't two states do it? Because with the water between the sensors, the inputs alone don't tell you whether to pump.
hint: Test the broken-sensor case first, in both IDLE and FILL. Then IDLE leaves when `lo` is 0, and FILL leaves when `hi` is 1.
hint: `IDLE: if (hi & ~lo) nextstate = FAULT; else if (~lo) nextstate = FILL; else nextstate = IDLE;` FILL is the same shape. FAULT always stays in FAULT.
Write `pumpctl` as a Moore machine with a synchronous reset. `pump` is 1 only while filling, and `fault` is 1 only in the fault state.

~~~starter
module pumpctl(input  logic clk, reset,
               input  logic lo, hi,
               output logic pump, fault);

endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, lo, hi, pump, fault;
pumpctl dut(.clk(clk), .reset(reset), .lo(lo), .hi(hi), .pump(pump), .fault(fault));
initial begin
  reset = 1; lo = 0; hi = 0;
  @(posedge clk); #1 `CHECK("after reset: {pump, fault}", {pump, fault}, 2'b00)
  reset = 0; lo = 1; hi = 0;
  @(posedge clk); #1 `CHECK("water between the sensors, not filling", {pump, fault}, 2'b00)
  lo = 0; #1 `CHECK("water drops below lo: no change before the edge", {pump, fault}, 2'b00)
  @(posedge clk); #1 `CHECK("the edge after that: pump on", {pump, fault}, 2'b10)
  lo = 1;
  @(posedge clk); #1 `CHECK("water between the sensors, filling: keep going", {pump, fault}, 2'b10)
  @(posedge clk); #1 `CHECK("still filling", {pump, fault}, 2'b10)
  hi = 1; #1 `CHECK("water reaches hi: no change before the edge", {pump, fault}, 2'b10)
  @(posedge clk); #1 `CHECK("the edge after that: pump off", {pump, fault}, 2'b00)
  hi = 0;
  @(posedge clk); #1 `CHECK("water falls below hi: stay off", {pump, fault}, 2'b00)
  lo = 0;
  @(posedge clk); #1 `CHECK("filling again", {pump, fault}, 2'b10)
  hi = 1;
  @(posedge clk); #1 `CHECK("hi without lo while filling: fault", {pump, fault}, 2'b01)
  lo = 1;
  @(posedge clk); #1 `CHECK("sensors look fine again: still in fault", {pump, fault}, 2'b01)
  lo = 0; hi = 0;
  @(posedge clk); #1 `CHECK("tank empty: still in fault", {pump, fault}, 2'b01)
  reset = 1; lo = 1;
  @(posedge clk); #1 `CHECK("reset leaves the fault state", {pump, fault}, 2'b00)
  reset = 0; lo = 0; hi = 1;
  @(posedge clk); #1 `CHECK("hi without lo while idle: fault", {pump, fault}, 2'b01)
  $finish;
end
~~~
~~~solution
module pumpctl(input  logic clk, reset,
               input  logic lo, hi,
               output logic pump, fault);

  typedef enum logic [1:0] {IDLE, FILL, FAULT} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= IDLE;
    else       state <= nextstate;

  always_comb
    case (state)
      IDLE:    if (hi & ~lo) nextstate = FAULT;
               else if (~lo) nextstate = FILL;
               else          nextstate = IDLE;
      FILL:    if (hi & ~lo) nextstate = FAULT;
               else if (hi)  nextstate = IDLE;
               else          nextstate = FILL;
      FAULT:   nextstate = FAULT;
      default: nextstate = IDLE;
    endcase

  assign pump  = (state == FILL);
  assign fault = (state == FAULT);
endmodule
~~~
```

## Step 2: A piece of the processor (10 minutes)

The textbook's single-cycle processor takes a branch when `Branch & Zero`, which is enough for `beq`. Here the ALU also gives you `N`, `C` and `V` after computing rs1 − rs2, so the processor can support more branches:

```text
funct3   branch   taken when
000      beq      rs1 = rs2
001      bne      rs1 ≠ rs2
100      blt      rs1 < rs2, signed
110      bltu     rs1 < rs2, unsigned
```

```code
title: The branch decision
lang: sv
hint: Work out one wire for each condition, then choose with a `case (funct3)`. Jump overrides everything.
hint: After a subtraction: equal means Z. Unsigned less-than means no carry. Signed less-than means the sign of the result is wrong or negative: N XOR V.
hint: `case (funct3) 3'b000: take = Z; 3'b001: take = ~Z; 3'b100: take = N ^ V; 3'b110: take = ~C; default: take = 0; endcase` and `assign PCSrc = Jump | (Branch & take);`
Write `branchunit`, purely combinational. `PCSrc` is 1 for any jump, and for a branch whose condition holds. For any other funct3, the branch is not taken.

~~~starter
module branchunit(input  logic       Branch, Jump,
                  input  logic [2:0] funct3,
                  input  logic       N, Z, C, V,
                  output logic       PCSrc);
  assign PCSrc = Jump | (Branch & Z);
endmodule
~~~
~~~check
logic Branch, Jump, N, Z, C, V, PCSrc;
logic [2:0] funct3;
logic [31:0] a, b, r;
logic want;
int bad = 0;
string first = "";
branchunit dut(.Branch(Branch), .Jump(Jump), .funct3(funct3), .N(N), .Z(Z), .C(C), .V(V), .PCSrc(PCSrc));
task automatic try(input logic [31:0] x, y, input logic [2:0] f, input logic w, input string name);
  a = x; b = y; funct3 = f;
  {C, r} = {1'b0, a} + {1'b0, ~b} + 33'd1;
  N = r[31]; Z = (r == 0); V = (a[31] != b[31]) & (r[31] != a[31]);
  #1 `CHECK(name, PCSrc, w)
endtask
initial begin
  Branch = 1; Jump = 0;
  try(32'd5, 32'd5, 3'b000, 1'b1, "beq 5, 5");
  try(32'd5, 32'd6, 3'b000, 1'b0, "beq 5, 6");
  try(32'd5, 32'd5, 3'b001, 1'b0, "bne 5, 5");
  try(32'd5, 32'd6, 3'b001, 1'b1, "bne 5, 6");
  try(32'd5, 32'd6, 3'b100, 1'b1, "blt 5, 6");
  try(32'd6, 32'd5, 3'b100, 1'b0, "blt 6, 5");
  try(-32'd1, 32'd1, 3'b100, 1'b1, "blt -1, 1");
  try(32'h80000000, 32'd1, 3'b100, 1'b1, "blt -2147483648, 1 (the subtraction overflows)");
  try(32'h7FFFFFFF, -32'd1, 3'b100, 1'b0, "blt 2147483647, -1 (the subtraction overflows)");
  try(-32'd1, 32'd1, 3'b110, 1'b0, "bltu 0xFFFFFFFF, 1");
  try(32'd1, -32'd1, 3'b110, 1'b1, "bltu 1, 0xFFFFFFFF");
  try(32'd7, 32'd7, 3'b110, 1'b0, "bltu 7, 7");
  try(32'd5, 32'd5, 3'b010, 1'b0, "funct3 = 010 isn't a branch: not taken");
  Branch = 0;
  try(32'd5, 32'd5, 3'b000, 1'b0, "not a branch at all, Z = 1");
  Jump = 1;
  try(32'd5, 32'd6, 3'b000, 1'b1, "a jump, whatever the flags say");
  $finish;
end
~~~
~~~solution
module branchunit(input  logic       Branch, Jump,
                  input  logic [2:0] funct3,
                  input  logic       N, Z, C, V,
                  output logic       PCSrc);
  logic take;

  always_comb
    case (funct3)
      3'b000:  take = Z;
      3'b001:  take = ~Z;
      3'b100:  take = N ^ V;
      3'b110:  take = ~C;
      default: take = 1'b0;
    endcase

  assign PCSrc = Jump | (Branch & take);
endmodule
~~~
```

## Step 3: An assembly function that calls another (20 minutes)

```code
title: Sum of clamped values
lang: riscv
hint: `clampsum` makes calls, so three things must survive each call: where you are in the array, how many elements are left, and the sum. And `ra`.
hint: Keep them in `s0`, `s1` and `s2`, and save those and `ra` on the stack at the start: `addi sp, sp, -16` and four `sw`.
hint: Loop: `beq s1, zero, done`, `lw a0, 0(s0)`, `call clamp`, `add s2, s2, a0`, `addi s0, s0, 4`, `addi s1, s1, -1`, `j loop`. At `done`: `mv a0, s2`, restore the four registers, `addi sp, sp, 16`, `ret`.
`clamp(x)` is given. It returns x limited to the range 0 to 100. Write `clampsum(arr, n)`: it calls `clamp` on each of the `n` words of `arr` and returns the sum of the results. `a0` is the address of the array and `a1` is `n`, which may be 0. Follow the calling convention.

For example, {50, 150, −20, 7} gives 50 + 100 + 0 + 7 = 157.

~~~starter
clamp:                  # a0 = a0 limited to 0..100. Given: don't change it.
  li   t0, 100
  bgt  a0, t0, clamphi
  bge  a0, zero, clampok
  li   a0, 0
  j    clampok
clamphi:
  li   a0, 100
clampok:
  li   t0, -1           # clamp is allowed to destroy t registers and a1
  li   t1, -1
  li   t2, -1
  li   a1, -1
  ret

clampsum:
  ret
~~~
~~~check
case: clampsum({50, 150, -20, 7}) = 157
  addi sp, sp, -32
  li t0, 50
  sw t0, 0(sp)
  li t0, 150
  sw t0, 4(sp)
  li t0, -20
  sw t0, 8(sp)
  li t0, 7
  sw t0, 12(sp)
  mv a0, sp
  li a1, 4
  call clampsum
  addi sp, sp, 32
expect a0 = 157
case: clampsum({100}) = 100
  addi sp, sp, -32
  li t0, 100
  sw t0, 0(sp)
  mv a0, sp
  li a1, 1
  call clampsum
  addi sp, sp, 32
expect a0 = 100
case: all negative: 0
  addi sp, sp, -32
  li t0, -1
  sw t0, 0(sp)
  li t0, -2
  sw t0, 4(sp)
  li t0, -3
  sw t0, 8(sp)
  mv a0, sp
  li a1, 3
  call clampsum
  addi sp, sp, 32
expect a0 = 0
case: n = 0: nothing to add
  addi sp, sp, -32
  mv a0, sp
  li a1, 0
  call clampsum
  addi sp, sp, 32
expect a0 = 0
case: s0, s1, s2 and sp are the same afterwards
  addi sp, sp, -32
  li t0, 1
  sw t0, 0(sp)
  li t0, 2
  sw t0, 4(sp)
  li s0, 111
  li s1, 222
  li s2, 333
  mv s11, sp
  mv a0, sp
  li a1, 2
  call clampsum
  sub a1, sp, s11
  addi sp, sp, 32
expect a0 = 3
expect a1 = 0
expect s0 = 111
expect s1 = 222
expect s2 = 333
~~~
~~~solution
clamp:                  # a0 = a0 limited to 0..100. Given: don't change it.
  li   t0, 100
  bgt  a0, t0, clamphi
  bge  a0, zero, clampok
  li   a0, 0
  j    clampok
clamphi:
  li   a0, 100
clampok:
  li   t0, -1           # clamp is allowed to destroy t registers and a1
  li   t1, -1
  li   t2, -1
  li   a1, -1
  ret

clampsum:
  addi sp, sp, -16
  sw   ra, 12(sp)
  sw   s0, 8(sp)
  sw   s1, 4(sp)
  sw   s2, 0(sp)
  mv   s0, a0           # address of the next element
  mv   s1, a1           # elements left
  li   s2, 0            # sum
csloop:
  beq  s1, zero, csdone
  lw   a0, 0(s0)
  call clamp
  add  s2, s2, a0
  addi s0, s0, 4
  addi s1, s1, -1
  j    csloop
csdone:
  mv   a0, s2
  lw   ra, 12(sp)
  lw   s0, 8(sp)
  lw   s1, 4(sp)
  lw   s2, 0(sp)
  addi sp, sp, 16
  ret
~~~
```

The check also looks at `s0`, `s1`, `s2` and `sp` after your function returns. Test 5's marking sheet had a TA ask each student to *show a modification* of their program. Practise that too: change the function so that it also counts how many values had to be clamped and returns that count in `a1`. How would you find out, when `clamp` returns only the limited value?

## Step 4: C with pointers and bits (20 minutes)

```code
title: A register field and an array
lang: c
hint: `set_field`: first clear the old bits with `&= ~mask`, then put the new ones in with `|=`. The mask is `((1u << width) - 1) << lsb`.
hint: `remove_zeros`: use two indexes, one that reads every element and one that says where the next kept element goes.
hint: `*reg = (*reg & ~mask) | ((val << lsb) & mask);` and `int k = 0; for (int i = 0; i < n; i++) { if (a[i] != 0) { a[k] = a[i]; k++; } } return k;`
Write two functions.

1. `set_field(reg, lsb, width, val)` puts the low `width` bits of `val` into the register, starting at bit `lsb`, and leaves every other bit as it was. `width` is between 1 and 31. Extra high bits in `val` must not spill into other fields.
2. `remove_zeros(a, n)` removes the zeros from an array by sliding the other elements down, in the same order. It returns how many are left. What sits after them doesn't matter. Don't use a second array.

~~~starter
void set_field(volatile uint32_t *reg, int lsb, int width, uint32_t val) {
}

int remove_zeros(int *a, int n) {
  return n;
}
~~~
~~~check
uint32_t r = 0xFFFFFFFF;
set_field(&r, 4, 3, 2);
CHECK("bits 6:4 of 0xFFFFFFFF become 010: 0xFFFFFFAF", 0xFFFFFFAF, r);
r = 0;
set_field(&r, 8, 4, 0xA);
CHECK("bits 11:8 of 0 become 1010: 0xA00", 0xA00, r);
set_field(&r, 8, 4, 0x5);
CHECK("the same field again, now 0101: the old bits are gone, 0x500", 0x500, r);
set_field(&r, 0, 2, 0xFF);
CHECK("a value too big for the field doesn't spill: 0x503", 0x503, r);
set_field(&r, 31, 1, 1);
CHECK("the top bit: 0x80000503", 0x80000503, r);
int a[6] = {0, 5, 0, 0, -3, 8};
CHECK("remove_zeros({0, 5, 0, 0, -3, 8})", 3, remove_zeros(a, 6));
CHECK("a[0]", 5, a[0]);
CHECK("a[1]", -3, a[1]);
CHECK("a[2]", 8, a[2]);
int b[3] = {1, 2, 3};
CHECK("nothing to remove", 3, remove_zeros(b, 3));
CHECK("b[2] is still 3", 3, b[2]);
int z[2] = {0, 0};
CHECK("all zeros", 0, remove_zeros(z, 2));
CHECK("n = 0", 0, remove_zeros(z, 0));
~~~
~~~solution
void set_field(volatile uint32_t *reg, int lsb, int width, uint32_t val) {
  uint32_t mask = ((1u << width) - 1) << lsb;
  *reg = (*reg & ~mask) | ((val << lsb) & mask);
}

int remove_zeros(int *a, int n) {
  int k = 0;
  for (int i = 0; i < n; i++) {
    if (a[i] != 0) {
      a[k] = a[i];
      k++;
    }
  }
  return k;
}
~~~
```

## Recap

- Something wrong in Step 1? [Writing FSMs in SystemVerilog](#/m3-hdl-1), then [the 101 detector](#/m10-past-1).
- Step 2: [the flags](#/m4-alu-3) and [single-cycle control](#/m7-ctrl-1).
- Step 3: [functions and the stack](#/m5-fn-3).
- Step 4: [bit operations in C](#/m6-c-3) and [pointers](#/m6-ptr-2).
- Whatever took longest is the thing to redo tomorrow, from an empty editor.
