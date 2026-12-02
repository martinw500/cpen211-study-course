# Bits in device registers: keys and hex displays

```video
a6D6H6SLa_c | Electronic Basics #7: 7 Segment Display · GreatScott! · 7 min
```

By the end of this lesson you can read one pushbutton out of the KEY register, work out which bits light which segments of the HEX displays, build the 32-bit word that shows a number, and change one bit of a register without disturbing the others.

The video drives a single display from a microcontroller's pins. The board does the same with a register, so watch for which pin lights which segment.

## Step 1: Reading a pushbutton

The two pushbuttons KEY1 and KEY0 are read at 0xFF200050. A pushbutton is a switch that joins its pin to ground while you hold it. A resistor pulls the pin up to 1 when it is not held. So on the wire the button is **active-low**: the pin is 0 when pressed and 1 when not pressed.

Software would find that backwards, so the port flips the wires before the CPU sees them. In the register, not pressed is 0 and pressed is 1. Lecture 14 (Oct 27) notes that this is "the opposite of what the hardware does", and that it is "more natural" for software. Bit 0 is KEY0 and bit 1 is KEY1.

```text
KEY1 held, KEY0 up:    pins (KEY1 KEY0) = 0 1     register bits [1:0] = 1 0
```

From there it is the bit test from [Operators, bits and shifts](#/m6-c-3): `(x >> k) & 1u` is bit `k`. As on the last page, a plain array `fake_io` stands in for the registers, and the KEY register is word 0x14 of it (0xFF200050 is 0x50 bytes after the LEDs, and 0x50 / 4 = 0x14).

```quiz
KEY0 is held down. What are the voltage on its pin and the value of bit 0 in the KEY register?

- [ ] Pin at 1, bit 0 reads 0. :: That would be a button that reads 0 when pressed. The pin is pulled down to ground by the press, and the port inverts it.
- [x] Pin at 0, bit 0 reads 1.
- [ ] Pin at 0, bit 0 reads 0. :: The pin is 0, but the port inverts it, so the software bit is 1. Software sees "pressed" as 1.
- [ ] Pin at 1, bit 0 reads 1. :: Pressing connects the pin to ground, so it goes to 0, not 1.

> The wire is active-low (0 when pressed). The port flips it so that programs see pressed = 1, the way you would expect to count. Always check which side of the inversion you are reading.
```

```code
title: Is this key pressed?
lang: c
hint: Press Check. The starter uses `k` itself as the mask, which only works for key 0.
hint: A mask for bit `k` is `1u << k`. Or shift the register right by `k` and keep bit 0.
hint: `return (int)((*KEY >> k) & 1u);`
Write `key_pressed(k)`: 1 if key number `k` (0 or 1) is pressed and 0 if not. The KEY register is read through the volatile pointer `KEY`.

~~~starter
uint32_t fake_io[0x60];                              /* stands in for the device registers */
volatile uint32_t *const KEY = &fake_io[0x14];       /* 0xFF200050 on the board */

int key_pressed(int k) {
  return (int)(*KEY & k);
}
~~~
~~~check
fake_io[0x14] = 0x2;
CHECK("register 0b10: KEY1 pressed", 1, key_pressed(1));
CHECK("register 0b10: KEY0 not pressed", 0, key_pressed(0));
fake_io[0x14] = 0x1;
CHECK("register 0b01: KEY0 pressed", 1, key_pressed(0));
CHECK("register 0b01: KEY1 not pressed", 0, key_pressed(1));
fake_io[0x14] = 0x0;
CHECK("register 0b00: KEY1 not pressed", 0, key_pressed(1));
CHECK("register 0b00: KEY0 not pressed", 0, key_pressed(0));
fake_io[0x14] = 0x3;
CHECK("register 0b11: KEY1 pressed", 1, key_pressed(1));
CHECK("register 0b11: KEY0 pressed", 1, key_pressed(0));
~~~
~~~solution
uint32_t fake_io[0x60];                              /* stands in for the device registers */
volatile uint32_t *const KEY = &fake_io[0x14];       /* 0xFF200050 on the board */

int key_pressed(int k) {
  return (int)((*KEY >> k) & 1u);
}
~~~
```

## Step 2: Which bit lights which segment

A 7-segment display is seven little LEDs shaped like a figure 8. The segments are numbered 0 to 6:

```text
    --0--
   |     |
   5     1
   |     |
    --6--
   |     |
   4     2
   |     |
    --3--
```

Four displays, HEX3 to HEX0, share one 32-bit register at 0xFF200020. Each display gets 7 bits, with a spare bit between them:

```text
bit:   31 30..24   23 22..16   15 14..8    7 6..0
        -  HEX3     -  HEX2     -  HEX1    -  HEX0
```

Within one display's 7 bits, bit `s` is segment `s`. A 1 turns the segment on. (The DE10-Lite's segment LEDs are really active-low, but the port inverts them just like the KEYs. In software it is "1 = LED is on".) So HEX1's segment 3 is bit 8 + 3 of the register.

