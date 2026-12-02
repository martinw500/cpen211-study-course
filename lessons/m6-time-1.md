# Delay loops and counting cycles

By the end of this lesson you can work out how long a delay loop takes from the clock rate and the instructions per pass, and explain why a delay loop makes a poor clock.

A program that blinks an LED has to wait between the changes. The simplest wait is a loop that does nothing for a while. This lesson times that loop, shows why it is a shaky way to measure time, and then counts real cycles instead.

## Step 1: One instruction takes about one clock tick

The CPU is driven by a clock ([Clock signals, and why a button is a bad clock](#/m1-time-3)): the period is `1 / frequency`. The processor fetches and finishes about one instruction per tick ([The program counter: fetch, decode, execute](#/m5-cpu-5)). So the time an instruction takes is about one clock period.

From Lecture 14 (Oct 27), slide 11, a `nop` ("do nothing", about 1 clock cycle) takes about:

```text
machine            clock speed    one instruction
DE10-Lite          100 MHz        10 ns
CPUlator           (simulated)    50 ns   (about 20 million instructions a second)
cpen211-ssh        1.4 GHz        0.7 ns
```

To waste time, repeat instructions. The slide's delay loop runs 10,000,000 passes of three instructions:

```asm
    li    t3, 10000000      # pass counter
delay:
    nop
    addi  t3, t3, -1        # count down
    bgt   t3, zero, delay   # branch back while t3 > 0
```

One pass is 3 instructions, so on the board it is 3 x 10 ns = 30 ns. Ten million passes is 10,000,000 x 30 ns = 300,000,000 ns = 0.3 s. Counting instructions per pass, as in [Loops: while and for](#/m5-br-3), is the whole trick.

```quiz
How many seconds do the 10,000,000 passes of the three-instruction delay loop take on the DE10-Lite (10 ns per instruction)?

= 0.3
= 0.3 s
= .3
hint: One pass is 3 instructions.
hint: 10,000,000 passes x 3 instructions x 10 ns, then convert from nanoseconds to seconds.

> 30,000,000 instructions x 10 ns = 300,000,000 ns, and a billion ns is one second, so 0.3 s.
```

```code
title: How long is the loop?
lang: c
hint: Press Check. The starter forgets that each pass is several instructions.
hint: Total instructions = passes x instructions per pass. Then multiply by the time per instruction.
hint: `return passes * instr_per_pass * ns_per_instr;`
Write `delay_ns(passes, instr_per_pass, ns_per_instr)`: the time in nanoseconds that a loop takes. (The page uses `uint32_t`, which holds up to about 4.29 billion, so keep to delays under 4 seconds.)

~~~starter
uint32_t delay_ns(uint32_t passes, uint32_t instr_per_pass, uint32_t ns_per_instr) {
  return passes * ns_per_instr;
}
~~~
~~~check
CHECK("10,000,000 passes of 3 on the board (10 ns)", 300000000, delay_ns(10000000, 3, 10));
CHECK("1000 passes of 3 on CPUlator (50 ns)", 150000, delay_ns(1000, 3, 50));
CHECK("500 passes of 4 at 10 ns", 20000, delay_ns(500, 4, 10));
CHECK("zero passes", 0, delay_ns(0, 3, 10));
~~~
~~~solution
uint32_t delay_ns(uint32_t passes, uint32_t instr_per_pass, uint32_t ns_per_instr) {
  return passes * instr_per_pass * ns_per_instr;
}
~~~
```

## Step 2: Blinky: flip the LEDs, then wait

Lecture 14's blinking program (slide 12) flips all the LEDs and then runs the delay. `not t4, t4` flips every bit of `t4`, and `sw` stores it in the LED register:

```asm
    li   t2, LEDR_BASE       # 0xFF200000 on the board
    li   t4, 0
loop:
    li   t3, 10000000
    not  t4, t4              # flip every bit
    sw   t4, 0(t2)           # show it on the LEDs
delay:
    nop
    addi t3, t3, -1
    bgt  t3, zero, delay
    j    loop
```

A hardware design blinks an LED with the top bit of a counter ([Counters as clock dividers](#/m4-seq-2)). Here software does the counting instead: the delay loop is the counter, and the `j loop` is its roll-over.

Each time round the outer loop takes about 30,000,000 instructions, which is 0.3 s. The LEDs flip every 0.3 s: on for 0.3 s, off for 0.3 s. One full blink (on, then off) is 0.6 s.

```quiz
With the delay loop above on the board, about how many full blinks (on and then off) does an LED make each second?

- [x] About 1.7, one every 0.6 s.
- [ ] About 3.3, once every 0.3 s. :: 0.3 s is the time between flips. A full blink needs two flips, one to turn on and one to turn off.
- [ ] About 33, one every 30 ms. :: One pass of the delay is 30 ns, and the loop runs 10 million of them, so the wait is 0.3 s. Mixing up ns and ms gives this.
- [ ] Exactly 1, because the delay is 10,000,000. :: The count is passes, not seconds. Each pass is 3 instructions of 10 ns.

> Flip every 0.3 s means a full cycle every 0.6 s, so 1 / 0.6 = 1.67 per second.
```

```code
title: Flip all the LEDs
lang: riscv
hint: Press Check. The starter writes back exactly what it read.
hint: `not` flips every bit of a register.
hint: `lw t1, 0(t0)`, then `not t1, t1`, then `sw t1, 0(t0)`.
Write `flip_leds`: read the LED register, flip every bit and store it back. The page's `LEDR_REG` word stands in for 0xFF200000 (a laptop has no LEDs there). The check looks only at the low 10 bits, the ones the board has.

~~~starter
.data
LEDR_REG: .word 0      # stands in for 0xFF200000

.text
flip_leds:
  la t0, LEDR_REG
  lw t1, 0(t0)
  sw t1, 0(t0)
  ret
~~~
~~~check
case: all off becomes all on
  la t0, LEDR_REG
  sw zero, 0(t0)
  call flip_leds
  la t0, LEDR_REG
  lw a0, 0(t0)
  andi a0, a0, 0x3FF
expect a0 = 0x3FF
case: 0b0000000101 becomes 0b1111111010
  la t0, LEDR_REG
  li t1, 5
  sw t1, 0(t0)
  call flip_leds
  la t0, LEDR_REG
  lw a0, 0(t0)
  andi a0, a0, 0x3FF
expect a0 = 0x3FA
case: flipping twice gets back to the start
  la t0, LEDR_REG
  li t1, 0x155
  sw t1, 0(t0)
  call flip_leds
  call flip_leds
  la t0, LEDR_REG
  lw a0, 0(t0)
  andi a0, a0, 0x3FF
expect a0 = 0x155
~~~
~~~solution
.data
LEDR_REG: .word 0      # stands in for 0xFF200000

.text
flip_leds:
  la t0, LEDR_REG
  lw t1, 0(t0)
  not t1, t1
  sw t1, 0(t0)
  ret
~~~
```

## Step 3: Why a delay loop is "really cheesy"

In Lecture 14 the instructor called this approach "really cheesy". The delay is not a time. It is a count of instructions, and the time per instruction depends on the machine.

Run the same loop on cpen211-ssh at 0.7 ns per instruction and 10,000,000 passes take 30,000,000 x 0.7 ns = 21 ms. The LEDs blink about 14 times faster, too quick to see. A program tuned on one machine breaks on a faster one. In the 1980s, PCs got faster and games ran too fast to play, so computers added a "turbo" button that slowed them down. A game with a delay loop had its speed tied to the CPU.

There is a second problem when the loop is written in C. A loop with an empty body does nothing the compiler can see, so with optimisation on it may delete the whole loop. That is the same kind of skipped work as in [volatile](#/m6-io-2). Declaring the counter `volatile` stops the deletion, but the first problem stays.

```code
title: Same loop, different machine
lang: c
hint: Press Check. The starter divides by the wrong thing.
hint: Instructions per second is `mhz * 1,000,000`. To get milliseconds, work in thousandths: instructions per millisecond is `mhz * 1000`.
hint: `return passes * instr_per_pass / (mhz * 1000);` (C's `/` drops the fraction.)
Write `delay_ms(passes, instr_per_pass, mhz)`: how many milliseconds a loop takes on a machine that runs `mhz` million instructions each second. The product `passes * instr_per_pass` must fit in a `uint32_t`.

~~~starter
uint32_t delay_ms(uint32_t passes, uint32_t instr_per_pass, uint32_t mhz) {
  return passes * instr_per_pass / mhz;
}
~~~
~~~check
CHECK("10,000,000 passes of 3 at 100 MHz", 300, delay_ms(10000000, 3, 100));
CHECK("same loop at 1400 MHz (cpen211-ssh, 21.4 ms)", 21, delay_ms(10000000, 3, 1400));
CHECK("same loop at 20 MHz (CPUlator, about 20M a second)", 1500, delay_ms(10000000, 3, 20));
~~~
~~~solution
uint32_t delay_ms(uint32_t passes, uint32_t instr_per_pass, uint32_t mhz) {
  return passes * instr_per_pass / (mhz * 1000);
}
~~~
```

```quiz
A game uses a delay loop tuned so one frame takes 20 ms on a 100 MHz board. You run the same code on a board with the CPU at 200 MHz. What happens?

- [ ] Frames still take 20 ms, because 20 ms is written in the program. :: The program contains a number of passes, not a number of milliseconds. The milliseconds were your calculation for one machine.
- [ ] The compiler rewrites the loop to keep the time the same. :: A compiler does not know what time you meant. It may only delete the loop.
- [ ] Frames take 40 ms, because the faster CPU has more to do. :: A faster clock means each instruction is shorter, so the same count of instructions takes less time, not more.
- [x] Frames take 10 ms, so the game runs twice as fast.

> The loop count stays the same and each instruction takes half as long, so each frame takes 10 ms.
```

## Step 4: Count real cycles instead

A better clock is a counter that adds 1 on every clock tick, whatever the program is doing. In hardware that is just the counter `q <= q + 1` from [Shift registers and counters](#/m3-reg-5), clocked by the CPU clock. To wait, read the counter now, add the wait you want, and keep reading until the counter passes that target. Reading something over and over until it changes is called **polling** ([Polling: waiting for a slow device](#/m6-io-5)).

RISC-V has such a counter in the CPU: the `cycle` register. It is a control and status register (CSR), a special register read with `csrr`, not with `lw`. `csrr t0, cycle` copies the counter into `t0`. In the RARS simulator the page uses, `cycle` goes up by 1 for each instruction run, so a `csrr`, three `nop`s and another `csrr` read values that differ by 4.

```asm
    csrr  t0, cycle          # start = now
    li    t1, 1000
    add   t1, t0, t1         # target = start + 1000
wait:
    csrr  t2, cycle          # read the counter again
    bltu  t2, t1, wait       # still before the target? keep polling
```

`bltu` compares as unsigned numbers. On the DE10-Lite the matching counter is the machine timer `mtime`, a counter at an address that [The machine timer mtime](#/m6-time-2) reads. Unlike the delay loop, a target in counter ticks does not depend on how many instructions each pass has.

```code
title: Wait for N cycles
lang: riscv
hint: Press Check. The starter returns at once without waiting.
hint: Read `cycle` once for the start. Add `a0` to get the target. Then loop: read `cycle` again and branch back while it is below the target.
hint: `csrr t0, cycle`, `add t1, t0, a0`, then `w: csrr t2, cycle`, `bltu t2, t1, w`, `ret`.
Write `wait_cycles`: `a0` is the number of cycles to wait. Return only when `cycle` has advanced by at least `a0`. (The check measures `cycle` before and after the call.)

~~~starter
wait_cycles:
  ret
~~~
~~~check
case: wait 1000 cycles
  csrr s1, cycle
  li a0, 1000
  call wait_cycles
  csrr s2, cycle
  sub a1, s2, s1
  sltiu a2, a1, 1000
  li t3, 1030
  sltu a3, t3, a1
expect a2 = 0
expect a3 = 0
case: wait 50 cycles, after an earlier wait of 1000
  li a0, 1000
  call wait_cycles
  csrr s1, cycle
  li a0, 50
  call wait_cycles
  csrr s2, cycle
  sub a1, s2, s1
  sltiu a2, a1, 50
  li t3, 80
  sltu a3, t3, a1
expect a2 = 0
expect a3 = 0
~~~
~~~solution
wait_cycles:
  csrr t0, cycle
  add t1, t0, a0
w:
  csrr t2, cycle
  bltu t2, t1, w
  ret
~~~
```

```quiz
Why is waiting for `cycle` to pass a target a better clock than a delay loop with a fixed pass count?

- [ ] The CPU runs faster while it waits on a counter, so the wait ends sooner and evenly. :: The CPU runs at the same speed. Only what it spends its time on changes.
- [x] The loop stops at a target worked out from the clock, not at a pass count.
- [ ] A counter loop uses fewer instructions per pass than a delay loop does. :: It uses about the same, and that does not matter: the loop ends when the counter says so, not after a fixed number of passes.
- [ ] A counter cannot be deleted by the compiler, so the wait always happens. :: A `volatile` delay loop also survives the compiler, and it still runs at the wrong speed on a faster CPU. Surviving is not the same as measuring time.

> The delay loop measures time by guessing at how long a pass takes. The counter counts what actually happened, so the loop can take 2 or 20 instructions per pass and still stop at the right time.
```

## Step 5: Put it together: how many passes for a wait?

A programmer wants a delay of `ms` milliseconds on a machine of `mhz` MHz, with a loop that takes `instr_per_pass` instructions per pass. The number of passes comes from working step 1 backwards. A millisecond holds `mhz * 1000` ticks, so `ms` milliseconds hold `ms * mhz * 1000` ticks. Divide by the instructions per pass.

For 100 ms on the board with the 3-instruction loop: 100 x 100 x 1000 = 10,000,000 ticks, and 10,000,000 / 3 = 3,333,333 passes with a fraction left over. C's `/` drops the fraction, which is what we want here.

```code
title: Passes for a wait
lang: c
hint: Press Check. The starter forgets to convert milliseconds to ticks.
hint: Ticks = ms * mhz * 1000. Passes = ticks / instr_per_pass.
hint: `return ms * mhz * 1000 / instr_per_pass;`
Write `loops_for_ms(ms, mhz, instr_per_pass)`: the number of passes for a delay of `ms` milliseconds. Drop any fraction. Keep `ms * mhz * 1000` below 4 billion.

~~~starter
uint32_t loops_for_ms(uint32_t ms, uint32_t mhz, uint32_t instr_per_pass) {
  return ms * mhz / instr_per_pass;
}
~~~
~~~check
CHECK("100 ms at 100 MHz, 3 per pass", 3333333, loops_for_ms(100, 100, 3));
CHECK("1 ms at 100 MHz, 3 per pass", 33333, loops_for_ms(1, 100, 3));
CHECK("250 ms at 50 MHz, 5 per pass", 2500000, loops_for_ms(250, 50, 5));
CHECK("2 ms at 100 MHz, 3 per pass drops the fraction (66666.67)", 66666, loops_for_ms(2, 100, 3));
CHECK("0 ms", 0, loops_for_ms(0, 100, 3));
~~~
~~~solution
uint32_t loops_for_ms(uint32_t ms, uint32_t mhz, uint32_t instr_per_pass) {
  return ms * mhz * 1000 / instr_per_pass;
}
~~~
```

```quiz
`loops_for_ms(100, 100, 3)` gives 3,333,333 passes. You move the program to a board with a 200 MHz clock but keep that constant. How long does the delay take now?

= 50
= 50 ms
hint: The passes are the same and each instruction takes half as long.
hint: It was 100 ms. A clock twice as fast halves it.

> The constant was computed for 100 MHz. At 200 MHz the same 10,000,000 ticks take 50 ms, so the delay is only half as long. This is why a count of passes is a guess about one machine.
```

## Recap

- One instruction takes about one clock period (10 ns on the DE10-Lite), so a loop's time is passes x instructions per pass x period.
- A delay loop measures instructions, not time, so a faster CPU shortens the delay and an optimising compiler may delete an empty loop.
- To blink an LED in software: flip the bits with `not`, store them, then delay.
- `csrr t0, cycle` reads a counter that adds 1 per tick, so you can wait until it passes `start + n`.
- Passes for a wait are `ms * mhz * 1000 / instr_per_pass`.
