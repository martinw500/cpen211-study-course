"""Lesson validator: python3 tools/validate.py [--no-net] [--no-gradle] [lesson ids...]"""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "app"))
import runner  # noqa: E402

PL_DEFAULT = ROOT.parent / "study-kit" / "student-submissions.md"  # none for 211 yet; checked only if present
SUBMISSION = re.compile(r"<details><summary>Your submission / status</summary>(.*?)</details>", re.S)


def split_blocks(text):
    """[(kind, body)] for each ```quiz/code/exercise/video fence; other fences are skipped."""
    blocks, kind, buf = [], None, []
    for line in text.split("\n"):
        if kind is None:
            m = re.match(r"^```(\w*)\s*$", line)
            if m:
                kind, buf = m[1], []
        elif line == "```":
            blocks.append((kind, "\n".join(buf)))
            kind = None
        else:
            buf.append(line)
    return [b for b in blocks if b[0] in ("quiz", "code", "exercise", "video", "figure")]


def parse_code(text):
    r = {"mode": "method", "lang": "sv", "starter": None, "check": None, "solution": None, "starter_passes": False}
    section, buf, in_fence = None, [], False
    for line in text.split("\n"):
        if section:
            if line == "~~~":
                r[section], section = "\n".join(buf), None
            else:
                buf.append(line)
        elif in_fence:
            in_fence = line.strip() != "~~~"
        elif (m := re.match(r"^~~~(starter|check|solution)\s*$", line)):
            section, buf = m[1], []
        elif line.startswith("~~~"):
            in_fence = True
        elif (m := re.match(r"^mode:\s*(.*)$", line)):
            r["mode"] = m[1]
        elif (m := re.match(r"^lang:\s*(.*)$", line)):
            r["lang"] = m[1].strip()
        elif re.match(r"^starter:\s*passes\s*$", line):
            r["starter_passes"] = True
    return r


def parse_kv(text):
    return {k.strip(): v.strip() for k, _, v in (l.partition(":") for l in text.split("\n") if ":" in l)}


def outcome(code, check, mode, lang):
    r = runner.run_check(code, check, mode, lang)
    return r, (r["ok"], tuple((c["name"], c["passed"]) for c in r["cases"]), r["compileError"], r["error"])


def why_failed(r):
    return r["compileError"] or r["error"] or "; ".join(f"{c['name']}: {c['message']}" for c in r["cases"] if not c["passed"])


def check_code(body):
    c = parse_code(body)
    probs = [f"missing ~~~{k}" for k in ("starter", "check", "solution") if c[k] is None]
    if probs:
        return probs
    runs = 3 if "Check.repeat" in c["solution"] + c["check"] else 1
    results = [outcome(c["solution"], c["check"], c["mode"], c["lang"]) for _ in range(runs)]
    r = results[0][0]
    if len({o for _, o in results}) > 1:
        probs.append("flaky: solution results differ between runs")
    elif not r["cases"] and not (r["compileError"] or r["error"]):
        probs.append("check has no cases")
    elif not r["ok"]:
        probs.append(f"solution does not pass: {why_failed(r)}")
    if not c["starter_passes"] and outcome(c["starter"], c["check"], c["mode"], c["lang"])[0]["ok"]:
        probs.append("starter should fail the check (or add 'starter: passes')")
    return probs


def run_on(kind, body):
    """A block missing its closing ``` swallows what follows (text, the next question, a heading) and the page
    shows it all as one block. A new ``` fence or a ## heading inside it gives that away."""
    sub = False
    for line in body.split("\n"):
        if line.startswith("~~~"):
            sub = not sub
        elif re.match(r"^```\w", line) or (not sub and kind in ("quiz", "figure", "video") and re.match(r"^##+ ", line)):
            return [f"block is not closed: it runs on into {line.strip()[:50]!r}. Add a ``` line where it should end"]
    return []


def check_quiz(body):
    opts = [l for l in body.split("\n") if re.match(r"^- \[( |x)\] ", l)]
    probs = []
    if not any(l.startswith("> ") or l == ">" for l in body.split("\n")):
        probs.append("quiz has no explanation ('> ' line)")
    if opts and not any(l.startswith("- [x]") for l in opts):
        probs.append("multiple-choice quiz has no [x] option")
    if not opts and not any(l.startswith("= ") for l in body.split("\n")):
        probs.append("typed quiz has no '= answer' line")
    return probs


def check_video(body):
    probs = []
    for line in body.split("\n"):
        vid = line.split("|")[0].strip()
        if not vid:
            continue
        url = f"https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v={vid}&format=json"
        try:
            urllib.request.urlopen(url, timeout=15).close()
        except Exception as e:
            probs.append(f"video {vid} failed oembed: {e}")
    return probs


def _copy_practice(dest):
    shutil.copytree(ROOT / "practice", dest, ignore=shutil.ignore_patterns("build", ".gradle"))


def _gradle(cwd, grade, smoke):
    exe = "gradlew.bat" if os.name == "nt" else "./gradlew"
    args = [exe, "grade", "--tests", grade] if grade else [exe, "test", "--tests", smoke]
    return subprocess.run(args, cwd=cwd, capture_output=True, text=True, timeout=600).returncode == 0


def _package(java_file):
    m = re.search(r"^package\s+([\w.]+)\s*;", java_file.read_text(), re.M)
    return m and m.group(1)