To make a digit, switch on the right segments. A "1" is segments 1 and 2, the two on the right: bits 1 and 2 are `0b0000110` = 0x06. A "7" adds the top bar, segment 0: 0x07. A "0" is segments 0 to 5, the whole ring without the middle bar: `0b0111111` = 0x3F. The lecture's table runs 0 = 0x3F, 1 = 0x06, 2 = 0x5B and so on.

```quiz
Which bit of the register at 0xFF200020 do you set to turn on segment 3 (the bottom bar) of HEX1? Type the bit number.

= 11
hint: HEX1 uses bits 14 to 8. Which of them is its segment 0?
hint: Bit 8 is HEX1's segment 0, so segment 3 is 3 more.

> HEX1's seven bits start at bit 8, so its segment `s` is bit `8 + s`. Segment 3 is bit 11. For HEX0 it would be bit 3, for HEX2 bit 19.
```

```code
title: Finish the digit table
lang: c
hint: Press Check. The table has 0 to 7 from the lecture, but 8 and 9 are still 0 (all segments off).
hint: An 8 lights all seven segments. The lecture's 9 is segments 0, 1, 2, 5 and 6: the top loop and the right side, with no bottom bar.
hint: 8 is `0b1111111` = 0x7F. 9 is `0b1100111` = 0x67 (0x7F with bits 3 and 4 cleared).
Fill in the entries for 8 and 9 in `digits`. Then `seg(d)` returns the pattern for digit `d`. Use the segment numbers above. Draw the 9 the way the lecture's table does: segments 0, 1, 2, 5 and 6 (no bottom bar).

~~~starter
const uint8_t digits[10] = {
  0x3F, 0x06, 0x5B, 0x4F, 0x66, 0x6D, 0x7D, 0x07,
  0x00, 0x00
};

uint8_t seg(int d) {
  return digits[d];
}
~~~
~~~check
CHECK("seg(0)", 0x3F, seg(0));
CHECK("seg(1)", 0x06, seg(1));
CHECK("seg(2)", 0x5B, seg(2));
CHECK("seg(5)", 0x6D, seg(5));
CHECK("seg(7)", 0x07, seg(7));
CHECK("seg(8): all seven segments", 0x7F, seg(8));
CHECK("seg(9): segments 0, 1, 2, 5, 6", 0x67, seg(9));
~~~
~~~solution
const uint8_t digits[10] = {
  0x3F, 0x06, 0x5B, 0x4F, 0x66, 0x6D, 0x7D, 0x07,
  0x7F, 0x67
};

uint8_t seg(int d) {
  return digits[d];
}
~~~
```

## Step 3: Packing several digits into one word

To show "211" on HEX2 to HEX0, put each digit's pattern in its own byte of the register: HEX0 in bits 7-0, HEX1 in bits 15-8, HEX2 in bits 23-16. A shift by 8 per display and an OR joins them. From Lecture 14 (Oct 27), slide 15, with `DIGIT2` = 0x5B and `DIGIT1` = 0x06, the slide writes `DIGIT2*256*256 + DIGIT1*256 + DIGIT1`. Multiplying by 256 is a shift left by 8, and adding bytes that do not overlap gives the same bits as OR, so in C it is:

