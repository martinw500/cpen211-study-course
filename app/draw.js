// Interactive pictures. A ```figure block starts with a name: one of DRAW (circuit, mos, states, wave, fields, map,
// plot, bars, kmap), then a caption line and lines that describe the picture, or one of FIGS (figures.js), then a caption.
// Syntax with examples: docs/spec.md. Blue and thick = 1 or the path in use, grey = 0, dashed = not connected.
const FIGS = {};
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
function transistor(x, y, type, name, g, top, bottom, id = "") {  // g = null: just the symbol, for "which gate is this?"
  const plain = g === null, on = plain || (type === "p" ? !g : !!g), w = (v, ...p) => plain ? line("ink", ...p) : wire(v, ...p);
  return w(top, `${x},${y - 35}`, `${x},${y - 14}`) + w(bottom, `${x},${y + 14}`, `${x},${y + 35}`)
    + (on ? w(top ?? bottom, `${x},${y - 14}`, `${x},${y + 14}`) : line("open", `${x},${y + 14}`, `${x + 15},${y - 11}`))
    + `<line class="plate" x1="${x - 12}" x2="${x - 12}" y1="${y - 15}" y2="${y + 15}"/>`
    + (type === "p" ? `<circle class="bub" cx="${x - 18}" cy="${y}" r="5"/>` : "")
    + w(g, `${x - (type === "p" ? 24 : 13)},${y}`, `${x - 42},${y}`)
    + txt(x - 47, y + 5, plain ? name : `${name}=${g}`, "sm", "end") + txt(x + 22, y + (plain ? 4 : -1), id || type + "MOS", "sm", "start") + (plain ? "" : txt(x + 22, y + 15, on ? "closed" : "open", on ? "sm onT" : "sm mut", "start"));
}

const GATE = {
  and: (x, y) => `<path class="gt" d="M${x},${y} h20 a20,20 0 0 1 0,40 h-20 z"/>`,
  or: (x, y) => `<path class="gt" d="M${x},${y} q12,20 0,40 q28,0 42,-20 q-14,-20 -42,-20 z"/>`,
};

// ---- pictures described in the lesson itself ----
// DRAW[type](data lines) returns a figure like the ones in FIGS.
const esc2 = t => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const tw = (t, px = 7.6) => String(t).length * px;  // rough text width
const halo = (x, y, t, cls = "", a) => txt(x, y, esc2(t), "halo " + cls, a);

// Order-keeping placement: centres as near `want` as possible, at least gap[i] between neighbours i and i + 1.
function spread(want, gap) {
  let off = 0; const cum = want.map((_, i) => off += i ? gap[i - 1] : 0), st = [];
  want.forEach((w, i) => { let b = { v: w - cum[i], n: 1 }; while (st.length && st.at(-1).v > b.v) { const a = st.pop(); b = { v: (a.v * a.n + b.v * b.n) / (a.n + b.n), n: a.n + b.n }; } st.push(b); });
  return st.flatMap(b => Array(b.n).fill(b.v)).map((v, i) => v + cum[i]);
}

const LOGIC = {
  NOT: a => 1 - a[0], BUF: a => a[0], AND: a => +a.every(Boolean), OR: a => +a.some(Boolean), NAND: a => +!a.every(Boolean), NOR: a => +!a.some(Boolean),
  XOR: a => a.reduce((x, y) => x ^ y), XNOR: a => 1 - a.reduce((x, y) => x ^ y),
};
const isBit = v => v === 0 || v === 1;
function nodeValue(n, get) {
  const a = n.ins.map(p => { const v = get(p.id); return p.inv && isBit(v) ? 1 - v : v; });
  if (LOGIC[n.kind]) {
    if (/^N?AND$/.test(n.kind) && a.includes(0)) return n.kind === "AND" ? 0 : 1;  // one known input can be enough
    if (/^N?OR$/.test(n.kind) && a.includes(1)) return n.kind === "OR" ? 1 : 0;
    return a.every(isBit) ? LOGIC[n.kind](a) : undefined;
  }
  if (n.kind === "MUX2") return isBit(a[2]) ? a[a[2]] : undefined;
  if (n.kind === "MUX4") return isBit(a[4]) && isBit(a[5]) ? a[a[4] * 2 + a[5]] : undefined;
  if (n.kind === "TRI" || n.kind === "SW") return isBit(a[1]) ? (a[1] ? a[0] : "z") : undefined;
  if (n.kind === "WIRE") { const d = a.filter(v => v !== "z"); return !d.length ? "z" : d.includes(undefined) ? undefined : d.every(v => v === d[0]) ? d[0] : "X"; }
}

