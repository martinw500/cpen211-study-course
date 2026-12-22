// Pictures made for this course, shown by name in a ```figure block. The drawing tools, and the pictures a
// lesson can describe itself (circuit, mos, states, wave, fields, map, plot, bars), are in draw.js.
// Each entry: init (its state), ctl (buttons and sliders), draw(state) -> { h, svg, note }, optional act(state, key).
// Single-cycle datapath wires: [name, points...]
const DP = {
  pcnext: ["46,180", "62,180"], pc: ["82,180", "110,180"], pcdown: ["95,180", "95,315"], pc4in: ["95,315", "95,335", "120,335"],
  instr: ["180,180", "200,180"], a1: ["200,180", "200,150", "240,150"], a2: ["200,180", "240,180"], a3: ["200,180", "200,210", "240,210"],
  extin: ["200,180", "200,290", "240,290"], op: ["200,180", "200,47", "240,47"],
  rd1: ["330,150", "440,150"], rd2: ["330,190", "350,190"], rd2mux: ["350,190", "390,190"], rd2wd: ["350,190", "350,250", "522,250", "522,232", "540,232"],
  imm: ["310,290", "365,290"], immalu: ["365,290", "365,220", "390,220"], immtgt: ["365,290", "365,337", "430,337"],
  srcb: ["405,205", "440,205"], alu: ["490,175", "515,175"], alumem: ["515,175", "540,175"], alures: ["515,175", "515,128", "640,128", "640,162", "660,162"],
  memrd: ["610,192", "660,192"], result: ["675,192", "695,192", "695,402", "225,402", "225,237", "240,237"],
  pc4: ["160,345", "175,345", "175,370"], pc4pc: ["175,370", "20,370", "20,165", "30,165"], pc4res: ["175,370", "645,370", "645,220", "660,220"],
  pctgt: ["95,315", "430,315"], target: ["470,326", "485,326", "485,386", "8,386", "8,195", "30,195"], zero: ["490,150", "505,150", "505,104"],
};
const FETCH = [["pc", "instr", "op"], "<b>Fetch.</b> The PC holds 0x10. Instruction memory puts the 32 bits stored at 0x10 on the wire. The opcode goes up to the control unit, which sets every mux and write enable."];
const PLUS4 = [["pcdown", "pc4in", "pc4", "pc4pc", "pcnext"], "<b>Meanwhile,</b> the small adder makes PC + 4 = 0x14. PCSrc = 0 picks it, so at the next clock edge the PC becomes 0x14."];
const TARGET = ["pcdown", "pctgt", "immtgt", "target", "pcnext"];
const INSTR = {
  "lw x6, 8(x9)": { c: "1 00 1 0 01 0 add", steps: [FETCH,
    [["a1", "rd1", "extin", "imm", "immalu", "srcb"], "<b>Read.</b> rs1 picks x9, which holds 0x1000. The extend unit turns the offset bits into the number 8. ALUSrc = 1 picks the 8, not a register."],
    [["alu", "alumem"], "<b>ALU.</b> 0x1000 + 8 = 0x1008. That's the address."],
    [["memrd", "result", "a3"], "<b>Memory, then write back.</b> Data memory reads the 42 stored at 0x1008. ResultSrc = 01 picks it. RegWrite = 1, so x6 becomes 42 at the next clock edge."], PLUS4] },
  "sw x6, 8(x9)": { c: "0 01 1 1 xx 0 add", steps: [FETCH,
    [["a1", "a2", "rd1", "rd2", "extin", "imm", "immalu", "srcb"], "<b>Read.</b> Two registers this time: x9 (0x1000, for the address) and x6 (42, the data). ALUSrc = 1 picks the offset 8."],
    [["alu", "alumem", "rd2wd"], "<b>ALU and store.</b> Address = 0x1000 + 8 = 0x1008. x6's 42 goes around the ALU to the memory's WD input. MemWrite = 1, so it's stored at the next clock edge. RegWrite = 0: no register changes."], PLUS4] },
  "add x6, x7, x8": { c: "1 xx 0 0 00 0 add", steps: [FETCH,
    [["a1", "a2", "rd1", "rd2", "rd2mux", "srcb"], "<b>Read.</b> x7 holds 5 and x8 holds 3. ALUSrc = 0 picks the register, not an immediate."],
    [["alu", "alures", "result", "a3"], "<b>ALU, then write back.</b> 5 + 3 = 8. The answer goes <b>past</b> data memory. ResultSrc = 00 picks it, and x6 becomes 8 at the next clock edge."], PLUS4] },
  "beq x7, x8, +16": { c: "0 10 0 0 xx 1 sub", steps: [FETCH,
    [["a1", "a2", "rd1", "rd2", "rd2mux", "srcb", "extin", "imm"], "<b>Read.</b> x7 and x8 both hold 5. The extend unit makes the branch offset, 16."],
    [["zero"], "<b>ALU compares by subtracting.</b> 5 − 5 = 0, so Zero = 1: they're equal. Nothing gets written (RegWrite = 0, MemWrite = 0)."],
    [TARGET, "<b>Branch taken.</b> The second adder makes 0x10 + 16 = 0x20. Branch AND Zero = 1, so PCSrc = 1 picks it and the PC becomes 0x20."]] },
  "jal x1, +12": { c: "1 11 x 0 10 0 x", steps: [FETCH,
    [["extin", "imm", ...TARGET], "<b>Jump.</b> Target = 0x10 + 12 = 0x1C. Jump = 1 makes PCSrc = 1, so the PC becomes 0x1C."],
    [["pc4in", "pc4", "pc4res", "result", "a3"], "<b>Save the way back.</b> ResultSrc = 10 picks PC + 4 = 0x14, and x1 (ra) gets it. The ALU and data memory aren't used."]] },
};

// Pipeline rows: one letter per cycle. Lower case = waiting in that stage, x = thrown away. fwd: [fromRow, toRow, cycle].
const PIPE = {
  "No hazards": { rows: [["add s1, s2, s3", "FDEMW"], ["sub t0, t1, t2", " FDEMW"], ["or  t3, t4, t5", "  FDEMW"], ["and t6, a0, a1", "   FDEMW"]], fwd: [],
    note: "Nothing depends on anything. 4 instructions take 4 + 4 = 8 cycles." },
  "Forwarding": { rows: [["add s1, s2, s3", "FDEMW"], ["sub t0, s1, t1", " FDEMW"], ["or  t2, s1, t3", "  FDEMW"], ["and t4, s1, t5", "   FDEMW"]], fwd: [[0, 1, 4], [0, 2, 5]],
    note: "s1 isn't in the register file until cycle 5. So in cycle 4 its value goes straight from the add's M stage to the sub's ALU, and in cycle 5 from W to the or's ALU. The and reads it normally. Still 8 cycles: no time lost." },
  "lw then use": { rows: [["lw  s1, 0(s0)", "FDEMW"], ["add s2, s1, t0", " FDdEMW"], ["or  s3, t1, t2", "  FfDEMW"]], fwd: [[0, 1, 5]],
    note: "The loaded value only comes out of memory at the end of cycle 4, too late for an ALU that starts in cycle 4. So the add waits in D for one cycle, and the or waits behind it. Then the value is forwarded from W. 3 + 4 + 1 stall = 8 cycles." },
  "Branch taken": { rows: [["beq t0, t1, L", "FDEMW"], ["(next one)", " FDx"], ["(one after)", "  Fx"], ["L: add s1, ...", "   FDEMW"]], fwd: [],
    note: "The beq is decided in its E stage, cycle 3. By then two wrong instructions are already in the pipeline. They're thrown away (flushed), and the right one is fetched in cycle 4. Cost: 2 cycles." },
};
const STAGE = { F: "is fetched", D: "reads registers", E: "uses the ALU", M: "is in the memory stage", W: "writes back", d: "waits (stall)", f: "waits (stall)", x: "is thrown away" };

const STK_CODE = ["addi sp, sp, -8", "sw   ra, 4(sp)", "sw   s0, 0(sp)", "li   s0, 99", "call g", "lw   s0, 0(sp)", "lw   ra, 4(sp)", "addi sp, sp, 8", "ret"];
// after running the first n lines: [sp, ra, s0, word at 0xFFC, word at 0xFF8, note]
const STK = [
  [0x1000, "main", 7, "?", "?", "main has just called f. ra holds the way back to main, and s0 holds main's 7. f must give both back unchanged."],
  [0xFF8, "main", 7, "?", "?", "sp moves down 8 bytes. That's all \"making room\" is: two empty words now belong to f."],
  [0xFF8, "main", 7, "main", "?", "ra is copied into memory at sp + 4, so it's safe."],
  [0xFF8, "main", 7, "main", 7, "main's s0 is copied into memory at sp + 0."],
  [0xFF8, "main", 99, "main", 7, "Now f can use s0 for its own work."],
  [0xFF8, "f", 99, "main", 7, "call g put a <b>new</b> return address in ra (back into f). The way back to main is gone from ra, but the copy on the stack survived. g has run and returned here."],
  [0xFF8, "f", 7, "main", 7, "main's 7 is loaded back into s0."],
  [0xFF8, "main", 7, "main", 7, "The way back to main is loaded back into ra."],
  [0x1000, "main", 7, "main", 7, "sp goes back up. The old words are still sitting in memory, but below sp nothing counts."],
  [0x1000, "main", 7, "main", 7, "ret jumps to the address in ra: main. main sees its s0 and sp exactly as it left them."],
];

const FSM = { S0: { p: [90, 250], saw: "nothing yet", go: ["S0", "S1"] }, S1: { p: [250, 250], saw: "saw 1", go: ["S2", "S1"] }, S2: { p: [410, 250], saw: "saw 10", go: ["S0", "S3"] }, S3: { p: [570, 250], saw: "saw 101", go: ["S2", "S1"] } };
const FSM_ARROWS = {  // from + input: [path, label x, label y]
  S00: ["M72,223 C50,175 112,170 104,220", 80, 178], S01: ["M120,250 H216", 168, 242], S11: ["M232,223 C210,175 272,170 264,220", 240, 178], S10: ["M280,250 H376", 328, 242],
  S21: ["M440,250 H536", 488, 242], S20: ["M398,278 C340,345 160,345 106,282", 252, 345], S30: ["M552,225 C525,180 455,180 430,220", 490, 183], S31: ["M562,280 C520,395 310,395 260,283", 410, 383],
};

const D_LOW = "000000011111100000011111", D_HIGH = "000001011000010100111010";
function wave(y, vals, cls) {  // 24 slots of 24 px from x = 80
  let p = [];
  vals.forEach((v, i) => p.push(`${80 + i * 24},${y - v * 26}`, `${104 + i * 24},${y - v * 26}`));
  return line(cls, ...p);
}

