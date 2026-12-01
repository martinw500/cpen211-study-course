# Buttons: waiting for the release

```video
DhdFOJ4l4E8 | Positive edge detector circuit and rising edge detector · VLSI-LEARNINGS · 6 min
```

By the end of this lesson you can make one button press cause exactly one action, however long the button is held: with "wait for release" states, and with an edge detector that turns a press into a one-cycle pulse.

The video builds the 2-flip-flop edge detector that Step 3 recalls. Watch it for the timing diagrams. The FSM ideas in this lesson are not in it.

## Step 1: A press lasts millions of cycles

A person presses a button for about 0.2 seconds. The DE10-Lite clock runs at 50 MHz, so one clock cycle is 20 ns. During one press the clock ticks 0.2 / 0.000000020 = **10,000,000** times. To the FSM, a press is not an event. It is a level, `btn = 1`, that it sees at ten million edges in a row.

Here is the obvious design for a light that toggles on each press. Two states, and every edge with `btn = 1` flips the light:

```systemverilog
OFF: if (btn) nextstate = ON;
ON:  if (btn) nextstate = OFF;
```

This lesson assumes a clean button: no bounce (recall [Clock signals, and why a button is a bad clock](#/m1-time-3)) and already in step with the clock. A real one needs a debouncer and a synchronizer in front, which [Metastability and synchronizers](#/m3-time-4) covers.

```code
title: The obvious toggle
lang: sv
hint: Press Check. The light never changes: every state stays where it is.
hint: The habit line keeps the state. Add an arrow in each state for `btn = 1`.
hint: `OFF: if (btn) nextstate = ON;` and `ON: if (btn) nextstate = OFF;`
Write the next-state arrows of `toggle_naive`: in each state, `btn = 1` moves to the other one. The check presses the button for exactly one clock cycle at a time.

~~~starter
module toggle_naive(input logic clk, reset, btn, output logic light);
  typedef enum logic {OFF, ON} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= OFF;
    else       state <= nextstate;

  always_comb begin
    nextstate = state;
    case (state)
      default: nextstate = OFF;
    endcase
  end

  assign light = (state == ON);
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, btn, light;
toggle_naive dut(.clk(clk), .reset(reset), .btn(btn), .light(light));
initial begin
  reset = 1; btn = 0;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: light", light, 1'b0)
  for (int p = 1; p <= 3; p++) begin
    btn = 1;
    @(posedge clk); #1 `CHECK($sformatf("1-cycle press %0d: light", p), light, (p % 2 == 1))
    btn = 0;
    repeat (2) @(posedge clk);
    #1 `CHECK($sformatf("after press %0d, released: light", p), light, (p % 2 == 1))
  end
  $finish;
end
~~~
~~~solution
module toggle_naive(input logic clk, reset, btn, output logic light);
  typedef enum logic {OFF, ON} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= OFF;
    else       state <= nextstate;

  always_comb begin
    nextstate = state;
    case (state)
      OFF:     if (btn) nextstate = ON;
      ON:      if (btn) nextstate = OFF;
      default: nextstate = OFF;
    endcase
  end

  assign light = (state == ON);
endmodule
~~~
```

It passes, because the check's presses last exactly one cycle. No finger is that fast.

```quiz
`toggle_naive` starts in OFF. A person presses the button just before edge 1 and holds it through edge 6. Type `light` just after each of edges 1 to 6 (6 bits).

= 101010
hint: At every edge where `btn = 1`, the state flips. The button is 1 at all six edges.
hint: Edge 1: OFF → ON. Edge 2: ON → OFF.

> The light flips at every edge: 1, 0, 1, 0, 1, 0. The FSM races between its two states the whole time the button is down, flipping 50 million times a second. When the finger lifts, the light ends up in whichever state the last edge left it: on for an odd number of cycles, off for an even number. To the person, that is a coin toss. Lab 5 names this problem: without extra states, "the FSM races between the two primary states while ENTER is pressed".
```

## Step 2: Wait for the release

The fix is to make the press and the release two separate events. After a press does its job, the machine goes to a **wait state** that ignores `btn = 1` and leaves only when `btn` goes back to 0.

The toggle light gets one wait state per primary state. Each bubble shows its name and the light:

```text
              btn=1                  btn=0
 reset ─> (OFF*/0) ─────> (GO_ON/1) ─────> (ON/1)
             ^              stays while       │
             │              btn=1             │ btn=1
             │     btn=0                      v
             └─────────────── (GO_OFF/0) <────┘
                              stays while btn=1
```

- OFF: a press goes to GO_ON, and the light turns on right away.
- GO_ON: the button is still down. Stay here, whatever happens, until `btn = 0`. Then go to ON.
- ON and GO_OFF mirror them.

Each state now has a self-loop for "nothing new happened". The Lab 5 habit `nextstate = state;` gives you all of those for free. You only write the four arrows that leave.

This is the core idea of Lab 5's FSM too: two primary states, plus "additional states ... to wait for the user to release ENTER".

```code
title: A toggle that waits for the release
lang: sv
hint: Four states, four leaving arrows. OFF and ON leave on `btn`; GO_ON and GO_OFF leave on `~btn`.
hint: The light is on in GO_ON and in ON.
hint: `OFF: if (btn) nextstate = GO_ON;` `GO_ON: if (~btn) nextstate = ON;` `ON: if (btn) nextstate = GO_OFF;` `GO_OFF: if (~btn) nextstate = OFF;` and `assign light = (state == GO_ON) | (state == ON);`
Finish `toggle_light` from the diagram. The check holds the button for 4, 3 and 1 cycles, and checks the light at every edge, held and released.

~~~starter
module toggle_light(input logic clk, reset, btn, output logic light);
  typedef enum logic [1:0] {OFF, GO_ON, ON, GO_OFF} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= OFF;
    else       state <= nextstate;

  always_comb begin
    nextstate = state;
    case (state)
      OFF:     if (btn) nextstate = ON;
      ON:      if (btn) nextstate = OFF;
      default: nextstate = OFF;
    endcase
  end

  assign light = (state == ON);
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, btn, light;
int holds [1:3] = '{4, 3, 1};
toggle_light dut(.clk(clk), .reset(reset), .btn(btn), .light(light));
initial begin
  reset = 1; btn = 0;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: light", light, 1'b0)
  for (int p = 1; p <= 3; p++) begin
    btn = 1;
    #1 `CHECK($sformatf("press %0d, button just went down, before the edge: light waits", p), light, (p % 2 == 0))
    for (int c = 1; c <= holds[p]; c++) begin
      @(posedge clk); #1 `CHECK($sformatf("press %0d, held, edge %0d: light", p, c), light, (p % 2 == 1))
    end
    btn = 0;
    #1 `CHECK($sformatf("press %0d, button just released, before the edge: light", p), light, (p % 2 == 1))
    for (int c = 1; c <= 3; c++) begin
      @(posedge clk); #1 `CHECK($sformatf("press %0d, released, edge %0d: light", p, c), light, (p % 2 == 1))
    end
  end
  $finish;
end
~~~
~~~solution
module toggle_light(input logic clk, reset, btn, output logic light);
  typedef enum logic [1:0] {OFF, GO_ON, ON, GO_OFF} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= OFF;
    else       state <= nextstate;

  always_comb begin
    nextstate = state;
    case (state)
      OFF:     if (btn)  nextstate = GO_ON;
      GO_ON:   if (~btn) nextstate = ON;
      ON:      if (btn)  nextstate = GO_OFF;
      GO_OFF:  if (~btn) nextstate = OFF;
      default: nextstate = OFF;
    endcase
  end

  assign light = (state == GO_ON) | (state == ON);
endmodule
~~~
```

The check held each input for several cycles and expected the light to stay put. That is Lab 5's held-input test from [Moore and Mealy in code, and testing an FSM](#/m3-hdl-2). This machine should pass it, because it moves only when `btn` changes.

```quiz
A student saves a state by dropping GO_ON: OFF goes straight to ON on `btn = 1`, and ON goes to GO_OFF on `btn = 1`. Starting from OFF, what does a long press do?

- [ ] It turns the light on, like before: GO_ON was only there for neatness. :: Follow the edges with `btn = 1`. ON has an arrow for `btn = 1` too, and it is taken at the very next edge.
- [x] The light is on for one cycle, then GO_OFF turns it off until release.
- [ ] It races between ON and GO_OFF for as long as the button is held down. :: GO_OFF stays put while `btn = 1`, so the race stops there. It just stops in the wrong place.
- [ ] The light comes on at the release, when the machine leaves GO_OFF. :: GO_OFF leads to OFF, light off. The press is lost.

> Edge 1: OFF → ON, light on. Edge 2: the button is still down, so ON → GO_OFF, light off. Then it waits in GO_OFF until release and goes to OFF. The light flashed for 20 ns and the press did nothing visible. Each primary state needs its own wait state, so that the arrow taken on the press can't be followed by the other primary state's press arrow.
```

## Step 3: A one-cycle pulse per press

Sometimes you don't want a state per action. You want a signal that says "a press just happened" for exactly one clock cycle, which other logic can use as an enable.

From DDCA Question 3.5 (the textbook has a solution): "Design an edge detector circuit. The output should go HIGH for one cycle after the input makes a 0 → 1 transition."

The textbook's answer is a Moore machine with three states:

```text
               a=1             a=1
 reset ─> (S0*/0) ────> (S1/1) ────> (S2/0) ──┐ a=1
           │ ^ ^           │ a=0       │ ^    │
           └─┘ └───────────┘           │ └────┘
           a=0 ^                       │ a=0
               └───────────────────────┘
```

S0 is "input low". S1 is "just rose": the output is 1, for one cycle only, since from S1 the next edge always leaves. S2 is "still high": the wait-for-release state, with the output back to 0. (The textbook's solution prints the equations S'1 = A·S1 and Q = S1, which don't match its own table. The row 01 with A = 1 goes to 10, so S'1 = A·(S1 + S0), and Q is 1 only in S1 = 01, so Q = S0 with code 11 unused. With names in the code you don't need equations at all.)

```code
title: From DDCA Question 3.5
lang: sv
hint: S0 leaves on `a = 1`. S1 always leaves: to S2 if `a` is still 1, to S0 if not. S2 leaves on `a = 0`.
hint: Only S1 outputs 1: `assign q = (state == S1);`
hint: `S0: if (a) nextstate = S1;` `S1: if (a) nextstate = S2; else nextstate = S0;` `S2: if (~a) nextstate = S0;`
Write `edge_moore`: `q` is 1 for exactly one cycle after `a` goes from 0 to 1, however long `a` stays 1. After reset, count `a` as having been 0.

~~~starter
module edge_moore(input logic clk, reset, a, output logic q);
  typedef enum logic [1:0] {S0, S1, S2} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= S0;
    else       state <= nextstate;

  always_comb begin
    nextstate = state;
    case (state)
      default: nextstate = S0;
    endcase
  end

  assign q = a;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic reset, a, q;
logic [1:12] as = 12'b101110011010;
logic [1:12] qs = 12'b101000010010;
edge_moore dut(.clk(clk), .reset(reset), .a(a), .q(q));
initial begin
  reset = 1; a = 0;
  @(posedge clk); #1 reset = 0;
  `CHECK("after reset: q", q, 1'b0)
  for (int i = 1; i <= 12; i++) begin
    a = as[i];
    #1 `CHECK($sformatf("cycle %0d, a just changed to %b: q must wait for the edge", i, as[i]), q, (i == 1) ? 1'b0 : qs[i-1])
    @(posedge clk); #1 `CHECK($sformatf("edge %0d (a=%b): q", i, as[i]), q, qs[i])
  end
  $finish;
end
~~~
~~~solution
module edge_moore(input logic clk, reset, a, output logic q);
  typedef enum logic [1:0] {S0, S1, S2} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (reset) state <= S0;
    else       state <= nextstate;

  always_comb begin
    nextstate = state;
    case (state)
      S0:      if (a) nextstate = S1;
      S1:      if (a) nextstate = S2;
               else   nextstate = S0;
      S2:      if (~a) nextstate = S0;
      default: nextstate = S0;
    endcase
  end

  assign q = (state == S1);
endmodule
~~~
```

You already know the shortcut. [Moore and Mealy machines](#/m3-fsm-4) built the Mealy rising-edge detector: one flip-flop `prev` holds last cycle's input, and `pulse = btn & ~prev`. It needs two states instead of three. But it is a Mealy output: it is 1 *during* the cycle the input rises, a cycle earlier than the Moore `q`, and it comes straight from the input through a gate.

When is the shortcut enough? When `btn` already comes from a flip-flop on the same clock (after a synchronizer, say) and the pulse only feeds clocked logic, such as a counter's enable. Then only its value at the edge matters. When the pulse must be glitch-free, for example because it leaves the chip, use the Moore version: its output comes straight from flip-flops.

```quiz
`a` goes from 0 to 1 just after edge 3 and stays 1. When is the Moore `q` high, and when is the Mealy `pulse = a & ~prev` high?

- [ ] Both are high from edge 4 to edge 5: they are the same detector. :: They detect the same thing, but the Mealy one reads `a` directly, so it doesn't wait for an edge.
- [x] `pulse` from when `a` rises until edge 4; `q` from edge 4 to edge 5.
- [ ] `q` from when `a` rises until edge 4; `pulse` from edge 4 to edge 5. :: It's the other way round. The Moore output must wait for the state to change at an edge.
- [ ] `pulse` stays high as long as `a` is high; `q` is high for one cycle. :: At edge 4 `prev` becomes 1, so `a & ~prev` falls to 0.

> `pulse` is 1 as soon as `a` = 1 and `prev` (still 0) disagree, until edge 4 copies `a` into `prev`. The Moore machine sees `a = 1` at edge 4, enters S1, and holds `q = 1` until edge 5. Same detection, one cycle apart, as in Moore and Mealy machines.
```

## Step 4: Active-low keys

The DE10-Lite's KEY buttons are **active-low**: a pull-up resistor holds the pin at 1, and pressing the key connects it to ground, so the pin reads **0 while pressed** ([Enable and reset](#/m3-reg-3)). The course names such signals with a trailing `n`: `keyn` means "key, active-low". The edge to look for is now 1 → 0, and every `if (btn)` becomes `if (~keyn)`, read "if the key is pressed".

Lab 6 states the goal for a keypad: "Holding a key down should result in a single keypress, not several keypresses." A key machine often gives two outputs: a one-cycle `press` that something counts or stores, and a level `down` that is 1 for the whole time the key is held.

```text
                 key pressed         key pressed
 reset ─> (UP*/press=0,down=0) ───> (HIT/1,1) ───> (HELD/0,1) ──┐ still pressed
                ^   ^                  │ released      │ ^      │
                │   └──────────────────┘               │ └──────┘
                └──────────────────────────────────────┘ released
```

This has the same shape as Question 3.5's machine. `resetn` is active-low too, so the register tests `if (~resetn)`.

```code
title: One press per key, active-low
lang: sv
hint: "Pressed" is `~keyn`. UP leaves when the key is pressed. HIT always leaves. HELD leaves when the key is released (`keyn` is 1).
hint: Reset is active-low: `if (~resetn) state <= UP;`. Outputs: `press` in HIT only, `down` in HIT and HELD.
hint: `UP: if (~keyn) nextstate = HIT;` `HIT: if (~keyn) nextstate = HELD; else nextstate = UP;` `HELD: if (keyn) nextstate = UP;`
Write `key_press`. Inputs `keyn` and `resetn` are both active-low. `press` is 1 for one cycle per press; `down` is 1 while the key is held.

~~~starter
module key_press(input logic clk, resetn, keyn, output logic press, down);
  typedef enum logic [1:0] {UP, HIT, HELD} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (resetn) state <= UP;
    else        state <= nextstate;

  always_comb begin
    nextstate = state;
    case (state)
      default: nextstate = UP;
    endcase
  end

  assign press = ~keyn;
  assign down  = ~keyn;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic resetn, keyn, press, down;
logic [1:12] ks = 12'b100010110011;
logic [1:12] ps = 12'b010001001000;
logic [1:12] ds = 12'b011101001100;
key_press dut(.clk(clk), .resetn(resetn), .keyn(keyn), .press(press), .down(down));
initial begin
  resetn = 0; keyn = 1;
  @(posedge clk); #1 resetn = 1;
  `CHECK("after reset: press", press, 1'b0)
  `CHECK("after reset: down", down, 1'b0)
  for (int i = 1; i <= 12; i++) begin
    keyn = ks[i];
    @(posedge clk); #1
    `CHECK($sformatf("edge %0d (keyn=%b): press", i, ks[i]), press, ps[i])
    `CHECK($sformatf("edge %0d (keyn=%b): down", i, ks[i]), down, ds[i])
  end
  keyn = 0;
  @(posedge clk); #1 resetn = 0;
  @(posedge clk); #1 `CHECK("resetn=0 while the key is held: back in UP, down", down, 1'b0)
  $finish;
end
~~~
~~~solution
module key_press(input logic clk, resetn, keyn, output logic press, down);
  typedef enum logic [1:0] {UP, HIT, HELD} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (~resetn) state <= UP;
    else         state <= nextstate;

  always_comb begin
    nextstate = state;
    case (state)
      UP:      if (~keyn) nextstate = HIT;
      HIT:     if (~keyn) nextstate = HELD;
               else       nextstate = UP;
      HELD:    if (keyn)  nextstate = UP;
      default: nextstate = UP;
    endcase
  end

  assign press = (state == HIT);
  assign down  = (state == HIT) | (state == HELD);
endmodule
~~~
```

```quiz
After reset, `keyn` is 1, 0, 0, 0, 1, 0, 1, 1 at edges 1 to 8. Type `press` just after each edge (8 bits).

= 01000100
hint: `keyn = 0` means pressed. The first press is seen at edge 2.
hint: The second press lasts only one edge (edge 6). It still counts.

> States after each edge: UP, HIT, HELD, HELD, UP, HIT, UP, UP. `press` is 1 only in HIT: 01000100. The three-edge press and the one-edge press both give exactly one pulse. If you read `keyn = 0` as "not pressed", you would get pulses at edges 5 and 7 instead, on the releases.
```

## Step 5: Put it together

Some devices act when you **let go** of a button, not when you press it. A phone's power button, for example, waits for the release so that a long hold can mean something else. Build a light that toggles on the release of an active-low key:

```text
           key pressed                key released
 reset ─> (OFF*/0) ───> (OFF_DOWN/0) ───────────> (ON/1)
             ^                                      │ key pressed
             │          key released                v
             └──────────────────────── (ON_DOWN/1) <┘
```

While the key is held, the light keeps its old value. It changes at the first edge after the release. Each "_DOWN" state is a wait state, as in Step 2, but now the change happens on the way out of it instead of on the way in.

```code
title: Toggle on release
lang: sv
hint: OFF and ON leave when the key is pressed (`~keyn`). OFF_DOWN and ON_DOWN leave when it is released (`keyn`).
hint: The light is on in ON and in ON_DOWN. Reset is active-low.
hint: `OFF: if (~keyn) nextstate = OFF_DOWN;` `OFF_DOWN: if (keyn) nextstate = ON;` `ON: if (~keyn) nextstate = ON_DOWN;` `ON_DOWN: if (keyn) nextstate = OFF;`
Write `release_toggle` with all three blocks. `keyn` and `resetn` are active-low. The check holds the key for 3, 1 and 5 cycles and watches the light at every edge.

~~~starter
module release_toggle(input logic clk, resetn, keyn, output logic light);
  // your FSM here
  assign light = 1'b0;
endmodule
~~~
~~~check
logic clk = 0; always #5 clk = ~clk;
logic resetn, keyn, light;
int holds [1:3] = '{3, 1, 5};
release_toggle dut(.clk(clk), .resetn(resetn), .keyn(keyn), .light(light));
initial begin
  resetn = 0; keyn = 1;
  @(posedge clk); #1 resetn = 1;
  `CHECK("after reset: light", light, 1'b0)
  for (int p = 1; p <= 3; p++) begin
    keyn = 0;
    for (int c = 1; c <= holds[p]; c++) begin
      @(posedge clk); #1 `CHECK($sformatf("press %0d, held, edge %0d: light keeps its old value", p, c), light, (p % 2 == 0))
    end
    keyn = 1;
    for (int c = 1; c <= 3; c++) begin
      @(posedge clk); #1 `CHECK($sformatf("press %0d, released, edge %0d: light", p, c), light, (p % 2 == 1))
    end
  end
  resetn = 0;
  @(posedge clk); #1 `CHECK("resetn=0: light", light, 1'b0)
  $finish;
end
~~~
~~~solution
module release_toggle(input logic clk, resetn, keyn, output logic light);
  typedef enum logic [1:0] {OFF, OFF_DOWN, ON, ON_DOWN} statetype;
  statetype state, nextstate;

  always_ff @(posedge clk)
    if (~resetn) state <= OFF;
    else         state <= nextstate;

  always_comb begin
    nextstate = state;
    case (state)
      OFF:      if (~keyn) nextstate = OFF_DOWN;
      OFF_DOWN: if (keyn)  nextstate = ON;
      ON:       if (~keyn) nextstate = ON_DOWN;
      ON_DOWN:  if (keyn)  nextstate = OFF;
      default:  nextstate = OFF;
    endcase
  end

  assign light = (state == ON) | (state == ON_DOWN);
endmodule
~~~
```

```quiz
A student writes OFF's arrow as `if (keyn) nextstate = OFF_DOWN;`, forgetting that the key is active-low. Everything else is right. Nobody touches the key. What does the light do?

- [ ] Nothing: with no press there is no edge, so the machine stays in OFF. :: An FSM doesn't wait for an edge on the key. At every clock edge it tests `keyn`, which is 1 with nobody touching it.
- [x] It turns on by itself two edges after reset, and stays on.
- [ ] It toggles at every clock edge, like the racing toggle in Step 1. :: Only OFF's arrow is wrong. ON still waits for a real press (`~keyn`), so it stops there.
- [ ] It stays off, but the first real press turns it on and off at once. :: It never gets to wait for a press: OFF leaves at the first edge.

> With the key untouched, `keyn = 1`. Edge 1: OFF sees `keyn`, goes to OFF_DOWN. Edge 2: OFF_DOWN sees `keyn = 1`, a "release", and goes to ON. ON correctly waits for `~keyn`, so the light stays on. One missing `~` on an active-low signal turns "no press" into "press".
```

## Recap

- At 50 MHz one press lasts millions of clock cycles. An FSM that acts on `btn = 1` races between its states for as long as the button is held.
- Wait-for-release states fix it: after acting, go to a state that leaves only when the button goes back to 0. With `nextstate = state;` first, you write only the leaving arrows.
- DDCA Question 3.5's Moore edge detector (S0 low, S1 just rose with output 1, S2 still high) gives a glitch-free one-cycle pulse per press, one cycle after the rise. The Mealy `btn & ~prev` gives it a cycle earlier, straight from the input.
- Active-low keys read 0 while pressed: test them with `~keyn`, and look for 1 → 0. One missing `~` turns "no press" into "press".
- A machine can act on the press (on the way into the wait state) or on the release (on the way out of it).
