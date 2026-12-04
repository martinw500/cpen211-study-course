"""Runs a student's code against a check. lang: sv (iverilog), riscv (RARS), c (clang).

Every check prints lines `@@CASE<TAB>pass|fail<TAB>name<TAB>message`; the page shows one row per case.
"""
import os
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RARS = ROOT / "tools" / "rars.jar"
CAP = 20000
WIN = os.name == "nt"
INSTALL = "Run setup-windows.bat again." if WIN else "Install it with: brew install icarus-verilog"
STEPS = 2_000_000  # RARS instruction limit per case, so an endless loop stops

SV_HARNESS = r"""
`define CHECK(N__, G__, E__) \
  if ((G__) === (E__)) $display("@@CASE\tpass\t%s\t", N__); \
  else $display("@@CASE\tfail\t%s\texpected %0d (binary %b), got %0d (binary %b)", N__, (E__), (E__), (G__), (G__));
`define CHECK_TRUE(N__, C__, M__) \
  if (C__) $display("@@CASE\tpass\t%s\t", N__); else $display("@@CASE\tfail\t%s\t%s", N__, M__);
"""

C_HARNESS = r"""
#include <stdio.h>
#include <string.h>
#include <stdint.h>
#include <stdbool.h>
#include <stdlib.h>
#define CHECK(name, exp, got) do { long long e_ = (long long)(exp), g_ = (long long)(got); \
  if (e_ == g_) printf("@@CASE\tpass\t%s\t\n", name); \
  else printf("@@CASE\tfail\t%s\texpected %lld, got %lld\n", name, e_, g_); fflush(stdout); } while (0)
/* A case is one output line, so newlines and tabs inside strings go out escaped (the runner unescapes them). */
static inline void esc_(const char *s) { for (; *s; s++) { if (*s == '\n') fputs("\\n", stdout); \
  else if (*s == '\t') fputs("\\t", stdout); else if (*s == '\\') fputs("\\\\", stdout); else putchar(*s); } }
#define CHECK_STR(name, exp, got) do { const char *e_ = (exp), *g_ = (got); \
  if (g_ && strcmp(e_, g_) == 0) printf("@@CASE\tpass\t%s\t\n", name); \
  else { printf("@@CASE\tfail\t%s\texpected \"", name); esc_(e_); fputs("\", got \"", stdout); \
         esc_(g_ ? g_ : "(null)"); fputs("\"\n", stdout); } fflush(stdout); } while (0)
#define CHECK_TRUE(name, cond, msg) do { if (cond) printf("@@CASE\tpass\t%s\t\n", name); \
  else printf("@@CASE\tfail\t%s\t%s\n", name, msg); fflush(stdout); } while (0)
"""


def _unesc(s):
    return re.sub(r"\\(.)", lambda m: {"t": "\t", "n": "\n"}.get(m[1], m[1]), s)


def _result():
    return {"ok": False, "cases": [], "compileError": None, "error": None}


def _cases(out, result):
    for line in out.split("\n"):
        if line.startswith("@@CASE\t"):
            _, status, name, msg = (line.split("\t", 3) + [""])[:4]
            result["cases"].append({"name": _unesc(name), "passed": status == "pass", "message": _unesc(msg)[:CAP]})


def _finish(result):
    result["ok"] = bool(result["cases"]) and all(c["passed"] for c in result["cases"])
    return result


def _run(cmd, cwd, timeout=10):
    try:
        return subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=timeout)
    except subprocess.TimeoutExpired:
        return None


# ---------- SystemVerilog: the check is the body of a testbench module ----------