Object.assign(FIGS, {
  gates: {
    init: { A: 1, B: 0 }, label: "Six logic gates sharing inputs A and B",
    draw: ({ A, B }) => {
      const g = [["AND", A & B, "and"], ["OR", A | B, "or"], ["XOR", A ^ B, "xor"], ["NAND", 1 - (A & B), "and", 1], ["NOR", 1 - (A | B), "or", 1], ["XNOR", 1 - (A ^ B), "xor", 1]];
      return { h: 250, svg: txt(60, 62, "A") + bit(60, 88, "A", A) + txt(60, 152, "B") + bit(60, 178, "B", B) + g.map(([n, y, s, inv], i) => {
        const x = 190 + (i % 3) * 170, t = 45 + (i > 2) * 115, e = x + (s === "and" ? 40 : 42) + (inv ? 12 : 0);
        return wire(A, `${x - 32},${t + 11}`, `${x + (s === "and" ? 0 : 5)},${t + 11}`) + wire(B, `${x - 32},${t + 29}`, `${x + (s === "and" ? 0 : 5)},${t + 29}`)
          + txt(x - 40, t + 16, "A", "sm") + txt(x - 40, t + 34, "B", "sm") + wire(y, `${e},${t + 20}`, `${e + 26},${t + 20}`)
          + GATE[s === "and" ? "and" : "or"](x, t) + (s === "xor" ? `<path class="gt" style="fill:none" d="M${x - 7},${t} q12,20 0,40"/>` : "")
          + (inv ? `<circle class="bub" cx="${e - 6}" cy="${t + 20}" r="5.5"/>` : "") + txt(e + 36, t + 25, y, y ? "onT" : "mut") + txt(x + 20, t + 62, n);
      }).join(""), note: A & B ? "Both 1: AND and OR give 1. XOR gives 0, because the inputs are the same." : A | B ? "Inputs differ: XOR gives 1. AND gives 0, because it needs both." : "Both 0: only the gates with a bubble (NOT) on the output give 1." };
    } },

  cmos: {
    init: { gate: "NOT", A: 0, B: 1 }, label: "Transistors inside a CMOS gate", ctl: [{ k: "gate", opts: ["NOT", "NAND", "NOR"] }],
    draw: ({ gate, A, B }) => {
      const two = gate !== "NOT", Y = gate === "NOT" ? 1 - A : gate === "NAND" ? 1 - (A & B) : 1 - (A | B), up = v => v ? Y : 1;
      let s = "", cx = 250, yy;
      const rail = `<line class="rail on" x1="130" x2="390" y1="30" y2="30"/>${txt(120, 35, "VDD (1)", "", "end")}<line class="rail off" x1="130" x2="390" y1="370" y2="370"/>${txt(120, 375, "GND (0)", "", "end")}`;
      if (gate === "NOT") {
        yy = 200;
        s = wire(1, "250,30", "250,65") + transistor(250, 100, "p", "A", A, 1, Y) + wire(Y, "250,135", "250,265") + transistor(250, 300, "n", "A", A, Y, 0) + wire(0, "250,335", "250,370");
      } else if (gate === "NAND") {
        const mid = B ? 0 : A ? Y : null; yy = 180;
        s = [[180, "A", A], [330, "B", B]].map(([x, n, v]) => wire(1, `${x},30`, `${x},65`) + transistor(x, 100, "p", n, v, 1, Y) + wire(Y, `${x},135`, `${x},155`)).join("")
          + wire(Y, "180,155", "330,155") + wire(Y, "250,155", "250,210") + transistor(250, 245, "n", "A", A, Y, mid) + transistor(250, 315, "n", "B", B, mid, 0) + wire(0, "250,350", "250,370");
      } else {
        const mid = !A ? 1 : !B ? Y : null; yy = 215;
        s = wire(1, "250,30", "250,50") + transistor(250, 85, "p", "A", A, 1, mid) + transistor(250, 155, "p", "B", B, mid, Y) + wire(Y, "250,190", "250,240") + wire(Y, "180,240", "330,240")
          + [[180, "A", A], [330, "B", B]].map(([x, n, v]) => wire(Y, `${x},240`, `${x},265`) + transistor(x, 300, "n", n, v, Y, 0) + wire(0, `${x},335`, `${x},370`)).join("");
      }
      s += wire(Y, `250,${yy}`, `425,${yy}`) + dot(250, yy, Y) + txt(435, yy + 6, `Y = ${Y}`, Y ? "big onT" : "big", "start");
      s += txt(20, 170, "A", "", "start") + bit(50, 165, "A", A) + (two ? txt(20, 225, "B", "", "start") + bit(50, 220, "B", B) : "");
      const rows = two ? [[0, 0], [0, 1], [1, 0], [1, 1]] : [[0], [1]];
      s += txt(600, 62, two ? "A  B   Y" : "A   Y", "mono") + rows.map(([a, b], i) => {
        const y = gate === "NOT" ? 1 - a : gate === "NAND" ? 1 - (a & b) : 1 - (a | b), cur = a === A && (!two || b === B);
        return (cur ? `<rect class="cur" x="550" y="${75 + i * 28}" width="100" height="26" rx="4"/>` : "") + txt(600, 94 + i * 28, two ? `${a}  ${b}   ${y}` : `${a}   ${y}`, "mono");
      }).join("");
      const note = gate === "NOT" ? (A ? "A = 1 closes the bottom switch and opens the top one. Y is joined to GND, so Y = 0." : "A = 0 closes the top switch and opens the bottom one. Y is joined to VDD, so Y = 1.")
        : gate === "NAND" ? (Y ? "The bottom two are in series, and at least one is open, so there's no path down. A closed pMOS on top joins Y to VDD: Y = 1." : "Both bottom switches are closed, so the path to GND is complete. Both top ones are open. Y = 0.")
        : (Y ? "Both top switches are closed, so the path to VDD is complete. Both bottom ones are open. Y = 1." : "At least one bottom switch is closed, so Y is joined to GND: Y = 0. The top path is in series, so one open switch breaks it.");
      return { h: 390, svg: rail + s, note };
    } },

  mux: {
    init: { d0: 0, d1: 1, s: 1 }, label: "A 2:1 multiplexer as a switch",
    draw: ({ d0, d1, s }) => {
      const y = s ? d1 : d0;
      return { h: 210, svg: txt(130, 55, "d0") + bit(165, 50, "d0", d0) + txt(130, 115, "d1") + bit(165, 110, "d1", d1) + wire(d0, "180,50", "290,50") + wire(d1, "180,110", "290,110")
        + `<path class="bx" d="M290,20 L370,45 V115 L290,140 z"/>` + txt(303, 55, "0", "sm") + txt(303, 115, "1", "sm") + wire(y, s ? "312,110" : "312,50", "370,80", "450,80") + txt(465, 86, `y = ${y}`, y ? "big onT" : "big", "start")
        + wire(s, "330,170", "330,128") + bit(330, 182, "s", s) + txt(305, 187, "s", "", "end"), note: `s = ${s} connects d${s} to the output, so y = ${y}. Flip d${1 - s} and nothing happens: it isn't connected.` };
    } },

  dff: {
    init: { d: "D wiggles while CLK is high", wav: [...D_HIGH].map(Number) }, label: "Waveforms of a latch and a flip-flop", ctl: [{ k: "d", opts: ["D wiggles while CLK is high", "D changes while CLK is low"] }],
    act: (s, k) => { if (k === "d") s.wav = [...(s.d.includes("low") ? D_LOW : D_HIGH)].map(Number); else if (k.startsWith("w")) { s.wav[+k.slice(1)] ^= 1; s.d = ""; } },
    draw: ({ wav }) => {
      const clk = wav.map((_, i) => +(i % 6 > 2)), lat = [], ff = [];
      wav.forEach((d, i) => { lat.push(clk[i] ? d : lat[i - 1] ?? 0); ff.push(i % 6 === 3 ? wav[i - 1] : ff[i - 1] ?? 0); });
      const edges = [3, 9, 15, 21];
      return { h: 285, svg: wav.map((_, i) => clk[i] ? `<rect class="hi" x="${80 + i * 24}" y="20" width="24.5" height="240"/>` : "").join("")
        + edges.map(i => `<line class="edge" x1="${80 + i * 24}" x2="${80 + i * 24}" y1="12" y2="262"/>` + txt(80 + i * 24, 278, "edge", "sm")).join("")
        + [["CLK", 60], ["D", 120], ["latch Q", 185], ["flip-flop Q", 248]].map(([t, y]) => txt(72, y - 8, t, "sm", "end")).join("")
        + wave(60, clk, "ink") + wave(120, wav, "ink") + wave(185, lat, "r2s") + wave(248, ff, "on")
        + wav.map((_, i) => `<rect class="hit" data-bit="w${i}" x="${80 + i * 24}" y="84" width="24" height="46"/>`).join("")
        + edges.map(i => dot(80 + i * 24, 120 - wav[i - 1] * 26, 1)).join(""),
        note: "Click anywhere on D to change it. Shaded = CLK is 1. The <b>latch</b> copies every wiggle of D while CLK is 1. The <b>flip-flop</b> only looks at the blue dots, the value of D just before each rising edge." };
    } },

  fsm: {
    init: { X: 1, S: "S0", log: "" }, label: "A state machine that detects 101", ctl: [{ act: "clk", text: "Clock edge" }, { act: "rst", text: "Reset" }],
    act: (s, k) => { if (k === "clk") { s.S = FSM[s.S].go[s.X]; s.log = (s.log + s.X).slice(-12); } if (k === "rst") { s.S = "S0"; s.log = ""; } },
    draw: ({ X, S, log }) => {
      const nxt = FSM[S].go[X], out = +(S === "S3");
      let s = txt(45, 34, "input") + bit(45, 62, "X", X, "input") + arrow("ink", "62,62", "112,62") + box(115, 35, 120, 54, "next-state logic") + arrow("ink", "235,62", "302,62") + txt(268, 52, nxt, "onT")
        + box(305, 35, 110, 54, "state register") + txt(360, 106, "(flip-flops)", "sm mut") + arrow("ink", "415,62", "492,62") + txt(440, 52, S, "onT") + box(495, 35, 100, 54, "output logic") + arrow("ink", "595,62", "632,62") + txt(652, 68, out, out ? "big onT" : "big")
        + arrow("ink", "455,62", "455,125", "175,125", "175,93") + txt(315, 141, "the current state loops back", "sm mut");
      for (const [k, [d, x, y]] of Object.entries(FSM_ARROWS)) { const hot = k === S + X; s += `<path class="w ${hot ? "on" : "thin"}" d="${d}" marker-end="url(#ah-${hot ? "on" : "thin"})"/>` + txt(x, y, k[2], hot ? "onT" : "sm"); }
      for (const [k, { p: [x, y], saw }] of Object.entries(FSM)) s += `<circle class="st ${k === S ? "cur" : ""}" cx="${x}" cy="${y}" r="30"/>` + txt(x, y - 1, k) + txt(x, y + 15, `out ${+(k === "S3")}`, "sm") + txt(x, y + 50, saw, "sm halo");
      return { h: 400, svg: s, note: `The input is ${X}, so the logic has already worked out the next state: <b>${nxt}</b>. The machine stays in <b>${S}</b> until you press Clock edge.${log ? ` Inputs so far: ${log}.` : ""}${out ? " <b>It just saw 101, so the output is 1.</b>" : ""}` };
    } },

  setup: {
    init: { tpd: 400, tc: 600 }, label: "Setup timing between two registers", ctl: [{ k: "tpd", range: [100, 900, 50], text: "Logic delay tpd", unit: " ps" }, { k: "tc", range: [300, 1000, 50], text: "Clock period Tc", unit: " ps" }],
    draw: ({ tpd, tc }) => {
      const px = t => 60 + t * .56, need = 100 + tpd, slack = tc - need, ok = slack >= 0;
      const seg = (a, b, y, cls, t, up) => `<rect class="seg ${cls}" x="${px(a)}" y="${y}" width="${px(b) - px(a)}" height="30"/>` + (up ? txt(px(a) - 6, y + 20, t, "sm", "end") : txt((px(a) + px(b)) / 2, y + 20, t, "sm"));
      return { h: 255, svg: box(60, 20, 70, 50, "reg 1") + arrow("ink", "130,45", "242,45") + box(245, 20, 190, 50, "logic, " + tpd + " ps") + arrow("ink", "435,45", "547,45") + box(550, 20, 70, 50, "reg 2")
        + [[0, "edge 1"], [tc, "edge 2"]].map(([t, n]) => `<line class="edge strong" x1="${px(t)}" x2="${px(t)}" y1="112" y2="215"/>` + txt(px(t), 232, n, "sm") + txt(px(t), 248, t + " ps", "sm mut")).join("")
        + seg(0, 50, 140, "s1", "tpcq", 1) + seg(50, 50 + tpd, 140, "s2", "tpd") + seg(tc - 50, tc, 180, ok ? "s3" : "bad", "tsetup", 1),
        note: ok ? `The signal arrives at 50 + ${tpd} = ${50 + tpd} ps. It must be there by ${tc} − 50 = ${tc - 50} ps. <b>It works</b>, with ${slack} ps to spare. The fastest safe clock period is 50 + ${tpd} + 50 = ${need} ps.`
          : `The signal arrives at 50 + ${tpd} = ${50 + tpd} ps, but it had to be there by ${tc - 50} ps. <b>Setup violation:</b> register 2 may store garbage. You need Tc ≥ ${need} ps.` };
    } },

  ripple: {
    init: { a3: 0, a2: 1, a1: 1, a0: 1, b3: 0, b2: 0, b1: 0, b0: 1, cin: 0 }, label: "4-bit ripple-carry adder",
    draw: st => {
      let c = st.cin, s = "", A = 0, B = 0, S = 0, hops = 0;
      s += bit(640, 130, "cin", c) + txt(640, 108, "cin", "sm") + arrow(bitCls(c), "624,130", "592,130");
      for (let i = 0; i < 4; i++) {
        const x = 550 - i * 145, a = st["a" + i], b = st["b" + i], sum = a ^ b ^ c, co = +(a + b + c > 1);
        s += txt(x - 22, 22, "a" + i, "sm") + bit(x - 22, 45, "a" + i, a) + txt(x + 22, 22, "b" + i, "sm") + bit(x + 22, 45, "b" + i, b) + wire(a, `${x - 22},60`, `${x - 22},100`) + wire(b, `${x + 22},60`, `${x + 22},100`)
          + box(x - 40, 100, 80, 60, "full adder", "sm") + wire(sum, `${x},160`, `${x},190`) + txt(x, 212, sum, sum ? "big onT" : "big") + txt(x, 230, "s" + i, "sm mut")
          + arrow(bitCls(co), `${x - 40},130`, i < 3 ? `${x - 102},130` : `${x - 68},130`) + txt(x - 70, 120, co, co ? "onT" : "mut");
        A += a << i; B += b << i; S += sum << i; hops += co; c = co;
      }
      s += txt(22, 136, "cout", "sm");
      return { h: 240, svg: s, note: `${A} + ${B}${st.cin ? " + 1" : ""} = ${A + B + st.cin}. The sum bits show ${S}${c ? `, and cout = 1 is worth 16` : ""}. ${hops ? `${hops} column${hops > 1 ? "s" : ""} carried.` : "No column carried."} The leftmost column can't be sure of its answer until the carry has passed through the other three.` };
    } },

  stack: {
    init: { n: 0 }, label: "The stack during a function call", ctl: [{ k: "n", step: 9 }],
    draw: ({ n }) => {
      const [sp, ra, s0, hi, lo, note] = STK[n], row = { 0x1000: 92, 0xFFC: 142, 0xFF8: 192 };
      let s = txt(20, 28, "f:", "mono", "start") + STK_CODE.map((l, i) => (i === n - 1 ? `<rect class="cur" x="14" y="${40 + i * 27}" width="196" height="25" rx="4"/>` : "") + txt(24, 58 + i * 27, l.replace(/ /g, "\u00a0"), "mono" + (i > n - 1 ? " mut" : ""), "start")).join("");
      s += txt(405, 28, "memory") + [[0x1000, "main's data"], [0xFFC, hi === "main" ? "way back to main" : "?"], [0xFF8, lo === 7 ? "main's s0 = 7" : "?"]].map(([a, t]) =>
        `<rect class="cell ${a < 0x1000 && sp < 0x1000 ? "cur" : ""}" x="330" y="${row[a] - 25}" width="150" height="50"/>` + txt(405, row[a] + 5, t, a >= sp ? "" : "mut") + txt(322, row[a] + 5, hex(a), "mono sm", "end")).join("")
        + txt(405, 240, "lower addresses ↓", "sm mut") + arrow("on", `530,${row[sp]}`, `486,${row[sp]}`) + txt(536, row[sp] + 6, "sp", "onT", "start");
      s += txt(590, 28, "registers") + [["sp", hex(sp)], ["ra", "→ " + ra], ["s0", s0]].map(([r, v], i) => box(580, 60 + i * 60, 84, 40, v) + txt(573, 85 + i * 60, i ? r : "", "", "end") + (i ? "" : txt(622, 54, "sp", "sm"))).join("");
      return { h: 300, svg: s, note };
    } },

  memmap: {
    init: {}, label: "Memory map",
    draw: () => {
      const r = (y, h, t, cls, sub) => `<rect class="cell ${cls}" x="230" y="${y}" width="220" height="${h}"/>` + txt(340, y + h / 2 + 5, t) + txt(465, y + h / 2 + 5, sub, "sm mut", "start");
      return { h: 340, svg: r(20, 40, "program code (.text)", "cur", "your instructions") + r(60, 40, "globals (.data / .bss)", "cur", "variables outside functions") + r(100, 110, "", "", "") + txt(340, 120, "heap (malloc)") + arrow("on", "340,128", "340,148") + txt(340, 203, "stack") + arrow("on", "340,187", "340,166")
        + txt(465, 125, "grows toward higher addresses", "sm mut", "start") + txt(465, 200, "grows toward lower addresses", "sm mut", "start") + r(250, 60, "devices", "dev", "LEDs, switches, keys, displays, timers") + txt(340, 235, "⋮") + txt(220, 34, "0x00000000", "mono sm", "end") + txt(220, 264, "0xFF200000", "mono sm", "end"), note: "Lowest address at the top. The heap and the stack grow toward each other. Devices aren't memory at all, but they answer to addresses the same way." };
    } },

  mmio: {
    init: { sw: 0b0000000101, led: 0 }, label: "Switches and LEDs as memory addresses", ctl: [{ act: "run", text: "Run  *LEDR = *SW;" }],
    act: (s, k) => { if (k === "run") s.led = s.sw; else if (k.startsWith("w")) s.sw ^= 1 << +k.slice(1); },
    draw: ({ sw, led }) => {
      let s = box(20, 90, 90, 70, "CPU") + arrow("ink", "110,108", "228,60") + txt(160, 66, "sw", "mono sm") + arrow("ink", "228,196", "113,144") + txt(160, 190, "lw", "mono sm")
        + box(230, 20, 430, 80) + txt(242, 40, "LEDR at 0xFF200000", "sm", "start") + box(230, 150, 430, 90) + txt(242, 170, "SW at 0xFF200040 (click a switch)", "sm", "start");
      for (let i = 0; i < 10; i++) {
        const x = 630 - i * 41, l = led >> i & 1, w = sw >> i & 1;
        s += `<circle class="led ${l ? "lit" : ""}" cx="${x}" cy="64" r="11"/>` + txt(x, 92, i, "sm mut") + `<g class="sw" data-bit="w${i}" role="button" tabindex="0" aria-label="switch ${i} is ${w ? "on" : "off"}, press to flip"><rect x="${x - 10}" y="180" width="20" height="38" rx="4"/><rect class="kn ${w ? "up" : ""}" x="${x - 8}" y="${w ? 182 : 200}" width="16" height="16" rx="3"/></g>` + txt(x, 234, i, "sm mut");
      }
      return { h: 255, svg: s, note: sw === led ? `LEDR and SW both hold ${hex(sw)}. Now flip a switch: the LEDs won't follow until the line runs again.` : `SW reads ${hex(sw)} but LEDR still holds ${hex(led)}. No wire joins them: the CPU has to <b>load</b> from one address and <b>store</b> to the other. Press Run.` };
    } },

  datapath: {
    init: { ins: "lw x6, 8(x9)", n: 0 }, label: "Single-cycle RISC-V datapath", ctl: [{ k: "ins", opts: Object.keys(INSTR) }, { k: "n", step: s => INSTR[s.ins].steps.length }], act: (s, k) => { if (k === "ins") s.n = 1; },
    w: 730,
    draw: ({ ins, n }) => {
      const { c, steps } = INSTR[ins], [rw, is, as, mw, rs, , alu] = c.split(" "), now = new Set(n ? steps[n - 1][0] : []), was = new Set(steps.slice(0, Math.max(0, n - 1)).flatMap(x => x[0]));
      const order = Object.keys(DP).sort((a, b) => (now.has(a) * 2 + was.has(a)) - (now.has(b) * 2 + was.has(b)));
      const tag = (x, y, t, a) => n ? txt(x, y, t, "tag", a) : "", muxp = (x, y, h) => `<path class="bx" d="M${x},${y} l15,10 v${h - 20} l-15,10 z"/>`;
      const taken = ins.startsWith("beq") || ins.startsWith("jal");
      return { h: 415, svg: order.map(k => line(now.has(k) ? "on flow" : was.has(k) ? "used" : "thin", ...DP[k])).join("")
        + box(240, 25, 120, 44, "control unit") + muxp(30, 150, 60) + box(62, 155, 20, 50, "PC", "sm") + box(110, 145, 70, 80) + txt(145, 180, "instr.", "sm") + txt(145, 196, "memory", "sm")
        + box(240, 130, 90, 122) + txt(290, 222, "registers", "sm") + [["rs1", 154], ["rs2", 184], ["rd", 214], ["WD", 241]].map(([t, y]) => txt(245, y, t, "xs", "start")).join("") + box(240, 275, 70, 30, "extend", "sm")
        + muxp(390, 175, 60) + txt(396, 195, "0", "xs") + txt(396, 223, "1", "xs") + `<path class="bx" d="M440,125 L490,148 V202 L440,225 V185 L450,175 L440,165 z"/>` + txt(470, 180, "ALU", "sm")
        + box(540, 145, 70, 105) + txt(577, 200, "data", "sm") + txt(577, 215, "memory", "sm") + txt(545, 236, "WD", "xs", "start") + txt(545, 180, "A", "xs", "start") + muxp(660, 145, 92)
        + box(120, 325, 40, 40, "+") + txt(111, 360, "4", "sm", "end") + box(430, 305, 40, 42, "+") + txt(505, 98, "Zero", "xs")
        + tag(38, 140, `PCSrc=${+taken}`) + tag(285, 122, `RegWrite=${rw}`) + tag(285, 268, `ImmSrc=${is}`) + tag(398, 168, `ALUSrc=${as}`) + tag(464, 117, alu === "x" ? "" : `ALU: ${alu}`) + tag(575, 145 - 24, `MemWrite=${mw}`) + tag(668, 112, `ResultSrc=${rs}`),
        note: n ? steps[n - 1][1] : "Pick an instruction and press Next to follow it through the processor." };
    } },

  pipeline: {
    init: { p: "No hazards", n: 1 }, label: "Five-stage pipeline, cycle by cycle", ctl: [{ k: "p", opts: Object.keys(PIPE) }, { k: "n", step: 8, min: 1, text: "Cycle" }], act: (s, k) => { if (k === "p") s.n = 1; },
    draw: ({ p, n }) => {
      const { rows, fwd, note } = PIPE[p], X = c => 130 + c * 65, Y = r => 42 + r * 52;
      let s = `<rect class="cur" x="${X(n - 1) + 1}" y="8" width="63" height="${38 + rows.length * 52}" rx="4"/>` + [...Array(8)].map((_, c) => txt(X(c) + 32, 28, c + 1, c === n - 1 ? "onT" : "sm mut")).join("");
      rows.forEach(([t, st], r) => {
        s += txt(8, Y(r) + 26, t.replace(/ /g, "\u00a0"), "mono sm", "start");
        [...st].forEach((k, c) => { if (k !== " " && c < n) s += `<rect class="stg ${k === "x" ? "bad" : k > "Z" ? "wait" : c === n - 1 ? "now" : ""}" x="${X(c) + 6}" y="${Y(r)}" width="53" height="40" rx="5"/>` + txt(X(c) + 32, Y(r) + 26, k === "x" ? "✕" : k.toUpperCase()); });
      });
      fwd.forEach(([a, b, c]) => { if (c <= n) s += arrow("on flow", `${X(c - 1) + 52},${Y(a) + 36}`, `${X(c - 1) + 52},${Y(b) + 1}`); });
      const doing = rows.map(([t, st]) => [t.replace(/\s+/g, " "), st[n - 1]]).filter(([, k]) => k && k !== " ").map(([t, k]) => `<code>${t}</code> ${STAGE[k]}`).join(" · ");
      return { h: 50 + rows.length * 52, svg: s, note: `<b>Cycle ${n}:</b> ${doing}.${n === 8 ? `<br>${note}` : ""}` };
    } },
});

