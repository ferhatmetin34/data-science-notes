#!/usr/bin/env python3
"""Arama indeksi / search index: content/{tr,en}/<id>.md dosyalarındaki başlıkları ve kalın terimleri toplar.
Çalıştır / run:  python3 tools/build_search.py   ->  search-index.json"""
import json, os, re, sys

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def clean(s):
    s = re.sub(r'\$+[^$]*\$+', ' ', s)            # formüller
    s = re.sub(r'\[([^\]]+)\]\([^)]*\)', r'\1', s)  # linkler
    s = re.sub(r'[*_`<>#|]', ' ', s)
    return re.sub(r'\s+', ' ', s).strip()

def extract(md):
    out = []
    for m in re.finditer(r'^#{2,4}\s+(.+)$', md, re.M):
        out.append(clean(m.group(1)))
    for m in re.finditer(r'\*\*([^*\n]{2,60})\*\*', md):
        t = clean(m.group(1)).rstrip(':').strip()
        if t and not re.fullmatch(r'[\d\s.,%x×+−-]+', t):
            out.append(t)
    seen, res = set(), []
    for t in out:
        k = t.lower()
        if k not in seen and len(t) > 1:
            seen.add(k); res.append(t)
    return res[:80]

TRMAP = str.maketrans({'ı': 'i', 'İ': 'i', 'ş': 's', 'Ş': 's', 'ğ': 'g', 'Ğ': 'g', 'ç': 'c', 'Ç': 'c', 'ö': 'o', 'Ö': 'o', 'ü': 'u', 'Ü': 'u'})

def norm(s):
    # app.js içindeki norm() ile aynı / same as norm() in app.js
    import unicodedata
    s = unicodedata.normalize('NFD', s.translate(TRMAP).lower())
    s = ''.join(c for c in s if not unicodedata.combining(c))
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()

def vocab(md):
    md = re.sub(r'```.*?```', ' ', md, flags=re.S)       # kod blokları
    md = re.sub(r'<!--.*?-->', ' ', md, flags=re.S)
    md = re.sub(r'\$\$.*?\$\$', ' ', md, flags=re.S)       # formüller
    md = re.sub(r'\$[^$\n]*\$', ' ', md)
    md = re.sub(r'\]\([^)]*\)', ']', md)                 # link adresleri
    return {w for w in norm(md).split() if len(w) >= 5 and not w.isdigit()}

idx = {}
words = {}
for lang in ('tr', 'en'):
    d = os.path.join(root, 'content', lang)
    if not os.path.isdir(d): continue
    for f in sorted(os.listdir(d)):
        if not f.endswith('.md'): continue
        tid = f[:-3]
        with open(os.path.join(d, f), encoding='utf-8') as fh:
            md = fh.read()
        idx.setdefault(tid, {})[lang] = extract(md)
        words.setdefault(tid, set()).update(vocab(md))
from collections import Counter
df = Counter(w for ws in words.values() for w in ws)
common = {w for w, c in df.items() if c > 0.25 * len(words)}   # her yerde geçen kelimeler aramaya bir şey katmaz
for tid, ws in words.items():
    ws -= common
    idx[tid]['w'] = ' '.join(sorted(ws))   # tam metin kelime listesi, düşük ağırlık / full-text vocabulary, low weight

with open(os.path.join(root, 'search-index.json'), 'w', encoding='utf-8') as fh:
    json.dump(idx, fh, ensure_ascii=False, separators=(',', ':'))
print('search-index.json:', len(idx), 'topics,', os.path.getsize(os.path.join(root, 'search-index.json')) // 1024, 'KB', file=sys.stderr)
