// CPEN 211 course page. Lessons are markdown in /lessons; ```quiz and ```exercise
// blocks become interactive. Progress lives in localStorage.
const KEY = "cpen211-progress";
const state = { quiz: {}, ex: {}, seen: {}, skip: {}, flag: {}, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
const save = () => localStorage.setItem(KEY, JSON.stringify(state));
let course, practiceRoot, hasClaude = true, lessons = [], counts = {}, texts = {};
const $ = (s, el = document) => el.querySelector(s);
const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// ---- block parsing ----
const countBlocks = (md, stepped) => (md.match(stepped ? /^```(quiz|code)\s*$/gm : /^```(quiz|exercise|code)\s*$/gm) || []).length;

// ---- progress ----
function lessonDone(id, own) {  // own: ignore lessons marked done by hand
  if (state.skip[id] && !own) return Math.max(counts[id], 1);
  const stepped = lessons.find(l => l.id === id).stepped;  // exercises don't block a stepped lesson
  const ids = Object.keys(state.quiz).concat(stepped ? [] : Object.keys(state.ex));
  return ids.filter(k => k.startsWith(id + ":") && (state.quiz[k] || state.ex[k] === "done")).length;
}
function dotClass(id, own) {
  if (state.skip[id] && !own) return "done";
  const n = counts[id], d = lessonDone(id, own);
  if (n === 0) return state.seen[id] ? "done" : "";
  return d >= n ? "done" : d > 0 || state.seen[id] ? "part" : "";
}

// ---- sidebar + home ----
// Flagged questions (state.flag[key], key like "m2-adt-2:q3") show as a red ⚑ after the lesson, unit, module and step.
const flags = ids => Object.keys(state.flag).filter(k => ids.some(i => k.startsWith(i + ":"))).length;
const flagTag = n => n ? `<em class="flag" title="${n} flagged question${n > 1 ? "s" : ""}">⚑${n > 1 ? n : ""}</em>` : "";
function renderToc(current) {
  if ($("#search").value.trim()) return renderSearch($("#search").value);  // results stay up until you navigate
  const cur = lessons.find(l => l.id === current), moved = current !== tocAt;
  tocAt = current;
  const open = cur ? cur.module : (course.modules.find(m => lessons.some(l => l.module === m.n && dotClass(l.id) !== "done")) || course.modules[0]).n;
  // A module or unit you opened or closed stays that way; going to a lesson reopens the ones it is in.
  const isOpen = (k, dflt, here) => { if (here && moved && tocOpen[k] === false) delete tocOpen[k]; return (tocOpen[k] ?? dflt) ? "open" : ""; };
  const item = l => l.coming
    ? `<li><span><i class="dot"></i>${esc(l.title)} (coming)</span></li>`
    : `<li><a href="#/${l.id}" ${l.id === current ? 'aria-current="page"' : ""}>${dotClass(l.id) === "done" && dotClass(l.id, true) !== "done" ? '<i class="dot done skip" title="Marked done by hand"></i>' : `<i class="dot ${dotClass(l.id)}"></i>`}${esc(l.title)}${flagTag(flags([l.id]))}</a></li>`;
  $("#toc").innerHTML = course.modules.map(m => `
    <details class="mod" data-k="${m.n}" ${isOpen(m.n, m.n === open, cur?.module === m.n)}><summary><h2>Module ${m.n}${flagTag(flags(lessons.filter(l => l.module === m.n).map(l => l.id)))}<b>${esc(m.title)}</b></h2></summary>
      ${(m.units || [{ lessons: m.lessons }]).map(u => {
        const ls = u.lessons.filter(l => !l.coming), list = `<ol>${u.lessons.map(item).join("")}</ol>`, k = `${m.n}/${u.title}`;
        return u.title ? `<details class="unit" data-k="${esc(k)}" ${isOpen(k, true, u.lessons.some(l => l.id === current))}><summary><h3>${esc(u.title)} <small>${ls.filter(l => dotClass(l.id) === "done").length}/${ls.length}</small>${flagTag(flags(ls.map(l => l.id)))}</h3> ${!ls.every(l => dotClass(l.id) === "done") ? `<button class="mark" data-mark="${ls.map(l => l.id).join(" ")}">mark done</button>` : ls.some(l => state.skip[l.id]) ? `<button class="mark" data-mark="${ls.map(l => l.id).join(" ")}">undo</button>` : ""}</summary>${list}</details>` : list;
      }).join("")}
    </details>`).join("");
  localStorage.setItem("toc-open", JSON.stringify(tocOpen));
  const here = $("#toc [aria-current]"), hs = [...document.querySelectorAll("#main .sheet > h2")];
  const fl = [...document.querySelectorAll("#main [data-key]")].filter(el => state.flag[el.dataset.key]);
  const inStep = (i, el) => hs[i].compareDocumentPosition(el) & 4 && !(hs[i + 1]?.compareDocumentPosition(el) & 4);  // 4: el comes after
  if (here && hs.length > 1) here.insertAdjacentHTML("afterend", `<ol class="steps">${hs.map((h, i) => `<li><a href="#" data-step="${i}">${esc(h.textContent)}${flagTag(fl.filter(el => inStep(i, el)).length)}</a></li>`).join("")}</ol>`);
  markStep();
  if (moved) here?.scrollIntoView({ block: "nearest" });
}
function renderHome() {
  renderToc(null);
  const next = lessons.find(l => dotClass(l.id) !== "done") || lessons[0];
  $("#main").innerHTML = `<article class="sheet">
    <p class="kicker">UBC CPEN 211, Fall 2026</p>
    <h1>Learn it by writing the code.</h1>
    <p>Each lesson explains one idea, asks you a few questions, then has you write SystemVerilog, RISC-V assembly or C. Your code is checked right on the page.</p>
    <p><a href="#/${next.id}"><b>Continue: ${esc(next.title)}</b></a></p>
    <div class="mods">${course.modules.map(m => {
      const ls = (m.lessons || m.units.flatMap(u => u.lessons)).filter(l => !l.coming);
      const total = ls.reduce((a, l) => a + Math.max(counts[l.id], 1), 0);
      const done = ls.reduce((a, l) => a + (counts[l.id] || state.skip[l.id] ? lessonDone(l.id) : state.seen[l.id] ? 1 : 0), 0);
      const first = ls[0];
      return `<a class="modcard" href="${first ? "#/" + first.id : "#/"}"><span class="n">${m.n}</span><div>
        <h3>${esc(m.title)}</h3><p>${esc(m.blurb)}</p>
        <div class="meter"><span style="width:${total ? Math.round(100 * done / total) : 0}%"></span></div></div></a>`;
    }).join("")}</div></article>`;
}

// ---- lesson ----
async function renderLesson(id) {
  const i = lessons.findIndex(l => l.id === id);
  if (i < 0) return renderHome();
  const lesson = lessons[i], md = await (await fetch(`/lessons/${id}.md`, { cache: "no-cache" })).text();
  const quizzes = [], exercises = [], codes = [];
  const renderer = {
    code({ text, lang }) {
      if (lang === "quiz") { quizzes.push(parseQuiz(text)); return `<div class="quiz" data-i="${quizzes.length - 1}"></div>`; }
      if (lang === "exercise") { exercises.push(parseKV(text)); return `<div class="ex" data-i="${exercises.length - 1}"></div>`; }
      if (lang === "code") { codes.push(parseCode(text)); return `<div class="codeblock" data-i="${codes.length - 1}"></div>`; }
      if (lang === "figure") return figureTag(text);
      if (lang === "video") return `<div class="videos"><p class="kicker">Watch first</p>${text.trim().split("\n").map(l => {
        const [vid, title] = l.split("|").map(s => s.trim());
        return `<figure><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(vid)}" title="${esc(title)}" loading="lazy" allowfullscreen
          allow="encrypted-media; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin"></iframe><figcaption>${esc(title)} · <a href="https://www.youtube.com/watch?v=${encodeURIComponent(vid)}" target="_blank" rel="noopener">watch on YouTube ↗</a></figcaption></figure>`;
      }).join("")}</div>`;
      return false;
    },
  };
  const html = new marked.Marked({ renderer }).parse(md);
  const prev = lessons[i - 1], next = lessons[i + 1];
  $("#main").innerHTML = `<article class="sheet"><p class="kicker">Module ${lesson.module}</p>${html}
    <p class="markrow"><button class="quiet" data-mark="${id}">${state.skip[id] ? "Unmark done" : "Mark lesson done"}</button></p>
    <nav class="pager">${prev ? `<a href="#/${prev.id}">Back: ${esc(prev.title)}</a>` : "<span></span>"}
    ${next ? `<a href="#/${next.id}">Next: ${esc(next.title)}</a>` : `<a href="#/">All modules</a>`}</nav></article>`;
  $(".markrow [data-mark]").onclick = e => { toggleDone([id]); e.target.textContent = state.skip[id] ? "Unmark done" : "Mark lesson done"; };
  const keys = blockKeys(id, quizzes, exercises, codes);
  document.querySelectorAll(".quiz").forEach(el => mountQuiz(el, quizzes[el.dataset.i], keys.q[el.dataset.i]));
  document.querySelectorAll(".ex").forEach(el => mountExercise(el, exercises[el.dataset.i], keys.e[el.dataset.i], lesson));
  document.querySelectorAll(".codeblock").forEach(el => mountCode(el, codes[el.dataset.i], keys.c[el.dataset.i]));
  document.querySelectorAll(".quiz, .ex, .codeblock").forEach(el => addFlag(el, keys[el.className[0]][el.dataset.i]));
  mountFigures($("#main"));
  document.querySelectorAll("pre code").forEach(c => hljs.highlightElement(c));
  state.seen[id] = true; save();
  renderToc(id);
  window.scrollTo(0, +localStorage.getItem("pos:" + id) || $("#main").offsetTop); $("#main").focus({ preventScroll: true });
  document.querySelectorAll("#main textarea").forEach(grow);
  addCopyButtons($("#main"));
}

