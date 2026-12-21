// Checks the pictures: node tools/figcheck.js (every lesson, and the examples in docs/spec.md), or node tools/figcheck.js <file.md ...>.
// Every ```figure block is read and drawn in many states. Nothing may throw, come out as NaN or undefined, or
// draw two nets on top of each other. The first part checks the drawing tools against independent truth.
const fs = require("fs"), path = require("path"), assert = require("assert"), root = path.join(__dirname, "..");
global.marked = { parseInline: t => t, use() {} };
const src = ["draw.js", "figures.js"].map(f => path.join(root, "app", f)).filter(fs.existsSync).map(f => fs.readFileSync(f, "utf8")).join("\n");
const { DRAW, FIGS, readFigure, parseCircuit, layoutCircuit } = new Function(src + "; return { DRAW, FIGS, readFigure, parseCircuit, layoutCircuit };")();

const draw = (f, s) => { const d = f.draw(s), all = d.svg + d.note; assert(d.h > 0 && !/undefined|NaN|\[object/.test(all), "bad drawing: " + all.match(/.{0,50}(undefined|NaN|\[object).{0,30}/)?.[0]); return d; };
const bitsOf = s => Object.keys(s).filter(k => s[k] === 0 || s[k] === 1).filter(k => k !== "n");
function states(f, s0) {  // the start, every input combination (up to 8 inputs), every button, step and slider end
  draw(f, s0); const ks = bitsOf(s0).slice(0, 8);
  for (let i = 0; i < 1 << ks.length; i++) { const s = structuredClone(s0); ks.forEach((k, j) => s[k] = i >> j & 1); draw(f, s); }
  for (const c of f.ctl || []) {
    const s = structuredClone(s0);
    if (c.opts) c.opts.forEach(o => { s[c.k] = o; f.act?.(s, c.k); draw(f, s); });
    else if (c.range) c.range.slice(0, 2).forEach(v => { s[c.k] = v; draw(f, s); });
    else if (c.act) for (let i = 0; i < 4; i++) { f.act(s, c.act); draw(f, s); }
    else if (c.live) for (let i = 0; i < 40; i++) { const b = c.live(s); f.act(s, b[i * 7 % b.length].act); draw(f, s); }
    else if (c.step) for (let i = c.min || 0; i <= (typeof c.step === "function" ? c.step(s) : c.step); i++) { s[c.k] = i; draw(f, s); }
  }
}
function overlaps(lines) {  // two different nets may cross but never run along each other
  const segs = [...layoutCircuit(parseCircuit(lines)).nets.values()].flatMap(e => e.paths.flatMap(p => p.slice(1).map((b, i) => ({ id: e.id, a: p[i], b }))));
  for (const p of segs) for (const q of segs) if (p.id < q.id) for (const [u, v] of [[0, 1], [1, 0]]) {
    if (Math.abs(p.a[u] - p.b[u]) > .6 || Math.abs(q.a[u] - q.b[u]) > .6 || Math.abs(p.a[u] - q.a[u]) > 2) continue;
    const len = Math.min(Math.max(p.a[v], p.b[v]), Math.max(q.a[v], q.b[v])) - Math.max(Math.min(p.a[v], p.b[v]), Math.min(q.a[v], q.b[v]));
    if (len > 3) return `${p.id} and ${q.id} are drawn on top of each other`;
  }
}

// the tools themselves
const val = (text, set, out) => { const { f, s } = readFigure("circuit\n-\n" + text); Object.assign(s, set); f.draw(s); return s.val[out]; };
const G = { AND: (a, b) => a & b, OR: (a, b) => a | b, NAND: (a, b) => 1 - (a & b), NOR: (a, b) => 1 - (a | b), XOR: (a, b) => +(a !== b), XNOR: (a, b) => +(a === b) };
for (const a of [0, 1]) for (const b of [0, 1]) {
  for (const k in G) { assert.equal(val(`in a b\ny = ${k} a b`, { a, b }, "y"), G[k](a, b)); assert.equal(val(`in a b\ny = ${k} ~a b`, { a, b }, "y"), G[k](1 - a, b)); }
  for (const s of [0, 1]) assert.equal(val("in a b s\ny = MUX2 a b s", { a, b, s }, "y"), s ? b : a);
  assert.equal(val("in a b\nx = NOT a\nz = NOT b\ny = WIRE x z", { a, b }, "y"), a === b ? 1 - a : "X");
  assert.equal(val("in a b\nx = TRI a b\ny = WIRE x", { a, b }, "y"), b ? a : "z");
  const mos = t => { const { f, s } = readFigure("mos\n-\n" + t); return f.draw(Object.assign(s, { A: a, B: b })).svg.match(/Y = (\w)/)[1]; };
  assert.equal(mos("Y = up A|B ; down A&B"), String(1 - (a & b))); assert.equal(mos("Y = up A&B ; down A|B"), String(1 - (a | b)));
  assert.equal(mos("Y = up A ; down B"), a ? (b ? "0" : "z") : b ? "X" : "1");
}
for (let i = 0; i < 64; i++) { const v = [0, 1, 2, 3, 4, 5].map(k => i >> k & 1); assert.equal(val("in a b c d s1 s0\ny = MUX4 a b c d s1 s0", { a: v[0], b: v[1], c: v[2], d: v[3], s1: v[4], s0: v[5] }, "y"), v[v[4] * 2 + v[5]]); }
{ const { f, s } = readFigure("circuit\n-\nin d=1\na = REG d\nb = REG a\nout b"), seen = []; for (let i = 0; i < 3; i++) { f.draw(s); seen.push(`${s.reg.a}${s.reg.b}`); f.act(s, "clk"); } assert.deepEqual(seen, ["00", "10", "11"]); }
{ const { f, s } = readFigure("circuit\n-\nin S=1 R\nQ = NOR R P\nP = NOR S Q"); f.draw(s); assert.equal(s.val.Q, 1); s.S = 0; f.draw(s); assert.equal(s.val.Q, 1); s.R = 1; f.draw(s); s.R = 0; f.draw(s); assert.equal(s.val.Q, 0); }
assert(/never settles/.test(readFigure("circuit\n-\nin a=1\nn = AND a y\ny = NOT n").f.draw({ a: 1, reg: {}, val: {}, n: 0 }).note));
{ const { f, s } = readFigure("fields\n-\n31:25 a, 24:20 b, 19:0 c\nvalue 0x40628533"); assert(f.draw(s).svg.includes("0100000")); }
assert.equal(readFigure("plot\n-\nx 0 1 a\ny 0 1 b\nline 0,0 1,1\nline 0,1 1,0").f.draw({ v: 0 }).svg.match(/<polyline/g).length, 3);  // axes and both lines
assert.throws(() => readFigure("plot\n-\nx 0 1 a\ny 0 1 b"));
{ const { f, s } = readFigure("kmap\n-\ncols AB\nrows CD\n1 0 0 1\n0 0 0 0\n0 0 0 0\n1 0 0 1\ncircle 3-0 3-0 | x"), svg = f.draw({ n: 1 }).svg; assert.equal((svg.match(/class="ring/g) || []).length, 4); assert.equal((svg.match(/big onT/g) || []).length, 4); }  // corners: one ring piece per corner
assert.throws(() => readFigure("kmap\n-\ncols AB\nrows C\n1 1 0 0\n0 0 0 0\ncircle 0 1-2"));  // covers a 0
assert.throws(() => readFigure("kmap\n-\ncols AB\nrows C\n1 1 1 0\n0 0 0 0\ncircle 0 0-2"));  // 3 wide
assert.throws(() => readFigure("kmap\n-\ncols AB\nrows C\n1 1 1 0"));  // wrong number of rows
for (const k in FIGS) states(FIGS[k], structuredClone(FIGS[k].init));

const files = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(path.join(root, "lessons")).filter(f => f.endsWith(".md")).map(f => path.join(root, "lessons", f)).concat(path.join(root, "docs", "spec.md"));
let n = 0, bad = 0;
for (const file of files) {
  const text = fs.readFileSync(file, "utf8");
  for (const m of text.matchAll(/^(`{3,}|~{3,})figure\n([^]*?)^\1\s*$/gm)) {
    n++;
    try { const { f, s } = readFigure(m[2]); states(f, s); if (/^circuit\b/.test(m[2])) { const o = overlaps(m[2].trim().split("\n").slice(2).map(l => l.trim()).filter(Boolean)); if (o) throw Error(o); } }
    catch (e) { bad++; console.log(`${path.basename(file, ".md")}:${text.slice(0, m.index).split("\n").length}: picture: ${e.message}`); }
  }
}
console.log(bad ? `${bad} of ${n} pictures have a problem` : `${n} pictures ok`);
process.exit(bad ? 1 : 0);