def check_exercise(body):
    kv = parse_kv(body)
    if not kv.get("solution"):
        return ["exercise has no solution:"]
    if not kv.get("file") or not (kv.get("grade") or kv.get("smoke")):
        return ["exercise needs file: and smoke: or grade:"]
    grade, smoke = kv.get("grade"), kv.get("smoke")
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp) / "practice"
        _copy_practice(work)
        if _gradle(work, grade, smoke):
            return ["stub passes the tests (it should fail)"]
        src = ROOT / "practice" / kv["solution"]
        if not src.exists():
            return [f"solution file {kv['solution']} not found"]
        shutil.copyfile(src, work / kv["file"])
        # Multi-file exercises (an interface plus variant classes): also copy every other
        # solution beside src whose stub sits next to the main stub and shares its package.
        stub_dir, pkg = (work / kv["file"]).parent, _package(src)
        for other in src.parent.glob("*.java"):
            if other != src and (stub_dir / other.name).exists() and _package(other) == pkg:
                shutil.copyfile(other, stub_dir / other.name)
        if not _gradle(work, grade, smoke):
            return ["solution over stub fails the tests"]
    return []


def check_shape(blocks, text):
    kinds = [k for k, _ in blocks]
    code, quiz = kinds.count("code"), kinds.count("quiz")
    probs = []
    if code < 2:
        probs.append(f"needs at least 2 code blocks (has {code})")
    if quiz < 1:
        probs.append("needs at least 1 quiz")
    if code < (code + quiz) / 2:
        probs.append("code blocks must be at least half of all checks")
    if not re.search(r"^## Step \d+:", text, re.M):
        probs.append("no '## Step N: title' headings")
    return probs


def check_submissions(text, pl_file):
    if not Path(pl_file).exists():
        return []
    pl = Path(pl_file).read_text(encoding="utf-8")
    inside = {l.strip() for m in SUBMISSION.findall(pl) for l in m.split("\n")}
    outside = {l.strip() for l in SUBMISSION.sub("", pl).split("\n")}
    bad = inside - outside
    return [f"line {n}: looks like student submission text: {l.strip()[:60]}"
            for n, l in enumerate(text.split("\n"), 1) if len(l.strip()) >= 25 and l.strip() in bad]


def check_figures(paths):
    """Draws every picture in the lessons (tools/figcheck.js). Needs node; says so and carries on without it."""
    if not shutil.which("node"):
        print("note: node is not installed, so the pictures were not checked")
        return []
    r = subprocess.run(["node", str(ROOT / "tools" / "figcheck.js"), *map(str, paths)], capture_output=True, text=True, encoding="utf-8")
    return [] if r.returncode == 0 else [l for l in r.stdout.splitlines() if ": picture: " in l] or [f"figcheck.js: {r.stderr.strip()[-400:]}"]


def validate_file(path, stepped=False, pl_file=PL_DEFAULT, net=True, gradle=True, shape=True):
    text = Path(path).read_text(encoding="utf-8")
    blocks = split_blocks(text)
    out = []
    if stepped and shape:
        out += [f"-: {p}" for p in check_shape(blocks, text)]
    for n, (kind, body) in enumerate(blocks, 1):
        probs = {"code": check_code, "quiz": check_quiz}.get(kind, lambda b: [])(body)
        if kind == "video" and net:
            probs = check_video(body)
        if kind == "exercise" and gradle:
            probs = check_exercise(body)
        out += [f"{n}: {p}" for p in run_on(kind, body) + probs]
    out += [f"-: {p}" for p in check_submissions(text, pl_file)]  # no-op when the file is absent
    out += [f"-: {p}" for p in check_links(text)]
    return out


def check_links(text):
    """Every [..](#/id) or (#/id/N) link must name a lesson file and, if given, a step it has."""
    probs = []
    for lid, step in re.findall(r"\]\(#/([\w-]+)(?:/(\d+))?\)", text):
        f = ROOT / "lessons" / f"{lid}.md"
        if not f.exists():
            probs.append(f"link to missing lesson {lid}")
        elif step and int(step) > len(re.findall(r"^## ", f.read_text(encoding="utf-8"), re.M)):
            probs.append(f"link to {lid} step {step}, which it doesn't have")
    return probs


def course_lessons(include_coming=False):
    course = json.loads((ROOT / "lessons" / "course.json").read_text(encoding="utf-8"))
    for m in course["modules"]:
        groups = [(u["title"], u["lessons"]) for u in m["units"]] if "units" in m else [(None, m["lessons"])]
        for unit, lessons in groups:
            for l in lessons:
                if include_coming or not l.get("coming"):
                    yield l["id"], "units" in m, unit


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("ids", nargs="*")
    ap.add_argument("--no-net", action="store_true")
    ap.add_argument("--no-gradle", action="store_true")
    ap.add_argument("--pl-file", default=str(PL_DEFAULT))
    a = ap.parse_args(argv)
    info = {i: (s, u) for i, s, u in course_lessons(include_coming=bool(a.ids))}  # named ids may still be "coming"
    ids = a.ids or list(info)
    bad = 0
    for i in ids:
        stepped, unit = info.get(i, (False, None))
        path = ROOT / "lessons" / f"{i}.md"
        if i not in info:
            print(f"{i}: -: not in course.json")
            bad += 1
        if not path.exists():
            print(f"{i}: -: lesson file not found")
            bad += 1
            continue
        shape = not (i.endswith("-practice") or unit in ("Module review", "Course review", "Crash course", "Final exam practice"))
        for p in validate_file(path, stepped, a.pl_file, not a.no_net, not a.no_gradle, shape):
            print(f"{i}: {p}")
            bad += 1
    for p in check_figures([q for q in (ROOT / "lessons" / f"{i}.md" for i in ids) if q.exists()]):
        print(p)
        bad += 1
    if not bad:
        print(f"ok: {len(ids)} lessons")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
