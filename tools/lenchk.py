"""python3 tools/lenchk.py lessons/<id>.md ...: per lesson, single-choice quizzes where the right answer is
strictly the longest option and where it is strictly the shortest (keep each to about a quarter or less: either is
a guessing tell), where the right answer sits, and blocks per step. It also lists style tells, where the right
answer is written in a different shape from the wrong ones: every wrong option says "because" and the right one
doesn't, or only the right one shows its working in brackets. Rewrite those so all options look alike."""
import re, sys
for path in sys.argv[1:]:
    s = open(path).read()
    mc = longest = shortest = 0
    pos, tells = [], []
    paren = lambda t: bool(re.search(r"\([^)]*[\d×=][^)]*\)", t))
    for q in re.findall(r"```quiz\n(.*?)\n```", s, re.S):
        opts = re.findall(r"^- \[( |x)\] (.*)$", q, re.M)
        texts = [(c, t.split(" :: ")[0].strip()) for c, t in opts]
        rights = [len(t) for c, t in texts if c == "x"]
        wrongs = [len(t) for c, t in texts if c == " "]
        if len(rights) != 1 or not wrongs:
            continue
        mc += 1
        pos.append([c for c, _ in texts].index("x") + 1)
        if rights[0] > max(wrongs):
            longest += 1
        if rights[0] < min(wrongs):
            shortest += 1
        right = [t for c, t in texts if c == "x"][0]
        wrong = [t for c, t in texts if c == " "]
        stem = q.split("\n- [")[0].strip().split("\n")[0][:60]
        if all(" because " in w for w in wrong) and " because " not in right:
            tells.append(f"only the wrong options say 'because': {stem}")
        if paren(right) and not any(paren(w) for w in wrong):
            tells.append(f"only the right option shows working in brackets: {stem}")
    print(f"{path.split('/')[-1]}: single-choice={mc} right-longest={longest} ({longest / max(mc, 1):.0%}) right-shortest={shortest} ({shortest / max(mc, 1):.0%}) right-positions={pos}")
    for t in tells:
        print("    TELL:", t)
    for st in re.split(r"^## ", s, flags=re.M)[1:]:
        kinds = re.findall(r"^```(quiz|code|exercise|proof|truth|order)$", st, re.M)
        print("   ", st.split("\n")[0][:40], {k: kinds.count(k) for k in set(kinds)})
