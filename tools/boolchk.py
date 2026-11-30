"""Boolean helper: parse A'B + (A + C')' notation, truth tables, equality, minimal SOP.
Usage as module: from boolchk import tt, eq, minsop, sigma
"""
import itertools, re, sys

def parse(s):
    s = s.replace('·', '*').replace('•', '*').replace('’', "'")
    toks = re.findall(r"[A-Za-z]|[01]|[()+*']", s)
    pos = 0
    def peek():
        return toks[pos] if pos < len(toks) else None
    def eat():
        nonlocal pos; pos += 1; return toks[pos - 1]
    def expr():
        t = [term()]
        while peek() == '+':
            eat(); t.append(term())
        return ('or', t)
    def term():
        f = [factor()]
        while peek() is not None and peek() not in '+)':
            if peek() == '*': eat()
            f.append(factor())
        return ('and', f)
    def factor():
        tk = eat()
        if tk == '(':
            e = expr(); assert eat() == ')'; node = e
        elif tk in '01':
            node = ('c', int(tk))
        else:
            node = ('v', tk.upper())
        while peek() == "'":
            eat(); node = ('not', node)
        return node
    e = expr(); assert pos == len(toks), (s, toks[pos:])
    return e

def ev(n, env):
    k = n[0]
    if k == 'c': return n[1]
    if k == 'v': return env[n[1]]
    if k == 'not': return 1 - ev(n[1], env)
    if k == 'and': return int(all(ev(x, env) for x in n[1]))
    return int(any(ev(x, env) for x in n[1]))

def vars_of(*ss):
    return sorted(set(c.upper() for s in ss for c in re.findall(r"[A-Za-z]", s)))

def tt(s, vs=None):
    vs = vs or vars_of(s); n = parse(s)
    return [ev(n, dict(zip(vs, bits))) for bits in itertools.product([0, 1], repeat=len(vs))]

def eq(a, b, vs=None):
    vs = vs or vars_of(a, b)
    return tt(a, vs) == tt(b, vs)

def sigma(s, vs=None):
    return [i for i, y in enumerate(tt(s, vs)) if y]

def minsop(ones, vs):
    """All minimal SOPs (fewest products, then fewest literals) for minterm list."""
    n = len(vs); ones = set(ones)
    imps = []
    for pat in itertools.product('01-', repeat=n):
        cover = [i for i in range(2 ** n) if all(p == '-' or int(p) == (i >> (n - 1 - j)) & 1 for j, p in enumerate(pat))]
        if cover and set(cover) <= ones:
            imps.append((pat, set(cover)))
    primes = [p for p in imps if not any(q[1] > p[1] for q in imps)]
    if not ones: return ['0']
    for k in range(1, len(primes) + 1):
        sols = []
        for combo in itertools.combinations(primes, k):
            if set().union(*(c[1] for c in combo)) == ones:
                lits = sum(sum(ch != '-' for ch in c[0]) for c in combo)
                sols.append((lits, combo))
        if sols:
            best = min(s[0] for s in sols)
            out = []
            for lits, combo in sols:
                if lits == best:
                    terms = []
                    for pat, _ in combo:
                        t = ''.join(v + ("'" if p == '0' else '') for v, p in zip(vs, pat) if p != '-')
                        terms.append(t or '1')
                    out.append(' + '.join(sorted(terms)))
            return sorted(set(out))

if __name__ == '__main__':
    for a in sys.argv[1:]:
        if '==' in a:
            l, r = a.split('=='); print(a, '->', eq(l, r))
        else:
            vs = vars_of(a); print(a, vs, tt(a), 'sigma', sigma(a), 'min', minsop(sigma(a), vs))