def run_sv(code, check, mode):
    result = _result()
    if not shutil.which("iverilog"):
        result["error"] = f"iverilog not found. {INSTALL}"
        return result
    tb = (f"{SV_HARNESS}\nmodule __tb;\n{check}\n"
          "initial begin #100000000; $display(\"@@TIMEOUT\"); $finish; end\n"
          "final $display(\"@@END\");\nendmodule\n")
    with tempfile.TemporaryDirectory() as tmp:
        (Path(tmp) / "your_code.sv").write_text(code, encoding="utf-8")
        (Path(tmp) / "check.sv").write_text(tb, encoding="utf-8")
        comp = _run(["iverilog", "-g2012", "-s", "__tb", "-o", "sim", "your_code.sv", "check.sv"], tmp, 30)
        if comp is None or comp.returncode != 0:
            msg = "Compiling took too long." if comp is None else (comp.stdout + comp.stderr)
            result["compileError"] = re.sub(r"your_code\.sv:(\d+):", r"line \1:", msg)[:CAP]
            return result
        proc = _run(["vvp", "-n", "sim"], tmp)
    if proc is None:
        result["error"] = "The simulation ran for over 10 seconds and was stopped."
        return result
    _cases(proc.stdout, result)
    if "@@TIMEOUT" in proc.stdout:
        result["error"] = "The simulation never finished, so the check stopped it. Look for a loop that never ends."
        return result
    if "@@END" not in proc.stdout:
        result["error"] = "The simulation stopped early.\n" + (proc.stdout + proc.stderr)[-3000:]
        return result
    return _finish(result)


# ---------- RISC-V: the check is cases of driver lines and `expect` lines ----------

def parse_rv_check(check):
    """'case: name' starts a case; 'expect a0 = 15' or 'expect out = text' are checks; other lines are driver code."""
    cases = []
    for line in check.split("\n"):
        s = line.strip()
        if (m := re.match(r"^case:\s*(.*)$", s)):
            cases.append({"name": m[1], "driver": [], "expects": []})
            continue
        if not s:
            continue
        if not cases:
            cases.append({"name": "result", "driver": [], "expects": []})
        if (m := re.match(r"^expect\s+(\w+)\s*=\s?(.*)$", s)):
            cases[-1]["expects"].append((m[1], m[2]))
        else:
            cases[-1]["driver"].append(line)
    return cases


def _rars_source(code):
    """RARS wants .eqv and plain .text/.data; GNU style (as on cpen211-ssh) is rewritten, keeping line numbers."""
    code = re.sub(r"(?m)^(\s*)\.equ\s+([A-Za-z_]\w*)\s*,\s*", r"\1.eqv \2 ", code)
    code = re.sub(r"(?m)^(\s*)\.section\s+\.(text|data)\b.*$", r"\1.\2", code)
    return re.sub(r"(?m)^(\s*)\.section\s+\.(rodata|bss)\b.*$", r"\1.data", code)


