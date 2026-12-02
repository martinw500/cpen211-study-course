# Polling: waiting for a slow device

```video
sTHckUyxwp8 | Understanding UART · Rohde & Schwarz · 6 min
```

By the end of this lesson you can explain why a program must ask a slow device "are you ready?" before each transfer, read the status fields of the JTAG UART, and write polling loops for it in C and in assembly.

The video shows the wire protocol that a UART uses to send one character as a train of bits. That is why it is slow. The lesson is about what the CPU has to do about it.

## Step 1: The CPU is too fast

The **JTAG UART** is the board's way to print text on your computer: a character stored to its data register travels to the computer over the USB cable, one bit after another. That is slow. The CPU can run about 100 million instructions a second (Lecture 14), so it can store a new character every few tens of nanoseconds, and the UART cannot send them that fast.

So the UART has a small waiting line in front of it, a **FIFO** ("first in, first out": characters leave in the order they arrived). Each store adds a character at the back. The wire takes them off the front, slowly. The transmit FIFO holds 64 characters. If it is full when you store another one, that character is simply lost.

From Lecture 14 (Oct 27): printing "CPEN" with four stores in a row works, because four characters fit. Put the same four stores in a loop that repeats forever and the output has characters missing. The program has to do flow control, asking the device "are you ready to take one more?" before each character. Asking over and over until the answer is yes is called **polling**.

