// Interactive pictures for lessons. A ```figure block names one of FIGS on its first line; the rest is the caption.
// Each figure: init (its state), ctl (buttons and sliders), draw(state) -> { h, svg, note }, optional act(state, key).
// Blue and thick = 1 (or the path in use), grey = 0, dashed = not connected.
const FW = 680;
const line = (cls, ...p) => `<polyline class="w ${cls}" points="${p.join(" ")}"/>`;
const bitCls = v => v === 1 ? "on" : v === 0 ? "off" : "z";
const wire = (v, ...p) => line(bitCls(v), ...p);
const txt = (x, y, t, cls = "", a = "middle") => `<text x="${x}" y="${y}" text-anchor="${a}" class="${cls}">${t}</text>`;
const box = (x, y, w, h, t = "", cls = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" class="bx ${cls}"/>${t && txt(x + w / 2, y + h / 2 + 5, t)}`;
const dot = (x, y, v) => `<circle cx="${x}" cy="${y}" r="4" class="dt ${bitCls(v)}"/>`;
// A clickable bit: click it (or Tab to it and press Enter) to flip state[k].
const bit = (x, y, k, v, name = k) => `<g class="bit ${bitCls(v)}" data-bit="${k}" role="button" tabindex="0" aria-label="${name} is ${v}, press to flip"><rect x="${x - 15}" y="${y - 15}" width="30" height="30" rx="6"/>${txt(x, y + 5, v)}</g>`;
const arrow = (cls, ...p) => `<polyline class="w ${cls}" marker-end="url(#ah-${cls.split(" ")[0]})" points="${p.join(" ")}"/>`;
const hex = n => "0x" + n.toString(16).toUpperCase();

// One transistor as a switch, centred on (x, y) and 70 tall. g = its gate input.
function transistor(x, y, type, name, g, top, bottom) {
  const on = type === "p" ? !g : !!g;
  return wire(top, `${x},${y - 35}`, `${x},${y - 14}`) + wire(bottom, `${x},${y + 14}`, `${x},${y + 35}`)
    + (on ? wire(top ?? bottom, `${x},${y - 14}`, `${x},${y + 14}`) : line("open", `${x},${y + 14}`, `${x + 15},${y - 11}`))
    + `<line class="plate" x1="${x - 12}" x2="${x - 12}" y1="${y - 15}" y2="${y + 15}"/>`
    + (type === "p" ? `<circle class="bub" cx="${x - 18}" cy="${y}" r="5"/>` : "")
    + wire(g, `${x - (type === "p" ? 24 : 13)},${y}`, `${x - 42},${y}`)
    + txt(x - 47, y + 5, `${name}=${g}`, "sm", "end") + txt(x + 22, y - 1, type + "MOS", "sm", "start") + txt(x + 22, y + 15, on ? "closed" : "open", on ? "sm onT" : "sm mut", "start");
}

const GATE = {
  and: (x, y) => `<path class="gt" d="M${x},${y} h20 a20,20 0 0 1 0,40 h-20 z"/>`,
  or: (x, y) => `<path class="gt" d="M${x},${y} q12,20 0,40 q28,0 42,-20 q-14,-20 -42,-20 z"/>`,
};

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
const STAGE = { F: "fetch", D: "read registers", E: "ALU", M: "data memory", W: "write register", d: "waits (stall)", f: "waits (stall)", x: "thrown away" };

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

const FIGS = {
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

  kmap: {
    init: { c: "Both" }, label: "Karnaugh map with circled groups", ctl: [{ k: "c", opts: ["No circles", "First circle", "Second circle", "Both"] }],
    draw: ({ c }) => {
      const on = [[0, 0, 0, 0], [0, 1, 1, 1]], X = 200, Y = 70, W = 80, H = 60, a = c === "First circle" || c === "Both", b = c === "Second circle" || c === "Both";
      let s = txt(X + 160, 24, "AB") + ["00", "01", "11", "10"].map((t, i) => txt(X + 40 + i * W, 55, t, "mono")).join("") + txt(140, Y + 65, "C") + txt(175, Y + 36, "0", "mono") + txt(175, Y + 96, "1", "mono");
      on.forEach((r, j) => r.forEach((v, i) => s += `<rect class="cell" x="${X + i * W}" y="${Y + j * H}" width="${W}" height="${H}"/>` + txt(X + 40 + i * W, Y + 36 + j * H, v, v ? "big onT" : "big mut")));
      if (a) s += `<rect class="ring r1" x="${X + W + 7}" y="${Y + H + 7}" width="${2 * W - 14}" height="${H - 14}" rx="22"/>` + txt(X + 1.5 * W, 218, "BC", "big r1t");
      if (b) s += `<rect class="ring r2" x="${X + 2 * W + 3}" y="${Y + H + 3}" width="${2 * W - 6}" height="${H - 6}" rx="26"/>` + txt(X + 3.3 * W, 218, "AC", "big r2t");
      return { h: 235, svg: s, note: { "No circles": "Three 1s in a row. Neighbouring squares differ in exactly one input.", "First circle": "Across this circle AB goes 01 → 11. A changes, so it drops out. B = 1 and C = 1 stay: <b>BC</b>.", "Second circle": "Across this circle AB goes 11 → 10. B changes, so it drops out. A = 1 and C = 1 stay: <b>AC</b>.", Both: "The circles overlap on ABC, which is fine. OR them together: <b>Y = BC + AC</b>." }[c] };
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
        + tag(38, 140, `PCSrc=${+taken}`) + tag(285, 122, `RegWrite=${rw}`) + tag(275, 320, "") + tag(315, 280, `ImmSrc=${is}`, "start") + tag(398, 168, `ALUSrc=${as}`) + tag(464, 117, alu === "x" ? "" : `ALU: ${alu}`) + tag(575, 145 - 24, `MemWrite=${mw}`) + tag(668, 112, `ResultSrc=${rs}`),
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
};

function mountFigure(el, body) {
  const [id, ...cap] = body.trim().split("\n"), f = FIGS[id.trim()];
  if (!f) { el.textContent = `Missing picture: ${id}`; return; }
  const s = structuredClone(f.init), W = f.w || FW, ctl = f.ctl || [];
  el.innerHTML = `${cap.length ? `<p class="cap">${marked.parseInline(cap.join(" "))}</p>` : ""}<div class="ctl"></div><div class="pic"></div><p class="note" aria-live="polite"></p>`;
  const bar = $(".ctl", el), pic = $(".pic", el), sync = [];
  const max = c => typeof c.step === "function" ? c.step(s) : c.step;
  const change = k => { f.act?.(s, k); show(); };
  const button = (text, on) => { const b = document.createElement("button"); b.className = "quiet"; b.textContent = text; b.onclick = on; return b; };
  ctl.forEach(c => {
    const g = document.createElement("div"); bar.append(g);
    if (c.opts) c.opts.forEach(o => { const b = button(o, () => { s[c.k] = o; change(c.k); }); g.append(b); sync.push(() => b.setAttribute("aria-pressed", s[c.k] === o)); });
    else if (c.act) g.append(button(c.text, () => change(c.act)));
    else if (c.range) {
      const l = document.createElement("label"), out = document.createElement("span"), r = document.createElement("input");
      r.type = "range"; [r.min, r.max, r.step] = c.range; r.oninput = () => { s[c.k] = +r.value; show(); }; l.append(out, r); g.append(l);
      sync.push(() => { r.value = s[c.k]; out.textContent = `${c.text} = ${s[c.k]}${c.unit}`; });
    } else if (c.step) {
      const min = c.min || 0, back = button("Back", () => { s[c.k]--; show(); }), next = button("Next", () => { s[c.k] = s[c.k] >= max(c) ? min : s[c.k] + 1; show(); }), at = document.createElement("span");
      g.append(back, next, at);
      sync.push(() => { back.disabled = s[c.k] <= min; next.textContent = s[c.k] >= max(c) ? "Start over" : "Next"; at.textContent = `${c.text || "Step"} ${s[c.k]} of ${max(c)}`; });
    }
  });
  const flip = t => { const k = t.closest?.("[data-bit]")?.dataset.bit; if (!k) return; if (k in s) s[k] ^= 1; change(k); $(`[data-bit="${k}"][tabindex]`, pic)?.focus({ preventScroll: true }); };
  pic.onclick = e => flip(e.target);
  pic.onkeydown = e => { if ((e.key === "Enter" || e.key === " ") && e.target.closest("[data-bit]")) { e.preventDefault(); flip(e.target); } };
  function show() {
    const d = f.draw(s);
    pic.innerHTML = `<svg viewBox="0 0 ${W} ${d.h}" role="group" aria-label="${f.label}"><defs>${["ink", "on", "off", "thin"].map(c => `<marker id="ah-${c}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto"><path class="ah ${c}" d="M0,0 L8,4 L0,8 z"/></marker>`).join("")}</defs>${d.svg}</svg>`;
    $(".note", el).innerHTML = d.note; sync.forEach(fn => fn());
  }
  show();
}
