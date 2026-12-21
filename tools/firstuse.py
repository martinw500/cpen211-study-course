"""python3 tools/firstuse.py [ids...] [--all]: teach-before-use check across lessons, in course order.

Walks the lessons in lessons/course.json order (or just the ids given, in that order) and reports:
  1. TERMS: a technical word used before the lesson that defines it in **bold** (or never bolded).
     The word list comes from every **bold** term in the course, so a term counts as "defined" where
     some lesson bolds it. Fix by defining it where it first appears, or by rewording that first use.
  2. CODE (with --all): the first appearance of every name and symbol in code (inline `code` and code
     blocks the student reads; hidden ~~~check and ~~~solution sections are skipped). Read this list
     top to bottom and ask of each line: was this taught before here? A new piece of syntax must never
     appear first inside an exercise, a starter, a hint or a quiz.
Lines are `lesson:line  name  | context`. Expect some false positives (everyday uses of a word)."""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
args = [a for a in sys.argv[1:] if not a.startswith("--")]
show_code = "--all" in sys.argv


def ids_in(node):
    if isinstance(node, dict):
        if "id" in node and not node.get("coming"):
            yield node["id"]
        for v in node.values():
            yield from ids_in(v)
    elif isinstance(node, list):
        for v in node:
            yield from ids_in(v)


order = list(dict.fromkeys(ids_in(json.loads((ROOT / "lessons/course.json").read_text()))))
order = [i for i in order if (ROOT / f"lessons/{i}.md").exists()]
if args:
    order = [i for i in order if i in args]


def visible_lines(lid):
    s = (ROOT / f"lessons/{lid}.md").read_text(encoding="utf-8")
    s = re.sub(r"~~~(check|solution)\n.*?\n~~~", lambda m: "\n" * m.group(0).count("\n"), s, flags=re.S)
    code = False
    started = False  # skip the title and the intro paragraph: they name topics before teaching them
    for n, line in enumerate(s.split("\n"), 1):
        if line.startswith("## "):
            started = True
            continue
        if not started or line.startswith("#"):
            continue
        if re.match(r"^(```|~~~)\w", line) and not re.match(r"^(```|~~~)(quiz|figure|video|code|exercise|proof|truth|order)\b", line):
            code = True
            continue
        if code and re.match(r"^(```|~~~)\s*$", line):
            code = False
            continue
        if re.match(r"^(hint|title|lang|mode|starter):", line) or re.match(r"^\S{11} \|", line):
            continue
        yield n, line, code


# A bold term counts as a definition only in a defining sentence: "a **thing** is", "**thing** (...)",
# "called a **thing**", "**thing**: ...". Bold used for emphasis does not count.
bold_re = re.compile(r"(?:(?:called|named|is|a|an|the)\s+)?\*\*([^*`]{2,40}?)\*\*(?=\s+(?:is|are|means|stands)\b|\s*\(|:|\s+—)", re.I)
called_re = re.compile(r"(?:called|named)\s+(?:a|an|the)?\s*\*\*([^*`]{2,40}?)\*\*", re.I)
token_re = re.compile(r"\$?[A-Za-z_][A-Za-z_0-9]*|<=|>=|>>>|===|!==|==|!=|&&|\|\||<<|>>|\+\+|\+=|->|::|'[bdh]|#\(|@\(")
defined, first_term, first_code = {}, {}, {}
for lid in order:
    for n, line, code in visible_lines(lid):
        for t in bold_re.findall(line) + called_re.findall(line):
            defined.setdefault(t.strip().lower().rstrip("s"), (lid, n))
        spans = [line] if code else re.findall(r"`([^`]+)`", line)
        for span in spans:
            for tok in token_re.findall(span):
                first_code.setdefault(tok, (lid, n, line.strip()))

terms = sorted(defined, key=len, reverse=True)
for lid in order:
    for n, line, code in visible_lines(lid):
        if code:
            continue
        plain = re.sub(r"`[^`]*`", "", line).lower()
        for t in terms:
            if t not in first_term and len(t) > 3 and re.search(r"(?<![\w-])" + re.escape(t) + r"(s|es)?(?![\w-])", plain):
                first_term[t] = (lid, n, line.strip())

rank = {lid: i for i, lid in enumerate(order)}
print("TERMS used before their bold definition:")
bad = 0
for t, (lid, n, ctx) in sorted(first_term.items(), key=lambda kv: (rank[kv[1][0]], kv[1][1])):
    dl, dn = defined[t]
    if (rank[dl], dn) > (rank[lid], n):
        bad += 1
        print(f"  {lid}:{n}  {t}  (defined {dl}:{dn})  | {ctx[:110]}")
print(f"  {bad} found" if bad else "  none")
if show_code:
    print("\nCODE, first appearance of each name or symbol (was each one taught before here?):")
    for tok, (lid, n, ctx) in sorted(first_code.items(), key=lambda kv: (rank[kv[1][0]], kv[1][1])):
        print(f"  {lid}:{n}  {tok}  | {ctx[:110]}")