You met something like this on cpen211-ssh. In [Printing with the write system call](#/m5-prog-2), Linux did the waiting inside the `write` call. On the board there is no operating system, so your program must do it.

```quiz
A program stores 'C', 'P', 'E', 'N' one after another and then stops. Another program stores the same four characters in an endless loop. The first prints "CPEN" correctly and the second loses characters. Why?

- [x] Four characters fit in the FIFO, but a loop fills it, so the extras are lost.
- [ ] The endless loop makes the CPU run more slowly, so the UART gets confused by it. :: The loop does not slow anything down. If anything it is the opposite: it keeps the FIFO full.
- [ ] A store to the data register can only be done once in every program that is run. :: Any number of stores is allowed. The limit is how many the FIFO can hold at once.
- [ ] The UART forgets any character that is the same as the one that came before it. :: The UART never looks at the characters. It sends whatever is stored, in order.

> The FIFO absorbs a short burst. A long stream arrives faster than the wire can carry it, so the queue fills and further stores are dropped. Polling for space is how the program slows itself to the device's speed.
```

```quiz
The transmit FIFO is empty and holds 64 characters. The CPU stores 100 characters in a row, so fast that the UART sends none of them in that time. How many characters are lost? Type a number.

= 36
hint: How many of the 100 fit?
hint: 64 fit and the rest are dropped: 100 - 64.

> The first 64 fill the queue. Each of the other 36 finds it full, so it is lost.
```

## Step 2: The status fields

The UART has two 32-bit registers on the DE10-Lite. A register holds several fields, and you pick one out with a shift and a mask, as in [Bits in device registers](#/m6-io-3):

```text
data    0xFF201000   31 .. 16   15      14 .. 8   7 .. 0
                     RAVAIL     RVALID  (unused)  DATA

control 0xFF201004   31 .. 16   (other bits: AC, WI, RI, WE, RE)
                     WSPACE
```

- **WSPACE** (control register, bits 31-16): how many more characters the transmit FIFO has room for. 0 means full.
- **RVALID** (data register, bit 15): 1 when a received character is waiting in DATA.
- **RAVAIL** (data register, bits 31-16): how many received characters are waiting.
- **DATA** (data register, bits 7-0): the received character. A store to bits 7-0 sends a character.

So WSPACE is `control >> 16`, and RVALID is `(data >> 15) & 1u`. For a 16-bit field in the top half, `>> 16` already clears everything above it, since the register is unsigned.

```quiz
The control register reads 0x003F0000. How many more characters can the program store right now? Type a number.

= 63
hint: WSPACE is bits 31-16, so shift the register right by 16.
hint: 0x003F is 3 × 16 + 15.

> `0x003F0000 >> 16` = 0x003F = 63. The FIFO has 63 free slots, so one character is already waiting in it.
```

```code
title: Pull out the UART fields
lang: c
hint: Press Check. The starter reads the low half of the control register and the wrong bit of the data register.
hint: WSPACE and RAVAIL are the top 16 bits, so shift right by 16. RVALID is bit 15, alone.
hint: `return (int)((control >> 16) & 0xFFFF);`, `return (int)((data >> 15) & 1u);`, `return (int)((data >> 16) & 0xFFFF);`
Write `wspace(control)`, `rvalid(data)` and `ravail(data)`. Each takes the whole 32-bit register value and returns that field as a number.

~~~starter
int wspace(uint32_t control) {
  return (int)(control & 0xFFFF);
}

int rvalid(uint32_t data) {
  return (int)((data >> 16) & 1u);
}

int ravail(uint32_t data) {
  return (int)(data & 0xFFFF);
}
~~~
~~~check
CHECK("wspace(0x003F0000) = 63", 63, wspace(0x003F0000));
CHECK("wspace(0x00000000) = 0 (full)", 0, wspace(0x00000000));
CHECK("wspace(0x0000FFFF) = 0: the low bits are other fields", 0, wspace(0x0000FFFF));
CHECK("wspace(0xFFFF0000) = 65535: all 16 bits", 65535, wspace(0xFFFF0000));
CHECK("rvalid(0x00038041) = 1", 1, rvalid(0x00038041));
CHECK("rvalid(0x00007F41) = 0: bits 14-8 are not RVALID", 0, rvalid(0x00007F41));
CHECK("rvalid(0x00010000) = 0: bit 16 is not RVALID", 0, rvalid(0x00010000));
CHECK("ravail(0x00038041) = 3", 3, ravail(0x00038041));
CHECK("ravail(0x00008041) = 0", 0, ravail(0x00008041));
~~~
~~~solution
int wspace(uint32_t control) {
  return (int)((control >> 16) & 0xFFFF);
}

int rvalid(uint32_t data) {
  return (int)((data >> 15) & 1u);
}

int ravail(uint32_t data) {
  return (int)((data >> 16) & 0xFFFF);
}
~~~
```

## Step 3: Polling to send

To send one character safely: read the control register, look at WSPACE, and loop while it is 0. When it is not 0, store the character. In C:

```c
while (((JTAG_UART[1] >> 16) & 0xFFFF) == 0) {
  // full: ask again
}
JTAG_UART[0] = c;
```

`JTAG_UART` is a `volatile uint32_t *`, pointing at the data register (0xFF201000), so `JTAG_UART[1]` is the control register at 0xFF201004. It must be volatile, or the loop could read the control register once and spin forever, as in [volatile](#/m6-io-2).

The page cannot run a UART, so the starter models one. `uart_store(c)` stands in for the line `JTAG_UART[0] = c;`: it adds the character to a pretend FIFO if there is room, and counts it as **dropped** if there is not. `uart_tick()` stands in for time passing: every few calls the pretend UART sends a character and frees a slot. The board needs neither. Your loop calls `uart_tick()` once each time it finds no space. (This is the page's rule from here on: when touching a register makes the device *do* something, like taking a character, a small function stands in for that one pointer access. The timer lessons use the same trick.)

```code
title: Send one character when there is space
lang: c
hint: Press Check. The starter stores the character straight away, without looking at WSPACE.
hint: Loop while WSPACE is 0. Inside the loop, count a poll and call `uart_tick()`. After the loop, call `uart_store(c)`.
hint: `while (((JTAG_UART[1] >> 16) & 0xFFFF) == 0) { polls++; uart_tick(); }` then `uart_store(c);` and `return polls;`
Write `put_char(c)`. It waits until the transmit FIFO has room, stores the character, and returns how many polls found it full.

~~~starter
uint32_t fake_uart[2];                              /* [0] data 0xFF201000, [1] control 0xFF201004 */
volatile uint32_t *const JTAG_UART = fake_uart;
char sent[100]; int nsent, dropped;
int ticks_per_slot = 1, sim_clock;
void uart_store(char c) {          /* stands in for  JTAG_UART[0] = c;  on the board */
  if ((fake_uart[1] >> 16) == 0) { dropped++; return; }   /* FIFO full: the character is lost */
  fake_uart[1] -= 1u << 16;
  sent[nsent++] = c;
}
void uart_tick(void) {             /* stands in for time passing: now and then a slot frees up */
  if (++sim_clock % ticks_per_slot == 0) fake_uart[1] += 1u << 16;
}

int put_char(char c) {
  uart_store(c);
  return 0;
}
~~~
~~~check
fake_uart[1] = 5u << 16;
CHECK("space for 5: polls", 0, put_char('C'));
CHECK("'C' was sent", 'C', sent[0]);
CHECK("and not dropped", 0, dropped);
fake_uart[1] = 0; ticks_per_slot = 3; sim_clock = 0;
CHECK("FIFO full, a slot frees after 3 ticks: polls", 3, put_char('P'));
CHECK("'P' was sent after waiting", 'P', sent[1]);
CHECK("two characters in the pretend FIFO's log", 2, nsent);
CHECK("nothing was dropped (it did not store while full)", 0, dropped);
~~~
~~~solution
uint32_t fake_uart[2];                              /* [0] data 0xFF201000, [1] control 0xFF201004 */
volatile uint32_t *const JTAG_UART = fake_uart;
char sent[100]; int nsent, dropped;
int ticks_per_slot = 1, sim_clock;
void uart_store(char c) {          /* stands in for  JTAG_UART[0] = c;  on the board */
  if ((fake_uart[1] >> 16) == 0) { dropped++; return; }   /* FIFO full: the character is lost */
  fake_uart[1] -= 1u << 16;
  sent[nsent++] = c;
}
void uart_tick(void) {             /* stands in for time passing: now and then a slot frees up */
  if (++sim_clock % ticks_per_slot == 0) fake_uart[1] += 1u << 16;
}

int put_char(char c) {
  int polls = 0;
  while (((JTAG_UART[1] >> 16) & 0xFFFF) == 0) {
    polls++;
    uart_tick();
  }
  uart_store(c);
  return polls;
}
~~~
```

A whole string is the same loop over its characters. The rule from the lecture: "each character must check if there's space". Checking once at the start of the string is not enough, because the FIFO fills as you go.

```code
title: Send a whole string
lang: c
hint: Press Check. The starter stores every character without checking for space, so the pretend FIFO drops some.
hint: Walk along the string until the 0, and send each character with `put_char`, adding up the polls.
hint: `while (*s != '\0') { polls = polls + put_char(*s); s++; }` then `return polls;`
`put_char` is written for you (it is your solution from the last block). Write `put_string(s)`: send every character of the string, and return the total number of polls.

~~~starter
uint32_t fake_uart[2];                              /* [0] data 0xFF201000, [1] control 0xFF201004 */
volatile uint32_t *const JTAG_UART = fake_uart;
char sent[100]; int nsent, dropped;
int ticks_per_slot = 1, sim_clock;
void uart_store(char c) {          /* stands in for  JTAG_UART[0] = c;  on the board */
  if ((fake_uart[1] >> 16) == 0) { dropped++; return; }   /* FIFO full: the character is lost */
  fake_uart[1] -= 1u << 16;
  sent[nsent++] = c;
}
void uart_tick(void) {             /* stands in for time passing: now and then a slot frees up */
  if (++sim_clock % ticks_per_slot == 0) fake_uart[1] += 1u << 16;
}

int put_char(char c) {
  int polls = 0;
  while (((JTAG_UART[1] >> 16) & 0xFFFF) == 0) {
    polls++;
    uart_tick();
  }
  uart_store(c);
  return polls;
}

int put_string(const char *s) {
  while (*s != '\0') {
    uart_store(*s);
    s++;
  }
  return 0;
}
~~~
~~~check
fake_uart[1] = 1u << 16; ticks_per_slot = 2; sim_clock = 0;
CHECK("HELLO with room for 1 and a slot every 2 ticks: total polls", 8, put_string("HELLO"));
CHECK_STR("all five characters arrived, in order", "HELLO", sent);
CHECK("none dropped", 0, dropped);
nsent = 0; dropped = 0; memset(sent, 0, sizeof sent);
fake_uart[1] = 10u << 16;
CHECK("room for 10, a 3-character string: polls", 0, put_string("abc"));
CHECK_STR("abc arrived", "abc", sent);
CHECK("the terminator was not sent: 3 characters", 3, nsent);
nsent = 0; memset(sent, 0, sizeof sent);
CHECK("empty string: polls", 0, put_string(""));
CHECK("empty string sends nothing", 0, nsent);
~~~
~~~solution
uint32_t fake_uart[2];                              /* [0] data 0xFF201000, [1] control 0xFF201004 */
volatile uint32_t *const JTAG_UART = fake_uart;
char sent[100]; int nsent, dropped;
int ticks_per_slot = 1, sim_clock;
void uart_store(char c) {          /* stands in for  JTAG_UART[0] = c;  on the board */
  if ((fake_uart[1] >> 16) == 0) { dropped++; return; }   /* FIFO full: the character is lost */
  fake_uart[1] -= 1u << 16;
  sent[nsent++] = c;
}
void uart_tick(void) {             /* stands in for time passing: now and then a slot frees up */
  if (++sim_clock % ticks_per_slot == 0) fake_uart[1] += 1u << 16;
}

int put_char(char c) {
  int polls = 0;
  while (((JTAG_UART[1] >> 16) & 0xFFFF) == 0) {
    polls++;
    uart_tick();
  }
  uart_store(c);
  return polls;
}

int put_string(const char *s) {
  int polls = 0;
  while (*s != '\0') {
    polls = polls + put_char(*s);
    s++;
  }
  return polls;
}
~~~
```

## Step 4: Polling to receive

Receiving is polling the other way round. Characters typed on the host arrive in a receive FIFO. To get one, read the data register and look at RVALID (bit 15). If it is 1, bits 7-0 are the character. If it is 0, nothing has arrived, and the low byte is meaningless. On the real device, a read that finds RVALID = 1 also takes that character out of the FIFO. So read the register **once** into a variable, then test and use that copy. A second read would take the next character, or find nothing.

There are two ways to use that. A **blocking** read loops until RVALID is 1, which is fine for a program that has nothing else to do. A **non-blocking** read checks once and returns right away with "nothing" if RVALID is 0. A game that must keep the snake moving whether or not a key was pressed needs the second kind. A common way to say "nothing" is to return -1, because no character has that value.

```code
title: Read a character without waiting
lang: c
hint: Press Check. The starter ignores RVALID and returns the whole register.
hint: Read the register once into a variable, `uint32_t d = read_data();`. Test bit 15 of `d`: if it is 0, return -1. Otherwise return the low 8 bits of `d`.
hint: `uint32_t d = read_data(); if (((d >> 15) & 1u) == 0) { return -1; }` then `return (int)(d & 0xFF);`
Write `get_char_nb()`: read the data register once. Return -1 if no character is waiting (RVALID = 0), or the character (bits 7-0) if there is one. `read_data()` is the page's stand-in for one read of `*DATA` (0xFF201000): each call gives what the register shows at that moment, and a read that finds a character takes it out of the FIFO, so the next read shows the next one.

~~~starter
uint32_t shows[4]; int n_shows, next_read;     /* the check fills this: the register's value at each read */
uint32_t read_data(void) {                     /* stands in for one read of  *DATA  on the board */
  return next_read < n_shows ? shows[next_read++] : 0;
}

int get_char_nb(void) {
  return (int)read_data();
}
~~~
~~~check
shows[0] = (1u << 15) | (2u << 16) | 'k'; shows[1] = (1u << 15) | (1u << 16) | 'x';
n_shows = 2; next_read = 0;
CHECK("'k' and 'x' waiting: the first call gets 'k'", 'k', get_char_nb());
CHECK("the second call gets 'x' (each call reads the register once)", 'x', get_char_nb());
CHECK("then nothing is waiting: -1", -1, get_char_nb());
shows[0] = 0x00007F41; n_shows = 1; next_read = 0;
CHECK("RVALID = 0 (junk in the low byte): -1", -1, get_char_nb());
shows[0] = 0x00008000; n_shows = 1; next_read = 0;
CHECK("RVALID = 1 with the character 0: 0, not -1", 0, get_char_nb());
shows[0] = 0x000180FF; n_shows = 1; next_read = 0;
CHECK("RVALID = 1, low byte 0xFF: 255", 255, get_char_nb());
~~~
~~~solution
uint32_t shows[4]; int n_shows, next_read;     /* the check fills this: the register's value at each read */
uint32_t read_data(void) {                     /* stands in for one read of  *DATA  on the board */
  return next_read < n_shows ? shows[next_read++] : 0;
}

int get_char_nb(void) {
  uint32_t d = read_data();
  if (((d >> 15) & 1u) == 0) {
    return -1;
  }
  return (int)(d & 0xFF);
}
~~~
```

```quiz
A game moves the snake one pixel every few milliseconds and turns it when a key arrives. Which read suits the main loop?

- [ ] A blocking read, so that the loop never works with a character that is stale. :: A blocking read stops the whole game, including the snake, until a key is pressed.
- [x] A non-blocking read: check once per step, and move on either way.
- [ ] A blocking read, because polling with a non-blocking read wastes the UART's time. :: Reading the data register costs the UART nothing. The CPU is the one with time to spare.
- [ ] Neither: the UART tells the CPU that a key arrived without any check at all. :: That is an interrupt, which comes later in the course. Polling means the program asks.

> If the program must keep doing other work, it can only look once and carry on. A blocking read is right when the program has nothing else to do until the key arrives.
```

## Step 5: Put it together: polling in assembly

Lecture 14's send loop in assembly does the same thing with `lw`, `srli` and a branch. The page's registers are `.data` words, as in [Memory-mapped I/O](#/m6-io-1). A `.data` word never changes by itself, so in the second block the given `try_send` also plays the hardware, as `uart_tick` did in C.

First a non-blocking `try_send`: if WSPACE is 0 it returns `a1 = 0` and sends nothing. Otherwise it stores `a0` to the data register and returns `a1 = 1`.

```code
title: Try to send, without waiting
lang: riscv
hint: Press Check. The starter looks at the data word instead of the control word, so it never sees any space.
hint: WSPACE is the top half of the control word at `UART_CTRL`. Load it, then `srli` by 16. Branch away if it is 0.
hint: `la t0, UART_CTRL`, `lw t1, 0(t0)`, `srli t1, t1, 16`, `beq t1, zero, no_space`, then `la t0, UART_DATA`, `sw a0, 0(t0)`, `li a1, 1`, `ret`.
Write `try_send`. `a0` holds the character. Return `a1 = 1` if it was stored, `a1 = 0` if the FIFO was full (and then store nothing).

~~~starter
.data
UART_DATA: .word 0     # stands in for 0xFF201000
UART_CTRL: .word 0     # stands in for 0xFF201004

.text
try_send:
  la   t0, UART_DATA
  lw   t1, 0(t0)
  srli t1, t1, 16
  beq  t1, zero, no_space
  sw   a0, 0(t0)
  li   a1, 1
  ret
no_space:
  li   a1, 0
  ret
~~~
~~~check
case: space for 5, send 'C' (67)
  la t0, UART_CTRL
  li t1, 0x00050000
  sw t1, 0(t0)
  li a0, 67
  call try_send
  la t0, UART_DATA
  lw a2, 0(t0)
expect a1 = 1
expect a2 = 67
case: FIFO full (WSPACE 0): nothing is sent, data keeps 0x55
  la t0, UART_DATA
  li t1, 0x55
  sw t1, 0(t0)
  la t0, UART_CTRL
  li t1, 0
  sw t1, 0(t0)
  li a0, 67
  call try_send
  la t0, UART_DATA
  lw a2, 0(t0)
expect a1 = 0
expect a2 = 0x55
case: bit 15 set but WSPACE is 0: still full
  la t0, UART_DATA
  li t1, 0x55
  sw t1, 0(t0)
  la t0, UART_CTRL
  li t1, 0x00008000
  sw t1, 0(t0)
  li a0, 67
  call try_send
  la t0, UART_DATA
  lw a2, 0(t0)
expect a1 = 0
expect a2 = 0x55
case: WSPACE 1 with other control bits set (0x00010401): space
  la t0, UART_CTRL
  li t1, 0x00010401
  sw t1, 0(t0)
  li a0, 90
  call try_send
  la t0, UART_DATA
  lw a2, 0(t0)
expect a1 = 1
expect a2 = 90
~~~
~~~solution
.data
UART_DATA: .word 0     # stands in for 0xFF201000
UART_CTRL: .word 0     # stands in for 0xFF201004

.text
try_send:
  la   t0, UART_CTRL
  lw   t1, 0(t0)
  srli t1, t1, 16
  beq  t1, zero, no_space
  la   t0, UART_DATA
  sw   a0, 0(t0)
  li   a1, 1
  ret
no_space:
  li   a1, 0
  ret
~~~
```

Now the blocking `send` from the lecture slide: keep trying until it works. `send` calls `try_send`, so it must save `ra` on the stack first and restore it before returning, as in [Functions that call functions](#/m5-fn-4). It must not change `a0`, because `try_send` needs the same character each time. On this page, each time `try_send` finds the FIFO full it frees one slot (as if the UART sent a character while you waited) and adds 1 to the word `WAITS`, so the check can start with the FIFO full and see that `send` kept trying. (The slide's loop also has a bug: its `bne` jumps to a label `wait_for_outp` that does not exist, because the loop's label is `wait_space`. A branch to a missing label will not assemble.)

```code
title: Send, waiting until there is space
lang: riscv
hint: Press Check. The starter just returns, so nothing is sent.
hint: Save `ra`, then `call try_send` in a loop until `a1` is not 0. Restore `ra` and return.
hint: `addi sp, sp, -4`, `sw ra, 0(sp)`, then `retry: call try_send` and `beq a1, zero, retry`, then `lw ra, 0(sp)`, `addi sp, sp, 4`, `ret`.
Write `send`: `a0` holds a character. Return only after it has been stored. (`try_send` is written for you.)

~~~starter
.data
UART_DATA: .word 0     # stands in for 0xFF201000
UART_CTRL: .word 0     # stands in for 0xFF201004
WAITS:     .word 0     # page only: how many times try_send found the FIFO full

.text
try_send:
  la   t0, UART_CTRL
  lw   t1, 0(t0)
  srli t1, t1, 16
  beq  t1, zero, no_space
  la   t0, UART_DATA
  sw   a0, 0(t0)
  li   a1, 1
  ret
no_space:              # page only: while you wait, one slot frees up
  lw   t1, 0(t0)
  lui  t2, 0x10        # 0x10000 = 1 in the WSPACE field
  add  t1, t1, t2
  sw   t1, 0(t0)
  la   t0, WAITS       # and the wait is counted
  lw   t1, 0(t0)
  addi t1, t1, 1
  sw   t1, 0(t0)
  li   a1, 0
  ret

send:
  ret
~~~
~~~check
case: space for 4, send 'P' (80)
  la t0, UART_CTRL
  li t1, 0x00040000
  sw t1, 0(t0)
  li a0, 80
  call send
  la t0, UART_DATA
  lw a2, 0(t0)
expect a2 = 80
case: send 'E' (69) with one slot
  la t0, UART_CTRL
  li t1, 0x00010000
  sw t1, 0(t0)
  li a0, 69
  call send
  la t0, UART_DATA
  lw a2, 0(t0)
expect a2 = 69
case: FIFO full at first: send must try again (WAITS = 1), then 'N' (78) is stored
  la t0, UART_CTRL
  sw zero, 0(t0)
  li a0, 78
  call send
  la t0, UART_DATA
  lw a2, 0(t0)
  la t0, WAITS
  lw a3, 0(t0)
expect a2 = 78
expect a3 = 1
case: the character is still in a0 when send returns
  la t0, UART_CTRL
  li t1, 0x00040000
  sw t1, 0(t0)
  li a0, 78
  call send
expect a0 = 78
~~~
~~~solution
.data
UART_DATA: .word 0     # stands in for 0xFF201000
UART_CTRL: .word 0     # stands in for 0xFF201004
WAITS:     .word 0     # page only: how many times try_send found the FIFO full

.text
try_send:
  la   t0, UART_CTRL
  lw   t1, 0(t0)
  srli t1, t1, 16
  beq  t1, zero, no_space
  la   t0, UART_DATA
  sw   a0, 0(t0)
  li   a1, 1
  ret
no_space:              # page only: while you wait, one slot frees up
  lw   t1, 0(t0)
  lui  t2, 0x10        # 0x10000 = 1 in the WSPACE field
  add  t1, t1, t2
  sw   t1, 0(t0)
  la   t0, WAITS       # and the wait is counted
  lw   t1, 0(t0)
  addi t1, t1, 1
  sw   t1, 0(t0)
  li   a1, 0
  ret

send:
  addi sp, sp, -4
  sw   ra, 0(sp)
retry:
  call try_send
  beq  a1, zero, retry
  lw   ra, 0(sp)
  addi sp, sp, 4
  ret
~~~
```

```quiz
In `send`, a student forgets to save `ra` and writes only `retry: call try_send`, `beq a1, zero, retry`, `ret`. The FIFO has space. What happens?

- [ ] It works fine, because `try_send` returns to `send` and `send` returns to its caller. :: The `call` inside `send` overwrites `ra` with an address inside `send`, so `send`'s own `ret` goes back into `send`.
- [ ] It sends the character twice, once for each `ret`, then stops with no problem. :: Nothing is sent twice. The character is stored once, and then the program loops without ever returning.
- [ ] It does not assemble, because `call` cannot be used inside another function. :: Any code may use `call`. It assembles fine and fails only when it runs.
- [x] The character is sent, but the final `ret` goes back into `send`, looping forever.

> `call` loads `ra` with the address after it. Inside `send`, that is an address in `send` itself, so the original return address in `ra` is gone. This is why a function that calls another one must save `ra` first.
```

## Recap

- A UART is far slower than the CPU. A stored character goes into a 64-character FIFO, and if the FIFO is full the character is lost. The program must poll for room.
- The control register's WSPACE field (bits 31-16) is the number of free slots. In the data register, RVALID (bit 15) says a received character is waiting in bits 7-0.
- To send: loop while WSPACE is 0, then store. Check before every character, not once per string.
- To receive: a blocking read waits for RVALID. A non-blocking read checks once and returns -1, which suits a game loop.
- A polling loop must read the device register each time, so it is `volatile`. In assembly, a function that calls another must save `ra`.