// circuit: `in a=1 b`, `y = AND a ~b {#3}`, `m = [box / second line] a@port b`, `out y`, `label n "text"`, `step a b | note`.
// Using a name before its own line makes a feedback wire. "quoted text" is a plain label used as an input.
function parseCircuit(lines) {
  const N = new Map(), g = { N, labels: {}, steps: [], init: {} };
  const add = n => { N.set(n.id, n); return n; };
  const split = s => s.match(/"[^"]*"(?:@\S+)?|\S+/g) || [], defs = new Set(lines.map(l => l.match(/^(\w+)\s*=/)?.[1]).filter(Boolean));
  const ins = s => split(s).map(t => {
    const inv = t[0] === "~"; if (inv) t = t.slice(1);
    const at = t.match(/@([^@"]+)$/), raw = at ? t.slice(0, at.index) : t, q = raw[0] === '"', [id, out] = q ? [raw + N.size] : raw.split(".");  // each quoted label is its own wire
    if (!N.has(id) && !defs.has(id)) add({ id, kind: "text", text: q ? raw.slice(1, -1) : raw, ins: [] });
    if (out && !defs.has(id)) throw Error("unknown name " + id);
    return { id: out ? id + "." + out : id, node: id, out, inv, port: at?.[1].replace(/_/g, " ") };
  });
  for (const l of lines) {
    let m;
    if ((m = l.match(/^in\s+(.*)/))) split(m[1]).forEach(t => { const [k, v] = t.split("="); add({ id: k, kind: "in", text: k, ins: [] }); g.init[k] = +(v || 0); });
    else if ((m = l.match(/^out\s+(.*)/))) split(m[1]).forEach(t => { const p = ins(t)[0]; add({ id: "out:" + t, kind: "out", text: p.port || p.out || p.node, port: p.port, ins: [{ ...p, port: "" }] }); });
    else if ((m = l.match(/^label\s+(\S+)\s+"(.*)"/))) g.labels[m[1]] = m[2];
    else if ((m = l.match(/^step\s+([^|]*)\|\s*(.*)/))) g.steps.push([split(m[1]), m[2]]);
    else if ((m = l.match(/^(\w+)\s*=\s*(?:\[([^\]]*)\]|(\w+))\s*([^{]*)(?:\{([^}]*)\})?$/))) {
      const kind = m[3] || "box";
      if (m[3] && !LOGIC[kind] && !/^(MUX2|MUX4|TRI|SW|WIRE|REG)$/.test(kind)) throw Error("unknown part " + kind);
      add({ id: m[1], kind, text: m[2]?.split(" / ") || [], ins: ins(m[4]), sub: m[5] });
    } else throw Error("can't read: " + l);
  }
  const list = [...N.values()], at = new Map(list.map((n, i) => [n.id, i]));
  list.forEach(n => n.ins.forEach(p => { const s = N.get(p.node); if (!s) throw Error("unknown name " + p.node); p.back = at.get(p.node) >= at.get(n.id); if (p.out && !(s.outs ||= []).includes(p.out)) s.outs.push(p.out); }));
  list.forEach(n => n.outs?.sort());
  return g;
}

function layoutCircuit(g) {
  const list = [...g.N.values()], mux = { MUX2: ["0", "1", "s"], MUX4: ["00", "01", "10", "11", "s1", "s0"], TRI: ["", "en"], SW: ["", "on"] };
  for (const n of list) {
    const k = n.ins.length; n.ins.forEach((p, i) => p.port ??= mux[n.kind]?.[i] || "");
    if (n.kind === "in") [n.w, n.h] = [tw(n.text = g.labels[n.id] || n.text, 8.4) + 40, 32];
    else if (n.kind === "text") [n.w, n.h] = [tw(n.text = g.labels[n.id] || n.text) + 6, 24];
    else if (n.kind === "out") [n.w, n.h, n.text] = [0, 0, n.port || g.labels[n.ins[0].id] || n.text], [n.w, n.h] = [tw(n.text, 9) + 60, 26];
    else if (n.kind === "WIRE") [n.w, n.h] = [8, Math.max(10, k * 18)];
    else if (LOGIC[n.kind]) [n.w, n.h] = [(/^(NOT|BUF)$/.test(n.kind) ? 32 : 44) + (/^N|^XN/.test(n.kind) ? 11 : 0), Math.max(34, k * 17 + 6)];
    else {
      const t = n.kind === "REG" ? ["reg"] : n.kind === "SW" ? ["switch"] : n.kind === "TRI" ? ["tristate"] : n.kind.startsWith("MUX") ? ["mux"] : n.text; n.text = t;
      const pl = Math.max(0, ...n.ins.map(p => tw(p.port, 6.4))), pr = Math.max(0, ...(n.outs || []).map(o => tw(o, 6.4)));
      [n.w, n.h] = [Math.max(n.kind === "REG" ? 44 : 50, Math.max(...t.map(x => tw(x, 7.3))) + 20 + (pl ? pl + 6 : 0) + (pr ? pr + 6 : 0)), Math.max(36, t.length * 17 + 16, k * 20 + 10, (n.outs?.length || 0) * 26 + 10)]; n.pl = pl; n.pr = pr;
    }
    n.inY = i => (i + 1) * n.h / (k + 1) - n.h / 2; n.outY = o => o ? (n.outs.indexOf(o) + 1) * n.h / (n.outs.length + 1) - n.h / 2 : 0;
  }
  const users = id => list.flatMap(n => n.ins.filter(p => p.node === id && !p.back).map(p => [n, p]));
  list.forEach(n => n.L = Math.max(0, ...n.ins.filter(p => !p.back).map(p => g.N.get(p.node).L + 1)));
  const last = Math.max(...list.filter(n => n.kind !== "out").map(n => n.L)) + 1;
  list.forEach(n => { if (n.kind === "out") n.L = last; });
  list.forEach(n => { if (n.kind === "text") { const u = users(n.id).map(([v]) => v.L); if (u.length) n.L = Math.max(0, Math.min(...u) - 1); } });
  // nets: one per (node, output port); long nets get a pass-through slot in every layer they cross
  const nets = new Map(), layers = Array.from({ length: last + 1 }, () => []);
  list.forEach(n => layers[n.L].push({ n, h: n.h, y: 0 })); const item = new Map(layers.flat().map(i => [i.n.id, i]));
  list.forEach(n => n.ins.forEach((p, i) => { const s = g.N.get(p.node); if (!nets.has(p.id)) nets.set(p.id, { id: p.id, s, out: p.out, to: [], slots: {} }); nets.get(p.id).to.push({ n, i, p }); }));
  for (const e of nets.values()) {
    const far = Math.max(e.s.L + 1, ...e.to.filter(t => !t.p.back).map(t => t.n.L));
    for (let l = e.s.L + 1; l < far; l++) layers[l].push(e.slots[l] = { slot: e, h: 6, y: 0 });
  }
  const links = { in: new Map(), out: new Map() }, link = (a, ao, b, bo) => { (links.out.get(a) || links.out.set(a, []).get(a)).push([b, bo, ao]); (links.in.get(b) || links.in.set(b, []).get(b)).push([a, ao, bo]); };
  for (const e of nets.values()) {
    const src = item.get(e.s.id), at = l => l === e.s.L ? [src, e.s.outY(e.out)] : [e.slots[l], 0];
    for (const l in e.slots) link(...at(l - 1), e.slots[l], 0);
    e.to.filter(t => !t.p.back).forEach(t => link(...at(t.n.L - 1), item.get(t.n.id), t.n.inY(t.i)));
  }
  const gap = (a, b) => (a.h + b.h) / 2 + (a.slot || b.slot ? 12 : 16) + (LOGIC[a.n?.kind] || a.n?.sub ? 8 : 0),  // room for the name under a gate
    avg = a => a.reduce((x, y) => x + y, 0) / a.length;
  layers.forEach(L => { let y = 0; L.forEach((i, k) => { if (k) y += gap(L[k - 1], i); i.y = y; }); });
  const pull = (L, dir) => L.map(i => { const k = links[dir].get(i); return k ? avg(k.map(([o, oo, mo]) => o.y + oo - mo)) : i.y; });
  const place = (L, dir, sort) => { let w = pull(L, dir); if (sort) { const o = L.map((x, k) => [w[k], k, x]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); L.splice(0, L.length, ...o.map(x => x[2])); w = o.map(x => x[0]); } spread(w, L.slice(1).map((x, k) => gap(L[k], x))).forEach((y, k) => L[k].y = y); };
  for (let r = 0; r < 12; r++) { layers.slice(1).forEach(L => place(L, "in", r < 8)); if (r < 11) layers.slice(0, -1).reverse().forEach(L => place(L, "out", r > 0 && r < 8)); }
  // straighten small kinks where there is room
  layers.slice(1).forEach(L => L.forEach((i, k) => { const p = links.in.get(i); if (p?.length !== 1) return; const y = p[0][0].y + p[0][1] - p[0][2], up = L[k - 1], dn = L[k + 1]; if (Math.abs(y - i.y) < 12 && (!up || y - up.y >= gap(up, i) - 4) && (!dn || dn.y - y >= gap(i, dn) - 4)) i.y = y; }));
  // Nets between two layers, and which of two must turn first: one leaving at height y, before one arriving at y.
  const endsOf = (e, l) => e.to.filter(t => !t.p.back && t.n.L === l + 1).map(t => item.get(t.n.id).y + t.n.inY(t.i)).concat(e.slots[l + 1] ? e.slots[l + 1].y : []);
  const startOf = (e, l) => e.s.L === l ? item.get(e.s.id).y + e.s.outY(e.out) : e.slots[l]?.y;
  const first = (a, b) => a !== b && a.y0 !== undefined && b.ends.some(y => Math.abs(y - a.y0) < 5) && a.ends.some(y => Math.abs(y - a.y0) > 1);
  const sorted = T => { const rest = [...T], out = []; while (rest.length) { const k = rest.findIndex(b => !rest.some(a => first(a, b))); if (k < 0) return { out: out.concat(rest), stuck: rest }; out.push(rest.splice(k, 1)[0]); } return { out }; };
  for (let l = last - 1; l >= 0; l--) for (let r = 0; r < 12; r++) {  // three nets can block each other in a ring: shift one source a little
    const { stuck } = sorted([...nets.values()].map(e => ({ e, y0: startOf(e, l), ends: endsOf(e, l) })).filter(t => t.y0 !== undefined && t.ends.length)); if (!stuck) break;
    const t = stuck[r % stuck.length], it = t.e.s.L === l ? item.get(t.e.s.id) : t.e.slots[l], L = layers[l], k = L.indexOf(it);
    it.y += (L[k + 1]?.y ?? 1e9) - it.y >= it.y - (L[k - 1]?.y ?? -1e9) ? 6 : -6;
  }
  const all = layers.flat(), top = Math.min(...all.map(i => i.y - i.h / 2)); all.forEach(i => i.y += 20 - top); list.forEach(n => n.y = item.get(n.id).y);
  let bottom = Math.max(...all.map(i => i.y + i.h / 2 + (i.n?.sub || LOGIC[i.n?.kind] ? 16 : 4)));
  // wires: between layers, each net gets its own vertical track
  let x = 14; const width = layers.map(L => Math.max(0, ...L.map(i => i.n?.w || 0))), left = [], tracks = [];
  const backs = [...nets.values()].filter(e => e.to.some(t => t.p.back)); backs.forEach((e, k) => e.floor = bottom + 12 + k * 14); if (backs.length) bottom += backs.length * 14 + 8;
  layers.forEach((L, l) => {
    left[l] = x; x += width[l];
    const T = [];
    for (const e of nets.values()) {
      const y0 = e.s.L === l ? e.s.y + e.s.outY(e.out) : e.slots[l]?.y, ends = e.to.filter(t => !t.p.back && t.n.L === l + 1).map(t => t.n.y + t.n.inY(t.i));
      if (e.slots[l + 1]) ends.push(e.slots[l + 1].y); if (e.floor && e.s.L === l) ends.push(e.floor);
      if (y0 !== undefined && ends.length) T.push({ e, y0, ends });
      if (e.floor) { const b = e.to.filter(t => t.p.back && t.n.L === l + 1).map(t => t.n.y + t.n.inY(t.i)); if (b.length) T.push({ e, floor: 1, ends: [e.floor, ...b] }); }
    }
    const order = sorted(T).out;
    const lab = Math.max(0, ...T.filter(t => t.e.s.L === l && !t.floor).map(t => tw(netLabel(g, t.e), 6.8)));
    const turn = order.filter(t => t.floor || t.ends.some(y => Math.abs(y - t.y0) > 1));
    turn.forEach((t, k) => t.x = x + 12 + lab + k * 11); T.forEach(t => t.x ??= x + 12); tracks[l] = T;
    if (l < last) x += 26 + lab + turn.length * 11;
  });
  // a first-layer feedback target needs a track on its left
  const W = x + 10, shift = list.some(n => n.L === 0 && n.ins.some(p => p.back)) ? 26 + backs.length * 10 : 0;
  list.forEach(n => n.x = left[n.L] + (n.kind === "in" || n.kind === "text" ? width[n.L] - n.w : n.kind === "out" ? 0 : (width[n.L] - n.w) / 2) + shift);
  for (const e of nets.values()) {
    e.paths = []; e.dots = []; const sx = e.s.x + e.s.w;
    const runs = tracks.flatMap((T, l) => T.filter(t => t.e === e).map(t => ({ ...t, l })));
    e.tag = [sx + 5, e.s.y + e.s.outY(e.out) - 6];
    for (const t of runs) {
      const X = t.x + shift, start = t.floor ? null : t.l === e.s.L ? sx : left[t.l] + shift;
      const to = y => { const u = e.to.find(v => v.n.L === t.l + 1 && !!v.p.back === !!t.floor && v.n.y + v.n.inY(v.i) === y); return u ? u.n.x - (u.p.inv ? 11 : 0) + (/^X?N?OR$/.test(u.n.kind) ? 5 : 0) : left[t.l + 1] + shift; };
      if (t.floor) t.ends.slice(1).forEach(y => e.paths.push([[X, e.floor], [X, y], [to(y), y]]));
      else t.ends.forEach(y => y === e.floor ? e.paths.push([[start, t.y0], [X, t.y0], [X, y]], [[X, y], [Math.min(...tracks.flatMap(Q => Q.filter(q => q.e === e && q.floor).map(q => q.x + shift)), X), y]]) : e.paths.push(Math.abs(y - t.y0) <= 1 ? [[start, t.y0], [to(y), t.y0]] : [[start, t.y0], [X, t.y0], [X, y], [to(y), y]]));
      const ys = t.ends.filter(y => t.floor || Math.abs(y - t.y0) > 1), up = ys.filter(y => y < t.y0), dn = ys.filter(y => y > t.y0);
      if (!t.floor && t.ends.length > 1) e.dots.push([X, t.y0]); [up.sort((a, b) => b - a), dn.sort((a, b) => a - b)].forEach(q => q.slice(0, -1).forEach(y => e.dots.push([X, y])));
    }
    for (const t of runs) if (!t.floor && t.l !== e.s.L) e.paths.push([[left[t.l] + shift, t.y0], [left[t.l] + width[t.l] + shift, t.y0]]);
    for (const t of e.to) if (t.n.L === 0 && t.p.back) { const X = 8 + backs.indexOf(e) * 10, y = t.n.y + t.n.inY(t.i); e.paths.push([[X, e.floor], [X, y], [t.n.x - (t.p.inv ? 11 : 0), y]], [[X, e.floor], [tracks[e.s.L].find(q => q.e === e && !q.floor).x + shift, e.floor]]); }
  }
  return { nets, list, W: W + shift, h: bottom + 8 };
}
const netLabel = (g, e) => e.s.kind === "in" || e.s.kind === "text" ? "" : g.labels[e.id] ?? (e.s.kind === "text" || e.s.kind === "box" || e.out || e.s.id[0] === "_" || e.to.length && e.to.every(t => t.n.kind === "out") ? "" : e.s.id);

const DRAW = {
  circuit(lines) {
    const g = parseCircuit(lines), L = layoutCircuit(g), list = L.list, regs = list.filter(n => n.kind === "REG"), live = Object.keys(g.init).length > 0;
    const f = { w: Math.max(FW, L.W), init: { ...g.init, n: g.steps.length ? 1 : 0, reg: Object.fromEntries(regs.map(r => [r.id, 0])), val: {} }, ctl: [], label: "Circuit" };
    if (regs.length && live) f.ctl.push({ act: "clk", text: "Clock edge" });
    if (g.steps.length) f.ctl.push({ k: "n", step: g.steps.length, min: 1 });
    const settle = s => {
      const get = id => s.val[id];
      for (const k in g.init) s.val[k] = s[k]; list.forEach(n => { if (n.kind === "text" && /^[01]$/.test(n.text)) s.val[n.id] = +n.text; }); if (live) regs.forEach(r => s.val[r.id] = s.reg[r.id]);
      for (let r = 0; r < 60; r++) {
        let same = true;
        for (const n of list) if (!["in", "text", "out", "box", "REG"].includes(n.kind)) { const v = nodeValue(n, get); if (v !== s.val[n.id]) { s.val[n.id] = v; same = false; } }
        if (r === 0 && list.some(n => n.ins.some(p => p.back && n.kind !== "REG"))) for (const n of list) if (LOGIC[n.kind] && s.val[n.id] === undefined) { s.val[n.id] = 0; same = false; }  // a loop of gates has to start somewhere
        if (same) return true;
      }
      return false;
    };
    f.act = (s, k) => { if (k === "clk") { settle(s); const next = regs.map(r => s.val[r.ins[0].id]); regs.forEach((r, i) => { if (isBit(next[i])) s.reg[r.id] = next[i]; }); } };
    f.draw = s => {
      const calm = settle(s), step = g.steps[s.n - 1], now = new Set(step?.[0] || []), was = new Set(g.steps.slice(0, Math.max(0, s.n - 1)).flatMap(x => x[0])), dx = (f.w - L.W) / 2;
      const cls = e => step ? (now.has(e.id) ? "on flow" : was.has(e.id) ? "used" : "thin") : !calm ? "ink" : s.val[e.id] === "X" ? "short" : s.val[e.id] === "z" ? "z" : isBit(s.val[e.id]) ? bitCls(s.val[e.id]) : "ink";
      let o = "";
      for (const e of L.nets.values()) { const c = cls(e); o += e.paths.map(p => line(c, ...p.map(q => q.map(v => +v.toFixed(1)).join(",")))).join("") + e.dots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" class="dt ${c}"/>`).join(""); }
      for (const n of list) {
        const { x, y, w, h } = n, t = y - h / 2, inv = /^(NOT|NAND|NOR|XNOR)$/.test(n.kind), bw = w - (inv ? 11 : 0);
        n.ins.forEach((p, i) => { if (p.inv) o += `<circle class="bub" cx="${x - 5.5}" cy="${y + n.inY(i)}" r="5"/>`; });
        if (n.kind === "in") o += txt(x + w - 38, y + 5, esc2(n.text), "", "end") + bit(x + w - 15, y, n.id, s[n.id]);
        else if (n.kind === "text") o += txt(x + w - 5, y + 5, esc2(n.text), "", "end");
        else if (n.kind === "out") { const v = s.val[n.ins[0].id]; o += txt(x + 6, y + 5, esc2(n.text) + (live && v !== undefined && calm ? ` = ${v}` : ""), v === 1 ? "onT" : v === "X" ? "badT" : "", "start"); }
        else if (n.kind === "WIRE") { const v = s.val[n.id], vc = v === "z" ? "z" : v === "X" ? "short" : isBit(v) ? bitCls(v) : "ink"; o += `<line class="w ${vc}" x1="${x + 4}" x2="${x + 4}" y1="${y + n.inY(0)}" y2="${y + n.inY(n.ins.length - 1)}"/>` + n.ins.map((_, i) => line(vc, `${x},${y + n.inY(i)}`, `${x + 4},${y + n.inY(i)}`)).join("") + line(vc, `${x + 4},${y}`, `${x + 8},${y}`) + `<circle cx="${x + 4}" cy="${y}" r="4" class="dt ${vc}"/>`; }
        else if (LOGIC[n.kind]) {
          if (/AND/.test(n.kind)) o += `<path class="gt" d="M${x},${t} h${bw - h / 2 > 6 ? bw - h / 2 : 6} a${bw - h / 2 > 6 ? h / 2 : bw - 6},${h / 2} 0 0 1 0,${h} H${x} z"/>`;
          else if (/OR/.test(n.kind)) o += `<path class="gt" d="M${x},${t} q12,${h / 2} 0,${h} q${bw * .66},0 ${bw},${-h / 2} q${-bw * .33},${-h / 2} ${-bw},${-h / 2} z"/>` + (n.kind[0] === "X" ? `<path class="gt" style="fill:none" d="M${x - 6},${t} q12,${h / 2} 0,${h}"/>` : "");
          else o += `<path class="gt" d="M${x},${y - 15} v30 l${bw},-15 z"/>`;
          if (inv) o += `<circle class="bub" cx="${x + w - 5.5}" cy="${y}" r="5"/>`;
          o += txt(x + bw / 2, t + h + 13, n.kind + (n.sub ? " " + esc2(n.sub) : ""), "xs");
        } else {
          const hot = step && now.has(n.id) ? "cur" : "", cut = n.kind.startsWith("MUX"), mid = x + (n.pl ? n.pl + 6 : 0) + (w - (n.pl ? n.pl + 6 : 0) - (n.pr ? n.pr + 6 : 0)) / 2;
          o += cut ? `<path class="bx ${hot}" d="M${x},${t} L${x + w},${t + 9} V${t + h - 9} L${x},${t + h} z"/>` : `<rect class="bx ${hot}" x="${x}" y="${t}" width="${w}" height="${h}" rx="4"/>`;
          if (n.kind === "REG") o += `<path class="plate" style="fill:none;stroke-width:1.5" d="M${x},${t + h - 13} l8,5 l-8,5"/>`;
          const text = n.kind === "SW" ? ["switch", s.val[n.ins[1].id] === 1 ? "closed" : s.val[n.ins[1].id] === 0 ? "open" : ""] : n.text;
          o += text.map((q, i) => txt(mid, y + 5 + (i - (text.length - 1) / 2) * 17, esc2(q), i ? "sm mut" : "")).join("") + n.ins.map((p, i) => p.port ? txt(x + 5, y + n.inY(i) + 4, esc2(p.port), "xs", "start") : "").join("") + (n.outs || []).map(q => txt(x + w - 5, y + n.outY(q) + 4, esc2(q), "xs", "end")).join("");
          if (n.sub) o += txt(x + w / 2, t + h + 13, esc2(n.sub), "xs");
        }
      }
      for (const e of L.nets.values()) { const t = netLabel(g, e); if (t) o += halo(e.tag[0], e.tag[1], t, "sm " + (s.val[e.id] === 1 ? "onT" : ""), "start"); }
      const bad = list.some(n => s.val[n.id] === "X"), fl = list.some(n => n.kind === "WIRE" && s.val[n.id] === "z");
      return { h: L.h, svg: `<g transform="translate(${dx},0)">${o}</g>`, note: step ? step[1] : bad ? "<b>Short circuit:</b> two outputs drive one wire with different values." : fl ? "Nothing drives the wire, so it <b>floats</b> (z)." : !calm ? "It <b>never settles</b>: every change comes back around and causes another one." : live ? "Click an input to flip it." + (regs.length ? " Registers change only on a clock edge." : "") : "" };
    };
    return f;
  },

  // mos: one line per stage, `Y = up A#P1|B#P2 ; down A#N1&B#N2^mid`. & is series, | is parallel, A' is NOT A, #P1 names a
  // transistor, ^mid names the wire above it. `up n:` or `down p:` swaps the type. ```figure mos static``` shows symbols only, with nothing to click.
  mos(lines, opts) {
    const plain = opts.includes("static");
    const parse = src => { const t = src.match(/\w+'?(?:#\w+)?|\^\w+|[()&|]/g); let i = 0;
      const or = () => { const k = [and()]; while (t[i] === "|") { i++; k.push(and()); } return k.length > 1 ? { op: "|", k } : k[0]; }, and = () => { const k = [atom()]; while (t[i] === "&") { i++; k.push(atom()); } return k.length > 1 ? { op: "&", k } : k[0]; };
      const atom = () => { let e; if (t[i] === "(") { i++; e = or(); i++; } else { const [v, id] = t[i++].split("#"); e = { v, id }; } if (t[i]?.[0] === "^") e.mid = t[i++].slice(1); return e; }; return or(); };
    const vars = e => e.v ? [e.v] : e.k.flatMap(vars), size = e => { if (e.v) return [e.w = 150, e.h = 70]; const z = e.k.map(size); return e.op === "&" ? [e.w = Math.max(...z.map(q => q[0])), e.h = z.reduce((a, q) => a + q[1], 0)] : [e.w = z.reduce((a, q) => a + q[0], 0), e.h = Math.max(...z.map(q => q[1])) + 24]; };
    const stages = lines.map(l => { const m = l.match(/^(\w+)\s*=\s*(.*)/); if (!m) throw Error("can't read: " + l); const st = { y: m[1] }; m[2].split(";").forEach(p => { const q = p.trim().match(/^(up|down)\s+(?:([np]):)?\s*(.+)$/); if (!q) throw Error("can't read: " + p); st[q[1]] = parse(q[3]); st[q[1] + "T"] = q[2] || (q[1] === "up" ? "p" : "n"); }); return st; });
    const made = new Set(stages.map(s => s.y)), inputs = [...new Set(stages.flatMap(s => [s.up, s.down].filter(Boolean).flatMap(vars)).map(v => v.replace("'", "")))].filter(v => !made.has(v));
    stages.forEach(s => { s.w = Math.max(...[s.up, s.down].filter(Boolean).map(e => size(e)[0])) + 76; });
    const hu = Math.max(0, ...stages.map(s => s.up?.h || 0)), hd = Math.max(0, ...stages.map(s => s.down?.h || 0)), total = stages.reduce((a, s) => a + s.w, 70);
    return { w: Math.max(FW, total + 20), label: "Transistor circuit", init: Object.fromEntries(inputs.map(v => [v, 0])),
      draw: st => {
        const val = { ...st }, get = v => v.endsWith("'") ? (isBit(val[v.slice(0, -1)]) ? 1 - val[v.slice(0, -1)] : undefined) : val[v], on = (e, T) => e.v ? get(e.v) === (T === "n" ? 1 : 0) : e.op === "&" ? e.k.every(k => on(k, T)) : e.k.some(k => on(k, T));
        const wr = plain ? (v, ...p) => line("ink", ...p) : wire, net = (e, T, x, y, a, b) => (e.mid ? halo(x + (e.op === "|" ? e.w / 2 - e.k.at(-1).w / 2 : 0) + 8, y + (e.op === "|" ? 4 : 14), e.mid, "sm", "start") : "") + draw(e, T, x, y, a, b), draw = (e, T, x, y, a, b) => {
          if (e.v) return transistor(x, y + 35, T, e.v, plain ? null : get(e.v) ?? "?", a, b, e.id);
          if (e.op === "&") { let o = "", t = y; e.k.forEach((k, i) => { const v = j => j === 0 ? a : j === e.k.length ? b : e.k.slice(0, j).every(q => on(q, T)) ? a : e.k.slice(j).every(q => on(q, T)) ? b : null; o += net(k, T, x, t, v(i), v(i + 1)); t += k.h; }); return o; }
          const H = e.h - 24, xs = []; let l = x - e.w / 2, o = "";
          e.k.forEach(k => { const c = l + k.w / 2; xs.push(c); o += wr(a, `${c},${y}`, `${c},${y + 12}`) + net(k, T, c, y + 12, a, b) + wr(b, `${c},${y + 12 + k.h}`, `${c},${y + 12 + H + 12}`); l += k.w; });
          return o + wr(a, `${xs[0]},${y}`, `${xs.at(-1)},${y}`) + wr(b, `${xs[0]},${y + e.h}`, `${xs.at(-1)},${y + e.h}`);
        };
        const shift = (Math.max(FW, total + 20) - total) / 2, yT = 28, yY = yT + (hu ? hu + 22 : 14), yB = yY + (hd ? hd + 22 : 14); let x = 70 + shift, o = "", notes = [];
        for (const s of stages) {
          const u = s.up && on(s.up, s.upT), d = s.down && on(s.down, s.downT), v = u && d ? "X" : u ? 1 : d ? 0 : "z"; val[s.y] = v; const c = x + (s.w - 76) / 2 + 6, pv = isBit(v) ? v : null;
          if (s.up) o += `<line class="rail ${plain ? "ink" : "on"}" x1="${c - 50}" x2="${c + 50}" y1="${yT}" y2="${yT}"/>` + txt(c - 56, yT + 5, "VDD", "sm", "end") + wr(1, `${c},${yT}`, `${c},${yY - 11 - s.up.h}`) + net(s.up, s.upT, c, yY - 11 - s.up.h, 1, pv) + wr(pv, `${c},${yY - 11}`, `${c},${yY}`);
          if (s.down) o += `<line class="rail ${plain ? "ink" : "off"}" x1="${c - 50}" x2="${c + 50}" y1="${yB}" y2="${yB}"/>` + txt(c - 56, yB + 5, "GND", "sm", "end") + wr(pv, `${c},${yY}`, `${c},${yY + 11}`) + net(s.down, s.downT, c, yY + 11, pv, 0) + wr(0, `${c},${yY + 11 + s.down.h}`, `${c},${yB}`);
          o += line(plain ? "ink" : v === "X" ? "short" : bitCls(pv), `${c},${yY}`, `${x + s.w - 78},${yY}`) + (plain ? `<circle cx="${c}" cy="${yY}" r="4"/>` : dot(c, yY, pv)) + txt(x + s.w - 72, yY + 5, plain ? s.y : `${s.y} = ${v}`, plain ? "" : v === 1 ? "onT" : v === "X" ? "badT" : "", "start");
          const weak = v === 1 && s.upT === "n" || v === 0 && s.downT === "p";
          notes.push(v === "X" ? `${s.y}: <b>both paths are closed</b>, so VDD is shorted to GND.` : v === "z" ? `${s.y}: no closed path, so it <b>floats</b> (z).` : `${s.y} is joined to ${v ? "VDD" : "GND"}, so ${s.y} = ${v}${weak ? ", but only a <b>weak</b> " + v : ""}.`);
          x += s.w;
        }
        if (!plain) o += inputs.map((v, i) => txt(14, yY - (inputs.length - 1) * 21 + i * 42 + 5, v, "", "start") + bit(50, yY - (inputs.length - 1) * 21 + i * 42, v, st[v])).join("");
        return { h: yB + 20, svg: o, note: plain ? "" : notes.join(" ") };
      } };
  },

  // `-> A!` draws a short stub instead of a long arrow back, and `note A | text` is shown while the machine is in A.
  // states: `A*/0 : w=0 -> A, w=1 -> B`. * is the reset state, /0 its Moore output. `A@0,1` puts A in column 0, row 1.
  states(lines) {
    const S = new Map(), notes = {}; let k = 0;
    for (const l of lines) { const nt = l.match(/^note\s+(\S+)\s*\|\s*(.*)/); if (nt) { notes[nt[1]] = nt[2]; continue; } const m = l.match(/^([\w-]+)(\*?)(?:@([\d.]+),([\d.]+))?(?:\/(\S+))?\s*(?::\s*(.*))?$/); if (!m) throw Error("can't read: " + l);
      S.set(m[1], { id: m[1], star: !!m[2], c: +(m[3] ?? k), r: +(m[4] ?? 0), out: m[5], go: (m[6] || "").split(m[6]?.includes(";") ? /;\s*/ : /,\s+(?=[^,]*->)/).filter(Boolean).map(e => { const q = e.match(/^(.*?)\s*->\s*([\w-]+)(!?)$/); if (!q) throw Error("can't read: " + e); return { on: q[1].trim(), to: q[2], stub: !!q[3] }; }) }); k++; }
    const L = [...S.values()]; L.forEach(s => s.go.forEach(e => { if (!S.has(e.to)) throw Error("unknown state " + e.to); }));
    const cols = Math.max(...L.map(s => s.c)), rows = Math.max(...L.map(s => s.r)), R = Math.max(30, ...L.map(s => [...s.id].reduce((w, c) => w + (/[A-Z_]/.test(c) ? 9.8 : 7.8), 0) / 2 + 7)), lab = Math.max(...L.flatMap(s => s.go.filter(e => e.to !== s.id && !e.stub).map(e => tw(e.on, 6.8))), 30);
    const dx = Math.max(R * 2 + 34 + (rows ? lab / 2 : lab), cols < 3 ? 190 : 0), dy = R * 2 + 84, spans = (a, b) => Math.abs(a.c - b.c), flat = rows === 0, loopUp = s => flat || s.r < rows;
    // every arrow's curve, then the drawing is shifted and sized to fit them
    const arcs = L.flatMap(a => a.go.map((e, i) => {
      const b = S.get(e.to), [x1, y1, x2, y2] = [a.c * dx, a.r * dy, b.c * dx, b.r * dy], nth = a.go.slice(0, i).filter(q => q.to === e.to).length;
      if (e.stub) return { a, e, nth, p: [[x1, y1 + R + 2], [x1, y1 + R + 20], [x1, y1 + R + 34]], lx: x1, ly: y1 + R + 50, text: `${e.on ? e.on + ", " : ""}to ${b.id}` };
      if (a === b) { const k = loopUp(a) ? -1 : 1; return { a, e, nth, p: [[x1 - 14, y1 + k * (R - 4)], [x1 - 30, y1 + k * (R + 36)], [x1 + 30, y1 + k * (R + 36)], [x1 + 14, y1 + k * (R - 3)]], lx: x1, ly: y1 + k * (R + 32 + nth * 15) + (k > 0 ? 12 : 0) }; }
      const len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len, twin = b.go.some(q => q.to === a.id && !q.stub);
      const far = y1 === y2 && spans(a, b) > 1 || !flat && L.some(s => { const px = s.c * dx - x1, py = s.r * dy - y1, t = px * ux + py * uy; return s !== a && s !== b && Math.abs(px * uy - py * ux) < R && t > 0 && t < len; });
      const bend = far ? (spans(a, b) + Math.abs(a.r - b.r)) * 46 + 14 : twin ? 26 : 0, mx = (x1 + x2) / 2 + uy * bend, my = (y1 + y2) / 2 - ux * bend, edge = (px, py) => { const g = Math.hypot(mx - px, my - py); return [px + (mx - px) / g * (R + 2), py + (my - py) / g * (R + 2)]; };
      const [sx, sy] = edge(x1, y1), [ex, ey] = edge(x2, y2);
      return { a, e, nth, p: [[sx, sy], [mx, my], [ex, ey]], lx: (sx + 2 * mx + ex) / 4 + (Math.abs(ux) <= .3 ? (uy > 0 ? 1 : -1) * (tw(e.on, 6.8) / 2 + 6) : 0), ly: (sy + 2 * my + ey) / 4 + (ux > .3 ? -6 - nth * 15 : ux < -.3 ? 15 + nth * 15 : 4 + nth * 15) };
    }));
    const xs = L.map(s => s.c * dx).flatMap(x => [x - R - 8, x + R + 8]).concat(L.filter(s => s.star).map(s => s.c * dx - R - 66), arcs.flatMap(q => [q.lx - tw(q.e.on, 6.8) / 2 - 4, q.lx + tw(q.e.on, 6.8) / 2 + 4])), ys = L.flatMap(s => [s.r * dy - R - 8, s.r * dy + R + 8]).concat(arcs.flatMap(q => [q.ly - 16, q.ly + 8]));
    const wide = Math.max(...xs) - Math.min(...xs), W = Math.max(FW, wide + 8), ox = (W - wide) / 2 - Math.min(...xs), oy = 6 - Math.min(...ys), X = s => s.c * dx + ox, Y = s => s.r * dy + oy, H = Math.max(...ys) + oy + 6;
    const start = (L.find(s => s.star) || L[0]).id;
    return { w: W, label: "State machine", init: { S: start, path: [] }, ctl: [{ live: st => S.get(st.S).go.map((e, i) => ({ act: "go" + i, text: `${e.on || "next edge"} → ${e.to}` })).concat({ act: "rst", text: "Reset" }) }],
      act: (st, key) => { if (key === "rst") [st.S, st.path] = [start, []]; else if (key.startsWith("go")) { const e = S.get(st.S).go[+key.slice(2)]; st.S = e.to; st.path = [...st.path, e.on || "edge"].slice(-6); } else if (key.startsWith("st:")) st.S = key.slice(3); },
      draw: st => {
        let o = "", t = "";
        for (const { a, e, nth, p, lx, ly, text = e.on } of arcs) {
          const hot = st.S === a.id ? "on" : "thin", q = p.map(([x, y]) => `${(x + ox).toFixed(1)},${(y + oy).toFixed(1)}`);
          if (!nth) o += `<path class="w ${hot}" d="M${q[0]} ${q.length > 3 ? "C" : "Q"}${q.slice(1).join(" ")}" marker-end="url(#ah-${hot})"/>`;
          if (text) t += halo(lx + ox, ly + oy, text, "sm " + (hot === "on" ? "onT" : ""));
        }
        for (const s of L) { const x = X(s), y = Y(s); if (s.star) o += arrow("ink", `${x - R - 26},${y}`, `${x - R - 2},${y}`) + txt(x - R - 29, y + 4, "reset", "xs", "end");
          o += `<circle class="st ${s.id === st.S ? "cur" : ""}" data-bit="st:${s.id}" cx="${x}" cy="${y}" r="${R}"/>` + txt(x, y + (s.out !== undefined ? -1 : 5), s.id, "np") + (s.out !== undefined ? txt(x, y + 15, s.out.includes("=") ? s.out : `out ${s.out}`, "xs np") : ""); }
        const cur = S.get(st.S);
        return { h: H, svg: o + t, note: `Now in <b>${cur.id}</b>${cur.out !== undefined ? `, output ${cur.out}` : ""}${notes[cur.id] ? `: ${marked.parseInline(notes[cur.id])}` : ""}. ${cur.go.length ? "Press a button to take that arrow." : "No arrow leaves it."}${st.path.length ? ` Last arrows taken: ${esc2(st.path.join("; "))}.` : ""}` };
      } };
  },

  // wave: `clk: 0*5 1*5 0*5`, buses `q: [x]5 [9]10`, `axis 0 5 ns` (first value, step, unit), `mark 17 text`, `shade 10 20 text`.
  wave(lines) {
    const R = [], marks = [], shade = []; let t0 = 0, every = 0, unit = "", scale = 1;
    for (const l of lines) { let m;
      if ((m = l.match(/^axis\s+(\S+)\s+(\S+)\s*(\S*)\s*(?:x(\S+))?/))) [t0, every, unit, scale] = [+m[1], +m[2], m[3], +(m[4] || 1)];
      else if ((m = l.match(/^mark\s+(\S+)\s*(.*)/))) marks.push([+m[1], m[2]]);
      else if ((m = l.match(/^shade\s+(\S+)\s+(\S+)\s*(.*)/))) shade.push([+m[1], +m[2], m[3]]);
      else if ((m = l.match(/^([^:]+):\s*(.*)/))) { let t = 0; const seg = [...m[2].matchAll(/\[([^\]]*)\]([\d.]+)|([01?xz])(?:\*([\d.]+))?/g)].map(q => { const len = +(q[2] || q[4] || 1), r = { a: t, b: t += len, v: q[1] ?? q[3], bus: q[1] !== undefined }; return r; }); if (!seg.length) throw Error("can't read: " + l); R.push({ n: m[1].trim(), seg, end: t }); }
      else throw Error("can't read: " + l); }
    const end = Math.max(...R.map(r => r.end)), gx = Math.max(60, ...R.map(r => tw(r.n, 7.4) + 18)), px = (FW - gx - 16) / end, top = marks.length || shade.some(s => s[2]) ? 34 : 12, x = t => gx + t * px, h = top + R.length * 44 + (every ? 26 : 6);
    const show = t => +((t0 + t) * scale).toFixed(2);
    return { label: "Waveforms", init: { t: null },
      act: (s, k) => { if (k.startsWith("t:")) s.t = +k.slice(2); },
      draw: s => {
        let o = shade.map(([a, b, t]) => `<rect class="hi" x="${x(a)}" y="${top - 6}" width="${(b - a) * px}" height="${R.length * 44 + 4}"/>` + txt(x((a + b) / 2), top - 14, esc2(t), "xs")).join("");
        if (every) for (let t = 0; t <= end + 1e-9; t += every / scale) o += `<line class="edge" style="opacity:.45" x1="${x(t)}" x2="${x(t)}" y1="${top - 4}" y2="${top + R.length * 44}"/>` + txt(x(t), top + R.length * 44 + 16, show(t) + (t ? "" : unit ? " " + unit : ""), "xs");
        R.forEach((r, i) => { const lo = top + 30 + i * 44, hi = lo - 24; o += txt(gx - 10, lo - 7, esc2(r.n), "sm", "end"); let p = [];
          const flush = () => { if (p.length) o += line(/clk/i.test(r.n) ? "ink" : "on2", ...p); p = []; };
          r.seg.forEach(g => { const [a, b] = [x(g.a), x(g.b)];
            if (g.bus || !"01".includes(g.v)) { flush(); o += `<path class="bus ${/^[x?]$/.test(g.v) ? "unk" : ""}" d="M${a},${(lo + hi) / 2} l4,-12 H${b - 4} l4,12 l-4,12 H${a + 4} z"/>` + txt((a + b) / 2, (lo + hi) / 2 + 5, esc2(g.v), "sm"); }
            else p.push(`${a},${g.v === "1" ? hi : lo}`, `${b},${g.v === "1" ? hi : lo}`); }); flush(); });
        marks.forEach(([t, n]) => o += `<line class="edge strong" style="stroke-width:1.2" x1="${x(t)}" x2="${x(t)}" y1="${top - 6}" y2="${top + R.length * 44}"/>` + txt(Math.min(x(t), FW - tw(n, 5.8) / 2 - 4), top - 12, esc2(n), "xs"));
        if (s.t !== null) o += `<line class="cursor" x1="${x(s.t)}" x2="${x(s.t)}" y1="${top - 6}" y2="${top + R.length * 44}"/>`;
        const hits = end <= 64 ? end : 64, w = end / hits;
        for (let i = 0; i < hits; i++) o += `<rect class="hit" data-bit="t:${end > 64 ? Math.round((i + .5) * w) : (i + .5) * w}" x="${x(i * w)}" y="${top - 6}" width="${w * px}" height="${R.length * 44 + 6}"/>`;
        const at = r => r.seg.find(g => s.t < g.b)?.v;
        return { h, svg: o, note: s.t === null ? "Click anywhere on the waves to read every signal at that moment." : `${every ? `At ${show(s.t)}${unit ? " " + unit : ""}: ` : "Here: "}` + R.filter(at).map(r => `${esc2(r.n)} = <b>${esc2(at(r))}</b>`).join(", ") + "." };
      } };
  },

  // fields: `31:25 funct7, 24:20 rs2`, then optional `value 0xFFC4A303` or rows `srli: 0000000, shamt`.
  fields(lines) {
    const F = [], rows = []; let value = null;
    for (const l of lines) { const v = l.match(/^value\s+(\S+)/), r = l.match(/^([\w./ ]+):\s+(.*)/); if (v) value = BigInt(v[1]); else if (r && !/^\d+$/.test(r[1])) rows.push([r[1], r[2].split(/,\s*/)]); else l.split(/,\s*/).forEach(q => { const m = q.match(/^(\d+)(?::(\d+))?\s+(.+)$/); if (!m) throw Error("can't read: " + q); F.push({ hi: +m[1], lo: +(m[2] ?? m[1]), n: m[3] }); }); }
    const gx = rows.length ? 60 : 10, n = F[0].hi - F.at(-1).lo + 1, W = FW - gx - 10, need = F.map(f => Math.max(tw(f.n, 7.4) + 12, (f.hi - f.lo + 1) * W / n * .72, 34)), sum = need.reduce((a, b) => a + b, 0), wd = need.map(q => q * W / sum);
    if (value !== null) rows.push(["", F.map(f => (value >> BigInt(f.lo) & (1n << BigInt(f.hi - f.lo + 1)) - 1n).toString(2).padStart(f.hi - f.lo + 1, "0"))]);
    return { label: "Bit fields", init: { f: -1 }, act: (s, k) => { if (k.startsWith("f:")) s.f = +k.slice(2); },
      draw: s => { let x = gx, o = ""; F.forEach((f, i) => { const w = wd[i], c = x + w / 2; o += txt(x + 3, 16, f.hi, "xs", "start") + (f.hi !== f.lo ? txt(x + w - 3, 16, f.lo, "xs", "end") : "") + `<rect class="cell ${i === s.f ? "cur" : ""}" data-bit="f:${i}" x="${x}" y="22" width="${w}" height="40"/>` + txt(c, 47, esc2(f.n), "np"); rows.forEach((r, j) => o += `<rect class="cell" x="${x}" y="${70 + j * 34}" width="${w}" height="30"/>` + txt(c, 90 + j * 34, esc2(r[1][i] ?? ""), "mono sm")); x += w; });
        rows.forEach((r, j) => o += txt(gx - 8, 90 + j * 34, esc2(r[0]), "mono sm", "end")); const f = F[s.f];
        return { h: 72 + rows.length * 34, svg: o, note: f ? `<b>${esc2(f.n)}</b>: ${f.hi === f.lo ? `bit ${f.hi}` : `bits ${f.hi} to ${f.lo}, ${f.hi - f.lo + 1} bits wide`}.` : "Click a field to see which bits it uses." }; } };
  },

  // map: one box per line, top to bottom: `address | contents | note`. Start with * to highlight, ! for a device colour, ~ for a tall box.
  map(lines) {
    const R = lines.map(l => { const m = l.match(/^([*!~]*)\s*(.*)$/), [a, b, c] = m[2].split("|").map(q => q.trim()); return { f: m[1], a, b: b || "", c: c || "", h: m[1].includes("~") ? 66 : 36 }; });
    const w = Math.max(170, ...R.map(r => tw(r.b, 7.8) + 24)), la = Math.max(...R.map(r => tw(r.a, 8))), lc = Math.max(...R.map(r => tw(r.c, 7))), W = Math.max(FW, la + w + lc + 50), x = (W - la - w - lc) / 2 + la;
    return { w: W, label: "Memory", init: {}, draw: () => { let y = 10, o = ""; for (const r of R) { o += `<rect class="cell ${r.f.includes("*") ? "cur" : r.f.includes("!") ? "dev" : ""}" x="${x}" y="${y}" width="${w}" height="${r.h}"/>` + txt(x + w / 2, y + r.h / 2 + 5, esc2(r.b)) + txt(x - 10, y + r.h / 2 + 5, esc2(r.a), "mono sm", "end") + txt(x + w + 12, y + r.h / 2 + 5, esc2(r.c), "sm mut", "start"); y += r.h; } return { h: y + 10, svg: o, note: "" }; } };
  },

  // plot: `x 0 3.3 Vin`, `y 0 3.3 Vout`, `line 0,0 1.65,0 1.65,3.3 3.3,3.3`, `guide y 2.3 VIH`. The slider follows the first line; more lines are black.
  plot(lines) {
    let ax = {}, curves = [], guides = [];
    for (const l of lines) { let m; if ((m = l.match(/^([xy])\s+(\S+)\s+(\S+)\s+(\S+)\s*(\S*)/))) ax[m[1]] = [+m[2], +m[3], m[4], m[5]]; else if ((m = l.match(/^line\s+(.*)/))) curves.push(m[1].split(/\s+/).map(p => p.split(",").map(Number))); else if ((m = l.match(/^guide\s+([xy])\s+(\S+)\s*(.*)/))) guides.push([m[1], +m[2], m[3]]); else throw Error("can't read: " + l); }
    if (!ax.x || !ax.y || !curves.length) throw Error("needs x, y and line");
    const [pts, ...more] = curves, [x0, x1, nx, ux] = ax.x, [y0, y1, ny, uy] = ax.y, X = v => 150 + (v - x0) / (x1 - x0) * 400, Y = v => 240 - (v - y0) / (y1 - y0) * 205, f = v => { for (let i = 1; i < pts.length; i++) if (v <= pts[i][0]) { const [a, b] = [pts[i - 1], pts[i]]; return a[0] === b[0] ? b[1] : a[1] + (b[1] - a[1]) * (v - a[0]) / (b[0] - a[0]); } return pts.at(-1)[1]; };
    const step = (b, a) => { const r = (b - a) / 5, p = 10 ** Math.floor(Math.log10(r)); return [1, 2, 5, 10].map(q => q * p).find(q => q >= r); }, ticks = (a, b) => { const s = step(b, a), o = []; for (let v = Math.ceil(a / s) * s; v <= b + 1e-9; v += s) o.push(+v.toFixed(4)); return o; };
    return { label: `${ny} against ${nx}`, init: { v: +((x0 + x1) * .25).toFixed(2) }, ctl: [{ k: "v", range: [x0, x1, +((x1 - x0) / 100).toPrecision(2)], text: nx, unit: ux ? " " + ux : "" }],
      draw: s => { const y = f(s.v); return { h: 285, svg: ticks(x0, x1).map(v => `<line class="grid" x1="${X(v)}" x2="${X(v)}" y1="35" y2="240"/>` + txt(X(v), 257, v, "xs")).join("") + ticks(y0, y1).map(v => `<line class="grid" x1="150" x2="550" y1="${Y(v)}" y2="${Y(v)}"/>` + txt(142, Y(v) + 4, v, "xs", "end")).join("")
        + guides.map(([a, v, t]) => (a === "x" ? `<line class="edge" x1="${X(v)}" x2="${X(v)}" y1="35" y2="240"/>` + txt(X(v), 30, esc2(t), "xs") : `<line class="edge" x1="150" x2="550" y1="${Y(v)}" y2="${Y(v)}"/>` + txt(556, Y(v) + 4, esc2(t), "xs", "start"))).join("")
        + line("ink", "150,35", "150,240", "550,240") + more.map(c => line("ink", ...c.map(p => `${X(p[0])},${Y(p[1])}`))).join("") + line("on", ...pts.map(p => `${X(p[0])},${Y(p[1])}`)) + `<line class="cursor" x1="${X(s.v)}" x2="${X(s.v)}" y1="240" y2="${Y(y)}"/><line class="cursor" x1="150" x2="${X(s.v)}" y1="${Y(y)}" y2="${Y(y)}"/><circle class="dt on" cx="${X(s.v)}" cy="${Y(y)}" r="6"/>` + txt(350, 277, `${nx}${ux ? ` (${ux})` : ""}`, "sm") + txt(100, 140, `${ny}${uy ? ` (${uy})` : ""}`, "sm", "end"),
        note: `${nx} = ${s.v}${ux ? " " + ux : ""} gives ${ny} = <b>${+y.toFixed(2)}${uy ? " " + uy : ""}</b>.` }; } };
  },

  // kmap: `cols AB`, `rows CD` or `rows y1,y0` (Gray order 00 01 11 10 is added; or list your own: `cols AB 10 00 01 11`), optional `name Y`,
  // then one line per row: 0 1 X, ? for blank, or any word. `circle rows cols | term | why` uses display positions
  // (`circle 0-1 3-0`, a range may wrap). Circles come one at a time with Back/Next; `kmap all` starts with all of them drawn,
  // and `kmap zeros` circles 0s instead of 1s (product of sums: the circles' sums are ANDed).
  kmap(lines, opts = []) {
    const names = l => (l.includes(",") ? l.split(",") : [...l]), gray = n => n === 1 ? ["0", "1"] : n === 2 ? ["00", "01", "11", "10"] : null;
    let cv, rv, ch, rh, name = ""; const G = [], C = [];
    const axis = l => { const [v, ...o] = l.trim().split(/\s+/), vs = names(v), h = o.length ? o : gray(vs.length); if (!h || h.length !== 2 ** vs.length || h.some(x => x.length !== vs.length)) throw Error("can't read: " + l); return [vs, h]; };
    for (const l of lines) { let m; if ((m = l.match(/^cols\s+(.+)/))) [cv, ch] = axis(m[1]); else if ((m = l.match(/^rows\s+(.+)/))) [rv, rh] = axis(m[1]); else if ((m = l.match(/^name\s+(.+)/))) name = m[1];
      else if ((m = l.match(/^circle\s+(\d)(?:-(\d))?\s+(\d)(?:-(\d))?\s*(?:\|\s*([^|]*?)\s*(?:\|\s*(.*))?)?$/))) C.push({ r: [+m[1], +(m[2] ?? m[1])], c: [+m[3], +(m[4] ?? m[3])], t: m[5] === "?" ? "" : m[5] || "", why: m[6] || "" });
      else G.push(l.split(/\s+/).map(v => v === "-" ? "X" : /^[01x?]$/i.test(v) ? v.toUpperCase() : v)); }
    if (!ch || !rh) throw Error("needs cols and rows with 1 or 2 inputs each");
    if (G.length !== rh.length || G.some(r => r.length !== ch.length)) throw Error(`needs ${rh.length} rows of ${ch.length} values`);
    const span = ([a, b], n) => { if (a >= n || b >= n) throw Error("circle outside the map"); const o = []; for (let i = a; ; i = (i + 1) % n) { o.push(i); if (i === b) break; } return o; };
    const zeros = opts.includes("zeros"), bad = zeros ? "1" : "0";  // `kmap zeros`: circle the 0s, for product of sums
    C.forEach(q => { q.rs = span(q.r, rh.length); q.cs = span(q.c, ch.length); if (![1, 2, 4].includes(q.rs.length) || ![1, 2, 4].includes(q.cs.length)) throw Error("a circle must be 1, 2 or 4 squares on each side");
      q.rs.forEach(r => q.cs.forEach(c => { if (G[r][c] === bad) throw Error(`circle ${q.t} covers a ${bad}`); })); });
    const word = G.flat().some(v => !/^[01X?]$/.test(v)), W = word ? Math.max(74, ...G.flat().map(v => tw(v, 9) + 16)) : 74, H = 52, X = Math.max(150, (FW - ch.length * W) / 2), Y = 64;
    const runs = ix => ix.reduce((o, i) => (o.length && o.at(-1).at(-1) === i - 1 ? o.at(-1).push(i) : o.push([i]), o), []);
    const ring = (q, k) => { const cls = "r" + (k % 4 + 1), p = 4 + k % 4 * 3; let o = "";
      for (const rr of runs([...q.rs].sort((a, b) => a - b))) for (const cc of runs([...q.cs].sort((a, b) => a - b))) {
        const open = (run, all, n) => [run[0] === 0 && all.length < n && all.includes(n - 1) ? 18 : 0, run.at(-1) === n - 1 && all.length < n && all.includes(0) ? 18 : 0];
        const [ct, cb] = open(cc, q.cs, ch.length), [rt, rb] = open(rr, q.rs, rh.length);
        o += `<rect class="ring ${cls}" x="${X + cc[0] * W + p - ct}" y="${Y + rr[0] * H + p - rt}" width="${cc.length * W - 2 * p + ct + cb}" height="${rr.length * H - 2 * p + rt + rb}" rx="20"/>`; }
      return o; };
    const cell = v => v === "?" ? "" : v, cls = v => v === "1" ? "big onT" : v === "X" ? "big r2t" : v === "0" ? "big mut" : "mono";
    const base = txt(X + ch.length * W / 2, 22, esc2(cv.join(""))) + ch.map((t, i) => txt(X + (i + .5) * W, 52, t, "mono")).join("") + txt(X - 66, Y + rh.length * H / 2 + 5, esc2(rv.join("")))
      + rh.map((t, j) => txt(X - 22, Y + (j + .5) * H + 5, t, "mono")).join("") + `<line class="grid" x1="${X - 44}" y1="${Y - 30}" x2="${X}" y2="${Y}"/>` + (name ? txt(X - 40, Y - 12, esc2(name), "big", "end") : "")
      + G.map((r, j) => r.map((v, i) => `<rect class="cell" x="${X + i * W}" y="${Y + j * H}" width="${W}" height="${H}"/>` + txt(X + (i + .5) * W, Y + (j + .5) * H + (word && !/^[01X?]$/.test(v) ? 5 : 7), esc2(cell(v)), cls(v))).join("")).join("");
    const h = Y + rh.length * H + 22, sum = C.map(q => q.t).filter(Boolean).map(t => zeros ? `(${t})` : t).join(zeros ? "" : " + ");
    return { label: "Karnaugh map", init: { n: opts.includes("all") ? C.length : 0 }, ctl: C.length ? [{ k: "n", step: C.length, text: "Circle" }] : [],
      draw: ({ n }) => ({ h, svg: base + C.slice(0, n).map(ring).join(""), note: !C.length ? "" : n === 0 ? "Press Next to circle the groups one at a time."
        : `${C[n - 1].t ? `This circle gives <b>${esc2(C[n - 1].t)}</b>. ` : ""}${esc2(C[n - 1].why)}${n === C.length && sum && C.length > 1 && C.every(q => q.t) ? ` All together: <b>${esc2(sum)}</b>.` : ""}` }) };
  },

  // bars: one row per line, `tpcq 0-50; tpd 50-450`, marks `at 500 next edge`, `unit ps`.
  bars(lines) {
    const R = [], M = []; let unit = "";
    for (const l of lines) { let m; if ((m = l.match(/^unit\s+(\S+)/))) unit = m[1]; else if ((m = l.match(/^at\s+(\S+)\s*(.*)/))) M.push([+m[1], m[2]]); else R.push(l.split(/;\s*/).map(q => { const m = q.match(/^(.*?)\s+([\d.]+)-([\d.]+)$/); if (!m) throw Error("can't read: " + q); return [m[1], +m[2], +m[3]]; })); }
    const hi = Math.max(...R.flat().map(q => q[2]), ...M.map(q => q[0])), X = v => 40 + v / hi * 600, H = 40 + R.length * 42;
    return { label: "Timeline", init: {}, draw: () => ({ h: H + 34, svg: R.map((r, j) => r.map(([t, a, b], i) => { const w = X(b) - X(a), y = 14 + j * 42; return `<rect class="seg s${(i + j) % 3 + 1}" x="${X(a)}" y="${y}" width="${w}" height="32"/>` + txt((X(a) + X(b)) / 2, y + 21, esc2(t), tw(t, 6.8) > w ? "xs halo" : "sm"); }).join("")).join("") + M.map(([v, t]) => `<line class="edge strong" style="stroke-width:1.5" x1="${X(v)}" x2="${X(v)}" y1="8" y2="${H - 18}"/>` + txt(X(v), H - 2, esc2(t), "sm") + (unit ? txt(X(v), H + 14, `${v} ${unit}`, "xs") : "")).join(""), note: "" }) };
  },
};

// A block's text -> its picture, caption lines and starting state. Throws if the description has a mistake.
function readFigure(body) {
  let [head, ...cap] = body.trim().split("\n"), [id, ...opts] = head.trim().split(/\s+/), f = FIGS[id];
  if (DRAW[id]) { f = DRAW[id](cap.slice(1).map(l => l.trim()).filter(Boolean), opts); cap = cap.slice(0, 1); }
  if (!f) throw Error("no such picture");
  const s = structuredClone(f.init); opts.filter(o => o.includes("=")).forEach(o => { const [k, v] = o.split("="); s[k] = /^\d+$/.test(v) ? +v : v; });  // `cmos gate=NAND` starts on NAND
  return { f, s, cap: cap[0] === "-" ? [] : cap };
}

function mountFigure(el, body) {
  let fig; try { fig = readFigure(body); } catch (e) { el.textContent = `Picture "${body.trim().split(/\s/)[0]}" has a mistake: ${e.message}`; el.classList.add("broken"); return; }
  const { f, s, cap } = fig;
  const W = f.w || FW, ctl = f.ctl || [];
  el.innerHTML = `${cap.length ? `<p class="cap">${marked.parseInline(cap.join(" "))}</p>` : ""}<div class="ctl"></div><div class="pic"></div><p class="note" aria-live="polite" hidden></p>`;
  const bar = $(".ctl", el), pic = $(".pic", el), sync = [];
  const max = c => typeof c.step === "function" ? c.step(s) : c.step;
  const change = k => { f.act?.(s, k); show(); };
  const button = (text, on) => { const b = document.createElement("button"); b.className = "quiet"; b.textContent = text; b.onclick = on; return b; };
  ctl.forEach(c => {
    const g = document.createElement("div"); bar.append(g);
    if (c.live) sync.push(() => g.replaceChildren(...c.live(s).map(b => button(b.text, () => change(b.act)))));
    else if (c.opts) c.opts.forEach(o => { const b = button(o, () => { s[c.k] = o; change(c.k); }); g.append(b); sync.push(() => b.setAttribute("aria-pressed", s[c.k] === o)); });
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
  const flip = t => { const k = t.closest?.("[data-bit]")?.dataset.bit; if (!k) return; if (k in s) s[k] ^= 1; change(k); [...pic.querySelectorAll("[data-bit][tabindex]")].find(b => b.dataset.bit === k)?.focus({ preventScroll: true }); };
  pic.onclick = e => flip(e.target);
  pic.onkeydown = e => { if ((e.key === "Enter" || e.key === " ") && e.target.closest("[data-bit]")) { e.preventDefault(); flip(e.target); } };
  function show() {
    const d = f.draw(s);
    pic.innerHTML = `<svg viewBox="0 0 ${W} ${d.h}" role="group" aria-label="${f.label}"><defs>${["ink", "on", "off", "thin"].map(c => `<marker id="ah-${c}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto"><path class="ah ${c}" d="M0,0 L8,4 L0,8 z"/></marker>`).join("")}</defs>${d.svg}</svg>`;
    $(".note", el).innerHTML = d.note; $(".note", el).hidden = !d.note; sync.forEach(fn => fn());
  }
  show();
}

const figureTag = text => `<div class="figure" data-src="${encodeURIComponent(text)}"></div>`;
const mountFigures = root => root.querySelectorAll(".figure[data-src]:empty").forEach(el => mountFigure(el, decodeURIComponent(el.dataset.src)));
marked.use({ renderer: { code({ text, lang }) { return lang === "figure" ? figureTag(text) : false; } } });  // also inside quiz questions (~~~figure)