// Saved work (ticks, flags, typed code) is keyed by the block's own content: a code block's title, a quiz's
// question. Keys used to be positions ("m8-crash-2:c7"), so adding a block to a lesson moved everyone's saved
// code and ticks onto the wrong block. blockKeys also moves old position keys over, once:
// - typed code only if it names what the block's solution defines (its modules, labels or functions);
// - ticks and flags as they are, except in lessons whose blocks were reordered (RESHUFFLED), where an old
//   position may point at a different block now, so they're dropped rather than shown on the wrong question.
const RESHUFFLED = /^m8-crash-/;
const hashKey = t => { let x = 5381; for (const ch of t.trim()) x = (Math.imul(x, 33) ^ ch.charCodeAt(0)) >>> 0; return x.toString(36); };
const definedNames = sol => {  // SV: every module; C: every function; assembly: the first label (the function's name)
  const mods = [...sol.matchAll(/^\s*module\s+(\w+)/gm)].map(m => m[1]);
  if (mods.length) return mods;
  const fns = [...sol.matchAll(/^[A-Za-z_][\w \t*]*?\b(\w+)\s*\([^;{]*\)\s*\{/gm)].map(m => m[1]).filter(n => !/^(if|for|while|switch)$/.test(n));
  if (fns.length) return fns;
  const label = sol.match(/^\s*([A-Za-z_]\w*):/m);
  return label ? [label[1]] : [];
};
function blockKeys(id, quizzes, exercises, codes) {
  const make = (list, kind, text) => {
    const seen = {};
    return list.map(b => { let k = `${id}:${kind}-${hashKey(text(b))}`; seen[k] = (seen[k] || 0) + 1; return seen[k] > 1 ? `${k}-${seen[k]}` : k; });
  };
  const keys = { q: make(quizzes, "q", q => q.q), e: make(exercises, "e", e => e.title || JSON.stringify(e)), c: make(codes, "c", b => b.title || b.prompt) };
  let moved = false;
  for (const kind of ["q", "e", "c"]) keys[kind].forEach((k, i) => {
    const old = `${id}:${kind}${i}`;
    for (const box of [state.quiz, state.ex, state.flag]) if (old in box) {
      if (!RESHUFFLED.test(id) && !(k in box)) box[k] = box[old];
      delete box[old]; moved = true;
    }
  });
  // Typed code: give each old draft to the block it belongs to (its own position first, else the block whose
  // solution's names it contains, most names first). A draft that fits no block is kept under its old key.
  try {
    const names = codes.map(b => definedNames(b.solution));
    for (const lk of Object.keys(localStorage).filter(x => x.startsWith(`code:${id}:c`) && /:c\d+$/.test(x))) {
      const code = localStorage.getItem(lk), i = +lk.match(/(\d+)$/)[1];
      const fits = j => names[j].length && names[j].every(n => code.includes(n));
      const j = fits(i) ? i : names.map((_, j) => j).filter(fits).sort((a, b) => names[b].length - names[a].length)[0];
      if (j === undefined) continue;
      if (localStorage.getItem("code:" + keys.c[j]) === null) localStorage.setItem("code:" + keys.c[j], code);
      localStorage.removeItem(lk);
    }
  } catch {}
  if (moved) save();
  return keys;
}

// A "Flag for later" button next to the block's other buttons.
function addFlag(el, key) {
  el.dataset.key = key;
  const b = document.createElement("button"), show = () => {
    b.textContent = state.flag[key] ? "⚑ Flagged" : "⚑ Flag for later";
    b.classList.toggle("on", !!state.flag[key]); b.setAttribute("aria-pressed", !!state.flag[key]);
  };
  b.className = "quiet flag-btn"; show();
  b.onclick = () => { state.flag[key] ? delete state.flag[key] : state.flag[key] = true; save(); show(); renderToc(location.hash.slice(2)); };
  const ask = $("[data-ask]", el);
  ask ? ask.after(" ", b) : $(".bar", el).append(" ", b);
}

function mountQuiz(el, quiz, key) {
  const multi = quiz.opts.filter(o => o.right).length > 1, typed = quiz.accept.length > 0;
  el.innerHTML = `<div class="q">${marked.parse(quiz.q)}</div>
    ${typed ? `<input type="text" aria-label="Your answer" placeholder="Type your answer">`
      : `<div class="opts" role="group">${quiz.opts.map((o, j) => `<label><input type="${multi ? "checkbox" : "radio"}" name="${key}" value="${j}"> <span>${marked.parseInline(o.text)}</span></label>`).join("")}</div>`}
    ${multi ? "<p><small>Select every correct answer.</small></p>" : ""}
    <button>Check</button> <button class="quiet" data-ask>Ask ${hasClaude ? "Claude" : "AI"} about this</button> <div class="verdict" hidden></div>`;
  if (state.quiz[key]) el.classList.add("solved");
  el.querySelectorAll("pre code").forEach(c => hljs.highlightElement(c));
  $("[data-ask]", el).onclick = () => {
    const mine = typed ? $("input", el).value : [...el.querySelectorAll("input:checked")].map(x => quiz.opts[+x.value].text).join("; ");
    openAsk(`About this quiz question:\n\n${quiz.q.trim()}\n${quiz.opts.map(o => "- " + o.text).join("\n")}\n\nMy answer: ${mine || "(none yet)"}\n\nI don't get `);
  };
  let tries = 0;
  const norm = s => s.toLowerCase().replace(/\s+/g, "");
  $("button", el).onclick = () => {
    let right;
    if (typed) right = quiz.accept.some(a => norm(a) === norm($("input", el).value));
    else {
      const picked = [...el.querySelectorAll("input:checked")].map(x => +x.value);
      right = quiz.opts.every((o, j) => o.right === picked.includes(j));
      el.querySelectorAll("label").forEach((lab, j) => {
        lab.classList.toggle("right", quiz.opts[j].right && picked.includes(j));
        lab.classList.toggle("wrong", !quiz.opts[j].right && picked.includes(j));
      });
    }
    const v = $(".verdict", el);
    v.hidden = false;
    let why = "", hint = "";
    if (!right && !typed) why = quiz.opts.filter((o, j) => o.why && !o.right && el.querySelectorAll("input")[j].checked).map(o => `<p>${marked.parseInline(o.why)}</p>`).join("");
    if (!right && multi && quiz.opts.some((o, j) => o.right && !el.querySelectorAll("input")[j].checked)) why += "<p>At least one more option is also right. Check each one you left out.</p>";
    if (!right && typed) { tries++; hint = quiz.hints.slice(0, tries).map(h => `<p><i>Hint:</i> ${marked.parseInline(h)}</p>`).join(""); }
    v.className = "verdict " + (right ? "right" : "wrong");
    v.innerHTML = right
      ? `<strong>Correct.</strong>${marked.parse(quiz.why)}`
      : `<strong>Not yet.</strong>${why}${hint || (why ? "" : "<p>Read the code again stage by stage, then try once more.</p>")}<button class="quiet">Show the answer</button>`;
    if (!right) $("button", v).onclick = () => {
      const ans = typed ? `<p>Answer: <code>${esc(quiz.accept[0])}</code></p>` : "";
      v.innerHTML = `<strong>Answer</strong>${ans}${marked.parse(quiz.why)}`;
      if (!typed) el.querySelectorAll("label").forEach((lab, j) => lab.classList.toggle("right", quiz.opts[j].right));
    };
    if (!right) el.classList.add("tried");
    if (right) { state.quiz[key] = true; el.classList.add("solved"); save(); renderToc(location.hash.slice(2)); }
  };
}

const CM_MODE = { sv: "text/x-systemverilog", riscv: "gas", c: "text/x-csrc" };
const HL = { sv: "verilog", riscv: "x86asm", c: "c" };
const cmOpts = { mode: "text/x-systemverilog", lineNumbers: true, indentUnit: 4, viewportMargin: Infinity, lineWrapping: true, extraKeys: {
  Tab: cm => cm.somethingSelected() ? cm.indentSelection("add") : cm.replaceSelection("    "),
  "Shift-Tab": cm => cm.indentSelection("subtract"),
  "Cmd-Enter": runFromEditor, "Ctrl-Enter": runFromEditor,
} };
function runFromEditor(cm) { cm.getWrapperElement().closest(".codeblock, .ex")?.querySelector("[data-check], [data-t]")?.click(); }

function mountCode(el, b, key) {
  el.innerHTML = `<h3>${esc(b.title)}</h3><div class="prompt">${marked.parse(b.prompt)}</div>
    <textarea aria-label="Your code"></textarea>
    <div class="bar"><button data-check>Check</button> <button class="quiet" data-reset>Reset</button>
      <button class="quiet" data-sol hidden>Show solution</button></div>
    <div class="hints"></div><div class="status"></div><ul class="results"></ul><div class="solution"></div>`;
  el.querySelectorAll(".prompt pre code").forEach(c => hljs.highlightElement(c));
  let saved = null; try { saved = localStorage.getItem("code:" + key); } catch {}
  const cm = CodeMirror.fromTextArea($("textarea", el), { ...cmOpts, mode: CM_MODE[b.lang] || cmOpts.mode });
  cm.setValue(saved ?? b.starter);
  cm.on("change", () => { try { localStorage.setItem("code:" + key, cm.getValue()); } catch {} });
  if (state.quiz[key]) el.classList.add("solved");
  let fails = 0;
  const sol = $("[data-sol]", el);
  const showSol = () => { if (b.solution) sol.hidden = false; };
  $("[data-reset]", el).onclick = () => cm.setValue(b.starter);
  sol.onclick = () => {
    $(".solution", el).innerHTML = `<pre><code class="language-${HL[b.lang] || "plaintext"}">${esc(b.solution)}</code></pre>`;
    hljs.highlightElement($(".solution code", el));
  };
  $("[data-check]", el).onclick = async e => {
    const btn = e.target, st = $(".status", el), res = $(".results", el);
    btn.disabled = true; st.className = "status"; st.textContent = "Compiling and running…"; res.innerHTML = "";
    let r;
    try {
      r = await (await fetch("/api/check", { method: "POST", body: JSON.stringify({ code: cm.getValue(), check: b.check, mode: b.mode, lang: b.lang }) })).json();
    } catch {
      r = { ok: false, error: "The course server is not running. Double-click start.command in the course folder." };
    }
    btn.disabled = false;
    if (r.ok) {
      st.textContent = "All checks pass."; st.classList.add("win");
      state.quiz[key] = true; el.classList.add("solved"); save(); renderToc(location.hash.slice(2)); showSol();
    } else {
      el.classList.add("tried"); fails++;
      st.textContent = r.error || (r.compileError ? "It did not compile." : "Not yet.");
      if (fails >= 2) showSol();
      $(".hints", el).innerHTML = b.hints.slice(0, fails).map(h => `<p><i>Hint:</i> ${marked.parseInline(h)}</p>`).join("");
    }
    if (r.compileError) res.innerHTML = `<li><pre class="err">${esc(r.compileError)}</pre></li>`;
    else res.innerHTML = (r.cases || []).map(c => `<li class="${c.passed ? "p" : "f"}"><b>${esc(c.name)}</b>${c.message ? `<pre>${esc(c.message)}</pre>` : ""}</li>`).join("");
  };
}

const exerciseSavers = new Set();  // a run saves every edited editor first (multi-file exercises share one project)

function mountExercise(el, ex, key, lesson) {
  const vs = p => `vscode://file${practiceRoot}/${p}`;
  el.innerHTML = `<h3>${esc(ex.title)}</h3><div class="file">${esc(ex.file)}</div>
    <textarea aria-label="${esc(ex.file)}"></textarea>
    <div class="bar">
      <button data-t="test">Run quick tests</button>
      ${ex.grade ? `<button data-t="grade">Run full grading tests</button>` : ""}
      <button class="quiet" data-reset>Reset to starter</button>
      <button class="quiet" data-copy>Ask ${hasClaude ? "Claude" : "AI"} for a hint</button>
      <a class="vs quiet-link" href="${vs(ex.file)}">Open in VS Code</a>
      ${ex.solution ? `<a class="vs sol" href="${vs(ex.solution)}" hidden style="background:transparent;border:1.5px solid #6c7f94">Compare with the solution</a>` : ""}</div>
    <div class="strip"></div><div class="status">${state.ex[key] === "done" ? "Passed before. Run again any time." : "Not run yet. The tests fail until you write the code."}</div>
    <ul class="results"></ul>`;
  let last = "not run yet", runs = 0, disk = "";
  const cm = CodeMirror.fromTextArea($("textarea", el), cmOpts);
  const load = async () => {
    try { const r = await (await fetch("/api/file?path=" + encodeURIComponent(ex.file))).json(); disk = r.text; cm.setValue(disk); }
    catch { cm.setValue("// The course server is not running."); }
  };
  load();
  const saveMine = async () => {
    if (!el.isConnected) return exerciseSavers.delete(saveMine);
    if (cm.getValue() === disk) return;
    const w = await (await fetch("/api/file", { method: "PUT", body: JSON.stringify({ path: ex.file, text: cm.getValue() }) })).json();
    if (w.ok) disk = cm.getValue();
  };
  exerciseSavers.add(saveMine);
  window.addEventListener("focus", function f() {  // pick up edits made in VS Code
    if (!el.isConnected) return window.removeEventListener("focus", f);
    if (cm.getValue() === disk) fetch("/api/file?path=" + encodeURIComponent(ex.file)).then(r => r.json()).then(r => { if (r.text !== disk && cm.getValue() === disk) cm.setValue(disk = r.text); });
  });
  $("[data-reset]", el).onclick = async () => {
    if (cm.getValue() !== disk && !confirm("Replace your code with the starter?")) return;
    const r = await (await fetch("/api/file/reset", { method: "POST", body: JSON.stringify({ path: ex.file }) })).json();
    if (r.ok) cm.setValue(disk = r.text);
  };
  el.querySelectorAll("button[data-t]").forEach(b => b.onclick = async () => {
    const full = b.dataset.t === "grade";
    el.querySelectorAll("button").forEach(x => x.disabled = true);
    $(".status", el).className = "status";
    $(".status", el).textContent = "Compiling and running tests…";
    const classes = full ? [ex.smoke, ex.grade] : [ex.smoke];
    let r;
    try {
      for (const save of [...exerciseSavers]) await save();
      r = await (await fetch("/api/run", { method: "POST", body: JSON.stringify({ task: full ? "grade" : "test", classes }) })).json();
    } catch {
      r = { ok: false, compileError: "The course server is not running. Double-click start.command in the course folder." };
    }
    el.querySelectorAll("button").forEach(x => x.disabled = false);
    if (!r.ok) {
      el.classList.add("tried");
      $(".strip", el).innerHTML = "";
      $(".status", el).textContent = "It did not compile. All exercises share one project, so an error in ANY exercise file (check the file name below) stops every test, like on the quiz.";
      $(".results", el).innerHTML = `<li><pre class="err">${esc(r.compileError)}</pre></li>`;
      last = "compile error:\n" + r.compileError;
      return;
    }
    const pass = r.tests.filter(t => t.passed).length, all = pass === r.tests.length;
    $(".strip", el).innerHTML = r.tests.map(t => `<i class="${t.passed ? "p" : "f"}" title="${esc(t.name)}"></i>`).join("");
    const s = $(".status", el);
    s.textContent = `${pass} of ${r.tests.length} ${full ? "grading" : "quick"} tests pass.` + (all ? (full || !ex.grade ? " Done." : " Now run the full grading tests.") : "");
    s.classList.toggle("win", all);
    const human = n => n.replace(/([A-Z])/g, " $1").toLowerCase();
    $(".results", el).innerHTML = r.tests.map(t => `<li class="${t.passed ? "p" : "f"}"><b>${esc(t.cls.replace(/(Smoke|Grade)Test$/, ""))}: ${esc(human(t.name))}</b>
      ${t.message ? `<pre>${esc(t.message)}</pre>` : ""}</li>`).join("");
    last = r.tests.map(t => `${t.passed ? "PASS" : "FAIL"} ${t.cls}.${t.name}${t.message ? "\n  " + t.message.split("\n")[0] : ""}`).join("\n");
    if (!all) el.classList.add("tried");
    if (all && (full || !ex.grade)) { state.ex[key] = "done"; save(); renderToc(lesson.id); }
    const sol = $(".sol", el); if (sol && (all || ++runs >= 3)) sol.hidden = false;  // peek only after a real attempt
  });
  $("[data-copy]", el).onclick = () => {
    openAsk(
      `I'm doing the CPEN 211 practice lesson "${lesson.title}", exercise "${ex.title}" in course/practice/${ex.file}.\n` +
      `My latest test results:\n${last}\n\nGive me a hint about the one idea I'm missing. Don't write the code for me.`);
  };
}

// ---- Ask Claude panel: /api/ask runs Claude Code in the course folder ----
// No Claude Code on this computer: the same panel copies the question for any AI chat instead.
function noClaude() {
  for (const el of document.querySelectorAll("#ask-toggle, #ask header b")) el.textContent = "Ask an AI";
  $("#ask").classList.add("copy");
  $("#ask-form button").textContent = "Copy";
  const note = $(".tutor-note");
  if (note) note.innerHTML = "Stuck? Press <b>Ask an AI</b> (bottom right corner). It copies your question, with the lesson it's about, for any AI chat.";
}
// Chats are kept in localStorage: "ask-chats" (newest first, up to 50) and "ask-chat", the one open.
let askSession = null, chatId = null, sentWhere = "";  // sentWhere: page context last sent in this chat
const chats = () => JSON.parse(localStorage.getItem("ask-chats") || "[]");
const asking = () => $("#ask-form button").disabled;
function openChat(c) {
  chatId = c?.id || null; askSession = c?.session || null; sentWhere = "";
  $("#ask-log").innerHTML = c?.html || "";
  localStorage.setItem("ask-chat", chatId || "");
  $("#ask-hist").hidden = true; $("#ask-log").hidden = false;
  $("#ask-history").setAttribute("aria-expanded", false);
}
openChat(chats().find(c => c.id === localStorage.getItem("ask-chat")));
function saveChat() {
  chatId ||= String(Date.now());
  localStorage.setItem("ask-chat", chatId);
  const old = chats().find(c => c.id === chatId), l = lessons.find(x => x.id === location.hash.slice(2));
  const c = { id: chatId, session: askSession, title: $("#ask-log .msg.me p")?.textContent.slice(0, 90) || "Chat",
              lesson: old ? old.lesson : l?.title || "", when: Date.now(), html: $("#ask-log").innerHTML };
  const list = [c, ...chats().filter(x => x.id !== chatId)].slice(0, 50);
  for (;;) try { localStorage.setItem("ask-chats", JSON.stringify(list)); break; } catch { if (list.length < 2) break; list.pop(); }  // full: drop the oldest
}
function showHistory() {
  const h = $("#ask-hist"), list = chats();
  h.innerHTML = list.length ? "" : "<p class=\"none\">No past chats yet. Each chat is saved here as you go.</p>";
  for (const c of list) {
    const row = document.createElement("div");
    row.className = "chat" + (c.id === chatId ? " on" : "");
    const when = new Date(c.when).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
    row.innerHTML = `<button class="open"><b>${esc(c.title)}</b><small>${esc([c.lesson, when].filter(Boolean).join(" · "))}</small></button>` +
      `<button class="quiet del" aria-label="Delete this chat" title="Delete">×</button>`;
    $(".open", row).onclick = () => { if (!asking()) { openChat(c); $("#ask-input").focus(); } };
    $(".del", row).onclick = () => {
      localStorage.setItem("ask-chats", JSON.stringify(chats().filter(x => x.id !== c.id)));
      if (c.id === chatId && !asking()) chatId = askSession = null, $("#ask-log").innerHTML = "", localStorage.setItem("ask-chat", "");
      showHistory();
    };
    h.append(row);
  }
  h.hidden = false; $("#ask-log").hidden = true;
  $("#ask-history").setAttribute("aria-expanded", true);
}
$("#ask-history").onclick = () => {
  if ($("#ask-hist").hidden) return showHistory();
  $("#ask-hist").hidden = true; $("#ask-log").hidden = false; $("#ask-history").setAttribute("aria-expanded", false);
};
function openAsk(text) {
  showPanel("ask", true);
  if (text) $("#ask-input").value = text;
  grow($("#ask-input"));
  $("#ask-input").focus();
}
function closeAsk() { showPanel("ask", false); $("#ask-toggle").focus(); }
function addMsg(who, html) {
  const d = document.createElement("div");
  d.className = "msg " + who; d.innerHTML = html;
  $("#ask-log").append(d); d.scrollIntoView({ block: "end" });
  return d;
}
for (const id of ["ask-model", "ask-effort"]) {  // remembered across visits
  $("#" + id).value = localStorage.getItem(id) || "";
  $("#" + id).onchange = e => localStorage.setItem(id, e.target.value);
}
$("#ask-toggle").onclick = () => $("#ask").hidden ? openAsk() : closeAsk();
$("#ask-close").onclick = closeAsk;
$("#ask-screen").checked = localStorage.getItem("ask-screen") !== "off";
$("#ask-screen").onchange = e => localStorage.setItem("ask-screen", e.target.checked ? "on" : "off");
$("#ask-new").onclick = () => { if (!asking()) openChat(null); $("#ask-input").focus(); };
$("#ask").onkeydown = e => { if (e.key === "Escape") closeAsk(); };
$("#ask-input").onkeydown = e => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); $("#ask-form").requestSubmit(); } };
// What the student is looking at: the step heading above mid-screen, and the quiz/code/exercise nearest mid-screen.
// On-page code lives only in localStorage, so Claude can't read it unless we send it.
function pageContext() {
  const sheet = $("#main .sheet"), mid = innerHeight / 2;
  if (!sheet || !location.hash.slice(2)) return { label: "", text: "" };
  const step = [...sheet.querySelectorAll("h2")].filter(h => h.getBoundingClientRect().top < mid).pop();
  const dist = el => { const r = el.getBoundingClientRect(); return r.bottom < 0 || r.top > innerHeight ? Infinity : Math.abs((r.top + r.bottom) / 2 - mid); };
  const b = [...sheet.querySelectorAll(".quiz, .codeblock, .ex")].filter(el => dist(el) < Infinity).sort((x, y) => dist(x) - dist(y))[0];
  const cut = (s, n = 4000) => s.length > n ? s.slice(0, n) + "\n…(cut)" : s;
  const out = (el, sel) => [...el.querySelectorAll(sel)].map(x => x.innerText.trim()).filter(Boolean).join("\n");
  let part = "", label = step ? step.textContent : "";
  if (b?.classList.contains("quiz")) {
    const picked = [...b.querySelectorAll("input:checked")].map(x => x.closest("label").innerText.trim());
    const typed = $("input[type=text]", b)?.value;
    const opts = out(b, ".opts label");
    part = `The quiz question in view:\n${out(b, ".q")}\n${opts ? "Options:\n" + opts + "\n" : ""}My answer: ${typed || picked.join("; ") || "(none yet)"}\n${out(b, ".verdict")}`;
    label += " · quiz";
  } else if (b) {
    const name = $("h3", b).textContent, code = $(".CodeMirror", b)?.CodeMirror.getValue() ?? "";
    part = `The ${b.classList.contains("ex") ? `exercise "${name}" (practice/${$(".file", b).textContent})` : `code box "${name}"`} in view. My code right now:\n` +
      "```\n" + cut(code) + "\n```\nResults:\n" + cut(out(b, ".status, .hints, .results"), 2000);
    label += " · " + name;
  }
  return { label, text: (step ? `I'm on "${step.textContent}". ` : "") + part };
}

