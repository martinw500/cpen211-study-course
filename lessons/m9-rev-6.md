# Module 6 in brief: C, memory, devices and interrupts

The core ideas of Module 6 in a few minutes: C basics, pointers, how C becomes RISC-V, memory-mapped devices, timers, and interrupts. Each step links to the full lessons.

## Step 1: C from zero

- C is a thin layer over assembly: each line becomes a few RISC-V instructions. A program starts at `main`, and `return 0` from `main` means success ([Your first C program](#/m6-c-1)).
- A type says how many bytes a variable uses: `char` 1, `short` 2, `int` 4. `<stdint.h>` names like `uint8_t` and `uint32_t` fix the size ([Types and sizes](#/m6-c-2)).
- Unsigned arithmetic wraps. A cast to a smaller type keeps the low bits: `(uint8_t)300` is 44.
- `&& || !` work on whole true/false values; `& | ^ ~` work on every bit. Set bit n with `x | (1u << n)`, clear it with `x & ~(1u << n)` ([Operators, bits and shifts](#/m6-c-3)).
- Arguments are copies: a function that changes its parameter doesn't change the caller's variable ([Loops and functions](#/m6-c-4)).

```quiz
`flags` is a `uint8_t` holding `0b0000_0110`. Which line checks whether bit 2 is set?

- [ ] `if (flags && 4)`, because `&&` is the AND operator and 4 is the mask with only bit 2 set to 1. :: `&&` asks "are both nonzero?". `flags` is 6 and 4 is nonzero, so it's true no matter what bit 2 is.
- [x] `if (flags & 4)`, because `&` keeps only bit 2, and the result is nonzero exactly when that bit is 1.
- [ ] `if (flags == 4)`, because bit 2 by itself is worth 4, so comparing with 4 tests just that one bit. :: `==` compares every bit. `flags` is 6 (bits 1 and 2), so this is false even though bit 2 is set.
- [ ] `if (flags | 4)`, because OR with the mask picks out bit 2 and gives 1 if it is set and 0 if it isn't. :: OR *sets* bits. `flags | 4` is always at least 4, so the test is always true.

> AND with a mask keeps the masked bits and clears the rest. `6 & 4` = 4 (true); `2 & 4` = 0 (false). `&&` is logical and only looks at zero versus nonzero ([Operators, bits and shifts](#/m6-c-3)).
```

## Step 2: Arrays, strings and pointers

- `int a[5]` is five `int`s side by side. `a[i]` is at the address of `a[0]` + 4i. Nothing checks the index ([Arrays and strings](#/m6-ptr-1)).
- A string is a `char` array ending in the byte 0. `"CAT"` takes 4 bytes.
- `&x` is x's address. A pointer is a variable holding an address; `*p` is the value at that address ([Addresses and pointers](#/m6-ptr-2)).
- To let a function change your variable, pass its address and write through it: `bump(&n)` with `*p = *p + 1` ([Pointers as parameters](#/m6-ptr-3)).
- `p + 1` moves one *element*: 1 byte for `char *`, 4 bytes for `int *`. `a[i]` means `*(a + i)` ([Pointer arithmetic](#/m6-ptr-4)). A struct is fields side by side; `p->x` is `(*p).x` ([Structs and typedef](#/m6-ptr-5)).

```quiz
`int *p` holds the address `0x1000`. What address is `p + 3`?

- [ ] `0x1003`, because adding 3 to a pointer moves it forward by 3 bytes in memory, like adding to any number. :: Pointer arithmetic counts *elements*, not bytes. The compiler multiplies by the element size.
- [ ] `0x1030`, because pointers are in hex, so adding 3 shifts the address one hex digit to the left, as 3 × 16. :: Hex is only how the address is written. The step is the size of an `int`.
- [x] `0x100C`, because `p + 3` moves 3 `int`s along, and each `int` is 4 bytes: 0x1000 + 12.
- [ ] `0x1004`, because a pointer always steps by one word whatever number is added, and a word is 4 bytes. :: The number added matters: 3 elements of 4 bytes each is 12 bytes.

> `p + i` adds i × sizeof(element). For `int *` that is 4i, so 0x1000 + 12 = 0x100C. That is why `a[3]` and `*(a + 3)` are the same thing ([Pointer arithmetic](#/m6-ptr-4)).
```

## Step 3: How C becomes RISC-V

- A compiled `if` or loop branches on the opposite test, and the C type picks signed (`bge`) or unsigned (`bgeu`). `*p` is a `lw`, `*p = v` is a `sw` ([Compiled loops and pointers](#/m6-asm-1)).
- A compiled function saves `ra` and any `s` registers it uses in its stack frame. A local whose address is taken (`&x`, or an array) must live in the frame, because only memory has addresses ([Function calls as the compiler writes them](#/m6-asm-2)).
- The **memory map**: RAM, the pixel buffer and the devices (from 0xFF200000) share one address space. Globals are in .data/.bss, locals on the stack, `malloc` memory on the heap ([The memory map](#/m6-asm-3)).

```quiz
A function has a local `int x;` and calls `scanf("%d", &x)`. Where must the compiler keep `x`?

- [x] In the function's stack frame in memory, because `&x` asks for an address, and only memory has addresses.
- [ ] In a `t` register, because local variables always live in registers and are never put in memory. :: Locals usually do live in registers, but `&x` needs an address, and registers don't have one.
- [ ] In an `s` register, because `scanf` is a function call and an `s` register is safe across calls. :: An `s` register survives the call, but `scanf` needs to *write* to `x`, which takes an address.
- [ ] In the .data section, because any variable passed to a library function has to be a global in memory. :: The variable can stay local. It just has to be in memory, and the stack frame is memory.

> `scanf` gets `&x`, an address, and writes the number there. So `x` lives at some offset from `sp`, and after the call the compiler loads it back from there ([Function calls as the compiler writes them](#/m6-asm-2)).
```

## Step 4: Talking to devices

- A device register sits at an address. A store to the LED address loads the LED register; a load from the switch address reads the live switch wires. In C: `*LEDR = *SW;` ([Memory-mapped I/O](#/m6-io-1)).
- Device registers can change by themselves, so declare their pointers **`volatile`**: every read and write in the code really happens ([volatile](#/m6-io-2)).
- A store replaces all 32 bits, so to change part of a register: read, mask, OR, write back ([Keys and hex displays](#/m6-io-3)).
- The VGA pixel buffer is RAM the screen also reads: write a colour at an address and it appears ([Drawing on the VGA screen](#/m6-io-4)).
- A slow device (the UART) must be **polled**: loop until it says it has room, then store ([Polling](#/m6-io-5)).

```quiz
A polling loop waits for a key: `while ((*KEY & 1) == 0) { }`. `KEY` is declared `uint32_t *KEY` with **no** `volatile`. The key is pressed. What can happen?

- [ ] The loop exits normally, because the key's register changes in hardware and the loop sees the new value. :: Without `volatile` the compiler may read the register once, keep the value in a register, and never read it again.
- [x] The loop never exits: the compiler may load `*KEY` once and test that copy forever.
- [ ] The program crashes, because a pointer without `volatile` is not allowed to point at a device address. :: Any pointer can point at a device address. `volatile` changes how the compiler reads it, not whether it can.
- [ ] The loop exits a few seconds late, because without `volatile` the CPU caches the value and refreshes it slowly. :: It's the compiler, not a cache, that drops the reads. Once dropped they never come back.

> The compiler assumes ordinary memory only changes when the program writes it. A device register breaks that rule, and `volatile` tells the compiler so: "read me every time" ([volatile](#/m6-io-2)).
```

## Step 5: Timers

- A delay loop counts instructions, not time: a faster CPU or an optimising compiler changes it ([Delay loops and counting cycles](#/m6-time-1)).
- `mtime` is a 64-bit counter that adds 1 every 10 ns (100 MHz) from power-on. Read its two halves carefully so a roll-over can't tear the value ([The machine timer mtime](#/m6-time-2)).
- For steady steps, wait for a deadline and add the period to the *old* deadline: `while (time < next) {}` then `next += PERIOD` ([Steady time steps](#/m6-time-3)).
- An interval timer counts down from a start value and sets a TO flag at 0, which software must clear ([Interval timers](#/m6-time-4)).

```quiz
A game loop does its work, then waits a fixed 10 ms with a delay, and repeats. The work takes 2 to 5 ms, depending on what is on screen. What goes wrong over time?

- [ ] Nothing: the delay is always exactly 10 ms, so every step of the game lasts exactly 10 ms as well. :: Each step is work *plus* delay, so it lasts 12 to 15 ms, and that changes from step to step.
- [ ] The steps get shorter over time, because the delay loop speeds up as the CPU warms up and runs faster. :: The CPU clock doesn't speed up. The trouble is the varying work time added to every step.
- [x] Each step lasts 12 to 15 ms, varying with the work, so the game runs slow and unevenly. Waiting for a deadline (`next += PERIOD`) fixes it.
- [ ] The game freezes after `mtime` wraps around, because a delay can't be computed once the counter has wrapped. :: A 64-bit `mtime` at 100 MHz takes thousands of years to wrap. The uneven steps are the real issue.

> With a deadline, the wait absorbs the work time: a step with 5 ms of work waits 5 ms; one with 2 ms waits 8 ms. Adding the period to the old deadline (not to "now") also stops errors from adding up ([Steady time steps](#/m6-time-3)).
```

## Step 6: Exceptions and interrupts

- On an exception the hardware saves the PC in `mepc`, writes the reason in `mcause`, and jumps to the address in `mtvec`. The handler ends with `mret`, which jumps back to `mepc` ([Exceptions: traps and interrupts](#/m6-irq-1)).
- A **trap** comes from the running instruction (`ecall`, a bad load). An **interrupt** comes from a device (timer, key). `mcause` bit 31 says which.
- An interrupt is taken only when the device asks (`mip`), you allow it (`mie`), and the master switch (`mstatus` bit 3) is on ([Control registers](#/m6-irq-2)).
- The handler saves every register it touches, because they all belong to the interrupted program. For a trap, add 4 to `mepc` before `mret` ([The exception handler](#/m6-irq-3)).
- A timer ISR moves `mtimecmp` forward by one period ([Timer interrupts](#/m6-irq-4)). A key ISR clears the edge-capture bit it handled ([Key interrupts](#/m6-irq-5)).
- Data shared with an ISR must be `volatile`, and `count++` in main can lose an update if the ISR runs in the middle ([Sharing data with an interrupt](#/m6-irq-6)).

```quiz
Why does the handler add 4 to `mepc` after an `ecall` trap, but not after a timer interrupt?

- [ ] Because a timer interrupt saves PC + 4 in `mepc` by itself, while a trap saves the PC of the instruction. :: Both save the PC of an instruction. The difference is whether that instruction has run yet.
- [x] The `ecall` has already done its job, so returning to it would trap again forever. The interrupted instruction never ran, so it must run now.
- [ ] Because interrupts happen between clock edges and traps happen at edges, so the two save different addresses. :: Timing within the cycle isn't the point. It's whether the instruction at `mepc` still needs to run.
- [ ] Because `ecall` is a 64-bit instruction that takes 8 bytes, so the handler has to skip over its second half too. :: `ecall` is a normal 4-byte instruction. Adding 4 skips exactly one instruction.

> `mepc` holds the address of the instruction that was running. For an interrupt, that instruction was cut off before it finished, so `mret` must go back to it. For a trap, it *was* the cause; going back runs it again and traps again ([The exception handler](#/m6-irq-3)).
```

```quiz
`main` runs `count++;` and a timer ISR also runs `count++;`. Both are compiled to `lw`, `addi`, `sw`. How can one of the increments be lost?

- [ ] Two `sw` instructions can't run at the same time, so the second one is dropped by the memory as a conflict. :: The CPU runs one instruction at a time; nothing collides in memory. The ISR runs *between* main's instructions.
- [ ] The ISR's `count` is a separate copy from main's, so the ISR only ever changes its own variable. :: A global `count` is one place in memory for both. The problem is the order of the reads and writes.
- [ ] `volatile` is missing, and without it the ISR's `sw` is removed by the compiler entirely. :: `volatile` stops main from keeping a stale copy, but it doesn't make `lw, addi, sw` happen in one step.
- [x] If the interrupt comes after main's `lw` and before its `sw`, main writes back its old value + 1 and erases the ISR's change.

> Say count = 5. main loads 5. The ISR runs: 5 → 6, stored. main adds 1 to its 5 and stores 6. Two increments, but count went up by 1. Fix: turn interrupts off around main's `count++`, or let only one side write ([Sharing data with an interrupt](#/m6-irq-6)).
```

## Recap

- C types fix sizes; unsigned wraps; casts keep the low bits. `&` works on bits, `&&` on true/false.
- A pointer holds an address; `p + 1` moves one element. Pass `&x` to let a function change `x`.
- Compiled code is Module 5's patterns. A local whose address is taken lives on the stack.
- Devices are addresses. Declare their pointers `volatile`. Poll slow devices.
- Wait for deadlines, not fixed delays.
- Exceptions save `mepc` and `mcause` and jump to `mtvec`; `mret` returns. Traps add 4; interrupts don't. Shared data needs `volatile` and care with read-modify-write.
- Next: [Module 7 in brief](#/m9-rev-7).