```c
(0x5B << 16) | (0x06 << 8) | 0x06      // = 0x5B0606: "2", "1", "1" on HEX2, HEX1, HEX0
```

HEX3's byte is 0, so HEX3 is blank. To get the digits of a number, `n % 10` is the last digit and `n / 10` drops it, the same two operations as writing decimal by hand. Take the last digit, put it in byte 0, divide by 10, take the next one, put it in byte 1, and so on.

```quiz
What 32-bit value does the register at 0xFF200020 hold to show "211" on HEX2 to HEX0 with HEX3 blank? Type it in hex, with or without `0x`.

= 0x5B0606
= 5b0606
hint: HEX2 is bits 23-16 and shows 2, HEX1 is bits 15-8 and shows 1, HEX0 is bits 7-0 and shows 1.
hint: 2 is 0x5B and 1 is 0x06. Put 0x5B in byte 2, and 0x06 in bytes 1 and 0.

> The digit "2" is 0x5B and "1" is 0x06. Writing the bytes from HEX3 down to HEX0 gives 00 5B 06 06, which is 0x5B0606.
```

```code
title: Show a number on four displays
lang: c
hint: Press Check. The starter shows only the last digit, in HEX0.
hint: Loop 4 times: take `n % 10`, look it up, shift it left by `8 * i`, OR it into a word, then do `n = n / 10`.
hint: `word = word | ((uint32_t)digits[n % 10] << (8 * i)); n = n / 10;` and after the loop `*HEX3_HEX0 = word;`
Write `show_number(n)` for 0 to 9999. Write all four digits to the HEX3-HEX0 register, with leading zeros (42 shows as 0042).

~~~starter
uint32_t fake_io[0x60];                                   /* stands in for the device registers */
volatile uint32_t *const HEX3_HEX0 = &fake_io[0x08];      /* 0xFF200020 on the board */
const uint8_t digits[10] = {0x3F, 0x06, 0x5B, 0x4F, 0x66, 0x6D, 0x7D, 0x07, 0x7F, 0x67};

void show_number(int n) {
  *HEX3_HEX0 = digits[n % 10];
}
~~~
~~~check
show_number(211);
CHECK("show_number(211) = 0211 = 0x3F5B0606", 0x3F5B0606, fake_io[0x08]);
show_number(1234);
CHECK("show_number(1234) = 0x065B4F66", 0x065B4F66, fake_io[0x08]);
show_number(0);
CHECK("show_number(0) = 0000 = 0x3F3F3F3F", 0x3F3F3F3F, fake_io[0x08]);
show_number(9999);
CHECK("show_number(9999) = 0x67676767", 0x67676767, fake_io[0x08]);
show_number(42);
CHECK("show_number(42) = 0042 = 0x3F3F665B", 0x3F3F665B, fake_io[0x08]);
~~~
~~~solution
uint32_t fake_io[0x60];                                   /* stands in for the device registers */
volatile uint32_t *const HEX3_HEX0 = &fake_io[0x08];      /* 0xFF200020 on the board */
const uint8_t digits[10] = {0x3F, 0x06, 0x5B, 0x4F, 0x66, 0x6D, 0x7D, 0x07, 0x7F, 0x67};

void show_number(int n) {
  uint32_t word = 0;
  for (int i = 0; i < 4; i++) {
    word = word | ((uint32_t)digits[n % 10] << (8 * i));
    n = n / 10;
  }
  *HEX3_HEX0 = word;
}
~~~
```

## Step 4: One bit at a time: GPIO direction

The board has pins on its edge, the **GPIO** (general purpose I/O) pins, that you can wire to your own circuits. The JP1 header's port is at 0xFF200060, with a data register there and a **direction register** right after it at 0xFF200064. For each pin, one bit in the direction register decides who drives the wire:

```text
direction bit = 1   output: the board drives the pin, and writing the data bit sets its voltage
direction bit = 0   input:  the board lets go of the pin, and reading the data bit shows what is outside
```

