# exact replacements that say so when the old text is not there exactly once:  from sub import sub; sub('src/x.js', [(old, new), …])
import os
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '')
def sub(f, L):
    p = ROOT + f; s = open(p, encoding='utf8').read()
    for a, b in L:
        n = s.count(a)
        if n != 1: print('!!', f, n, repr(a[:90])); continue
        s = s.replace(a, b)
    open(p, 'w', encoding='utf8').write(s)
