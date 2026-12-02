# Memory-mapped I/O: devices at addresses

```video
bY6NQb10AaI | Memory Mapped IO vs Port Mapped IO (Animation) · BitLemon · 6 min
```

By the end of this lesson you can explain how one `sw` to an address lights LEDs and one `lw` from another address reads switches, and you can do both in RISC-V assembly and in C.

The video also covers *port-mapped* I/O, which uses special instructions. RISC-V does not, so skip that part.

## Step 1: What is on the wires

A CPU has only two ways to talk to the outside: it can put an address on the address wires and *store* data to it, or put an address on the wires and *load* data from it. It has no "LED instruction". So the board's designers made the LEDs answer to an address, like a row of memory.

The trick is the same **address decoder** you built in [Decoders](#/m2-block-3): it looks at the address and raises exactly one output. Here is the hardware for one RAM and one LED port (a simplified version of DDCA Figure e9.1):

```text
                   +-------------+   we_ram  -->  RAM  (writes only if we_ram = 1)
 address ---------->|  address    |
 mem_write -------->|  decoder    |   we_led  -->  LED register (a register with enable)
                   +-------------+                      |
 write_data -------------------------+------------------+--> wires to the LEDs
                                     |
                                     +--> RAM data input (ignored unless we_ram = 1)
```

The write data goes to *both*, but each one only loads it when its own write-enable is high. The LED register is a register with an enable, the one from [Enable and reset](#/m3-reg-3). Its outputs are not read by anything inside the chip. They are wires that go out to the LEDs.

From DDCA Example e9.1: a device sits at 0x20001000, and `sw s0, 0(s1)` writes 7 to it, with `s1 = 0x20001000`. The decoder sees that address with `mem_write = 1` and raises the device's write enable. At the next clock edge the register takes the 7, and its outputs drive the pins. A load works the other way: the decoder steers a **read mux** so the device's output, not RAM's, reaches the CPU. In the textbook's figure there are two devices, so the mux has three inputs:

```text
 RAM data out ------>|00 \
 device 1 out ------>|01  >----- read_data --> CPU (the value lw brings back)
 device 2 out ------>|10 /
                       ^
                       RDsel (set by the decoder from the address)
```

You have seen this once already. In [LOAD, STORE and the output register](#/m5-cpu-3), a STORE whose address had bit 7 set went to the HEX display instead of memory. That was memory-mapped I/O in miniature, and this lesson is the general version.

```quiz
`sw` stores 7 to the LED address 0xFF200000. Both the RAM and the LED register hang on the same write-data wires. What stops the 7 from also being written into RAM?

- [ ] The CPU sends device data on separate wires, and RAM is not connected to those wires. :: There is one write-data bus, and the diagram shows both parts connected to it.
- [ ] RAM notices that 0xFF200000 is far too big an address for it, and refuses the data. :: RAM has no such check. It only does something when its write enable is 1.
- [x] The decoder raises `we_led` and leaves `we_ram` at 0, so RAM loads nothing.
- [ ] Stores to devices use a different instruction, so RAM never sees those stores at all. :: It is the ordinary `sw`. The only difference is the address.

> Every part on the bus sees every address and every piece of data. A part acts only when its own enable is 1, and the decoder makes sure that is true for one part at a time.
```

```quiz
In the read-mux drawing above, `RDsel` picks the source of the data a `lw` brings back: `00` is RAM, `01` is device 1, `10` is device 2. A `lw` reads device 1's address. What does the decoder put on `RDsel`? Type the two bits.

= 01
hint: Which source does the load have to bring back?
hint: Device 1 is the second input of the mux, `01`.

> The mux must pass device 1's register to the CPU, so `RDsel = 01`. With `00` the CPU would read whatever RAM holds at that address, which is nothing useful.
```

```code
title: A two-device address decoder
lang: sv
hint: Press Check. The starter raises both write enables on every store, so a store to RAM would also write the LEDs.
hint: Each enable needs two things: `mem_write` is 1, and the address matches. For the LEDs the address must equal 32'hFF200000.
hint: `assign we_led = mem_write & (addr == 32'hFF200000);` For RAM the top six address bits must be zero: `addr[31:26] == 6'b0`.
Write `addr_decoder`. RAM answers the addresses 0x00000000 to 0x03FFFFFF, the same as the board's SDRAM, which is every address whose top six bits are 0. The LED register answers only at 0xFF200000. Each write enable is 1 only when `mem_write` is 1 and the address belongs to that part.

~~~starter
module addr_decoder(input logic [31:0] addr, input logic mem_write,
                    output logic we_ram, we_led);
  assign we_ram = mem_write;
  assign we_led = mem_write;
endmodule
~~~
~~~check
logic [31:0] addr;
logic mem_write, we_ram, we_led;
addr_decoder dut(.addr(addr), .mem_write(mem_write), .we_ram(we_ram), .we_led(we_led));
initial begin
  addr = 32'h00000100; mem_write = 1; #1 `CHECK("store to RAM 0x100: we_ram", we_ram, 1'b1)
  `CHECK("store to RAM 0x100: we_led", we_led, 1'b0)
  addr = 32'hFF200000; mem_write = 1; #1 `CHECK("store to LEDR: we_led", we_led, 1'b1)
  `CHECK("store to LEDR: we_ram", we_ram, 1'b0)
  mem_write = 0; #1 `CHECK("load from LEDR: we_led", we_led, 1'b0)
  `CHECK("load from LEDR: we_ram", we_ram, 1'b0)
  addr = 32'h00000100; mem_write = 0; #1 `CHECK("load from RAM: we_ram", we_ram, 1'b0)
  addr = 32'hFF200004; mem_write = 1; #1 `CHECK("store to 0xFF200004: we_led", we_led, 1'b0)
  addr = 32'h03FFFFFC; mem_write = 1; #1 `CHECK("store to 0x03FFFFFC (last RAM word): we_ram", we_ram, 1'b1)
  addr = 32'h04000000; mem_write = 1; #1 `CHECK("store to 0x04000000 (past RAM): we_ram", we_ram, 1'b0)
  addr = 32'h0F200000; mem_write = 1; #1 `CHECK("store to 0x0F200000 (not LEDR): we_led", we_led, 1'b0)
  $finish;
end
~~~
~~~solution
module addr_decoder(input logic [31:0] addr, input logic mem_write,
                    output logic we_ram, we_led);
  assign we_ram = mem_write & (addr[31:26] == 6'b0);
  assign we_led = mem_write & (addr == 32'hFF200000);
endmodule
~~~
```

## Step 2: The DE10-Lite's LED and switch ports

On the DE10-Lite board, the ports you need first are at these addresses:

```text
address       what            direction
0xFF200000    LEDR (10 LEDs)  CPU writes it; the LEDs show it
0xFF200040    SW (10 switches) CPU reads it; the switches set it
```

Each answers to a 32-bit `lw` or `sw`, but the LED register has only 10 flip-flops. Bit 0 goes to LEDR0, bit 9 to LEDR9. A store of `0xFFFFFFFF` to the LED address offers 32 bits of data, but only 10 of them have a flip-flop and a wire to an LED. The board's manual says the upper bits "are ignored". The switch register is the mirror image: bits 9 to 0 are the switch wires, and the other bits mean nothing.

In RISC-V, writing an address is just `la` (load address) and `sw`. This loop from Lecture 14 (Oct 27) keeps copying the switches to the LEDs. It uses `.equ` names for the addresses, as in [Anatomy of a program](#/m5-prog-1):

```asm
.equ SW_BASE,   0xFF200040
.equ LEDR_BASE, 0xFF200000

  la  t0, SW_BASE
  la  t2, LEDR_BASE
loop:
  lw  t1, 0(t0)      # read the 10 switch wires, as a number
  sw  t1, 0(t2)      # load that number into the LED register
  j   loop
```

```quiz
A program stores `0xFFFFFFFF` to the LED address. How many LEDs light up? Type a number.

= 10
hint: How many of the register's bits have a wire to an LED?
hint: There are LEDR9 to LEDR0.

> Only bits 9 to 0 have a wire to an LED, so exactly 10 light up. The other 22 bits of the stored value are ignored.
```

Since the upper bits of the switch register mean nothing, a program that wants just the switches should drop them. `andi` with `0x3FF` (ten 1s) keeps bits 9 to 0, the mask idea from [Bits: logic and shift instructions](#/m5-rv-3).

```code
title: Read just the ten switches
lang: riscv
hint: Press Check. The starter returns the whole register, including bits that are not switches.
hint: After the load, AND the value with a mask of ten 1s. In hex that is 0x3FF.
hint: `andi a0, a0, 0x3FF` right after `lw a0, 0(t0)`.
Write `read_switches`: return in `a0` the switch register's bits 9 to 0, and 0 in all the higher bits.

~~~starter
.data
SW_REG: .word 0      # stands in for 0xFF200040

.text
read_switches:
  la t0, SW_REG
  lw a0, 0(t0)
  ret
~~~
~~~check
case: switches 0x2A5
  la t0, SW_REG
  li t1, 0x2A5
  sw t1, 0(t0)
  call read_switches
expect a0 = 0x2A5
case: bits above 9 are dropped (0xFFFFFC15)
  la t0, SW_REG
  li t1, 0xFFFFFC15
  sw t1, 0(t0)
  call read_switches
expect a0 = 0x015
case: bit 10 is not a switch (0x400)
  la t0, SW_REG
  li t1, 0x400
  sw t1, 0(t0)
  call read_switches
expect a0 = 0
case: all ten up
  la t0, SW_REG
  li t1, 0x3FF
  sw t1, 0(t0)
  call read_switches
expect a0 = 0x3FF
~~~
~~~solution
.data
SW_REG: .word 0      # stands in for 0xFF200040

.text
read_switches:
  la t0, SW_REG
  lw a0, 0(t0)
  andi a0, a0, 0x3FF
  ret
~~~
```

## Step 3: Try it on the page (assembly)

A laptop has no LEDs at 0xFF200000. A `sw` to that address would make the simulator stop with "address out of range". So on this page two `.data` words stand in for the registers, and `la` finds them by label. The code you write is the same either way. On the board you would write `la t0, SW_BASE`; here you write `la t0, SW_REG`.

```code
title: Copy the switches to the LEDs
lang: riscv
hint: Press Check. The starter stores the *address* of `SW_REG`, not the number held there.
hint: `la` puts an address in a register. To get the value at that address you still need a load.
hint: `la t0, SW_REG`, then `lw t2, 0(t0)`, then `sw t2, 0(t1)` with t1 holding the address of LEDR_REG.
Write `copy_sw`: read the switch register and store what you read into the LED register. (Only one pass, not a loop.)

~~~starter
.data
LEDR_REG: .word 0      # stands in for 0xFF200000
SW_REG:   .word 0      # stands in for 0xFF200040

.text
copy_sw:
  la t0, SW_REG
  la t1, LEDR_REG
  sw t0, 0(t1)
  ret
~~~
~~~check
case: switches 0x2A5
  la t0, SW_REG
  li t1, 0x2A5
  sw t1, 0(t0)
  call copy_sw
  la t0, LEDR_REG
  lw a0, 0(t0)
expect a0 = 0x2A5
case: switches 0x155
  la t0, SW_REG
  li t1, 0x155
  sw t1, 0(t0)
  call copy_sw
  la t0, LEDR_REG
  lw a0, 0(t0)
expect a0 = 0x155
case: all switches down clears LEDs that were on
  la t0, LEDR_REG
  li t1, 0x3FF
  sw t1, 0(t0)
  call copy_sw
  la t0, LEDR_REG
  lw a0, 0(t0)
expect a0 = 0
case: the switch register is only read, not changed
  la t0, SW_REG
  li t1, 0x0F0
  sw t1, 0(t0)
  call copy_sw
  la t0, SW_REG
  lw a0, 0(t0)
expect a0 = 0x0F0
~~~
~~~solution
.data
LEDR_REG: .word 0      # stands in for 0xFF200000
SW_REG:   .word 0      # stands in for 0xFF200040

.text
copy_sw:
  la t0, SW_REG
  lw t2, 0(t0)
  la t1, LEDR_REG
  sw t2, 0(t1)
  ret
~~~
```

```quiz
On the board you would write `la t0, SW_BASE` with `SW_BASE` = 0xFF200040. Why does the page use `la t0, SW_REG` with a `.data` word instead?

- [ ] The simulator moves the switches to a different address, so the number changes. :: The switches are not in the simulator at all. No address holds them.
- [x] The simulator has memory only where the program put it, so 0xFF200040 would fail.
- [ ] `la` cannot load an address as big as 0xFF200040, so the page avoids it. :: `la` loads any 32-bit address. The problem is what is at the address, not its size.
- [ ] The code on a real board is different, so the page shows another version. :: The instructions are the same. Only the address that `la` loads differs.

> A store to 0xFF200040 on a laptop simulator has nothing to answer it, so it stops with an error. A `.data` word gives the same load and store something to act on.
```

## Step 4: A register that remembers

The LED register is a flip-flop register. It keeps what was last written, and it can be read back with `lw`. The switch register is not like that: it holds nothing. Reading it just looks at the switch wires, so you always get the position right now. From Lecture 14 (Oct 27): "The devices act like an extension of memory." The value written to the LEDs is remembered, and every read of the switches gives the live value.

Remembering is useful. To turn on one LED and leave the others as they were, read the whole register, set one bit, and write it back. This is the OR-with-a-mask idea from [Bits: logic and shift instructions](#/m5-rv-3):

```text
LEDR now      = 0b0000000101   (LEDR2 and LEDR0 on)
turn on LEDR3:  mask = 1 << 3 = 0b0000001000
new value     = LEDR | mask    = 0b0000001101
```

If you skip the read and write only the mask, the other LEDs go dark, because every store replaces the *whole* register.

```quiz
LEDR1 is on and nothing else. A program runs `li t1, 8` then `sw t1, 0(t0)` with `t0` holding the LED address. Which LEDs are on afterwards?

- [x] Only LEDR3: the store replaced the whole register, so LEDR1 went off.
- [ ] LEDR1 and LEDR3: a store to a device adds its bits to what is already there. :: A register loads the new value and forgets the old one. Nothing adds.
- [ ] LEDR1 and LEDR3, because the device ignores the bits that are 0 in a stored value. :: The store writes a 0 to bit 1, and the flip-flop takes it. 0 is a value like any other.
- [ ] None, because writing 8 is outside the ten bits that are connected to LEDs. :: 8 is 0b1000, which is bit 3. That is connected to LEDR3.

> `sw` loads all 32 bits at once. Bit 1 of the new value is 0, so that flip-flop becomes 0 and LEDR1 goes dark. To keep an LED on you must write its 1 again, which is why code reads first and ORs.
```

```code
title: Turn on one LED, keep the others
lang: riscv
hint: Press Check. The starter writes only the mask, so LEDs that were on go off.
hint: Read the LED register first with `lw`. Then OR your mask into it, then store.
hint: `lw t1, 0(t0)`, `li t2, 1`, `sll t2, t2, a0`, `or t1, t1, t2`, `sw t1, 0(t0)`.
Write `led_on`: `a0` is an LED number from 0 to 9. Turn that LED on and leave the other LEDs as they were.

~~~starter
.data
LEDR_REG: .word 0      # stands in for 0xFF200000

.text
led_on:
  la t0, LEDR_REG
  li t2, 1
  sll t2, t2, a0
  sw t2, 0(t0)
  ret
~~~
~~~check
case: LED 3 on, with LEDR0 and LEDR2 already on
  la t0, LEDR_REG
  li t1, 5
  sw t1, 0(t0)
  li a0, 3
  call led_on
  la t0, LEDR_REG
  lw a0, 0(t0)
expect a0 = 13
case: LED 0 on, nothing else on
  li a0, 0
  call led_on
  la t0, LEDR_REG
  lw a0, 0(t0)
expect a0 = 1
case: LED 9 on, with LEDR0 and LEDR1 on
  la t0, LEDR_REG
  li t1, 3
  sw t1, 0(t0)
  li a0, 9
  call led_on
  la t0, LEDR_REG
  lw a0, 0(t0)
expect a0 = 0x203
case: LED 2 is already on, so nothing changes
  la t0, LEDR_REG
  li t1, 4
  sw t1, 0(t0)
  li a0, 2
  call led_on
  la t0, LEDR_REG
  lw a0, 0(t0)
expect a0 = 4
~~~
~~~solution
.data
LEDR_REG: .word 0      # stands in for 0xFF200000

.text
led_on:
  la t0, LEDR_REG
  lw t1, 0(t0)
  li t2, 1
  sll t2, t2, a0
  or t1, t1, t2
  sw t1, 0(t0)
  ret
~~~
```

## Step 5: The same in C

C reaches an address with a pointer ([A number becomes a pointer](#/m6-ptr-4) turned 0xFF200000 into one). Dereferencing it with `*` does the `lw` or `sw`. So the copy loop's body is one line:

```c
volatile uint32_t *const LEDR = (volatile uint32_t *)0xFF200000;
volatile uint32_t *const SW   = (volatile uint32_t *)0xFF200040;

*LEDR = *SW;       // lw from the switches, then sw to the LEDs
```

The word `volatile` is the subject of [volatile](#/m6-io-2). For now, write it exactly as shown. `const` after the `*` means the pointer itself never changes, so `LEDR` always means that address.

The page cannot use 0xFF200000, so here a plain array called `fake_io` stands in for the device registers, and the pointers point into it. Word 0 of the array is the LED register (0xFF200000) and word 0x10 is the switch register, because 0xFF200040 is 0x40 bytes on and a `uint32_t` is 4 bytes ([Pointer arithmetic](#/m6-ptr-4)). The check plays the part of the hardware: it sets the switch word, and reads the LED word afterwards.

```code
title: Copy the switches to the LEDs, in C
lang: c
hint: Press Check. The starter copies in the wrong direction: it overwrites the switches with the LEDs.
hint: The value you read goes on the right of `=`, and the place you write to goes on the left.
hint: `*LEDR = *SW;`
Write `copy_sw`: store what the switch register holds into the LED register.

~~~starter
uint32_t fake_io[0x60];                            /* stands in for the device registers */
volatile uint32_t *const LEDR = &fake_io[0x00];    /* 0xFF200000 on the board */
volatile uint32_t *const SW   = &fake_io[0x10];    /* 0xFF200040 on the board */

void copy_sw(void) {
  *SW = *LEDR;
}
~~~
~~~check
CHECK("SW is 0x40 bytes after LEDR", 0x40, (char *)SW - (char *)LEDR);
fake_io[0x10] = 0x2A5;
copy_sw();
CHECK("switches 0x2A5: LEDR", 0x2A5, fake_io[0x00]);
fake_io[0x10] = 0x0F0;
copy_sw();
CHECK("switches change to 0x0F0 and it follows: LEDR", 0x0F0, fake_io[0x00]);
CHECK("the switch register is not changed", 0x0F0, fake_io[0x10]);
~~~
~~~solution
uint32_t fake_io[0x60];                            /* stands in for the device registers */
volatile uint32_t *const LEDR = &fake_io[0x00];    /* 0xFF200000 on the board */
volatile uint32_t *const SW   = &fake_io[0x10];    /* 0xFF200040 on the board */

void copy_sw(void) {
  *LEDR = *SW;
}
~~~
```

```quiz
In `*LEDR = *SW;`, which device accesses happen, in order?

- [ ] A store to the switch register, then a load from the LED register. :: That is the opposite direction. The right side is read, and the left side is written.
- [ ] Two loads, one for each `*`, since a star always reads. :: A star on the left of `=` is a store, not a read.
- [ ] One store only, because a copy is a single operation in memory. :: There are two devices, so two accesses: one read and one write.
- [x] A load from the switch register, then a store to the LED register.

> The right side `*SW` is read (`lw`), and the value is written to the place on the left, `*LEDR` (`sw`). The same star means read or write depending on which side of `=` it is on.
```

## Step 6: Put it together: count the switches

Write one function that uses both ports: read the switches, count how many are up, and show that count on the LEDs as a binary number. Three switches up gives the number 3, which is `0b11`, so LEDR1 and LEDR0 light. Counting needs a loop over the bits, with the test `(x >> i) & 1u` from [Operators, bits and shifts](#/m6-c-3). Only bits 9 to 0 are switches, so look at exactly ten.

```code
title: Show how many switches are up
lang: c
hint: Press Check. The starter just copies the switch word, so 0x2A5 shows up as 0x2A5 and not as 5.
hint: Read `*SW` once into a variable, then loop `i` from 0 to 9, adding `(sw >> i) & 1u` to a count.
hint: Loop `for (int i = 0; i < 10; i++) { count = count + ((sw >> i) & 1u); }`, then `*LEDR = count;`
Write `show_switch_count`: count the switches that are up (bits 9 to 0 of the switch register) and write that count to the LED register. Bits above 9 are not switches, so ignore them.

~~~starter
uint32_t fake_io[0x60];                            /* stands in for the device registers */
volatile uint32_t *const LEDR = &fake_io[0x00];    /* 0xFF200000 on the board */
volatile uint32_t *const SW   = &fake_io[0x10];    /* 0xFF200040 on the board */

void show_switch_count(void) {
  *LEDR = *SW;
}
~~~
~~~check
fake_io[0x10] = 0x2A5;
show_switch_count();
CHECK("switches 0x2A5 (5 up): LEDR", 5, fake_io[0x00]);
fake_io[0x10] = 0x000;
show_switch_count();
CHECK("no switches up: LEDR", 0, fake_io[0x00]);
fake_io[0x10] = 0x3FF;
show_switch_count();
CHECK("all ten up: LEDR", 10, fake_io[0x00]);
fake_io[0x10] = 0x001;
show_switch_count();
CHECK("only SW0 up: LEDR", 1, fake_io[0x00]);
fake_io[0x10] = 0xFFFFFC03;
show_switch_count();
CHECK("bits above 9 are not switches (0xFFFFFC03): LEDR", 2, fake_io[0x00]);
~~~
~~~solution
uint32_t fake_io[0x60];                            /* stands in for the device registers */
volatile uint32_t *const LEDR = &fake_io[0x00];    /* 0xFF200000 on the board */
volatile uint32_t *const SW   = &fake_io[0x10];    /* 0xFF200040 on the board */

void show_switch_count(void) {
  uint32_t sw = *SW;
  uint32_t count = 0;
  for (int i = 0; i < 10; i++) {
    count = count + ((sw >> i) & 1u);
  }
  *LEDR = count;
}
~~~
```

## Recap

- A device is a register (or a set of wires) on the bus. An address decoder raises its write enable when a store hits its address, and steers the read mux to it on a load.
- A store to the LED address loads the LED register, and its outputs are wires to the LEDs. Only bits 9 to 0 are connected.
- The LED register remembers and can be read back. The switch register holds nothing: a read looks at the live wires.
- In assembly, `la` + `lw`/`sw` reads and writes a device. In C, `*LEDR = *SW;` does the same through pointers.
- This page stands in for the devices with `.data` words or a plain array, because a laptop has nothing at 0xFF200000.
