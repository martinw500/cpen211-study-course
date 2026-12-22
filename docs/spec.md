# CPEN 211 study course: design

Same site and lesson shape as the CPEN 221 course (`../../CPEN221/course`, spec in its `docs/superpowers/specs/`). Only the differences are written here.

## Who it's for

Martin, learning all of CPEN 211 from zero. His own lab files exist in `../lab*`, but assume he has done none of it: every lesson teaches from the ground up and never assumes a lab was done. How he learns best is in `../CLAUDE.md` (Teaching and Practice problems sections): the physical mechanism first, concrete traces with real values, concept questions rather than trivia, and distractors that are real misconceptions of similar length.

## Lesson shape

As in 221: `## Step N:` headings, a worked example before each check, at least 2 checks per step, code at least half of all checks, and a closing "Put it together" step. Each unit ends with a Course practice lesson built from official questions (see `docs/sources.md`), and each module ends with a Module review unit. Quality bar: `docs/teaching-rubric.md`.

## Code blocks

A ` ```code ` block takes `lang:` (`sv`, `riscv` or `c`; default `sv`). The runner is `app/runner.py`; run `python3 app/runner.py` for its self-check.

- **`lang: sv`** (iverilog -g2012). The student's code is one or more modules. The `~~~check` is the *body* of a testbench module: declare signals, instantiate the student's module, then `initial begin ... $finish; end`. Use `` `CHECK("name", got, expected) `` after a `#1` delay (it compares with `===`, so `x` fails), and `` `CHECK_TRUE("name", cond, "message") ``. For clocked designs, make the clock in the check (`always #5 clk = ~clk;`) and check after edges.
- **`lang: riscv`** (RARS, RV32). Default `mode: function`: the student writes labelled functions, and the check is a list of cases:
  ```
  case: sumto(5)
    li a0, 5
    call sumto
  expect a0 = 15
  ```
  Driver lines run in the check's own `main`, so the student must not use the label `main`. `mode: program`: the student writes a whole program starting at `main:`, and cases hold only `expect` lines. `expect out = text\n` checks what the program printed (RARS ecalls 1/4/11 or Linux `write` a7=64, `exit` a7=93/10). `expect exited = yes` (program mode) fails unless the program ended with an exit `ecall` rather than running off the end of its code. Each case gets 2 million instructions before it is stopped.
- **`lang: c`** (clang, C11, with AddressSanitizer and UBSan, so out-of-bounds and null pointers crash with a clear message). The student writes functions; the check is the body of `main`: `CHECK("name", expected, got)` for integers, `CHECK_STR`, `CHECK_TRUE("name", cond, "message")`. `mode: main` renames the student's `main` to `student_main` so the check can call it. Memory-mapped I/O can't run on a laptop, so teach it with a plain array standing in for the device registers.

There are no Gradle `exercise` blocks in 211. Bigger builds (an ALU, SimpleCPU) are code blocks with several modules in one editor.

## Modules

| # | Module | Lectures | DDCA | Labs |
| --- | --- | --- | --- | --- |
| 1 | Numbers, gates and transistors | L01-L02 | Ch1 | 1, 3 |
| 2 | Combinational logic and SystemVerilog | L03-L05, L07 (4B) | Ch2, Ch4.1-4.3 | 2, 4 |
| 3 | Sequential logic and FSMs | L06, L08, L09 | Ch3, Ch4.4-4.6 | 5, 6 |
| 4 | Digital building blocks | L07 (5A), L10, L11 | Ch5 | 4 |
| 5 | The stored-program computer and RISC-V assembly | L12-L15, L17 | Ch6 | 7, 8 |
| 6 | C, memory, devices and interrupts | L14B, L16, L18 | Ch6, Ch9, App. C | 9, 10 |
| 7 | Microarchitecture | L19-L21 | Ch7 | 11 |

Ids: `m1-*` ... `m7-*`, units as in 221 (`m2-sv-1`, `m3-fsm-2`, ...).

## Pipeline

Per module, as in 221 (`docs/pipeline/`, and the memory note on the cut-down pipeline): an outline with verified videos (Coding with John has nothing here; prefer well-known channels such as Ben Eater, Branch Education, Neso Academy, ...), then one writer per unit (two at a time) and one Opus reviewer (effort high) per unit, then `python3 tools/validate.py`. Commit when a module validates.

## Pictures (```figure blocks)

