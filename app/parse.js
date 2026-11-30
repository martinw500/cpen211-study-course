// Pure lesson parsing. Classic script in the browser, module in Node tests.
function parseQuiz(text) {
  const q = [], opts = [], accept = [], why = [], hints = [];
  for (const line of text.split("\n")) {
    let m;
    if ((m = line.match(/^- \[( |x)\] (.*)$/))) {
      const i = m[2].indexOf(" :: ");
      opts.push({ text: i < 0 ? m[2] : m[2].slice(0, i), right: m[1] === "x", why: i < 0 ? "" : m[2].slice(i + 4) });
    }
    else if ((m = line.match(/^= (.*)$/))) accept.push(m[1]);
    else if ((m = line.match(/^> ?(.*)$/))) why.push(m[1]);
    else if ((m = line.match(/^hint:\s*(.*)$/))) hints.push(m[1]);
    else q.push(line);
  }
  return { q: q.join("\n"), opts, accept, why: why.join("\n"), hints };
}

function parseKV(text) {
  return Object.fromEntries(text.split("\n").filter(l => l.includes(":")).map(l => {
    const i = l.indexOf(":");
    return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
  }));
}

function parseCode(text) {
  const r = { title: "", lang: "sv", mode: "method", prompt: "", hints: [], starter: "", check: "", solution: "", starterPasses: false };
  const prompt = [];
  let section = null, buf = [], inFence = false;
  for (const line of text.split("\n")) {
    let m;
    if (section) {
      if (line === "~~~") { r[section] = buf.join("\n"); section = null; }
      else buf.push(line);
    } else if (inFence) {
      prompt.push(line);
      if (line.trim() === "~~~") inFence = false;
    } else if ((m = line.match(/^~~~(starter|check|solution)\s*$/))) { section = m[1]; buf = []; }
    else if (line.startsWith("~~~")) { inFence = true; prompt.push(line); }
    else if ((m = line.match(/^title:\s*(.*)$/))) r.title = m[1];
    else if ((m = line.match(/^mode:\s*(.*)$/))) r.mode = m[1];
    else if ((m = line.match(/^lang:\s*(.*)$/))) r.lang = m[1].trim();
    else if ((m = line.match(/^hint:\s*(.*)$/))) r.hints.push(m[1]);
    else if (/^starter:\s*passes\s*$/.test(line)) r.starterPasses = true;
    else prompt.push(line);
  }
  r.prompt = prompt.join("\n").trim();
  return r;
}

function flattenCourse(course) {
  const out = [];
  for (const m of course.modules) {
    const groups = m.units ? m.units.map(u => [u.title, u.lessons]) : [[null, m.lessons]];
    for (const [unit, lessons] of groups)
      for (const l of lessons) if (!l.coming) out.push({ ...l, module: m.n, unit, stepped: !!m.units });
  }
  return out;
}

if (typeof module !== "undefined") module.exports = { parseQuiz, parseKV, parseCode, flattenCourse };