// A transmission gate between (x, y) and (x + 110, y): nMOS on top, pMOS below, each [name, gate value].
function passGate(x, y, n, p, left, right, on) {
  const half = (dy, [name, g], pm) => {
    const closed = pm ? !g : !!g, cy = y + dy, s = Math.sign(dy), v = closed ? left : null, r = on ? left : right;
    return wire(left, `${x},${y}`, `${x},${cy}`, `${x + 40},${cy}`) + wire(r, `${x + 70},${cy}`, `${x + 110},${cy}`, `${x + 110},${y}`) + (closed ? wire(v, `${x + 40},${cy}`, `${x + 70},${cy}`) : line("open", `${x + 40},${cy}`, `${x + 66},${cy - s * 14}`))
      + `<line class="plate" x1="${x + 40}" x2="${x + 70}" y1="${cy + s * 12}" y2="${cy + s * 12}"/>` + (pm ? `<circle class="bub" cx="${x + 55}" cy="${cy + s * 18}" r="5"/>` : "") + wire(g, `${x + 55},${cy + s * (pm ? 24 : 13)}`, `${x + 55},${cy + s * 36}`)
      + txt(x + 63, cy + s * 34 + 4, `${name} = ${g}`, "sm", "start") + txt(x + 34, cy + s * 18 + 4, pm ? "pMOS" : "nMOS", "xs", "end");
  };
  return half(-24, n) + half(24, p, true) + dot(x, y, left) + dot(x + 110, y, on ? left : right);
}
Object.assign(FIGS, {
  mosfet: { label: "An nMOS transistor from the side", init: { gate: 0 }, draw: s => {
    const g = s.gate, plus = [0, 1, 2, 3, 4, 5, 6].map(i => 265 + i * 25);
    return { h: 262, svg: `<rect class="stg" x="120" y="132" width="440" height="100" rx="4"/>` + txt(340, 218, "p-type silicon", "mut")
      + [[150, "n"], [440, "n"]].map(([x]) => `<rect class="seg s2" x="${x}" y="132" width="90" height="44" rx="6"/>` + txt(x + 45, 159, "n-type", "sm")).join("")
      + (g ? `<rect x="240" y="132" width="200" height="11" style="fill:var(--pencil)"/>` + txt(340, 160, "channel: electrons join the two sides", "sm onT") : txt(340, 160, "gap: no free electrons", "sm mut"))
      + `<rect x="238" y="122" width="204" height="10" style="fill:#f3dfb8;stroke:var(--part)"/><rect class="bx" x="238" y="92" width="204" height="30" rx="2"/>` + (g ? plus.map(x => txt(x, 112, "+", "onT")).join("") : txt(340, 112, "gate (conductor)", "sm"))
      + txt(496, 118, "oxide (insulator)", "sm mut", "start") + wire(g, "340,92", "340,58") + bit(340, 42, "gate", g, "the gate") + txt(318, 47, "gate", "", "end")
      + wire(g ? 1 : 0, "195,132", "195,80") + txt(195, 72, "source", "sm") + wire(g ? 1 : null, "485,132", "485,80") + txt(485, 72, "drain", "sm"),
      note: g ? "Gate at 3.3 V: its positive charge pulls electrons up under the oxide. They form a <b>channel</b> from source to drain, so the switch is <b>closed</b>." : "Gate at 0 V: no charge, no channel. The gap blocks current, so the switch is <b>open</b>. Click the gate." };
  } },
  lab1: { label: "Lab 1 switch, NOT gate and LED", init: { closed: 0 }, ctl: [{ live: s => [{ act: "flip", text: s.closed ? "Open the switch" : "Close the switch" }] }], act: s => { s.closed ^= 1; }, draw: s => {
    const c = s.closed, n2 = c ? 1 : 0, n1 = 1 - n2;
    return { h: 250, svg: `<line class="rail on" x1="70" x2="150" y1="26" y2="26"/>` + txt(62, 31, "3.3 V", "sm", "end") + wire(1, "110,26", "110,52") + (c ? wire(1, "110,52", "110,88") : line("open", "110,88", "130,56")) + wire(n2, "110,88", "110,150") + txt(140, 76, c ? "closed" : "open", c ? "sm onT" : "sm mut", "start")
      + dot(110, 120, n2) + wire(n2, "110,120", "250,120") + txt(180, 110, `n2 = ${n2}`, n2 ? "onT" : "") + box(98, 150, 24, 44) + txt(132, 177, "resistor", "sm mut", "start") + wire(0, "110,194", "110,222") + `<line class="rail off" x1="70" x2="150" y1="222" y2="222"/>` + txt(62, 227, "0 V", "sm", "end")
      + `<path class="gt" d="M250,98 v44 l40,-22 z"/><circle class="bub" cx="296" cy="120" r="6"/>` + txt(272, 162, "NOT", "xs") + wire(n1, "302,120", "430,120") + txt(366, 110, `n1 = ${n1}`, n1 ? "onT" : "")
      + `<circle class="led ${n1 ? "lit" : ""}" cx="448" cy="120" r="18"/>` + txt(448, 162, `LED ${n1 ? "on" : "off"}`, "sm") + wire(n1, "466,120", "505,120") + box(505, 108, 54, 24) + txt(532, 152, "1 kΩ", "sm mut") + wire(0, "559,120", "600,120", "600,222") + `<line class="rail off" x1="570" x2="630" y1="222" y2="222"/>` + txt(600, 244, "0 V", "sm"),
      note: c ? "Closed: n2 joins 3.3 V, so n2 = 1. The NOT gate gives 0, so the LED is off." : "Open: only the resistor touches n2, and it holds n2 at 0 V. The NOT gate gives 1, so the LED is on." };
  } },
  tgate: { label: "Transmission gate", init: { A: 1, EN: 1 }, draw: s => ({ h: 200, svg: txt(60, 105, "A") + bit(90, 100, "A", s.A) + wire(s.A, "105,100", "240,100") + passGate(240, 100, ["EN", s.EN], ["EN_b", 1 - s.EN], s.A, null, s.EN) + wire(s.EN ? s.A : null, "350,100", "470,100") + txt(480, 105, `B = ${s.EN ? s.A : "z"}`, s.EN && s.A ? "onT" : "", "start") + txt(60, 45, "EN") + bit(90, 40, "EN", s.EN),
    note: s.EN ? `Both transistors are closed, so B = A = ${s.A}. ${s.A ? "The pMOS carries the 1 all the way up to 3.3 V." : "The nMOS carries the 0 all the way down to 0 V."}` : "Both transistors are open. Nothing drives B, so it floats (z)." }) },
  tmux: { label: "Two transmission gates make a chooser", init: { A: 1, B: 0, s: 0 }, draw: s => { const y = s.s ? s.B : s.A; return { h: 390, svg: [["A", 100, ["s_b", 1 - s.s], ["s", s.s], !s.s], ["B", 280, ["s", s.s], ["s_b", 1 - s.s], s.s]].map(([k, cy, n, p, on]) => txt(60, cy + 5, k) + bit(90, cy, k, s[k]) + wire(s[k], `105,${cy}`, `230,${cy}`) + passGate(230, cy, n, p, s[k], y, on) + wire(y, `340,${cy}`, `440,${cy}`, "440,190")).join("") + dot(440, 190, y) + wire(y, "440,190", "520,190") + txt(530, 195, `y = ${y}`, y ? "onT" : "", "start") + txt(60, 195, "s") + bit(90, 190, "s", s.s),
    note: `s = ${s.s}, so gate ${s.s ? "B" : "A"} is ON and gate ${s.s ? "A" : "B"} is OFF: y = ${s.s ? "B" : "A"} = ${y}.` }; } },
  memarr: { label: "A 4 by 3 memory array", init: { a1: 0, a0: 1 }, draw: s => {
    const rows = ["011", "110", "100", "010"], r = s.a1 * 2 + s.a0, X = c => 330 + c * 100, Y = i => 60 + (3 - i) * 50;
    return { h: 290, svg: txt(48, 115, "a[1]", "", "end") + bit(75, 110, "a1", s.a1, "a[1]") + txt(48, 165, "a[0]", "", "end") + bit(75, 160, "a0", s.a0, "a[0]") + wire(s.a1, "90,110", "130,110") + wire(s.a0, "90,160", "130,160") + box(130, 40, 90, 190, "decoder")
      + rows.map((w, i) => wire(+(i === r), `220,${Y(i)}`, `${X(2) + 40},${Y(i)}`) + txt(230, Y(i) - 8, `wordline ${i}`, i === r ? "xs onT" : "xs", "start")).join("")
      + [0, 1, 2].map(c => wire(+rows[r][c], `${X(c)},35`, `${X(c)},245`) + txt(X(c), 264, `bitline ${2 - c}`, "xs") + txt(X(c), 284, `rd[${2 - c}] = ${rows[r][c]}`, rows[r][c] === "1" ? "onT" : "")).join("")
      + rows.map((w, i) => [...w].map((v, c) => `<rect class="cell ${i === r ? "cur" : ""}" x="${X(c) - 16}" y="${Y(i) - 14}" width="32" height="28" rx="4"/>` + txt(X(c), Y(i) + 5, v, i === r ? "onT" : "mut")).join("")).join(""),
      note: `a = ${s.a1}${s.a0}: the decoder raises wordline ${r} only. Row ${r} puts its bits on the bitlines, so rd = <b>${rows[r]}</b>.` };
  } },
  crossing: { label: "Two wires crossing, and a T junction", init: {}, draw: () => ({ h: 190, svg: txt(175, 20, "Drawing 1", "sm mut") + txt(505, 20, "Drawing 2", "sm mut")
    + line("ink", "80,105", "270,105") + line("ink", "175,55", "175,155") + txt(68, 110, "A") + txt(282, 110, "C") + txt(175, 47, "B") + txt(175, 174, "D") + line("ink", "410,105", "600,105") + line("ink", "505,55", "505,105") + txt(398, 110, "A") + txt(612, 110, "C") + txt(505, 47, "B"), note: "" }) },
  crossnot: { label: "Two NOT gates whose output wires cross", init: {}, draw: () => ({ h: 190, svg: [["A", 50], ["B", 110]].map(([n, y]) => txt(168, y + 5, n) + line("ink", `180,${y}`, `240,${y}`) + `<path class="gt" d="M240,${y - 17} v34 l32,-17 z"/><circle class="bub" cx="278" cy="${y}" r="5"/>` + txt(254, y + 30, "NOT", "xs")).join("") + line("ink", "284,50", "370,50", "370,165", "470,165") + line("ink", "284,110", "470,110") + txt(484, 115, "Y") + txt(484, 170, "Z"), note: "" }) },
  crossquiz: { label: "Three wires from A, B and C to P and Q", init: {}, draw: () => ({ h: 170, svg: ["A", "B", "C"].map((n, i) => txt(168, 35 + i * 50, n)).join("") + line("ink", "180,30", "490,30") + line("ink", "180,80", "490,80") + line("ink", "180,130", "335,130", "335,30") + txt(504, 35, "P") + txt(504, 85, "Q"), note: "" }) },
  margin: { label: "Noise margin", init: { send: "a 1", noise: 0.5 }, ctl: [{ k: "send", opts: ["a 1", "a 0"], text: "The driver sends" }, { k: "noise", range: [0, 1.5, 0.1], text: "Noise on the wire", unit: " V" }], draw: s => {
    const Y = v => 250 - v * 66, one = s.send === "a 1", v0 = one ? 3.2 : 0.1, v1 = +(one ? v0 - s.noise : v0 + s.noise).toFixed(1), got = v1 >= 2.3 ? "1" : v1 <= 1 ? "0" : "forbidden", good = got === (one ? "1" : "0");
    const zone = (x, a, b, c, t) => `<rect class="seg ${c}" x="${x}" y="${Y(b)}" width="150" height="${Y(a) - Y(b)}"/>` + (t ? txt(x + 75, (Y(a) + Y(b)) / 2 + 5, t, "sm") : "");
    return { h: 275, svg: txt(165, 18, "Driver's output") + txt(515, 18, "Receiver's input") + zone(90, 3.2, 3.3, "s2", "") + zone(90, 0, 0.1, "s1", "") + zone(440, 2.3, 3.3, "s2", "reads as 1") + zone(440, 1, 2.3, "bad", "forbidden zone") + zone(440, 0, 1, "s1", "reads as 0") + `<rect x="90" y="${Y(3.3)}" width="150" height="${Y(0) - Y(3.3)}" style="fill:none;stroke:var(--ink)"/><rect x="440" y="${Y(3.3)}" width="150" height="${Y(0) - Y(3.3)}" style="fill:none;stroke:var(--ink)"/>`
      + txt(82, Y(3.2) + 5, "VOH 3.2 V", "xs", "end") + txt(82, Y(0.1) + 1, "VOL 0.1 V", "xs", "end") + txt(598, Y(2.3) + 4, "VIH 2.3 V", "xs", "start") + txt(598, Y(1) + 4, "VIL 1.0 V", "xs", "start")
      + arrow(good ? "on" : "ink", `240,${Y(v0)}`, `438,${Y(v1)}`) + halo(340, (Y(v0) + Y(v1)) / 2 - 6, `${v0} V → ${v1} V`, "sm"), note: `The driver sends its worst ${one ? 1 : 0}, ${v0} V. The noise moves it ${s.noise} V, so the receiver sees <b>${v1} V</b>: ${good ? `still a ${got}.` : got === "forbidden" ? "forbidden, so it may be read either way." : `read as a ${got}, the wrong bit.`} The noise margin is 0.9 V.` };
  } },
  hill: { label: "A ball on a hill between two valleys", init: { D: "is clearly 1" }, ctl: [{ k: "D", opts: ["is clearly 0", "is clearly 1", "changes at the edge"], text: "At the clock edge, D" }], draw: s => {
    const i = ["is clearly 0", "is clearly 1", "changes at the edge"].indexOf(s.D), [x, y] = [[160, 168], [520, 168], [340, 42]][i];
    return { h: 240, svg: `<path class="gt" d="M40,70 C80,180 100,190 160,190 C250,190 270,64 340,64 C410,64 430,190 520,190 C580,190 600,180 640,70 V205 H40 z"/><circle class="led ${i === 2 ? "lit" : ""}" cx="${x}" cy="${y}" r="20"/>` + txt(160, 228, "Q = 0, stable") + txt(520, 228, "Q = 1, stable") + txt(340, 228, "in between") + (i === 2 ? arrow("thin", "312,50", "270,82") + arrow("thin", "368,50", "410,82") + txt(340, 14, "metastable", "badT") : ""),
      note: i === 2 ? "The ball is balanced on the top. Any tiny disturbance tips it, but nobody can say which way, or how long that takes." : `The ball is pushed into the ${i ? "right" : "left"} valley and stays there: Q = ${i}.` };
  } },
  arraymul: { label: "The adder cells of a 4 x 4 array multiplier", init: {}, draw: () => {  // row r, cell k sits in column k + r - 1, counted from the right
    const W = 78, H = 42, S = 104, X = k => 556 - k * S, Y = r => 34 + (r - 1) * 100, cx = (r, k) => X(k + r - 1);
    let o = "";
    for (let r = 1; r <= 3; r++) for (let k = 0; k < 4; k++) {
      const x = cx(r, k), y = Y(r);
      o += box(x, y, W, H, "") + txt(x + W / 2, y + 18, "FA", "sm") + txt(x + W / 2, y + 33, `row ${r}, cell ${k}`, "xs");
      o += k < 3 ? arrow("ink", `${x},${y + H / 2}`, `${cx(r, k + 1) + W},${y + H / 2}`) : "";
      if (k === 0) o += txt(x + W + 14, y + H / 2 + 4, "0", "sm mut", "start") + line("ink", `${x + W + 10},${y + H / 2}`, `${x + W},${y + H / 2}`);
      if (r < 3 && k > 0) o += arrow("ink", `${x + W / 2},${y + H}`, `${x + W / 2},${Y(r + 1)}`);
      if (r < 3 && k === 3) o += arrow("ink", `${x},${y + H / 2 + 10}`, `${x - S + W / 2 + 14},${y + H / 2 + 10}`, `${x - S + W / 2 + 14},${Y(r + 1)}`);
      if (k === 0 && r < 3) o += arrow("on", `${x + W / 2},${y + H}`, `${x + W / 2},${y + H + 30}`) + txt(x + W / 2 + 8, y + H + 26, "P" + r, "onT", "start");
      if (r === 3) o += arrow("on", `${x + W / 2},${y + H}`, `${x + W / 2},${y + H + 30}`) + txt(x + W / 2, y + H + 46, "P" + (k + 3), "onT");
      if (r === 3 && k === 3) o += arrow("on", `${x},${y + H / 2}`, `${x - 18},${y + H / 2}`, `${x - 18},${y + H + 30}`) + txt(x - 18, y + H + 46, "P7", "onT");
    }
    return { h: 336, svg: o, note: "Each arrow to the left is a carry. Each arrow down is a sum: it lands in the cell straight below, which is one cell number lower in the next row. The left cell's carry drops into the next row's left cell. Every cell also takes its own AND-gate bit (not drawn)." };
  } },
  sevenseg: { label: "A 7-segment display", init: { s0: 0, s1: 1, s2: 1, s3: 0, s4: 0, s5: 0, s6: 0, low: 0 }, draw: s => {
    // low=1: active-low, like the FPGA's HEX pins in Lab 4: a 0 lights the segment.
    const on = [0, 1, 2, 3, 4, 5, 6].map(i => s["s" + i]), lit = on.map(b => s.low ? !b : !!b), v = on.reduce((t, b, i) => t + (b << i), 0);
    const P = [[190, 20, 100, 22], [294, 44, 22, 86], [294, 158, 22, 86], [190, 246, 100, 22], [164, 158, 22, 86], [164, 44, 22, 86], [190, 133, 100, 22]];
    const L = [[240, 12], [336, 92], [336, 206], [240, 290], [144, 206], [144, 92], [144, 144]];
    return { h: 300, svg: P.map(([x, y, w, h], i) => `<g class="bit" data-bit="s${i}" role="button" tabindex="0" aria-label="segment ${"abcdefg"[i]}, bit ${i}, is ${lit[i] ? "lit" : "dark"}, press to flip"><rect class="led ${lit[i] ? "lit" : ""}" x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/>${txt(x + w / 2, y + h / 2 + 5, i)}</g>` + txt(L[i][0], L[i][1] + 5, "abcdefg"[i], "sm mut")).join("")
      + txt(436, 100, "segment", "sm mut", "end") + txt(436, 124, "bit", "sm mut", "end") + txt(436, 156, "value", "sm mut", "end")
      + [6, 5, 4, 3, 2, 1, 0].map((i, k) => txt(462 + k * 26, 100, "abcdefg"[i], "sm mut") + txt(462 + k * 26, 124, i, "sm mut") + txt(462 + k * 26, 158, on[i], "big")).join("")
      + txt(540, 192, "0x" + v.toString(16).toUpperCase().padStart(2, "0"), "onT"),
      note: (s.low ? "Active-low: a segment lights when its bit is <b>0</b>. " : "A segment lights when its bit is 1. ") + `Lit: ${lit.map((b, i) => b ? "abcdefg"[i] : "").filter(x => x).join(", ") || "none"}. The number in each segment is its bit.` };
  } },
});