Changing one pin must not change the others, so this is the read, change, write-back idea from Step 4 of [Memory-mapped I/O: devices at addresses](#/m6-io-1): read the register, OR in a mask to set a bit or AND with an inverted mask to clear it, and write it back. Why do the pins start as inputs? Because two drivers on one wire fight. If the board drove a pin to 1 while your circuit drove the same wire to 0, current would flow between the two outputs. [Two drivers on one wire](#/m2-gates-3) showed that, and this is the same problem on a header.

```quiz
Pin 5 is wired to a circuit that drives it low. A program sets pin 5's direction bit to 1 and writes a 1 to its data bit. What happens?

- [ ] The pin reads 1, because the board's value wins as the later of the two writes. :: Neither wins on its own. Both sides drive the wire at the same time, and the wire cannot be 0 and 1.
- [ ] Nothing: a pin cannot be driven by the board and by an outside circuit at once. :: It can, and that is the trouble. Nothing in the hardware prevents two outputs from being connected.
- [ ] The direction register refuses the write while another circuit is driving that pin. :: The register is just flip-flops. It cannot sense what is outside.
- [x] Two outputs fight over one wire: contention, a big current and a risk of damage.

> Setting a pin to output hands the wire to the board. If an outside circuit also drives it to the opposite value you get contention, exactly like two tristate buffers enabled together. Leave pins as inputs until you mean to drive them.
```

```code
title: Switch one pin to output, or back to input
lang: c
hint: Press Check. The starter writes only the new bit, so the other pins' directions are lost.
hint: Read the register first. To set bit `pin`, OR with `1u << pin`. To clear it, AND with `~(1u << pin)`.
hint: `*JP1_DIR = *JP1_DIR | (1u << pin);` and `*JP1_DIR = *JP1_DIR & ~(1u << pin);`
Write `make_output(pin)` and `make_input(pin)`. Each changes only that pin's direction bit.

~~~starter
uint32_t fake_io[0x60];                                /* stands in for the device registers */
volatile uint32_t *const JP1_DIR = &fake_io[0x19];     /* 0xFF200064 on the board */

void make_output(int pin) {
  *JP1_DIR = 1u << pin;
}

void make_input(int pin) {
  *JP1_DIR = 0;
}
~~~
~~~check
fake_io[0x19] = 0x5;
make_output(3);
CHECK("pins 0 and 2 are outputs, then make pin 3 output: 0b1101", 0xD, fake_io[0x19]);
make_input(0);
CHECK("then make pin 0 input: 0b1100", 0xC, fake_io[0x19]);
make_input(7);
CHECK("making an input pin an input changes nothing", 0xC, fake_io[0x19]);
make_output(31);
CHECK("pin 31 output", 0x8000000C, fake_io[0x19]);
make_output(2);
CHECK("making an output pin an output changes nothing", 0x8000000C, fake_io[0x19]);
~~~
~~~solution
uint32_t fake_io[0x60];                                /* stands in for the device registers */
volatile uint32_t *const JP1_DIR = &fake_io[0x19];     /* 0xFF200064 on the board */

void make_output(int pin) {
  *JP1_DIR = *JP1_DIR | (1u << pin);
}

void make_input(int pin) {
  *JP1_DIR = *JP1_DIR & ~(1u << pin);
}
~~~
```

## Step 5: Put it together: the score displays

Based on Lab 9. This is a much smaller piece of one lab requirement, not the lab. In Lab 9 you would write a Snake game that "must always display the current score (0-9) using a 7-segment display" and "display the highest score on another 7-segment display". Here is only that display step. The score goes on HEX0 (bits 6-0 of the register at 0xFF200020) and the best score on HEX4 (bits 6-0 of the register at 0xFF200030). The other displays in those registers may be showing something else, so leave their bits alone: clear this display's 7 bits with a mask, then OR in the new digit.

```code
title: Show the score and the best score
lang: c
hint: Press Check. The starter replaces the whole register, so HEX1 to HEX3 and HEX5 get wiped.
hint: Keep the register's other bits: `(*reg & ~0x7Fu) | digits[d]` clears bits 6-0 and puts in the digit.
hint: `*HEX3_HEX0 = (*HEX3_HEX0 & ~0x7Fu) | digits[score];` and the same with `HEX5_HEX4` and `best`.
Write `show_scores(score, best)` for digits 0 to 9: `score` on HEX0 and `best` on HEX4, leaving every other display as it was.

~~~starter
uint32_t fake_io[0x60];                                   /* stands in for the device registers */
volatile uint32_t *const HEX3_HEX0 = &fake_io[0x08];      /* 0xFF200020 on the board */
volatile uint32_t *const HEX5_HEX4 = &fake_io[0x0C];      /* 0xFF200030 on the board */
const uint8_t digits[10] = {0x3F, 0x06, 0x5B, 0x4F, 0x66, 0x6D, 0x7D, 0x07, 0x7F, 0x67};

void show_scores(int score, int best) {
  *HEX3_HEX0 = digits[score];
  *HEX5_HEX4 = digits[best];
}
~~~
~~~check
fake_io[0x08] = 0x3F5B0606;   /* HEX3..HEX1 show 0, 2, 1; HEX0 shows 1 */
fake_io[0x0C] = 0x00000600 | 0x3F;   /* HEX5 shows 1 (bits 14-8); HEX4 shows 0 */
show_scores(3, 7);
CHECK("score 3 on HEX0, the others kept: HEX3-HEX0 = 0x3F5B064F", 0x3F5B064F, fake_io[0x08]);
CHECK("best 7 on HEX4, HEX5 kept: HEX5-HEX4 = 0x00000607", 0x607, fake_io[0x0C]);
show_scores(0, 9);
CHECK("score 0, best 9: HEX3-HEX0 = 0x3F5B063F", 0x3F5B063F, fake_io[0x08]);
CHECK("score 0, best 9: HEX5-HEX4 = 0x00000667", 0x667, fake_io[0x0C]);
~~~
~~~solution
uint32_t fake_io[0x60];                                   /* stands in for the device registers */
volatile uint32_t *const HEX3_HEX0 = &fake_io[0x08];      /* 0xFF200020 on the board */
volatile uint32_t *const HEX5_HEX4 = &fake_io[0x0C];      /* 0xFF200030 on the board */
const uint8_t digits[10] = {0x3F, 0x06, 0x5B, 0x4F, 0x66, 0x6D, 0x7D, 0x07, 0x7F, 0x67};

void show_scores(int score, int best) {
  *HEX3_HEX0 = (*HEX3_HEX0 & ~0x7Fu) | digits[score];
  *HEX5_HEX4 = (*HEX5_HEX4 & ~0x7Fu) | digits[best];
}
~~~
```

```quiz
HEX2 is showing "2" and a program runs `*HEX3_HEX0 = digits[3];` to show a 3 on HEX0. What does HEX2 show afterwards?

- [x] Nothing: its seven bits became 0, and a 0 bit means the segment is off.
- [ ] Still "2", because only HEX0's byte was given a new value in that one store. :: A store loads all 32 bits. The other bytes are replaced too, with the zero bits above the digit.
- [ ] "3", because every display copies the digit that was written most recently. :: Each display has its own 7 bits and shows exactly its own bits. They do not copy each other.
- [ ] A random pattern, because the register was only partly written by the store. :: A store is never partial. All 32 bits take a definite value, here zeros above the digit.

> `digits[3]` is a number below 0x100, so bits 31-8 of the stored word are 0. Those are HEX1 to HEX3's bits, and 0 means "segment off". To change one display and keep the rest, read first, clear that display's bits with a mask, and OR the new digit in.
```

## Recap

- KEY pins are active-low, but the port inverts them: in the register, pressed = 1. Key `k` is `(*KEY >> k) & 1u`.
- On HEX3-HEX0 (0xFF200020), each display has 7 bits: HEX0 in bits 6-0, HEX1 in 14-8, HEX2 in 22-16, HEX3 in 30-24. Bit `s` of a display is segment `s`, and 1 means on.
- A number is shown by shifting each digit's pattern into its own byte and OR-ing: `(0x5B << 16) | (0x06 << 8) | 0x06` shows 211.
- A GPIO direction bit of 1 means output. Two outputs on one wire is contention, so pins start as inputs.
- A store replaces all 32 bits. To change part of a register, read it, mask, OR, and write it back.