def run_riscv(code, check, mode):
    """mode 'function' (default): a check driver calls the student's labels from its own main.
    mode 'program': the student's program runs from its own main; cases only hold expect lines."""
    result = _result()
    java = shutil.which("java")
    if not java:
        result["error"] = "Java not found (RARS, the RISC-V simulator, needs it)."
        return result
    cases = parse_rv_check(check)
    if not cases:
        result["error"] = "This check has no cases."
        return result
    if mode != "program" and re.search(r"(?m)^\s*main\s*:", code):
        result["error"] = "Don't use the label main in this task: the check uses main to call your code."
        return result
    with tempfile.TemporaryDirectory() as tmp:
        f = Path(tmp) / "your_code.s"
        for case in cases:
            regs = [r for r, _ in case["expects"] if r not in ("out", "exited")]
            src = _rars_source(code)
            if mode != "program":
                src += "\n.text\n.globl main\nmain:\n" + "\n".join(case["driver"]) + "\n  li a7, 10\n  ecall\n"
            f.write_text(src, encoding="utf-8")
            proc = _run([java, "-jar", str(RARS), "nc", "ae2", "se3", "dec", str(STEPS), "sm", *regs, str(f)], tmp, 20)
            if proc is None:
                result["error"] = "RARS ran for over 20 seconds and was stopped."
                return result
            out = proc.stdout + proc.stderr
            if "Unable to locate a Java Runtime" in out:  # macOS /usr/bin/java is a stub even with no Java installed
                result["error"] = "Java not found (RARS, the RISC-V simulator, needs it). Install it with: brew install --cask temurin"
                return result
            if proc.returncode == 2:
                result["compileError"] = re.sub(r"Error in \S*your_code\.s line (\d+)", r"Error on line \1", out)[:CAP]
                return result
            name = case["name"]
            if f"maximum step limit {STEPS}" in out:
                result["cases"].append({"name": name, "passed": False,
                                        "message": "never finished (stopped after 2 million instructions). Look for a loop that never ends."})
                continue
            if proc.returncode == 3:
                result["cases"].append({"name": name, "passed": False, "message": "runtime error: " + out.strip()[-600:]})
                continue
            dump = proc.stdout
            got = dict(re.findall(r"(?m)^(\w+)\t(-?\d+)\s*$", dump))
            printed = re.split(r"(?m)^\w+\t-?\d+\s*$", dump)[0] if regs else dump
            printed = printed.split("\nProgram terminated")[0]
            fails = []
            for reg, want in case["expects"]:
                if reg == "out":
                    want = _unesc(want)
                    if printed.rstrip("\n") != want.rstrip("\n"):
                        fails.append(f"expected output {want!r}, got {printed!r}")
                elif reg == "exited":  # `expect exited = yes` (program mode): RARS says how the program stopped
                    if "terminated by calling exit" not in out:
                        fails.append("your program never called exit: it ran off the end of its code. RARS just stops there, "
                                     "but on Linux the CPU would run on into whatever bytes come next and crash. End with li a7, 93 and ecall.")
                elif reg not in got:
                    fails.append(f"could not read register {reg}")
                elif (int(got[reg]) - int(want, 0)) % 2**32:  # 32-bit compare: 0xFFFFFFFF matches -1
                    fails.append(f"expected {reg} = {int(want, 0)}, got {got[reg]}")
            result["cases"].append({"name": name, "passed": not fails, "message": "; ".join(fails)[:CAP]})
    return _finish(result)


# ---------- C: student functions, then the check runs in main ----------

def run_c(code, check, mode):
    result = _result()
    # Windows: MinGW gcc (from setup-windows.bat). clang there needs Visual Studio, and MinGW has no AddressSanitizer.
    cc = shutil.which("gcc") if WIN else shutil.which("clang") or shutil.which("gcc")
    if not cc:
        result["error"] = "No C compiler found. " + ("Run setup-windows.bat again." if WIN else "On a Mac, run: xcode-select --install")
        return result
    rename = "#define main student_main\n" if mode == "main" else ""
    src = (f'{C_HARNESS}\n{rename}#line 1 "your code"\n{code}\n#undef main\n'
           f'#line 1 "check"\nint main(void) {{\n{check}\nprintf("@@END\\n"); return 0;\n}}\n')
    with tempfile.TemporaryDirectory() as tmp:
        (Path(tmp) / "main.c").write_text(src, encoding="utf-8")
        # ponytail: no sanitizers on Windows, so a bad pointer there says "crashed" without the AddressSanitizer detail
        san = [] if WIN else ["-fsanitize=address,undefined", "-fno-sanitize-recover=undefined"]
        exe = str(Path(tmp) / ("main.exe" if WIN else "main"))
        comp = _run([cc, "-std=c11", "-g", "-Wall", *san, "-o", exe, "main.c"], tmp, 30)
        if comp is None or comp.returncode != 0:
            msg = "Compiling took too long." if comp is None else comp.stderr
            result["compileError"] = re.sub(r"your code:(\d+):\d+:", r"line \1:", msg)[:CAP]
            return result
        proc = _run([exe], tmp)
    if proc is None:
        result["error"] = "Your program ran for over 10 seconds and was stopped. Look for an infinite loop."
        return result
    _cases(proc.stdout, result)
    if "@@END" not in proc.stdout:
        m = re.search(r"ERROR: AddressSanitizer: ([^\n]*)|runtime error: ([^\n]*)", proc.stderr)
        result["error"] = "Your program crashed" + (f": {m[1] or m[2]}" if m else ".") + (f"\n{proc.stderr[:3000]}" if proc.stderr else "")
        return result
    return _finish(result)