Never draw with text characters (`---[`, `+--`, `/\`, arrows made of dashes). Anything with a shape gets a real picture: circuits, transistors, waves, state machines, bit fields, memory maps, plots. Real tables (truth tables, traces) are markdown tables.

A `figure` block describes the picture in a few words and the site draws it. The first line is the type, the second is the caption (`-` for none), the rest is the picture. Inside a quiz or code block use `~~~figure`. Blue and thick means 1 or the path in use, grey means 0, dashed means not connected, red means a short circuit.

Prefer a picture the student can click: give a circuit `in` lines, or `step` lines to walk through it. If clicking would give away the answer to an exercise, leave the `in` lines out (or write `mos static`) and the picture stays still.

Check it with `node tools/figcheck.js lessons/<id>.md` (`tools/validate.py` runs this too): it draws the picture in many states and fails on a mistake. Then look at it in a browser.

### circuit: gates, muxes, registers, blocks

````
```figure
circuit
A half adder. Click a or b.
in a=1 b
s = XOR a b
c = AND a b {carry}
out s@sum c
```
````

- `in a=1 b` makes clickable inputs, with starting values. No `in` line: a still picture without values.
- `y = KIND inputs {text under it}`. Kinds: `NOT BUF AND OR NAND NOR XOR XNOR MUX2 MUX4 TRI SW WIRE REG`. `~a` puts a bubble on that pin. `MUX2 d0 d1 s`, `MUX4 d0 d1 d2 d3 s1 s0`, `TRI data enable`. `REG d` adds a Clock edge button. `WIRE` joins several outputs on one wire.
- `m = [register file / 32 x 32] rs1@A1 rs2@A2` is a plain box: two lines of text, and a pin name after `@`. Read several outputs as `m.RD1` and `m.RD2`.
- A name used before its line makes a feedback wire.
- `out y x@name_with_spaces` puts outputs on the right. `label y "text"` renames a wire or an input, and `label y ""` hides the name.
- `"text"` used as an input is a still label, and `"0"` or `"1"` a constant.
- `step a b | What happens here` lights those parts. Several `step` lines give Back and Next buttons.

````
```figure
circuit
From the PC to the instruction. Press Next.
pc = REG next {PC}
im = [instruction / memory] pc@A
next = [+ 4] pc
label next ""
out im@Instr
step pc | The PC holds the address.
step pc im | The address goes in and the instruction comes out.
step next | At the same time the adder works out PC + 4.
```
````

### mos: transistors

`|` is parallel, `&` is series, `#` names the transistor, `^` names the wire in between. `up n:` or `down p:` puts the wrong type there on purpose.

````
```figure
mos
A CMOS NAND. Click A or B.
Y = up A#P1|B#P2 ; down A#N1&B#N2
```
````

### states: state machines

`*` is the reset state and `/` the Moore output. Use `;` between arrows whose labels have commas. `B@1,0` places a state at a column and row, `-> A!` draws a short stub instead of a long arrow, and `note A | text` adds text shown in that state.

````
```figure
states
Two 1s in a row
A*/0 : w=0 -> A, w=1 -> B
B/0 : w=0 -> A, w=1 -> C
C/1 : w=0 -> A, w=1 -> C
```
````

### wave: timing diagrams

`0*5` is a 0 for 5 units and `[9]10` a bus value for 10. `axis first step unit`, `mark time text` and `shade from to text` are optional.

````
```figure
wave
q copies d at the edge
clk: 0*5 1*5 0*5 1*5
d: 0*3 1*17
q: x*5 1*15
axis 0 5 ns
mark 5 edge
```
````

### kmap: Karnaugh maps

`cols` and `rows` name the inputs, 1 or 2 each (`rows CD`, or `rows y1,y0` for longer names). The Gray-code order 00, 01, 11, 10 is added, or list your own after the names (`cols AB 10 00 01 11`). `name Y` writes the function's name in the corner. Then one line per row: `0 1 X`, `?` for a blank square, or any word (a minterm name). `circle rows cols | term | why` circles a group by row and column position (counting from 0); a range like `3-0` wraps around the edge. Circles come one at a time with Back and Next; `kmap all` starts with every circle drawn (use it for one circle, or when the question asks what a circle gives, with `?` as its term). In a question that asks for the circles, leave them out. `kmap zeros` circles the 0s instead (product of sums): each circle's term is a sum, and the terms are ANDed.

````
```figure
kmap
Corners are neighbours too
cols AB
rows CD
1 0 0 1
0 0 0 0
0 0 0 0
1 0 0 1
circle 3-0 3-0 | B'D' | All four corners: A and C change, B = 0 and D = 0 stay.
```
````

### fields, map, plot, bars

````
```figure
fields
An R-type instruction. Click a field.
31:25 funct7, 24:20 rs2, 19:15 rs1, 14:12 funct3, 11:7 rd, 6:0 op
value 0x40628533
```

```figure
map
The stack after a push. * highlights a row, ! colours a device, ~ makes a row tall.
0x1008 | old data | 
* 0x1004 | ra | sp points here
~ lower addresses | free |
```

```figure
plot
A buffer's output against its input
x 0 5 Vin V
y 0 5 Vout V
line 0,0 2,0 3,5 5,5
guide x 2 VIL
```

```figure
bars
Where the clock period goes
tpcq 0-50; tpd 50-450; tsetup 450-500
at 500 next edge
unit ps
```
````

`plot` takes several `line` rows: the slider follows the first (blue), the others are black. `fields` also takes rows instead of `value`: `srli: 0000000, shamt, ...`.

### Hand-made pictures

If no type fits, add one to `app/figures.js`: `init` (the starting state), `ctl` (buttons and sliders) and `draw(state)`. A lesson uses it by name in the same block. Today: `gates`, `cmos`, `mux`, `dff`, `fsm`, `setup`, `ripple`, `stack`, `memmap`, `mmio`, `datapath`, `pipeline`, `mosfet`, `lab1`, `tgate`, `tmux`, `memarr`, `crossing`, `crossnot`, `crossquiz`, `margin`, `hill`, `sevenseg`, `arraymul`.

The engine is `app/draw.js`. Its types are the functions in `DRAW`.