// ---- Test 6: the test's own diagrams, copied from the photographed test pages (coordinates are the photo's
// pixels, drawn at half size inside <g class="t6">). Each Next draws that step's new wires in, like a pen. ----
const T6 = {
  // text: 1.25 x the photo's size so it can be read on screen; "_2:0" makes a subscript
  t: (x, y, s, size = 22, a = "middle", cls = "") => `<text x="${x}" y="${y}" text-anchor="${a}" class="${cls}" style="font-size:${Math.round(size * 1.25)}px">${s.replace(/_(\S+)/, '<tspan dy="5" style="font-size:.7em">$1</tspan>')}</text>`,
  L: (...p) => `<polyline class="w ink1" points="${p.join(" ")}"/>`,
  // a wire of the answer: drawn in during its step (after `d` seconds), plain blue afterwards
  W: (now, d, ...p) => `<polyline class="w ${now ? "on pen" : "used"}" pathLength="1" style="animation-delay:${d}s" points="${p.join(" ")}"/>`,
  R: (x1, y1, x2, y2, cls = "") => `<rect x="${x1}" y="${y1}" width="${x2 - x1}" height="${y2 - y1}" rx="3" class="bx ${cls}"/>`,
  clk: (x, y) => `<polyline class="w ink1" points="${x - 11},${y} ${x},${y + 13} ${x + 11},${y}"/>`,
  mux: (x1, y1, x2, y2, cls = "") => `<polygon class="bx ${cls}" points="${x1},${y1} ${x2},${y1 + 14} ${x2},${y2 - 14} ${x1},${y2}"/>`,
  alu: (x1, y1, x2, y2) => { const h = y2 - y1, m = (y1 + y2) / 2; return `<polygon class="bx" points="${x1},${y1} ${x2},${y1 + h * .25} ${x2},${y2 - h * .25} ${x1},${y2} ${x1},${m + h * .12} ${x1 + 16},${m} ${x1},${m - h * .12}"/>`; },
  dot: (x, y, now) => `<circle cx="${x}" cy="${y}" r="5" class="dt ${now ? "on appear" : "used"}"/>`,
  ap: (now, d, svg) => now ? `<g class="appear" style="animation-delay:${d}s">${svg}</g>` : svg,
};

