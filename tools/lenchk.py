"""For each lesson: count quizzes where the right answer is strictly the longest option; and count checks."""
import re, sys
for path in sys.argv[1:]:
    s = open(path).read()
    quizzes = re.findall(r"```quiz\n(.*?)\n```", s, re.S)
    codes = len(re.findall(r"^```code$", s, re.M))
    mc = longest = 0
    for q in quizzes:
        opts = re.findall(r"^- \[( |x)\] (.*)$", q, re.M)
        if not opts: continue
        texts = [(c, t.split(' :: ')[0].strip()) for c, t in opts]
        rights = [len(t) for c, t in texts if c == 'x']
        wrongs = [len(t) for c, t in texts if c == ' ']
        if len(rights) != 1: continue  # select-all: skip
        mc += 1
        if rights[0] > max(wrongs): longest += 1
    steps = re.split(r"^## ", s, flags=re.M)
    per = []
    for st in steps[1:]:
        title = st.split('\n')[0]
        per.append((title[:30], st.count('```code'), st.count('```quiz')))
    print(f"{path.split('/')[-1]}: code={codes} quiz={len(quizzes)} single-choice={mc} right-longest={longest} ({longest/max(mc,1):.0%})")
    for p in per: print('   ', p)
