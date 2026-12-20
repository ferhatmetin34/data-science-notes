/* Site: yol haritası (ana sayfa) + her konu için ayrı sayfa (#konu-id).
   İçerik notes.md'den bölüm numarasıyla alınır, sıra curriculum.js'den gelir. */
{
const $ = id => document.getElementById(id);
const doc = $('doc'), toc = $('toc'), chap = $('chap'), chips = $('chips');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// düz konu listesi
const ALL = [];
CURRICULUM.forEach((part, pi) => part.topics.forEach(t => ALL.push({ ...t, pi, part })));
const status = t => t.c ? 'd' : t.n.length ? 'n' : 'e';

// ---- dil / language ----
let LANG = 'tr';
try { LANG = localStorage.getItem('lang') || 'tr'; } catch { }
window.LANG = () => LANG;
const LI = () => LANG === 'en' ? 1 : 0;
const UI = {
  tr: { title: 'Data Science Notları', lede: 'Data science ve machine learning konularının hepsi tek yerde, sırayla. Her konuda teori, formüller, çözümlü örnekler ve parametreleri değiştirip sonucu anında gördüğün interaktif simulation\'lar.',
    topics: 'konu', parts: 'bölüm', road: 'Yol haritası', prev: '← Önceki', next: 'Sonraki →',
    st: { d: 'Ayrıntılı işlendi', n: 'Notlarda var, sırası gelince genişletilecek', e: 'Yeni yazılacak' },
    lg: { d: 'Ayrıntılı işlendi (simulation\'lı)', n: 'Notlarda var, sırası gelince genişletilecek', e: 'Yeni yazılacak' },
    cnt: c => `${c.d} ayrıntılı işlendi · ${c.n} notlarda var · ${c.e} yeni yazılacak`,
    todo1: 'Genişletilirken eklenecekler', todo2: 'Bu konuda işlenecekler', extra: 'Ek okuma:', sim: 'Simulation\'a git',
    none: 'Bu konu henüz notlarda yok. Sırası geldiğinde teori, örnekler ve simulation ile birlikte yazılacak.', fb: '',
    foot: 'Simulation\'lar tarayıcıda random data üretir, her çalıştırmada sayılar biraz değişir.' },
  en: { title: 'Data Science Notes', lede: 'Every data science and machine learning topic in one place, in order. Each topic has theory, formulas, worked examples and interactive simulations where you change the parameters and see the result instantly.',
    topics: 'topics', parts: 'parts', road: 'Roadmap', prev: '← Previous', next: 'Next →',
    st: { d: 'Written in full', n: 'In the notes, to be expanded in order', e: 'To be written' },
    lg: { d: 'Written in full (with simulation)', n: 'In the notes, to be expanded in order', e: 'To be written' },
    cnt: c => `${c.d} written in full · ${c.n} in the notes · ${c.e} to be written`,
    todo1: 'To add when expanding', todo2: 'What this topic will cover', extra: 'Further reading:', sim: 'Go to the simulation',
    none: 'This topic is not in the notes yet. It will be written with theory, examples and a simulation when we reach it.',
    fb: 'The English version of this topic will be written when we reach it in order. Until then, the original Turkish notes are shown below.',
    foot: 'Simulations generate random data in your browser, so numbers change slightly on each run.' },
};
const U = () => UI[LANG];

// ---- Markdown + formül ----
function renderMd(md) {
  const math = [], code = [];
  const keep = (arr, s, tag) => { arr.push(s); return `${tag}${arr.length - 1}Z`; };
  const parts = md.split(/(```[\s\S]*?```)/);
  for (let i = 0; i < parts.length; i += 2) {
    let t = parts[i].replace(/`[^`\n]+`/g, s => keep(code, s, 'QCODEQ'));
    t = t.replace(/\$\$([\s\S]+?)\$\$/g, (_, m) => keep(math, { m, d: true }, 'QMATHQ'));
    t = t.replace(/\$([^\$\n]+?)\$/g, (_, m) => keep(math, { m, d: false }, 'QMATHQ'));
    parts[i] = t.replace(/QCODEQ(\d+)Z/g, (_, k) => code[k]);
  }
  const html = marked.parse(parts.join('')).replace(/<!--\s*fig:([\w-]+)\s*-->/g, '<div class="fig" data-fig="$1"></div>');
  return html.replace(/QMATHQ(\d+)Z/g, (_, k) => {
    const { m, d } = math[k];
    try { return katex.renderToString(m.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>'), { displayMode: d, throwOnError: false, strict: false }); }
    catch { return esc(m); }
  });
}

// notes.md -> { '5.3': {title, md}, '13': {...} }
function splitNotes(md) {
  const S = {}; let cur = null;
  for (const line of md.split('\n')) {
    const h = line.match(/^(#{1,2}) (\d+)\.(\d+)?\.?\s*(.*)$/);
    if (h) { const key = h[3] ? `${h[2]}.${h[3]}` : h[2]; cur = S[key] = { title: h[4], md: [] }; continue; }
    if (cur && !/^---\s*$/.test(line)) cur.md.push(line);
  }
  for (const k in S) S[k].md = S[k].md.join('\n').trim();
  return S;
}

let NOTES = {};
const CONTENT = {};
async function content(id) {
  const key = LANG + '/' + id;
  if (!(key in CONTENT)) { try { const r = await fetch(`content/${key}.md?v=${window.V}`); CONTENT[key] = r.ok ? await r.text() : null; } catch { CONTENT[key] = null; } }
  return CONTENT[key];
}

// ---- kenar çubuğu ve bölüm satırı ----
function shell() {
  const L = LI(), u = U();
  document.documentElement.lang = LANG;
  for (const b of document.querySelectorAll('.lang button')) b.classList.toggle('on', b.dataset.l === LANG);
  $('foot').textContent = u.foot;
  toc.innerHTML = `<a href="#yol-haritasi" style="border:0;padding:0;font-weight:700;color:var(--ink)">${u.road}</a>` +
    CURRICULUM.map((p, pi) => `<b>${pi + 1}. ${esc(p.p[L])}</b>` + p.topics.map(t => `<a href="#${t.id}" data-id="${t.id}">${esc(t.t[L])}</a>`).join('')).join('');
  chap.innerHTML = `<a href="#yol-haritasi" data-p="-1">${u.road}</a>` + CURRICULUM.map((p, pi) => `<a href="#${p.topics[0].id}" data-p="${pi}">${pi + 1} · ${esc(p.p[L])}</a>`).join('');
}

function home() {
  const L = LI(), u = U();
  $('crumb').textContent = '';
  $('bt').textContent = u.title;
  $('bl').textContent = u.lede;
  const c = { d: 0, n: 0, e: 0 }; ALL.forEach(t => c[status(t)]++);
  const w = k => (100 * c[k] / ALL.length).toFixed(1) + '%';
  chips.innerHTML = `<div style="width:100%"><b style="font:800 34px 'Red Hat Display',sans-serif">${ALL.length} ${u.topics}</b><span style="color:#c9d3ee"> · ${CURRICULUM.length} ${u.parts}</span>
   <div class="prog"><i style="width:${w('d')};background:var(--acc)"></i><i style="width:${w('n')};background:#8ea2d6"></i></div>
   <p style="margin:8px 0 0;font-size:14px">${u.cnt(c)}</p></div>`;
  doc.className = 'wide';
  doc.innerHTML = `<div class="legend"><span><i class="dot d"></i>${u.lg.d}</span><span><i class="dot n"></i>${u.lg.n}</span><span><i class="dot"></i>${u.lg.e}</span></div>
  <div class="parts">${CURRICULUM.map((p, pi) => `<section class="part"><h2><small>${pi + 1}</small>${esc(p.p[L])}</h2><p>${esc(p.d[L])}</p><ol>${p.topics.map(t => `<li><a href="#${t.id}"><i class="dot ${status(t) === 'e' ? '' : status(t)}"></i>${esc(t.t[L])}</a></li>`).join('')}</ol></section>`).join('')}</div>`;
  mark(-1, null);
}

async function topic(t) {
  const L = LI(), u = U(), i = ALL.indexOf(t), prev = ALL[i - 1], next = ALL[i + 1];
  $('crumb').innerHTML = `<a href="#yol-haritasi">${u.road}</a> › ${t.pi + 1}. ${esc(t.part.p[L])}`;
  $('bt').textContent = t.t[L];
  $('bl').textContent = u.st[status(t)];
  chips.innerHTML = t.sim ? `<a href="#sim">${u.sim}</a>` : '';
  doc.className = '';
  let h = '';
  const own = t.c ? await content(t.id) : null;
  if (own) {
    // içerikte <!-- sim --> işaretinin olduğu yere simülasyon konur
    h += renderMd(own).replace(/<!--\s*sim\s*-->/, t.sim ? `<div class="sim" id="sim" data-sim="${t.sim}"></div>` : '')
      .replace(/<!--\s*sim:([\w-]+)\s*-->/g, (_, k) => `<div class="sim"${k === t.sim ? ' id="sim"' : ''} data-sim="${k}"></div>`);
    if (t.sim && !/<!--\s*sim(:[\w-]+)?\s*-->/.test(own)) h += `<div class="sim" id="sim" data-sim="${t.sim}"></div>`;
  } else {
    if (t.k.length) h += `<div class="todo"><h3>${t.n.length ? u.todo1 : u.todo2}</h3><ul>${t.k.map(k => `<li>${esc(k)}</li>`).join('')}</ul></div>`;
    const md = t.n.map(n => NOTES[n] ? (t.n.length > 1 ? `## ${NOTES[n].title}\n\n` : '') + NOTES[n].md : '').join('\n\n');
    if (md) { if (LANG === 'en') h += `<p class="fb">${u.fb}</p>`; h += renderMd(md); }
    else h += `<p>${u.none}</p>`;
    if (t.sim) h += `<div class="sim" id="sim" data-sim="${t.sim}"></div>`;
  }
  h += `<nav class="pn">${prev ? `<a href="#${prev.id}"><small>${u.prev}</small>${esc(prev.t[L])}</a>` : ''}${next ? `<a class="nx" href="#${next.id}"><small>${u.next}</small>${esc(next.t[L])}</a>` : ''}</nav>`;
  doc.innerHTML = h;
  post();
  mark(t.pi, t.id);
}

function post() {
  for (const tb of doc.querySelectorAll('table')) { const w = document.createElement('div'); w.className = 'tbl'; tb.before(w); w.append(tb); }
  for (const pre of doc.querySelectorAll('pre')) {
    const c = pre.querySelector('code');
    if (c?.className.includes('language-mermaid')) { const d = document.createElement('div'); d.className = 'mermaid'; d.textContent = c.textContent; pre.replaceWith(d); continue; }
    const cp = LANG === 'en' ? ['Copy', 'Copied', 'Copy failed'] : ['Kopyala', 'Kopyalandı', 'Kopyalanamadı'];
    const b = document.createElement('button'); b.textContent = cp[0]; b.type = 'button';
    b.addEventListener('click', async () => { try { await navigator.clipboard.writeText(c.textContent); b.textContent = cp[1]; } catch { b.textContent = cp[2]; } setTimeout(() => b.textContent = cp[0], 1500); });
    pre.append(b);
  }
  for (const el of doc.querySelectorAll('.sim[data-sim]')) SIMS[el.dataset.sim]?.mount(el);
  for (const el of doc.querySelectorAll('.fig[data-fig]')) FIGS[el.dataset.fig]?.(el);
  // "> **Gerçek hayatta:** ..." blokları ayrı stil alır
  for (const q of doc.querySelectorAll('blockquote')) { const s = q.querySelector('strong'); if (s && /^(Gerçek hayatta|In real life)/.test(s.textContent)) { q.classList.add('irl'); q.dataset.t = LANG === 'en' ? 'In real life' : 'Gerçek hayatta'; s.remove(); } }
  if (doc.querySelector('.mermaid') && window.mermaid) {
    mermaid.initialize({ startOnLoad: false, theme: 'neutral', securityLevel: 'strict' });
    mermaid.run({ querySelector: '#doc .mermaid' }).catch(e => console.warn('mermaid', e));
  }
}

function mark(pi, id) {
  for (const a of chap.querySelectorAll('a')) { const on = +a.dataset.p === pi; a.classList.toggle('on', on); if (on) chap.scrollTo({ left: a.offsetLeft - 40 }); }
  for (const a of toc.querySelectorAll('a[data-id]')) { const on = a.dataset.id === id; a.classList.toggle('cur', on); if (on && toc.offsetParent) toc.scrollTo({ top: a.offsetTop - toc.clientHeight / 2 }); }
}

function route(keep) {
  let h = decodeURIComponent(location.hash.slice(1));
  if (h === 'sim' && $('sim')) { $('sim').scrollIntoView(); return; }
  // eski bölüm adresleri (#s5-3) ilgili konuya gider
  const m = h.match(/^s(\d+)-(\d+)$/); if (m) { const f = ALL.find(t => t.n.includes(`${m[1]}.${m[2]}`)); if (f) h = f.id; }
  const t = ALL.find(t => t.id === h);
  t ? topic(t) : home();
  if (!keep) window.scrollTo({ top: 0, behavior: 'instant' });
}

for (const b of document.querySelectorAll('.lang button')) b.addEventListener('click', () => {
  LANG = b.dataset.l; try { localStorage.setItem('lang', LANG); } catch { }
  const y = scrollY; shell(); route(true); window.scrollTo({ top: y, behavior: 'instant' });
});

async function load() {
  shell();
  const res = await fetch('notes.md?v=' + window.V);
  NOTES = splitNotes(await res.text());
  addEventListener('hashchange', () => route());
  route();
}
load().catch(e => { doc.innerHTML = `<p class="load">Yüklenemedi: ${esc(String(e))}</p>`; });
}