function t6single() {  // Test 6 Question 2's picture: the single-cycle datapath (no control unit)
  const { t, L, R, clk, mux, alu } = T6;
  return t(140, 84, "PCSrc") + L("130,92", "128,205") + mux(108, 198, 145, 268) + t(124, 220, "0", 18) + t(124, 257, "1", 18)
    + L("145,213", "245,213") + t(195, 205, "PCNext", 20) + R(245, 195, 280, 265) + clk(262, 195) + t(262, 170, "CLK", 20)
    + L("280,215", "330,215") + t(305, 207, "PC", 20) + L("300,215", "300,520", "355,520") + L("300,405", "1125,405")
    + R(330, 175, 475, 385) + t(355, 234, "A", 20) + t(442, 234, "RD", 20) + t(403, 274, "Instruction", 20) + t(403, 300, "Memory", 20)
    + L("475,225", "595,225") + t(510, 216, "Instr", 20) + L("595,165", "595,515")
    + L("595,205", "645,205") + L("595,270", "645,270") + L("595,305", "645,305") + L("595,515", "650,515")
    + t(620, 198, "19:15", 13) + t(620, 263, "24:20", 13) + t(620, 298, "11:7", 13) + t(620, 508, "31:7", 13)
    + R(645, 165, 865, 380) + clk(680, 165) + t(680, 145, "CLK", 20) + t(755, 194, "WE3", 20) + t(680, 212, "A1", 20) + t(680, 278, "A2", 20) + t(680, 313, "A3", 20) + t(692, 352, "WD3", 20)
    + t(822, 208, "RD1", 20) + t(822, 278, "RD2", 20) + t(778, 334, "Register", 20) + t(778, 360, "File", 20)
    + t(752, 70, "RegWrite") + L("752,80", "752,165") + t(888, 66, "ImmSrc") + L("905,78", "905,445", "740,445", "740,478")
    + `<polygon class="bx" points="650,512 875,465 875,545 650,545"/>` + t(765, 532, "Extend", 20)
    + L("865,200", "1110,200") + t(1075, 190, "SrcA", 20) + L("865,270", "1005,270") + L("955,270", "955,335", "1400,335") + t(1262, 324, "WriteData", 20)
    + mux(1005, 248, 1045, 320) + t(1021, 274, "0", 18) + t(1021, 304, "1", 18) + t(1000, 66, "ALUSrc", 18) + L("1018,76", "1020,252")
    + L("875,500", "1000,500") + t(932, 492, "ImmExt", 20) + L("1000,500", "1000,300", "1005,300") + L("1000,500", "1125,500")
    + L("1045,285", "1110,285") + t(1078, 276, "SrcB", 20) + alu(1110, 170, 1190, 305) + t(1165, 245, "ALU", 20)
    + t(1165, 66, "ALUControl_2:0", 18) + L("1142,76", "1142,178") + L("1190,195", "1250,195") + t(1225, 186, "Zero", 20)
    + L("1190,235", "1400,235") + t(1262, 228, "ALUResult", 20) + L("1365,235", "1365,100", "1625,100", "1625,190", "1650,190")
    + R(1380, 155, 1525, 360) + clk(1410, 155) + t(1410, 132, "CLK", 20) + t(1472, 178, "WE", 20) + t(1410, 240, "A", 20) + t(1484, 240, "RD", 20)
    + t(1452, 272, "Data", 20) + t(1452, 298, "Memory", 20) + t(1430, 334, "WD", 20) + t(1455, 54, "MemWrite") + L("1462,64", "1465,155")
    + L("1525,215", "1650,215") + t(1575, 207, "ReadData", 20) + mux(1650, 175, 1690, 245) + t(1665, 198, "0", 18) + t(1665, 232, "1", 18)
    + t(1655, 52, "ResultSrc") + L("1660,62", "1668,180") + L("1690,210", "1755,210", "1755,600", "560,600", "560,345", "645,345") + t(1708, 590, "Result", 20)
    + alu(1125, 380, 1200, 520) + t(1170, 458, "+", 22) + L("1200,450", "1245,450", "1245,705", "35,705", "35,245", "108,245") + t(1270, 435, "PCTarget", 20)
    + alu(355, 495, 430, 640) + t(400, 572, "+", 22) + L("340,615", "355,615") + t(325, 622, "4", 20) + L("430,565", "465,565", "465,665", "70,665", "70,215", "108,215") + t(492, 552, "PCPlus4", 20);
}

