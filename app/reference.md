## Numbers
- Binary columns are worth 1, 2, 4, 8, 16, ... from the right: `1011` = 8 + 2 + 1 = 11
- One hex digit is 4 bits: 0 `0000`, 1 `0001`, 2 `0010`, 3 `0011`, 4 `0100`, 5 `0101`, 6 `0110`, 7 `0111`, 8 `1000`, 9 `1001`, A `1010`, B `1011`, C `1100`, D `1101`, E `1110`, F `1111`
- `0x3B` = `0011 1011` = 3 × 16 + 11 = 59
- N bits: unsigned 0 to 2^N − 1; two's complement −2^(N−1) to 2^(N−1) − 1 (4 bits: −8 to 7; 8 bits: −128 to 127; 32 bits: about ±2.1 billion)
- Two's complement: the top column is negative. `1011` = −8 + 2 + 1 = −5
- Negate: invert every bit, then add 1. a − b = a + ~b + 1
- Sign extension copies the top bit: `1011` → `1111 1011` (still −5). Zero extension pads with 0s
- Unsigned overflow: a carry out of the top bit. Signed overflow: both inputs have the same sign and the result's sign differs
- 2^10 = 1024 ≈ a thousand (K), 2^20 ≈ a million (M), 2^30 ≈ a billion (G). 2^8 = 256, 2^16 = 65,536
- Byte = 8 bits. Word = 32 bits (4 bytes) in this course
- ASCII: `'0'` = 0x30, `'A'` = 0x41, `'a'` = 0x61, space = 0x20, newline `'\n'` = 0x0A
- Fixed point U4.4: 4 whole bits, 4 fraction bits; the bus holds a count of sixteenths
- Float (32-bit): 1 sign bit, 8 exponent bits stored as E + 127, 23 fraction bits; value = ±1.fraction × 2^E (the leading 1 is not stored). Exponent all 0s with fraction 0 is zero; exponent all 1s is infinity (fraction 0) or NaN

## Gates and Boolean algebra
- AND: 1 only if every input is 1. OR: 1 if any input is 1. XOR: 1 if the inputs differ (many inputs: odd parity). NAND, NOR, XNOR are those followed by NOT
- N inputs → 2^N truth-table rows
- Notation: `AB` AND, `A + B` OR, `A'` NOT
- `B + B = B`, `B · B = B`, `B + 1 = 1`, `B · 0 = 0`, `B + B' = 1`, `B · B' = 0`, `B + BC = B`
- Combining: `PA + PA' = P`
- De Morgan: `(AB)' = A' + B'` and `(A + B)' = A'B'`
- Sum of products: OR one AND term (minterm) for each row where the output is 1. Product of sums: one OR term per 0 row
- K-map: rows and columns in Gray order 00, 01, 11, 10; edges wrap. Circle groups of 1, 2, 4, 8 ones, as big as possible; inputs that change inside a circle drop out. Circle a don't care (X) only if it makes a circle bigger
- Mux: N inputs need log2(N) select bits. Decoder: N inputs turn on one of 2^N outputs (one-hot)
- CMOS: nMOS closes when its gate is 1 (good 0, pull-down network); pMOS closes when its gate is 0 (good 1, pull-up). Series = AND, parallel = OR; the pull-up is the pull-down with series and parallel swapped. One CMOS stage always inverts
- Noise margins: NMH = VOH − VIH, NML = VIL − VOL