def run_check(code, check, mode, lang="sv"):
    runners = {"sv": run_sv, "riscv": run_riscv, "c": run_c}
    if lang not in runners:
        r = _result()
        r["error"] = f"unknown lang {lang!r}"
        return r
    return runners[lang](code, check, mode)


if __name__ == "__main__":  # self-check: python3 app/runner.py
    sv_ok = "module and2(input logic a, b, output logic y);\n  assign y = a & b;\nendmodule\n"
    sv_tb = "logic a, b, y;\nand2 dut(.a(a), .b(b), .y(y));\ninitial begin\n  a = 1; b = 1; #1 `CHECK(\"1 & 1\", y, 1'b1)\n  a = 0; #1 `CHECK(\"0 & 1\", y, 1'b0)\n  $finish;\nend\n"
    assert run_check(sv_ok, sv_tb, "module", "sv")["ok"]
    bad = run_check(sv_ok.replace("&", "|"), sv_tb, "module", "sv")
    assert not bad["ok"] and "got 1" in bad["cases"][1]["message"], bad
    assert run_check("module and2(input a b);", sv_tb, "module", "sv")["compileError"]
    rv_ok = "sumto:\n  li t0, 0\nloop:\n  beqz a0, done\n  add t0, t0, a0\n  addi a0, a0, -1\n  j loop\ndone:\n  mv a0, t0\n  ret\n"
    rv_chk = "case: sumto(5)\n  li a0, 5\n  call sumto\nexpect a0 = 15\ncase: sumto(0)\n  li a0, 0\n  call sumto\nexpect a0 = 0\n"
    assert run_check(rv_ok, rv_chk, "function", "riscv")["ok"], run_check(rv_ok, rv_chk, "function", "riscv")
    assert not run_check(rv_ok.replace("add t0", "sub t0"), rv_chk, "function", "riscv")["ok"]
    assert "never finished" in run_check(rv_ok.replace("addi a0, a0, -1", "nop"), rv_chk, "function", "riscv")["cases"][0]["message"]
    assert run_check("sumto:\n  lol a0\n", rv_chk, "function", "riscv")["compileError"]
    hello = '.data\nmsg: .asciz "Hi\\n"\n.text\nmain:\n  la a0, msg\n  li a7, 4\n  ecall\n  li a7, 10\n  ecall\n'
    assert run_check(hello, "expect out = Hi\\n", "program", "riscv")["ok"], run_check(hello, "expect out = Hi\\n", "program", "riscv")
    c_ok = "int sq(int x) { return x * x; }\n"
    assert run_check(c_ok, 'CHECK("sq(3)", 9, sq(3));', "function", "c")["ok"]
    assert not run_check("int sq(int x) { return x + x; }\n", 'CHECK("sq(3)", 9, sq(3));', "function", "c")["ok"]
    assert "crashed" in run_check("int f(void) { int *p = 0; return *p; }\n", 'CHECK("f", 0, f());', "function", "c")["error"]
    neg = run_check("inc:\n  addi a0, a0, 1\n  ret\n", "case: inc(-2)\n  li a0, -2\n  call inc\nexpect a0 = 0xFFFFFFFF\n", "function", "riscv")
    assert neg["ok"], neg
    ex = "expect exited = yes\nexpect a0 = 0\n"
    assert run_check(".text\n  li a0, 0\n  li a7, 93\n  ecall\n", ex, "program", "riscv")["ok"]
    assert "never called exit" in run_check(".text\n  li a0, 0\n  li a7, 93\n", ex, "program", "riscv")["cases"][0]["message"]
    multi = run_check('const char *s(void) { return "a\\nb"; }\n', 'CHECK_STR("s", "a\\nc", s());', "function", "c")
    assert multi["cases"][0]["message"] == 'expected "a\nc", got "a\nb"', multi
    print("runner self-check ok")