function t6multi() {  // Test 6 Question 3's picture: the multicycle datapath with its control unit
  const { t, L, R, clk, mux, alu } = T6;
  return `<rect x="680" y="65" width="80" height="335" rx="16" class="bx"/>` + clk(718, 65) + t(718, 46, "CLK", 18) + t(720, 132, "Control", 19) + t(720, 156, "Unit", 19)
    + [["PCWrite", 101], ["AdrSrc", 128], ["MemWrite", 155], ["IRWrite", 181]].map(([n, y]) => t(676, y, n, 15, "end")).join("")
    + [["ResultSrc_1:0", 179], ["ALUControl_2:0", 206], ["ALUSrcB_1:0", 233], ["ALUSrcA_1:0", 260], ["ImmSrc_1:0", 287], ["RegWrite", 314]].map(([n, y]) => t(765, y, n, 15, "start")).join("")
    + t(687, 259, "op", 15, "start") + t(687, 286, "funct3", 15, "start") + t(687, 313, "funct7_5", 15, "start") + t(690, 373, "Zero", 15, "start")
    + L("680,106", "125,106", "125,668", "160,668", "160,650") + L("680,133", "262,133", "262,602") + L("680,160", "405,160", "405,575") + L("680,186", "495,186", "495,632", "512,632")
    + L("760,183", "1615,183", "1615,603") + L("760,210", "1305,210", "1305,578") + L("760,237", "1198,237", "1198,636") + L("760,264", "1142,264", "1142,520")
    + L("760,291", "975,291", "975,800", "880,800", "880,816") + L("760,318", "870,318", "870,563") + L("1385,585", "1385,420", "650,420", "650,370", "680,370") + t(1355, 410, "Zero", 18)
    + L("620,245", "620,850") + L("620,255", "680,255") + L("620,282", "680,282") + L("620,308", "680,308") + t(636, 249, "6:0", 12) + t(636, 276, "14:12", 12) + t(636, 302, "30", 12)
    + L("40,612", "140,612") + t(62, 604, "PCNext", 16) + R(140, 590, 180, 650) + clk(160, 590) + t(160, 572, "CLK", 18) + t(160, 645, "EN", 12)
    + L("180,612", "240,612") + t(203, 604, "PC", 18) + L("228,612", "228,450", "1090,450", "1090,530", "1125,530") + L("228,515", "510,515")
    + mux(240, 600, 275, 665) + t(255, 622, "0", 16) + t(255, 655, "1", 16) + L("275,628", "318,628") + t(296, 620, "Adr", 16)
    + R(318, 575, 445, 755) + clk(350, 575) + t(350, 556, "CLK", 18) + t(398, 594, "WE", 17) + t(338, 640, "A", 17) + t(420, 623, "RD", 17)
    + t(380, 670, "Instr / Data", 17) + t(380, 694, "Memory", 17) + t(345, 728, "WD", 17)
    + L("445,615", "510,615") + L("480,615", "480,890", "505,890") + `<text x="492" y="760" text-anchor="middle" transform="rotate(90 492 760)" style="font-size:19px">ReadData</text>`
    + R(510, 485, 542, 642) + clk(526, 485) + t(526, 466, "CLK", 18) + t(526, 637, "EN", 12)
    + L("542,500", "1065,500", "1065,560", "1125,560") + t(578, 494, "OldPC", 17) + L("542,612", "620,612") + t(572, 604, "Instr", 17)
    + R(505, 860, 540, 920) + clk(522, 860) + t(522, 842, "CLK", 18) + L("540,880", "1590,880", "1590,648", "1640,648") + t(568, 876, "Data", 17)
    + L("620,590", "785,590") + L("620,655", "785,655") + L("620,700", "785,700") + L("620,850", "785,850")
    + t(642, 584, "19:15", 12) + t(642, 649, "24:20", 12) + t(642, 694, "11:7", 12) + t(642, 844, "31:7", 12) + t(762, 584, "Rs1", 15) + t(762, 649, "Rs2", 15) + t(762, 694, "Rd", 15)
    + R(785, 560, 980, 775) + clk(815, 560) + t(815, 542, "CLK", 18) + t(876, 581, "WE3", 17) + t(810, 595, "A1", 17) + t(810, 660, "A2", 17) + t(810, 705, "A3", 17) + t(818, 735, "WD3", 17)
    + t(940, 595, "RD1", 17) + t(940, 660, "RD2", 17) + t(895, 705, "Register", 17) + t(895, 730, "File", 17)
    + L("720,945", "720,732", "785,732")
    + `<polygon class="bx" points="785,840 980,806 980,866 785,866"/>` + t(882, 850, "Extend", 17) + L("980,830", "1095,830", "1095,680", "1180,680") + t(1035, 852, "ImmExt", 16)
    + L("980,590", "1000,590") + L("980,655", "1000,655") + R(1000, 560, 1035, 668) + clk(1017, 560) + t(1017, 542, "CLK", 18)
    + L("1035,588", "1125,588") + t(1055, 580, "A", 17) + L("1035,650", "1180,650") + L("1055,650", "1055,805", "283,805", "283,722", "318,722") + t(1070, 730, "WriteData", 15)
    + mux(1125, 515, 1160, 602) + t(1140, 534, "00", 12) + t(1140, 564, "01", 12) + t(1140, 592, "10", 12) + L("1160,575", "1305,575") + t(1255, 566, "SrcA", 16)
    + mux(1180, 630, 1215, 722) + t(1195, 652, "00", 12) + t(1195, 684, "01", 12) + t(1195, 712, "10", 12) + L("1150,708", "1180,708") + t(1138, 714, "4", 17)
    + L("1215,676", "1305,650") + t(1262, 652, "SrcB", 16) + alu(1305, 565, 1370, 690) + t(1345, 632, "ALU", 17)
    + L("1370,612", "1500,612") + t(1428, 604, "ALUResult", 15) + L("1485,612", "1485,672", "1640,672")
    + R(1500, 590, 1535, 648) + clk(1517, 590) + t(1517, 572, "CLK", 18) + L("1535,612", "1640,612") + t(1580, 604, "ALUOut", 15)
    + mux(1640, 598, 1690, 690) + t(1655, 616, "00", 12) + t(1655, 651, "01", 12) + t(1655, 678, "10", 12)
    + L("1690,642", "1718,642", "1718,945", "92,945", "92,612") + t(1710, 935, "Result", 16, "end") + L("210,945", "210,652", "240,652");
}

