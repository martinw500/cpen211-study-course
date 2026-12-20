# Control registers and how to set them

```video
QLQBQ8bYoVw | Read, write and modify control and status registers in RISC-V · LearnRISC-V · 15 min
```

By the end of this lesson you can say what `mstatus`, `mie`, `mip`, `mtvec`, `mepc` and `mcause` hold, read and change them with the CSR instructions, and turn interrupts on in the safe order.

The video uses the general RISC-V names and some CSRs this course does not need. The instructions it shows (`csrr`, `csrw`, `csrs`, `csrc`) are the ones below.

## Step 1: Two switches in front of every interrupt

[Exceptions: traps and interrupts](#/m6-irq-1) used three CSRs: `mepc`, `mcause` and `mtvec`. Three more decide whether an interrupt is taken at all (Lecture 18, slide 3):

- **`mip`** (interrupt pending): one bit per device. The device sets its bit while it is asking for attention. Software only reads it.
- **`mie`** (interrupt enable): one bit per device, written by you. A 1 means "I allow this device to interrupt". The instructor called these "the individual breakers in the panel".
- **`mstatus` bit 3, called MIE** (machine interrupt enable): one bit for everything, "like a master light switch or in your house, a fuse panel".

Physically, that is AND gates. Device `k` interrupts only if its pending bit, its enable bit and the master bit are all 1:

```figure
circuit
The CPU takes an interrupt only when three switches line up
in mip7=1 mie7=1 mip18 mie18=1 ms3
t = AND mip7 mie7
k = AND mip18 mie18
any = OR t k
take = AND any ms3
label mip7 "mip[7]: timer asks"
label mie7 "mie[7]: timer allowed"
label mip18 "mip[18]: KEY asks"
label mie18 "mie[18]: KEY allowed"
label ms3 "mstatus[3]: master MIE"
label t ""
label k ""
label any ""
out take@interrupt
```

There is one AND gate per device. Two are drawn here.

Note the two different things called "MIE": the CSR `mie` (one bit per device) and the bit MIE inside `mstatus` (the master). In C, "some device is both pending and enabled" is `(mie & mip) != 0`, using AND as a mask ([Operators, bits and shifts](#/m6-c-3)).

```code
title: Will the CPU take an interrupt?
lang: c
hint: Press Check. The starter ignores the master switch and the enable bits.
hint: Two conditions: bit 3 of `mstatus` is 1, and at least one bit is 1 in both `mie` and `mip`.
hint: `return ((mstatus >> 3) & 1u) && (mie & mip) != 0;`
Write `will_interrupt(mstatus, mie, mip)`: 1 if the CPU will take an interrupt now, 0 if not.

~~~starter
int will_interrupt(uint32_t mstatus, uint32_t mie, uint32_t mip) {
  return mip != 0;
}
~~~
~~~check
CHECK("master on, timer enabled and pending", 1, will_interrupt(0x8, 0x80, 0x80));
CHECK("master off (mstatus 0), timer enabled and pending", 0, will_interrupt(0x0, 0x80, 0x80));
CHECK("master on, KEY pending but only the timer enabled", 0, will_interrupt(0x8, 0x80, 0x40000));
CHECK("master on, timer and KEY enabled, KEY pending", 1, will_interrupt(0x8, 0x40080, 0x40000));
CHECK("mstatus 0x1 is not bit 3", 0, will_interrupt(0x1, 0x80, 0x80));
CHECK("master on, nothing pending", 0, will_interrupt(0x8, 0x40080, 0x0));
~~~
~~~solution
int will_interrupt(uint32_t mstatus, uint32_t mie, uint32_t mip) {
  return ((mstatus >> 3) & 1u) && (mie & mip) != 0;
}
~~~
```

```quiz
The master switch is on and `mie` enables only the timer (bit 7). The KEY port raises its request, so `mip` bit 18 becomes 1. What happens?

- [ ] The CPU takes the KEY interrupt anyway, since the master switch is on for every device. :: The master switch is only one input of the AND. KEY's own enable bit is 0.
- [ ] The request is thrown away, so the press is lost even if KEY is enabled later on. :: Nothing clears `mip` but the device. The request waits there.
- [x] No interrupt yet: the request waits in `mip` until `mie` bit 18 is set.
- [ ] The CPU takes it as a timer interrupt, since the timer is the only device enabled. :: The cause comes from which device is asking. The timer is not asking.

> An interrupt needs all three: pending, enabled, master on. KEY is pending but not enabled, so nothing happens. The device keeps asking, so the moment you set `mie` bit 18 the AND output becomes 1 and the interrupt is taken.
```

## Step 2: The CSR instructions

CSRs are not among `x0` to `x31`, so `lw`, `sw` and `add` cannot reach them. They have their own instructions (Lecture 18, slide 4). You met `csrr` in [Delay loops and counting cycles](#/m6-time-1).

```text
csrr  t0, mie        read:        t0 = mie
csrw  mtvec, t0      write:       mtvec = t0
csrrw t1, mtvec, t0  read+write:  t1 = old mtvec, then mtvec = t0 (one step)
csrs  mie, t0        set bits:    mie = mie | t0
csrc  mie, t0        clear bits:  mie = mie & ~t0
csrsi mstatus, 0x8   set bits, the mask is a small constant (0 to 31)
csrci mstatus, 0x8   clear bits, the mask is a small constant
```

The slide's key line: "clear/set only affects bit positions that are set in the source". `csrs mie, t0` with `t0` = 0x40000 turns on bit 18 and leaves every other bit of `mie` as it was. That is why setup code uses set and clear rather than write: other code may have bits in there.

All except `csrrw` (and its set and clear cousins `csrrs`, `csrrc`) are pseudoinstructions ([What the assembler really emits: pseudoinstructions](#/m5-enc-1)). For example, `csrw mtvec, t0` is really `csrrw zero, mtvec, t0`: read the old value into `zero`, which throws it away. RARS writes the operands of `csrw`, `csrs` and `csrc` in the opposite order from the course, so this course uses the base forms in RARS code: `csrrw zero, utvec, t0`, `csrrs zero, uie, t0` and `csrrc zero, uie, t0`. They mean the same thing everywhere.

The page cannot run CSR instructions in C, so a `uint32_t` stands in for a CSR, and you pass its address ([Pointers as parameters](#/m6-ptr-3)).

```code
title: Set, clear and swap
lang: c
hint: Press Check. The starter's set and clear overwrite the whole register, and swap returns the new value.
hint: Set is OR with the mask, clear is AND with the inverted mask. For swap, keep the old value in a local before writing.
hint: `*csr |= mask;`, `*csr &= ~mask;`, and `uint32_t old = *csr; *csr = value; return old;`
Write `csr_set(csr, mask)` (like `csrs`), `csr_clear(csr, mask)` (like `csrc`) and `csr_swap(csr, value)` (like `csrrw`: write `value` and return what was there before).

~~~starter
void csr_set(uint32_t *csr, uint32_t mask) {
  *csr = mask;
}

void csr_clear(uint32_t *csr, uint32_t mask) {
  *csr = 0;
}

uint32_t csr_swap(uint32_t *csr, uint32_t value) {
  *csr = value;
  return *csr;
}
~~~
~~~check
uint32_t mie = 0x80;
csr_set(&mie, 0x40000);
CHECK("mie 0x80, set 0x40000: 0x40080", 0x40080, mie);
csr_set(&mie, 0x80);
CHECK("setting a bit that is already 1 changes nothing: 0x40080", 0x40080, mie);
csr_clear(&mie, 0x80);
CHECK("clear 0x80: 0x40000", 0x40000, mie);
csr_clear(&mie, 0x8);
CHECK("clearing a bit that is already 0 changes nothing: 0x40000", 0x40000, mie);
uint32_t mtvec = 0x400100;
CHECK("swap returns the old value 0x400100", 0x400100, csr_swap(&mtvec, 0x400200));
CHECK("and leaves the new value 0x400200", 0x400200, mtvec);
~~~
~~~solution
void csr_set(uint32_t *csr, uint32_t mask) {
  *csr |= mask;
}

void csr_clear(uint32_t *csr, uint32_t mask) {
  *csr &= ~mask;
}

uint32_t csr_swap(uint32_t *csr, uint32_t value) {
  uint32_t old = *csr;
  *csr = value;
  return old;
}
~~~
```

```quiz
`mie` holds 0x40088. The code runs `csrr t0, mie` and then `csrc mie, t0`. What is `mie` now? Type it in hex.

= 0x0
= 0
= 0x00000000
hint: `t0` gets a copy of `mie`. Clearing with that mask clears which bits?
hint: Every bit that was 1 is cleared, and the bits that were 0 stay 0.

> `t0` = 0x40088, so `csrc` clears exactly the bits that were 1. Every bit ends at 0. Lecture 18 sets up interrupts with these two lines: it is a way to say "turn off whatever was enabled" without knowing what that was.
```

## Step 3: Which bit is which device

Bit `k` of `mie` (and of `mip`) belongs to IRQ number `k`, the same number that shows up in `mcause`. On the DE10-Lite (manual, section 3.5):

```text
device              IRQ   mie bit   mask
software (msip)      3      3       0x00000008
machine timer        7      7       0x00000080
interval timer      16     16       0x00010000
pushbutton KEY      18     18       0x00040000
```

So the timer alone is `mie` = 0x80, which is the `li a0, 0x00080` in Lecture 18's main program. The manual's own example enables all four: 0x8 + 0x80 + 0x10000 + 0x40000 = 0x50088.

```quiz
You want interrupts from the machine timer and the KEY port and nothing else. What value goes into `mie`? Type it in hex.

= 0x40080
= 0x00040080
hint: Timer is bit 7 and KEY is bit 18. Write each as a mask and OR them.
hint: 0x80 | 0x40000.

> Bit 7 is 0x80 and bit 18 is 0x40000. Together they are 0x40080.
```

```code
title: Build the enable mask
lang: c
hint: Press Check. The starter adds the IRQ numbers instead of setting bits.
hint: For each number `k` in the list, set bit `k` with `1u << k`.
hint: `uint32_t m = 0; for (int i = 0; i < n; i++) m |= 1u << irqs[i]; return m;`
Write `mie_for(irqs, n)`: the `mie` value that enables exactly the `n` IRQ numbers in the array `irqs`.

~~~starter
uint32_t mie_for(const int *irqs, int n) {
  uint32_t m = 0;
  for (int i = 0; i < n; i++) m += irqs[i];
  return m;
}
~~~
~~~check
int timer[] = {7};
int timer_key[] = {7, 18};
int all4[] = {3, 7, 16, 18};
int twice[] = {18, 18};
CHECK("timer only: 0x80", 0x80, mie_for(timer, 1));
CHECK("timer and KEY: 0x40080", 0x40080, mie_for(timer_key, 2));
CHECK("software, timer, interval timer, KEY: 0x50088", 0x50088, mie_for(all4, 4));
CHECK("KEY listed twice is still 0x40000", 0x40000, mie_for(twice, 2));
CHECK("an empty list: 0", 0, mie_for(timer, 0));
~~~
~~~solution
uint32_t mie_for(const int *irqs, int n) {
  uint32_t m = 0;
  for (int i = 0; i < n; i++) m |= 1u << irqs[i];
  return m;
}
~~~
```

## Step 4: The safe order

Lecture 18's CPU setup, slide 23, with `a0` holding the `mie` bits to enable:

```asm
setup_cpu_irqs:
  csrci mstatus, 0x8     # 1. master switch off
  la    t0, handler
  csrw  mtvec, t0        # 2. install the handler's address
  csrr  t0, mie          # 3. read the enables that are on now...
  csrc  mie, t0          #    ...and clear exactly those
  csrs  mie, a0          # 4. enable the ones we want
  csrsi mstatus, 0x8     # 5. master switch on
  ret
```

The instructor's summary: "Turn the master switch off. Set the location to jump to whenever the exception occurs. Clear all of the interrupt sources. Enable just the ones I want from A0 and then turn them back on again." And then: "After I turn them back on, an exception may happen and I should be prepared." Every step before the last one is getting prepared. The master switch goes on last, because from that instruction on, an interrupt can arrive between any two instructions.

On the board, interrupts are always set up this way. Bare-metal C reaches CSRs with **inline assembly**, one instruction inside a C statement (slide 36):

```c
__asm__ volatile( "csrc mstatus, %0" :: "r"(mstatus_value) );   // master off
__asm__ volatile( "csrr %0, mie" : "=r"(old_mie_value) );       // read mie
```

The string is the instruction. `%0` stands for a register the compiler picks. After the first colon come outputs: `"=r"(old_mie_value)` means "copy that register into `old_mie_value` afterwards". After the second colon come inputs: `"r"(mstatus_value)` means "load `mstatus_value` into that register first". `volatile` tells the compiler never to remove or move the line. You only need to read this form; the page's compiler is not RISC-V, so it cannot run it.

```quiz
A setup routine turns the master switch on in step 1 instead of step 5, while `mtvec` still holds 0. The timer is already asking. What can happen?

- [ ] Nothing bad: the CPU waits until `mtvec` is written before it takes any interrupt. :: The CPU never checks whether `mtvec` is ready. It loads whatever is there.
- [ ] The interrupt is taken later, at step 5, when the switch is turned on a second time. :: It is already on, and the timer is asking, so the interrupt can come right away.
- [ ] The assembler warns that `mtvec` is used before it is ever written, and it stops. :: The assembler does not follow values. It assembles the code, and the problem only shows when it runs.
- [x] The CPU jumps to address 0 instead of the handler and runs whatever code is there.

> With the master switch on, a pending and enabled interrupt is taken between the very next two instructions. The PC is loaded from `mtvec`, which is still 0. Address 0 is the board's reset address, not your handler: whatever code or data sits there runs, and the program is lost.
```

```quiz
Why does slide 23 clear every enable bit that is on (step 3) before setting the ones it wants, instead of just setting them?

- [ ] Setting a bit that is already 1 is illegal, so each bit must first be cleared. :: Setting a bit that is already 1 is fine; it just stays 1.
- [x] An old bit may be on for a device with no ISR, so nothing would clear its requests.
- [ ] `csrs` sets bits only where the old value is 0, so the bits must be cleared before it runs. :: `csrs` is an OR. It sets every bit that is 1 in the source, whatever was there.
- [ ] Clearing them makes the setup run faster, since the CPU then has fewer bits to compare. :: The AND gates work in parallel. The number of enabled bits does not change the speed.

> Some earlier code may have enabled a device. If its bit stays on, that device can interrupt, and your handler has no code to clear its request. Clearing everything first leaves only the devices you plan to handle.
```

## Step 5: Put it together: setup in the simulator

In RARS, the same steps use the user-mode copies: `ustatus` bit 0 is the master switch, so its mask is 1 (not 8), and `utvec` and `uie` stand for `mtvec` and `mie`. In `uie`, bit 0 enables the software interrupt.

The check below gives RARS a software interrupt that is already waiting, with its enable bit on and the master switch off. If your code turns the master switch on before `utvec` holds the handler's address, RARS takes the interrupt at once and stops with "Interrupt handler was not supplied, but interrupt enable was high". That is RARS's version of jumping to address 0.

```code
title: Install a handler safely
lang: riscv
hint: Press Check. The starter turns the master switch on before `utvec` is written.
hint: Master off with `csrci ustatus, 1`. Then `csrrw zero, utvec, a0`. Then master on with `csrsi ustatus, 1`.
hint: Three lines before `ret`: `csrci ustatus, 1`, `csrrw zero, utvec, a0`, `csrsi ustatus, 1`.
Write `setup(a0)`: `a0` holds the handler's address. Install it in `utvec` and turn the master switch on, in the safe order. `count_handler` is given; it counts how many times it ran.

~~~starter
.data
count: .word 0

.text
count_handler:            # given: counts interrupts
  addi sp, sp, -8
  sw   t0, 0(sp)
  sw   t1, 4(sp)
  la   t0, count
  lw   t1, 0(t0)
  addi t1, t1, 1
  sw   t1, 0(t0)
  lw   t1, 4(sp)
  lw   t0, 0(sp)
  addi sp, sp, 8
  uret

setup:
  csrsi ustatus, 1
  csrrw zero, utvec, a0
  ret
~~~
~~~check
case: utvec holds the handler, master switch on
  la a0, count_handler
  call setup
  csrr t0, utvec
  la t1, count_handler
  sub a1, t0, t1
  csrr a2, ustatus
expect a1 = 0
expect a2 = 1
case: an interrupt already waiting runs the handler once, after setup
  csrsi uie, 1
  csrsi uip, 1
  la a0, count_handler
  call setup
  la t0, count
  lw a1, 0(t0)
expect a1 = 1
~~~
~~~solution
.data
count: .word 0

.text
count_handler:            # given: counts interrupts
  addi sp, sp, -8
  sw   t0, 0(sp)
  sw   t1, 4(sp)
  la   t0, count
  lw   t1, 0(t0)
  addi t1, t1, 1
  sw   t1, 0(t0)
  lw   t1, 4(sp)
  lw   t0, 0(sp)
  addi sp, sp, 8
  uret

setup:
  csrci ustatus, 1          # 1. master off
  csrrw zero, utvec, a0     # 2. install the handler
  csrsi ustatus, 1          # 5. master on
  ret
~~~
```

Now all five steps of slide 23, with `a1` holding the `uie` bits to enable. The check leaves an old enable bit (0x10) on that your setup must clear, and leaves the master switch on with a software interrupt waiting but not yet enabled. If your code enables it before `utvec` is ready, RARS stops with the same error.

```code
title: All five steps
lang: riscv
hint: Press Check. The starter enables first and installs the handler last, and it never clears the old enable bit.
hint: Follow slide 23: master off, `utvec`, read `uie` into `t0` and clear those bits, set the bits in `a1`, master on.
hint: `csrci ustatus, 1`, `csrrw zero, utvec, a0`, `csrr t0, uie`, `csrrc zero, uie, t0`, `csrrs zero, uie, a1`, `csrsi ustatus, 1`, `ret`.
Write `setup_irqs(a0, a1)`: `a0` is the handler's address and `a1` the `uie` bits to enable (all others must end up 0). Use the slide-23 order.

~~~starter
.data
count: .word 0

.text
count_handler:            # given: counts interrupts
  addi sp, sp, -8
  sw   t0, 0(sp)
  sw   t1, 4(sp)
  la   t0, count
  lw   t1, 0(t0)
  addi t1, t1, 1
  sw   t1, 0(t0)
  lw   t1, 4(sp)
  lw   t0, 0(sp)
  addi sp, sp, 8
  uret

setup_irqs:
  csrrs zero, uie, a1
  csrsi ustatus, 1
  csrrw zero, utvec, a0
  ret
~~~
~~~check
case: old enable 0x10 cleared, uie = 0x1, master on
  li t0, 0x10
  csrrw zero, uie, t0
  la a0, count_handler
  li a1, 1
  call setup_irqs
  csrr a2, uie
  csrr a3, ustatus
expect a2 = 1
expect a3 = 1
case: master already on, interrupt waiting: handler runs once, after utvec is set
  csrsi ustatus, 1
  csrsi uip, 1
  la a0, count_handler
  li a1, 1
  call setup_irqs
  la t0, count
  lw a2, 0(t0)
expect a2 = 1
case: a1 = 0 enables nothing: the waiting interrupt stays waiting
  li t0, 0x11
  csrrw zero, uie, t0
  csrsi uip, 1
  la a0, count_handler
  li a1, 0
  call setup_irqs
  la t0, count
  lw a2, 0(t0)
  csrr a3, uie
expect a2 = 0
expect a3 = 0
~~~
~~~solution
.data
count: .word 0

.text
count_handler:            # given: counts interrupts
  addi sp, sp, -8
  sw   t0, 0(sp)
  sw   t1, 4(sp)
  la   t0, count
  lw   t1, 0(t0)
  addi t1, t1, 1
  sw   t1, 0(t0)
  lw   t1, 4(sp)
  lw   t0, 0(sp)
  addi sp, sp, 8
  uret

setup_irqs:
  csrci ustatus, 1          # 1. master off
  csrrw zero, utvec, a0     # 2. install the handler
  csrr  t0, uie             # 3. read what is enabled...
  csrrc zero, uie, t0       #    ...and clear it
  csrrs zero, uie, a1       # 4. enable the ones we want
  csrsi ustatus, 1          # 5. master on
  ret
~~~
```

## Recap

- `mip` says which devices are asking, `mie` which ones you allow, and `mstatus` bit 3 (MIE) is the master switch. An interrupt is taken only when all three agree: AND gates.
- `csrr` reads, `csrw` writes, `csrrw` swaps, and `csrs`/`csrc` (and `csrsi`/`csrci`) set or clear only the bits that are 1 in the mask.
- Bit `k` of `mie` enables IRQ `k`: timer 7 (0x80), KEY 18 (0x40000), software 3, interval timer 16.
- Safe order: master off, install `mtvec`, clear old enables, set new ones, master on last.
- In RARS: `ustatus` bit 0, `utvec`, `uie`, and the base forms `csrrw zero, X, t0`, `csrrs zero, X, t0` and `csrrc zero, X, t0`.