$("#ask-form").onsubmit = async e => {
  e.preventDefault();
  const text = $("#ask-input").value.trim(), send = $("#ask-form button");
  if (!text || send.disabled) return;
  $("#ask-input").value = ""; grow($("#ask-input")); send.disabled = true;
  $("#ask-hist").hidden = true; $("#ask-log").hidden = false; $("#ask-history").setAttribute("aria-expanded", false);
  const ctx = pageContext(), id = location.hash.slice(2);
  // The page is background, not the topic: send it after the question, and only when it changed since the last message.
  const where = id ? `I'm on the course site, lesson course/lessons/${id}.md. ${ctx.text}` : "I'm on the course site home page.";
  const newWhere = $("#ask-screen").checked && where !== sentWhere;
  addMsg("me", `<p>${esc(text).replace(/\n/g, "<br>")}</p>${newWhere && ctx.label ? `<small>Sent with: ${esc(ctx.label)}</small>` : ""}`);
  if (!hasClaude) {
    const l = lessons.find(x => x.id === location.hash.slice(2));
    const prompt = `I'm studying UBC CPEN 211 (digital logic, SystemVerilog, RISC-V assembly and C)${l ? `, lesson "${l.title}"` : ""}. Be my tutor: explain the one idea I'm missing ` +
      `with a small example, and don't just give me the answer.\n\n${$("#ask-screen").checked && ctx.text ? ctx.text + "\n\n" : ""}${text}`;
    try {
      await navigator.clipboard.writeText(prompt);
      addMsg("claude", "<p>Copied, with the lesson it's about. Paste it into ChatGPT, Gemini, Claude.ai or any AI chat.</p>");
    } catch {
      addMsg("claude", `<p>Copy this into any AI chat:</p><pre>${esc(prompt)}</pre>`);
    }
    saveChat();
    send.disabled = false; $("#ask-input").focus();
    return;
  }
  const wait = addMsg("claude", "<p><i>Thinking…</i></p>"), t0 = Date.now();
  const tick = setInterval(() => { const i = $("i", wait); if (i) i.textContent = `Thinking… ${Math.round((Date.now() - t0) / 1000)} s`; }, 1000);
  const message = !newWhere ? text : text + "\n\n---\n(What's on my screen right now, may have nothing to do with my question. " +
    "Answer what I asked; a follow-up continues our conversation, not this page.)\n" + where;
  try {
    const r = await (await fetch("/api/ask", { method: "POST", body: JSON.stringify({ message, session: askSession, model: $("#ask-model").value, effort: $("#ask-effort").value }) })).json();
    if (r.session) askSession = r.session;
    if (r.ok) sentWhere = where;
    wait.innerHTML = r.ok ? marked.parse(r.reply) : `<p class="err">${esc(r.error || "Claude did not answer.")}</p>`;
  } catch {
    wait.innerHTML = "<p>The course server is not running. Double-click start.command in the course folder.</p>";
  }
  wait.querySelectorAll("pre code").forEach(c => hljs.highlightElement(c));
  clearInterval(tick); addCopyButtons(wait);
  wait.scrollIntoView({ block: "start" });
  saveChat();
  send.disabled = false; $("#ask-input").focus();
};