const T6L_NOTE = [
  "<b>This is the test's picture</b>, copied from your photo. The answer adds three new parts. Press Next: each part is drawn in blue, in the order you'd draw it on paper.",
  "<b>1. \"Is the address 8?\"</b> A store's address is the ALU's answer, <b>ALUResult</b>. Put a dot on that wire (you're joining it) and draw a box <b>\"= 1000 ?\"</b>: it outputs 1 when ALUResult[3:0] = 1000. For <code>sw t1, 8(x0)</code>: 0 + 8 = 8, so it outputs 1. (An AND gate with inputs bit 3, NOT bit 2, NOT bit 1, NOT bit 0 is the same thing.)",
  "<b>2. \"…and is it a store?\"</b> Every instruction puts something on ALUResult (an <code>add</code> whose answer is 8 matches too). <b>MemWrite</b> is 1 only for <code>sw</code>. Dot the MemWrite wire and draw an <b>AND gate</b>: one input from the box, one from MemWrite. Its output is <b>en</b>.",
  "<b>3. The register LEDR.</b> A box with a clock triangle, 1 bit, with an enable. <b>EN</b> = en. <b>D</b> = <b>WriteData[0]</b>: dot the WriteData wire (the value the <code>sw</code> stores) and take bit 0. At the clock edge it loads only when en = 1; otherwise it keeps its value, so the light stays on.",
  "<b>4. The output</b> goes off to the LED. Nothing reads it back: no wire into the Result mux or the register file. Data memory isn't changed, because the question says the <code>sw</code> writes both.",
  "<b>Check it with values.</b> <code>sw t1, 8(x0)</code> with t1 = 1: ALUResult = 8 → the box gives 1; MemWrite = 1 → en = 1; WriteData[0] = 1 → at the edge LEDR = 1. Then <code>add t2, t3, t4</code> with answer 8: the box gives 1 but MemWrite = 0 → en = 0, LEDR keeps its 1.",
];
const T6M_NOTE = [
  "<b>This is the test's multicycle picture</b>, copied from your photo. BEQI changes only one thing here. Press Next.",
  "<b>The one change: the Extend unit.</b> immB sits in Instr bits 24–20, where rs2 normally is, and those bits already reach Extend on the 31:7 wire. Extend only knows the I, S, B and J layouts, so give it a fifth, <b>immB type</b>: copy bit 24 into bits 31–5, and Instr[24:20] into bits 4–0. ImmSrc has 2 bits and all 4 codes are used, so <b>ImmSrc grows to 3 bits</b>. Write both on the drawing. Nothing else is new.",
  "<b>Check it, cycle 2 (Decode, the same as for every instruction).</b> <code>beqi t0, -3, +16</code> at 0x100. rs1 = t0 (−3) is read into A. ImmSrc = <b>B type</b> makes ImmExt = 16, and the ALU adds OldPC + ImmExt = 0x100 + 16 = <b>0x110</b>, the branch target. ALUOut keeps it.",
  "<b>Cycle 3, the new state S11 BEQI.</b> ALUSrcA = 10 picks A (−3). ImmSrc = <b>immB type</b> makes ImmExt = −3, and ALUSrcB = 01 picks it. ALUControl = <b>subtract</b>: −3 − (−3) = 0, so <b>Zero = 1</b> goes up to the control unit.",
  "<b>Still cycle 3: the jump.</b> Branch = 1 in this state and Zero = 1, so the control unit sets PCWrite = 1. ResultSrc = 00 sends ALUOut (0x110) along Result to the PC, which loads it at the clock edge. If t0 had been 5: 5 − (−3) = 8, Zero = 0, and the PC keeps 0x104.",
];
const T6M_PATHS = {
  2: [["542,500", "1065,500", "1065,560", "1125,560"], ["620,850", "785,850"], ["980,830", "1095,830", "1095,680", "1180,680"], ["1160,575", "1305,575"], ["1215,676", "1305,650"], ["1370,612", "1500,612"]],
  3: [["620,590", "785,590"], ["1035,588", "1125,588"], ["620,850", "785,850"], ["980,830", "1095,830", "1095,680", "1180,680"], ["1160,575", "1305,575"], ["1215,676", "1305,650"], ["1385,585", "1385,420", "650,420", "650,370", "680,370"]],
  4: [["680,106", "125,106", "125,668", "160,668", "160,650"], ["1535,612", "1640,612"], ["1690,642", "1718,642", "1718,945", "92,945", "92,612"]],
};

