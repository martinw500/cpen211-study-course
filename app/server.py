"""Local CPEN 211 course site. Serves the lessons and runs the practice tests.

Run: python3 app/server.py   (or double-click start.command)
"""
import json
import os
import re
import shutil
import subprocess
import xml.etree.ElementTree as ET
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from runner import run_check

COURSE = Path(__file__).resolve().parent.parent
PRACTICE = COURSE / "practice"
PORT = 8211
CLASS_RE = re.compile(r"^practice\.[a-z]+\.[A-Za-z0-9]+$")
SESSION_RE = re.compile(r"^[0-9a-f-]{36}$")
CLAUDE = shutil.which("claude") or str(Path.home() / ".local/bin/claude")  # Finder launches have a bare PATH
BAD_PATH = {"ok": False, "error": "Bad path."}
ORIGINS = (f"http://localhost:{PORT}", f"http://127.0.0.1:{PORT}")


def safe_practice_path(rel, root=PRACTICE):
    """An existing .java file inside src/main/java/practice/ or src/test/java/practice/ (some exercises have
    the student write tests), or None. resolve() catches ../ and symlinks."""
    if not rel or "\\" in rel or Path(rel).is_absolute() or not rel.endswith(".java"):
        return None
    p = (root / rel).resolve()
    bases = [(root / d).resolve() for d in ("src/main/java/practice", "src/test/java/practice")]
    return p if p.is_file() and any(p.is_relative_to(b) for b in bases) else None


MODELS = {"sonnet", "opus", "fable", "haiku"}
EFFORTS = {"low", "medium", "high", "xhigh", "max"}


# The Ask tutor may read anything in the course but change only its notes about the student:
# PROGRESS.md (ideas missed twice) and ../CLAUDE.md (how they learn). No other file, no shell.
def _rule(p):
    """An absolute path as a permission rule: //Users/... (on Windows //c/Users/...)."""
    s = Path(p).resolve().as_posix()
    if len(s) > 1 and s[1] == ":":
        s = "/" + s[0].lower() + s[2:]
    return "/" + s


NOTE_RULES = ["./PROGRESS.md", _rule(COURSE.parent / "CLAUDE.md")]
ASK_TOOLS = ["--tools", "Read,Grep,Glob,Edit,Write", "--permission-mode", "dontAsk",
             "--allowedTools", ",".join(["Read", "Grep", "Glob"] + [f"Edit({r})" for r in NOTE_RULES])]


def ask_claude(message, session, model="", effort=""):
    """Runs Claude Code in the course folder so it uses CLAUDE.md (tutor rules), with ASK_TOOLS."""
    cmd = [CLAUDE, "-p", "--output-format", "json"] + ASK_TOOLS
    if session:
        cmd += ["--resume", session]
    if model in MODELS:  # anything else falls back to the CLI default
        cmd += ["--model", model]
    if effort in EFFORTS:
        cmd += ["--effort", effort]
    proc = subprocess.run(cmd, input=message, cwd=COURSE, capture_output=True, text=True, timeout=300)
    try:
        out = json.loads(proc.stdout)
    except json.JSONDecodeError:
        if session and "No conversation found" in proc.stdout + proc.stderr:  # an old chat whose session Claude Code has cleaned up
            return ask_claude(message, None, model, effort)
        return {"ok": False, "error": (proc.stderr or proc.stdout or "Claude gave no answer.")[-1500:]}
    return {"ok": not out.get("is_error"), "reply": out.get("result", ""), "error": out.get("result"), "session": out.get("session_id")}


def parse_results(task, classes):
    """Read JUnit XML for each class. Returns a list of tests, or None if no XML exists."""
    tests, found = [], False
    for cls in classes:
        f = PRACTICE / "build" / "test-results" / task / f"TEST-{cls}.xml"
        if not f.exists():
            continue
        found = True
        for case in ET.parse(f).getroot().iter("testcase"):
            fail = case.find("failure")
            if fail is None:
                fail = case.find("error")
            if fail is not None and (fail.get("message") or "").endswith("UnsupportedOperationException: TODO"):
                fail.set("message", "Not written yet: a method this test calls still throws TODO.")
            tests.append({
                "cls": cls.rsplit(".", 1)[1],
                "name": case.get("name").removesuffix("()"),
                "passed": fail is None,
                "message": None if fail is None else re.sub(r"^org\.opentest4j\.\w+: ", "", fail.get("message") or fail.text or "")[:1500],
            })
    return tests if found else None