## SystemVerilog: modules and wires
- `module and2(input logic a, b, output logic y); assign y = a & b; endmodule`
- `logic [7:0] d;` an 8-bit bus, bits 7 to 0. `d[3]` one bit, `d[7:4]` the top four
- Numbers: `4'b1010`, `8'hFF`, `12'd100` (width'base value). `'0` all zeros, `'1` all ones. `1'bz` floating, `x` unknown
- Bitwise: `~a`, `a & b`, `a | b`, `a ^ b`, `~(a ^ b)` (XNOR)
- Reduction: `&a` AND of all bits, `|a` OR of all bits, `^a` parity
- Compare: `==`, `!=`, `<`, `>=` (1-bit result). Math: `+`, `-`, `*`
- Shifts: `<<`, `>>` (fill with 0); `$signed(a) >>> 2` fills with the sign bit
- Mux: `assign y = s ? d1 : d0;`
- Concatenate: `{a, b}`; repeat: `{4{a}}`; sign-extend a byte: `{{24{b[7]}}, b}`
- Tristate: `assign y = en ? a : 1'bz;`
- Every `assign` runs all the time, in parallel; order doesn't matter. Every wire has exactly one driver
- Instance with named ports: `mux2 m1(.d0(a), .d1(b), .s(sel), .y(out));`
- Parameter: `module mux2 #(parameter WIDTH = 8)(input logic [WIDTH-1:0] d0, d1, input logic s, output logic [WIDTH-1:0] y);` and `mux2 #(12) m(...)` makes a 12-bit copy

## SystemVerilog: always_comb and case
- `always_comb` = combinational logic written as statements with `=`. Lines run in order; the last value set wins
- `if` / `else` becomes a mux
- Avoid latches: every output gets a value on every path. Set defaults first, give every `if` an `else`, every `case` a `default`
- Template: `always_comb begin y = 0; if (a) y = b; end`
- `case (sel) 2'b00: y = a; 2'b01: y = b; default: y = 0; endcase`
- `casez`: `?` matches either bit; the first matching line wins (priority)
- Several statements under one `if` or case label need `begin ... end`

## SystemVerilog: flip-flops and registers
- Flip-flop / register: `always_ff @(posedge clk) q <= d;`
- Synchronous reset and enable: `always_ff @(posedge clk) if (reset) q <= 0; else if (en) q <= d;`
- The course avoids asynchronous reset (`@(posedge clk, posedge reset)`)
- Rule: `<=` in `always_ff`, `=` in `always_comb`. `<=` reads every right side first (old values), then all update together
- Never AND the clock and never use a counter bit as a clock; use a one-cycle `tick` as an enable
- Counter: `q <= q + 1;` Load: `else if (load) q <= d;`
- Shift register: `q <= {q[2:0], din};`
- Bit k of a counter toggles every 2^k cycles
- RAM: `logic [31:0] RAM[63:0]; assign rd = RAM[a]; always_ff @(posedge clk) if (we) RAM[a] <= wd;`
- Load a ROM or test file: `$readmemh("file.dat", RAM);` / `$readmemb(...)`

## SystemVerilog: FSM template
- Three blocks: state register, next-state logic, output logic
- `typedef enum logic [1:0] {S0, S1, S2} statetype;` then `statetype state, nextstate;`
- `always_ff @(posedge clk) if (reset) state <= S0; else state <= nextstate;`
- `always_comb begin nextstate = state; case (state) S0: if (a) nextstate = S1; S1: nextstate = S2; S2: nextstate = S0; default: nextstate = S0; endcase end`
- Moore output: `assign y = (state == S2);` (state only). Mealy: `assign y = (state == S1) & a;` (state and inputs)
- N states need k flip-flops with 2^k ≥ N
- Buttons: act once, then wait in a state that leaves only when the button is released

## SystemVerilog: testbenches
- A testbench is a module with no ports: `module tb(); ... endmodule`
- Clock: `logic clk = 0; always #5 clk = ~clk;` (period 10)
- `initial begin a = 0; b = 1; #10; if (y !== 1'b1) $display("FAIL y=%b", y); $finish; end`
- Compare with `!==` / `===`: they also catch `x` and `z` (`==` gives `x` on unknowns)
- `#10` waits 10 time units. `@(posedge clk);` waits for the next rising edge
- `$display("%b %d %h", a, b, c);` binary, decimal, hex; `%t` with `$time`
- `$sformatf(...)` builds a string; `$finish` ends the run; `$countones(x)`
- Test vectors: `$readmemb("tests.tv", vectors);` then apply one row per clock

## Timing and power
- Propagation delay tpd: longest path (critical path). Contamination delay tcd: shortest path
- Setup: Tc ≥ tpcq + tpd + tsetup. Max clock f = 1 / Tc
- Hold: tccq + tcd > thold (no Tc in it: fix with buffers on short paths, not a slower clock)
- With clock skew: Tc ≥ tpcq + tpd + tsetup + tskew and tccq + tcd > thold + tskew
- Synchronizer: two flip-flops in a row for an input not tied to the clock (metastability)
- Ring oscillator of N inverters: period T = 2 × N × t
- Dynamic power P = ½ × a × C × VDD² × f
- Ripple-carry adder delay: N × t_FA
- f = 1 / T: 50 MHz → 20 ns; 100 MHz → 10 ns

## ALU and flags
- Full adder: sum = a ^ b ^ cin; cout = majority of a, b, cin
- Subtract with the same adder: invert b and set carry in to 1
- N = top bit of the result, Z = result is 0, C = carry out, V = signed overflow
- After A − B: C = 1 means no borrow (A ≥ B unsigned). Signed A < B is N XOR V
- SLT puts 1 or 0 in the result for "A < B?"
- Multiply N × N bits gives a 2N-bit product
- Logical right shift fills 0s; arithmetic right shift fills sign bits (signed ÷ 2^n, rounding down)

## RISC-V registers
- `x0` `zero` always 0 (writes are ignored)
- `x1` `ra` return address
- `x2` `sp` stack pointer (stack grows down)
- `x3` `gp`, `x4` `tp`
- `x5`–`x7` `t0`–`t2`, `x28`–`x31` `t3`–`t6` temporaries (a call may change them)
- `x8`–`x9` `s0`–`s1`, `x18`–`x27` `s2`–`s11` saved (a function must give them back unchanged)
- `x10`–`x17` `a0`–`a7` arguments; `a0` (and `a1`) the return value
- 32 registers of 32 bits each; the PC is separate

## RISC-V instructions
- `add rd, rs1, rs2` / `sub rd, rs1, rs2`
- `addi rd, rs1, imm` imm is −2048 to 2047 (there is no `subi`: add a negative)
- `mul rd, rs1, rs2` low 32 bits; `mulh` high 32 bits (signed); `div` / `divu` round toward zero; `rem` / `remu` remainder
- `and`, `or`, `xor` / `andi`, `ori`, `xori` bit by bit
- `sll`, `srl`, `sra` / `slli`, `srli`, `srai` shift left, right with 0s, right copying the sign (amount 0–31)
- `slt rd, rs1, rs2` rd = 1 if rs1 < rs2 signed, else 0; `sltu` unsigned; `slti`, `sltiu` with a constant
- `lui rd, imm` rd = imm << 12 (sets the top 20 bits); `auipc rd, imm` rd = PC + (imm << 12)
- `lw rd, off(rs1)` load word from rs1 + off (address a multiple of 4)
- `sw rs2, off(rs1)` store word: the **value comes first**, then the address
- `lb` / `lbu` load a byte, sign-extended / zero-extended; `lh` / `lhu` halfword; `sb`, `sh` store the low byte / halfword
- `beq`, `bne` / `blt`, `bge` (signed) / `bltu`, `bgeu` (unsigned): `beq rs1, rs2, label`
- `jal rd, label` rd = PC + 4, then jump; `jalr rd, off(rs1)` jump to rs1 + off
- `ecall` system call; `mret` return from an exception handler
- CSRs: `csrrw rd, csr, rs` / `csrrs` / `csrrc` (see Interrupts)

## Pseudoinstructions
The assembler turns these into real instructions.

- `li rd, n` load a number (`addi`, or `lui` + `addi` for big ones)
- `la rd, label` load an address (`auipc` + `addi`)
- `mv rd, rs` = `addi rd, rs, 0`
- `not rd, rs` = `xori rd, rs, -1`; `neg rd, rs` = `sub rd, zero, rs`
- `nop` = `addi zero, zero, 0`
- `j label` = `jal zero, label`; `jr rs` = `jalr zero, 0(rs)`
- `call f` = `jal ra, f` (far: `auipc` + `jalr`); `ret` = `jalr zero, 0(ra)`
- `beqz rs, L` / `bnez` / `bltz` / `bgez` / `blez` / `bgtz` compare with zero
- `bgt a, b, L` = `blt b, a, L`; `ble a, b, L` = `bge b, a, L` (also `bgtu`, `bleu`)
- `seqz rd, rs` = `sltiu rd, rs, 1`; `snez rd, rs` = `sltu rd, zero, rs`
- Big constant by hand: `lui` gets the top 20 bits, `addi` the low 12. If bit 11 is 1, `addi` adds a negative, so add 1 to the `lui` part

## Programs and directives
- `.text` instructions follow; `.data` values follow
- `.word 1, 2, 3` 32-bit values; `.half` 16-bit; `.byte` 8-bit
- `.asciz "Hi"` a string with a 0 byte at the end; `.ascii` without the 0; `.string` same as `.asciz`
- `.space 40` 40 bytes of zeros; `.align 2` move to a multiple of 4
- `.equ LEDR_BASE, 0xFF200000` a named constant (costs nothing at run time)
- `.global _start` then `_start:` the first instruction (RARS starts at the top of `.text`, but the servers need `_start`)
- Labels end with `:` and name an address; comments start with `#`
- Arrays: element i of a word array is at base + 4 × i. Walk a string with `lbu` until the 0 byte
- `if`: branch **over** the body on the opposite condition. `if/else`: a `j` past the else part at the end of the then part
- Loop: test at the top and branch out; `j` back at the bottom

## System calls (ecall)
Put the call number in `a7`, the arguments in `a0`–`a2`, then `ecall`.

- `write` (64): `a0` = 1 (the screen), `a1` = address, `a2` = byte count. Returns the count in `a0`, so set `a0` again before the next print
- `exit` (93): `a0` = exit code
- RARS also has: 1 print the integer in `a0`, 4 print the string at `a0`, 11 print the char in `a0`, 10 exit
- Template: `li a0, 1` · `la a1, msg` · `li a2, 3` · `li a7, 64` · `ecall` · `li a0, 0` · `li a7, 93` · `ecall`, with `msg: .asciz "Hi\n"` in `.data`

## Functions and the stack
- Call: `call f` (saves PC + 4 in `ra`). Return: `ret`. Arguments in `a0`–`a7`, result in `a0`
- A function may change `t` and `a` registers; it must restore `s0`–`s11` and `sp`
- A value you need after a call goes in an `s` register (saved first) or on the stack
- A function that calls another must save `ra` first
- Push: `addi sp, sp, -4` then `sw t0, 0(sp)`. Pop: `lw t0, 0(sp)` then `addi sp, sp, 4`
- Prologue: `addi sp, sp, -8` · `sw ra, 4(sp)` · `sw s0, 0(sp)`
- Epilogue: `lw s0, 0(sp)` · `lw ra, 4(sp)` · `addi sp, sp, 8` · `ret`
- Recursion: same rules, plus a base case that returns without calling

## Machine code
Every instruction is one 32-bit word. Bits 6:0 (opcode) give the format.

- R: funct7 [31:25] · rs2 [24:20] · rs1 [19:15] · funct3 [14:12] · rd [11:7] · op [6:0]
- I: imm[11:0] [31:20] · rs1 · funct3 · rd · op
- S: imm[11:5] [31:25] · rs2 · rs1 · funct3 · imm[4:0] [11:7] · op
- B: imm[12|10:5] [31:25] · rs2 · rs1 · funct3 · imm[4:1|11] [11:7] · op (offset from the branch's own address; bit 0 is always 0, not stored)
- U: imm[31:12] [31:12] · rd · op
- J: imm[20|10:1|11|19:12] [31:12] · rd · op
- The sign bit of every immediate is instruction bit 31
- Opcodes: R `0110011` (0x33), I arithmetic `0010011` (0x13), loads `0000011` (0x03), S `0100011` (0x23), B `1100011` (0x63), `jal` `1101111` (0x6F), `jalr` `1100111` (0x67), `lui` `0110111` (0x37), `auipc` `0010111` (0x17), `ecall`/CSR `1110011` (0x73)
- funct3 (R and I arithmetic): add/sub 000, sll 001, slt 010, sltu 011, xor 100, srl/sra 101, or 110, and 111. `sub` and `sra` have funct7 `0100000`; the rest `0000000`
- funct3 loads: lb 000, lh 001, lw 010, lbu 100, lhu 101. Stores: sb 000, sh 001, sw 010
- funct3 branches: beq 000, bne 001, blt 100, bge 101, bltu 110, bgeu 111
- `mul` family: funct7 `0000001`; funct3 mul 000, mulh 001, div 100, divu 101, rem 110, remu 111

## C: types and operators
- `char` 1 byte, `short` 2, `int` 4, `long` 4 on RV32, `long long` 8, pointers 4 on RV32
- `#include <stdint.h>`: `uint8_t`, `int8_t`, `uint16_t`, `uint32_t`, `int32_t`, `uint64_t` fix the size
- Unsigned arithmetic wraps. A cast keeps the low bits: `(uint8_t)300` is 44
- `7 / 2` is 3 (integer division drops the fraction); `7 % 2` is 1
- Bits: `&`, `|`, `^`, `~`, `<<`, `>>`. True/false: `&&`, `||`, `!` (0 is false, anything else true)
- Set bit n: `x |= 1u << n`. Clear: `x &= ~(1u << n)`. Flip: `x ^= 1u << n`. Test: `(x >> n) & 1u`
- A field: `(x >> k) & mask`. Change part of a register: read, mask, OR, write back
- `x++`, `x += 3`, `c ? a : b`
- `if`, `else`, `while`, `for (int i = 0; i < n; i++)`, `do { } while ();`, `switch` (each `case` needs `break`), `break`, `continue`
- `#define PERIOD 100000000` a named constant
- Arguments are copies: changing a parameter doesn't change the caller's variable
- `int main(void) { ... return 0; }` the program starts at `main`

## C: pointers, arrays, strings
- `&x` is the address of `x`. `int *p = &x;` `*p` is the value at that address; `*p = 5;` stores there
- Let a function change your variable: `void bump(int *p) { *p = *p + 1; }` called as `bump(&n);`
- `p + 1` moves one element: 1 byte for `char *`, 4 for `int *`. `a[i]` is `*(a + i)`
- `int a[5] = {1, 2, 3};` the rest are 0. `a[i]` is at `&a[0]` + 4i. Nothing checks the index
- `sizeof(a) / sizeof(a[0])` the number of elements (only where `a` is the array itself)
- Passing an array to a function passes a pointer to its first element
- A string is a `char` array ending in the byte 0 (`'\0'`): `char s[] = "CAT";` is 4 bytes
- Walk a string: `for (int i = 0; s[i] != '\0'; i++)`
- `typedef struct { int x, y; } point;` then `point p; p.x = 3;` and with a pointer `pp->x` (= `(*pp).x`)
- A number as an address: `volatile uint32_t *const LEDR = (volatile uint32_t *) 0xFF200000;` then `*LEDR = *SW;`
- `volatile`: every read and write really happens. Use it for device registers and data shared with an interrupt
- Globals live in .data/.bss, locals on the stack, `malloc` memory on the heap

## C: printf
`#include <stdio.h>`

- `printf("%d\n", n);` signed decimal
- `%u` unsigned, `%x` hex, `%08x` hex padded to 8 digits, `%c` a char, `%s` a string, `%p` a pointer
- `%llu` for `uint64_t` (`unsigned long long`), `%lld` signed
- `\n` newline, `\t` tab, `%%` a percent sign

## DE10-Lite devices
- SDRAM `0x00000000`–`0x03FFFFFF`; pixel buffer `0x08000000`–`0x0800FFFF`; character buffer `0x09000000`–`0x09001FFF`; devices from `0xFF200000`
- `0xFF200000` LEDR: 10 LEDs in bits 9-0 (write)
- `0xFF200020` HEX3-HEX0: HEX0 bits 6-0, HEX1 14-8, HEX2 22-16, HEX3 30-24; bit s = segment s, 1 = on. `0xFF200030` HEX5-HEX4
- `0xFF200040` SW: 10 switches in bits 9-0 (read)
- `0xFF200050` KEY data: bit 1 KEY1, bit 0 KEY0, pressed = 1
- `0xFF200058` KEY interruptmask (1 = may interrupt); `0xFF20005C` edgecapture (1 = pressed since cleared; write 1 to clear)
- `0xFF200060` GPIO JP1 data; `0xFF200064` direction (1 = output)
- `0xFF201000` JTAG UART data: bits 7-0 char, bit 15 RVALID, bits 31-16 RAVAIL. `0xFF201004` control: bits 31-16 WSPACE (room to send; poll until > 0)
- `0xFF202000` interval timer 1, `0xFF202020` timer 2 (see Timers)
- `0xFF202100` / `0xFF202104` `mtime` low / high; `0xFF202108` / `0xFF20210C` `mtimecmp` low / high; `0xFF202110` `msip`
- VGA pixel address = `0x08000000 + 512 * y + 2 * x`
- On the course pages the devices aren't there: `.data` words or a `fake_io` array stand in for them

## Timers
- `mtime`: 64-bit, +1 every 10 ns (100 MHz) from power-on. 1 second = 100,000,000 ticks
- Reading `mtime` takes two loads; reread if the high half changed. Writing: low = 0 first, then high, then low
- Steady steps: `while (time < next) { }` then `next += PERIOD;` (add to the old deadline, not to the current time)
- A delay loop counts instructions, not time
- Interval timer (`0xFF202000`): +0x00 status (bit 1 RUN, bit 0 TO), +0x04 control (bit 3 STOP, 2 START, 1 CONT, 0 ITO), +0x08 / +0x0C start value low / high 16 bits, +0x10 / +0x14 snapshot low / high
- The interval timer counts down to 0, sets TO and reloads; TO stays 1 until software clears it (write to status)

## Interrupts and CSRs
- On an exception: `mepc` = the PC, `mcause` = the reason, then jump to `mtvec`. `mret` jumps back to `mepc`
- `mcause` bit 31 = 1 means interrupt (from a device), 0 means trap (from the instruction)
- `0x80000007` machine timer, `0x80000012` KEY (IRQ 18), `0x80000003` software (`msip`), `0x0000000B` `ecall` (trap 11)
- Taken only if the device asks (`mip` bit), you allow it (`mie` bit) and the master is on (`mstatus` bit 3, MIE)
- `mie` / `mip` bits: 7 timer, 18 KEY, 3 software
- `csrr t0, mie` read; `csrw mtvec, t0` write; `csrs mie, t0` set bits; `csrc mie, t0` clear bits; `csrsi mstatus, 0x8` / `csrci` with a constant 0–31; `csrrw t1, mtvec, t0` swap
- RARS writes `csrw` / `csrs` / `csrc` operands in the opposite order, so course page code uses `csrrw zero, utvec, t0`, `csrrs zero, uie, t0`, `csrrc zero, uie, t0`
- Setup: set `mtvec` to the handler · enable the device (KEY interruptmask, or set `mtimecmp`) · set its `mie` bit · `csrsi mstatus, 0x8`
- Handler: save every register it touches · read `mcause` · run the right ISR · for a trap add 4 to `mepc` · restore · `mret`
- Timer ISR: move `mtimecmp` forward one period. KEY ISR: clear the edgecapture bit it handled
- Data shared with an ISR: `volatile`, and `count++` in main can lose an update if the ISR runs in the middle

## Processors and performance
- Execution time = instructions × CPI × Tc
- Single-cycle: CPI 1; Tc fits the slowest instruction (`lw`, 750 ps with the course's delays)
- Multicycle: `lw` 5 cycles, `sw` and R-type 4, `beq` 3; Tc 375 ps, average CPI about 4.12
- Pipeline stages: Fetch, Decode, Execute, Memory, Writeback. n instructions take 5 + n − 1 cycles with no stalls; Tc is the slowest stage (350 ps)
- Forwarding sends Memory or Writeback results back to the ALU inputs
- `lw` followed by an instruction that uses its result: stall 1 cycle
- Branch decided in Execute; a taken branch flushes 2 instructions (2 cycles)
- Pipelined CPI about 1.23
- Control: main decoder (opcode → mux selects, write enables, ALUOp); ALU decoder (ALUOp, funct3, funct7b5, op5 → ALUControl). PCSrc = (Branch AND Zero) OR Jump
- Signals carry their stage letter: `RdE`, `ALUResultM`, `ResultW`