const T6F_NOTE = [
  "<b>This is the test's FSM</b>, copied from your photo. S10 BEQ is how an ordinary <code>beq</code> works; the test hid its signals. Next adds BEQI one part at a time, in the order you'd draw it on paper.",
  "<b>1. The arrow.</b> Every instruction splits off at S1 Decode by its opcode, so draw a new arrow out of Decode and label it with BEQI's opcode: <b>op = 1101011 (beqi)</b>.",
  "<b>2. The new state.</b> A circle <b>S11: BEQI</b> next to S10 BEQ. It does BEQ's job with an immediate: compare, and jump if equal.",
  "<b>3. Its signals</b> (words for ALUControl and ImmSrc, as the test asks). ALUSrcA = 10 picks A (rs1). ImmSrc = immB type builds the number from Instr[24:20], and ALUSrcB = 01 picks it (ImmExt). ALUControl = subtract: equal means the difference is 0, so Zero = 1. ResultSrc = 00 sends ALUOut (the target from Decode) to the PC. Branch: jump only if Zero = 1.",
  "<b>4. Back to Fetch.</b> Like every last state, S11 joins the line back to S0 Fetch, so the next instruction is fetched.",
  "<b>5. One line in Decode.</b> Decode works out the branch target OldPC + ImmExt one cycle early, so for BEQI it needs <b>ImmSrc = B type</b> (the jump offset bits, as for beq). Add it to S1. That's the whole FSM answer.",
];
// the test's FSM, laid out like the photo: [cx, cy, title, signal lines]
const T6F_ST = {
  s0: [232, 108, "S0: Fetch", ["AdrSrc = 0", "IRWrite", "ALUSrcA = 00", "ALUSrcB = 10", "ALUOp = 00", "ResultSrc = 10", "PCUpdate"]],
  s1: [420, 108, "S1: Decode", ["ALUSrcA = 01", "ALUSrcB = 01", "ALUOp = 00"]],
  s2: [120, 310, "S2: MemAdr", ["ALUSrcA = 10", "ALUSrcB = 01", "ALUOp = 00"]],
  s6: [310, 310, "S6: ExecuteR", ["ALUSrcA = 10", "ALUSrcB = 00", "ALUOp = 10"]],
  s10: [800, 310, "S10: BEQ", ["do not use this state", "(signal values", "hidden for Test 6)"]],
  s3: [120, 510, "S3: MemRead", ["ResultSrc = 00", "AdrSrc = 1"]],
  s5: [310, 510, "S5: MemWrite", ["ResultSrc = 00", "AdrSrc = 1", "MemWrite"]],
  s7: [490, 500, "S7: ALUWB", ["ResultSrc = 00", "RegWrite"]],
  s4: [120, 700, "S4: MemWB", ["ResultSrc = 01", "RegWrite"]],
};
const T6F_S11 = [590, 310, "S11: BEQI", ["ALUSrcA = 10", "ALUSrcB = 01", "ImmSrc = immB type", "ALUControl = subtract", "ResultSrc = 00", "Branch"]];
const T6F_R = 74;
function t6fsm(n) {
  const tx = (x, y, s, cls = "sm", a = "middle") => `<text x="${x}" y="${y}" text-anchor="${a}" class="${cls}">${s}</text>`;
  const lines = (x, y, arr, a = "middle", cls = "sm") => arr.map((s, i) => tx(x, y + i * 15, s, cls, a)).join("");
  // a straight arrow from the edge of one circle to the edge of the other
  const edge = (a, b, cls = "ink1", mk = "ink", r2 = T6F_R) => {
    const [ax, ay] = a, [bx, by] = b, d = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / d, uy = (by - ay) / d;
    return `<polyline class="w ${cls}" pathLength="1" ${mk === "none" ? "" : `marker-end="url(#ah-${mk})"`} points="${ax + ux * T6F_R},${ay + uy * T6F_R} ${bx - ux * (r2 + 1)},${by - uy * (r2 + 1)}"/>`;
  };
  const circ = ([x, y, title, sig]) => {
    const y0 = y - (sig.length * 15) / 2 + 4;
    return `<circle cx="${x}" cy="${y}" r="${T6F_R}" class="st6"/>` + tx(x, y0, title, "") + lines(x, y0 + 16, sig);
  };
  const S = T6F_ST, B = 795;  // B: the bottom line back to Fetch
  let o = Object.values(S).map(circ).join("")
    // Reset, and the line every last state takes back to Fetch: down to the bottom, right, up, along the top, into S0
    + tx(150, 34, "Reset", "") + `<polyline class="w ink1" marker-end="url(#ah-ink)" points="168,42 178,54"/>`
    + `<polyline class="w ink1" marker-end="url(#ah-ink)" points="120,${B} 890,${B} 890,16 232,16 232,${108 - T6F_R - 1}"/>`
    + [S.s4, S.s5, S.s7, S.s10].map(([x, y]) => `<polyline class="w ink1" points="${x},${y + T6F_R} ${x},${B}"/>`).join("")
    + edge(S.s0, S.s1) + edge(S.s1, S.s2) + edge(S.s1, S.s6) + edge(S.s1, S.s10) + edge(S.s2, S.s3) + edge(S.s2, S.s5) + edge(S.s6, S.s7) + edge(S.s3, S.s4)
    + lines(150, 196, ["op = 0000011 (lw)", "OR", "op = 0100011 (sw)"])
    + lines(345, 196, ["op =", "0110011", "(R-type)"], "end")
    + lines(640, 188, ["op = 1100011", "(beq)"], "start")
    + lines(108, 400, ["op =", "0000011", "(lw)"], "end")
    + lines(234, 398, ["op =", "0100011", "(sw)"], "start");
  // the answer, in blue: each part animates during its own step, then stays
  const now = k => n === k, fade = (k, d = 0) => `<g class="${now(k) ? "appear" : ""}" style="animation-delay:${d}s">`;
  const [x, y, title, sig] = T6F_S11, r = T6F_R + 6;
  if (n >= 5) o = o.replace(`<circle cx="420" cy="108" r="${T6F_R}" class="st6"/>`, `<circle cx="420" cy="108" r="${T6F_R}" class="st6 cur"/>`)
    + fade(5) + tx(420, 150, "ImmSrc = B type", "sm onT") + "</g>";
  // while the pen draws the arrow, its head waits (an invisible copy carries it) until the line arrives
  if (n >= 1) o += (now(1) ? edge(S.s1, T6F_S11, "on pen", "none", r) + fade(1, 1) + edge(S.s1, T6F_S11, "on", "on", r).replace("<polyline", '<polyline style="stroke:none"') + "</g>" : edge(S.s1, T6F_S11, "used", "on", r))
    + fade(1, .8) + tx(482, 204, "op = 1101011", "onT", "end") + tx(488, 220, "(beqi)", "onT", "end") + "</g>";
  if (n >= 2) o += `<circle cx="${x}" cy="${y}" r="${r}" pathLength="1" class="st6 cur${now(2) ? " pen" : ""}"/>` + fade(2, .9) + tx(x, y - 47, title, "onT") + "</g>";
  if (n >= 3) o += sig.map((s, i) => fade(3, i * .35) + tx(x, y - 28 + i * 15, s, "sm onT") + "</g>").join("");
  if (n >= 4) o += `<polyline class="w ${now(4) ? "on pen" : "used"}" pathLength="1" points="${x},${y + r} ${x},${B}"/>`;
  return o;
}

Object.assign(FIGS, {
  t6ledr: {
    label: "Test 6 Question 2: the single-cycle datapath, with LEDR drawn in", init: { n: 0 }, w: 900,
    ctl: [{ k: "n", step: T6L_NOTE.length - 1 }],
    draw: ({ n }) => {
      const { t, W, R, clk, dot, ap } = T6, has = i => n >= i, now = i => n === i;
      let add = "";
      if (has(1)) add += dot(1330, 235, now(1)) + W(now(1), 0, "1330,235", "1330,640") + ap(now(1), .9, R(1290, 640, 1390, 683, now(1) ? "cur" : "") + t(1340, 669, "= 1000 ?", 21) + t(1340, 560, "ALUResult[3:0]", 17, "start"));
      if (has(2)) add += dot(1463, 120, now(2)) + W(now(2), 0, "1463,120", "1560,120", "1560,640", "1425,640", "1425,670", "1440,670") + W(now(2), .3, "1390,661", "1410,661", "1410,690", "1440,690")
        + ap(now(2), .9, `<path class="${now(2) ? "bx cur" : "gt"}" d="M1440,658 h20 a22,22 0 0 1 0,44 h-20 z"/>`) + ap(now(2), 1.2, t(1520, 668, "en", 19));
      if (has(3)) add += W(now(3), 0, "1482,680", "1580,680") + dot(1270, 335, now(3)) + W(now(3), .3, "1270,335", "1270,712", "1580,712")
        + ap(now(3), 1, R(1580, 650, 1660, 728, now(3) ? "cur" : "") + clk(1620, 650) + t(1620, 640, "CLK", 16) + t(1632, 696, "LEDR", 16) + t(1586, 676, "EN", 12, "start") + t(1586, 722, "D", 12, "start"))
        + ap(now(3), 1.3, t(1420, 736, "WriteData[0]", 18));
      if (has(4)) add += W(now(4), 0, "1660,690", "1790,690") + ap(now(4), .8, t(1735, 680, "LEDR", 18) + t(1735, 716, "to the LED", 16));
      return { h: 392, svg: `<g class="t6" transform="scale(0.5)">${t6single()}${add}</g>`, note: T6L_NOTE[n] };
    } },

  t6multi: {
    label: "Test 6 Question 3: the multicycle datapath, with BEQI's change", init: { n: 0 }, w: 900,
    ctl: [{ k: "n", step: T6M_NOTE.length - 1 }],
    draw: ({ n }) => {
      const { t, R, ap } = T6;
      let add = "";
      if (n >= 1) add += ap(n === 1, 0, `<polygon class="bx cur" points="785,840 980,806 980,866 785,866"/>` + t(882, 850, "Extend", 17))
        + ap(n === 1, .5, t(882, 900, "+ immB type: Instr[24:20], sign-extended", 18, "middle", "onT") + t(990, 286, "ImmSrc_2:0 (now 3 bits)", 17, "start", "onT"));
      const paths = T6M_PATHS[n] || [];
      add += paths.map((p, i) => `<polyline class="w on pen" pathLength="1" style="animation-delay:${i * .25}s" points="${p.join(" ")}"/>`).join("");
      const vals = { 2: [[580, 478, "OldPC = 0x100"], [1040, 820, "ImmExt = 16 (B type)"], [1400, 640, "+ → 0x110"]], 3: [[1060, 578, "A = −3"], [1040, 820, "ImmExt = −3 (immB)"], [1400, 640, "− → 0"], [1020, 410, "Zero = 1"]], 4: [[300, 98, "PCWrite = 1"], [1600, 730, "0x110"], [900, 935, "Result = 0x110 → PC"]] }[n] || [];
      add += vals.map(([x, y, s], i) => ap(true, .6 + i * .25, t(x, y, s, 19, "start", "onT"))).join("");
      return { h: 480, svg: `<g class="t6" transform="scale(0.5)">${t6multi()}${add}</g>`, note: T6M_NOTE[n] };
    } },  // the test's pictures as printed, for the top of each lesson step (the answer comes at the end)
  t6ledr0: { label: "Test 6 Question 2: the single-cycle datapath", init: {}, w: 900, draw: () => ({ ...FIGS.t6ledr.draw({ n: 0 }), note: "" }) },
  t6multi0: { label: "Test 6 Question 3: the multicycle datapath", init: {}, w: 900, draw: () => ({ ...FIGS.t6multi.draw({ n: 0 }), note: "" }) },
  t6fsm0: { label: "Test 6 Question 3: the FSM", init: {}, w: 900, draw: () => ({ h: 810, svg: t6fsm(0), note: "" }) },
  t6fsm: {
    label: "Test 6 Question 3 (b): the FSM, with BEQI drawn in", init: { n: 0 }, w: 900,
    ctl: [{ k: "n", step: T6F_NOTE.length - 1 }],
    draw: ({ n }) => ({ h: 810, svg: t6fsm(n), note: T6F_NOTE[n] }) },
});