// ---- Reference panel: app/reference.md, one <section> per "## " heading ----
async function openRef() {
  showPanel("ref", true);
  if (!$("#ref-body").innerHTML) {
    const md = await (await fetch("/app/reference.md", { cache: "no-cache" })).text();
    const parts = md.split(/^## /m).filter(s => s.trim());
    $("#ref-body").innerHTML = parts.map((p, i) => `<section id="ref-${i}">${marked.parse("## " + p)}</section>`).join("");
    $("#ref-jump").innerHTML = parts.map((p, i) => `<a href="#ref-${i}">${marked.parseInline(p.split("\n")[0]).replace(/&lt;.*$/, "")}</a>`).join("");
    $("#ref-body").querySelectorAll("a[href^=http]").forEach(a => { a.target = "_blank"; a.rel = "noopener"; });
    $("#ref-q").oninput();  // apply anything typed while it loaded
  }
  $("#ref-q").focus();
}
function closeRef() { showPanel("ref", false); }
$("#ref-toggle").onclick = () => $("#ref").hidden ? openRef() : closeRef();
$("#ref-close").onclick = () => { closeRef(); $("#ref-toggle").focus(); };
$("#ref").onkeydown = e => { if (e.key === "Escape" && !$("#ref-q").value) { closeRef(); $("#ref-toggle").focus(); } };
$("#ref-jump").onclick = e => {  // the page uses #/ hashes for routing, so scroll instead of following the link
  const a = e.target.closest("a"); if (!a) return;
  e.preventDefault(); $("#ref-q").value = ""; $("#ref-q").oninput();
  $(a.getAttribute("href")).scrollIntoView({ block: "start" });
};
$("#ref-q").oninput = () => {  // a section whose title matches shows whole; otherwise only its matching lines
  const words = $("#ref-q").value.toLowerCase().split(/\s+/).filter(Boolean);
  const has = el => words.every(w => el.textContent.toLowerCase().includes(w));
  for (const sec of document.querySelectorAll("#ref-body section")) {
    const whole = !words.length || has($("h2", sec));
    let any = whole;
    for (const li of sec.querySelectorAll("li")) { const show = whole || has(li); li.hidden = !show; any ||= show; }
    for (const p of sec.querySelectorAll("p")) p.hidden = !whole;
    sec.hidden = !any;
  }
  $("#ref-jump").hidden = words.length > 0;
  $("#ref-none").hidden = !words.length || !!document.querySelector("#ref-body section:not([hidden])");
};

// ---- search: boot already loaded every lesson, so it runs in the page ----
const plain = md => md.replace(/^~~~(check|solution)\n[\s\S]*?^~~~$/gm, "").replace(/^```video\n[\s\S]*?^```$/gm, "")
  .replace(/^# .*$/m, "").replace(/\]\([^)]*\)/g, "]").replace(/^- \[[ x]\]/gm, "").replace(/[#*`>~|\[\]]/g, " ").replace(/\s+/g, " ");
const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function renderSearch(q) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return renderToc(location.hash.slice(2));
  const hits = lessons.filter(l => !l.coming).map(l => {
    const title = l.title.toLowerCase(), text = plain(texts[l.id] || ""), low = text.toLowerCase();
    if (!words.every(w => title.includes(w) || low.includes(w))) return null;
    const score = 1000 * words.filter(w => title.includes(w)).length + words.reduce((a, w) => a + low.split(w).length - 1, 0);
    const at = Math.min(...words.map(w => low.indexOf(w)).filter(i => i >= 0));
    const snip = at < Infinity ? (at > 50 ? "…" : "") + text.slice(Math.max(0, at - 50), at + 90).trim() + "…" : "";
    return { l, score, snip };
  }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 40);
  const mark = new RegExp(words.map(w => reEsc(esc(w))).join("|"), "gi"), hl = s => esc(s).replace(mark, "<mark>$&</mark>");
  $("#toc").innerHTML = `<p class="hits-n">${hits.length ? hits.length + (hits.length === 40 ? "+" : "") + " lessons. Enter opens the first." : "No lesson mentions that."}</p>
    <ol class="hits">${hits.map(h => `<li><a href="#/${h.l.id}"><b>${hl(h.l.title)}</b><small>Module ${h.l.module}${h.snip ? " · " + hl(h.snip) : ""}</small></a></li>`).join("")}</ol>`;
}
$("#search").oninput = e => renderSearch(e.target.value);
$("#search").onkeydown = e => {
  if (e.key === "Enter") { const a = $(".hits a"); if (a) a.getAttribute("href") === location.hash ? route0() : (location.hash = a.getAttribute("href")); }
  if (e.key === "Escape") { e.target.value = ""; renderSearch(""); }
};
const route0 = () => { $("#search").value = ""; renderToc(location.hash.slice(2)); };  // clicked the lesson already open
// Mark lessons done by hand, to skip easy ones. If all are done and some were marked by hand, unmark them.
function toggleDone(ids) {
  const undo = ids.every(i => dotClass(i) === "done") && ids.some(i => state.skip[i]);
  ids.forEach(i => undo ? delete state.skip[i] : state.skip[i] = true);
  save(); renderToc(location.hash.slice(2));
}
$("#toc").onclick = e => {
  const mk = e.target.closest("[data-mark]");
  if (mk) { e.preventDefault(); return toggleDone(mk.dataset.mark.split(" ")); }  // preventDefault: don't fold the unit
  const st = e.target.closest("[data-step]");
  if (st) { e.preventDefault(); document.querySelectorAll("#main .sheet > h2")[st.dataset.step]?.scrollIntoView({ block: "start" }); return; }
  const s = e.target.closest("summary");  // remember each module and unit you open or close
  if (s) { tocOpen[s.parentElement.dataset.k] = !s.parentElement.open; localStorage.setItem("toc-open", JSON.stringify(tocOpen)); }
  const a = e.target.closest(".hits a"); if (a && a.getAttribute("href") === location.hash) route0();
};
document.addEventListener("keydown", e => {  // "/" jumps to search, "[" hides or shows the lesson list (not while typing)
  if (e.target.closest("input, textarea, select, .CodeMirror") || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === "/") { e.preventDefault(); setSide(true); $("#search").focus(); }
  if (e.key === "[") { e.preventDefault(); setSide(document.body.classList.contains("side-hidden")); }
});

// ---- layout: side panels, the lesson list, where you were ----
// Ask and Reference are side panels, open together or alone, each resized by the grip on its left edge
// (drag, or arrow keys; double-click resets). On wide screens the lesson moves over to make room.
const PANEL_W = { ask: 440, ref: 460 };
const panelW = id => +localStorage.getItem(id + "-w") || PANEL_W[id];
const panels = () => [...document.querySelectorAll("aside.panel")].reverse();  // Ask (last in the page) is at the right edge
function keepPlace(change) {  // opening a panel or the sidebar narrows the lesson and its text reflows: keep the part you were reading where it was
  const sheet = $("#main .sheet"), y = innerHeight / 3, s = sheet?.getBoundingClientRect();  // a third of the way down, where you are reading
  const a = s && (document.elementFromPoint(s.left + s.width / 2, y)?.closest("#main .sheet :is(p, li, pre, tr, h2, h3), #main .sheet > *")
    || [...sheet.children].find(e => e.getBoundingClientRect().bottom > y));
  const r = a?.getBoundingClientRect(), frac = r && (y - r.top) / r.height;
  change();
  if (!a) return;
  const n = a.getBoundingClientRect();
  scrollBy(0, n.top + frac * n.height - y);
}
function layout(quiet) {  // open panels sit side by side; the lesson moves over by their total width
  keepPlace(() => {
    let x = 0;
    for (const p of panels()) {
      $(`#${p.id}-toggle`).setAttribute("aria-expanded", !p.hidden);
      p.style.right = x + "px";
      if (!p.hidden) x += panelW(p.id);
    }
    document.body.style.setProperty("--open-w", x + "px");
    if (!quiet) dispatchEvent(new Event("resize"));  // editors and pictures redraw at the new width before the page is put back
  });
}
function showPanel(id, on) { $("#" + id).hidden = !on; layout(); }
for (const p of document.querySelectorAll("aside.panel")) {
  const others = () => panels().filter(q => q !== p && !q.hidden).reduce((s, q) => s + panelW(q.id), 0);
  const g = $(".grip", p), set = w => {
    w = Math.round(Math.max(300, Math.min(w, innerWidth - 320 - others())));
    p.style.width = w + "px"; localStorage.setItem(p.id + "-w", w);
    layout(true);
  };
  p.style.width = panelW(p.id) + "px";
  g.onpointerdown = e => {
    e.preventDefault(); g.setPointerCapture(e.pointerId); document.body.classList.add("resizing");
    g.onpointermove = m => set(innerWidth - m.clientX - (parseFloat(p.style.right) || 0));
    g.onpointerup = () => { g.onpointermove = null; document.body.classList.remove("resizing"); dispatchEvent(new Event("resize")); };
  };
  g.onkeydown = e => { const d = { ArrowLeft: 40, ArrowRight: -40 }[e.key]; if (d) { e.preventDefault(); set(p.offsetWidth + d); } };
  g.ondblclick = () => { set(PANEL_W[p.id]); dispatchEvent(new Event("resize")); };
}

// The lesson list hides with its ‹ button or the [ key, and stays hidden until you bring it back.
function setSide(show) {
  localStorage.setItem("side-hidden", show ? "" : "1");
  keepPlace(() => { document.body.classList.toggle("side-hidden", !show); $("#side-show").hidden = show; dispatchEvent(new Event("resize")); });
}
setSide(!localStorage.getItem("side-hidden"));
$("#side-hide").onclick = () => { setSide(false); $("#side-show").focus(); };
$("#side-show").onclick = () => { setSide(true); $("#side-hide").focus(); };
$("#side-tab").onclick = () => setSide(document.body.classList.contains("side-hidden"));  // the slim tab halfway down the list's edge

const tocOpen = JSON.parse(localStorage.getItem("toc-open") || "{}");  // module/unit key -> open?
let tocAt;  // the lesson the list was last drawn for

// A lesson reopens where you left it, unless you had reached its end.
let posTimer;
addEventListener("scroll", () => {
  clearTimeout(posTimer);
  posTimer = setTimeout(() => {
    const id = location.hash.slice(2);
    if (!$("#main .pager") || !lessons.some(l => l.id === id)) return;
    const end = scrollY + innerHeight * 1.5 >= document.documentElement.scrollHeight;
    localStorage.setItem("pos:" + id, end ? 0 : Math.round(scrollY));
  }, 300);
});

// The Ask box resizes from the bar along its top edge, like a panel's side grip (drag, or arrow keys; double-click resets).
{
  const g = $("#ask-form .hgrip"), t = $("#ask-input");
  const set = h => { t.style.height = Math.round(Math.max(44, Math.min(h, innerHeight / 2))) + "px"; t.dataset.h = "hand"; };  // "hand": grow() keeps it
  g.onpointerdown = e => {
    e.preventDefault(); g.setPointerCapture(e.pointerId); document.body.classList.add("vresizing");
    const y0 = e.clientY, h0 = t.offsetHeight;
    g.onpointermove = m => set(h0 + y0 - m.clientY);
    g.onpointerup = () => { g.onpointermove = null; document.body.classList.remove("vresizing"); };
  };
  g.onkeydown = e => { const d = { ArrowUp: 40, ArrowDown: -40 }[e.key]; if (d) { e.preventDefault(); set(t.offsetHeight + d); } };
  g.ondblclick = () => { delete t.dataset.h; grow(t); };
}

// Text boxes grow with what you type (the Ask box up to half the window).
function grow(t) {
  if (!t.offsetParent || t.dataset.h && t.offsetHeight !== +t.dataset.h) return;  // resized by hand: keep that size
  t.style.height = "auto";
  t.style.height = Math.min(t.scrollHeight + 4, t.id === "ask-input" ? innerHeight / 2 : Infinity) + "px";
  t.dataset.h = t.offsetHeight;
}
document.addEventListener("input", e => { if (e.target.matches("textarea") && !e.target.closest(".CodeMirror")) grow(e.target); });

// Copy buttons on code blocks (lessons and Ask replies).
function addCopyButtons(root) {
  root.querySelectorAll("pre").forEach(p => { if (!p.closest(".CodeMirror, .results") && !$(":scope > .copy", p)) p.insertAdjacentHTML("afterbegin", '<button class="copy quiet" type="button">Copy</button>'); });
}
document.addEventListener("click", async e => {
  const b = e.target.closest("button.copy"); if (!b) return;
  const text = [...b.parentElement.childNodes].filter(n => n !== b).map(n => n.textContent).join("");
  try { await navigator.clipboard.writeText(text); b.textContent = "Copied"; } catch { b.textContent = "Select it and copy"; }
  setTimeout(() => b.textContent = "Copy", 1500);
});

// The step you're reading, marked in the sidebar.
function markStep() {
  const hs = [...document.querySelectorAll("#main .sheet > h2")];
  let at = -1;
  hs.forEach((h, i) => { if (h.getBoundingClientRect().top < innerHeight / 3) at = i; });
  document.querySelectorAll("#toc .steps a").forEach((a, i) => a.classList.toggle("here", i === at));
}
let stepFrame;
addEventListener("scroll", () => { cancelAnimationFrame(stepFrame); stepFrame = requestAnimationFrame(markStep); });

// ---- boot ----
async function boot() {
  [course, { practiceRoot, claude: hasClaude = true }] = await Promise.all([
    fetch("/lessons/course.json", { cache: "no-cache" }).then(r => r.json()),
    fetch("/api/config").then(r => r.json()),
  ]);
  lessons = flattenCourse(course);
  if (!hasClaude) noClaude();
  await Promise.all(lessons.map(async l => counts[l.id] = countBlocks(texts[l.id] = await (await fetch(`/lessons/${l.id}.md`, { cache: "no-cache" })).text(), l.stepped)));
  const route = async () => {  // "#/m8-crash-3/5" opens Step 5 of that lesson; the hash keeps only the id, which the rest of the app reads
    const [id, step] = location.hash.slice(2).split("/");
    if (step) history.replaceState(null, "", "#/" + id);
    if (!id) return renderHome();
    await renderLesson(id);
    if (step) document.querySelectorAll("#main .sheet > h2")[step - 1]?.scrollIntoView({ block: "start" });
  };
  window.onhashchange = () => { $("#search").value = ""; route(); };
  route();
}
boot();
