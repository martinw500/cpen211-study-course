# Exceptions: traps and interrupts

```video
G7bqvpAw7HE | How Interrupts Work in Modern Computers · BitLemon · 10 min
```

By the end of this lesson you can say what the CPU does on an exception (stop, run the handler, come back as if nothing happened), tell a trap from an interrupt, and decode the cause register `mcause`.

The video shows a PC-style interrupt controller. The steps it animates (save the PC, jump to the handler, return) are the same on the DE10-Lite's RISC-V processor.

## Step 1: The CPU loads a different PC

Recall the program counter from [The program counter: fetch, decode, execute](#/m5-cpu-5): a register that holds the address of the next instruction. Normally it just moves on to the next instruction (PC + 4 on RISC-V), or a branch loads a new value into it.

An **exception** is one more way the PC can change. Something needs attention: a device has data, or an instruction could not run. For a device, the CPU first finishes the instruction it is on. Then it does three things in one step:

- it copies the PC into a special register called **`mepc`** (exception PC), so it knows where to come back to;
- it writes the reason into **`mcause`**;
- it loads the PC from **`mtvec`**, a register that holds the address of the **exception handler** (a piece of code you write).

When the instruction itself is the problem, it cannot finish, so `mepc` gets that instruction's own address; [The exception handler](#/m6-irq-3) shows what that changes.

The handler runs like any code. Its last instruction is **`mret`** ("return from exception"), which copies `mepc` back into the PC. The main program carries on exactly where it stopped. From Lecture 18 (Nov 12): "It looks a lot like a function call", but nobody called it, "so it's hidden to the application".

```text
PC        what runs                    what the hardware does
0x400008  add   (main program)
0x40000C  lw    (main program)
          ---- device raises its interrupt line ----
                                       mepc <- 0x400010   (next instruction)
                                       mcause <- reason
                                       PC <- mtvec = 0x400100
0x400100  handler code ...
0x400138  mret                         PC <- mepc = 0x400010
0x400010  sub   (main program again)
```

`mepc`, `mcause` and `mtvec` are **control and status registers** (CSRs), the same kind of register as `cycle` in [Delay loops and counting cycles](#/m6-time-1). They are not among `x0` to `x31`.

The page can model those three steps in C, with a struct ([Structs and typedef](#/m6-ptr-5)) standing in for the CPU's registers.

```code
title: The hardware's three steps
lang: c
hint: Press Check. The starter jumps to the handler but forgets where it came from, and `do_mret` just steps forward.
hint: Save the PC into `mepc` *before* you overwrite the PC. `do_mret` copies `mepc` back.
hint: `c->mepc = c->pc; c->mcause = cause; c->pc = c->mtvec;` and in `do_mret`: `c->pc = c->mepc;`
Write `take_exception(c, cause)`, which does what the hardware does when an exception starts, and `do_mret(c)`, which does what `mret` does.

~~~starter
typedef struct {
  uint32_t pc, mepc, mcause, mtvec;
} cpu_t;

void take_exception(cpu_t *c, uint32_t cause) {
  c->pc = c->mtvec;
}

void do_mret(cpu_t *c) {
  c->pc = c->pc + 4;
}
~~~
~~~check
cpu_t c = {0x400010, 0, 0, 0x400100};
take_exception(&c, 0x80000007);
CHECK("PC jumps to mtvec (0x400100)", 0x400100, c.pc);
CHECK("mepc holds the old PC (0x400010)", 0x400010, c.mepc);
CHECK("mcause holds the reason (0x80000007)", 0x80000007, c.mcause);
c.pc = 0x400138;
do_mret(&c);
CHECK("mret: PC back at 0x400010", 0x400010, c.pc);
cpu_t d = {0x400200, 0, 0, 0x400100};
take_exception(&d, 0x0000000B);
do_mret(&d);
CHECK("second run: back at 0x400200", 0x400200, d.pc);
CHECK("second run: mcause 0x0000000B", 0x0000000B, d.mcause);
~~~
~~~solution
typedef struct {
  uint32_t pc, mepc, mcause, mtvec;
} cpu_t;

void take_exception(cpu_t *c, uint32_t cause) {
  c->mepc = c->pc;
  c->mcause = cause;
  c->pc = c->mtvec;
}

void do_mret(cpu_t *c) {
  c->pc = c->mepc;
}
~~~
```

```quiz
A handler is a piece of code that ends by going back to the main program. Why does it end with `mret` and not with `ret`?

- [ ] `ret` would work as well, and `mret` is only a clearer name for the same jump. :: They are different jumps. `ret` jumps to `ra`, `mret` jumps to `mepc`.
- [x] `ret` jumps to `ra`, which the main program owns; only `mepc` holds the stopping point.
- [ ] `ret` can only be used after `call`, and the assembler refuses it anywhere else. :: The assembler accepts `ret` anywhere. It would assemble and then jump to the wrong place.
- [ ] `mret` also runs the instruction that was interrupted a second time, which `ret` skips. :: `mret` only loads the PC from `mepc`. Nothing is run twice.

> Nobody executed a `call` to get into the handler, so `ra` still holds whatever the main program put there. The hardware saved the stopping point in `mepc`, and `mret` is the jump that uses it.
```

## Step 2: Two kinds: traps and interrupts

Exceptions come from two places (Lecture 18, slides 6 to 9):

- A **trap** is caused by the instruction the CPU is running. It is a load from a bad address, an instruction that makes no sense, or the `ecall` instruction.
- An **interrupt** is caused by a device outside the instruction stream, such as a timer running out or a key being pressed. The device raises a wire, and the CPU notices between instructions. This is the alternative to [Polling: waiting for a slow device](#/m6-io-5): instead of the program asking over and over, the device speaks up.

`mcause` tells the handler which one it was. Bit 31 says the kind, and the other 31 bits hold a number:

```text
mcause   bit 31         bits 30 .. 0
         1 = interrupt  which device (IRQ number)
         0 = trap       which trap

traps (bit 31 = 0)               interrupts on the DE10-Lite (bit 31 = 1)
 0  instruction address misaligned   3  software interrupt (msip)
 2  illegal instruction              7  machine timer (mtime)
 4  load address misaligned         16  interval timer
 6  store address misaligned        17  second interval timer
11  ecall (on the board)            18  pushbutton KEY port
                                    24  JTAG UART
```

**IRQ** means "interrupt request"; each device has its own number. So the machine timer gives `mcause` = 0x80000007: bit 31 set, number 7. An `ecall` gives 0x0000000B: bit 31 clear, number 11. That is the *number* 11 in the low bits, not bit 11 (the lecture says "bit 11" once; the slide has it right).

To split `mcause` in C, use the bit tools from [Operators, bits and shifts](#/m6-c-3): `(m >> 31) & 1u` is bit 31, and `m & 0x7FFFFFFF` keeps bits 30 to 0.

```code
title: Split mcause
lang: c
hint: Press Check. The starter tests bit 0 and returns all 32 bits as the number.
hint: The kind is bit 31: shift right by 31. The number is everything except bit 31: AND with 0x7FFFFFFF.
hint: `return (mcause >> 31) & 1u;` and `return mcause & 0x7FFFFFFF;`
Write `is_interrupt(mcause)`, which returns 1 for an interrupt and 0 for a trap, and `cause_code(mcause)`, which returns the number in bits 30 to 0.

~~~starter
int is_interrupt(uint32_t mcause) {
  return mcause & 1u;
}

uint32_t cause_code(uint32_t mcause) {
  return mcause;
}
~~~
~~~check
CHECK("0x80000007: interrupt", 1, is_interrupt(0x80000007));
CHECK("0x80000007: number 7", 7, cause_code(0x80000007));
CHECK("0x0000000B: trap", 0, is_interrupt(0x0000000B));
CHECK("0x0000000B: number 11", 11, cause_code(0x0000000B));
CHECK("0x80000012: interrupt", 1, is_interrupt(0x80000012));
CHECK("0x80000012: number 18", 18, cause_code(0x80000012));
CHECK("0x00000004: trap", 0, is_interrupt(0x00000004));
CHECK("0x00000004: number 4", 4, cause_code(0x00000004));
~~~
~~~solution
int is_interrupt(uint32_t mcause) {
  return (mcause >> 31) & 1u;
}

uint32_t cause_code(uint32_t mcause) {
  return mcause & 0x7FFFFFFF;
}
~~~
```

```quiz
The handler reads `mcause` = 0x80000010. What happened?

- [ ] Trap number 16, because the low bits are 0x10. :: Bit 31 is set (the leading 8 is binary 1000), so this is an interrupt, not a trap.
- [ ] Interrupt number 10, which no device on the board uses. :: 0x10 is hex: 1 × 16 + 0 = 16, not ten.
- [x] Interrupt number 16: the interval timer has timed out.
- [ ] The machine timer, since every timer reports number 7. :: The machine timer is 7. The interval timers are separate devices with their own numbers, 16 and 17.

> The top hex digit 8 is 1000 in binary, so bit 31 is 1: an interrupt. The rest is 0x10 = 16, which is the interval timer in the table.
```

## Step 3: `ecall` was an exception all along

In [Anatomy of a program](#/m5-prog-1) and [Printing with the write system call](#/m5-prog-2) you ended programs and printed text with `ecall`. Now you can see what really happened. `ecall` is a trap on purpose: it makes the CPU jump into Linux's exception handler. Linux read the cause ("an `ecall`"), looked at `a7` to see which service you wanted, did the work, and returned to your program.

Why go through an exception instead of a plain `call`? A user program is not allowed to touch devices. The exception also raises the CPU's **privilege level**: the handler runs in a mode that may touch the hardware, and the return drops back down. The cause number shows who made the call: 8 for an `ecall` from a user program (as on cpen211-ssh), 11 for an `ecall` from machine mode (bare-metal code on the board, with no Linux, runs in machine mode).

Lecture 18's slide 10 compares `ecall` with the **software interrupt**. Writing 1 to bit 0 of a register called `msip` (machine software interrupt pending), which sits in the CPU's interrupt hardware at 0xFF202110, makes that hardware raise interrupt 3. Both are started by your own program, yet:

```text
ecall             mcause = 0x0000000B   trap, number 11
store 1 to msip   mcause = 0x80000003   interrupt, number 3
```

```quiz
Bare-metal code on the board runs `ecall`. What does the handler find in `mcause`? Type it in hex.

= 0x0000000B
= 0xB
= 0x0B
= 11
hint: An `ecall` is a trap, so bit 31 is 0.
hint: From machine mode the trap number is 11, which is B in hex.

> Trap, so bit 31 is 0; number 11 = 0xB. The full register is 0x0000000B.
```

```quiz
Both `ecall` and a store to `msip` come from an instruction in your own program. Why is one a trap and the other an interrupt?

- [x] `ecall` itself is the cause; the store only sets a bit, and that hardware then raises a line.
- [ ] `ecall` is a trap because it is meant for Linux, and anything sent to Linux counts as a trap. :: The kind depends on where the cause comes from, not who handles it. On the board there is no Linux, and `ecall` is still a trap.
- [ ] The store to `msip` is a trap too, but it uses a different number so the two can be told apart. :: Its `mcause` has bit 31 set, which makes it an interrupt by definition.
- [ ] A store can never cause a trap, so anything that comes from a store has to be an interrupt. :: A store to a misaligned address is trap 6. The store to `msip` is fine; it is the interrupt hardware that raises the request.

> A trap is the instruction itself failing or asking. The `msip` store is an ordinary, successful store to a device register. The device, the CPU's interrupt hardware, then raises interrupt 3 exactly as a timer or key would.
```

## Step 4: See a trap in the simulator

The page's simulator, RARS, cannot run machine mode. It has the same machinery one level down, in **user mode**, and its registers are named with `u` instead of `m`:

```text
DE10-Lite (machine mode)       RARS (user-mode copies)
mtvec, mepc, mcause            utvec, uepc, ucause
mstatus bit 3 (MIE)            ustatus bit 0 (UIE)
mret                           uret
ecall: trap 11                 ecall: trap 8 (a user program)
```

Rule of thumb for the rest of this unit: prose and the board use the `m` names; code that runs on this page uses the `u` names. MIE and UIE are the **master switch** for interrupts, which [the next lesson](#/m6-irq-2) explains.

One difference matters now. On the board the master switch only holds back *interrupts*; a trap always goes to the handler. RARS is stricter: it sends even a trap to the handler only while `ustatus` bit 0 is on. Otherwise it just stops with a runtime error. So every RARS setup on this page turns that bit on, even when it only wants traps.

Below, the handler and `install` are given. `install` puts the handler's address in `utvec` and turns bit 0 of `ustatus` on. The next lesson teaches those two instructions. The handler stores `ucause` in the word `cause`, steps past the instruction that trapped, and returns. You write the *main program's* side: cause a misaligned load, then read back what the handler recorded. A `lw` needs an address that is a multiple of 4 ([Bytes, sign extension and little-endian](#/m5-mem-2)), so `lw t1, 1(t0)` on a word address is misaligned.

```code
title: Cause a misaligned load
lang: riscv
hint: Press Check. The starter's load is aligned, so no trap happens and `cause` stays 0.
hint: Load a word from an address that is not a multiple of 4: an offset of 1, 2 or 3 from `word`.
hint: Change the load to `lw t1, 1(t0)`, and keep the two lines that read `cause` into `a0`.
Write `bad_load`: do a misaligned `lw`, then return in `a0` the cause the handler recorded. The check calls `install` first.

~~~starter
.data
cause: .word 0               # the handler stores ucause here
word:  .word 0x11223344

.text
# ---- given: the handler and install (read, don't change) ----
handler:
  addi sp, sp, -8
  sw   t0, 0(sp)
  sw   t1, 4(sp)
  csrr t0, ucause            # why are we here?
  la   t1, cause
  sw   t0, 0(t1)             # record it
  csrr t0, uepc              # address of the instruction that trapped
  addi t0, t0, 4             # step past it
  csrrw zero, uepc, t0
  lw   t1, 4(sp)
  lw   t0, 0(sp)
  addi sp, sp, 8
  uret                       # PC <- uepc
install:
  la   t0, handler
  csrrw zero, utvec, t0      # utvec = address of handler
  csrsi ustatus, 1           # turn on ustatus bit 0 (RARS needs it even for traps)
  ret

# ---- yours ----
bad_load:
  la   t0, word
  lw   t1, 0(t0)
  la   t0, cause
  lw   a0, 0(t0)
  ret
~~~
~~~check
case: misaligned lw: cause = 4
  call install
  call bad_load
expect a0 = 4
case: the program carries on after the trap
  call install
  call bad_load
  li a1, 77
expect a1 = 77
~~~
~~~solution
.data
cause: .word 0               # the handler stores ucause here
word:  .word 0x11223344

.text
# ---- given: the handler and install (read, don't change) ----
handler:
  addi sp, sp, -8
  sw   t0, 0(sp)
  sw   t1, 4(sp)
  csrr t0, ucause            # why are we here?
  la   t1, cause
  sw   t0, 0(t1)             # record it
  csrr t0, uepc              # address of the instruction that trapped
  addi t0, t0, 4             # step past it
  csrrw zero, uepc, t0
  lw   t1, 4(sp)
  lw   t0, 0(sp)
  addi sp, sp, 8
  uret                       # PC <- uepc
install:
  la   t0, handler
  csrrw zero, utvec, t0      # utvec = address of handler
  csrsi ustatus, 1           # turn on ustatus bit 0 (RARS needs it even for traps)
  ret

# ---- yours ----
bad_load:
  la   t0, word
  lw   t1, 1(t0)             # misaligned: trap 4
  la   t0, cause
  lw   a0, 0(t0)
  ret
~~~
```

Two more traps. RARS carries out the `ecall` services it knows (such as 93, exit) by itself. For a service number it does not know, it does what real hardware does and traps. And `cycle` is a read-only CSR, so an instruction that tries to *write* it is an illegal instruction.

```code
title: An ecall and an illegal instruction
lang: riscv
hint: Press Check. Neither function causes a trap yet, so both return 0.
hint: In `do_ecall`, put an unknown service number such as 9999 in `a7`, then `ecall`. In `do_illegal`, try to write `t0` into `cycle` with `csrrw zero, cycle, t0`.
hint: `do_ecall:` `li a7, 9999`, `ecall`, then read `cause`. `do_illegal:` `li t0, 5`, `csrrw zero, cycle, t0`, then read `cause`.
Write `do_ecall` (an `ecall` with an unknown service number) and `do_illegal` (a write to the read-only `cycle` register). Each returns the recorded cause in `a0`. The handler is the same as before.

~~~starter
.data
cause: .word 0

.text
handler:
  addi sp, sp, -8
  sw   t0, 0(sp)
  sw   t1, 4(sp)
  csrr t0, ucause
  la   t1, cause
  sw   t0, 0(t1)
  csrr t0, uepc
  addi t0, t0, 4
  csrrw zero, uepc, t0
  lw   t1, 4(sp)
  lw   t0, 0(sp)
  addi sp, sp, 8
  uret
install:
  la   t0, handler
  csrrw zero, utvec, t0
  csrsi ustatus, 1
  ret

do_ecall:
  la   t0, cause
  lw   a0, 0(t0)
  ret

do_illegal:
  la   t0, cause
  lw   a0, 0(t0)
  ret
~~~
~~~check
case: ecall from a user program: cause = 8
  call install
  call do_ecall
expect a0 = 8
case: writing cycle: illegal instruction, cause = 2
  call install
  call do_illegal
expect a0 = 2
~~~
~~~solution
.data
cause: .word 0

.text
handler:
  addi sp, sp, -8
  sw   t0, 0(sp)
  sw   t1, 4(sp)
  csrr t0, ucause
  la   t1, cause
  sw   t0, 0(t1)
  csrr t0, uepc
  addi t0, t0, 4
  csrrw zero, uepc, t0
  lw   t1, 4(sp)
  lw   t0, 0(sp)
  addi sp, sp, 8
  uret
install:
  la   t0, handler
  csrrw zero, utvec, t0
  csrsi ustatus, 1
  ret

do_ecall:
  li   a7, 9999
  ecall
  la   t0, cause
  lw   a0, 0(t0)
  ret

do_illegal:
  li   t0, 5
  csrrw zero, cycle, t0
  la   t0, cause
  lw   a0, 0(t0)
  ret
~~~
```

The `ecall` gave 8, not 11, because RARS runs your code as a user program. The same `ecall` in bare-metal code on the board gives 11.

## Step 5: Put it together

A real handler starts by asking "what was it?". Write the part that names the cause. Test both halves of `mcause`: the number alone is not enough, because trap 7 and interrupt 7 are different events.

```code
title: Name the cause
lang: c
hint: Press Check. The starter throws bit 31 away, so trap 7 is called "timer".
hint: Compare the whole 32-bit value with the full constants: 0x80000007, 0x80000012, 0x0000000B, 0x00000002.
hint: `if (mcause == 0x80000007) return "timer";` and the same for the other three, then `return "other";`
Write `describe(mcause)`: return "timer" for the machine timer interrupt, "key" for the KEY interrupt, "ecall" for an `ecall` on the board, "illegal" for an illegal instruction, and "other" for anything else.

~~~starter
const char *describe(uint32_t mcause) {
  uint32_t code = mcause & 0x7FFFFFFF;
  if (code == 7) return "timer";
  if (code == 18) return "key";
  if (code == 11) return "ecall";
  if (code == 2) return "illegal";
  return "other";
}
~~~
~~~check
CHECK_STR("0x80000007", "timer", describe(0x80000007));
CHECK_STR("0x80000012", "key", describe(0x80000012));
CHECK_STR("0x0000000B", "ecall", describe(0x0000000B));
CHECK_STR("0x00000002", "illegal", describe(0x00000002));
CHECK_STR("0x00000007 is trap 7, not the timer", "other", describe(0x00000007));
CHECK_STR("0x8000000B is interrupt 11, not ecall", "other", describe(0x8000000B));
CHECK_STR("0x80000003 software interrupt", "other", describe(0x80000003));
~~~
~~~solution
const char *describe(uint32_t mcause) {
  if (mcause == 0x80000007) return "timer";
  if (mcause == 0x80000012) return "key";
  if (mcause == 0x0000000B) return "ecall";
  if (mcause == 0x00000002) return "illegal";
  return "other";
}
~~~
```

```quiz
A handler compares only the low bits of `mcause` with 7 to decide "timer". One day a `sw` to a bad address gives `mcause` = 0x00000007 (a store access fault). What happens?

- [ ] Nothing goes wrong, because a store can never produce cause number 7. :: Trap 7 is exactly a store access fault (a store to an address where nothing answers).
- [x] The handler runs the timer code for a failed store, and the real fault is missed.
- [ ] The CPU sees the clash and sets bit 31 for the store so it cannot be confused. :: The CPU sets bit 31 only for interrupts. A trap always has bit 31 = 0.
- [ ] The handler crashes at once, because it read a cause that has no device behind it. :: Nothing checks that. The comparison just says "equal", and the wrong code runs.

> Number 7 means two things: interrupt 7 (timer) with bit 31 = 1, and trap 7 (store access fault) with bit 31 = 0. Comparing the full 32-bit value keeps them apart.
```

## Recap

- On an exception the hardware saves the PC in `mepc`, writes the reason in `mcause`, and loads the PC from `mtvec`. The handler ends with `mret`, which puts `mepc` back into the PC.
- A trap comes from the running instruction (misaligned load 4, illegal instruction 2, `ecall` 11 on the board or 8 from a user program). An interrupt comes from a device (timer 7, KEY 18, interval timer 16).
- `mcause` bit 31 is 1 for an interrupt and 0 for a trap. Bits 30 to 0 are the number. Compare the full value.
- `ecall` is a trap on purpose: it enters the operating system's handler with more privilege.
- RARS uses user-mode copies (`utvec`, `uepc`, `ucause`, `ustatus` bit 0, `uret`), and traps there only when `ustatus` bit 0 is on.