def run_tests(task, classes):
    for cls in classes:  # stale XML would hide a compile error
        (PRACTICE / "build" / "test-results" / task / f"TEST-{cls}.xml").unlink(missing_ok=True)
    cmd = ["gradlew.bat" if os.name == "nt" else "./gradlew", task, "--console=plain"]
    for cls in classes:
        cmd += ["--tests", cls]
    proc = subprocess.run(cmd, cwd=PRACTICE, shell=os.name == "nt", capture_output=True, text=True, timeout=300)
    tests = parse_results(task, classes)
    if tests is None:
        out = proc.stdout + proc.stderr
        start = out.find(str(PRACTICE / "src"))  # javac output: from the first error onward
        msg = out[start:].split("\nFAILURE:")[0] if start >= 0 else out[-3000:]
        return {"ok": False, "compileError": msg.replace(str(PRACTICE) + "/", "")[:3000]}
    return {"ok": True, "tests": tests}


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".css": "text/css", ".md": "text/markdown; charset=utf-8"}  # Windows registry can map these wrong
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(COURSE), **kw)

    def log_message(self, *a):
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")  # browsers recheck each file, so an edit to app.js or style.css shows on the next load
        super().end_headers()

    def send_json(self, obj, code=200):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        url = urlsplit(self.path)
        self.path = url.path
        if self.path == "/api/file":
            f = safe_practice_path(parse_qs(url.query).get("path", [""])[0])
            if f is None:
                return self.send_json(BAD_PATH, 400)
            return self.send_json({"path": f.relative_to(PRACTICE.resolve()).as_posix(), "text": f.read_bytes().decode()})
        if self.path in ("/", "/index.html"):
            self.path = "/app/index.html"
        if self.path == "/api/config":
            return self.send_json({"practiceRoot": "/" + PRACTICE.as_posix().lstrip("/"), "claude": Path(CLAUDE).is_file()})  # vscode://file/C:/... on Windows
        if not (self.path.startswith("/app/") or self.path.startswith("/lessons/")):
            return self.send_error(404)
        super().do_GET()

    def origin_ok(self):
        """Other websites can't drive the server: every POST/PUT must name our own origin."""
        if self.headers.get("Origin") in ORIGINS:
            return True
        self.send_error(403)
        return False

    def read_json(self):
        return json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))))

    def do_PUT(self):
        if not self.origin_ok():
            return
        req = self.read_json()
        f = safe_practice_path(str(req.get("path", ""))) if self.path == "/api/file" else None
        if f is None:
            return self.send_json(BAD_PATH, 400)
        f.write_bytes(str(req.get("text", "")).encode())
        self.send_json({"ok": True})

    def do_POST(self):
        if not self.origin_ok():
            return
        req = self.read_json()
        if self.path == "/api/file/reset":
            rel = str(req.get("path", ""))
            f = safe_practice_path(rel)
            if f is None:
                return self.send_json(BAD_PATH, 400)
            git = subprocess.run(["git", "show", f"HEAD:practice/{rel}"], cwd=COURSE, capture_output=True)
            if git.returncode:
                return self.send_json({"ok": False, "error": "No saved version to reset to."}, 400)
            f.write_bytes(git.stdout)
            return self.send_json({"ok": True, "text": git.stdout.decode()})
        if self.path == "/api/ask":
            session = req.get("session") or None
            if session and not SESSION_RE.match(session):
                session = None
            try:
                return self.send_json(ask_claude(str(req.get("message", ""))[:20000], session, str(req.get("model", "")), str(req.get("effort", ""))))
            except subprocess.TimeoutExpired:
                return self.send_json({"ok": False, "error": "Claude took over 5 minutes. Try a smaller question."})
        if self.path == "/api/check":
            return self.send_json(run_check(str(req.get("code", "")), str(req.get("check", "")), str(req.get("mode", "")), str(req.get("lang", "sv"))))
        if self.path != "/api/run":
            return self.send_error(404)
        try:
            task, classes = req["task"], req["classes"]
            if task not in ("test", "grade") or not classes or not all(CLASS_RE.match(c) for c in classes):
                return self.send_json({"ok": False, "compileError": "Bad test request."}, 400)
            self.send_json(run_tests(task, classes))
        except subprocess.TimeoutExpired:
            self.send_json({"ok": False, "compileError": "Tests ran for 5 minutes and were stopped. Look for an infinite loop or a recursion that never reaches its base case."})


if __name__ == "__main__":
    print(f"CPEN 211 course running at http://localhost:{PORT}  (Ctrl+C to stop)")
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
