/* Interaktif simülasyonlar.
   Her simülasyon SIMS[anahtar] altında: { sec: bağlı olduğu bölüm, title, mount(el) }.
   Yeni bir simülasyon eklemek için SIMS'e bir kayıt eklemek yeterli; app.js onu ilgili bölümün sonuna yerleştirir. */
{
// ---------- matematik yardımcıları ----------
const erf = x => { const s = Math.sign(x); x = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * x);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return s * y; };
const Phi = z => 0.5 * (1 + erf(z / Math.SQRT2));
const pdf = (x, m = 0, s = 1) => Math.exp(-(((x - m) / s) ** 2) / 2) / (s * Math.sqrt(2 * Math.PI));
// Acklam ters normal
const invPhi = p => {
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239],
        b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572],
        c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783],
        d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const pl = 0.02425;
  if (p < pl) { const q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p > 1 - pl) return -invPhi(1 - p);
  const q = p - 0.5, r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
};
const randn = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
// Dil: window.LANG() 'tr' veya 'en'. L('Türkçe', 'English') o anki dildeki metni verir.
const en = () => window.LANG?.() === 'en';
const L = (tr, eng) => en() ? eng : tr;
const fmt = (x, d = 2) => Number.isFinite(x) ? x.toLocaleString(en() ? 'en-US' : 'tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d }) : '–';
const pct = (x, d = 1) => en() ? fmt(100 * x, d) + '%' : '%' + fmt(100 * x, d);

// ---------- grafik yardımcıları ----------
const nice = (lo, hi, n = 6) => {
  const raw = (hi - lo) / n, p = 10 ** Math.floor(Math.log10(raw)), m = raw / p;
  const st = (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p, out = [];
  for (let v = Math.ceil(lo / st) * st; v <= hi + st * 1e-9; v += st) out.push(+v.toFixed(10));
  return out;
};
// Bir SVG'ye eksen çerçevesi kurar; X,Y ölçekleri ve eksen çizgileri döner.
function frame(svg, o) {
  const W = Math.max(280, svg.clientWidth || 600), H = o.h || 260, L = o.l ?? 48, R = o.r ?? 14, T = o.t ?? 14, B = o.b ?? 38;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px';
  const X = x => L + (x - o.x0) / (o.x1 - o.x0) * (W - L - R);
  const Y = y => H - B - (y - o.y0) / (o.y1 - o.y0) * (H - B - T);
  const tf = o.tf || (v => fmt(v, Math.abs(v) < 1 && v ? 2 : 0));
  let ax = `<line class="ax" x1="${L}" x2="${W - R}" y1="${Y(o.y0)}" y2="${Y(o.y0)}"/>`;
  const xt = nice(o.x0, o.x1, Math.max(3, Math.round((W - L - R) / 90)));
  ax += xt.map(v => `<line class="ax" x1="${X(v)}" x2="${X(v)}" y1="${Y(o.y0)}" y2="${Y(o.y0) + 5}"/><text x="${X(v)}" y="${Y(o.y0) + 19}" text-anchor="middle">${tf(v)}</text>`).join('');
  if (o.yt !== false) {
    const yt = nice(o.y0, o.y1, 4), yf = o.yf || tf;
    ax += yt.map(v => `<line class="ax" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" opacity=".45"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${yf(v)}</text>`).join('');
  }
  if (o.xl) ax += `<text x="${W - R}" y="${H - 3}" text-anchor="end">${o.xl}</text>`;
  if (o.yl) ax += `<text x="${L}" y="${T - 2}" text-anchor="start">${o.yl}</text>`;
  return { X, Y, W, H, L, R, T, B, ax };
}
const path = (pts, X, Y) => pts.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join('');
const area = (pts, X, Y, y0 = 0) => pts.length ? path(pts, X, Y) + `L${X(pts.at(-1)[0]).toFixed(1)},${Y(y0)}L${X(pts[0][0]).toFixed(1)},${Y(y0)}Z` : '';
const curve = (f, a, b, n = 160) => { const o = []; for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; o.push([x, f(x)]); } return o; };

// Kontrol paneli: [{id,label,min,max,step,val,f}] veya {id,label,opts:[[değer,ad]],val}
let uid = 0;
function controls(list, pre) {
  return list.map(c => {
    const id = pre + c.id;
    if (c.opts) return `<label for="${id}"><span>${c.label}</span><select id="${id}">${c.opts.map(([v, t]) => `<option value="${v}"${v == c.val ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
    return `<label for="${id}"><span>${c.label}</span><output id="${id}o"></output><input type="range" id="${id}" min="${c.min}" max="${c.max}" step="${c.step}" value="${c.val}"></label>`;
  }).join('');
}
function wire(el, list, pre, draw) {
  const v = {};
  const read = () => { for (const c of list) { const e = el.querySelector('#' + pre + c.id); v[c.id] = c.opts ? e.value : +e.value;
    if (!c.opts) el.querySelector('#' + pre + c.id + 'o').textContent = (c.f || (x => fmt(x, 0)))(v[c.id]); } return v; };
  el.addEventListener('input', () => draw(read()));
  el.addEventListener('change', () => draw(read()));
  const ro = new ResizeObserver(() => draw(read())); ro.observe(el);
  draw(read());
  return { read, set(id, val) { el.querySelector('#' + pre + id).value = val; draw(read()); } };
}

const SIMS = {};

// ================= 5.3 Tip I / Tip II hata ve güç =================
SIMS.power = {
  sec: '5.3', get title() { return L('α, β ve power: kaydır ve gör', 'α, β and power: move the sliders and see'); },
  mount(el) {
    const p = 's' + (uid++) + '_';
    const C = [
      { id: 'a', label: L('Significance level α', 'Significance level α'), min: 0.005, max: 0.2, step: 0.005, val: 0.05, f: x => fmt(x, 3) },
      { id: 'm', label: L('Gerçek mean μ<sub>A</sub> (saat)', 'True mean μ<sub>A</sub> (hours)'), min: 1150, max: 1400, step: 5, val: 1265 },
      { id: 's', label: 'Standard deviation σ', min: 100, max: 600, step: 10, val: 300 },
      { id: 'n', label: 'Sample size n', min: 4, max: 400, step: 1, val: 100 },
      { id: 't', label: L('Test tipi', 'Test type'), opts: [['1', 'One-tailed (H_A: μ > 1200)'], ['2', 'Two-tailed (H_A: μ ≠ 1200)']], val: '1' },
      { id: 'g', label: L('Target power (required n için)', 'Target power (for required n)'), opts: [['0.8', pct(.8, 0)], ['0.9', pct(.9, 0)], ['0.95', pct(.95, 0)]], val: '0.9' },
    ];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Ampul örneği: H₀ ortalama ömrün 1200 saat olduğunu söylüyor. Mavi eğri H₀ doğruyken sample mean\'in sampling distribution\'ı, pembe eğri gerçek mean μ<sub>A</sub> iken aynı dağılım. Kesikli çizginin sağı rejection region.', 'Light bulb example: H₀ says the mean lifetime is 1200 hours. The blue curve is the sampling distribution of the sample mean when H₀ is true, the pink curve is the same distribution when the true mean is μ<sub>A</sub>. Right of the dashed line is the rejection region.')}</p>
<div class="sg"><div class="ctl">${controls(C, p)}
<div class="btns"><button class="p" data-x="sim">${L('1000 deney simüle et', 'Simulate 1000 experiments')}</button><button data-x="reset">${L('Sıfırla', 'Reset')}</button></div></div>
<div><svg class="ch" data-c="main" role="img" aria-label="H0 ve HA dağılımları"></svg>
<div class="kp"><div class="a"><b data-k="a"></b><span>α: Type I error (false positive)</span></div><div class="x"><b data-k="b"></b><span>β: Type II error (false negative)</span></div><div><b data-k="pw"></b><span>Power = 1 − β</span></div><div><b data-k="nr"></b><span data-k="nrl">Required n</span></div></div>
<p class="note" data-k="txt"></p>
<div class="two" style="margin-top:14px"><div><p class="cap">${L('Power curve: power, n\'e göre nasıl değişiyor', 'Power curve: how power changes with n')}</p><svg class="ch" data-c="pc" role="img" aria-label="Power curve"></svg></div>
<div><p class="cap">${L('Monte Carlo simulation: 1000 kez sample çekip testi uyguluyoruz', 'Monte Carlo simulation: draw 1000 samples and run the test on each')}</p><div data-k="simout"><p class="note" style="color:var(--mute)">${L('Henüz çalıştırılmadı. Düğmeye bas, teorik oranlarla gözlenen oranları karşılaştır.', 'Not run yet. Press the button to compare observed rates with the theoretical ones.')}</p></div></div></div>
</div></div>`;
    const q = s => el.querySelector(s), mu0 = 1200;
    let simres = null;
    const calc = v => {
      const se = v.s / Math.sqrt(v.n), two = v.t === '2';
      const z = invPhi(1 - (two ? v.a / 2 : v.a));
      const hi = mu0 + z * se, lo = mu0 - z * se;
      const pw = (1 - Phi((hi - v.m) / se)) + (two ? Phi((lo - v.m) / se) : 0);
      return { se, two, z, hi, lo, pw };
    };
    const powerAt = (v, n) => calc({ ...v, n }).pw;
    const draw = v => {
      const { se, two, z, hi, lo, pw } = calc(v);
      const beta = 1 - pw;
      // eksen: H0 ve HA'yı kapsayacak sabit-ish aralık
      const spread = 4.2 * se, x0 = Math.min(mu0, v.m) - spread, x1 = Math.max(mu0, v.m) + spread;
      const ymax = pdf(0, 0, se) * 1.32;
      const svg = q('[data-c=main]');
      const F = frame(svg, { x0, x1, y0: 0, y1: ymax, h: 290, l: 14, yt: false, xl: L('sample mean x̄ (saat)', 'sample mean x̄ (hours)') });
      const f0 = x => pdf(x, mu0, se), fa = x => pdf(x, v.m, se);
      const c0 = curve(f0, x0, x1), ca = curve(fa, x0, x1);
      const seg = (f, a, b) => b > a ? curve(f, a, b, 80) : [];
      let s = F.ax;
      // β: HA altında kabul bölgesi
      s += `<path d="${area(seg(fa, two ? Math.max(lo, x0) : x0, Math.min(hi, x1)), F.X, F.Y)}" fill="var(--ha)" opacity=".16"/>`;
      // güç: HA altında ret bölgesi
      s += `<path d="${area(seg(fa, Math.max(hi, x0), x1), F.X, F.Y)}" fill="var(--ha)" opacity=".42"/>`;
      if (two) s += `<path d="${area(seg(fa, x0, Math.min(lo, x1)), F.X, F.Y)}" fill="var(--ha)" opacity=".42"/>`;
      // α: H0 altında ret bölgesi
      s += `<path d="${area(seg(f0, Math.max(hi, x0), x1), F.X, F.Y)}" fill="var(--h0)" opacity=".55"/>`;
      if (two) s += `<path d="${area(seg(f0, x0, Math.min(lo, x1)), F.X, F.Y)}" fill="var(--h0)" opacity=".55"/>`;
      s += `<path d="${path(c0, F.X, F.Y)}" fill="none" stroke="var(--h0)" stroke-width="2.5"/>`;
      s += `<path d="${path(ca, F.X, F.Y)}" fill="none" stroke="var(--ha)" stroke-width="2.5"/>`;
      const crit = c => `<line x1="${F.X(c)}" x2="${F.X(c)}" y1="${F.Y(0)}" y2="${F.Y(ymax * .99)}" stroke="var(--ink)" stroke-dasharray="5 4" stroke-width="1.5"/>`;
      if (hi < x1) s += crit(hi) + `<text class="lb" x="${F.X(hi) + (F.X(hi) > F.W * .7 ? -6 : 6)}" y="${F.Y(ymax * .93)}" text-anchor="${F.X(hi) > F.W * .7 ? 'end' : 'start'}">critical value ${fmt(hi, 1)}</text>`;
      if (two && lo > x0) s += crit(lo);
      // etiketler eğrilerin üstünde
      const tag = (x, y, t, col, anc = 'middle') => `<text class="lb" x="${x}" y="${y}" text-anchor="${anc}" style="fill:${col}">${t}</text>`;
      s += tag(F.X(mu0), F.Y(f0(mu0)) - 8, 'H₀: μ = 1200', 'var(--h0)');
      if (Math.abs(v.m - mu0) > se * 0.6) s += tag(F.X(v.m), F.Y(fa(v.m)) - 8, `H<tspan dy="4" font-size="10">A</tspan><tspan dy="-4">: μ = ${fmt(v.m, 0)}</tspan>`, 'var(--ha)');
      // alan etiketleri
      const xa = Math.min(x1 - se * .4, hi + se * 0.55);
      if (hi < x1 - se * .3) s += tag(F.X(xa), F.Y(f0(xa) / 2) + 4, 'α', '#fff');
      const xb = Math.max(x0 + se * .5, Math.min(hi - se * 0.6, v.m));
      if (beta > 0.03) s += tag(F.X(xb), F.Y(fa(xb) * 0.35), 'β', 'var(--ha)');
      if (pw > 0.06) { const xp = Math.max(hi + se * .3, Math.min(x1 - se * .5, v.m + se * .5)); s += tag(F.X(xp), F.Y(fa(xp) * 0.5), 'power', '#fff'); }
      svg.innerHTML = s;

      q('[data-k=a]').textContent = pct(v.a, 1);
      q('[data-k=b]').textContent = pct(beta, 1);
      q('[data-k=pw]').textContent = pct(pw, 1);
      const tgt = +v.g, d = v.m - mu0;
      const zr = invPhi(1 - (two ? v.a / 2 : v.a)) + invPhi(tgt);
      const nr = (two ? Math.abs(d) > 0 : d > 0) ? Math.ceil((zr * v.s / d) ** 2) : NaN;
      q('[data-k=nr]').textContent = Number.isFinite(nr) ? fmt(nr, 0) : '–';
      q('[data-k=nrl]').textContent = L(`${pct(tgt, 0)} power için required n`, `Required n for ${pct(tgt, 0)} power`);
      let t = L(`Critical value <b>${fmt(hi, 1)}</b> saat. H₀ doğruyken sample mean'in bunu aşma olasılığı α = ${pct(v.a, 1)}. `,
        `Critical value <b>${fmt(hi, 1)}</b> hours. If H₀ is true, the sample mean exceeds it with probability α = ${pct(v.a, 1)}. `);
      if (!two && d <= 0) t += L(`Gerçek mean 1200'ün altında ya da eşit; one-tailed test bu yöndeki farkı göremez, power α'dan küçük kalır.`,
        `The true mean is at or below 1200; a one-tailed test cannot see a difference in this direction, so power stays below α.`);
      else t += L(`Gerçek mean ${fmt(v.m, 0)} iken testin bu farkı yakalama olasılığı (power) ${pct(pw, 1)}, kaçırma olasılığı β = ${pct(beta, 1)}. `,
        `With a true mean of ${fmt(v.m, 0)}, the test detects the difference with probability (power) ${pct(pw, 1)} and misses it with β = ${pct(beta, 1)}. `) +
        (pw < tgt && Number.isFinite(nr) ? L(`Target power'a ulaşmak için n'i ${fmt(nr, 0)}'e çıkarmak gerekir.`, `To reach the target power, n must rise to ${fmt(nr, 0)}.`) : L(`Target power sağlanıyor.`, `Target power is met.`));
      q('[data-k=txt]').innerHTML = t;

      // güç eğrisi
      const pc = q('[data-c=pc]');
      const G = frame(pc, { x0: 0, x1: 400, y0: 0, y1: 1, h: 200, l: 40, yf: v => pct(v, 0), xl: 'n' });
      const pts = []; for (let n = 2; n <= 400; n += 2) pts.push([n, powerAt(v, n)]);
      let ps = G.ax + `<line x1="${G.X(0)}" x2="${G.X(400)}" y1="${G.Y(tgt)}" y2="${G.Y(tgt)}" stroke="var(--mute)" stroke-dasharray="4 4"/>`;
      ps += `<line x1="${G.X(0)}" x2="${G.X(400)}" y1="${G.Y(v.a)}" y2="${G.Y(v.a)}" stroke="var(--h0)" stroke-dasharray="2 4"/>`;
      ps += `<path d="${path(pts, G.X, G.Y)}" fill="none" stroke="var(--ha)" stroke-width="2.5"/>`;
      ps += `<circle cx="${G.X(v.n)}" cy="${G.Y(pw)}" r="6" fill="var(--ha)" stroke="var(--panel)" stroke-width="2"/>`;
      ps += `<text x="${G.X(400) - 4}" y="${G.Y(tgt) - 6}" text-anchor="end">target</text>`;
      pc.innerHTML = ps;
      if (simres && (simres.key !== JSON.stringify(v))) { simres = null; renderSim(v); }
    };
    const renderSim = (v) => {
      const box = q('[data-k=simout]');
      if (!simres) { box.innerHTML = `<p class="note" style="color:var(--mute)">${L('Ayarlar değişti. Yeni ayarlarla tekrar çalıştır.', 'Settings changed. Run again with the new settings.')}</p>`; return; }
      const { pw } = calc(v);
      const row = (l, obs, th, col) => `<div class="row"><span>${l}</span><div class="t"><i style="width:${obs * 100}%;background:${col}"></i></div><b>${pct(obs, 1)}</b></div><div class="row" style="margin-top:-2px"><span style="color:var(--mute)">${L('teorik', 'theoretical')}</span><div class="t"><i style="width:${th * 100}%;background:${col};opacity:.4"></i></div><span style="color:var(--mute)">${pct(th, 1)}</span></div>`;
      box.innerHTML = row(L('H₀ doğruyken reject', 'Reject when H₀ true'), simres.r0 / 1000, v.a, 'var(--h0)') + row(L('H_A doğruyken reject', 'Reject when H_A true'), simres.ra / 1000, pw, 'var(--ha)') +
        L(`<p class="note">H₀ doğruyken 1000 deneyin ${simres.r0}'inde false positive verdik (Type I error). H_A doğruyken ${1000 - simres.ra} deneyde farkı kaçırdık (Type II error).</p>`,
          `<p class="note">With H₀ true, ${simres.r0} of 1000 experiments gave a false positive (Type I error). With H_A true, ${1000 - simres.ra} experiments missed the difference (Type II error).</p>`);
    };
    const W = wire(el, C, p, draw);
    el.addEventListener('click', e => {
      const x = e.target.closest('button')?.dataset.x; if (!x) return;
      const v = W.read();
      if (x === 'reset') { C.forEach(c => { el.querySelector('#' + p + c.id).value = c.val; }); simres = null; draw(W.read()); renderSim(W.read()); q('[data-k=simout]').innerHTML = `<p class="note" style="color:var(--mute)">${L('Henüz çalıştırılmadı.', 'Not run yet.')}</p>`; return; }
      // Her deney: n gözlem çek, ortalamayı hesapla, testi uygula
      const { hi, lo, two } = calc(v); let r0 = 0, ra = 0;
      for (let i = 0; i < 1000; i++) {
        let s0 = 0, sa = 0;
        for (let j = 0; j < v.n; j++) { s0 += mu0 + v.s * randn(); sa += v.m + v.s * randn(); }
        const m0 = s0 / v.n, ma = sa / v.n;
        if (m0 > hi || (two && m0 < lo)) r0++;
        if (ma > hi || (two && ma < lo)) ra++;
      }
      simres = { r0, ra, key: JSON.stringify(v) }; renderSim(v);
    });
  }
};


// ================= Statik / yarı-interaktif figürler =================
// Markdown içinde <!-- fig:anahtar --> yazılan yere çizilir.
const FIGS = {};
const flame = (x, y, k = 1) => `<path transform="translate(${x},${y}) scale(${k})" d="M0,-22 C8,-12 14,-6 14,4 C14,13 7,19 0,19 C-7,19 -14,13 -14,4 C-14,-4 -8,-8 -6,-16 C-3,-10 -1,-8 0,-22Z" fill="#ff7a2f"/><path transform="translate(${x},${y + 6}) scale(${k * .55})" d="M0,-22 C8,-12 14,-6 14,4 C14,13 7,19 0,19 C-7,19 -14,13 -14,4 C-14,-4 -8,-8 -6,-16 C-3,-10 -1,-8 0,-22Z" fill="#ffd166"/>`;
const bell = (x, y, ring) => `<g transform="translate(${x},${y})"><path d="M-12,8 C-12,-4 -9,-13 0,-13 C9,-13 12,-4 12,8 L15,12 L-15,12Z" fill="${ring ? 'var(--h0)' : '#b9c1d3'}"/><circle cx="0" cy="15" r="3.5" fill="${ring ? 'var(--h0)' : '#b9c1d3'}"/>${ring ? '<path d="M-19,-8 C-23,-2 -23,4 -19,10 M19,-8 C23,-2 23,4 19,10 M-25,-12 C-31,-3 -31,7 -25,14 M25,-12 C31,-3 31,7 25,14" stroke="var(--h0)" stroke-width="2.5" fill="none" stroke-linecap="round"/>' : ''}</g>`;
const house = (x, y) => `<path transform="translate(${x},${y})" d="M-26,-4 L0,-26 L26,-4 L26,24 L-26,24Z" fill="none" stroke="var(--ink)" stroke-width="2.5" stroke-linejoin="round"/>`;

FIGS.smoke = el => {
  const cell = (fire, ring, ok, title, term) => `<div class="sc ${ok ? 'ok' : 'bad'}"><svg viewBox="-60 -40 120 80" width="120" height="80" aria-hidden="true">${house(-18, 2)}${fire ? flame(-18, 8, .8) : ''}${bell(30, -6, ring)}</svg><b>${title}</b><span>${term}</span></div>`;
  el.innerHTML = `<div class="smoke">
   <div></div><div class="hd">${L('Gerçekte yangın <b>yok</b>', 'In reality: <b>no</b> fire')}<small>H₀ ${L('doğru', 'true')}</small></div><div class="hd">${L('Gerçekte yangın <b>var</b>', 'In reality: there <b>is</b> a fire')}<small>H₀ ${L('yanlış', 'false')}</small></div>
   <div class="hd r">${L('Alarm <b>sessiz</b>', 'Alarm <b>silent</b>')}<small>fail to reject H₀</small></div>
   ${cell(0, 0, 1, L('Her şey yolunda', 'All good'), L('Doğru karar', 'Correct decision'))}
   ${cell(1, 0, 0, L('Yangın kaçtı', 'Fire missed'), 'Type II error · β · false negative')}
   <div class="hd r">${L('Alarm <b>çalıyor</b>', 'Alarm <b>ringing</b>')}<small>reject H₀</small></div>
   ${cell(0, 1, 0, L('Boşuna alarm', 'False alarm'), 'Type I error · α · false positive')}
   ${cell(1, 1, 1, L('Yangın yakalandı', 'Fire caught'), L('Doğru karar · power = 1 − β', 'Correct decision · power = 1 − β'))}
  </div>`;
};

// Aynı H0/H_A çiftinde tek bir parametreyi değiştiren küçük grafikler (small multiples)
function multiples(el, items, cap) {
  el.innerHTML = `<div class="multgrid">${items.map((_, i) => `<div><svg class="ch" data-i="${i}" role="img"></svg><p class="cap" data-c="${i}"></p></div>`).join('')}</div>${cap ? `<p class="cap">${cap}</p>` : ''}`;
  const draw = () => items.forEach((it, i) => {
    const se = it.s / Math.sqrt(it.n), c = it.m0 + invPhi(1 - it.a) * se, pw = 1 - Phi((c - it.ma) / se);
    const x0 = 1080, x1 = 1390, svg = el.querySelector(`[data-i="${i}"]`);
    const F = frame(svg, { x0, x1, y0: 0, y1: pdf(0, 0, 15) * 1.15, h: 170, l: 8, r: 8, yt: false, tf: v => fmt(v, 0) });
    const f0 = x => pdf(x, it.m0, se), fa = x => pdf(x, it.ma, se);
    let s = F.ax;
    s += `<path d="${area(curve(fa, x0, Math.min(c, x1), 80), F.X, F.Y)}" fill="var(--ha)" opacity=".22"/>`;
    s += `<path d="${area(curve(f0, Math.max(c, x0), x1, 80), F.X, F.Y)}" fill="var(--h0)" opacity=".6"/>`;
    s += `<path d="${path(curve(f0, x0, x1), F.X, F.Y)}" fill="none" stroke="var(--h0)" stroke-width="2"/><path d="${path(curve(fa, x0, x1), F.X, F.Y)}" fill="none" stroke="var(--ha)" stroke-width="2"/>`;
    s += `<line x1="${F.X(c)}" x2="${F.X(c)}" y1="${F.Y(0)}" y2="${F.T}" stroke="var(--ink)" stroke-dasharray="4 3"/>`;
    svg.innerHTML = s;
    el.querySelector(`[data-c="${i}"]`).innerHTML = `<b style="color:var(--ink)">${it.label}</b> → α ${pct(it.a, 0)} · <span style="color:var(--ha)">β ${pct(1 - pw, 0)}</span> · power ${pct(pw, 0)}`;
  });
  const ro = new ResizeObserver(draw); ro.observe(el);
}
FIGS['mult-alpha'] = el => multiples(el, [0.10, 0.05, 0.01].map(a => ({ a, n: 100, s: 300, m0: 1200, ma: 1265, label: `α = ${fmt(a, 2)}` })),
  L('Aynı data, üç farklı α. α küçüldükçe critical value (kesikli çizgi) sağa kayıyor; mavi alan (α) küçülürken pembe alan (β) büyüyor.', 'Same data, three different α values. As α shrinks the critical value (dashed line) moves right; the blue area (α) shrinks while the pink area (β) grows.'));
FIGS['mult-n'] = el => multiples(el, [25, 100, 400].map(n => ({ a: 0.05, n, s: 300, m0: 1200, ma: 1265, label: `n = ${n}` })),
  L('α sabit (%5), sadece sample size değişiyor. n büyüdükçe iki eğri daralıp birbirinden ayrılıyor; β küçülüyor, power artıyor.', 'α fixed at 5%, only the sample size changes. As n grows both curves narrow and pull apart; β shrinks and power rises.'));

// ================= 1. Başlarken =================
FIGS.venn = el => {
  const c = (x, y, col) => `<circle cx="${x}" cy="${y}" r="92" fill="${col}" fill-opacity=".16" stroke="${col}" stroke-width="2"/>`;
  const t = (x, y, txt, w = 700, sz = 14) => `<text x="${x}" y="${y}" text-anchor="middle" style="font:${w} ${sz}px 'Red Hat Text',sans-serif;fill:var(--ink)">${txt}</text>`;
  el.innerHTML = `<svg viewBox="0 0 420 380" style="width:100%;max-width:460px;display:block;margin:auto" role="img" aria-label="Data science Venn">
   ${c(150, 140, '#2457c5')}${c(270, 140, '#e0115f')}${c(210, 245, '#f2a900')}
   ${t(118, 112, 'Math &amp;')}${t(118, 129, 'statistics')}${t(300, 108, 'Programming')}
   ${t(210, 296, L('Alan bilgisi', 'Domain'))}${t(210, 312, L('(domain knowledge)', 'knowledge'), 400, 12.5)}
   ${t(210, 118, 'Machine', 400, 12.5)}${t(210, 133, 'learning', 400, 12.5)}
   ${t(146, 232, L('Klasik', 'Traditional'), 400, 12.5)}${t(146, 247, L('araştırma', 'research'), 400, 12.5)}
   ${t(274, 232, L('Tehlikeli', 'Danger'), 400, 12.5)}${t(274, 247, L('bölge', 'zone'), 400, 12.5)}
   <rect x="160" y="164" width="100" height="34" rx="8" fill="var(--band)"/>${`<text x="210" y="186" text-anchor="middle" style="font:800 14px 'Red Hat Display',sans-serif;fill:#fff">Data science</text>`}
  </svg>`;
};
FIGS.infer = el => {
  let pop = '', smp = '';
  const r = (i => () => (i = (i * 9301 + 49297) % 233280) / 233280)(7);
  for (let i = 0; i < 140; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 78; pop += `<circle cx="${100 + d * Math.cos(a)}" cy="${120 + d * Math.sin(a)}" r="3.4" fill="${r() < .3 ? 'var(--ha)' : 'var(--h0)'}"/>`; }
  for (let i = 0; i < 14; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 26; smp += `<circle cx="${430 + d * Math.cos(a)}" cy="${120 + d * Math.sin(a)}" r="3.4" fill="${i % 3 === 0 ? 'var(--ha)' : 'var(--h0)'}"/>`; }
  const t = (x, y, s, w = 700) => `<text x="${x}" y="${y}" text-anchor="middle" style="font:${w} 13.5px 'Red Hat Text',sans-serif;fill:var(--ink)">${s}</text>`;
  el.innerHTML = `<svg viewBox="0 0 530 250" style="width:100%;max-width:600px;display:block;margin:auto" role="img" aria-label="Population and sample">
   <defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10Z" fill="var(--ink)"/></marker></defs>
   <circle cx="100" cy="120" r="88" fill="var(--soft)" stroke="var(--line)"/>${pop}<circle cx="430" cy="120" r="36" fill="var(--soft)" stroke="var(--line)"/>${smp}
   ${t(100, 228, 'Population')}${t(100, 244, L('(herkes)', '(everyone)'), 400)}${t(430, 180, 'Sample')}${t(430, 196, L('(gözlediğimiz kısım)', '(what we observe)'), 400)}
   <path d="M200,80 C260,46 330,46 386,86" fill="none" stroke="var(--ink)" stroke-width="2" marker-end="url(#ah)"/>${t(293, 40, 'Probability')}
   <path d="M386,154 C330,196 260,196 200,160" fill="none" stroke="var(--acc)" stroke-width="2.5" marker-end="url(#ah)"/><text x="290" y="216" text-anchor="middle" style="font:700 13.5px 'Red Hat Text',sans-serif;fill:var(--acc)">Statistics (inference)</text>
  </svg>`;
};
SIMS.lifecycle = {
  get title() { return L('Bir projenin yaşam döngüsü: adımlara tıkla', 'The life of a project: click the steps'); },
  mount(el) {
    const S = [
      { s: 'Business', n: 'Business understanding', q: L('Hangi problemi çözüyoruz? Başarıyı nasıl ölçeceğiz?', 'What problem are we solving? How will we measure success?'),
        ex: L('Kahve zinciri: "Gelecek ay hangi müşteriler gelmeyi bırakacak (churn)?" Başarı metriği: churn edecek müşterilerin en az %60\'ını yakalamak, kampanya maliyeti bütçeyi aşmadan.', 'Coffee chain: "Which customers will stop coming next month (churn)?" Success metric: catch at least 60% of churners without the campaign going over budget.'), p: 10 },
      { s: 'Data', n: 'Data understanding', q: L('Elimizde hangi data var, nereden geliyor, güvenilir mi?', 'What data do we have, where does it come from, can we trust it?'),
        ex: L('Sadakat kartı işlemleri, uygulama girişleri, şikâyet kayıtları. İlk EDA: müşterilerin %30\'unun doğum tarihi boş, bazı şubelerin verisi iki ay eksik.', 'Loyalty card transactions, app logins, complaint records. First EDA: 30% of customers have no birth date, some branches are missing two months.'), p: 15 },
      { s: 'Preparation', n: 'Data preparation', q: L('Data\'yı modelin anlayacağı tabloya nasıl çevireceğiz?', 'How do we turn the data into a table a model can use?'),
        ex: L('Her müşteri için bir satır: son ziyaretten beri geçen gün, aylık harcama, favori şube... Missing value\'lar doldurulur, outlier\'lar incelenir. Projenin en uzun adımı.', 'One row per customer: days since last visit, monthly spend, favourite branch... Missing values are filled, outliers checked. The longest step of the project.'), p: 45 },
      { s: 'Model', n: 'Modeling', q: L('Hangi model? Önce basit bir baseline.', 'Which model? Start with a simple baseline.'),
        ex: L('Baseline: "30 gündür gelmeyen churn eder" kuralı. Sonra logistic regression, sonra gradient boosting. Her biri baseline\'ı geçmek zorunda.', 'Baseline: the rule "no visit in 30 days means churn". Then logistic regression, then gradient boosting. Each must beat the baseline.'), p: 10 },
      { s: 'Eval', n: 'Evaluation', q: L('Model gerçekten iş hedefini karşılıyor mu?', 'Does the model really meet the business goal?'),
        ex: L('Görmediği bir ayın data\'sında test edilir. Recall %64, kampanya maliyeti bütçe içinde: hedef tuttu. Tutmasaydı başa, data\'ya dönülürdü.', 'Tested on a month it never saw. Recall 64%, campaign cost within budget: goal met. If not, back to the data.'), p: 10 },
      { s: 'Deploy', n: 'Deployment & monitoring', q: L('Model nasıl kullanılacak ve bozulduğunu nasıl anlayacağız?', 'How will the model be used, and how will we know when it breaks?'),
        ex: L('Her pazartesi riskli müşteri listesi pazarlama ekibine gider. Müşteri davranışı değiştikçe (yeni rakip, zam) performans düşer; izlenir ve model yeniden eğitilir.', 'Every Monday a list of at-risk customers goes to marketing. As behaviour changes (a new competitor, a price rise) performance drops; it is monitored and the model is retrained.'), p: 10 },
    ];
    let cur = 0;
    el.innerHTML = `<span class="tag">${L('İnteraktif', 'Interactive')}</span><h3>${this.title}</h3>
<p class="lead">${L('Örnek proje: bir kahve zinciri, kaybetmek üzere olduğu müşterileri önceden bulmak istiyor. Halkadaki her adıma tıkla.', 'Example project: a coffee chain wants to find customers it is about to lose. Click each step on the ring.')}</p>
<div class="sg lc"><svg viewBox="0 0 340 340" style="width:100%;max-width:340px" data-c="ring" role="group" aria-label="CRISP-DM"></svg><div data-k="info"></div></div>
<p class="cap" style="margin-top:14px">${L('Gerçek projelerde zamanın kabaca nereye gittiği', 'Roughly where the time goes in real projects')}</p><div class="bar" data-k="time"></div>`;
    const ring = el.querySelector('[data-c=ring]'), info = el.querySelector('[data-k=info]');
    const pos = i => { const a = -Math.PI / 2 + i * 2 * Math.PI / S.length; return [170 + 122 * Math.cos(a), 170 + 122 * Math.sin(a)]; };
    const draw = () => {
      let g = `<defs><marker id="lc" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0L10,5L0,10Z" fill="var(--mute)"/></marker></defs><circle cx="170" cy="170" r="122" fill="none" stroke="var(--line)" stroke-width="10"/>`;
      g += `<text x="170" y="164" text-anchor="middle" style="font:800 17px 'Red Hat Display',sans-serif;fill:var(--ink)">CRISP-DM</text><text x="170" y="184" text-anchor="middle" style="font:13px 'Red Hat Text',sans-serif;fill:var(--mute)">${L('döngü, düz çizgi değil', 'a loop, not a line')}</text>`;
      S.forEach((s, i) => {
        const [x, y] = pos(i), on = i === cur;
        g += `<g data-i="${i}" tabindex="0" role="button" aria-label="${s.n}" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="34" fill="${on ? 'var(--acc)' : 'var(--panel)'}" stroke="${on ? 'var(--acc)' : 'var(--band)'}" stroke-width="2.5"/><text x="${x}" y="${y + 6}" text-anchor="middle" style="font:800 18px 'Red Hat Display',sans-serif;fill:${on ? '#fff' : 'var(--band)'}">${i + 1}</text></g>`;
      });
      ring.innerHTML = g;
      const s = S[cur];
      info.innerHTML = `<p class="cap" style="margin:0">${L('Adım', 'Step')} ${cur + 1} / ${S.length}</p><h3 style="font-size:20px;margin:2px 0 6px">${s.n}</h3><p style="margin:0 0 8px"><b>${s.q}</b></p><p class="note" style="margin:0">${s.ex}</p>
       <div class="btns"><button data-x="-1">${L('← Önceki adım', '← Previous step')}</button><button class="p" data-x="1">${L('Sonraki adım →', 'Next step →')}</button></div>`;
    };
    const cols = ['#2457c5', '#5b7fd6', '#e0115f', '#0b1f4b', '#8ea2d6', '#b9c1d3'];
    el.querySelector('[data-k=time]').innerHTML = S.map((s, i) => `<i style="width:${s.p}%;background:${cols[i]}" title="${s.n}">${s.s} ${s.p}%</i>`).join('');
    el.addEventListener('click', e => {
      const g = e.target.closest('[data-i]'); if (g) { cur = +g.dataset.i; draw(); return; }
      const b = e.target.closest('[data-x]'); if (b) { cur = (cur + +b.dataset.x + S.length) % S.length; draw(); }
    });
    el.addEventListener('keydown', e => { const g = e.target.closest('[data-i]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); cur = +g.dataset.i; draw(); } });
    draw();
  }
};

FIGS.ladder = el => {
  const R = [
    ['Nominal', '= ≠', L('Sadece isim/etiket', 'Just names or labels'), L('şehir, kan grubu', 'city, blood type')],
    ['Ordinal', '+ < >', L('Sıralanabilir, aralıklar belirsiz', 'Can be ordered, gaps unknown'), L('S/M/L, 1-5 yıldız', 'S/M/L, 1-5 stars')],
    ['Interval', '+ + −', L('Aralıklar eşit, sıfır keyfi', 'Equal gaps, arbitrary zero'), L('°C, takvim yılı', '°C, calendar year')],
    ['Ratio', '+ × ÷', L('Gerçek sıfır var, "iki katı" anlamlı', 'True zero, "twice as much" makes sense'), L('maaş, boy, yaş', 'salary, height, age')],
  ];
  el.innerHTML = `<div class="ladder">${R.map((r, i) => `<div style="--h:${40 + i * 30}%"><div class="st"><b>${r[0]}</b><code>${r[1]}</code></div><p>${r[2]}</p><small>${r[3]}</small></div>`).join('')}</div>
  <p class="cap">${L('Her basamak bir öncekinin yapabildiği her şeyi yapar, üstüne bir işlem ekler.', 'Each step can do everything the one before it can, plus one more operation.')}</p>`;
};
SIMS.scales = {
  get title() { return L('Mini quiz: bu değişken hangi scale?', 'Mini quiz: which scale is this variable?'); },
  mount(el) {
    const K = ['Nominal', 'Ordinal', 'Interval', 'Ratio'];
    const Q = [
      [L('Müşterinin yaşadığı şehir', 'The city a customer lives in'), 0, L('Şehirleri sıralayamazsın; sadece aynı mı farklı mı diye bakılır.', 'Cities cannot be ordered; you can only check same or different.')],
      [L('T-shirt bedeni: S, M, L, XL', 'T-shirt size: S, M, L, XL'), 1, L('Sıra var (S < M < L) ama S ile M arasındaki fark M ile L arasındakiyle aynı değil.', 'There is an order (S < M < L) but the gap from S to M is not the same as from M to L.')],
      [L('Hava sıcaklığı (°C)', 'Air temperature (°C)'), 2, L('20°C ile 30°C arası fark, 10°C ile 20°C arasıyla aynı. Ama 0°C "sıcaklık yok" demek değil, o yüzden 20°C, 10°C\'nin iki katı sıcak değildir.', 'The gap from 20°C to 30°C equals that from 10°C to 20°C. But 0°C does not mean "no temperature", so 20°C is not twice as hot as 10°C.')],
      [L('Aylık maaş', 'Monthly salary'), 3, L('0 TL gerçekten "hiç maaş yok" demek; 20.000 TL, 10.000 TL\'nin iki katı.', 'Zero really means "no salary"; 20,000 is twice 10,000.')],
      [L('Uygulama puanı: 1-5 yıldız', 'App rating: 1-5 stars'), 1, L('Sıralı ama 4 yıldızın 2 yıldızdan "iki kat iyi" olduğu söylenemez. Pratikte ortalaması alınsa da teknik olarak ordinal.', 'Ordered, but 4 stars is not "twice as good" as 2. People often average it, but technically it is ordinal.')],
      [L('Kan grubu (A, B, AB, 0)', 'Blood type (A, B, AB, O)'), 0, L('Kategoriler arasında sıra yok.', 'No order between the categories.')],
      [L('Doğum yılı', 'Year of birth'), 2, L('Yıllar arası farklar anlamlı ama "0 yılı" zamanın başlangıcı değil, keyfi bir başlangıç.', 'Differences between years are meaningful, but year 0 is not the start of time, just a chosen origin.')],
      [L('Bir sitede geçirilen süre (saniye)', 'Time spent on a website (seconds)'), 3, L('0 saniye gerçekten hiç süre yok; 60 sn, 30 sn\'nin iki katı.', 'Zero seconds really means none; 60 s is twice 30 s.')],
      [L('Eğitim düzeyi: ilkokul, lise, lisans, yüksek lisans', 'Education level: primary, high school, bachelor, master'), 1, L('Sıralı kategoriler; basamaklar arası "mesafe" tanımlı değil.', 'Ordered categories; the "distance" between levels is not defined.')],
      [L('Posta kodu', 'Postal code'), 0, L('Sayı gibi görünür ama sadece bir etikettir. Toplayıp ortalamasını almak anlamsız.', 'It looks like a number but is only a label. Adding or averaging them is meaningless.')],
    ];
    let i = 0, score = 0, answered = false;
    el.innerHTML = `<span class="tag">Quiz</span><h3>${this.title}</h3><p class="lead">${L('Her değişken için doğru measurement scale\'ı seç. Açıklamayı okuyup sonrakine geç.', 'Pick the right measurement scale for each variable. Read the explanation, then move on.')}</p><div data-k="q"></div>`;
    const box = el.querySelector('[data-k=q]');
    const draw = () => {
      if (i >= Q.length) { box.innerHTML = `<div class="kp"><div><b>${score} / ${Q.length}</b><span>${L('doğru', 'correct')}</span></div></div><div class="btns"><button class="p" data-r="1">${L('Tekrar başla', 'Start again')}</button></div>`; return; }
      const [txt] = Q[i];
      box.innerHTML = `<p class="cap">${L('Soru', 'Question')} ${i + 1} / ${Q.length} · ${L('Puan', 'Score')} ${score}</p><p style="font:700 20px/1.3 'Red Hat Display',sans-serif;margin:4px 0 12px">${txt}</p>
       <div class="btns">${K.map((k, j) => `<button data-a="${j}">${k}</button>`).join('')}</div><p class="note" data-k="fb"></p>`;
      answered = false;
    };
    el.addEventListener('click', e => {
      if (e.target.closest('[data-r]')) { i = 0; score = 0; draw(); return; }
      if (e.target.closest('[data-n]')) { i++; draw(); return; }
      const b = e.target.closest('[data-a]'); if (!b || answered) return;
      answered = true; const [, ok, why] = Q[i], a = +b.dataset.a;
      if (a === ok) score++;
      box.querySelectorAll('[data-a]').forEach(x => { const j = +x.dataset.a; if (j === ok) x.style.cssText = 'background:var(--band);color:#fff;border-color:var(--band)'; else if (j === a) x.style.cssText = 'background:#fdebf2;border-color:var(--acc);color:var(--acc)'; });
      box.querySelector('[data-k=fb]').innerHTML = `<b>${a === ok ? L('Doğru.', 'Correct.') : L('Doğrusu: ', 'Answer: ') + K[ok] + '.'}</b> ${why}`;
      box.insertAdjacentHTML('beforeend', `<div class="btns"><button class="p" data-n="1">${i + 1 < Q.length ? L('Sonraki soru →', 'Next question →') : L('Sonucu gör', 'See result')}</button></div>`);
    });
    draw();
  }
};

// ================= 2. Math foundations: linear algebra =================
// Kare bir koordinat düzlemi: world [-R, R]. Pointer'ı world koordinatına çevirir.
function plane(svg, R = 5, size = 400) {
  svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
  const k = size / (2 * R), X = x => size / 2 + x * k, Y = y => size / 2 - y * k;
  const inv = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse()); return [(q.x - size / 2) / k, (size / 2 - q.y) / k]; };
  let grid = '';
  for (let i = -R; i <= R; i++) grid += `<line x1="${X(i)}" x2="${X(i)}" y1="0" y2="${size}" stroke="var(--line)" stroke-width="${i ? 1 : 2}"/><line y1="${Y(i)}" y2="${Y(i)}" x1="0" x2="${size}" stroke="var(--line)" stroke-width="${i ? 1 : 2}"/>`;
  return { X, Y, inv, grid, k };
}
const arrow = (P, x, y, col, w = 3, x0 = 0, y0 = 0) => {
  const X1 = P.X(x0), Y1 = P.Y(y0), X2 = P.X(x), Y2 = P.Y(y), a = Math.atan2(Y2 - Y1, X2 - X1), h = 11;
  if (Math.hypot(X2 - X1, Y2 - Y1) < 2) return '';
  return `<line x1="${X1}" y1="${Y1}" x2="${X2 - Math.cos(a) * h * .8}" y2="${Y2 - Math.sin(a) * h * .8}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/><path d="M${X2},${Y2}L${X2 - h * Math.cos(a - .4)},${Y2 - h * Math.sin(a - .4)}L${X2 - h * Math.cos(a + .4)},${Y2 - h * Math.sin(a + .4)}Z" fill="${col}"/>`;
};
const lbl = (x, y, t, col, anc = 'start') => `<text x="${x}" y="${y}" text-anchor="${anc}" style="font:700 15px 'Red Hat Text',sans-serif;fill:${col};paint-order:stroke;stroke:var(--panel);stroke-width:4px">${t}</text>`;

FIGS.rowvec = el => {
  const rows = [['Ayşe', 34, 820, '#2457c5'], ['Mert', 27, 150, '#e0115f'], ['Can', 45, 1240, '#f2a900']];
  el.innerHTML = `<div class="two" style="align-items:center"><div class="tbl"><table><thead><tr><th>${L('müşteri', 'customer')}</th><th>${L('yaş', 'age')}</th><th>${L('aylık harcama', 'monthly spend')}</th><th>vector</th></tr></thead><tbody>${rows.map(r => `<tr><td style="color:${r[3]};font-weight:700">${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td><code>[${r[1]}, ${r[2]}]</code></td></tr>`).join('')}</tbody></table></div>
  <svg class="ch" role="img" aria-label="customers as vectors"></svg></div><p class="cap">${L('Tablodaki her satır bir vector, yani feature space\'te bir nokta (ya da orijinden o noktaya bir ok).', 'Every row of the table is a vector: a point in feature space, or an arrow from the origin to that point.')}</p>`;
  const svg = el.querySelector('svg');
  const draw = () => {
    const F = frame(svg, { x0: 0, x1: 50, y0: 0, y1: 1400, h: 230, l: 46, xl: L('yaş', 'age'), yl: L('harcama', 'spend') });
    let g = F.ax;
    for (const r of rows) g += `<line x1="${F.X(0)}" y1="${F.Y(0)}" x2="${F.X(r[1])}" y2="${F.Y(r[2])}" stroke="${r[3]}" stroke-width="2" opacity=".5"/><circle cx="${F.X(r[1])}" cy="${F.Y(r[2])}" r="6" fill="${r[3]}"/><text class="lb" x="${F.X(r[1]) + 9}" y="${F.Y(r[2]) + 4}">${r[0]}</text>`;
    svg.innerHTML = g;
  };
  const ro = new ResizeObserver(draw); ro.observe(el);
};

SIMS.vectors = {
  get title() { return L('İki vector: sürükle, topla, benzerliğini ölç', 'Two vectors: drag them, add them, measure similarity'); },
  mount(el) {
    let a = [3, 1], b = [1, 2.5], drag = null, show = 'sum';
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Mavi (a) ve pembe (b) okların uçlarını sürükle. Sağdaki sayılar anında güncellenir.', 'Drag the tips of the blue (a) and pink (b) arrows. The numbers update instantly.')}</p>
<div class="sg" style="align-items:start"><div class="ctl">
 <label for="vshow"><span>${L('Göster', 'Show')}</span><select id="vshow"><option value="sum">a + b ${L('(toplama)', '(addition)')}</option><option value="diff">a − b ${L('(fark = uzaklık)', '(difference = distance)')}</option><option value="proj">${L('b\'nin a üzerine projection\'ı', 'projection of b onto a')}</option></select></label>
 <div class="kp" style="grid-template-columns:1fr 1fr"><div><b data-k="dot"></b><span>a · b (dot product)</span></div><div><b data-k="ang"></b><span>${L('aradaki açı', 'angle between')}</span></div><div><b data-k="cos"></b><span>cosine similarity</span></div><div><b data-k="dist"></b><span>‖a − b‖ ${L('(uzaklık)', '(distance)')}</span></div></div>
 <p class="note" data-k="txt"></p>
 <div class="btns"><button data-p="same">${L('Aynı yön', 'Same direction')}</button><button data-p="perp">${L('Dik', 'Perpendicular')}</button><button data-p="opp">${L('Zıt yön', 'Opposite')}</button></div>
</div><svg data-c="pl" style="width:100%;max-width:440px;touch-action:none;display:block;margin:auto" role="img" aria-label="vector plane"></svg></div>`;
    const svg = el.querySelector('[data-c=pl]'), P = plane(svg, 5, 400), q = k => el.querySelector(`[data-k=${k}]`);
    const dot = (u, v) => u[0] * v[0] + u[1] * v[1], nrm = u => Math.hypot(u[0], u[1]);
    const draw = () => {
      let g = P.grid;
      const d = dot(a, b), na = nrm(a), nb = nrm(b), cs = na && nb ? d / (na * nb) : 0, ang = Math.acos(Math.max(-1, Math.min(1, cs))) * 180 / Math.PI;
      if (show === 'sum') {
        const s2 = [a[0] + b[0], a[1] + b[1]];
        g += `<path d="M${P.X(0)},${P.Y(0)}L${P.X(a[0])},${P.Y(a[1])}L${P.X(s2[0])},${P.Y(s2[1])}L${P.X(b[0])},${P.Y(b[1])}Z" fill="var(--soft)" stroke="var(--mute)" stroke-dasharray="4 4"/>`;
        g += arrow(P, s2[0], s2[1], 'var(--ink)', 3) + lbl(P.X(s2[0]) + (s2[0] > 3 ? -10 : 8), P.Y(s2[1]) - 8, 'a + b', 'var(--ink)', s2[0] > 3 ? 'end' : 'start');
      } else if (show === 'diff') {
        g += arrow(P, a[0], a[1], '#f2a900', 3, b[0], b[1]) + lbl((P.X(a[0]) + P.X(b[0])) / 2 + 8, (P.Y(a[1]) + P.Y(b[1])) / 2, 'a − b', '#b37d00');
      } else {
        const t = na ? d / (na * na) : 0, pr = [a[0] * t, a[1] * t];
        g += `<line x1="${P.X(b[0])}" y1="${P.Y(b[1])}" x2="${P.X(pr[0])}" y2="${P.Y(pr[1])}" stroke="var(--mute)" stroke-dasharray="4 4"/>` + arrow(P, pr[0], pr[1], '#f2a900', 5) + lbl(P.X(pr[0]) + 8, P.Y(pr[1]) + 18, 'proj', '#b37d00');
      }
      g += arrow(P, a[0], a[1], 'var(--h0)') + arrow(P, b[0], b[1], 'var(--ha)');
      g += `<circle data-h="a" cx="${P.X(a[0])}" cy="${P.Y(a[1])}" r="16" fill="var(--h0)" fill-opacity=".15" style="cursor:grab"/><circle data-h="b" cx="${P.X(b[0])}" cy="${P.Y(b[1])}" r="16" fill="var(--ha)" fill-opacity=".15" style="cursor:grab"/>`;
      const cf = v => fmt(v, v % 1 ? 1 : 0), sep = L('; ', ', ');
      const tag = (v, n, col) => { const right = v[0] > 1.5; return lbl(P.X(v[0]) + (right ? -14 : 14), P.Y(v[1]) + (v[1] >= 0 ? -14 : 24), `${n} = (${cf(v[0])}${sep}${cf(v[1])})`, col, right ? 'end' : 'start'); };
      g += tag(a, 'a', 'var(--h0)') + tag(b, 'b', 'var(--ha)');
      svg.innerHTML = g;
      q('dot').textContent = fmt(d, 2); q('ang').textContent = fmt(ang, 0) + '°'; q('cos').textContent = fmt(cs, 2); q('dist').textContent = fmt(nrm([a[0] - b[0], a[1] - b[1]]), 2);
      q('txt').innerHTML = Math.abs(cs) < 0.05 ? L('Vector\'ler <b>dik</b>: dot product ≈ 0. Birbirleri hakkında hiçbir şey söylemiyorlar.', 'The vectors are <b>perpendicular</b>: dot product ≈ 0. They say nothing about each other.')
        : cs > 0.95 ? L('Neredeyse <b>aynı yön</b>: cosine similarity ≈ 1. Uzunlukları farklı olsa da "aynı zevke" sahipler.', 'Almost the <b>same direction</b>: cosine similarity ≈ 1. Even with different lengths, they have "the same taste".')
        : cs < -0.95 ? L('Neredeyse <b>zıt yön</b>: cosine similarity ≈ −1.', 'Almost <b>opposite</b>: cosine similarity ≈ −1.')
        : cs > 0 ? L('Dar açı: dot product pozitif, vector\'ler aynı tarafa bakıyor.', 'Acute angle: positive dot product, the vectors point the same way.') : L('Geniş açı: dot product negatif, vector\'ler zıt taraflara bakıyor.', 'Obtuse angle: negative dot product, the vectors point away from each other.');
    };
    const snap = v => Math.max(-4.8, Math.min(4.8, Math.round(v * 2) / 2));
    svg.addEventListener('pointerdown', e => { const h = e.target.closest('[data-h]'); if (!h) return; drag = h.dataset.h; svg.setPointerCapture(e.pointerId); e.preventDefault(); });
    svg.addEventListener('pointermove', e => { if (!drag) return; const [x, y] = P.inv(e); const v = [snap(x), snap(y)]; if (drag === 'a') a = v; else b = v; draw(); });
    svg.addEventListener('pointerup', () => drag = null);
    el.querySelector('#vshow').addEventListener('change', e => { show = e.target.value; draw(); });
    el.addEventListener('click', e => { const p = e.target.closest('[data-p]')?.dataset.p; if (!p) return; a = [3, 1]; b = p === 'same' ? [4.5, 1.5] : p === 'perp' ? [-1, 3] : [-3, -1]; draw(); });
    draw();
  }
};

SIMS.matrix = {
  get title() { return L('Bir matrix uzayı nasıl büker?', 'How a matrix bends space'); },
  mount(el) {
    const pre = { I: [1, 0, 0, 1], S: [2, 0, 0, 0.5], R: [0.71, -0.71, 0.71, 0.71], H: [1, 1, 0, 1], F: [-1, 0, 0, 1], Z: [1, 2, 0.5, 1] };
    const p = 'm' + (uid++) + '_';
    const C = ['a', 'b', 'c', 'd'].map((id, i) => ({ id, label: ['a (i → x)', 'b (j → x)', 'c (i → y)', 'd (j → y)'][i], min: -2, max: 2, step: 0.05, val: pre.H[i], f: x => fmt(x, 2) }));
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('2×2 matrix [[a, b], [c, d]], her noktayı yeni bir yere taşır. Gri ızgara eski uzay, renkli ızgara yeni uzay. Mavi ok i = [1, 0]\'ın, pembe ok j = [0, 1]\'in nereye gittiğini gösteriyor: matrix\'in sütunları tam olarak bunlar.', 'A 2×2 matrix [[a, b], [c, d]] moves every point somewhere new. The grey grid is the old space, the coloured grid the new one. The blue arrow shows where i = [1, 0] lands and the pink one where j = [0, 1] lands: those are exactly the columns of the matrix.')}</p>
<div class="sg"><div class="ctl">
 <div class="btns" style="margin:0 0 6px">${[['I', 'Identity'], ['S', 'Scale'], ['R', 'Rotate 45°'], ['H', 'Shear'], ['F', 'Reflect'], ['Z', L('Tekil (singular)', 'Singular')]].map(([k, n]) => `<button data-m="${k}">${n}</button>`).join('')}</div>
 ${controls(C, p)}
 <div class="kp" style="grid-template-columns:1fr 1fr"><div><b data-k="mat" style="font-size:18px"></b><span>matrix A</span></div><div><b data-k="det"></b><span>determinant</span></div></div>
 <p class="note" data-k="txt"></p>
</div><svg data-c="pl" style="width:100%;max-width:440px;display:block;margin:auto" role="img" aria-label="transformed grid"></svg></div>`;
    const svg = el.querySelector('[data-c=pl]'), P = plane(svg, 4, 400), q = k => el.querySelector(`[data-k=${k}]`);
    const draw = v => {
      const T = (x, y) => [v.a * x + v.b * y, v.c * x + v.d * y], det = v.a * v.d - v.b * v.c;
      let g = P.grid;
      for (let i = -6; i <= 6; i++) {
        const l1 = [T(i, -6), T(i, 6)], l2 = [T(-6, i), T(6, i)];
        g += `<line x1="${P.X(l1[0][0])}" y1="${P.Y(l1[0][1])}" x2="${P.X(l1[1][0])}" y2="${P.Y(l1[1][1])}" stroke="var(--h0)" stroke-opacity="${i ? .28 : .7}" stroke-width="${i ? 1.2 : 2}"/>`;
        g += `<line x1="${P.X(l2[0][0])}" y1="${P.Y(l2[0][1])}" x2="${P.X(l2[1][0])}" y2="${P.Y(l2[1][1])}" stroke="var(--ha)" stroke-opacity="${i ? .28 : .7}" stroke-width="${i ? 1.2 : 2}"/>`;
      }
      const sq = [T(0, 0), T(1, 0), T(1, 1), T(0, 1)];
      g += `<path d="M${sq.map(p => P.X(p[0]) + ',' + P.Y(p[1])).join('L')}Z" fill="#f2a900" fill-opacity=".35" stroke="#b37d00" stroke-width="2"/>`;
      // "F" harfi: yönelimin (reflection) görünmesi için
      const Fp = [[-2.6, 1], [-2.6, 3], [-1.4, 3], [-1.4, 2.6], [-2.2, 2.6], [-2.2, 2.1], [-1.6, 2.1], [-1.6, 1.7], [-2.2, 1.7], [-2.2, 1]].map(([x, y]) => T(x, y));
      g += `<path d="M${Fp.map(p => P.X(p[0]) + ',' + P.Y(p[1])).join('L')}Z" fill="var(--band)" fill-opacity=".8"/>`;
      g += arrow(P, v.a, v.c, 'var(--h0)', 4) + arrow(P, v.b, v.d, 'var(--ha)', 4) + lbl(P.X(v.a) + 8, P.Y(v.c) + 18, 'Ai', 'var(--h0)') + lbl(P.X(v.b) + 8, P.Y(v.d) - 8, 'Aj', 'var(--ha)');
      svg.innerHTML = g;
      const mf = x => fmt(x, Math.abs(x % 1) > 1e-9 ? 2 : 0);
      q('mat').innerHTML = `<span style="display:inline-grid;grid-template-columns:auto auto;gap:0 14px;border-left:2px solid;border-right:2px solid;padding:0 8px;font-size:18px">${[v.a, v.b, v.c, v.d].map(mf).join('</span><span>').replace(/^/, '<span>')}</span></span>`;
      q('det').textContent = fmt(det, 2);
      q('txt').innerHTML = Math.abs(det) < 0.03 ? L('<b>Determinant ≈ 0:</b> bütün düzlem tek bir doğruya ezildi. Bilgi kayboldu; geri dönmenin yolu yok, yani matrix\'in <b>inverse\'ü yok</b>. Sütunlar <b>linearly dependent</b>, rank = 1.', '<b>Determinant ≈ 0:</b> the whole plane is squashed onto a line. Information is lost and there is no way back, so the matrix has <b>no inverse</b>. The columns are <b>linearly dependent</b>, rank = 1.')
        : det < 0 ? L(`Determinant negatif: alanlar ${fmt(Math.abs(det), 2)} katına çıktı ve uzay <b>ters yüz oldu</b> (F harfine bak).`, `Negative determinant: areas scale by ${fmt(Math.abs(det), 2)} and space is <b>flipped</b> (look at the F).`)
        : L(`Determinant = ${fmt(det, 2)}: sarı kare (alanı 1) artık alanı ${fmt(det, 2)} olan bir paralelkenar. Determinant, alanların kaç katına çıktığıdır.`, `Determinant = ${fmt(det, 2)}: the yellow square (area 1) is now a parallelogram of area ${fmt(det, 2)}. The determinant is how much areas get scaled.`);
    };
    const W = wire(el, C, p, draw);
    el.addEventListener('click', e => { const k = e.target.closest('[data-m]')?.dataset.m; if (!k) return; C.forEach((c, i) => el.querySelector('#' + p + c.id).value = pre[k][i]); draw(W.read()); });
  }
};

// Gerçek hayat: dot product = sepet tutarı
FIGS.cart = el => {
  const items = [[L('Latte', 'Latte'), 95, 2], [L('Kruvasan', 'Croissant'), 70, 1], [L('Su', 'Water'), 20, 3]];
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Gerçek hayatta', 'In real life')}</span><h3>${L('Dot product = sepet tutarı', 'Dot product = the bill')}</h3>
  <p class="lead">${L('Adetleri değiştir. Kasadaki toplam, fiyat vector\'ü ile adet vector\'ünün dot product\'ıdır.', 'Change the quantities. The total at the till is the dot product of the price vector and the quantity vector.')}</p>
  <div class="cart" data-k="rows"></div><p class="note" data-k="eq" style="font-size:16px"></p></div>`;
  const draw = () => {
    el.querySelector('[data-k=rows]').innerHTML = items.map((it, i) => `<div class="ci"><b>${it[0]}</b><span>${it[1]} TL</span><div class="step"><button data-i="${i}" data-d="-1" aria-label="-">−</button><output>${it[2]}</output><button data-i="${i}" data-d="1" aria-label="+">+</button></div><span>= ${fmt(it[1] * it[2], 0)} TL</span></div>`).join('');
    const tot = items.reduce((a, it) => a + it[1] * it[2], 0);
    el.querySelector('[data-k=eq]').innerHTML = `<code>price = [${items.map(i => i[1]).join(', ')}]</code> · <code>qty = [${items.map(i => i[2]).join(', ')}]</code> = ${items.map(i => `${i[1]}×${i[2]}`).join(' + ')} = <b style="font-size:20px">${fmt(tot, 0)} TL</b>`;
  };
  el.addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (!b) return; const it = items[+b.dataset.i]; it[2] = Math.max(0, Math.min(9, it[2] + +b.dataset.d)); draw(); });
  draw();
};
// Gerçek hayat: matrix = tarif tablosu, matrix × vector = malzeme listesi
FIGS.recipe = el => {
  const prods = [L('Latte', 'Latte'), 'Cappuccino', L('Sıcak çikolata', 'Hot chocolate')], ingr = [L('Süt (ml)', 'Milk (ml)'), L('Espresso (shot)', 'Espresso (shots)'), L('Kakao (g)', 'Cocoa (g)')];
  const M = [[250, 150, 200], [1, 2, 0], [0, 0, 30]], ord = [40, 25, 15];
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Gerçek hayatta', 'In real life')}</span><h3>${L('Matrix = tarif tablosu', 'Matrix = the recipe table')}</h3>
  <p class="lead">${L('Her sütun bir içeceğin tarifi. Bugünkü sipariş sayılarını (vector) değiştir; matrix × vector sana sabah depodan ne kadar malzeme çıkarman gerektiğini söylüyor.', 'Each column is one drink\'s recipe. Change today\'s order counts (the vector); matrix × vector tells you how much of each ingredient to take from storage.')}</p>
  <div class="tbl"><table class="rec"><thead><tr><th></th>${prods.map(p => `<th>${p}</th>`).join('')}<th style="color:var(--acc)">${L('Toplam ihtiyaç', 'Total needed')}</th></tr></thead><tbody data-k="b"></tbody><tfoot><tr><th>${L('Sipariş adedi', 'Orders')}</th>${ord.map((o, j) => `<td><input type="number" min="0" max="500" value="${o}" data-j="${j}" aria-label="${prods[j]}"></td>`).join('')}<td></td></tr></tfoot></table></div></div>`;
  const draw = () => {
    el.querySelector('[data-k=b]').innerHTML = ingr.map((n, i) => `<tr><th>${n}</th>${M[i].map(v => `<td>${v}</td>`).join('')}<td style="font-weight:800;color:var(--acc)">${fmt(M[i].reduce((a, v, j) => a + v * ord[j], 0), 0)}</td></tr>`).join('');
  };
  el.addEventListener('input', e => { const j = e.target.dataset.j; if (j == null) return; ord[+j] = Math.max(0, +e.target.value || 0); draw(); });
  draw();
};

// ---------- Eigenvalues, eigenvectors, SVD ----------
// 2x2 eigen: [{l, v:[x,y]}] (real) veya null (complex)
const eig2 = (a, b, c, d) => {
  const tr = a + d, det = a * d - b * c, disc = tr * tr / 4 - det;
  if (disc < -1e-9) return null;
  const s = Math.sqrt(Math.max(0, disc)), ls = [tr / 2 + s, tr / 2 - s];
  return ls.map(l => {
    let v = Math.abs(b) > 1e-9 ? [b, l - a] : Math.abs(c) > 1e-9 ? [l - d, c] : (Math.abs(l - a) < 1e-9 ? [1, 0] : [0, 1]);
    if (Math.abs(b) <= 1e-9 && Math.abs(c) <= 1e-9 && ls[0] === ls[1]) v = l === ls[0] ? [1, 0] : [0, 1];
    const n = Math.hypot(v[0], v[1]); return { l, v: [v[0] / n, v[1] / n] };
  });
};

SIMS.eigen = {
  get title() { return L('Hangi yönler dönmeden sadece uzar?', 'Which directions only stretch, without turning?'); },
  mount(el) {
    const pre = { Y: [2, 1, 1, 2], S: [2, 0, 0, 0.5], H: [1, 1, 0, 1], R: [0.71, -0.71, 0.71, 0.71], N: [1, 2, 2, -1] };
    const p = 'e' + (uid++) + '_';
    const C = ['a', 'b', 'c', 'd'].map((id, i) => ({ id, label: ['a', 'b', 'c', 'd'][i], min: -2, max: 2.5, step: 0.05, val: pre.Y[i], f: x => fmt(x, 2) }));
    C.push({ id: 't', label: L('v\'nin açısı', 'angle of v'), min: 0, max: 359, step: 1, val: 20, f: x => x + '°' });
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Mavi ok v, pembe ok Av (matrix uygulandıktan sonraki hâli). Açı slider\'ını çevir ya da <b>Tara</b>\'ya bas: pembe ok bazı anlarda maviyle <b>aynı doğruya</b> oturur. O yönler eigenvector\'lerdir (sarı kesikli çizgiler), uzama oranı da eigenvalue.', 'The blue arrow is v, the pink arrow is Av (v after the matrix acts). Turn the angle slider or press <b>Sweep</b>: at some moments the pink arrow lines up <b>on the same line</b> as the blue one. Those directions are the eigenvectors (dashed yellow lines), and the stretch factor is the eigenvalue.')}</p>
<div class="sg"><div class="ctl">
 <div class="btns" style="margin:0 0 6px">${[['Y', L('Simetrik', 'Symmetric')], ['S', 'Scale'], ['H', 'Shear'], ['R', 'Rotate'], ['N', L('Negatif λ', 'Negative λ')]].map(([k, n]) => `<button data-m="${k}">${n}</button>`).join('')}<button data-sw="1">▶ ${L('Tara', 'Sweep')}</button></div>
 ${controls(C, p)}
 <div class="kp" style="grid-template-columns:1fr 1fr"><div><b data-k="l1"></b><span>λ₁</span></div><div><b data-k="l2"></b><span>λ₂</span></div><div><b data-k="tr"></b><span>trace = λ₁ + λ₂</span></div><div><b data-k="det"></b><span>det = λ₁ · λ₂</span></div></div>
 <p class="note" data-k="txt"></p>
</div><svg data-c="pl" style="width:100%;max-width:440px;display:block;margin:auto" role="img" aria-label="eigenvectors"></svg></div>`;
    const svg = el.querySelector('[data-c=pl]'), P = plane(svg, 5, 400), q = k => el.querySelector(`[data-k=${k}]`);
    const draw = m => {
      const T = (x, y) => [m.a * x + m.b * y, m.c * x + m.d * y], th = m.t * Math.PI / 180, v = [1.5 * Math.cos(th), 1.5 * Math.sin(th)], Av = T(v[0], v[1]);
      const E = eig2(m.a, m.b, m.c, m.d);
      let g = P.grid;
      // radius-2 circle and its image (ellipse)
      const circ = [], ell = [];
      for (let i = 0; i <= 120; i++) { const t = i / 120 * 2 * Math.PI, x = 1.5 * Math.cos(t), y = 1.5 * Math.sin(t); circ.push([x, y]); ell.push(T(x, y)); }
      g += `<path d="${path(circ, P.X, P.Y)}" fill="none" stroke="var(--h0)" stroke-opacity=".35" stroke-dasharray="3 4"/><path d="${path(ell, P.X, P.Y)}" fill="var(--ha)" fill-opacity=".06" stroke="var(--ha)" stroke-opacity=".45"/>`;
      if (E) for (const e of E) { const [x, y] = e.v; g += `<line x1="${P.X(-8 * x)}" y1="${P.Y(-8 * y)}" x2="${P.X(8 * x)}" y2="${P.Y(8 * y)}" stroke="#f2a900" stroke-width="2.5" stroke-dasharray="7 5"/>`; }
      g += arrow(P, Av[0], Av[1], 'var(--ha)', 4) + arrow(P, v[0], v[1], 'var(--h0)', 4);
      g += lbl(P.X(v[0]) + 8, P.Y(v[1]) - 8, 'v', 'var(--h0)') + lbl(P.X(Av[0]) + 8, P.Y(Av[1]) + 18, 'Av', 'var(--ha)');
      svg.innerHTML = g;
      const cr = v[0] * Av[1] - v[1] * Av[0], nA = Math.hypot(...Av), along = nA < 1e-6 || Math.abs(cr) / (1.5 * nA) < Math.sin(2.5 * Math.PI / 180);
      q('l1').textContent = E ? fmt(E[0].l, 2) : L('complex', 'complex'); q('l2').textContent = E ? fmt(E[1].l, 2) : L('complex', 'complex');
      q('tr').textContent = fmt(m.a + m.d, 2); q('det').textContent = fmt(m.a * m.d - m.b * m.c, 2);
      const lam = (v[0] * Av[0] + v[1] * Av[1]) / 2.25;
      q('txt').innerHTML = !E ? L('Bu matrix her oku <b>döndürüyor</b>: hiçbir yön kendi doğrusunda kalmıyor, bu yüzden <b>real eigenvector yok</b> (eigenvalue\'lar complex sayı).', 'This matrix <b>turns</b> every arrow: no direction stays on its own line, so there is <b>no real eigenvector</b> (the eigenvalues are complex numbers).')
        : along ? L(`<b>Yakaladın!</b> Av, v ile aynı doğruda: Av = ${fmt(lam, 2)} · v. Bu v bir <b>eigenvector</b>, ${fmt(lam, 2)} de eigenvalue${lam < 0 ? ' (negatif: ok ters yöne döndü)' : ''}.`, `<b>Got it!</b> Av lies on the same line as v: Av = ${fmt(lam, 2)} · v. This v is an <b>eigenvector</b> and ${fmt(lam, 2)} is its eigenvalue${lam < 0 ? ' (negative: the arrow flipped)' : ''}.`)
        : L('Şu an Av, v\'den farklı yöne bakıyor: matrix bu oku hem uzattı hem <b>döndürdü</b>. Sarı çizgilere gelince dönme sıfırlanır.', 'Right now Av points in a different direction from v: the matrix both stretched and <b>turned</b> this arrow. On the yellow lines the turning drops to zero.');
    };
    const W = wire(el, C, p, draw);
    let anim = 0;
    el.addEventListener('click', e => {
      const k = e.target.closest('[data-m]')?.dataset.m;
      if (k) { C.slice(0, 4).forEach((c, i) => el.querySelector('#' + p + c.id).value = pre[k][i]); draw(W.read()); return; }
      if (e.target.closest('[data-sw]')) {
        cancelAnimationFrame(anim); const t0 = performance.now(), s0 = +el.querySelector('#' + p + 't').value;
        const step = now => { const f = Math.min(1, (now - t0) / 6000); W.set('t', Math.round(s0 + 360 * f) % 360); if (f < 1 && el.isConnected) anim = requestAnimationFrame(step); };
        anim = requestAnimationFrame(step);
      }
    });
  }
};

// Gerçek hayat: bisiklet paylaşımı, Markov matrix'in eigenvalue 1 eigenvector'ü = kalıcı dağılım
FIGS.bikes = el => {
  const M = [[0.8, 0.3], [0.2, 0.7]];
  let x = [1000, 0], hist = [x.slice()];
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Gerçek hayatta', 'In real life')}</span><h3>${L('Bisikletler sonunda nerede toplanır?', 'Where do the bikes end up?')}</h3>
  <p class="lead">${L('İki istasyon: Kadıköy ve Beşiktaş. Her gün Kadıköy\'deki bisikletlerin %80\'i yerinde kalıyor, %20\'si Beşiktaş\'a gidiyor. Beşiktaş\'takilerin %70\'i kalıyor, %30\'u Kadıköy\'e geçiyor. Bu oranlar bir matrix. Günleri ilerlet ve başlangıç ne olursa olsun nereye oturduğunu izle.', 'Two stations: Kadıköy and Beşiktaş. Each day 80% of the bikes in Kadıköy stay and 20% ride to Beşiktaş. In Beşiktaş 70% stay and 30% ride to Kadıköy. These rates form a matrix. Step through the days and watch where it settles, whatever the starting point.')}</p>
  <div class="btns"><button data-a="1">+1 ${L('gün', 'day')}</button><button data-a="10">+10 ${L('gün', 'days')}</button><button data-s="K">${L('Hepsi Kadıköy\'de başlasın', 'Start all in Kadıköy')}</button><button data-s="B">${L('Hepsi Beşiktaş\'ta başlasın', 'Start all in Beşiktaş')}</button></div>
  <div class="two" style="align-items:center"><div><div class="kp" style="grid-template-columns:1fr 1fr 1fr"><div><b data-k="d"></b><span>${L('gün', 'day')}</span></div><div><b data-k="k" style="color:var(--h0)"></b><span>Kadıköy</span></div><div><b data-k="b" style="color:var(--ha)"></b><span>Beşiktaş</span></div></div>
  <p class="note" data-k="t"></p></div><svg class="ch" role="img" aria-label="bikes over days"></svg></div></div>`;
  const svg = el.querySelector('svg'), q = k => el.querySelector(`[data-k=${k}]`);
  const draw = () => {
    const n = Math.max(15, hist.length - 1), F = frame(svg, { x0: 0, x1: n, y0: 0, y1: 1000, h: 220, l: 46, xl: L('gün', 'day') });
    let g = F.ax + `<line x1="${F.X(0)}" x2="${F.X(n)}" y1="${F.Y(600)}" y2="${F.Y(600)}" stroke="#f2a900" stroke-width="2" stroke-dasharray="6 4"/><text class="lb" x="${F.X(n) - 4}" y="${F.Y(600) - 6}" text-anchor="end">600 = ${L('eigenvector', 'eigenvector')}</text>`;
    for (const [j, col] of [[0, 'var(--h0)'], [1, 'var(--ha)']]) { const pts = hist.map((h, i) => [i, h[j]]); g += `<path d="${path(pts, F.X, F.Y)}" fill="none" stroke="${col}" stroke-width="2.5"/>` + pts.map(p => `<circle cx="${F.X(p[0])}" cy="${F.Y(p[1])}" r="3" fill="${col}"/>`).join(''); }
    svg.innerHTML = g;
    q('d').textContent = hist.length - 1; q('k').textContent = fmt(x[0], 0); q('b').textContent = fmt(x[1], 0);
    const gap = Math.abs(x[0] - 600);
    q('t').innerHTML = gap < 1 ? L('Dağılım <b>600 / 400</b>\'e oturdu ve artık değişmiyor: M · x = 1 · x. Bu, eigenvalue\'su <b>1</b> olan eigenvector. Operatör her istasyona kaç park yeri koyacağını buradan bilir.', 'The split has settled at <b>600 / 400</b> and no longer changes: M · x = 1 · x. This is the eigenvector with eigenvalue <b>1</b>. The operator uses it to decide how many docks each station needs.')
      : L(`Kalıcı dağılıma (600) uzaklık: <b>${fmt(gap, 0)}</b>. Her gün bu fark tam <b>yarıya</b> iniyor, çünkü matrix\'in ikinci eigenvalue\'su 0,5.`, `Distance from the steady state (600): <b>${fmt(gap, 0)}</b>. Each day this gap is exactly <b>halved</b>, because the matrix's second eigenvalue is 0.5.`);
  };
  el.addEventListener('click', e => {
    const a = e.target.closest('[data-a]')?.dataset.a, s = e.target.closest('[data-s]')?.dataset.s;
    if (s) { x = s === 'K' ? [1000, 0] : [0, 1000]; hist = [x.slice()]; }
    if (a) for (let i = 0; i < +a; i++) { x = [M[0][0] * x[0] + M[0][1] * x[1], M[1][0] * x[0] + M[1][1] * x[1]]; hist.push(x.slice()); }
    if (a || s) draw();
  });
  new ResizeObserver(draw).observe(el);
};

// Covariance matrix'in eigenvector'leri = verinin yayıldığı yönler (PCA'ya köprü)
FIGS.covpca = el => {
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Gerçek hayatta', 'In real life')}</span><h3>${L('Boy ve kilo: veri hangi yönde yayılıyor?', 'Height and weight: in which direction does the data spread?')}</h3>
  <p class="lead">${L('Her nokta bir kişi (standardize edilmiş boy ve kilo). Oklar covariance matrix\'in eigenvector\'leri, uzunlukları da √eigenvalue. Correlation\'ı değiştir.', 'Each point is a person (standardised height and weight). The arrows are the eigenvectors of the covariance matrix, with length √eigenvalue. Change the correlation.')}</p>
  <div class="sg"><div class="ctl"><label><span>correlation r</span><output data-k="ro"></output><input type="range" min="-0.95" max="0.95" step="0.05" value="0.8" data-k="r"></label>
  <div class="btns"><button data-n="1">${L('Yeni örneklem', 'New sample')}</button></div>
  <div class="kp" style="grid-template-columns:1fr 1fr"><div><b data-k="l1" style="color:var(--h0)"></b><span>λ₁</span></div><div><b data-k="l2" style="color:var(--ha)"></b><span>λ₂</span></div></div>
  <p class="note" data-k="t"></p></div><svg data-c="pl" style="width:100%;max-width:400px;display:block;margin:auto" role="img" aria-label="scatter with eigenvectors"></svg></div></div>`;
  const svg = el.querySelector('svg'), P = plane(svg, 4, 400), q = k => el.querySelector(`[data-k=${k}]`);
  let Z = Array.from({ length: 260 }, () => [randn(), randn()]);
  const draw = () => {
    const r = +q('r').value; q('ro').textContent = fmt(r, 2);
    const pts = Z.map(([u, w]) => [u, r * u + Math.sqrt(1 - r * r) * w]);
    const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length, my = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    let sxx = 0, syy = 0, sxy = 0; for (const [x, y] of pts) { sxx += (x - mx) ** 2; syy += (y - my) ** 2; sxy += (x - mx) * (y - my); }
    const n1 = pts.length - 1, E = eig2(sxx / n1, sxy / n1, sxy / n1, syy / n1);
    let g = P.grid + pts.map(([x, y]) => `<circle cx="${P.X(x).toFixed(1)}" cy="${P.Y(y).toFixed(1)}" r="3" fill="var(--ink)" fill-opacity=".28"/>`).join('');
    E.forEach((e, i) => { const s = 2 * Math.sqrt(Math.max(0, e.l)), col = i ? 'var(--ha)' : 'var(--h0)'; g += arrow(P, mx + e.v[0] * s, my + e.v[1] * s, col, 4, mx, my) + arrow(P, mx - e.v[0] * s, my - e.v[1] * s, col, 4, mx, my); });
    g += `<text class="lb" x="392" y="214" text-anchor="end">${L('boy', 'height')}</text><text class="lb" x="206" y="14">${L('kilo', 'weight')}</text>`;
    svg.innerHTML = g;
    q('l1').textContent = fmt(E[0].l, 2); q('l2').textContent = fmt(E[1].l, 2);
    const sh = E[0].l / (E[0].l + E[1].l);
    q('t').innerHTML = L(`Mavi yön toplam varyansın <b>${pct(sh, 0)}</b>\'ini taşıyor. Güçlü correlation\'da bu yön "genel beden ölçüsü" gibi tek bir gizli özelliği temsil eder; iki sütun yerine tek bir sayı neredeyse yeter. PCA tam olarak bu fikir.`, `The blue direction carries <b>${pct(sh, 0)}</b> of the total variance. With strong correlation it stands for a single hidden trait, something like "overall body size", so one number almost replaces two columns. That is exactly the idea of PCA.`);
  };
  el.addEventListener('input', draw);
  el.addEventListener('click', e => { if (e.target.closest('[data-n]')) { Z = Z.map(() => [randn(), randn()]); draw(); } });
  draw();
};

// One-sided Jacobi SVD: A (m×n, satır dizisi) -> {U (m×n sütunlar), S, V (n×n sütunlar)}, S azalan
function svdJacobi(A) {
  const m = A.length, n = A[0].length, W = [], V = [];
  for (let j = 0; j < n; j++) { W.push(Float64Array.from(A, r => r[j])); const v = new Float64Array(n); v[j] = 1; V.push(v); }
  for (let sweep = 0; sweep < 30; sweep++) {
    let off = 0;
    for (let p = 0; p < n - 1; p++) for (let q = p + 1; q < n; q++) {
      const wp = W[p], wq = W[q]; let al = 0, be = 0, ga = 0;
      for (let i = 0; i < m; i++) { al += wp[i] * wp[i]; be += wq[i] * wq[i]; ga += wp[i] * wq[i]; }
      if (Math.abs(ga) <= 1e-12 * Math.sqrt(al * be) || ga === 0) continue;
      off = Math.max(off, Math.abs(ga) / Math.sqrt(al * be));
      const z = (be - al) / (2 * ga), t = Math.sign(z || 1) / (Math.abs(z) + Math.sqrt(1 + z * z)), c = 1 / Math.sqrt(1 + t * t), s = c * t;
      for (let i = 0; i < m; i++) { const x = wp[i], y = wq[i]; wp[i] = c * x - s * y; wq[i] = s * x + c * y; }
      const vp = V[p], vq = V[q]; for (let i = 0; i < n; i++) { const x = vp[i], y = vq[i]; vp[i] = c * x - s * y; vq[i] = s * x + c * y; }
    }
    if (off < 1e-9) break;
  }
  const S = W.map(w => Math.hypot(...w)), ord = S.map((_, i) => i).sort((i, j) => S[j] - S[i]);
  return { S: ord.map(i => S[i]), U: ord.map(i => W[i].map(x => S[i] ? x / S[i] : 0)), V: ord.map(i => V[i]) };
}

SIMS.svdimg = {
  get title() { return L('SVD ile fotoğraf sıkıştırma', 'Compressing a picture with SVD'); },
  mount(el) {
    const N = 96, p = 's' + (uid++) + '_';
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Soldaki resim 96×96 = 9.216 sayıdan oluşan bir matrix. SVD onu "katmanlara" ayırır; her katman bir sütun vector\'ü × bir satır vector\'ü × bir singular value. Sadece ilk k katmanı tut ve sağda ne kaldığına bak.', 'The picture on the left is a 96×96 matrix of 9,216 numbers. SVD splits it into "layers"; each layer is a column vector × a row vector × one singular value. Keep only the first k layers and see what is left on the right.')}</p>
<div class="sg"><div class="ctl">${controls([{ id: 'k', label: L('tutulan katman k', 'layers kept k'), min: 1, max: 60, step: 1, val: 8 }], p)}
 <div class="kp" style="grid-template-columns:1fr 1fr"><div><b data-k="st"></b><span>${L('saklanan sayı', 'numbers stored')}</span></div><div><b data-k="en"></b><span>${L('korunan "enerji"', '"energy" kept')}</span></div></div>
 <p class="note" data-k="t"></p><svg class="ch" data-c="sv" role="img" aria-label="singular values"></svg></div>
 <div class="two" style="gap:10px"><figure style="margin:0"><canvas data-c="o" width="${N}" height="${N}" style="width:100%;image-rendering:pixelated;border:1px solid var(--line)"></canvas><figcaption class="cap">${L('orijinal', 'original')}</figcaption></figure>
 <figure style="margin:0"><canvas data-c="r" width="${N}" height="${N}" style="width:100%;image-rendering:pixelated;border:1px solid var(--line)"></canvas><figcaption class="cap" data-k="rc"></figcaption></figure></div></div>`;
    // Prosedürel sahne: gökyüzü, güneş, dağlar, ev
    const co = el.querySelector('[data-c=o]'), cx = co.getContext('2d');
    const sky = cx.createLinearGradient(0, 0, 0, 60); sky.addColorStop(0, '#5b86d6'); sky.addColorStop(1, '#dfe9f8'); cx.fillStyle = sky; cx.fillRect(0, 0, N, N);
    cx.fillStyle = '#ffd34d'; cx.beginPath(); cx.arc(74, 20, 10, 0, 7); cx.fill();
    cx.fillStyle = '#5d6b7d'; cx.beginPath(); cx.moveTo(0, 62); cx.lineTo(22, 34); cx.lineTo(40, 52); cx.lineTo(58, 30); cx.lineTo(96, 64); cx.lineTo(96, 96); cx.lineTo(0, 96); cx.fill();
    cx.fillStyle = '#3f8f4a'; cx.fillRect(0, 66, N, 30);
    cx.fillStyle = '#f4efe6'; cx.fillRect(16, 56, 30, 24); cx.fillStyle = '#b23a3a'; cx.beginPath(); cx.moveTo(12, 57); cx.lineTo(31, 42); cx.lineTo(50, 57); cx.fill();
    cx.fillStyle = '#4a3423'; cx.fillRect(27, 66, 8, 14); cx.fillStyle = '#6fa8dc'; cx.fillRect(19, 60, 6, 6); cx.fillRect(38, 60, 6, 6);
    cx.strokeStyle = '#e8e3d8'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(60, 96); cx.quadraticCurveTo(66, 80, 80, 70); cx.stroke();
    const px = cx.getImageData(0, 0, N, N).data, A = [];
    for (let i = 0; i < N; i++) { const r = []; for (let j = 0; j < N; j++) { const o = 4 * (i * N + j); r.push(0.299 * px[o] + 0.587 * px[o + 1] + 0.114 * px[o + 2]); } A.push(r); }
    const og = cx.createImageData(N, N); A.flat().forEach((v, i) => { og.data.set([v, v, v, 255], 4 * i); }); cx.putImageData(og, 0, 0);
    const { S, U, V } = svdJacobi(A), tot = S.reduce((a, s) => a + s * s, 0);
    const cr = el.querySelector('[data-c=r]').getContext('2d'), img = cr.createImageData(N, N), q = k => el.querySelector(`[data-k=${k}]`), sv = el.querySelector('[data-c=sv]');
    const draw = v => {
      const k = v.k, R = new Float64Array(N * N);
      for (let t = 0; t < k; t++) { const u = U[t], w = V[t], s = S[t]; for (let i = 0; i < N; i++) { const a = s * u[i]; for (let j = 0; j < N; j++) R[i * N + j] += a * w[j]; } }
      for (let i = 0; i < N * N; i++) { const g = Math.max(0, Math.min(255, R[i])); img.data[4 * i] = img.data[4 * i + 1] = img.data[4 * i + 2] = g; img.data[4 * i + 3] = 255; }
      cr.putImageData(img, 0, 0);
      const st = k * (2 * N + 1), en = S.slice(0, k).reduce((a, s) => a + s * s, 0) / tot;
      q('st').textContent = fmt(st, 0); q('en').textContent = pct(en, 1); q('rc').textContent = `rank ${k}: ${pct(st / (N * N), 0)} ${L('yer', 'of the space')}`;
      q('t').innerHTML = k <= 2 ? L('Sadece birkaç katmanla bile genel ışık dağılımı (üst açık, alt koyu) belli oluyor: en büyük singular value\'lar resmin "kaba hatlarını" taşıyor.', 'Even a couple of layers capture the overall lighting (bright top, dark bottom): the largest singular values carry the picture\'s "broad strokes".')
        : st >= N * N ? L('Bu noktada saklanan sayı orijinalden fazla: sıkıştırma anlamını yitirdi.', 'At this point you store more numbers than the original: compression no longer pays off.')
        : L(`Orijinalin ${pct(st / (N * N), 0)}\'i kadar sayıyla enerjinin ${pct(en, 1)}\'i korunuyor. Küçük singular value\'lar çoğunlukla ince detay ve gürültü.`, `With ${pct(st / (N * N), 0)} of the numbers you keep ${pct(en, 1)} of the energy. The small singular values are mostly fine detail and noise.`);
      const F = frame(sv, { x0: 0, x1: 60, y0: 0, y1: Math.ceil(Math.log10(S[0])), h: 150, l: 34, b: 30, xl: L('katman', 'layer'), yl: 'log₁₀ σ', tf: x => fmt(x, 0) });
      sv.innerHTML = F.ax + `<rect x="${F.X(0)}" y="${F.T}" width="${F.X(k) - F.X(0)}" height="${F.Y(0) - F.T}" fill="var(--h0)" fill-opacity=".08"/>` + S.slice(0, 60).map((s, i) => `<circle cx="${F.X(i + 1)}" cy="${F.Y(Math.max(0, Math.log10(s)))}" r="2.6" fill="${i < k ? 'var(--h0)' : '#b9c1d3'}"/>`).join('');
    };
    wire(el, [{ id: 'k', f: x => fmt(x, 0) }], p, draw);
  }
};

// ---------- Derivative, gradient, chain rule ----------
SIMS.tangent = {
  get title() { return L('Eğim: secant\'tan tangent\'e', 'Slope: from secant to tangent'); },
  mount(el) {
    const FN = {
      q: { f: x => x * x, d: x => 2 * x, tex: 'x²', x0: -3, x1: 3 },
      c: { f: x => x ** 3 / 3 - x, d: x => x * x - 1, tex: 'x³/3 − x', x0: -2.6, x1: 2.6 },
      s: { f: x => Math.sin(x), d: x => Math.cos(x), tex: 'sin x', x0: -3.2, x1: 3.2 },
      r: { f: x => 10 * Math.sqrt(Math.max(0, x)), d: x => 5 / Math.sqrt(Math.max(1e-6, x)), tex: L('gelir = 10√reklam', 'revenue = 10√ads'), x0: 0, x1: 9 },
    };
    const p = 'g' + (uid++) + '_';
    const C = [{ id: 'fn', label: L('Fonksiyon', 'Function'), opts: [['q', 'f(x) = x²'], ['c', 'f(x) = x³/3 − x'], ['s', 'f(x) = sin x'], ['r', L('Reklam → gelir', 'Ads → revenue')]], val: 'q' },
      { id: 'x', label: L('nokta x (0–1 arası konum)', 'point x (position 0–1)'), min: 0.02, max: 0.98, step: 0.01, val: 0.7, f: x => fmt(x, 2) },
      { id: 'h', label: L('adım h', 'step h'), min: 0.01, max: 2, step: 0.01, val: 1.5, f: x => fmt(x, 2) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Pembe çizgi iki noktadan geçiyor (secant): x ve x + h. Eğimi "h kadar ilerleyince f ne kadar değişti, birim başına" demek. h\'yi küçült: pembe çizgi mavi tangent\'e yapışır. O limitteki eğim derivative.', 'The pink line passes through two points (a secant): x and x + h. Its slope means "how much f changed per unit as we moved h". Shrink h: the pink line sticks to the blue tangent. The slope in that limit is the derivative.')}</p>
<div class="sg"><div class="ctl">${controls(C, p)}
 <div class="kp" style="grid-template-columns:1fr 1fr"><div><b data-k="sec" style="color:var(--ha)"></b><span>${L('secant eğimi', 'secant slope')} Δf/h</span></div><div><b data-k="der" style="color:var(--h0)"></b><span>derivative f′(x)</span></div></div>
 <p class="note" data-k="t"></p></div><svg class="ch" data-c="c" role="img" aria-label="tangent line"></svg></div>`;
    const svg = el.querySelector('svg'), q = k => el.querySelector(`[data-k=${k}]`);
    const draw = v => {
      const F = FN[v.fn], x = F.x0 + (F.x1 - F.x0) * v.x, h = v.h, pts = curve(F.f, F.x0, F.x1, 200);
      const ys = pts.map(p => p[1]), lo = Math.min(...ys), hi = Math.max(...ys), pad = (hi - lo) * 0.25 || 1;
      const G = frame(svg, { x0: F.x0, x1: F.x1, y0: lo - pad, y1: hi + pad, h: 300, l: 40, tf: t => fmt(t, Math.abs(t) < 10 && t % 1 ? 1 : 0) });
      const clip = (a, b) => [[F.x0, a + b * (F.x0 - x)], [F.x1, a + b * (F.x1 - x)]].map(([px, py]) => [px, Math.max(lo - pad, Math.min(hi + pad, py))]);
      const fx = F.f(x), x2 = Math.min(F.x1, x + h), fx2 = F.f(x2), sec = (fx2 - fx) / (x2 - x), d = F.d(x);
      const line = (m, col, dash) => { const a = [F.x0, fx + m * (F.x0 - x)], b = [F.x1, fx + m * (F.x1 - x)]; return `<line x1="${G.X(a[0])}" y1="${G.Y(a[1])}" x2="${G.X(b[0])}" y2="${G.Y(b[1])}" stroke="${col}" stroke-width="2.5"${dash ? ' stroke-dasharray="6 4"' : ''}/>`; };
      svg.innerHTML = `<defs><clipPath id="${p}cp"><rect x="${G.L}" y="${G.T}" width="${G.W - G.L - G.R}" height="${G.H - G.T - G.B}"/></clipPath></defs>` + G.ax + `<g clip-path="url(#${p}cp)"><path d="${path(pts, G.X, G.Y)}" fill="none" stroke="var(--ink)" stroke-width="3"/>${line(d, 'var(--h0)', true)}${line(sec, 'var(--ha)')}</g>
      <line x1="${G.X(x)}" y1="${G.Y(fx)}" x2="${G.X(x2)}" y2="${G.Y(fx)}" stroke="#b37d00" stroke-width="2"/><line x1="${G.X(x2)}" y1="${G.Y(fx)}" x2="${G.X(x2)}" y2="${G.Y(fx2)}" stroke="#b37d00" stroke-width="2"/>
      <text class="lb" x="${(G.X(x) + G.X(x2)) / 2}" y="${G.Y(fx) + (fx2 >= fx ? 16 : -6)}" text-anchor="middle">h</text><text class="lb" x="${G.X(x2) + 6}" y="${(G.Y(fx) + G.Y(fx2)) / 2}">Δf</text>
      <circle cx="${G.X(x)}" cy="${G.Y(fx)}" r="6" fill="var(--h0)"/><circle cx="${G.X(x2)}" cy="${G.Y(fx2)}" r="5" fill="var(--ha)"/>`;
      q('sec').textContent = fmt(sec, 3); q('der').textContent = fmt(d, 3);
      const err = Math.abs(sec - d);
      q('t').innerHTML = (err < 0.02 ? L('h çok küçük: secant ile tangent neredeyse aynı. ', 'h is tiny: the secant and the tangent are almost the same. ') : L(`Secant ile tangent arasındaki fark ${fmt(err, 3)}. h\'yi küçült. `, `The gap between secant and tangent is ${fmt(err, 3)}. Shrink h. `))
        + (Math.abs(d) < 0.05 ? L('<b>Derivative ≈ 0:</b> düz bir noktadasın (tepe, çukur ya da düzlük). Optimization tam bu noktaları arar.', '<b>Derivative ≈ 0:</b> you are on a flat spot (a peak, a valley or a plateau). Optimization looks for exactly these points.')
        : v.fn === 'r' ? L(`Bu noktada 1 birim daha reklam yaklaşık <b>${fmt(d, 2)}</b> birim gelir getiriyor. Reklam arttıkça bu sayı düşüyor: azalan getiri.`, `At this point one more unit of ads brings about <b>${fmt(d, 2)}</b> units of revenue. The number falls as ads grow: diminishing returns.`)
        : d > 0 ? L('Derivative pozitif: x artınca f artıyor (yokuş yukarı).', 'Positive derivative: as x grows, f grows (uphill).') : L('Derivative negatif: x artınca f azalıyor (yokuş aşağı).', 'Negative derivative: as x grows, f falls (downhill).'));
    };
    wire(el, C, p, draw);
  }
};

// Contour map + gradient: tepede yürüyüş
SIMS.gradfield = {
  get title() { return L('Gradient: dağda en dik yokuş', 'The gradient: the steepest way up a hill'); },
  mount(el) {
    const FN = {
      b: { f: (x, y) => 0.5 * x * x + 1.5 * y * y, g: (x, y) => [x, 3 * y], n: L('Kase (ellipse)', 'Bowl (elliptic)') },
      h: { f: (x, y) => -3 * Math.exp(-((x - 1) ** 2 + (y - 0.5) ** 2) / 2) - 2 * Math.exp(-((x + 1.6) ** 2 + (y + 1.2) ** 2) / 1.2), g: (x, y) => { const a = 3 * Math.exp(-((x - 1) ** 2 + (y - 0.5) ** 2) / 2), b = 2 * Math.exp(-((x + 1.6) ** 2 + (y + 1.2) ** 2) / 1.2); return [a * (x - 1) + b * (x + 1.6) / 0.6, a * (y - 0.5) + b * (y + 1.2) / 0.6]; }, n: L('İki çukur', 'Two valleys') },
      s: { f: (x, y) => 0.4 * (x * x - y * y), g: (x, y) => [0.8 * x, -0.8 * y], n: L('Eyer (saddle)', 'Saddle') },
    };
    let fn = 'b', pt = [2, 1.3], trail = [], drag = false;
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Bu bir yükseklik haritası: koyu bölgeler alçak, açık bölgeler yüksek, çizgiler eş yükseklik (contour). Noktayı sürükle. Pembe ok gradient: en hızlı <b>yükselen</b> yön. Mavi ok −gradient: en hızlı <b>inen</b> yön. "Aşağı in" her basışta mavi ok yönünde küçük bir adım atar.', 'This is a height map: dark areas are low, light areas are high, and the lines are equal heights (contours). Drag the point. The pink arrow is the gradient: the direction of fastest <b>ascent</b>. The blue arrow is −gradient: the direction of fastest <b>descent</b>. "Step down" takes one small step along the blue arrow each time.')}</p>
<div class="sg"><div class="ctl"><label><span>${L('Arazi', 'Terrain')}</span><select data-k="fn">${Object.entries(FN).map(([k, o]) => `<option value="${k}">${o.n}</option>`).join('')}</select></label>
 <div class="btns"><button data-a="1">${L('Aşağı in (1 adım)', 'Step down (1 step)')}</button><button data-a="20">${L('20 adım', '20 steps')}</button><button data-a="0">${L('Temizle', 'Clear')}</button></div>
 <div class="kp" style="grid-template-columns:1fr"><div><b data-k="f"></b><span>${L('yükseklik f(x, y)', 'height f(x, y)')}</span></div><div><b data-k="g" style="color:var(--ha)"></b><span>∇f = [∂f/∂x, ∂f/∂y]</span></div></div>
 <p class="note" data-k="t"></p></div><svg data-c="pl" style="width:100%;max-width:420px;touch-action:none;display:block;margin:auto" role="img" aria-label="contour map"></svg></div>`;
    const svg = el.querySelector('svg'), q = k => el.querySelector(`[data-k=${k}]`), R = 3, S = 400, k = S / (2 * R), X = x => S / 2 + x * k, Y = y => S / 2 - y * k;
    svg.setAttribute('viewBox', `0 0 ${S} ${S}`);
    let bg = '';
    const heat = () => {
      const F = FN[fn].f, n = 50, c = S / n, vals = [];
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) vals.push(F(-R + (j + .5) * 2 * R / n, R - (i + .5) * 2 * R / n));
      const lo = Math.min(...vals), hi = Math.max(...vals);
      bg = vals.map((v, i) => { const t = (v - lo) / (hi - lo), l = 30 + 65 * t; return `<rect x="${(i % n) * c}" y="${Math.floor(i / n) * c}" width="${c + .5}" height="${c + .5}" fill="hsl(222,${45 - 25 * t}%,${l}%)"/>`; }).join('');
      bg = `<g shape-rendering="crispEdges">${bg}</g>`;
      // contour lines via marching squares (simple)
      const m = 60, h = 2 * R / m, Z = []; for (let i = 0; i <= m; i++) { Z.push([]); for (let j = 0; j <= m; j++) Z[i].push(F(-R + j * h, -R + i * h)); }
      for (let lv = 1; lv < 12; lv++) { const z = lo + (hi - lo) * lv / 12; let d = '';
        for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) { const a = Z[i][j], b = Z[i][j + 1], cc = Z[i + 1][j + 1], dd = Z[i + 1][j], P = [];
          const e = (v1, v2, x1, y1, x2, y2) => { if ((v1 - z) * (v2 - z) < 0) { const t = (z - v1) / (v2 - v1); P.push([x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]); } };
          const x0 = -R + j * h, y0 = -R + i * h; e(a, b, x0, y0, x0 + h, y0); e(b, cc, x0 + h, y0, x0 + h, y0 + h); e(cc, dd, x0 + h, y0 + h, x0, y0 + h); e(dd, a, x0, y0 + h, x0, y0);
          if (P.length >= 2) d += `M${X(P[0][0]).toFixed(1)},${Y(P[0][1]).toFixed(1)}L${X(P[1][0]).toFixed(1)},${Y(P[1][1]).toFixed(1)}`; }
        bg += `<path d="${d}" stroke="#fff" stroke-opacity=".55" stroke-width="1" fill="none"/>`; }
    };
    const P = { X, Y };
    const draw = () => {
      const o = FN[fn], g = o.g(...pt), gn = Math.hypot(...g), sc = gn > 1e-9 ? Math.min(0.9, 0.4 + gn * 0.25) / gn : 0;
      let s = bg;
      if (trail.length) s += `<path d="${path([...trail, pt], X, Y)}" fill="none" stroke="#f2a900" stroke-width="2.5"/>` + trail.map(t => `<circle cx="${X(t[0])}" cy="${Y(t[1])}" r="3" fill="#f2a900"/>`).join('');
      s += arrow(P, pt[0] + g[0] * sc, pt[1] + g[1] * sc, 'var(--ha)', 4, pt[0], pt[1]) + arrow(P, pt[0] - g[0] * sc, pt[1] - g[1] * sc, 'var(--h0)', 4, pt[0], pt[1]);
      s += `<circle cx="${X(pt[0])}" cy="${Y(pt[1])}" r="9" fill="#fff" stroke="var(--ink)" stroke-width="3" style="cursor:grab" data-h="1"/>`;
      svg.innerHTML = s;
      q('f').textContent = fmt(o.f(...pt), 2); q('g').textContent = `[${fmt(g[0], 1)}${L('; ', ', ')}${fmt(g[1], 1)}]`;
      q('t').innerHTML = gn < 0.03 ? (fn === 's' ? L('Gradient ≈ 0 ama bu bir <b>saddle point</b>: bir yönde çukur, diğerinde tepe. Gradient tek başına bunu ayırt edemez.', 'Gradient ≈ 0, but this is a <b>saddle point</b>: a valley one way, a ridge the other. The gradient alone cannot tell.') : L('Gradient ≈ 0: düz bir noktadasın, buradan her yön yukarı. Bir <b>minimum</b> bulduk.', 'Gradient ≈ 0: you are on a flat spot and every direction leads up. We found a <b>minimum</b>.'))
        : L(`Gradient\'in uzunluğu ${fmt(gn, 2)}: yokuşun dikliği. Gradient her zaman contour çizgilerine <b>dik</b>.`, `The gradient's length is ${fmt(gn, 2)}: how steep the slope is. The gradient is always <b>perpendicular</b> to the contour lines.`);
    };
    const inv = e => { const p2 = svg.createSVGPoint(); p2.x = e.clientX; p2.y = e.clientY; const r = p2.matrixTransform(svg.getScreenCTM().inverse()); return [Math.max(-R + .1, Math.min(R - .1, (r.x - S / 2) / k)), Math.max(-R + .1, Math.min(R - .1, (S / 2 - r.y) / k))]; };
    svg.addEventListener('pointerdown', e => { drag = true; svg.setPointerCapture(e.pointerId); pt = inv(e); trail = []; draw(); e.preventDefault(); });
    svg.addEventListener('pointermove', e => { if (drag) { pt = inv(e); draw(); } });
    svg.addEventListener('pointerup', () => drag = false);
    q('fn').addEventListener('change', e => { fn = e.target.value; pt = fn === 's' ? [0.05, 2.2] : fn === 'h' ? [2.5, -2] : [2, 1.3]; trail = []; heat(); draw(); });
    el.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a == null) return;
      if (a === '0') { trail = []; draw(); return; }
      for (let i = 0; i < +a; i++) { const g = FN[fn].g(...pt); trail.push(pt); pt = [Math.max(-R + .05, Math.min(R - .05, pt[0] - 0.15 * g[0])), Math.max(-R + .05, Math.min(R - .05, pt[1] - 0.15 * g[1]))]; }
      draw(); });
    heat(); draw();
  }
};

// Gerçek hayat: chain rule = oranlar çarpılır (reklam → tıklama → satış → kâr)
FIGS.chain = el => {
  const st = [[L('Reklam bütçesi', 'Ad budget'), 'TL'], [L('Tıklama', 'Clicks'), ''], [L('Satış', 'Sales'), ''], [L('Kâr', 'Profit'), 'TL']];
  const r = [0.5, 0.04, 120];
  const lab = [L('tıklama / TL', 'clicks / TL'), L('satış / tıklama', 'sales / click'), L('TL kâr / satış', 'TL profit / sale')];
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Gerçek hayatta', 'In real life')}</span><h3>${L('Chain rule = oranları çarpmak', 'Chain rule = multiplying rates')}</h3>
  <p class="lead">${L('Reklama harcanan her TL bir zincirden geçerek kâra dönüşüyor. Her halkanın kendi oranı (yerel derivative) var. Bütün zincirin oranı, yani "1 TL daha reklam kaç TL kâr getirir", bu oranların çarpımı.', 'Every lira spent on ads turns into profit by passing through a chain. Each link has its own rate (a local derivative). The rate of the whole chain, "how much profit does 1 more lira of ads bring", is the product of these rates.')}</p>
  <div class="chainrow" style="display:flex;flex-wrap:wrap;align-items:center;gap:8px" data-k="row"></div><p class="note" data-k="t" style="font-size:16px"></p></div>`;
  const draw = () => {
    el.querySelector('[data-k=row]').innerHTML = st.map((s, i) => `<div style="background:var(--soft);border-radius:10px;padding:8px 12px;font-weight:700">${s[0]}</div>` + (i < 3 ? `<div style="display:flex;flex-direction:column;align-items:center;font-size:13px;color:var(--mute)"><input type="number" step="any" min="0" value="${r[i]}" data-i="${i}" style="width:74px;text-align:center" aria-label="${lab[i]}"><span>→ ${lab[i]}</span></div>` : '')).join('');
  };
  const txt = () => {
    const tot = r[0] * r[1] * r[2];
    el.querySelector('[data-k=t]').innerHTML = `${fmt(r[0], 2)} × ${fmt(r[1], 3)} × ${fmt(r[2], 0)} = <b style="font-size:20px">${fmt(tot, 2)}</b> ${L('TL kâr / TL reklam', 'TL profit per TL of ads')}. ` + (tot > 1 ? L('1\'den büyük: reklam kendini fazlasıyla ödüyor.', 'Above 1: the ads more than pay for themselves.') : L('1\'den küçük: harcanan her TL\'nin bir kısmı geri gelmiyor.', 'Below 1: part of every lira spent does not come back.')) + L(' Backpropagation bir neural network\'te aynı çarpımı katman katman yapar.', ' Backpropagation does the same multiplication layer by layer in a neural network.');
  };
  el.addEventListener('input', e => { const i = e.target.dataset.i; if (i == null) return; r[+i] = Math.max(0, +e.target.value || 0); txt(); });
  draw(); txt();
};

// ---------- Gradient descent ----------
SIMS.gd1 = {
  get title() { return L('Learning rate: küçük adım, büyük adım, uçurum', 'Learning rate: small steps, big steps, falling off'); },
  mount(el) {
    const FN = { q: { f: w => (w - 3) ** 2 + 1, d: w => 2 * (w - 3), x0: -2, x1: 8, y1: 30 }, n: { f: w => 0.1 * w ** 4 - w * w + 0.5 * w + 4, d: w => 0.4 * w ** 3 - 2 * w + 0.5, x0: -3.6, x1: 3.6, y1: 12 } };
    const p = 'd' + (uid++) + '_';
    const C = [{ id: 'fn', label: 'Loss', opts: [['q', L('Kase (convex)', 'Bowl (convex)')], ['n', L('İki çukur (non-convex)', 'Two valleys (non-convex)')]], val: 'q' },
      { id: 'lr', label: 'learning rate η', min: 0.01, max: 1.1, step: 0.01, val: 0.1, f: x => fmt(x, 2) },
      { id: 'w0', label: L('başlangıç w₀', 'start w₀'), min: -2, max: 8, step: 0.1, val: -1, f: x => fmt(x, 1) },
      { id: 'n', label: L('adım sayısı', 'steps'), min: 1, max: 40, step: 1, val: 12 }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Sisli bir dağda sadece ayağının altındaki eğimi hissedebiliyorsun. Her adımda eğimin tersine, eğim × η kadar yürüyorsun. η\'yı değiştir ve izle: çok küçükse yavaş, iyi ayarlıysa hızlı, büyükse zikzak, çok büyükse uçuruma.', 'On a foggy mountain you can only feel the slope under your feet. Each step you walk against the slope, by slope × η. Change η and watch: too small is slow, well tuned is fast, large zigzags, too large falls off the cliff.')}</p>
<div class="sg"><div class="ctl">${controls(C, p)}
 <div class="kp" style="grid-template-columns:1fr 1fr"><div><b data-k="w"></b><span>${L('son w', 'final w')}</span></div><div><b data-k="l"></b><span>${L('son loss', 'final loss')}</span></div></div>
 <p class="note" data-k="t"></p></div><div><svg class="ch" data-c="a" role="img" aria-label="loss curve with steps"></svg><svg class="ch" data-c="b" role="img" aria-label="loss by step"></svg></div></div>`;
    const sa = el.querySelector('[data-c=a]'), sb = el.querySelector('[data-c=b]'), q = k => el.querySelector(`[data-k=${k}]`);
    const draw = v => {
      const F = FN[v.fn]; let w = Math.max(F.x0, Math.min(F.x1, v.w0)); const ws = [w];
      for (let i = 0; i < v.n; i++) { w = w - v.lr * F.d(w); ws.push(w); if (!Number.isFinite(w) || Math.abs(w) > 1e6) break; }
      const G = frame(sa, { x0: F.x0, x1: F.x1, y0: 0, y1: F.y1, h: 230, l: 36, xl: 'w', yl: 'loss' });
      const inR = w => w >= F.x0 && w <= F.x1 && F.f(w) <= F.y1;
      let g = G.ax + `<path d="${path(curve(F.f, F.x0, F.x1, 200).filter(p => p[1] <= F.y1 * 1.02), G.X, G.Y)}" fill="none" stroke="var(--ink)" stroke-width="3"/>`;
      for (let i = 0; i < ws.length - 1; i++) { const a = ws[i], b = ws[i + 1]; if (!inR(a) || !inR(b)) break; g += `<line x1="${G.X(a)}" y1="${G.Y(F.f(a))}" x2="${G.X(b)}" y2="${G.Y(F.f(b))}" stroke="var(--ha)" stroke-width="2" opacity=".8"/>`; }
      ws.forEach((a, i) => { if (inR(a)) g += `<circle cx="${G.X(a)}" cy="${G.Y(F.f(a))}" r="${i ? 4.5 : 7}" fill="${i ? 'var(--ha)' : 'var(--h0)'}"/>`; });
      sa.innerHTML = g;
      const ls = ws.map(F.f).filter(Number.isFinite), lmax = Math.min(Math.max(...ls), F.y1 * 3);
      const H = frame(sb, { x0: 0, x1: v.n, y0: 0, y1: lmax * 1.05 || 1, h: 150, l: 36, xl: L('adım', 'step'), yl: 'loss' });
      sb.innerHTML = H.ax + `<path d="${path(ls.map((l, i) => [i, Math.min(l, lmax * 1.05)]), H.X, H.Y)}" fill="none" stroke="var(--h0)" stroke-width="2.5"/>`;
      const wl = ws.at(-1), ll = F.f(wl), dl = Math.abs(F.d(wl));
      q('w').textContent = Number.isFinite(wl) && Math.abs(wl) < 1e5 ? fmt(wl, 2) : '∞'; q('l').textContent = Number.isFinite(ll) && ll < 1e9 ? fmt(ll, 2) : '∞';
      const div = !Number.isFinite(ll) || Math.abs(wl) > 50 || ll > F.f(ws[0]) * 1.5 + 1;
      const osc = ws.length > 3 && ws.slice(1).some((a, i) => Math.sign(F.d(a)) !== Math.sign(F.d(ws[i])) && Math.abs(F.d(a)) > 1e-3);
      q('t').innerHTML = div ? L('<b>Diverge etti:</b> adım o kadar büyük ki her seferinde çukurun öbür tarafına, daha yükseğe fırlıyor. Loss patlıyor.', '<b>It diverged:</b> each step is so big it jumps to the other side of the valley, higher up. The loss explodes.')
        : dl < 0.01 ? (osc ? L('Dibe ulaştı ama yol boyunca <b>zikzak</b> çizdi: η biraz büyük.', 'It reached the bottom, but <b>zigzagged</b> on the way: η is a little large.') : L('Dibe ulaştı. ', 'It reached the bottom. ') + (v.fn === 'n' ? L('Ama hangi çukura? Başlangıcı değiştir: non-convex loss\'ta sonuç nereden başladığına bağlı (<b>local minimum</b>).', 'But which valley? Change the start: with a non-convex loss, the result depends on where you begin (<b>local minimum</b>).') : ''))
        : osc ? L('Çukurun iki yanı arasında <b>zikzak</b> çiziyor. η\'yı biraz küçült.', 'It is <b>zigzagging</b> between the two sides of the valley. Lower η a little.')
        : L('Hâlâ iniyor ama yavaş: η küçük ya da adım sayısı az.', 'Still descending, but slowly: η is small or there are too few steps.');
    };
    wire(el, C, p, draw);
  }
};

// 2D: kötü ölçeklenmiş feature'lar → zikzak
SIMS.gd2 = {
  get title() { return L('Feature scaling neden önemli?', 'Why feature scaling matters'); },
  mount(el) {
    const p = 'z' + (uid++) + '_';
    const C = [{ id: 'k', label: L('ölçek farkı (condition number)', 'scale gap (condition number)'), min: 1, max: 25, step: 1, val: 12 },
      { id: 'lr', label: L('learning rate (en iyi değere oranı)', 'learning rate (share of the best value)'), min: 0.1, max: 1.05, step: 0.01, val: 0.95, f: x => pct(x, 0) },
      { id: 'n', label: L('adım sayısı', 'steps'), min: 1, max: 60, step: 1, val: 25 }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Loss = ½(a·w₁² + w₂²). Bir feature çok büyük birimlerle ölçülürse (m² ile oda sayısı gibi) kase basık bir ellipse olur. Güvenli learning rate dik yöne göre seçilmek zorunda, bu yüzden düz yönde adımlar minicik kalır ve yol zikzak çizer. Ölçek farkını 1\'e indir: feature scaling budur.', 'Loss = ½(a·w₁² + w₂²). When one feature is measured in big units (m² versus number of rooms, say) the bowl becomes a squashed ellipse. A safe learning rate has to be chosen for the steep direction, so steps along the flat direction stay tiny and the path zigzags. Bring the scale gap down to 1: that is feature scaling.')}</p>
<div class="sg"><div class="ctl">${controls(C, p)}<div class="btns"><button data-s="1">${L('Feature\'ları ölçekle (a = 1)', 'Scale the features (a = 1)')}</button></div>
 <div class="kp" style="grid-template-columns:1fr 1fr"><div><b data-k="it"></b><span>${L('loss < 0,01 için adım', 'steps to loss < 0.01')}</span></div><div><b data-k="l"></b><span>${L('son loss', 'final loss')}</span></div></div>
 <p class="note" data-k="t"></p></div><svg data-c="pl" style="width:100%;max-width:440px;display:block;margin:auto" role="img" aria-label="zigzag path"></svg></div>`;
    const svg = el.querySelector('svg'), q = k => el.querySelector(`[data-k=${k}]`), S = 400, R = 5.5, k = S / (2 * R), X = x => S / 2 + x * k, Y = y => S / 2 - y * k;
    svg.setAttribute('viewBox', `0 0 ${S} ${S}`);
    const draw = v => {
      const a = v.k, lr = v.lr * 2 / (a + 1), f = (x, y) => 0.5 * (a * x * x + y * y); // 2/(a+1): optimal fixed step
      let w = [4.5 / Math.sqrt(a) + 0.6, 4.5], P = [w], hit = '–';
      for (let i = 0; i < 400; i++) { w = [w[0] - lr * a * w[0], w[1] - lr * w[1]]; if (i < v.n) P.push(w); if (hit === '–' && f(...w) < 0.01) hit = i + 1; if (Math.abs(w[0]) > 1e6) break; }
      let g = `<rect width="${S}" height="${S}" fill="var(--soft)"/>`;
      for (const c of [0.05, 0.3, 1, 2.5, 5, 9, 14]) { const rx = Math.sqrt(2 * c / a) * k, ry = Math.sqrt(2 * c) * k; g += `<ellipse cx="${S / 2}" cy="${S / 2}" rx="${rx}" ry="${ry}" fill="none" stroke="var(--h0)" stroke-opacity=".35"/>`; }
      g += `<line x1="0" x2="${S}" y1="${S / 2}" y2="${S / 2}" stroke="var(--line)"/><line y1="0" y2="${S}" x1="${S / 2}" x2="${S / 2}" stroke="var(--line)"/>`;
      const Pc = P.filter(p => Math.abs(p[0]) < R * 1.5 && Math.abs(p[1]) < R * 1.5);
      g += `<path d="${path(Pc, X, Y)}" fill="none" stroke="var(--ha)" stroke-width="2"/>` + Pc.map((p, i) => `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="${i ? 3 : 6}" fill="${i ? 'var(--ha)' : 'var(--ink)'}"/>`).join('');
      g += `<text class="lb" x="${S - 6}" y="${S / 2 + 18}" text-anchor="end">w₁ (${L('büyük birimli feature', 'big-unit feature')})</text><text class="lb" x="${S / 2 + 6}" y="14">w₂</text>`;
      svg.innerHTML = g;
      const fl = f(...P.at(-1));
      q('it').textContent = hit; q('l').textContent = Number.isFinite(fl) && fl < 1e6 ? fmt(fl, 3) : '∞';
      q('t').innerHTML = v.lr > 1 ? L('Learning rate güvenli sınırı aştı: dik yönde (w₁) her adım daha da uzağa fırlıyor.', 'The learning rate is past the safe limit: in the steep direction (w₁) each step overshoots further.')
        : a === 1 ? L('Kase artık yuvarlak: gradient doğrudan merkezi gösteriyor ve iniş dümdüz. Feature scaling\'in bütün sırrı bu.', 'The bowl is round now: the gradient points straight at the centre and the descent is a straight line. That is the whole secret of feature scaling.')
        : L(`Ölçek farkı ${a}: dik yönde zikzak, düz yönde sürünme. Hedefe ${hit} adımda ulaşıyor; a = 1 iken bu sayı çok daha az.`, `Scale gap ${a}: zigzag in the steep direction, crawling in the flat one. It reaches the target in ${hit} steps; with a = 1 that number is far smaller.`);
    };
    const W = wire(el, C, p, draw);
    el.addEventListener('click', e => { if (e.target.closest('[data-s]')) W.set('k', 1); });
  }
};

// Gerçek hayat: gradient descent ile ev fiyatına doğru uydurmak
FIGS.fitline = el => {
  const D = [[60, 2.1], [75, 2.6], [90, 3.0], [110, 3.9], [130, 4.3], [150, 5.2], [85, 3.1], [120, 4.0]]; // m², milyon TL
  const xs = D.map(d => (d[0] - 100) / 30); // standardize
  let b0 = 0, b1 = 0, it = 0, hist = [];
  const loss = () => D.reduce((s, d, i) => s + (b0 + b1 * xs[i] - d[1]) ** 2, 0) / D.length;
  hist.push(loss());
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Gerçek hayatta', 'In real life')}</span><h3>${L('Gradient descent bir doğruyu nasıl "öğrenir"?', 'How gradient descent "learns" a line')}</h3>
  <p class="lead">${L('Noktalar evler: m² ve milyon TL fiyat. Model fiyat = b₀ + b₁·m². Başta ikisi de 0, yani doğru yerde yatıyor. Her adımda iki parametre loss\'un (MSE) gradient\'ine göre biraz düzeltiliyor.', 'The points are homes: m² and price in millions of TL. The model is price = b₀ + b₁·m². Both start at 0, so the line lies flat on the floor. Each step nudges the two parameters along the gradient of the loss (MSE).')}</p>
  <div class="btns"><button data-a="1">+1 ${L('adım', 'step')}</button><button data-a="10">+10 ${L('adım', 'steps')}</button><button data-a="0">${L('Baştan', 'Reset')}</button></div>
  <div class="two"><svg class="ch" data-c="a" role="img" aria-label="fitted line"></svg><svg class="ch" data-c="b" role="img" aria-label="loss curve"></svg></div><p class="note" data-k="t"></p></div>`;
  const sa = el.querySelector('[data-c=a]'), sb = el.querySelector('[data-c=b]');
  const draw = () => {
    const G = frame(sa, { x0: 50, x1: 160, y0: 0, y1: 6, h: 230, l: 34, xl: 'm²', yl: L('fiyat (M TL)', 'price (M TL)') });
    const yhat = m => b0 + b1 * (m - 100) / 30;
    sa.innerHTML = G.ax + D.map(d => `<line x1="${G.X(d[0])}" x2="${G.X(d[0])}" y1="${G.Y(d[1])}" y2="${G.Y(Math.max(0, Math.min(6, yhat(d[0]))))}" stroke="var(--ha)" stroke-opacity=".5" stroke-dasharray="3 3"/><circle cx="${G.X(d[0])}" cy="${G.Y(d[1])}" r="5" fill="var(--ink)"/>`).join('') + `<line x1="${G.X(50)}" y1="${G.Y(Math.max(-1, yhat(50)))}" x2="${G.X(160)}" y2="${G.Y(Math.min(7, yhat(160)))}" stroke="var(--h0)" stroke-width="3"/>`;
    const H = frame(sb, { x0: 0, x1: Math.max(20, hist.length - 1), y0: 0, y1: Math.ceil(hist[0]), h: 230, l: 34, xl: L('adım', 'step'), yl: 'MSE' });
    sb.innerHTML = H.ax + `<path d="${path(hist.map((l, i) => [i, l]), H.X, H.Y)}" fill="none" stroke="var(--ha)" stroke-width="2.5"/>`;
    el.querySelector('[data-k=t]').innerHTML = L(`Adım ${it}: b₀ = ${fmt(b0, 2)}, b₁ = ${fmt(b1, 2)}, MSE = <b>${fmt(hist.at(-1), 3)}</b>. `, `Step ${it}: b₀ = ${fmt(b0, 2)}, b₁ = ${fmt(b1, 2)}, MSE = <b>${fmt(hist.at(-1), 3)}</b>. `) + (it === 0 ? L('Pembe kesikli çizgiler hatalar (residual). Loss, bunların karelerinin ortalaması.', 'The dashed pink lines are the errors (residuals). The loss is the mean of their squares.') : hist.at(-1) < 0.03 ? L('Doğru oturdu. Model, 30 m² daha büyük bir evin yaklaşık ' + fmt(b1, 2) + ' milyon TL daha pahalı olduğunu öğrendi.', 'The line has settled. The model has learned that a home 30 m² bigger costs about ' + fmt(b1, 2) + ' million TL more.') : L('Her adımda doğru noktalara biraz daha yaklaşıyor; loss hızla, sonra yavaşça düşüyor.', 'Each step moves the line a little closer to the points; the loss drops fast, then slowly.'));
  };
  el.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a == null) return;
    if (a === '0') { b0 = b1 = it = 0; hist = [loss()]; }
    for (let s = 0; s < +a; s++) { let g0 = 0, g1 = 0; D.forEach((d, i) => { const r = b0 + b1 * xs[i] - d[1]; g0 += 2 * r / D.length; g1 += 2 * r * xs[i] / D.length; }); b0 -= 0.2 * g0; b1 -= 0.2 * g1; it++; hist.push(loss()); }
    draw(); });
  new ResizeObserver(draw).observe(el);
};

// ---------- SGD, momentum, Adam ----------
// Isı haritası + contour çizen yardımcı (R: yarı genişlik, S: piksel)
function heatContour(F, R, S, X, Y, levels = 12, warp = t => t) {
  const n = 50, c = S / n, vals = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) vals.push(F(-R + (j + .5) * 2 * R / n, R - (i + .5) * 2 * R / n));
  const lo = Math.min(...vals), hi = Math.max(...vals);
  let bg = '<g shape-rendering="crispEdges">' + vals.map((v, i) => { const t = warp((v - lo) / (hi - lo)); return `<rect x="${(i % n) * c}" y="${Math.floor(i / n) * c}" width="${c + .5}" height="${c + .5}" fill="hsl(222,${45 - 25 * t}%,${30 + 65 * t}%)"/>`; }).join('') + '</g>';
  const m = 60, h = 2 * R / m, Z = []; for (let i = 0; i <= m; i++) { Z.push([]); for (let j = 0; j <= m; j++) Z[i].push(F(-R + j * h, -R + i * h)); }
  for (let lv = 1; lv < levels; lv++) { const z = lo + (hi - lo) * (lv / levels) ** 2; let d = '';
    for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) { const a = Z[i][j], b = Z[i][j + 1], cc = Z[i + 1][j + 1], dd = Z[i + 1][j], P = [];
      const e = (v1, v2, x1, y1, x2, y2) => { if ((v1 - z) * (v2 - z) < 0) { const t = (z - v1) / (v2 - v1); P.push([x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]); } };
      const x0 = -R + j * h, y0 = -R + i * h; e(a, b, x0, y0, x0 + h, y0); e(b, cc, x0 + h, y0, x0 + h, y0 + h); e(cc, dd, x0 + h, y0 + h, x0, y0 + h); e(dd, a, x0, y0 + h, x0, y0);
      if (P.length >= 2) d += `M${X(P[0][0]).toFixed(1)},${Y(P[0][1]).toFixed(1)}L${X(P[1][0]).toFixed(1)},${Y(P[1][1]).toFixed(1)}`; }
    bg += `<path d="${d}" stroke="#fff" stroke-opacity=".5" stroke-width="1" fill="none"/>`; }
  return bg;
}

SIMS.optrace = {
  get title() { return L('Optimizer yarışı: SGD, Momentum, RMSProp, Adam', 'Optimizer race: SGD, Momentum, RMSProp, Adam'); },
  mount(el) {
    const PI2 = 2 * Math.PI;
    const T = {
      v: { f: (x, y) => 0.08 * x * x + 2 * y * y, g: (x, y) => [0.16 * x, 4 * y], s: [-4.5, 1.4], R: 5, n: L('Dar vadi (ravine)', 'Narrow valley (ravine)') },
      s: { f: (x, y) => x ** 4 / 4 - x * x / 2 + y * y, g: (x, y) => [x ** 3 - x, 2 * y], s: [0.02, 1.8], R: 2, n: L('Eyer + iki çukur', 'Saddle + two valleys') },
      rb: { f: (x, y) => (1 - x) ** 2 + 100 * (y - x * x) ** 2, g: (x, y) => [-2 * (1 - x) - 400 * x * (y - x * x), 200 * (y - x * x)], s: [-1.2, 1], R: 2.2, gs: 0.0012, as: 0.15, N: 400, w: t => Math.pow(t, 0.25), n: 'Rosenbrock',
        d: L('<b>Rosenbrock (muz fonksiyonu):</b> minimum (1, 1)\'de, değeri 0. Vadiyi bulmak kolay ama vadinin tabanı kavisli ve neredeyse düz; dibe yürümek zor. Düz SGD dik duvarlar yüzünden çok küçük learning rate\'e mahkûm ve sürünüyor.', '<b>Rosenbrock (the banana function):</b> minimum at (1, 1) with value 0. Finding the valley is easy, but its floor is curved and almost flat, so walking to the bottom is hard. Plain SGD is stuck with a tiny learning rate because of the steep walls, and crawls.') },
      hb: { f: (x, y) => (x * x + y - 11) ** 2 + (x + y * y - 7) ** 2, g: (x, y) => [4 * x * (x * x + y - 11) + 2 * (x + y * y - 7), 2 * (x * x + y - 11) + 4 * y * (x + y * y - 7)], s: [-0.2, -0.6], R: 5, gs: 0.02, as: 0.5, N: 200, w: t => Math.pow(t, 0.35), n: 'Himmelblau',
        d: L('<b>Himmelblau:</b> değeri 0 olan <b>dört</b> eşit minimumu var, örneğin (3, 2). Hangisine düşeceğin başlangıca ve optimizer\'a bağlı: aynı noktadan çıkan optimizer\'lar farklı çukurlara gidebilir.', '<b>Himmelblau:</b> it has <b>four</b> equal minima with value 0, for example (3, 2). Which one you land in depends on the start and the optimizer: optimizers leaving the same point can end up in different pits.') },
      be: { f: (x, y) => (1.5 - x + x * y) ** 2 + (2.25 - x + x * y * y) ** 2 + (2.625 - x + x * y ** 3) ** 2,
        g: (x, y) => { const a1 = 1.5 - x + x * y, a2 = 2.25 - x + x * y * y, a3 = 2.625 - x + x * y ** 3; return [2 * a1 * (y - 1) + 2 * a2 * (y * y - 1) + 2 * a3 * (y ** 3 - 1), 2 * a1 * x + 4 * a2 * x * y + 6 * a3 * x * y * y]; },
        s: [0.7, 1.4], R: 4.5, gs: 0.01, as: 0.3, N: 400, w: t => Math.pow(t, 0.15), n: 'Beale',
        d: L('<b>Beale:</b> minimum (3, 0.5)\'te, değeri 0. Köşelerde duvarlar inanılmaz dik, ortada ise geniş ve düz bir plato var. Gradient\'in büyüklüğü bölgeden bölgeye binlerce kat değiştiği için tek bir learning rate seçmek neredeyse imkânsız; adaptive optimizer\'ların avantajı burada belirgin.', '<b>Beale:</b> minimum at (3, 0.5) with value 0. The walls at the corners are incredibly steep while the middle is a wide flat plateau. The gradient size changes thousands of times between regions, so a single learning rate barely works; the advantage of adaptive optimizers shows here.') },
      ra: { f: (x, y) => 20 + x * x - 10 * Math.cos(PI2 * x) + y * y - 10 * Math.cos(PI2 * y), g: (x, y) => [2 * x + 10 * PI2 * Math.sin(PI2 * x), 2 * y + 10 * PI2 * Math.sin(PI2 * y)], s: [3.3, -2.7], R: 5.12, gs: 0.006, as: 0.5, N: 200, w: t => t, n: 'Rastrigin',
        d: L('<b>Rastrigin:</b> yumurta kolisi gibi, yüzlerce local minimum\'u olan bir yüzey. Gerçek minimum (0, 0)\'da. Gradient tabanlı optimizer\'ların hepsi en yakın küçük çukura düşüp kalır. Bu tür yüzeyler için genetic algorithm, simulated annealing gibi metaheuristic\'ler ya da çok sayıda farklı başlangıç kullanılır.', '<b>Rastrigin:</b> like an egg carton, a surface with hundreds of local minima. The true minimum is at (0, 0). Every gradient-based optimizer drops into the nearest small pit and stays. For surfaces like this, metaheuristics such as genetic algorithms or simulated annealing, or many different starting points, are used.') },
      ak: { f: (x, y) => -20 * Math.exp(-0.2 * Math.sqrt(0.5 * (x * x + y * y))) - Math.exp(0.5 * (Math.cos(PI2 * x) + Math.cos(PI2 * y))) + Math.E + 20,
        g: (x, y) => { const r = Math.sqrt(0.5 * (x * x + y * y)) || 1e-9, e1 = Math.exp(-0.2 * r), e2 = Math.exp(0.5 * (Math.cos(PI2 * x) + Math.cos(PI2 * y))); return [e1 * x / r + Math.PI * Math.sin(PI2 * x) * e2, e1 * y / r + Math.PI * Math.sin(PI2 * y) * e2]; },
        s: [2.6, -2.2], R: 4, gs: 0.05, as: 0.5, N: 200, w: t => t, n: 'Ackley',
        d: L('<b>Ackley:</b> dışarıda neredeyse düz ve dalgalı bir ova, ortada (0, 0)\'da derin tek bir kuyu. Uzaktan bakınca gradient çok küçük ve her yönü gösteren dalgalarla dolu; kuyuyu "hissetmek" zor. Momentum, dalgaların üzerinden geçerek merkeze ulaşma şansını artırır.', '<b>Ackley:</b> an almost flat, rippled plain outside with a single deep well at (0, 0) in the middle. From far away the gradient is tiny and full of ripples pointing every which way, so the well is hard to "feel". Momentum improves the chance of riding over the ripples to the centre.') },
    };
    const O = [['sgd', 'SGD', '#e0115f'], ['mom', 'Momentum', '#f2a900'], ['rms', 'RMSProp', '#16a34a'], ['adam', 'Adam', '#ffffff']];
    const p = 'o' + (uid++) + '_';
    const C = [{ id: 'lr', label: 'learning rate η', min: 0.01, max: 0.45, step: 0.01, val: 0.4, f: x => fmt(x, 2) },
      { id: 'nz', label: L('gradient gürültüsü (küçük batch = çok gürültü)', 'gradient noise (small batch = lots of noise)'), min: 0, max: 2, step: 0.1, val: 0.4, f: x => fmt(x, 1) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Dört optimizer aynı noktadan aynı araziye bırakılıyor. <b>Yarış</b>\'a bas ve izle. Gürültü, mini-batch\'ten gelen tahmin hatasını taklit ediyor.', 'Four optimizers are dropped at the same point on the same terrain. Press <b>Race</b> and watch. The noise mimics the estimation error that comes from mini-batches.')}</p>
<div class="sg"><div class="ctl"><label><span>${L('Arazi', 'Terrain')}</span><select data-k="tr">${Object.entries(T).map(([k, o]) => `<option value="${k}">${o.n}</option>`).join('')}</select></label>
 ${controls(C, p)}
 <div class="btns"><button data-r="1">▶ ${L('Yarış', 'Race')}</button></div>
 <div class="kp" style="grid-template-columns:1fr 1fr">${O.map(o => `<div><b data-k="${o[0]}" style="color:${o[2] === '#ffffff' ? 'var(--band)' : o[2]}"></b><span>${o[1]} loss</span></div>`).join('')}</div>
 <p class="note" data-k="t"></p></div><svg data-c="pl" style="width:100%;max-width:440px;display:block;margin:auto" role="img" aria-label="optimizer paths"></svg></div>`;
    const svg = el.querySelector('svg'), q = k => el.querySelector(`[data-k=${k}]`), S = 400;
    svg.setAttribute('viewBox', `0 0 ${S} ${S}`);
    let tr = 'v', bg = '', paths = {}, anim = 0, X, Y;
    const setT = () => { const R = T[tr].R, k = S / (2 * R); X = x => S / 2 + x * k; Y = y => S / 2 - y * k; bg = heatContour(T[tr].f, R, S, X, Y, 12, T[tr].w || (t => Math.sqrt(t))); };
    const run = v => {
      const t = T[tr], N = t.N || 150, gs = t.gs || 1, as = t.as || 1, out = {};
      let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      const nrm = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
      const noise = Array.from({ length: N }, () => [nrm(), nrm()]);
      for (const [id] of O) {
        let w = t.s.slice(), m = [0, 0], s2 = [0, 0]; const P = [w.slice()];
        for (let i = 0; i < N; i++) {
          const g0 = t.g(...w), ns = t.gs ? Math.sqrt(1 / t.gs) * 0.1 : 0.5, g = [g0[0] + v.nz * noise[i][0] * ns, g0[1] + v.nz * noise[i][1] * ns];
          if (id === 'sgd') w = [w[0] - v.lr * gs * g[0], w[1] - v.lr * gs * g[1]];
          else if (id === 'mom') { m = [0.9 * m[0] + g[0], 0.9 * m[1] + g[1]]; w = [w[0] - v.lr * 0.3 * gs * m[0], w[1] - v.lr * 0.3 * gs * m[1]]; }
          else if (id === 'rms') { s2 = s2.map((s, j) => 0.9 * s + 0.1 * g[j] ** 2); w = w.map((x, j) => x - v.lr * 0.4 * as * g[j] / (Math.sqrt(s2[j]) + 1e-8)); }
          else { m = m.map((a, j) => 0.9 * a + 0.1 * g[j]); s2 = s2.map((s, j) => 0.999 * s + 0.001 * g[j] ** 2); const mh = m.map(a => a / (1 - 0.9 ** (i + 1))), sh = s2.map(s => s / (1 - 0.999 ** (i + 1))); w = w.map((x, j) => x - v.lr * 0.4 * as * mh[j] / (Math.sqrt(sh[j]) + 1e-8)); }
          w = w.map(x => Math.max(-t.R * 3, Math.min(t.R * 3, x))); P.push(w.slice());
        }
        out[id] = P;
      }
      return out;
    };
    const draw = (v, upto = T[tr].N || 150) => {
      let g = bg;
      for (const [id, , col] of O) { const P = paths[id].slice(0, upto + 1); g += `<path d="${path(P, X, Y)}" fill="none" stroke="${col}" stroke-width="2.2" stroke-opacity=".95"/><circle cx="${X(P.at(-1)[0])}" cy="${Y(P.at(-1)[1])}" r="5.5" fill="${col}" stroke="#0b1f4b" stroke-width="1.5"/>`; }
      g += `<circle cx="${X(T[tr].s[0])}" cy="${Y(T[tr].s[1])}" r="7" fill="none" stroke="#fff" stroke-width="2.5"/>`;
      svg.innerHTML = g;
      for (const [id] of O) { const w = paths[id][Math.min(upto, paths[id].length - 1)]; q(id).textContent = fmt(T[tr].f(...w), 3); }
      q('t').innerHTML = T[tr].d ? T[tr].d : tr === 'v' ? L('Dar vadide düz SGD dik duvarlar arasında sekiyor ve vadi boyunca yavaş ilerliyor. Momentum hız biriktirip vadi boyunca kayıyor. RMSProp ve Adam her parametrenin adımını kendi gradient büyüklüğüne bölüyor; dik ve düz yön eşitleniyor.', 'In the narrow valley plain SGD bounces between the steep walls and creeps along the floor. Momentum builds up speed and slides down the valley. RMSProp and Adam divide each parameter\'s step by its own gradient size, which evens out the steep and flat directions.')
        : L('Başlangıç bir eyer noktasının (0, 0) hemen yanında. Orada gradient neredeyse sıfır; düz SGD gürültü olmadan saatlerce takılabilir. Gürültüyü 0 yapıp dene. Momentum ve Adam küçük eğimi büyütüp eyerden kaçıyor. Deep learning\'de asıl engel çoğu zaman local minimum değil, bu tür eyerler ve düzlüklerdir.', 'The start is right next to a saddle point at (0, 0). The gradient is almost zero there; without noise plain SGD can sit there for ages. Try setting the noise to 0. Momentum and Adam amplify the tiny slope and escape the saddle. In deep learning the real obstacle is usually not local minima but saddles and plateaus like this.');
    };
    setT();
    const W = wire(el, C, p, v => { paths = run(v); draw(v); });
    q('tr').addEventListener('change', e => { tr = e.target.value; setT(); paths = run(W.read()); draw(W.read()); });
    el.addEventListener('click', e => { if (!e.target.closest('[data-r]')) return; cancelAnimationFrame(anim); const v = W.read(), t0 = performance.now();
      const step = now => { const f = Math.min(1, (now - t0) / 3500); draw(v, Math.round((T[tr].N || 150) * f)); if (f < 1 && el.isConnected) anim = requestAnimationFrame(step); }; anim = requestAnimationFrame(step); });
    setT(); paths = run(W.read()); draw(W.read());
  }
};

// Gerçek hayat: mini-batch = anket. Küçük örneklem gürültülü ama ucuz.
FIGS.batch = el => {
  const N = 2000, xs = Array.from({ length: N }, () => randn()), ys = xs.map(x => 2 * x + 1 + randn() * 1.5);
  const trueG = (w, b) => { let g = 0; for (let i = 0; i < N; i++) g += 2 * (w * xs[i] + b - ys[i]) * xs[i]; return g / N; };
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Gerçek hayatta', 'In real life')}</span><h3>${L('Mini-batch: çorbayı kaşıkla tatmak', 'Mini-batch: tasting the soup with a spoon')}</h3>
  <p class="lead">${L('Gerçek gradient için 2.000 satırın hepsine bakmak gerekiyor. Mini-batch yalnızca rastgele birkaç satıra bakıp tahmin ediyor. Batch size\'ı değiştir: her nokta bir mini-batch\'in gradient tahmini, kesikli çizgi gerçek değer.', 'The true gradient needs all 2,000 rows. A mini-batch looks at a few random rows and estimates it. Change the batch size: each dot is one mini-batch\'s gradient estimate; the dashed line is the true value.')}</p>
  <div class="sg"><div class="ctl"><label><span>batch size</span><output data-k="bo"></output><input type="range" min="0" max="7" step="1" value="2" data-k="b"></label>
  <div class="kp" style="grid-template-columns:1fr 1fr"><div><b data-k="sd"></b><span>${L('tahminin std. sapması', 'std. dev. of the estimate')}</span></div><div><b data-k="ep"></b><span>${L('1 epoch\'taki adım sayısı', 'steps per epoch')}</span></div></div>
  <p class="note" data-k="t"></p></div><svg class="ch" role="img" aria-label="gradient estimates"></svg></div></div>`;
  const B = [1, 4, 16, 32, 64, 256, 1024, 2000], q = k => el.querySelector(`[data-k=${k}]`), svg = el.querySelector('svg');
  const draw = () => {
    const bs = B[+q('b').value], w = 0, b = 0, tg = trueG(w, b), est = [];
    for (let r = 0; r < 40; r++) { let g = 0; for (let i = 0; i < bs; i++) { const j = bs === N ? i : Math.floor(Math.random() * N); g += 2 * (w * xs[j] + b - ys[j]) * xs[j]; } est.push(g / bs); }
    const mu = est.reduce((a, v) => a + v, 0) / est.length, sd = Math.sqrt(est.reduce((a, v) => a + (v - mu) ** 2, 0) / est.length);
    const F = frame(svg, { x0: 0, x1: 41, y0: tg - 12, y1: tg + 12, h: 210, l: 40, xl: L('tekrar', 'draw'), yl: L('gradient tahmini', 'gradient estimate'), tf: v => fmt(v, 0) });
    svg.innerHTML = F.ax + `<line x1="${F.X(0)}" x2="${F.X(41)}" y1="${F.Y(tg)}" y2="${F.Y(tg)}" stroke="var(--ink)" stroke-dasharray="6 4" stroke-width="2"/>` + est.map((v, i) => `<circle cx="${F.X(i + 1)}" cy="${F.Y(Math.max(tg - 12, Math.min(tg + 12, v)))}" r="4.5" fill="var(--h0)"/>`).join('');
    q('bo').textContent = bs; q('sd').textContent = fmt(sd, 2); q('ep').textContent = fmt(Math.ceil(N / bs), 0);
    q('t').innerHTML = bs === 1 ? L('Tek satır: tahmin çok gürültülü ama her adım çok ucuz. Bu saf SGD.', 'A single row: the estimate is very noisy, but each step is very cheap. This is pure SGD.')
      : bs === N ? L('Bütün data: gürültü yok ama her adım pahalı (full-batch gradient descent).', 'All the data: no noise, but each step is expensive (full-batch gradient descent).')
      : L(`Batch size 4 katına çıkınca gürültü sadece yarıya iner (√n kuralı). Bu yüzden pratikte 32 ile 512 arası batch\'ler en iyi dengeyi verir.`, `Quadrupling the batch size only halves the noise (the √n rule). That is why batches of 32 to 512 give the best balance in practice.`);
  };
  el.addEventListener('input', draw); draw();
};

// ---------- Second-order: Newton, BFGS ----------
SIMS.newton1d = {
  get title() { return L('Newton: eğriliği de bilen adım', 'Newton: a step that also knows the curvature'); },
  mount(el) {
    const FN = {
      a: { f: x => Math.exp(0.6 * x) - 1.5 * x, d: x => 0.6 * Math.exp(0.6 * x) - 1.5, dd: x => 0.36 * Math.exp(0.6 * x), x0: -3, x1: 4, s: 0.3, n: L('Asimetrik kase', 'Lopsided bowl') },
      q: { f: x => 0.5 * (x - 1) ** 2 + 1, d: x => x - 1, dd: () => 1, x0: -3, x1: 4, s: -2.5, n: L('Tam parabol', 'A perfect parabola') },
      w: { f: x => 0.1 * x ** 4 - x * x + 0.5 * x + 4, d: x => 0.4 * x ** 3 - 2 * x + 0.5, dd: x => 1.2 * x * x - 2, x0: -3.6, x1: 3.6, s: 0.6, n: L('İki çukur (dikkat!)', 'Two valleys (careful!)') },
    };
    let fn = 'a', xN, xG, k = 0;
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Gradient descent sadece eğimi bilir ve küçük bir adım atar. Newton bulunduğu noktada eğriye bir <b>parabol</b> oturtur (mavi kesikli) ve tek hamlede o parabolün dibine zıplar. Adım adım ilerlet ve ikisini karşılaştır.', 'Gradient descent only knows the slope and takes a small step. Newton fits a <b>parabola</b> to the curve at the current point (dashed blue) and jumps straight to that parabola\'s bottom. Step forward and compare the two.')}</p>
<div class="sg"><div class="ctl"><label><span>${L('Fonksiyon', 'Function')}</span><select data-k="fn">${Object.entries(FN).map(([k2, o]) => `<option value="${k2}">${o.n}</option>`).join('')}</select></label>
 <div class="btns"><button data-a="1">+1 ${L('adım', 'step')}</button><button data-a="0">${L('Baştan', 'Reset')}</button></div>
 <div class="kp" style="grid-template-columns:1fr 1fr"><div><b data-k="n" style="color:var(--h0)"></b><span>Newton |f′|</span></div><div><b data-k="g" style="color:var(--ha)"></b><span>GD (η = 0,3) |f′|</span></div></div>
 <p class="note" data-k="t"></p></div><svg class="ch" role="img" aria-label="newton steps"></svg></div>`;
    const svg = el.querySelector('svg'), q = k2 => el.querySelector(`[data-k=${k2}]`);
    const reset = () => { xN = xG = FN[fn].s; k = 0; };
    const draw = () => {
      const F = FN[fn], pts = curve(F.f, F.x0, F.x1, 200), ys = pts.map(p => p[1]), lo = Math.min(...ys), hi = Math.max(...ys);
      const G = frame(svg, { x0: F.x0, x1: F.x1, y0: lo - 1, y1: hi, h: 290, l: 36 });
      const c = F.dd(xN), par = curve(x => F.f(xN) + F.d(xN) * (x - xN) + 0.5 * c * (x - xN) ** 2, F.x0, F.x1, 120).filter(p => p[1] >= lo - 1 && p[1] <= hi);
      svg.innerHTML = `<defs><clipPath id="nc${uid}"><rect x="${G.L}" y="${G.T}" width="${G.W - G.L - G.R}" height="${G.H - G.T - G.B}"/></clipPath></defs>` + G.ax + `<path d="${path(pts, G.X, G.Y)}" fill="none" stroke="var(--ink)" stroke-width="3"/><path d="${path(par, G.X, G.Y)}" fill="none" stroke="var(--h0)" stroke-width="2" stroke-dasharray="6 4"/>`
        + (xG >= F.x0 && xG <= F.x1 ? `<circle cx="${G.X(xG)}" cy="${G.Y(F.f(xG))}" r="7" fill="var(--ha)"/>` : '') + (xN >= F.x0 && xN <= F.x1 ? `<circle cx="${G.X(xN)}" cy="${G.Y(F.f(xN))}" r="7" fill="none" stroke="var(--h0)" stroke-width="3"/>` : '');
      q('n').textContent = fmt(Math.abs(F.d(xN)), 4); q('g').textContent = fmt(Math.abs(F.d(xG)), 4);
      q('t').innerHTML = c <= 0 ? L('<b>Dikkat:</b> burada eğrilik negatif (f″ < 0), oturtulan "parabol" ters dönmüş. Newton onun <b>tepesine</b> zıplıyor, yani minimum yerine maksimuma gidiyor. Çözüm: Hessian positive definite değilse adımı düzelt (damping) ya da line search kullan.', '<b>Careful:</b> the curvature here is negative (f″ < 0), so the fitted "parabola" is upside down. Newton jumps to its <b>top</b>, heading for a maximum instead of a minimum. The fix: when the Hessian is not positive definite, correct the step (damping) or use a line search.')
        : fn === 'q' && k >= 1 ? L('Fonksiyon zaten bir parabol olduğu için Newton <b>tek adımda</b> tam dibe indi. Gradient descent hâlâ yolda.', 'Because the function is already a parabola, Newton reached the exact bottom <b>in one step</b>. Gradient descent is still on its way.')
        : k ? L(`${k}. adım. Newton\'da |f′| her adımda kabaca kendi karesi kadar küçülüyor (quadratic convergence): 0,1 → 0,01 → 0,0001.`, `Step ${k}. With Newton, |f′| shrinks roughly to its own square each step (quadratic convergence): 0.1 → 0.01 → 0.0001.`) : L('İçi boş mavi daire Newton, pembe nokta gradient descent. İkisi de aynı yerden başlıyor.', 'The hollow blue circle is Newton, the pink dot is gradient descent. Both start at the same place.');
    };
    el.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a == null) return; const F = FN[fn];
      if (a === '0') reset(); else { xN = xN - F.d(xN) / F.dd(xN); xG = xG - 0.3 * F.d(xG); k++; } draw(); });
    q('fn').addEventListener('change', e => { fn = e.target.value; reset(); draw(); });
    reset(); new ResizeObserver(draw).observe(el);
  }
};

// Rosenbrock "muz" vadisi: GD vs Newton vs BFGS (backtracking line search ile)
SIMS.banana = {
  get title() { return L('Muz vadisi: gradient descent, Newton, BFGS', 'The banana valley: gradient descent, Newton, BFGS'); },
  mount(el) {
    const f = (x, y) => (1 - x) ** 2 + 10 * (y - x * x) ** 2, g = (x, y) => [-2 * (1 - x) - 40 * x * (y - x * x), 20 * (y - x * x)];
    const H = (x, y) => [[2 - 40 * (y - x * x) + 80 * x * x, -40 * x], [-40 * x, 20]];
    const R = 2, S = 400, k = S / (2 * R), X = x => S / 2 + x * k, Y = y => S / 2 - (y - 1) * k; // center (0,1)
    const start = [-1.5, 2.2];
    const ls = (w, d, gr) => { let t = 1; const f0 = f(...w), gd = gr[0] * d[0] + gr[1] * d[1]; while (f(w[0] + t * d[0], w[1] + t * d[1]) > f0 + 1e-4 * t * gd && t > 1e-8) t *= 0.5; return t; };
    const runs = () => {
      const out = {};
      let w = start.slice(), P = [w.slice()];
      for (let i = 0; i < 300; i++) { const gr = g(...w); w = [w[0] - 0.012 * gr[0], w[1] - 0.012 * gr[1]]; P.push(w.slice()); }
      out.gd = P;
      w = start.slice(); P = [w.slice()];
      for (let i = 0; i < 30; i++) { const gr = g(...w), h = H(...w), det = h[0][0] * h[1][1] - h[0][1] * h[1][0]; let d = [-(h[1][1] * gr[0] - h[0][1] * gr[1]) / det, -(-h[1][0] * gr[0] + h[0][0] * gr[1]) / det];
        if (d[0] * gr[0] + d[1] * gr[1] > 0 || det <= 0) d = [-gr[0], -gr[1]]; const t = ls(w, d, gr); w = [w[0] + t * d[0], w[1] + t * d[1]]; P.push(w.slice()); if (Math.hypot(...g(...w)) < 1e-6) break; }
      out.nt = P;
      w = start.slice(); P = [w.slice()]; let B = [[1, 0], [0, 1]], gr = g(...w); // B: inverse Hessian approx
      for (let i = 0; i < 60; i++) { const d = [-(B[0][0] * gr[0] + B[0][1] * gr[1]), -(B[1][0] * gr[0] + B[1][1] * gr[1])], t = ls(w, d, gr), s = [t * d[0], t * d[1]];
        const wn = [w[0] + s[0], w[1] + s[1]], gn = g(...wn), yv = [gn[0] - gr[0], gn[1] - gr[1]], sy = s[0] * yv[0] + s[1] * yv[1];
        if (sy > 1e-12) { const r = 1 / sy, By = [B[0][0] * yv[0] + B[0][1] * yv[1], B[1][0] * yv[0] + B[1][1] * yv[1]], yBy = yv[0] * By[0] + yv[1] * By[1];
          B = [[B[0][0] + (sy + yBy) * r * r * s[0] * s[0] - r * (By[0] * s[0] + s[0] * By[0]), B[0][1] + (sy + yBy) * r * r * s[0] * s[1] - r * (By[0] * s[1] + s[0] * By[1])],
               [B[1][0] + (sy + yBy) * r * r * s[1] * s[0] - r * (By[1] * s[0] + s[1] * By[0]), B[1][1] + (sy + yBy) * r * r * s[1] * s[1] - r * (By[1] * s[1] + s[1] * By[1])]]; }
        w = wn; gr = gn; P.push(w.slice()); if (Math.hypot(...gr) < 1e-6) break; }
      out.bf = P;
      return out;
    };
    const O = [['gd', 'Gradient descent', 'var(--ha)'], ['nt', 'Newton', '#f2a900'], ['bf', 'BFGS', '#ffffff']];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Bu, optimizer\'ları test etmek için kullanılan klasik bir arazi: dar, kıvrımlı bir muz şeklinde vadi. Minimum (1, 1)\'de. Slider ile adım sayısını ilerlet.', 'This is a classic terrain for testing optimizers: a narrow, curved, banana-shaped valley. The minimum is at (1, 1). Move the slider to advance the steps.')}</p>
<div class="sg"><div class="ctl"><label><span>${L('adım', 'step')}</span><output data-k="io"></output><input type="range" min="0" max="60" step="1" value="60" data-k="i"></label>
 <div class="kp" style="grid-template-columns:1fr">${O.map(o => `<div><b data-k="${o[0]}" style="color:${o[2] === '#ffffff' ? 'var(--band)' : o[2]}"></b><span>${o[1]}: ${L('minimuma uzaklık', 'distance to the minimum')}</span></div>`).join('')}</div>
 <p class="note" data-k="t"></p></div><svg data-c="pl" style="width:100%;max-width:440px;display:block;margin:auto" role="img" aria-label="banana valley"></svg></div>`;
    const svg = el.querySelector('svg'), q = k2 => el.querySelector(`[data-k=${k2}]`);
    svg.setAttribute('viewBox', `0 0 ${S} ${S}`);
    const bg = heatContour((x, y) => f(x, y + 1), R, S, x => S / 2 + x * k, y => S / 2 - y * k, 14, t => Math.pow(t, 0.3));
    const P = runs();
    const draw = () => {
      const i = +q('i').value; q('io').textContent = i;
      let s = bg + `<circle cx="${X(1)}" cy="${Y(1)}" r="6" fill="none" stroke="#fff" stroke-width="2"/>`;
      for (const [id, , col] of O) { const pts = P[id].slice(0, i + 1); s += `<path d="${path(pts, X, Y)}" fill="none" stroke="${col}" stroke-width="2.2"/><circle cx="${X(pts.at(-1)[0])}" cy="${Y(pts.at(-1)[1])}" r="5.5" fill="${col}" stroke="#0b1f4b" stroke-width="1.5"/>`;
        const w = P[id][Math.min(i, P[id].length - 1)]; q(id).textContent = fmt(Math.hypot(w[0] - 1, w[1] - 1), 4); }
      svg.innerHTML = s;
      const done = id => P[id].findIndex(w => Math.hypot(w[0] - 1, w[1] - 1) < 1e-3);
      q('t').innerHTML = L(`Newton ${done('nt')} adımda, BFGS ${done('bf')} adımda minimuma (0,001 yakınlığına) ulaşıyor. Gradient descent 60 adımda hâlâ vadinin kıvrımında sürünüyor; ${done('gd') < 0 ? '300 adımda bile varamıyor' : done('gd') + ' adım gerekiyor'}. BFGS Hessian\'ı hiç hesaplamadan, gradient\'lerin değişiminden tahmin ediyor.`, `Newton reaches the minimum (within 0.001) in ${done('nt')} steps and BFGS in ${done('bf')}. Gradient descent is still crawling along the bend after 60 steps; ${done('gd') < 0 ? 'it does not arrive even in 300' : 'it needs ' + done('gd')}. BFGS never computes the Hessian; it estimates it from how the gradients change.`);
    };
    el.addEventListener('input', draw); draw();
  }
};

// Gerçek hayat: hesap makinesi √ nasıl bulur? (Newton-Raphson / Babil yöntemi)
FIGS.sqrt = el => {
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Gerçek hayatta', 'In real life')}</span><h3>${L('Hesap makinesi √ tuşunda ne yapıyor?', 'What a calculator does when you press √')}</h3>
  <p class="lead">${L('√a\'yı bulmak, f(x) = x² − a fonksiyonunun sıfırını bulmaktır. Newton\'un kök bulma versiyonu her adımda tahmini x ← (x + a/x) / 2 ile düzeltiyor. Doğru basamak sayısının her adımda kabaca <b>ikiye katlandığına</b> bak.', 'Finding √a means finding the zero of f(x) = x² − a. Newton\'s root-finding version corrects the guess each step with x ← (x + a/x) / 2. Notice that the number of correct digits roughly <b>doubles</b> each step.')}</p>
  <div class="ctl" style="max-width:320px"><label><span>a</span><input type="number" value="2" min="0.01" step="any" data-k="a"></label><label><span>${L('ilk tahmin', 'first guess')}</span><input type="number" value="1" step="any" data-k="x"></label></div>
  <div class="tbl"><table><thead><tr><th>${L('adım', 'step')}</th><th>${L('tahmin', 'guess')}</th><th>${L('doğru basamak', 'correct digits')}</th></tr></thead><tbody data-k="b"></tbody></table></div></div>`;
  const draw = () => {
    const a = Math.max(1e-6, +el.querySelector('[data-k=a]').value || 2); let x = +el.querySelector('[data-k=x]').value || 1; if (x <= 0) x = 1;
    const tr = Math.sqrt(a), rows = [];
    for (let i = 0; i <= 6; i++) { const err = Math.abs(x - tr) / tr, dig = err === 0 ? 16 : Math.max(0, Math.min(16, Math.floor(-Math.log10(err)))); rows.push(`<tr><td>${i}</td><td><code>${x.toPrecision(16)}</code></td><td><b style="color:var(--h0)">${dig >= 16 ? '16+' : dig}</b> ${'█'.repeat(Math.min(16, dig))}</td></tr>`); x = (x + a / x) / 2; }
    el.querySelector('[data-k=b]').innerHTML = rows.join('');
  };
  el.addEventListener('input', draw); draw();
};

// ---------- Constrained optimization: Lagrange ----------
SIMS.lagrange = {
  get title() { return L('Bütçe kısıtı altında en mutlu sepet', 'The happiest basket within a budget'); },
  mount(el) {
    const p = 'l' + (uid++) + '_';
    const C = [{ id: 'B', label: L('aylık bütçe B (TL)', 'monthly budget B (TL)'), min: 400, max: 1600, step: 50, val: 1000, f: x => fmt(x, 0) },
      { id: 'px', label: L('kahve fiyatı (TL)', 'coffee price (TL)'), min: 20, max: 120, step: 5, val: 50, f: x => fmt(x, 0) },
      { id: 'py', label: L('kitap fiyatı (TL)', 'book price (TL)'), min: 50, max: 400, step: 10, val: 200, f: x => fmt(x, 0) },
      { id: 'a', label: L('kahveye düşkünlük a', 'fondness for coffee a'), min: 0.1, max: 0.9, step: 0.05, val: 0.5, f: x => fmt(x, 2) },
      { id: 't', label: L('sepet: bütçenin kahveye giden payı', 'basket: share of budget on coffee'), min: 0.02, max: 0.98, step: 0.01, val: 0.25, f: x => pct(x, 0) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Bir ayda kahve (x) ve kitap (y) alıyorsun. Mutluluğun U = x<sup>a</sup> · y<sup>1−a</sup>; kıvrık çizgiler eşit mutluluk eğrileri. Bütçe doğrusunun (kırmızı) üstünde kalmak zorundasın. Sepeti doğru boyunca kaydır: en mutlu nokta, bir mutluluk eğrisinin doğruya <b>teğet</b> olduğu yer. Orada iki gradient (pembe ve sarı oklar) aynı yöne bakar.', 'Each month you buy coffee (x) and books (y). Your happiness is U = x<sup>a</sup> · y<sup>1−a</sup>; the curved lines are equal-happiness curves. You must stay on the budget line (red). Slide the basket along the line: the happiest point is where a happiness curve <b>touches</b> the line. There the two gradients (pink and yellow arrows) point the same way.')}</p>
<div class="sg"><div class="ctl">${controls(C, p)}<div class="btns"><button data-o="1">${L('En iyi sepete git', 'Go to the best basket')}</button></div>
 <div class="kp" style="grid-template-columns:1fr 1fr"><div><b data-k="u"></b><span>${L('mutluluk U', 'happiness U')}</span></div><div><b data-k="bk"></b><span>${L('kahve, kitap', 'coffee, books')}</span></div><div><b data-k="lam" style="color:#b37d00"></b><span>λ: ${L('1 TL fazla bütçenin getirisi', 'value of 1 more TL')}</span></div><div><b data-k="ang"></b><span>${L('gradient\'ler arası açı', 'angle between gradients')}</span></div></div>
 <p class="note" data-k="t"></p></div><svg class="ch" role="img" aria-label="budget line and indifference curves"></svg></div>`;
    const svg = el.querySelector('svg'), q = k => el.querySelector(`[data-k=${k}]`);
    const draw = v => {
      const X1 = Math.max(v.B / v.px, 1) * 1.15, Y1 = Math.max(v.B / v.py, 1) * 1.3;
      const G = frame(svg, { x0: 0, x1: X1, y0: 0, y1: Y1, h: 320, l: 40, xl: L('kahve (fincan)', 'coffee (cups)'), yl: L('kitap', 'books') });
      const U = (x, y) => x ** v.a * y ** (1 - v.a);
      const xs = v.t * v.B / v.px, ys = (1 - v.t) * v.B / v.py, u0 = U(xs, ys);
      const xo = v.a * v.B / v.px, yo = (1 - v.a) * v.B / v.py, uo = U(xo, yo), lam = uo / v.B;
      let g = `<defs><clipPath id="${p}c"><rect x="${G.L}" y="${G.T}" width="${G.W - G.L - G.R}" height="${G.H - G.T - G.B}"/></clipPath></defs>` + G.ax + `<g clip-path="url(#${p}c)">`;
      for (const k of [0.4, 0.6, 0.8, 1, 1.2, 1.45]) { const uu = uo * k; g += `<path d="${path(curve(x => (uu / x ** v.a) ** (1 / (1 - v.a)), X1 * 0.01, X1, 160).filter(p2 => p2[1] < Y1 * 2), G.X, G.Y)}" fill="none" stroke="var(--h0)" stroke-opacity="${k === 1 ? .9 : .35}" stroke-width="${k === 1 ? 2 : 1.3}"/>`; }
      g += `<path d="${path(curve(x => (u0 / x ** v.a) ** (1 / (1 - v.a)), X1 * 0.01, X1, 160).filter(p2 => p2[1] < Y1 * 2), G.X, G.Y)}" fill="none" stroke="var(--ha)" stroke-dasharray="5 4" stroke-width="1.6"/>`;
      g += `<line x1="${G.X(0)}" y1="${G.Y(v.B / v.py)}" x2="${G.X(v.B / v.px)}" y2="${G.Y(0)}" stroke="#d62828" stroke-width="3"/>`;
      // gradients in screen space (scaled for visibility)
      const sx = (G.X(1) - G.X(0)), sy = (G.Y(0) - G.Y(1));
      const gu = [v.a * u0 / xs, (1 - v.a) * u0 / ys], gb = [v.px, v.py];
      const ar = (vx, vy, col) => { const dx = vx * sx, dy = -vy * sy, n = Math.hypot(dx, dy), L2 = 46, x0 = G.X(xs), y0 = G.Y(ys), x2 = x0 + dx / n * L2, y2 = y0 + dy / n * L2, a2 = Math.atan2(y2 - y0, x2 - x0);
        return `<line x1="${x0}" y1="${y0}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="3"/><path d="M${x2 + 6 * Math.cos(a2)},${y2 + 6 * Math.sin(a2)}L${x2 + 8 * Math.cos(a2 + 2.5)},${y2 + 8 * Math.sin(a2 + 2.5)}L${x2 + 8 * Math.cos(a2 - 2.5)},${y2 + 8 * Math.sin(a2 - 2.5)}Z" fill="${col}"/>`; };
      g += ar(gu[0], gu[1], 'var(--ha)') + ar(gb[0], gb[1], '#f2a900');
      g += `</g><circle cx="${G.X(xo)}" cy="${G.Y(yo)}" r="6" fill="none" stroke="var(--h0)" stroke-width="2.5"/><circle cx="${G.X(xs)}" cy="${G.Y(ys)}" r="7" fill="var(--ink)"/>`;
      svg.innerHTML = g;
      const c1 = gu[0] * gb[0] + gu[1] * gb[1], ang = Math.acos(Math.min(1, c1 / (Math.hypot(...gu) * Math.hypot(...gb)))) * 180 / Math.PI;
      q('u').textContent = fmt(u0, 2); q('bk').textContent = `${fmt(xs, 1)}${L('; ', ', ')}${fmt(ys, 1)}`; q('lam').textContent = fmt(lam, 4); q('ang').textContent = fmt(ang, 1) + '°';
      q('t').innerHTML = ang < 1 ? L(`<b>En iyi sepet:</b> eğri doğruya teğet, gradient\'ler paralel (∇U = λ∇g). Bütçenin tam <b>${pct(v.a, 0)}</b>\'i kahveye gidiyor, yani düşkünlük oranın kadar. λ = ${fmt(lam, 4)}: bütçe 100 TL artsa mutluluk yaklaşık ${fmt(100 * lam, 2)} artar. Buna <b>shadow price</b> denir.`, `<b>Best basket:</b> the curve touches the line and the gradients are parallel (∇U = λ∇g). Exactly <b>${pct(v.a, 0)}</b> of the budget goes to coffee, the same as your fondness share. λ = ${fmt(lam, 4)}: if the budget rose by 100 TL, happiness would rise by about ${fmt(100 * lam, 2)}. This is called the <b>shadow price</b>.`)
        : L(`Bu sepetin mutluluğu ${fmt(u0, 2)}, en iyisi ${fmt(uo, 2)}. Kesikli pembe eğri doğruyu <b>kesiyor</b>: doğru boyunca ${xs < xo ? 'kahveye' : 'kitaba'} doğru kayarsan daha yüksek bir eğriye çıkabilirsin. Gradient\'ler arasında ${fmt(ang, 0)}° var.`, `This basket's happiness is ${fmt(u0, 2)}; the best is ${fmt(uo, 2)}. The dashed pink curve <b>crosses</b> the line: slide along the line towards ${xs < xo ? 'coffee' : 'books'} and you reach a higher curve. The gradients are ${fmt(ang, 0)}° apart.`);
    };
    const W = wire(el, C, p, draw);
    el.addEventListener('click', e => { if (e.target.closest('[data-o]')) W.set('t', W.read().a); });
  }
};

// Çember üzerinde f: ekstremumlarda ∇f ∥ ∇g
SIMS.lagcircle = {
  get title() { return L('Çember üzerinde gezin: f nerede en büyük, en küçük?', 'Walk around the circle: where is f largest and smallest?'); },
  mount(el) {
    const FN = { a: { f: (x, y) => x * x - y * y, g: (x, y) => [2 * x, -2 * y], n: 'f = x² − y²' }, b: { f: (x, y) => x + y, g: () => [1, 1], n: 'f = x + y' }, c: { f: (x, y) => x * y, g: (x, y) => [y, x], n: 'f = x·y' } };
    const p = 'k' + (uid++) + '_';
    const C = [{ id: 'fn', label: L('Fonksiyon', 'Function'), opts: Object.entries(FN).map(([k, o]) => [k, o.n]), val: 'a' }, { id: 'th', label: L('çember üzerindeki açı θ', 'angle θ on the circle'), min: 0, max: 360, step: 1, val: 30, f: x => x + '°' }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Kısıt: x² + y² = 1 (birim çember). Noktayı çember üzerinde gezdir. Küçük grafik f\'nin çember boyunca nasıl değiştiğini gösteriyor. Tepe ve çukurlarda pembe ok (∇f) ile sarı ok (∇g, çembere dik) aynı doğru üzerine oturur.', 'Constraint: x² + y² = 1 (the unit circle). Move the point around the circle. The small chart shows how f changes along the circle. At the peaks and valleys the pink arrow (∇f) and the yellow arrow (∇g, perpendicular to the circle) line up on the same line.')}</p>
<div class="sg"><div class="ctl">${controls(C, p)}<div class="kp" style="grid-template-columns:1fr 1fr"><div><b data-k="f"></b><span>f(x, y)</span></div><div><b data-k="l"></b><span>λ = ∇f / ∇g</span></div></div><p class="note" data-k="t"></p><svg class="ch" data-c="b" role="img" aria-label="f along the circle"></svg></div>
<svg data-c="a" style="width:100%;max-width:400px;display:block;margin:auto" role="img" aria-label="circle"></svg></div>`;
    const sa = el.querySelector('[data-c=a]'), sb = el.querySelector('[data-c=b]'), q = k => el.querySelector(`[data-k=${k}]`), P = plane(sa, 2, 400);
    const draw = v => {
      const F = FN[v.fn], th = v.th * Math.PI / 180, x = Math.cos(th), y = Math.sin(th), gf = F.g(x, y), gg = [2 * x, 2 * y];
      let g = P.grid; const R2 = 2, n = 44; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const xx = -R2 + (j + .5) * 2 * R2 / n, yy = R2 - (i + .5) * 2 * R2 / n, val = F.f(xx, yy); g += `<rect x="${j * 400 / n}" y="${i * 400 / n}" width="${400 / n + .5}" height="${400 / n + .5}" fill="${val > 0 ? 'var(--ha)' : 'var(--h0)'}" fill-opacity="${Math.min(.35, Math.abs(val) * .12)}" shape-rendering="crispEdges"/>`; }
      g += `<circle cx="${P.X(0)}" cy="${P.Y(0)}" r="${P.k}" fill="none" stroke="var(--ink)" stroke-width="2.5"/>`;
      const nf = Math.hypot(...gf) || 1; g += arrow(P, x + gf[0] / nf * 0.7, y + gf[1] / nf * 0.7, 'var(--ha)', 3.5, x, y) + arrow(P, x + gg[0] / 2 * 0.7, y + gg[1] / 2 * 0.7, '#f2a900', 3.5, x, y);
      g += `<circle cx="${P.X(x)}" cy="${P.Y(y)}" r="7" fill="var(--ink)"/>`;
      sa.innerHTML = g;
      const pts = curve(t => F.f(Math.cos(t * Math.PI / 180), Math.sin(t * Math.PI / 180)), 0, 360, 180), ys = pts.map(q2 => q2[1]), lo = Math.min(...ys), hi = Math.max(...ys);
      const G = frame(sb, { x0: 0, x1: 360, y0: lo - .2, y1: hi + .2, h: 150, l: 36, b: 30, xl: 'θ', tf: t => fmt(t, Math.abs(t) < 10 && t % 1 ? 1 : 0) });
      sb.innerHTML = G.ax + `<path d="${path(pts, G.X, G.Y)}" fill="none" stroke="var(--h0)" stroke-width="2.5"/><circle cx="${G.X(v.th)}" cy="${G.Y(F.f(x, y))}" r="5" fill="var(--ink)"/>`;
      const cr = gf[0] * gg[1] - gf[1] * gg[0], par = Math.abs(cr) / (nf * 2) < 0.02, lam = (gf[0] * gg[0] + gf[1] * gg[1]) / 4;
      q('f').textContent = fmt(F.f(x, y), 3); q('l').textContent = par ? fmt(lam, 2) : '–';
      q('t').innerHTML = par ? L(`<b>Kritik nokta!</b> ∇f = ${fmt(lam, 2)} · ∇g. Burada f ${lam > 0 ? 'çember üzerinde bir <b>maksimum</b>' : lam < 0 ? 'çember üzerinde bir <b>minimum</b>' : 'durağan'}.`, `<b>Critical point!</b> ∇f = ${fmt(lam, 2)} · ∇g. Here f has ${lam > 0 ? 'a <b>maximum</b> on the circle' : lam < 0 ? 'a <b>minimum</b> on the circle' : 'a stationary point'}.`)
        : L('Pembe okun çembere teğet bir bileşeni var: çember boyunca o yöne gidersen f artar. Demek ki burası ekstremum değil.', 'The pink arrow has a component along the circle: moving that way along the circle raises f. So this is not an extremum.');
    };
    wire(el, C, p, draw);
  }
};

// ---------- Linear equation systems ----------
SIMS.linsys = {
  get title() { return L('İki denklem, iki bakış: satır resmi ve sütun resmi', 'Two equations, two views: the row picture and the column picture'); },
  mount(el) {
    const pre = { one: [1, 2, 3, 1, 1, 2], none: [1, 2, 3, 2, 4, 2], inf: [1, 2, 3, 2, 4, 6] };
    const p = 'q' + (uid++) + '_';
    const C = [['a', 'a'], ['b', 'b'], ['e', 'e'], ['c', 'c'], ['d', 'd'], ['f', 'f']].map(([id, lb]) => ({ id, label: lb, min: -4, max: 6, step: 0.5, val: { a: 1, b: 2, e: 3, c: 1, d: 1, f: 2 }[id], f: x => fmt(x, 1) }));
    C.push({ id: 'view', label: L('Görünüm', 'View'), opts: [['row', L('Satır resmi (iki doğru)', 'Row picture (two lines)')], ['col', L('Sütun resmi (sütunları birleştir)', 'Column picture (combine the columns)')]], val: 'row' });
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Sistem: <b>a·x + b·y = e</b> ve <b>c·x + d·y = f</b>. Satır resminde her denklem bir doğru, çözüm kesişim noktası. Sütun resminde soru şu: [a, c] sütununun kaç katı ile [b, d] sütununun kaç katını toplarsam [e, f] hedefine ulaşırım?', 'The system: <b>a·x + b·y = e</b> and <b>c·x + d·y = f</b>. In the row picture each equation is a line and the solution is where they cross. In the column picture the question is: how many of column [a, c] plus how many of column [b, d] reach the target [e, f]?')}</p>
<div class="sg"><div class="ctl"><div class="btns" style="margin:0 0 6px"><button data-m="one">${L('Tek çözüm', 'One solution')}</button><button data-m="none">${L('Çözüm yok', 'No solution')}</button><button data-m="inf">${L('Sonsuz çözüm', 'Infinitely many')}</button></div>
 <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:0 10px">${controls(C.slice(0, 6), p)}</div>${controls(C.slice(6), p)}
 <div class="kp" style="grid-template-columns:1fr 1fr"><div><b data-k="sol"></b><span>${L('çözüm (x, y)', 'solution (x, y)')}</span></div><div><b data-k="det"></b><span>det = ad − bc</span></div></div>
 <p class="note" data-k="t"></p></div><svg data-c="pl" style="width:100%;max-width:440px;display:block;margin:auto" role="img" aria-label="system of equations"></svg></div>`;
    const svg = el.querySelector('svg'), q = k => el.querySelector(`[data-k=${k}]`), P = plane(svg, 6, 400);
    const draw = v => {
      const det = v.a * v.d - v.b * v.c, x = det ? (v.e * v.d - v.b * v.f) / det : NaN, y = det ? (v.a * v.f - v.e * v.c) / det : NaN;
      const consistent = Math.abs(det) > 1e-9 || (Math.abs(v.a * v.f - v.c * v.e) < 1e-9 && Math.abs(v.b * v.f - v.d * v.e) < 1e-9);
      let g = P.grid;
      if (v.view === 'row') {
        const line = (a, b, c2, col) => { if (Math.abs(b) > 1e-9) return `<line x1="${P.X(-7)}" y1="${P.Y((c2 + 7 * a) / b)}" x2="${P.X(7)}" y2="${P.Y((c2 - 7 * a) / b)}" stroke="${col}" stroke-width="3"/>`; if (Math.abs(a) > 1e-9) return `<line x1="${P.X(c2 / a)}" y1="0" x2="${P.X(c2 / a)}" y2="400" stroke="${col}" stroke-width="3"/>`; return ''; };
        g += line(v.a, v.b, v.e, 'var(--h0)') + line(v.c, v.d, v.f, 'var(--ha)');
        if (Number.isFinite(x)) g += `<circle cx="${P.X(x)}" cy="${P.Y(y)}" r="7" fill="#f2a900" stroke="var(--ink)" stroke-width="2"/>`;
        g += lbl(8, 20, L('mavi: 1. denklem', 'blue: equation 1'), 'var(--h0)') + lbl(8, 40, L('pembe: 2. denklem', 'pink: equation 2'), 'var(--ha)');
      } else {
        const c1 = [v.a, v.c], c2 = [v.b, v.d];
        g += arrow(P, v.e, v.f, 'var(--ink)', 2, 0, 0) + `<circle cx="${P.X(v.e)}" cy="${P.Y(v.f)}" r="6" fill="none" stroke="var(--ink)" stroke-width="2.5"/>` + lbl(P.X(v.e) + 8, P.Y(v.f) - 8, L('hedef', 'target'), 'var(--ink)');
        if (Number.isFinite(x)) { const m = [x * c1[0], x * c1[1]]; g += arrow(P, m[0], m[1], 'var(--h0)', 4) + arrow(P, m[0] + y * c2[0], m[1] + y * c2[1], 'var(--ha)', 4, m[0], m[1]) + lbl(P.X(m[0] / 2) + 6, P.Y(m[1] / 2) + 16, `${fmt(x, 2)} × [a, c]`, 'var(--h0)') + lbl(P.X(m[0] + y * c2[0] / 2) + 6, P.Y(m[1] + y * c2[1] / 2) - 6, `${fmt(y, 2)} × [b, d]`, 'var(--ha)'); }
        else { g += arrow(P, c1[0], c1[1], 'var(--h0)', 4) + arrow(P, c2[0], c2[1], 'var(--ha)', 4); g += `<line x1="${P.X(-8 * c1[0])}" y1="${P.Y(-8 * c1[1])}" x2="${P.X(8 * c1[0])}" y2="${P.Y(8 * c1[1])}" stroke="var(--h0)" stroke-dasharray="5 4" stroke-opacity=".6"/>`; }
      }
      svg.innerHTML = g;
      q('sol').textContent = Number.isFinite(x) ? `(${fmt(x, 2)}${L('; ', ', ')}${fmt(y, 2)})` : consistent ? '∞' : L('yok', 'none');
      q('det').textContent = fmt(det, 2);
      q('t').innerHTML = Number.isFinite(x) ? L('Determinant sıfır değil: doğrular tek bir noktada kesişiyor, sütunlar düzlemin her yerine ulaşabiliyor. <b>Tek çözüm</b> var.', 'The determinant is not zero: the lines cross at a single point and the columns can reach anywhere in the plane. There is <b>exactly one solution</b>.')
        : consistent ? L('Determinant 0 ve iki denklem <b>aynı doğru</b>: aslında tek bir bilgi var. Sütunlar aynı doğru üzerinde ve hedef de o doğruda: <b>sonsuz çözüm</b>.', 'Determinant 0 and both equations are <b>the same line</b>: there is really only one piece of information. The columns lie on one line and so does the target: <b>infinitely many solutions</b>.')
        : L('Determinant 0 ve doğrular <b>paralel</b>: hiç kesişmiyorlar. Sütunlar aynı doğru üzerinde (kesikli), hedef ise dışında; ne kadar karıştırırsan karıştır ulaşamazsın. <b>Çözüm yok.</b> Gerçek data\'da bu genelde least squares ile "en yakın" çözüme döner.', 'Determinant 0 and the lines are <b>parallel</b>: they never meet. The columns lie on one line (dashed) and the target is off it; no mix reaches it. <b>No solution.</b> With real data this usually turns into a "closest" solution via least squares.');
    };
    const W = wire(el, C, p, draw);
    el.addEventListener('click', e => { const k = e.target.closest('[data-m]')?.dataset.m; if (!k) return; ['a', 'b', 'e', 'c', 'd', 'f'].forEach((id, i) => el.querySelector('#' + p + id).value = pre[k][i]); draw(W.read()); });
  }
};

// Gauss eliminasyonu adım adım (kafe fiyat bulmacası)
FIGS.elim = el => {
  const fr = (n, d = 1) => { const g = (a, b) => b ? g(b, a % b) : Math.abs(a); const k = g(n, d) || 1; return [n / k * Math.sign(d), Math.abs(d) / k]; };
  const A0 = [[2, 1, 1, 230], [1, 2, 1, 215], [1, 1, 2, 195]].map(r => r.map(v => fr(v)));
  const add = (a, b) => fr(a[0] * b[1] + b[0] * a[1], a[1] * b[1]), mul = (a, b) => fr(a[0] * b[0], a[1] * b[1]), div = (a, b) => fr(a[0] * b[1], a[1] * b[0]), neg = a => [-a[0], a[1]];
  const show = a => a[1] === 1 ? fmt(a[0], 0) : `${a[0]}/${a[1]}`;
  const steps = []; let M = A0.map(r => r.slice());
  steps.push([M.map(r => r.slice()), L('Başlangıç. Satırlar üç müşterinin fişi: 2 latte + 1 kurabiye + 1 su = 230 TL, vb. Bilinmeyenler: latte (x), kurabiye (y), su (z) fiyatı.', 'Start. The rows are three customers\' receipts: 2 lattes + 1 cookie + 1 water = 230 TL, and so on. Unknowns: the prices of a latte (x), a cookie (y), a water (z).')]);
  const elim = (i, j, piv) => { const m = div(M[i][piv], M[j][piv]); M[i] = M[i].map((v, k) => add(v, neg(mul(m, M[j][k])))); return m; };
  let m = elim(1, 0, 0); steps.push([M.map(r => r.slice()), L(`2. satırdan 1. satırın ${show(m)} katını çıkar: x yok oldu.`, `Subtract ${show(m)} × row 1 from row 2: x is gone.`)]);
  m = elim(2, 0, 0); steps.push([M.map(r => r.slice()), L(`3. satırdan 1. satırın ${show(m)} katını çıkar: 3. satırda da x kalmadı.`, `Subtract ${show(m)} × row 1 from row 3: no x left in row 3 either.`)]);
  m = elim(2, 1, 1); steps.push([M.map(r => r.slice()), L(`3. satırdan 2. satırın ${show(m)} katını çıkar. Artık matrix <b>üst üçgen</b> (row echelon form): son satırda tek bilinmeyen var.`, `Subtract ${show(m)} × row 2 from row 3. The matrix is now <b>upper triangular</b> (row echelon form): the last row has a single unknown.`)]);
  const z = div(M[2][3], M[2][2]), y = div(add(M[1][3], neg(mul(M[1][2], z))), M[1][1]), x = div(add(add(M[0][3], neg(mul(M[0][1], y))), neg(mul(M[0][2], z))), M[0][0]);
  steps.push([M.map(r => r.slice()), L(`<b>Geri yerine koyma (back substitution):</b> son satırdan z = ${show(z)} TL, onu 2. satıra koyup y = ${show(y)} TL, ikisini 1. satıra koyup x = ${show(x)} TL. Latte ${show(x)}, kurabiye ${show(y)}, su ${show(z)} TL.`, `<b>Back substitution:</b> the last row gives z = ${show(z)} TL; plug it into row 2 to get y = ${show(y)} TL; plug both into row 1 to get x = ${show(x)} TL. Latte ${show(x)}, cookie ${show(y)}, water ${show(z)} TL.`)]);
  let k = 0;
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Gerçek hayatta', 'In real life')}</span><h3>${L('Fişlerden fiyat bulmak: Gaussian elimination', 'Finding prices from receipts: Gaussian elimination')}</h3>
  <p class="lead">${L('Menüde fiyat yok ama üç müşterinin fişi elinde. Eliminasyon, denklemleri birbirinden çıkararak bilinmeyenleri tek tek yok eder.', 'The menu has no prices, but you have three customers\' receipts. Elimination removes the unknowns one by one by subtracting equations from each other.')}</p>
  <div class="btns"><button data-s="-1">← ${L('Geri', 'Back')}</button><button data-s="1">${L('Sonraki adım', 'Next step')} →</button></div>
  <div class="tbl"><table class="rec"><thead><tr><th></th><th>x (latte)</th><th>y (${L('kurabiye', 'cookie')})</th><th>z (${L('su', 'water')})</th><th>= TL</th></tr></thead><tbody data-k="b"></tbody></table></div><p class="note" data-k="t"></p></div>`;
  const draw = () => { const [Mk, t] = steps[k]; el.querySelector('[data-k=b]').innerHTML = Mk.map((r, i) => `<tr><th>${L('satır', 'row')} ${i + 1}</th>${r.map((v, j) => `<td style="${j < 3 && i > j && v[0] === 0 ? 'color:var(--mute)' : j === i && j < 3 ? 'font-weight:800;color:var(--h0)' : ''}">${show(v)}</td>`).join('')}</tr>`).join(''); el.querySelector('[data-k=t]').innerHTML = `${L('Adım', 'Step')} ${k}/${steps.length - 1}: ${t}`; };
  el.addEventListener('click', e => { const s = e.target.closest('[data-s]')?.dataset.s; if (!s) return; k = Math.max(0, Math.min(steps.length - 1, k + +s)); draw(); });
  draw();
};

// ---------- Vector spaces: span, basis, rank ----------
SIMS.span = {
  get title() { return L('Span: iki vector\'le nerelere ulaşabilirim?', 'Span: where can two vectors take me?'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const C = [['u1', 'u₁', 2], ['u2', 'u₂', 0.5], ['v1', 'v₁', 0.5], ['v2', 'v₂', 1.5]].map(([id, lb, val]) => ({ id, label: lb, min: -3, max: 3, step: 0.25, val, f: x => fmt(x, 2) }));
    C.push({ id: 'al', label: 'α', min: -3, max: 3, step: 0.1, val: 1.2, f: x => fmt(x, 1) }, { id: 'be', label: 'β', min: -3, max: 3, step: 0.1, val: 0.8, f: x => fmt(x, 1) });
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Mavi u ve pembe v vector\'lerini ayarla, α ve β ile karıştır: siyah nokta α·u + β·v. Gri noktalar, α ve β\'nın bütün değerleriyle ulaşılabilen yerler: <b>span</b>. v\'yi u ile aynı doğruya getir ve ne kaybettiğine bak.', 'Set the blue u and pink v vectors and mix them with α and β: the black dot is α·u + β·v. The grey dots are the places reachable with all values of α and β: the <b>span</b>. Put v on the same line as u and see what you lose.')}</p>
<div class="sg"><div class="ctl"><div class="btns" style="margin:0 0 6px"><button data-m="ind">${L('Bağımsız', 'Independent')}</button><button data-m="dep">${L('Aynı doğrultu', 'Same line')}</button><button data-m="std">${L('Standart basis', 'Standard basis')}</button></div>
 <div style="display:grid;grid-template-columns:1fr 1fr;gap:0 12px">${controls(C, p)}</div>
 <div class="kp" style="grid-template-columns:1fr 1fr"><div><b data-k="r"></b><span>rank</span></div><div><b data-k="sp"></b><span>span</span></div></div>
 <p class="note" data-k="t"></p></div><svg data-c="pl" style="width:100%;max-width:440px;display:block;margin:auto" role="img" aria-label="span"></svg></div>`;
    const pre = { ind: [2, 0.5, 0.5, 1.5], dep: [2, 1, -1, -0.5], std: [1, 0, 0, 1] };
    const svg = el.querySelector('svg'), q = k => el.querySelector(`[data-k=${k}]`), P = plane(svg, 6, 400);
    const draw = v => {
      const u = [v.u1, v.u2], w = [v.v1, v.v2], det = u[0] * w[1] - u[1] * w[0], nu = Math.hypot(...u), nw = Math.hypot(...w);
      const rank = Math.abs(det) > 1e-9 ? 2 : nu > 1e-9 || nw > 1e-9 ? 1 : 0;
      let g = P.grid;
      if (rank === 2) g += `<rect width="400" height="400" fill="var(--h0)" fill-opacity=".07"/>`;
      for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const a = i / 2, b = j / 2, x = a * u[0] + b * w[0], y = a * u[1] + b * w[1]; if (Math.abs(x) < 6 && Math.abs(y) < 6) g += `<circle cx="${P.X(x).toFixed(1)}" cy="${P.Y(y).toFixed(1)}" r="2.2" fill="var(--mute)" fill-opacity=".55"/>`; }
      if (rank === 1) { const d = nu > 1e-9 ? u : w, n = Math.hypot(...d); g += `<line x1="${P.X(-9 * d[0] / n)}" y1="${P.Y(-9 * d[1] / n)}" x2="${P.X(9 * d[0] / n)}" y2="${P.Y(9 * d[1] / n)}" stroke="var(--h0)" stroke-width="6" stroke-opacity=".18"/>`; }
      const pt = [v.al * u[0] + v.be * w[0], v.al * u[1] + v.be * w[1]];
      g += arrow(P, v.al * u[0], v.al * u[1], 'var(--h0)', 2, 0, 0) + arrow(P, pt[0], pt[1], 'var(--ha)', 2, v.al * u[0], v.al * u[1]);
      g += arrow(P, u[0], u[1], 'var(--h0)', 4) + arrow(P, w[0], w[1], 'var(--ha)', 4) + lbl(P.X(u[0]) + 6, P.Y(u[1]) + 16, 'u', 'var(--h0)') + lbl(P.X(w[0]) + 6, P.Y(w[1]) - 6, 'v', 'var(--ha)');
      g += `<circle cx="${P.X(pt[0])}" cy="${P.Y(pt[1])}" r="6" fill="var(--ink)"/>`;
      svg.innerHTML = g;
      q('r').textContent = rank; q('sp').textContent = rank === 2 ? L('düzlem', 'the plane') : rank === 1 ? L('doğru', 'a line') : L('nokta', 'a point');
      let nul = '';
      if (rank === 1 && nu > 1e-9 && nw > 1e-9) { const k = Math.abs(u[0]) > 1e-9 ? w[0] / u[0] : w[1] / u[1]; nul = L(` v = ${fmt(k, 2)} · u olduğu için ${fmt(k, 2)}·u − 1·v = 0: sıfırdan farklı bir karışım sıfıra gidiyor. Bu (${fmt(k, 2)}, −1) yönü <b>null space</b>. Aynı noktaya sonsuz farklı (α, β) ile ulaşılır.`, ` Since v = ${fmt(k, 2)} · u, ${fmt(k, 2)}·u − 1·v = 0: a non-zero mix lands on zero. That direction (${fmt(k, 2)}, −1) is the <b>null space</b>. The same point is reached with infinitely many (α, β).`); }
      q('t').innerHTML = rank === 2 ? L('u ve v <b>linearly independent</b>: birlikte bütün düzlemi kaplıyorlar. Düzlemdeki her noktaya <b>tek bir</b> (α, β) çiftiyle ulaşılır; {u, v} bir <b>basis</b>, boyut 2.', 'u and v are <b>linearly independent</b>: together they cover the whole plane. Every point in the plane is reached by <b>exactly one</b> (α, β) pair; {u, v} is a <b>basis</b>, dimension 2.')
        : L('u ve v <b>aynı doğrultuda</b> (linearly dependent): ikinci vector yeni bir yön getirmiyor. Span bir doğruya çöktü; doğrunun dışındaki noktalara hiçbir karışımla ulaşılamaz.', 'u and v point <b>along the same line</b> (linearly dependent): the second vector adds no new direction. The span has collapsed to a line; no mix reaches the points off it.') + nul;
    };
    const W = wire(el, C, p, draw);
    el.addEventListener('click', e => { const k = e.target.closest('[data-m]')?.dataset.m; if (!k) return; ['u1', 'u2', 'v1', 'v2'].forEach((id, i) => el.querySelector('#' + p + id).value = pre[k][i]); draw(W.read()); });
  }
};

// Gerçek hayat: renk karıştırma = span
FIGS.rgbspan = el => {
  const SETS = {
    full: { n: L('Kırmızı, yeşil, mavi', 'Red, green, blue'), v: [[255, 0, 0], [0, 255, 0], [0, 0, 255]], names: [L('Kırmızı', 'Red'), L('Yeşil', 'Green'), L('Mavi', 'Blue')] },
    two: { n: L('Sadece kırmızı ve mavi', 'Only red and blue'), v: [[255, 0, 0], [0, 0, 255]], names: [L('Kırmızı', 'Red'), L('Mavi', 'Blue')] },
    red: { n: L('Kırmızı, yeşil, sarı (= kırmızı + yeşil)', 'Red, green, yellow (= red + green)'), v: [[255, 0, 0], [0, 255, 0], [255, 255, 0]], names: [L('Kırmızı', 'Red'), L('Yeşil', 'Green'), L('Sarı', 'Yellow')] },
  };
  let set = 'full', amt = [0.4, 0.7, 0.3], target = [60, 180, 90];
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Gerçek hayatta', 'In real life')}</span><h3>${L('Ekrandaki renkler: span, basis ve gereksiz vector', 'Colours on a screen: span, basis and a redundant vector')}</h3>
  <p class="lead">${L('Ekranındaki her piksel kırmızı, yeşil ve mavi ışığın karışımı: her renk 3 boyutlu bir vector. Elindeki "ışık kaynaklarını" seç ve hedef rengi (yeşilimsi) yakalamaya çalış.', 'Every pixel on your screen is a mix of red, green and blue light: every colour is a 3-dimensional vector. Choose your "light sources" and try to match the target colour (a greenish one).')}</p>
  <label class="ctl" style="max-width:360px"><span>${L('Işık kaynakları', 'Light sources')}</span><select data-k="set">${Object.entries(SETS).map(([k, s]) => `<option value="${k}">${s.n}</option>`).join('')}</select></label>
  <div class="two" style="align-items:center"><div class="ctl" data-k="sl"></div><div style="display:flex;gap:14px;align-items:center;justify-content:center"><div style="text-align:center"><div data-k="mix" style="width:110px;height:110px;border-radius:14px;border:1px solid var(--line)"></div><span class="cap">${L('senin karışımın', 'your mix')}</span></div><div style="text-align:center"><div style="width:110px;height:110px;border-radius:14px;border:1px solid var(--line);background:rgb(${target})"></div><span class="cap">${L('hedef', 'target')}</span></div></div></div>
  <p class="note" data-k="t"></p></div>`;
  const q = k => el.querySelector(`[data-k=${k}]`);
  const sliders = () => { const S = SETS[set]; amt = S.v.map((_, i) => amt[i] ?? 0.3); q('sl').innerHTML = S.names.map((n, i) => `<label><span>${n}</span><output>${fmt(amt[i], 2)}</output><input type="range" min="0" max="1" step="0.01" value="${amt[i]}" data-i="${i}"></label>`).join(''); };
  const draw = () => {
    const S = SETS[set], c = [0, 1, 2].map(j => Math.min(255, S.v.reduce((a, v, i) => a + amt[i] * v[j], 0)));
    q('mix').style.background = `rgb(${c.map(Math.round)})`; el.querySelectorAll('[data-i]').forEach(r => r.previousElementSibling.textContent = fmt(amt[+r.dataset.i], 2));
    q('t').innerHTML = set === 'full' ? L('Üç bağımsız vector, 3 boyutlu renk uzayının tamamını kaplar: rank 3. Her renk <b>tek bir</b> karışımla elde edilir. {R, G, B} bir basis.', 'Three independent vectors cover the whole 3-dimensional colour space: rank 3. Every colour comes from <b>exactly one</b> mix. {R, G, B} is a basis.')
      : set === 'two' ? L('İki vector\'ün span\'ı 3 boyutlu uzayda bir <b>düzlem</b>: rank 2. Yeşil hiçbir karışımda yok, hedefe ulaşamazsın. Eksik bir feature\'la eğitilen model de bazı desenleri asla öğrenemez.', 'The span of two vectors is a <b>plane</b> in 3-dimensional space: rank 2. No mix contains green, so you cannot reach the target. A model trained without a needed feature likewise can never learn some patterns.')
      : L('Üç vector var ama rank hâlâ 2: sarı = kırmızı + yeşil, yeni bir yön getirmiyor. Mavi hiç yok, bu yüzden span sadece kırmızı-yeşil düzlemi. Üstelik aynı renge sonsuz farklı karışımla ulaşılır (null space). Regression\'da bu, multicollinearity\'nin ta kendisi.', 'Three vectors, but the rank is still 2: yellow = red + green adds no new direction. There is no blue at all, so the span is just the red-green plane. On top of that, the same colour is reached by infinitely many mixes (the null space). In regression this is exactly multicollinearity.');
  };
  el.addEventListener('input', e => { const i = e.target.dataset.i; if (i == null) return; amt[+i] = +e.target.value; draw(); });
  q('set').addEventListener('change', e => { set = e.target.value; amt = [0.4, 0.7, 0.3]; sliders(); draw(); });
  sliders(); draw();
};

// ---------- Determinant ----------
SIMS.det2 = {
  get title() { return L('Determinant = paralelkenarın (işaretli) alanı', 'Determinant = the (signed) area of a parallelogram'); },
  mount(el) {
    let a = [3, 1], b = [1, 2], drag = null;
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Matrix\'in iki sütunu mavi ve pembe oklar. Uçlarını sürükle. Oluşan paralelkenarın alanı determinant\'ın mutlak değeri; okların sırası saat yönüne dönerse işaret eksiye döner.', 'The matrix\'s two columns are the blue and pink arrows. Drag their tips. The area of the parallelogram they span is the absolute value of the determinant; if the arrows\' order turns clockwise, the sign becomes negative.')}</p>
<div class="sg"><div class="ctl"><div class="kp" style="grid-template-columns:1fr 1fr"><div><b data-k="m" style="font-size:18px"></b><span>A = [a b]</span></div><div><b data-k="d"></b><span>det A = a₁b₂ − a₂b₁</span></div></div>
 <div class="btns"><button data-p="sq">${L('Birim kare', 'Unit square')}</button><button data-p="sw">${L('Sütunları değiştir', 'Swap columns')}</button><button data-p="par">${L('Paralel yap', 'Make parallel')}</button></div>
 <p class="note" data-k="t"></p></div><svg data-c="pl" style="width:100%;max-width:440px;touch-action:none;display:block;margin:auto" role="img" aria-label="determinant as area"></svg></div>`;
    const svg = el.querySelector('svg'), P = plane(svg, 5, 400), q = k => el.querySelector(`[data-k=${k}]`);
    const draw = () => {
      const d = a[0] * b[1] - a[1] * b[0], col = d >= 0 ? 'var(--h0)' : 'var(--ha)';
      let g = P.grid + `<path d="M${P.X(0)},${P.Y(0)}L${P.X(a[0])},${P.Y(a[1])}L${P.X(a[0] + b[0])},${P.Y(a[1] + b[1])}L${P.X(b[0])},${P.Y(b[1])}Z" fill="${col}" fill-opacity=".18" stroke="${col}" stroke-dasharray="4 3"/>`;
      g += arrow(P, a[0], a[1], 'var(--h0)', 4) + arrow(P, b[0], b[1], 'var(--ha)', 4) + lbl(P.X(a[0]) + 8, P.Y(a[1]) + 16, 'a', 'var(--h0)') + lbl(P.X(b[0]) + 8, P.Y(b[1]) - 6, 'b', 'var(--ha)');
      g += `<circle data-h="a" cx="${P.X(a[0])}" cy="${P.Y(a[1])}" r="16" fill="var(--h0)" fill-opacity=".15" style="cursor:grab"/><circle data-h="b" cx="${P.X(b[0])}" cy="${P.Y(b[1])}" r="16" fill="var(--ha)" fill-opacity=".15" style="cursor:grab"/>`;
      svg.innerHTML = g;
      const mf = x => fmt(x, x % 1 ? 1 : 0);
      q('m').innerHTML = `<span style="display:inline-grid;grid-template-columns:auto auto;gap:0 14px;border-left:2px solid;border-right:2px solid;padding:0 8px"><span>${mf(a[0])}</span><span>${mf(b[0])}</span><span>${mf(a[1])}</span><span>${mf(b[1])}</span></span>`;
      q('d').textContent = fmt(d, 2);
      q('t').innerHTML = Math.abs(d) < 1e-9 ? L('<b>det = 0:</b> oklar aynı doğrultuda, paralelkenar ezildi, alanı yok. Matrix singular: bilgi kaybolur, inverse yok.', '<b>det = 0:</b> the arrows lie on one line, the parallelogram is flattened and has no area. The matrix is singular: information is lost and there is no inverse.')
        : d < 0 ? L(`Alan ${fmt(-d, 2)}, ama işaret <b>negatif</b>: a\'dan b\'ye dönüş saat yönünde. Dönüşüm uzayı ayna gibi ters çeviriyor.`, `Area ${fmt(-d, 2)}, but the sign is <b>negative</b>: turning from a to b goes clockwise. The transformation flips space like a mirror.`)
        : L(`Paralelkenarın alanı <b>${fmt(d, 2)}</b>. Bu matrix, alanı 1 olan birim kareyi alanı ${fmt(d, 2)} olan bu şekle çeviriyor; her şeklin alanı ${fmt(d, 2)} katına çıkıyor.`, `The parallelogram's area is <b>${fmt(d, 2)}</b>. This matrix turns the unit square (area 1) into this shape; every shape's area is multiplied by ${fmt(d, 2)}.`);
    };
    const snap = v => Math.max(-4.5, Math.min(4.5, Math.round(v * 2) / 2));
    svg.addEventListener('pointerdown', e => { const h = e.target.closest('[data-h]'); if (!h) return; drag = h.dataset.h; svg.setPointerCapture(e.pointerId); e.preventDefault(); });
    svg.addEventListener('pointermove', e => { if (!drag) return; const v = P.inv(e).map(snap); if (drag === 'a') a = v; else b = v; draw(); });
    svg.addEventListener('pointerup', () => drag = null);
    el.addEventListener('click', e => { const k = e.target.closest('[data-p]')?.dataset.p; if (!k) return; if (k === 'sq') { a = [1, 0]; b = [0, 1]; } else if (k === 'sw') [a, b] = [b, a]; else b = [a[0] / 2, a[1] / 2]; draw(); });
    draw();
  }
};

// Gerçek hayat: arsa alanı köşe koordinatlarından (shoelace = determinant'ların toplamı)
FIGS.shoelace = el => {
  let pts = [[1, 1], [8, 0.5], [9, 6], [4, 8], [0.5, 5]], drag = -1;
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Gerçek hayatta', 'In real life')}</span><h3>${L('Tapudaki arsa alanı: köşe koordinatlarından alan', 'A plot of land: area from corner coordinates')}</h3>
  <p class="lead">${L('Harita mühendisi arsanın köşelerini ölçer ve alanı, ardışık köşe çiftlerinin 2×2 determinant\'larını toplayarak bulur (shoelace / ayakkabı bağı formülü). Köşeleri sürükle.', 'A surveyor measures the corners of a plot and finds its area by adding the 2×2 determinants of consecutive pairs of corners (the shoelace formula). Drag the corners.')}</p>
  <div class="two" style="align-items:center"><svg data-c="pl" style="width:100%;max-width:380px;touch-action:none;display:block;margin:auto" role="img" aria-label="land plot"></svg><div><p class="note" data-k="f" style="font-size:15px"></p><div class="kp" style="grid-template-columns:1fr"><div><b data-k="a"></b><span>${L('alan (m², 1 birim = 10 m)', 'area (m², 1 unit = 10 m)')}</span></div></div></div></div></div>`;
  const svg = el.querySelector('svg'), S = 380, k = S / 10, X = x => x * k, Y = y => S - y * k, q = n => el.querySelector(`[data-k=${n}]`);
  svg.setAttribute('viewBox', `0 0 ${S} ${S}`);
  const draw = () => {
    let A2 = 0; const terms = [];
    pts.forEach((p, i) => { const n = pts[(i + 1) % pts.length], d = p[0] * n[1] - n[0] * p[1]; A2 += d; terms.push(fmt(d, 1)); });
    const area = Math.abs(A2) / 2;
    let g = ''; for (let i = 0; i <= 10; i++) g += `<line x1="${X(i)}" x2="${X(i)}" y1="0" y2="${S}" stroke="var(--line)"/><line y1="${Y(i)}" y2="${Y(i)}" x1="0" x2="${S}" stroke="var(--line)"/>`;
    g += `<path d="M${pts.map(p => X(p[0]) + ',' + Y(p[1])).join('L')}Z" fill="#3f8f4a" fill-opacity=".25" stroke="#2c6b35" stroke-width="2.5"/>`;
    g += pts.map((p, i) => `<circle data-i="${i}" cx="${X(p[0])}" cy="${Y(p[1])}" r="10" fill="#2c6b35" style="cursor:grab"/><text class="lb" x="${X(p[0]) + 12}" y="${Y(p[1]) - 8}">P${i + 1}</text>`).join('');
    svg.innerHTML = g;
    q('f').innerHTML = L('Alan = ½ |', 'Area = ½ |') + pts.map((p, i) => `det[P${i + 1}, P${(i + 1) % pts.length + 1}]`).join(' + ') + '|<br>= ½ |' + terms.join(' + ').replace(/\+ -/g, '− ') + '|';
    q('a').textContent = fmt(area * 100, 0);
  };
  const inv = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const r = p.matrixTransform(svg.getScreenCTM().inverse()); return [Math.max(0, Math.min(10, Math.round(r.x / k * 2) / 2)), Math.max(0, Math.min(10, Math.round((S - r.y) / k * 2) / 2))]; };
  svg.addEventListener('pointerdown', e => { const h = e.target.closest('[data-i]'); if (!h) return; drag = +h.dataset.i; svg.setPointerCapture(e.pointerId); e.preventDefault(); });
  svg.addEventListener('pointermove', e => { if (drag < 0) return; pts[drag] = inv(e); draw(); });
  svg.addEventListener('pointerup', () => drag = -1);
  draw();
};

// ---------- Orthogonality, projection, least squares ----------
SIMS.proj = {
  get title() { return L('Projection: öğlen güneşinde gölge', 'Projection: a shadow under the noon sun'); },
  mount(el) {
    let a = [4, 1], b = [2, 3], drag = null;
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Pembe b vector\'ünün, mavi a doğrultusu üzerine düşen gölgesi (sarı p) projection\'dır. Gri kesikli e = b − p hatası her zaman a\'ya <b>diktir</b>: doğru üzerindeki en yakın nokta, dik inilen noktadır. Uçları sürükle.', 'The shadow of the pink vector b on the blue direction a (yellow p) is the projection. The grey dashed error e = b − p is always <b>perpendicular</b> to a: the closest point on the line is where you drop straight down. Drag the tips.')}</p>
<div class="sg"><div class="ctl"><div class="kp" style="grid-template-columns:1fr 1fr"><div><b data-k="p"></b><span>p = (a·b / a·a) a</span></div><div><b data-k="e"></b><span>‖e‖ = ${L('en kısa uzaklık', 'shortest distance')}</span></div><div><b data-k="d"></b><span>e · a</span></div><div><b data-k="c"></b><span>cos θ</span></div></div>
 <p class="note" data-k="t"></p></div><svg data-c="pl" style="width:100%;max-width:440px;touch-action:none;display:block;margin:auto" role="img" aria-label="projection"></svg></div>`;
    const svg = el.querySelector('svg'), P = plane(svg, 5, 400), q = k => el.querySelector(`[data-k=${k}]`);
    const draw = () => {
      const aa = a[0] * a[0] + a[1] * a[1] || 1e-9, t = (a[0] * b[0] + a[1] * b[1]) / aa, p = [t * a[0], t * a[1]], e = [b[0] - p[0], b[1] - p[1]], na = Math.sqrt(aa);
      let g = P.grid + `<line x1="${P.X(-8 * a[0] / na)}" y1="${P.Y(-8 * a[1] / na)}" x2="${P.X(8 * a[0] / na)}" y2="${P.Y(8 * a[1] / na)}" stroke="var(--h0)" stroke-opacity=".25" stroke-width="2"/>`;
      // right-angle marker
      const u = [a[0] / na, a[1] / na], en = Math.hypot(...e), w = en > 1e-6 ? [e[0] / en, e[1] / en] : [0, 0], s = 0.3;
      if (en > 0.35) g += `<path d="M${P.X(p[0] - u[0] * s * Math.sign(t || 1))},${P.Y(p[1] - u[1] * s * Math.sign(t || 1))}L${P.X(p[0] - u[0] * s * Math.sign(t || 1) + w[0] * s)},${P.Y(p[1] - u[1] * s * Math.sign(t || 1) + w[1] * s)}L${P.X(p[0] + w[0] * s)},${P.Y(p[1] + w[1] * s)}" fill="none" stroke="var(--mute)" stroke-width="1.5"/>`;
      g += `<line x1="${P.X(b[0])}" y1="${P.Y(b[1])}" x2="${P.X(p[0])}" y2="${P.Y(p[1])}" stroke="var(--mute)" stroke-width="2" stroke-dasharray="5 4"/>`;
      g += arrow(P, p[0], p[1], '#f2a900', 6) + arrow(P, a[0], a[1], 'var(--h0)', 3.5) + arrow(P, b[0], b[1], 'var(--ha)', 3.5);
      g += lbl(P.X(a[0]) + 8, P.Y(a[1]) + 16, 'a', 'var(--h0)') + lbl(P.X(b[0]) + 8, P.Y(b[1]) - 6, 'b', 'var(--ha)') + lbl(P.X(p[0]) + 6, P.Y(p[1]) + 20, 'p', '#b37d00') + lbl(P.X((b[0] + p[0]) / 2) + 6, P.Y((b[1] + p[1]) / 2), 'e', 'var(--mute)');
      g += `<circle data-h="a" cx="${P.X(a[0])}" cy="${P.Y(a[1])}" r="16" fill="var(--h0)" fill-opacity=".15" style="cursor:grab"/><circle data-h="b" cx="${P.X(b[0])}" cy="${P.Y(b[1])}" r="16" fill="var(--ha)" fill-opacity=".15" style="cursor:grab"/>`;
      svg.innerHTML = g;
      const sep = L('; ', ', ');
      q('p').textContent = `(${fmt(p[0], 2)}${sep}${fmt(p[1], 2)})`; q('e').textContent = fmt(en, 2); { const dd = e[0] * a[0] + e[1] * a[1]; q('d').textContent = fmt(Math.abs(dd) < 5e-4 ? 0 : dd, 3); } q('c').textContent = fmt(na && Math.hypot(...b) ? (a[0] * b[0] + a[1] * b[1]) / (na * Math.hypot(...b)) : 0, 2);
      q('t').innerHTML = en < 0.05 ? L('b zaten a\'nın doğrusu üzerinde: projection kendisi, hata sıfır.', 'b already lies on a\'s line: the projection is b itself and the error is zero.')
        : t < 0 ? L('b, a\'ya geniş açı yapıyor: gölge a\'nın <b>ters</b> tarafına düşüyor (dot product negatif).', 'b makes an obtuse angle with a: the shadow falls on the <b>opposite</b> side of a (negative dot product).')
        : L('e · a her zaman 0: hata, doğruya dik. Bu dik açı, least squares\'in bütün sırrı.', 'e · a is always 0: the error is perpendicular to the line. This right angle is the whole secret of least squares.');
    };
    const snap = v => Math.max(-4.6, Math.min(4.6, Math.round(v * 2) / 2));
    svg.addEventListener('pointerdown', e => { const h = e.target.closest('[data-h]'); if (!h) return; drag = h.dataset.h; svg.setPointerCapture(e.pointerId); e.preventDefault(); });
    svg.addEventListener('pointermove', e => { if (!drag) return; const v = P.inv(e).map(snap); if (drag === 'a') { if (Math.hypot(...v) > 0.4) a = v; } else b = v; draw(); });
    svg.addEventListener('pointerup', () => drag = null);
    draw();
  }
};

// Least squares: doğruyu elle oynat vs. en iyi doğru
SIMS.lsq = {
  get title() { return L('Least squares: en iyi doğruyu elle bulmaya çalış', 'Least squares: try to find the best line by hand'); },
  mount(el) {
    let D = [[14, 120], [17, 160], [20, 210], [23, 230], [26, 300], [29, 320], [32, 390], [35, 400], [22, 260], [30, 330]], drag = -1;
    const p = 'r' + (uid++) + '_';
    const C = [{ id: 'b0', label: L('intercept b₀', 'intercept b₀'), min: -300, max: 200, step: 5, val: 0, f: x => fmt(x, 0) }, { id: 'b1', label: L('eğim b₁', 'slope b₁'), min: 0, max: 25, step: 0.25, val: 10, f: x => fmt(x, 2) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Noktalar günlük sıcaklık (°C) ve satılan dondurma sayısı. Bütün noktalardan geçen bir doğru yok, yani Ax = b\'nin tam çözümü yok. Slider\'larla hataların karelerinin toplamını (SSE, kırmızı kareler) küçültmeye çalış, sonra "Least squares"e bas. Noktaları da sürükleyebilirsin.', 'The points are daily temperature (°C) and ice creams sold. No line goes through all the points, so Ax = b has no exact solution. Use the sliders to make the sum of squared errors (SSE, the red squares) small, then press "Least squares". You can drag the points too.')}</p>
<div class="sg"><div class="ctl">${controls(C, p)}<div class="btns"><button data-l="1">${L('Least squares', 'Least squares')}</button></div>
 <div class="kp" style="grid-template-columns:1fr 1fr"><div><b data-k="s"></b><span>${L('senin SSE\'n', 'your SSE')}</span></div><div><b data-k="o" style="color:var(--h0)"></b><span>${L('en küçük SSE', 'smallest SSE')}</span></div></div>
 <p class="note" data-k="t"></p></div><svg class="ch" role="img" aria-label="least squares fit"></svg></div>`;
    const svg = el.querySelector('svg'), q = k => el.querySelector(`[data-k=${k}]`);
    const fit = () => { const n = D.length, mx = D.reduce((a, d) => a + d[0], 0) / n, my = D.reduce((a, d) => a + d[1], 0) / n; let sxy = 0, sxx = 0; D.forEach(d => { sxy += (d[0] - mx) * (d[1] - my); sxx += (d[0] - mx) ** 2; }); const b1 = sxy / sxx; return [my - b1 * mx, b1]; };
    let G;
    const draw = v => {
      G = frame(svg, { x0: 10, x1: 40, y0: 0, y1: 500, h: 320, l: 44, xl: L('sıcaklık °C', 'temperature °C'), yl: L('dondurma', 'ice creams') });
      const sse = D.reduce((a, d) => a + (v.b0 + v.b1 * d[0] - d[1]) ** 2, 0), [o0, o1] = fit(), sso = D.reduce((a, d) => a + (o0 + o1 * d[0] - d[1]) ** 2, 0);
      const px = G.X(1) - G.X(0), py = G.Y(0) - G.Y(1);
      let g = G.ax;
      D.forEach(d => { const yh = v.b0 + v.b1 * d[0], r = d[1] - yh, side = Math.abs(r) * py / px; g += `<rect x="${G.X(d[0])}" y="${G.Y(Math.max(d[1], yh))}" width="${Math.min(Math.abs(r) * py, 200)}" height="${Math.abs(r) * py}" fill="#d62828" fill-opacity=".12" stroke="#d62828" stroke-opacity=".35"/>`; });
      g += `<line x1="${G.X(10)}" y1="${G.Y(o0 + o1 * 10)}" x2="${G.X(40)}" y2="${G.Y(o0 + o1 * 40)}" stroke="var(--h0)" stroke-width="2" stroke-dasharray="6 4" opacity=".6"/>`;
      g += `<line x1="${G.X(10)}" y1="${G.Y(v.b0 + v.b1 * 10)}" x2="${G.X(40)}" y2="${G.Y(v.b0 + v.b1 * 40)}" stroke="var(--ink)" stroke-width="3"/>`;
      g += D.map((d, i) => `<circle data-i="${i}" cx="${G.X(d[0])}" cy="${G.Y(d[1])}" r="7" fill="var(--ha)" style="cursor:grab"/>`).join('');
      svg.innerHTML = `<defs><clipPath id="${p}c"><rect x="${G.L}" y="${G.T}" width="${G.W - G.L - G.R}" height="${G.H - G.T - G.B}"/></clipPath></defs>` + g.replace(G.ax, G.ax + `<g clip-path="url(#${p}c)">`) + '</g>';
      q('s').textContent = fmt(sse, 0); q('o').textContent = fmt(sso, 0);
      const ratio = sse / sso;
      q('t').innerHTML = ratio < 1.005 ? L(`Tam isabet: bu, least squares doğrusu. b₁ = ${fmt(o1, 2)}: sıcaklık 1 °C artınca yaklaşık ${fmt(o1, 1)} dondurma daha satılıyor. Geometrik olarak tahmin vector\'ü, gerçek değerlerin sütun uzayına <b>projection</b>\'ı.`, `Spot on: this is the least squares line. b₁ = ${fmt(o1, 2)}: each extra 1 °C sells about ${fmt(o1, 1)} more ice creams. Geometrically, the prediction vector is the <b>projection</b> of the true values onto the column space.`)
        : L(`Senin SSE\'n en iyisinin ${fmt(ratio, 2)} katı. Mavi kesikli çizgi en iyi doğru. Uzaktaki bir noktanın karesi çok büyük olduğu için least squares aykırı değerlere (outlier) çok duyarlı: bir noktayı yukarı sürükleyip dene.`, `Your SSE is ${fmt(ratio, 2)} times the best. The dashed blue line is the best line. Because a far-away point's square is huge, least squares is very sensitive to outliers: drag one point up and see.`);
    };
    const W = wire(el, C, p, draw);
    el.addEventListener('click', e => { if (!e.target.closest('[data-l]')) return; const [o0, o1] = fit(); W.set('b0', Math.round(o0 / 5) * 5); el.querySelector('#' + p + 'b1').value = o1; el.querySelector('#' + p + 'b0').value = o0; draw(W.read()); });
    const inv = ev => { const pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY; const r = pt.matrixTransform(svg.getScreenCTM().inverse()); return [10 + (r.x - G.L) / (G.W - G.L - G.R) * 30, (G.H - G.B - r.y) / (G.H - G.B - G.T) * 500]; };
    svg.addEventListener('pointerdown', e => { const h = e.target.closest('[data-i]'); if (!h) return; drag = +h.dataset.i; svg.setPointerCapture(e.pointerId); e.preventDefault(); });
    svg.addEventListener('pointermove', e => { if (drag < 0) return; const [x, y] = inv(e); D[drag] = [Math.max(11, Math.min(39, x)), Math.max(0, Math.min(500, y))]; draw(W.read()); });
    svg.addEventListener('pointerup', () => drag = -1);
  }
};


// Positive definite: quadratic form x^T A x as a landscape
SIMS.quadform = {
  get title() { return L('Quadratic form: kâse mi, eyer mi, oluk mu?', 'Quadratic form: bowl, saddle or trough?'); },
  mount(el) {
    const p = 'r' + (uid++) + '_', R = 3, S = 360;
    const C = [{ id: 'a', label: 'a', min: -3, max: 3, step: 0.25, val: 2, f: x => fmt(x, 2) }, { id: 'b', label: 'b', min: -3, max: 3, step: 0.25, val: 1, f: x => fmt(x, 2) }, { id: 'c', label: 'c', min: -3, max: 3, step: 0.25, val: 1.5, f: x => fmt(x, 2) }];
    const pre = { bowl: [2, 1, 1.5], round: [1, 0, 1], valley: [1, 1, 1], saddle: [1, 0, -1], dome: [-2, 0.5, -1], tilt: [1, 2, 1] };
    const pn = { bowl: L('Kâse', 'Bowl'), round: L('Yuvarlak kâse', 'Round bowl'), valley: L('Oluk', 'Trough'), saddle: L('Eyer', 'Saddle'), dome: L('Tepe', 'Dome'), tilt: L('Gizli eyer', 'Hidden saddle') };
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Simetrik matrix A = [[a, b], [b, c]] için f(x, y) = ax² + 2bxy + cy² yüzeyinin kuşbakışı haritası: koyu = alçak, açık = yüksek. Sarı oklar eigenvector\'ler, uzunlukları eigenvalue ile orantılı. A positive definite ise yüzey her yönde yukarı kıvrılan bir kâsedir ve tek bir en alçak noktası vardır.', 'A bird\'s-eye map of the surface f(x, y) = ax² + 2bxy + cy² for the symmetric matrix A = [[a, b], [b, c]]: dark = low, light = high. The yellow arrows are the eigenvectors, their length set by the eigenvalue. If A is positive definite the surface is a bowl curving up in every direction, with a single lowest point.')}</p>
<div class="sg"><div class="ctl">${controls(C, p)}<div class="btns">${Object.keys(pre).map(k => `<button data-p="${k}">${pn[k]}</button>`).join('')}</div>
 <div class="kp" style="grid-template-columns:1fr 1fr"><div><b data-k="l1"></b><span>λ₁</span></div><div><b data-k="l2"></b><span>λ₂</span></div><div><b data-k="d"></b><span>det A = ac − b²</span></div><div><b data-k="v" style="font-size:17px"></b><span>${L('karar', 'verdict')}</span></div></div>
 <p class="note" data-k="t"></p></div><svg style="width:100%;max-width:${S}px;display:block;margin:auto" role="img" aria-label="quadratic form"></svg></div>`;
    const svg = el.querySelector('svg'), q = k => el.querySelector(`[data-k=${k}]`), k = S / (2 * R), X = x => S / 2 + x * k, Y = y => S / 2 - y * k;
    svg.setAttribute('viewBox', `0 0 ${S} ${S}`);
    const draw = v => {
      const { a, b, c } = v, F = (x, y) => a * x * x + 2 * b * x * y + c * y * y, det = a * c - b * b;
      const flat = Math.abs(a) + Math.abs(b) + Math.abs(c) < 1e-9;
      let g = flat ? `<rect width="${S}" height="${S}" fill="hsl(222,30%,70%)"/>` : heatContour(F, R, S, X, Y, 12, t => Math.sqrt(t));
      g += `<line x1="0" x2="${S}" y1="${S / 2}" y2="${S / 2}" stroke="#fff" stroke-opacity=".35"/><line y1="0" y2="${S}" x1="${S / 2}" x2="${S / 2}" stroke="#fff" stroke-opacity=".35"/>`;
      // f = 0 lines for indefinite / semidefinite
      const zl = [];
      if (Math.abs(c) > 1e-9) { const D = b * b - a * c; if (D >= -1e-9) { const r = Math.sqrt(Math.max(0, D)); [(-b + r) / c, (-b - r) / c].forEach(m => zl.push([1, m])); } }
      else if (!flat) { zl.push([0, 1]); if (Math.abs(b) > 1e-9) zl.push([2 * b, -a]); }
      if (det <= 1e-9 && !flat) zl.forEach(([dx, dy]) => { const n = Math.hypot(dx, dy) || 1, t = 2 * R; g += `<line x1="${X(-t * dx / n)}" y1="${Y(-t * dy / n)}" x2="${X(t * dx / n)}" y2="${Y(t * dy / n)}" stroke="#fff" stroke-width="2" stroke-dasharray="6 4"/>`; });
      const E = eig2(a, b, b, c);
      if (E) E.forEach((e, i) => { const len = Math.max(0.35, Math.min(2.6, Math.abs(e.l) * 0.8)), col = e.l > 1e-9 ? '#f2a900' : e.l < -1e-9 ? '#ff6b6b' : '#fff';
        g += `<line x1="${X(0)}" y1="${Y(0)}" x2="${X(e.v[0] * len)}" y2="${Y(e.v[1] * len)}" stroke="${col}" stroke-width="4" stroke-linecap="round"/><line x1="${X(0)}" y1="${Y(0)}" x2="${X(-e.v[0] * len)}" y2="${Y(-e.v[1] * len)}" stroke="${col}" stroke-width="4" stroke-linecap="round" stroke-opacity=".5"/>`;
        g += `<text x="${X(e.v[0] * len) + 6}" y="${Y(e.v[1] * len) - 6}" fill="#fff" font-weight="700" font-size="14" stroke="#1c2b4a" stroke-width="3" paint-order="stroke">λ${i ? '₂' : '₁'}</text>`; });
      g += `<circle cx="${X(0)}" cy="${Y(0)}" r="5" fill="#fff" stroke="#1c2b4a" stroke-width="2"/>`;
      svg.innerHTML = g;
      const l1 = E ? E[0].l : 0, l2 = E ? E[1].l : 0, ep = 1e-9;
      q('l1').textContent = fmt(l1, 2); q('l2').textContent = fmt(Math.abs(l2) < 1e-9 ? 0 : l2, 2); q('d').textContent = fmt(Math.abs(det) < 1e-9 ? 0 : det, 2);
      let vd, t;
      if (l2 > ep) { vd = 'Positive definite'; t = L('Her yönde yukarı: kâse. Merkez tek minimum. Test: a > 0 ve det > 0. Gradient descent buraya kesin yuvarlanır.', 'Up in every direction: a bowl. The centre is the only minimum. Test: a > 0 and det > 0. Gradient descent is sure to roll here.'); }
      else if (l2 > -ep && l1 > ep) { vd = 'Positive semidefinite'; t = L('Bir yön tamamen düz (λ₂ = 0): oluk. Kesikli çizgi boyunca f = 0; minimum tek değil, bir doğru boyunca yayılıyor. Multicollinearity\'de X<sup>T</sup>X böyle olur.', 'One direction is completely flat (λ₂ = 0): a trough. Along the dashed line f = 0; the minimum is not unique but spread along a line. With multicollinearity, X<sup>T</sup>X looks like this.'); }
      else if (l1 > ep && l2 < -ep) { vd = 'Indefinite'; t = L('Bir yönde yukarı, öbür yönde aşağı: eyer (saddle). Kesikli çizgilerde f = 0. det < 0 olduğu için test hemen söyler. ' + (a > 0 && c > 0 ? '<b>Dikkat:</b> a ve c pozitif, köşegene bakan biri kâse sanırdı; b çok büyük.' : ''), 'Up in one direction, down in the other: a saddle. Along the dashed lines f = 0. Since det < 0 the test tells at once. ' + (a > 0 && c > 0 ? '<b>Careful:</b> a and c are positive, so a glance at the diagonal suggests a bowl; b is too large.' : '')); }
      else if (l1 < -ep) { vd = 'Negative definite'; t = L('Her yönde aşağı: tepe. Merkez maximum. −A positive definite.', 'Down in every direction: a dome. The centre is a maximum. −A is positive definite.'); }
      else if (flat) { vd = L('Sıfır', 'Zero'); t = L('Her yer düz.', 'Flat everywhere.'); }
      else { vd = 'Negative semidefinite'; t = L('Bir yönde aşağı, bir yönde düz.', 'Down in one direction, flat in the other.'); }
      q('v').textContent = vd; q('t').innerHTML = t;
    };
    const W = wire(el, C, p, draw);
    el.addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (!b) return; const [a, bb, c] = pre[b.dataset.p]; el.querySelector('#' + p + 'a').value = a; el.querySelector('#' + p + 'b').value = bb; el.querySelector('#' + p + 'c').value = c; draw(W.read()); });
  }
};

// Cholesky: generating correlated data from independent noise
FIGS.cholcorr = el => {
  const p = 'r' + (uid++) + '_', C = [{ id: 'r', label: L('istenen correlation ρ', 'target correlation ρ'), min: -0.95, max: 0.95, step: 0.05, val: 0.7, f: x => fmt(x, 2) }];
  let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const Z = Array.from({ length: 300 }, () => { const u = rnd() || 1e-9, w = rnd(); const r = Math.sqrt(-2 * Math.log(u)); return [r * Math.cos(2 * Math.PI * w), r * Math.sin(2 * Math.PI * w)]; });
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Gerçek hayatta', 'In real life')}</span><h3>${L('Risk simülasyonu: birlikte hareket eden hisseler', 'Risk simulation: stocks that move together')}</h3>
  <p class="lead">${L('Bir banka iki hissenin günlük getirisini simüle etmek istiyor, ama bunlar birbirinden bağımsız değil. Soldaki bağımsız gürültü z, covariance matrix\'in Cholesky çarpanı L ile çarpılınca (x = Lz) istenen correlation\'a sahip veri çıkar.', 'A bank wants to simulate daily returns of two stocks, but they are not independent. Multiply the independent noise z on the left by the Cholesky factor L of the covariance matrix (x = Lz) and you get data with the desired correlation.')}</p>
  <div class="ctl" style="max-width:420px">${controls(C, p)}</div><div class="two"><svg data-k="a" style="width:100%;max-width:300px;display:block;margin:auto"></svg><svg data-k="b" style="width:100%;max-width:300px;display:block;margin:auto"></svg></div><p class="note" data-k="t"></p></div>`;
  const q = k => el.querySelector(`[data-k=${k}]`), S = 300, k = S / 8, X = x => S / 2 + x * k, Y = y => S / 2 - y * k;
  const sc = (svg, P, col, ttl) => { svg.setAttribute('viewBox', `0 0 ${S} ${S}`); let g = `<rect width="${S}" height="${S}" fill="#fff"/><line x1="0" x2="${S}" y1="${S / 2}" y2="${S / 2}" stroke="var(--line)" stroke-width="2"/><line y1="0" y2="${S}" x1="${S / 2}" x2="${S / 2}" stroke="var(--line)" stroke-width="2"/>`;
    P.forEach(([x, y]) => { if (Math.abs(x) < 4 && Math.abs(y) < 4) g += `<circle cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="2.6" fill="${col}" fill-opacity=".55"/>`; });
    svg.innerHTML = g + `<text x="10" y="20" font-weight="700" fill="var(--ink)">${ttl}</text>`; };
  wire(el, C, p, v => {
    const r = v.r, l21 = r, l22 = Math.sqrt(1 - r * r), Xd = Z.map(([a, b]) => [a, l21 * a + l22 * b]);
    const n = Xd.length, m0 = Xd.reduce((s, d) => s + d[0], 0) / n, m1 = Xd.reduce((s, d) => s + d[1], 0) / n; let sxy = 0, sxx = 0, syy = 0; Xd.forEach(d => { sxy += (d[0] - m0) * (d[1] - m1); sxx += (d[0] - m0) ** 2; syy += (d[1] - m1) ** 2; });
    sc(q('a'), Z, 'var(--mute)', L('bağımsız z', 'independent z')); sc(q('b'), Xd, 'var(--ha)', 'x = L z');
    q('t').innerHTML = `Σ = [[1, ${fmt(r, 2)}], [${fmt(r, 2)}, 1]] &nbsp;→&nbsp; L = [[1, 0], [${fmt(l21, 2)}, ${fmt(l22, 2)}]]. ${L('Örnekteki correlation', 'Sample correlation')}: <b>${fmt(sxy / Math.sqrt(sxx * syy), 2)}</b>`;
  });
};


// Norms: unit balls for different p, and three distances to a point
SIMS.norms = {
  get title() { return L('Uzaklığı ölçmenin farklı yolları: L1, L2, L∞', 'Different ways to measure size: L1, L2, L∞'); },
  mount(el) {
    const p = 'r' + (uid++) + '_', C = [{ id: 'p', label: L('p (Lp norm)', 'p (Lp norm)'), min: 0.5, max: 10, step: 0.1, val: 2, f: x => x >= 9.95 ? '∞' : fmt(x, 1) }];
    let pt = [3, 2], drag = false;
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Renkli şekil "boyu 1 olan bütün noktalar", yani o norm\'un birim topu. p = 1 elmas, p = 2 çember, p büyüdükçe kare. Pembe noktayı sürükle: aynı noktanın üç norm\'a göre uzunluğu farklıdır.', 'The coloured shape is "every point of size 1", the norm\'s unit ball. p = 1 is a diamond, p = 2 a circle, and as p grows it becomes a square. Drag the pink point: the same point has a different length under each norm.')}</p>
<div class="sg"><div class="ctl">${controls(C, p)}<div class="btns"><button data-p="1">L1</button><button data-p="2">L2</button><button data-p="10">L∞</button></div>
 <div class="kp" style="grid-template-columns:1fr 1fr 1fr"><div><b data-k="a"></b><span>‖x‖₁</span></div><div><b data-k="b"></b><span>‖x‖₂</span></div><div><b data-k="c"></b><span>‖x‖∞</span></div></div>
 <p class="note" data-k="t"></p></div><svg style="width:100%;max-width:400px;touch-action:none;display:block;margin:auto" role="img" aria-label="norm balls"></svg></div>`;
    const svg = el.querySelector('svg'), P = plane(svg, 5, 400), q = k => el.querySelector(`[data-k=${k}]`);
    const ball = (pp, r, col, op) => { let d = ''; for (let i = 0; i <= 360; i++) { const t = i / 360 * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t);
      const n = pp >= 9.95 ? Math.max(Math.abs(c), Math.abs(s)) : Math.pow(Math.pow(Math.abs(c), pp) + Math.pow(Math.abs(s), pp), 1 / pp); d += (i ? 'L' : 'M') + P.X(r * c / n).toFixed(1) + ',' + P.Y(r * s / n).toFixed(1); }
      return `<path d="${d}Z" fill="${col}" fill-opacity="${op}" stroke="${col}" stroke-width="2"/>`; };
    let V;
    const draw = v => { V = v; const pp = v.p, [x, y] = pt, ax = Math.abs(x), ay = Math.abs(y);
      const n1 = ax + ay, n2 = Math.hypot(x, y), ni = Math.max(ax, ay), np = pp >= 9.95 ? ni : Math.pow(ax ** pp + ay ** pp, 1 / pp);
      let g = P.grid + ball(pp, 1, 'var(--h0)', .18) + (np > 0.05 ? ball(pp, np, 'var(--h0)', 0) .replace('stroke-width="2"', 'stroke-width="1.5" stroke-dasharray="6 4"') : '');
      // paths: taxi (L1) and straight (L2)
      g += `<path d="M${P.X(0)},${P.Y(0)}L${P.X(x)},${P.Y(0)}L${P.X(x)},${P.Y(y)}" fill="none" stroke="#f2a900" stroke-width="3"/>`;
      g += `<line x1="${P.X(0)}" y1="${P.Y(0)}" x2="${P.X(x)}" y2="${P.Y(y)}" stroke="var(--ink)" stroke-width="2"/>`;
      g += `<circle cx="${P.X(x)}" cy="${P.Y(y)}" r="7" fill="var(--ha)"/><circle data-h="1" cx="${P.X(x)}" cy="${P.Y(y)}" r="18" fill="var(--ha)" fill-opacity=".15" style="cursor:grab"/>`;
      svg.innerHTML = g;
      q('a').textContent = fmt(n1, 2); q('b').textContent = fmt(n2, 2); q('c').textContent = fmt(ni, 2);
      q('t').innerHTML = L(`Sarı yol: taksi gibi sadece yatay ve dikey gidersin, uzunluk ${fmt(n1, 2)} (L1, Manhattan). Siyah çizgi: kuş uçuşu ${fmt(n2, 2)} (L2, Euclidean). L∞ = ${fmt(ni, 2)}: en uzun tek kenar, satrançta şahın kaç hamlede gideceği. Her zaman ‖x‖∞ ≤ ‖x‖₂ ≤ ‖x‖₁. Kesikli şekil bu noktanın, seçili norm\'a göre kendi "çemberi".`,
        `Yellow path: like a taxi you only move horizontally and vertically, length ${fmt(n1, 2)} (L1, Manhattan). Black line: as the crow flies, ${fmt(n2, 2)} (L2, Euclidean). L∞ = ${fmt(ni, 2)}: the longest single side, how many moves a chess king needs. Always ‖x‖∞ ≤ ‖x‖₂ ≤ ‖x‖₁. The dashed shape is this point\'s own "circle" under the chosen norm.`); };
    const W = wire(el, C, p, draw);
    el.addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) W.set('p', +b.dataset.p); });
    svg.addEventListener('pointerdown', e => { if (!e.target.closest('[data-h]')) return; drag = true; svg.setPointerCapture(e.pointerId); e.preventDefault(); });
    svg.addEventListener('pointermove', e => { if (!drag) return; pt = P.inv(e).map(t => Math.max(-4.7, Math.min(4.7, Math.round(t * 4) / 4))); draw(V); });
    svg.addEventListener('pointerup', () => drag = false);
  }
};

// Condition number: two nearly parallel lines
SIMS.condnum = {
  get title() { return L('Condition number: küçük bir ölçüm hatası, büyük bir cevap hatası', 'Condition number: a small measurement error, a big answer error'); },
  mount(el) {
    const p = 'r' + (uid++) + '_';
    const C = [{ id: 'ang', label: L('iki doğru arasındaki açı (°)', 'angle between the two lines (°)'), min: 1, max: 90, step: 1, val: 20, f: x => fmt(x, 0) + '°' }, { id: 'eps', label: L('b₂\'deki ölçüm hatası', 'measurement error in b₂'), min: -0.3, max: 0.3, step: 0.01, val: 0.15, f: x => fmt(x, 2) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('İki denklem, iki doğru; çözüm kesiştikleri nokta. İkinci ölçüme küçük bir hata ekle (kesikli doğru). Doğrular dik iken kesişim az kayar; neredeyse paralelken aynı küçük hata çözümü çok uzağa fırlatır.', 'Two equations, two lines; the solution is where they cross. Add a small error to the second measurement (dashed line). When the lines are perpendicular the crossing barely moves; when they are almost parallel the same small error throws the solution far away.')}</p>
<div class="sg"><div class="ctl">${controls(C, p)}
 <div class="kp" style="grid-template-columns:1fr 1fr"><div><b data-k="k"></b><span>${L('condition number κ', 'condition number κ')}</span></div><div><b data-k="m"></b><span>${L('çözüm ne kadar kaydı', 'how far the solution moved')}</span></div></div>
 <p class="note" data-k="t"></p></div><svg style="width:100%;max-width:400px;display:block;margin:auto" role="img" aria-label="condition number"></svg></div>`;
    const svg = el.querySelector('svg'), P = plane(svg, 5, 400), q = k => el.querySelector(`[data-k=${k}]`);
    const draw = v => {
      const th = v.ang * Math.PI / 180, n1 = [0, 1], n2 = [-Math.sin(th), Math.cos(th)]; // line i: n_i · x = b_i; both pass through (1, 1)
      const s = [1, 1], b1 = n1[0] * s[0] + n1[1] * s[1], b2 = n2[0] * s[0] + n2[1] * s[1], b2e = b2 + v.eps;
      const det = n1[0] * n2[1] - n1[1] * n2[0], sol = [(b1 * n2[1] - n1[1] * b2e) / det, (n1[0] * b2e - b1 * n2[0]) / det];
      const a11 = n1[0], a12 = n1[1], a21 = n2[0], a22 = n2[1], tA = a11 * a11 + a12 * a12 + a21 * a21 + a22 * a22, dA = Math.abs(det), r = Math.sqrt(Math.max(0, tA * tA / 4 - dA * dA)), smax = Math.sqrt(tA / 2 + r), smin = Math.sqrt(Math.max(1e-12, tA / 2 - r)), kap = smax / smin;
      const line = (n, b, col, dash) => { const d = [n[1], -n[0]], o = [n[0] * b, n[1] * b]; return `<line x1="${P.X(o[0] - 12 * d[0])}" y1="${P.Y(o[1] - 12 * d[1])}" x2="${P.X(o[0] + 12 * d[0])}" y2="${P.Y(o[1] + 12 * d[1])}" stroke="${col}" stroke-width="2.5" ${dash ? 'stroke-dasharray="7 5"' : ''}/>`; };
      let g = P.grid + line(n1, b1, 'var(--h0)') + line(n2, b2, 'var(--ha)') + (Math.abs(v.eps) > 1e-9 ? line(n2, b2e, 'var(--ha)', 1) : '');
      const inR = Math.abs(sol[0]) < 4.9 && Math.abs(sol[1]) < 4.9;
      g += `<circle cx="${P.X(1)}" cy="${P.Y(1)}" r="6" fill="var(--ink)"/>` + (inR ? `<line x1="${P.X(1)}" y1="${P.Y(1)}" x2="${P.X(sol[0])}" y2="${P.Y(sol[1])}" stroke="#f2a900" stroke-width="3"/><circle cx="${P.X(sol[0])}" cy="${P.Y(sol[1])}" r="7" fill="#f2a900" stroke="#fff" stroke-width="2"/>` : '');
      svg.innerHTML = g;
      const mv = Math.hypot(sol[0] - 1, sol[1] - 1);
      q('k').textContent = fmt(kap, kap < 10 ? 2 : 0); q('m').textContent = Math.abs(v.eps) < 1e-9 ? '0' : fmt(mv, 2) + (inR ? '' : ' ↗');
      q('t').innerHTML = (Math.abs(v.eps) < 1e-9 ? '' : L(`Ölçümdeki hata ${fmt(Math.abs(v.eps), 2)}, çözümdeki kayma ${fmt(mv, 2)}: <b>${fmt(mv / Math.abs(v.eps), 1)} kat</b> büyüdü. `, `The error in the measurement is ${fmt(Math.abs(v.eps), 2)}, the shift in the solution is ${fmt(mv, 2)}: amplified <b>${fmt(mv / Math.abs(v.eps), 1)} times</b>. `))
        + (kap > 20 ? L('Doğrular neredeyse paralel: matrix ill-conditioned. Bu, regression\'da iki feature\'ın neredeyse aynı bilgiyi taşımasıdır (multicollinearity).', 'The lines are almost parallel: the matrix is ill-conditioned. In regression this is two features carrying almost the same information (multicollinearity).') : L('Siyah nokta gerçek çözüm (1, 1), sarı nokta hatalı ölçümle bulunan.', 'The black dot is the true solution (1, 1), the yellow one is what the noisy measurement gives.'));
    };
    wire(el, C, p, draw);
  }
};

// Sparse matrix: ratings stored as CSR
FIGS.sparse = el => {
  const users = ['Ali', 'Ece', 'Can', 'Su', 'Ada', 'Efe'], films = 12;
  const R = [[0, 5, 0, 0, 0, 0, 3, 0, 0, 0, 0, 0], [0, 0, 0, 4, 0, 0, 0, 0, 0, 0, 1, 0], [2, 0, 0, 0, 0, 0, 0, 0, 0, 5, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4], [0, 4, 0, 0, 5, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 3, 0, 0, 0, 0]];
  const val = [], col = [], ptr = [0]; R.forEach(r => { r.forEach((v, j) => { if (v) { val.push(v); col.push(j); } }); ptr.push(val.length); });
  const c = 30, W = 60 + films * c, H = 24 + users.length * c;
  let g = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:${W}px;display:block;margin:auto">`;
  for (let j = 0; j < films; j++) g += `<text x="${60 + j * c + c / 2}" y="16" text-anchor="middle" font-size="11" fill="var(--mute)">F${j + 1}</text>`;
  R.forEach((r, i) => { g += `<text x="52" y="${24 + i * c + c / 2 + 4}" text-anchor="end" font-size="12" fill="var(--ink)">${users[i]}</text>`;
    r.forEach((v, j) => { g += `<rect x="${60 + j * c}" y="${24 + i * c}" width="${c - 2}" height="${c - 2}" rx="4" fill="${v ? 'var(--ha)' : 'var(--soft)'}" fill-opacity="${v ? 0.25 + v * 0.15 : 1}"/>` + (v ? `<text x="${60 + j * c + c / 2 - 1}" y="${24 + i * c + c / 2 + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="var(--ink)">${v}</text>` : ''); }); });
  g += '</svg>';
  const tot = users.length * films, nz = val.length;
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Gerçek hayatta', 'In real life')}</span><h3>${L('Bir film sitesinin puan tablosu neredeyse tamamen boş', 'A movie site\'s rating table is almost entirely empty')}</h3>
  <p class="lead">${L(`6 kullanıcı, 12 film, ${tot} hücre ama sadece ${nz} puan var: tablonun %${fmt(100 * (1 - nz / tot), 0)}'i sıfır (sparsity). Gerçek bir sitede 10 milyon kullanıcı × 50.000 film = 500 milyar hücre olur ve dolu olanlar binde birden azdır.`, `6 users, 12 movies, ${tot} cells but only ${nz} ratings: ${fmt(100 * (1 - nz / tot), 0)}% of the table is zero (sparsity). On a real site 10 million users × 50,000 movies = 500 billion cells, and less than one in a thousand is filled.`)}</p>
  ${g}
  <p class="note" style="font-family:var(--mono,monospace);font-size:13px;line-height:1.7"><b>CSR</b> (Compressed Sparse Row)<br>values&nbsp;&nbsp;= [${val.join(', ')}]<br>col_idx = [${col.join(', ')}]<br>row_ptr = [${ptr.join(', ')}]</p>
  <p class="note">${L(`Sadece sıfır olmayanları sakla: değer, sütun numarası, ve her satırın nerede başladığı. Dense: ${tot} sayı. CSR: ${nz} + ${nz} + ${ptr.length} = ${2 * nz + ptr.length} sayı. 500 milyar hücrelik gerçek tabloda dense hâli float64 ile 4 TB tutar; %0,1 doluluktaki CSR hâli yaklaşık 6 GB.`, `Store only the non-zeros: the value, its column, and where each row starts. Dense: ${tot} numbers. CSR: ${nz} + ${nz} + ${ptr.length} = ${2 * nz + ptr.length} numbers. For the real 500-billion-cell table, the dense float64 version takes 4 TB; the CSR version at 0.1% density takes about 6 GB.`)}</p></div>`;
};


// Jacobian: a curved map looks linear up close
SIMS.jacobian = {
  get title() { return L('Jacobian: eğri bir dönüşüm, yakından bakınca linear', 'Jacobian: a curved map looks linear up close'); },
  mount(el) {
    const p = 'r' + (uid++) + '_';
    const M = {
      sq: { f: ([x, y]) => [x * x - y * y, 2 * x * y], J: ([x, y]) => [[2 * x, -2 * y], [2 * y, 2 * x]], n: 'f(x, y) = (x² − y², 2xy)', Ri: 2.5, Ro: 5 },
      wv: { f: ([x, y]) => [x + 0.6 * Math.sin(1.5 * y), y + 0.6 * Math.sin(1.5 * x)], J: ([x, y]) => [[1, 0.9 * Math.cos(1.5 * y)], [0.9 * Math.cos(1.5 * x), 1]], n: 'f(x, y) = (x + 0.6 sin 1.5y, y + 0.6 sin 1.5x)', Ri: 3, Ro: 3.5 },
      pl: { f: ([r, t]) => [r * Math.cos(t), r * Math.sin(t)], J: ([r, t]) => [[Math.cos(t), -r * Math.sin(t)], [Math.sin(t), r * Math.cos(t)]], n: L('polar → kartezyen: (r, θ) → (r cos θ, r sin θ)', 'polar → Cartesian: (r, θ) → (r cos θ, r sin θ)'), Ri: 3.2, Ro: 3.5 }
    };
    const C = [{ id: 'm', label: L('dönüşüm', 'map'), opts: [['sq', 'x² − y², 2xy'], ['wv', L('dalgalı', 'wavy')], ['pl', 'polar']], val: 'sq' }, { id: 'h', label: L('kare boyu h', 'square size h'), min: 0.05, max: 1, step: 0.05, val: 0.5, f: x => fmt(x, 2) }];
    let pt = [1.2, 0.6], drag = false, V;
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Soldaki küçük pembe kare, sağda eğri bir şekle dönüşüyor. Kesikli mavi paralelkenar ise Jacobian\'ın tahmini: dönüşümü o noktada linear bir matrix gibi düşünürsek kare buraya gider. Kareyi küçült (h): eğri şekil paralelkenara yapışır. Soldaki noktayı sürükle.', 'The small pink square on the left becomes a curved shape on the right. The dashed blue parallelogram is the Jacobian\'s guess: where the square would go if the map were a linear matrix at that point. Shrink the square (h): the curved shape hugs the parallelogram. Drag the point on the left.')}</p>
<div class="ctl" style="display:flex;flex-wrap:wrap;gap:6px 22px">${controls(C, p)}</div>
<div class="two"><svg data-k="a" style="width:100%;max-width:330px;touch-action:none;display:block;margin:auto" role="img" aria-label="input"></svg><svg data-k="b" style="width:100%;max-width:330px;display:block;margin:auto" role="img" aria-label="output"></svg></div>
<div class="kp" style="grid-template-columns:2fr 1fr 1fr;margin-top:10px"><div><b data-k="J" style="font-size:17px"></b><span>${L('Jacobian J (bu noktada)', 'Jacobian J (at this point)')}</span></div><div><b data-k="d"></b><span>det J = ${L('alan çarpanı', 'area factor')}</span></div><div><b data-k="r"></b><span>${L('gerçek alan oranı', 'true area ratio')}</span></div></div>
<p class="note" data-k="t"></p>`;
    const A = el.querySelector('[data-k=a]'), B = el.querySelector('[data-k=b]'), q = k => el.querySelector(`[data-k=${k}]`);
    let Pa, Pb;
    const poly = (P, pts, col, op, dash) => `<path d="${pts.map((v, i) => (i ? 'L' : 'M') + P.X(v[0]).toFixed(1) + ',' + P.Y(v[1]).toFixed(1)).join('')}Z" fill="${col}" fill-opacity="${op}" stroke="${col}" stroke-width="2" ${dash ? 'stroke-dasharray="6 4"' : ''}/>`;
    const area = pts => { let a = 0; pts.forEach((v, i) => { const w = pts[(i + 1) % pts.length]; a += v[0] * w[1] - w[0] * v[1]; }); return Math.abs(a) / 2; };
    const draw = v => { V = v; const m = M[v.m], h = v.h;
      const k1 = Math.round(m.Ri), k2 = Math.round(m.Ro); Pa = plane(A, k1 === m.Ri ? m.Ri : Math.ceil(m.Ri), 330); Pb = plane(B, Math.ceil(m.Ro), 330);
      const sq = []; const N = 40; const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      for (let c = 0; c < 4; c++) { const a = corners[c], b = corners[(c + 1) % 4]; for (let i = 0; i < N; i++) { const t = i / N; sq.push([pt[0] + h / 2 * (a[0] + (b[0] - a[0]) * t), pt[1] + h / 2 * (a[1] + (b[1] - a[1]) * t)]); } }
      const img = sq.map(m.f), J = m.J(pt), f0 = m.f(pt);
      const par = corners.map(([u, w]) => [f0[0] + J[0][0] * u * h / 2 + J[0][1] * w * h / 2, f0[1] + J[1][0] * u * h / 2 + J[1][1] * w * h / 2]);
      // background grid lines mapped
      let ga = Pa.grid, gb = Pb.grid;
      for (let i = -6; i <= 6; i++) { const c = i * 0.5; const l1 = [], l2 = []; for (let j = 0; j <= 60; j++) { const t = -3.2 + j * 6.4 / 60; l1.push(m.f([c, t])); l2.push(m.f([t, c])); }
        gb += [l1, l2].map(l => `<path d="${l.map((v, i) => (i ? 'L' : 'M') + Pb.X(v[0]).toFixed(1) + ',' + Pb.Y(v[1]).toFixed(1)).join('')}" fill="none" stroke="var(--h0)" stroke-opacity=".12"/>`).join(''); }
      ga += poly(Pa, sq, 'var(--ha)', .3) + `<circle cx="${Pa.X(pt[0])}" cy="${Pa.Y(pt[1])}" r="5" fill="var(--ha)"/><circle data-h="1" cx="${Pa.X(pt[0])}" cy="${Pa.Y(pt[1])}" r="18" fill="var(--ha)" fill-opacity=".12" style="cursor:grab"/>`;
      gb += poly(Pb, img, 'var(--ha)', .3) + poly(Pb, par, 'var(--h0)', 0, 1) + `<circle cx="${Pb.X(f0[0])}" cy="${Pb.Y(f0[1])}" r="5" fill="var(--ha)"/>`;
      A.innerHTML = ga + lbl(8, 20, L('girdi', 'input'), 'var(--mute)'); B.innerHTML = gb + lbl(8, 20, L('çıktı', 'output'), 'var(--mute)');
      const det = J[0][0] * J[1][1] - J[0][1] * J[1][0], ratio = area(img) / (h * h);
      q('J').textContent = `[[${fmt(J[0][0], 2)}, ${fmt(J[0][1], 2)}], [${fmt(J[1][0], 2)}, ${fmt(J[1][1], 2)}]]`; q('d').textContent = fmt(det, 2); q('r').textContent = fmt(ratio, 2);
      q('t').innerHTML = `${m.n}. ` + L(`Jacobian'ın her satırı bir çıktının gradient'i: 1. satır "x-çıktısı girdilere göre nasıl değişir", 2. satır "y-çıktısı". |det J| ≈ ${fmt(Math.abs(det), 2)}: bu noktanın yakınında alanlar yaklaşık bu kadar büyür. h küçüldükçe gerçek oran det J'ye yaklaşır.`, `Each row of the Jacobian is the gradient of one output: row 1 is "how the x-output changes with the inputs", row 2 "the y-output". |det J| ≈ ${fmt(Math.abs(det), 2)}: near this point, areas grow by about this much. As h shrinks, the true ratio approaches det J.`);
    };
    const W = wire(el, C, p, draw);
    A.addEventListener('pointerdown', e => { if (!e.target.closest('[data-h]')) return; drag = true; A.setPointerCapture(e.pointerId); e.preventDefault(); });
    A.addEventListener('pointermove', e => { if (!drag) return; const R = M[V.m].Ri - 0.2; pt = Pa.inv(e).map(t => Math.max(-R, Math.min(R, Math.round(t * 10) / 10))); draw(V); });
    A.addEventListener('pointerup', () => drag = false);
    el.querySelector('#' + p + 'm').addEventListener('change', () => { pt = V.m === 'pl' ? [2, 0.8] : V.m === 'wv' ? [0.5, 0.5] : [1.2, 0.6]; draw(W.read()); });
  }
};

// Backprop on one neuron: forward values and backward gradients
SIMS.backprop1 = {
  get title() { return L('Chain rule iş başında: tek bir neuron\'da backpropagation', 'The chain rule at work: backpropagation on one neuron'); },
  mount(el) {
    const p = 'r' + (uid++) + '_';
    const C = [{ id: 'x', label: 'x (input)', min: -2, max: 2, step: 0.1, val: 1.5, f: x => fmt(x, 1) }, { id: 'w', label: 'w (weight)', min: -2, max: 2, step: 0.01, val: 0.8, f: x => fmt(x, 1) }, { id: 'b', label: 'b (bias)', min: -2, max: 2, step: 0.01, val: -0.5, f: x => fmt(x, 1) }, { id: 't', label: L('t (hedef)', 't (target)'), min: 0, max: 1, step: 0.05, val: 1, f: x => fmt(x, 2) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Üstte siyah sayılar ileri geçiş (forward): değerler soldan sağa akar. Altta pembe sayılar geri geçiş (backward): her kutu, loss\'un kendisine göre türevini sağdan aldığı sayıyla kendi yerel türevini çarparak bulur. Bu, chain rule\'un ta kendisidir.', 'Black numbers on top are the forward pass: values flow left to right. Pink numbers below are the backward pass: each box gets the loss\'s derivative with respect to itself by multiplying the number from its right by its own local derivative. That is the chain rule itself.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div style="overflow-x:auto"><svg role="img" aria-label="computational graph" style="width:100%;min-width:620px;height:auto;display:block"></svg></div>
<div class="btns"><button data-s="1">${L('Bir gradient descent adımı (lr = 0,5)', 'One gradient descent step (lr = 0.5)')}</button></div>
<p class="note" data-k="t"></p>`;
    const svg = el.querySelector('svg'), q = k => el.querySelector(`[data-k=${k}]`);
    const sig = z => 1 / (1 + Math.exp(-z));
    let W;
    const draw = v => {
      const z = v.w * v.x + v.b, y = sig(z), Ls = (y - v.t) ** 2;
      const dy = 2 * (y - v.t), dz = dy * y * (1 - y), dw = dz * v.x, db = dz, dx = dz * v.w;
      const Wd = 760, H = 250; svg.setAttribute('viewBox', `0 0 ${Wd} ${H}`);
      const nodes = [[60, 50, 'x', v.x, dx], [60, 150, 'w', v.w, dw], [250, 100, 'z = wx + b', z, dz], [250, 205, 'b', v.b, db], [450, 100, 'y = σ(z)', y, dy], [650, 100, 'L = (y − t)²', Ls, 1]];
      let g = '';
      const edge = (a, b, dy = 0) => `<line x1="${nodes[a][0] + 52}" y1="${nodes[a][1]}" x2="${nodes[b][0] - 64}" y2="${nodes[b][1] + dy}" stroke="var(--line)" stroke-width="3" marker-end="url(#${p}ar)"/>`;
      g += `<defs><marker id="${p}ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0L10,5L0,10z" fill="var(--mute)"/></marker></defs>`;
      g += edge(0, 2, -10) + edge(1, 2, 10) + `<line x1="250" y1="180" x2="250" y2="128" stroke="var(--line)" stroke-width="3" marker-end="url(#${p}ar)"/>` + edge(2, 4) + edge(4, 5);
      nodes.forEach(([x, y0, n, val, gr], i) => { const w = i >= 2 && i !== 3 ? 124 : 100;
        g += `<rect x="${x - w / 2}" y="${y0 - 24}" width="${w}" height="48" rx="10" fill="var(--soft)" stroke="${i === 5 ? 'var(--ha)' : 'var(--line)'}"/><text x="${x}" y="${y0 - 5}" text-anchor="middle" font-size="12.5" fill="var(--mute)">${n}</text><text x="${x}" y="${y0 + 15}" text-anchor="middle" font-size="15" font-weight="700" fill="var(--ink)">${fmt(val, 3)}</text>`;
        g += `<text x="${x}" y="${y0 + (i === 2 ? -32 : 42)}" text-anchor="middle" font-size="13" font-weight="700" style="fill:var(--ha)">∂L/∂${n.split(' ')[0]} = ${fmt(gr, 3)}</text>`; });
      svg.innerHTML = g;
      const e = 1e-5, num = ((sig((v.w + e) * v.x + v.b) - v.t) ** 2 - (sig((v.w - e) * v.x + v.b) - v.t) ** 2) / (2 * e);
      q('t').innerHTML = L(`Zincir: ∂L/∂w = ∂L/∂y · ∂y/∂z · ∂z/∂w = ${fmt(dy, 3)} · ${fmt(y * (1 - y), 3)} · ${fmt(v.x, 2)} = <b>${fmt(dw, 4)}</b>. Kontrol (sayısal türev, w'yi ±0,00001 oynatarak): ${fmt(num, 4)}. ${dw > 0 ? 'Pozitif: w\'yi azaltmak loss\'u azaltır.' : dw < 0 ? 'Negatif: w\'yi artırmak loss\'u azaltır.' : ''}`,
        `Chain: ∂L/∂w = ∂L/∂y · ∂y/∂z · ∂z/∂w = ${fmt(dy, 3)} · ${fmt(y * (1 - y), 3)} · ${fmt(v.x, 2)} = <b>${fmt(dw, 4)}</b>. Check (numerical derivative, nudging w by ±0.00001): ${fmt(num, 4)}. ${dw > 0 ? 'Positive: decreasing w lowers the loss.' : dw < 0 ? 'Negative: increasing w lowers the loss.' : ''}`);
      return { dw, db };
    };
    W = wire(el, C, p, draw);
    el.addEventListener('click', e => { if (!e.target.closest('[data-s]')) return; const v = W.read(), { dw, db } = draw(v), cl = t => Math.max(-2, Math.min(2, t));
      el.querySelector('#' + p + 'w').value = cl(v.w - 0.5 * dw); el.querySelector('#' + p + 'b').value = cl(v.b - 0.5 * db); draw(W.read()); });
  }
};


// Roles: skills radar + who-does-what quiz
SIMS.roles = {
  get title() { return L('Hangi rol neyi ne kadar yapar?', 'Which role does what, and how much?'); },
  mount(el) {
    const ax = [['SQL', 'SQL'], ['Statistics', 'Statistics'], ['ML', 'ML'], ['Software eng.', ''], ['Data pipelines', 'Data pipelines'], ['Cloud / infra', 'Cloud / infra'], ['Visualization', 'Visualization'], [L('İş ve iletişim', 'Business / comm.'), '']];
    const R = {
      da: { n: 'Data analyst', c: '#2457c5', v: [5, 3, 1, 1, 2, 1, 5, 5], d: L('Soruları SQL ve dashboard\'larla cevaplar: "geçen ay satışlar neden düştü?" İş ekipleriyle en çok konuşan roldür.', 'Answers questions with SQL and dashboards: "why did sales drop last month?" The role that talks most with business teams.') },
      ae: { n: 'Analytics engineer', c: '#7b2cbf', v: [5, 2, 1, 3, 4, 2, 3, 3], d: L('Ham tabloları temiz, test edilmiş, dokümante edilmiş modellere dönüştürür (örneğin dbt ile). Analyst ile data engineer arasında köprüdür.', 'Turns raw tables into clean, tested, documented models (for example with dbt). The bridge between analysts and data engineers.') },
      ds: { n: 'Data scientist', c: '#e0115f', v: [4, 5, 4, 2, 2, 2, 4, 4], d: L('Deney tasarlar, model kurar, sonuçların gerçekten anlamlı olup olmadığını sorgular: "Bu kampanya satışı artırdı mı, yoksa şans mı?"', 'Designs experiments, builds models, asks whether results are real: "did this campaign raise sales, or was it luck?"') },
      mle: { n: 'ML engineer', c: '#f2a900', v: [3, 3, 5, 5, 3, 4, 1, 2], d: L('Modeli dizüstü bilgisayardan çıkarıp milyonlarca isteğe cevap veren, izlenen, güncellenen bir servise dönüştürür.', 'Takes the model off the laptop and turns it into a service that answers millions of requests, is monitored and gets updated.') },
      de: { n: 'Data engineer', c: '#2a9d8f', v: [5, 1, 1, 4, 5, 5, 1, 2], d: L('Verinin doğru, zamanında ve güvenilir şekilde akmasını sağlar: pipeline\'lar, data warehouse, streaming. Onun işi yoksa diğerlerinin de işi yoktur.', 'Makes sure data flows correctly, on time and reliably: pipelines, the data warehouse, streaming. Without their work, no one else can work.') },
      rs: { n: 'Research scientist', c: '#6c757d', v: [1, 5, 5, 3, 1, 2, 2, 2], d: L('Yeni yöntemler geliştirir, makale okur ve yazar. Büyük şirketlerin araştırma laboratuvarlarında ve üniversitelerde.', 'Develops new methods, reads and writes papers. In big companies\' research labs and universities.') }
    };
    const T = [[L('Yönetim için haftalık satış dashboard\'u hazırlamak', 'Build a weekly sales dashboard for management'), 'da'], [L('Her gece çalışan ve 40 kaynaktan veri çeken bir pipeline kurmak', 'Build a nightly pipeline that pulls data from 40 sources'), 'de'], [L('Yeni ödeme sayfasının dönüşümü artırıp artırmadığını A/B testi ile ölçmek', 'Measure with an A/B test whether the new checkout page raises conversion'), 'ds'], [L('Öneri modelini saniyede 5.000 isteğe 50 ms\'de cevap verecek şekilde servis etmek', 'Serve the recommendation model at 5,000 requests per second within 50 ms'), 'mle'], [L('"Aktif müşteri" tanımını tek bir test edilmiş tabloda herkes için sabitlemek', 'Pin down the definition of "active customer" in one tested table for everyone'), 'ae'], [L('Uzun metinler için daha az bellek kullanan yeni bir attention mekanizması önermek', 'Propose a new attention mechanism that uses less memory for long texts'), 'rs'], [L('Hangi müşterilerin ayrılacağını tahmin eden bir model geliştirmek', 'Develop a model that predicts which customers will churn'), 'ds'], [L('Production\'daki modelin performansı düşünce otomatik alarm kurmak', 'Set up an automatic alert when the production model\'s performance drops'), 'mle']];
    let sel = new Set(['da', 'ds', 'mle']), qi = 0, score = 0, answered = false;
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Rolleri seçerek karşılaştır. 0 = hiç, 5 = işin merkezinde. Rakamlar tipik bir ilanın ortalaması; şirketten şirkete değişir. Altta: "bu görevi kim yapar?" mini quiz.', 'Pick roles to compare. 0 = not at all, 5 = the heart of the job. The numbers are a typical job ad\'s average; they vary by company. Below: a mini quiz, "who does this task?"')}</p>
<div class="btns" data-k="rb">${Object.entries(R).map(([k, r]) => `<button data-r="${k}" style="border-color:${r.c}">${r.n}</button>`).join('')}</div>
<div class="two" style="align-items:center"><svg viewBox="0 0 500 380" style="width:100%;max-width:500px;display:block;margin:auto" role="img" aria-label="skills radar"></svg><div data-k="desc"></div></div>
<div style="margin-top:16px;padding:14px;border:1px solid var(--line);border-radius:12px"><b>${L('Bu görevi kim yapar?', 'Who does this task?')}</b> <span data-k="sc" style="float:right;color:var(--mute)"></span><p data-k="q" style="margin:8px 0;font-size:16px"></p><div class="btns" data-k="qb">${Object.entries(R).map(([k, r]) => `<button data-a="${k}">${r.n}</button>`).join('')}</div><p class="note" data-k="fb"></p></div>`;
    const svg = el.querySelector('svg'), q = k => el.querySelector(`[data-k=${k}]`), cx = 250, cy = 190, rad = 130, n = ax.length;
    const P = (i, v) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + Math.cos(a) * rad * v / 5, cy + Math.sin(a) * rad * v / 5]; };
    const draw = () => {
      let g = '';
      for (let r = 1; r <= 5; r++) g += `<polygon points="${ax.map((_, i) => P(i, r).join(',')).join(' ')}" fill="none" stroke="var(--line)"/>`;
      ax.forEach((a, i) => { const [x, y] = P(i, 5), [tx, ty] = P(i, 6.1); g += `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="var(--line)"/><text x="${tx}" y="${ty + 4}" text-anchor="${Math.abs(tx - cx) < 10 ? 'middle' : tx > cx ? 'start' : 'end'}" font-size="12" style="fill:var(--ink)">${a[0]}</text>`; });
      [...sel].forEach(k => { const r = R[k]; g += `<polygon points="${r.v.map((v, i) => P(i, v).join(',')).join(' ')}" fill="${r.c}" fill-opacity=".14" stroke="${r.c}" stroke-width="2.5"/>`; });
      svg.innerHTML = g;
      el.querySelectorAll('[data-r]').forEach(b => { const on = sel.has(b.dataset.r); b.style.background = on ? R[b.dataset.r].c : ''; b.style.color = on ? '#fff' : ''; });
      q('desc').innerHTML = [...sel].map(k => `<p style="margin:6px 0"><b style="color:${R[k].c}">${R[k].n}:</b> ${R[k].d}</p>`).join('') || `<p class="note">${L('Bir rol seç.', 'Pick a role.')}</p>`;
    };
    const quiz = () => { q('q').textContent = `${qi + 1}/${T.length}. ${T[qi][0]}`; q('sc').textContent = `${score}/${T.length}`; q('fb').innerHTML = ''; answered = false; };
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-r]'); if (b) { const k = b.dataset.r; sel.has(k) ? sel.delete(k) : sel.add(k); draw(); return; }
      const a = e.target.closest('[data-a]'); if (!a) return;
      if (answered) { qi = (qi + 1) % T.length; if (!qi) score = 0; quiz(); return; }
      answered = true; const ok = a.dataset.a === T[qi][1]; if (ok) score++;
      q('sc').textContent = `${score}/${T.length}`;
      q('fb').innerHTML = (ok ? '✅ ' + L('Doğru.', 'Right.') : '❌ ' + L(`En tipik cevap: <b>${R[T[qi][1]].n}</b>.`, `The most typical answer: <b>${R[T[qi][1]].n}</b>.`)) + ' ' + L('Küçük şirketlerde aynı kişi birkaç rolü birden yapar. Devam etmek için herhangi bir düğmeye bas.', 'In small companies one person covers several roles. Press any button to continue.');
    });
    draw(); quiz();
  }
};


// Problem framing: pick the threshold by money, not accuracy
SIMS.framing = {
  get title() { return L('Doğru metric: accuracy değil, kâr', 'The right metric: profit, not accuracy'); },
  mount(el) {
    const p = 'r' + (uid++) + '_';
    const C = [{ id: 'th', label: L('model eşiği (bu skorun üstüne teklif)', 'model threshold (offer above this score)'), min: 0.05, max: 0.95, step: 0.01, val: 0.5, f: x => fmt(x, 2) },
      { id: 'v', label: L('kurtarılan müşterinin değeri (TL)', 'value of a saved customer (TL)'), min: 200, max: 5000, step: 100, val: 2000, f: x => fmt(x, 0) },
      { id: 'c', label: L('teklifin maliyeti (TL / kişi)', 'cost of the offer (TL / person)'), min: 10, max: 500, step: 10, val: 100, f: x => fmt(x, 0) },
      { id: 's', label: L('teklifi alan ayrılacak müşteriyi kalma ihtimali', 'chance the offer keeps a leaving customer'), min: 0.05, max: 1, step: 0.05, val: 0.3, f: x => pct(x, 0) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('10.000 müşterinin %5\'i önümüzdeki ay ayrılacak. Bir model her müşteriye bir risk skoru veriyor; eşiğin üstündekilere indirim teklif ediliyor. Hangi eşik en iyi? Accuracy\'nin en yüksek olduğu eşik ile kârın en yüksek olduğu eşik farklı.', '5% of 10,000 customers will leave next month. A model gives each customer a risk score; customers above the threshold get a discount offer. Which threshold is best? The threshold with the highest accuracy and the one with the highest profit are different.')}</p>
<div class="sg"><div class="ctl">${controls(C, p)}
 <div class="kp" style="grid-template-columns:1fr 1fr"><div><b data-k="pr"></b><span>${L('bu eşikte kâr', 'profit at this threshold')}</span></div><div><b data-k="ac"></b><span>accuracy</span></div><div><b data-k="bt"></b><span>${L('en kârlı eşik', 'most profitable threshold')}</span></div><div><b data-k="ba"></b><span>${L('en yüksek accuracy eşiği', 'highest accuracy threshold')}</span></div></div></div>
 <div><svg class="ch" data-k="g" role="img" aria-label="profit curve"></svg><svg class="ch" data-k="b" role="img" aria-label="strategies"></svg></div></div>
<p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), N = 10000, pc = 0.05, mu1 = 0.65, mu0 = 0.35, sd = 0.15;
    const at = (th, v) => { const tp = N * pc * (1 - Phi((th - mu1) / sd)), fp = N * (1 - pc) * (1 - Phi((th - mu0) / sd)), fn = N * pc - tp, tn = N * (1 - pc) - fp;
      return { tp, fp, fn, tn, profit: tp * v.s * v.v - (tp + fp) * v.c, acc: (tp + tn) / N }; };
    const money = x => (x < 0 ? '−' : '') + fmt(Math.abs(x) / 1000, 0) + L(' bin TL', 'k TL');
    const draw = v => {
      const pts = [], ac = []; let best = [0, -1e18], bestA = [0, 0];
      for (let i = 0; i <= 90; i++) { const th = 0.05 + i * 0.01, r = at(th, v); pts.push([th, r.profit]); ac.push([th, r.acc]); if (r.profit > best[1]) best = [th, r.profit]; if (r.acc > bestA[1] + 1e-12) bestA = [th, r.acc]; }
      const lo = Math.min(0, ...pts.map(d => d[1])), hi = Math.max(1000, ...pts.map(d => d[1]));
      const G = frame(q('g'), { x0: 0.05, x1: 0.95, y0: lo, y1: hi * 1.1, h: 220, l: 62, yf: money, tf: x => fmt(x, 1), xl: L('eşik', 'threshold'), yl: L('kâr', 'profit') });
      const cur = at(v.th, v);
      let g = G.ax + `<line x1="${G.X(0.05)}" x2="${G.X(0.95)}" y1="${G.Y(0)}" y2="${G.Y(0)}" stroke="var(--mute)" stroke-dasharray="4 4"/><path d="${path(pts, G.X, G.Y)}" fill="none" stroke="var(--h0)" stroke-width="3"/>`;
      g += `<line x1="${G.X(best[0])}" x2="${G.X(best[0])}" y1="${G.Y(lo)}" y2="${G.Y(hi * 1.1)}" stroke="#2a9d8f" stroke-width="2" stroke-dasharray="5 4"/><line x1="${G.X(bestA[0])}" x2="${G.X(bestA[0])}" y1="${G.Y(lo)}" y2="${G.Y(hi * 1.1)}" stroke="#f2a900" stroke-width="2" stroke-dasharray="5 4"/>`;
      g += `<circle cx="${G.X(v.th)}" cy="${G.Y(cur.profit)}" r="7" fill="var(--ha)" stroke="#fff" stroke-width="2"/>`;
      q('g').innerHTML = g;
      // strategies
      const all = N * pc * v.s * v.v - N * v.c, none = 0, rule = (() => { const tp = N * pc * 0.4, fp = 900; return tp * v.s * v.v - (tp + fp) * v.c; })();
      const S = [[L('Kimseye teklif yok', 'Offer to no one'), none, 'var(--mute)'], [L('Herkese teklif', 'Offer to everyone'), all, '#7b2cbf'], [L('Basit kural (sözleşmesi bitenler)', 'Simple rule (contract ending)'), rule, '#f2a900'], [L('Model, en iyi eşik', 'Model, best threshold'), best[1], '#2a9d8f']];
      const bl = Math.min(0, ...S.map(d => d[1])), bh = Math.max(1, ...S.map(d => d[1]));
      const svgB = q('b'), W = Math.max(280, svgB.clientWidth || 500), H = 150; svgB.setAttribute('viewBox', `0 0 ${W} ${H}`); svgB.style.height = H + 'px';
      const lw = Math.min(210, W * 0.45), X = x => lw + 10 + (x - bl) / (bh - bl) * (W - lw - 80);
      let b = `<line x1="${X(0)}" x2="${X(0)}" y1="4" y2="${H - 4}" stroke="var(--mute)"/>`;
      S.forEach(([n, val, col], i) => { const y = 10 + i * 34; b += `<text x="${lw}" y="${y + 17}" text-anchor="end" font-size="12" style="fill:var(--ink)">${n}</text><rect x="${Math.min(X(0), X(val))}" y="${y + 4}" width="${Math.abs(X(val) - X(0))}" height="20" rx="4" fill="${col}"/><text x="${Math.max(X(0), X(val)) + 6}" y="${y + 18}" font-size="12" font-weight="700" style="fill:var(--ink)">${money(val)}</text>`; });
      svgB.innerHTML = b;
      q('pr').textContent = money(cur.profit); q('ac').textContent = pct(cur.acc, 1); q('bt').textContent = fmt(best[0], 2); q('ba').textContent = fmt(bestA[0], 2);
      q('t').innerHTML = L(`Bu eşikte ${fmt(cur.tp + cur.fp, 0)} kişiye teklif gidiyor; bunların ${fmt(cur.tp, 0)}'i gerçekten ayrılacaktı (TP), ${fmt(cur.fp, 0)}'i zaten kalacaktı (FP, boşa harcanan teklif). ${fmt(cur.fn, 0)} ayrılacak müşteri kaçırılıyor (FN). <b style="color:#f2a900">Sarı çizgi</b> en yüksek accuracy: çok az kişiye teklif vermek, çünkü %95 zaten kalıyor ve her yanlış alarm accuracy\'yi düşürüyor. <b style="color:#2a9d8f">Yeşil çizgi</b> en yüksek kâr. Teklifin maliyetini ya da müşterinin değerini değiştir: en iyi eşik kayar, accuracy\'ninki kaymaz.`,
        `At this threshold ${fmt(cur.tp + cur.fp, 0)} people get the offer; ${fmt(cur.tp, 0)} of them really were leaving (TP), ${fmt(cur.fp, 0)} would have stayed anyway (FP, wasted offers). ${fmt(cur.fn, 0)} leaving customers are missed (FN). The <b style="color:#f2a900">yellow line</b> is the highest accuracy: offering to very few people, because 95% stay anyway and every false alarm lowers accuracy. The <b style="color:#2a9d8f">green line</b> is the highest profit. Change the offer cost or the customer value: the best threshold moves, accuracy\'s does not.`);
    };
    wire(el, C, p, draw);
  }
};


// ML map: which method for which problem
SIMS.mlmap = {
  get title() { return L('Hangi problem için hangi yöntem? Soruları cevapla', 'Which method for which problem? Answer the questions'); },
  mount(el) {
    const Q = {
      s: { q: L('Ne yapmak istiyorsun?', 'What do you want to do?'), o: [[L('Bir cevabı tahmin etmek (geçmiş örneklerde cevap belli)', 'Predict an answer (past examples have the answer)'), 'sup'], [L('Cevap yok; verideki yapıyı keşfetmek', 'No answer; discover structure in the data'), 'uns'], [L('Bir eylemin etkisini ölçmek', 'Measure the effect of an action'), 'L_causal'], [L('Deneme yanılmayla en iyi kararları öğrenmek', 'Learn the best decisions by trial and error'), 'L_rl'], [L('Yeni metin, görüntü ya da ses üretmek', 'Generate new text, images or sound'), 'L_gen'], [L('Kısıtlar altında en iyi planı bulmak', 'Find the best plan under constraints'), 'L_or']] },
      sup: { q: L('Tahmin edeceğin cevap ne tür?', 'What kind of answer will you predict?'), o: [[L('Bir sayı (fiyat, süre, miktar)', 'A number (price, duration, amount)'), 'L_reg'], [L('Bir kategori (evet/hayır, tür)', 'A category (yes/no, type)'), 'L_cls'], [L('Bir sıralama (hangisi önce)', 'An ordering (which first)'), 'L_rank'], [L('Zaman içinde gelecek değerler', 'Future values over time'), 'L_ts']] },
      uns: { q: L('Ne arıyorsun?', 'What are you looking for?'), o: [[L('Benzer olanların grupları', 'Groups of similar things'), 'L_clu'], [L('Daha az sütunla aynı bilgi', 'The same information in fewer columns'), 'L_dim'], [L('Olağandışı, tuhaf kayıtlar', 'Unusual, odd records'), 'L_ano'], [L('Birlikte görülen şeyler', 'Things that appear together'), 'L_ass'], [L('Kim kiminle bağlantılı', 'Who is connected to whom'), 'L_graph']] }
    };
    const F = {
      L_reg: ['Regression', L('Bir evin fiyatını metrekaresinden, konumundan, yaşından tahmin etmek.', 'Predicting a house\'s price from its size, location and age.'), 'Linear regression, Ridge/Lasso, Random Forest, XGBoost', [['dogrusal-regresyon', 'Linear regression'], ['regularization', 'Regularization'], ['regresyon-metrik', 'Regression metrics']]],
      L_cls: ['Classification', L('Bir e-postanın spam olup olmadığını, bir kredi başvurusunun riskli olup olmadığını tahmin etmek.', 'Predicting whether an e-mail is spam, or whether a loan application is risky.'), 'Logistic regression, Naive Bayes, Decision tree, Random Forest, XGBoost, neural network', [['lojistik', 'Logistic regression'], ['karar-agaci', 'Decision trees'], ['confusion', 'Confusion matrix']]],
      L_rank: ['Ranking', L('Bir arama sorgusunda hangi sonucun en üstte gösterileceği; bir kullanıcıya hangi filmin önerileceği.', 'Which result goes on top for a search query; which movie to recommend to a user.'), 'Learning to rank, collaborative filtering, matrix factorization', [['recsys', 'Recommender systems'], ['ranking-metrics', 'Ranking metrics']]],
      L_ts: ['Time series forecasting', L('Bir marketin önümüzdeki haftaki ekmek satışını, elektrik şirketinin yarınki tüketimi tahmin etmesi.', 'A supermarket forecasting next week\'s bread sales; a power company forecasting tomorrow\'s demand.'), 'Exponential smoothing, ARIMA, gradient boosting with lag features, LSTM', [['ts-bilesenler', 'Time series components'], ['arima', 'ARIMA'], ['ts-ml', 'ML for time series']]],
      L_clu: ['Clustering', L('Müşterileri alışveriş alışkanlıklarına göre "indirim avcıları", "sadık müşteriler" gibi segmentlere ayırmak.', 'Splitting customers into segments such as "bargain hunters" and "loyal customers" by their shopping habits.'), 'K-Means, hierarchical clustering, DBSCAN, Gaussian Mixture', [['kmeans', 'K-Means'], ['hiyerarsik', 'Hierarchical clustering'], ['gmm', 'GMM']]],
      L_dim: ['Dimensionality reduction', L('100 soruluk bir anketi 5 temel kişilik boyutuna indirgemek; yüksek boyutlu veriyi 2 boyutta çizmek.', 'Reducing a 100-question survey to 5 core personality dimensions; drawing high-dimensional data in 2D.'), 'PCA, SVD, t-SNE, UMAP, autoencoder', [['pca', 'PCA'], ['matris-ayristirma', 'Eigenvalues and SVD']]],
      L_ano: ['Anomaly detection', L('Kredi kartında alışılmadık bir harcama, bir fabrika makinesinde arızadan önceki tuhaf titreşim.', 'An unusual credit card purchase; an odd vibration in a factory machine before it fails.'), 'Z-score/IQR, Isolation Forest, LOF, one-class SVM, autoencoder', [['anomali-istatistik', 'Statistical methods'], ['anomali-yakinlik', 'LOF'], ['anomali-yuksek-boyut', 'Isolation Forest']]],
      L_ass: ['Association rules', L('"Bebek bezi alan ekmek de alıyor": marketin rafları ve kampanyaları için.', '"People who buy diapers also buy bread": for a supermarket\'s shelves and promotions.'), 'Apriori, FP-Growth', [['apriori', 'Apriori']]],
      L_graph: ['Graph / network analysis', L('Bir sosyal ağda en etkili kişileri, bir dolandırıcılık halkasını, şehir içinde en kısa yolu bulmak.', 'Finding the most influential people in a social network, a fraud ring, or the shortest route in a city.'), 'Centrality, community detection, shortest path, GNN', [['centrality', 'Centrality'], ['community', 'Community detection'], ['graph-ml', 'Graph ML']]],
      L_causal: ['Causal inference / A/B testing', L('Yeni ödeme sayfası satışı gerçekten artırdı mı? Bir ilaç gerçekten işe yarıyor mu?', 'Did the new checkout page really raise sales? Does a drug really work?'), 'A/B test, regression with controls, matching, difference-in-differences, Double ML, uplift', [['ab-testi', 'A/B testing'], ['double-ml', 'Double ML'], ['uplift', 'Uplift modeling']]],
      L_rl: ['Reinforcement learning', L('Bir robotun yürümeyi, bir programın satranç oynamayı, bir sistemin dinamik fiyatlamayı deneyerek öğrenmesi.', 'A robot learning to walk, a program learning chess, a system learning dynamic pricing by trying.'), 'Multi-armed bandits, Q-learning, policy gradient', [['rl', 'Reinforcement learning']]],
      L_gen: ['Generative AI', L('Bir sohbet asistanı, metinden görüntü üreten bir model, bir müşteri hizmetleri botu.', 'A chat assistant, a text-to-image model, a customer service bot.'), 'LLM (transformer), RAG, fine-tuning, VAE, GAN, diffusion', [['llm', 'How an LLM works'], ['rag', 'RAG'], ['generative', 'Generative models']]],
      L_or: ['Optimization / Operations research', L('Kargo araçlarının rotası, hemşirelerin vardiya planı, bir fabrikanın üretim karışımı.', 'Delivery truck routes, nurse shift schedules, a factory\'s production mix.'), 'Linear/integer programming, heuristics, metaheuristics (genetic algorithm, simulated annealing)', [['linear-programming', 'Linear programming'], ['integer-programming', 'Integer programming'], ['heuristik-temel', 'Heuristics']]]
    };
    let path = ['s'];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Bir problemin hangi aileye girdiğini bulmak, doğru araca ulaşmanın yarısıdır. Soruları cevapla; sonunda problemin adı, gerçek hayattan bir örnek, tipik algoritmalar ve bu sitedeki ilgili konular çıkacak.', 'Finding which family a problem belongs to is half the way to the right tool. Answer the questions; at the end you get the problem\'s name, a real-life example, typical algorithms and the related topics on this site.')}</p>
<div data-k="crumb" class="note" style="margin-bottom:8px"></div><div data-k="body"></div>`;
    const q = k => el.querySelector(`[data-k=${k}]`);
    const draw = () => {
      const cur = path.at(-1);
      q('crumb').innerHTML = path.length > 1 ? `<button data-back="1">← ${L('Geri', 'Back')}</button> <button data-reset="1">${L('Baştan', 'Start over')}</button>` : '';
      if (Q[cur]) { q('body').innerHTML = `<p style="font-size:17px;font-weight:700;margin:6px 0 10px">${Q[cur].q}</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:8px">${Q[cur].o.map(([t, k]) => `<button data-go="${k}" style="text-align:left;padding:12px 14px;line-height:1.35">${t}</button>`).join('')}</div>`; return; }
      const [n, ex, alg, links] = F[cur];
      q('body').innerHTML = `<div style="border:2px solid var(--h0);border-radius:14px;padding:16px"><div style="font-size:22px;font-weight:800;color:var(--h0)">${n}</div>
        <p style="margin:10px 0"><b>${L('Gerçek hayatta:', 'In real life:')}</b> ${ex}</p><p style="margin:10px 0"><b>${L('Tipik algoritmalar:', 'Typical algorithms:')}</b> ${alg}</p>
        <p style="margin:10px 0 0"><b>${L('Bu sitede:', 'On this site:')}</b> ${links.map(([id, t]) => `<a href="#${id}">${t}</a>`).join(' · ')}</p></div>`;
    };
    el.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) { path.push(g.dataset.go); draw(); return; }
      if (e.target.closest('[data-back]')) { path.pop(); draw(); } if (e.target.closest('[data-reset]')) { path = ['s']; draw(); } });
    draw();
  }
};

// AI / ML / DL / GenAI nested map with statistics
FIGS.aimap = el => {
  const W = 700, H = 430;
  let g = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:${W}px;display:block;margin:auto" role="img" aria-label="AI map">`;
  g += `<rect x="12" y="10" width="${W - 24}" height="${H - 20}" rx="18" fill="none" stroke="var(--mute)" stroke-dasharray="7 5"/><text x="28" y="36" font-weight="700" style="fill:var(--mute)">Data science</text>`;
  const E = (cx, cy, rx, ry, c, op) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${c}" fill-opacity="${op}" stroke="${c}" stroke-width="2"/>`;
  const T = (x, y, t, c, o = {}) => t.split('\n').map((l, k) => `<text x="${x}" y="${y + k * (o.lh || 15)}" text-anchor="${o.a || 'middle'}" font-size="${o.fs || 12}" ${o.b ? 'font-weight="700"' : ''} style="fill:${c}">${l}</text>`).join('');
  g += E(250, 225, 215, 180, '#2457c5', .05) + E(270, 255, 160, 135, '#2457c5', .08) + E(285, 290, 100, 85, '#e0115f', .08) + E(295, 312, 55, 45, '#e0115f', .14);
  g += E(530, 250, 150, 125, '#f2a900', .1);
  g += T(250, 70, 'Artificial Intelligence', '#2457c5', { fs: 15, b: 1 }) + T(250, 92, L('kural tabanlı sistemler, arama, planlama', 'rule-based systems, search, planning'), 'var(--ink)');
  g += T(250, 145, 'Machine Learning', '#2457c5', { fs: 15, b: 1 }) + T(285, 230, 'Deep Learning', '#e0115f', { fs: 14, b: 1 }) + T(295, 308, 'Generative AI\nLLM', '#e0115f', { fs: 11.5, b: 1, lh: 14 });
  g += T(575, 170, 'Statistics', '#b37d00', { fs: 15, b: 1 }) + T(400, 250, L('regression\nBayesian\nyöntemler', 'regression\nBayesian\nmethods'), 'var(--ink)', { fs: 11 }) + T(580, 250, L('hypothesis testing\ninference\ndeney tasarımı', 'hypothesis testing\ninference\nexperiment design'), 'var(--ink)');
  g += T(W - 28, H - 24, L('SQL, EDA, visualization, data engineering, iletişim', 'SQL, EDA, visualization, data engineering, communication'), 'var(--ink)', { a: 'end' });
  g += '</svg>';
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Harita', 'Map')}</span><h3>${L('AI, ML, deep learning, statistics ve data science nerede kesişir?', 'Where do AI, ML, deep learning, statistics and data science meet?')}</h3>${g}
  <p class="note">${L('İç içe halkalar: her deep learning modeli bir ML modelidir, her ML modeli bir AI yöntemidir; tersi doğru değil. Statistics ML ile büyük ölçüde örtüşür (regression ikisinde de var). Data science hepsini ve fazlasını kapsayan bir meslektir.', 'Nested rings: every deep learning model is an ML model, every ML model is an AI method; not the other way round. Statistics overlaps heavily with ML (regression lives in both). Data science is a profession that spans all of them and more.')}</p></div>`;
};


// Lanczos log-gamma and Beta helpers
const lgamma = z => { if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - lgamma(1 - z); z -= 1; const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7]; let x = c[0]; for (let i = 1; i < 9; i++) x += c[i] / (z + i); const t = z + 7.5; return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x); };
const betaPdf = (x, a, b) => x <= 0 || x >= 1 ? 0 : Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x) + lgamma(a + b) - lgamma(a) - lgamma(b));
const lchoose = (n, k) => lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1);

// Two lenses on the same coin: frequentist vs Bayesian
SIMS.twolens = {
  get title() { return L('Aynı para, iki bakış: frequentist ve Bayesian', 'One coin, two lenses: frequentist and Bayesian'); },
  mount(el) {
    const p = 'r' + (uid++) + '_';
    const C = [{ id: 'n', label: L('atış sayısı n', 'number of flips n'), min: 2, max: 200, step: 1, val: 10, f: x => fmt(x, 0) },
      { id: 'k', label: L('yazı sayısı k', 'number of heads k'), min: 0, max: 200, step: 1, val: 8, f: x => fmt(x, 0) },
      { id: 'pr', label: L('Bayesian prior (önceki inanç)', 'Bayesian prior (belief before data)'), opts: [['1,1', L('Düz: her olasılık eşit', 'Flat: every value equally likely')], ['20,20', L('"Paralar genelde adildir"', '"Coins are usually fair"')], ['100,100', L('Çok emin: bu para kesin adil', 'Very sure: this coin is fair')], ['2,8', L('"Bu para hileli, tura atıyor"', '"This coin is rigged towards tails"')]], val: '20,20' }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Bir arkadaşın parayı n kez attı, k kez yazı geldi. Soru: bu para adil mi, yazı gelme olasılığı p ne? Solda frequentist cevap, sağda Bayesian cevap. Prior\'u ve veri miktarını değiştir: veri arttıkça iki cevap birbirine yaklaşır.', 'A friend flipped a coin n times and got k heads. The question: is the coin fair, what is the probability of heads p? On the left the frequentist answer, on the right the Bayesian one. Change the prior and the amount of data: as data grows, the two answers converge.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div class="two"><div><p class="cap"><b>Frequentist</b></p><svg class="ch" data-k="f"></svg><p class="note" data-k="ft"></p></div><div><p class="cap"><b>Bayesian</b></p><svg class="ch" data-k="b"></svg><p class="note" data-k="bt"></p></div></div>`;
    const q = k => el.querySelector(`[data-k=${k}]`);
    const draw = v => {
      const n = v.n, k = Math.min(v.k, n); if (v.k > n) { el.querySelector('#' + p + 'k').value = n; el.querySelector('#' + p + 'ko').textContent = n; }
      const ph = k / n, se = Math.sqrt(Math.max(ph * (1 - ph), 1e-9) / n);
      // Wilson interval (behaves at the edges)
      const z = 1.96, den = 1 + z * z / n, cen = (ph + z * z / (2 * n)) / den, hw = z * Math.sqrt(ph * (1 - ph) / n + z * z / (4 * n * n)) / den, lo = cen - hw, hi = cen + hw;
      const pmf = j => Math.exp(lchoose(n, j) + n * Math.log(0.5)), p0 = pmf(k); let pv = 0; for (let j = 0; j <= n; j++) if (pmf(j) <= p0 * (1 + 1e-9)) pv += pmf(j); pv = Math.min(1, pv);
      // frequentist chart: sampling distribution of k under H0 (fair coin)
      const ymax = Math.max(...Array.from({ length: n + 1 }, (_, j) => pmf(j))) * 1.15;
      let F = frame(q('f'), { x0: 0, x1: n, y0: 0, y1: ymax, h: 220, l: 14, yt: false, xl: L('yazı sayısı (adil para varsayımıyla)', 'number of heads (if the coin were fair)') }), g = F.ax;
      const bw = Math.max(1, (F.X(1) - F.X(0)) * 0.8);
      for (let j = 0; j <= n; j++) { const ext = pmf(j) <= p0 * (1 + 1e-9); g += `<rect x="${F.X(j) - bw / 2}" y="${F.Y(pmf(j))}" width="${bw}" height="${F.Y(0) - F.Y(pmf(j))}" fill="${ext ? '#e0115f' : 'var(--h0)'}" fill-opacity="${ext ? .8 : .35}"/>`; }
      g += `<line x1="${F.X(k)}" x2="${F.X(k)}" y1="${F.Y(0)}" y2="${F.Y(ymax)}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="5 4"/><text x="${F.X(k) + 5}" y="${F.Y(ymax) + 12}" font-size="12" style="fill:var(--ink)">k = ${k}</text>`;
      q('f').innerHTML = g;
      q('ft').innerHTML = L(`Tahmin p̂ = ${fmt(ph, 2)}, 95% confidence interval [${fmt(lo, 2)}, ${fmt(hi, 2)}]. H0: p = 0,5 için p-value = <b>${fmt(pv, 3)}</b> (pembe çubuklar: adil parada en az bu kadar "uç" sonuçların toplam olasılığı). ${pv < 0.05 ? 'p < 0,05: "adil" hipotezini reddediyoruz.' : 'p ≥ 0,05: "adil" hipotezini reddedemiyoruz. Bu, paranın adil olduğu anlamına gelmez.'} Parametre p sabit ama bilinmeyen bir sayı; olasılık sadece tekrarlanan deneyler için konuşulur.`,
        `Estimate p̂ = ${fmt(ph, 2)}, 95% confidence interval [${fmt(lo, 2)}, ${fmt(hi, 2)}]. p-value for H0: p = 0.5 is <b>${fmt(pv, 3)}</b> (pink bars: the total probability, for a fair coin, of results at least this "extreme"). ${pv < 0.05 ? 'p < 0.05: we reject "fair".' : 'p ≥ 0.05: we cannot reject "fair". That does not mean the coin is fair.'} The parameter p is a fixed but unknown number; probability is only about repeated experiments.`);
      // bayesian chart
      const [a0, b0] = v.pr.split(',').map(Number), a = a0 + k, b = b0 + n - k;
      const xs = curve(x => betaPdf(x, a, b), 0.001, 0.999, 300), pri = curve(x => betaPdf(x, a0, b0), 0.001, 0.999, 300), lik = curve(x => Math.exp(k * Math.log(x) + (n - k) * Math.log(1 - x)), 0.001, 0.999, 300);
      const ym = Math.max(...xs.map(d => d[1]), ...pri.map(d => d[1])) * 1.1, lm = Math.max(...lik.map(d => d[1])), likS = lik.map(([x, y]) => [x, y / lm * ym * 0.85]);
      let cdf = 0; const dx = 0.998 / 300; let c1 = 0, c2 = 1, pg = 0; xs.forEach(([x, y]) => { const pc = cdf; cdf += y * dx; if (pc < 0.025 && cdf >= 0.025) c1 = x; if (pc < 0.975 && cdf >= 0.975) c2 = x; if (x > 0.5) pg += y * dx; });
      const B = frame(q('b'), { x0: 0, x1: 1, y0: 0, y1: ym, h: 220, l: 14, yt: false, tf: x => fmt(x, 1), xl: L('p (yazı olasılığı)', 'p (probability of heads)') });
      const ci = xs.filter(([x]) => x >= c1 && x <= c2);
      let h = B.ax + `<path d="${area(ci, B.X, B.Y)}" fill="#e0115f" fill-opacity=".18"/>`;
      h += `<path d="${path(pri, B.X, B.Y)}" fill="none" stroke="var(--mute)" stroke-width="2" stroke-dasharray="6 4"/><path d="${path(likS, B.X, B.Y)}" fill="none" stroke="#f2a900" stroke-width="2"/><path d="${path(xs, B.X, B.Y)}" fill="none" stroke="#e0115f" stroke-width="3"/>`;
      h += `<line x1="${B.X(0.5)}" x2="${B.X(0.5)}" y1="${B.Y(0)}" y2="${B.Y(ym)}" stroke="var(--line)" stroke-width="2"/>`;
      h += `<text x="${B.X(0.02)}" y="${B.Y(ym) + 12}" font-size="11.5" style="fill:var(--mute)">- - prior</text><text x="${B.X(0.02)}" y="${B.Y(ym) + 27}" font-size="11.5" style="fill:#b37d00">— likelihood</text><text x="${B.X(0.02)}" y="${B.Y(ym) + 42}" font-size="11.5" font-weight="700" style="fill:#e0115f">— posterior</text>`;
      q('b').innerHTML = h;
      const mean = a / (a + b);
      q('bt').innerHTML = L(`Prior Beta(${a0}, ${b0}) + veri (${k} yazı, ${n - k} tura) = posterior Beta(${a}, ${b}). Posterior ortalaması ${fmt(mean, 2)}, 95% credible interval [${fmt(c1, 2)}, ${fmt(c2, 2)}]: "p'nin bu aralıkta olma olasılığı %95". P(p > 0,5 | veri) = <b>${pct(pg, 0)}</b>. Parametre p bir rastgele değişken gibi ele alınıyor; olasılık bir inanç derecesi.`,
        `Prior Beta(${a0}, ${b0}) + data (${k} heads, ${n - k} tails) = posterior Beta(${a}, ${b}). Posterior mean ${fmt(mean, 2)}, 95% credible interval [${fmt(c1, 2)}, ${fmt(c2, 2)}]: "there is a 95% probability that p is in this interval". P(p > 0.5 | data) = <b>${pct(pg, 0)}</b>. The parameter p is treated like a random variable; probability is a degree of belief.`);
    };
    wire(el, C, p, draw);
  }
};


// Sampling bias: bias does not shrink with n, noise does
SIMS.sampling = {
  get title() { return L('Daha çok veri her şeyi düzeltmez: sampling bias', 'More data does not fix everything: sampling bias'); },
  mount(el) {
    const p = 'r' + (uid++) + '_';
    const M = { r: [1, 1, L('Random sampling: herkesin seçilme şansı eşit', 'Random sampling: everyone has an equal chance')], v: [1, 2.5, L('Gönüllü yanıt: şikâyeti olan anketi daha çok dolduruyor', 'Voluntary response: unhappy customers fill in the survey more')], o: [1.8, 1, L('Sadece uygulama içi anket: memnun ve aktif kullanıcılar daha çok görüyor', 'In-app survey only: happy, active users see it more')] };
    const C = [{ id: 'm', label: L('sampling yöntemi', 'sampling method'), opts: Object.entries(M).map(([k, v]) => [k, v[2]]), val: 'v' }, { id: 'n', label: L('sample büyüklüğü n', 'sample size n'), min: 20, max: 2000, step: 20, val: 100, f: x => fmt(x, 0) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Bir şirketin müşterilerinin gerçekte <b>%60</b>\'ı memnun. Bir anketle bunu tahmin etmeye çalışıyoruz ve aynı anketi 300 kez tekrarlıyoruz. Her nokta bir anketin sonucu. Random sampling\'de n büyüdükçe noktalar %60\'a toplanır. Taraflı bir yöntemde ise noktalar <b>yanlış bir yere</b> toplanır: daha çok veri sadece hatadan daha emin olmanı sağlar.', 'In reality <b>60%</b> of a company\'s customers are satisfied. We try to estimate this with a survey and repeat the same survey 300 times. Each dot is one survey\'s result. With random sampling the dots gather around 60% as n grows. With a biased method they gather <b>in the wrong place</b>: more data only makes you more confident in the error.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:4px 20px">${controls(C, p)}</div>
<svg class="ch" role="img" aria-label="sampling distribution"></svg>
<div class="kp" style="grid-template-columns:repeat(3,1fr)"><div><b data-k="m"></b><span>${L('tahminlerin ortalaması', 'average estimate')}</span></div><div><b data-k="b"></b><span>bias</span></div><div><b data-k="s"></b><span>${L('tahminlerin yayılımı (SD)', 'spread of estimates (SD)')}</span></div></div>
<p class="note" data-k="t"></p>`;
    const svg = el.querySelector('svg'), q = k => el.querySelector(`[data-k=${k}]`);
    let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const draw = v => {
      const [w1, w0] = M[v.m], pt = 0.6, pb = pt * w1 / (pt * w1 + (1 - pt) * w0), R = 300, est = [];
      seed = 11; for (let r = 0; r < R; r++) { let c = 0; for (let i = 0; i < v.n; i++) if (rnd() < pb) c++; est.push(c / v.n); }
      const m = est.reduce((a, b) => a + b, 0) / R, sd = Math.sqrt(est.reduce((a, b) => a + (b - m) ** 2, 0) / R);
      const F = frame(svg, { x0: 0.15, x1: 0.95, y0: 0, y1: 1, h: 230, l: 14, yt: false, tf: x => pct(x, 0), xl: L('anketin tahmini (memnun oranı)', 'the survey\'s estimate (share satisfied)') });
      let g = F.ax + `<rect x="${F.X(0.6) - 2}" y="${F.Y(1)}" width="4" height="${F.Y(0) - F.Y(1)}" fill="#2a9d8f"/><text x="${F.X(0.6) + 6}" y="${F.Y(1) + 14}" font-size="12" font-weight="700" style="fill:#2a9d8f">${L('gerçek %60', 'truth 60%')}</text>`;
      // dot plot (stack by bins)
      const bins = {}, bw = 0.005, cnt = {}; est.forEach(e => { const b = Math.round(e / bw); cnt[b] = (cnt[b] || 0) + 1; }); const dy = Math.min(6, (F.Y(0) - F.Y(1) - 24) / Math.max(...Object.values(cnt))), rr = Math.min(2.6, dy / 2 + 0.3); est.forEach(e => { const b = Math.round(e / bw); bins[b] = (bins[b] || 0) + 1; const y = bins[b]; if (e > 0.15 && e < 0.95) g += `<circle cx="${F.X(b * bw).toFixed(1)}" cy="${(F.Y(0) - 4 - (y - 1) * dy).toFixed(1)}" r="${rr.toFixed(2)}" fill="${v.m === 'r' ? 'var(--h0)' : '#e0115f'}" fill-opacity=".7"/>`; });
      g += `<line x1="${F.X(m)}" x2="${F.X(m)}" y1="${F.Y(0)}" y2="${F.Y(1)}" stroke="var(--ink)" stroke-dasharray="5 4"/>`;
      svg.innerHTML = g;
      q('m').textContent = pct(m, 1); q('b').textContent = (m - pt >= 0 ? '+' : '') + fmt((m - pt) * 100, 1) + L(' puan', ' pts'); q('s').textContent = fmt(sd * 100, 1) + L(' puan', ' pts');
      q('t').innerHTML = M[v.m][2] + '. ' + (v.m === 'r' ? L('Bias sıfıra yakın. n\'i 4 katına çıkarınca yayılım yarıya iner (√n kuralı).', 'Bias is near zero. Quadrupling n halves the spread (the √n rule).') : L(`Tahminler gerçeğin ${fmt(Math.abs(m - pt) * 100, 0)} puan ${m < pt ? 'altında' : 'üstünde'} toplanıyor. n\'i 2.000\'e çıkar: yayılım küçülür ama bias olduğu gibi kalır.`, `The estimates gather ${fmt(Math.abs(m - pt) * 100, 0)} points ${m < pt ? 'below' : 'above'} the truth. Push n to 2,000: the spread shrinks but the bias stays exactly where it is.`));
    };
    wire(el, C, p, draw);
  }
};


// pandas playground: see what each operation does to a small table
SIMS.pandasplay = {
  get title() { return L('pandas oyun alanı: her işlem tabloya ne yapar?', 'pandas playground: what does each operation do to a table?'); },
  mount(el) {
    const O = [[1, 'Ayşe', 'İzmir', 'Jan', 120], [2, 'Mert', 'Ankara', 'Jan', 80], [3, 'Ayşe', 'İzmir', 'Feb', null], [4, 'Can', 'İstanbul', 'Jan', 250], [5, 'Ece', 'Ankara', 'Feb', 60], [6, 'Can', 'İstanbul', 'Feb', 310], [7, 'Mert', 'Ankara', 'Feb', 95], [8, 'Ece', 'Ankara', 'Jan', 140]];
    const cols = ['order_id', 'customer', 'city', 'month', 'amount'], cust = [['Ayşe', 'gold'], ['Mert', 'standard'], ['Can', 'gold'], ['Ece', 'standard']];
    const rows = () => O.map(r => Object.fromEntries(cols.map((c, i) => [c, r[i]])));
    const by = (rs, k, f) => { const m = new Map(); rs.forEach(r => { if (!m.has(r[k])) m.set(r[k], []); m.get(r[k]).push(r); }); return [...m].map(([key, g]) => f(key, g)); };
    const nn = g => g.map(r => r.amount).filter(v => v != null);
    const OPS = {
      head: [L('İlk satırlara bak', 'Look at the first rows'), 'df.head(3)', () => [cols, rows().slice(0, 3)]],
      info: [L('Eksik değerleri say', 'Count missing values'), 'df.isna().sum()', () => [['column', 'missing'], cols.map(c => ({ column: c, missing: rows().filter(r => r[c] == null).length }))]],
      filter: [L('Satırları filtrele', 'Filter rows'), 'df[df["amount"] > 100]', () => [cols, rows().filter(r => r.amount > 100)]],
      sort: [L('Sırala', 'Sort'), 'df.sort_values("amount", ascending=False)', () => [cols, rows().sort((a, b) => (b.amount ?? -1) - (a.amount ?? -1))]],
      newcol: [L('Yeni sütun ekle', 'Add a new column'), 'df["amount_usd"] = df["amount"] / 34', () => [[...cols, 'amount_usd'], rows().map(r => ({ ...r, amount_usd: r.amount == null ? null : Math.round(r.amount / 34 * 100) / 100 }))]],
      fill: [L('Eksikleri doldur', 'Fill missing values'), 'df["amount"] = df["amount"].fillna(df["amount"].median())', () => { const v = nn(rows()).sort((a, b) => a - b), h = v.length >> 1, med = v.length % 2 ? v[h] : (v[h - 1] + v[h]) / 2; return [cols, rows().map(r => ({ ...r, amount: r.amount ?? med }))]; }],
      group: [L('Grupla ve özetle', 'Group and summarise'), 'df.groupby("city")["amount"].agg(["count", "sum", "mean"])', () => [['city', 'count', 'sum', 'mean'], by(rows(), 'city', (k, g) => { const v = nn(g); return { city: k, count: v.length, sum: v.reduce((a, b) => a + b, 0), mean: Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10) / 10 }; })]],
      merge: [L('İki tabloyu birleştir', 'Join two tables'), 'df.merge(customers, on="customer", how="left")', () => [[...cols, 'segment'], rows().map(r => ({ ...r, segment: cust.find(c => c[0] === r.customer)[1] }))]],
      pivot: [L('Pivot table', 'Pivot table'), 'df.pivot_table(index="city", columns="month", values="amount", aggfunc="sum")', () => [['city', 'Jan', 'Feb'], by(rows(), 'city', (k, g) => ({ city: k, Jan: nn(g.filter(r => r.month === 'Jan')).reduce((a, b) => a + b, 0), Feb: nn(g.filter(r => r.month === 'Feb')).reduce((a, b) => a + b, 0) }))]]
    };
    const N = {
      head: L('Yeni bir veri setinde ilk iş: birkaç satıra bakmak.', 'The first job with a new dataset: look at a few rows.'),
      info: L('3 numaralı siparişin tutarı eksik. Eksikleri görmeden analiz yapmak, sessiz hatalara davetiyedir.', 'Order 3 is missing its amount. Analysing without seeing missing values invites silent errors.'),
      filter: L('Koşul bir True/False sütunu üretir; tablo o sütunla süzülür. Eksik tutar (NaN) koşulu sağlamadığı için elendi.', 'The condition produces a True/False column, and the table is filtered with it. The missing amount (NaN) fails the condition and is dropped.'),
      sort: L('Eksik değer en sona gider.', 'The missing value goes to the end.'),
      newcol: L('İşlem bütün sütuna bir kerede uygulanır (vectorization): for döngüsü yok. Eksik değer eksik kalır.', 'The operation is applied to the whole column at once (vectorization): no for loop. The missing value stays missing.'),
      fill: L('Eksik tutar, diğer tutarların median\'ı ile dolduruldu. Gerçek projede bunu sadece train verisinin median\'ı ile yapmalısın (leakage!).', 'The missing amount was filled with the median of the other amounts. In a real project, use only the training data\'s median (leakage!).'),
      group: L('"Split-apply-combine": şehirlere böl, her grupta hesapla, birleştir. count eksik değeri saymaz.', '"Split-apply-combine": split by city, compute in each group, combine. count does not count the missing value.'),
      merge: L('SQL\'deki LEFT JOIN: her siparişe müşterinin segmenti eklendi. Anahtar tekrar ediyorsa satır sayısı patlayabilir; her merge\'den sonra satır sayısını kontrol et.', 'Like a LEFT JOIN in SQL: each order gets its customer\'s segment. If the key repeats, the row count can explode; check the row count after every merge.'),
      pivot: L('Uzun tabloyu geniş tabloya çevirir: satırlar şehir, sütunlar ay.', 'Turns a long table into a wide one: rows are cities, columns are months.')
    };
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Küçük bir sipariş tablosu (df) ve bir müşteri tablosu (customers). Bir işlem seç; kodu ve sonucu gör.', 'A small orders table (df) and a customers table (customers). Pick an operation; see the code and the result.')}</p>
<div class="btns">${Object.entries(OPS).map(([k, o]) => `<button data-o="${k}">${o[0]}</button>`).join('')}</div>
<pre style="margin:10px 0"><code data-k="c"></code></pre><div class="tbl" data-k="t"></div><p class="note" data-k="n"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`);
    const show = k => { const [, code, f] = OPS[k], [hd, rs] = f();
      q('c').textContent = code;
      q('t').innerHTML = `<table><thead><tr>${hd.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rs.map(r => `<tr>${hd.map(h => `<td>${r[h] == null ? '<span style="color:#e0115f">NaN</span>' : typeof r[h] === 'number' ? fmt(r[h], r[h] % 1 ? 2 : 0) : r[h]}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
      q('n').innerHTML = N[k] + ` <span style="color:var(--mute)">(${rs.length} ${L('satır', 'rows')})</span>`;
      el.querySelectorAll('[data-o]').forEach(b => { const on = b.dataset.o === k; b.style.background = on ? 'var(--h0)' : ''; b.style.color = on ? '#fff' : ''; }); };
    el.addEventListener('click', e => { const b = e.target.closest('[data-o]'); if (b) show(b.dataset.o); });
    show('head');
  }
};


// Fairness at a glance: one threshold, two groups
SIMS.fairness0 = {
  get title() { return L('Tek eşik, iki grup: "adil" ne demek?', 'One threshold, two groups: what does "fair" mean?'); },
  mount(el) {
    const p = 'r' + (uid++) + '_';
    const G = { A: { n: L('Grup A', 'Group A'), c: '#2457c5', br: 0.8, g: [0.65, 0.12], b: [0.45, 0.12] }, B: { n: L('Grup B', 'Group B'), c: '#e0115f', br: 0.7, g: [0.57, 0.15], b: [0.42, 0.15] } };
    const C = [{ id: 'mode', label: L('eşik kuralı', 'threshold rule'), opts: [['one', L('Herkese aynı eşik', 'Same threshold for everyone')], ['two', L('Gruplara ayrı eşik', 'Separate threshold per group')]], val: 'one' },
      { id: 'ta', label: L('eşik (Grup A ya da herkes)', 'threshold (Group A or everyone)'), min: 0.3, max: 0.8, step: 0.01, val: 0.55, f: x => fmt(x, 2) }, { id: 'tb', label: L('eşik (Grup B)', 'threshold (Group B)'), min: 0.3, max: 0.8, step: 0.01, val: 0.5, f: x => fmt(x, 2) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Bir banka kredi skoruyla karar veriyor: eşiğin üstü onay. Model, Grup B hakkında geçmişte daha az veri gördüğü için o grupta skorlar daha dağınık. Eşikleri değiştir ve iki "adalet" ölçüsünü izle: <b>onay oranı</b> eşit mi (demographic parity)? <b>Ödeyecek olanların onaylanma oranı</b> eşit mi (equal opportunity)? Çoğu zaman ikisi aynı anda sağlanamaz.', 'A bank decides with a credit score: above the threshold means approved. The model saw less past data about Group B, so scores there are more spread out. Change the thresholds and watch two "fairness" measures: are <b>approval rates</b> equal (demographic parity)? Are <b>approval rates among those who would repay</b> equal (equal opportunity)? Often both cannot hold at once.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:4px 20px">${controls(C, p)}</div>
<svg class="ch" role="img" aria-label="score distributions"></svg>
<div class="tbl"><table><thead><tr><th></th><th>${L('onay oranı', 'approval rate')}</th><th>${L('ödeyecekler içinde onay (TPR)', 'approved among repayers (TPR)')}</th><th>${L('ödemeyecekler içinde onay (FPR)', 'approved among defaulters (FPR)')}</th></tr></thead><tbody data-k="tb"></tbody></table></div>
<p class="note" data-k="t"></p>`;
    const svg = el.querySelector('svg'), q = k => el.querySelector(`[data-k=${k}]`);
    const npdf = (x, m, s) => Math.exp(-(((x - m) / s) ** 2) / 2) / (s * Math.sqrt(2 * Math.PI));
    const draw = v => {
      el.querySelector('#' + p + 'tb').closest('label').style.opacity = v.mode === 'two' ? 1 : 0.35;
      const th = { A: v.ta, B: v.mode === 'two' ? v.tb : v.ta };
      const F = frame(svg, { x0: 0, x1: 1, y0: 0, y1: 3.6, h: 240, l: 14, yt: false, tf: x => fmt(x, 1), xl: L('kredi skoru', 'credit score') });
      let g = F.ax; const R = {};
      Object.entries(G).forEach(([k, d], i) => {
        const good = curve(x => d.br * npdf(x, ...d.g), 0, 1, 200), bad = curve(x => (1 - d.br) * npdf(x, ...d.b), 0, 1, 200);
        g += `<path d="${path(good, F.X, F.Y)}" fill="none" stroke="${d.c}" stroke-width="2.5"/><path d="${path(bad, F.X, F.Y)}" fill="none" stroke="${d.c}" stroke-width="2" stroke-dasharray="5 4"/>`;
        g += `<line x1="${F.X(th[k])}" x2="${F.X(th[k])}" y1="${F.Y(0)}" y2="${F.Y(3.6)}" stroke="${d.c}" stroke-width="2" opacity=".8"/><text x="${F.X(th[k]) + 4}" y="${F.Y(3.6) + 14 + i * 16}" font-size="12" font-weight="700" style="fill:${d.c}">${d.n}</text>`;
        const tpr = 1 - Phi((th[k] - d.g[0]) / d.g[1]), fpr = 1 - Phi((th[k] - d.b[0]) / d.b[1]); R[k] = { tpr, fpr, ar: d.br * tpr + (1 - d.br) * fpr };
      });
      g += `<text x="${F.X(0.01)}" y="${F.Y(3.6) + 14}" font-size="11.5" style="fill:var(--mute)">${L('— ödeyecekler', '— would repay')}</text><text x="${F.X(0.01)}" y="${F.Y(3.6) + 29}" font-size="11.5" style="fill:var(--mute)">${L('- - ödemeyecekler', '- - would default')}</text>`;
      svg.innerHTML = g;
      q('tb').innerHTML = Object.entries(G).map(([k, d]) => `<tr><td style="color:${d.c};font-weight:700">${d.n}</td><td>${pct(R[k].ar, 0)}</td><td>${pct(R[k].tpr, 0)}</td><td>${pct(R[k].fpr, 0)}</td></tr>`).join('');
      const dp = Math.abs(R.A.ar - R.B.ar), eo = Math.abs(R.A.tpr - R.B.tpr);
      q('t').innerHTML = L(`Onay oranı farkı <b>${fmt(dp * 100, 0)} puan</b>, ödeyecekler içindeki onay farkı <b>${fmt(eo * 100, 0)} puan</b>. ${v.mode === 'one' ? 'Aynı eşik "herkese eşit davranmak" gibi görünür, ama Grup B\'de ödeyebilecek birçok kişi reddedilir. "Ayrı eşik"e geçip B\'nin eşiğini düşürerek ikinci farkı sıfırlamayı dene: o zaman da FPR\'ler farklılaşır.' : 'Bir farkı sıfırlamak çoğu zaman diğerini açar. Hangi adalet tanımının seçileceği teknik değil, etik ve yasal bir karardır; açıkça tartışılmalı ve yazılmalıdır.'}`,
        `The approval rate gap is <b>${fmt(dp * 100, 0)} points</b>, the gap in approval among repayers is <b>${fmt(eo * 100, 0)} points</b>. ${v.mode === 'one' ? 'One threshold looks like "treating everyone the same", but in Group B many people who could repay are rejected. Switch to "separate threshold" and lower B\'s threshold to close the second gap: then the FPRs drift apart.' : 'Closing one gap often opens another. Which definition of fairness to use is not a technical choice but an ethical and legal one; it must be discussed and written down openly.'}`);
    };
    wire(el, C, p, draw);
  }
};


// Two dice: events as sets on a 6x6 sample space
SIMS.dicegrid = {
  get title() { return L('İki zar: event\'ler bir kümedir', 'Two dice: events are sets'); },
  mount(el) {
    const p = 'r' + (uid++) + '_';
    const EV = { s7: [L('toplam = 7', 'sum = 7'), (a, b) => a + b === 7], s8p: [L('toplam ≥ 8', 'sum ≥ 8'), (a, b) => a + b >= 8], fe: [L('ilk zar çift', 'first die even'), a => a % 2 === 0], s6: [L('ikinci zar 6', 'second die is 6'), (a, b) => b === 6], dbl: [L('çift (aynı sayı)', 'doubles'), (a, b) => a === b], f1: [L('ilk zar 1', 'first die is 1'), a => a === 1], any6: [L('en az bir 6', 'at least one 6'), (a, b) => a === 6 || b === 6] };
    const opts = Object.entries(EV).map(([k, v]) => [k, v[0]]);
    const C = [{ id: 'a', label: 'Event A', opts, val: 's7' }, { id: 'b', label: 'Event B', opts, val: 'fe' }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('İki zar atıldığında 36 eşit olasılıklı sonuç var: bu sample space. Her event, bu 36 kareden bazılarının kümesi. İki event seç; kesişimi, birleşimi ve bağımsız olup olmadıklarını gör.', 'Rolling two dice has 36 equally likely outcomes: the sample space. Every event is a set of some of these 36 squares. Pick two events; see their intersection, union and whether they are independent.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div class="two" style="align-items:center"><svg viewBox="0 0 330 330" style="width:100%;max-width:330px;display:block;margin:auto" role="img" aria-label="dice grid"></svg><div><div class="kp" style="grid-template-columns:1fr 1fr"><div><b data-k="pa"></b><span>P(A)</span></div><div><b data-k="pb"></b><span>P(B)</span></div><div><b data-k="pi"></b><span>P(A ∩ B)</span></div><div><b data-k="pu"></b><span>P(A ∪ B)</span></div><div><b data-k="pab"></b><span>P(A) · P(B)</span></div><div><b data-k="pc"></b><span>P(A | B)</span></div></div><p class="note" data-k="t"></p></div></div>`;
    const svg = el.querySelector('svg'), q = k => el.querySelector(`[data-k=${k}]`);
    const fr = (n, d = 36) => { const g = (x, y) => y ? g(y, x % y) : x, c = g(n, d) || 1; return n ? `${n / c}/${d / c}` : '0'; };
    const draw = v => {
      const A = EV[v.a][1], B = EV[v.b][1]; let na = 0, nb = 0, ni = 0, nu = 0, g = '';
      for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) { const ia = A(a, b), ib = B(a, b); na += ia; nb += ib; ni += ia && ib; nu += ia || ib;
        const x = 30 + (b - 1) * 50, y = 30 + (a - 1) * 50, col = ia && ib ? '#7b2cbf' : ia ? '#2457c5' : ib ? '#e0115f' : 'var(--soft)', op = ia || ib ? (ia && ib ? .85 : .55) : 1;
        g += `<rect x="${x}" y="${y}" width="46" height="46" rx="8" fill="${col}" fill-opacity="${op}"/><text x="${x + 23}" y="${y + 28}" text-anchor="middle" font-size="13" font-weight="700" style="fill:${ia || ib ? '#fff' : 'var(--mute)'}">${a},${b}</text>`; }
      for (let i = 1; i <= 6; i++) g += `<text x="${30 + (i - 1) * 50 + 23}" y="20" text-anchor="middle" font-size="12" style="fill:var(--mute)">${i}</text><text x="18" y="${30 + (i - 1) * 50 + 28}" text-anchor="middle" font-size="12" style="fill:var(--mute)">${i}</text>`;
      svg.innerHTML = g;
      q('pa').textContent = fr(na); q('pb').textContent = fr(nb); q('pi').textContent = fr(ni); q('pu').textContent = fr(nu); q('pab').textContent = fmt(na * nb / 1296, 3); q('pc').textContent = nb ? fr(ni, nb) : '–';
      const ind = Math.abs(ni / 36 - na * nb / 1296) < 1e-9;
      q('t').innerHTML = `<span style="color:#2457c5">■</span> ${L('sadece A', 'only A')} &nbsp; <span style="color:#e0115f">■</span> ${L('sadece B', 'only B')} &nbsp; <span style="color:#7b2cbf">■</span> A ∩ B<br>` +
        L(`Toplama kuralı: P(A ∪ B) = P(A) + P(B) − P(A ∩ B) = ${na}/36 + ${nb}/36 − ${ni}/36 = ${fr(nu)}. `, `Addition rule: P(A ∪ B) = P(A) + P(B) − P(A ∩ B) = ${na}/36 + ${nb}/36 − ${ni}/36 = ${fr(nu)}. `) +
        (ni === 0 ? L('<b>Ayrık (disjoint):</b> ikisi birlikte olamaz. Bu, bağımsız oldukları anlamına GELMEZ: biri olursa öteki kesin olmaz.', '<b>Disjoint:</b> they cannot happen together. This does NOT mean independent: if one happens, the other certainly does not.') : ind ? L('<b>Bağımsız:</b> P(A ∩ B) = P(A)·P(B). B\'yi bilmek A\'nın olasılığını değiştirmiyor: P(A | B) = P(A).', '<b>Independent:</b> P(A ∩ B) = P(A)·P(B). Knowing B does not change A\'s probability: P(A | B) = P(A).') : L('<b>Bağımlı:</b> P(A ∩ B) ≠ P(A)·P(B). B\'yi bilmek A hakkındaki tahmini değiştiriyor.', '<b>Dependent:</b> P(A ∩ B) ≠ P(A)·P(B). Knowing B changes what we expect about A.'));
    };
    wire(el, C, p, draw);
  }
};

// Birthday problem
FIGS.birthday = el => {
  const p = 'r' + (uid++) + '_', C = [{ id: 'n', label: L('odadaki kişi sayısı', 'people in the room'), min: 2, max: 80, step: 1, val: 23, f: x => fmt(x, 0) }];
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Gerçek hayatta', 'In real life')}</span><h3>${L('Doğum günü problemi: sezgi neden yanılıyor?', 'The birthday problem: why intuition fails')}</h3>
  <p class="lead">${L('Bir sınıfta en az iki kişinin aynı gün doğmuş olma olasılığı nedir? Çoğu kişi 365 günü düşünüp "çok düşük" der. Ama karşılaştırılan <b>çiftlerin</b> sayısı hızla büyür.', 'What is the probability that at least two people in a class share a birthday? Most people think of 365 days and say "very low". But the number of <b>pairs</b> being compared grows fast.')}</p>
  <div class="ctl" style="max-width:420px">${controls(C, p)}</div><svg class="ch"></svg><p class="note" data-k="t"></p></div>`;
  const svg = el.querySelector('svg'), q = k => el.querySelector(`[data-k=${k}]`);
  const P = n => { let r = 1; for (let i = 0; i < n; i++) r *= (365 - i) / 365; return 1 - r; };
  wire(el, C, p, v => { const F = frame(svg, { x0: 0, x1: 80, y0: 0, y1: 1, h: 220, l: 44, yf: x => pct(x, 0), xl: L('kişi sayısı', 'people') });
    const pts = curve(P, 1, 80, 79); let g = F.ax + `<path d="${path(pts, F.X, F.Y)}" fill="none" stroke="var(--h0)" stroke-width="3"/><line x1="${F.X(0)}" x2="${F.X(80)}" y1="${F.Y(0.5)}" y2="${F.Y(0.5)}" stroke="var(--mute)" stroke-dasharray="4 4"/>`;
    g += `<circle cx="${F.X(v.n)}" cy="${F.Y(P(v.n))}" r="7" fill="var(--ha)" stroke="#fff" stroke-width="2"/>`; svg.innerHTML = g;
    q('t').innerHTML = L(`${v.n} kişide ${fmt(v.n * (v.n - 1) / 2, 0)} çift var. En az iki kişinin aynı gün doğmuş olma olasılığı: <b>${pct(P(v.n), 1)}</b>. Hesap tersinden yapılır: P(herkes farklı gün) = 365/365 · 364/365 · … ve 1'den çıkarılır.`, `${v.n} people make ${fmt(v.n * (v.n - 1) / 2, 0)} pairs. Probability at least two share a birthday: <b>${pct(P(v.n), 1)}</b>. It is computed through the complement: P(all different) = 365/365 · 364/365 · … subtracted from 1.`); });
};


// Bayes with natural frequencies: 1000 people icon array
SIMS.bayesgrid = {
  get title() { return L('Bayes theorem\'i saymak: 1.000 kişilik bir kasaba', 'Counting Bayes\' theorem: a town of 1,000 people'); },
  mount(el) {
    const p = 'r' + (uid++) + '_';
    const C = [{ id: 'pr', label: L('hastalığın yaygınlığı (prior)', 'how common the disease is (prior)'), min: 0.001, max: 0.5, step: 0.001, val: 0.01, f: x => pct(x, 1) },
      { id: 'se', label: L('sensitivity: hastalarda pozitif çıkma', 'sensitivity: positive among the sick'), min: 0.5, max: 1, step: 0.01, val: 0.9, f: x => pct(x, 0) },
      { id: 'sp', label: L('specificity: sağlıklılarda negatif çıkma', 'specificity: negative among the healthy'), min: 0.5, max: 0.999, step: 0.001, val: 0.95, f: x => pct(x, 1) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Her kare bir kişi. Formül yerine say: pozitif çıkanların (pembe ve sarı kareler) kaçı gerçekten hasta? Hafıza hilesi: ikinci kelime testin söylediği (Positive/Negative), birinci kelime testin haklı olup olmadığı (True/False).', 'Each square is one person. Count instead of using the formula: of those who tested positive (pink and yellow squares), how many are really sick? Memory trick: the second word is what the test said (Positive/Negative), the first word is whether the test was right (True/False).')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div class="btns"><button data-s="1">${L('Pozitif çıkana ikinci bir test yap', 'Give positives a second test')}</button><button data-s="0">${L('Sıfırla', 'Reset')}</button></div>
<div class="two" style="align-items:center"><svg viewBox="0 0 400 400" style="width:100%;max-width:400px;display:block;margin:auto" role="img" aria-label="icon array"></svg><div><div class="kp" style="grid-template-columns:1fr 1fr"><div><b data-k="tp" style="color:#e0115f"></b><span>TP: ${L('hasta, pozitif', 'sick, positive')}</span></div><div><b data-k="fp" style="color:#f2a900"></b><span>FP: ${L('sağlıklı, pozitif', 'healthy, positive')}</span></div><div><b data-k="fn" style="color:#7b2cbf"></b><span>FN: ${L('hasta, negatif', 'sick, negative')}</span></div><div><b data-k="tn" style="color:var(--mute)"></b><span>TN: ${L('sağlıklı, negatif', 'healthy, negative')}</span></div></div>
<div class="kp" style="grid-template-columns:1fr;margin-top:8px"><div><b data-k="post" style="font-size:28px"></b><span>P(${L('hasta', 'sick')} | +) = TP / (TP + FP)</span></div></div><p class="note" data-k="t"></p></div></div>`;
    const svg = el.querySelector('svg'), q = k => el.querySelector(`[data-k=${k}]`);
    let round = 0, V;
    const draw = v => { V = v;
      const prior = round ? v.pr * v.se / (v.pr * v.se + (1 - v.pr) * (1 - v.sp)) : v.pr;
      const N = 1000, sick = Math.round(N * prior), tp = Math.round(sick * v.se), fn = sick - tp, healthy = N - sick, fp = Math.round(healthy * (1 - v.sp)), tn = healthy - fp;
      const cells = [...Array(tp).fill('tp'), ...Array(fn).fill('fn'), ...Array(fp).fill('fp'), ...Array(tn).fill('tn')];
      const col = { tp: '#e0115f', fn: '#7b2cbf', fp: '#f2a900', tn: '#dfe3ea' };
      let g = ''; cells.forEach((c, i) => { const x = (i % 40) * 10, y = Math.floor(i / 40) * 16; g += `<rect x="${x + 1}" y="${y + 1}" width="8" height="14" rx="2" fill="${col[c]}"/>`; });
      svg.innerHTML = g;
      q('tp').textContent = tp; q('fp').textContent = fp; q('fn').textContent = fn; q('tn').textContent = tn;
      const post = tp + fp ? tp / (tp + fp) : 0; q('post').textContent = pct(post, 1);
      q('t').innerHTML = (round ? L(`<b>İkinci test:</b> artık sadece ilk testte pozitif çıkanlara bakıyoruz, yani yeni prior ${pct(prior, 1)}. `, `<b>Second test:</b> we now only look at people who were positive the first time, so the new prior is ${pct(prior, 1)}. `) : '') +
        L(`Pozitif çıkan ${tp + fp} kişiden sadece ${tp}'i gerçekten hasta. ${fp > tp ? 'Yanlış alarmlar (FP) gerçek vakalardan fazla, çünkü sağlıklı insan çok daha fazla: küçük bir hata oranı büyük bir kalabalıkta çok sayıda yanlış alarm üretir.' : 'Gerçek vakalar artık yanlış alarmlardan fazla.'}`,
          `Of the ${tp + fp} people who tested positive, only ${tp} are really sick. ${fp > tp ? 'False alarms (FP) outnumber real cases because there are far more healthy people: a small error rate on a big crowd produces many false alarms.' : 'Real cases now outnumber false alarms.'}`);
    };
    const W = wire(el, C, p, draw);
    el.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; round = +b.dataset.s; draw(W.read()); });
  }
};


// PMF/PDF and CDF side by side
SIMS.pmfcdf = {
  get title() { return L('PMF/PDF ve CDF: aynı bilginin iki yüzü', 'PMF/PDF and CDF: two faces of the same information'); },
  mount(el) {
    const p = 'r' + (uid++) + '_';
    const D = {
      die: { n: L('Bir zar (kesikli)', 'One die (discrete)'), d: 1, xs: [1, 2, 3, 4, 5, 6], pm: () => 1 / 6, r: [0, 7], u: '' },
      sum2: { n: L('İki zarın toplamı (kesikli)', 'Sum of two dice (discrete)'), d: 1, xs: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], pm: x => (6 - Math.abs(x - 7)) / 36, r: [1, 13], u: '' },
      wait: { n: L('Otobüs bekleme süresi, ortalama 10 dk (sürekli, exponential)', 'Bus waiting time, mean 10 min (continuous, exponential)'), d: 0, pdf: x => x < 0 ? 0 : Math.exp(-x / 10) / 10, cdf: x => x < 0 ? 0 : 1 - Math.exp(-x / 10), r: [0, 40], m: 10, v: 100, med: 10 * Math.LN2, u: L(' dk', ' min') },
      h: { n: L('Yetişkin boyu, ortalama 170 cm (sürekli, normal)', 'Adult height, mean 170 cm (continuous, normal)'), d: 0, pdf: x => Math.exp(-(((x - 170) / 8) ** 2) / 2) / (8 * Math.sqrt(2 * Math.PI)), cdf: x => Phi((x - 170) / 8), r: [140, 200], m: 170, v: 64, med: 170, u: ' cm' }
    };
    const C = [{ id: 'd', label: L('random variable', 'random variable'), opts: Object.entries(D).map(([k, v]) => [k, v.n]), val: 'sum2' }, { id: 'a', label: 'a', min: 0, max: 1, step: 0.01, val: 0.3, f: x => '' }, { id: 'b', label: 'b', min: 0, max: 1, step: 0.01, val: 0.6, f: x => '' }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Üstte PMF (kesikli) ya da PDF (sürekli), altta CDF. a ve b kaydırıcılarıyla bir aralık seç: P(a < X ≤ b) üstte bir alan (ya da çubukların toplamı), altta ise iki yüksekliğin farkı: F(b) − F(a).', 'Top: the PMF (discrete) or PDF (continuous); bottom: the CDF. Pick an interval with sliders a and b: P(a < X ≤ b) is an area (or a sum of bars) on top, and the difference of two heights below: F(b) − F(a).')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:4px 20px">${controls(C, p)}</div>
<svg class="ch" data-k="top"></svg><svg class="ch" data-k="bot"></svg>
<div class="kp" style="grid-template-columns:repeat(4,1fr)"><div><b data-k="pr"></b><span>P(a < X ≤ b)</span></div><div><b data-k="m"></b><span>E[X]</span></div><div><b data-k="sd"></b><span>SD(X) = √Var</span></div><div><b data-k="md"></b><span>median</span></div></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`);
    const draw = v => {
      const d = D[v.d], [r0, r1] = d.r, a = r0 + (r1 - r0) * Math.min(v.a, v.b), b = r0 + (r1 - r0) * Math.max(v.a, v.b);
      el.querySelector('#' + p + 'ao').textContent = fmt(a, d.d ? 1 : 1); el.querySelector('#' + p + 'bo').textContent = fmt(b, 1);
      let cdf, mean, varr, med, prob, top;
      if (d.d) { cdf = x => d.xs.filter(t => t <= x + 1e-9).reduce((s, t) => s + d.pm(t), 0); mean = d.xs.reduce((s, t) => s + t * d.pm(t), 0); varr = d.xs.reduce((s, t) => s + (t - mean) ** 2 * d.pm(t), 0); med = d.xs.find(t => cdf(t) >= 0.5); }
      else { cdf = d.cdf; mean = d.m; varr = d.v; med = d.med; }
      prob = cdf(b) - cdf(a);
      const ymax = d.d ? Math.max(...d.xs.map(d.pm)) * 1.25 : Math.max(...curve(d.pdf, r0, r1, 200).map(t => t[1])) * 1.2;
      const T = frame(q('top'), { x0: r0, x1: r1, y0: 0, y1: ymax, h: 190, l: 46, yf: x => fmt(x, 2), xl: 'x' });
      top = T.ax;
      const bw = Math.min(24, (T.X(1) - T.X(0)) * 0.7);
      if (d.d) d.xs.forEach(t => { const inn = t > a && t <= b; top += `<rect x="${T.X(t) - bw / 2}" y="${T.Y(d.pm(t))}" width="${bw}" height="${T.Y(0) - T.Y(d.pm(t))}" rx="3" fill="${inn ? '#e0115f' : 'var(--h0)'}" fill-opacity="${inn ? .85 : .35}"/>`; });
      else { const pts = curve(d.pdf, r0, r1, 240), sh = curve(d.pdf, a, b, 120); top += `<path d="${area(sh, T.X, T.Y)}" fill="#e0115f" fill-opacity=".3"/><path d="${path(pts, T.X, T.Y)}" fill="none" stroke="var(--h0)" stroke-width="3"/>`; }
      top += [a, b].map(x => `<line x1="${T.X(x)}" x2="${T.X(x)}" y1="${T.Y(0)}" y2="${T.Y(ymax)}" stroke="var(--ink)" stroke-dasharray="4 4"/>`).join('') + `<text x="${T.X(a) - 4}" y="${T.Y(ymax) + 12}" text-anchor="end" font-size="12" style="fill:var(--ink)">a</text><text x="${T.X(b) + 4}" y="${T.Y(ymax) + 12}" font-size="12" style="fill:var(--ink)">b</text>`;
      q('top').innerHTML = top;
      const B = frame(q('bot'), { x0: r0, x1: r1, y0: 0, y1: 1.05, h: 190, l: 46, yf: x => fmt(x, 1), xl: 'x', yl: 'F(x) = P(X ≤ x)' });
      let bot = B.ax;
      if (d.d) { let prev = 0, px = r0; d.xs.concat([r1]).forEach(t => { bot += `<line x1="${B.X(px)}" x2="${B.X(Math.min(t, r1))}" y1="${B.Y(prev)}" y2="${B.Y(prev)}" stroke="var(--h0)" stroke-width="3"/>`; if (t < r1) bot += `<circle cx="${B.X(t)}" cy="${B.Y(cdf(t))}" r="4" fill="var(--h0)"/>`; prev = cdf(t); px = t; }); }
      else bot += `<path d="${path(curve(cdf, r0, r1, 240), B.X, B.Y)}" fill="none" stroke="var(--h0)" stroke-width="3"/>`;
      bot += `<line x1="${B.X(b) + 6}" x2="${B.X(b) + 6}" y1="${B.Y(cdf(a))}" y2="${B.Y(cdf(b))}" stroke="#e0115f" stroke-width="5"/>`;
      bot += [[a, cdf(a)], [b, cdf(b)]].map(([x, y]) => `<line x1="${B.X(r0)}" x2="${B.X(x)}" y1="${B.Y(y)}" y2="${B.Y(y)}" stroke="var(--mute)" stroke-dasharray="3 3"/><line x1="${B.X(x)}" x2="${B.X(x)}" y1="${B.Y(0)}" y2="${B.Y(y)}" stroke="var(--mute)" stroke-dasharray="3 3"/>`).join('');
      q('bot').innerHTML = bot;
      q('pr').textContent = fmt(prob, 3); q('m').textContent = fmt(mean, 2) + d.u; q('sd').textContent = fmt(Math.sqrt(varr), 2) + d.u; q('md').textContent = fmt(med, 2) + d.u;
      q('t').innerHTML = d.d ? L(`Kesikli: her değerin kendi olasılığı var (çubuk yüksekliği) ve hepsinin toplamı 1. CDF basamak basamak yükselir. P(a < X ≤ b) = F(${fmt(b, 1)}) − F(${fmt(a, 1)}) = ${fmt(cdf(b), 3)} − ${fmt(cdf(a), 3)}.`, `Discrete: each value has its own probability (bar height) and they add up to 1. The CDF rises in steps. P(a < X ≤ b) = F(${fmt(b, 1)}) − F(${fmt(a, 1)}) = ${fmt(cdf(b), 3)} − ${fmt(cdf(a), 3)}.`)
        : L(`Sürekli: tek bir noktanın olasılığı 0; olasılık sadece aralıklar için var ve eğrinin altındaki alandır. PDF yüksekliği bir olasılık değil, bir yoğunluktur (1'den büyük olabilir). ${v.d === 'wait' ? 'Burada median (6,9 dk) ortalamadan (10 dk) küçük: uzun bekleyişler ortalamayı yukarı çekiyor.' : ''}`, `Continuous: a single point has probability 0; probability exists only for intervals and is the area under the curve. The height of the PDF is not a probability but a density (it can exceed 1). ${v.d === 'wait' ? 'Here the median (6.9 min) is below the mean (10 min): long waits pull the mean up.' : ''}`);
    };
    wire(el, C, p, draw);
  }
};

SIMS.joint = {
  get title() { return L('Joint, marginal ve conditional: kafede kahve ve tatlı', 'Joint, marginal and conditional: coffee and dessert at a café'); },
  mount(el) {
    const p = 'j' + (uid++) + '_';
    const px = [0.3, 0.5, 0.2], py = [0.4, 0.4, 0.2], v3 = [0, 1, 2];
    const cum = a => a.reduce((s, x, i) => (s.push((s[i - 1] || 0) + x), s), []);
    const Fx = cum(px), Fy = cum(py);
    const ov = (a0, a1, b0, b1) => Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));
    const co = v3.map(i => v3.map(j => ov(Fx[i] - px[i], Fx[i], Fy[j] - py[j], Fy[j])));
    const cn = v3.map(i => v3.map(j => ov(Fx[i] - px[i], Fx[i], 1 - Fy[j], 1 - Fy[j] + py[j])));
    const C = [{ id: 'l', label: L('bağımlılık gücü λ', 'dependence strength λ'), min: -1, max: 1, step: 0.05, val: 0.6, f: x => fmt(x, 2) },
      { id: 'c', label: L('koşul (condition)', 'condition on'), opts: [['n', L('yok: sadece joint', 'none: joint only')], ['x0', 'X = 0'], ['x1', 'X = 1'], ['x2', 'X = 2'], ['y0', 'Y = 0'], ['y1', 'Y = 1'], ['y2', 'Y = 2']], val: 'x2' }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('X = bir müşterinin aldığı kahve sayısı, Y = aldığı tatlı sayısı. Tablo joint distribution: her hücre P(X = x, Y = y). Kenarlardaki toplamlar marginal. λ ile bağımlılığı değiştir (0 = bağımsız, + = birlikte artıyor, − = biri artınca diğeri azalıyor) ve bir koşul seç: o satır ya da sütun yeniden 1\'e ölçeklenir.', 'X = number of coffees a customer buys, Y = number of desserts. The table is the joint distribution: each cell is P(X = x, Y = y). The totals on the edges are the marginals. Change the dependence with λ (0 = independent, + = rise together, − = one up, the other down) and pick a condition: that row or column is rescaled to sum to 1.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div style="display:flex;flex-wrap:wrap;gap:16px;align-items:flex-start;margin-top:8px"><div data-k="tb" style="flex:1 1 300px;overflow-x:auto"></div><svg class="ch" data-k="bar" style="flex:1 1 300px;min-width:260px"></svg></div>
<div class="kp"><div><b data-k="cov"></b><span>Cov(X, Y)</span></div><div><b data-k="r"></b><span>Corr(X, Y)</span></div><div><b data-k="vs"></b><span>Var(X + Y)</span></div><div><b data-k="vv"></b><span>Var X + Var Y</span></div></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`);
    const draw = v => {
      const l = v.l, P = v3.map(i => v3.map(j => l >= 0 ? (1 - l) * px[i] * py[j] + l * co[i][j] : (1 + l) * px[i] * py[j] - l * cn[i][j]));
      const mx = v3.reduce((s, i) => s + i * px[i], 0), my = v3.reduce((s, j) => s + j * py[j], 0);
      const vx = v3.reduce((s, i) => s + (i - mx) ** 2 * px[i], 0), vy = v3.reduce((s, j) => s + (j - my) ** 2 * py[j], 0);
      let exy = 0; v3.forEach(i => v3.forEach(j => exy += i * j * P[i][j]));
      const cov = exy - mx * my, r = cov / Math.sqrt(vx * vy);
      const cd = v.c, ax = cd[0], k = +cd[1];
      const sel = (i, j) => cd === 'n' ? false : ax === 'x' ? i === k : j === k;
      const mxP = Math.max(...P.flat());
      const cell = (i, j) => { const s = sel(i, j); return `<td style="text-align:center;padding:8px 6px;border:1px solid var(--line);background:rgba(37,99,235,${(0.08 + 0.55 * P[i][j] / mxP).toFixed(2)});${s ? 'outline:3px solid #e0115f;outline-offset:-3px;font-weight:800' : ''}">${fmt(P[i][j], 3)}</td>`; };
      q('tb').innerHTML = `<table style="border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums;font-size:15px"><tr><th style="padding:6px"></th>${v3.map(j => `<th style="padding:6px">Y = ${j}</th>`).join('')}<th style="padding:6px;color:var(--ha)">P(X = x)</th></tr>`
        + v3.map(i => `<tr><th style="padding:6px">X = ${i}</th>${v3.map(j => cell(i, j)).join('')}<td style="text-align:center;color:var(--ha);font-weight:700">${fmt(px[i], 2)}</td></tr>`).join('')
        + `<tr><th style="padding:6px;color:var(--ha)">P(Y = y)</th>${v3.map(j => `<td style="text-align:center;color:var(--ha);font-weight:700">${fmt(py[j], 2)}</td>`).join('')}<td style="text-align:center;color:var(--mute)">1</td></tr></table>`;
      // conditional vs marginal bars
      let marg, cond, lab;
      if (cd === 'n') { marg = py; cond = null; lab = 'Y'; }
      else if (ax === 'x') { marg = py; const s = px[k]; cond = v3.map(j => P[k][j] / s); lab = 'Y'; }
      else { marg = px; const s = py[k]; cond = v3.map(i => P[i][k] / s); lab = 'X'; }
      const T = frame(q('bar'), { x0: -0.6, x1: 2.6, y0: 0, y1: 1.25, h: 230, l: 40, yf: x => x <= 1 ? fmt(x, 1) : "", tf: x => Math.abs(x - Math.round(x)) < 1e-6 && x >= 0 && x <= 2 ? lab + '=' + x : '', xl: lab });
      let s = T.ax;
      v3.forEach(t => {
        s += `<rect x="${T.X(t - 0.34)}" y="${T.Y(marg[t])}" width="${T.X(0.3) - T.X(0)}" height="${T.Y(0) - T.Y(marg[t])}" fill="var(--ha)" fill-opacity=".35"/>`;
        if (cond) s += `<rect x="${T.X(t + 0.02)}" y="${T.Y(cond[t])}" width="${T.X(0.3) - T.X(0)}" height="${T.Y(0) - T.Y(cond[t])}" fill="#e0115f"/><text x="${T.X(t + 0.17)}" y="${T.Y(cond[t]) - 4}" text-anchor="middle" font-size="12" style="fill:var(--ink)">${fmt(cond[t], 2)}</text>`;
      });
      s += `<rect x="${T.X(1.2)}" y="${T.Y(1.22)}" width="12" height="12" fill="var(--ha)" fill-opacity=".35"/><text x="${T.X(1.2) + 16}" y="${T.Y(1.22) + 11}" font-size="12" style="fill:var(--ink)">P(${lab})</text>`;
      if (cond) s += `<rect x="${T.X(1.2)}" y="${T.Y(1.12)}" width="12" height="12" fill="#e0115f"/><text x="${T.X(1.2) + 16}" y="${T.Y(1.12) + 11}" font-size="12" style="fill:var(--ink)">P(${lab} | ${ax.toUpperCase()} = ${k})</text>`;
      q('bar').innerHTML = s;
      q('cov').textContent = fmt(cov, 3); q('r').textContent = fmt(r, 2);
      q('vs').textContent = fmt(vx + vy + 2 * cov, 3); q('vv').textContent = fmt(vx + vy, 3);
      const indep = Math.abs(l) < 1e-9;
      let t = indep ? L('λ = 0: her hücre iki marginal\'ın çarpımı, P(X=x, Y=y) = P(X=x)·P(Y=y). Bağımsızlık bu demek. Koşul koyunca dağılım hiç değişmiyor: X\'i bilmek Y hakkında bir şey söylemiyor. Cov = 0 ve Var(X+Y) = Var X + Var Y.', 'λ = 0: every cell is the product of the two marginals, P(X=x, Y=y) = P(X=x)·P(Y=y). That is what independence means. Conditioning changes nothing: knowing X tells you nothing about Y. Cov = 0 and Var(X+Y) = Var X + Var Y.')
        : l > 0 ? L('Pozitif bağımlılık: çok kahve alan çok tatlı da alıyor. Marginal\'lar (kenardaki toplamlar) hiç değişmedi, sadece içerideki hücreler yer değiştirdi. Cov > 0 olduğu için Var(X+Y), Var X + Var Y\'den büyük: toplam sepet daha çok dalgalanıyor.', 'Positive dependence: customers who buy more coffee also buy more dessert. The marginals (edge totals) did not change at all, only the inner cells moved. Because Cov > 0, Var(X+Y) is larger than Var X + Var Y: the total basket swings more.')
        : L('Negatif bağımlılık: kahveyi çok alan tatlıyı az alıyor (bütçe ya da tokluk). Cov < 0 olduğu için Var(X+Y), Var X + Var Y\'den küçük: ikisi birbirini dengeliyor. Portföy çeşitlendirmenin mantığı bu.', 'Negative dependence: those who buy more coffee buy fewer desserts (budget or fullness). Because Cov < 0, Var(X+Y) is smaller than Var X + Var Y: the two balance each other. That is the logic of portfolio diversification.');
      if (cd !== 'n') t += ' ' + L(`Seçili ${ax === 'x' ? 'satırın' : 'sütunun'} hücreleri toplamı ${fmt(ax === 'x' ? px[k] : py[k], 2)}; her birini buna bölünce pembe çubuklar (conditional) çıkıyor.`, `The cells of the selected ${ax === 'x' ? 'row' : 'column'} sum to ${fmt(ax === 'x' ? px[k] : py[k], 2)}; dividing each by that gives the pink bars (conditional).`);
      q('t').innerHTML = t;
    };
    wire(el, C, p, draw);
  }
};

FIGS.corrzoo = el => {
  let sd = 15; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const nrm = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
  const mk = f => Array.from({ length: 160 }, () => f());
  const sets = [
    [L('Güçlü pozitif', 'Strong positive'), mk(() => { const x = nrm(); return [x, 0.9 * x + 0.44 * nrm()]; })],
    [L('Orta negatif', 'Moderate negative'), mk(() => { const x = nrm(); return [x, -0.4 * x + 0.92 * nrm()]; })],
    [L('Bağımsız', 'Independent'), mk(() => [nrm(), nrm()])],
    [L('r ≈ 0 ama BAĞIMLI', 'r ≈ 0 but DEPENDENT'), mk(() => { const x = 2 * rnd() - 1; return [x * 2, 4 * x * x - 1.3 + 0.25 * nrm()]; })]
  ];
  const corr = d => { const n = d.length, mx = d.reduce((s, p) => s + p[0], 0) / n, my = d.reduce((s, p) => s + p[1], 0) / n; let a = 0, b = 0, c = 0; d.forEach(([x, y]) => { a += (x - mx) * (y - my); b += (x - mx) ** 2; c += (y - my) ** 2; }); return a / Math.sqrt(b * c); };
  const cell = ([t, d]) => { const W = 200, H = 180, X = x => W / 2 + x * 34, Y = y => H / 2 + 22 - y * 26;
    return `<svg viewBox="0 0 ${W} ${H + 20}" style="width:100%;max-width:220px"><rect x="1" y="1" width="${W - 2}" height="${H + 18}" rx="10" fill="none" stroke="var(--line)"/><text x="${W / 2}" y="20" text-anchor="middle" font-size="14" font-weight="700" style="fill:var(--ink)">${t}</text><svg x="4" y="28" width="${W - 8}" height="${H - 34}" viewBox="4 28 ${W - 8} ${H - 34}">${d.map(([x, y]) => `<circle cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="2.6" fill="var(--h0)" fill-opacity=".55"/>`).join('')}</svg><text x="${W / 2}" y="${H + 12}" text-anchor="middle" font-size="14" style="fill:var(--ha)">r = ${fmt(corr(d), 2)}</text></svg>`; };
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('Correlation neyi ölçer, neyi ölçmez?', 'What correlation measures and what it does not')}</h3>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;justify-items:center">${sets.map(cell).join('')}</div>
<p class="note">${L('Correlation (r) sadece <b>doğrusal</b> ilişkiyi ölçer. Sağdaki U şeklinde Y, X tarafından neredeyse tamamen belirleniyor, ama r ≈ 0. "Correlation 0" bağımsızlık demek değildir; bağımsızlık ise her zaman correlation 0 demektir.', 'Correlation (r) measures only <b>linear</b> association. In the U shape on the right, Y is almost fully determined by X, yet r ≈ 0. "Correlation 0" does not mean independence; independence always means correlation 0.')}</p></div>`;
};

SIMS.discdist = {
  get title() { return L('Discrete dağılımlar galerisi: hangi hikâye, hangi şekil?', 'Gallery of discrete distributions: which story, which shape?'); },
  mount(el) {
    const p = 'k' + (uid++) + '_';
    const lf = n => lgamma(n + 1), lc = (n, k) => k < 0 || k > n ? -Infinity : lf(n) - lf(k) - lf(n - k);
    const D = {
      bern: { n: 'Bernoulli(p)', s: L('Tek bir müşteri reklama tıklar mı? (1 = evet, 0 = hayır)', 'Does one customer click the ad? (1 = yes, 0 = no)'), u: ['p'], pm: (k, v) => k === 0 ? 1 - v.p : k === 1 ? v.p : 0, r: v => [0, 1], m: v => v.p, va: v => v.p * (1 - v.p) },
      bin: { n: 'Binomial(n, p)', s: L('n müşteriden kaçı tıklar? (her biri p olasılıkla, bağımsız)', 'How many of n customers click? (each with probability p, independently)'), u: ['n', 'p'], pm: (k, v) => Math.exp(lc(v.n, k) + k * Math.log(v.p) + (v.n - k) * Math.log(1 - v.p)), r: v => [0, v.n], m: v => v.n * v.p, va: v => v.n * v.p * (1 - v.p), po: true },
      poi: { n: 'Poisson(λ)', s: L('Bir çağrı merkezine bir saatte kaç çağrı gelir? (ortalama λ)', 'How many calls reach a call centre in one hour? (mean λ)'), u: ['l'], pm: (k, v) => Math.exp(-v.l + k * Math.log(v.l) - lf(k)), r: v => [0, Math.ceil(v.l + 4.5 * Math.sqrt(v.l) + 3)], m: v => v.l, va: v => v.l },
      geo: { n: 'Geometric(p)', s: L('İlk satışa kadar kaç arama yapılır? (satış dahil)', 'How many calls until the first sale? (including the sale)'), u: ['p'], pm: (k, v) => k < 1 ? 0 : Math.pow(1 - v.p, k - 1) * v.p, r: v => [1, Math.max(6, Math.ceil(Math.log(0.004) / Math.log(1 - v.p)))], m: v => 1 / v.p, va: v => (1 - v.p) / v.p ** 2 },
      nb: { n: 'Negative binomial(r, p)', s: L('r satış yapana kadar kaç arama gerekir?', 'How many calls are needed to make r sales?'), u: ['r', 'p'], pm: (k, v) => k < v.r ? 0 : Math.exp(lc(k - 1, v.r - 1) + v.r * Math.log(v.p) + (k - v.r) * Math.log(1 - v.p)), r: v => [v.r, Math.ceil(v.r / v.p + 4.5 * Math.sqrt(v.r * (1 - v.p)) / v.p + 3)], m: v => v.r / v.p, va: v => v.r * (1 - v.p) / v.p ** 2 },
      hyp: { n: 'Hypergeometric(N = 50, K, n)', s: L('50 ürünlük bir partide K tanesi hatalı. Geri koymadan n ürün çekince kaç hatalı çıkar?', 'A batch of 50 items has K defective ones. Drawing n without replacement, how many defective?'), u: ['n', 'p'], pm: (k, v) => { const K = Math.round(v.p * 50), n = Math.min(v.n, 50); return Math.exp(lc(K, k) + lc(50 - K, n - k) - lc(50, n)); }, r: v => [0, Math.min(v.n, 50)], m: v => Math.min(v.n, 50) * Math.round(v.p * 50) / 50, va: v => { const n = Math.min(v.n, 50), K = Math.round(v.p * 50); return n * K / 50 * (1 - K / 50) * (50 - n) / 49; } }
    };
    const C = [{ id: 'd', label: L('dağılım', 'distribution'), opts: Object.entries(D).map(([k, v]) => [k, v.n]), val: 'bin' },
      { id: 'n', label: 'n', min: 1, max: 60, step: 1, val: 20 },
      { id: 'p', label: L('p (hypergeometric: K/N oranı)', 'p (hypergeometric: share K/N)'), min: 0.02, max: 0.98, step: 0.01, val: 0.3, f: x => fmt(x, 2) },
      { id: 'l', label: 'λ', min: 0.5, max: 25, step: 0.5, val: 4, f: x => fmt(x, 1) },
      { id: 'r', label: 'r', min: 1, max: 10, step: 1, val: 3 },
      { id: 'po', label: L('Poisson yaklaşımını göster (λ = np)', 'Show the Poisson approximation (λ = np)'), opts: [['0', L('hayır', 'no')], ['1', L('evet', 'yes')]], val: '0' }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Her discrete dağılım bir <b>hikâyedir</b>. Bir dağılım seç, hikâyesini oku ve parametreleri değiştir. Pembe çizgiler ortalamayı (μ) ve ±1 SD aralığını gösterir.', 'Every discrete distribution is a <b>story</b>. Pick one, read its story and change the parameters. The pink lines show the mean (μ) and the ±1 SD range.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:4px 20px">${controls(C, p)}</div>
<p class="note" data-k="s" style="font-weight:600"></p><svg class="ch" data-k="g"></svg>
<div class="kp"><div><b data-k="m"></b><span>E[X] = μ</span></div><div><b data-k="v"></b><span>Var(X)</span></div><div><b data-k="mo"></b><span>mode</span></div><div><b data-k="pk"></b><span data-k="pkl"></span></div></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`);
    const show = (id, on) => { el.querySelector('#' + p + id).closest('label').style.display = on ? '' : 'none'; };
    const draw = v => {
      const d = D[v.d];
      ['n', 'p', 'l', 'r'].forEach(id => show(id, d.u.includes(id))); show('po', !!d.po);
      const [a, b] = d.r(v), ks = []; for (let k = a; k <= b; k++) ks.push(k);
      const pm = ks.map(k => d.pm(k, v)), mu = d.m(v), sd = Math.sqrt(d.va(v));
      const ov = d.po && v.po === '1' ? ks.map(k => Math.exp(-v.n * v.p + k * Math.log(v.n * v.p) - lf(k))) : null;
      const ymax = Math.max(...pm, ...(ov || [0])) * 1.18;
      const T = frame(q('g'), { x0: a - 0.7, x1: b + 0.7, y0: 0, y1: ymax, h: 260, l: 50, yf: x => fmt(x, 2), tf: x => Math.abs(x - Math.round(x)) < 1e-9 ? fmt(x, 0) : '', xl: 'k' });
      const bw = Math.max(2, Math.min(30, (T.X(1) - T.X(0)) * 0.72));
      let s = T.ax;
      s += `<rect x="${T.X(mu - sd)}" y="${T.Y(ymax)}" width="${T.X(mu + sd) - T.X(mu - sd)}" height="${T.Y(0) - T.Y(ymax)}" fill="#e0115f" fill-opacity=".07"/>`;
      ks.forEach((k, i) => { s += `<rect x="${T.X(k) - bw / 2}" y="${T.Y(pm[i])}" width="${bw}" height="${T.Y(0) - T.Y(pm[i])}" rx="2" fill="var(--h0)" fill-opacity=".75"/>`; });
      if (ov) s += ks.map((k, i) => `<circle cx="${T.X(k)}" cy="${T.Y(ov[i])}" r="4" fill="#f59e0b" stroke="#fff" stroke-width="1.5"/>`).join('');
      s += `<line x1="${T.X(mu)}" x2="${T.X(mu)}" y1="${T.Y(0)}" y2="${T.Y(ymax)}" stroke="#e0115f" stroke-width="2"/><text x="${T.X(mu) + 5}" y="${T.Y(ymax) + 14}" font-size="13" style="fill:#e0115f">μ = ${fmt(mu, 2)}</text>`;
      q('g').innerHTML = s;
      const im = pm.indexOf(Math.max(...pm));
      q('s').innerHTML = d.s; q('m').textContent = fmt(mu, 2); q('v').textContent = fmt(d.va(v), 2); q('mo').textContent = fmt(ks[im], 0);
      const k0 = Math.round(mu), cdf = ks.reduce((t, k, i) => t + (k <= k0 ? pm[i] : 0), 0);
      q('pk').textContent = fmt(cdf, 3); q('pkl').textContent = `P(X ≤ ${k0})`;
      let t = '';
      if (v.d === 'bern') t = L('En basit dağılım: tek deneme, iki sonuç. Diğer bütün dağılımlar Bernoulli denemelerinden kurulur.', 'The simplest distribution: one trial, two outcomes. All the others are built from Bernoulli trials.');
      if (v.d === 'bin') { t = L(`n bağımsız Bernoulli'nin toplamı. μ = np = ${fmt(mu, 2)}, Var = np(1−p) = ${fmt(d.va(v), 2)}. p küçük ve n büyükken Poisson'a çok benzer.`, `The sum of n independent Bernoullis. μ = np = ${fmt(mu, 2)}, Var = np(1−p) = ${fmt(d.va(v), 2)}. With small p and large n it looks very much like a Poisson.`);
        if (ov) { const mx = Math.max(...ks.map((k, i) => Math.abs(pm[i] - ov[i]))); t += ' ' + L(`Turuncu noktalar Poisson(λ = ${fmt(v.n * v.p, 1)}). En büyük fark: ${fmt(mx, 3)}. p'yi küçültüp n'i büyütünce fark kapanır.`, `Orange dots: Poisson(λ = ${fmt(v.n * v.p, 1)}). Largest gap: ${fmt(mx, 3)}. Make p smaller and n larger and the gap closes.`); } }
      if (v.d === 'poi') t = L(`Belli bir zaman/alan içinde rastgele, bağımsız ve sabit hızla olan olayların sayısı. Ortalaması ve variance'ı aynı: λ = ${fmt(v.l, 1)}. λ büyüdükçe çan eğrisine benzer.`, `The number of events happening randomly, independently and at a constant rate in a fixed time or area. Mean and variance are equal: λ = ${fmt(v.l, 1)}. As λ grows it looks like a bell curve.`);
      if (v.d === 'geo') t = L(`Her zaman en olası değer 1'dir ve kuyruk uzundur. Memoryless: 10 arama başarısız geçtiyse, kalan arama sayısının dağılımı yine aynı Geometric(p).`, `The most likely value is always 1, and the tail is long. Memoryless: if 10 calls have failed, the number of remaining calls still has the same Geometric(p) distribution.`);
      if (v.d === 'nb') t = L(`r tane Geometric bekleyişin toplamı. Sayım verisinde variance ortalamadan büyükse (overdispersion), Poisson yerine kullanılır.`, `The sum of r Geometric waits. Used instead of Poisson for count data whose variance is larger than its mean (overdispersion).`);
      if (v.d === 'hyp') t = L(`Binomial'ın geri koymadan versiyonu. K = ${Math.round(v.p * 50)}. Variance, binomial'dan (N−n)/(N−1) çarpanı kadar küçük: her çekiliş geri kalan havuz hakkında bilgi verir. n = 50 olunca variance 0 olur.`, `The without-replacement version of the binomial. K = ${Math.round(v.p * 50)}. The variance is smaller than the binomial's by the factor (N−n)/(N−1): each draw tells you about the remaining pool. At n = 50 the variance is 0.`);
      q('t').innerHTML = t;
    };
    wire(el, C, p, draw);
  }
};

SIMS.contdist = {
  get title() { return L('Continuous dağılımlar galerisi: şekil, moment ve alan', 'Gallery of continuous distributions: shape, moments and area'); },
  mount(el) {
    const p = 'c' + (uid++) + '_';
    const lb = (a, b) => lgamma(a) + lgamma(b) - lgamma(a + b);
    const NA = NaN, f2 = x => fmt(x, 2), f1 = x => fmt(x, 1), f0 = x => fmt(x, 0);
    const xs = { id: 'x', label: L('x (gölgeli alan: P(X ≤ x))', 'x (shaded area: P(X ≤ x))'), min: 0, max: 1, step: 0.005, val: 0.6, f: () => '' };
    const D = {
      unif: { n: 'Uniform(0, b)', c: [{ id: 'b', label: L('b (metro kaç dakikada bir geliyor)', 'b (a train every b minutes)'), min: 1, max: 30, step: 1, val: 10, f: f0 }],
        s: L('Metro her b dakikada bir geliyor ve sen istasyona rastgele bir anda varıyorsun. Bekleme süresi 0 ile b arasında eşit olasılıklı.', 'A train comes every b minutes and you arrive at a random moment. Your wait is equally likely anywhere between 0 and b.'),
        f: (x, v) => x >= 0 && x <= v.b ? 1 / v.b : 0, r: v => [-0.1 * v.b, 1.1 * v.b], mo: v => [v.b / 2, v.b * v.b / 12, 0, -1.2] },
      exp: { n: 'Exponential', c: [{ id: 'm', label: L('ortalama bekleme (dk)', 'mean wait (min)'), min: 1, max: 30, step: 0.5, val: 10, f: f1 }],
        s: L('Bir sonraki müşteri ne zaman gelir? Olayların sabit hızla ve bağımsız geldiği durumda iki olay arasındaki süre. Memoryless: 5 dakika beklemiş olman, kalan beklemeyi kısaltmaz.', 'When does the next customer arrive? The time between events that arrive independently at a constant rate. Memoryless: having waited 5 minutes does not shorten the remaining wait.'),
        f: (x, v) => x < 0 ? 0 : Math.exp(-x / v.m) / v.m, r: v => [0, 5 * v.m], mo: v => [v.m, v.m * v.m, 2, 6] },
      norm: { n: 'Normal(μ, σ)', c: [{ id: 'mu', label: 'μ (cm)', min: 150, max: 190, step: 1, val: 170, f: f0 }, { id: 's', label: 'σ (cm)', min: 2, max: 20, step: 0.5, val: 8, f: f1 }],
        s: L('Yetişkin boyu: birçok küçük ve bağımsız etkinin (genler, beslenme…) toplamı. Central limit theorem yüzünden doğada ve ölçüm hatalarında her yerde.', 'Adult height: the sum of many small independent effects (genes, nutrition…). Because of the central limit theorem it is everywhere in nature and in measurement errors.'),
        f: (x, v) => pdf(x, v.mu, v.s), F: (x, v) => Phi((x - v.mu) / v.s), r: v => [v.mu - 4 * v.s, v.mu + 4 * v.s], mo: v => [v.mu, v.s * v.s, 0, 0] },
      logn: { n: 'Lognormal', c: [{ id: 'md', label: L('median gelir (bin TL)', 'median income (thousand TL)'), min: 10, max: 80, step: 1, val: 30, f: f0 }, { id: 'sg', label: L('σ (log ölçeğinde yayılım)', 'σ (spread on the log scale)'), min: 0.1, max: 1.2, step: 0.05, val: 0.6, f: f2 }],
        s: L('Gelir, ev fiyatı, şehir nüfusu: birçok etkinin çarpımı. Logaritması normal dağılır. Sağa çarpık: mean, median\'dan büyük.', 'Income, house prices, city sizes: the product of many effects. Its logarithm is normal. Right-skewed: the mean is larger than the median.'),
        f: (x, v) => x <= 0 ? 0 : Math.exp(-((Math.log(x / v.md) / v.sg) ** 2) / 2) / (x * v.sg * Math.sqrt(2 * Math.PI)), F: (x, v) => x <= 0 ? 0 : Phi(Math.log(x / v.md) / v.sg), r: v => [0, v.md * Math.exp(2.6 * v.sg)],
        mo: v => { const e = Math.exp(v.sg * v.sg); return [v.md * Math.sqrt(e), (e - 1) * e * v.md * v.md, (e + 2) * Math.sqrt(e - 1), e ** 4 + 2 * e ** 3 + 3 * e * e - 6]; } },
      t: { n: L('Student t (ν) ve normal', 'Student t (ν) vs normal'), c: [{ id: 'nu', label: 'ν (degrees of freedom)', min: 1, max: 40, step: 1, val: 3, f: f0 }],
        s: L('Küçük sample\'larda ortalamanın standardize edilmiş hali (σ bilinmiyorken). Kuyrukları normalden kalın: uç değerler daha olası. ν büyüdükçe normale (turuncu kesikli) yaklaşır.', 'The standardized sample mean in small samples (when σ is unknown). Heavier tails than the normal: extremes are more likely. As ν grows it approaches the normal (orange dashed).'),
        f: (x, v) => Math.exp(lgamma((v.nu + 1) / 2) - lgamma(v.nu / 2) - 0.5 * Math.log(v.nu * Math.PI) - (v.nu + 1) / 2 * Math.log(1 + x * x / v.nu)), r: v => [-5, 5], ov: x => pdf(x),
        mo: v => [v.nu > 1 ? 0 : NA, v.nu > 2 ? v.nu / (v.nu - 2) : NA, v.nu > 3 ? 0 : NA, v.nu > 4 ? 6 / (v.nu - 4) : NA] },
      chi: { n: 'Chi-square χ²(k)', c: [{ id: 'k', label: 'k (degrees of freedom)', min: 1, max: 30, step: 1, val: 4, f: f0 }],
        s: L('k tane bağımsız standard normal\'in karelerinin toplamı. Variance tahminlerinde ve chi-square testlerinde (bağımsızlık, uyum) karşımıza çıkar.', 'The sum of the squares of k independent standard normals. Shows up in variance estimates and chi-square tests (independence, goodness of fit).'),
        f: (x, v) => x <= 0 ? 0 : Math.exp((v.k / 2 - 1) * Math.log(x) - x / 2 - v.k / 2 * Math.LN2 - lgamma(v.k / 2)), r: v => [0, v.k + 5 * Math.sqrt(2 * v.k) + 2], mo: v => [v.k, 2 * v.k, Math.sqrt(8 / v.k), 12 / v.k] },
      F: { n: 'F(d₁, d₂)', c: [{ id: 'd1', label: 'd₁', min: 1, max: 30, step: 1, val: 5, f: f0 }, { id: 'd2', label: 'd₂', min: 1, max: 60, step: 1, val: 20, f: f0 }],
        s: L('İki bağımsız chi-square\'in (kendi df\'lerine bölünmüş) oranı: "iki variance birbirinden farklı mı?" ANOVA ve regression\'daki F testi bunu kullanır.', 'The ratio of two independent chi-squares (each divided by its df): "are two variances different?". The F test in ANOVA and regression uses it.'),
        f: (x, v) => x <= 0 ? 0 : Math.exp(0.5 * (v.d1 * Math.log(v.d1 * x) + v.d2 * Math.log(v.d2) - (v.d1 + v.d2) * Math.log(v.d1 * x + v.d2)) - Math.log(x) - lb(v.d1 / 2, v.d2 / 2)), r: v => [0, 5],
        mo: v => [v.d2 > 2 ? v.d2 / (v.d2 - 2) : NA, v.d2 > 4 ? 2 * v.d2 * v.d2 * (v.d1 + v.d2 - 2) / (v.d1 * (v.d2 - 2) ** 2 * (v.d2 - 4)) : NA, v.d2 > 6 ? (2 * v.d1 + v.d2 - 2) * Math.sqrt(8 * (v.d2 - 4)) / ((v.d2 - 6) * Math.sqrt(v.d1 * (v.d1 + v.d2 - 2))) : NA, NA] },
      beta: { n: 'Beta(α, β)', c: [{ id: 'a', label: L('α (görülen tıklama + 1)', 'α (clicks seen + 1)'), min: 0.5, max: 30, step: 0.5, val: 3, f: f1 }, { id: 'bb', label: L('β (görülen tıklamama + 1)', 'β (non-clicks seen + 1)'), min: 0.5, max: 30, step: 0.5, val: 9, f: f1 }],
        s: L('0 ile 1 arasındaki bir oran hakkındaki belirsizlik: "bu reklamın gerçek tıklanma oranı ne?" Bayesian A/B testinin temel dağılımı.', 'Uncertainty about a proportion between 0 and 1: "what is this ad\'s true click-through rate?". The core distribution of Bayesian A/B testing.'),
        f: (x, v) => betaPdf(x, v.a, v.bb), r: v => [0, 1],
        mo: v => { const a = v.a, b = v.bb, s = a + b; return [a / s, a * b / (s * s * (s + 1)), 2 * (b - a) * Math.sqrt(s + 1) / ((s + 2) * Math.sqrt(a * b)), 6 * ((a - b) ** 2 * (s + 1) - a * b * (s + 2)) / (a * b * (s + 2) * (s + 3))]; } },
      gam: { n: 'Gamma(k, θ)', c: [{ id: 'k', label: L('k (kaç müşteri bekleniyor)', 'k (how many customers to wait for)'), min: 0.5, max: 20, step: 0.5, val: 3, f: f1 }, { id: 'th', label: L('θ (müşteri başına ortalama dk)', 'θ (mean minutes per customer)'), min: 0.5, max: 10, step: 0.5, val: 2, f: f1 }],
        s: L('k tane exponential bekleyişin toplamı: "3. müşteri ne zaman gelir?" Pozitif ve sağa çarpık süreler, hasar tutarları ve yağış miktarı için esnek bir aile.', 'The sum of k exponential waits: "when does the 3rd customer arrive?". A flexible family for positive, right-skewed durations, claim amounts and rainfall.'),
        f: (x, v) => x <= 0 ? 0 : Math.exp((v.k - 1) * Math.log(x) - x / v.th - lgamma(v.k) - v.k * Math.log(v.th)), r: v => [0, v.k * v.th + 5 * Math.sqrt(v.k) * v.th + 1], mo: v => [v.k * v.th, v.k * v.th * v.th, 2 / Math.sqrt(v.k), 6 / v.k] },
      weib: { n: 'Weibull(k, λ)', c: [{ id: 'k', label: L('k (şekil: <1 erken arıza, 1 rastgele, >1 yaşlanma)', 'k (shape: <1 early failures, 1 random, >1 wear-out)'), min: 0.5, max: 5, step: 0.1, val: 2, f: f1 }, { id: 'la', label: L('λ (ölçek, yıl)', 'λ (scale, years)'), min: 1, max: 20, step: 0.5, val: 8, f: f1 }],
        s: L('Bir makine, rulman ya da ampul ne zaman bozulur? k > 1: yaşlandıkça arıza riski artar (aşınma). k = 1: exponential (yaşlanma yok). k < 1: kusurlu parçalar başta bozulur ("bebek ölümü").', 'When does a machine, bearing or bulb fail? k > 1: the failure risk rises with age (wear-out). k = 1: the exponential (no ageing). k < 1: faulty parts fail early ("infant mortality").'),
        f: (x, v) => x <= 0 ? 0 : (v.k / v.la) * Math.pow(x / v.la, v.k - 1) * Math.exp(-Math.pow(x / v.la, v.k)), F: (x, v) => x <= 0 ? 0 : 1 - Math.exp(-Math.pow(x / v.la, v.k)), r: v => [0, v.la * Math.pow(-Math.log(0.002), 1 / v.k)],
        mo: v => { const g = i => Math.exp(lgamma(1 + i / v.k)), m = v.la * g(1), va = v.la * v.la * (g(2) - g(1) ** 2), sd = Math.sqrt(va); return [m, va, (g(3) * v.la ** 3 - 3 * m * va - m ** 3) / sd ** 3, (g(4) * v.la ** 4 - 4 * ((g(3) * v.la ** 3 - 3 * m * va - m ** 3)) * m - 6 * m * m * va - m ** 4) / (va * va) - 3]; } },
      par: { n: 'Pareto(xₘ, α)', c: [{ id: 'xm', label: L('xₘ (en düşük gelir, bin TL)', 'xₘ (lowest income, thousand TL)'), min: 5, max: 50, step: 1, val: 20, f: f0 }, { id: 'al', label: L('α (kuyruk: küçük α = daha eşitsiz)', 'α (tail: smaller α = more unequal)'), min: 1.1, max: 6, step: 0.1, val: 2.5, f: f1 }],
        s: L('Power law: "zenginler daha zengin". Servet, şehir büyüklüğü, web sitesi trafiği, bir ağdaki bağlantı sayısı. Kuyruk çok kalın: α ≤ 2 iken variance sonsuz, α ≤ 1 iken mean bile yok. "80/20 kuralı" α ≈ 1,16\'ya denk gelir.', 'Power law: "the rich get richer". Wealth, city sizes, website traffic, the number of links in a network. Very heavy tail: for α ≤ 2 the variance is infinite, for α ≤ 1 not even the mean exists. The "80/20 rule" corresponds to α ≈ 1.16.'),
        f: (x, v) => x < v.xm ? 0 : v.al * Math.pow(v.xm, v.al) / Math.pow(x, v.al + 1), F: (x, v) => x < v.xm ? 0 : 1 - Math.pow(v.xm / x, v.al), r: v => [0, v.xm * Math.min(25, Math.pow(200, 1 / v.al))],
        mo: v => { const a = v.al, x = v.xm; return [a > 1 ? a * x / (a - 1) : NA, a > 2 ? x * x * a / ((a - 1) ** 2 * (a - 2)) : NA, a > 3 ? 2 * (1 + a) / (a - 3) * Math.sqrt((a - 2) / a) : NA, a > 4 ? 6 * (a ** 3 + a * a - 6 * a - 2) / (a * (a - 3) * (a - 4)) : NA]; } }
    };
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Bir dağılım seç ve parametrelerini değiştir. x kaydırıcısı P(X ≤ x) alanını gölgeler. Altta dört moment: ortalama, SD, skewness (çarpıklık) ve excess kurtosis (kuyruk kalınlığı, normal = 0).', 'Pick a distribution and change its parameters. The x slider shades the area P(X ≤ x). Below are four moments: mean, SD, skewness and excess kurtosis (tail heaviness, normal = 0).')}</p>
<div class="ctl" style="max-width:420px"><label for="${p}d"><span>${L('dağılım', 'distribution')}</span><select id="${p}d">${Object.entries(D).map(([k, v]) => `<option value="${k}"${k === 'norm' ? ' selected' : ''}>${v.n}</option>`).join('')}</select></label></div>
<div class="ctl" data-k="pa" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:4px 20px"></div>
<p class="note" data-k="s" style="font-weight:600"></p><svg class="ch" data-k="g"></svg>
<div class="kp"><div><b data-k="m"></b><span>mean</span></div><div><b data-k="sd"></b><span>SD</span></div><div><b data-k="sk"></b><span>skewness</span></div><div><b data-k="ku"></b><span>excess kurtosis</span></div><div class="x"><b data-k="pr"></b><span data-k="prl"></span></div></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), sel = el.querySelector('#' + p + 'd');
    const draw = (key, v) => {
      if (key !== sel.value) return;
      const d = D[key], [r0, r1] = d.r(v), x = r0 + (r1 - r0) * v.x;
      const n = 400, h = (r1 - r0) / n, pts = []; for (let i = 0; i <= n; i++) { const t = r0 + i * h; pts.push([t, d.f(t, v)]); }
      let cdf; if (d.F) cdf = d.F(x, v); else { cdf = 0; const m = 2000, hh = (x - r0) / m; for (let i = 0; i < m; i++) cdf += d.f(r0 + (i + 0.5) * hh, v) * hh; if (key === 'beta' || key === 'chi' || key === 'F' || key === 'gam' || key === 'exp') cdf = Math.min(1, cdf); }
      if (key === 't') { // add the tails beyond −5 by symmetry: P(T ≤ −5)
        let tail = 0; const m = 4000, a = -200, hh = (-5 - a) / m; for (let i = 0; i < m; i++) tail += d.f(a + (i + 0.5) * hh, v) * hh; cdf += tail; }
      const ys = pts.map(t => t[1]).filter(isFinite).sort((a, b) => a - b), ymax = Math.min(ys[ys.length - 1], ys[Math.floor(ys.length * 0.985)] * 1.6) * 1.12 || 1;
      const T = frame(q('g'), { x0: r0, x1: r1, y0: 0, y1: ymax, h: 260, l: 54, yf: t => fmt(t, ymax < 0.05 ? 3 : 2), xl: 'x' });
      const cl = pts.map(([a, b]) => [a, Math.min(b, ymax)]);
      let s = T.ax + `<path d="${area(cl.filter(t => t[0] <= x), T.X, T.Y)}" fill="#e0115f" fill-opacity=".25"/>`;
      if (d.ov) s += `<path d="${path(curve(d.ov, r0, r1, 200), T.X, T.Y)}" fill="none" stroke="#f59e0b" stroke-width="2.5" stroke-dasharray="6 4"/>`;
      s += `<path d="${path(cl, T.X, T.Y)}" fill="none" stroke="var(--h0)" stroke-width="3"/><line x1="${T.X(x)}" x2="${T.X(x)}" y1="${T.Y(0)}" y2="${T.Y(ymax)}" stroke="#e0115f" stroke-width="2"/>`;
      const mo = d.mo(v);
      if (isFinite(mo[0]) && mo[0] >= r0 && mo[0] <= r1) s += `<line x1="${T.X(mo[0])}" x2="${T.X(mo[0])}" y1="${T.Y(0)}" y2="${T.Y(ymax * 0.92)}" stroke="var(--ink)" stroke-dasharray="3 4"/><text x="${T.X(mo[0]) + 4}" y="${T.Y(ymax * 0.92) + 2}" font-size="12" style="fill:var(--ink)">mean</text>`;
      q('g').innerHTML = s;
      const sh = t => isFinite(t) ? fmt(t, 2) : '—';
      q('s').innerHTML = d.s; q('m').textContent = sh(mo[0]); q('sd').textContent = sh(Math.sqrt(mo[1])); q('sk').textContent = sh(mo[2]); q('ku').textContent = sh(mo[3]);
      q('pr').textContent = fmt(Math.max(0, Math.min(1, cdf)), 3); q('prl').textContent = `P(X ≤ ${fmt(x, 2)})`;
      let t = '';
      if (key === 'norm') { const z = (x - v.mu) / v.s; t = L(`z-score: z = (x − μ) / σ = (${fmt(x, 1)} − ${v.mu}) / ${fmt(v.s, 1)} = <b>${fmt(z, 2)}</b>. Normal tablosu Φ(${fmt(z, 2)}) = ${fmt(Phi(z), 3)} verir: bu boydan kısa olanların oranı. μ ± σ aralığı %68, μ ± 2σ %95, μ ± 3σ %99,7 içerir.`, `z-score: z = (x − μ) / σ = (${fmt(x, 1)} − ${v.mu}) / ${fmt(v.s, 1)} = <b>${fmt(z, 2)}</b>. The normal table gives Φ(${fmt(z, 2)}) = ${fmt(Phi(z), 3)}: the share of people shorter than this. μ ± σ holds 68%, μ ± 2σ 95%, μ ± 3σ 99.7%.`); }
      if (key === 'logn') t = L(`Median ${fmt(v.md, 0)} ama mean ${fmt(mo[0], 1)}: uzun sağ kuyruk ortalamayı yukarı çekiyor. σ'yı artırınca fark büyür.`, `Median ${fmt(v.md, 0)} but mean ${fmt(mo[0], 1)}: the long right tail pulls the mean up. Raise σ and the gap grows.`);
      if (key === 't') { t = L(`ν = ${v.nu}: ν ≤ 4 iken kurtosis tanımsız ya da sonsuz; ν ≤ 2 iken variance bile sonsuz. Normal için |X| > 3 olasılığı 0,0027'dir; burada x'i 3'e getirip kontrol et.`, `ν = ${v.nu}: for ν ≤ 4 the kurtosis is undefined or infinite; for ν ≤ 2 even the variance is infinite. For a normal, P(|X| > 3) is 0.0027; move x to 3 here and compare.`); }
      if (key === 'exp') t = L(`Median = ${fmt(v.m * Math.LN2, 2)}, mean = ${fmt(v.m, 1)}. Mean'in altında kalma olasılığı her zaman 1 − e⁻¹ ≈ 0,632.`, `Median = ${fmt(v.m * Math.LN2, 2)}, mean = ${fmt(v.m, 1)}. The probability of being below the mean is always 1 − e⁻¹ ≈ 0.632.`);
      if (key === 'beta') t = L(`${fmt(v.a - 1, 1)} tıklama ve ${fmt(v.bb - 1, 1)} tıklamama gördükten sonra tıklanma oranı hakkındaki inanç. İkisini de 3 katına çıkar: ortalama aynı kalır ama eğri daralır (daha çok veri, daha az belirsizlik).`, `Belief about the click rate after seeing ${fmt(v.a - 1, 1)} clicks and ${fmt(v.bb - 1, 1)} non-clicks. Triple both: the mean stays the same but the curve narrows (more data, less uncertainty).`);
      if (key === 'chi') t = L('k büyüdükçe sağa kayar ve simetrikleşir (k > 30 için yaklaşık normal: ortalama k, variance 2k).', 'As k grows it shifts right and becomes symmetric (for k > 30 roughly normal: mean k, variance 2k).');
      if (key === 'F') t = L('İki variance eşitse F ≈ 1 civarında olur. ANOVA\'da büyük F, gruplar arası farkın grup içi gürültüden büyük olduğunu söyler.', 'If the two variances are equal, F is around 1. In ANOVA a large F says the between-group difference is bigger than the within-group noise.');
      if (key === 'gam') t = L('k = 1 iken exponential\'dır. k büyüdükçe (birçok bekleyişin toplamı) normale benzer: central limit theorem iş başında.', 'With k = 1 it is the exponential. As k grows (a sum of many waits) it looks normal: the central limit theorem at work.');
      if (key === 'unif') t = L(`Ortalama bekleme ${fmt(v.b / 2, 1)} dk. P(X ≤ x) = x / b: doğrusal artan bir CDF.`, `Mean wait ${fmt(v.b / 2, 1)} min. P(X ≤ x) = x / b: a linearly rising CDF.`);
      if (key === 'weib') t = L(`${v.k < 1 ? 'k < 1: arıza riski zamanla <b>azalıyor</b>, kusurlu parçalar erken eleniyor.' : v.k === 1 ? 'k = 1: exponential, risk sabit.' : 'k > 1: arıza riski yaşla <b>artıyor</b> (aşınma).'} Parçaların %63,2'si λ = ${fmt(v.la, 1)} yıla kadar bozulur (her k için). x kaydırıcısı: "garanti süresi x yıl olursa, ürünlerin ne kadarı garanti içinde bozulur?"`, `${v.k < 1 ? 'k < 1: the failure risk <b>falls</b> over time; faulty parts are weeded out early.' : v.k === 1 ? 'k = 1: the exponential, constant risk.' : 'k > 1: the failure risk <b>rises</b> with age (wear-out).'} 63.2% of parts fail by λ = ${fmt(v.la, 1)} years (for any k). The x slider: "if the warranty lasts x years, what share of products fail within it?"`);
      if (key === 'par') { const top = Math.pow(0.2, 1 - 1 / v.al); t = v.al > 1 ? L(`En zengin %20, toplam gelirin <b>%${fmt(100 * top, 0)}</b>'ini alıyor. α'yı 1,16'ya indir: 80/20 kuralı. ${v.al <= 2 ? 'α ≤ 2: variance sonsuz, örneklem SD\'si hiç oturmaz.' : ''}`, `The richest 20% earn <b>${fmt(100 * top, 0)}%</b> of all income. Lower α to 1.16: the 80/20 rule. ${v.al <= 2 ? 'α ≤ 2: infinite variance; the sample SD never settles.' : ''}`) : ''; }
      q('t').innerHTML = t;
    };
    const build = () => { const key = sel.value, C = D[key].c.concat([xs]), pre = p + key + '_', old = q('pa'), box = old.cloneNode(false); box.innerHTML = controls(C, pre); old.replaceWith(box); wire(box, C, pre, v => draw(key, v)); };
    sel.addEventListener('change', build); build();
  }
};

SIMS.bayesupdate = {
  get title() { return L('Adım adım inanç güncelleme: prior → posterior', 'Updating beliefs step by step: prior → posterior'); },
  mount(el) {
    const p = 'b' + (uid++) + '_';
    const PR = { flat: [1, 1], skep: [2, 18], opt: [8, 4], strong: [50, 450] };
    const C = [{ id: 'pr', label: 'prior', opts: [['flat', L('Düz: hiçbir fikrim yok, Beta(1, 1)', 'Flat: no idea, Beta(1, 1)')], ['skep', L('Şüpheci: oranlar genelde ~%10, Beta(2, 18)', 'Sceptical: rates are usually ~10%, Beta(2, 18)')], ['opt', L('İyimser: bence ~%67, Beta(8, 4)', 'Optimistic: I think ~67%, Beta(8, 4)')], ['strong', L('Çok emin: kesin ~%10, Beta(50, 450)', 'Very sure: surely ~10%, Beta(50, 450)')]], val: 'skep' },
      { id: 'tp', label: L('gerçek oran (bizim bilmediğimiz)', 'true rate (unknown to us)'), min: 0.02, max: 0.9, step: 0.01, val: 0.3, f: x => pct(x, 0) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Yeni bir landing page\'in dönüşüm oranını (conversion rate) öğrenmeye çalışıyoruz. Her ziyaretçi ya dönüşüyor (1) ya da dönüşmüyor (0). Bir prior seç, sonra ziyaretçi ekle: posterior (mavi) her yeni veriyle güncellenir. Kesikli gri: prior. Turuncu: sadece verinin söylediği (likelihood).', 'We are trying to learn the conversion rate of a new landing page. Each visitor either converts (1) or not (0). Pick a prior, then add visitors: the posterior (blue) updates with every new data point. Dashed grey: the prior. Orange: what the data alone says (likelihood).')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div class="btns"><button class="p" data-a="1">+1 ${L('ziyaretçi', 'visitor')}</button><button data-a="10">+10</button><button data-a="100">+100</button><button data-a="0">${L('Sıfırla', 'Reset')}</button></div>
<div data-k="seq" style="font:600 14px/1.6 ui-monospace,monospace;letter-spacing:1px;min-height:22px;word-break:break-all;color:var(--mute)"></div>
<svg class="ch" data-k="g"></svg>
<div class="kp"><div><b data-k="n"></b><span>${L('veri: dönüşüm / ziyaretçi', 'data: conversions / visitors')}</span></div><div><b data-k="mle"></b><span>MLE = k / n</span></div><div class="a"><b data-k="map"></b><span>MAP (posterior mode)</span></div><div class="a"><b data-k="pm"></b><span>posterior mean</span></div><div class="a"><b data-k="ci"></b><span>95% credible interval</span></div><div><b data-k="fci"></b><span>95% confidence interval (Wilson)</span></div></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`);
    let obs = [], V;
    const qBeta = (a, b, pr) => { const n = 600; let c = 0; const h = 1 / n, w = []; for (let i = 0; i < n; i++) { const x = (i + 0.5) * h; c += betaPdf(x, a, b) * h; w.push([x, c]); } const tot = c; const f = w.find(t => t[1] / tot >= pr); return f ? f[0] : 1; };
    const draw = v => {
      V = v; const [a0, b0] = PR[v.pr], n = obs.length, k = obs.reduce((s, x) => s + x, 0), a = a0 + k, b = b0 + n - k;
      const lik = x => n ? Math.exp(k * Math.log(Math.max(x, 1e-12)) + (n - k) * Math.log(Math.max(1 - x, 1e-12))) : 1;
      const xs = curve(x => x, 0.001, 0.999, 300).map(t => t[0]);
      const po = xs.map(x => betaPdf(x, a, b)), pri = xs.map(x => betaPdf(x, a0, b0)), li = xs.map(lik), lmax = Math.max(...li);
      const pmax = Math.max(...po), lin = li.map(t => t / lmax * pmax * 0.9);
      const ymax = Math.max(pmax, Math.min(Math.max(...pri), pmax * 3)) * 1.12;
      const T = frame(q('g'), { x0: 0, x1: 1, y0: 0, y1: ymax, h: 260, l: 46, yf: x => fmt(x, 0), tf: x => pct(x, 0), xl: L('conversion rate', 'conversion rate') });
      const lo = qBeta(a, b, 0.025), hi = qBeta(a, b, 0.975);
      let s = T.ax + `<path d="${area(xs.map((x, i) => [x, po[i]]).filter(t => t[0] >= lo && t[0] <= hi), T.X, T.Y)}" fill="var(--h0)" fill-opacity=".15"/>`;
      s += `<path d="${path(xs.map((x, i) => [x, Math.min(pri[i], ymax)]), T.X, T.Y)}" fill="none" stroke="var(--mute)" stroke-width="2" stroke-dasharray="6 5"/>`;
      if (n) s += `<path d="${path(xs.map((x, i) => [x, lin[i]]), T.X, T.Y)}" fill="none" stroke="#f59e0b" stroke-width="2.5"/>`;
      s += `<path d="${path(xs.map((x, i) => [x, Math.min(po[i], ymax)]), T.X, T.Y)}" fill="none" stroke="var(--h0)" stroke-width="3.5"/>`;
      s += `<line x1="${T.X(v.tp)}" x2="${T.X(v.tp)}" y1="${T.Y(0)}" y2="${T.Y(ymax)}" stroke="#e0115f" stroke-width="2" stroke-dasharray="2 4"/><text x="${T.X(v.tp) + 4}" y="${T.Y(ymax) + 12}" font-size="12" style="fill:#e0115f">${L('gerçek', 'true')}</text>`;
      q('g').innerHTML = s;
      q('seq').textContent = n ? (n > 120 ? '… ' : '') + obs.slice(-120).join('') : L('(henüz veri yok: posterior = prior)', '(no data yet: posterior = prior)');
      q('n').textContent = `${k} / ${n}`; q('mle').textContent = n ? pct(k / n, 1) : '—';
      const mode = a > 1 && b > 1 ? (a - 1) / (a + b - 2) : a / (a + b);
      q('map').textContent = pct(mode, 1); q('pm').textContent = pct(a / (a + b), 1); q('ci').textContent = `${pct(lo, 0)}–${pct(hi, 0)}`;
      if (n) { const z = 1.96, ph = k / n, d = 1 + z * z / n, c = (ph + z * z / (2 * n)) / d, w = z * Math.sqrt(ph * (1 - ph) / n + z * z / (4 * n * n)) / d; q('fci').textContent = `${pct(Math.max(0, c - w), 0)}–${pct(Math.min(1, c + w), 0)}`; } else q('fci').textContent = '—';
      let t = L(`Posterior = Beta(${fmt(a0, 0)} + ${k}, ${fmt(b0, 0)} + ${n - k}) = Beta(${fmt(a, 0)}, ${fmt(b, 0)}). Güncelleme kuralı çok basit: dönüşümleri α'ya, dönüşmeyenleri β'ya ekle.`, `Posterior = Beta(${fmt(a0, 0)} + ${k}, ${fmt(b0, 0)} + ${n - k}) = Beta(${fmt(a, 0)}, ${fmt(b, 0)}). The update rule is simple: add conversions to α and non-conversions to β.`);
      if (n === 0) t += ' ' + L('Henüz veri yok, bu yüzden posterior tam olarak prior.', 'No data yet, so the posterior is exactly the prior.');
      else if (n < 20) t += ' ' + L('Az veriyle prior hâlâ çok etkili: farklı prior\'lar farklı sonuçlar verir.', 'With little data the prior still matters a lot: different priors give different answers.');
      else if (n >= 200 && v.pr !== 'strong') t += ' ' + L('Bu kadar veriyle prior neredeyse önemsiz: posterior, likelihood\'un üstüne oturdu ve MAP ≈ MLE.', 'With this much data the prior hardly matters: the posterior sits on top of the likelihood and MAP ≈ MLE.');
      if (v.pr === 'strong' && n > 0 && Math.abs(v.tp - 0.1) > 0.1) t += ' ' + L('"Çok emin" prior yanlış bir yerde: veri onu ancak yüzlerce gözlemden sonra ikna edebilir. Güçlü ve yanlış bir prior tehlikelidir.', 'The "very sure" prior is in the wrong place: the data can only convince it after hundreds of observations. A strong, wrong prior is dangerous.');
      q('t').innerHTML = t;
    };
    const W = wire(el, C, p, v => { draw(v); });
    el.querySelectorAll('[data-a]').forEach(bt => bt.addEventListener('click', () => { const m = +bt.dataset.a; if (!m) obs = []; else for (let i = 0; i < m; i++) obs.push(Math.random() < V.tp ? 1 : 0); draw(V); }));
    el.querySelector('#' + p + 'pr').addEventListener('change', () => { obs = []; draw(W.read()); });
  }
};

FIGS.restoran = el => {
  const p = 'r' + (uid++) + '_';
  const C = [{ id: 'na', label: L('A restoranı: yorum sayısı (hepsi 5 yıldız)', 'Restaurant A: number of reviews (all 5 stars)'), min: 1, max: 30, step: 1, val: 3 },
    { id: 'mb', label: L('B restoranı: ortalama (200 yorum)', 'Restaurant B: average (200 reviews)'), min: 3.5, max: 5, step: 0.05, val: 4.6, f: x => fmt(x, 2) },
    { id: 'm', label: L('prior gücü m (sanal yorum sayısı)', 'prior strength m (virtual reviews)'), min: 0, max: 50, step: 1, val: 10 }];
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Gerçek hayatta', 'In real life')}</span><h3>${L('Hangi restoran daha iyi? Bayesian average', 'Which restaurant is better? The Bayesian average')}</h3>
<p class="lead">${L('Sitedeki bütün restoranların ortalaması 4,0 yıldız. Bayesian average, her restorana bu ortalamayla m tane "sanal yorum" ekler: az yorumlu restoranlar genel ortalamaya doğru çekilir (shrinkage), çok yorumlular kendi ortalamasında kalır.', 'The average of all restaurants on the site is 4.0 stars. The Bayesian average adds m "virtual reviews" at that average to every restaurant: those with few reviews are pulled toward the overall average (shrinkage), those with many stay near their own.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:4px 20px">${controls(C, p)}</div><svg class="ch"></svg><p class="note" data-k="t"></p></div>`;
  const svg = el.querySelector('svg'), q = k => el.querySelector(`[data-k=${k}]`);
  wire(el, C, p, v => {
    const g = 4.0, ba = (v.m * g + v.na * 5) / (v.m + v.na), bb = (v.m * g + 200 * v.mb) / (v.m + 200);
    const F = frame(svg, { x0: 3, x1: 5.2, y0: 0, y1: 2, h: 170, l: 14, yt: false, tf: x => fmt(x, 1), xl: L('yıldız', 'stars') });
    const row = (y, nm, raw, bay, col) => `<text x="${F.X(3) + 2}" y="${F.Y(y) - 16}" font-size="13" font-weight="700" style="fill:var(--ink)">${nm}</text><line x1="${F.X(raw)}" x2="${F.X(bay)}" y1="${F.Y(y)}" y2="${F.Y(y)}" stroke="${col}" stroke-width="2" stroke-dasharray="4 3"/><circle cx="${F.X(raw)}" cy="${F.Y(y)}" r="7" fill="#fff" stroke="${col}" stroke-width="2.5"/><circle cx="${F.X(bay)}" cy="${F.Y(y)}" r="8" fill="${col}"/><text x="${F.X(bay)}" y="${F.Y(y) + 24}" text-anchor="middle" font-size="12" style="fill:var(--ink)">${fmt(bay, 2)}</text>`;
    svg.innerHTML = F.ax + `<line x1="${F.X(g)}" x2="${F.X(g)}" y1="${F.Y(0)}" y2="${F.Y(2)}" stroke="var(--mute)" stroke-dasharray="3 4"/><text x="${F.X(g) + 4}" y="${F.Y(2) + 12}" font-size="12" style="fill:var(--mute)">${L('genel ort.', 'overall avg')} 4,0</text>` + row(1.45, `A (${v.na} ${L('yorum', 'reviews')})`, 5, ba, '#e0115f') + row(0.6, `B (200 ${L('yorum', 'reviews')})`, v.mb, bb, 'var(--h0)');
    const w = ba > bb ? 'A' : 'B';
    q('t').innerHTML = L(`İçi boş daire ham ortalama, dolu daire Bayesian average. Ham ortalamaya göre A (5,00) kazanır; Bayesian average'a göre <b>${w}</b> kazanır (${fmt(ba, 2)} vs ${fmt(bb, 2)}). m = 0 yaparsan Bayesian average ham ortalamaya eşit olur: bu, frequentist MLE'dir.`, `Hollow circle: raw average; filled circle: Bayesian average. By raw average A (5.00) wins; by Bayesian average <b>${w}</b> wins (${fmt(ba, 2)} vs ${fmt(bb, 2)}). Set m = 0 and the Bayesian average equals the raw average: that is the frequentist MLE.`);
  });
};

SIMS.markovchain = {
  get title() { return L('Markov chain: adım adım nereye gidiyoruz?', 'Markov chain: where are we heading, step by step?'); },
  mount(el) {
    const p = 'm' + (uid++) + '_';
    const CH = {
      w: { s: [L('Güneşli', 'Sunny'), L('Bulutlu', 'Cloudy'), L('Yağmurlu', 'Rainy')], c: ['#f59e0b', '#64748b', '#2563eb'], P: [[0.7, 0.2, 0.1], [0.3, 0.4, 0.3], [0.2, 0.4, 0.4]] },
      c: { s: [L('Aktif', 'Active'), L('Riskli', 'At risk'), L('Churn', 'Churned')], c: ['#16a34a', '#f59e0b', '#e0115f'], P: [[0.85, 0.12, 0.03], [0.3, 0.5, 0.2], [0, 0, 1]] },
      g: { s: ['A', 'B', 'C', 'D'], c: ['#2563eb', '#16a34a', '#f59e0b', '#e0115f'], P: [[0.0375, 0.4625, 0.4625, 0.0375], [0.0375, 0.0375, 0.8875, 0.0375], [0.8875, 0.0375, 0.0375, 0.0375], [0.3208, 0.3208, 0.3208, 0.0375]] }
    };
    const C = [{ id: 'ch', label: L('zincir', 'chain'), opts: [['w', L('Hava durumu', 'Weather')], ['c', L('Müşteri durumu (churn emici)', 'Customer state (churn is absorbing)')], ['g', L('4 web sayfası (PageRank, damping 0,85)', '4 web pages (PageRank, damping 0.85)')]], val: 'w' },
      { id: 'st', label: L('başlangıç durumu', 'starting state'), opts: [['0', '1.'], ['1', '2.'], ['2', '3.']], val: '2' },
      { id: 'n', label: L('adım sayısı n', 'number of steps n'), min: 0, max: 30, step: 1, val: 3 }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Okların üstündeki sayılar transition probability: bir sonraki adımda o duruma geçme olasılığı. Bir başlangıç durumu ve adım sayısı seç: n adım sonra her durumda olma olasılığı π₀Pⁿ ile hesaplanır. Sağdaki grafik bu olasılıkların zamanla nasıl bir dengeye (stationary distribution) oturduğunu gösterir.', 'The numbers on the arrows are transition probabilities: the probability of moving to that state at the next step. Pick a starting state and a number of steps: the probability of being in each state after n steps is π₀Pⁿ. The chart on the right shows how these probabilities settle into an equilibrium (the stationary distribution).')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div style="display:flex;flex-wrap:wrap;gap:12px"><svg data-k="gr" viewBox="0 0 360 340" style="flex:1 1 300px;max-width:420px"></svg><svg class="ch" data-k="ln" style="flex:1 1 320px;min-width:280px"></svg></div>
<div class="btns"><button class="p" data-a="walk">${L('Rastgele yürüyüş: 1000 adım', 'Random walk: 1000 steps')}</button></div>
<div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`);
    let walk = null, V;
    const mul = (v, P) => P[0].map((_, j) => v.reduce((s, x, i) => s + x * P[i][j], 0));
    const draw = v => {
      V = v; const ch = CH[v.ch], P = ch.P, m = ch.s.length;
      const stSel = el.querySelector('#' + p + 'st'); [...stSel.options].forEach((o, i) => { o.textContent = ch.s[i] || ''; o.hidden = i >= m; }); let s0 = Math.min(+v.st, m - 1);
      const traj = [ch.s.map((_, i) => i === s0 ? 1 : 0)]; for (let t = 0; t < 30; t++) traj.push(mul(traj[t], P));
      let pi = ch.s.map(() => 1 / m); for (let t = 0; t < 2000; t++) pi = mul(pi, P);
      const pn = traj[v.n];
      // graph
      const R = 115, cx = 180, cy = 200, pos = ch.s.map((_, i) => { const a = -Math.PI / 2 + 2 * Math.PI * i / m; return [cx + R * Math.cos(a), cy + R * Math.sin(a)]; });
      let g = `<defs><marker id="${p}ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" style="fill:var(--mute)"/></marker></defs>`;
      for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) { const w = P[i][j]; if (w < 0.01) continue;
        if (i === j) { const [x, y] = pos[i], dx = x - cx, dy = y - cy, L0 = Math.hypot(dx, dy) || 1, ux = dx / L0, uy = dy / L0, bx = x + ux * 36, by = y + uy * 36;
          g += `<path d="M${x + ux * 28 - uy * 14},${y + uy * 28 + ux * 14} C${bx + ux * 28 - uy * 22},${by + uy * 28 + ux * 22} ${bx + ux * 28 + uy * 22},${by + uy * 28 - ux * 22} ${x + ux * 28 + uy * 14},${y + uy * 28 - ux * 14}" fill="none" stroke="var(--mute)" stroke-width="${1 + 4 * w}" marker-end="url(#${p}ar)" opacity=".8"/><text x="${bx + ux * 34}" y="${by + uy * 34 + 4}" text-anchor="middle" font-size="12" style="fill:var(--ink)">${fmt(w, 2)}</text>`; continue; }
        const [x1, y1] = pos[i], [x2, y2] = pos[j], dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d, nx = -uy, ny = ux, off = 9;
        const sx = x1 + ux * 35 + nx * off, sy = y1 + uy * 30 + ny * off, ex = x2 - ux * 37 + nx * off, ey = y2 - uy * 32 + ny * off, mx = (sx + ex) / 2 + nx * 10, my = (sy + ey) / 2 + ny * 10;
        g += `<path d="M${sx},${sy} Q${mx},${my} ${ex},${ey}" fill="none" stroke="var(--mute)" stroke-width="${1 + 4 * w}" marker-end="url(#${p}ar)" opacity=".75"/><text x="${mx + nx * 9}" y="${my + ny * 9 + 4}" text-anchor="middle" font-size="12" style="fill:var(--ink)">${fmt(w, 2)}</text>`; }
      pos.forEach(([x, y], i) => { g += `<circle cx="${x}" cy="${y}" r="33" fill="${ch.c[i]}" fill-opacity="${0.15 + 0.85 * pn[i]}" stroke="${ch.c[i]}" stroke-width="3"/><text x="${x}" y="${y + 4}" text-anchor="middle" font-size="12" font-weight="700" style="fill:var(--ink)">${ch.s[i]}</text>`; });
      q('gr').innerHTML = g;
      const T = frame(q('ln'), { x0: 0, x1: 30, y0: 0, y1: 1, h: 300, l: 40, yf: x => pct(x, 0), xl: L('adım', 'step') });
      let s = T.ax + `<line x1="${T.X(v.n)}" x2="${T.X(v.n)}" y1="${T.Y(0)}" y2="${T.Y(1)}" stroke="var(--ink)" stroke-dasharray="3 4"/>`;
      ch.s.forEach((_, i) => { s += `<line x1="${T.X(0)}" x2="${T.X(30)}" y1="${T.Y(pi[i])}" y2="${T.Y(pi[i])}" stroke="${ch.c[i]}" stroke-dasharray="2 5" opacity=".7"/><path d="${path(traj.map((r, t) => [t, r[i]]), T.X, T.Y)}" fill="none" stroke="${ch.c[i]}" stroke-width="3"/><circle cx="${T.X(v.n)}" cy="${T.Y(pn[i])}" r="5" fill="${ch.c[i]}"/>`; });
      q('ln').innerHTML = s;
      q('kp').innerHTML = ch.s.map((nm, i) => `<div><b style="color:${ch.c[i]}">${pct(pn[i], 1)}</b><span>P(${nm}) · n = ${v.n}<br>${L('denge', 'stationary')}: ${pct(pi[i], 1)}${walk ? `<br>${L('yürüyüşte', 'in the walk')}: ${pct(walk[i], 1)}` : ''}</span></div>`).join('');
      let t = '';
      if (v.ch === 'w') t = L('Başlangıç durumu ne olursa olsun, yaklaşık 10 adımdan sonra olasılıklar aynı dengeye oturur: zincir başlangıcını "unutur". Uzun vadede günlerin bu oranı güneşli, bulutlu ve yağmurludur.', 'Whatever the starting state, after about 10 steps the probabilities settle into the same equilibrium: the chain "forgets" where it started. In the long run, this share of days is sunny, cloudy and rainy.');
      if (v.ch === 'c') t = L('Churn bir absorbing state: girildiğinde çıkılmaz (1,00\'lık kendi döngüsü). Uzun vadede bütün müşteriler oraya akar; asıl soru "ne kadar hızlı?". Riskli müşteriyi aktife döndüren bir kampanya, okun olasılığını artırır ve churn\'ü yavaşlatır.', 'Churn is an absorbing state: once in, never out (its self-loop is 1.00). In the long run every customer flows there; the real question is "how fast?". A campaign that brings at-risk customers back to active raises that arrow\'s probability and slows churn.');
      if (v.ch === 'g') t = L('Rastgele link tıklayan bir kullanıcı (%15 ihtimalle rastgele bir sayfaya zıplıyor). Stationary distribution, her sayfada geçirilen zamanın payıdır: bu, PageRank skorudur. C\'ye en çok link geldiği için en yüksek skor onda.', 'A user who clicks random links (and jumps to a random page with 15% probability). The stationary distribution is the share of time spent on each page: that is the PageRank score. C gets the most links, so it has the highest score.');
      q('t').innerHTML = t;
    };
    const W = wire(el, C, p, v => { draw(v); });
    el.querySelector('#' + p + 'ch').addEventListener('change', () => { walk = null; el.querySelector('#' + p + 'st').value = '0'; draw(W.read()); });
    el.querySelector('[data-a=walk]').addEventListener('click', () => { const P = CH[V.ch].P, m = P.length; let s = Math.min(+V.st, m - 1); const cnt = P.map(() => 0); for (let t = 0; t < 1000; t++) { const r = Math.random(); let c = 0, j = 0; for (; j < m - 1; j++) { c += P[s][j]; if (r < c) break; } s = j; cnt[s]++; } walk = cnt.map(c => c / 1000); draw(V); });
  }
};

SIMS.entropy = {
  get title() { return L('Entropy, cross-entropy ve KL divergence: çubukları sürükle', 'Entropy, cross-entropy and KL divergence: drag the bars'); },
  mount(el) {
    const p = 'e' + (uid++) + '_';
    const cats = [L('Güneşli', 'Sunny'), L('Bulutlu', 'Cloudy'), L('Yağmurlu', 'Rainy'), L('Karlı', 'Snowy')];
    let wp = [0.5, 0.25, 0.125, 0.125], wq = [0.25, 0.25, 0.25, 0.25];
    const C = [{ id: 'pr', label: L('hazır örnek', 'preset'), opts: [['a', L('Kendim sürükleyeceğim', 'I\'ll drag myself')], ['u', L('Model = gerçek (mükemmel model)', 'Model = truth (perfect model)')], ['f', L('Model her şeye eşit olasılık veriyor', 'Model gives everything equal probability')], ['o', L('Model aşırı emin ve yanlış', 'Model overconfident and wrong')], ['c', L('Gerçek kesin: her gün güneşli', 'Truth is certain: always sunny')]], val: 'f' }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Bir şehrin gerçek hava dağılımı p (solda) ve bir modelin tahmini q (sağda). Çubukların tepesini fareyle ya da parmakla sürükle; olasılıklar otomatik olarak 1\'e normalize edilir. Her çubuğun altındaki sayı, o sonuç gerçekleşince modelin yaşadığı "sürpriz"dir: −log₂ q (bit).', 'The true weather distribution p of a city (left) and a model\'s forecast q (right). Drag the tops of the bars with the mouse or a finger; probabilities are normalized to 1 automatically. The number under each bar is the model\'s "surprise" when that outcome happens: −log₂ q (bits).')}</p>
<div class="ctl" style="max-width:420px">${controls(C, p)}</div>
<svg data-k="g" viewBox="0 0 720 300" style="width:100%;max-width:760px;display:block;margin:auto;touch-action:none;cursor:ns-resize;user-select:none"></svg>
<div class="kp"><div><b data-k="hp"></b><span>H(p): ${L('entropy (gerçek belirsizlik)', 'entropy (true uncertainty)')}</span></div><div class="x"><b data-k="hpq"></b><span>H(p, q): cross-entropy = log loss</span></div><div class="a"><b data-k="kl"></b><span>KL(p ‖ q) = H(p,q) − H(p)</span></div><div><b data-k="klr"></b><span>KL(q ‖ p)</span></div></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), svg = q('g');
    const nz = w => { const s = w.reduce((a, b) => a + b, 0); return w.map(x => x / s); };
    const lg = x => Math.log2(x);
    let lay; const layout = () => { const nar = (svg.clientWidth || 720) < 520; lay = nar ? { W: 360, H: 590, ox: [20, 20], oy: [0, 290], bw: 64, gap: 18 } : { W: 720, H: 300, ox: [40, 400], oy: [0, 0], bw: 62, gap: 18 }; svg.setAttribute('viewBox', `0 0 ${lay.W} ${lay.H}`); };
    const top = 40, base0 = 230, hh = base0 - top;
    const draw = () => {
      layout(); const { ox: px, oy, bw, gap } = lay;
      const P = nz(wp), Q = nz(wq);
      let s = '';
      [[P, 0, L('Gerçek dağılım p', 'True distribution p'), 'var(--h0)'], [Q, 1, L('Modelin tahmini q', 'Model forecast q'), '#e0115f']].forEach(([D, k, t, col]) => {
        const base = base0 + oy[k];
        s += `<text x="${px[k]}" y="${22 + oy[k]}" font-size="15" font-weight="700" style="fill:var(--ink)">${t}</text><line x1="${px[k] - 4}" x2="${px[k] + 4 * (bw + gap)}" y1="${base}" y2="${base}" stroke="var(--line)"/>`;
        D.forEach((v, i) => { const x = px[k] + i * (bw + gap), h = v * hh;
          s += `<rect x="${x}" y="${base - h}" width="${bw}" height="${Math.max(h, 1)}" rx="4" fill="${col}" fill-opacity=".8"/><rect x="${x}" y="${base - h - 5}" width="${bw}" height="8" rx="3" fill="${col}"/><text x="${x + bw / 2}" y="${base - h - 10}" text-anchor="middle" font-size="13" font-weight="700" style="fill:var(--ink)">${fmt(v, 2)}</text><text x="${x + bw / 2}" y="${base + 18}" text-anchor="middle" font-size="12" style="fill:var(--ink)">${cats[i]}</text>`;
          if (k === 1) s += `<text x="${x + bw / 2}" y="${base + 36}" text-anchor="middle" font-size="12" style="fill:#e0115f">${v > 1e-9 ? fmt(-lg(v), 2) + ' bit' : '∞'}</text>`; });
      });
      s += `<text x="${px[1]}" y="${base0 + oy[1] + 52}" font-size="12" style="fill:var(--mute)">${L('sürpriz = −log₂ q', 'surprise = −log₂ q')}</text>`;
      svg.innerHTML = s;
      const H = -P.reduce((a, v) => a + (v > 0 ? v * lg(v) : 0), 0), CE = -P.reduce((a, v, i) => a + (v > 0 ? v * lg(Q[i]) : 0), 0), KL = CE - H, KR = Q.reduce((a, v, i) => a + (v > 0 ? v * lg(v / Math.max(P[i], 1e-12)) : 0), 0);
      q('hp').textContent = fmt(H, 3) + ' bit'; q('hpq').textContent = isFinite(CE) ? fmt(CE, 3) + ' bit' : '∞'; q('kl').textContent = isFinite(KL) ? fmt(KL, 3) + ' bit' : '∞'; q('klr').textContent = KR > 50 ? '≫' : fmt(KR, 3) + ' bit';
      let t = L(`Cross-entropy = p ağırlıklı ortalama sürpriz. Gerçek her gün p'ye göre gelir ve model her seferinde −log₂ q kadar şaşırır. Mükemmel bir model bile H(p) = ${fmt(H, 2)} bitin altına inemez; aradaki fark KL divergence, yani modelin hatasının bedelidir.`, `Cross-entropy = the p-weighted average surprise. Each day the truth comes from p and the model is surprised by −log₂ q. Even a perfect model cannot go below H(p) = ${fmt(H, 2)} bits; the gap is the KL divergence, the price of the model's error.`);
      if (KL < 1e-6) t += ' ' + L('Şu an q = p: KL = 0.', 'Right now q = p: KL = 0.');
      if (Math.min(...Q) < 0.03) t += ' ' + L('Dikkat: modelin neredeyse 0 verdiği bir sonuç gerçekleşirse sürpriz patlar. Log loss bu yüzden aşırı emin ve yanlış modelleri çok ağır cezalandırır.', 'Watch out: if an outcome the model gave almost 0 actually happens, the surprise explodes. That is why log loss punishes overconfident, wrong models so heavily.');
      if (H < 0.01) t += ' ' + L('Gerçek kesin: entropy 0. Hiç belirsizlik yok, hiçbir bilgi kazanılmaz.', 'The truth is certain: entropy 0. No uncertainty, nothing to learn.');
      q('t').innerHTML = t;
    };
    const pick = ev => { const r = svg.getBoundingClientRect(), sx = lay.W / r.width, x = (ev.clientX - r.left) * sx, y = (ev.clientY - r.top) * sx;
      for (let k = 0; k < 2; k++) for (let i = 0; i < 4; i++) { const x0 = lay.ox[k] + i * (lay.bw + lay.gap); if (x >= x0 - 6 && x <= x0 + lay.bw + 6 && y >= lay.oy[k] && y <= lay.oy[k] + 280) return [k, i, y - lay.oy[k]]; } return null; };
    let drag = null;
    const setv = (k, i, y) => { const v = Math.max(0.005, Math.min(1, (base0 - y) / hh)); const W = k ? wq : wp, S = nz(W), others = S.reduce((a, b, j) => a + (j === i ? 0 : b), 0);
      const nv = Math.min(v, 0.995), scale = others > 0 ? (1 - nv) / others : 0; const out = S.map((b, j) => j === i ? nv : Math.max(0.0005, b * scale)); if (k) wq = out; else wp = out; el.querySelector('#' + p + 'pr').value = 'a'; draw(); };
    svg.addEventListener('pointerdown', ev => { const h = pick(ev); if (!h) return; drag = h; svg.setPointerCapture(ev.pointerId); setv(h[0], h[1], h[2]); });
    svg.addEventListener('pointermove', ev => { if (!drag) return; const r = svg.getBoundingClientRect(), y = (ev.clientY - r.top) * lay.W / r.width - lay.oy[drag[0]]; setv(drag[0], drag[1], y); });
    svg.addEventListener('pointerup', () => drag = null);
    const PRE = { u: [[0.5, 0.25, 0.125, 0.125], [0.5, 0.25, 0.125, 0.125]], f: [[0.5, 0.25, 0.125, 0.125], [0.25, 0.25, 0.25, 0.25]], o: [[0.5, 0.25, 0.125, 0.125], [0.01, 0.02, 0.02, 0.95]], c: [[1, 0, 0, 0], [0.7, 0.1, 0.1, 0.1]] };
    el.querySelector('#' + p + 'pr').addEventListener('change', e => { const v = e.target.value; if (PRE[v]) { wp = PRE[v][0].slice(); wq = PRE[v][1].slice(); } draw(); });
    new ResizeObserver(() => draw()).observe(svg); draw();
  }
};

FIGS.bitcurve = el => {
  const p = 'r' + (uid++) + '_', C = [{ id: 'p', label: L('tura olasılığı p', 'probability of heads p'), min: 0, max: 1, step: 0.01, val: 0.9, f: x => fmt(x, 2) }];
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('Bir yazı-turanın entropy\'si', 'The entropy of a coin flip')}</h3>
<div class="ctl" style="max-width:420px">${controls(C, p)}</div><svg class="ch"></svg><p class="note" data-k="t"></p></div>`;
  const svg = el.querySelector('svg'), q = k => el.querySelector(`[data-k=${k}]`);
  const Hb = x => x <= 0 || x >= 1 ? 0 : -(x * Math.log2(x) + (1 - x) * Math.log2(1 - x));
  wire(el, C, p, v => { const F = frame(svg, { x0: 0, x1: 1, y0: 0, y1: 1.1, h: 220, l: 44, yf: x => fmt(x, 1), xl: 'p', yl: 'H(p) bit' });
    svg.innerHTML = F.ax + `<path d="${path(curve(Hb, 0, 1, 200), F.X, F.Y)}" fill="none" stroke="var(--h0)" stroke-width="3"/><circle cx="${F.X(v.p)}" cy="${F.Y(Hb(v.p))}" r="7" fill="#e0115f" stroke="#fff" stroke-width="2"/>`;
    q('t').innerHTML = L(`p = ${fmt(v.p, 2)} için entropy ${fmt(Hb(v.p), 3)} bit. Adil para (p = 0,5) en belirsiz durumdur: tam 1 bit. Para hileliyse sonucu tahmin etmek kolaylaşır ve entropy düşer; p = 0 ya da 1'de hiç belirsizlik kalmaz.`, `For p = ${fmt(v.p, 2)} the entropy is ${fmt(Hb(v.p), 3)} bits. A fair coin (p = 0.5) is the most uncertain case: exactly 1 bit. If the coin is biased the result is easier to predict and the entropy drops; at p = 0 or 1 no uncertainty is left.`); });
};

SIMS.dragmean = {
  get title() { return L('Noktaları sürükle: mean ve median ne kadar dayanıklı?', 'Drag the points: how robust are the mean and the median?'); },
  mount(el) {
    const p = 'd' + (uid++) + '_';
    const base = [28, 30, 31, 32, 33, 35, 35, 36, 38, 40, 42, 45];
    let xs = base.slice(), X0 = 0, X1 = 100, drag = -1;
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Bir kafede oturan 12 kişinin aylık geliri (bin TL). Herhangi bir noktayı sağa sola sürükle ya da kafeye bir milyarder sok. Hangi ölçünün yerinden oynadığını, hangisinin sakin kaldığını izle.', 'The monthly income (thousand TL) of 12 people sitting in a café. Drag any point left or right, or let a billionaire walk in. Watch which statistics jump and which stay calm.')}</p>
<div class="btns"><button class="p" data-a="b">${L('Milyarder içeri girdi', 'A billionaire walks in')}</button><button data-a="o">${L('Bir yazım hatası: 35 yerine 350', 'A typo: 350 instead of 35')}</button><button data-a="r">${L('Sıfırla', 'Reset')}</button></div>
<svg data-k="g" style="width:100%;touch-action:none;user-select:none;display:block"></svg>
<div class="kp"><div class="a"><b data-k="mean"></b><span>mean</span></div><div class="x"><b data-k="med"></b><span>median</span></div><div><b data-k="tm"></b><span>trimmed mean (10%)</span></div><div><b data-k="sd"></b><span>standard deviation</span></div><div><b data-k="iqr"></b><span>IQR (Q3 − Q1)</span></div><div><b data-k="mad"></b><span>MAD</span></div><div><b data-k="cv"></b><span>coefficient of variation</span></div><div><b data-k="rg"></b><span>range</span></div></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), svg = q('g');
    const qt = (s, pp) => { const h = (s.length - 1) * pp, lo = Math.floor(h); return s[lo] + (h - lo) * ((s[lo + 1] ?? s[lo]) - s[lo]); };
    const stats = a => { const s = a.slice().sort((u, v) => u - v), n = s.length, m = s.reduce((u, v) => u + v, 0) / n, med = qt(s, 0.5), k = Math.floor(n * 0.1), tr = s.slice(k, n - k), tm = tr.reduce((u, v) => u + v, 0) / tr.length;
      const sd = Math.sqrt(s.reduce((u, v) => u + (v - m) ** 2, 0) / (n - 1)), q1 = qt(s, 0.25), q3 = qt(s, 0.75), dev = s.map(v => Math.abs(v - med)).sort((u, v) => u - v), mad = qt(dev, 0.5);
      return { m, med, tm, sd, q1, q3, mad, cv: sd / m, rg: s[n - 1] - s[0] }; };
    let W = 700, H = 200, Lm = 30, Rm = 20;
    let brk = 0; const BF = 0.75, B0 = 60;
    const X = v => { const w = W - Lm - Rm; if (!brk) return Lm + (v - X0) / (X1 - X0) * w; v = Math.max(X0, Math.min(X1, v)); return v <= B0 ? Lm + v / B0 * w * BF : Lm + w * BF + 14 + (v - B0) / (X1 - B0) * (w * (1 - BF) - 14); };
    const inv = px => { const w = W - Lm - Rm; if (!brk || px <= Lm + w * BF) return X0 + (px - Lm) / (w * (brk ? BF : 1)) * (brk ? B0 : X1 - X0); return B0 + (px - Lm - w * BF - 14) / (w * (1 - BF) - 14) * (X1 - B0); };
    const draw = () => {
      W = Math.max(300, svg.clientWidth || 700); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px';
      const mx = Math.max(...xs); brk = mx > 95 ? 1 : 0; X1 = brk ? Math.ceil(mx * 1.05 / 50) * 50 : 100;
      const S = stats(xs), y0 = 120;
      let s = `<line x1="${Lm}" x2="${W - Rm}" y1="${y0 + 30}" y2="${y0 + 30}" stroke="var(--line)"/>`;
      const tk = brk ? [0, 20, 40, 60, X1] : nice(X0, X1, Math.max(4, Math.round(W / 110)));
      if (brk) { const bx = Lm + (W - Lm - Rm) * BF + 7; s += `<rect x="${bx - 5}" y="${y0 + 22}" width="10" height="16" style="fill:var(--panel)"/><path d="M${bx - 6},${y0 + 38} l5,-16 M${bx + 1},${y0 + 38} l5,-16" stroke="var(--mute)"/>`; } tk.forEach(t => s += `<line x1="${X(t)}" x2="${X(t)}" y1="${y0 + 30}" y2="${y0 + 35}" stroke="var(--line)"/><text x="${X(t)}" y="${y0 + 50}" text-anchor="middle" font-size="12" style="fill:var(--mute)">${fmt(t, 0)}</text>`);
      s += `<rect x="${X(S.q1)}" y="${y0 - 34}" width="${Math.max(1, X(S.q3) - X(S.q1))}" height="68" fill="var(--ok)" fill-opacity=".08" stroke="var(--ok)" stroke-dasharray="3 3"/><text x="${X(S.q1) + 3}" y="${y0 + 26}" font-size="11" style="fill:var(--ok)">IQR</text>`;
      s += `<line x1="${X(S.m - S.sd)}" x2="${X(S.m + S.sd)}" y1="${y0 - 44}" y2="${y0 - 44}" stroke="var(--h0)" stroke-width="3"/><text x="${X(S.m + S.sd) + 4}" y="${y0 - 40}" font-size="11" style="fill:var(--h0)">mean ± SD</text>`;
      const cnt = {}; const order = xs.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]);
      order.forEach(([v, i]) => { const key = Math.round(X(v) / 12); cnt[key] = (cnt[key] || 0) + 1; const yy = y0 + 12 - (cnt[key] - 1) * 14; s += `<circle data-i="${i}" cx="${X(v)}" cy="${yy}" r="8" fill="${v > 95 ? '#e0115f' : 'var(--ink)'}" fill-opacity=".7" stroke="#fff" stroke-width="1.5" style="cursor:ew-resize"/>`; });
      s += `<line x1="${X(S.m)}" x2="${X(S.m)}" y1="20" y2="${y0 + 30}" stroke="var(--h0)" stroke-width="3"/><text x="${X(S.m)}" y="14" text-anchor="middle" font-size="12" font-weight="700" style="fill:var(--h0)">mean</text>`;
      s += `<line x1="${X(S.med)}" x2="${X(S.med)}" y1="34" y2="${y0 + 30}" stroke="var(--ha)" stroke-width="3" stroke-dasharray="6 3"/><text x="${X(S.med)}" y="${Math.abs(X(S.med) - X(S.m)) < 50 ? 30 : 14}" text-anchor="middle" font-size="12" font-weight="700" style="fill:var(--ha)">median</text>`;
      svg.innerHTML = s;
      const f = v => fmt(v, 1);
      q('mean').textContent = f(S.m); q('med').textContent = f(S.med); q('tm').textContent = f(S.tm); q('sd').textContent = f(S.sd); q('iqr').textContent = f(S.q3 - S.q1); q('mad').textContent = f(S.mad); q('cv').textContent = pct(S.cv, 0); q('rg').textContent = f(S.rg);
      const out = xs.some(v => v > 95);
      q('t').innerHTML = out ? L(`Tek bir uç değer mean'i ${f(S.m)}'e, SD'yi ${f(S.sd)}'e çıkardı; median (${f(S.med)}), IQR ve MAD neredeyse kımıldamadı. Mean ve SD <b>sensitive</b>, median, IQR ve MAD <b>robust</b> ölçülerdir. "Kafedekilerin ortalama geliri ${f(S.m)} bin TL" demek doğru ama yanıltıcı: 12 kişinin hiçbiri bu kadar kazanmıyor.`, `A single extreme value pushed the mean to ${f(S.m)} and the SD to ${f(S.sd)}; the median (${f(S.med)}), IQR and MAD barely moved. The mean and SD are <b>sensitive</b>; the median, IQR and MAD are <b>robust</b>. "The average income in the café is ${f(S.m)} thousand TL" is true but misleading: none of the 12 people earns that much.`)
        : L('Veri simetrik ve uç değer yokken mean ve median birbirine çok yakın. Sağdaki bir noktayı tutup uzağa sürükle ya da milyardere bas.', 'With symmetric data and no extremes, the mean and median are very close. Grab a point on the right and drag it far away, or press the billionaire button.');
    };
    const loc = ev => { const r = svg.getBoundingClientRect(); return (ev.clientX - r.left) * W / r.width; };
    svg.addEventListener('pointerdown', ev => { const c = ev.target.closest('circle[data-i]'); if (!c) return; drag = +c.dataset.i; svg.setPointerCapture(ev.pointerId); });
    svg.addEventListener('pointermove', ev => { if (drag < 0) return; xs[drag] = Math.max(0, Math.round(inv(loc(ev)))); draw(); });
    svg.addEventListener('pointerup', () => drag = -1);
    el.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', () => { const a = b.dataset.a; if (a === 'r') xs = base.slice(); if (a === 'b') { xs = base.slice(); xs.push(5000); } if (a === 'o') { xs = base.slice(); xs[6] = 350; } draw(); }));
    new ResizeObserver(() => draw()).observe(svg); draw();
  }
};

FIGS.meanzoo = el => {
  const p = 'r' + (uid++) + '_';
  const C = [{ id: 'a', label: L('gidiş hızı (km/sa)', 'speed there (km/h)'), min: 10, max: 120, step: 5, val: 60, f: x => fmt(x, 0) }, { id: 'b', label: L('dönüş hızı (km/sa)', 'speed back (km/h)'), min: 10, max: 120, step: 5, val: 30, f: x => fmt(x, 0) }];
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Gerçek hayatta', 'In real life')}</span><h3>${L('Ortalama hız: aritmetik ortalama neden yanılır?', 'Average speed: why the arithmetic mean fails')}</h3>
<p class="lead">${L('120 km\'lik bir yolu bir hızla gidip başka bir hızla dönüyorsun. Bütün yolculuğun ortalama hızı nedir?', 'You drive a 120 km road at one speed and come back at another. What is the average speed of the whole trip?')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:4px 20px">${controls(C, p)}</div><svg class="ch"></svg><p class="note" data-k="t"></p></div>`;
  const svg = el.querySelector('svg'), q = k => el.querySelector(`[data-k=${k}]`);
  wire(el, C, p, v => {
    const am = (v.a + v.b) / 2, hm = 2 / (1 / v.a + 1 / v.b), gm = Math.sqrt(v.a * v.b), t = 120 / v.a + 120 / v.b, real = 240 / t;
    const F = frame(svg, { x0: 0, x1: 130, y0: 0, y1: 4, h: 190, l: 14, yt: false, tf: x => fmt(x, 0), xl: 'km/h' });
    const row = (y, nm, val, col, bold) => `<line x1="${F.X(0)}" x2="${F.X(val)}" y1="${F.Y(y)}" y2="${F.Y(y)}" stroke="${col}" stroke-width="${bold ? 12 : 8}" stroke-linecap="round" opacity=".85"/><text x="${F.X(val) + 8}" y="${F.Y(y) + 4}" font-size="13" ${bold ? 'font-weight="700"' : ''} style="fill:var(--ink)">${nm}: ${fmt(val, 1)}</text>`;
    svg.innerHTML = F.ax + row(3.3, L('aritmetik', 'arithmetic'), am, 'var(--mute)') + row(2.3, L('geometrik', 'geometric'), gm, '#f59e0b') + row(1.3, L('harmonik', 'harmonic'), hm, 'var(--h0)', true) + `<line x1="${F.X(real)}" x2="${F.X(real)}" y1="${F.Y(0.6)}" y2="${F.Y(3.8)}" stroke="#e0115f" stroke-dasharray="4 3" stroke-width="2"/><text x="${F.X(real)}" y="${F.Y(0.3)}" text-anchor="middle" font-size="12" style="fill:#e0115f">${L('gerçek', 'true')} = 240 km / ${fmt(t, 2)} ${L('sa', 'h')}</text>`;
    q('t').innerHTML = L(`Toplam süre ${fmt(t, 2)} saat, toplam yol 240 km: gerçek ortalama hız ${fmt(real, 1)} km/sa. Bu, <b>harmonic mean</b>'e eşit; aritmetik ortalama (${fmt(am, 1)}) yanlış, çünkü yavaş giderken yolda daha uzun zaman geçirirsin. Oranların (hız, birim başına fiyat) ortalamasında harmonic mean, büyüme oranlarında geometric mean kullanılır. Her zaman: harmonik ≤ geometrik ≤ aritmetik.`, `Total time ${fmt(t, 2)} hours, total distance 240 km: the true average speed is ${fmt(real, 1)} km/h. That equals the <b>harmonic mean</b>; the arithmetic mean (${fmt(am, 1)}) is wrong because you spend more time on the road while driving slowly. Use the harmonic mean for averaging rates (speed, price per unit) and the geometric mean for growth rates. Always: harmonic ≤ geometric ≤ arithmetic.`);
  });
};

SIMS.percentile = {
  get title() { return L('Sınav sonuçları: percentile, z-score ve frequency table', 'Exam results: percentiles, z-scores and frequency tables'); },
  mount(el) {
    const p = 'q' + (uid++) + '_';
    let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const data = Array.from({ length: 60 }, () => { const z = Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd()); return Math.max(18, Math.min(100, Math.round(66 + 13 * z))); }).sort((a, b) => a - b);
    const n = data.length, mean = data.reduce((a, b) => a + b, 0) / n, sdv = Math.sqrt(data.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1));
    const qt = pp => { const h = (n - 1) * pp, lo = Math.floor(h); return data[lo] + (h - lo) * ((data[lo + 1] ?? data[lo]) - data[lo]); };
    const C = [{ id: 'x', label: L('senin notun', 'your score'), min: 20, max: 100, step: 1, val: 80 }, { id: 'w', label: L('frequency table bin genişliği', 'frequency table bin width'), opts: [['5', '5'], ['10', '10'], ['20', '20']], val: '10' }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Bir sınıftaki 60 öğrencinin notları. Kendi notunu seç: kaç kişiyi geçtiğini (percentile rank) ve ortalamadan kaç SD uzakta olduğunu (z-score) gör. Altta aynı veri bir frequency table olarak.', 'The scores of 60 students in a class. Pick your own score: see how many people you beat (percentile rank) and how many SDs you are from the mean (z-score). Below, the same data as a frequency table.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:4px 20px">${controls(C, p)}</div>
<svg class="ch" data-k="g"></svg>
<div class="kp"><div class="x"><b data-k="pr"></b><span>percentile rank</span></div><div class="a"><b data-k="z"></b><span>z-score</span></div><div><b data-k="f5"></b><span>five-number summary</span></div></div>
<div data-k="tb" style="overflow-x:auto"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`);
    wire(el, C, p, v => {
      const w = +v.w, x = v.x, below = data.filter(d => d < x).length, eq = data.filter(d => d === x).length, pr = (below + 0.5 * eq) / n, z = (x - mean) / sdv;
      const q1 = qt(0.25), q2 = qt(0.5), q3 = qt(0.75);
      const bins = []; for (let a = 0; a < 100; a += w) bins.push([a, a + w, data.filter(d => d >= a && (d < a + w || (a + w === 100 && d === 100))).length]);
      const used = bins.filter(b => b[1] > data[0]);
      const ymax = Math.max(...used.map(b => b[2])) * 1.25;
      const T = frame(q('g'), { x0: used[0][0], x1: 100, y0: 0, y1: ymax, h: 230, l: 40, yf: t => fmt(t, 0), xl: L('not', 'score'), yl: L('öğrenci', 'students') });
      let s = T.ax;
      used.forEach(([a, b, c]) => { const inn = b <= x; s += `<rect x="${T.X(a) + 1}" y="${T.Y(c)}" width="${T.X(b) - T.X(a) - 2}" height="${T.Y(0) - T.Y(c)}" fill="${inn ? '#e0115f' : 'var(--h0)'}" fill-opacity="${inn ? .55 : .35}"/>`; });
      [[q1, 'Q1'], [q2, 'Q2 = median'], [q3, 'Q3']].forEach(([val, nm], i) => s += `<line x1="${T.X(val)}" x2="${T.X(val)}" y1="${T.Y(0)}" y2="${T.Y(ymax * 0.92)}" stroke="var(--ok)" stroke-dasharray="4 3" stroke-width="2"/><text x="${T.X(val)}" y="${T.Y(ymax * 0.94) - (i === 1 ? 12 : 0)}" text-anchor="middle" font-size="11" style="fill:var(--ok)">${nm}</text>`);
      s += `<line x1="${T.X(x)}" x2="${T.X(x)}" y1="${T.Y(0)}" y2="${T.Y(ymax)}" stroke="#e0115f" stroke-width="3"/><text x="${T.X(x) + 5}" y="${T.Y(ymax) + 14}" font-size="12" font-weight="700" style="fill:#e0115f">${L('sen', 'you')}: ${x}</text>`;
      q('g').innerHTML = s;
      q('pr').textContent = fmt(pr * 100, 0) + '.'; q('z').textContent = (z >= 0 ? '+' : '') + fmt(z, 2);
      q('f5').textContent = [data[0], q1, q2, q3, data[n - 1]].map(t => fmt(t, 1)).join(' · ');
      let cum = 0;
      q('tb').innerHTML = `<table style="border-collapse:collapse;width:100%;font-size:14px;font-variant-numeric:tabular-nums;margin-top:6px"><tr style="text-align:right">${[L('aralık', 'interval'), 'frequency', 'relative', 'cumulative', 'cumulative %'].map(h => `<th style="padding:4px 8px;border-bottom:2px solid var(--line)">${h}</th>`).join('')}</tr>`
        + used.map(([a, b, c]) => { cum += c; const inn = x >= a && (x < b || (b === 100 && x === 100)); return `<tr style="text-align:right;${inn ? 'background:rgba(224,17,95,.08);font-weight:700' : ''}"><td style="padding:3px 8px">[${a}, ${b}${b === 100 ? ']' : ')'}</td><td style="padding:3px 8px">${c}</td><td style="padding:3px 8px">${pct(c / n, 1)}</td><td style="padding:3px 8px">${cum}</td><td style="padding:3px 8px">${pct(cum / n, 1)}</td></tr>`; }).join('') + '</table>';
      q('t').innerHTML = L(`Sınıf ortalaması ${fmt(mean, 1)}, SD ${fmt(sdv, 1)}. Notun ${x}: ${below} öğrenci senden düşük${eq ? `, ${eq} öğrenci seninle aynı` : ''} aldı, yani yaklaşık ${fmt(pr * 100, 0)}. percentile'dasın. z = (${x} − ${fmt(mean, 1)}) / ${fmt(sdv, 1)} = ${fmt(z, 2)}: ${Math.abs(z) < 0.5 ? 'ortalamaya çok yakınsın' : z > 0 ? 'ortalamanın ' + fmt(z, 1) + ' SD üstündesin' : 'ortalamanın ' + fmt(-z, 1) + ' SD altındasın'}. Tablodaki "cumulative %" sütunu, ECDF'in ta kendisi.`, `Class mean ${fmt(mean, 1)}, SD ${fmt(sdv, 1)}. Your score is ${x}: ${below} students scored lower${eq ? `, ${eq} scored the same` : ''}, so you're at about the ${fmt(pr * 100, 0)}th percentile. z = (${x} − ${fmt(mean, 1)}) / ${fmt(sdv, 1)} = ${fmt(z, 2)}: ${Math.abs(z) < 0.5 ? 'you are very close to the mean' : z > 0 ? 'you are ' + fmt(z, 1) + ' SD above the mean' : 'you are ' + fmt(-z, 1) + ' SD below the mean'}. The "cumulative %" column is exactly the ECDF.`);
    });
  }
};

SIMS.boxbuild = {
  get title() { return L('Interaktif boxplot: noktaları sürükle, IQR ve fence\'leri izle', 'Interactive boxplot: drag points, watch the IQR and the fences'); },
  mount(el) {
    const p = 'x' + (uid++) + '_';
    const PRE = { sym: [22, 30, 34, 38, 41, 44, 46, 48, 50, 52, 54, 56, 59, 62, 66, 70, 78], right: [12, 14, 15, 16, 17, 18, 19, 20, 22, 24, 26, 29, 33, 38, 46, 58, 79], left: [21, 42, 54, 62, 67, 71, 74, 76, 78, 80, 81, 82, 83, 84, 85, 86, 88], out: [30, 34, 36, 38, 40, 41, 42, 43, 44, 45, 46, 48, 50, 52, 55, 88, 97] };
    let xs = PRE.out.slice(), drag = -1, W = 700;
    const C = [{ id: 'k', label: L('fence çarpanı k (Q1 − k·IQR, Q3 + k·IQR)', 'fence multiplier k (Q1 − k·IQR, Q3 + k·IQR)'), min: 0.5, max: 3, step: 0.1, val: 1.5, f: x => fmt(x, 1) }, { id: 'pr', label: L('hazır veri', 'preset data'), opts: [['out', L('İki outlier\'lı', 'With two outliers')], ['sym', L('Simetrik', 'Symmetric')], ['right', L('Sağa çarpık (gelir gibi)', 'Right-skewed (like income)')], ['left', L('Sola çarpık (kolay sınav)', 'Left-skewed (easy exam)')]], val: 'out' }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Alttaki her nokta bir gözlem. Noktaları sağa sola sürükle, boş bir yere tıklayarak yeni nokta ekle, bir noktaya çift tıklayarak sil. Üstteki boxplot anında yeniden çizilir: kutu Q1-Q3 (IQR), çizgi median, bıyıklar fence\'lerin içindeki en uç noktalara kadar, fence dışındakiler kırmızı outlier.', 'Each dot below is one observation. Drag dots left and right, click an empty spot to add a dot, double-click a dot to delete it. The boxplot above is redrawn instantly: the box is Q1–Q3 (IQR), the line is the median, the whiskers reach the most extreme points inside the fences, and points outside the fences are red outliers.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:4px 20px">${controls(C, p)}</div>
<svg data-k="g" style="width:100%;touch-action:none;user-select:none;display:block"></svg>
<div class="kp"><div><b data-k="q"></b><span>Q1 · median · Q3</span></div><div class="a"><b data-k="iqr"></b><span>IQR</span></div><div><b data-k="fn"></b><span>${L('alt fence · üst fence', 'lower fence · upper fence')}</span></div><div class="x"><b data-k="no"></b><span>outlier</span></div><div><b data-k="sk"></b><span>skewness</span></div><div><b data-k="ku"></b><span>excess kurtosis</span></div></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), svg = q('g');
    const qt = (s, pp) => { const h = (s.length - 1) * pp, lo = Math.floor(h); return s[lo] + (h - lo) * ((s[lo + 1] ?? s[lo]) - s[lo]); };
    const H = 250, Lm = 24, Rm = 24, X = v => Lm + v / 100 * (W - Lm - Rm), inv = px => (px - Lm) / (W - Lm - Rm) * 100;
    let K = 1.5;
    const draw = () => {
      W = Math.max(300, svg.clientWidth || 700); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px';
      const s = xs.slice().sort((a, b) => a - b), n = s.length, q1 = qt(s, 0.25), md = qt(s, 0.5), q3 = qt(s, 0.75), iqr = q3 - q1, lf = q1 - K * iqr, uf = q3 + K * iqr;
      const inside = s.filter(v => v >= lf && v <= uf), wl = inside.length ? inside[0] : q1, wh = inside.length ? inside[inside.length - 1] : q3, outs = s.filter(v => v < lf || v > uf);
      const m = s.reduce((a, b) => a + b, 0) / n, sd2 = s.reduce((a, b) => a + (b - m) ** 2, 0) / n, sk = s.reduce((a, b) => a + (b - m) ** 3, 0) / n / sd2 ** 1.5, ku = s.reduce((a, b) => a + (b - m) ** 4, 0) / n / sd2 ** 2 - 3;
      const by = 70;
      let g = `<line x1="${Lm}" x2="${W - Rm}" y1="${H - 30}" y2="${H - 30}" stroke="var(--line)"/>`;
      nice(0, 100, Math.max(4, Math.round(W / 90))).forEach(t => g += `<text x="${X(t)}" y="${H - 12}" text-anchor="middle" font-size="12" style="fill:var(--mute)">${fmt(t, 0)}</text>`);
      [[lf, L('alt fence', 'lower fence')], [uf, L('üst fence', 'upper fence')]].forEach(([f, nm]) => { if (f >= 0 && f <= 100) g += `<line x1="${X(f)}" x2="${X(f)}" y1="20" y2="${H - 30}" stroke="#e0115f" stroke-dasharray="5 4" opacity=".6"/><text x="${X(f)}" y="14" text-anchor="middle" font-size="11" style="fill:#e0115f">${nm} ${fmt(f, 1)}</text>`; });
      g += `<line x1="${X(wl)}" x2="${X(q1)}" y1="${by}" y2="${by}" stroke="var(--ink)" stroke-width="2"/><line x1="${X(q3)}" x2="${X(wh)}" y1="${by}" y2="${by}" stroke="var(--ink)" stroke-width="2"/><line x1="${X(wl)}" x2="${X(wl)}" y1="${by - 12}" y2="${by + 12}" stroke="var(--ink)" stroke-width="2"/><line x1="${X(wh)}" x2="${X(wh)}" y1="${by - 12}" y2="${by + 12}" stroke="var(--ink)" stroke-width="2"/>`;
      g += `<rect x="${X(q1)}" y="${by - 24}" width="${Math.max(1, X(q3) - X(q1))}" height="48" fill="var(--h0)" fill-opacity=".18" stroke="var(--h0)" stroke-width="2"/><line x1="${X(md)}" x2="${X(md)}" y1="${by - 24}" y2="${by + 24}" stroke="var(--h0)" stroke-width="4"/>`;
      g += `<line x1="${X(m)}" x2="${X(m)}" y1="${by + 28}" y2="${by + 38}" stroke="var(--ha)" stroke-width="3"/><text x="${X(m)}" y="${by + 50}" text-anchor="middle" font-size="11" style="fill:var(--ha)">mean</text>`;
      g += `<text x="${X(q1)}" y="${by - 30}" text-anchor="middle" font-size="11" style="fill:var(--h0)">Q1</text><text x="${X(q3)}" y="${by - 30}" text-anchor="middle" font-size="11" style="fill:var(--h0)">Q3</text>`;
      outs.forEach(v => g += `<circle cx="${X(v)}" cy="${by}" r="6" fill="none" stroke="#e0115f" stroke-width="2.5"/>`);
      const cnt = {}; xs.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]).forEach(([v, i]) => { const kk = Math.round(X(v) / 13); cnt[kk] = (cnt[kk] || 0) + 1; const isO = v < lf || v > uf; g += `<circle data-i="${i}" cx="${X(v)}" cy="${H - 44 - (cnt[kk] - 1) * 13}" r="7" fill="${isO ? '#e0115f' : 'var(--ink)'}" fill-opacity=".75" stroke="#fff" stroke-width="1.5" style="cursor:ew-resize"/>`; });
      svg.innerHTML = g;
      q('q').textContent = [q1, md, q3].map(t => fmt(t, 1)).join(' · '); q('iqr').textContent = fmt(iqr, 1); q('fn').textContent = fmt(lf, 1) + ' · ' + fmt(uf, 1); q('no').textContent = outs.length; q('sk').textContent = fmt(sk, 2); q('ku').textContent = fmt(ku, 2);
      const side = md - q1 < 0.75 * (q3 - md) ? L('Median kutunun sol tarafına yakın ve sağ bıyık uzun: <b>sağa çarpık</b>. Mean, median\'ın sağında.', 'The median is near the left of the box and the right whisker is long: <b>right-skewed</b>. The mean is to the right of the median.') : q3 - md < 0.75 * (md - q1) ? L('Median kutunun sağ tarafına yakın ve sol bıyık uzun: <b>sola çarpık</b>. Mean, median\'ın solunda.', 'The median is near the right of the box and the left whisker is long: <b>left-skewed</b>. The mean is to the left of the median.') : L('Median kutunun ortasına yakın, bıyıklar benzer: yaklaşık <b>simetrik</b>.', 'The median is near the middle of the box and the whiskers are similar: roughly <b>symmetric</b>.');
      q('t').innerHTML = side + ' ' + L(`IQR = ${fmt(q3, 1)} − ${fmt(q1, 1)} = ${fmt(iqr, 1)}. Fence'ler: ${fmt(q1, 1)} − ${fmt(K, 1)}·${fmt(iqr, 1)} = ${fmt(lf, 1)} ve ${fmt(q3, 1)} + ${fmt(K, 1)}·${fmt(iqr, 1)} = ${fmt(uf, 1)}. k'yı 3'e çıkarınca sadece "aşırı" outlier'lar kalır.`, `IQR = ${fmt(q3, 1)} − ${fmt(q1, 1)} = ${fmt(iqr, 1)}. Fences: ${fmt(q1, 1)} − ${fmt(K, 1)}·${fmt(iqr, 1)} = ${fmt(lf, 1)} and ${fmt(q3, 1)} + ${fmt(K, 1)}·${fmt(iqr, 1)} = ${fmt(uf, 1)}. Raise k to 3 and only the "extreme" outliers remain.`);
    };
    const loc = ev => { const r = svg.getBoundingClientRect(); return [(ev.clientX - r.left) * W / r.width, (ev.clientY - r.top) * H / r.height]; };
    svg.addEventListener('pointerdown', ev => { const c = ev.target.closest('circle[data-i]'); if (c) { drag = +c.dataset.i; svg.setPointerCapture(ev.pointerId); return; } const [x, y] = loc(ev); if (y > H - 110 && y < H - 25 && xs.length < 40) { xs.push(Math.max(0, Math.min(100, Math.round(inv(x))))); draw(); } });
    svg.addEventListener('pointermove', ev => { if (drag < 0) return; xs[drag] = Math.max(0, Math.min(100, Math.round(inv(loc(ev)[0])))); draw(); });
    svg.addEventListener('pointerup', () => drag = -1);
    svg.addEventListener('dblclick', ev => { const c = ev.target.closest('circle[data-i]'); if (c && xs.length > 5) { xs.splice(+c.dataset.i, 1); draw(); } });
    let curPr = null; wire(el.querySelector('.ctl'), C, p, v => { if (v.pr !== curPr) { xs = PRE[v.pr].slice(); curPr = v.pr; } K = v.k; draw(); });
    new ResizeObserver(() => draw()).observe(svg);
  }
};

FIGS.boxcox = el => {
  const p = 'r' + (uid++) + '_';
  let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const data = Array.from({ length: 400 }, () => Math.exp(Math.log(30) + 0.7 * Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd())));
  const C = [{ id: 'l', label: 'Box-Cox λ', min: -1, max: 1.5, step: 0.05, val: 1, f: x => fmt(x, 2) }];
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('Çarpık veriyi düzeltmek: log ve Box-Cox', 'Fixing skewed data: log and Box-Cox')}</h3>
<p class="lead">${L('400 kişinin geliri (sağa çarpık). λ = 1 dönüşüm yok, λ = 0.5 karekök, λ = 0 log. λ\'yı değiştir ve skewness\'in 0\'a yaklaştığı yeri bul.', 'Income of 400 people (right-skewed). λ = 1 is no transform, λ = 0.5 square root, λ = 0 log. Change λ and find where the skewness gets close to 0.')}</p>
<div class="ctl" style="max-width:420px">${controls(C, p)}</div><svg class="ch"></svg><p class="note" data-k="t"></p></div>`;
  const svg = el.querySelector('svg'), q = k => el.querySelector(`[data-k=${k}]`);
  wire(el, C, p, v => {
    const tr = v.l === 0 || Math.abs(v.l) < 1e-9 ? data.map(Math.log) : data.map(x => (x ** v.l - 1) / v.l);
    const n = tr.length, m = tr.reduce((a, b) => a + b, 0) / n, s2 = tr.reduce((a, b) => a + (b - m) ** 2, 0) / n, sk = tr.reduce((a, b) => a + (b - m) ** 3, 0) / n / s2 ** 1.5;
    const lo = Math.min(...tr), hi = Math.max(...tr), B = 30, w = (hi - lo) / B, cnt = Array(B).fill(0); tr.forEach(x => cnt[Math.min(B - 1, Math.floor((x - lo) / w))]++);
    const F = frame(svg, { x0: lo, x1: hi, y0: 0, y1: Math.max(...cnt) * 1.15, h: 200, l: 40, yf: t => fmt(t, 0), tf: t => fmt(t, Math.abs(hi - lo) < 10 ? 1 : 0), xl: v.l === 0 ? 'log(x)' : `(x^λ − 1)/λ` });
    svg.innerHTML = F.ax + cnt.map((c, i) => `<rect x="${F.X(lo + i * w) + 0.5}" y="${F.Y(c)}" width="${Math.max(1, F.X(lo + (i + 1) * w) - F.X(lo + i * w) - 1)}" height="${F.Y(0) - F.Y(c)}" fill="${Math.abs(sk) < 0.15 ? 'var(--ok)' : 'var(--h0)'}" fill-opacity=".6"/>`).join('');
    q('t').innerHTML = L(`Skewness: <b>${fmt(sk, 2)}</b>. ${Math.abs(sk) < 0.15 ? 'Neredeyse simetrik!' : sk > 0 ? 'Hâlâ sağa çarpık: λ\'yı azalt.' : 'Fazla düzelttin, artık sola çarpık: λ\'yı artır.'} Bu veri lognormal olduğu için en iyi λ ≈ 0 (log).`, `Skewness: <b>${fmt(sk, 2)}</b>. ${Math.abs(sk) < 0.15 ? 'Almost symmetric!' : sk > 0 ? 'Still right-skewed: lower λ.' : 'Over-corrected, now left-skewed: raise λ.'} This data is lognormal, so the best λ ≈ 0 (log).`);
  });
};

FIGS.skew3 = el => {
  const gam = x => x <= 0 ? 0 : x * Math.exp(-x);           // Gamma(2,1)
  const D = [[L('Sola çarpık (negative skew)', 'Left-skewed (negative skew)'), x => gam(8 - x), 'mean < median < mode'], [L('Simetrik', 'Symmetric'), x => Math.exp(-((x - 4) ** 2) / 2.2), 'mean = median = mode'], [L('Sağa çarpık (positive skew)', 'Right-skewed (positive skew)'), x => gam(x), 'mode < median < mean']];
  const cell = ([t, f, rel]) => {
    const W = 240, H = 190, X = x => 10 + x / 8 * (W - 20), xs = Array.from({ length: 321 }, (_, i) => i / 40), ys = xs.map(f), mx = Math.max(...ys), Y = y => 150 - y / mx * 100;
    const tot = ys.reduce((a, b) => a + b, 0), mean = xs.reduce((a, x, i) => a + x * ys[i], 0) / tot; let c = 0, med = 0; for (let i = 0; i < xs.length; i++) { c += ys[i]; if (c >= tot / 2) { med = xs[i]; break; } }
    const mode = xs[ys.indexOf(mx)];
    return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:260px"><text x="${W / 2}" y="16" text-anchor="middle" font-size="13" font-weight="700" style="fill:var(--ink)">${t}</text><text x="${W / 2}" y="32" text-anchor="middle" font-size="11" style="fill:var(--mute)">${rel}</text>
<path d="M${xs.map((x, i) => `${X(x).toFixed(1)},${Y(ys[i]).toFixed(1)}`).join('L')}L${X(8)},150L${X(0)},150Z" fill="var(--h0)" fill-opacity=".12" stroke="var(--h0)" stroke-width="2.5"/>
<line x1="${X(mean)}" x2="${X(mean)}" y1="150" y2="${Y(f(mean))}" stroke="var(--ha)" stroke-width="3"/><line x1="${X(med)}" x2="${X(med)}" y1="150" y2="${Y(f(med))}" stroke="var(--ok)" stroke-width="3" stroke-dasharray="5 3"/>
<line x1="10" x2="${W - 10}" y1="150" y2="150" stroke="var(--line)"/><text x="${W / 2}" y="170" text-anchor="middle" font-size="11"><tspan style="fill:var(--ha)">━ mean</tspan>  <tspan style="fill:var(--ok)">┅ median</tspan></text></svg>`;
  };
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('Üç şekil: mean kuyruğa doğru çekilir', 'Three shapes: the mean is pulled toward the tail')}</h3>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px;justify-items:center">${D.map(cell).join('')}</div></div>`;
};

SIMS.distview = {
  get title() { return L('Aynı veri, dört bakış: histogram, KDE, ECDF, QQ plot', 'One dataset, four views: histogram, KDE, ECDF, QQ plot'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const gen = (key) => {
      let sd = { bi: 3, norm: 7, right: 9, left: 13, heavy: 21 }[key];
      const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, z = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd());
      return Array.from({ length: 1000 }, () => {
        if (key === 'bi') return rnd() < 0.55 ? 8.6 + 0.7 * z() : 13 + 0.9 * z();
        if (key === 'norm') return 172 + 8 * z();
        if (key === 'right') return Math.exp(Math.log(320) + 0.75 * z());
        if (key === 'left') return Math.min(100, 100 - Math.exp(Math.log(12) + 0.6 * z()));
        const k = 3; let c = 0; for (let i = 0; i < k; i++) c += z() ** 2; return 1.0 * z() / Math.sqrt(c / k);
      });
    };
    const INFO = {
      bi: [L('Kafeye giriş saati (iki tepe: sabah + öğle)', 'Café arrival time (two peaks: morning + lunch)'), L('saat', 'hour')],
      norm: [L('Yetişkin boyu (cm), yaklaşık normal', 'Adult height (cm), roughly normal'), 'cm'],
      right: [L('Sepet tutarı (TL), sağa çarpık', 'Basket value (TL), right-skewed'), 'TL'],
      left: [L('Kolay sınav notu, sola çarpık', 'Easy exam score, left-skewed'), L('not', 'score')],
      heavy: [L('Günlük hisse getirisi (%), ağır kuyruklu', 'Daily stock return (%), heavy-tailed'), '%']
    };
    const C = [
      { id: 'd', label: L('veri', 'data'), opts: Object.entries(INFO).map(([k, v]) => [k, v[0]]), val: 'bi' },
      { id: 'n', label: L('örnek sayısı n', 'sample size n'), opts: [['30', '30'], ['100', '100'], ['300', '300'], ['1000', '1000']], val: '300' },
      { id: 'b', label: L('histogram bin sayısı', 'histogram number of bins'), min: 2, max: 80, step: 1, val: 20 },
      { id: 'h', label: L('KDE bandwidth (Silverman\'ın katı)', 'KDE bandwidth (× Silverman)'), min: 0.1, max: 4, step: 0.05, val: 1, f: x => fmt(x, 2) + '×' }
    ];
    const box = t => `<div style="min-width:0"><div style="font-weight:700;font-size:14px;margin:6px 0 0">${t}</div><svg class="ch" data-k="${t.split(' ')[0].replace(/\W/g, '')}"></svg></div>`;
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Bir veri seç ve dört grafiği birlikte izle. Bin sayısını 3\'e indir: iki tepeli veri tek tepeli görünür. 80\'e çıkar ve n = 30 seç: her şey gürültü olur. Bandwidth\'te de aynı tuzak var. ECDF ve QQ plot\'un ayarı yok: o yüzden yalan söylemeleri zor.', 'Pick a dataset and watch the four charts together. Drop the bins to 3: the two-peaked data looks one-peaked. Raise them to 80 with n = 30: it all turns to noise. Bandwidth has the same trap. ECDF and QQ plot have no knob, which is why they are hard to fool.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:4px 18px">${box('Histogram')}${box('KDE')}${box('ECDF')}${box(L('QQ plot (normal\'e karşı)', 'QQ plot (vs normal)'))}</div>
<div class="kp"><div><b data-k="m"></b><span>mean · median</span></div><div class="a"><b data-k="sk"></b><span>skewness</span></div><div><b data-k="ku"></b><span>excess kurtosis</span></div><div class="x"><b data-k="bw"></b><span>bin width · bandwidth</span></div></div>
<p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`);
    const cache = {};
    wire(el, C, p, v => {
      const all = cache[v.d] || (cache[v.d] = gen(v.d)), n = +v.n, xs = all.slice(0, n), s = xs.slice().sort((a, b) => a - b), unit = INFO[v.d][1];
      const m = xs.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1));
      const qt = pp => { const h = (n - 1) * pp, lo = Math.floor(h); return s[lo] + (h - lo) * ((s[lo + 1] ?? s[lo]) - s[lo]); };
      const iqr = qt(0.75) - qt(0.25), m2 = sd * sd * (n - 1) / n;
      const sk = xs.reduce((a, b) => a + (b - m) ** 3, 0) / n / m2 ** 1.5, ku = xs.reduce((a, b) => a + (b - m) ** 4, 0) / n / m2 ** 2 - 3;
      const lo = s[0], hi = s[n - 1], pad = (hi - lo) * 0.06, x0 = lo - pad, x1 = hi + pad, dg = Math.abs(hi - lo) < 30 ? 1 : 0, tf = t => fmt(t, dg);
      // histogram (density scale)
      const B = v.b, w = (hi - lo) / B || 1, cnt = Array(B).fill(0); xs.forEach(x => cnt[Math.min(B - 1, Math.floor((x - lo) / w))]++);
      const dens = cnt.map(c => c / n / w);
      const h0 = 0.9 * Math.min(sd, iqr / 1.34) * n ** -0.2, h = h0 * v.h;
      const kde = curve(x => { let t = 0; for (let i = 0; i < n; i++) t += Math.exp(-0.5 * ((x - xs[i]) / h) ** 2); return t / (n * h * Math.sqrt(2 * Math.PI)); }, x0, x1, 180);
      const ymax = Math.max(Math.max(...dens), ...kde.map(d => d[1])) * 1.12;
      let F = frame(q('Histogram'), { x0, x1, y0: 0, y1: ymax, h: 210, l: 46, tf, yf: t => t === 0 ? '0' : fmt(t, t < 0.01 ? 4 : t < 0.1 ? 3 : 2), xl: unit, yl: 'density' });
      q('Histogram').innerHTML = F.ax + dens.map((d, i) => `<rect x="${F.X(lo + i * w) + 0.5}" y="${F.Y(d)}" width="${Math.max(0.8, F.X(lo + (i + 1) * w) - F.X(lo + i * w) - 1)}" height="${F.Y(0) - F.Y(d)}" fill="var(--h0)" fill-opacity=".55"/>`).join('');
      F = frame(q('KDE'), { x0, x1, y0: 0, y1: ymax, h: 210, l: 46, tf, yf: t => t === 0 ? '0' : fmt(t, t < 0.01 ? 4 : t < 0.1 ? 3 : 2), xl: unit, yl: 'density' });
      const rug = n <= 300 ? xs.map(x => `<line x1="${F.X(x)}" x2="${F.X(x)}" y1="${F.Y(0)}" y2="${F.Y(0) - 7}" stroke="var(--ink)" opacity=".35"/>`).join('') : '';
      q('KDE').innerHTML = F.ax + `<path d="${area(kde, F.X, F.Y)}" fill="var(--ha)" fill-opacity=".15" stroke="var(--ha)" stroke-width="2.5"/>` + rug;
      // ECDF
      F = frame(q('ECDF'), { x0, x1, y0: 0, y1: 1, h: 210, l: 46, tf, yf: t => pct(t, 0), xl: unit, yl: 'F(x) = P(X ≤ x)' });
      let d = `M${F.X(x0)},${F.Y(0)}`; s.forEach((x, i) => d += `H${F.X(x).toFixed(1)}V${F.Y((i + 1) / n).toFixed(1)}`); d += `H${F.X(x1)}`;
      let g = F.ax + `<path d="${d}" fill="none" stroke="var(--h0)" stroke-width="2.2"/>`;
      [[0.5, 'median'], [0.9, 'P90']].forEach(([pp, nm]) => { const xv = qt(pp); g += `<line x1="${F.X(x0)}" x2="${F.X(xv)}" y1="${F.Y(pp)}" y2="${F.Y(pp)}" stroke="var(--ok)" stroke-dasharray="4 3"/><line x1="${F.X(xv)}" x2="${F.X(xv)}" y1="${F.Y(pp)}" y2="${F.Y(0)}" stroke="var(--ok)" stroke-dasharray="4 3"/><text x="${F.X(xv) + 4}" y="${F.Y(pp) - 5}" font-size="11" style="fill:var(--ok)">${nm} = ${tf(xv)}</text>`; });
      q('ECDF').innerHTML = g;
      // QQ
      const zq = s.map((_, i) => invPhi((i + 0.5) / n)), za = invPhi(0.25), zb = invPhi(0.75), sl = iqr / (zb - za), ic = qt(0.25) - sl * za;
      const zr = Math.max(Math.abs(zq[0]), zq[n - 1]) * 1.08, qk = q('QQplot') || el.querySelectorAll('svg.ch')[3];
      F = frame(qk, { x0: -zr, x1: zr, y0: x0, y1: x1, h: 210, l: 46, tf: t => fmt(t, 0), yf: tf, xl: L('normal\'in quantile\'ı (z)', 'normal quantile (z)'), yl: unit });
      const dot = n > 300 ? 1.6 : 2.6;
      qk.innerHTML = F.ax + `<clipPath id="${p}c"><rect x="${F.L}" y="${F.T}" width="${F.W - F.L - F.R}" height="${F.H - F.T - F.B}"/></clipPath><g clip-path="url(#${p}c)"><line x1="${F.X(-zr)}" x2="${F.X(zr)}" y1="${F.Y(ic - sl * zr)}" y2="${F.Y(ic + sl * zr)}" stroke="var(--ha)" stroke-width="2" stroke-dasharray="6 4"/>` + s.map((y, i) => `<circle cx="${F.X(zq[i]).toFixed(1)}" cy="${F.Y(y).toFixed(1)}" r="${dot}" fill="var(--h0)" fill-opacity=".7"/>`).join('') + '</g>';
      q('m').textContent = tf(m) + ' · ' + tf(qt(0.5)); q('sk').textContent = fmt(sk, 2); q('ku').textContent = fmt(ku, 2); q('bw').textContent = fmt(w, dg + 1) + ' · ' + fmt(h, dg + 1);
      const msg = {
        bi: L(`İki tepe var (sabah kahvesi ve öğle arası). Histogram ve KDE bunu ancak bin/bandwidth uygunsa gösterir. ECDF\'te iki dik bölge, QQ plot\'ta ortada bir "basamak" görürsün. Mean (${tf(m)}) neredeyse kimsenin gelmediği bir saate düşer!`, `There are two peaks (morning coffee and lunch break). The histogram and KDE show this only if bins/bandwidth fit. In the ECDF you see two steep parts, in the QQ plot a "step" in the middle. The mean (${tf(m)}) lands on an hour when almost nobody comes!`),
        norm: L('Normal\'e yakın: histogram simetrik çan, QQ plot\'taki noktalar kesikli çizginin üstünde. n = 30\'da bile QQ noktaları düz çizgiye yakın kalır, ama uçlarda biraz oynar: bu normal.', 'Close to normal: a symmetric bell, and the QQ points sit on the dashed line. Even at n = 30 the QQ points stay near the line, wiggling a bit at the ends: that is normal.'),
        right: L('Sağa çarpık: uzun sağ kuyruk, mean > median. QQ plot\'ta noktalar yukarı kıvrılan bir yay (banana) çizer: sağ uçtaki değerler normal\'in beklediğinden çok daha büyük.', 'Right-skewed: a long right tail, mean > median. In the QQ plot the points bend upward like a banana: the values on the right end are far larger than a normal would expect.'),
        left: L('Sola çarpık: çoğu öğrenci yüksek almış, birkaç kişi çok düşük. QQ plot\'ta yay ters yöne kıvrılır: sol uçtaki değerler normal\'in beklediğinden çok daha küçük.', 'Left-skewed: most students scored high, a few very low. In the QQ plot the curve bends the other way: values on the left end are far smaller than a normal would expect.'),
        heavy: L('Ağır kuyruk: histogram normal gibi görünebilir ama QQ plot gerçeği söyler: iki uç da çizgiden uzaklaşır (S şekli). Sağ uç yukarı, sol uç aşağı kaçar: "imkânsız" günler beklenenden sık.', 'Heavy tails: the histogram may look normal, but the QQ plot tells the truth: both ends peel away from the line (an S shape). The right end goes up, the left end goes down: "impossible" days happen more often than expected.')
      }[v.d];
      const warn = B <= 4 ? L(' <b>Uyarı:</b> bin sayısı çok az, şekil kayboluyor (oversmoothing).', ' <b>Warning:</b> too few bins, the shape disappears (oversmoothing).') : B > 2.5 * Math.sqrt(n) ? L(' <b>Uyarı:</b> bu n için bin çok fazla, gördüğün dişler gürültü (undersmoothing).', ' <b>Warning:</b> too many bins for this n, the spikes you see are noise (undersmoothing).') : '';
      const wk = v.h < 0.35 ? L(' KDE bandwidth çok küçük: her noktanın etrafında ayrı tepe.', ' The KDE bandwidth is too small: a separate bump around each point.') : v.h > 2.5 ? L(' KDE bandwidth çok büyük: her şey tek bir yumuşak tepeye eriyor.', ' The KDE bandwidth is too large: everything melts into one smooth hill.') : '';
      q('t').innerHTML = msg + warn + wk + L(` Kural: Sturges ≈ ${Math.ceil(Math.log2(n) + 1)} bin, Freedman-Diaconis bin genişliği ≈ ${fmt(2 * iqr * n ** (-1 / 3), dg + 1)}.`, ` Rules of thumb: Sturges ≈ ${Math.ceil(Math.log2(n) + 1)} bins, Freedman-Diaconis bin width ≈ ${fmt(2 * iqr * n ** (-1 / 3), dg + 1)}.`);
    });
  }
};

FIGS.qqzoo = el => {
  let sd = 4; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, z = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd());
  const N = 200;
  const D = [
    [L('Normal', 'Normal'), L('düz çizgi', 'straight line'), () => z()],
    [L('Sağa çarpık', 'Right-skewed'), L('yukarı kıvrılan yay', 'bends upward'), () => Math.exp(0.7 * z())],
    [L('Sola çarpık', 'Left-skewed'), L('aşağı kıvrılan yay', 'bends downward'), () => -Math.exp(0.7 * z())],
    [L('Ağır kuyruk', 'Heavy tails'), L('S: uçlar dışarı kaçar', 'S: ends fly outward'), () => { let c = 0; for (let i = 0; i < 3; i++) c += z() ** 2; return z() / Math.sqrt(c / 3); }],
    [L('Hafif kuyruk (uniform)', 'Light tails (uniform)'), L('ters S: uçlar içe kıvrılır', 'reverse S: ends curl inward'), () => rnd()],
    [L('İki tepeli', 'Bimodal'), L('ortada basamak', 'a step in the middle'), () => rnd() < 0.5 ? -2 + 0.5 * z() : 2 + 0.5 * z()]
  ];
  const cell = ([t, sub, f]) => {
    const s = Array.from({ length: N }, f).sort((a, b) => a - b), q = pp => s[Math.floor((N - 1) * pp)];
    const za = invPhi(0.25), zb = invPhi(0.75), sl = (q(0.75) - q(0.25)) / (zb - za), ic = q(0.25) - sl * za;
    const W = 200, lo = s[0], hi = s[N - 1], X = x => 12 + (x - lo) / (hi - lo) * (W - 24);
    const B = 16, w = (hi - lo) / B, c = Array(B).fill(0); s.forEach(x => c[Math.min(B - 1, Math.floor((x - lo) / w))]++); const cm = Math.max(...c);
    let g = c.map((k, i) => `<rect x="${X(lo + i * w) + 0.5}" y="${84 - k / cm * 46}" width="${Math.max(1, X(lo + (i + 1) * w) - X(lo + i * w) - 1)}" height="${k / cm * 46}" fill="var(--h0)" fill-opacity=".45"/>`).join('');
    const zr = 2.9, QX = zz => 18 + (zz + zr) / (2 * zr) * (W - 36), QY = y => 250 - (y - lo) / (hi - lo) * 140;
    g += `<rect x="18" y="104" width="${W - 36}" height="152" fill="none" stroke="var(--line)"/><clipPath id="qz${t.length}${sub.length}"><rect x="18" y="104" width="${W - 36}" height="152"/></clipPath><g clip-path="url(#qz${t.length}${sub.length})"><line x1="${QX(-zr)}" x2="${QX(zr)}" y1="${QY(ic - sl * zr)}" y2="${QY(ic + sl * zr)}" stroke="var(--ha)" stroke-width="1.8" stroke-dasharray="5 3"/>`;
    g += s.map((y, i) => `<circle cx="${QX(invPhi((i + 0.5) / N)).toFixed(1)}" cy="${QY(y).toFixed(1)}" r="1.8" fill="var(--h0)"/>`).join('') + '</g>';
    return `<svg viewBox="0 0 ${W} 290" style="width:100%;max-width:220px"><text x="${W / 2}" y="16" text-anchor="middle" font-size="13" font-weight="700" style="fill:var(--ink)">${t}</text><text x="${W / 2}" y="31" text-anchor="middle" font-size="10" style="fill:var(--mute)">histogram</text>${g}<text x="${W / 2}" y="98" text-anchor="middle" font-size="10" style="fill:var(--mute)">QQ plot</text><text x="${W / 2}" y="276" text-anchor="middle" font-size="12" style="fill:var(--ha)">${sub}</text></svg>`;
  };
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('QQ plot sözlüğü: altı şekil, altı imza', 'A QQ plot dictionary: six shapes, six signatures')}</h3>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:6px;justify-items:center">${D.map(cell).join('')}</div></div>`;
};

FIGS.violin = el => {
  let sd = 8; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, z = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd());
  const N = 70, A = Array.from({ length: N }, (_, i) => (i % 2 ? 30 : 70) + 5.5 * z()).sort((a, b) => a - b), Bv = Array.from({ length: N }, (_, i) => 10 + 80 * (i + rnd()) / N).sort((a, b) => a - b);
  const G = [[L('Ekip A', 'Team A'), A], [L('Ekip B', 'Team B'), Bv]];
  const qt = (s, pp) => { const h = (s.length - 1) * pp, lo = Math.floor(h); return s[lo] + (h - lo) * ((s[lo + 1] ?? s[lo]) - s[lo]); };
  const W = 300, X = x => 50 + x / 100 * (W - 64), rowY = [62, 142];
  const axis = `<line x1="${X(0)}" x2="${X(100)}" y1="186" y2="186" stroke="var(--line)"/>` + [0, 25, 50, 75, 100].map(t => `<text x="${X(t)}" y="200" text-anchor="middle" font-size="10" style="fill:var(--mute)">${t}</text>`).join('') + G.map(([nm], k) => `<text x="44" y="${rowY[k] + 4}" text-anchor="end" font-size="11" style="fill:var(--ink)">${nm}</text>`).join('');
  const kinds = {
    box: s => { const q1 = qt(s, .25), md = qt(s, .5), q3 = qt(s, .75); return (y) => `<line x1="${X(s[0])}" x2="${X(s.at(-1))}" y1="${y}" y2="${y}" stroke="var(--ink)" stroke-width="1.5"/><rect x="${X(q1)}" y="${y - 18}" width="${X(q3) - X(q1)}" height="36" fill="#dbe7f7" stroke="var(--h0)" stroke-width="2"/><line x1="${X(md)}" x2="${X(md)}" y1="${y - 18}" y2="${y + 18}" stroke="var(--h0)" stroke-width="3"/>`; },
    violin: s => { const sdv = Math.sqrt(s.reduce((a, b) => a + (b - 50) ** 2, 0) / s.length), h = 0.9 * sdv * s.length ** -0.2 * 0.5; const ks = curve(x => s.reduce((a, b) => a + Math.exp(-0.5 * ((x - b) / h) ** 2), 0), 0, 100, 120); const mx = Math.max(...ks.map(k => k[1])); return y => { const up = ks.map(([x, d]) => `${X(x).toFixed(1)},${(y - d / mx * 30).toFixed(1)}`), dn = ks.slice().reverse().map(([x, d]) => `${X(x).toFixed(1)},${(y + d / mx * 30).toFixed(1)}`); return `<path d="M${up.join('L')}L${dn.join('L')}Z" fill="var(--ha)" fill-opacity=".2" stroke="var(--ha)" stroke-width="1.8"/><line x1="${X(qt(s, .5))}" x2="${X(qt(s, .5))}" y1="${y - 8}" y2="${y + 8}" stroke="var(--ink)" stroke-width="2.5"/>`; }; },
    strip: s => { const jit = s.map(() => (rnd() - 0.5) * 34); return y => s.map((x, i) => `<circle cx="${X(x).toFixed(1)}" cy="${(y + jit[i]).toFixed(1)}" r="3" fill="var(--h0)" fill-opacity=".55"/>`).join(''); },
    swarm: s => { const r = 3.2, pl = []; s.forEach(x => { const px = X(x); let off = 0; for (let k = 0; k < 60; k++) { const o = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (r * 1.9); if (pl.every(([a, b]) => (a - px) ** 2 + (b - o) ** 2 >= (2 * r) ** 2)) { off = o; break; } } pl.push([px, off]); }); return y => pl.map(([a, b]) => `<circle cx="${a.toFixed(1)}" cy="${(y + b).toFixed(1)}" r="${r}" fill="var(--ok)" fill-opacity=".7"/>`).join(''); }
  };
  const names = { box: 'Boxplot', violin: 'Violin plot', strip: 'Strip plot (jitter)', swarm: 'Swarm plot' };
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('Aynı iki ekip, dört grafik: boxplot neyi saklıyor?', 'The same two teams, four charts: what does the boxplot hide?')}</h3>
<p class="lead">${L('İki ekibin 70 müşteri memnuniyet skoru (0-100). Boxplot\'ları neredeyse aynı. Ama A ekibinde müşteriler ikiye bölünmüş (ya çok mutlu ya mutsuz), B\'de her seviye eşit sıklıkta.', 'Satisfaction scores (0–100) from 70 customers for each of two teams. Their boxplots are almost identical. But Team A\'s customers are split in two (either very happy or unhappy), while in Team B every level is equally common.')}</p>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:6px 14px">${Object.keys(kinds).map(k => `<svg viewBox="0 0 ${W} 208" style="width:100%"><text x="${W / 2}" y="16" text-anchor="middle" font-size="13" font-weight="700" style="fill:var(--ink)">${names[k]}</text>${axis}${G.map(([, s], i) => kinds[k](s)(rowY[i])).join('')}</svg>`).join('')}</div></div>`;
};

SIMS.crosstab = {
  get title() { return L('Crosstab kurucu: satır %, sütun % ve mosaic plot', 'Crosstab builder: row %, column % and mosaic plot'); },
  mount(el) {
    const p = 'c' + (uid++) + '_';
    let sd = 17; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const pick = (ps) => { const u = rnd(); let c = 0; for (let i = 0; i < ps.length; i++) { c += ps[i]; if (u < c) return i; } return ps.length - 1; };
    const V = {
      plan: [L('Paket', 'Plan'), ['Basic', 'Standard', 'Premium']],
      contract: [L('Sözleşme', 'Contract'), [L('Aylık', 'Monthly'), L('Yıllık', 'Yearly')]],
      region: [L('Bölge', 'Region'), ['İstanbul', 'Ankara', 'İzmir', L('Diğer', 'Other')]],
      churn: ['Churn', [L('Kaldı', 'Stayed'), L('Ayrıldı', 'Left')]]
    };
    const N = 500, rows = Array.from({ length: N }, () => {
      const plan = pick([0.45, 0.35, 0.2]), contract = pick([plan === 2 ? 0.3 : 0.62, 1]), region = pick([0.4, 0.25, 0.2, 0.15]);
      const pc = 0.06 + (contract === 0 ? 0.24 : 0) + (plan === 0 ? 0.06 : plan === 2 ? -0.04 : 0) + (region === 3 ? 0.05 : 0);
      return { plan, contract, region, churn: rnd() < pc ? 1 : 0 };
    });
    const vo = Object.entries(V).map(([k, v]) => [k, v[0]]);
    const C = [
      { id: 'r', label: L('satırlar', 'rows'), opts: vo, val: 'contract' },
      { id: 'c', label: L('sütunlar', 'columns'), opts: vo, val: 'churn' },
      { id: 'm', label: L('tabloda göster', 'show in table'), opts: [['n', L('sayı (count)', 'count')], ['row', L('satır % (her satır 100)', 'row % (each row sums to 100)')], ['col', L('sütun % (her sütun 100)', 'column % (each column sums to 100)')], ['tot', L('toplam % (hepsi 100)', 'total % (all cells sum to 100)')]], val: 'row' },
      { id: 'g', label: L('grafik', 'chart'), opts: [['st', 'stacked bar (count)'], ['st100', '100% stacked bar'], ['mo', 'mosaic plot']], val: 'mo' }
    ];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Bir telekom şirketinin 500 müşterisi. Satır ve sütun için iki categorical değişken seç. Aynı tablo üç farklı şekilde yüzdeye çevrilebilir ve her biri farklı bir soruya cevap verir. Altta aynı tablo grafik olarak.', 'A telecom company\'s 500 customers. Pick two categorical variables for rows and columns. The same table can be turned into percentages in three ways, and each answers a different question. Below, the same table as a chart.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div data-k="tb" style="overflow-x:auto"></div>
<svg class="ch" data-k="g"></svg>
<div class="kp"><div class="a"><b data-k="cv"></b><span>Cramér's V</span></div><div><b data-k="chi"></b><span>χ² (df)</span></div></div>
<p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`);
    const COL = ['var(--h0)', '#e0115f', 'var(--ok)', '#f59e0b'];
    wire(el, C, p, v => {
      let rk = v.r, ck = v.c; if (rk === ck) { ck = rk === 'churn' ? 'plan' : 'churn'; }
      const R = V[rk][1], K = V[ck][1], T = R.map(() => K.map(() => 0));
      rows.forEach(o => T[o[rk]][o[ck]]++);
      const rs = T.map(r => r.reduce((a, b) => a + b, 0)), cs = K.map((_, j) => T.reduce((a, r) => a + r[j], 0));
      const cell = (i, j) => v.m === 'n' ? T[i][j] : v.m === 'row' ? T[i][j] / rs[i] : v.m === 'col' ? T[i][j] / cs[j] : T[i][j] / N;
      const show = x => v.m === 'n' ? x : pct(x, 1);
      const mx = Math.max(...R.flatMap((_, i) => K.map((_, j) => cell(i, j))));
      const td = 'padding:5px 10px;text-align:right', th = td + ';border-bottom:2px solid var(--line)';
      let h = `<table style="border-collapse:collapse;width:100%;font-size:14px;font-variant-numeric:tabular-nums;margin:6px 0"><tr><th style="${th};text-align:left">${V[rk][0]} \\ ${V[ck][0]}</th>${K.map(k => `<th style="${th}">${k}</th>`).join('')}<th style="${th};color:var(--mute)">${L('toplam', 'total')}</th></tr>`;
      R.forEach((r, i) => {
        h += `<tr><td style="${td};text-align:left;font-weight:600">${r}</td>${K.map((_, j) => { const c = cell(i, j); return `<td style="${td};background:rgba(37,99,235,${(0.05 + 0.4 * c / mx).toFixed(2)})">${show(c)}</td>`; }).join('')}<td style="${td};color:var(--mute)">${v.m === 'n' ? rs[i] : v.m === 'row' ? '100%' : v.m === 'col' ? '' : pct(rs[i] / N, 1)}</td></tr>`;
      });
      h += `<tr><td style="${td};text-align:left;color:var(--mute);border-top:2px solid var(--line)">${L('toplam', 'total')}</td>${K.map((_, j) => `<td style="${td};color:var(--mute);border-top:2px solid var(--line)">${v.m === 'n' ? cs[j] : v.m === 'col' ? '100%' : v.m === 'row' ? '' : pct(cs[j] / N, 1)}</td>`).join('')}<td style="${td};color:var(--mute);border-top:2px solid var(--line)">${v.m === 'n' ? N : v.m === 'tot' ? '100%' : ''}</td></tr></table>`;
      q('tb').innerHTML = h;
      // chart: vertical columns, one per row category
      const svg = q('g'), W = Math.max(300, svg.clientWidth || 600), H = 260, Lm = 44, Bm = 44, Tm = 30, PW = W - Lm - 10, PH = H - Tm - Bm;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px';
      let g = '', x = Lm; const gap = 6;
      const maxR = Math.max(...rs);
      R.forEach((r, i) => {
        const w = v.g === 'mo' ? (PW - gap * (R.length - 1)) * rs[i] / N : (PW - gap * (R.length - 1)) / R.length * 0.8;
        const x0 = v.g === 'mo' ? x : Lm + i * (PW / R.length) + (PW / R.length - w) / 2;
        let y = Tm + PH;
        K.forEach((_, j) => {
          const hh = v.g === 'st' ? PH * T[i][j] / maxR : PH * T[i][j] / rs[i];
          y -= hh;
          g += `<rect x="${x0.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(1, w).toFixed(1)}" height="${hh.toFixed(1)}" fill="${COL[j]}" fill-opacity=".7" stroke="#fff"/>`;
          if (hh > 16 && w > 34) g += `<text x="${(x0 + w / 2).toFixed(1)}" y="${(y + hh / 2 + 4).toFixed(1)}" text-anchor="middle" font-size="11" style="fill:#fff;font-weight:700">${v.g === 'st' ? T[i][j] : pct(T[i][j] / rs[i], 0)}</text>`;
        });
        g += `<text x="${(x0 + w / 2).toFixed(1)}" y="${H - Bm + 16}" text-anchor="middle" font-size="12" style="fill:var(--ink)">${r}</text>` + (v.g === 'mo' ? `<text x="${(x0 + w / 2).toFixed(1)}" y="${H - Bm + 31}" text-anchor="middle" font-size="10" style="fill:var(--mute)">n=${rs[i]}</text>` : '');
        x += w + gap;
      });
      const yt = v.g === 'st' ? nice(0, maxR, 4) : [0, 0.25, 0.5, 0.75, 1];
      g += yt.map(t => { const yy = Tm + PH - PH * (v.g === 'st' ? t / maxR : t); return yy < Tm - 1 ? '' : `<text x="${Lm - 6}" y="${(yy + 4).toFixed(1)}" text-anchor="end" font-size="11" style="fill:var(--mute)">${v.g === 'st' ? t : pct(t, 0)}</text>`; }).join('');
      let lx = Lm; g += K.map((k, j) => { const s = `<rect x="${lx}" y="6" width="12" height="12" fill="${COL[j]}" fill-opacity=".7"/><text x="${lx + 16}" y="16" font-size="12" style="fill:var(--ink)">${V[ck][0]}: ${k}</text>`; lx += 30 + (V[ck][0].length + k.length) * 7; return s; }).join('');
      svg.innerHTML = g;
      // chi-square, Cramér's V
      let chi = 0; R.forEach((_, i) => K.forEach((_, j) => { const e = rs[i] * cs[j] / N; chi += (T[i][j] - e) ** 2 / e; }));
      const df = (R.length - 1) * (K.length - 1), cv = Math.sqrt(chi / (N * Math.min(R.length - 1, K.length - 1)));
      q('cv').textContent = fmt(cv, 2); q('chi').textContent = fmt(chi, 1) + ' (' + df + ')';
      const i0 = 0, j1 = K.length - 1;
      const ex = {
        n: L(`Ham sayılar. "${R[i0]}" satırında ${T[i0][j1]} kişi "${K[j1]}". Ama satırların boyu farklı (${rs.join(', ')}), o yüzden sayıları karşılaştırmak yanıltıcı olabilir.`, `Raw counts. In the "${R[i0]}" row, ${T[i0][j1]} people are "${K[j1]}". But the rows have different sizes (${rs.join(', ')}), so comparing counts can mislead.`),
        row: L(`Satır %: "${R[i0]}" olanların ${pct(T[i0][j1] / rs[i0], 1)}'i "${K[j1]}". Soru: <b>bu satır grubunun içinde</b> dağılım nasıl? Grupları adil karşılaştırmanın yolu bu (çoğunlukla açıklayıcı değişken satırlarda).`, `Row %: of those who are "${R[i0]}", ${pct(T[i0][j1] / rs[i0], 1)} are "${K[j1]}". Question: <b>within this row group</b>, what is the split? This is the fair way to compare groups (usually the explanatory variable goes in the rows).`),
        col: L(`Sütun %: "${K[j1]}" olanların ${pct(T[i0][j1] / cs[j1], 1)}'i "${R[i0]}". Bu, satır %'den çok farklı bir soru! P(${R[i0]} | ${K[j1]}) ile P(${K[j1]} | ${R[i0]}) aynı şey değil.`, `Column %: of those who are "${K[j1]}", ${pct(T[i0][j1] / cs[j1], 1)} are "${R[i0]}". That is a very different question from row %! P(${R[i0]} | ${K[j1]}) is not P(${K[j1]} | ${R[i0]}).`),
        tot: L(`Toplam %: bütün müşterilerin ${pct(T[i0][j1] / N, 1)}'i hem "${R[i0]}" hem "${K[j1]}". Bu joint probability tablosu.`, `Total %: ${pct(T[i0][j1] / N, 1)} of all customers are both "${R[i0]}" and "${K[j1]}". This is a joint probability table.`)
      }[v.m];
      q('t').innerHTML = ex + ' ' + L(`Cramér's V = ${fmt(cv, 2)}: ${cv < 0.1 ? 'neredeyse ilişki yok' : cv < 0.3 ? 'zayıf-orta bir ilişki' : 'güçlü bir ilişki'} (0 = bağımsız, 1 = tam ilişki). Mosaic plot'ta sütun genişliği satır grubunun büyüklüğü, renk yükseklikleri satır %.`, `Cramér's V = ${fmt(cv, 2)}: ${cv < 0.1 ? 'almost no association' : cv < 0.3 ? 'a weak-to-moderate association' : 'a strong association'} (0 = independent, 1 = perfect). In the mosaic plot, column width is the size of the row group and the coloured heights are row %.`);
    });
  }
};

FIGS.piebar = el => {
  const D = [['A', 21], ['B', 19], ['C', 18], ['D', 16], ['E', 14], ['F', 12]], tot = 100, COL = ['#2563eb', '#e0115f', '#16a34a', '#f59e0b', '#7c3aed', '#0891b2'];
  let a = -Math.PI / 2, pie = '';
  D.forEach(([k, v], i) => { const b = a + v / tot * 2 * Math.PI, x1 = 110 + 90 * Math.cos(a), y1 = 120 + 90 * Math.sin(a), x2 = 110 + 90 * Math.cos(b), y2 = 120 + 90 * Math.sin(b), m = (a + b) / 2; pie += `<path d="M110,120L${x1.toFixed(1)},${y1.toFixed(1)}A90,90 0 0 1 ${x2.toFixed(1)},${y2.toFixed(1)}Z" fill="${COL[i]}" fill-opacity=".75" stroke="#fff" stroke-width="2"/><text x="${(110 + 60 * Math.cos(m)).toFixed(1)}" y="${(124 + 60 * Math.sin(m)).toFixed(1)}" text-anchor="middle" font-size="14" font-weight="700" style="fill:#fff">${k}</text>`; a = b; });
  const bars = D.map(([k, v], i) => `<text x="14" y="${44 + i * 30}" font-size="14" font-weight="700" style="fill:var(--ink)">${k}</text><rect x="34" y="${30 + i * 30}" width="${v * 9}" height="20" fill="${COL[i]}" fill-opacity=".75"/><text x="${40 + v * 9}" y="${45 + i * 30}" font-size="12" style="fill:var(--mute)">${v}%</text>`).join('');
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('Pie chart mı bar chart mı? Hangisi daha büyük: B mi C mi?', 'Pie chart or bar chart? Which is bigger: B or C?')}</h3>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:8px;justify-items:center"><svg viewBox="0 0 220 240" style="width:100%;max-width:240px">${pie}</svg><svg viewBox="0 0 260 220" style="width:100%;max-width:300px">${bars}</svg></div>
<p class="note">${L('Pie chart\'ta B ile C\'yi (19 vs 18) ya da D ile E\'yi ayırt etmek neredeyse imkânsız: göz açıları ve alanları kötü karşılaştırır. Sıralı bar chart\'ta aynı fark hemen görünür, çünkü göz uzunlukları ortak bir başlangıç çizgisinden çok iyi karşılaştırır.', 'In the pie chart, telling B from C (19 vs 18) or D from E is almost impossible: the eye compares angles and areas badly. In the sorted bar chart the same difference is obvious, because the eye compares lengths from a common baseline very well.')}</p></div>`;
};

SIMS.corrlab = {
  get title() { return L('Correlation laboratuvarı: noktaları sürükle, Pearson, Spearman ve Kendall\'ı izle', 'Correlation lab: drag points, watch Pearson, Spearman and Kendall'); },
  mount(el) {
    const p = 'k' + (uid++) + '_';
    let sd = 23; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, z = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd());
    const cl = v => Math.max(0.2, Math.min(9.8, v));
    const PRE = {
      lin: () => Array.from({ length: 30 }, () => { const x = 1 + 8 * rnd(); return [x, cl(1 + 0.8 * x + 0.9 * z())]; }),
      neg: () => Array.from({ length: 30 }, () => { const x = 1 + 8 * rnd(); return [x, cl(9 - 0.7 * x + 1.4 * z())]; }),
      mono: () => Array.from({ length: 30 }, (_, i) => { const x = 0.5 + 9 * (i + rnd()) / 30; return [x, cl(0.3 + 9.4 * (Math.exp(x / 2.2) - 1) / (Math.exp(9.5 / 2.2) - 1) + 0.15 * z())]; }),
      out: () => { const a = Array.from({ length: 29 }, () => { const x = 1 + 5 * rnd(); return [x, cl(1 + 5 * rnd())]; }); a.push([9.5, 9.5]); return a; },
      u: () => Array.from({ length: 30 }, (_, i) => { const x = 0.5 + 9 * (i + rnd()) / 30; return [x, cl(1 + 0.32 * (x - 5) ** 2 + 0.4 * z())]; }),
      none: () => Array.from({ length: 30 }, () => [1 + 8 * rnd(), 1 + 8 * rnd()])
    };
    let pts = PRE.lin(), drag = -1, cur = null, W = 600;
    const C = [{ id: 'pr', label: L('hazır veri', 'preset data'), opts: [['lin', L('Pozitif doğrusal', 'Positive linear')], ['neg', L('Negatif, gürültülü', 'Negative, noisy')], ['mono', L('Monoton ama eğri (üstel)', 'Monotonic but curved (exponential)')], ['out', L('İlişki yok + 1 outlier', 'No relation + 1 outlier')], ['u', L('U şekli', 'U shape')], ['none', L('Bağımsız', 'Independent')]], val: 'lin' },
      { id: 'cv', label: L('covariance dikdörtgenleri', 'covariance rectangles'), opts: [['on', L('göster', 'show')], ['off', L('gizle', 'hide')]], val: 'on' }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Her nokta bir gözlem. Noktaları sürükle, boş yere tıklayarak ekle, çift tıklayarak sil. Kesikli çizgiler ortalamalar. Her noktadan ortalamaların kesişimine bir dikdörtgen çizilir: mavi = (x − x̄)(y − ȳ) pozitif (ikisi birlikte yukarıda ya da aşağıda), pembe = negatif. Covariance bu dikdörtgenlerin işaretli alanlarının ortalaması.', 'Each dot is one observation. Drag dots, click an empty spot to add one, double-click to delete. Dashed lines are the means. From each dot a rectangle is drawn to where the means cross: blue = (x − x̄)(y − ȳ) is positive (both above or both below), pink = negative. Covariance is the average signed area of these rectangles.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:4px 20px">${controls(C, p)}</div>
<svg data-k="g" style="width:100%;touch-action:none;user-select:none;display:block"></svg>
<div class="kp"><div><b data-k="cov"></b><span>covariance</span></div><div class="a"><b data-k="r"></b><span>Pearson r</span></div><div class="x"><b data-k="rho"></b><span>Spearman ρ</span></div><div><b data-k="tau"></b><span>Kendall τ</span></div></div>
<p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), svg = q('g');
    const rank = a => { const idx = a.map((v, i) => [v, i]).sort((u, v) => u[0] - v[0]), r = Array(a.length); for (let i = 0; i < idx.length;) { let j = i; while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++; for (let k = i; k <= j; k++) r[idx[k][1]] = (i + j) / 2 + 1; i = j + 1; } return r; };
    const pear = (a, b) => { const n = a.length, ma = a.reduce((s, v) => s + v, 0) / n, mb = b.reduce((s, v) => s + v, 0) / n; let sab = 0, sa = 0, sb = 0; for (let i = 0; i < n; i++) { sab += (a[i] - ma) * (b[i] - mb); sa += (a[i] - ma) ** 2; sb += (b[i] - mb) ** 2; } return [sab / Math.sqrt(sa * sb), sab / (n - 1)]; };
    let show = true;
    const H = 360, M = 34;
    const draw = () => {
      W = Math.max(300, svg.clientWidth || 600); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px';
      const S = Math.min(W - 2 * M, H - 2 * M), ox = (W - S) / 2, X = v => ox + v / 10 * S, Y = v => M + S - v / 10 * S;
      const xs = pts.map(d => d[0]), ys = pts.map(d => d[1]), n = pts.length, mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
      const [r, cov] = pear(xs, ys), [rho] = pear(rank(xs), rank(ys));
      let con = 0, dis = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const s = (xs[i] - xs[j]) * (ys[i] - ys[j]); if (s > 0) con++; else if (s < 0) dis++; }
      const tau = (con - dis) / (n * (n - 1) / 2);
      let g = `<rect x="${ox}" y="${M}" width="${S}" height="${S}" fill="none" stroke="var(--line)"/>`;
      [0, 2, 4, 6, 8, 10].forEach(t => g += `<text x="${X(t)}" y="${M + S + 16}" text-anchor="middle" font-size="11" style="fill:var(--mute)">${t}</text><text x="${ox - 6}" y="${Y(t) + 4}" text-anchor="end" font-size="11" style="fill:var(--mute)">${t}</text>`);
      if (show) pts.forEach(([x, y]) => { const pr = (x - mx) * (y - my); g += `<rect x="${Math.min(X(x), X(mx))}" y="${Math.min(Y(y), Y(my))}" width="${Math.abs(X(x) - X(mx))}" height="${Math.abs(Y(y) - Y(my))}" fill="${pr >= 0 ? 'var(--h0)' : '#e0115f'}" fill-opacity=".07" stroke="${pr >= 0 ? 'var(--h0)' : '#e0115f'}" stroke-opacity=".25"/>`; });
      g += `<line x1="${X(mx)}" x2="${X(mx)}" y1="${M}" y2="${M + S}" stroke="var(--ink)" stroke-dasharray="5 4" opacity=".5"/><line x1="${ox}" x2="${ox + S}" y1="${Y(my)}" y2="${Y(my)}" stroke="var(--ink)" stroke-dasharray="5 4" opacity=".5"/><text x="${X(mx) + 4}" y="${M + 12}" font-size="11" style="fill:var(--mute)">x̄</text><text x="${ox + S - 4}" y="${Y(my) - 5}" text-anchor="end" font-size="11" style="fill:var(--mute)">ȳ</text>`;
      // OLS line
      const sxx = xs.reduce((a, v) => a + (v - mx) ** 2, 0), b1 = cov * (n - 1) / sxx, b0 = my - b1 * mx;
      g += `<clipPath id="${p}c"><rect x="${ox}" y="${M}" width="${S}" height="${S}"/></clipPath><line clip-path="url(#${p}c)" x1="${X(0)}" x2="${X(10)}" y1="${Y(b0)}" y2="${Y(b0 + 10 * b1)}" stroke="var(--ha)" stroke-width="2" opacity=".7"/>`;
      g += pts.map(([x, y], i) => `<circle data-i="${i}" cx="${X(x)}" cy="${Y(y)}" r="7" fill="var(--ink)" fill-opacity=".75" stroke="#fff" stroke-width="1.5" style="cursor:move"/>`).join('');
      svg.innerHTML = g; svg._map = { X, Y, S, ox };
      q('cov').textContent = fmt(cov, 2); q('r').textContent = fmt(r, 2); q('rho').textContent = fmt(rho, 2); q('tau').textContent = fmt(tau, 2);
      const st = a => { const v = Math.abs(a); return v < 0.1 ? L('yok', 'none') : v < 0.3 ? L('zayıf', 'weak') : v < 0.7 ? L('orta', 'moderate') : L('güçlü', 'strong'); };
      let msg = L(`n = ${n}. Pearson r = ${fmt(r, 2)} (${st(r)}), Spearman ρ = ${fmt(rho, 2)}, Kendall τ = ${fmt(tau, 2)} (${con} concordant, ${dis} discordant çift). `, `n = ${n}. Pearson r = ${fmt(r, 2)} (${st(r)}), Spearman ρ = ${fmt(rho, 2)}, Kendall τ = ${fmt(tau, 2)} (${con} concordant, ${dis} discordant pairs). `);
      if (Math.abs(rho) - Math.abs(r) > 0.12) msg += L('Spearman Pearson\'dan belirgin büyük: ilişki monoton ama doğrusal değil.', 'Spearman is clearly larger than Pearson: the relation is monotonic but not linear.');
      else if (Math.abs(r) - Math.abs(rho) > 0.15) msg += L('Pearson Spearman\'dan belirgin büyük: birkaç uç nokta Pearson\'ı şişiriyor olabilir. Sağ üstteki noktayı sürükle ve izle.', 'Pearson is clearly larger than Spearman: a few extreme points may be inflating Pearson. Drag the top-right point and watch.');
      else if (Math.abs(r) < 0.2 && cur === 'u') msg += L('r ≈ 0 ama ilişki çok güçlü (U şekli)! Pearson, Spearman ve Kendall sadece doğrusal/monoton ilişkiyi ölçer.', 'r ≈ 0 but the relationship is very strong (a U shape)! Pearson, Spearman and Kendall only measure linear/monotonic relations.');
      q('t').innerHTML = msg;
    };
    const loc = ev => { const r = svg.getBoundingClientRect(), m = svg._map; const px = (ev.clientX - r.left) * W / r.width, py = (ev.clientY - r.top) * H / r.height; return [(px - m.ox) / m.S * 10, (M + m.S - py) / m.S * 10]; };
    svg.addEventListener('pointerdown', ev => { const c = ev.target.closest('circle[data-i]'); if (c) { drag = +c.dataset.i; svg.setPointerCapture(ev.pointerId); return; } const [x, y] = loc(ev); if (x >= 0 && x <= 10 && y >= 0 && y <= 10 && pts.length < 80) { pts.push([x, y]); draw(); } });
    svg.addEventListener('pointermove', ev => { if (drag < 0) return; const [x, y] = loc(ev); pts[drag] = [Math.max(0, Math.min(10, x)), Math.max(0, Math.min(10, y))]; draw(); });
    svg.addEventListener('pointerup', () => drag = -1);
    svg.addEventListener('dblclick', ev => { const c = ev.target.closest('circle[data-i]'); if (c && pts.length > 4) { pts.splice(+c.dataset.i, 1); draw(); } });
    wire(el.querySelector('.ctl'), C, p, v => { if (v.pr !== cur) { pts = PRE[v.pr](); cur = v.pr; } show = v.cv === 'on'; draw(); });
    new ResizeObserver(() => draw()).observe(svg);
  }
};

FIGS.anscombe = el => {
  const x = [10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5], x4 = [8, 8, 8, 8, 8, 8, 8, 19, 8, 8, 8];
  const D = [[x, [8.04, 6.95, 7.58, 8.81, 8.33, 9.96, 7.24, 4.26, 10.84, 4.82, 5.68]], [x, [9.14, 8.14, 8.74, 8.77, 9.26, 8.10, 6.13, 3.10, 9.13, 7.26, 4.74]], [x, [7.46, 6.77, 12.74, 7.11, 7.81, 8.84, 6.08, 5.39, 8.15, 6.42, 5.73]], [x4, [6.58, 5.76, 7.71, 8.84, 8.47, 7.04, 5.25, 12.50, 5.56, 7.91, 6.89]]];
  const nm = [L('I: doğrusal + gürültü', 'I: linear + noise'), L('II: eğri', 'II: curved'), L('III: tek outlier', 'III: one outlier'), L('IV: tek uç nokta', 'IV: one leverage point')];
  const cell = ([a, b], k) => {
    const n = a.length, ma = a.reduce((s, v) => s + v, 0) / n, mb = b.reduce((s, v) => s + v, 0) / n; let sab = 0, sa = 0, sb = 0; for (let i = 0; i < n; i++) { sab += (a[i] - ma) * (b[i] - mb); sa += (a[i] - ma) ** 2; sb += (b[i] - mb) ** 2; }
    const r = sab / Math.sqrt(sa * sb), b1 = sab / sa, b0 = mb - b1 * ma, W = 220, X = v => 24 + (v - 3) / 17 * (W - 34), Y = v => 170 - (v - 2) / 12 * 140;
    return `<svg viewBox="0 0 ${W} 210" style="width:100%;max-width:240px"><text x="${W / 2}" y="16" text-anchor="middle" font-size="13" font-weight="700" style="fill:var(--ink)">${nm[k]}</text><rect x="24" y="30" width="${W - 34}" height="140" fill="none" stroke="var(--line)"/><line x1="${X(3)}" x2="${X(20)}" y1="${Y(b0 + 3 * b1)}" y2="${Y(b0 + 20 * b1)}" stroke="var(--ha)" stroke-width="2" stroke-dasharray="5 3"/>${a.map((v, i) => `<circle cx="${X(v)}" cy="${Y(b[i])}" r="4.5" fill="var(--h0)" fill-opacity=".8"/>`).join('')}<text x="${W / 2}" y="192" text-anchor="middle" font-size="12" style="fill:var(--mute)">r = ${fmt(r, 3)} · ȳ = ${fmt(mb, 2)} · y = ${fmt(b0, 2)} + ${fmt(b1, 3)}x</text></svg>`;
  };
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('Anscombe dörtlüsü: aynı istatistikler, dört farklı hikâye', 'Anscombe\'s quartet: the same statistics, four different stories')}</h3>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:6px;justify-items:center">${D.map(cell).join('')}</div>
<p class="note">${L('Dördünde de mean, variance, correlation ve regression doğrusu (neredeyse) aynı. Ama sadece I. panelde "r = 0.82" doğru bir özet. Önce çiz, sonra hesapla.', 'All four have (almost) the same mean, variance, correlation and regression line. But only in panel I is "r = 0.82" an honest summary. Plot first, then compute.')}</p></div>`;
};

FIGS.corrheat = el => {
  let sd = 31; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, z = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd());
  const N = 400, rows = Array.from({ length: N }, () => { const m2 = 60 + 50 * rnd() + 30 * z() ** 2, room = Math.max(1, Math.round(m2 / 35 + 0.6 * z())), age = Math.max(0, 25 + 15 * z()), dist = Math.max(0.5, 8 + 5 * z()), floor = Math.floor(rnd() * 12); const price = 20 * m2 - 40 * age - 150 * dist + 25 * floor + 400 * z() + 3000; return [m2, room, age, dist, floor, price]; });
  const nm = [L('m²', 'm²'), L('oda', 'rooms'), L('bina yaşı', 'building age'), L('merkeze uzaklık', 'distance to centre'), L('kat', 'floor'), L('fiyat', 'price')], k = nm.length;
  const col = j => rows.map(r => r[j]), cor = (a, b) => { const n = a.length, ma = a.reduce((s, v) => s + v, 0) / n, mb = b.reduce((s, v) => s + v, 0) / n; let sab = 0, sa = 0, sb = 0; for (let i = 0; i < n; i++) { sab += (a[i] - ma) * (b[i] - mb); sa += (a[i] - ma) ** 2; sb += (b[i] - mb) ** 2; } return sab / Math.sqrt(sa * sb); };
  const R = nm.map((_, i) => nm.map((_, j) => cor(col(i), col(j))));
  const cs = 56, L0 = 130, T0 = 20, W = L0 + k * cs + 10, H = T0 + k * cs + 100;
  const color = r => r >= 0 ? `rgba(37,99,235,${Math.abs(r).toFixed(2)})` : `rgba(224,17,95,${Math.abs(r).toFixed(2)})`;
  let g = '';
  R.forEach((row, i) => { g += `<text x="${L0 - 8}" y="${T0 + i * cs + cs / 2 + 4}" text-anchor="end" font-size="12" style="fill:var(--ink)">${nm[i]}</text>`; row.forEach((r, j) => { if (j > i) return; g += `<rect x="${L0 + j * cs}" y="${T0 + i * cs}" width="${cs - 2}" height="${cs - 2}" fill="${color(r)}" rx="3"/><text x="${L0 + j * cs + cs / 2 - 1}" y="${T0 + i * cs + cs / 2 + 4}" text-anchor="middle" font-size="12" font-weight="600" style="fill:${Math.abs(r) > 0.55 ? '#fff' : 'var(--ink)'}">${fmt(r, 2)}</text>`; }); });
  nm.forEach((t, j) => g += `<text transform="translate(${L0 + j * cs + cs / 2},${T0 + k * cs + 8}) rotate(40)" font-size="12" style="fill:var(--ink)">${t}</text>`);
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('Correlation matrix ve heatmap: 400 satılık daire', 'Correlation matrix and heatmap: 400 flats for sale')}</h3>
<div style="overflow-x:auto"><svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:${W}px;display:block;margin:auto">${g}</svg></div>
<p class="note">${L(`Mavi pozitif, pembe negatif; renk ne kadar koyuysa |r| o kadar büyük. Matris simetrik olduğu için sadece alt üçgen gösterildi, köşegen hep 1. Fiyat en çok m² ile ilişkili (${fmt(R[5][0], 2)}), merkeze uzaklık ve bina yaşı fiyatı düşürüyor. m² ile oda sayısı arasında ${fmt(R[1][0], 2)}: ikisi neredeyse aynı bilgiyi taşıyor (multicollinearity adayı).`, `Blue is positive, pink negative; the darker, the larger |r|. The matrix is symmetric, so only the lower triangle is shown; the diagonal is always 1. Price relates most to m² (${fmt(R[5][0], 2)}); distance to centre and building age lower the price. m² and rooms have ${fmt(R[1][0], 2)}: they carry almost the same information (a multicollinearity candidate).`)}</p></div>`;
};

SIMS.honestchart = {
  get title() { return L('Grafikle yalan söylemek: üç numara, üç düğme', 'Lying with charts: three tricks, three knobs'); },
  mount(el) {
    const p = 'h' + (uid++) + '_';
    const C = [
      { id: 'm', label: L('numara', 'trick'), opts: [['bar', L('Kesik y ekseni (bar chart)', 'Truncated y-axis (bar chart)')], ['line', L('Eksen aralığı ve en-boy oranı (line chart)', 'Axis range and aspect ratio (line chart)')], ['dual', L('İki y ekseni (dual axis)', 'Two y-axes (dual axis)')]], val: 'bar' },
      { id: 'a', label: L('düğme 1', 'knob 1'), min: 0, max: 100, step: 1, val: 0 },
      { id: 'b', label: L('düğme 2', 'knob 2'), min: 0, max: 100, step: 1, val: 50 }
    ];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Veri hiç değişmiyor. Sadece grafiğin çizilme şeklini değiştiriyorsun. Bir numara seç ve düğmelerle oyna: aynı sayılar "büyük fark", "fark yok", "birlikte hareket ediyorlar" ya da "zıt gidiyorlar" diyebilir.', 'The data never changes. You only change how the chart is drawn. Pick a trick and play with the knobs: the same numbers can say "huge difference", "no difference", "they move together" or "they move apart".')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:4px 20px">${controls(C, p)}</div>
<svg class="ch" data-k="g"></svg>
<div class="kp"><div class="x"><b data-k="lf"></b><span data-k="lfl">lie factor</span></div><div><b data-k="v"></b><span data-k="vl"></span></div></div>
<p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), svg = q('g');
    const lab = (id, t) => { const s = el.querySelector(`#${p}${id}`).closest('label'); const sp = s && s.querySelector('span'); if (sp) sp.firstChild ? sp.firstChild.textContent = t : sp.textContent = t; };
    const sales = [102, 104, 103, 106, 105, 107, 108, 107, 109, 110, 111, 112];
    const temp = [6, 8, 12, 16, 21, 26, 29, 28, 24, 18, 12, 7], cold = [210, 190, 150, 110, 70, 40, 30, 35, 60, 100, 160, 200];
    const mon = L('O Ş M N M H T A E E K A', 'J F M A M J J A S O N D').split(' ');
    let last = null;
    wire(el, C, p, v => {
      if (v.m !== last) { last = v.m; const d = { bar: [0, 50], line: [0, 50], dual: [30, 50] }[v.m]; ['a', 'b'].forEach((k, i) => { el.querySelector('#' + p + k).value = d[i]; v[k] = d[i]; el.querySelector('#' + p + k + 'o').textContent = d[i]; }); }
      const W = Math.max(300, svg.clientWidth || 600);
      let g = '', H = 280;
      if (v.m === 'bar') {
        const A = 52, B = 48, base = v.a / 100 * 47;
        H = 280; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px';
        const T0 = 20, B0 = H - 40, Y = y => B0 - (y - base) / (55 - base) * (B0 - T0), bw = Math.min(140, W / 5);
        [[A, L('Bizim ürün', 'Our product'), 'var(--h0)'], [B, L('Rakip', 'Competitor'), '#94a3b8']].forEach(([val, nm, c], i) => { const x = W / 2 + (i ? 20 : -20 - bw); g += `<rect x="${x}" y="${Y(val)}" width="${bw}" height="${B0 - Y(val)}" fill="${c}"/><text x="${x + bw / 2}" y="${Y(val) - 6}" text-anchor="middle" font-size="14" font-weight="700" style="fill:var(--ink)">%${val}</text><text x="${x + bw / 2}" y="${B0 + 18}" text-anchor="middle" font-size="13" style="fill:var(--ink)">${nm}</text>`; });
        nice(base, 55, 4).forEach(t => { if (t >= base) g += `<text x="${W / 2 - bw - 40}" y="${Y(t) + 4}" text-anchor="end" font-size="11" style="fill:var(--mute)">${fmt(t, 0)}</text><line x1="${W / 2 - bw - 34}" x2="${W / 2 + bw + 30}" y1="${Y(t)}" y2="${Y(t)}" stroke="var(--line)" opacity=".6"/>`; });
        if (base > 0) g += `<text x="${W / 2}" y="${H - 4}" text-anchor="middle" font-size="11" style="fill:#e0115f">${L('y ekseni', 'y-axis starts at')} ${fmt(base, 0)}${L('\'dan başlıyor!', '!')}</text>`;
        svg.innerHTML = g;
        const vis = (A - base) / (B - base), lf = vis / (A / B);
        q('lf').textContent = fmt(lf, 2); q('v').textContent = fmt(vis, 2) + '×'; q('vl').textContent = L('görsel oran (bar boyu A / B)', 'visual ratio (bar height A / B)');
        lab('a', L('düğme 1: y ekseni başlangıcı', 'knob 1: y-axis baseline') + ` (${fmt(base, 0)})`); lab('b', L('düğme 2: (bu numarada yok)', 'knob 2: (unused here)'));
        q('t').innerHTML = L(`Gerçek fark: 52 / 48 = ${fmt(52 / 48, 2)} kat. Grafikteki çubuklar ${fmt(vis, 2)} kat. Lie factor = görsel etki / gerçek etki = ${fmt(lf, 2)}. ${lf > 1.5 ? '<b>Grafik farkı abartıyor.</b> Bar chart\'ta y ekseni her zaman 0\'dan başlamalı, çünkü göz bar\'ın uzunluğunu okur.' : 'Dürüst: bar\'ların boyu değerlerle orantılı.'}`, `Real difference: 52 / 48 = ${fmt(52 / 48, 2)} times. The bars on screen: ${fmt(vis, 2)} times. Lie factor = visual effect / real effect = ${fmt(lf, 2)}. ${lf > 1.5 ? '<b>The chart exaggerates the difference.</b> In a bar chart the y-axis must always start at 0, because the eye reads the length of the bar.' : 'Honest: bar heights are proportional to the values.'}`);
      } else if (v.m === 'line') {
        const zoom = v.a / 100, asp = 0.25 + v.b / 100 * 1.5;
        H = Math.round(Math.max(140, Math.min(420, (W - 60) * asp * 0.55)));
        const lo = 0 + zoom * 101, hi = 200 - zoom * 87;
        const F = frame(svg, { x0: 0, x1: 11, y0: lo, y1: hi, h: H, l: 44, tf: t => mon[Math.round(t)] ?? '', yf: t => fmt(t, 0), yl: L('aylık satış (bin adet)', 'monthly sales (thousand units)') });
        svg.innerHTML = F.ax + `<path d="${path(sales.map((s, i) => [i, s]), F.X, F.Y)}" fill="none" stroke="var(--h0)" stroke-width="3"/>` + sales.map((s, i) => `<circle cx="${F.X(i)}" cy="${F.Y(s)}" r="3.5" fill="var(--h0)"/>`).join('');
        const slopePx = (F.Y(sales[0]) - F.Y(sales[11])) / (F.X(11) - F.X(0)), ang = Math.atan(slopePx) * 180 / Math.PI;
        q('lf').textContent = fmt(ang, 0) + '°'; q('lfl').textContent = L('çizginin ekrandaki eğimi', 'on-screen slope of the line'); q('v').textContent = '+' + fmt((112 / 102 - 1) * 100, 1) + '%'; q('vl').textContent = L('gerçek yıllık artış', 'real yearly growth');
        lab('a', L('düğme 1: y ekseni zoom', 'knob 1: y-axis zoom') + ` (${fmt(lo, 0)}–${fmt(hi, 0)})`); lab('b', L('düğme 2: grafik yüksekliği / en-boy oranı', 'knob 2: chart height / aspect ratio'));
        q('t').innerHTML = L(`Satış yılda %${fmt(9.8, 1)} artmış. Ekranda çizgi ${fmt(ang, 0)}° eğimle çıkıyor: ${ang > 55 ? '<b>"patlama!" hissi</b>' : ang < 12 ? '<b>"yerinde sayıyor" hissi</b>' : 'makul bir izlenim'}. Line chart\'ta y ekseninin 0\'dan başlaması şart değil (göz uzunluğu değil eğimi okur), ama aralık ve en-boy oranı bilinçli seçilmeli. Pratik kural: önemli eğimler 45° civarında görünsün ("banking to 45°") ve eksen etiketleri her zaman okunur olsun.`, `Sales grew ${fmt(9.8, 1)}% over the year. On screen the line climbs at ${fmt(ang, 0)}°: ${ang > 55 ? '<b>an "explosion!" feeling</b>' : ang < 12 ? '<b>a "going nowhere" feeling</b>' : 'a reasonable impression'}. A line chart doesn't have to start at 0 (the eye reads slope, not length), but the range and aspect ratio should be chosen deliberately. Rule of thumb: let the important slopes appear around 45° ("banking to 45°"), and keep the axis labels readable.`);
      } else {
        const sc = 0.2 + v.a / 100 * 3, off = (v.b - 50) * 4;
        H = 280;
        const F = frame(svg, { x0: 0, x1: 11, y0: 0, y1: 35, h: H, l: 44, r: 54, tf: t => mon[Math.round(t)] ?? '', yf: t => fmt(t, 0), yl: L('sıcaklık °C', 'temperature °C') });
        const r0 = off, r1 = off + 35 * 10 / sc * 1, RY = c => F.Y((c - r0) / (r1 - r0) * 35);
        let rt = ''; nice(r0, r1, 4).forEach(t => { const yy = RY(t); if (yy >= F.T - 1 && yy <= F.H - F.B + 1) rt += `<text x="${F.W - F.R + 6}" y="${yy + 4}" font-size="11" style="fill:#e0115f">${fmt(t, 0)}</text>`; });
        svg.innerHTML = F.ax + rt + `<text x="${F.W - 4}" y="${F.T - 2}" text-anchor="end" font-size="11" style="fill:#e0115f">${L('soğuk algınlığı başvurusu', 'cold cases')}</text><clipPath id="${p}c"><rect x="${F.L}" y="${F.T}" width="${F.W - F.L - F.R}" height="${F.H - F.T - F.B}"/></clipPath><g clip-path="url(#${p}c)"><path d="${path(temp.map((s, i) => [i, s]), F.X, F.Y)}" fill="none" stroke="var(--h0)" stroke-width="3"/><path d="${cold.map((c, i) => (i ? 'L' : 'M') + F.X(i).toFixed(1) + ',' + RY(c).toFixed(1)).join('')}" fill="none" stroke="#e0115f" stroke-width="3" stroke-dasharray="7 4"/></g>`;
        q('lf').textContent = '−0.99'; q('lfl').textContent = L('gerçek correlation (hiç değişmez)', 'real correlation (never changes)'); q('v').textContent = fmt(r0, 0) + '–' + fmt(r1, 0); q('vl').textContent = L('sağ eksen aralığı', 'right axis range');
        lab('a', L('düğme 1: sağ eksen ölçeği', 'knob 1: right axis scale')); lab('b', L('düğme 2: sağ eksen kaydırma', 'knob 2: right axis offset'));
        q('t').innerHTML = L('Sıcaklık ve soğuk algınlığı başvuruları zıt yönde hareket ediyor (r = −0.99). Ama sağ eksenin ölçeğini ve başlangıcını değiştirerek iki çizgiyi kesiştirebilir, birbirinden uzaklaştırabilir ya da biri düz, diğeri dalgalı gösterebilirsin. Dual axis grafiklerde "çizgilerin kesiştiği nokta" ve "hangisi daha çok değişti" izlenimi tamamen keyfidir. Daha iyisi: iki ayrı panel (small multiples), ya da iki seriyi de indekse çevir (ilk ay = 100).', 'Temperature and cold cases move in opposite directions (r = −0.99). But by changing the right axis scale and starting point, you can make the two lines cross, drift apart, or make one look flat and the other wild. In dual-axis charts, "where the lines cross" and "which one changed more" are completely arbitrary. Better: two separate panels (small multiples), or turn both series into an index (first month = 100).');
      }
    });
  }
};

FIGS.chartpick = el => {
  const W = 150, H = 96, ic = {
    bar: `<rect x="20" y="40" width="20" height="44" fill="var(--h0)"/><rect x="50" y="22" width="20" height="62" fill="var(--h0)"/><rect x="80" y="54" width="20" height="30" fill="var(--h0)"/><rect x="110" y="32" width="20" height="52" fill="var(--h0)"/>`,
    hist: [8, 20, 38, 52, 40, 24, 12, 6].map((h, i) => `<rect x="${16 + i * 15}" y="${84 - h}" width="14" height="${h}" fill="var(--h0)" fill-opacity=".7"/>`).join(''),
    box: `<line x1="20" x2="130" y1="50" y2="50" stroke="var(--ink)"/><rect x="50" y="34" width="44" height="32" fill="#dbe7f7" stroke="var(--h0)" stroke-width="2"/><line x1="66" x2="66" y1="34" y2="66" stroke="var(--h0)" stroke-width="3"/><circle cx="140" cy="50" r="3" fill="none" stroke="#e0115f" stroke-width="2"/>`,
    scatter: [[24, 74], [34, 66], [44, 70], [54, 56], [64, 52], [74, 46], [84, 40], [94, 42], [104, 30], [114, 26], [124, 20], [60, 62], [90, 34]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" fill="var(--h0)" fill-opacity=".8"/>`).join(''),
    heat: Array.from({ length: 20 }, (_, i) => `<rect x="${26 + (i % 5) * 20}" y="${14 + Math.floor(i / 5) * 18}" width="19" height="17" fill="var(--h0)" fill-opacity="${(0.1 + ((i * 37) % 9) / 10).toFixed(2)}"/>`).join(''),
    stack: `<rect x="30" y="14" width="26" height="70" fill="var(--h0)" fill-opacity=".35"/><rect x="30" y="44" width="26" height="40" fill="var(--h0)"/><rect x="66" y="14" width="26" height="70" fill="var(--h0)" fill-opacity=".35"/><rect x="66" y="34" width="26" height="50" fill="var(--h0)"/><rect x="102" y="14" width="26" height="70" fill="var(--h0)" fill-opacity=".35"/><rect x="102" y="58" width="26" height="26" fill="var(--h0)"/>`,
    line: `<path d="M16,70L34,62L52,66L70,48L88,44L106,30L124,24L138,18" fill="none" stroke="var(--h0)" stroke-width="3"/><path d="M16,80L34,76L52,70L70,72L88,64L106,62L124,56L138,58" fill="none" stroke="#e0115f" stroke-width="2.5" stroke-dasharray="5 3"/>`,
    area: `<path d="M16,84L16,64L40,56L64,58L88,44L112,40L136,30L136,84Z" fill="var(--h0)" fill-opacity=".35"/><path d="M16,84L16,76L40,72L64,70L88,64L112,62L136,56L136,84Z" fill="var(--h0)" fill-opacity=".7"/>`
  };
  const G = [
    [L('Karşılaştırma', 'Comparison'), L('Hangi kategori daha büyük?', 'Which category is bigger?'), [['bar', L('sıralı bar chart', 'sorted bar chart')], ['box', L('dot plot / boxplot (gruplar)', 'dot plot / boxplot (groups)')]]],
    [L('Dağılım', 'Distribution'), L('Değerler nasıl yayılmış?', 'How are the values spread?'), [['hist', 'histogram / KDE'], ['box', 'boxplot / violin']]],
    [L('İlişki', 'Relationship'), L('İki değişken birlikte hareket ediyor mu?', 'Do two variables move together?'), [['scatter', 'scatter plot'], ['heat', L('heatmap (çok değişken)', 'heatmap (many variables)')]]],
    [L('Bileşim', 'Composition'), L('Bütün hangi parçalardan oluşuyor?', 'What parts make up the whole?'), [['stack', '100% stacked bar'], ['area', 'stacked area (zaman)'.replace('zaman', L('zaman', 'time'))]]],
    [L('Trend', 'Trend'), L('Zamanla nasıl değişiyor?', 'How does it change over time?'), [['line', 'line chart'], ['area', 'area chart']]]
  ];
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('Soru önce gelir, grafik sonra: beş soru, beş aile', 'The question comes first, the chart second: five questions, five families')}</h3>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px">${G.map(([t, qq, cs]) => `<div style="border:1px solid var(--line);border-radius:10px;padding:8px 10px"><div style="font-weight:700">${t}</div><div style="font-size:13px;color:var(--mute);margin-bottom:4px">${qq}</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:4px">${cs.map(([k, n]) => `<div style="text-align:center"><svg viewBox="0 0 ${W} ${H}" style="width:100%">${ic[k]}<line x1="12" x2="${W - 6}" y1="85" y2="85" stroke="var(--line)"/></svg><div style="font-size:12px">${n}</div></div>`).join('')}</div></div>`).join('')}</div></div>`;
};

FIGS.colorblind = el => {
  const bad = ['#d62728', '#2ca02c', '#ff7f0e', '#8c564b'], good = ['#0072B2', '#E69F00', '#009E73', '#CC79A7'];
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const lin = c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4, gam = c => c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
  const M = [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]];
  const deut = h => { const c = hex(h).map(lin), o = M.map(r => r[0] * c[0] + r[1] * c[1] + r[2] * c[2]).map(v => Math.round(255 * gam(Math.min(1, Math.max(0, v))))); return `rgb(${o.join(',')})`; };
  const vals = [34, 28, 22, 16], names = [L('Kuzey', 'North'), L('Güney', 'South'), L('Doğu', 'East'), L('Batı', 'West')];
  const chart = (cols, t) => `<svg viewBox="0 0 230 150" style="width:100%;max-width:250px"><text x="115" y="14" text-anchor="middle" font-size="12" font-weight="700" style="fill:var(--ink)">${t}</text>${vals.map((v, i) => `<rect x="${20 + i * 50}" y="${125 - v * 3}" width="36" height="${v * 3}" fill="${cols[i]}"/><text x="${38 + i * 50}" y="140" text-anchor="middle" font-size="10" style="fill:var(--mute)">${names[i]}</text>`).join('')}</svg>`;
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('Renk körlüğü testi: aynı grafik, iki göz', 'A colour-blindness test: the same chart, two pairs of eyes')}</h3>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:6px;justify-items:center">${chart(bad, L('Kırmızı-yeşil palet', 'Red-green palette'))}${chart(bad.map(deut), L('...deuteranopia ile görülen', '...as seen with deuteranopia'))}${chart(good, L('Renk körü dostu palet', 'Colour-blind-safe palette'))}${chart(good.map(deut), L('...deuteranopia ile görülen', '...as seen with deuteranopia'))}</div>
<p class="note">${L('Erkeklerin yaklaşık %8\'i kırmızı ile yeşili ayırt etmekte zorlanır. Soldaki "kırmızı = kötü, yeşil = iyi" paleti onlar için iki benzer kahverengiye dönüşür. Sağdaki palet (mavi, turuncu, yeşil-mavi, pembe) iki durumda da ayırt edilir.', 'About 8% of men have trouble telling red from green. The "red = bad, green = good" palette on the left turns into two similar browns for them. The palette on the right (blue, orange, bluish green, pink) stays distinguishable in both cases.')}</p></div>`;
};

SIMS.edatour = {
  get title() { return L('Bir EDA turu: dağınık bir veri setinde 8 sorunu bul', 'An EDA tour: find 8 problems in a messy dataset'); },
  mount(el) {
    const p = 'e' + (uid++) + '_';
    let sd = 41; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, z = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd());
    const cities = ['İstanbul', 'Ankara', 'İzmir', 'Bursa', 'Antalya'];
    const rows = [];
    for (let i = 0; i < 300; i++) {
      const age = Math.round(Math.max(18, Math.min(75, 38 + 12 * z()))), contract = rnd() < 0.55 ? 'monthly' : 'yearly', tenure = Math.max(1, Math.round(contract === 'monthly' ? 14 * -Math.log(rnd()) : 30 * -Math.log(rnd()) + 6));
      const calls = Math.max(0, Math.round(1.2 + 1.3 * z() + (rnd() < 0.15 ? 3 : 0)));
      const bill = Math.round(Math.exp(Math.log(260) + 0.45 * z()));
      const pc = 1 / (1 + Math.exp(-(-2.2 + (contract === 'monthly' ? 1.3 : 0) + 0.45 * (calls - 1.5) - 0.03 * (tenure - 12))));
      const churn = rnd() < pc ? 1 : 0;
      let city = cities[Math.floor(rnd() ** 1.6 * 5)];
      if (city === 'İstanbul' && rnd() < 0.12) city = rnd() < 0.5 ? 'istanbul' : 'IST';
      const income = rnd() < (age < 30 ? 0.55 : 0.12) ? null : Math.round(Math.exp(Math.log(26000) + 0.5 * z() + 0.01 * (age - 38)) / 100) * 100;
      rows.push({ customer_id: 'C' + (10000 + i), age, city, contract, tenure, calls, bill, income, country: 'TR', cancel_reason: churn ? ['price', 'service', 'moved', 'competitor'][Math.floor(rnd() * 4)] : null, churn });
    }
    rows[17].age = 250; rows[88].age = -1; rows[203].age = 999;
    [5, 40, 77, 150, 151, 260].forEach(k => rows.push({ ...rows[k] }));
    const N = rows.length, COLS = Object.keys(rows[0]);
    const num = ['age', 'tenure', 'calls', 'bill', 'income', 'churn'];
    const C = [{ id: 's', label: L('EDA adımı', 'EDA step'), opts: [['ov', L('1. İlk bakış: boyut, tipler, unique', '1. First look: shape, types, unique')], ['mi', L('2. Missing value deseni', '2. Missing value pattern')], ['un', L('3. Univariate: tek sütun', '3. Univariate: one column')], ['tg', L('4. Target analizi: churn oranı', '4. Target analysis: churn rate')], ['co', L('5. Correlation matrix', '5. Correlation matrix')]], val: 'ov' },
      { id: 'c', label: L('sütun (adım 3 ve 4)', 'column (steps 3 and 4)'), opts: COLS.filter(c => c !== 'customer_id' && c !== 'churn').map(c => [c, c]), val: 'age' }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Bir telekom şirketinin müşteri tablosu: 306 satır, 11 sütun, hedef <code>churn</code>. İçine 8 tipik sorun gizlendi. Adımları sırayla gez; her adım bulduklarını altta listeler.', 'A telecom company\'s customer table: 306 rows, 11 columns, target <code>churn</code>. Eight typical problems are hidden in it. Go through the steps in order; each step lists what it found below.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div data-k="o" style="overflow-x:auto"></div><svg class="ch" data-k="g"></svg>
<div data-k="f"></div>`;
    const q = k => el.querySelector(`[data-k=${k}]`), svg = q('g');
    const td = 'padding:3px 8px;border-bottom:1px solid var(--line);white-space:nowrap', th = td + ';border-bottom:2px solid var(--line);text-align:left';
    const found = new Set();
    const FINDS = {
      dup: L('<b>Duplicate satırlar:</b> 6 satır birebir tekrar ediyor (aynı customer_id). → <code>drop_duplicates()</code>; neden tekrar ettiğini (join hatası?) araştır.', '<b>Duplicate rows:</b> 6 rows are exact copies (same customer_id). → <code>drop_duplicates()</code>; find out why they repeat (a bad join?).'),
      id: L('<b>ID sütunu:</b> customer_id her satırda farklı (unique = satır sayısı). Feature olarak kullanılmaz, model ezberler. → çıkar.', '<b>ID column:</b> customer_id is different in every row (unique = number of rows). Not a feature; a model would memorise it. → drop it.'),
      const: L('<b>Sabit sütun:</b> country hep "TR" (1 unique). Bilgi taşımaz. → çıkar.', '<b>Constant column:</b> country is always "TR" (1 unique). It carries no information. → drop it.'),
      mar: L('<b>Rastgele olmayan missing:</b> income\'un %' + Math.round(100 * rows.filter(r => r.income === null).length / N) + '\'i boş, ama 30 yaş altında boş olma oranı çok daha yüksek. Satırları silmek gençleri veri setinden atar. → bir "income_missing" flag\'i ekle, dikkatli impute et.', '<b>Non-random missingness:</b> ' + Math.round(100 * rows.filter(r => r.income === null).length / N) + '% of income is empty, but much more often under age 30. Dropping those rows removes young customers. → add an "income_missing" flag, impute carefully.'),
      leak: L('<b>LEAKAGE:</b> cancel_reason sadece ayrılan müşterilerde dolu. "Boş mu?" sorusu churn\'ü %100 tahmin eder, ama tahmin anında bu bilgi yok. → modelden kesinlikle çıkar.', '<b>LEAKAGE:</b> cancel_reason is filled only for customers who left. "Is it empty?" predicts churn 100%, but this information doesn\'t exist at prediction time. → definitely drop it from the model.'),
      imp: L('<b>İmkânsız değerler:</b> age\'de 250, 999 ve −1 var (girdi hatası / missing kodu). → NaN yap, kaynağını sor.', '<b>Impossible values:</b> age contains 250, 999 and −1 (entry errors / missing codes). → set to NaN, ask about the source.'),
      typo: L('<b>Tutarsız kategoriler:</b> city\'de "İstanbul", "istanbul" ve "IST" aynı şehir. → normalize et (küçük harf, eşleme tablosu).', '<b>Inconsistent categories:</b> city has "İstanbul", "istanbul" and "IST" for the same city. → normalise (lower-case, a mapping table).'),
      imb: L('<b>Dengesiz target:</b> churn oranı yaklaşık %' + Math.round(100 * rows.reduce((a, r) => a + r.churn, 0) / N) + '. Accuracy yanıltıcı olur. → stratified split, precision/recall/PR-AUC.', '<b>Imbalanced target:</b> the churn rate is about ' + Math.round(100 * rows.reduce((a, r) => a + r.churn, 0) / N) + '%. Accuracy will mislead. → stratified split, precision/recall/PR-AUC.')
    };
    const hist = (vals, lo, hi, B, F, col) => { const w = (hi - lo) / B, c = Array(B).fill(0); vals.forEach(v => c[Math.max(0, Math.min(B - 1, Math.floor((v - lo) / w)))]++); return c; };
    wire(el, C, p, v => {
      let o = '', g = '', H = 0;
      el.querySelector('#' + p + 'c').closest('label').style.opacity = (v.s === 'un' || v.s === 'tg') ? 1 : 0.4;
      if (v.s === 'ov') {
        found.add('dup'); found.add('id'); found.add('const'); found.add('imb');
        const keys = new Set(rows.map(r => JSON.stringify(r))), dups = N - keys.size;
        o = `<div style="font-size:13px;margin:4px 0">${L('Boyut', 'Shape')}: <b>${N} × ${COLS.length}</b> · duplicate: <b style="color:#e0115f">${dups}</b></div><table style="border-collapse:collapse;font-size:13px;font-variant-numeric:tabular-nums"><tr>${['column', 'dtype', 'missing %', 'unique', L('örnek değerler', 'sample values')].map(h => `<th style="${th}">${h}</th>`).join('')}</tr>` + COLS.map(c => { const vals = rows.map(r => r[c]), miss = vals.filter(x => x === null).length, u = new Set(vals.filter(x => x !== null)).size, isN = typeof vals.find(x => x !== null) === 'number'; const flag = u === 1 || u >= N - 6 ? '#e0115f' : ''; return `<tr><td style="${td};font-weight:600">${c}</td><td style="${td}">${isN ? 'int/float' : 'object'}</td><td style="${td};${miss ? 'color:#e0115f;font-weight:700' : ''}">${pct(miss / N, 0)}</td><td style="${td};${flag ? 'color:#e0115f;font-weight:700' : ''}">${u}</td><td style="${td};color:var(--mute)">${[...new Set(vals.slice(0, 40).filter(x => x !== null))].slice(0, 4).join(', ')}</td></tr>`; }).join('') + '</table>';
        svg.style.display = 'none';
      } else if (v.s === 'mi') {
        found.add('mar'); found.add('leak');
        svg.style.display = '';
        const W = Math.max(300, svg.clientWidth || 600); H = 300; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px';
        const srt = rows.slice().sort((a, b) => a.churn - b.churn || a.age - b.age), cw = (W - 110) / COLS.length, rh = (H - 70) / N;
        COLS.forEach((c, j) => { g += `<text transform="translate(${100 + j * cw + cw / 2},${H - 62}) rotate(35)" font-size="11" style="fill:var(--ink)">${c}</text>`; let run = null; srt.forEach((r, i) => { if (r[c] === null) g += `<rect x="${100 + j * cw + 1}" y="${(10 + i * rh).toFixed(2)}" width="${cw - 2}" height="${Math.max(0.8, rh).toFixed(2)}" fill="#e0115f"/>`; }); });
        g = `<rect x="100" y="10" width="${COLS.length * cw}" height="${N * rh}" fill="var(--soft, #eef2f7)"/>` + g;
        const cut = srt.findIndex(r => r.churn === 1);
        g += `<line x1="96" x2="${100 + COLS.length * cw}" y1="${10 + cut * rh}" y2="${10 + cut * rh}" stroke="var(--ink)" stroke-dasharray="4 3"/><text x="92" y="${10 + cut * rh / 2}" text-anchor="end" font-size="11" style="fill:var(--ink)">churn = 0</text><text x="92" y="${10 + (cut + N) * rh / 2}" text-anchor="end" font-size="11" style="fill:var(--ink)">churn = 1</text><text x="92" y="${10 + cut * rh / 2 + 14}" text-anchor="end" font-size="10" style="fill:var(--mute)">${L('(yaşa göre sıralı)', '(sorted by age)')}</text>`;
        svg.innerHTML = g;
        const young = rows.filter(r => r.age < 30), old = rows.filter(r => r.age >= 30);
        o = `<p class="note" style="margin:4px 0">${L(`Her satır bir müşteri, pembe = boş hücre. <b>cancel_reason</b>: churn = 0 olanlarda tamamen boş, churn = 1 olanlarda tamamen dolu. <b>income</b>: boşluklar üst kısımda (gençler) yoğun. 30 yaş altı: ${pct(young.filter(r => r.income === null).length / young.length, 0)} boş, 30 ve üstü: ${pct(old.filter(r => r.income === null).length / old.length, 0)} boş.`, `Each row is a customer, pink = empty cell. <b>cancel_reason</b>: completely empty when churn = 0, completely filled when churn = 1. <b>income</b>: the gaps cluster at the top of each block (young customers). Under 30: ${pct(young.filter(r => r.income === null).length / young.length, 0)} empty, 30 and over: ${pct(old.filter(r => r.income === null).length / old.length, 0)} empty.`)}</p>`;
      } else if (v.s === 'un' || v.s === 'tg') {
        svg.style.display = '';
        const c = v.c, vals = rows.map(r => r[c]).filter(x => x !== null), isN = typeof vals[0] === 'number';
        if (c === 'age') found.add('imp'); if (c === 'city') found.add('typo'); if (c === 'country') found.add('const'); if (c === 'cancel_reason' && v.s === 'tg') found.add('leak');
        if (v.s === 'un') {
          if (isN) {
            const lo = Math.min(...vals), hi = Math.max(...vals), B = 30, cnt = hist(vals, lo, hi, B), w = (hi - lo) / B || 1;
            const F = frame(svg, { x0: lo, x1: hi + w, y0: 0, y1: Math.max(...cnt) * 1.15, h: 240, l: 40, yf: t => fmt(t, 0), tf: t => fmt(t, 0), xl: c, yl: L('sayı', 'count') });
            svg.innerHTML = F.ax + cnt.map((k, i) => `<rect x="${F.X(lo + i * w) + 0.5}" y="${F.Y(k)}" width="${Math.max(1, F.X(lo + (i + 1) * w) - F.X(lo + i * w) - 1)}" height="${F.Y(0) - F.Y(k)}" fill="${(c === 'age' && (lo + i * w > 100 || lo + (i + 1) * w <= 0)) ? '#e0115f' : 'var(--h0)'}" fill-opacity=".65"/>`).join('');
            const s = vals.slice().sort((a, b) => a - b), md = s[Math.floor(s.length / 2)], mean = s.reduce((a, b) => a + b, 0) / s.length;
            o = `<p class="note" style="margin:4px 0">n = ${vals.length} · min ${fmt(s[0], 0)} · median ${fmt(md, 0)} · mean ${fmt(mean, 1)} · max ${fmt(s.at(-1), 0)}${c === 'age' ? L(' · <b style="color:#e0115f">max 999 ve min −1: imkânsız değerler, histogramı ezip sola sıkıştırıyorlar!</b>', ' · <b style="color:#e0115f">max 999 and min −1: impossible values that squash the histogram to the left!</b>') : c === 'bill' || c === 'income' ? L(' · sağa çarpık: mean > median, log dönüşümü düşün.', ' · right-skewed: mean > median, consider a log transform.') : ''}</p>`;
          } else {
            const cnt = {}; rows.forEach(r => { const k = r[c] === null ? '(missing)' : r[c]; cnt[k] = (cnt[k] || 0) + 1; });
            const ent = Object.entries(cnt).sort((a, b) => b[1] - a[1]), W = Math.max(300, svg.clientWidth || 600), H2 = 30 + ent.length * 26, mx = ent[0][1];
            svg.setAttribute('viewBox', `0 0 ${W} ${H2}`); svg.style.height = H2 + 'px';
            svg.innerHTML = ent.map(([k, n], i) => { const bad = ['istanbul', 'IST', '(missing)'].includes(k); return `<text x="110" y="${24 + i * 26}" text-anchor="end" font-size="12" style="fill:${bad ? '#e0115f' : 'var(--ink)'}">${k}</text><rect x="118" y="${11 + i * 26}" width="${(W - 180) * n / mx}" height="18" fill="${bad ? '#e0115f' : 'var(--h0)'}" fill-opacity=".65"/><text x="${124 + (W - 180) * n / mx}" y="${24 + i * 26}" font-size="12" style="fill:var(--mute)">${n}</text>`; }).join('');
            o = `<p class="note" style="margin:4px 0">${c === 'city' ? L('"istanbul" ve "IST" aslında İstanbul: tutarsız yazım.', '"istanbul" and "IST" are really İstanbul: inconsistent spelling.') : c === 'country' ? L('Tek bir değer: sabit sütun.', 'A single value: a constant column.') : c === 'cancel_reason' ? L('Çoğu boş. Adım 4\'te target\'la birlikte bak.', 'Mostly empty. Look at it together with the target in step 4.') : ''}</p>`;
          }
        } else {
          let groups;
          if (isN) { const s = vals.filter(x => c !== 'age' || (x > 0 && x < 120)).sort((a, b) => a - b), qs = [0.2, 0.4, 0.6, 0.8].map(pp => s[Math.floor(pp * (s.length - 1))]), edges = [-Infinity, ...qs, Infinity]; groups = edges.slice(0, -1).map((e, i) => { const rr = rows.filter(r => r[c] !== null && r[c] > e && r[c] <= edges[i + 1] && (c !== 'age' || (r.age > 0 && r.age < 120))); return [i === 0 ? '≤ ' + fmt(qs[0], 0) : i === 4 ? '> ' + fmt(qs[3], 0) : fmt(e, 0) + '–' + fmt(edges[i + 1], 0), rr]; }); if (rows.some(r => r[c] === null)) groups.push(['(missing)', rows.filter(r => r[c] === null)]); }
          else { const ks = [...new Set(rows.map(r => r[c] === null ? '(missing)' : r[c]))]; groups = ks.map(k => [k, rows.filter(r => (r[c] === null ? '(missing)' : r[c]) === k)]); }
          groups = groups.filter(gg => gg[1].length);
          const W = Math.max(300, svg.clientWidth || 600), H2 = 30 + groups.length * 28, base = rows.reduce((a, r) => a + r.churn, 0) / N, X = t => 120 + t * (W - 190);
          svg.setAttribute('viewBox', `0 0 ${W} ${H2}`); svg.style.height = H2 + 'px';
          svg.innerHTML = `<line x1="${X(base)}" x2="${X(base)}" y1="4" y2="${H2 - 6}" stroke="var(--ink)" stroke-dasharray="4 3"/><text x="${X(base) + 4}" y="${H2 - 8}" font-size="11" style="fill:var(--mute)">${L('genel', 'overall')} ${pct(base, 0)}</text>` + groups.map(([k, rr], i) => { const rt = rr.reduce((a, r) => a + r.churn, 0) / rr.length; return `<text x="112" y="${24 + i * 28}" text-anchor="end" font-size="12" style="fill:var(--ink)">${k}</text><rect x="120" y="${11 + i * 28}" width="${Math.max(1, X(rt) - 120)}" height="18" fill="${rt > base * 1.4 ? '#e0115f' : 'var(--h0)'}" fill-opacity=".65"/><text x="${X(rt) + 6}" y="${24 + i * 28}" font-size="12" style="fill:var(--mute)">${pct(rt, 0)} (n=${rr.length})</text>`; }).join('');
          o = `<p class="note" style="margin:4px 0">${L('Her grup için churn oranı (satır %) ve n. Kesikli çizgi genel oran.', 'Churn rate (row %) and n for each group. The dashed line is the overall rate.')} ${c === 'cancel_reason' ? L('<b style="color:#e0115f">(missing) grubunda churn %0, diğerlerinde %100: bu bir leakage.</b>', '<b style="color:#e0115f">The (missing) group has 0% churn, all others 100%: this is leakage.</b>') : c === 'contract' ? L('Aylık sözleşmede churn belirgin yüksek: güçlü bir feature.', 'Churn is clearly higher on monthly contracts: a strong feature.') : c === 'calls' ? L('Çok arayanlar daha çok ayrılıyor.', 'Customers who call a lot leave more often.') : c === 'tenure' ? L('Yeni müşteriler daha çok ayrılıyor.', 'New customers leave more often.') : c === 'income' ? L('Missing\'in kendisi bir grup olarak görünüyor; "missing" bilgi taşıyabilir.', 'Missing shows up as a group of its own; "missing" can carry information.') : ''}</p>`;
        }
      } else {
        svg.style.display = '';
        const ok = rows.filter(r => r.income !== null && r.age > 0 && r.age < 120), k = num.length;
        const cor = (a, b) => { const n = a.length, ma = a.reduce((s, x) => s + x, 0) / n, mb = b.reduce((s, x) => s + x, 0) / n; let sab = 0, sa = 0, sb = 0; for (let i = 0; i < n; i++) { sab += (a[i] - ma) * (b[i] - mb); sa += (a[i] - ma) ** 2; sb += (b[i] - mb) ** 2; } return sab / Math.sqrt(sa * sb); };
        const cs = 50, L0 = 70, W = L0 + k * cs + 10, H2 = k * cs + 30; svg.setAttribute('viewBox', `0 0 ${W} ${H2}`); svg.style.height = Math.min(H2, 360) + 'px';
        num.forEach((a, i) => { g += `<text x="${L0 - 6}" y="${i * cs + cs / 2 + 4}" text-anchor="end" font-size="11" style="fill:var(--ink)">${a}</text><text x="${L0 + i * cs + cs / 2}" y="${k * cs + 16}" text-anchor="middle" font-size="11" style="fill:var(--ink)">${a}</text>`; num.forEach((b, j) => { const r = cor(ok.map(x => x[a]), ok.map(x => x[b])); g += `<rect x="${L0 + j * cs}" y="${i * cs}" width="${cs - 2}" height="${cs - 2}" rx="3" fill="${r >= 0 ? `rgba(37,99,235,${Math.abs(r).toFixed(2)})` : `rgba(224,17,95,${Math.abs(r).toFixed(2)})`}"/><text x="${L0 + j * cs + cs / 2 - 1}" y="${i * cs + cs / 2 + 4}" text-anchor="middle" font-size="11" style="fill:${Math.abs(r) > 0.55 ? '#fff' : 'var(--ink)'}">${fmt(r, 2)}</text>`; }); });
        svg.innerHTML = g;
        o = `<p class="note" style="margin:4px 0">${L(`İmkânsız yaşlar ve boş income çıkarıldıktan sonra (${ok.length} satır), sayısal sütunların Pearson correlation'ları. churn satırına bak: calls pozitif, tenure negatif. Hiçbiri tek başına çok güçlü değil, ve bu normaldir. Feature'lar arasında çok yüksek bir correlation yok, yani ciddi bir multicollinearity görünmüyor.`, `Pearson correlations of the numeric columns after removing impossible ages and empty income (${ok.length} rows). Look at the churn row: calls is positive, tenure negative. None is very strong on its own, and that's normal. There's no very high correlation between features, so no serious multicollinearity.`)}</p>`;
      }
      q('o').innerHTML = o;
      const all = Object.keys(FINDS);
      q('f').innerHTML = `<div style="margin-top:8px;font-weight:700">${L('Bulunan sorunlar', 'Problems found')}: ${found.size} / ${all.length}</div><ul style="margin:4px 0 0 18px;font-size:14px">${all.filter(k => found.has(k)).map(k => `<li>${FINDS[k]}</li>`).join('')}</ul>${found.size < all.length ? `<p class="note" style="margin:2px 0">${L('İpucu: adım 3\'te age ve city sütunlarına, adım 4\'te cancel_reason\'a bak.', 'Hint: look at the age and city columns in step 3, and cancel_reason in step 4.')}</p>` : ''}`;
    });
  }
};

SIMS.simpson = {
  get title() { return L('Simpson paradoksu: gruplar birleşince ilişki tersine dönüyor', 'Simpson\'s paradox: the relationship flips when groups are combined'); },
  mount(el) {
    const p = 's' + (uid++) + '_';
    const C = [{ id: 'm', label: L('örnek', 'example'), opts: [['t', L('İki tedavi, hafif ve ağır hastalar', 'Two treatments, mild and severe patients')], ['x', L('Egzersiz ve kolesterol, yaş grupları', 'Exercise and cholesterol, age groups')]], val: 't' },
      { id: 'a', label: L('A tedavisine giden ağır hasta payı', 'Share of severe patients given treatment A'), min: 10, max: 90, step: 1, val: 75, f: x => x + '%' },
      { id: 'g', label: L('grupları göster', 'show groups'), opts: [['y', L('evet', 'yes')], ['n', L('hayır (sadece toplam)', 'no (total only)')]], val: 'y' }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Aynı veri, iki bakış. Gruplara ayırınca bir yön, birleştirince ters yön. Kaydırıcıyla grupların büyüklüğünü değiştir ve paradoksun ne zaman ortaya çıktığını izle.', 'The same data, two views. Split by group: one direction. Combine: the opposite direction. Use the slider to change the group sizes and watch when the paradox appears.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:4px 20px">${controls(C, p)}</div>
<svg class="ch" data-k="g"></svg><div data-k="tb" style="overflow-x:auto"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), svg = q('g');
    let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, z = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd());
    const ages = [[25, L('20-30 yaş', 'age 20-30'), 'var(--h0)'], [45, L('40-50 yaş', 'age 40-50'), 'var(--ok)'], [65, L('60-70 yaş', 'age 60-70'), '#e0115f']];
    const pts = []; ages.forEach(([a], k) => { for (let i = 0; i < 40; i++) { const ex = Math.max(0.2, 1 + 2.2 * k + 1.1 * z()); pts.push([ex, 150 + 1.1 * a + 12 * k - 9 * (ex - (1 + 2.2 * k)) + 7 * z(), k]); } });
    wire(el, C, p, v => {
      el.querySelector('#' + p + 'a').closest('label').style.display = v.m === 't' ? '' : 'none';
      const showG = v.g === 'y';
      if (v.m === 't') {
        const sev = 400, mild = 400, sA = Math.round(sev * v.a / 100), sB = sev - sA, mA = Math.round(mild * (1 - v.a / 100)), mB = mild - mA;
        const rA = { m: 0.93, s: 0.73 }, rB = { m: 0.87, s: 0.69 };
        const G = [[L('Hafif', 'Mild'), mA, rA.m, mB, rB.m], [L('Ağır', 'Severe'), sA, rA.s, sB, rB.s]];
        const totA = (mA * rA.m + sA * rA.s) / (mA + sA), totB = (mB * rB.m + sB * rB.s) / (mB + sB);
        const rowsD = (showG ? G : []).concat([[L('TOPLAM', 'TOTAL'), mA + sA, totA, mB + sB, totB]]);
        const W = Math.max(300, svg.clientWidth || 600), H = 60 + rowsD.length * 70; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px';
        const X = t => 110 + (t - 0.5) / 0.5 * (W - 170);
        let g = [0.5, 0.6, 0.7, 0.8, 0.9, 1].map(t => `<line x1="${X(t)}" x2="${X(t)}" y1="20" y2="${H - 20}" stroke="var(--line)"/><text x="${X(t)}" y="${H - 6}" text-anchor="middle" font-size="11" style="fill:var(--mute)">${pct(t, 0)}</text>`).join('');
        g += `<text x="${W - 10}" y="14" text-anchor="end" font-size="12"><tspan style="fill:var(--h0)">■ ${L('A tedavisi', 'Treatment A')}</tspan>  <tspan style="fill:#94a3b8">■ ${L('B tedavisi', 'Treatment B')}</tspan></text>`;
        rowsD.forEach(([nm, nA, a, nB, b], i) => { const y = 28 + i * 70, tot = i === rowsD.length - 1; g += `<text x="100" y="${y + 30}" text-anchor="end" font-size="13" font-weight="${tot ? 700 : 400}" style="fill:var(--ink)">${nm}</text><rect x="110" y="${y + 6}" width="${Math.max(1, X(a) - 110)}" height="22" fill="var(--h0)"/><text x="${X(a) + 5}" y="${y + 22}" font-size="12" style="fill:var(--ink)">${pct(a, 1)} (n=${nA})</text><rect x="110" y="${y + 32}" width="${Math.max(1, X(b) - 110)}" height="22" fill="#94a3b8"/><text x="${X(b) + 5}" y="${y + 48}" font-size="12" style="fill:var(--ink)">${pct(b, 1)} (n=${nB})</text>`; });
        g += `<text x="112" y="${H - 24}" font-size="10" style="fill:var(--mute)">${L('iyileşme oranı (eksen %50\'den başlıyor)', 'recovery rate (axis starts at 50%)')}</text>`;
        svg.innerHTML = g;
        const td = 'padding:4px 8px;text-align:right;border-bottom:1px solid var(--line)';
        q('tb').innerHTML = `<table style="border-collapse:collapse;width:100%;font-size:13px;font-variant-numeric:tabular-nums"><tr><th style="${td};text-align:left"></th><th style="${td}">A: ${L('iyileşen / toplam', 'recovered / total')}</th><th style="${td}">B: ${L('iyileşen / toplam', 'recovered / total')}</th></tr>${G.map(([nm, nA, a, nB, b]) => `<tr><td style="${td};text-align:left">${nm}</td><td style="${td}">${Math.round(nA * a)} / ${nA} = ${pct(a, 1)}</td><td style="${td}">${Math.round(nB * b)} / ${nB} = ${pct(b, 1)}</td></tr>`).join('')}<tr style="font-weight:700"><td style="${td};text-align:left">${L('Toplam', 'Total')}</td><td style="${td}">${Math.round(mA * rA.m + sA * rA.s)} / ${mA + sA} = ${pct(totA, 1)}</td><td style="${td}">${Math.round(mB * rB.m + sB * rB.s)} / ${mB + sB} = ${pct(totB, 1)}</td></tr></table>`;
        const flip = totB > totA;
        q('t').innerHTML = L(`A tedavisi <b>her iki grupta da</b> daha iyi (hafif: %93 vs %87, ağır: %73 vs %69). ${flip ? `Ama toplamda <b>B daha iyi görünüyor</b> (${pct(totB, 1)} vs ${pct(totA, 1)})! Çünkü doktorlar ağır hastaların ${v.a}%'ini A'ya vermiş: A'nın hastaları daha zor vakalar. Hastalığın ağırlığı bir confounder: hem tedavi seçimini hem iyileşmeyi etkiliyor.` : `Toplamda da A daha iyi (${pct(totA, 1)} vs ${pct(totB, 1)}): ağır hastalar iki tedaviye yeterince dengeli dağıtılmış. Kaydırıcıyı %65'in üstüne çek.`}`, `Treatment A is better <b>in both groups</b> (mild: 93% vs 87%, severe: 73% vs 69%). ${flip ? `But in total <b>B looks better</b> (${pct(totB, 1)} vs ${pct(totA, 1)})! Because doctors gave ${v.a}% of the severe patients to A: A's patients are the harder cases. Severity is a confounder: it affects both the choice of treatment and recovery.` : `In total A is better too (${pct(totA, 1)} vs ${pct(totB, 1)}): severe patients are spread evenly enough across the treatments. Move the slider above 65%.`}`);
      } else {
        const F = frame(svg, { x0: 0, x1: 9.5, y0: 140, y1: 290, h: 320, l: 44, tf: t => fmt(t, 0), yf: t => fmt(t, 0), xl: L('haftalık egzersiz (saat)', 'weekly exercise (hours)'), yl: L('kolesterol (mg/dL)', 'cholesterol (mg/dL)') });
        const fit = ps => { const n = ps.length, mx = ps.reduce((s, d) => s + d[0], 0) / n, my = ps.reduce((s, d) => s + d[1], 0) / n; let sxy = 0, sxx = 0; ps.forEach(([x, y]) => { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; }); const b = sxy / sxx; return [my - b * mx, b, Math.min(...ps.map(d => d[0])), Math.max(...ps.map(d => d[0]))]; };
        let g = F.ax + `<clipPath id="${p}c"><rect x="${F.L}" y="${F.T}" width="${F.W - F.L - F.R}" height="${F.H - F.T - F.B}"/></clipPath><g clip-path="url(#${p}c)">`;
        g += pts.map(([x, y, k]) => `<circle cx="${F.X(x).toFixed(1)}" cy="${F.Y(y).toFixed(1)}" r="4" fill="${showG ? ages[k][2] : 'var(--ink)'}" fill-opacity=".6"/>`).join('');
        const [a0, b0] = fit(pts); g += `<line x1="${F.X(0)}" x2="${F.X(9.5)}" y1="${F.Y(a0)}" y2="${F.Y(a0 + 9.5 * b0)}" stroke="var(--ink)" stroke-width="2.5" stroke-dasharray="7 4"/>`;
        let slopes = [], labs = '';
        if (showG) ages.forEach(([, nm, c], k) => { const [a, b, lo, hi] = fit(pts.filter(d => d[2] === k)); slopes.push(b); g += `<line x1="${F.X(lo)}" x2="${F.X(hi)}" y1="${F.Y(a + b * lo)}" y2="${F.Y(a + b * hi)}" stroke="${c}" stroke-width="3"/>`; labs += `<text x="${F.X(lo)}" y="${F.Y(a + b * lo) - 9}" font-size="11" font-weight="700" style="fill:${c}">${nm}</text>`; });
        svg.innerHTML = g + '</g>' + labs; q('tb').innerHTML = '';
        q('t').innerHTML = L(`Kesikli siyah çizgi bütün veriye uydurulmuş doğru: eğimi <b>${b0 > 0 ? '+' : ''}${fmt(b0, 1)}</b>, yani "çok egzersiz yapanın kolesterolü yüksek". ${showG ? `Ama her yaş grubunun içinde eğim negatif (${slopes.map(s => fmt(s, 1)).join(', ')}): egzersiz kolesterolü düşürüyor. Yaşlılar hem daha çok egzersiz yapıyor (emekli, doktor tavsiyesi) hem de yaşa bağlı olarak daha yüksek kolesterole sahip. Yaş, confounder.` : 'Grupları göster ve ne olduğuna bak.'}`, `The dashed black line is fitted to all the data: slope <b>${b0 > 0 ? '+' : ''}${fmt(b0, 1)}</b>, i.e. "people who exercise more have higher cholesterol". ${showG ? `But inside every age group the slope is negative (${slopes.map(s => fmt(s, 1)).join(', ')}): exercise lowers cholesterol. Older people both exercise more (retired, doctor's advice) and have higher cholesterol because of age. Age is the confounder.` : 'Show the groups and see what happens.'}`);
      }
    });
  }
};

FIGS.survivor = el => {
  let sd = 12; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const plane = `<path d="M200,30 C208,30 212,45 212,70 L212,130 L370,175 L370,195 L212,175 L210,250 L250,272 L250,286 L200,280 L150,286 L150,272 L190,250 L188,175 L30,195 L30,175 L188,130 L188,70 C188,45 192,30 200,30 Z" fill="#e2e8f0" stroke="var(--ink)" stroke-width="1.5"/><circle cx="110" cy="160" r="11" fill="#cbd5e1" stroke="var(--ink)"/><circle cx="290" cy="160" r="11" fill="#cbd5e1" stroke="var(--ink)"/><ellipse cx="200" cy="58" rx="9" ry="14" fill="#cbd5e1" stroke="var(--ink)"/>`;
  const holes = []; while (holes.length < 70) { const x = 40 + rnd() * 320, y = 40 + rnd() * 240; const inWing = y > 135 + (Math.abs(x - 200) - 12) * 0.28 && y < 190 && Math.abs(x - 200) > 12; const inBody = Math.abs(x - 200) < 11 && y > 85 && y < 270; const nearEng = Math.hypot(x - 110, y - 160) < 22 || Math.hypot(x - 290, y - 160) < 22; const nearCock = y < 95; if ((inWing || inBody) && !nearEng && !nearCock) holes.push([x, y]); }
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('Geri dönen uçaklardaki kurşun delikleri', 'Bullet holes on the planes that came back')}</h3>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px;align-items:center"><svg viewBox="0 0 400 300" style="width:100%;max-width:420px">${plane}${holes.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.2" fill="#e0115f"/>`).join('')}<text x="110" y="135" text-anchor="middle" font-size="11" style="fill:var(--ok);font-weight:700">${L('motor: delik yok', 'engine: no holes')}</text><text x="250" y="52" font-size="11" style="fill:var(--ok);font-weight:700">${L('kokpit: delik yok', 'cockpit: no holes')}</text></svg>
<div style="font-size:14px;line-height:1.55">${L('<b>Naif sonuç:</b> "Delikler kanatlarda ve gövdede, oraları zırhla."<br><br><b>Doğru sonuç:</b> Bunlar <i>geri dönebilen</i> uçaklar. Kanadından vurulan uçak dönebiliyor. Motorundan ya da kokpitinden vurulanlar dönemedi, o yüzden veride hiç yoklar. Zırh, deliklerin <b>olmadığı</b> yere konmalı.', '<b>Naive conclusion:</b> "The holes are on the wings and fuselage, so armour those."<br><br><b>Correct conclusion:</b> These are the planes that <i>made it back</i>. A plane hit in the wing can return. Planes hit in the engine or cockpit didn\'t come back, so they\'re missing from the data. The armour belongs where the holes <b>aren\'t</b>.')}</div></div></div>`;
};

FIGS.berkson = el => {
  let sd = 19; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, z = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd());
  const P = Array.from({ length: 400 }, () => [5 + 1.6 * z(), 5 + 1.6 * z()]), sel = d => d[0] + d[1] > 12.2;
  const cor = ps => { const n = ps.length, mx = ps.reduce((s, d) => s + d[0], 0) / n, my = ps.reduce((s, d) => s + d[1], 0) / n; let a = 0, b = 0, c = 0; ps.forEach(([x, y]) => { a += (x - mx) * (y - my); b += (x - mx) ** 2; c += (y - my) ** 2; }); return a / Math.sqrt(b * c); };
  const panel = (ps, t, hl) => { const W = 260, X = v => 30 + (v - 0) / 10 * (W - 40), Y = v => 210 - v / 10 * 180; return `<svg viewBox="0 0 ${W} 250" style="width:100%;max-width:280px"><text x="${W / 2}" y="16" text-anchor="middle" font-size="13" font-weight="700" style="fill:var(--ink)">${t}</text><rect x="30" y="30" width="${W - 40}" height="180" fill="none" stroke="var(--line)"/>${hl ? `<line x1="${X(2.2)}" x2="${X(10)}" y1="${Y(10)}" y2="${Y(2.2)}" stroke="#e0115f" stroke-dasharray="5 3"/>` : ''}${ps.map(d => `<circle cx="${X(d[0]).toFixed(1)}" cy="${Y(d[1]).toFixed(1)}" r="2.8" fill="${sel(d) ? '#e0115f' : 'var(--h0)'}" fill-opacity="${hl && !sel(d) ? .15 : .6}"/>`).join('')}<text x="${W / 2}" y="228" text-anchor="middle" font-size="11" style="fill:var(--mute)">${L('yetenek', 'talent')} →</text><text x="14" y="120" transform="rotate(-90,14,120)" text-anchor="middle" font-size="11" style="fill:var(--mute)">${L('görünüş', 'looks')} →</text><text x="${W / 2}" y="245" text-anchor="middle" font-size="12" style="fill:var(--ink)">r = ${fmt(cor(ps), 2)} (n=${ps.length})</text></svg>`; };
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('Berkson paradoksu: seçilim sahte bir ilişki yaratır', 'Berkson\'s paradox: selection creates a fake relationship')}</h3>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:8px;justify-items:center">${panel(P, L('Bütün oyuncu adayları', 'All aspiring actors'), true)}${panel(P.filter(sel), L('Sadece rol alanlar', 'Only those who got roles'), false)}</div>
<p class="note">${L('Yetenek ve görünüş bütün adaylarda bağımsız (r ≈ 0). Yapımcılar ikisinin toplamı yüksek olanları seçiyor (pembe çizginin üstü). Sadece seçilenlere bakınca güçlü bir negatif ilişki çıkıyor: "yakışıklı oyuncular daha yeteneksiz". İlişkiyi seçim süreci yarattı.', 'Talent and looks are independent among all candidates (r ≈ 0). Producers pick those whose sum is high (above the pink line). Looking only at the selected ones, a strong negative relationship appears: "good-looking actors are less talented". The selection process created the relationship.')}</p></div>`;
};

FIGS.regmean = el => {
  let sd = 29; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, z = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd());
  const P = Array.from({ length: 300 }, () => { const s = 60 + 10 * z(); return [s + 8 * z(), s + 8 * z()]; });
  const t1 = P.map(d => d[0]).sort((a, b) => a - b), cut = t1[Math.floor(0.9 * P.length)], lo = t1[Math.floor(0.1 * P.length)];
  const top = P.filter(d => d[0] >= cut), bot = P.filter(d => d[0] <= lo), m = a => a.reduce((s, v) => s + v, 0) / a.length;
  const W = 360, H = 300, X = v => 40 + (v - 20) / 80 * (W - 60), Y = v => 260 - (v - 20) / 80 * 240;
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('Regression to the mean: ilk sınavın en iyileri ikincide neden düşer?', 'Regression to the mean: why do the best on the first test drop on the second?')}</h3>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px;align-items:center"><svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:400px"><rect x="40" y="20" width="${W - 60}" height="240" fill="none" stroke="var(--line)"/><line x1="${X(20)}" x2="${X(100)}" y1="${Y(20)}" y2="${Y(100)}" stroke="var(--mute)" stroke-dasharray="4 3"/>${[20, 40, 60, 80, 100].map(t => `<text x="${X(t)}" y="276" text-anchor="middle" font-size="11" style="fill:var(--mute)">${t}</text><text x="34" y="${Y(t) + 4}" text-anchor="end" font-size="11" style="fill:var(--mute)">${t}</text>`).join('')}${P.map(d => `<circle cx="${X(d[0]).toFixed(1)}" cy="${Y(d[1]).toFixed(1)}" r="2.8" fill="${d[0] >= cut ? '#e0115f' : d[0] <= lo ? 'var(--ok)' : 'var(--h0)'}" fill-opacity="${d[0] >= cut || d[0] <= lo ? .85 : .25}"/>`).join('')}<text x="${W / 2 + 10}" y="294" text-anchor="middle" font-size="11" style="fill:var(--ink)">${L('1. sınav', 'test 1')}</text><text x="12" y="140" transform="rotate(-90,12,140)" text-anchor="middle" font-size="11" style="fill:var(--ink)">${L('2. sınav', 'test 2')}</text></svg>
<div style="font-size:14px;line-height:1.6">${L(`300 öğrenci, aynı zorlukta iki sınav. Not = gerçek bilgi + o günün şansı.<br><b style="color:#e0115f">1. sınavın en iyi %10'u:</b> ort. ${fmt(m(top.map(d => d[0])), 1)} → 2. sınavda ${fmt(m(top.map(d => d[1])), 1)}<br><b style="color:var(--ok)">1. sınavın en kötü %10'u:</b> ort. ${fmt(m(bot.map(d => d[0])), 1)} → 2. sınavda ${fmt(m(bot.map(d => d[1])), 1)}<br><br>Kimse bir şey yapmadı. En iyiler kısmen şanslı oldukları için en iyiydi; şans tekrar etmiyor. Kötülere "ek ders" verseydik, iyileşmeyi derse bağlamak çok kolay olurdu.`, `300 students, two tests of the same difficulty. Score = real knowledge + that day's luck.<br><b style="color:#e0115f">Top 10% on test 1:</b> avg ${fmt(m(top.map(d => d[0])), 1)} → ${fmt(m(top.map(d => d[1])), 1)} on test 2<br><b style="color:var(--ok)">Bottom 10% on test 1:</b> avg ${fmt(m(bot.map(d => d[0])), 1)} → ${fmt(m(bot.map(d => d[1])), 1)} on test 2<br><br>Nobody did anything. The best were partly best because they were lucky, and luck doesn't repeat. Had we given the weakest "extra lessons", it would have been very easy to credit the improvement to the lessons.`)}</div></div></div>`;
};

FIGS.baserate = el => {
  const N = 1000, sick = 10, tp = 9, fp = 50;
  let g = ''; for (let i = 0; i < N; i++) { const x = 8 + (i % 50) * 11, y = 8 + Math.floor(i / 50) * 11; const c = i < tp ? '#e0115f' : i < sick ? '#f9a8c4' : i < sick + fp ? 'var(--h0)' : '#e2e8f0'; g += `<rect x="${x}" y="${y}" width="9" height="9" rx="2" fill="${c}"/>`; }
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('Base rate: 1.000 kişide "iyi" bir test', 'Base rate: a "good" test on 1,000 people')}</h3>
<svg viewBox="0 0 560 232" style="width:100%;max-width:600px;display:block;margin:auto">${g}</svg>
<div style="display:flex;flex-wrap:wrap;gap:6px 18px;font-size:13px;margin-top:6px"><span><b style="color:#e0115f">■</b> ${L('hasta, test pozitif', 'sick, test positive')}: ${tp}</span><span><b style="color:#f9a8c4">■</b> ${L('hasta, test negatif', 'sick, test negative')}: ${sick - tp}</span><span><b style="color:var(--h0)">■</b> ${L('sağlıklı, test pozitif (yanlış alarm)', 'healthy, test positive (false alarm)')}: ${fp}</span><span><b style="color:#94a3b8">■</b> ${L('sağlıklı, test negatif', 'healthy, test negative')}: ${N - sick - fp}</span></div>
<p class="note">${L(`Hastalık %1 sıklıkta; test hastaların %90'ını yakalıyor, sağlıklıların %5'ine yanlışlıkla pozitif diyor. Pozitif çıkan ${tp + fp} kişinin sadece ${tp}'u gerçekten hasta: <b>%${fmt(100 * tp / (tp + fp), 0)}</b>. Sağlıklı insanlar o kadar çok ki, küçük bir yanlış alarm oranı bile gerçek vakaları gölgede bırakıyor.`, `The disease affects 1%; the test catches 90% of the sick and wrongly flags 5% of the healthy. Of the ${tp + fp} people who test positive, only ${tp} are actually sick: <b>${fmt(100 * tp / (tp + fp), 0)}%</b>. There are so many healthy people that even a small false-alarm rate swamps the real cases.`)}</p></div>`;
};

SIMS.sampdesign = {
  get title() { return L('Dört sampling yöntemi, aynı şehir: hangisi daha isabetli?', 'Four sampling methods, one city: which one is most precise?'); },
  mount(el) {
    const p = 'd' + (uid++) + '_';
    let sd = 53; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, z = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd());
    const GW = 50, GH = 40, N = GW * GH;
    const stratum = x => x < 17 ? 0 : x < 35 ? 1 : 2, SBASE = [18, 32, 60];
    const ceff = Array.from({ length: 80 }, () => z());
    const cl = (x, y) => Math.floor(y / 5) * 10 + Math.floor(x / 5);
    const H = []; for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) H.push({ x, y, s: stratum(x), c: cl(x, y), v: Math.max(5, SBASE[stratum(x)] * Math.exp(0.18 * ceff[cl(x, y)] + 0.25 * z())) });
    const mu = H.reduce((a, h) => a + h.v, 0) / N, SS = [0, 1, 2].map(s => H.filter(h => h.s === s)), CL = Array.from({ length: 80 }, (_, c) => H.filter(h => h.c === c));
    const pickK = (arr, k) => { const a = arr.slice(); for (let i = 0; i < k; i++) { const j = i + Math.floor(rnd() * (a.length - i)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, k); };
    const M = {
      srs: n => pickK(H, n),
      str: n => SS.flatMap(g => pickK(g, Math.round(n * g.length / N))),
      clu: n => pickK(CL, Math.max(1, Math.round(n / 25))).flat(),
      sys: n => { const k = N / n, st = rnd() * k; return Array.from({ length: n }, (_, i) => H[Math.floor(st + i * k)]); }
    };
    const NM = { srs: L('Simple random', 'Simple random'), str: L('Stratified (bölgeye göre)', 'Stratified (by district)'), clu: L('Cluster (mahalle seç, hepsini al)', 'Cluster (pick blocks, take all)'), sys: L('Systematic (her k.\'sı)', 'Systematic (every k-th)') };
    const COL = { srs: 'var(--h0)', str: 'var(--ok)', clu: '#e0115f', sys: '#f59e0b' };
    const C = [{ id: 'm', label: L('haritada gösterilen yöntem', 'method shown on the map'), opts: Object.keys(M).map(k => [k, NM[k]]), val: 'srs' }, { id: 'n', label: L('örneklem büyüklüğü n', 'sample size n'), opts: [['50', '50'], ['100', '100'], ['200', '200']], val: '100' }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('2.000 hanelik bir şehir, 80 mahalle (5×5 bloklar), 3 bölge: batı düşük, orta orta, doğu yüksek gelirli. Amaç ortalama hane gelirini (bin TL) tahmin etmek. Haritada seçilen haneler siyah çerçeveli. Altta: her yöntemle 400 kez örneklem çekilince tahminlerin nasıl dağıldığı.', 'A city of 2,000 households, 80 blocks (5×5), 3 districts: west low, middle medium, east high income. The goal is to estimate the mean household income (thousand TL). On the map, sampled households have a black outline. Below: how the estimates spread when each method draws 400 samples.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div class="btns"><button class="p" data-a="new">${L('Yeni örneklem çek', 'Draw a new sample')}</button></div>
<svg data-k="map" style="width:100%;display:block"></svg><div class="kp"><div class="a"><b data-k="est"></b><span>${L('bu örneklemin tahmini', 'this sample\'s estimate')}</span></div><div><b>${fmt(mu, 1)}</b><span>${L('gerçek ortalama (μ)', 'true mean (μ)')}</span></div></div>
<svg class="ch" data-k="g"></svg><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`);
    const vmin = 8, vmax = 90, colr = v => { const t = Math.max(0, Math.min(1, Math.log(v / vmin) / Math.log(vmax / vmin))); return `hsl(${215 - t * 190},${55 + t * 20}%,${88 - t * 45}%)`; };
    let cache = {}, cur = null;
    const sims = n => { if (cache[n]) return cache[n]; const R = {}; Object.keys(M).forEach(k => { R[k] = Array.from({ length: 400 }, () => { const s = M[k](n); return s.reduce((a, h) => a + h.v, 0) / s.length; }); }); return cache[n] = R; };
    const est = s => s.reduce((a, h) => a + h.v, 0) / s.length;
    const drawMap = (m, n) => {
      const svg = q('map'), W = Math.max(300, svg.clientWidth || 600), cs = Math.min(8, (W - 10) / GW), HH = cs * GH + 22; svg.setAttribute('viewBox', `0 0 ${W} ${HH}`); svg.style.height = HH + 'px';
      const ox = (W - cs * GW) / 2, sel = new Set(M[m](n));
      let g = H.map(h => `<rect x="${(ox + h.x * cs).toFixed(1)}" y="${(h.y * cs).toFixed(1)}" width="${cs.toFixed(1)}" height="${cs.toFixed(1)}" fill="${colr(h.v)}"/>`).join('');
      for (let i = 0; i <= 10; i++) g += `<line x1="${ox + i * 5 * cs}" x2="${ox + i * 5 * cs}" y1="0" y2="${GH * cs}" stroke="#fff" stroke-width="1.2"/>`; for (let j = 0; j <= 8; j++) g += `<line x1="${ox}" x2="${ox + GW * cs}" y1="${j * 5 * cs}" y2="${j * 5 * cs}" stroke="#fff" stroke-width="1.2"/>`;
      [17, 35].forEach(x => g += `<line x1="${ox + x * cs}" x2="${ox + x * cs}" y1="0" y2="${GH * cs}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="5 3"/>`);
      g += [...sel].map(h => `<rect x="${(ox + h.x * cs + 1).toFixed(1)}" y="${(h.y * cs + 1).toFixed(1)}" width="${(cs - 2).toFixed(1)}" height="${(cs - 2).toFixed(1)}" fill="none" stroke="#111" stroke-width="1.6"/>`).join('');
      [[8.5, L('batı', 'west')], [26, L('orta', 'middle')], [42.5, L('doğu', 'east')]].forEach(([x, t]) => g += `<text x="${ox + x * cs}" y="${GH * cs + 15}" text-anchor="middle" font-size="12" style="fill:var(--ink)">${t}</text>`);
      svg.innerHTML = g; q('est').textContent = fmt(est([...sel]), 1);
    };
    const draw = v => {
      const n = +v.n, R = sims(n), all = Object.values(R).flat(), lo = Math.min(...all), hi = Math.max(...all);
      const svg = q('g'), W = Math.max(300, svg.clientWidth || 600), keys = Object.keys(M), HH = 40 + keys.length * 62; svg.setAttribute('viewBox', `0 0 ${W} ${HH}`); svg.style.height = HH + 'px';
      const L0 = Math.min(190, W * 0.34), X = t => L0 + (t - lo) / (hi - lo) * (W - L0 - 14), B = 40, bw = (hi - lo) / B;
      let g = `<line x1="${X(mu)}" x2="${X(mu)}" y1="6" y2="${HH - 22}" stroke="var(--ink)" stroke-width="2"/><text x="${X(mu)}" y="${HH - 6}" text-anchor="middle" font-size="11" style="fill:var(--ink)">μ = ${fmt(mu, 1)}</text>`;
      const se = {};
      keys.forEach((k, i) => { const a = R[k], m = a.reduce((s, x) => s + x, 0) / a.length; se[k] = Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); const c = Array(B).fill(0); a.forEach(x => c[Math.min(B - 1, Math.floor((x - lo) / bw))]++); const cm = Math.max(...c), y0 = 10 + i * 62 + 50;
        g += `<text x="${L0 - 8}" y="${y0 - 26}" text-anchor="end" font-size="12" font-weight="${k === v.m ? 700 : 400}" style="fill:${COL[k]}">${NM[k]}</text><text x="${L0 - 8}" y="${y0 - 10}" text-anchor="end" font-size="11" style="fill:var(--mute)">SE = ${fmt(se[k], 2)}</text>` + c.map((h, j) => `<rect x="${X(lo + j * bw) + 0.4}" y="${y0 - h / cm * 44}" width="${Math.max(0.8, X(lo + (j + 1) * bw) - X(lo + j * bw) - 0.8)}" height="${h / cm * 44}" fill="${COL[k]}" fill-opacity="${k === v.m ? .8 : .45}"/>`).join('') + `<line x1="${L0}" x2="${W - 14}" y1="${y0}" y2="${y0}" stroke="var(--line)"/>`; });
      svg.innerHTML = g;
      q('t').innerHTML = L(`n = ${n} için 400 tekrar. Hepsi ortalamada doğru yere (μ) nişan alıyor (unbiased), ama yayılımları farklı. <b>Stratified</b> en dar (SE ${fmt(se.str, 2)}): bölgeler arasındaki büyük fark şansa bırakılmıyor. <b>Cluster</b> en geniş (SE ${fmt(se.clu, 2)}): aynı mahalledeki haneler birbirine benziyor, yani ${Math.round(n / 25)} mahalle aslında ${n} bağımsız hane kadar bilgi taşımıyor. Ama cluster sahada en ucuz yöntem: anketör sadece ${Math.round(n / 25)} mahalleye gidiyor. <b>Systematic</b> (SE ${fmt(se.sys, 2)}) burada SRS'ten bile kötü: liste satır satır sıralı ve adım (k = ${2000 / n}) satır uzunluğuyla (50) çakışıyor, yani örneklem hep aynı birkaç sütuna, yani aynı bölgelere düşüyor. Periyodiklik tuzağı!`, `400 repeats with n = ${n}. They all aim at the right place on average (unbiased), but they spread differently. <b>Stratified</b> is the narrowest (SE ${fmt(se.str, 2)}): the big difference between districts isn't left to chance. <b>Cluster</b> is the widest (SE ${fmt(se.clu, 2)}): households in the same block are alike, so ${Math.round(n / 25)} blocks carry much less information than ${n} independent households. But cluster sampling is the cheapest in the field: the interviewer visits only ${Math.round(n / 25)} blocks. <b>Systematic</b> (SE ${fmt(se.sys, 2)}) is even worse than SRS here: the list is ordered row by row and the step (k = ${2000 / n}) lines up with the row length (50), so the sample always falls on the same few columns, i.e. the same districts. The periodicity trap!`);
    };
    let last = null;
    wire(el.querySelector('.ctl'), C, p, v => { last = v; drawMap(v.m, +v.n); draw(v); });
    el.querySelector('[data-a=new]').addEventListener('click', () => last && drawMap(last.m, +last.n));
  }
};

SIMS.cltlab = {
  get title() { return L('Central Limit Theorem: çarpık bir dünyadan çan eğrisi çıkarmak', 'Central Limit Theorem: a bell curve out of a skewed world'); },
  mount(el) {
    const p = 'l' + (uid++) + '_';
    const POP = {
      exp: [L('Bekleme süresi (exponential, sağa çarpık)', 'Waiting time (exponential, right-skewed)'), () => -Math.log(1 - Math.random()) * 5, 0, 30, 5, 5],
      unif: [L('Zar (1-6, uniform)', 'A die (1–6, uniform)'), () => 1 + Math.floor(Math.random() * 6), 0.5, 6.5, 3.5, Math.sqrt(35 / 12)],
      bern: [L('Tıklama (0/1, p = 0.1)', 'Click (0/1, p = 0.1)'), () => Math.random() < 0.1 ? 1 : 0, -0.5, 1.5, 0.1, Math.sqrt(0.09)],
      bi: [L('İki tepeli (kafeye giriş saati)', 'Bimodal (café arrival hour)'), () => { const u = Math.random(), z = Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random()); return u < 0.5 ? 8.5 + 0.7 * z : 13 + 0.7 * z; }, 5, 16.5, 10.75, Math.sqrt(0.49 + 2.25 ** 2)],
      logn: [L('Sepet tutarı (lognormal, çok çarpık)', 'Basket value (lognormal, very skewed)'), () => Math.exp(Math.log(200) + 1.0 * Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random())), 0, 2000, 200 * Math.exp(0.5), 200 * Math.sqrt((Math.exp(1) - 1) * Math.exp(1))]
    };
    const C = [{ id: 'd', label: L('population', 'population'), opts: Object.entries(POP).map(([k, v]) => [k, v[0]]), val: 'exp' }, { id: 'n', label: L('örneklem büyüklüğü n', 'sample size n'), min: 1, max: 100, step: 1, val: 5 }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Population\'dan n gözlemlik bir örneklem çek ve ortalamasını al. Bunu yüzlerce kez tekrarla. Alttaki histogram bu ortalamaların dağılımı (sampling distribution). Pembe eğri CLT\'nin tahmini: N(μ, σ²/n). n\'i büyüt ve population ne kadar çarpık olursa olsun çanın ortaya çıkışını izle.', 'Draw a sample of n observations from the population and take its mean. Repeat hundreds of times. The bottom histogram shows how these means are distributed (the sampling distribution). The pink curve is the CLT\'s prediction: N(μ, σ²/n). Increase n and watch the bell appear, however skewed the population is.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div class="btns"><button class="p" data-a="1">+1 ${L('örneklem', 'sample')}</button><button class="p" data-a="100">+100</button><button class="p" data-a="1000">+1000</button><button data-a="0">${L('sıfırla', 'reset')}</button></div>
<svg class="ch" data-k="pop"></svg><svg class="ch" data-k="smp"></svg><svg class="ch" data-k="g"></svg>
<div class="kp"><div><b data-k="k"></b><span>${L('çekilen örneklem', 'samples drawn')}</span></div><div class="a"><b data-k="mm"></b><span>${L('ortalamaların ortalaması (μ)', 'mean of the means (μ)')}</span></div><div class="x"><b data-k="sd"></b><span>${L('ortalamaların SD\'si · σ/√n', 'SD of the means · σ/√n')}</span></div></div>
<p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`);
    let means = [], last = [], key = null, nn = null, popS = null;
    const hist = (svg, vals, x0, x1, B, h, col, curve, xl) => {
      const w = (x1 - x0) / B, c = Array(B).fill(0); vals.forEach(v => { const i = Math.floor((v - x0) / w); if (i >= 0 && i < B) c[i]++; });
      const dens = c.map(k => vals.length ? k / vals.length / w : 0), cy = curve ? curve.map(d => d[1]) : [], ym = Math.max(1e-9, ...dens, ...cy) * 1.12;
      const F = frame(svg, { x0, x1, y0: 0, y1: ym, h, l: 40, yt: false, tf: t => fmt(t, Math.abs(x1 - x0) < 4 ? 1 : 0), xl });
      svg.innerHTML = F.ax + dens.map((d, i) => `<rect x="${F.X(x0 + i * w) + 0.4}" y="${F.Y(d)}" width="${Math.max(0.8, F.X(x0 + (i + 1) * w) - F.X(x0 + i * w) - 0.8)}" height="${F.Y(0) - F.Y(d)}" fill="${col}" fill-opacity=".6"/>`).join('') + (curve ? `<path d="${path(curve, F.X, F.Y)}" fill="none" stroke="#e0115f" stroke-width="2.5"/>` : '');
      return F;
    };
    const draw = () => {
      const [, f, x0, x1, mu, sg] = POP[key], n = nn;
      if (!popS) popS = Array.from({ length: 20000 }, f);
      let F = hist(q('pop'), popS, x0, x1, key === 'bern' ? 2 : key === 'unif' ? 6 : 60, 120, '#94a3b8', null, L('population (μ = ', 'population (μ = ') + fmt(mu, key === 'bern' ? 2 : 1) + ', σ = ' + fmt(sg, 2) + ')');
      q('pop').innerHTML += `<line x1="${F.X(mu)}" x2="${F.X(mu)}" y1="${F.T}" y2="${F.H - F.B}" stroke="var(--ink)" stroke-dasharray="4 3"/>`;
      const s2 = q('smp'), W = Math.max(300, s2.clientWidth || 600); s2.setAttribute('viewBox', `0 0 ${W} 50`); s2.style.height = '50px';
      const X = v => 40 + (v - x0) / (x1 - x0) * (W - 54), lm = last.length ? last.reduce((a, b) => a + b, 0) / last.length : null;
      s2.innerHTML = `<text x="40" y="12" font-size="11" style="fill:var(--mute)">${L('son örneklem', 'last sample')} (n = ${n})</text>` + last.map((v, i) => `<circle cx="${X(Math.min(x1, v)).toFixed(1)}" cy="${30 + ((i * 7) % 5 - 2) * 3}" r="3.5" fill="var(--h0)" fill-opacity=".6"/>`).join('') + (lm !== null ? `<line x1="${X(lm)}" x2="${X(lm)}" y1="16" y2="48" stroke="#e0115f" stroke-width="3"/><text x="${X(lm) + 5}" y="46" font-size="11" style="fill:#e0115f">x̄ = ${fmt(lm, 2)}</text>` : '');
      const se = sg / Math.sqrt(n), a = Math.max(x0, mu - 4.5 * se), b = Math.min(x1, mu + 4.5 * se);
      hist(q('g'), means, a, b, 40, 200, 'var(--h0)', curve(x => pdf((x - mu) / se) / se, a, b, 200), L('örneklem ortalamaları x̄', 'sample means x̄'));
      const k = means.length, mm = k ? means.reduce((s, v) => s + v, 0) / k : NaN, sdm = k > 1 ? Math.sqrt(means.reduce((s, v) => s + (v - mm) ** 2, 0) / (k - 1)) : NaN;
      q('k').textContent = k; q('mm').textContent = k ? fmt(mm, 3) : '–'; q('sd').textContent = (k > 1 ? fmt(sdm, 3) : '–') + ' · ' + fmt(se, 3);
      q('t').innerHTML = L(`σ/√n = ${fmt(sg, 2)}/√${n} = ${fmt(se, 3)}. ${n === 1 ? 'n = 1\'de "ortalama" tek bir gözlemdir: alttaki histogram population\'ın kendisidir.' : n < 10 && (key === 'exp' || key === 'logn' || key === 'bern') ? 'Population çarpık, n küçük: ortalamaların dağılımı hâlâ sağa çarpık. n\'i 30\'a, sonra 100\'e çıkar.' : 'Ortalamaların dağılımı pembe normal eğriye oturuyor.'} ${key === 'logn' ? 'Lognormal çok çarpık: n = 30 bile tam yetmeyebilir. "n ≥ 30" bir garanti değil.' : ''}`, `σ/√n = ${fmt(sg, 2)}/√${n} = ${fmt(se, 3)}. ${n === 1 ? 'At n = 1 the "mean" is a single observation: the bottom histogram is the population itself.' : n < 10 && (key === 'exp' || key === 'logn' || key === 'bern') ? 'The population is skewed and n is small: the means are still right-skewed. Raise n to 30, then 100.' : 'The distribution of the means sits on the pink normal curve.'} ${key === 'logn' ? 'The lognormal is very skewed: even n = 30 may not be quite enough. "n ≥ 30" is not a guarantee.' : ''}`);
    };
    const add = m => { const f = POP[key][1]; for (let j = 0; j < m; j++) { const s = Array.from({ length: nn }, f); means.push(s.reduce((a, b) => a + b, 0) / nn); last = s; } draw(); };
    wire(el.querySelector('.ctl'), C, p, v => { if (v.d !== key || v.n !== nn) { if (v.d !== key) popS = null; key = v.d; nn = v.n; means = []; last = []; add(1000); } else draw(); });
    el.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', () => { const a = +b.dataset.a; if (a === 0) { means = []; last = []; draw(); } else add(a); }));
  }
};

FIGS.lln = el => {
  let sd = 3; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const N = 2000, paths = (f, k) => Array.from({ length: k }, () => { let s = 0; return Array.from({ length: N }, (_, i) => (s += f(), s / (i + 1))); });
  const coin = paths(() => rnd() < 0.5 ? 1 : 0, 5), cau = paths(() => Math.tan(Math.PI * (rnd() - 0.5)), 5);
  const COL = ['var(--h0)', '#e0115f', 'var(--ok)', '#f59e0b', '#7c3aed'];
  const panel = (P, y0, y1, t, ref) => { const W = 320, H = 220, X = i => 36 + Math.log10(i + 1) / Math.log10(N) * (W - 46), Y = v => 30 + (y1 - Math.max(y0, Math.min(y1, v))) / (y1 - y0) * (H - 60);
    return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:360px"><text x="${W / 2}" y="16" text-anchor="middle" font-size="13" font-weight="700" style="fill:var(--ink)">${t}</text><rect x="36" y="30" width="${W - 46}" height="${H - 60}" fill="none" stroke="var(--line)"/><line x1="36" x2="${W - 10}" y1="${Y(ref)}" y2="${Y(ref)}" stroke="var(--ink)" stroke-dasharray="4 3"/>${[1, 10, 100, 1000].map(i => `<text x="${X(i - 1)}" y="${H - 16}" text-anchor="middle" font-size="10" style="fill:var(--mute)">${i}</text>`).join('')}<text x="${W / 2 + 10}" y="${H - 3}" text-anchor="middle" font-size="10" style="fill:var(--mute)">${L('deneme sayısı (log ölçek)', 'number of trials (log scale)')}</text>${[y0, ref, y1].map(v => `<text x="32" y="${Y(v) + 4}" text-anchor="end" font-size="10" style="fill:var(--mute)">${fmt(v, 1)}</text>`).join('')}${P.map((pp, k) => `<path d="M${pp.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).filter((_, i) => i < 60 || i % 6 === 0).join('L')}" fill="none" stroke="${COL[k]}" stroke-width="1.6" opacity=".85"/>`).join('')}</svg>`; };
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('Law of large numbers: koşan ortalama yerine oturur (çoğu zaman)', 'Law of large numbers: the running average settles (most of the time)')}</h3>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:8px;justify-items:center">${panel(coin, 0, 1, L('Yazı-tura: yazı oranı', 'Coin flips: share of heads'), 0.5)}${panel(cau, -3, 3, L('Cauchy: ortalaması olmayan bir dağılım', 'Cauchy: a distribution with no mean'), 0)}</div>
<p class="note">${L('Solda: beş ayrı kişi 2.000\'er kez yazı-tura atıyor. Başta oran çılgınca oynuyor, sonra hepsi 0.5\'e yaklaşıyor. Ama bu "geçmişteki fazla yazıları turalar telafi eder" demek değil (gambler\'s fallacy): fark kapanmaz, sadece çok sayıda atış içinde önemsizleşir. Sağda: Cauchy dağılımının mean\'i yoktur; ortalama asla yerine oturmaz, ara sıra gelen devasa bir değer onu yeniden fırlatır. LLN ve CLT sonlu bir mean (ve CLT için sonlu bir variance) ister.', 'Left: five people each flip a coin 2,000 times. At first the share jumps around wildly, then all of them approach 0.5. But this doesn\'t mean "tails will make up for past extra heads" (gambler\'s fallacy): the gap doesn\'t close, it just becomes negligible among many flips. Right: the Cauchy distribution has no mean; the running average never settles, an occasional huge value throws it off again. The LLN and the CLT need a finite mean (and the CLT a finite variance).')}</p></div>`;
};

SIMS.sevsse = {
  get title() { return L('Standard deviation ile standard error: biri kalır, biri küçülür', 'Standard deviation vs standard error: one stays, one shrinks'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const C = [{ id: 'n', label: L('örneklem büyüklüğü n', 'sample size n'), min: 4, max: 400, step: 1, val: 25 }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Yetişkin boyları: population mean 172 cm, SD 8 cm. Bir örneklem çek. Mavi bant ±1 SD: tek tek insanların ne kadar farklı olduğu. Pembe bant ±1 SE: örneklem ortalamasının ne kadar belirsiz olduğu. n\'i büyüt.', 'Adult heights: population mean 172 cm, SD 8 cm. Draw a sample. The blue band is ±1 SD: how different individual people are. The pink band is ±1 SE: how uncertain the sample mean is. Increase n.')}</p>
<div class="ctl" style="max-width:480px">${controls(C, p)}</div><div class="btns"><button class="p" data-a="new">${L('Yeni örneklem', 'New sample')}</button></div>
<svg class="ch" data-k="g"></svg><svg class="ch" data-k="c"></svg>
<div class="kp"><div class="a"><b data-k="sd"></b><span>${L('örneklem SD (s)', 'sample SD (s)')}</span></div><div class="x"><b data-k="se"></b><span>SE = s/√n</span></div><div><b data-k="m"></b><span>${L('örneklem ortalaması', 'sample mean')}</span></div></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`);
    const z = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
    let xs = [], n = 25;
    const draw = () => {
      const m = xs.reduce((a, b) => a + b, 0) / n, s = Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1)), se = s / Math.sqrt(n);
      const svg = q('g'), W = Math.max(300, svg.clientWidth || 600), H = 190; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px';
      const X = v => 30 + (v - 140) / 64 * (W - 50);
      let g = `<rect x="${X(m - s)}" y="20" width="${X(m + s) - X(m - s)}" height="110" fill="var(--h0)" fill-opacity=".12"/><rect x="${X(m - se)}" y="20" width="${Math.max(2, X(m + se) - X(m - se))}" height="110" fill="#e0115f" fill-opacity=".35"/>`;
      g += xs.map((v, i) => `<circle cx="${X(v).toFixed(1)}" cy="${(30 + ((i * 37) % 91)).toFixed(1)}" r="${n > 150 ? 2 : 3.2}" fill="var(--ink)" fill-opacity=".55"/>`).join('');
      g += `<line x1="${X(m)}" x2="${X(m)}" y1="14" y2="136" stroke="#e0115f" stroke-width="2.5"/><line x1="${X(172)}" x2="${X(172)}" y1="14" y2="136" stroke="var(--ink)" stroke-dasharray="4 3"/><text x="${X(172) + 4}" y="12" font-size="11" style="fill:var(--ink)">μ = 172</text>`;
      g += `<line x1="30" x2="${W - 20}" y1="150" y2="150" stroke="var(--line)"/>` + [140, 150, 160, 170, 180, 190, 200].map(t => `<text x="${X(t)}" y="166" text-anchor="middle" font-size="11" style="fill:var(--mute)">${t}</text>`).join('') + `<text x="${W - 20}" y="184" text-anchor="end" font-size="11" style="fill:var(--mute)">cm</text><text x="${X(m + s) + 4}" y="${H - 50}" font-size="11" style="fill:var(--h0)">±1 SD</text><text x="${X(m + se) + 4}" y="34" font-size="11" style="fill:#e0115f">±1 SE</text>`;
      svg.innerHTML = g;
      const F = frame(q('c'), { x0: 0, x1: 400, y0: 0, y1: 10, h: 170, l: 36, tf: t => fmt(t, 0), yf: t => fmt(t, 0), xl: 'n', yl: 'cm' });
      q('c').innerHTML = F.ax + `<path d="${path([[0, 8], [400, 8]], F.X, F.Y)}" stroke="var(--h0)" stroke-width="2.5" fill="none"/><path d="${path(curve(k => 8 / Math.sqrt(k), 1, 400, 200), F.X, F.Y)}" stroke="#e0115f" stroke-width="2.5" fill="none"/><circle cx="${F.X(n)}" cy="${F.Y(s)}" r="5" fill="var(--h0)"/><circle cx="${F.X(n)}" cy="${F.Y(se)}" r="5" fill="#e0115f"/><text x="${F.X(380)}" y="${F.Y(8) - 6}" text-anchor="end" font-size="11" style="fill:var(--h0)">SD ≈ σ = 8</text><text x="${F.X(60)}" y="${F.Y(8 / Math.sqrt(60)) - 8}" font-size="11" style="fill:#e0115f">SE = 8/√n</text>`;
      q('sd').textContent = fmt(s, 2); q('se').textContent = fmt(se, 2); q('m').textContent = fmt(m, 1);
      q('t').innerHTML = L(`n = ${n}: insanlar hâlâ ortalamadan yaklaşık ${fmt(s, 1)} cm farklı (SD n ile küçülmez, population'ın bir özelliğidir). Ama ortalamamız artık gerçek değerden tipik olarak sadece ${fmt(se, 2)} cm uzakta. n'i 4 katına çıkar, SE yarıya iner.`, `n = ${n}: people still differ from the mean by about ${fmt(s, 1)} cm (the SD doesn't shrink with n; it's a property of the population). But our mean is now typically only ${fmt(se, 2)} cm away from the true value. Multiply n by 4 and the SE halves.`);
    };
    const sample = () => { xs = Array.from({ length: n }, () => 172 + 8 * z()); draw(); };
    wire(el.querySelector('.ctl'), C, p, v => { n = v.n; sample(); });
    el.querySelector('[data-a=new]').addEventListener('click', sample);
  }
};

FIGS.errbars = el => {
  const G = [[L('Eski tasarım', 'Old design'), 41.2, 12.5, 60], [L('Yeni tasarım', 'New design'), 46.0, 13.0, 60]];
  const kinds = [['SD', g => g[2]], ['SE', g => g[2] / Math.sqrt(g[3])], [L('%95 CI', '95% CI'), g => 2.0 * g[2] / Math.sqrt(g[3])]];
  const W = 220, H = 230, Y = v => 200 - (v - 20) / 50 * 170;
  const panel = ([nm, f]) => `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:240px"><text x="${W / 2}" y="16" text-anchor="middle" font-size="13" font-weight="700" style="fill:var(--ink)">${'Error bar'} = ${nm}</text>${[20, 30, 40, 50, 60, 70].map(t => `<text x="28" y="${Y(t) + 4}" text-anchor="end" font-size="10" style="fill:var(--mute)">${t}</text><line x1="32" x2="${W - 8}" y1="${Y(t)}" y2="${Y(t)}" stroke="var(--line)" opacity=".5"/>`).join('')}${G.map((g, i) => { const x = 80 + i * 80, e = f(g); return `<line x1="${x}" x2="${x}" y1="${Y(g[1] - e)}" y2="${Y(g[1] + e)}" stroke="var(--ink)" stroke-width="2"/><line x1="${x - 8}" x2="${x + 8}" y1="${Y(g[1] - e)}" y2="${Y(g[1] - e)}" stroke="var(--ink)" stroke-width="2"/><line x1="${x - 8}" x2="${x + 8}" y1="${Y(g[1] + e)}" y2="${Y(g[1] + e)}" stroke="var(--ink)" stroke-width="2"/><circle cx="${x}" cy="${Y(g[1])}" r="6" fill="${i ? '#e0115f' : 'var(--h0)'}"/><text x="${x}" y="${H - 8}" text-anchor="middle" font-size="11" style="fill:var(--ink)">${g[0]}</text>`; }).join('')}</svg>`;
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('Aynı veri, üç farklı error bar', 'The same data, three different error bars')}</h3>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:6px;justify-items:center">${kinds.map(panel).join('')}</div>
<p class="note">${L('Bir sayfada geçirilen ortalama süre (saniye), her tasarım için 60 kullanıcı. SD bar\'ları kocaman üst üste biniyor ("fark yok" gibi), SE bar\'ları ayrık ("kesin fark" gibi). İkisi de aynı veri. Error bar\'ın ne olduğunu yazmayan bir grafik okunamaz. Grupları karşılaştırmak için %95 CI en dürüst seçim: burada hafifçe üst üste biniyorlar, fark sınırda.', 'Mean time on a page (seconds), 60 users per design. The SD bars overlap massively ("no difference"), the SE bars are separate ("a clear difference"). Both are the same data. A chart that doesn\'t say what its error bars are can\'t be read. To compare groups, a 95% CI is the most honest choice: here they overlap slightly, the difference is borderline.')}</p></div>`;
};

SIMS.mlelab = {
  get title() { return L('Maximum likelihood: veriyi en iyi açıklayan parametreyi bul', 'Maximum likelihood: find the parameter that best explains the data'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const C = [
      { id: 'm', label: L('model', 'model'), opts: [['coin', L('Yazı-tura (Bernoulli p)', 'Coin flips (Bernoulli p)')], ['pois', L('Saatlik çağrı sayısı (Poisson λ)', 'Calls per hour (Poisson λ)')]], val: 'coin' },
      { id: 'n', label: L('atış sayısı n', 'number of flips n'), min: 1, max: 50, step: 1, val: 10 },
      { id: 'k', label: L('tura sayısı k', 'number of heads k'), min: 0, max: 50, step: 1, val: 7 },
      { id: 'th', label: L('aday parametre', 'candidate parameter'), min: 1, max: 99, step: 1, val: 40 }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Veri sabit, parametre değişiyor. Aday parametreyi kaydır: her değer için "bu parametre doğru olsaydı, elimdeki veriyi görme olasılığım ne olurdu?" sorusunun cevabı likelihood. En yüksek noktayı bul: o, MLE.', 'The data is fixed, the parameter moves. Slide the candidate parameter: for each value, the likelihood answers "if this parameter were true, how probable would my data be?". Find the highest point: that is the MLE.')}</p>
<div class="ctl" style="max-width:560px">${controls(C, p)}</div><div class="btns"><button class="p" data-a="go">${L('MLE\'ye atla', 'Jump to the MLE')}</button></div>
<svg class="ch" data-k="d"></svg><svg class="ch" data-k="l"></svg><svg class="ch" data-k="g"></svg>
<div class="kp"><div class="a"><b data-k="th"></b><span>${L('aday parametre', 'candidate parameter')}</span></div><div><b data-k="L"></b><span>likelihood L</span></div><div><b data-k="ll"></b><span>log-likelihood</span></div><div class="x"><b data-k="mle"></b><span>MLE</span></div></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`);
    const calls = [3, 5, 2, 4, 6, 3, 1, 4, 5, 2, 4, 3];
    const lf = x => { let s = 0; for (let i = 2; i <= x; i++) s += Math.log(i); return s; };
    const sx = calls.reduce((a, b) => a + b, 0), slf = calls.reduce((a, b) => a + lf(b), 0);
    const sp = (v, d) => { const [m, e] = v.toExponential(d).split('e'); return [fmt(+m, d), String(+e).replace('-', '−')]; };
    const sci = v => { if (v === 0) return '0'; if (v >= 0.001) return fmt(v, 4); const [m, e] = sp(v, 2); return `${m}×10<sup>${e}</sup>`; };
    const sciS = v => { if (v === 0) return '0'; const [m, e] = sp(v, 1); return `${m}×10<tspan dy="-5" font-size="8">${e}</tspan>`; };
    let ctl;
    const draw = v => {
      const coin = v.m === 'coin';
      el.querySelector('#' + p + 'n').closest('label').style.display = coin ? '' : 'none';
      el.querySelector('#' + p + 'k').closest('label').style.display = coin ? '' : 'none';
      const n = v.n, k = Math.min(v.k, n);
      if (coin) el.querySelector('#' + p + 'ko').textContent = k;
      const th = coin ? v.th / 100 : v.th / 10;
      el.querySelector('#' + p + 'tho').textContent = coin ? 'p = ' + fmt(th, 2) : 'λ = ' + fmt(th, 1);
      const ll = coin ? (t => k * Math.log(t) + (n - k) * Math.log(1 - t)) : (t => sx * Math.log(t) - calls.length * t - slf);
      const mle = coin ? k / n : sx / calls.length;
      const a = coin ? 0.01 : 0.1, b = coin ? 0.99 : 9.9;
      // data panel
      const d = q('d'), W = Math.max(300, d.clientWidth || 600);
      if (coin) {
        const H = 30 + Math.ceil(n / 25) * 26; d.setAttribute('viewBox', `0 0 ${W} ${H}`); d.style.height = H + 'px';
        const step = Math.min(24, (W - 20) / 25);
        d.innerHTML = Array.from({ length: n }, (_, i) => { const x = 14 + (i % 25) * step, y = 22 + Math.floor(i / 25) * 26, h = i < k; return `<circle cx="${x}" cy="${y}" r="${step / 2 - 1.5}" fill="${h ? 'var(--h0)' : '#fff'}" stroke="var(--h0)" stroke-width="1.5"/><text x="${x}" y="${y + 4}" text-anchor="middle" font-size="10" style="fill:${h ? '#fff' : 'var(--h0)'}">${h ? L('T', 'H') : L('Y', 'T')}</text>`; }).join('') + `<text x="10" y="${H - 2}" font-size="11" style="fill:var(--mute)">${L(`Veri: ${n} atışta ${k} tura`, `Data: ${k} heads in ${n} flips`)}</text>`;
      } else {
        const F = frame(d, { x0: 0.5, x1: calls.length + 0.5, y0: 0, y1: 7, h: 150, l: 34, tf: t => fmt(t, 0), yf: t => fmt(t, 0), xl: L('saat', 'hour'), yl: L('çağrı', 'calls') });
        d.innerHTML = F.ax + calls.map((c, i) => `<rect x="${F.X(i + 0.7)}" y="${F.Y(c)}" width="${F.X(1.3) - F.X(0.7)}" height="${F.Y(0) - F.Y(c)}" fill="var(--h0)" fill-opacity=".75"/>`).join('') + `<line x1="${F.X(0.5)}" x2="${F.X(calls.length + 0.5)}" y1="${F.Y(th)}" y2="${F.Y(th)}" stroke="#e0115f" stroke-width="2" stroke-dasharray="5 3"/><text x="${F.X(calls.length + 0.4)}" y="${F.Y(th) - 5}" text-anchor="end" font-size="11" style="fill:#e0115f">λ = ${fmt(th, 1)}</text>`;
      }
      // likelihood
      const Lmax = Math.exp(ll(mle === 0 || mle === 1 ? Math.min(Math.max(mle, a), b) : mle));
      const Lf = t => Math.exp(ll(t));
      const F1 = frame(q('l'), { x0: 0, x1: coin ? 1 : 10, y0: 0, y1: Lmax * 1.15, h: 170, l: 60, tf: t => fmt(t, coin ? 1 : 0), yf: t => Lmax < 0.001 ? sciS(t) : fmt(t, 4), xl: coin ? 'p' : 'λ', yl: 'L' });
      q('l').innerHTML = F1.ax + `<path d="${path(curve(Lf, a, b, 300), F1.X, F1.Y)}" stroke="var(--h0)" stroke-width="2.5" fill="none"/><line x1="${F1.X(mle)}" x2="${F1.X(mle)}" y1="${F1.Y(0)}" y2="${F1.Y(Lmax * 1.1)}" stroke="#e0115f" stroke-dasharray="4 3"/><text x="${F1.X(mle) + 4}" y="${F1.Y(Lmax * 1.08)}" font-size="11" style="fill:#e0115f">MLE</text><circle cx="${F1.X(th)}" cy="${F1.Y(Lf(th))}" r="6" fill="var(--h0)" stroke="#fff" stroke-width="2"/>`;
      const lo = Math.max(ll(a), ll(b), ll(mle) - 25);
      const F2 = frame(q('g'), { x0: 0, x1: coin ? 1 : 10, y0: lo, y1: ll(mle) + 1, h: 170, l: 44, tf: t => fmt(t, coin ? 1 : 0), yf: t => fmt(t, 0), xl: coin ? 'p' : 'λ', yl: 'log L' });
      const pts = curve(ll, a, b, 300).filter(([, y]) => y >= lo);
      q('g').innerHTML = F2.ax + `<path d="${path(pts, F2.X, F2.Y)}" stroke="var(--ok)" stroke-width="2.5" fill="none"/><line x1="${F2.X(mle)}" x2="${F2.X(mle)}" y1="${F2.Y(lo)}" y2="${F2.Y(ll(mle) + 0.6)}" stroke="#e0115f" stroke-dasharray="4 3"/>${ll(th) >= lo ? `<circle cx="${F2.X(th)}" cy="${F2.Y(ll(th))}" r="6" fill="var(--ok)" stroke="#fff" stroke-width="2"/>` : ''}`;
      q('th').textContent = coin ? fmt(th, 2) : fmt(th, 1); q('L').innerHTML = sci(Lf(th)); q('ll').textContent = fmt(ll(th), 2); q('mle').textContent = coin ? fmt(mle, 2) : fmt(mle, 2);
      const ratio = Lf(th) / Lmax;
      q('t').innerHTML = coin
        ? L(`MLE = k / n = ${k}/${n} = <b>${fmt(mle, 2)}</b>: gözlenen tura oranı. Şu anki aday p = ${fmt(th, 2)}, veriyi MLE'ye göre ${ratio > 0.999 ? 'aynı derecede' : fmt(1 / ratio, ratio < 0.01 ? 0 : 1) + ' kat daha az'} olası kılıyor. Likelihood sayıları çok küçük (çarpımlar), bu yüzden pratikte log-likelihood kullanılır: aynı noktada en yüksektir, ama toplam olduğu için hesaplaması kolay ve sayısal olarak güvenlidir. n'i büyütüp oranı sabit tut: tepe daralır, tahmin daha kesinleşir.`, `MLE = k / n = ${k}/${n} = <b>${fmt(mle, 2)}</b>: the observed share of heads. The current candidate p = ${fmt(th, 2)} makes the data ${ratio > 0.999 ? 'just as' : fmt(1 / ratio, ratio < 0.01 ? 0 : 1) + ' times less'} probable than the MLE does. Likelihood values are tiny (they are products), so in practice we use the log-likelihood: it peaks at the same place, but it's a sum, easy to compute and numerically safe. Increase n while keeping the ratio: the peak gets narrower and the estimate more precise.`)
        : L(`12 saatte toplam ${sx} çağrı. Poisson için MLE = örneklem ortalaması = ${sx}/12 = <b>${fmt(mle, 2)}</b>. Aday λ = ${fmt(th, 1)} veriyi MLE'ye göre ${ratio > 0.999 ? 'aynı derecede' : fmt(1 / ratio, ratio < 0.01 ? 0 : 1) + ' kat daha az'} olası kılıyor. Pembe çizgiyi bar'ların "ortasına" getirdiğinde likelihood en yüksek olur.`, `${sx} calls in 12 hours. For a Poisson, the MLE = the sample mean = ${sx}/12 = <b>${fmt(mle, 2)}</b>. Candidate λ = ${fmt(th, 1)} makes the data ${ratio > 0.999 ? 'just as' : fmt(1 / ratio, ratio < 0.01 ? 0 : 1) + ' times less'} probable than the MLE does. The likelihood is highest when the pink line sits in the "middle" of the bars.`);
    };
    ctl = wire(el.querySelector('.ctl'), C, p, draw);
    el.querySelector('[data-a=go]').addEventListener('click', () => { const v = ctl.read(); const coin = v.m === 'coin'; ctl.set('th', coin ? Math.min(99, Math.max(1, Math.round(100 * Math.min(v.k, v.n) / v.n))) : Math.round(10 * sx / calls.length)); });
  }
};

FIGS.estrace = el => {
  const p = 'v' + (uid++) + '_';
  const C = [{ id: 'm', label: L('ne tahmin ediliyor', 'what is estimated'), opts: [['var', L('Variance σ² = 4: ÷n ile ÷(n−1)', 'Variance σ² = 4: ÷n vs ÷(n−1)')], ['ctr', L('Merkez μ = 50: mean ile median', 'Center μ = 50: mean vs median')]], val: 'var' },
    { id: 'n', label: L('örneklem büyüklüğü n', 'sample size n'), min: 2, max: 60, step: 1, val: 5 }];
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('İki estimator yarışıyor: 3.000 örneklem', 'Two estimators race: 3,000 samples')}</h3>
<p class="lead">${L('Aynı population\'dan 3.000 kez n büyüklüğünde örneklem çekiyoruz ve her birinde iki farklı estimator hesaplıyoruz. Histogram, estimator\'ın "nereye düştüğünü" gösteriyor; siyah çizgi gerçek değer.', 'We draw 3,000 samples of size n from the same population and compute two different estimators on each. The histogram shows where each estimator "lands"; the black line is the true value.')}</p>
<div class="ctl" style="max-width:520px">${controls(C, p)}</div><svg class="ch" data-k="h"></svg>
<div class="kp" data-k="kp"></div><p class="note" data-k="t"></p></div>`;
  const q = k => el.querySelector(`[data-k=${k}]`);
  wire(el.querySelector('.ctl'), C, p, v => {
    let sd = 12345; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const z = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd());
    const n = v.n, isV = v.m === 'var', truth = isV ? 4 : 50, A = [], B = [];
    for (let r = 0; r < 3000; r++) {
      const xs = Array.from({ length: n }, () => isV ? 2 * z() : 50 + 10 * z());
      const m = xs.reduce((a, b) => a + b, 0) / n;
      if (isV) { const ss = xs.reduce((a, b) => a + (b - m) ** 2, 0); A.push(ss / n); B.push(ss / (n - 1)); }
      else { const s = xs.slice().sort((a, b) => a - b); A.push(n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2); B.push(m); }
    }
    const st = a => { const m = a.reduce((x, y) => x + y, 0) / a.length, va = a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length; return { m, sd: Math.sqrt(va), mse: va + (m - truth) ** 2 }; };
    const sa = st(A), sb = st(B);
    const x0 = isV ? 0 : 50 - 4.5 * 10 / Math.sqrt(n) * 1.3, x1 = isV ? Math.max(8, 4 * (1 + 3.2 * Math.sqrt(2 / (n - 1)))) : 50 + 4.5 * 10 / Math.sqrt(n) * 1.3, nb = 40, bw = (x1 - x0) / nb;
    const hist = a => { const h = new Array(nb).fill(0); a.forEach(x => { const i = Math.floor((x - x0) / bw); if (i >= 0 && i < nb) h[i]++; }); return h; };
    const ha = hist(A), hb = hist(B), ym = Math.max(...ha, ...hb) * 1.1;
    const F = frame(q('h'), { x0, x1, y0: 0, y1: ym, h: 220, l: 40, tf: t => fmt(t, isV ? 0 : 0), yf: t => fmt(t, 0), xl: isV ? L('tahmin edilen σ²', 'estimated σ²') : L('tahmin edilen merkez', 'estimated center'), yl: L('sayı', 'count') });
    const bars = (h, c) => h.map((y, i) => `<rect x="${F.X(x0 + i * bw)}" y="${F.Y(y)}" width="${Math.max(1, F.X(x0 + bw) - F.X(x0) - 1)}" height="${F.Y(0) - F.Y(y)}" fill="${c}" fill-opacity=".45"/>`).join('');
    const nA = isV ? L('÷n', '÷n') : 'median', nB = isV ? '÷(n−1)' : 'mean';
    q('h').innerHTML = F.ax + bars(ha, '#e0115f') + bars(hb, 'var(--h0)') + `<line x1="${F.X(truth)}" x2="${F.X(truth)}" y1="${F.Y(0)}" y2="${F.Y(ym)}" stroke="var(--ink)" stroke-width="2"/><line x1="${F.X(sa.m)}" x2="${F.X(sa.m)}" y1="${F.Y(0)}" y2="${F.Y(ym)}" stroke="#e0115f" stroke-width="2" stroke-dasharray="5 3"/><line x1="${F.X(sb.m)}" x2="${F.X(sb.m)}" y1="${F.Y(0)}" y2="${F.Y(ym)}" stroke="var(--h0)" stroke-width="2" stroke-dasharray="5 3"/><text x="${F.X(x1) - 4}" y="${F.Y(ym) + 14}" text-anchor="end" font-size="12" style="fill:#e0115f">■ ${nA}</text><text x="${F.X(x1) - 4}" y="${F.Y(ym) + 30}" text-anchor="end" font-size="12" style="fill:var(--h0)">■ ${nB}</text>`;
    q('kp').innerHTML = `<div class="x"><b>${fmt(sa.m, 2)}</b><span>${L('ortalama tahmin', 'average estimate')}, ${nA}</span></div><div class="a"><b>${fmt(sb.m, 2)}</b><span>${L('ortalama tahmin', 'average estimate')}, ${nB}</span></div><div class="x"><b>${fmt(sa.mse, isV ? 2 : 2)}</b><span>MSE, ${nA}</span></div><div class="a"><b>${fmt(sb.mse, 2)}</b><span>MSE, ${nB}</span></div>`;
    q('t').innerHTML = isV
      ? L(`÷n ile hesaplanan variance ortalamada ${fmt(sa.m, 2)} çıkıyor, gerçek değer 4: sistematik olarak küçük, yani <b>biased</b> (beklenen değeri (n−1)/n × 4 = ${fmt(4 * (n - 1) / n, 2)}). ÷(n−1) ortalamada ${fmt(sb.m, 2)}: <b>unbiased</b>. n'i büyüt: iki histogram da daralır ve 4'e yaklaşır, ikisi de <b>consistent</b>. Küçük n'de ÷n'in MSE'si (${fmt(sa.mse, 2)}) ÷(n−1)'inkinden (${fmt(sb.mse, 2)}) daha küçük olabilir: biraz bias, daha az variance. Bias-variance trade-off'un ilk görüldüğü yer burası.`, `The variance computed with ÷n averages ${fmt(sa.m, 2)} while the truth is 4: systematically too small, i.e. <b>biased</b> (its expected value is (n−1)/n × 4 = ${fmt(4 * (n - 1) / n, 2)}). ÷(n−1) averages ${fmt(sb.m, 2)}: <b>unbiased</b>. Increase n: both histograms narrow toward 4, both are <b>consistent</b>. At small n the MSE of ÷n (${fmt(sa.mse, 2)}) can be smaller than that of ÷(n−1) (${fmt(sb.mse, 2)}): a little bias, less variance. This is the first place the bias-variance trade-off shows up.`)
      : L(`Normal bir population'da hem mean hem median unbiased (ikisi de ortalamada ~50). Ama median'ın histogramı daha geniş: SD ${fmt(sa.sd, 2)}, mean'inki ${fmt(sb.sd, 2)}. Mean daha <b>efficient</b>: aynı veriyle daha kesin. Büyük n'de oran yaklaşık π/2 ≈ 1,57'ye gider (variance olarak): median, mean'in kesinliğine ulaşmak için ~%57 daha fazla veriye ihtiyaç duyar. Ama outlier'lı veride tablo tersine döner (robustness).`, `In a normal population both the mean and the median are unbiased (both average ~50). But the median's histogram is wider: SD ${fmt(sa.sd, 2)} vs ${fmt(sb.sd, 2)} for the mean. The mean is more <b>efficient</b>: more precise from the same data. For large n the variance ratio approaches π/2 ≈ 1.57: the median needs ~57% more data to match the mean's precision. With outliers in the data the picture flips (robustness).`);
  });
};

FIGS.dartboard = el => {
  let sd = 777; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const z = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd());
  const cases = [[L('Düşük bias, düşük variance', 'Low bias, low variance'), 0, 0, 6, L('İdeal', 'Ideal')], [L('Düşük bias, yüksek variance', 'Low bias, high variance'), 0, 0, 22, L('Ortalamada doğru, tek tek dağınık', 'Right on average, scattered')], [L('Yüksek bias, düşük variance', 'High bias, low variance'), 30, -22, 6, L('Tutarlı ama hep aynı yere yanlış', 'Consistent but always off')], [L('Yüksek bias, yüksek variance', 'High bias, high variance'), 30, -22, 22, L('En kötüsü', 'Worst')]];
  const t = ([nm, bx, by, s, sub]) => { const c = 100; let g = `<svg viewBox="0 0 200 236" style="width:100%;max-width:210px">` + [90, 66, 42, 18].map((r, i) => `<circle cx="${c}" cy="${c}" r="${r}" fill="${i % 2 ? '#fff' : 'var(--soft)'}" stroke="var(--line)"/>`).join('') + `<circle cx="${c}" cy="${c}" r="4" fill="var(--ink)"/>`;
    for (let i = 0; i < 14; i++) g += `<circle cx="${(c + bx + s * z()).toFixed(1)}" cy="${(c + by + s * z()).toFixed(1)}" r="4" fill="#e0115f" fill-opacity=".8"/>`;
    return g + `<text x="100" y="212" text-anchor="middle" font-size="12" font-weight="700" style="fill:var(--ink)">${nm}</text><text x="100" y="228" text-anchor="middle" font-size="11" style="fill:var(--mute)">${sub}</text></svg>`; };
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('Bias ve variance: dart tahtası', 'Bias and variance: the dartboard')}</h3>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:6px;justify-items:center">${cases.map(t).join('')}</div>
<p class="note">${L('Merkez gerçek parametre, her pembe nokta farklı bir örneklemden çıkan bir tahmin. Bias: noktaların ortalamasının merkezden uzaklığı. Variance: noktaların birbirinden ne kadar dağınık olduğu. MSE = bias² + variance, ikisini birden ölçer.', 'The center is the true parameter; each pink dot is an estimate from a different sample. Bias: how far the average of the dots is from the center. Variance: how scattered the dots are. MSE = bias² + variance measures both.')}</p></div>`;
};

const tPdf = (x, nu) => Math.exp(lgamma((nu + 1) / 2) - lgamma(nu / 2) - 0.5 * Math.log(nu * Math.PI) - (nu + 1) / 2 * Math.log(1 + x * x / nu));
const tCdf = (x, nu) => { if (x < 0) return 1 - tCdf(-x, nu); const m = 400, h = x / m; let s = tPdf(0, nu) + tPdf(x, nu); for (let i = 1; i < m; i++) s += (i % 2 ? 4 : 2) * tPdf(i * h, nu); return 0.5 + s * h / 3; };
const tQ = (p, nu) => { let a = 0, b = 1; while (tCdf(b, nu) < p) b *= 2; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (tCdf(m, nu) < p) a = m; else b = m; } return (a + b) / 2; };

SIMS.cicover = {
  get title() { return L('Confidence interval\'ları yakala: 100 örneklem, 100 aralık', 'Catch the confidence intervals: 100 samples, 100 intervals'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const C = [
      { id: 'n', label: L('örneklem büyüklüğü n', 'sample size n'), min: 3, max: 100, step: 1, val: 8 },
      { id: 'lv', label: L('güven düzeyi', 'confidence level'), opts: ['80', '90', '95', '99'].map(x => [x, L('%' + x, x + '%')]), val: '95' },
      { id: 'me', label: L('yöntem', 'method'), opts: [['t', L('s ve t değeri (doğru)', 's and the t value (correct)')], ['zs', L('s ve z değeri (küçük n\'de yanlış)', 's and the z value (wrong at small n)')], ['zk', L('σ biliniyor, z değeri', 'σ known, z value')]], val: 't' },
      { id: 'po', label: 'population', opts: [['norm', L('Normal (μ = 50, σ = 10)', 'Normal (μ = 50, σ = 10)')], ['exp', L('Çok çarpık (exponential, μ = 50)', 'Very skewed (exponential, μ = 50)')]], val: 'norm' }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Gerçek μ = 50 (siyah çizgi), normalde bilinmez. Her satır bir örneklem ve ondan kurulan bir confidence interval. Mavi: μ\'yü yakaladı. Pembe: kaçırdı. Uzun vadede yakalama oranı güven düzeyine eşit olmalı. Yöntemi ve n\'i değiştir, ne zaman tutmadığına bak.', 'The true μ = 50 (black line), normally unknown. Each row is one sample and the confidence interval built from it. Blue: it caught μ. Pink: it missed. In the long run the catch rate should equal the confidence level. Change the method and n, and see when it fails.')}</p>
<div class="ctl" style="max-width:560px">${controls(C, p)}</div>
<div class="btns"><button class="p" data-a="1">${L('+1 aralık', '+1 interval')}</button><button class="p" data-a="100">${L('+100 aralık', '+100 intervals')}</button><button class="p" data-a="1000">${L('+1000 aralık', '+1000 intervals')}</button><button data-a="r">${L('Sıfırla', 'Reset')}</button></div>
<svg class="ch" data-k="g"></svg>
<div class="kp"><div><b data-k="tot"></b><span>${L('kurulan aralık', 'intervals built')}</span></div><div class="a"><b data-k="cov"></b><span>${L('μ\'yü yakalayan', 'that caught μ')}</span></div><div><b data-k="tg"></b><span>${L('hedef', 'target')}</span></div><div class="x"><b data-k="w"></b><span>${L('ortalama genişlik', 'average width')}</span></div></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`);
    let v, hist = [], tot = 0, hit = 0, wsum = 0, crit = 1.96;
    const one = () => {
      const n = v.n, xs = Array.from({ length: n }, () => v.po === 'norm' ? 50 + 10 * randn() : -50 * Math.log(1 - Math.random()));
      const m = xs.reduce((a, b) => a + b, 0) / n, s = Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1));
      const sig = v.po === 'norm' ? 10 : 50, e = crit * (v.me === 'zk' ? sig : s) / Math.sqrt(n), ok = m - e <= 50 && 50 <= m + e;
      tot++; if (ok) hit++; wsum += 2 * e; hist.push([m - e, m + e, ok]); if (hist.length > 100) hist.shift();
    };
    const draw = () => {
      const svg = q('g'), W = Math.max(300, svg.clientWidth || 600), H = 360; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px';
      const span = v.po === 'norm' ? 30 : 90, X = x => 20 + (x - (50 - span)) / (2 * span) * (W - 40), cl = x => Math.max(20, Math.min(W - 20, X(x)));
      let g = hist.map(([a, b, ok], i) => `<line x1="${cl(a).toFixed(1)}" x2="${cl(b).toFixed(1)}" y1="${12 + i * 3.1}" y2="${12 + i * 3.1}" stroke="${ok ? 'var(--h0)' : '#e0115f'}" stroke-width="${ok ? 1.6 : 2.4}" stroke-opacity="${ok ? 0.7 : 1}"/>`).join('');
      g += `<line x1="${X(50)}" x2="${X(50)}" y1="4" y2="326" stroke="var(--ink)" stroke-width="2"/><line x1="20" x2="${W - 20}" y1="330" y2="330" stroke="var(--line)"/>`;
      const st = span / 3; for (let t = 50 - span; t <= 50 + span + 1e-9; t += st) g += `<text x="${X(t)}" y="346" text-anchor="middle" font-size="11" style="fill:var(--mute)">${fmt(t, 0)}</text>`;
      g += `<text x="${X(50) + 4}" y="358" font-size="11" style="fill:var(--ink)">μ = 50</text>`;
      if (!hist.length) g += `<text x="${W / 2}" y="160" text-anchor="middle" font-size="13" style="fill:var(--mute)">${L('Aralık eklemek için bir butona bas', 'Press a button to add intervals')}</text>`;
      svg.innerHTML = g;
      const lv = +v.lv;
      q('tot').textContent = tot.toLocaleString(L('tr-TR', 'en-US')); q('cov').textContent = tot ? pct(hit / tot, 1) : '–'; q('tg').textContent = L('%' + lv, lv + '%'); q('w').textContent = tot ? fmt(wsum / tot, 1) : '–';
      const cv = tot ? hit / tot * 100 : 0, bad = tot >= 300 && cv < lv - 2;
      const cn = v.me === 't' ? `t* = ${fmt(crit, 3)} (df = ${v.n - 1})` : `z* = ${fmt(crit, 3)}`;
      q('t').innerHTML = L(`Kritik değer ${cn}. `, `Critical value ${cn}. `) + (tot < 300 ? L('Yakalama oranının oturması için en az birkaç yüz aralık ekle.', 'Add at least a few hundred intervals for the catch rate to settle.')
        : bad ? (v.me === 'zs' ? L(`<b>Yakalama oranı %${fmt(cv, 1)}, hedef %${lv}.</b> Küçük n'de s, σ'yı tahmin ederken ek belirsizlik getirir; z değeri bunu hesaba katmaz, aralıklar çok dar kalır. t değerine geç ya da n'i büyüt.`, `<b>Catch rate ${fmt(cv, 1)}%, target ${lv}%.</b> At small n, s adds extra uncertainty in estimating σ; the z value ignores it and the intervals are too narrow. Switch to the t value or increase n.`)
          : L(`<b>Yakalama oranı %${fmt(cv, 1)}, hedef %${lv}.</b> Population çok çarpık ve n küçük: sample mean henüz normal değil (CLT'ye zaman lazım), t aralığı bile tutmuyor. n'i büyüt ya da bootstrap kullan.`, `<b>Catch rate ${fmt(cv, 1)}%, target ${lv}%.</b> The population is very skewed and n is small: the sample mean isn't normal yet (the CLT needs time), so even the t interval fails. Increase n or use the bootstrap.`))
          : L(`Yakalama oranı %${fmt(cv, 1)}, hedefe yakın: yöntem bu ayarlarda dürüst. "Güven" tek bir aralığın değil, <b>yöntemin</b> özelliği: her aralık ya yakaladı ya kaçırdı.`, `Catch rate ${fmt(cv, 1)}%, close to the target: the method is honest at these settings. The "confidence" belongs to the <b>method</b>, not to one interval: each interval either caught μ or missed.`));
    };
    const reset = val => { v = { ...val }; hist = []; tot = hit = wsum = 0; const a = 1 - (1 - +v.lv / 100) / 2; crit = v.me === 't' ? tQ(a, v.n - 1) : invPhi(a); draw(); };
    wire(el.querySelector('.ctl'), C, p, val => { if (!v || ['n', 'lv', 'me', 'po'].some(k => v[k] !== val[k])) reset(val); else draw(); });
    el.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', () => { const a = b.dataset.a; if (a === 'r') { reset(v); return; } for (let i = 0; i < +a; i++) one(); draw(); }));
  }
};

FIGS.tdist = el => {
  const p = 'v' + (uid++) + '_';
  const C = [{ id: 'df', label: 'degrees of freedom (df = n − 1)', min: 1, max: 40, step: 1, val: 4 }];
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('t-distribution: kalın kuyruklu normal', 'The t-distribution: a normal with heavier tails')}</h3>
<div class="ctl" style="max-width:480px">${controls(C, p)}</div><svg class="ch" data-k="g"></svg><p class="note" data-k="t"></p></div>`;
  const q = k => el.querySelector(`[data-k=${k}]`);
  wire(el.querySelector('.ctl'), C, p, v => {
    const nu = v.df, ts = tQ(0.975, nu);
    const F = frame(q('g'), { x0: -5, x1: 5, y0: 0, y1: 0.42, h: 230, l: 40, tf: t => fmt(t, 0), yf: t => fmt(t, 1), xl: '', yl: L('yoğunluk', 'density') });
    const tail = (a, b) => `<path d="${area(curve(x => tPdf(x, nu), a, b, 60), F.X, F.Y)}" fill="#e0115f" fill-opacity=".3"/>`;
    q('g').innerHTML = F.ax + (ts < 5 ? tail(ts, 5) + tail(-5, -ts) : '') + `<path d="${path(curve(pdf, -5, 5, 200), F.X, F.Y)}" stroke="var(--mute)" stroke-width="2" stroke-dasharray="5 4" fill="none"/><path d="${path(curve(x => tPdf(x, nu), -5, 5, 200), F.X, F.Y)}" stroke="var(--h0)" stroke-width="2.5" fill="none"/>` +
      [[1.96, 'var(--mute)', '±1,96'], [Math.min(ts, 5), '#e0115f', '±' + fmt(ts, 2)]].map(([x, c, lb], i) => `<line x1="${F.X(x)}" x2="${F.X(x)}" y1="${F.Y(0)}" y2="${F.Y(0.3 - i * 0.06)}" stroke="${c}" stroke-width="1.5"/><line x1="${F.X(-x)}" x2="${F.X(-x)}" y1="${F.Y(0)}" y2="${F.Y(0.3 - i * 0.06)}" stroke="${c}" stroke-width="1.5"/><text x="${F.X(x) + 3}" y="${F.Y(0.3 - i * 0.06) + 10}" font-size="11" style="fill:${c}">${L(lb, lb.replace(',', '.'))}</text>`).join('') +
      `<text x="${F.X(4.9)}" y="${F.Y(0.39)}" text-anchor="end" font-size="12" style="fill:var(--h0)">— t (df = ${nu})</text><text x="${F.X(4.9)}" y="${F.Y(0.35)}" text-anchor="end" font-size="12" style="fill:var(--mute)">- - normal</text>`;
    q('t').innerHTML = L(`df = ${nu} (yani n = ${nu + 1}): %95 aralık için ±1,96 yerine <b>±${fmt(ts, 3)}</b> gerekiyor, aralık z'ye göre <b>%${fmt((ts / 1.96 - 1) * 100, 0)}</b> daha geniş. Pembe alan: t'nin kuyruklarındaki %5. df büyüdükçe t normale yapışır; df = 30 civarında fark yaklaşık %4'e iner.`, `df = ${nu} (so n = ${nu + 1}): a 95% interval needs <b>±${fmt(ts, 3)}</b> instead of ±1.96, so it is <b>${fmt((ts / 1.96 - 1) * 100, 0)}%</b> wider than with z. Pink area: the 5% in the tails of t. As df grows, t hugs the normal; around df = 30 the difference is down to about 4%.`);
  });
};

const rGamma = a => { if (a < 1) return rGamma(a + 1) * Math.pow(Math.random(), 1 / a); const d = a - 1 / 3, c = 1 / Math.sqrt(9 * d); for (;;) { let x, v; do { x = randn(); v = 1 + c * x; } while (v <= 0); v = v * v * v; const u = Math.random(); if (u < 1 - 0.0331 * x ** 4 || Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v; } };
const rBeta = (a, b) => { const x = rGamma(a); return x / (x + rGamma(b)); };

SIMS.bayesab = {
  get title() { return L('Bayesian A/B test: P(B > A), expected loss ve karar', 'Bayesian A/B test: P(B > A), expected loss and the decision'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const C = [
      { id: 'n', label: L('her versiyonda ziyaretçi', 'visitors per version'), min: 100, max: 10000, step: 100, val: 4000, f: x => fmt(x, 0) },
      { id: 'ra', label: L('A conversion rate (%)', 'A conversion rate (%)'), min: 1, max: 15, step: 0.1, val: 5, f: x => fmt(x, 1) },
      { id: 'rb', label: L('B conversion rate (%)', 'B conversion rate (%)'), min: 1, max: 15, step: 0.1, val: 6, f: x => fmt(x, 1) },
      { id: 'e', label: L('umursama eşiği ε (puan)', 'threshold of caring ε (points)'), min: 0.01, max: 1, step: 0.01, val: 0.1, f: x => fmt(x, 2) },
      { id: 'pr', label: 'prior', opts: [['flat', L('Flat: Beta(1, 1)', 'Flat: Beta(1, 1)')], ['weak', L('Weakly informative: Beta(5, 95), ~%5 civarı', 'Weakly informative: Beta(5, 95), around 5%')], ['strong', L('Güçlü: Beta(50, 950), geçmiş testler ~%5', 'Strong: Beta(50, 950), past tests ~5%')]], val: 'flat' }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('İki sayfa versiyonu, her biri için conversion verisi. Her versiyonun gerçek oranı hakkındaki inancımız bir Beta posterior. Posterior\'lardan binlerce örnek çekip şu soruları cevaplıyoruz: B\'nin daha iyi olma olasılığı ne? Yanlış versiyonu seçersem ortalamada ne kadar kaybederim?', 'Two versions of a page, with conversion data for each. Our belief about each version\'s true rate is a Beta posterior. We draw thousands of samples from the posteriors and answer: what\'s the probability that B is better? If I pick the wrong version, how much do I lose on average?')}</p>
<div class="ctl" style="max-width:560px">${controls(C, p)}</div>
<svg class="ch" data-k="p"></svg><svg class="ch" data-k="d"></svg>
<div class="kp"><div class="a"><b data-k="pb"></b><span>P(B > A | data)</span></div><div><b data-k="ci"></b><span>${L('B − A için %95 credible interval (puan)', '95% credible interval of B − A (points)')}</span></div><div class="x"><b data-k="lb"></b><span>${L('B seçilirse expected loss (puan)', 'expected loss if we pick B (points)')}</span></div><div><b data-k="la"></b><span>${L('A seçilirse expected loss (puan)', 'expected loss if we pick A (points)')}</span></div></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`);
    const PR = { flat: [1, 1], weak: [5, 95], strong: [50, 950] };
    wire(el.querySelector('.ctl'), C, p, v => {
      const n = v.n, ka = Math.round(v.ra / 100 * n), kb = Math.round(v.rb / 100 * n), [a0, b0] = PR[v.pr];
      const A = [a0 + ka, b0 + n - ka], B = [a0 + kb, b0 + n - kb];
      const mA = A[0] / (A[0] + A[1]), mB = B[0] / (B[0] + B[1]), sA = Math.sqrt(mA * (1 - mA) / (A[0] + A[1])), sB = Math.sqrt(mB * (1 - mB) / (B[0] + B[1]));
      const lo = Math.max(0, Math.min(mA - 4.5 * sA, mB - 4.5 * sB)), hi = Math.min(1, Math.max(mA + 4.5 * sA, mB + 4.5 * sB));
      const fa = x => betaPdf(x, A[0], A[1]), fb = x => betaPdf(x, B[0], B[1]), ym = Math.max(fa(Math.min(Math.max(mA, lo), hi)), fb(Math.min(Math.max(mB, lo), hi))) * 1.15;
      const F = frame(q('p'), { x0: lo * 100, x1: hi * 100, y0: 0, y1: ym, h: 190, l: 40, tf: t => fmt(t, 1), yf: t => fmt(t, 0), xl: L('conversion rate (%)', 'conversion rate (%)'), yl: L('posterior yoğunluk', 'posterior density') });
      const cv = f => curve(x => f(x / 100), lo * 100, hi * 100, 220);
      q('p').innerHTML = F.ax + `<path d="${area(cv(fa), F.X, F.Y)}" fill="var(--h0)" fill-opacity=".18"/><path d="${path(cv(fa), F.X, F.Y)}" stroke="var(--h0)" stroke-width="2.5" fill="none"/><path d="${area(cv(fb), F.X, F.Y)}" fill="#e0115f" fill-opacity=".15"/><path d="${path(cv(fb), F.X, F.Y)}" stroke="#e0115f" stroke-width="2.5" fill="none"/><text x="${F.X(mA * 100)}" y="${F.Y(fa(mA)) - 6}" text-anchor="middle" font-size="12" font-weight="700" style="fill:var(--h0)">A</text><text x="${F.X(mB * 100)}" y="${F.Y(fb(mB)) - 6}" text-anchor="middle" font-size="12" font-weight="700" style="fill:#e0115f">B</text>`;
      const N = 20000, D = new Float64Array(N); let gt = 0, la = 0, lb = 0;
      for (let i = 0; i < N; i++) { const d = (rBeta(B[0], B[1]) - rBeta(A[0], A[1])) * 100; D[i] = d; if (d > 0) { gt++; la += d; } else lb -= d; }
      const S = Array.from(D).sort((x, y) => x - y), c1 = S[Math.floor(0.025 * N)], c2 = S[Math.floor(0.975 * N)];
      const sd = Math.sqrt(sA * sA + sB * sB) * 100, md = (mB - mA) * 100, x0 = Math.min(md - 4.2 * sd, -v.e * 1.5), x1 = Math.max(md + 4.2 * sd, v.e * 1.5), nb = 50, bw = (x1 - x0) / nb, h = new Array(nb).fill(0);
      D.forEach(d => { const i = Math.floor((d - x0) / bw); if (i >= 0 && i < nb) h[i]++; });
      const hm = Math.max(...h) * 1.12;
      const G = frame(q('d'), { x0, x1, y0: 0, y1: hm, h: 190, l: 40, tf: t => fmt(t, 1), yf: t => fmt(t, 0), xl: L('B − A (yüzde puan), posterior örnekleri', 'B − A (percentage points), posterior samples'), yl: L('sayı', 'count') });
      q('d').innerHTML = G.ax + `<rect x="${G.X(-v.e)}" y="${G.Y(hm)}" width="${G.X(v.e) - G.X(-v.e)}" height="${G.Y(0) - G.Y(hm)}" fill="var(--ink)" fill-opacity=".07"/>` + h.map((y, i) => { const xm = x0 + (i + 0.5) * bw; return `<rect x="${G.X(x0 + i * bw)}" y="${G.Y(y)}" width="${Math.max(1, G.X(x0 + bw) - G.X(x0) - 1)}" height="${G.Y(0) - G.Y(y)}" fill="${xm > 0 ? '#e0115f' : 'var(--h0)'}" fill-opacity=".6"/>`; }).join('') + `<line x1="${G.X(0)}" x2="${G.X(0)}" y1="${G.Y(0)}" y2="${G.Y(hm)}" stroke="var(--ink)" stroke-width="1.5"/><text x="${G.X(v.e) + 3}" y="${G.Y(hm) + 12}" font-size="11" style="fill:var(--mute)">ROPE ±ε</text>`;
      const pb = gt / N, eA = la / N, eB = lb / N;
      q('pb').textContent = pct(pb, 1); q('ci').textContent = L(`[${fmt(c1, 2)} ; ${fmt(c2, 2)}]`, `[${fmt(c1, 2)}, ${fmt(c2, 2)}]`); q('lb').textContent = fmt(eB, 3); q('la').textContent = fmt(eA, 3);
      const dec = eB < v.e && eB <= eA ? L(`<b>Karar: B'yi yayınla.</b> B'yi seçip yanılıyorsak ortalama kayıp ${fmt(eB, 3)} puan, umursama eşiğinin (${fmt(v.e, 2)}) altında.`, `<b>Decision: ship B.</b> If we pick B and we're wrong, the average loss is ${fmt(eB, 3)} points, below the threshold of caring (${fmt(v.e, 2)}).`)
        : eA < v.e ? L(`<b>Karar: A'da kal.</b> A'yı seçmenin expected loss'u ${fmt(eA, 3)} puan, eşiğin altında.`, `<b>Decision: keep A.</b> The expected loss of picking A is ${fmt(eA, 3)} points, below the threshold.`)
          : L(`<b>Karar: veri toplamaya devam.</b> İki seçimin de expected loss'u eşiğin (${fmt(v.e, 2)} puan) üstünde: hangisini seçersen seç, yanılma bedeli hâlâ umursadığın kadar büyük.`, `<b>Decision: keep collecting data.</b> Both choices have an expected loss above the threshold (${fmt(v.e, 2)} points): whichever you pick, the cost of being wrong is still large enough to matter.`);
      q('t').innerHTML = L(`A: ${fmt(n, 0)}'de ${ka}, B: ${fmt(n, 0)}'de ${kb} conversion. Posterior'lar: A ~ Beta(${A[0]}, ${A[1]}), B ~ Beta(${B[0]}, ${B[1]}). Pembe bar'lar B'nin önde olduğu örnekler: oranları P(B > A). `, `A: ${ka} conversions out of ${fmt(n, 0)}, B: ${kb} out of ${fmt(n, 0)}. Posteriors: A ~ Beta(${A[0]}, ${A[1]}), B ~ Beta(${B[0]}, ${B[1]}). The pink bars are samples where B is ahead: their share is P(B > A). `) + dec + (v.pr === 'strong' ? L(' Güçlü prior küçük örneklemlerde iki versiyonu da ~%5\'e çekiyor; ziyaretçiyi azaltıp farkı gör.', ' The strong prior pulls both versions toward ~5% at small samples; lower the visitors to see it.') : '');
    });
  }
};

FIGS.priorsens = el => {
  const p = 'v' + (uid++) + '_';
  const C = [{ id: 'n', label: L('veri miktarı n (gözlenen oran hep %30)', 'amount of data n (observed rate always 30%)'), opts: [['10', 'n = 10 (3 / 10)'], ['30', 'n = 30 (9 / 30)'], ['100', 'n = 100 (30 / 100)'], ['1000', 'n = 1000 (300 / 1000)']], val: '10' }];
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('Prior sensitivity: veri arttıkça prior\'ın sesi kısılır', 'Prior sensitivity: as data grows, the prior goes quiet')}</h3>
<div class="ctl" style="max-width:480px">${controls(C, p)}</div><svg class="ch" data-k="g"></svg><p class="note" data-k="t"></p></div>`;
  const q = k => el.querySelector(`[data-k=${k}]`);
  const P = [['Flat Beta(1, 1)', 1, 1, 'var(--h0)'], ['Weak Beta(2, 8)', 2, 8, 'var(--ok)'], [L('Güçlü ve yanlış Beta(40, 160)', 'Strong and wrong Beta(40, 160)'), 40, 160, '#e0115f']];
  wire(el.querySelector('.ctl'), C, p, v => {
    const n = +v.n, k = 0.3 * n, post = P.map(([nm, a, b, c]) => [nm, a + k, b + n - k, c]);
    const ym = Math.max(...post.map(([, a, b]) => betaPdf(Math.min(0.99, Math.max(0.01, (a - 1) / (a + b - 2))), a, b))) * 1.12;
    const F = frame(q('g'), { x0: 0, x1: 0.6, y0: 0, y1: ym, h: 220, l: 40, tf: t => fmt(t, 1), yf: t => fmt(t, 0), xl: 'θ', yl: L('posterior yoğunluk', 'posterior density') });
    q('g').innerHTML = F.ax + `<line x1="${F.X(0.3)}" x2="${F.X(0.3)}" y1="${F.Y(0)}" y2="${F.Y(ym)}" stroke="var(--ink)" stroke-dasharray="5 4"/><text x="${F.X(0.3) + 4}" y="${F.Y(ym) + 12}" font-size="11" style="fill:var(--ink)">MLE = 0,3</text>` + post.map(([nm, a, b, c], i) => `<path d="${path(curve(x => betaPdf(x, a, b), 0.001, 0.6, 300), F.X, F.Y)}" stroke="${c}" stroke-width="2.5" fill="none"/><text x="${F.X(0.59)}" y="${F.Y(ym) + 14 + i * 16}" text-anchor="end" font-size="11" style="fill:${c}">${nm}</text>`).join('');
    q('t').innerHTML = L(`Posterior mean'ler: ${post.map(([nm, a, b]) => `${nm.split(' ')[0]} ${fmt(a / (a + b), 3)}`).join(', ')}. `, `Posterior means: ${post.map(([nm, a, b]) => `${nm.split(' ')[0]} ${fmt(a / (a + b), 3)}`).join(', ')}. `) + (n <= 30 ? L('Az veriyle prior seçimi sonucu belirgin şekilde değiştiriyor: sonucu raporlarken birden çok prior dene ve göster.', 'With little data the choice of prior clearly changes the result: when reporting, try and show several priors.') : L('Veri büyüdükçe flat ve weak prior neredeyse aynı yere düşüyor. Güçlü ve yanlış prior (200 sanal gözlem!) bile sonunda veriye teslim oluyor, ama ne kadar geç kaldığına dikkat et.', 'As data grows, the flat and weak priors land almost in the same place. Even the strong, wrong prior (200 virtual observations!) eventually gives in to the data, but notice how long it holds out.'));
  });
};

FIGS.mcmc = el => {
  const p = 'v' + (uid++) + '_';
  const C = [{ id: 's', label: L('adım büyüklüğü (proposal SD)', 'step size (proposal SD)'), min: 0.002, max: 0.4, step: 0.002, val: 0.05, f: x => fmt(x, 3) }];
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('MCMC: posterior\'ı yürüyerek keşfetmek (Metropolis)', 'MCMC: exploring the posterior by walking (Metropolis)')}</h3>
<p class="lead">${L('Hedef: landing page örneğinin posterior\'ı Beta(14, 46). Yürüyüşçü rastgele bir adım önerir; yeni nokta daha olasıysa gider, daha az olasıysa olasılık oranı kadar şansla gider. Uğradığı noktaların histogramı posterior\'a yaklaşır, formülü hiç çözmeden.', 'Target: the posterior Beta(14, 46) from the landing page example. The walker proposes a random step; if the new point is more probable it moves, if less probable it moves with a chance equal to the probability ratio. The histogram of visited points approaches the posterior, without ever solving the formula.')}</p>
<div class="ctl" style="max-width:480px">${controls(C, p)}</div><div class="btns"><button class="p" data-a="run">${L('3.000 adım yürü', 'Walk 3,000 steps')}</button></div>
<svg class="ch" data-k="tr"></svg><svg class="ch" data-k="h"></svg><p class="note" data-k="t"></p></div>`;
  const q = k => el.querySelector(`[data-k=${k}]`);
  const lp = x => x <= 0 || x >= 1 ? -Infinity : 13 * Math.log(x) + 45 * Math.log(1 - x);
  let ctl;
  const run = v => {
    const N = 3000, xs = [0.9]; let acc = 0;
    for (let i = 1; i < N; i++) { const c = xs[i - 1], pr = c + v.s * randn(); if (Math.log(Math.random()) < lp(pr) - lp(c)) { xs.push(pr); acc++; } else xs.push(c); }
    const T = frame(q('tr'), { x0: 0, x1: N, y0: 0, y1: 1, h: 160, l: 40, tf: t => fmt(t, 0), yf: t => fmt(t, 1), xl: L('adım', 'step'), yl: 'θ' });
    q('tr').innerHTML = T.ax + `<rect x="${T.X(0)}" y="${T.Y(1)}" width="${T.X(300) - T.X(0)}" height="${T.Y(0) - T.Y(1)}" fill="var(--ink)" fill-opacity=".06"/><text x="${T.X(150)}" y="${T.Y(0.6)}" text-anchor="middle" font-size="10" style="fill:var(--mute)">burn-in</text><path d="${path(xs.map((x, i) => [i, x]), T.X, T.Y)}" stroke="var(--h0)" stroke-width="1" fill="none"/>`;
    const kept = xs.slice(300), nb = 40, h = new Array(nb).fill(0); kept.forEach(x => { const i = Math.floor(x / 0.6 * nb); if (i >= 0 && i < nb) h[i]++; });
    const sc = nb / 0.6 / kept.length, hm = Math.max(betaPdf(13 / 58, 14, 46), ...h.map(y => y * sc)) * 1.1;
    const H = frame(q('h'), { x0: 0, x1: 0.6, y0: 0, y1: hm, h: 180, l: 40, tf: t => fmt(t, 1), yf: t => fmt(t, 0), xl: 'θ', yl: L('yoğunluk', 'density') });
    q('h').innerHTML = H.ax + h.map((y, i) => `<rect x="${H.X(i * 0.6 / nb)}" y="${H.Y(y * sc)}" width="${H.X(0.6 / nb) - H.X(0) - 1}" height="${H.Y(0) - H.Y(y * sc)}" fill="var(--h0)" fill-opacity=".45"/>`).join('') + `<path d="${path(curve(x => betaPdf(x, 14, 46), 0.001, 0.6, 200), H.X, H.Y)}" stroke="#e0115f" stroke-width="2.5" fill="none"/><text x="${H.X(0.58)}" y="${H.Y(hm) + 14}" text-anchor="end" font-size="11" style="fill:#e0115f">${L('gerçek posterior', 'true posterior')}</text>`;
    const ar = acc / (N - 1), m = kept.reduce((a, b) => a + b, 0) / kept.length;
    q('t').innerHTML = L(`Kabul oranı ${pct(ar, 0)}, örneklerin mean'i ${fmt(m, 3)} (gerçek: ${fmt(14 / 60, 3)}). `, `Acceptance rate ${pct(ar, 0)}, mean of the samples ${fmt(m, 3)} (truth: ${fmt(14 / 60, 3)}). `) + (ar > 0.8 ? L('Adımlar çok küçük: yürüyüşçü neredeyse hep kabul ediyor ama çok yavaş ilerliyor, zincir uzun süre başladığı yere yakın kalıyor ve histogram eğri.', 'Steps too small: the walker almost always accepts but moves very slowly; the chain stays near its start for a long time and the histogram is off.') : ar < 0.15 ? L('Adımlar çok büyük: önerilerin çoğu reddediliyor, zincir aynı noktada takılı kalıyor (trace plot\'taki düz basamaklar).', 'Steps too large: most proposals are rejected and the chain gets stuck (flat steps in the trace plot).') : L('İyi ayar: zincir posterior\'ı hızla geziyor, trace plot "tüylü bir tırtıl" gibi görünüyor. Gerçek araçlar (PyMC\'nin NUTS\'u) adım boyunu otomatik ayarlar.', 'Good setting: the chain explores the posterior quickly; the trace plot looks like a "fuzzy caterpillar". Real tools (PyMC\'s NUTS) tune the step size automatically.'));
  };
  ctl = wire(el.querySelector('.ctl'), C, p, run);
  el.querySelector('[data-a=run]').addEventListener('click', () => run(ctl.read()));
};

SIMS.bootlab = {
  get title() { return L('Bootstrap: elindeki örneklemden binlerce örneklem üret', 'Bootstrap: make thousands of samples out of the one you have'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const C = [
      { id: 'd', label: L('veri', 'data'), opts: [['t', L('10 günün destek talebi sayısı', 'Support tickets on 10 days')], ['l', L('40 isteğin latency\'si (ms, çarpık)', 'Latency of 40 requests (ms, skewed)')]], val: 't' },
      { id: 's', label: L('istatistik', 'statistic'), opts: [['mean', 'mean'], ['median', 'median'], ['p90', 'P90 (90th percentile)'], ['sd', 'standard deviation']], val: 'mean' }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Elimizde tek bir örneklem var (mavi). Bootstrap: ondan aynı büyüklükte, <b>yerine koyarak</b> yeni bir örneklem çek (pembe: bazı değerler iki üç kez gelir, bazıları hiç gelmez), istatistiği hesapla, binlerce kez tekrarla. Histogram, istatistiğin sampling distribution\'ının bir tahmini.', 'We have one sample (blue). Bootstrap: draw a new sample of the same size from it <b>with replacement</b> (pink: some values appear two or three times, some not at all), compute the statistic, repeat thousands of times. The histogram estimates the statistic\'s sampling distribution.')}</p>
<div class="ctl" style="max-width:520px">${controls(C, p)}</div>
<div class="btns"><button class="p" data-a="1">${L('+1 resample', '+1 resample')}</button><button class="p" data-a="100">+100</button><button class="p" data-a="2000">+2000</button><button data-a="r">${L('Sıfırla', 'Reset')}</button></div>
<svg class="ch" data-k="s"></svg><svg class="ch" data-k="h"></svg>
<div class="kp"><div class="a"><b data-k="o"></b><span>${L('orijinal örneklemde', 'in the original sample')}</span></div><div><b data-k="se"></b><span>${L('bootstrap SE', 'bootstrap SE')}</span></div><div class="x"><b data-k="ci"></b><span>${L('%95 percentile CI', '95% percentile CI')}</span></div><div><b data-k="b"></b><span>${L('resample sayısı', 'resamples')}</span></div></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`);
    const T = [12, 15, 9, 22, 17, 14, 30, 11, 16, 13];
    let sd = 99; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const Lt = Array.from({ length: 40 }, () => Math.round(Math.exp(4.4 + 0.55 * Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd()))));
    const qt = (a, pr) => { const s = a.slice().sort((x, y) => x - y), i = (s.length - 1) * pr, lo = Math.floor(i); return s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (i - lo); };
    const ST = { mean: a => a.reduce((x, y) => x + y, 0) / a.length, median: a => qt(a, 0.5), p90: a => qt(a, 0.9), sd: a => { const m = a.reduce((x, y) => x + y, 0) / a.length; return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (a.length - 1)); } };
    let v, B = [], last = null;
    const data = () => v.d === 't' ? T : Lt;
    const one = () => { const x = data(), r = Array.from({ length: x.length }, () => x[Math.floor(Math.random() * x.length)]); last = r; B.push(ST[v.s](r)); };
    const draw = () => {
      const x = data(), lo = Math.min(...x), hi = Math.max(...x), pad = (hi - lo) * 0.06, s = q('s'), W = Math.max(300, s.clientWidth || 600);
      const cnt = {}; (last || []).forEach(t => cnt[t] = (cnt[t] || 0) + 1);
      const dup = {}, ocnt = {}, H = 150; s.setAttribute('viewBox', `0 0 ${W} ${H}`); s.style.height = H + 'px';
      const X = t => 30 + (t - lo + pad) / (hi - lo + 2 * pad) * (W - 50);
      let g = `<text x="8" y="16" font-size="11" style="fill:var(--h0)">${L('orijinal', 'original')}</text><text x="8" y="76" font-size="11" style="fill:#e0115f">${L('son resample', 'last resample')}</text>`;
      g += x.map(t => { ocnt[t] = (ocnt[t] || 0) + 1; return `<circle cx="${X(t).toFixed(1)}" cy="${48 - (ocnt[t] - 1) * 9}" r="4.5" fill="var(--h0)" fill-opacity=".8"/>`; }).join('');
      if (last) g += last.map(t => { dup[t] = (dup[t] || 0) + 1; return `<circle cx="${X(t).toFixed(1)}" cy="${118 - (dup[t] - 1) * 9}" r="4.5" fill="#e0115f" fill-opacity=".8"/>`; }).join('');
      g += `<line x1="30" x2="${W - 20}" y1="128" y2="128" stroke="var(--line)"/>` + nice(lo, hi, 6).map(t => `<text x="${X(t)}" y="144" text-anchor="middle" font-size="11" style="fill:var(--mute)">${fmt(t, 0)}</text>`).join('');
      s.innerHTML = g;
      const o = ST[v.s](x), sx = v.s;
      q('o').textContent = fmt(o, 1); q('b').textContent = B.length.toLocaleString(L('tr-TR', 'en-US'));
      if (B.length < 2) { q('h').innerHTML = ''; q('h').style.height = '0px'; q('se').textContent = '–'; q('ci').textContent = '–'; q('t').innerHTML = L('Bir resample çekmek için butona bas. Sonra +2000 ile histogramı doldur.', 'Press a button to draw a resample. Then fill the histogram with +2000.'); return; }
      const m = B.reduce((a, b) => a + b, 0) / B.length, se = Math.sqrt(B.reduce((a, b) => a + (b - m) ** 2, 0) / (B.length - 1)), c1 = qt(B, 0.025), c2 = qt(B, 0.975);
      const bl = Math.min(...B), bh = Math.max(...B), nb = 40, bw = Math.max((bh - bl) / nb, 1e-9), h = new Array(nb).fill(0);
      B.forEach(b => h[Math.min(nb - 1, Math.floor((b - bl) / bw))]++);
      const F = frame(q('h'), { x0: bl - bw, x1: bh + bw, y0: 0, y1: Math.max(...h) * 1.15, h: 200, l: 40, tf: t => fmt(t, 1), yf: t => fmt(t, 0), xl: L(`bootstrap ${sx}`, `bootstrap ${sx}`), yl: L('sayı', 'count') });
      q('h').innerHTML = F.ax + h.map((y, i) => `<rect x="${F.X(bl + i * bw)}" y="${F.Y(y)}" width="${Math.max(1, F.X(bl + bw) - F.X(bl) - 1)}" height="${F.Y(0) - F.Y(y)}" fill="${bl + (i + 0.5) * bw < c1 || bl + (i + 0.5) * bw > c2 ? '#e0115f' : 'var(--h0)'}" fill-opacity=".55"/>`).join('') + `<line x1="${F.X(o)}" x2="${F.X(o)}" y1="${F.Y(0)}" y2="${F.Y(Math.max(...h) * 1.12)}" stroke="var(--ink)" stroke-width="2"/>` + (B.length >= 200 ? [c1, c2].map(c => `<line x1="${F.X(c)}" x2="${F.X(c)}" y1="${F.Y(0)}" y2="${F.Y(Math.max(...h) * 1.12)}" stroke="#e0115f" stroke-width="2" stroke-dasharray="5 3"/>`).join('') : '');
      q('se').textContent = fmt(se, 2); q('ci').textContent = B.length >= 200 ? L(`[${fmt(c1, 1)} ; ${fmt(c2, 1)}]`, `[${fmt(c1, 1)}, ${fmt(c2, 1)}]`) : L('en az 200', 'at least 200');
      const tip = { mean: L('Mean için formül de var (s/√n): bootstrap SE ona yakın çıkmalı.', 'For the mean there is also a formula (s/√n): the bootstrap SE should come out close to it.'), median: L('Median\'ın SE\'si için basit bir formül yok; bootstrap\'in parladığı yer burası. Küçük örneklemde histogramın "dişli" olduğuna dikkat: median sadece veride olan birkaç değeri alabiliyor.', 'There is no simple formula for the SE of a median; this is where the bootstrap shines. With a small sample, note the "jagged" histogram: the median can only take a few values from the data.'), p90: L('P90 gibi uç percentile\'lar az sayıda noktaya dayanır; küçük örneklemde bootstrap onları kötü tahmin eder (kuyruğun ötesini hiç göremez). 40 latency verisini seç ve aralığın ne kadar geniş olduğuna bak.', 'Extreme percentiles like P90 rest on few points; with small samples the bootstrap estimates them poorly (it never sees beyond the observed tail). Pick the 40 latency values and see how wide the interval is.'), sd: L('SD için de bootstrap çalışır; aralığın asimetrik olduğuna dikkat.', 'The bootstrap works for the SD too; notice that the interval is asymmetric.') }[sx];
      q('t').innerHTML = L(`${B.length.toLocaleString('tr-TR')} resample. Pembe kuyruklar uçlardaki %2,5'lik dilimler; aradaki mavi bölge %95 percentile CI. Siyah çizgi orijinal örneklemdeki değer. `, `${B.length.toLocaleString('en-US')} resamples. The pink tails are the 2.5% slices at each end; the blue middle is the 95% percentile CI. The black line is the value in the original sample. `) + tip;
    };
    const reset = val => { v = { ...val }; B = []; last = null; draw(); };
    wire(el.querySelector('.ctl'), C, p, val => { if (!v || v.d !== val.d || v.s !== val.s) reset(val); else draw(); });
    el.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', () => { const a = b.dataset.a; if (a === 'r') return reset(v); for (let i = 0; i < +a; i++) one(); draw(); }));
  }
};

FIGS.permtest = el => {
  const A = [48, 52, 61, 45, 58, 66, 50, 55], Bv = [41, 47, 39, 52, 44, 49, 38, 46], all = A.concat(Bv), obs = A.reduce((a, b) => a + b, 0) / 8 - Bv.reduce((a, b) => a + b, 0) / 8;
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('Permutation test: etiketleri karıştır', 'Permutation test: shuffle the labels')}</h3>
<p class="lead">${L('Ödeme sayfasında geçen süre (saniye): eski tasarım (mavi) ve yeni tasarım (pembe), 8\'er kullanıcı. H0: tasarımın hiçbir etkisi yok. O zaman "eski" ve "yeni" etiketleri rastgele yapıştırılmış gibidir: karıştırıp farkın ne kadar büyük çıkabildiğine bakalım.', 'Time on the checkout page (seconds): old design (blue) and new design (pink), 8 users each. H0: the design has no effect. Then the "old" and "new" labels are as good as random: shuffle them and see how large the difference can get by chance.')}</p>
<div class="btns"><button class="p" data-a="1">${L('1 kez karıştır', 'Shuffle once')}</button><button class="p" data-a="2000">${L('+2000 karıştırma', '+2000 shuffles')}</button><button data-a="r">${L('Sıfırla', 'Reset')}</button></div>
<svg class="ch" data-k="s"></svg><svg class="ch" data-k="h"></svg><div class="kp"><div class="a"><b>${fmt(obs, 2)}</b><span>${L('gözlenen fark (eski − yeni)', 'observed difference (old − new)')}</span></div><div><b data-k="n"></b><span>${L('karıştırma', 'shuffles')}</span></div><div class="x"><b data-k="p"></b><span>p-value (${L('iki yönlü', 'two-sided')})</span></div></div><p class="note" data-k="t"></p></div>`;
  const q = k => el.querySelector(`[data-k=${k}]`);
  let D = [], lab = all.map((_, i) => i < 8);
  const shuffle = () => { const idx = all.map((_, i) => i); for (let i = 15; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; } const l = new Array(16).fill(false); idx.slice(0, 8).forEach(i => l[i] = true); return l; };
  const diff = l => { let a = 0, b = 0; all.forEach((x, i) => l[i] ? a += x : b += x); return a / 8 - b / 8; };
  const draw = () => {
    const s = q('s'), W = Math.max(300, s.clientWidth || 600), H = 96; s.setAttribute('viewBox', `0 0 ${W} ${H}`); s.style.height = H + 'px';
    const X = t => 30 + (t - 34) / 36 * (W - 50), cnt = {};
    s.innerHTML = all.map((x, i) => { const k = x + (lab[i] ? 'a' : 'b'); cnt[k] = (cnt[k] || 0) + 1; return `<circle cx="${X(x)}" cy="${(lab[i] ? 26 : 56) - (cnt[k] - 1) * 9}" r="5.5" fill="${lab[i] ? 'var(--h0)' : '#e0115f'}" fill-opacity=".85"/>`; }).join('') + `<text x="6" y="30" font-size="11" style="fill:var(--h0)">${L('eski', 'old')}</text><text x="6" y="60" font-size="11" style="fill:#e0115f">${L('yeni', 'new')}</text><line x1="30" x2="${W - 20}" y1="70" y2="70" stroke="var(--line)"/>` + [35, 40, 45, 50, 55, 60, 65, 70].map(t => `<text x="${X(t)}" y="86" text-anchor="middle" font-size="11" style="fill:var(--mute)">${t}</text>`).join('');
    q('n').textContent = D.length.toLocaleString(L('tr-TR', 'en-US'));
    const ext = D.filter(d => Math.abs(d) >= Math.abs(obs) - 1e-9).length;
    q('p').textContent = D.length ? fmt(ext / D.length, 4) : '–';
    const nb = 36, x0 = -13.5, bw = 27 / nb, h = new Array(nb).fill(0); D.forEach(d => { const i = Math.floor((d - x0) / bw); if (i >= 0 && i < nb) h[i]++; });
    const ym = Math.max(5, ...h) * 1.15, F = frame(q('h'), { x0, x1: -x0, y0: 0, y1: ym, h: 190, l: 40, tf: t => fmt(t, 0), yf: t => fmt(t, 0), xl: L('karıştırılmış etiketlerle fark (s)', 'difference with shuffled labels (s)'), yl: L('sayı', 'count') });
    q('h').innerHTML = F.ax + h.map((y, i) => { const xm = x0 + (i + 0.5) * bw; return `<rect x="${F.X(x0 + i * bw)}" y="${F.Y(y)}" width="${Math.max(1, F.X(x0 + bw) - F.X(x0) - 1)}" height="${F.Y(0) - F.Y(y)}" fill="${Math.abs(xm) >= Math.abs(obs) ? '#e0115f' : 'var(--h0)'}" fill-opacity=".55"/>`; }).join('') + [obs, -obs].map(o => `<line x1="${F.X(o)}" x2="${F.X(o)}" y1="${F.Y(0)}" y2="${F.Y(ym)}" stroke="var(--ink)" stroke-width="2"/>`).join('') + `<text x="${F.X(obs) - 4}" y="${F.Y(ym) + 12}" text-anchor="end" font-size="11" style="fill:var(--ink)">${L('gözlenen', 'observed')} ${fmt(obs, 2)}</text>`;
    q('t').innerHTML = D.length < 500 ? L(`Gözlenen fark ${fmt(obs, 2)} saniye. Etiketleri karıştırınca fark genelde küçük çıkıyor. +2000 ile histogramı doldur.`, `Observed difference: ${fmt(obs, 2)} seconds. With shuffled labels the difference is usually small. Fill the histogram with +2000.`)
      : L(`${D.length.toLocaleString('tr-TR')} karıştırmanın sadece ${ext} tanesinde fark, gözlenen kadar ya da daha uç çıktı: p ≈ ${fmt(ext / D.length, 4)}. (Bütün 12.870 bölünmeyi saymak tam olarak 0,0068 veriyor; t-test 0,0058 diyor.) Şans tek başına bu kadar büyük bir farkı nadiren üretiyor, H0 reddedilir. Hiçbir dağılım varsayımı yapmadık.`, `Only ${ext} of ${D.length.toLocaleString('en-US')} shuffles gave a difference as extreme as the observed one: p ≈ ${fmt(ext / D.length, 4)}. (Counting all 12,870 splits gives exactly 0.0068; the t-test says 0.0058.) Chance alone rarely produces such a big difference, so H0 is rejected. We made no distributional assumption.`);
  };
  el.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', () => { const a = b.dataset.a; if (a === 'r') { D = []; lab = all.map((_, i) => i < 8); } else { for (let i = 0; i < +a; i++) { const l = shuffle(); D.push(diff(l)); lab = l; } } draw(); }));
  new ResizeObserver(draw).observe(el); draw();
};

SIMS.pvalsim = {
  get title() { return L('p-value simülatörü: binlerce deney çalıştır', 'p-value simulator: run thousands of experiments'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const C = [
      { id: 'm', label: L('senaryo', 'scenario'), opts: [['one', L('Dürüst deney: tek test', 'Honest experiment: one test')], ['hack', L('p-hacking: 20 metriğe bak, en küçük p\'yi raporla', 'p-hacking: look at 20 metrics, report the smallest p')], ['peek', L('Peeking: her 50 kullanıcıda bir bak, p < 0,05 olunca dur', 'Peeking: look every 50 users, stop when p < 0.05')]], val: 'one' },
      { id: 'd', label: L('gerçek etki (Cohen\'s d)', 'true effect (Cohen\'s d)'), min: 0, max: 1, step: 0.05, val: 0, f: x => fmt(x, 2) },
      { id: 'n', label: L('grup başına n', 'n per group'), min: 10, max: 1000, step: 10, val: 100 }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Her deney iki grubu karşılaştırıyor (A ve B) ve bir p-value üretiyor. Gerçek etki 0 iken H0 doğrudur: o zaman "significant" çıkan her sonuç bir false positive. Deneyleri çalıştır ve p-value\'ların nasıl dağıldığına bak.', 'Each experiment compares two groups (A and B) and produces a p-value. With a true effect of 0, H0 is true: every "significant" result is then a false positive. Run experiments and watch how the p-values spread out.')}</p>
<div class="ctl" style="max-width:560px">${controls(C, p)}</div>
<div class="btns"><button class="p" data-a="1">${L('1 deney', '1 experiment')}</button><button class="p" data-a="100">+100</button><button class="p" data-a="2000">+2000</button><button data-a="r">${L('Sıfırla', 'Reset')}</button></div>
<svg class="ch" data-k="h"></svg>
<div class="kp"><div><b data-k="c"></b><span>${L('deney', 'experiments')}</span></div><div class="x"><b data-k="s"></b><span>${L('p < 0,05 olanlar', 'with p < 0.05')}</span></div><div class="a"><b data-k="l"></b><span>${L('son deneyin p-value\'su', 'p-value of the last experiment')}</span></div></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`);
    const pz = z => 2 * (1 - Phi(Math.abs(z)));
    let v, P = [], last = null;
    const one = () => {
      const n = v.n, d = v.d;
      if (v.m === 'one') { last = pz((d + Math.sqrt(2 / n) * randn()) / Math.sqrt(2 / n)); }
      else if (v.m === 'hack') { let mn = 1; for (let j = 0; j < 20; j++) mn = Math.min(mn, pz((d + Math.sqrt(2 / n) * randn()) / Math.sqrt(2 / n))); last = mn; }
      else { let sa = 0, sb = 0, m = 0, pv = 1; const step = 50; while (m < n) { const k = Math.min(step, n - m); sa += Math.sqrt(k) * randn(); sb += k * d + Math.sqrt(k) * randn(); m += k; pv = pz((sb / m - sa / m) / Math.sqrt(2 / m)); if (pv < 0.05) break; } last = pv; }
      P.push(last);
    };
    const draw = () => {
      const nb = 20, h = new Array(nb).fill(0); P.forEach(x => h[Math.min(nb - 1, Math.floor(x * nb))]++);
      const ym = Math.max(5, ...h) * 1.15, F = frame(q('h'), { x0: 0, x1: 1, y0: 0, y1: ym, h: 220, l: 44, tf: t => fmt(t, 1), yf: t => fmt(t, 0), xl: 'p-value', yl: L('deney sayısı', 'experiments') });
      const flat = P.length / nb;
      q('h').innerHTML = F.ax + h.map((y, i) => `<rect x="${F.X(i / nb)}" y="${F.Y(y)}" width="${F.X(1 / nb) - F.X(0) - 1}" height="${F.Y(0) - F.Y(y)}" fill="${i === 0 ? '#e0115f' : 'var(--h0)'}" fill-opacity=".6"/>`).join('') + (P.length >= 100 ? `<line x1="${F.X(0)}" x2="${F.X(1)}" y1="${F.Y(flat)}" y2="${F.Y(flat)}" stroke="var(--ink)" stroke-dasharray="5 4"/><text x="${F.X(0.99)}" y="${F.Y(flat) - 5}" text-anchor="end" font-size="11" style="fill:var(--ink)">${L('H0 doğruysa beklenen düz seviye', 'flat level expected if H0 is true')}</text>` : '');
      const s = P.filter(x => x < 0.05).length, sh = P.length ? s / P.length : 0;
      q('c').textContent = P.length.toLocaleString(L('tr-TR', 'en-US')); q('s').textContent = P.length ? pct(sh, 1) : '–'; q('l').textContent = last === null ? '–' : (last < 0.0001 ? '< 0,0001'.replace(',', L(',', '.')) : fmt(last, 4));
      let t;
      if (P.length < 100) t = L('En az 100 deney çalıştır.', 'Run at least 100 experiments.');
      else if (v.m === 'one' && v.d === 0) t = L(`H0 doğru ve p-value'lar 0 ile 1 arasına <b>düz (uniform)</b> dağılıyor. Deneylerin ${pct(sh, 1)}'i yine de p < 0,05 verdi: tam olarak α kadar. Bu, α'nın anlamı: hiçbir etki yokken bile 20 dürüst deneyden biri "significant" çıkar.`, `H0 is true and the p-values spread <b>flat (uniformly)</b> between 0 and 1. Still, ${pct(sh, 1)} of experiments gave p < 0.05: exactly α. That's what α means: even with no effect at all, 1 in 20 honest experiments comes out "significant".`);
      else if (v.m === 'one') t = L(`Gerçek bir etki var (d = ${fmt(v.d, 2)}): p-value'lar 0'a yığılıyor. p < 0,05 oranı (${pct(sh, 1)}) bu tasarımın <b>power</b>'ı. Küçük n ya da küçük d ile power düşer: gerçek etkiler sıkça "significant değil" çıkar. Büyük n ile minicik d'ler bile significant olur.`, `There is a real effect (d = ${fmt(v.d, 2)}): p-values pile up near 0. The share with p < 0.05 (${pct(sh, 1)}) is this design's <b>power</b>. With small n or small d, power drops: real effects often come out "not significant". With large n, even tiny d's become significant.`);
      else if (v.m === 'hack') t = L(`Her deneyde 20 farklı metriğe baktık ve en küçük p'yi raporladık. Gerçek etki ${v.d === 0 ? 'yokken' : 'küçükken'} bile deneylerin ${pct(sh, 1)}'i "significant" bir şey buldu (teorik: 1 − 0,95²⁰ ≈ %64). Raporlanan p-value artık hiçbir şey ifade etmiyor. Çözüm: hipotezi ve ana metriği önceden belirle, çoklu testleri düzelt (Bonferroni, FDR).`, `In each experiment we looked at 20 different metrics and reported the smallest p. Even ${v.d === 0 ? 'with no real effect' : 'with a small effect'}, ${pct(sh, 1)} of experiments found something "significant" (theory: 1 − 0.95²⁰ ≈ 64%). The reported p-value no longer means anything. Fix: fix the hypothesis and primary metric in advance, correct for multiple tests (Bonferroni, FDR).`);
      else t = L(`Her 50 kullanıcıda bir p-value'ya baktık ve p < 0,05 görünce durduk. ${v.d === 0 ? 'Hiçbir etki yokken' : 'Küçük bir etkiyle'} deneylerin ${pct(sh, 1)}'i "significant" bitti, %5 yerine. Ne kadar sık bakarsan o kadar çok şans eseri "kazanan" bulursun. Çözüm: örneklem büyüklüğünü önceden sabitle ya da sequential test yöntemleri kullan.`, `We looked at the p-value every 50 users and stopped when we saw p < 0.05. ${v.d === 0 ? 'With no effect at all' : 'With a small effect'}, ${pct(sh, 1)} of experiments ended "significant", instead of 5%. The more often you peek, the more chance "winners" you find. Fix: fix the sample size in advance, or use sequential testing methods.`);
      q('t').innerHTML = t;
    };
    const reset = val => { v = { ...val }; P = []; last = null; draw(); };
    wire(el.querySelector('.ctl'), C, p, val => { if (!v || ['m', 'd', 'n'].some(k => v[k] !== val[k])) reset(val); else draw(); });
    el.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', () => { const a = b.dataset.a; if (a === 'r') return reset(v); for (let i = 0; i < +a; i++) one(); draw(); }));
  }
};

FIGS.coinp = el => {
  const p = 'v' + (uid++) + '_';
  const C = [{ id: 'k', label: L('20 atışta tura sayısı', 'heads in 20 flips'), min: 0, max: 20, step: 1, val: 15 },
    { id: 's', label: L('alternatif', 'alternative'), opts: [['two', L('İki yönlü: para hileli (her iki yöne)', 'Two-sided: the coin is biased (either way)')], ['gt', L('Tek yönlü: para turaya hileli', 'One-sided: the coin favors heads')]], val: 'two' }];
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('p-value\'yu elle görmek: 20 yazı-tura', 'Seeing the p-value: 20 coin flips')}</h3>
<div class="ctl" style="max-width:520px">${controls(C, p)}</div><svg class="ch" data-k="g"></svg><p class="note" data-k="t"></p></div>`;
  const q = k => el.querySelector(`[data-k=${k}]`);
  const pr = Array.from({ length: 21 }, (_, i) => Math.exp(lchoose(20, i) - 20 * Math.LN2));
  wire(el.querySelector('.ctl'), C, p, v => {
    const k = v.k, dev = Math.abs(k - 10), ext = i => v.s === 'two' ? Math.abs(i - 10) >= dev : i >= k;
    const pv = Math.min(1, pr.reduce((a, b, i) => a + (ext(i) ? b : 0), 0));
    const F = frame(q('g'), { x0: -0.6, x1: 20.6, y0: 0, y1: 0.2, h: 220, l: 44, tf: t => fmt(t, 0), yf: t => fmt(t, 2), xl: L('tura sayısı (H0: adil para altında)', 'number of heads (under H0: a fair coin)'), yl: L('olasılık', 'probability') });
    q('g').innerHTML = F.ax + pr.map((y, i) => `<rect x="${F.X(i - 0.4)}" y="${F.Y(y)}" width="${F.X(0.8) - F.X(0)}" height="${F.Y(0) - F.Y(y)}" fill="${ext(i) ? '#e0115f' : 'var(--h0)'}" fill-opacity="${i === k ? 1 : 0.55}"/>`).join('') + `<text x="${F.X(k)}" y="${F.Y(pr[k]) - 6}" text-anchor="middle" font-size="11" font-weight="700" style="fill:var(--ink)">${L('gözlenen', 'observed')}</text>`;
    q('t').innerHTML = L(`H0: para adil (p = 0,5). H1: ${v.s === 'two' ? 'para hileli (p ≠ 0,5)' : 'para turaya hileli (p > 0,5)'}. Pembe bar'lar, adil bir parada en az gözlenen kadar uç sonuçlar. Toplamları p-value = <b>${fmt(pv, 4)}</b>. Düz cümleyle: "Para gerçekten adil olsaydı, ${v.s === 'two' ? `${k} tura kadar dengesiz (iki yönden biri)` : `${k} ya da daha fazla tura`} bir sonuç görme olasılığımız ${pct(pv, 1)} olurdu." ${pv < 0.05 ? 'Bu, α = 0,05\'ten küçük: H0 reddedilir.' : 'Bu, α = 0,05\'ten büyük: H0 reddedilemez (bu, paranın adil olduğunu kanıtlamaz).'}`, `H0: the coin is fair (p = 0.5). H1: ${v.s === 'two' ? 'the coin is biased (p ≠ 0.5)' : 'the coin favors heads (p > 0.5)'}. Pink bars: results at least as extreme as the observed one, for a fair coin. Their sum is the p-value = <b>${fmt(pv, 4)}</b>. In a plain sentence: "If the coin were really fair, the chance of seeing ${v.s === 'two' ? `a result as lopsided as ${k} heads (in either direction)` : `${k} or more heads`} would be ${pct(pv, 1)}." ${pv < 0.05 ? 'That is below α = 0.05: H0 is rejected.' : 'That is above α = 0.05: H0 is not rejected (which doesn\'t prove the coin is fair).'}`);
  });
};

FIGS.dice = el => {
  const p = 'v' + (uid++) + '_';
  const C = [{ id: 'z', label: L('zar', 'die'), opts: [['fair', L('Adil zar: discrete uniform, her yüz 1/6', 'Fair die: discrete uniform, each face 1/6')], ['load', L('Hileli zar: 6 gelme olasılığı 1/3', 'Loaded die: a six with probability 1/3')]], val: 'fair' }];
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('Categorical ve multinomial: zar at, yüzleri say', 'Categorical and multinomial: roll a die, count the faces')}</h3>
<p class="lead">${L('Tek bir atış categorical bir sonuçtur (6 yüzden biri). n atıştaki yüz sayıları multinomial dağılır. Adil zarda bütün yüzler eşit olasılıklı: bu discrete uniform.', 'A single roll is a categorical outcome (one of 6 faces). The face counts in n rolls are multinomial. On a fair die all faces are equally likely: that is the discrete uniform.')}</p>
<div class="ctl" style="max-width:480px">${controls(C, p)}</div><div class="btns"><button class="p" data-a="1">${L('1 atış', '1 roll')}</button><button class="p" data-a="60">+60</button><button class="p" data-a="600">+600</button><button data-a="r">${L('Sıfırla', 'Reset')}</button></div>
<svg class="ch" data-k="g"></svg><p class="note" data-k="t"></p></div>`;
  const q = k => el.querySelector(`[data-k=${k}]`);
  let v, c = [0, 0, 0, 0, 0, 0], last = null;
  const pr = () => v.z === 'fair' ? [1, 1, 1, 1, 1, 1].map(x => x / 6) : [2, 2, 2, 2, 2, 5].map(x => x / 15);
  const roll = () => { const P = pr(); let u = Math.random(), i = 0; while (i < 5 && u > P[i]) { u -= P[i]; i++; } c[i]++; last = i + 1; };
  const draw = () => {
    const n = c.reduce((a, b) => a + b, 0), P = pr(), ym = Math.max(0.4, ...c.map(x => n ? x / n : 0)) * 1.12;
    const F = frame(q('g'), { x0: 0.4, x1: 6.6, y0: 0, y1: ym, h: 220, l: 44, tf: t => fmt(t, 0), yf: t => fmt(t, 2), xl: L('yüz', 'face'), yl: L('oran', 'share') });
    q('g').innerHTML = F.ax + c.map((x, i) => { const y = n ? x / n : 0; return `<rect x="${F.X(i + 0.65)}" y="${F.Y(y)}" width="${F.X(0.7) - F.X(0)}" height="${F.Y(0) - F.Y(y)}" fill="${last === i + 1 ? '#e0115f' : 'var(--h0)'}" fill-opacity=".6"/><text x="${F.X(i + 1)}" y="${F.Y(y) - 4}" text-anchor="middle" font-size="11" style="fill:var(--ink)">${x}</text><line x1="${F.X(i + 0.6)}" x2="${F.X(i + 1.4)}" y1="${F.Y(P[i])}" y2="${F.Y(P[i])}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="4 3"/>`; }).join('');
    const exp = P.map(x => x * n), chi = n ? c.reduce((a, o, i) => a + (o - exp[i]) ** 2 / exp[i], 0) : 0;
    q('t').innerHTML = n === 0 ? L('Bir butona bas. Kesikli çizgiler teorik olasılıklar.', 'Press a button. The dashed lines are the theoretical probabilities.')
      : L(`${n} atış${last ? `, son atış: <b>${last}</b>` : ''}. Bar'ların üstündeki sayılar multinomial sayımlar; beklenen her yüz için n × p. Az atışta bar'lar çizgilerden epey sapar, çok atışta oturur. ${n >= 60 ? `Chi-square istatistiği Σ(gözlenen − beklenen)²/beklenen = <b>${fmt(chi, 1)}</b> (adil zar için 5 df: 11,07'nin üstü "%5'te şüpheli"). Zarın hileli olup olmadığını test etmek tam olarak budur (Chi-square testleri konusu).` : ''}`, `${n} rolls${last ? `, last roll: <b>${last}</b>` : ''}. The numbers on the bars are the multinomial counts; the expected count for each face is n × p. With few rolls the bars wander far from the lines; with many they settle. ${n >= 60 ? `The chi-square statistic Σ(observed − expected)²/expected = <b>${fmt(chi, 1)}</b> (for a fair die, 5 df: above 11.07 is "suspicious at 5%"). Testing whether a die is loaded is exactly this (see the Chi-square tests topic).` : ''}`);
  };
  const reset = val => { v = { ...val }; c = [0, 0, 0, 0, 0, 0]; last = null; draw(); };
  wire(el.querySelector('.ctl'), C, p, val => { if (!v || v.z !== val.z) reset(val); else draw(); });
  el.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', () => { const a = b.dataset.a; if (a === 'r') return reset(v); for (let i = 0; i < +a; i++) roll(); draw(); }));
};

SIMS.ttestlab = {
  get title() { return L('t-test laboratuvarı: one-sample, Welch ve paired', 't-test lab: one-sample, Welch and paired'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const C = [
      { id: 'm', label: L('tasarım', 'design'), opts: [['one', L('One-sample: kahve makinesi 250 ml dolduruyor mu?', 'One-sample: does the coffee machine fill 250 ml?')], ['two', L('İki bağımsız grup: iki kuryenin teslimat süresi', 'Two independent groups: two couriers\' delivery times')], ['pair', L('Paired: aynı çalışanlar eğitimden önce ve sonra', 'Paired: the same employees before and after training')]], val: 'pair' },
      { id: 'd', label: L('gerçek fark Δ', 'true difference Δ'), min: 0, max: 10, step: 0.5, val: 3, f: x => fmt(x, 1) },
      { id: 's', label: L('kişiler arası SD', 'SD between people'), min: 1, max: 15, step: 0.5, val: 6, f: x => fmt(x, 1) },
      { id: 'n', label: L('n (grup başına)', 'n (per group)'), min: 3, max: 60, step: 1, val: 8 },
      { id: 'r', label: L('ikinci grubun SD oranı (Welch)', 'SD ratio of the second group (Welch)'), min: 0.25, max: 4, step: 0.05, val: 1, f: x => fmt(x, 2) },
      { id: 'rho', label: L('önce-sonra korelasyonu (paired)', 'before-after correlation (paired)'), min: 0, max: 0.98, step: 0.02, val: 0.9, f: x => fmt(x, 2) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Bir tasarım seç, gerçek farkı ve gürültüyü ayarla, yeni örneklem çek. Aynı veri doğru ve yanlış test ile analiz ediliyor: farkı tile\'larda gör.', 'Pick a design, set the true difference and the noise, draw a new sample. The same data is analysed with the right and the wrong test: see the difference in the tiles.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:4px 20px">${controls(C, p)}</div><div class="btns"><button class="p" data-a="new">${L('Yeni örneklem', 'New sample')}</button></div>
<svg class="ch" data-k="g"></svg><div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`);
    const pt = (t, df) => 2 * (1 - tCdf(Math.abs(t), df));
    const mean = a => a.reduce((x, y) => x + y, 0) / a.length, vr = a => { const m = mean(a); return a.reduce((x, y) => x + (y - m) ** 2, 0) / (a.length - 1); };
    let v, A = [], B = [];
    const sample = () => {
      const n = v.n;
      if (v.m === 'one') { A = Array.from({ length: n }, () => 250 - v.d + v.s * randn()); B = []; }
      else if (v.m === 'two') { A = Array.from({ length: n }, () => 30 + v.d + v.s * randn()); B = Array.from({ length: n }, () => 30 + v.s * v.r * randn()); }
      else { A = []; B = []; for (let i = 0; i < n; i++) { const z1 = randn(), z2 = v.rho * z1 + Math.sqrt(1 - v.rho * v.rho) * randn(); A.push(60 + v.s * z1); B.push(60 + v.d + v.s * z2); } }
      draw();
    };
    const tile = (cls, val, lab) => `<div class="${cls}"><b>${val}</b><span>${lab}</span></div>`;
    const fp = x => x < 0.0001 ? '< 0,0001'.replace(',', L(',', '.')) : fmt(x, 4);
    const draw = () => {
      const svg = q('g'), W = Math.max(300, svg.clientWidth || 600), H = 230; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px';
      const all = A.concat(B, v.m === 'one' ? [250] : []), lo = Math.min(...all) - 2, hi = Math.max(...all) + 2, Y = y => 200 - (y - lo) / (hi - lo) * 180;
      const cols = v.m === 'one' ? [W / 2] : [W * 0.33, W * 0.67];
      let g = nice(lo, hi, 5).map(t => `<text x="34" y="${Y(t) + 4}" text-anchor="end" font-size="10" style="fill:var(--mute)">${fmt(t, 0)}</text><line x1="38" x2="${W - 10}" y1="${Y(t)}" y2="${Y(t)}" stroke="var(--line)" opacity=".5"/>`).join('');
      const jit = i => ((i * 37) % 21 - 10) * 1.6;
      if (v.m === 'pair') g += A.map((a, i) => `<line x1="${cols[0] + jit(i)}" x2="${cols[1] + jit(i)}" y1="${Y(a)}" y2="${Y(B[i])}" stroke="${B[i] > a ? 'var(--ok)' : '#e0115f'}" stroke-opacity=".6"/>`).join('');
      const dots = (arr, x, c) => arr.map((a, i) => `<circle cx="${x + jit(i)}" cy="${Y(a)}" r="4.5" fill="${c}" fill-opacity=".8"/>`).join('') + `<line x1="${x - 28}" x2="${x + 28}" y1="${Y(mean(arr))}" y2="${Y(mean(arr))}" stroke="var(--ink)" stroke-width="2.5"/>`;
      const nm = v.m === 'one' ? [L('ölçülen ml', 'measured ml')] : v.m === 'two' ? [L('kurye A (dk)', 'courier A (min)'), L('kurye B (dk)', 'courier B (min)')] : [L('önce', 'before'), L('sonra', 'after')];
      g += dots(A, cols[0], 'var(--h0)') + (B.length ? dots(B, cols[1], '#e0115f') : '') + nm.map((t, i) => `<text x="${cols[i]}" y="${H - 6}" text-anchor="middle" font-size="12" style="fill:var(--ink)">${t}</text>`).join('');
      if (v.m === 'one') g += `<line x1="38" x2="${W - 10}" y1="${Y(250)}" y2="${Y(250)}" stroke="#e0115f" stroke-dasharray="6 4" stroke-width="2"/><text x="${W - 12}" y="${Y(250) - 5}" text-anchor="end" font-size="11" style="fill:#e0115f">μ₀ = 250</text>`;
      svg.innerHTML = g;
      const n = v.n; let k = '', t = '';
      if (v.m === 'one') {
        const m = mean(A), se = Math.sqrt(vr(A) / n), tt = (m - 250) / se, df = n - 1, pv = pt(tt, df), ts = tQ(0.975, df);
        k = tile('a', fmt(m, 1), L('örneklem ortalaması', 'sample mean')) + tile('', fmt(tt, 2), `t (df = ${df})`) + tile('x', fp(pv), 'p-value') + tile('', L(`[${fmt(m - ts * se, 1)} ; ${fmt(m + ts * se, 1)}]`, `[${fmt(m - ts * se, 1)}, ${fmt(m + ts * se, 1)}]`), '95% CI');
        t = L(`H0: μ = 250 ml. H1: μ ≠ 250. t = (x̄ − 250) / (s/√n) = ${fmt(tt, 2)}, p = ${fp(pv)}. ${pv < 0.05 ? 'H0 reddedilir: makine ortalamada 250 ml doldurmuyor.' : 'H0 reddedilemez: bu veriyle makinenin ortalamasının 250\'den farklı olduğu söylenemez.'}`, `H0: μ = 250 ml. H1: μ ≠ 250. t = (x̄ − 250) / (s/√n) = ${fmt(tt, 2)}, p = ${fp(pv)}. ${pv < 0.05 ? 'H0 is rejected: on average the machine does not fill 250 ml.' : 'H0 is not rejected: with this data we can\'t say the machine\'s average differs from 250.'}`);
      } else if (v.m === 'two') {
        const ma = mean(A), mb = mean(B), va = vr(A), vb = vr(B), seW = Math.sqrt(va / n + vb / n), tW = (ma - mb) / seW, dfW = (va / n + vb / n) ** 2 / ((va / n) ** 2 / (n - 1) + (vb / n) ** 2 / (n - 1));
        const sp = Math.sqrt(((n - 1) * va + (n - 1) * vb) / (2 * n - 2)), seS = sp * Math.sqrt(2 / n), tS = (ma - mb) / seS, pW = pt(tW, dfW), pS = pt(tS, 2 * n - 2);
        k = tile('a', fmt(ma - mb, 2), L('fark (A − B, dk)', 'difference (A − B, min)')) + tile('x', fp(pW), `Welch p (df = ${fmt(dfW, 1)})`) + tile('', fp(pS), `Student p (df = ${2 * n - 2})`) + tile('', `${fmt(Math.sqrt(va), 1)} / ${fmt(Math.sqrt(vb), 1)}`, 'SD A / SD B');
        t = L(`H0: μ_A = μ_B. H1: μ_A ≠ μ_B. Welch t = ${fmt(tW, 2)}. Grupların SD'leri eşitken Welch ile Student neredeyse aynıdır. SD oranını 1'den uzaklaştır: Student'ın "eşit variance" varsayımı bozulur, Welch ise df'yi düşürerek dürüst kalır. Bu yüzden iki bağımsız grup için varsayılan seçim Welch.`, `H0: μ_A = μ_B. H1: μ_A ≠ μ_B. Welch t = ${fmt(tW, 2)}. When the groups' SDs are equal, Welch and Student are almost the same. Move the SD ratio away from 1: Student's "equal variance" assumption breaks, while Welch stays honest by lowering the df. That's why Welch is the default for two independent groups.`);
      } else {
        const D = B.map((b, i) => b - A[i]), md = mean(D), se = Math.sqrt(vr(D) / n), tP = md / se, pP = pt(tP, n - 1);
        const seU = Math.sqrt(vr(A) / n + vr(B) / n), tU = md / seU, pU = pt(tU, 2 * n - 2);
        k = tile('a', fmt(md, 2), L('ortalama artış (sonra − önce)', 'mean gain (after − before)')) + tile('x', fp(pP), `paired p (df = ${n - 1})`) + tile('', fp(pU), L('yanlış: bağımsız test p', 'wrong: independent test p')) + tile('', fmt(Math.sqrt(vr(D)), 2), L('farkların SD\'si', 'SD of the differences'));
        t = L(`H0: μ_fark = 0. H1: μ_fark ≠ 0. Paired t, her kişinin kendi farkına bakar: kişiler arası büyük farklar (SD ${fmt(v.s, 1)}) birbirini götürür, geriye sadece farkların küçük SD'si kalır. Aynı veriyi bağımsız iki grup gibi test etmek bu gürültüyü geri ekler ve p'yi şişirir. Korelasyonu 0'a indir: iki test birbirine yaklaşır.`, `H0: μ_diff = 0. H1: μ_diff ≠ 0. The paired t looks at each person's own difference: the large differences between people (SD ${fmt(v.s, 1)}) cancel out, leaving only the small SD of the differences. Testing the same data as two independent groups adds that noise back and inflates p. Lower the correlation to 0: the two tests come close.`);
      }
      q('kp').innerHTML = k; q('t').innerHTML = t;
      const show = (id, on) => el.querySelector('#' + p + id).closest('label').style.display = on ? '' : 'none';
      show('r', v.m === 'two'); show('rho', v.m === 'pair');
    };
    wire(el.querySelector('.ctl'), C, p, val => { const ch = !v || ['m', 'd', 's', 'n', 'r', 'rho'].some(x => v[x] !== val[x]); v = { ...val }; if (ch) sample(); else draw(); });
    el.querySelector('[data-a=new]').addEventListener('click', sample);
  }
};

// ---------- assumption tests: Shapiro-Wilk (Royston 1995), incomplete beta/gamma, F and chi-square CDFs ----------
const swTest = xs => {
  const n = xs.length, x = [...xs].sort((a, b) => a - b), m = [];
  for (let i = 1; i <= n; i++) m.push(invPhi((i - 0.375) / (n + 0.25)));
  const mm = m.reduce((s, v) => s + v * v, 0), u = 1 / Math.sqrt(n), a = new Array(n);
  const an = m[n - 1] / Math.sqrt(mm) + 0.221157 * u - 0.147981 * u ** 2 - 2.07119 * u ** 3 + 4.434685 * u ** 4 - 2.706056 * u ** 5;
  if (n > 5) {
    const an1 = m[n - 2] / Math.sqrt(mm) + 0.042981 * u - 0.293762 * u ** 2 - 1.752461 * u ** 3 + 5.682633 * u ** 4 - 3.582633 * u ** 5;
    const phi = (mm - 2 * m[n - 1] ** 2 - 2 * m[n - 2] ** 2) / (1 - 2 * an ** 2 - 2 * an1 ** 2);
    for (let i = 0; i < n; i++) a[i] = m[i] / Math.sqrt(phi);
    a[n - 1] = an; a[0] = -an; a[n - 2] = an1; a[1] = -an1;
  } else {
    const phi = (mm - 2 * m[n - 1] ** 2) / (1 - 2 * an ** 2);
    for (let i = 0; i < n; i++) a[i] = m[i] / Math.sqrt(phi);
    a[n - 1] = an; a[0] = -an;
  }
  const mu = x.reduce((s, v) => s + v, 0) / n, ss = x.reduce((s, v) => s + (v - mu) ** 2, 0);
  const W = Math.min(1, x.reduce((s, v, i) => s + a[i] * v, 0) ** 2 / ss);
  let z;
  if (n <= 11) {
    const g = -2.273 + 0.459 * n, mn = 0.544 - 0.39978 * n + 0.025054 * n ** 2 - 0.0006714 * n ** 3, sg = Math.exp(1.3822 - 0.77857 * n + 0.062767 * n ** 2 - 0.0020322 * n ** 3);
    z = (-Math.log(g - Math.log(1 - W)) - mn) / sg;
  } else {
    const ln = Math.log(n), mn = 0.0038915 * ln ** 3 - 0.083751 * ln ** 2 - 0.31082 * ln - 1.5861, sg = Math.exp(0.0030302 * ln ** 2 - 0.082676 * ln - 0.4803);
    z = (Math.log(1 - W) - mn) / sg;
  }
  return { W, p: W >= 1 ? 1 : 1 - Phi(z) };
};
const betacf = (x, a, b) => {
  let c = 1, d = 1 - (a + b) * x / (a + 1); if (Math.abs(d) < 1e-30) d = 1e-30; d = 1 / d; let h = d;
  for (let m = 1; m <= 300; m++) {
    const m2 = 2 * m; let aa = m * (b - m) * x / ((a + m2 - 1) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30; c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; h *= d * c;
    aa = -(a + m) * (a + b + m) * x / ((a + m2) * (a + m2 + 1));
    d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30; c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; const del = d * c; h *= del;
    if (Math.abs(del - 1) < 1e-12) break;
  }
  return h;
};
const incBeta = (x, a, b) => {
  if (x <= 0) return 0; if (x >= 1) return 1;
  const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? bt * betacf(x, a, b) / a : 1 - bt * betacf(1 - x, b, a) / b;
};
const fSf = (f, d1, d2) => f <= 0 ? 1 : incBeta(d2 / (d2 + d1 * f), d2 / 2, d1 / 2);
const gammaP = (a, x) => {
  if (x <= 0) return 0;
  if (x < a + 1) { let s = 1 / a, t = s; for (let k = 1; k < 500; k++) { t *= x / (a + k); s += t; if (t < s * 1e-14) break; } return s * Math.exp(-x + a * Math.log(x) - lgamma(a)); }
  let b = x + 1 - a, c = 1e30, d = 1 / b, h = d;
  for (let i = 1; i < 500; i++) { const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-30) d = 1e-30; c = b + an / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-14) break; }
  return 1 - Math.exp(-x + a * Math.log(x) - lgamma(a)) * h;
};
const chiSf = (x, k) => 1 - gammaP(k / 2, x / 2);

SIMS.qqlab = {
  get title() { return L('Normality laboratuvarı: histogram, Q-Q plot ve Shapiro-Wilk', 'Normality lab: histogram, Q-Q plot and Shapiro-Wilk'); },
  mount(el) {
    const p = 'v' + (uid++) + '_', NS = [10, 20, 30, 50, 100, 300, 1000, 3000, 5000];
    const SH = [['norm', L('Normal (gerçekten)', 'Normal (truly)')], ['near', L('Neredeyse normal (hafif kalın kuyruk, t10)', 'Almost normal (slightly heavy tails, t10)')], ['skew', L('Sağa çarpık (lognormal: gelir, süre)', 'Right-skewed (lognormal: income, durations)')], ['heavy', L('Kalın kuyruklu (t3: finansal getiriler)', 'Heavy-tailed (t3: financial returns)')], ['unif', L('Uniform (ince kuyruklu)', 'Uniform (light tails)')], ['bimod', L('İki tepeli (iki grup karışmış)', 'Bimodal (two groups mixed)')], ['outl', L('Normal + 2 outlier', 'Normal + 2 outliers')]];
    const C = [{ id: 'sh', label: L('verinin şekli', 'shape of the data'), opts: SH, val: 'skew' }, { id: 'ni', label: 'n', min: 0, max: 8, step: 1, val: 2, f: i => fmt(NS[i], 0) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Bir şekil ve örneklem büyüklüğü seç. Solda histogram ve üstünde normal eğri, sağda Q-Q plot: noktalar kesikli çizginin üstündeyse veri normal gibi davranıyor. Altta Shapiro-Wilk testi. n\'yi büyütüp küçültürken p-value\'nun ve grafiğin ne dediğini karşılaştır.', 'Pick a shape and a sample size. Left: the histogram with a normal curve on top. Right: the Q-Q plot: if the points sit on the dashed line, the data behaves like a normal. Below: the Shapiro-Wilk test. Change n and compare what the p-value says with what the plot says.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:4px 20px">${controls(C, p)}</div><div class="btns"><button class="p" data-a="new">${L('Yeni örneklem', 'New sample')}</button></div>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:8px"><svg class="ch" data-k="h"></svg><svg class="ch" data-k="q"></svg></div><div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`);
    const tdraw = nu => { let s = 0; for (let i = 0; i < nu; i++) s += randn() ** 2; return randn() / Math.sqrt(s / nu); };
    const gen = sh => sh === 'norm' ? randn() : sh === 'near' ? tdraw(10) : sh === 'skew' ? Math.exp(0.6 * randn()) : sh === 'heavy' ? tdraw(3) : sh === 'unif' ? Math.random() : sh === 'bimod' ? randn() + (Math.random() < 0.5 ? -1.6 : 1.6) : randn();
    let v, X = [];
    const sample = () => { const n = NS[v.ni]; X = Array.from({ length: n }, () => gen(v.sh)); if (v.sh === 'outl') { X[0] = 4.8; X[1] = 5.6; } draw(); };
    const fp = x => x < 0.0001 ? (en() ? '< 0.0001' : '< 0,0001') : fmt(x, 4);
    const draw = () => {
      const n = X.length, mu = X.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(X.reduce((a, b) => a + (b - mu) ** 2, 0) / (n - 1)), Z = X.map(x => (x - mu) / sd).sort((a, b) => a - b);
      const sk = Z.reduce((a, z) => a + z ** 3, 0) / n, ku = Z.reduce((a, z) => a + z ** 4, 0) / n - 3, sw = swTest(X);
      // histogram
      const bw = n < 50 ? 0.8 : n < 300 ? 0.5 : 0.25, lo = -4, hi = 4.4, nb = Math.round((hi - lo) / bw), cnt = new Array(nb).fill(0);
      Z.forEach(z => { const b = Math.floor((Math.min(Math.max(z, lo), hi - 1e-9) - lo) / bw); cnt[b]++; });
      const dens = cnt.map(c => c / (n * bw)), ym = Math.max(0.5, ...dens) * 1.08;
      const sh = q('h'); const F = frame(sh, { x0: lo, x1: hi, y0: 0, y1: ym, h: 230, l: 38, yf: y => fmt(y, 1), xl: L('standartlaştırılmış değer z', 'standardized value z') });
      sh.innerHTML = F.ax + dens.map((d, i) => `<rect x="${F.X(lo + i * bw) + 0.5}" y="${F.Y(d)}" width="${Math.max(0.5, F.X(lo + (i + 1) * bw) - F.X(lo + i * bw) - 1)}" height="${F.Y(0) - F.Y(d)}" fill="var(--h0)" fill-opacity=".45"/>`).join('') + `<path d="${path(curve(x => pdf(x), lo, hi), F.X, F.Y)}" fill="none" stroke="#e0115f" stroke-width="2.5"/><text x="${F.X(1.3)}" y="${F.Y(pdf(1.3)) - 8}" font-size="11" style="fill:#e0115f">${L('normal eğri', 'normal curve')}</text>`;
      // Q-Q
      const sq = q('q'), th = Z.map((_, i) => invPhi((i + 1 - 0.375) / (n + 0.25))), lim = Math.min(7, Math.max(3.2, Math.abs(Z[0]), Z[n - 1], Math.abs(th[0])) + 0.3);
      const G = frame(sq, { x0: -lim, x1: lim, y0: -lim, y1: lim, h: 230, l: 38, tf: v => fmt(v, 0), xl: L('normal olsaydı beklenen (teorik quantile)', 'expected if normal (theoretical quantile)'), yl: L('veri (sıralı)', 'data (sorted)') });
      const step = Math.max(1, Math.floor(n / 500)); let pts = '';
      for (let i = 0; i < n; i += step) { const out = Math.abs(Z[i] - th[i]) > 0.5 + 0.1 * Math.abs(th[i]); pts += `<circle cx="${G.X(th[i])}" cy="${G.Y(Math.max(-lim, Math.min(lim, Z[i])))}" r="${n > 300 ? 2.2 : 3.6}" fill="${out ? '#e0115f' : 'var(--h0)'}" fill-opacity=".8"/>`; }
      sq.innerHTML = G.ax + `<line x1="${G.X(-lim)}" y1="${G.Y(-lim)}" x2="${G.X(lim)}" y2="${G.Y(lim)}" stroke="var(--ink)" stroke-dasharray="6 4" stroke-width="1.5"/>` + pts;
      const tile = (c, a, b) => `<div class="${c}"><b>${a}</b><span>${b}</span></div>`;
      q('kp').innerHTML = tile('a', fmt(sw.W, 3), 'Shapiro-Wilk W') + tile(sw.p < 0.05 ? 'x' : '', fp(sw.p), 'p-value') + tile('', fmt(sk, 2), L('skewness (normal: 0)', 'skewness (normal: 0)')) + tile('', fmt(ku, 2), L('excess kurtosis (normal: 0)', 'excess kurtosis (normal: 0)'));
      const desc = {
        norm: L('Noktalar çizginin üstünde, uçlarda hafif titreme normaldir.', 'The points sit on the line; a little wobble at the ends is normal.'),
        near: L('Çizgiye çok yakın, sadece en uçtaki birkaç nokta hafifçe kaçıyor: kuyruklar normalden azıcık kalın.', 'Very close to the line; only the last few points drift a little: the tails are slightly heavier than normal.'),
        skew: L('Muz şekli: sol uç çizginin üstünde, sağ uç yukarı kaçıyor. Sağda uzun kuyruk var (sağa çarpık). Log transform genelde düzeltir.', 'A banana shape: the left end is above the line and the right end shoots up. There is a long right tail (right-skewed). A log transform usually fixes it.'),
        heavy: L('Ters S şekli: sol uç aşağı, sağ uç yukarı kaçıyor. İki kuyruk da normalden kalın: aşırı değerler normalin söylediğinden çok daha sık.', 'An inverted S: the left end drops below and the right end rises above the line. Both tails are heavier than normal: extreme values are far more common than a normal says.'),
        unif: L('S şekli: uçlar çizgiye doğru düzleşiyor. Kuyruk neredeyse yok (ince kuyruk). t-test buna genelde dayanıklıdır.', 'An S shape: the ends flatten towards the middle. There are almost no tails (light tails). The t-test is usually robust to this.'),
        bimod: L('Ortada bir basamak: iki grup karışmış. Burada asıl soru normality değil, "neden iki grup var?" sorusudur.', 'A step in the middle: two groups are mixed. The real question here is not normality but "why are there two groups?"'),
        outl: L('Noktaların neredeyse hepsi çizgide, sağ uçta iki nokta tek başına kaçıyor: bunlar outlier. Önce ne olduklarını araştır.', 'Almost every point is on the line, but two points break away at the right end: outliers. Find out what they are first.') }[v.sh];
      let verdict;
      if (sw.p < 0.05 && Math.abs(sk) < 0.35 && Math.abs(ku) < 1.2 && n >= 300) verdict = L(`Dikkat: n = ${fmt(n, 0)} iken test, pratikte önemsiz küçük sapmaları bile "significant" bulur. Grafiğe bak: t-test ve regression için bu sapma büyük ihtimalle sorun değil.`, `Careful: with n = ${fmt(n, 0)} the test flags even tiny deviations that don't matter in practice. Look at the plot: for a t-test or regression this deviation is most likely harmless.`);
      else if (sw.p >= 0.05 && v.sh !== 'norm' && v.sh !== 'near' && n <= 30) verdict = L(`Dikkat: veri normal değil ama n = ${n} iken test bunu göremeyebilir (düşük power). "Reddedilemedi", "normal" demek değildir.`, `Careful: the data is not normal, but with n = ${n} the test may not see it (low power). "Not rejected" does not mean "normal".`);
      else verdict = sw.p < 0.05 ? L('H0 (veri normal bir dağılımdan geliyor) reddedildi.', 'H0 (the data comes from a normal distribution) is rejected.') : L('H0 reddedilemedi: veri normal ile uyumlu görünüyor.', 'H0 is not rejected: the data looks consistent with a normal.');
      q('t').innerHTML = `<b>Q-Q:</b> ${desc} <b>Test:</b> ${verdict}`;
    };
    wire(el.querySelector('.ctl'), C, p, val => { v = { ...val }; sample(); });
    el.querySelector('[data-a=new]').addEventListener('click', sample);
  }
};

FIGS.qqbuild = el => {
  const D = { a: [22, 25, 27, 28, 30, 33, 35], b: [21, 22, 23, 24, 26, 31, 45] };
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('Q-Q plot nasıl çizilir?', 'How is a Q-Q plot drawn?')}</h3>
<p class="lead">${L('7 teslimat süresi (dakika). Üstte normal eğri 8 eşit alanlı dilime bölünmüş: dilim sınırları, normal bir dağılımdan 7 değer çekseydik "beklenen" 1., 2., …, 7. en küçük değerler. Sonra her sıralı gerçek değeri, kendi sırasındaki beklenen değerle eşleştiririz: bu çiftler Q-Q plot\'un noktalarıdır.', '7 delivery times (minutes). At the top, the normal curve is cut into 8 slices of equal area: the slice borders are the "expected" 1st, 2nd, …, 7th smallest values if we drew 7 values from a normal. Then each sorted real value is paired with the expected value of the same rank: those pairs are the points of the Q-Q plot.')}</p>
<div class="ctl"><label><span>${L('veri', 'data')}</span><select data-k="d"><option value="a">${L('simetrik: 22, 25, 27, 28, 30, 33, 35', 'symmetric: 22, 25, 27, 28, 30, 33, 35')}</option><option value="b">${L('sağa çarpık: 21, 22, 23, 24, 26, 31, 45', 'right-skewed: 21, 22, 23, 24, 26, 31, 45')}</option></select></label></div>
<svg class="ch" data-k="c"></svg><svg class="ch" data-k="q"></svg><p class="note" data-k="t"></p></div>`;
  const q = k => el.querySelector(`[data-k=${k}]`), cols = ['#2a6fdb', '#e0115f', '#0a9f6e', '#f08c00', '#7048e8', '#0b7285', '#c2255c'];
  const draw = () => {
    const x = D[q('d').value], n = 7, th = x.map((_, i) => invPhi((i + 1) / (n + 1)));
    const sc = q('c'); const F = frame(sc, { x0: -3, x1: 3, y0: 0, y1: 0.42, h: 150, l: 14, yt: false, tf: v => fmt(v, 0), xl: L('standart normal (z)', 'standard normal (z)') });
    let g = F.ax; const bd = [-3, ...th, 3];
    for (let i = 0; i < 8; i++) g += `<path d="${area(curve(pdf, bd[i], bd[i + 1], 30), F.X, F.Y)}" fill="${i % 2 ? 'var(--h0)' : '#9bb7e8'}" fill-opacity=".35"/>`;
    g += `<path d="${path(curve(pdf, -3, 3), F.X, F.Y)}" fill="none" stroke="var(--ink)" stroke-width="2"/>`;
    th.forEach((t, i) => g += `<line x1="${F.X(t)}" x2="${F.X(t)}" y1="${F.Y(0)}" y2="${F.Y(pdf(t))}" stroke="${cols[i]}" stroke-width="2.5"/><text x="${F.X(t)}" y="${F.Y(pdf(t)) - 5}" text-anchor="middle" font-size="11" style="fill:${cols[i]}">${fmt(t, 2)}</text>`);
    g += `<text x="${F.X(-2.9)}" y="${F.Y(0.36)}" font-size="11" style="fill:var(--mute)">${L('her dilim alanı = 1/8', 'each slice has area 1/8')}</text>`;
    sc.innerHTML = g;
    const sq = q('q'), mu = x.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(x.reduce((a, b) => a + (b - mu) ** 2, 0) / (n - 1));
    const G = frame(sq, { x0: -1.6, x1: 1.6, y0: 18, y1: 47, h: 240, l: 40, tf: v => fmt(v, 1), yf: v => fmt(v, 0), xl: L('beklenen z (üstteki çizgiler)', 'expected z (the lines above)'), yl: L('gerçek değer (dk)', 'real value (min)') });
    let h = G.ax + `<line x1="${G.X(-1.6)}" y1="${G.Y(mu - 1.6 * sd)}" x2="${G.X(1.6)}" y2="${G.Y(mu + 1.6 * sd)}" stroke="var(--ink)" stroke-dasharray="6 4"/>`;
    x.forEach((v, i) => h += `<circle cx="${G.X(th[i])}" cy="${G.Y(v)}" r="6" fill="${cols[i]}"/><text x="${G.X(th[i]) + (i > 4 ? -9 : 9)}" y="${G.Y(v) + 4}" text-anchor="${i > 4 ? 'end' : 'start'}" font-size="11" style="fill:var(--ink)">${v}</text>`);
    sq.innerHTML = h;
    q('t').innerHTML = q('d').value === 'a' ? L(`Noktalar kesikli çizgiye (ortalama ${fmt(mu, 1)}, SD ${fmt(sd, 1)} olan normal) yakın: veri normal ile uyumlu.`, `The points are close to the dashed line (a normal with mean ${fmt(mu, 1)} and SD ${fmt(sd, 1)}): the data is consistent with a normal.`) : L('İlk 5 nokta birbirine çok yakın ve çizginin üstünde, son nokta (45 dk) çizginin çok üstünde: tipik sağa çarpık "muz" şekli. Çoğu teslimat hızlı, birkaçı çok uzun sürüyor.', 'The first 5 points are bunched together above the line and the last point (45 min) is far above it: the typical right-skewed "banana". Most deliveries are quick, a few take very long.');
  };
  q('d').addEventListener('change', draw); draw();
};

FIGS.levene = el => {
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('Equal variance testleri: Levene, Brown-Forsythe ve Bartlett', 'Equal variance tests: Levene, Brown-Forsythe and Bartlett')}</h3>
<p class="lead">${L('Üç şubede müşterinin bekleme süresi (dakika). H0: üç şubenin variance\'ı eşit. 3. şubenin yayılımını değiştir, kuyrukları kalınlaştır ve üç testin nasıl tepki verdiğine bak.', 'Customer waiting time at three branches (minutes). H0: the three branches have equal variance. Change the spread of branch 3, make the tails heavy, and watch how the three tests react.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:4px 20px"><label><span>${L('3. şubenin SD oranı', 'SD ratio of branch 3')}</span><output data-k="ro"></output><input type="range" data-k="r" min="0.5" max="3" step="0.1" value="1"></label><label><span>${L('n (şube başına)', 'n (per branch)')}</span><output data-k="no"></output><input type="range" data-k="n" min="5" max="100" step="1" value="20"></label><label><span>${L('veri', 'data')}</span><select data-k="sh"><option value="norm">${L('normal', 'normal')}</option><option value="heavy">${L('kalın kuyruklu (t3)', 'heavy-tailed (t3)')}</option></select></label></div>
<div class="btns"><button class="p" data-k="b">${L('Yeni örneklem', 'New sample')}</button><button data-k="b2">${L('1000 kez tekrarla', 'Repeat 1000 times')}</button></div>
<svg class="ch" data-k="s"></svg><div class="kp" data-k="kp"></div><p class="note" data-k="t"></p></div>`;
  const q = k => el.querySelector(`[data-k=${k}]`), colr = ['var(--h0)', '#0a9f6e', '#e0115f'];
  const tdraw = nu => { let s = 0; for (let i = 0; i < nu; i++) s += randn() ** 2; return randn() / Math.sqrt(s / nu); };
  let G = [], rate = null;
  const gen = () => { const r = +q('r').value, n = +q('n').value, h = q('sh').value === 'heavy'; return [1, 1, r].map(s => Array.from({ length: n }, () => 25 + 3 * s * (h ? tdraw(3) / Math.sqrt(3) : randn()))); };
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length, med = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const lev = (G, c) => { const Zs = G.map(g => { const k = c(g); return g.map(x => Math.abs(x - k)); }), N = Zs.flat().length, k = G.length, gm = mean(Zs.flat());
    const sb = Zs.reduce((a, z) => a + z.length * (mean(z) - gm) ** 2, 0), sw = Zs.reduce((a, z) => { const m = mean(z); return a + z.reduce((b, x) => b + (x - m) ** 2, 0); }, 0), F = (N - k) / (k - 1) * sb / sw; return { F, p: fSf(F, k - 1, N - k) }; };
  const bart = G => { const k = G.length, ni = G.map(g => g.length), N = ni.reduce((a, b) => a + b, 0), vi = G.map(g => { const m = mean(g); return g.reduce((a, x) => a + (x - m) ** 2, 0) / (g.length - 1); });
    const sp = vi.reduce((a, v, i) => a + (ni[i] - 1) * v, 0) / (N - k), T = ((N - k) * Math.log(sp) - vi.reduce((a, v, i) => a + (ni[i] - 1) * Math.log(v), 0)) / (1 + (ni.reduce((a, n) => a + 1 / (n - 1), 0) - 1 / (N - k)) / (3 * (k - 1))); return { T, p: chiSf(T, k - 1) }; };
  const fp = x => x < 0.0001 ? (en() ? '< 0.0001' : '< 0,0001') : fmt(x, 4);
  const draw = () => {
    q('ro').textContent = fmt(+q('r').value, 1); q('no').textContent = q('n').value;
    const s = q('s'), W = Math.max(300, s.clientWidth || 600), H = 200; s.setAttribute('viewBox', `0 0 ${W} ${H}`); s.style.height = H + 'px';
    const X = v => 40 + (Math.max(-5, Math.min(55, v)) + 5) / 60 * (W - 55);
    let g = nice(-5, 55, 6).map(t => `<line x1="${X(t)}" x2="${X(t)}" y1="10" y2="${H - 24}" stroke="var(--line)" opacity=".5"/><text x="${X(t)}" y="${H - 8}" text-anchor="middle" font-size="10" style="fill:var(--mute)">${fmt(t, 0)}</text>`).join('');
    G.forEach((grp, j) => { const y0 = 35 + j * 55; g += `<text x="4" y="${y0 + 4}" font-size="11" style="fill:var(--ink)">${L('Ş', 'B')}${j + 1}</text>` + grp.map((x, i) => `<circle cx="${X(x)}" cy="${y0 + ((i * 37) % 17 - 8)}" r="3.2" fill="${colr[j]}" fill-opacity=".7"/>`).join(''); });
    s.innerHTML = g;
    const a = lev(G, mean), b = lev(G, med), c = bart(G), tile = (cl, x, y) => `<div class="${cl}"><b>${x}</b><span>${y}</span></div>`;
    q('kp').innerHTML = tile(a.p < 0.05 ? 'x' : 'a', fp(a.p), 'Levene p (mean)') + tile(b.p < 0.05 ? 'x' : 'a', fp(b.p), 'Brown-Forsythe p (median)') + tile(c.p < 0.05 ? 'x' : 'a', fp(c.p), 'Bartlett p') + (rate ? tile('', rate.map(r => pct(r, 0)).join(' / '), L('1000 tekrarda "reddet" oranı (L / BF / B)', 'rejection rate over 1000 runs (L / BF / B)')) : '');
    const r = +q('r').value, h = q('sh').value === 'heavy';
    q('t').innerHTML = (r === 1 ? L('Şu an variance\'lar gerçekten eşit: her "reddet" bir false positive. ', 'Right now the variances really are equal: every "reject" is a false positive. ') : L(`Şu an 3. şubenin SD'si ${fmt(r, 1)} kat: her "reddet" doğru karar. `, `Right now branch 3 has ${fmt(r, 1)}× the SD: every "reject" is a correct call. `)) + (h ? L('Kalın kuyruklarda Bartlett yanılır: oran 1 iken bile sık sık "variance farklı" der. Brown-Forsythe (median ile) bu yüzden varsayılan seçim. "1000 kez tekrarla" ile oranları gör.', 'With heavy tails Bartlett is fooled: it often says "variances differ" even at ratio 1. That\'s why Brown-Forsythe (median-based) is the default. Use "Repeat 1000 times" to see the rates.') : L('Veri normalken üç test de benzer çalışır; Bartlett biraz daha güçlüdür. Şimdi veriyi "kalın kuyruklu" yap.', 'With normal data the three tests behave alike, and Bartlett is a bit more powerful. Now switch the data to "heavy-tailed".'));
  };
  const fresh = () => { rate = null; G = gen(); draw(); };
  q('b').addEventListener('click', fresh);
  q('b2').addEventListener('click', () => { const c = [0, 0, 0]; for (let i = 0; i < 1000; i++) { const H = gen(); if (lev(H, mean).p < 0.05) c[0]++; if (lev(H, med).p < 0.05) c[1]++; if (bart(H).p < 0.05) c[2]++; } rate = c.map(x => x / 1000); G = gen(); draw(); });
  ['r', 'n', 'sh'].forEach(k => q(k).addEventListener(k === 'sh' ? 'change' : 'input', fresh));
  fresh();
};

// ---------- non-parametric helpers ----------
const rankAll = a => { const idx = a.map((v, i) => [v, i]).sort((x, y) => x[0] - y[0]), r = new Array(a.length); let ties = 0;
  for (let i = 0; i < idx.length;) { let j = i; while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++; const avg = (i + j) / 2 + 1, t = j - i + 1; if (t > 1) ties += t ** 3 - t; for (let k = i; k <= j; k++) r[idx[k][1]] = avg; i = j + 1; }
  return { r, ties }; };
const mwTest = (A, B) => { const n1 = A.length, n2 = B.length, N = n1 + n2, { r, ties } = rankAll(A.concat(B)), R1 = r.slice(0, n1).reduce((s, v) => s + v, 0), U = R1 - n1 * (n1 + 1) / 2;
  const mu = n1 * n2 / 2, sg = Math.sqrt(n1 * n2 / 12 * ((N + 1) - ties / (N * (N - 1)))), z = sg > 0 ? Math.max(0, Math.abs(U - mu) - 0.5) / sg : 0; return { U, R1, R2: N * (N + 1) / 2 - R1, r, p: 2 * (1 - Phi(z)) }; };
const welchP = (A, B) => { const m = a => a.reduce((s, v) => s + v, 0) / a.length, v = a => { const k = m(a); return a.reduce((s, x) => s + (x - k) ** 2, 0) / (a.length - 1); };
  const a = v(A) / A.length, b = v(B) / B.length, t = (m(A) - m(B)) / Math.sqrt(a + b), df = (a + b) ** 2 / (a * a / (A.length - 1) + b * b / (B.length - 1)); return 2 * (1 - tCdf(Math.abs(t), df)); };
const fpv = x => x < 0.0001 ? (en() ? '< 0.0001' : '< 0,0001') : fmt(x, 4);

SIMS.ranklab = {
  get title() { return L('Rank laboratuvarı: Mann-Whitney U ve Welch t-test yan yana', 'Rank lab: Mann-Whitney U and Welch t-test side by side'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const C = [
      { id: 'sh', label: L('verinin şekli', 'shape of the data'), opts: [['norm', L('Normal', 'Normal')], ['heavy', L('Kalın kuyruklu (t3)', 'Heavy-tailed (t3)')], ['skew', L('Sağa çarpık (lognormal)', 'Right-skewed (lognormal)')], ['outl', L('Normal + A grubunda 1 dev outlier', 'Normal + 1 huge outlier in group A')]], val: 'outl' },
      { id: 'd', label: L('gerçek kayma (B − A, SD cinsinden)', 'true shift (B − A, in SDs)'), min: 0, max: 2, step: 0.1, val: 1.5, f: x => fmt(x, 1) },
      { id: 'n', label: L('n (grup başına)', 'n (per group)'), min: 5, max: 60, step: 1, val: 10 }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('İki destek ekibinin yanıt süresi (saat). B ekibi gerçekte daha yavaş. Noktaların üstündeki sayılar rank\'ler: Mann-Whitney değerlere değil, bu sıralara bakar. Bir outlier ekle, şekli değiştir; sonra "1000 kez tekrarla" ile iki testin power\'ını karşılaştır.', 'Response time of two support teams (hours). Team B really is slower. The numbers above the dots are ranks: Mann-Whitney looks at these ranks, not at the values. Add an outlier, change the shape, then use "Repeat 1000 times" to compare the power of the two tests.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:4px 20px">${controls(C, p)}</div><div class="btns"><button class="p" data-a="new">${L('Yeni örneklem', 'New sample')}</button><button data-a="pow">${L('1000 kez tekrarla (power)', 'Repeat 1000 times (power)')}</button></div>
<svg class="ch" data-k="g"></svg><div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`);
    const tdr = nu => { let s = 0; for (let i = 0; i < nu; i++) s += randn() ** 2; return randn() / Math.sqrt(s / nu); };
    const noise = sh => sh === 'heavy' ? tdr(3) / Math.sqrt(3) : sh === 'skew' ? (Math.exp(0.8 * randn()) - Math.exp(0.32)) / 0.95 : randn();
    let v, A = [], B = [], pw = null;
    const gen = () => { const a = Array.from({ length: v.n }, () => 6 + 1.5 * noise(v.sh)), b = Array.from({ length: v.n }, () => 6 + 1.5 * (v.d + noise(v.sh))); if (v.sh === 'outl') a[0] = 6 + 1.5 * 14; return [a, b]; };
    const sample = () => { [A, B] = gen(); draw(); };
    const draw = () => {
      const svg = q('g'), W = Math.max(300, svg.clientWidth || 600), H = 160; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px';
      const all = A.concat(B), lo = Math.min(...all), hi = Math.max(...all), X = x => 46 + (x - lo) / (hi - lo || 1) * (W - 66), mw = mwTest(A, B), show = all.length <= 30;
      let g = nice(lo, hi, 6).map(t => `<line x1="${X(t)}" x2="${X(t)}" y1="12" y2="${H - 22}" stroke="var(--line)" opacity=".5"/><text x="${X(t)}" y="${H - 6}" text-anchor="middle" font-size="10" style="fill:var(--mute)">${fmt(t, 0)}</text>`).join('');
      [[A, 40, 'var(--h0)', 'A', 0], [B, 98, '#e0115f', 'B', A.length]].forEach(([arr, y, c, nm, off]) => {
        g += `<text x="6" y="${y + 4}" font-size="12" font-weight="700" style="fill:${c}">${nm}</text>`;
        const lv = {}; arr.map((x, i) => i).sort((a, b) => arr[a] - arr[b]).forEach((i, k) => lv[i] = k % 3);
        arr.forEach((x, i) => { const jy = show ? 0 : ((i * 37) % 13 - 6); g += `<circle cx="${X(x)}" cy="${y + jy}" r="5" fill="${c}" fill-opacity=".8"/>` + (show ? `<text x="${X(x)}" y="${y + [-10, -21, 19][lv[i]]}" text-anchor="middle" font-size="10" style="fill:var(--ink)">${fmt(mw.r[off + i], mw.r[off + i] % 1 ? 1 : 0)}</text>` : ''); });
      });
      svg.innerHTML = g;
      const m = a => a.reduce((s, x) => s + x, 0) / a.length, md = a => { const s = [...a].sort((x, y) => x - y), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; }, wp = welchP(A, B);
      const tile = (c, a, b) => `<div class="${c}"><b>${a}</b><span>${b}</span></div>`;
      q('kp').innerHTML = tile('', `${fmt(m(A), 1)} / ${fmt(m(B), 1)}`, L('ortalama A / B', 'mean A / B')) + tile('', `${fmt(md(A), 1)} / ${fmt(md(B), 1)}`, L('median A / B', 'median A / B')) + tile(wp < 0.05 ? 'x' : 'a', fpv(wp), 'Welch t p') + tile(mw.p < 0.05 ? 'x' : 'a', fpv(mw.p), `Mann-Whitney p (U = ${fmt(mw.U, 1)})`) + (pw ? tile('', `${pct(pw[0], 0)} / ${pct(pw[1], 0)}`, L('power: t / Mann-Whitney (1000 tekrar)', 'power: t / Mann-Whitney (1000 runs)')) : '');
      const msg = { norm: L('Normal veride iki test neredeyse aynı güçtedir: Mann-Whitney\'in verimi t-test\'in yaklaşık %95\'i. Yani "garanti olsun" diye rank testi seçmek çok az şey kaybettirir.', 'With normal data the two tests have almost the same power: Mann-Whitney is about 95% as efficient as the t-test. So choosing the rank test "to be safe" costs very little.'),
        heavy: L('Kalın kuyruklarda tek tek uç değerler ortalamayı ve SD\'yi şişirir, t-test gücünü kaybeder. Rank\'ler uç değerden etkilenmez: Mann-Whitney genelde açıkça daha güçlüdür.', 'With heavy tails, single extreme values inflate the mean and the SD, and the t-test loses power. Ranks don\'t care how extreme a value is: Mann-Whitney is usually clearly more powerful.'),
        skew: L('Çarpık veride Mann-Whitney de genelde daha güçlüdür. Ama dikkat: şimdi iki test farklı sorular soruyor. t-test ortalamaları, Mann-Whitney "B\'den rastgele biri A\'dan rastgele birinden büyük mü?" sorusunu karşılaştırıyor.', 'With skewed data Mann-Whitney is usually more powerful too. But note that the two tests now ask different questions: the t-test compares means, Mann-Whitney asks "is a random B larger than a random A?".'),
        outl: L('Tek bir dev değer A\'nın ortalamasını B\'nin üstüne çıkarır ve SD\'yi patlatır: Welch farkı göremez. Mann-Whitney için o değer sadece "en büyük rank"tir, 1.000 saat de olsa 30 saat de olsa aynı.', 'One huge value pulls A\'s mean above B\'s and blows up the SD: Welch can\'t see the difference. For Mann-Whitney that value is just "the largest rank", whether it is 1,000 hours or 30 hours.') }[v.sh];
      q('t').innerHTML = `H0: ${L('iki ekibin yanıt süresi dağılımı aynı', 'the two teams have the same distribution of response times')}. H1: ${L('biri sistematik olarak daha büyük', 'one is systematically larger')}. ${msg}`;
    };
    wire(el.querySelector('.ctl'), C, p, val => { v = { ...val }; pw = null; sample(); });
    el.querySelector('[data-a=new]').addEventListener('click', sample);
    el.querySelector('[data-a=pow]').addEventListener('click', () => { let a = 0, b = 0; for (let i = 0; i < 1000; i++) { const [x, y] = gen(); if (welchP(x, y) < 0.05) a++; if (mwTest(x, y).p < 0.05) b++; } pw = [a / 1000, b / 1000]; draw(); });
  }
};

FIGS.signrank = el => {
  const pre = [31, 25, 40, 22, 35, 28, 30, 26], post0 = [36, 27, 45, 21, 41, 30, 38, 29];
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('Wilcoxon signed-rank adım adım', 'Wilcoxon signed-rank step by step')}</h3>
<p class="lead">${L('8 kullanıcının yeni özellikten önce ve sonra günlük uygulama süresi (dakika). Her çubuk bir kullanıcının farkı (sonra − önce), |fark|\'a göre sıralı. Çubuğun altındaki sayı rank\'i. Yeşil rank\'ler W+\'ya, pembe rank\'ler W−\'ye gider.', 'Daily app time (minutes) for 8 users before and after a new feature. Each bar is one user\'s difference (after − before), sorted by |difference|. The number under a bar is its rank. Green ranks go to W+, pink ranks to W−.')}</p>
<div class="ctl"><label><span>${L('7. kullanıcının farkı', 'difference of user 7')}</span><select data-k="o"><option value="8">+8 ${L('dk (orijinal)', 'min (original)')}</option><option value="60">+60 ${L('dk (aşırı uç değer)', 'min (extreme value)')}</option><option value="-8">−8 ${L('dk (yön değişti)', 'min (direction flipped)')}</option></select></label></div>
<svg class="ch" data-k="s"></svg><div class="kp" data-k="kp"></div><p class="note" data-k="t"></p></div>`;
  const q = k => el.querySelector(`[data-k=${k}]`);
  const draw = () => {
    const post = post0.slice(); post[6] = pre[6] + +q('o').value;
    const d = post.map((x, i) => x - pre[i]), { r } = rankAll(d.map(Math.abs)), n = d.length, ord = d.map((_, i) => i).sort((a, b) => Math.abs(d[a]) - Math.abs(d[b]) || a - b);
    const Wp = d.reduce((s, x, i) => s + (x > 0 ? r[i] : 0), 0), Wm = d.reduce((s, x, i) => s + (x < 0 ? r[i] : 0), 0);
    let cnt = 0; const Wmin = Math.min(Wp, Wm); for (let m = 0; m < 1 << n; m++) { let w = 0; for (let i = 0; i < n; i++) if (m >> i & 1) w += r[i]; if (Math.min(w, n * (n + 1) / 2 - w) <= Wmin + 1e-9) cnt++; }
    const pW = cnt / (1 << n), md = d.reduce((s, x) => s + x, 0) / n, sd = Math.sqrt(d.reduce((s, x) => s + (x - md) ** 2, 0) / (n - 1)), tt = md / (sd / Math.sqrt(n)), pT = 2 * (1 - tCdf(Math.abs(tt), n - 1));
    const s = q('s'), W = Math.max(300, s.clientWidth || 600), H = 220; s.setAttribute('viewBox', `0 0 ${W} ${H}`); s.style.height = H + 'px';
    const mx = Math.max(10, ...d.map(Math.abs)), Y0 = 130, Y = v => Y0 - v / mx * 110, bw = (W - 60) / n;
    let g = `<line x1="40" x2="${W - 10}" y1="${Y0}" y2="${Y0}" stroke="var(--ink)"/>`;
    ord.forEach((i, k) => { const x = 46 + k * bw, c = d[i] > 0 ? '#0a9f6e' : '#e0115f'; g += `<rect x="${x}" y="${Math.min(Y(d[i]), Y0)}" width="${bw - 8}" height="${Math.abs(Y(d[i]) - Y0)}" fill="${c}" fill-opacity=".75"/><text x="${x + (bw - 8) / 2}" y="${d[i] > 0 ? Y(d[i]) - 4 : Y(d[i]) + 13}" text-anchor="middle" font-size="11" style="fill:var(--ink)">${d[i] > 0 ? '+' : ''}${d[i]}</text><text x="${x + (bw - 8) / 2}" y="${H - 50}" text-anchor="middle" font-size="12" font-weight="700" style="fill:${c}">${fmt(r[i], r[i] % 1 ? 1 : 0)}</text><text x="${x + (bw - 8) / 2}" y="${H - 34}" text-anchor="middle" font-size="9" style="fill:var(--mute)">${L('k', 'u')}${i + 1}</text>`; });
    g += `<text x="40" y="${H - 50}" text-anchor="end" font-size="10" style="fill:var(--mute)">rank</text><text x="40" y="${H - 12}" font-size="11" style="fill:var(--mute)">${L('|fark| küçükten büyüğe →', '|difference| from small to large →')}</text>`;
    s.innerHTML = g;
    const tile = (c, a, b) => `<div class="${c}"><b>${a}</b><span>${b}</span></div>`;
    q('kp').innerHTML = tile('a', fmt(Wp, 1), 'W+') + tile('x', fmt(Wm, 1), 'W−') + tile(pW < 0.05 ? 'x' : 'a', fpv(pW), L('Wilcoxon p (exact)', 'Wilcoxon p (exact)')) + tile(pT < 0.05 ? 'x' : 'a', fpv(pT), 'paired t p');
    const o = q('o').value;
    q('t').innerHTML = o === '8' ? L('Sadece bir kullanıcı (k4) düştü ve o da en küçük farkla: W− = 1. H0 doğru olsaydı W+ ile W− yaklaşık eşit (18 civarı) olurdu.', 'Only one user (u4) went down, and by the smallest amount: W− = 1. If H0 were true, W+ and W− would be roughly equal (around 18 each).') : o === '60' ? L('Farkı 60 yapınca rank\'i değişmiyor (zaten en büyüğüydü), Wilcoxon p aynı kalıyor. Paired t ise SD patladığı için p\'yi büyütüyor: tek bir uç değer t-test\'i zayıflattı.', 'Making that difference 60 doesn\'t change its rank (it was already the largest), so the Wilcoxon p stays the same. The paired t-test\'s p goes up because the SD explodes: one extreme value weakened the t-test.') : L('En büyük farkın yönü değişince W− = 1 + 8 = 9 oluyor ve test artık anlamlı değil. Wilcoxon büyüklüğü tamamen atmaz: büyük farkların rank\'i büyüktür.', 'When the largest difference flips direction, W− becomes 1 + 8 = 9 and the test is no longer significant. Wilcoxon doesn\'t throw away size completely: large differences get large ranks.');
  };
  q('o').addEventListener('change', draw); draw();
};

FIGS.ks2 = el => {
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('İki örneklem Kolmogorov-Smirnov: ECDF\'ler arasındaki en büyük boşluk', 'Two-sample Kolmogorov-Smirnov: the largest gap between the ECDFs')}</h3>
<p class="lead">${L('İki şehirde teslimat süresi (dakika), şehir başına 50 teslimat. İkisinin de merkezi 30 dakika; sadece B şehrinin yayılımı değişiyor. Basamaklı çizgiler ECDF: "x dakikadan kısa süren teslimatların oranı". D, iki çizgi arasındaki en büyük dikey mesafe.', 'Delivery times (minutes) in two cities, 50 deliveries each. Both are centred at 30 minutes; only the spread of city B changes. The step lines are ECDFs: "share of deliveries faster than x minutes". D is the largest vertical gap between the two lines.')}</p>
<div class="ctl"><label><span>${L('B şehrinin SD oranı', 'SD ratio of city B')}</span><output data-k="ro"></output><input type="range" data-k="r" min="1" max="4" step="0.1" value="3"></label></div>
<svg class="ch" data-k="s"></svg><div class="kp" data-k="kp"></div><p class="note" data-k="t"></p></div>`;
  const q = k => el.querySelector(`[data-k=${k}]`);
  let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rn = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd());
  const Z1 = Array.from({ length: 50 }, rn), Z2 = Array.from({ length: 50 }, rn);
  const ctr = a => { const m = a.reduce((s, x) => s + x, 0) / a.length; return a.map(x => x - m); };
  const z1 = ctr(Z1), z2 = ctr(Z2);
  const ksP = (D, n1, n2) => { const ne = n1 * n2 / (n1 + n2), lam = (Math.sqrt(ne) + 0.12 + 0.11 / Math.sqrt(ne)) * D; let s = 0; for (let k = 1; k < 100; k++) s += 2 * (-1) ** (k - 1) * Math.exp(-2 * k * k * lam * lam); return Math.min(1, Math.max(0, s)); };
  const draw = () => {
    const r = +q('r').value; q('ro').textContent = fmt(r, 1);
    const A = z1.map(z => 30 + 3 * z).sort((a, b) => a - b), B = z2.map(z => 30 + 3 * r * z).sort((a, b) => a - b);
    const ec = (S, x) => { let k = 0; while (k < S.length && S[k] <= x) k++; return k / S.length; };
    let D = 0, at = 0; for (const x of A.concat(B)) { const g = Math.abs(ec(A, x) - ec(B, x)); if (g > D) { D = g; at = x; } }
    const s = q('s'); const F = frame(s, { x0: 0, x1: 60, y0: 0, y1: 1, h: 240, l: 40, yf: v => pct(v, 0), xl: L('dakika', 'minutes') });
    const step = (S, c) => { let d = `M${F.X(0)},${F.Y(0)}`; S.forEach((x, i) => { const xx = F.X(Math.max(0, Math.min(60, x))); d += `L${xx},${F.Y(i / S.length)}L${xx},${F.Y((i + 1) / S.length)}`; }); return `<path d="${d}L${F.X(60)},${F.Y(1)}" fill="none" stroke="${c}" stroke-width="2.2"/>`; };
    s.innerHTML = F.ax + step(A, 'var(--h0)') + step(B, '#e0115f') + `<line x1="${F.X(at)}" x2="${F.X(at)}" y1="${F.Y(ec(A, at))}" y2="${F.Y(ec(B, at))}" stroke="var(--ink)" stroke-width="3"/><text x="${F.X(at) + 6}" y="${(F.Y(ec(A, at)) + F.Y(ec(B, at))) / 2 + 4}" font-size="12" font-weight="700" style="fill:var(--ink)">D = ${fmt(D, 2)}</text><text x="${F.X(2)}" y="${F.Y(0.92)}" font-size="12" style="fill:var(--h0)">A</text><text x="${F.X(2)}" y="${F.Y(0.82)}" font-size="12" style="fill:#e0115f">B</text>`;
    const pk = ksP(D, 50, 50), pm = mwTest(A, B).p, pt = welchP(A, B), tile = (c, a, b) => `<div class="${c}"><b>${a}</b><span>${b}</span></div>`;
    q('kp').innerHTML = tile(pk < 0.05 ? 'x' : 'a', fpv(pk), 'KS p') + tile(pm < 0.05 ? 'x' : 'a', fpv(pm), 'Mann-Whitney p') + tile(pt < 0.05 ? 'x' : 'a', fpv(pt), 'Welch t p');
    q('t').innerHTML = r < 1.4 ? L('İki şehir aynı dağılımdan geliyor gibi: üç test de bir fark görmüyor.', 'The two cities look like the same distribution: none of the three tests sees a difference.') : L('Merkezler aynı olduğu için t-test ve Mann-Whitney bir şey görmez. KS ise şeklin tamamına bakar: B şehrinde hem çok hızlı hem çok yavaş teslimatlar var, bu da ECDF\'ler arasında büyük bir boşluk açıyor.', 'Because the centres are the same, the t-test and Mann-Whitney see nothing. KS looks at the whole shape: city B has both very fast and very slow deliveries, which opens a big gap between the ECDFs.');
  };
  q('r').addEventListener('input', draw); draw();
};

const chiPdf = (x, k) => x <= 0 ? 0 : Math.exp((k / 2 - 1) * Math.log(x) - x / 2 - (k / 2) * Math.LN2 - lgamma(k / 2));
const fisher2 = (a, b, c, d) => { const r1 = a + b, c1 = a + c, N = a + b + c + d, lp = x => lchoose(c1, x) + lchoose(N - c1, r1 - x) - lchoose(N, r1), p0 = lp(a); let s = 0;
  for (let x = Math.max(0, r1 - (N - c1)); x <= Math.min(r1, c1); x++) { const l = lp(x); if (l <= p0 + 1e-7) s += Math.exp(l); } return Math.min(1, s); };

SIMS.chilab = {
  get title() { return L('Chi-square laboratuvarı: gözlenen ve beklenen', 'Chi-square lab: observed vs expected'); },
  mount(el) {
    const P = {
      coffee: { r: [L('Erkek', 'Men'), L('Kadın', 'Women')], c: ['Latte', 'Espresso', 'Cappuccino'], o: [[80, 80, 60], [340, 220, 100]], q: L('Cinsiyet ile kahve tercihi ilişkili mi?', 'Is gender related to coffee choice?') },
      ads: { r: ['Instagram', 'Google', 'E-mail'], c: [L('Satın aldı', 'Bought'), L('Almadı', 'Did not buy')], o: [[48, 452], [30, 470], [62, 438]], q: L('Üç reklam kanalının conversion oranı aynı mı?', 'Do the three ad channels have the same conversion rate?') },
      crash: { r: [L('Sürüm A', 'Version A'), L('Sürüm B', 'Version B')], c: [L('Çöktü', 'Crashed'), L('Çökmedi', 'No crash')], o: [[1, 11], [7, 4]], q: L('İki sürümün çökme oranı farklı mı? (küçük örneklem)', 'Do the two versions crash at different rates? (small sample)') } };
    const MS = [0.1, 0.2, 0.5, 1, 2, 5, 10];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Bir tablo seç, hücrelerdeki sayıları değiştir. Her hücrenin altında H0 (ilişki yok) doğru olsaydı beklenen sayı E ve standardized residual var; renk, hücrenin χ²\'ye ne kadar katkı yaptığını gösteriyor (pembe: beklenenden fazla, mavi: az). "Örneklem büyüklüğü" ile oranları aynı tutup N\'yi değiştir: p değişir, Cramér\'s V değişmez.', 'Pick a table and edit the counts. Under each cell: the count E expected if H0 (no relationship) were true, and the standardized residual. The colour shows how much each cell adds to χ² (pink: more than expected, blue: fewer). Use "sample size" to keep the proportions but change N: p changes, Cramér\'s V doesn\'t.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:4px 20px"><label><span>${L('tablo', 'table')}</span><select data-k="pr"><option value="coffee">${L('Kahve tercihi (2×3)', 'Coffee choice (2×3)')}</option><option value="ads">${L('Reklam kanalları (3×2)', 'Ad channels (3×2)')}</option><option value="crash">${L('Uygulama çökmesi (2×2, küçük)', 'App crashes (2×2, small)')}</option></select></label><label><span>${L('örneklem büyüklüğü (aynı oranlar)', 'sample size (same proportions)')}</span><output data-k="mo"></output><input type="range" data-k="m" min="0" max="6" step="1" value="3"></label></div>
<p data-k="qq" style="font-weight:700;margin:6px 0"></p><div class="tbl" data-k="tb"></div><svg class="ch" data-k="g"></svg><div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`);
    let cur, O;
    const load = () => { cur = P[q('pr').value]; const m = MS[+q('m').value]; O = cur.o.map(r => r.map(v => Math.max(0, Math.round(v * m)))); build(); };
    const build = () => {
      q('qq').textContent = cur.q;
      q('tb').innerHTML = `<table style="min-width:0"><thead><tr><th></th>${cur.c.map(c => `<th>${c}</th>`).join('')}<th>${L('Toplam', 'Total')}</th></tr></thead><tbody>${cur.r.map((r, i) => `<tr><th>${r}</th>${cur.c.map((_, j) => `<td data-c="${i}-${j}" style="text-align:center"><input type="number" min="0" step="1" value="${O[i][j]}" data-i="${i}" data-j="${j}" style="width:3.9em;font:inherit;font-size:.95em;text-align:center;padding:2px"><div style="font-size:.8em;color:var(--mute)" data-e="${i}-${j}"></div></td>`).join('')}<td data-rt="${i}" style="text-align:center"></td></tr>`).join('')}<tr><th>${L('Toplam', 'Total')}</th>${cur.c.map((_, j) => `<td data-ct="${j}" style="text-align:center"></td>`).join('')}<td data-nt style="text-align:center"></td></tr></tbody></table>`;
      q('tb').querySelectorAll('input').forEach(inp => inp.addEventListener('input', () => { O[+inp.dataset.i][+inp.dataset.j] = Math.max(0, Math.round(+inp.value || 0)); calc(); }));
      calc();
    };
    const calc = () => {
      q('mo').textContent = '×' + fmt(MS[+q('m').value], MS[+q('m').value] < 1 ? 1 : 0);
      const R = O.length, Cn = O[0].length, rt = O.map(r => r.reduce((a, b) => a + b, 0)), ct = O[0].map((_, j) => O.reduce((a, r) => a + r[j], 0)), N = rt.reduce((a, b) => a + b, 0);
      let X2 = 0, minE = Infinity;
      O.forEach((r, i) => r.forEach((o, j) => { const E = N ? rt[i] * ct[j] / N : 0, z = E > 0 ? (o - E) / Math.sqrt(E) : 0; X2 += z * z; minE = Math.min(minE, E);
        q('tb').querySelector(`[data-e="${i}-${j}"]`).innerHTML = `E = ${fmt(E, 1)}<br>${L('res.', 'res.')} ${z > 0 ? '+' : ''}${fmt(z, 2)}`;
        const a = Math.min(0.55, Math.abs(z) / 6); q('tb').querySelector(`[data-c="${i}-${j}"]`).style.background = z > 0 ? `rgba(224,17,95,${a})` : `rgba(42,111,219,${a})`; }));
      rt.forEach((v, i) => q('tb').querySelector(`[data-rt="${i}"]`).textContent = fmt(v, 0)); ct.forEach((v, j) => q('tb').querySelector(`[data-ct="${j}"]`).textContent = fmt(v, 0)); q('tb').querySelector('[data-nt]').textContent = fmt(N, 0);
      const df = (R - 1) * (Cn - 1), p = chiSf(X2, df), V = N ? Math.sqrt(X2 / (N * Math.min(R - 1, Cn - 1))) : 0;
      const svg = q('g'), xm = Math.max(df * 4 + 8, Math.min(X2 * 1.15, 80)), ym = Math.max(...curve(x => chiPdf(x, df), 0.05, xm, 200).map(p => p[1])) * 1.1;
      const F = frame(svg, { x0: 0, x1: xm, y0: 0, y1: Math.min(ym, 0.6), h: 200, l: 42, yf: v => fmt(v, 2), xl: `χ² (df = ${df})` });
      const xs = Math.min(X2, xm);
      svg.innerHTML = F.ax + `<path d="${area(curve(x => Math.min(chiPdf(x, df), 0.6), xs, xm, 120), F.X, F.Y)}" fill="#e0115f" fill-opacity=".3"/><path d="${path(curve(x => Math.min(chiPdf(x, df), 0.6), 0.02, xm, 240), F.X, F.Y)}" fill="none" stroke="var(--h0)" stroke-width="2.5"/><line x1="${F.X(xs)}" x2="${F.X(xs)}" y1="${F.Y(0)}" y2="${F.T}" stroke="#e0115f" stroke-width="2.5"/><text x="${F.X(xs) - 6}" y="${F.T + 12}" text-anchor="end" font-size="12" style="fill:#e0115f">χ² = ${fmt(X2, 2)}${X2 > xm ? ' →' : ''}</text>`;
      const tile = (c, a, b) => `<div class="${c}"><b>${a}</b><span>${b}</span></div>`, fp = x => x < 0.0001 ? (en() ? '< 0.0001' : '< 0,0001') : fmt(x, 4);
      let k = tile('a', fmt(X2, 2), `χ² (df = ${df})`) + tile(p < 0.05 ? 'x' : '', fp(p), 'p-value') + tile('', fmt(V, 3), "Cramér's V");
      if (R === 2 && Cn === 2) k += tile('', fp(fisher2(O[0][0], O[0][1], O[1][0], O[1][1])), L('Fisher exact p', 'Fisher exact p'));
      q('kp').innerHTML = k;
      const Vt = V < 0.1 ? L('çok zayıf', 'very weak') : V < 0.3 ? L('zayıf', 'weak') : V < 0.5 ? L('orta', 'moderate') : L('güçlü', 'strong');
      q('t').innerHTML = (minE < 5 ? `<b style="color:#e0115f">${L('Uyarı:', 'Warning:')}</b> ${L(`en küçük beklenen sayı ${fmt(minE, 1)} (< 5): chi-square yaklaşımı güvenilmez. 2×2 tabloda Fisher exact test kullan.`, `the smallest expected count is ${fmt(minE, 1)} (< 5): the chi-square approximation is unreliable. For a 2×2 table use Fisher's exact test.`)} ` : '') + L(`H0: satır ve sütun değişkeni bağımsız. ${p < 0.05 ? 'H0 reddedilir' : 'H0 reddedilemez'} (p ${p < 0.0001 ? '< 0,0001' : '= ' + fmt(p, 4)}). İlişkinin gücü (Cramér's V = ${fmt(V, 2)}): ${Vt}. En renkli hücreler, ilişkinin nereden geldiğini gösterir.`, `H0: the row and column variables are independent. ${p < 0.05 ? 'H0 is rejected' : 'H0 is not rejected'} (p ${p < 0.0001 ? '< 0.0001' : '= ' + fmt(p, 4)}). Strength of the relationship (Cramér's V = ${fmt(V, 2)}): ${Vt}. The most coloured cells show where the relationship comes from.`);
    };
    q('pr').addEventListener('change', () => { q('m').value = 3; load(); }); q('m').addEventListener('input', load); load();
  }
};

FIGS.benford = el => {
  const B = Array.from({ length: 9 }, (_, i) => Math.log10(1 + 1 / (i + 1))), D = { h: [95, 49, 41, 26, 26, 18, 19, 13, 13], f: [31, 36, 33, 35, 34, 32, 33, 34, 32] };
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('Goodness of fit ile sahte fatura avı: Benford yasası', 'Catching fake invoices with goodness of fit: Benford\'s law')}</h3>
<p class="lead">${L('Gerçek dünyadaki birçok tutarda (faturalar, nüfuslar, fiyatlar) ilk basamak 1 olma eğilimindedir: yaklaşık %30\'unun ilk basamağı 1, sadece %5\'inin 9. İnsanlar sayı uydururken basamakları "eşit" dağıtır. 300 faturanın ilk basamağı: çubuklar gözlenen, noktalar Benford\'un beklediği.', 'In many real-world amounts (invoices, populations, prices) the first digit tends to be 1: about 30% start with 1 and only 5% with 9. When people make numbers up, they spread the digits "evenly". First digits of 300 invoices: the bars are observed, the dots are what Benford expects.')}</p>
<div class="ctl"><label><span>${L('defter', 'ledger')}</span><select data-k="d"><option value="h">${L('Gerçek muhasebe kayıtları', 'Real accounting records')}</option><option value="f">${L('Bir çalışanın uydurduğu faturalar', 'Invoices made up by an employee')}</option></select></label></div>
<svg class="ch" data-k="g"></svg><div class="kp" data-k="kp"></div><p class="note" data-k="t"></p></div>`;
  const q = k => el.querySelector(`[data-k=${k}]`);
  const draw = () => {
    const o = D[q('d').value], E = B.map(b => b * 300), X2 = o.reduce((s, v, i) => s + (v - E[i]) ** 2 / E[i], 0), p = chiSf(X2, 8);
    const svg = q('g'); const F = frame(svg, { x0: 0.4, x1: 9.6, y0: 0, y1: 100, h: 220, l: 40, tf: v => Number.isInteger(v) && v >= 1 ? v : '', xl: L('ilk basamak', 'first digit') });
    let g = F.ax; const bw = (F.X(1) - F.X(0)) * 0.62;
    o.forEach((v, i) => { const c = (v - E[i]) ** 2 / E[i]; g += `<rect x="${F.X(i + 1) - bw / 2}" y="${F.Y(v)}" width="${bw}" height="${F.Y(0) - F.Y(v)}" fill="${c > 3.84 ? '#e0115f' : 'var(--h0)'}" fill-opacity=".55"/><circle cx="${F.X(i + 1)}" cy="${F.Y(E[i])}" r="5" fill="var(--ink)"/>`; });
    g += `<path d="${path(B.map((b, i) => [i + 1, b * 300]), F.X, F.Y)}" fill="none" stroke="var(--ink)" stroke-dasharray="4 3"/>`;
    svg.innerHTML = g;
    const tile = (c, a, b) => `<div class="${c}"><b>${a}</b><span>${b}</span></div>`;
    q('kp').innerHTML = tile('a', fmt(X2, 1), 'χ² (df = 8)') + tile(p < 0.05 ? 'x' : '', p < 0.0001 ? (en() ? '< 0.0001' : '< 0,0001') : fmt(p, 3), 'p-value');
    q('t').innerHTML = q('d').value === 'h' ? L('H0: ilk basamaklar Benford dağılımına uyuyor. χ² küçük, p büyük: gerçek kayıtlar beklenene çok yakın. (Sayılar fazla mükemmel uysaydı, yani p 1\'e çok yakın olsaydı, bu da şüpheli olurdu.)', 'H0: the first digits follow Benford\'s distribution. χ² is small and p is large: the real records are very close to what is expected. (A fit that is too perfect, with p extremely close to 1, would also be suspicious.)') : L('Uydurulmuş faturalarda her basamak yaklaşık eşit sıklıkta: 1\'ler çok az, 8 ve 9\'lar çok fazla (pembe çubuklar). χ² dev, p pratikte 0: H0 reddedilir. Denetçiler bu testi, hangi hesapların elle incelenmesi gerektiğine karar vermek için kullanır.', 'In the made-up invoices every digit is about equally common: far too few 1s, far too many 8s and 9s (pink bars). χ² is huge and p is practically 0: H0 is rejected. Auditors use this test to decide which accounts to examine by hand.');
  };
  q('d').addEventListener('change', draw); draw();
};

const fPdf = (x, a, b) => x <= 0 ? 0 : Math.exp(0.5 * a * Math.log(a) + 0.5 * b * Math.log(b) + (a / 2 - 1) * Math.log(x) - ((a + b) / 2) * Math.log(b + a * x) - (lgamma(a / 2) + lgamma(b / 2) - lgamma((a + b) / 2)));

SIMS.anovalab = {
  get title() { return L('ANOVA laboratuvarı: gruplar arası sinyal, grup içi gürültü', 'ANOVA lab: signal between groups, noise within groups'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const C = [
      { id: 'k', label: L('grup sayısı', 'number of groups'), opts: [['3', '3'], ['4', '4'], ['5', '5']], val: '3' },
      { id: 'e', label: L('gerçek ortalamalar arası fark', 'true difference between means'), min: 0, max: 12, step: 0.5, val: 6, f: x => fmt(x, 1) },
      { id: 's', label: L('grup içi SD (gürültü)', 'within-group SD (noise)'), min: 1, max: 15, step: 0.5, val: 6, f: x => fmt(x, 1) },
      { id: 'n', label: L('n (grup başına)', 'n (per group)'), min: 3, max: 30, step: 1, val: 6 }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Farklı öğretim yöntemleriyle sınav puanları. Her grubun ortalaması kısa siyah çizgi, genel ortalama kesikli çizgi. F, "grup ortalamaları genel ortalamadan ne kadar uzak" (sinyal) bölü "noktalar kendi grup ortalamasından ne kadar uzak" (gürültü). Farkı büyüt, gürültüyü azalt, n\'yi artır: F büyür.', 'Exam scores under different teaching methods. Each group\'s mean is the short black line, the grand mean is the dashed line. F is "how far the group means are from the grand mean" (signal) divided by "how far the points are from their own group mean" (noise). Increase the difference, reduce the noise, increase n: F grows.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:4px 20px">${controls(C, p)}</div><div class="btns"><button class="p" data-a="new">${L('Yeni örneklem', 'New sample')}</button></div>
<svg class="ch" data-k="g"></svg><svg class="ch" data-k="b"></svg><svg class="ch" data-k="f"></svg><div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), cols = ['var(--h0)', '#e0115f', '#0a9f6e', '#f08c00', '#7048e8'];
    let v, G = [];
    const sample = () => { const k = +v.k; G = Array.from({ length: k }, (_, j) => { const mu = 70 + v.e * (j - (k - 1) / 2) / Math.max(1, (k - 1) / 2); return Array.from({ length: v.n }, () => mu + v.s * randn()); }); draw(); };
    const draw = () => {
      const k = G.length, n = G[0].length, N = k * n, all = G.flat(), gm = all.reduce((a, b) => a + b, 0) / N, ms = G.map(g => g.reduce((a, b) => a + b, 0) / n);
      const ssb = ms.reduce((a, m) => a + n * (m - gm) ** 2, 0), ssw = G.reduce((a, g, j) => a + g.reduce((b, x) => b + (x - ms[j]) ** 2, 0), 0), d1 = k - 1, d2 = N - k, F = (ssb / d1) / (ssw / d2), pv = fSf(F, d1, d2), eta = ssb / (ssb + ssw);
      const s = q('g'), W = Math.max(300, s.clientWidth || 600), H = 230; s.setAttribute('viewBox', `0 0 ${W} ${H}`); s.style.height = H + 'px';
      const lo = Math.min(...all) - 3, hi = Math.max(...all) + 3, Y = y => 200 - (y - lo) / (hi - lo) * 185, cx = j => 50 + (j + 0.5) * (W - 60) / k;
      let g = nice(lo, hi, 5).map(t => `<line x1="40" x2="${W - 8}" y1="${Y(t)}" y2="${Y(t)}" stroke="var(--line)" opacity=".5"/><text x="34" y="${Y(t) + 4}" text-anchor="end" font-size="10" style="fill:var(--mute)">${fmt(t, 0)}</text>`).join('');
      g += `<line x1="40" x2="${W - 8}" y1="${Y(gm)}" y2="${Y(gm)}" stroke="var(--ink)" stroke-dasharray="6 4"/>`;
      G.forEach((grp, j) => { grp.forEach((x, i) => { const xx = cx(j) - 18 + (i * 37 % 36); g += `<line x1="${xx}" x2="${xx}" y1="${Y(x)}" y2="${Y(ms[j])}" stroke="${cols[j]}" stroke-opacity=".25"/><circle cx="${xx}" cy="${Y(x)}" r="3.6" fill="${cols[j]}" fill-opacity=".85"/>`; });
        g += `<line x1="${cx(j) - 26}" x2="${cx(j) + 26}" y1="${Y(ms[j])}" y2="${Y(ms[j])}" stroke="var(--ink)" stroke-width="3"/><line x1="${cx(j) + 30}" x2="${cx(j) + 30}" y1="${Y(ms[j])}" y2="${Y(gm)}" stroke="${cols[j]}" stroke-width="4"/><text x="${cx(j)}" y="${H - 8}" text-anchor="middle" font-size="12" style="fill:${cols[j]}">${L('Yöntem', 'Method')} ${'ABCDE'[j]}</text>`; });
      s.innerHTML = g;
      const b = q('b'), Wb = Math.max(300, b.clientWidth || 600); b.setAttribute('viewBox', `0 0 ${Wb} 54`); b.style.height = '54px';
      const wB = (Wb - 20) * ssb / (ssb + ssw);
      b.innerHTML = `<rect x="10" y="6" width="${wB}" height="22" fill="#e0115f" fill-opacity=".7"/><rect x="${10 + wB}" y="6" width="${Wb - 20 - wB}" height="22" fill="var(--h0)" fill-opacity=".45"/><text x="12" y="46" font-size="11" style="fill:#e0115f">SS between = ${fmt(ssb, 0)} (${pct(eta, 0)})</text><text x="${Wb - 10}" y="46" text-anchor="end" font-size="11" style="fill:var(--h0)">SS within = ${fmt(ssw, 0)}</text>`;
      const fs = q('f'), xm = Math.max(6, Math.min(F * 1.2, 60)), F2 = frame(fs, { x0: 0, x1: xm, y0: 0, y1: Math.min(1, Math.max(...curve(x => fPdf(x, d1, d2), 0.05, xm, 100).map(p => p[1])) * 1.1), h: 170, l: 40, yf: v => fmt(v, 1), xl: `F (df = ${d1}, ${d2})` }), xs = Math.min(F, xm);
      fs.innerHTML = F2.ax + `<path d="${area(curve(x => fPdf(x, d1, d2), xs, xm, 100), F2.X, F2.Y)}" fill="#e0115f" fill-opacity=".3"/><path d="${path(curve(x => fPdf(x, d1, d2), 0.02, xm, 200), F2.X, F2.Y)}" fill="none" stroke="var(--h0)" stroke-width="2.5"/><line x1="${F2.X(xs)}" x2="${F2.X(xs)}" y1="${F2.Y(0)}" y2="${F2.T}" stroke="#e0115f" stroke-width="2.5"/><text x="${F2.X(xs) - 6}" y="${F2.T + 12}" text-anchor="end" font-size="12" style="fill:#e0115f">F = ${fmt(F, 2)}${F > xm ? ' →' : ''}</text>`;
      const tile = (c, a, l) => `<div class="${c}"><b>${a}</b><span>${l}</span></div>`;
      q('kp').innerHTML = tile('', `${fmt(ssb / d1, 1)} / ${fmt(ssw / d2, 1)}`, 'MS between / MS within') + tile('a', fmt(F, 2), `F (${d1}, ${d2})`) + tile(pv < 0.05 ? 'x' : '', pv < 0.0001 ? (en() ? '< 0.0001' : '< 0,0001') : fmt(pv, 4), 'p-value') + tile('', fmt(eta, 2), 'η² (eta squared)');
      q('t').innerHTML = L(`H0: bütün yöntemlerin gerçek ortalaması aynı (μ_A = μ_B = …). H1: en az biri farklı. ${pv < 0.05 ? 'H0 reddedilir: en az bir yöntem farklı. Hangisi olduğunu söylemek için post-hoc test (Tukey) gerekir.' : 'H0 reddedilemez: grup ortalamalarındaki dağılım, gürültünün tek başına üretebileceği kadar.'} Gerçek fark 0 iken bile F nadiren tam 0 olur: şans da ortalamaları biraz oynatır.`, `H0: all methods have the same true mean (μ_A = μ_B = …). H1: at least one differs. ${pv < 0.05 ? 'H0 is rejected: at least one method differs. To say which, you need a post-hoc test (Tukey).' : 'H0 is not rejected: the spread of the group means is what noise alone could produce.'} Even when the true difference is 0, F is rarely exactly 0: chance also moves the means a little.`);
    };
    wire(el.querySelector('.ctl'), C, p, val => { v = { ...val }; sample(); });
    el.querySelector('[data-a=new]').addEventListener('click', sample);
  }
};

FIGS.multcomp = el => {
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('Çoklu karşılaştırma: düzeltme yok, Bonferroni, Holm ve Benjamini-Hochberg', 'Multiple comparisons: no correction, Bonferroni, Holm and Benjamini-Hochberg')}</h3>
<p class="lead">${L('Bir A/B test dashboard\'unda m tane metrik test ediliyor; bunların sadece bazılarında gerçek bir etki var. 2.000 deney simüle edildi. Her yöntem için: en az bir false positive olan deneylerin oranı (FWER), bulunan "etkilerin" ne kadarının sahte olduğu (FDR) ve gerçek etkilerin ne kadarının bulunduğu (power).', 'An A/B test dashboard tests m metrics; only some of them have a real effect. 2,000 experiments are simulated. For each method: the share of experiments with at least one false positive (FWER), the share of "findings" that are false (FDR), and the share of real effects that are found (power).')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:4px 20px"><label><span>${L('test sayısı m', 'number of tests m')}</span><output data-k="mo"></output><input type="range" data-k="m" min="1" max="50" step="1" value="20"></label><label><span>${L('gerçek etkisi olan test sayısı', 'tests with a real effect')}</span><output data-k="ko"></output><input type="range" data-k="k" min="0" max="50" step="1" value="4"></label></div>
<svg class="ch" data-k="g"></svg><p class="note" data-k="t"></p></div>`;
  const q = k => el.querySelector(`[data-k=${k}]`), M = [[L('Düzeltme yok', 'No correction'), '#e0115f'], ['Bonferroni', 'var(--h0)'], ['Holm', '#7048e8'], ['Benjamini-Hochberg', '#0a9f6e']];
  const draw = () => {
    const m = +q('m').value; if (+q('k').value > m) q('k').value = m; const k = +q('k').value; q('mo').textContent = m; q('ko').textContent = k;
    const R = 2000, fw = [0, 0, 0, 0], fdr = [0, 0, 0, 0], pw = [0, 0, 0, 0];
    for (let r = 0; r < R; r++) {
      const ps = []; for (let i = 0; i < m; i++) { const z = randn() + (i < k ? 2.8 : 0); ps.push([2 * (1 - Phi(Math.abs(z))), i < k]); }
      const srt = ps.map((x, i) => [x[0], i]).sort((a, b) => a[0] - b[0]);
      const rej = [ps.map(x => x[0] < 0.05), ps.map(x => x[0] < 0.05 / m), new Array(m).fill(false), new Array(m).fill(false)];
      for (let j = 0; j < m; j++) { if (srt[j][0] <= 0.05 / (m - j)) rej[2][srt[j][1]] = true; else break; }
      let kmax = -1; for (let j = 0; j < m; j++) if (srt[j][0] <= 0.05 * (j + 1) / m) kmax = j; for (let j = 0; j <= kmax; j++) rej[3][srt[j][1]] = true;
      rej.forEach((rr, t) => { let fp = 0, tp = 0; rr.forEach((x, i) => { if (x) { if (ps[i][1]) tp++; else fp++; } }); if (fp) fw[t]++; if (fp + tp) fdr[t] += fp / (fp + tp); if (k) pw[t] += tp / k; });
    }
    const s = q('g'), W = Math.max(300, s.clientWidth || 600), groups = [['FWER', fw.map(x => x / R)], ['FDR', fdr.map(x => x / R)], ['Power', pw.map(x => k ? x / R : NaN)]], H = 250;
    s.setAttribute('viewBox', `0 0 ${W} ${H}`); s.style.height = H + 'px';
    const Y = v => 200 - v * 180, gw = (W - 50) / 3, bw = gw / 5;
    let g = [0, 0.25, 0.5, 0.75, 1].map(t => `<line x1="40" x2="${W - 6}" y1="${Y(t)}" y2="${Y(t)}" stroke="var(--line)" opacity=".5"/><text x="34" y="${Y(t) + 4}" text-anchor="end" font-size="10" style="fill:var(--mute)">${pct(t, 0)}</text>`).join('') + `<line x1="40" x2="${W - 6}" y1="${Y(0.05)}" y2="${Y(0.05)}" stroke="var(--ink)" stroke-dasharray="4 3"/><text x="${W - 8}" y="${Y(0.05) - 4}" text-anchor="end" font-size="10" style="fill:var(--ink)">5%</text>`;
    groups.forEach(([nm, vals], gi) => { const x0 = 46 + gi * gw + bw * 0.5; vals.forEach((v, t) => { if (!Number.isFinite(v)) return; g += `<rect x="${x0 + t * bw}" y="${Y(v)}" width="${bw - 3}" height="${Y(0) - Y(v)}" fill="${M[t][1]}" fill-opacity=".75"/><text x="${x0 + t * bw + bw / 2 - 1.5}" y="${Y(v) - 3}" text-anchor="middle" font-size="9" style="fill:var(--ink)">${fmt(100 * v, 0)}</text>`; }); g += `<text x="${x0 + 2 * bw}" y="${H - 30}" text-anchor="middle" font-size="12" font-weight="700" style="fill:var(--ink)">${nm}</text>`; });
    let lx = 46; M.forEach(([nm0, c], ii) => { const nm = W < 520 ? [L('Yok', 'None'), 'Bonf.', 'Holm', 'BH'][ii] : nm0; g += `<rect x="${lx}" y="${H - 14}" width="10" height="10" fill="${c}"/><text x="${lx + 13}" y="${H - 5}" font-size="10" style="fill:var(--ink)">${nm}</text>`; lx += 13 + nm.length * 5.6 + 10; });
    s.innerHTML = g;
    q('t').innerHTML = L(`Düzeltme olmadan m = ${m} testte en az bir false positive olasılığı yaklaşık 1 − 0,95^${m} = ${pct(1 - 0.95 ** m, 0)}. Bonferroni ve Holm FWER'i %5'in altında tutar ama gerçek etkileri de kaçırır (Holm her zaman en az Bonferroni kadar güçlüdür). Benjamini-Hochberg farklı bir söz verir: bulunanların ortalama en fazla %5'i sahte olur. Çok sayıda test ve keşif amacı varsa (feature screening, gen analizi, metrik dashboard'u) genelde BH seçilir.`, `With no correction and m = ${m} tests, the chance of at least one false positive is about 1 − 0.95^${m} = ${pct(1 - 0.95 ** m, 0)}. Bonferroni and Holm keep the FWER below 5%, but they also miss real effects (Holm is always at least as powerful as Bonferroni). Benjamini-Hochberg makes a different promise: on average at most 5% of the findings are false. With many tests and an exploratory goal (feature screening, gene studies, metric dashboards), BH is usually the choice.`);
  };
  q('m').addEventListener('change', draw); q('k').addEventListener('change', draw); q('m').addEventListener('input', () => q('mo').textContent = q('m').value); q('k').addEventListener('input', () => q('ko').textContent = q('k').value); draw();
};

FIGS.interact = el => {
  const S = { none: [[3.1, 3.6], [3.9, 4.4]], ours: [[3.08, 3.85], [4.30, 3.85]], cross: [[3.2, 4.3], [4.3, 3.2]] };
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('Interaction plot: etkiler toplanıyor mu?', 'Interaction plot: do the effects add up?')}</h3>
<p class="lead">${L('Ödeme sayfasının iki tasarımı (A, B) ve iki cihaz (mobil, masaüstü). y: kullanıcıların sayfaya verdiği ortalama puan (1-5). Çizgiler paralelse interaction yok: B tasarımının etkisi cihazdan bağımsız. Çizgiler paralel değilse, tasarımın etkisi cihaza bağlı.', 'Two checkout page designs (A, B) and two devices (mobile, desktop). y: the average rating users give the page (1 to 5). If the lines are parallel there is no interaction: design B\'s effect doesn\'t depend on the device. If they aren\'t parallel, the design\'s effect depends on the device.')}</p>
<div class="ctl"><label><span>${L('senaryo', 'scenario')}</span><select data-k="s"><option value="none">${L('Interaction yok (paralel)', 'No interaction (parallel)')}</option><option value="ours" selected>${L('Interaction: B sadece mobilde yardımcı (örnek 3)', 'Interaction: B only helps on mobile (example 3)')}</option><option value="cross">${L('Crossover: her tasarım bir cihazda kazanıyor', 'Crossover: each design wins on one device')}</option></select></label></div>
<svg class="ch" data-k="g"></svg><p class="note" data-k="t"></p></div>`;
  const q = k => el.querySelector(`[data-k=${k}]`);
  const draw = () => {
    const d = S[q('s').value], s = q('g'), W = Math.max(300, s.clientWidth || 600), H = 230; s.setAttribute('viewBox', `0 0 ${W} ${H}`); s.style.height = H + 'px';
    const X = i => 90 + i * (W - 180), Y = v => 200 - (v - 2.8) / 1.8 * 180;
    let g = [3, 3.5, 4, 4.5].map(t => `<line x1="50" x2="${W - 10}" y1="${Y(t)}" y2="${Y(t)}" stroke="var(--line)" opacity=".5"/><text x="44" y="${Y(t) + 4}" text-anchor="end" font-size="10" style="fill:var(--mute)">${fmt(t, 1)}</text>`).join('');
    [L('Mobil', 'Mobile'), L('Masaüstü', 'Desktop')].forEach((t, i) => g += `<text x="${X(i)}" y="${H - 6}" text-anchor="middle" font-size="12" style="fill:var(--ink)">${t}</text>`);
    [['A', 'var(--h0)'], ['B', '#e0115f']].forEach(([nm, c], r) => { g += `<line x1="${X(0)}" y1="${Y(d[r][0])}" x2="${X(1)}" y2="${Y(d[r][1])}" stroke="${c}" stroke-width="3"/>` + d[r].map((v, i) => `<circle cx="${X(i)}" cy="${Y(v)}" r="6" fill="${c}"/><text x="${X(i) + (i ? 10 : -10)}" y="${Y(v) + (r ? -8 : 16)}" text-anchor="${i ? 'start' : 'end'}" font-size="11" style="fill:${c}">${nm}: ${fmt(v, 2)}</text>`).join(''); });
    s.innerHTML = g;
    q('t').innerHTML = { none: L('B her iki cihazda da aynı miktar (+0,8) daha iyi. "B daha iyi" demek yeterli.', 'B is better by the same amount (+0.8) on both devices. "B is better" says it all.'), ours: L('B mobilde +1,2 puan kazandırıyor, masaüstünde hiçbir şey değiştirmiyor. "Ortalamada B daha iyi" demek eksik olur: doğru cümle "B mobilde daha iyi".', 'B adds +1.2 points on mobile and changes nothing on desktop. "B is better on average" would be incomplete: the right sentence is "B is better on mobile".'), cross: L('Her tasarım bir cihazda kazanıyor, ortalamada ise fark sıfır. Sadece main effect\'lere bakan biri "tasarımın etkisi yok" der ve iki fırsatı birden kaçırır: mobilde B, masaüstünde A göster.', 'Each design wins on one device, and on average the difference is zero. Someone who only looks at main effects says "design has no effect" and misses two opportunities: show B on mobile and A on desktop.') }[q('s').value];
  };
  q('s').addEventListener('change', draw); draw();
};

FIGS.cohend = el => {
  const EX = [[0.2, L('Küçük (0,2): yeni bir font, sayfada geçen süreyi çok az uzatıyor. Grafikte zor fark edilir, binlerce kullanıcıda ölçülebilir.', 'Small (0.2): a new font makes people stay on the page a tiny bit longer. Hard to see on a chart, measurable over thousands of users.')], [0.5, L('Orta (0,5): iyi bir özel ders programı sınav puanlarını artırıyor. Dikkatli bakan biri gözüyle fark eder.', 'Medium (0.5): a good tutoring programme raises exam scores. A careful observer can see it with the naked eye.')], [0.8, L('Büyük (0,8): yeni teslimat sistemi süreleri belirgin şekilde kısaltıyor. Herkes fark eder.', 'Large (0.8): a new delivery system clearly shortens delivery times. Everyone notices.')], [2, L('Çok büyük (2): yetişkin erkek ve kadınların boy farkı. İki grup neredeyse ayrı.', 'Very large (2): the height difference between adult men and women. The two groups barely overlap.')]];
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('Cohen\'s d: iki grup kaç standart sapma uzakta?', 'Cohen\'s d: how many standard deviations apart are two groups?')}</h3>
<p class="lead">${L('Mavi: eski durum, pembe: yeni durum. İkisinin de SD\'si 1. d\'yi değiştir ya da bir örnek seç: iki eğrinin ne kadar örtüştüğünü ve bunun gündelik dilde ne demek olduğunu gör.', 'Blue: the old situation, pink: the new one. Both have SD 1. Change d or pick an example: see how much the two curves overlap and what that means in everyday words.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:4px 20px"><label><span>Cohen's d</span><output data-k="do"></output><input type="range" data-k="d" min="0" max="3" step="0.05" value="0.5"></label><label><span>${L('örnek', 'example')}</span><select data-k="ex"><option value="">–</option>${EX.map(([d], i) => `<option value="${i}">d = ${fmt(d, 1)}</option>`).join('')}</select></label></div>
<svg class="ch" data-k="g"></svg><div class="kp" data-k="kp"></div><p class="note" data-k="t"></p></div>`;
  const q = k => el.querySelector(`[data-k=${k}]`);
  const draw = () => {
    const d = +q('d').value; q('do').textContent = fmt(d, 2);
    const s = q('g'), F = frame(s, { x0: -4, x1: 6, y0: 0, y1: 0.45, h: 220, l: 14, yt: false, tf: v => fmt(v, 0), xl: L('standart sapma birimiyle', 'in units of standard deviation') });
    const ov = curve(x => Math.min(pdf(x), pdf(x, d)), -4, 6, 200);
    s.innerHTML = F.ax + `<path d="${area(ov, F.X, F.Y)}" fill="#7048e8" fill-opacity=".25"/><path d="${path(curve(x => pdf(x), -4, 6, 200), F.X, F.Y)}" fill="none" stroke="var(--h0)" stroke-width="2.5"/><path d="${path(curve(x => pdf(x, d), -4, 6, 200), F.X, F.Y)}" fill="none" stroke="#e0115f" stroke-width="2.5"/><line x1="${F.X(0)}" x2="${F.X(0)}" y1="${F.Y(0)}" y2="${F.Y(0.4)}" stroke="var(--h0)" stroke-dasharray="4 3"/><line x1="${F.X(d)}" x2="${F.X(d)}" y1="${F.Y(0)}" y2="${F.Y(0.4)}" stroke="#e0115f" stroke-dasharray="4 3"/>` + (d > 0.15 ? `<line x1="${F.X(0)}" x2="${F.X(d)}" y1="${F.Y(0.42)}" y2="${F.Y(0.42)}" stroke="var(--ink)" stroke-width="2"/><text x="${F.X(d / 2)}" y="${F.Y(0.42) - 5}" text-anchor="middle" font-size="12" font-weight="700" style="fill:var(--ink)">d = ${fmt(d, 2)}</text>` : '');
    const ovl = 2 * Phi(-d / 2), ps = Phi(d / Math.SQRT2), u3 = Phi(d), nn = d > 0.05 ? Math.ceil(2 * (2.8016 / d) ** 2 + 1) : NaN, tile = (c, a, b) => `<div class="${c}"><b>${a}</b><span>${b}</span></div>`;
    q('kp').innerHTML = tile('', pct(ovl, 0), L('iki grubun örtüşmesi', 'overlap of the two groups')) + tile('a', pct(ps, 0), L('rastgele bir "yeni" > rastgele bir "eski"', 'a random "new" > a random "old"')) + tile('', pct(u3, 0), L('"yeni"lerin eski ortalamayı geçen kısmı', 'share of "new" above the old mean')) + tile('x', Number.isFinite(nn) ? fmt(nn, 0) : '–', L('%80 power için grup başına n (yaklaşık)', 'n per group for 80% power (approx.)'));
    const sz = d < 0.2 ? L('önemsiz', 'negligible') : d < 0.5 ? L('küçük', 'small') : d < 0.8 ? L('orta', 'medium') : L('büyük', 'large'), i = q('ex').value;
    q('t').innerHTML = (i !== '' ? EX[+i][1] + ' ' : '') + L(`Kaba kurala göre d = ${fmt(d, 2)} ${sz} bir etki. Örtüşme ${pct(ovl, 0)}: ${ovl > 0.5 ? 'iki grubun çoğu aynı değer aralığında' : 'iki grup büyük ölçüde ayrışmış'}. Bu farkı p < 0,05 ile yakalamak için grup başına yaklaşık ${Number.isFinite(nn) ? fmt(nn, 0) : '∞'} kişi gerekir.`, `By the rough rule, d = ${fmt(d, 2)} is a ${sz} effect. Overlap ${pct(ovl, 0)}: ${ovl > 0.5 ? 'most of the two groups share the same range of values' : 'the two groups are mostly separate'}. To detect it with p < 0.05 (80% of the time) you need about ${Number.isFinite(nn) ? fmt(nn, 0) : '∞'} people per group.`);
  };
  q('d').addEventListener('input', () => { q('ex').value = ''; draw(); }); q('ex').addEventListener('change', () => { if (q('ex').value !== '') q('d').value = EX[+q('ex').value][0]; draw(); }); draw();
};

SIMS.abplan = {
  get title() { return L('A/B test planlayıcı: kaç kullanıcı, kaç gün?', 'A/B test planner: how many users, how many days?'); },
  mount(el) {
    const p = 'v' + (uid++) + '_', TR = [1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000, 500000];
    const C = [
      { id: 'b', label: L('baseline conversion', 'baseline conversion'), min: 0.5, max: 50, step: 0.5, val: 10, f: x => pct(x / 100, 1) },
      { id: 'm', label: L('yakalamak istediğin en küçük göreli artış (MDE)', 'smallest relative lift you want to detect (MDE)'), min: 1, max: 50, step: 1, val: 10, f: x => pct(x / 100, 0) },
      { id: 'pw', label: 'power', min: 50, max: 95, step: 5, val: 80, f: x => pct(x / 100, 0) },
      { id: 'a', label: 'α', opts: [['0.01', '0,01'.replace(',', L(',', '.'))], ['0.05', L('0,05', '0.05')], ['0.1', L('0,10', '0.10')]], val: '0.05' },
      { id: 't', label: L('günlük ziyaretçi (iki grup toplam)', 'daily visitors (both groups together)'), min: 0, max: 8, step: 1, val: 3, f: i => fmt(TR[i], 0) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Testi başlatmadan önce dört şeye karar ver: bugünkü conversion (baseline), kaçırmak istemediğin en küçük artış (MDE), power ve α. Gerekli örneklem büyüklüğü bunlardan çıkar; trafiğinle bölünce testin kaç gün sürmesi gerektiğini verir. MDE\'yi yarıya indir: gereken kullanıcı sayısı yaklaşık 4 katına çıkar.', 'Before starting the test, decide four things: today\'s conversion (baseline), the smallest lift you don\'t want to miss (MDE), the power and α. The required sample size follows from these; divided by your traffic, it gives how many days the test must run. Halve the MDE: the required number of users roughly quadruples.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:4px 20px">${controls(C, p)}</div>
<svg class="ch" data-k="g"></svg><div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`);
    const nNeed = (p0, rel, a, pw) => { const p1 = p0 * (1 + rel), z = invPhi(1 - a / 2) + invPhi(pw); return z * z * (p0 * (1 - p0) + p1 * (1 - p1)) / (p1 - p0) ** 2; };
    const draw = v => {
      const p0 = v.b / 100, rel = v.m / 100, a = +v.a, pw = v.pw / 100, n = Math.ceil(nNeed(p0, rel, a, pw)), tr = TR[v.t], days = 2 * n / tr;
      const svg = q('g'), lo = 1, hi = 50, ny = m => Math.log10(nNeed(p0, m / 100, a, pw)), y0 = Math.floor(ny(50)), y1 = Math.ceil(ny(1));
      const F = frame(svg, { x0: lo, x1: hi, y0, y1, h: 240, t: 26, l: 62, tf: x => pct(x / 100, 0), yf: y => fmt(10 ** y, 0), xl: L('MDE (göreli artış)', 'MDE (relative lift)'), yl: L('grup başına n (log ölçek)', 'n per group (log scale)') });
      svg.innerHTML = F.ax + `<path d="${path(curve(ny, lo, hi, 150), F.X, F.Y)}" fill="none" stroke="var(--h0)" stroke-width="2.5"/><circle cx="${F.X(v.m)}" cy="${F.Y(ny(v.m))}" r="7" fill="#e0115f"/><text x="${F.X(v.m) + 10}" y="${F.Y(ny(v.m)) - 8}" font-size="12" style="fill:#e0115f">${fmt(n, 0)}</text>`;
      const tile = (c, x, l) => `<div class="${c}"><b>${x}</b><span>${l}</span></div>`;
      q('kp').innerHTML = tile('a', fmt(n, 0), L('grup başına kullanıcı', 'users per group')) + tile('', fmt(2 * n, 0), L('toplam', 'total')) + tile('x', days < 1 ? L('< 1 gün', '< 1 day') : fmt(Math.ceil(days), 0) + L(' gün', ' days'), L('gereken süre', 'duration needed')) + tile('', `${pct(p0, 1)} → ${pct(p0 * (1 + rel), 2)}`, L('yakalanacak fark', 'difference to detect'));
      q('t').innerHTML = L(`Yorum: B gerçekten ${pct(p0, 1)}'dan ${pct(p0 * (1 + rel), 2)}'a çıkarıyorsa, grup başına ${fmt(n, 0)} kullanıcıyla bunu %${v.pw} ihtimalle yakalarsın. ${days < 7 ? 'Süre 1 haftadan kısa çıksa bile testi en az 1 tam hafta çalıştır: hafta içi ve hafta sonu kullanıcıları farklı davranır.' : days > 56 ? 'Bu kadar uzun bir test pratik değil: daha büyük bir MDE kabul et, daha hassas bir metrik seç ya da variance reduction (CUPED) kullan.' : 'Süreyi tam haftalara yuvarla ve test bitmeden sonuca bakıp karar verme.'}`, `Reading: if B really moves conversion from ${pct(p0, 1)} to ${pct(p0 * (1 + rel), 2)}, ${fmt(n, 0)} users per group catch it ${v.pw}% of the time. ${days < 7 ? 'Even if this is under a week, run the test for at least 1 full week: weekday and weekend users behave differently.' : days > 56 ? 'A test this long isn\'t practical: accept a bigger MDE, pick a more sensitive metric, or use variance reduction (CUPED).' : 'Round the duration up to whole weeks, and don\'t decide by looking at the result before the test ends.'}`);
    };
    wire(el.querySelector('.ctl'), C, p, draw);
  }
};

FIGS.peeking = el => {
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('Peeking: her gün bakıp ilk p < 0,05\'te durmak', 'Peeking: looking every day and stopping at the first p < 0.05')}</h3>
<p class="lead">${L('30 günlük testler. Her çizgi bir testin z istatistiğinin günden güne yolu. Kesikli çizgiler ±1,96 (p = 0,05). Mor eğri bir sequential sınır: başta çok sıkı, sonda 1,96\'ya yakın. "A/A" seçiliyken iki grup aynı: sınırı geçen her çizgi bir false positive.', '30-day tests. Each line is one test\'s z statistic day by day. The dashed lines are ±1.96 (p = 0.05). The purple curve is a sequential boundary: very strict early, close to 1.96 at the end. With "A/A" selected the two groups are identical: every line that crosses a boundary is a false positive.')}</p>
<div class="ctl"><label><span>${L('gerçek durum', 'truth')}</span><select data-k="s"><option value="0">${L('A/A: hiç fark yok', 'A/A: no difference at all')}</option><option value="1">${L('Gerçek bir etki var (sonda %80 power)', 'A real effect (80% power at the end)')}</option></select></label></div>
<div class="btns"><button class="p" data-k="b">${L('1000 yeni test', '1000 new tests')}</button></div>
<svg class="ch" data-k="g"></svg><div class="kp" data-k="kp"></div><p class="note" data-k="t"></p></div>`;
  const q = k => el.querySelector(`[data-k=${k}]`), K = 30, c = 2.15, bnd = k => c * Math.sqrt(K / k);
  const run = () => {
    const mu = q('s').value === '1' ? 2.8 / Math.sqrt(K) : 0, R = 1000, paths = [], hit = [0, 0, 0];
    for (let r = 0; r < R; r++) { let S = 0, a = false, b = false; const pth = []; for (let k = 1; k <= K; k++) { S += mu + randn(); const z = S / Math.sqrt(k); pth.push(z); if (Math.abs(z) > 1.96) a = true; if (Math.abs(z) > bnd(k)) b = true; } if (Math.abs(pth[K - 1]) > 1.96) hit[0]++; if (a) hit[1]++; if (b) hit[2]++; if (r < 25) paths.push(pth); }
    const s = q('g'), F = frame(s, { x0: 1, x1: K, y0: -4.5, y1: 6.5, h: 250, l: 34, tf: v => fmt(v, 0), yf: v => fmt(v, 0), xl: L('gün', 'day'), yl: 'z' });
    let g = F.ax + [1.96, -1.96].map(z => `<line x1="${F.X(1)}" x2="${F.X(K)}" y1="${F.Y(z)}" y2="${F.Y(z)}" stroke="#e0115f" stroke-dasharray="6 4" stroke-width="1.5"/>`).join('');
    g += `<path d="${path(curve(k => Math.min(6.5, bnd(k)), 1, K, 60), F.X, F.Y)}" fill="none" stroke="#7048e8" stroke-width="2.5"/><path d="${path(curve(k => Math.max(-4.5, -bnd(k)), 1, K, 60), F.X, F.Y)}" fill="none" stroke="#7048e8" stroke-width="2.5"/>`;
    paths.forEach(pth => { const cross = pth.some(z => Math.abs(z) > 1.96); g += `<path d="${path(pth.map((z, i) => [i + 1, Math.max(-4.5, Math.min(6.5, z))]), F.X, F.Y)}" fill="none" stroke="${cross ? '#e0115f' : 'var(--h0)'}" stroke-opacity="${cross ? 0.7 : 0.35}" stroke-width="1.4"/>`; });
    s.innerHTML = g;
    const tile = (cl, x, l) => `<div class="${cl}"><b>${x}</b><span>${l}</span></div>`, aa = q('s').value === '0', lab = aa ? L('false positive oranı', 'false positive rate') : 'power';
    q('kp').innerHTML = tile('a', pct(hit[0] / R, 1), L(`sadece 30. günde bak: ${lab}`, `look only on day 30: ${lab}`)) + tile('x', pct(hit[1] / R, 1), L(`her gün bak, ilk p < 0,05'te dur: ${lab}`, `look daily, stop at first p < 0.05: ${lab}`)) + tile('', pct(hit[2] / R, 1), L(`her gün bak, sequential sınır: ${lab}`, `look daily, sequential boundary: ${lab}`));
    q('t').innerHTML = aa ? L('Hiçbir fark yokken bile, her gün bakıp ilk "anlamlı" anda durmak false positive oranını %5\'ten yaklaşık %25-30\'a çıkarır: z rastgele dolaşır ve 30 denemede bir kez ±1,96\'yı geçmesi kolaydır. Sequential sınır her gün bakmana izin verir ve oranı yine %5 civarında tutar.', 'Even with no difference at all, looking daily and stopping at the first "significant" moment raises the false positive rate from 5% to about 25-30%: z wanders randomly, and crossing ±1.96 once in 30 tries is easy. The sequential boundary lets you look every day and still keeps the rate around 5%.') : L('Gerçek bir etki varken sequential sınır, sona kadar beklemeye göre çok az power kaybettirir; büyük etkilerde ise testi erken bitirmeni sağlar. Naive peeking\'in yüksek "power"ı bedava değil: A/A\'da gördüğün false positive\'lerle ödenir.', 'With a real effect, the sequential boundary loses very little power compared with waiting until the end, and with big effects it lets you stop early. Naive peeking\'s higher "power" isn\'t free: you pay for it with the false positives you saw in the A/A case.');
  };
  q('b').addEventListener('click', run); q('s').addEventListener('change', run); run();
};

// ---------- graph helpers (graph theory part) ----------
// nodes: [{x,y,l,c}] in 0..1 coords; edges: [{a,b,w,d (directed),k (curve offset),c (color),sw}]
let gmk = 0;
const gsvg = (W, H, nodes, edges, o = {}) => {
  const id = 'gm' + (gmk++), R = o.r || 15, pad = o.pad ?? 24, P = n => [pad + n.x * (W - 2 * pad), pad + n.y * (H - 2 * pad)];
  let s = `<defs><marker id="${id}" viewBox="0 0 10 10" refX="10" refY="5" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="12" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="var(--ink)"/></marker></defs>`;
  edges.forEach(e => {
    const [x1, y1] = P(nodes[e.a]), [x2, y2] = P(nodes[e.b]), c = e.c || 'var(--mute)', sw = e.sw || 2;
    if (e.a === e.b) { s += `<path d="M${x1 - 6},${y1 - R + 2} C${x1 - 28},${y1 - 48} ${x1 + 28},${y1 - 48} ${x1 + 6},${y1 - R + 2}" fill="none" stroke="${c}" stroke-width="${sw}"/>`; return; }
    const dx = x2 - x1, dy = y2 - y1, L0 = Math.hypot(dx, dy) || 1, ux = dx / L0, uy = dy / L0, k = e.k || 0;
    const sx = x1 + ux * R, sy = y1 + uy * R, ex = x2 - ux * (R + (e.d ? 2 : 0)), ey = y2 - uy * (R + (e.d ? 2 : 0)), mx = (sx + ex) / 2 - uy * k, my = (sy + ey) / 2 + ux * k;
    s += `<path d="M${sx.toFixed(1)},${sy.toFixed(1)} Q${mx.toFixed(1)},${my.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}" fill="none" stroke="${c}" stroke-width="${sw}"${e.d ? ` marker-end="url(#${id})"` : ''}${e.dash ? ' stroke-dasharray="5 4"' : ''}/>`;
    if (e.w !== undefined) { const lx = (sx + 2 * mx + ex) / 4, ly = (sy + 2 * my + ey) / 4; s += `<rect x="${lx - 11}" y="${ly - 9}" width="22" height="17" rx="4" fill="var(--bg,#fff)" stroke="var(--line)"/><text x="${lx}" y="${ly + 4}" text-anchor="middle" font-size="11" style="fill:var(--ink)">${e.w}</text>`; }
  });
  nodes.forEach((n, i) => { const [x, y] = P(n); s += `<circle cx="${x}" cy="${y}" r="${R}" fill="${n.c || 'var(--h0)'}" fill-opacity="${n.o ?? 0.9}" stroke="${n.sc || 'none'}" stroke-width="3"/><text x="${x}" y="${y + 4}" text-anchor="middle" font-size="${R > 12 ? 12 : 10}" font-weight="700" style="fill:#fff">${n.l ?? i + 1}</text>`; });
  return s;
};

FIGS.graphtypes = el => {
  const C = '#e0115f', G = '#0a9f6e';
  const P = [
    [L('Undirected: arkadaşlık', 'Undirected: friendship'), L('Ali–Ece arkadaşsa Ece–Ali de arkadaştır.', 'If Ali–Ece are friends, Ece–Ali are too.'), [{ x: .1, y: .2, l: 'A' }, { x: .9, y: .15, l: 'E' }, { x: .5, y: .9, l: 'M' }, { x: .55, y: .45, l: 'S' }], [[0, 1], [0, 3], [1, 3], [3, 2]].map(([a, b]) => ({ a, b }))],
    [L('Directed: takip etme', 'Directed: following'), L('Sen bir ünlüyü takip edersin, o seni etmez.', 'You follow a celebrity; they don\'t follow you.'), [{ x: .1, y: .2, l: 'A' }, { x: .9, y: .15, l: 'B' }, { x: .5, y: .9, l: 'C' }, { x: .55, y: .45, l: 'D' }], [{ a: 0, b: 1, d: 1 }, { a: 2, b: 3, d: 1 }, { a: 3, b: 1, d: 1 }, { a: 1, b: 3, d: 1, k: 18 }]],
    [L('Weighted: yol mesafesi (km)', 'Weighted: road distance (km)'), L('Edge\'in bir değeri var: km, TL, süre, benzerlik.', 'Each edge carries a value: km, money, time, similarity.'), [{ x: .1, y: .2, l: 'İst' }, { x: .9, y: .2, l: 'Ank' }, { x: .5, y: .9, l: 'İzm' }], [{ a: 0, b: 1, w: 450 }, { a: 0, b: 2, w: 480 }, { a: 1, b: 2, w: 590 }]],
    [L('Bipartite: kullanıcı–ürün', 'Bipartite: user–product'), L('Edge\'ler sadece iki grup arasında: kullanıcı ürünle bağlı, kullanıcı kullanıcıyla değil.', 'Edges only go between the two groups: users link to products, never to users.'), [{ x: .1, y: .1, l: 'u1' }, { x: .1, y: .5, l: 'u2' }, { x: .1, y: .9, l: 'u3' }, { x: .9, y: .25, l: 'p1', c: C }, { x: .9, y: .75, l: 'p2', c: C }], [[0, 3], [1, 3], [1, 4], [2, 4]].map(([a, b]) => ({ a, b }))],
    [L('Multigraph: aynı çift arasında birden çok edge', 'Multigraph: several edges between the same pair'), L('İki hesap arasında 3 ayrı para transferi.', 'Three separate money transfers between two accounts.'), [{ x: .1, y: .5, l: 'X' }, { x: .9, y: .5, l: 'Y', c: G }], [{ a: 0, b: 1, k: -26 }, { a: 0, b: 1 }, { a: 0, b: 1, k: 26 }, { a: 1, b: 1 }]],
    ['Complete K₅', L('Herkes herkesle bağlı: 5 kişilik bir lig, 5·4/2 = 10 maç.', 'Everyone is linked to everyone: a 5-team league, 5·4/2 = 10 matches.'), Array.from({ length: 5 }, (_, i) => ({ x: .5 + .45 * Math.sin(2 * Math.PI * i / 5), y: .5 - .45 * Math.cos(2 * Math.PI * i / 5) })), (() => { const e = []; for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) e.push({ a: i, b: j }); return e; })()]];
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('Graph türleri, her biri gerçek bir örnekle', 'Kinds of graphs, each with a real example')}</h3>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px">${P.map((_, i) => `<div><svg class="ch" data-i="${i}"></svg><p class="cap" data-c="${i}"></p></div>`).join('')}</div></div>`;
  P.forEach(([t, c, n, e], i) => { const s = el.querySelector(`[data-i="${i}"]`), W = Math.max(220, s.clientWidth || 260), H = 150; s.setAttribute('viewBox', `0 0 ${W} ${H}`); s.style.height = H + 'px'; s.innerHTML = gsvg(W, H, n, e, { r: 14, pad: 26 }); el.querySelector(`[data-c="${i}"]`).innerHTML = `<b style="color:var(--ink)">${t}</b><br>${c}`; });
};

SIMS.graphbuild = {
  get title() { return L('Graph kurucu: tıkla, bağla, adjacency matrix\'i izle', 'Graph builder: click, connect, watch the adjacency matrix'); },
  mount(el) {
    const PR = {
      friends: { d: false, n: [[.15, .25], [.5, .1], [.85, .3], [.3, .75], [.7, .8]], e: [[0, 1], [0, 3], [1, 2], [1, 3], [1, 4], [3, 4]], lab: ['Ali', 'Ece', 'Can', 'Su', 'Ada'] },
      follow: { d: true, n: [[.15, .25], [.5, .1], [.85, .3], [.3, .75], [.7, .8]], e: [[0, 1], [2, 1], [3, 1], [4, 1], [1, 4], [3, 0]], lab: ['A', 'B', 'C', 'D', 'E'] },
      bip: { d: false, n: [[.12, .15], [.12, .5], [.12, .85], [.88, .3], [.88, .7]], e: [[0, 3], [1, 3], [1, 4], [2, 4]], lab: ['u1', 'u2', 'u3', 'p1', 'p2'] },
      empty: { d: false, n: [], e: [], lab: [] } };
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Boş bir yere tıkla: yeni node. Bir node\'a, sonra başka bir node\'a tıkla: edge ekle (zaten varsa siler). Sağda adjacency matrix ve degree\'ler anında güncellenir. "A²" seçince matrix iki adımlık yolları sayar: arkadaşlık graph\'ında bu, ortak arkadaş sayısıdır.', 'Click an empty spot: a new node. Click a node, then another node: add an edge (removes it if it already exists). On the right, the adjacency matrix and the degrees update instantly. Choose "A²" and the matrix counts 2-step walks: in a friendship graph, that\'s the number of mutual friends.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:4px 20px"><label><span>${L('başlangıç', 'start from')}</span><select data-k="pr"><option value="friends">${L('Arkadaşlık (undirected)', 'Friendship (undirected)')}</option><option value="follow">${L('Takip etme (directed)', 'Following (directed)')}</option><option value="bip">${L('Kullanıcı–ürün (bipartite)', 'User–product (bipartite)')}</option><option value="empty">${L('Boş', 'Empty')}</option></select></label><label><span>${L('gösterilen matrix', 'matrix shown')}</span><select data-k="mx"><option value="A">A (adjacency)</option><option value="A2">${L('A² (iki adımlık yollar)', 'A² (2-step walks)')}</option></select></label></div>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px;align-items:start"><svg class="ch" data-k="g" style="cursor:crosshair;touch-action:manipulation"></svg><div><div class="tbl" data-k="m"></div><svg class="ch" data-k="h"></svg></div></div>
<div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`);
    let N = [], E = [], D = false, sel = -1, lab = [];
    const load = () => { const p = PR[q('pr').value]; D = p.d; N = p.n.map(([x, y]) => ({ x, y })); E = p.e.map(e => e.slice()); lab = p.lab.slice(); sel = -1; draw(); };
    const svg = q('g'), dims = () => { const W = Math.max(280, svg.clientWidth || 400), H = 300; return [W, H]; }, pad = 26;
    svg.addEventListener('click', ev => {
      const [W, H] = dims(), r = svg.getBoundingClientRect(), sx = (ev.clientX - r.left) * W / r.width, sy = (ev.clientY - r.top) * H / r.height;
      const hit = N.findIndex(n => Math.hypot(pad + n.x * (W - 2 * pad) - sx, pad + n.y * (H - 2 * pad) - sy) < 20);
      if (hit < 0) { if (N.length >= 10) return; N.push({ x: Math.min(1, Math.max(0, (sx - pad) / (W - 2 * pad))), y: Math.min(1, Math.max(0, (sy - pad) / (H - 2 * pad))) }); lab.push(String(N.length)); sel = -1; }
      else if (sel < 0) sel = hit;
      else { if (sel !== hit) { const i = E.findIndex(([a, b]) => (a === sel && b === hit) || (!D && a === hit && b === sel)); if (i >= 0) E.splice(i, 1); else E.push([sel, hit]); } sel = -1; }
      draw();
    });
    const draw = () => {
      const [W, H] = dims(); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px';
      const n = N.length, A = Array.from({ length: n }, () => new Array(n).fill(0)); E.forEach(([a, b]) => { A[a][b] = 1; if (!D) A[b][a] = 1; });
      const deg = A.map(r => r.reduce((s, v) => s + v, 0)), indeg = A[0] ? A[0].map((_, j) => A.reduce((s, r) => s + r[j], 0)) : [];
      const pair = {}; E.forEach(([a, b]) => { pair[a + '-' + b] = 1; });
      svg.innerHTML = gsvg(W, H, N.map((p, i) => ({ ...p, l: lab[i], sc: i === sel ? '#f08c00' : 'none' })), E.map(([a, b]) => ({ a, b, d: D, k: D && pair[b + '-' + a] ? 14 : 0 })), { r: 17, pad }) + (n ? '' : `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" font-size="13" style="fill:var(--mute)">${L('Node eklemek için tıkla', 'Click to add a node')}</text>`);
      const M = q('mx').value === 'A2' ? A.map((r, i) => r.map((_, j) => r.reduce((s, v, k) => s + v * A[k][j], 0))) : A;
      q('m').innerHTML = n ? `<table style="min-width:0;font-size:.85em"><thead><tr><th></th>${lab.map(l => `<th style="padding:2px 5px">${l}</th>`).join('')}${D ? '<th>out</th>' : '<th>deg</th>'}</tr></thead><tbody>${M.map((r, i) => `<tr><th style="padding:2px 5px">${lab[i]}</th>${r.map(v => `<td style="text-align:center;padding:2px 5px;background:${v ? `rgba(42,111,219,${Math.min(0.6, 0.18 * v + 0.12)})` : 'transparent'}">${v}</td>`).join('')}<td style="text-align:center;font-weight:700">${deg[i]}</td></tr>`).join('')}${D ? `<tr><th>in</th>${indeg.map(v => `<td style="text-align:center;font-weight:700">${v}</td>`).join('')}<td></td></tr>` : ''}</tbody></table>` : '';
      const hs = q('h'), Wh = Math.max(260, hs.clientWidth || 300), mxd = Math.max(1, ...deg), cnt = new Array(mxd + 1).fill(0); deg.forEach(d => cnt[d]++);
      const F = frame(hs, { x0: -0.5, x1: mxd + 0.5, y0: 0, y1: Math.max(1, ...cnt) + 0.5, h: 130, l: 30, tf: v => Number.isInteger(v) && v >= 0 ? v : '', yf: v => Number.isInteger(v) ? v : '', xl: D ? 'out-degree' : 'degree', yl: L('node sayısı', 'nodes') });
      hs.innerHTML = F.ax + cnt.map((c, d) => `<rect x="${F.X(d - 0.35)}" y="${F.Y(c)}" width="${F.X(0.35) - F.X(-0.35)}" height="${F.Y(0) - F.Y(c)}" fill="var(--h0)" fill-opacity=".6"/>`).join('');
      const m = E.length, sd = deg.reduce((a, b) => a + b, 0), odd = deg.filter(d => d % 2).length, tile = (c, a, b) => `<div class="${c}"><b>${a}</b><span>${b}</span></div>`;
      q('kp').innerHTML = tile('', n, L('node (order)', 'nodes (order)')) + tile('', m, L('edge (size)', 'edges (size)')) + tile('a', D ? `${sd} = ${m}` : `${sd} = 2 × ${m}`, D ? L('Σ out-degree = edge sayısı', 'Σ out-degree = number of edges') : L('Σ degree = 2 × edge (handshake)', 'Σ degree = 2 × edges (handshake)')) + tile('', n ? fmt(sd / n, 2) : '–', L('ortalama degree', 'average degree')) + (D ? '' : tile('x', odd, L('tek degree\'li node (hep çift sayı)', 'odd-degree nodes (always even)')));
      q('t').innerHTML = D ? L('Directed graph\'ta matrix simetrik değildir: satır i, sütun j = "i, j\'yi takip ediyor". Satır toplamı out-degree (kaç kişiyi takip ediyor), sütun toplamı in-degree (kaç takipçisi var). Her edge bir out- ve bir in-degree ekler, bu yüzden ikisinin toplamı da edge sayısına eşittir.', 'In a directed graph the matrix isn\'t symmetric: row i, column j = "i follows j". The row sum is the out-degree (how many they follow), the column sum is the in-degree (how many followers). Each edge adds one out- and one in-degree, so both sums equal the number of edges.') : L('Undirected graph\'ta matrix simetriktir ve satır toplamı degree\'dir. Her edge iki node\'un degree\'sine 1\'er ekler; bu yüzden degree\'lerin toplamı her zaman edge sayısının 2 katıdır ve tek degree\'li node sayısı her zaman çifttir. A²\'de köşegen degree\'yi, köşegen dışı i,j hücresi ise i ile j\'nin ortak komşu sayısını verir.', 'In an undirected graph the matrix is symmetric and the row sum is the degree. Each edge adds 1 to the degree of two nodes, so the degrees always add up to twice the number of edges, and the number of odd-degree nodes is always even. In A², the diagonal gives the degree, and the off-diagonal cell i,j gives the number of common neighbours of i and j.');
    };
    q('pr').addEventListener('change', load); q('mx').addEventListener('change', draw); load();
  }
};

FIGS.walktypes = el => {
  const N = [{ x: .02, y: .55, l: '1' }, { x: .3, y: .15, l: '2' }, { x: .65, y: .05, l: '3' }, { x: .7, y: .5, l: '4' }, { x: .3, y: .9, l: '5' }, { x: .98, y: .9, l: '6' }];
  const E = [[0, 1], [1, 2], [2, 3], [3, 1], [1, 4], [3, 5], [4, 5], [0, 4]];
  const C = '#e0115f';
  const P = [
    ['Walk', L('1 → 2 → 3 → 2 → 5. Edge 2–3 iki kez kullanıldı: walk\'ta her şey tekrar edebilir.', '1 → 2 → 3 → 2 → 5. Edge 2–3 is used twice: in a walk anything may repeat.'), [[0, 1, '1'], [1, 2, '2,3'], [1, 4, '4']]],
    ['Trail', L('1 → 2 → 3 → 4 → 2 → 5. Hiçbir edge tekrar etmiyor, ama node 2 iki kez ziyaret edildi.', '1 → 2 → 3 → 4 → 2 → 5. No edge repeats, but node 2 is visited twice.'), [[0, 1, '1'], [1, 2, '2'], [2, 3, '3'], [3, 1, '4'], [1, 4, '5']]],
    ['Path', L('1 → 2 → 4 → 6. Ne edge ne node tekrar ediyor. Length = 3 edge.', '1 → 2 → 4 → 6. Neither edges nor nodes repeat. Length = 3 edges.'), [[0, 1, '1'], [3, 1, '2'], [3, 5, '3']]],
    ['Cycle', L('2 → 4 → 6 → 5 → 2. Başladığı yerde biter, arada node tekrarı yok. 4 edge: bir 4-cycle.', '2 → 4 → 6 → 5 → 2. It ends where it starts, with no repeated node in between. 4 edges: a 4-cycle.'), [[3, 1, '1'], [3, 5, '2'], [4, 5, '3'], [1, 4, '4']]]];
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('Aynı graph üzerinde walk, trail, path ve cycle', 'Walk, trail, path and cycle on the same graph')}</h3>
<p class="lead">${L('Kırmızı edge\'ler gezinmeyi, üstlerindeki sayılar adım sırasını gösterir.', 'Red edges show the route; the numbers on them give the step order.')}</p>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px">${P.map((_, i) => `<div><svg class="ch" data-i="${i}"></svg><p class="cap" data-c="${i}"></p></div>`).join('')}</div></div>`;
  P.forEach(([t, c, hl], i) => {
    const s = el.querySelector(`[data-i="${i}"]`), W = Math.max(220, s.clientWidth || 260), H = 150, key = (a, b) => Math.min(a, b) + '-' + Math.max(a, b), m = {};
    hl.forEach(([a, b, w]) => { m[key(a, b)] = w; });
    const vis = new Set(hl.flatMap(([a, b]) => [a, b]));
    s.setAttribute('viewBox', `0 0 ${W} ${H}`); s.style.height = H + 'px';
    s.innerHTML = gsvg(W, H, N.map((n, j) => ({ ...n, c: vis.has(j) ? C : 'var(--h0)', o: vis.has(j) ? 0.9 : 0.45 })), E.map(([a, b]) => { const w = m[key(a, b)]; return w ? { a, b, c: C, sw: 3.5, w } : { a, b, dash: 1 }; }), { r: 13, pad: 22 });
    el.querySelector(`[data-c="${i}"]`).innerHTML = `<b style="color:var(--ink)">${t}</b><br>${c}`;
  });
};

FIGS.konigsberg = el => {
  const lbl = (n, d) => n.map((p, i) => ({ ...p, l: d[i], c: d[i] % 2 ? '#e0115f' : '#0a9f6e' }));
  const KN = [{ x: .5, y: .02 }, { x: .5, y: .98 }, { x: .08, y: .5 }, { x: .95, y: .5 }];
  const KE = [{ a: 0, b: 2, k: -22 }, { a: 0, b: 2, k: 22 }, { a: 1, b: 2, k: -22 }, { a: 1, b: 2, k: 22 }, { a: 0, b: 3 }, { a: 1, b: 3 }, { a: 2, b: 3 }];
  const HN = [{ x: .1, y: .98 }, { x: .9, y: .98 }, { x: .9, y: .42 }, { x: .1, y: .42 }, { x: .5, y: .02 }];
  const HE = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3], [3, 4], [2, 4]].map(([a, b]) => ({ a, b }));
  const P = [
    [L('Königsberg: 4 kara parçası, 7 köprü', 'Königsberg: 4 land areas, 7 bridges'), L('Degree\'ler 3, 3, 5, 3: dört node\'un degree\'si tek. Her köprüden tam bir kez geçen bir yürüyüş yok.', 'Degrees 3, 3, 5, 3: four nodes have odd degree. No walk crosses every bridge exactly once.'), lbl(KN, [3, 3, 5, 3]), KE],
    [L('Bir köprü kalkarsa', 'Remove one bridge'), L('Degree\'ler 2, 3, 4, 3: tam iki tek degree\'li node. Euler path var: birinden başla, diğerinde bit.', 'Degrees 2, 3, 4, 3: exactly two odd-degree nodes. An Euler path exists: start at one, finish at the other.'), lbl(KN, [2, 3, 4, 3]), KE.slice(1)],
    [L('Tek çizgide ev çizmek', 'Drawing the house in one stroke'), L('Degree\'ler 3, 3, 4, 4, 2. Sadece alttaki iki köşe tek: kalemi birinden başlatırsan evi kalemi kaldırmadan çizebilirsin.', 'Degrees 3, 3, 4, 4, 2. Only the two bottom corners are odd: start the pen at one of them and you can draw the house without lifting it.'), lbl(HN, [3, 3, 4, 4, 2]), HE]];
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('Euler kuralı: tek degree\'li node\'ları say', 'Euler\'s rule: count the odd-degree nodes')}</h3>
<p class="lead">${L('Node içindeki sayı degree\'dir. Kırmızı = tek degree, yeşil = çift. 0 tek node → Euler circuit; 2 tek node → Euler path; daha fazlası → imkânsız.', 'The number inside a node is its degree. Red = odd degree, green = even. 0 odd nodes → Euler circuit; 2 odd nodes → Euler path; more → impossible.')}</p>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px">${P.map((_, i) => `<div><svg class="ch" data-i="${i}"></svg><p class="cap" data-c="${i}"></p></div>`).join('')}</div></div>`;
  P.forEach(([t, c, n, e], i) => { const s = el.querySelector(`[data-i="${i}"]`), W = Math.max(220, s.clientWidth || 260), H = 170; s.setAttribute('viewBox', `0 0 ${W} ${H}`); s.style.height = H + 'px'; s.innerHTML = gsvg(W, H, n, e, { r: 14, pad: 24 }); el.querySelector(`[data-c="${i}"]`).innerHTML = `<b style="color:var(--ink)">${t}</b><br>${c}`; });
};

SIMS.bfsdfs = {
  get title() { return L('BFS ve DFS adım adım', 'BFS and DFS step by step'); },
  mount(el) {
    const lab = 'ABCDEFGHIJ'.split('');
    const PR = {
      one: { n: [[.05, .5], [.27, .2], [.27, .8], [.5, .05], [.5, .42], [.5, .78], [.5, 1], [.75, .22], [.75, .8], [.97, .5]], e: [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6], [3, 7], [4, 7], [5, 8], [6, 8], [7, 9], [8, 9], [4, 5]] },
      three: { n: [[.05, .2], [.3, .05], [.25, .45], [.05, .7], [.55, .25], [.8, .1], [.95, .45], [.7, .55], [.45, .95], [.85, .95]], e: [[0, 1], [0, 2], [1, 2], [2, 3], [4, 5], [5, 6], [6, 7], [4, 7], [8, 9]] } };
    const CC = ['#2a6fdb', '#0a9f6e', '#7048e8', '#f08c00', '#e0115f'];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Bir node\'a tıklayarak başlangıcı seç, sonra "Adım" ile ilerle. BFS bir queue kullanır (ilk giren ilk çıkar) ve katman katman yayılır: node\'un altındaki sayı başlangıca olan mesafedir. DFS bir stack kullanır (son giren ilk çıkar) ve bir yolda gidebildiği kadar derine iner. Kalın yeşil edge\'ler arama ağacıdır. Arama bitince ulaşılamayan node kalırsa yeni bir connected component başlar (yeni renk).', 'Click a node to choose the start, then press "Step". BFS uses a queue (first in, first out) and spreads layer by layer: the number under a node is its distance from the start. DFS uses a stack (last in, first out) and goes as deep as it can along one path. Thick green edges form the search tree. If nodes are left unreached when a search ends, a new connected component starts (new colour).')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:4px 20px"><label><span>${L('algoritma', 'algorithm')}</span><select data-k="al"><option value="bfs">BFS (queue)</option><option value="dfs">DFS (stack)</option></select></label><label><span>graph</span><select data-k="pr"><option value="one">${L('Tek parça network (10 kişi)', 'One connected network (10 people)')}</option><option value="three">${L('Üç ayrı grup (3 component)', 'Three separate groups (3 components)')}</option></select></label></div>
<div class="btns"><button class="p" data-k="st">${L('Adım', 'Step')}</button><button data-k="pl">${L('Oynat', 'Play')}</button><button data-k="rs">${L('Baştan', 'Reset')}</button></div>
<svg class="ch" data-k="g" style="cursor:pointer"></svg>
<div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), svg = q('g');
    let G, adj, start = 0, vis, disc, par, dist, comp, front, order, nc, timer = null;
    const reset = () => {
      G = PR[q('pr').value]; const n = G.n.length; adj = Array.from({ length: n }, () => []); G.e.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); }); adj.forEach(r => r.sort((a, b) => a - b));
      vis = new Array(n).fill(false); disc = new Array(n).fill(false); par = new Array(n).fill(-1); dist = new Array(n).fill(-1); comp = new Array(n).fill(-1); order = []; nc = 0;
      front = [[start, -1]]; disc[start] = true; dist[start] = 0; nc = 1; stop(); draw();
    };
    const bfs = () => q('al').value === 'bfs';
    const step = () => {
      const n = G.n.length;
      while (true) {
        if (!front.length) { const u = vis.findIndex(v => !v); if (u < 0) return false; nc++; front = [[u, -1]]; disc[u] = true; dist[u] = 0; }
        const [u, p] = bfs() ? front.shift() : front.pop();
        if (vis[u]) continue;
        vis[u] = true; par[u] = p; comp[u] = nc - 1; order.push(u); if (p >= 0 && !bfs()) dist[u] = dist[p] + 1;
        const nb = bfs() ? adj[u] : adj[u].slice().reverse();
        nb.forEach(v => { if (bfs()) { if (!disc[v]) { disc[v] = true; dist[v] = dist[u] + 1; front.push([v, u]); } } else if (!vis[v]) front.push([v, u]); });
        return order.length <= n;
      }
    };
    const stop = () => { if (timer) { clearInterval(timer); timer = null; q('pl').textContent = L('Oynat', 'Play'); } };
    const draw = () => {
      const W = Math.max(300, svg.clientWidth || 600), H = 300, n = G.n.length; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px';
      const inF = new Set(front.map(f => f[0]).filter(v => !vis[v])), last = order[order.length - 1];
      const nodes = G.n.map(([x, y], i) => ({ x, y, l: lab[i], c: vis[i] ? CC[comp[i] % CC.length] : inF.has(i) ? '#f08c00' : '#adb5bd', o: vis[i] || inF.has(i) ? 0.95 : 0.7, sc: i === last ? 'var(--ink)' : i === start && !order.length ? '#e0115f' : 'none' }));
      const edges = G.e.map(([a, b]) => { const t = (par[b] === a && vis[b]) || (par[a] === b && vis[a]); return t ? { a, b, c: '#0a9f6e', sw: 4.5 } : { a, b }; });
      const pad = 28, P = p => [pad + p[0] * (W - 2 * pad), pad + p[1] * (H - 2 * pad)];
      let s = gsvg(W, H, nodes, edges, { r: 16, pad });
      if (bfs()) G.n.forEach((p, i) => { if (vis[i]) { const [x, y] = P(p); s += `<text x="${x + 17}" y="${y + 22}" font-size="11" font-weight="700" style="fill:var(--ink)">d=${dist[i]}</text>`; } });
      svg.innerHTML = s;
      const fl = front.map(f => f[0]).filter(v => !vis[v]), tile = (c, a, b) => `<div class="${c}"><b>${a}</b><span>${b}</span></div>`;
      q('kp').innerHTML = tile('a', order.map(i => lab[i]).join(' ') || '–', L('ziyaret sırası', 'visit order')) + tile('', (bfs() ? '⟨ ' : '[ ') + (bfs() ? fl : fl.slice().reverse()).map(i => lab[i]).join(' ') + (bfs() ? ' ⟩' : ' ]'), bfs() ? L('queue (soldaki ilk çıkar)', 'queue (leftmost leaves first)') : L('stack (soldaki ilk çıkar, en üst)', 'stack (leftmost = top, leaves first)')) + tile('x', nc, 'connected components') + tile('', `${order.length} / ${n}`, L('ziyaret edilen', 'visited'));
      const done = order.length === n;
      q('t').innerHTML = done ? (bfs() ? L(`Bitti. BFS'te her node'un d değeri başlangıçtan en az kaç edge uzakta olduğunu gösterir: unweighted bir graph'ta shortest path'i BFS bulur. Yeşil ağaçta bir node'dan geriye, köke doğru gitmek o en kısa yolu verir. ${nc > 1 ? `Graph ${nc} parçadan oluşuyor: bir component'ten diğerine hiçbir yol yok.` : ''}`, `Done. In BFS each node's d is the fewest edges from the start: in an unweighted graph, BFS finds the shortest path. Following the green tree from a node back to the root gives that shortest path. ${nc > 1 ? `The graph has ${nc} pieces: there is no path from one component to another.` : ''}`) : L(`Bitti. DFS her dalı sonuna kadar takip etti, sonra geri döndü (backtracking). DFS'in ağacı uzun ve ince, BFS'inki kısa ve geniştir. DFS cycle bulmak, labirent çözmek ve topological sort için idealdir; shortest path vermez. ${nc > 1 ? `Graph ${nc} parçadan oluşuyor.` : ''}`, `Done. DFS followed each branch to its end, then backed up (backtracking). A DFS tree is long and thin; a BFS tree is short and wide. DFS is ideal for finding cycles, solving mazes and topological sorting; it does not give shortest paths. ${nc > 1 ? `The graph has ${nc} pieces.` : ''}`)) : order.length ? (bfs() ? L('Turuncu node\'lar queue\'da bekliyor: keşfedildi ama henüz işlenmedi. BFS önce mesafesi 1 olanları, sonra 2 olanları... bitirir.', 'Orange nodes wait in the queue: discovered but not processed yet. BFS finishes everything at distance 1, then distance 2, and so on.') : L('Turuncu node\'lar stack\'te bekliyor. DFS her seferinde en son eklenen node\'a gider; bu yüzden bir yolda derine dalar.', 'Orange nodes wait on the stack. DFS always goes to the most recently added node, so it dives deep along one path.')) : L('Başlangıç kırmızı halkalı. İstersen başka bir node\'a tıkla, sonra "Adım"a bas.', 'The start has a red ring. Click another node if you like, then press "Step".');
    };
    svg.addEventListener('click', ev => {
      const W = Math.max(300, svg.clientWidth || 600), H = 300, pad = 28, r = svg.getBoundingClientRect(), sx = (ev.clientX - r.left) * W / r.width, sy = (ev.clientY - r.top) * H / r.height;
      const hit = G.n.findIndex(([x, y]) => Math.hypot(pad + x * (W - 2 * pad) - sx, pad + y * (H - 2 * pad) - sy) < 22);
      if (hit >= 0) { start = hit; reset(); }
    });
    q('st').addEventListener('click', () => { step(); draw(); });
    q('pl').addEventListener('click', () => { if (timer) return stop(); if (order.length === G.n.length) reset(); q('pl').textContent = L('Durdur', 'Pause'); timer = setInterval(() => { if (!step() || order.length === G.n.length) { draw(); stop(); } else draw(); }, 700); });
    q('rs').addEventListener('click', reset);
    q('al').addEventListener('change', reset); q('pr').addEventListener('change', () => { start = 0; reset(); });
    reset();
  }
};

SIMS.dijkstra = {
  get title() { return L('Dijkstra ve Bellman-Ford adım adım', 'Dijkstra and Bellman-Ford step by step'); },
  mount(el) {
    const lab = 'ABCDEFG'.split(''), NP = [[.02, .5], [.3, .08], [.3, .92], [.55, .5], [.78, .08], [.78, .92], [.98, .5]];
    const base = [[0, 1, 4], [0, 2, 2], [2, 1, 1], [1, 3, 5], [2, 3, 8], [2, 5, 10], [3, 4, 2], [3, 5, 6], [4, 6, 3], [5, 6, 2]];
    const PR = { pos: base, neg: base.concat([[5, 4, -5]]), cyc: base.concat([[5, 4, -5], [4, 3, -3]]) };
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('A\'dan çıkan teslimat rotaları; edge\'ler tek yönlü, sayılar dakika. Node\'un yanındaki kutu, o ana kadar bulunan en iyi mesafe l(v). Dijkstra her adımda l\'si en küçük, henüz kesinleşmemiş node\'u kesinleştirir (mavi) ve komşularını günceller. Bellman-Ford her adımda bütün edge\'leri bir tur gezer. Negatif bir edge (ör. bir indirim) eklenince Dijkstra\'nın nasıl yanıldığını izle.', 'Delivery routes leaving A; edges are one-way, numbers are minutes. The box next to a node is the best distance found so far, l(v). At each step Dijkstra finalizes the unfinalized node with the smallest l (blue) and updates its neighbours. Bellman-Ford sweeps over all edges once per step. Add a negative edge (e.g. a discount) and watch Dijkstra go wrong.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:4px 20px"><label><span>${L('algoritma', 'algorithm')}</span><select data-k="al"><option value="dij">Dijkstra</option><option value="bf">Bellman-Ford</option></select></label><label><span>${L('ağırlıklar', 'weights')}</span><select data-k="pr"><option value="pos">${L('Hepsi pozitif (süreler)', 'All positive (travel times)')}</option><option value="neg">${L('Bir negatif edge: F→E = −5', 'One negative edge: F→E = −5')}</option><option value="cyc">${L('Negatif cycle: D→E→D = 2 − 3 < 0', 'Negative cycle: D→E→D = 2 − 3 < 0')}</option></select></label><label><span>${L('hedef', 'target')}</span><select data-k="tg">${lab.slice(1).map((l, i) => `<option value="${i + 1}"${l === 'G' ? ' selected' : ''}>${l}</option>`).join('')}</select></label></div>
<div class="btns"><button class="p" data-k="st">${L('Adım', 'Step')}</button><button data-k="all">${L('Sona kadar', 'Run to end')}</button><button data-k="rs">${L('Baştan', 'Reset')}</button></div>
<svg class="ch" data-k="g"></svg><div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), svg = q('g'), n = 7, INF = Infinity;
    let E, dist, pred, done, fin, steps, msg, hot, negc, round;
    const truth = () => { const d = new Array(n).fill(INF); d[0] = 0; for (let r = 0; r < n - 1; r++) E.forEach(([u, v, w]) => { if (d[u] + w < d[v]) d[v] = d[u] + w; }); return d; };
    const reset = () => { E = PR[q('pr').value]; dist = new Array(n).fill(INF); dist[0] = 0; pred = new Array(n).fill(-1); fin = new Array(n).fill(false); done = false; steps = 0; round = 0; negc = false; hot = []; msg = ''; draw(); };
    const f = v => v === INF ? '∞' : String(v);
    const step = () => {
      if (done) return; hot = [];
      if (q('al').value === 'dij') {
        let u = -1; for (let i = 0; i < n; i++) if (!fin[i] && dist[i] < INF && (u < 0 || dist[i] < dist[u])) u = i;
        if (u < 0) { done = true; return; }
        fin[u] = true; steps++; const ch = [], miss = [];
        E.forEach(([a, b, w], k) => { if (a !== u) return; hot.push(k); if (fin[b]) { if (dist[u] + w < dist[b]) miss.push(L(`${lab[b]} ${f(dist[b])} yerine ${dist[u] + w} olabilirdi ama zaten kesinleşmişti: Dijkstra geri dönüp düzeltmez!`, `${lab[b]} could have been ${dist[u] + w} instead of ${f(dist[b])}, but it was already finalized: Dijkstra never goes back to fix it!`)); return; } if (dist[u] + w < dist[b]) { ch.push(`${lab[b]}: ${f(dist[b])} → ${dist[u] + w}`); dist[b] = dist[u] + w; pred[b] = u; } });
        msg = L(`Adım ${steps}: ${lab[u]} kesinleşti (l = ${dist[u]}). `, `Step ${steps}: ${lab[u]} is finalized (l = ${dist[u]}). `) + (ch.length ? L('Güncellenen: ', 'Updated: ') + ch.join(', ') + '. ' : L('Hiçbir komşu iyileşmedi. ', 'No neighbour improved. ')) + miss.map(m => `<b style="color:#e0115f">${m}</b>`).join(' ');
        if (fin.every((x, i) => x || dist[i] === INF)) done = true;
      } else {
        round++; steps++; const ch = [];
        E.forEach(([a, b, w], k) => { if (dist[a] + w < dist[b]) { ch.push(`${lab[b]}: ${f(dist[b])} → ${dist[a] + w}`); dist[b] = dist[a] + w; pred[b] = a; hot.push(k); } });
        if (!ch.length) { done = true; msg = L(`Tur ${round}: hiçbir şey değişmedi, mesafeler kesin. (En fazla n − 1 = 6 tur gerekir.)`, `Round ${round}: nothing changed, so the distances are final. (At most n − 1 = 6 rounds are ever needed.)`); }
        else if (round >= n) { done = true; negc = true; msg = `<b style="color:#e0115f">${L(`Tur ${round}: n − 1 = 6 turdan sonra bile mesafeler hâlâ düşüyor (${ch.join(', ')}). Bu bir negatif cycle demek: etrafında döndükçe maliyet sonsuza kadar azalır, "en kısa yol" tanımsız.`, `Round ${round}: even after n − 1 = 6 rounds the distances are still dropping (${ch.join(', ')}). That means a negative cycle: going round it lowers the cost forever, so "shortest path" is undefined.`)}</b>`; }
        else msg = L(`Tur ${round}: bütün edge'ler sırayla gevşetildi (relaxation). Değişen: ${ch.join(', ')}.`, `Round ${round}: every edge was relaxed in order. Changed: ${ch.join(', ')}.`);
      }
    };
    const draw = () => {
      const W = Math.max(300, svg.clientWidth || 600), H = 300, pad = 30, P = ([x, y]) => [pad + x * (W - 2 * pad), pad + y * (H - 2 * pad)], tg = +q('tg').value, dij = q('al').value === 'dij';
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px';
      const onPath = new Set(); if (done && !negc && dist[tg] < INF) { let v = tg, g = 0; while (pred[v] >= 0 && g++ < n) { onPath.add(pred[v] + '-' + v); v = pred[v]; } }
      const pair = {}; E.forEach(([a, b]) => { pair[a + '-' + b] = 1; });
      const nodes = NP.map(([x, y], i) => ({ x, y, l: lab[i], c: (dij ? fin[i] : done && dist[i] < INF) ? '#2a6fdb' : dist[i] < INF ? '#f08c00' : '#adb5bd', sc: i === tg ? '#e0115f' : 'none' }));
      const edges = E.map(([a, b, w], k) => ({ a, b, w, d: 1, k: pair[b + '-' + a] ? 24 : 0, c: onPath.has(a + '-' + b) ? '#e0115f' : hot.includes(k) ? '#f08c00' : w < 0 ? '#7048e8' : pred[b] === a && dist[b] < INF ? '#0a9f6e' : undefined, sw: onPath.has(a + '-' + b) ? 4.5 : hot.includes(k) || (pred[b] === a) ? 3 : 2 }));
      let s = gsvg(W, H, nodes, edges, { r: 16, pad });
      NP.forEach((p, i) => { const [x, y] = P(p), yy = y < H / 2 ? y - 24 : y + 36; s += `<rect x="${x - 17}" y="${yy - 13}" width="34" height="19" rx="5" fill="#fff" stroke="var(--ink)" stroke-width="1.2"/><text x="${x}" y="${yy + 1}" text-anchor="middle" font-size="12" font-weight="700" style="fill:var(--ink)">${f(dist[i])}</text>`; });
      svg.innerHTML = s;
      const tile = (c, a, b) => `<div class="${c}"><b>${a}</b><span>${b}</span></div>`, T = truth(), pathStr = (() => { if (!onPath.size) return '–'; const r = [tg]; let v = tg; while (pred[v] >= 0) { v = pred[v]; r.unshift(v); } return r.map(i => lab[i]).join('→'); })();
      q('kp').innerHTML = tile('', steps, dij ? L('adım (kesinleşen node)', 'steps (finalized nodes)') : L('tur', 'rounds')) + tile('a', `${lab[tg]}: ${negc ? '−∞' : f(dist[tg])}`, L('bulunan mesafe', 'distance found')) + tile('', `<span style="font-size:.72em">${pathStr}</span>`, L('bulunan yol', 'path found')) + (q('pr').value === 'cyc' ? tile('x', L('yok', 'none'), L('gerçek en kısa yol (negatif cycle)', 'true shortest path (negative cycle)')) : tile(done && dist[tg] !== T[tg] ? 'x' : '', f(T[tg]), L('gerçek en kısa mesafe', 'true shortest distance')));
      let t = msg || L('"Adım"a bas. Başta sadece A\'nın mesafesi biliniyor: 0. Diğerleri ∞.', 'Press "Step". At the start only A\'s distance is known: 0. Everything else is ∞.');
      if (done && !negc) t += ' ' + (dist[tg] === T[tg] ? L(`<b>Bitti:</b> ${lab[tg]} için en kısa yol ${pathStr}, toplam ${dist[tg]} dakika.`, `<b>Done:</b> the shortest route to ${lab[tg]} is ${pathStr}, ${dist[tg]} minutes in total.`) : `<b style="color:#e0115f">${L(`Bitti ama yanlış: Dijkstra ${lab[tg]} için ${f(dist[tg])} dedi, gerçek en kısa mesafe ${f(T[tg])}. Negatif edge varken Dijkstra güvenilmez; Bellman-Ford\'u seç.`, `Done, but wrong: Dijkstra says ${f(dist[tg])} for ${lab[tg]}, the true shortest distance is ${f(T[tg])}. With a negative edge Dijkstra can't be trusted; choose Bellman-Ford.`)}</b>`);
      q('t').innerHTML = t;
    };
    q('st').addEventListener('click', () => { step(); draw(); });
    q('all').addEventListener('click', () => { let g = 0; while (!done && g++ < 20) step(); draw(); });
    q('rs').addEventListener('click', reset); q('al').addEventListener('change', reset); q('pr').addEventListener('change', reset); q('tg').addEventListener('change', draw);
    reset();
  }
};

FIGS.floyd = el => {
  const W0 = [[0, 3, Infinity, 7], [8, 0, 2, Infinity], [5, Infinity, 0, 1], [2, Infinity, Infinity, 0]];
  const Ds = [W0.map(r => r.slice())]; for (let k = 0; k < 4; k++) { const d = Ds[k].map(r => r.slice()); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (Ds[k][i][k] + Ds[k][k][j] < d[i][j]) d[i][j] = Ds[k][i][k] + Ds[k][k][j]; Ds.push(d); }
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('Floyd-Warshall: her adımda bir "aktarma noktası" daha izin ver', 'Floyd-Warshall: allow one more "stopover" at each step')}</h3>
<p class="lead">${L('4 şehir arası tek yönlü uçuş fiyatları. k adımında soru: "i\'den j\'ye, k üzerinden aktarma yapmak daha ucuz mu?" yani d(i,k) + d(k,j) < d(i,j) mi? Pembe hücreler o adımda iyileşenler.', 'One-way flight prices between 4 cities. At step k the question is: "is it cheaper to go from i to j with a stopover in k?", i.e. is d(i,k) + d(k,j) < d(i,j)? Pink cells improved at that step.')}</p>
<div class="ctl"><label><span>${L('izin verilen aktarma', 'stopovers allowed')}: <b data-k="kv"></b></span><input type="range" min="0" max="4" step="1" value="0" data-k="k"></label></div>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;align-items:center"><svg class="ch" data-k="g"></svg><div class="tbl" data-k="m"></div></div><p class="note" data-k="t"></p></div>`;
  const q = k => el.querySelector(`[data-k=${k}]`), f = v => v === Infinity ? '∞' : v;
  const E = [[0, 1, 3], [0, 3, 7], [1, 0, 8], [1, 2, 2], [2, 0, 5], [2, 3, 1], [3, 0, 2]], N = [[.08, .1], [.92, .1], [.92, .9], [.08, .9]];
  const draw = () => {
    const k = +q('k').value, D = Ds[k], Pv = k ? Ds[k - 1] : null, s = q('g'), W = Math.max(240, s.clientWidth || 300), H = 230; s.setAttribute('viewBox', `0 0 ${W} ${H}`); s.style.height = H + 'px';
    const pair = {}; E.forEach(([a, b]) => { pair[a + '-' + b] = 1; });
    s.innerHTML = gsvg(W, H, N.map(([x, y], i) => ({ x, y, l: i + 1, c: i === k - 1 ? '#e0115f' : 'var(--h0)' })), E.map(([a, b, w]) => ({ a, b, w, d: 1, k: pair[b + '-' + a] ? 16 : 0 })), { r: 16, pad: 26 });
    q('kv').textContent = k ? L(`1–${k} arası şehirler`, `cities 1–${k}`) : L('yok (sadece direkt uçuş)', 'none (direct flights only)');
    q('m').innerHTML = `<table style="min-width:0"><thead><tr><th>${L('nereden \\ nereye', 'from \\ to')}</th>${[1, 2, 3, 4].map(j => `<th style="text-align:center">${j}</th>`).join('')}</tr></thead><tbody>${D.map((r, i) => `<tr><th>${i + 1}</th>${r.map((v, j) => { const ch = Pv && v !== Pv[i][j]; return `<td style="text-align:center;${ch ? 'background:rgba(224,17,95,.18);font-weight:700' : ''}">${ch ? `<s style="opacity:.5">${f(Pv[i][j])}</s> ${f(v)}` : f(v)}</td>`; }).join('')}</tr>`).join('')}</tbody></table>`;
    const ch = []; if (Pv) D.forEach((r, i) => r.forEach((v, j) => { if (v !== Pv[i][j]) ch.push(`d(${i + 1},${j + 1}) = d(${i + 1},${k}) + d(${k},${j + 1}) = ${f(Pv[i][k - 1])} + ${f(Pv[k - 1][j])} = ${v}`); }));
    q('t').innerHTML = !k ? L('Başlangıç: matris sadece direkt uçuşları içerir. Direkt uçuş yoksa ∞.', 'Start: the matrix holds only direct flights. No direct flight means ∞.') : (ch.length ? L(`${k} numaralı şehir üzerinden aktarma: `, `Stopover in city ${k}: `) + ch.join('; ') + '.' : L(`${k} üzerinden aktarma hiçbir rotayı ucuzlatmadı.`, `A stopover in ${k} made no route cheaper.`)) + (k === 4 ? L(' <b>Bitti:</b> artık her hücre gerçek en ucuz fiyat. 4 şehir için 4 × 4 × 4 = 64 karşılaştırma yaptık: genel olarak n³.', ' <b>Done:</b> every cell is now the true cheapest price. For 4 cities we made 4 × 4 × 4 = 64 comparisons: n³ in general.') : '');
  };
  q('k').addEventListener('input', draw); draw();
};

FIGS.kruskal = el => {
  const N = [{ x: .05, y: .2, l: 'A' }, { x: .4, y: .02, l: 'B' }, { x: .3, y: .75, l: 'C' }, { x: .8, y: .1, l: 'D' }, { x: .65, y: .8, l: 'E' }, { x: .98, y: .65, l: 'F' }];
  const E = [[0, 1, 4], [0, 2, 2], [1, 2, 5], [1, 3, 10], [2, 4, 3], [4, 3, 4], [3, 5, 11], [4, 5, 7], [2, 3, 8]];
  const ord = { '0-2': 1, '2-4': 2, '0-1': 3, '4-3': 4, '4-5': 5 };
  el.innerHTML = `<div class="sim" style="margin:0"><span class="tag">${L('Şekil', 'Figure')}</span><h3>${L('6 kasabayı en ucuz kabloyla bağlamak', 'Connecting 6 towns with the cheapest cable')}</h3>
<p class="lead">${L('Sayılar km cinsinden kablo maliyeti. Kalın yeşil edge\'ler minimum spanning tree; daire içindeki sayı Kruskal\'ın onu seçtiği sıra. Kesikli edge\'ler kullanılmadı.', 'Numbers are cable cost in km. Thick green edges form the minimum spanning tree; the circled number is the order in which Kruskal picks it. Dashed edges are not used.')}</p>
<svg class="ch" data-k="g"></svg><p class="note">${L('Toplam: 2 + 3 + 4 + 4 + 7 = <b>20 km</b>, 6 node için 5 edge. B–C (5) reddedildi: A–B ve A–C zaten seçilmişti, B–C bir cycle kapatırdı. Bu ağaçtaki en pahalı edge\'i (E–F, 7) silersen F tek başına kalır: MST tabanlı clustering\'in fikri tam olarak bu.', 'Total: 2 + 3 + 4 + 4 + 7 = <b>20 km</b>, 5 edges for 6 nodes. B–C (5) was rejected: A–B and A–C were already chosen, so B–C would close a cycle. Delete the most expensive edge of this tree (E–F, 7) and F is left on its own: that is exactly the idea of MST-based clustering.')}</p></div>`;
  const s = el.querySelector('[data-k=g]'), W = Math.max(280, s.clientWidth || 600), H = 240, pad = 30; s.setAttribute('viewBox', `0 0 ${W} ${H}`); s.style.height = H + 'px';
  let g = gsvg(W, H, N, E.map(([a, b, w]) => { const o = ord[a + '-' + b]; return o ? { a, b, w, c: '#0a9f6e', sw: 5 } : { a, b, w, dash: 1 }; }), { r: 16, pad });
  E.forEach(([a, b]) => { const o = ord[a + '-' + b]; if (!o) return; const P = n => [pad + n.x * (W - 2 * pad), pad + n.y * (H - 2 * pad)], [x1, y1] = P(N[a]), [x2, y2] = P(N[b]), mx = x1 + (x2 - x1) * .3, my = y1 + (y2 - y1) * .3; g += `<circle cx="${mx}" cy="${my}" r="9" fill="#0a9f6e"/><text x="${mx}" y="${my + 4}" text-anchor="middle" font-size="11" font-weight="700" style="fill:#fff">${o}</text>`; });
  s.innerHTML = g;
};

SIMS.mstlab = {
  get title() { return L('Minimum spanning tree: Kruskal, Prim ve MST clustering', 'Minimum spanning tree: Kruskal, Prim and MST clustering'); },
  mount(el) {
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Noktalar, kabloyla bağlanacak evler; iki ev arası maliyet = aradaki mesafe. Kruskal bütün edge\'leri ucuzdan pahalıya dener ve cycle oluşturmayanı alır. Prim tek bir evden başlar ve ağacı her adımda en ucuz edge\'le büyütür. İkisi de aynı toplam uzunluğa ulaşır. Ağaç bitince "cluster sayısı" ile en uzun k − 1 edge\'i kes: geriye kalan parçalar cluster\'lardır.', 'The points are houses to be connected by cable; the cost between two houses is their distance. Kruskal tries all edges from cheapest to most expensive and keeps each one that doesn\'t create a cycle. Prim starts from one house and grows the tree by the cheapest edge at each step. Both reach the same total length. When the tree is complete, use "number of clusters" to cut the k − 1 longest edges: the pieces left are the clusters.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:4px 20px"><label><span>${L('algoritma', 'algorithm')}</span><select data-k="al"><option value="k">Kruskal</option><option value="p">Prim</option></select></label><label><span>${L('cluster sayısı (k)', 'number of clusters (k)')}: <b data-k="kv"></b></span><input type="range" min="1" max="6" step="1" value="1" data-k="k"></label></div>
<div class="btns"><button class="p" data-k="st">${L('Adım', 'Step')}</button><button data-k="all">${L('Ağacı bitir', 'Finish the tree')}</button><button data-k="rs">${L('Baştan', 'Reset')}</button><button data-k="nw">${L('Yeni noktalar', 'New points')}</button></div>
<svg class="ch" data-k="g"></svg><div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), svg = q('g'), CC = ['#2a6fdb', '#e0115f', '#0a9f6e', '#f08c00', '#7048e8', '#0b7285'];
    let P, n, pairs, T, inT, ptr, rej, lastRej, uf;
    const d = (a, b) => Math.hypot(P[a][0] - P[b][0], (P[a][1] - P[b][1]) * 0.6);
    const find = (u, x) => { while (u[x] !== x) { u[x] = u[u[x]]; x = u[x]; } return x; };
    const gen = () => {
      const C = [[.18, .3], [.5, .72], [.82, .28]]; P = [];
      C.forEach(([cx, cy]) => { for (let i = 0; i < 6; i++) P.push([Math.min(.98, Math.max(.02, cx + randn() * .07)), Math.min(.98, Math.max(.02, cy + randn() * .11))]); });
      P.push([.5, .2], [.15, .85]); n = P.length; pairs = [];
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) pairs.push([i, j, d(i, j)]);
      pairs.sort((a, b) => a[2] - b[2]); reset();
    };
    const reset = () => { T = []; inT = new Array(n).fill(false); inT[0] = true; ptr = 0; rej = 0; lastRej = null; uf = Array.from({ length: n }, (_, i) => i); q('k').value = 1; draw(); };
    const step = () => {
      if (T.length >= n - 1) return; lastRej = null;
      if (q('al').value === 'k') {
        while (ptr < pairs.length) { const [a, b, w] = pairs[ptr++], ra = find(uf, a), rb = find(uf, b); if (ra === rb) { rej++; lastRej = [a, b]; continue; } uf[ra] = rb; T.push([a, b, w]); return; }
      } else {
        let best = null; for (let i = 0; i < n; i++) if (inT[i]) for (let j = 0; j < n; j++) if (!inT[j]) { const w = d(i, j); if (!best || w < best[2]) best = [i, j, w]; }
        if (best) { inT[best[1]] = true; T.push(best); }
      }
    };
    const draw = () => {
      const W = Math.max(300, svg.clientWidth || 600), H = 320, pad = 16, X = x => pad + x * (W - 2 * pad), Y = y => pad + y * (H - 2 * pad), done = T.length === n - 1, k = +q('k').value;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px'; q('kv').textContent = k;
      let cut = new Set(), col = new Array(n).fill(-1);
      if (done) {
        const srt = T.map((e, i) => [e[2], i]).sort((a, b) => b[0] - a[0]); for (let i = 0; i < k - 1; i++) cut.add(srt[i][1]);
        const u = Array.from({ length: n }, (_, i) => i); T.forEach(([a, b], i) => { if (!cut.has(i)) u[find(u, a)] = find(u, b); });
        const map = {}; let c = 0; for (let i = 0; i < n; i++) { const r = find(u, i); if (map[r] === undefined) map[r] = c++; col[i] = map[r]; }
      }
      let s = '';
      if (lastRej) { const [a, b] = lastRej; s += `<line x1="${X(P[a][0])}" y1="${Y(P[a][1])}" x2="${X(P[b][0])}" y2="${Y(P[b][1])}" stroke="#e0115f" stroke-width="2" stroke-dasharray="5 4"/>`; }
      T.forEach(([a, b], i) => { const last = i === T.length - 1 && !done; s += `<line x1="${X(P[a][0])}" y1="${Y(P[a][1])}" x2="${X(P[b][0])}" y2="${Y(P[b][1])}" stroke="${cut.has(i) ? '#adb5bd' : last ? '#f08c00' : '#0a9f6e'}" stroke-width="${cut.has(i) ? 1.5 : 3.5}"${cut.has(i) ? ' stroke-dasharray="4 4"' : ''}/>`; });
      P.forEach(([x, y], i) => { const c = done && k > 1 ? CC[col[i] % CC.length] : q('al').value === 'p' ? (inT[i] ? '#0a9f6e' : '#adb5bd') : (T.some(([a, b]) => a === i || b === i) ? '#0a9f6e' : '#adb5bd'); s += `<circle cx="${X(x)}" cy="${Y(y)}" r="7" fill="${c}" stroke="#fff" stroke-width="1.5"/>`; });
      svg.innerHTML = s;
      const tot = T.reduce((a, e) => a + e[2], 0), tile = (c, a, b) => `<div class="${c}"><b>${a}</b><span>${b}</span></div>`;
      q('kp').innerHTML = tile('', `${T.length} / ${n - 1}`, L('ağaçtaki edge (n − 1 gerekir)', 'edges in the tree (n − 1 needed)')) + tile('a', fmt(tot * 100, 0), L('toplam kablo uzunluğu', 'total cable length')) + (q('al').value === 'k' ? tile('x', rej, L('reddedilen edge (cycle kurardı)', 'rejected edges (would close a cycle)')) : '') + tile('', done ? k : '–', L('cluster', 'clusters'));
      q('t').innerHTML = !T.length ? L('"Adım"a bas. Kruskal\'da kırmızı kesikli çizgi, az önce reddedilen edge\'i gösterir: iki ucu zaten aynı parçadaydı.', 'Press "Step". In Kruskal, a dashed red line shows the edge just rejected: both its ends were already in the same piece.') : !done ? (q('al').value === 'k' ? L('Kruskal\'da ağaç bir "orman" olarak büyür: birbirinden kopuk birkaç parça zamanla birleşir. Turuncu edge son eklenen.', 'In Kruskal the tree grows as a "forest": several separate pieces that merge over time. The orange edge is the newest.') : L('Prim\'de her zaman tek bir parça vardır: yeşil node\'lar ağaçta, gri olanlar dışarıda. Her adımda içeriyle dışarıyı bağlayan en kısa edge eklenir.', 'In Prim there is always a single piece: green nodes are in the tree, grey ones outside. Each step adds the shortest edge between inside and outside.')) : (k === 1 ? L(`Ağaç tamam: ${n} node, ${n - 1} edge, cycle yok. Şimdi cluster sayısını artır.`, `Tree complete: ${n} nodes, ${n - 1} edges, no cycle. Now raise the number of clusters.`) : L(`En uzun ${k - 1} edge kesildi (gri kesikli) ve ağaç ${k} parçaya bölündü. Bu, single-linkage hierarchical clustering ile aynı sonucu verir. Dikkat: tek başına kalan uzak noktalar (outlier) da kendi "cluster"ını alabilir; single linkage'ın zayıf yanı budur.`, `The ${k - 1} longest edges were cut (grey dashed) and the tree split into ${k} pieces. This gives the same result as single-linkage hierarchical clustering. Note: far-away lone points (outliers) can get a "cluster" of their own; that is single linkage's weak spot.`));
    };
    q('st').addEventListener('click', () => { step(); draw(); });
    q('all').addEventListener('click', () => { while (T.length < n - 1) step(); lastRej = null; draw(); });
    q('rs').addEventListener('click', reset); q('nw').addEventListener('click', gen); q('al').addEventListener('change', reset); q('k').addEventListener('input', draw);
    gen();
  }
};

// ================= 8.1 Causal inference: confounder, mediator, collider =================
// İki regresörlü OLS: y ~ t + z, t'nin katsayısı (merkezlenmiş).
const ols2 = (y, t, z) => {
  const n = y.length, my = y.reduce((a, b) => a + b, 0) / n, mt = t.reduce((a, b) => a + b, 0) / n, mz = z.reduce((a, b) => a + b, 0) / n;
  let stt = 0, szz = 0, stz = 0, sty = 0, szy = 0;
  for (let i = 0; i < n; i++) { const a = t[i] - mt, b = z[i] - mz, c = y[i] - my; stt += a * a; szz += b * b; stz += a * b; sty += a * c; szy += b * c; }
  return (szz * sty - stz * szy) / (stt * szz - stz * stz);
};
SIMS.dagadjust = {
  get title() { return L('Neyi kontrol etmeli? Confounder, mediator ve collider', 'What should you adjust for? Confounder, mediator and collider'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const C = [
      { id: 's', label: L('yapı', 'structure'), opts: [['f', L('Fork: Z confounder (T ← Z → Y)', 'Fork: Z is a confounder (T ← Z → Y)')], ['m', L('Chain: Z mediator (T → Z → Y)', 'Chain: Z is a mediator (T → Z → Y)')], ['c', L('Collider: Z collider (T → Z ← Y)', 'Collider: Z is a collider (T → Z ← Y)')]], val: 'f' },
      { id: 'tau', label: L('T\'nin Y\'ye doğrudan etkisi', 'direct effect of T on Y'), min: 0, max: 3, step: 0.5, val: 1, f: x => fmt(x, 1) },
      { id: 'k', label: L('Z\'li okların gücü', 'strength of the arrows through Z'), min: 0, max: 3, step: 0.25, val: 1.5, f: x => fmt(x, 2) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Üç değişken var: treatment T (0 / 1), sonuç Y ve üçüncü bir değişken Z. Yapıyı seç, etkileri ayarla. Her seferinde 3.000 birimlik yeni data üretilir ve etki iki şekilde tahmin edilir: <b>naive</b> (Y\'yi sadece T ile açıkla) ve <b>Z\'yi kontrol ederek</b> (Y ~ T + Z). Hangisinin doğru etkiye yakın olduğu yapıya göre değişir.', 'There are three variables: a treatment T (0 / 1), an outcome Y and a third variable Z. Pick the structure and set the effects. Each time 3,000 new units are generated and the effect is estimated two ways: <b>naive</b> (explain Y by T alone) and <b>adjusting for Z</b> (Y ~ T + Z). Which one lands near the true effect depends on the structure.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div class="btns"><button class="p" data-k="nw">${L('Yeni data', 'New data')}</button></div>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;align-items:center"><svg class="ch" data-k="d"></svg><svg class="ch" data-k="g"></svg></div>
<div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`);
    let last = null;
    const draw = v => {
      last = v; const N = 3000, T = [], Y = [], Z = [], tau = v.tau, k = v.k;
      for (let i = 0; i < N; i++) {
        let t, z, y;
        if (v.s === 'f') { z = randn(); t = k * z + randn() > 0 ? 1 : 0; y = tau * t + k * z + randn(); }
        else if (v.s === 'm') { t = Math.random() < 0.5 ? 1 : 0; z = k * t + randn(); y = tau * t + z + randn(); }
        else { t = Math.random() < 0.5 ? 1 : 0; y = tau * t + randn(); z = k * t + k * y + randn(); }
        T.push(t); Y.push(y); Z.push(z);
      }
      const m1 = [0, 0], c1 = [0, 0]; T.forEach((t, i) => { m1[t] += Y[i]; c1[t]++; });
      const naive = m1[1] / c1[1] - m1[0] / c1[0], adj = ols2(Y, T, Z), truth = v.s === 'm' ? tau + k : tau;
      // DAG
      const ds = q('d'), W = Math.max(240, ds.clientWidth || 300), H = 170; ds.setAttribute('viewBox', `0 0 ${W} ${H}`); ds.style.height = H + 'px';
      const nodes = [{ x: .05, y: .85, l: 'T', c: '#2457c5' }, { x: .95, y: .85, l: 'Y', c: '#0a9f6e' }, { x: .5, y: .08, l: 'Z', c: '#e0115f' }];
      const E = v.s === 'f' ? [{ a: 2, b: 0, d: 1 }, { a: 2, b: 1, d: 1 }] : v.s === 'm' ? [{ a: 0, b: 2, d: 1 }, { a: 2, b: 1, d: 1 }] : [{ a: 0, b: 2, d: 1 }, { a: 1, b: 2, d: 1 }];
      ds.innerHTML = gsvg(W, H, nodes, [{ a: 0, b: 1, d: 1, w: fmt(tau, 1) }, ...E.map(e => ({ ...e, w: fmt(k, 1) }))], { r: 16, pad: 24 });
      // bar chart
      const g = q('g'), hi = Math.max(1, truth, naive, adj) * 1.2, lo = Math.min(0, naive, adj) * 1.2;
      const F = frame(g, { x0: 0, x1: 3, y0: lo, y1: hi, h: 200, l: 40, t: 18, tf: () => '', yf: y => fmt(y, 1), yl: L('etki tahmini', 'effect estimate') });
      const bw = (F.X(1) - F.X(0)) * 0.55, bars = [[naive, 'naive', '#2457c5'], [adj, L('Z kontrollü', 'adjust for Z'), '#7048e8']];
      let s = F.ax + bars.map(([b, lab, c], i) => { const x = F.X(i + 1) - bw / 2, y0 = F.Y(Math.max(0, b)), y1 = F.Y(Math.min(0, b)); return `<rect x="${x}" y="${y0}" width="${bw}" height="${Math.max(1, y1 - y0)}" fill="${c}" opacity=".85" rx="3"/><text x="${F.X(i + 1)}" y="${F.Y(lo) + 18}" text-anchor="middle" font-size="12">${lab}</text><text x="${F.X(i + 1)}" y="${y0 - 5}" text-anchor="middle" font-size="12" font-weight="700">${fmt(b, 2)}</text>`; }).join('');
      s += `<line x1="${F.X(0.2)}" x2="${F.X(2.8)}" y1="${F.Y(truth)}" y2="${F.Y(truth)}" stroke="#e0115f" stroke-width="2.5" stroke-dasharray="7 4"/><text x="${F.X(2.8)}" y="${F.Y(truth) - 6}" text-anchor="end" font-size="12" style="fill:#e0115f">${L('gerçek etki', 'true effect')} ${fmt(truth, 2)}</text>`;
      g.innerHTML = s;
      const tile = (c, x, l) => `<div class="${c}"><b>${x}</b><span>${l}</span></div>`, ok = (e) => Math.abs(e - truth) < 0.15 + 0.05 * Math.abs(truth);
      q('kp').innerHTML = tile('x', fmt(truth, 2), v.s === 'm' ? L('gerçek toplam etki (doğrudan + Z üzerinden)', 'true total effect (direct + through Z)') : L('gerçek etki', 'true effect')) + tile(ok(naive) ? 'a' : '', fmt(naive, 2) + (ok(naive) ? ' ✓' : ' ✗'), L('naive: Y ~ T', 'naive: Y ~ T')) + tile(ok(adj) ? 'a' : '', fmt(adj, 2) + (ok(adj) ? ' ✓' : ' ✗'), L('Z kontrollü: Y ~ T + Z', 'adjusted: Y ~ T + Z'));
      const zero = k === 0;
      q('t').innerHTML = zero ? L('Z\'li okların gücü 0: Z, T ile Y\'nin ilişkisine hiç karışmıyor, iki tahmin de doğru. Gücü artır.', 'The arrows through Z have strength 0: Z plays no part in the T–Y relationship, so both estimates are right. Turn the strength up.')
        : v.s === 'f' ? L('Z hem kimin treatment alacağını hem sonucu etkiliyor. Naive fark, Z\'nin etkisini T\'ye yüklüyor ve etkiyi <b>abartıyor</b>. Z\'yi kontrol etmek backdoor path\'i kapatır ve gerçek etkiye iner. <b>Kural: confounder\'ı kontrol et.</b>', 'Z drives both who gets the treatment and the outcome. The naive difference credits Z\'s effect to T and <b>overstates</b> it. Adjusting for Z closes the backdoor path and recovers the true effect. <b>Rule: adjust for a confounder.</b>')
        : v.s === 'm' ? L('T, etkisinin bir kısmını Z üzerinden taşıyor. T rastgele atandığı için naive fark <b>toplam etkiyi</b> doğru ölçüyor. Z\'yi kontrol edince Z üzerinden giden kısım siliniyor ve sadece doğrudan etki (' + fmt(tau, 1) + ') kalıyor. <b>Kural: toplam etki istiyorsan mediator\'ı kontrol etme.</b>', 'T carries part of its effect through Z. Because T is randomized, the naive difference measures the <b>total effect</b> correctly. Adjusting for Z removes the part that flows through Z, leaving only the direct effect (' + fmt(tau, 1) + '). <b>Rule: if you want the total effect, don\'t adjust for a mediator.</b>')
        : L('Z, hem T hem Y tarafından etkileniyor. T rastgele atandığı için naive fark doğru. Z\'yi kontrol etmek, T ile Y arasında <b>olmayan</b> bir ilişki yaratır ve tahmin gerçek etkiden uzaklaşır; doğrudan etki 0 olsa bile tahmin sıfırdan farklı çıkar. <b>Kural: collider\'ı kontrol etme, ona göre filtreleme de.</b>', 'Z is caused by both T and Y. Because T is randomized, the naive difference is right. Adjusting for Z creates a T–Y association that <b>isn\'t there</b>; the estimate moves away from the truth, even when the direct effect is 0. <b>Rule: don\'t adjust for a collider, and don\'t filter on it either.</b>');
    };
    const w = wire(el.querySelector('.ctl'), C, p, draw);
    q('nw').addEventListener('click', () => draw(w.read()));
  }
};

// ================= 8.2 Propensity score: matching ve IPW =================
SIMS.pslab = {
  get title() { return L('Propensity score: overlap, matching ve IPW', 'Propensity scores: overlap, matching and IPW'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const C = [
      { id: 'g', label: L('seçimin X\'e bağlılığı (confounding gücü)', 'how much selection depends on X (confounding)'), min: 0, max: 4, step: 0.25, val: 1.5, f: x => fmt(x, 2) },
      { id: 'tau', label: L('gerçek etki', 'true effect'), min: 0, max: 3, step: 0.5, val: 1, f: x => fmt(x, 1) },
      { id: 'c', label: L('trimming: e(x) bu aralığın dışındakileri at', 'trimming: drop units with e(x) outside'), min: 0, max: 0.2, step: 0.01, val: 0, f: x => x ? `[${fmt(x, 2)}, ${fmt(1 - x, 2)}]` : L('yok', 'none') }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Her birimin bir X değeri var (ör. sadakat skoru). X büyüdükçe treatment alma ihtimali artıyor ve X sonucu da artırıyor: klasik confounding. Propensity score e(x) logistic regression ile tahmin ediliyor. Üstte treatment alanların, altta almayanların e(x) dağılımı var. Confounding\'i artır: iki dağılım birbirinden uzaklaşır, overlap azalır, ağırlıklar büyür.', 'Each unit has a value X (say, a loyalty score). Higher X makes treatment more likely and also raises the outcome: classic confounding. The propensity score e(x) is estimated with logistic regression. Above: the e(x) distribution of the treated; below: of the untreated. Raise the confounding: the two distributions drift apart, overlap shrinks and the weights grow.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div class="btns"><button class="p" data-k="nw">${L('Yeni data', 'New data')}</button></div>
<svg class="ch" data-k="g"></svg><div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), sig = z => 1 / (1 + Math.exp(-z));
    const draw = v => {
      const N = 2000, X = [], T = [], Y = [];
      for (let i = 0; i < N; i++) { const x = randn(), t = Math.random() < sig(-0.3 + v.g * x) ? 1 : 0; X.push(x); T.push(t); Y.push(v.tau * t + 2 * x + randn()); }
      // logistic regression (Newton) for e(x)
      let a = 0, b = 0;
      for (let it = 0; it < 25; it++) { let g0 = 0, g1 = 0, h00 = 0, h01 = 0, h11 = 0; for (let i = 0; i < N; i++) { const pr = sig(a + b * X[i]), r = T[i] - pr, w = pr * (1 - pr) + 1e-9; g0 += r; g1 += r * X[i]; h00 += w; h01 += w * X[i]; h11 += w * X[i] * X[i]; } const det = h00 * h11 - h01 * h01; if (!det) break; a += (h11 * g0 - h01 * g1) / det; b += (h00 * g1 - h01 * g0) / det; }
      const E = X.map(x => Math.min(1 - 1e-6, Math.max(1e-6, sig(a + b * x)))), keep = E.map(e => e >= v.c && e <= 1 - v.c);
      const mean = (f, w) => { let s = 0, sw = 0; for (let i = 0; i < N; i++) if (keep[i] && w(i)) { s += w(i) * f(i); sw += w(i); } return s / sw; };
      const naive = mean(i => Y[i], i => T[i]) - mean(i => Y[i], i => 1 - T[i]);
      const ipw = mean(i => Y[i], i => T[i] / E[i]) - mean(i => Y[i], i => (1 - T[i]) / (1 - E[i]));
      let maxw = 0; for (let i = 0; i < N; i++) if (keep[i]) maxw = Math.max(maxw, T[i] ? 1 / E[i] : 1 / (1 - E[i]));
      // 1-NN matching on e(x), with replacement, ATT
      const ctrl = []; for (let i = 0; i < N; i++) if (keep[i] && !T[i]) ctrl.push([E[i], Y[i]]); ctrl.sort((u, w) => u[0] - w[0]);
      let ms = 0, mc = 0;
      for (let i = 0; i < N; i++) if (keep[i] && T[i] && ctrl.length) { let lo = 0, hi = ctrl.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (ctrl[m][0] < E[i]) lo = m + 1; else hi = m; } let j = lo; if (j > 0 && Math.abs(ctrl[j - 1][0] - E[i]) < Math.abs(ctrl[j][0] - E[i])) j--; ms += Y[i] - ctrl[j][1]; mc++; }
      const match = ms / mc;
      // SMD of X raw vs IPW-weighted
      const smd = w1 => { const m1 = mean(i => X[i], i => T[i] * w1(i, 1)), m0 = mean(i => X[i], i => (1 - T[i]) * w1(i, 0)), v1 = mean(i => (X[i] - m1) ** 2, i => T[i] * w1(i, 1)), v0 = mean(i => (X[i] - m0) ** 2, i => (1 - T[i]) * w1(i, 0)); return (m1 - m0) / Math.sqrt((v1 + v0) / 2); };
      const smd0 = smd(() => 1), smd1 = smd((i, t) => t ? 1 / E[i] : 1 / (1 - E[i])), dropped = keep.filter(k => !k).length;
      // mirrored histogram
      const g = q('g'), B = 25, h1 = new Array(B).fill(0), h0 = new Array(B).fill(0);
      for (let i = 0; i < N; i++) { const k = Math.min(B - 1, Math.floor(E[i] * B)); (T[i] ? h1 : h0)[k]++; }
      const mx = Math.max(...h1, ...h0), F = frame(g, { x0: 0, x1: 1, y0: -mx, y1: mx, h: 250, l: 44, t: 22, tf: x => fmt(x, 1), yf: y => fmt(Math.abs(y), 0), xl: L('propensity score e(x)', 'propensity score e(x)'), yl: L('↑ treatment alan · ↓ almayan', '↑ treated · ↓ untreated') });
      let s = F.ax;
      if (v.c > 0) s += `<rect x="${F.X(0)}" y="${F.Y(mx)}" width="${F.X(v.c) - F.X(0)}" height="${F.Y(-mx) - F.Y(mx)}" fill="#adb5bd" opacity=".25"/><rect x="${F.X(1 - v.c)}" y="${F.Y(mx)}" width="${F.X(1) - F.X(1 - v.c)}" height="${F.Y(-mx) - F.Y(mx)}" fill="#adb5bd" opacity=".25"/>`;
      const bw = F.X(1 / B) - F.X(0);
      for (let k = 0; k < B; k++) { const x = F.X(k / B) + 1; s += `<rect x="${x}" y="${F.Y(h1[k])}" width="${bw - 2}" height="${F.Y(0) - F.Y(h1[k])}" fill="#e0115f" opacity=".8"/><rect x="${x}" y="${F.Y(0)}" width="${bw - 2}" height="${F.Y(-h0[k]) - F.Y(0)}" fill="#2457c5" opacity=".8"/>`; }
      g.innerHTML = s + `<line x1="${F.X(0)}" x2="${F.X(1)}" y1="${F.Y(0)}" y2="${F.Y(0)}" stroke="var(--ink)"/>`;
      const tile = (c, x, l) => `<div class="${c}"><b>${x}</b><span>${l}</span></div>`;
      q('kp').innerHTML = tile('x', fmt(v.tau, 2), L('gerçek etki', 'true effect')) + tile('', fmt(naive, 2), 'naive') + tile('a', fmt(ipw, 2), 'IPW (ATE)') + tile('a', fmt(match, 2), L('1-NN matching (ATT)', '1-NN matching (ATT)')) + tile('', `${fmt(smd0, 2)} → ${fmt(smd1, 2)}`, L('X\'in SMD\'si: önce → IPW sonrası', 'SMD of X: before → after IPW')) + tile(maxw > 50 ? 'x' : '', fmt(maxw, 0), L('en büyük ağırlık', 'largest weight')) + (v.c > 0 ? tile('', fmt(dropped, 0), L('trimming ile atılan birim', 'units dropped by trimming')) : '');
      q('t').innerHTML = v.g < 0.3 ? L('Confounding yok denecek kadar az: iki dağılım üst üste, naive fark bile doğru. Confounding gücünü artır.', 'There is almost no confounding: the two distributions sit on top of each other and even the naive difference is right. Turn the confounding up.')
        : maxw > 50 ? L(`Overlap zayıf: bazı birimlerin e(x) değeri 0 ya da 1\'e çok yakın, en büyük ağırlık ${fmt(maxw, 0)}. Birkaç birim tahmini tek başına sürüklüyor, <b>"Yeni data"</b>ya birkaç kez bas ve IPW\'nin ne kadar oynadığını gör. Trimming\'i artırmak variance\'ı düşürür, ama artık etki sadece overlap olan bölgedeki birimler için geçerli olur.`, `Overlap is poor: some units have e(x) very close to 0 or 1 and the largest weight is ${fmt(maxw, 0)}. A handful of units drag the estimate; press <b>"New data"</b> a few times and see how much IPW jumps. More trimming lowers the variance, but the effect then only holds for units in the region of overlap.`)
        : L(`Naive fark (${fmt(naive, 2)}), X\'in sonuca etkisini treatment\'a yüklüyor. IPW ve matching, X\'i dengeleyerek gerçek etkiye (${fmt(v.tau, 1)}) yaklaşıyor. Dengeyi SMD\'den kontrol et: ağırlıklandırmadan sonra 0,1\'in altında olmalı.`, `The naive difference (${fmt(naive, 2)}) credits X's effect on the outcome to the treatment. IPW and matching balance X and land near the true effect (${fmt(v.tau, 1)}). Check balance with the SMD: after weighting it should be below 0.1.`);
    };
    const w = wire(el.querySelector('.ctl'), C, p, draw);
    q('nw').addEventListener('click', () => draw(w.read()));
  }
};

// ================= 16.5 Centrality =================
SIMS.centlab = {
  get title() { return L('Centrality: aynı graph, beş farklı "en önemli node"', 'Centrality: one graph, five different "most important nodes"'); },
  mount(el) {
    const N = [[.05, .2], [.2, .05], [.25, .38], [.05, .62], [.18, .88], [.36, .7], [.5, .5], [.64, .3], [.8, .08], [.95, .3], [.9, .62], [.72, .72], [.82, .95], [.6, .95]];
    const E = [[0, 1], [0, 2], [1, 2], [0, 3], [2, 3], [3, 4], [2, 5], [4, 5], [3, 5], [5, 6], [6, 7], [6, 11], [7, 8], [7, 9], [8, 9], [9, 10], [7, 10], [8, 10], [10, 11], [11, 12], [12, 13], [10, 12], [11, 13]];
    const lab = 'ABCDEFGHIJKLMN'.split(''), n = N.length;
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Node\'un büyüklüğü ve rengi seçilen centrality\'yi gösteriyor. Ölçüyü değiştir ve "en önemli" node\'un nasıl değiştiğini gör: degree en çok bağlantıyı, closeness herkese en yakın olanı, betweenness köprüleri, eigenvector ve PageRank önemli komşuları olanları ödüllendirir. Bir node\'a tıklayınca graph\'tan çıkar (tekrar tıkla, geri gelir): G\'yi çıkarınca graph ikiye bölünür.', 'Node size and colour show the chosen centrality. Switch the measure and watch the "most important" node change: degree rewards the most links, closeness the node nearest to everyone, betweenness the bridges, eigenvector and PageRank those with important neighbours. Click a node to remove it from the graph (click again to bring it back): removing G splits the graph in two.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:4px 20px"><label><span>${L('ölçü', 'measure')}</span><select data-k="m"><option value="deg">Degree</option><option value="clo">Closeness</option><option value="bet" selected>Betweenness</option><option value="eig">Eigenvector</option><option value="pr">PageRank</option></select></label><label><span>${L('PageRank damping (d)', 'PageRank damping (d)')}: <b data-k="dv"></b></span><input type="range" min="0.05" max="0.99" step="0.01" value="0.85" data-k="d"></label></div>
<svg class="ch" data-k="g" style="cursor:pointer"></svg><div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), svg = q('g'), off = new Array(n).fill(false);
    const scores = (m, d) => {
      const on = [...Array(n).keys()].filter(i => !off[i]), adj = Array.from({ length: n }, () => []);
      E.forEach(([a, b]) => { if (!off[a] && !off[b]) { adj[a].push(b); adj[b].push(a); } });
      const k = on.length, s = new Array(n).fill(0);
      const bfs = src => { const dist = new Array(n).fill(-1), sig = new Array(n).fill(0), P = Array.from({ length: n }, () => []), S = []; dist[src] = 0; sig[src] = 1; const Q = [src];
        while (Q.length) { const v = Q.shift(); S.push(v); for (const w of adj[v]) { if (dist[w] < 0) { dist[w] = dist[v] + 1; Q.push(w); } if (dist[w] === dist[v] + 1) { sig[w] += sig[v]; P[w].push(v); } } } return { dist, sig, P, S }; };
      if (m === 'deg') on.forEach(i => s[i] = adj[i].length / (k - 1));
      else if (m === 'clo') on.forEach(i => { const { dist } = bfs(i); let r = 0, t = 0; dist.forEach((x, j) => { if (x > 0) { r++; t += x; } }); s[i] = t ? (r / (k - 1)) * (r / t) : 0; });
      else if (m === 'bet') { on.forEach(src => { const { sig, P, S } = bfs(src), dl = new Array(n).fill(0); while (S.length) { const w = S.pop(); for (const v of P[w]) dl[v] += sig[v] / sig[w] * (1 + dl[w]); if (w !== src) s[w] += dl[w]; } }); const z = (k - 1) * (k - 2); on.forEach(i => s[i] = z ? s[i] / z : 0); }
      else if (m === 'eig') { let x = new Array(n).fill(0); on.forEach(i => x[i] = 1); for (let it = 0; it < 200; it++) { const y = x.map((xi, i) => off[i] ? 0 : xi + adj[i].reduce((a, j) => a + x[j], 0)); const nm = Math.hypot(...y) || 1; x = y.map(v => v / nm); } on.forEach(i => s[i] = x[i]); }
      else { let x = new Array(n).fill(0); on.forEach(i => x[i] = 1 / k); for (let it = 0; it < 200; it++) { const y = new Array(n).fill(0); let dang = 0; on.forEach(i => { if (!adj[i].length) dang += x[i]; else adj[i].forEach(j => y[j] += x[i] / adj[i].length); }); on.forEach(i => y[i] = (1 - d) / k + d * (y[i] + dang / k)); x = y; } on.forEach(i => s[i] = x[i]); }
      return { s, adj, on };
    };
    const draw = () => {
      const m = q('m').value, d = +q('d').value; q('dv').textContent = fmt(d, 2); q('d').disabled = m !== 'pr';
      const { s, adj, on } = scores(m, d), mx = Math.max(...on.map(i => s[i])) || 1;
      const W = Math.max(300, svg.clientWidth || 600), H = 330, pad = 28, X = x => pad + x * (W - 2 * pad), Y = y => pad + y * (H - 2 * pad);
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px';
      let g = E.map(([a, b]) => `<line x1="${X(N[a][0])}" y1="${Y(N[a][1])}" x2="${X(N[b][0])}" y2="${Y(N[b][1])}" stroke="${off[a] || off[b] ? '#dee2e6' : 'var(--mute)'}" stroke-width="2"${off[a] || off[b] ? ' stroke-dasharray="4 4"' : ''}/>`).join('');
      const top = on.slice().sort((a, b) => s[b] - s[a]);
      N.forEach(([x, y], i) => { const r = off[i] ? 9 : 9 + 15 * s[i] / mx, c = off[i] ? '#ced4da' : i === top[0] ? '#e0115f' : '#2457c5'; g += `<g data-i="${i}"><circle cx="${X(x)}" cy="${Y(y)}" r="${r}" fill="${c}" fill-opacity="${off[i] ? 1 : 0.35 + 0.65 * s[i] / mx}" stroke="#fff" stroke-width="1.5"/><text x="${X(x)}" y="${Y(y) + 4}" text-anchor="middle" font-size="12" font-weight="700" style="fill:${off[i] ? '#868e96' : '#fff'}">${lab[i]}</text></g>`; });
      svg.innerHTML = g;
      const comps = (() => { const seen = new Array(n).fill(false); let c = 0; on.forEach(i => { if (seen[i]) return; c++; const st = [i]; seen[i] = true; while (st.length) { const v = st.pop(); adj[v].forEach(w => { if (!seen[w]) { seen[w] = true; st.push(w); } }); } }); return c; })();
      const tile = (c, a, b) => `<div class="${c}"><b>${a}</b><span>${b}</span></div>`;
      q('kp').innerHTML = top.slice(0, 3).map((i, r) => tile(r ? '' : 'x', `${lab[i]} · ${fmt(s[i], 3)}`, L(`${r + 1}. sırada`, `rank ${r + 1}`))).join('') + tile('a', comps, L('connected component', 'connected components'));
      const msg = {
        deg: L('Degree sadece doğrudan bağlantıları sayar. K\'nin 5 komşusu var; G\'nin sadece 3. Degree, G\'nin iki grubu bağlayan tek node olduğunu görmez.', 'Degree only counts direct links. K has 5 neighbours; G has just 3. Degree can\'t see that G is the only node joining the two groups.'),
        clo: L('Closeness, bir node\'un herkese ortalama ne kadar uzak olduğuna bakar. G\'nin az bağlantısı var ama graph\'ın tam ortasında: her yere birkaç adımda ulaşıyor. Bilgi ya da bir salgın en hızlı oradan yayılır.', 'Closeness looks at how far a node is from everyone on average. G has few links but sits in the middle of the graph and reaches everywhere in a few steps. Information or an outbreak would spread fastest from there.'),
        bet: L('Betweenness, node\'un başka çiftler arasındaki shortest path\'lerin ne kadarının üzerinde olduğunu ölçer. Soldaki grubu sağdakine bağlayan her yol G\'den geçiyor, bu yüzden G açık ara birinci. G\'ye tıkla ve graph\'ın ikiye bölündüğünü gör: köprüler kırılgan noktalardır.', 'Betweenness measures how many shortest paths between other pairs run through the node. Every path from the left group to the right one passes G, so G wins by a mile. Click G and watch the graph split in two: bridges are fragile points.'),
        eig: L('Eigenvector centrality, önemli komşuları olan node\'ları ödüllendirir. Sağdaki grup daha sıkı bağlı, bu yüzden oradaki node\'lar birbirinin puanını yükseltiyor. G köprü olsa da komşuları sıradan: puanı düşük.', 'Eigenvector centrality rewards nodes with important neighbours. The right-hand group is more tightly linked, so its nodes push each other\'s scores up. G may be a bridge, but its neighbours are ordinary: its score is low.'),
        pr: L(`PageRank, rastgele gezen birinin zamanının ne kadarını o node\'da geçirdiğidir. d = ${fmt(d, 2)}: her adımda ${pct(d, 0)} ihtimalle bir komşuya gider, kalan ihtimalle rastgele bir node\'a ışınlanır. d\'yi 0\'a yaklaştır: herkes eşitlenir. 1\'e yaklaştır: sıralama eigenvector\'e benzer.`, `PageRank is the share of time a random walker spends at a node. d = ${fmt(d, 2)}: at each step it follows a link with probability ${pct(d, 0)}, otherwise it teleports to a random node. Push d towards 0 and everyone becomes equal; towards 1 and the ranking looks like eigenvector centrality.`) };
      q('t').innerHTML = msg[m] + (off.some(Boolean) ? ' ' + L('(Çıkardığın node\'lar gri; skorlar kalan graph üzerinden hesaplandı.)', '(The nodes you removed are grey; scores are computed on what is left.)') : '');
    };
    svg.addEventListener('click', e => { const gi = e.target.closest('[data-i]'); if (!gi) return; const i = +gi.dataset.i; off[i] = !off[i]; if (off.filter(x => !x).length < 3) off[i] = false; draw(); });
    q('m').addEventListener('change', draw); q('d').addEventListener('input', draw);
    new ResizeObserver(draw).observe(el); draw();
  }
};

// ================= 16.6 Network yapısı: random, small world, scale-free =================
SIMS.netmodels = {
  get title() { return L('Üç network modeli: random, small world, scale-free', 'Three network models: random, small world, scale-free'); },
  mount(el) {
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Bir model seç ve parametreleri değiştir. Node\'lar bir çemberin üzerine dizildi, böylece "kısa yol" edge\'leri çemberi kesen uzun çizgiler olarak görünüyor. Altta degree dağılımı var. Bir node\'a tıkla: komşuları ve komşuları arasındaki edge\'ler (üçgenler) vurgulanır ve o node\'un clustering coefficient hesabı yazılır.', 'Pick a model and change the parameters. Nodes sit on a circle, so "shortcut" edges appear as long lines cutting across it. Below is the degree distribution. Click a node: its neighbours and the edges among them (triangles) light up, and that node\'s clustering coefficient is worked out.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:4px 20px">
<label><span>${L('model', 'model')}</span><select data-k="m"><option value="ws">${L('Small world (Watts-Strogatz)', 'Small world (Watts-Strogatz)')}</option><option value="er">${L('Random (Erdős-Rényi)', 'Random (Erdős-Rényi)')}</option><option value="ba">${L('Scale-free (Barabási-Albert)', 'Scale-free (Barabási-Albert)')}</option></select></label>
<label><span>${L('node sayısı', 'number of nodes')}: <b data-k="nv"></b></span><input type="range" min="20" max="80" step="5" value="40" data-k="n"></label>
<label><span data-k="pl"></span><input type="range" min="0" max="1" step="0.01" value="0.05" data-k="p"></label></div>
<div class="btns"><button class="p" data-k="nw">${L('Yeniden üret', 'Regenerate')}</button></div>
<svg class="ch" data-k="g" style="cursor:pointer"></svg><svg class="ch" data-k="h"></svg><div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`);
    let G = null, sel = -1;
    const gen = () => {
      const m = q('m').value, n = +q('n').value, p = +q('p').value, S = new Set(), key = (a, b) => a < b ? a + ',' + b : b + ',' + a, add = (a, b) => { if (a !== b) S.add(key(a, b)); };
      if (m === 'er') { const pp = 0.01 + p * 0.29; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (Math.random() < pp) add(i, j); }
      else if (m === 'ws') { const k = 2; for (let i = 0; i < n; i++) for (let s = 1; s <= k; s++) { let j = (i + s) % n; if (Math.random() < p) { let t, g = 0; do { t = Math.floor(Math.random() * n); g++; } while ((t === i || S.has(key(i, t))) && g < 50); j = t; } add(i, j); } }
      else { const mm = 1 + Math.round(p * 3), deg = new Array(n).fill(0); for (let i = 0; i <= mm; i++) for (let j = i + 1; j <= mm; j++) { add(i, j); deg[i]++; deg[j]++; }
        for (let v = mm + 1; v < n; v++) { const tg = new Set(); let tot = deg.slice(0, v).reduce((a, b) => a + b, 0); while (tg.size < mm) { let r = Math.random() * tot, u = 0; while (u < v - 1 && r >= deg[u]) { r -= deg[u]; u++; } tg.add(u); } tg.forEach(u => { add(v, u); deg[u]++; deg[v]++; }); } }
      const E = [...S].map(s => s.split(',').map(Number)), adj = Array.from({ length: n }, () => new Set()); E.forEach(([a, b]) => { adj[a].add(b); adj[b].add(a); });
      G = { n, E, adj, m }; sel = -1;
    };
    const stats = () => {
      const { n, E, adj } = G, cl = adj.map((nb, v) => { const a = [...nb]; if (a.length < 2) return [0, 0, a.length]; let t = 0; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (adj[a[i]].has(a[j])) t++; return [t / (a.length * (a.length - 1) / 2), t, a.length]; });
      let tot = 0, cnt = 0, comp = 0, big = 0; const seen = new Array(n).fill(false);
      for (let s = 0; s < n; s++) { if (!seen[s]) { comp++; let sz = 0; const st = [s]; seen[s] = true; while (st.length) { const v = st.pop(); sz++; adj[v].forEach(w => { if (!seen[w]) { seen[w] = true; st.push(w); } }); } big = Math.max(big, sz); }
        const d = new Array(n).fill(-1); d[s] = 0; const Q = [s]; while (Q.length) { const v = Q.shift(); adj[v].forEach(w => { if (d[w] < 0) { d[w] = d[v] + 1; Q.push(w); } }); } d.forEach((x, j) => { if (j > s && x > 0) { tot += x; cnt++; } }); }
      return { cl, C: cl.reduce((a, c) => a + c[0], 0) / n, L: cnt ? tot / cnt : NaN, dens: 2 * E.length / (n * (n - 1)), comp, big, deg: adj.map(s => s.size) };
    };
    const draw = () => {
      const m = q('m').value, p = +q('p').value; q('nv').textContent = q('n').value;
      q('pl').innerHTML = m === 'er' ? L('edge olasılığı p', 'edge probability p') + ': <b>' + fmt(0.01 + p * 0.29, 3) + '</b>' : m === 'ws' ? L('rewiring olasılığı β', 'rewiring probability β') + ': <b>' + fmt(p, 2) + '</b>' : L('yeni node başına edge (m)', 'edges per new node (m)') + ': <b>' + (1 + Math.round(p * 3)) + '</b>';
      const { n, E, adj } = G, S = stats(), svg = q('g'), W = Math.max(300, svg.clientWidth || 600), H = 330, cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - 22;
      const P = i => [cx + R * Math.cos(2 * Math.PI * i / n - Math.PI / 2), cy + R * Math.sin(2 * Math.PI * i / n - Math.PI / 2)];
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px';
      const nb = sel >= 0 ? adj[sel] : new Set(), mx = Math.max(...S.deg);
      let s = E.map(([a, b]) => { const [x1, y1] = P(a), [x2, y2] = P(b), hiT = sel >= 0 && nb.has(a) && nb.has(b), hiS = sel >= 0 && (a === sel || b === sel); return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${hiT ? '#e0115f' : hiS ? '#2457c5' : 'var(--mute)'}" stroke-width="${hiT || hiS ? 2.6 : 1}" opacity="${sel >= 0 && !hiT && !hiS ? 0.18 : 0.75}"/>`; }).join('');
      for (let i = 0; i < n; i++) { const [x, y] = P(i), r = 3.5 + 7 * S.deg[i] / (mx || 1); s += `<circle data-i="${i}" cx="${x}" cy="${y}" r="${i === sel ? r + 3 : r}" fill="${i === sel ? '#e0115f' : nb.has(i) ? '#2457c5' : '#495057'}" stroke="#fff" stroke-width="1"/>`; }
      svg.innerHTML = s;
      // degree histogram
      const h = q('h'), cnt = new Array(mx + 1).fill(0); S.deg.forEach(d => cnt[d]++);
      const F = frame(h, { x0: -0.5, x1: mx + 0.5, y0: 0, y1: Math.max(...cnt) * 1.1, h: 170, l: 40, tf: x => Number.isInteger(x) ? fmt(x, 0) : '', yf: y => fmt(y, 0), xl: 'degree', yl: L('node sayısı', 'nodes') });
      const bw = Math.max(2, F.X(1) - F.X(0) - 2);
      h.innerHTML = F.ax + cnt.map((c, d) => `<rect x="${F.X(d) - bw / 2}" y="${F.Y(c)}" width="${bw}" height="${F.Y(0) - F.Y(c)}" fill="#2457c5" opacity=".8"/>`).join('');
      const tile = (c, a, b) => `<div class="${c}"><b>${a}</b><span>${b}</span></div>`;
      q('kp').innerHTML = tile('', fmt(E.length, 0), 'edge') + tile('', fmt(S.dens, 3), 'density') + tile('a', fmt(S.C, 2), L('ort. clustering coefficient', 'avg. clustering coefficient')) + tile('a', fmt(S.L, 2), L('ort. path uzunluğu', 'avg. path length')) + tile('x', `${mx} / ${fmt(2 * E.length / n, 1)}`, L('en büyük / ort. degree', 'max / avg. degree')) + (S.comp > 1 ? tile('x', S.comp, 'component') : '');
      let t = m === 'ws' ? (p < 0.02 ? L('β = 0: her node sadece çemberdeki 4 yakın komşusuna bağlı (ring lattice). Clustering yüksek, ama karşı taraftaki bir node\'a ulaşmak için çember boyunca uzun bir yol gerekiyor. β\'yı biraz artır (0,05-0,1).', 'β = 0: each node is linked only to its 4 nearest neighbours on the circle (a ring lattice). Clustering is high, but reaching a node on the far side takes a long walk around the circle. Raise β a little (0.05-0.1).') : p < 0.3 ? L('<b>Small world:</b> birkaç edge rastgele başka yere bağlandı (çemberi kesen uzun çizgiler). Bu birkaç kısa yol, ortalama path uzunluğunu hızla düşürüyor, ama clustering hâlâ yüksek: arkadaşlarının çoğu hâlâ birbirini tanıyor. Gerçek sosyal ağlar böyle.', '<b>Small world:</b> a few edges were rewired elsewhere (the long lines across the circle). These few shortcuts cut the average path length fast, yet clustering stays high: most of your friends still know each other. Real social networks look like this.') : L('β büyüdükçe graph rastgele bir graph\'a dönüşüyor: path\'ler kısa, ama clustering de çöktü. Komşuların birbirini tanıması artık tesadüf.', 'As β grows the graph turns into a random graph: paths are short, but clustering has collapsed too. Neighbours knowing each other is now a coincidence.'))
        : m === 'er' ? L('Her node çifti, birbirinden bağımsız olarak p olasılığıyla bağlanıyor. Degree dağılımı ortalamanın etrafında toplanıyor (binomial / Poisson): kimse çok popüler değil. Clustering yaklaşık p kadar, yani düşük. p küçükken graph parçalara ayrılıyor; ortalama degree 1\'i geçince dev bir component ortaya çıkıyor.', 'Every pair of nodes is linked independently with probability p. Degrees cluster around the average (binomial / Poisson): nobody is very popular. Clustering is roughly p, so low. With small p the graph breaks into pieces; once the average degree passes 1 a giant component appears.')
        : L('Her yeni node, zaten çok bağlantısı olan node\'lara bağlanmayı tercih ediyor (preferential attachment, "zengin daha zengin olur"). Sonuç: çoğu node\'un az bağlantısı var, birkaç <b>hub</b>\'ın çok. Degree histogramı uzun bir sağ kuyruk gösteriyor (power law). Büyük daireler hub\'lar; yeniden üret, hub\'ların genelde ilk gelen node\'lar olduğunu gör.', 'Each new node prefers to link to nodes that already have many links (preferential attachment, "the rich get richer"). Result: most nodes have few links, a few <b>hubs</b> have many. The degree histogram has a long right tail (a power law). The big circles are hubs; regenerate and see that hubs are usually the earliest nodes.');
      if (sel >= 0) { const [c, tr, k] = S.cl[sel]; t = L(`<b>Seçili node:</b> ${k} komşusu var, yani aralarında en fazla ${k}·${k - 1}/2 = ${k * (k - 1) / 2} edge olabilir. Kırmızı çizgiler, gerçekte var olan ${tr} edge (her biri bir üçgen). Local clustering coefficient = ${tr} / ${k * (k - 1) / 2 || 1} = <b>${fmt(c, 2)}</b>. Seçimi kaldırmak için tekrar tıkla.`, `<b>Selected node:</b> it has ${k} neighbours, so at most ${k}·${k - 1}/2 = ${k * (k - 1) / 2} edges could exist among them. The red lines are the ${tr} that actually do (each closes a triangle). Local clustering coefficient = ${tr} / ${k * (k - 1) / 2 || 1} = <b>${fmt(c, 2)}</b>. Click it again to deselect.`) + '<br>' + t; }
      q('t').innerHTML = t;
    };
    q('g').addEventListener('click', e => { const c = e.target.closest('[data-i]'); if (!c) return; const i = +c.dataset.i; sel = sel === i ? -1 : i; draw(); });
    q('m').addEventListener('change', () => { q('p').value = q('m').value === 'ws' ? 0.05 : q('m').value === 'er' ? 0.2 : 0.34; gen(); draw(); });
    q('n').addEventListener('input', () => { gen(); draw(); }); q('p').addEventListener('input', () => { gen(); draw(); });
    q('nw').addEventListener('click', () => { gen(); draw(); });
    new ResizeObserver(() => G && draw()).observe(el); gen(); draw();
  }
};

// ================= 16.7 Community detection =================
SIMS.commlab = {
  get title() { return L('Community detection adım adım: label propagation ve Girvan-Newman', 'Community detection step by step: label propagation and Girvan-Newman'); },
  mount(el) {
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Graph gizli gruplarla üretiliyor: aynı gruptaki iki node "grup içi" olasılıkla, farklı gruplardaki iki node "gruplar arası" olasılıkla bağlanıyor. Algoritma bu grupları bilmiyor; sadece edge\'leri görüyor. Renkler algoritmanın o anki bulduğu community\'ler. "Adım"a bas ve nasıl ilerlediğini izle. Gruplar arası olasılığı artır: community\'ler bulanıklaşır ve modularity düşer.', 'The graph is generated with hidden groups: two nodes in the same group link with the "within" probability, two nodes in different groups with the "between" probability. The algorithm doesn\'t know the groups; it only sees the edges. The colours are the communities it has found so far. Press "Step" and watch it work. Raise the between-group probability: communities blur and modularity drops.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:4px 20px">
<label><span>${L('algoritma', 'algorithm')}</span><select data-k="al"><option value="lp">Label propagation</option><option value="gn">Girvan-Newman</option></select></label>
<label><span>${L('gizli grup sayısı', 'hidden groups')}: <b data-k="kv"></b></span><input type="range" min="2" max="5" step="1" value="3" data-k="k"></label>
<label><span>${L('grup içi olasılık', 'within-group probability')}: <b data-k="piv"></b></span><input type="range" min="0.2" max="0.9" step="0.05" value="0.5" data-k="pi"></label>
<label><span>${L('gruplar arası olasılık', 'between-group probability')}: <b data-k="pov"></b></span><input type="range" min="0" max="0.25" step="0.01" value="0.03" data-k="po"></label></div>
<div class="btns"><button class="p" data-k="st">${L('Adım', 'Step')}</button><button data-k="run">${L('Sonuna kadar', 'Run to the end')}</button><button data-k="rs">${L('Baştan', 'Reset')}</button><button data-k="nw">${L('Yeni graph', 'New graph')}</button></div>
<svg class="ch" data-k="g"></svg><div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), svg = q('g'), CC = ['#2a6fdb', '#e0115f', '#0a9f6e', '#f08c00', '#7048e8', '#0b7285', '#c2255c', '#5c940d', '#862e9c', '#d9480f'];
    let n, P, grp, E, adj, lab, alive, steps, done, best, bestLab, last;
    const comps = () => { const c = new Array(n).fill(-1); let k = 0; for (let s = 0; s < n; s++) if (c[s] < 0) { const st = [s]; c[s] = k; while (st.length) { const v = st.pop(); E.forEach(([a, b], i) => { if (!alive[i]) return; const w = a === v ? b : b === v ? a : -1; if (w >= 0 && c[w] < 0) { c[w] = k; st.push(w); } }); } k++; } return c; };
    const Q = L0 => { const m = E.length; if (!m) return 0; const ein = {}, dg = {}; E.forEach(([a, b]) => { if (L0[a] === L0[b]) ein[L0[a]] = (ein[L0[a]] || 0) + 1; dg[L0[a]] = (dg[L0[a]] || 0) + 1; dg[L0[b]] = (dg[L0[b]] || 0) + 1; }); let s = 0; for (const c in dg) s += (ein[c] || 0) / m - (dg[c] / (2 * m)) ** 2; return s; };
    const gen = () => {
      const k = +q('k').value, pi = +q('pi').value, po = +q('po').value, per = 8; n = k * per; grp = []; P = []; E = [];
      for (let g = 0; g < k; g++) { const a = 2 * Math.PI * g / k - Math.PI / 2, cx = .5 + .32 * Math.cos(a), cy = .5 + .34 * Math.sin(a); for (let i = 0; i < per; i++) { const b = 2 * Math.PI * i / per; grp.push(g); P.push([cx + .11 * Math.cos(b) + .02 * randn(), cy + .12 * Math.sin(b) + .02 * randn()]); } }
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (Math.random() < (grp[i] === grp[j] ? pi : po)) E.push([i, j]);
      adj = Array.from({ length: n }, () => []); E.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); }); reset();
    };
    const reset = () => { alive = E.map(() => true); lab = q('al').value === 'lp' ? [...Array(n).keys()] : comps(); steps = 0; done = false; best = Q(lab); bestLab = lab.slice(); last = null; draw(); };
    const step = () => {
      if (done) return; steps++; last = null;
      if (q('al').value === 'lp') {
        const ord = [...Array(n).keys()].sort(() => Math.random() - .5); let ch = 0;
        for (const v of ord) { if (!adj[v].length) continue; const c = {}; adj[v].forEach(w => c[lab[w]] = (c[lab[w]] || 0) + 1); const mx = Math.max(...Object.values(c)); const cand = Object.keys(c).filter(x => c[x] === mx).map(Number); if (!cand.includes(lab[v])) { lab[v] = cand[Math.floor(Math.random() * cand.length)]; ch++; } }
        if (!ch || steps > 30) done = true;
      } else {
        const idx = E.map((_, i) => i).filter(i => alive[i]); if (!idx.length) { done = true; return; }
        const eb = new Array(E.length).fill(0), ad = Array.from({ length: n }, () => []); idx.forEach(i => { const [a, b] = E[i]; ad[a].push([b, i]); ad[b].push([a, i]); });
        for (let s = 0; s < n; s++) { const d = new Array(n).fill(-1), sg = new Array(n).fill(0), pr = Array.from({ length: n }, () => []), S = [], Qu = [s]; d[s] = 0; sg[s] = 1;
          while (Qu.length) { const v = Qu.shift(); S.push(v); for (const [w, ei] of ad[v]) { if (d[w] < 0) { d[w] = d[v] + 1; Qu.push(w); } if (d[w] === d[v] + 1) { sg[w] += sg[v]; pr[w].push([v, ei]); } } }
          const dl = new Array(n).fill(0); while (S.length) { const w = S.pop(); for (const [v, ei] of pr[w]) { const c = sg[v] / sg[w] * (1 + dl[w]); eb[ei] += c; dl[v] += c; } } }
        let bi = idx[0]; idx.forEach(i => { if (eb[i] > eb[bi]) bi = i; }); alive[bi] = false; last = bi; lab = comps();
        if (!alive.some(Boolean)) done = true;
      }
      const qq = Q(lab); if (qq > best + 1e-12) { best = qq; bestLab = lab.slice(); }
    };
    const draw = () => {
      ['k', 'pi', 'po'].forEach(k => q(k + 'v').textContent = k === 'k' ? q(k).value : fmt(+q(k).value, 2));
      const W = Math.max(300, svg.clientWidth || 600), H = 340, pad = 18, X = x => pad + x * (W - 2 * pad), Y = y => pad + y * (H - 2 * pad), gn = q('al').value === 'gn';
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px';
      const show = gn && done ? bestLab : lab, map = {}; let c = 0; show.forEach(l => { if (map[l] === undefined) map[l] = c++; });
      let s = E.map(([a, b], i) => { const cut = !alive[i], hl = i === last; return `<line x1="${X(P[a][0])}" y1="${Y(P[a][1])}" x2="${X(P[b][0])}" y2="${Y(P[b][1])}" stroke="${hl ? '#e0115f' : cut ? '#ced4da' : show[a] === show[b] ? CC[map[show[a]] % CC.length] : 'var(--mute)'}" stroke-width="${hl ? 3.5 : cut ? 1 : 1.6}" opacity="${cut && !hl ? .5 : .75}"${cut ? ' stroke-dasharray="4 4"' : ''}/>`; }).join('');
      for (let i = 0; i < n; i++) s += `<circle cx="${X(P[i][0])}" cy="${Y(P[i][1])}" r="7" fill="${c > CC.length ? '#495057' : CC[map[show[i]] % CC.length]}" stroke="#fff" stroke-width="1.5"/>`;
      svg.innerHTML = s;
      const nc = new Set(show).size, qn = Q(show), acc = (() => { let ok = 0, tot = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { tot++; if ((grp[i] === grp[j]) === (show[i] === show[j])) ok++; } return ok / tot; })();
      const tile = (cl, a, b) => `<div class="${cl}"><b>${a}</b><span>${b}</span></div>`;
      q('kp').innerHTML = tile('', steps, gn ? L('silinen edge', 'edges removed') : L('tur', 'sweeps')) + tile('a', nc, 'community') + tile('a', fmt(qn, 3), 'modularity Q') + (gn ? tile('x', fmt(best, 3), L('şimdiye kadarki en iyi Q', 'best Q so far')) : '') + tile('', pct(acc, 0), L('gizli gruplarla uyum (çift bazında)', 'agreement with hidden groups (pairwise)'));
      q('t').innerHTML = !steps ? (gn ? L('Girvan-Newman her adımda <b>edge betweenness</b>\'ı en yüksek edge\'i siler: gruplar arası köprüler çok sayıda shortest path taşıdığı için önce onlar gider. Silinen edge kırmızı, daha önce silinenler gri kesikli. Kalan bağlantılı parçalar community\'lerdir.', 'At each step Girvan-Newman deletes the edge with the highest <b>edge betweenness</b>: bridges between groups carry many shortest paths, so they go first. The deleted edge is red, earlier ones grey and dashed. The connected pieces left are the communities.') : L('Başta her node kendi etiketine sahip (hepsi farklı community). Her turda node\'lar rastgele sırayla, komşularının çoğunluğunun etiketini alır. Sıkı gruplar içinde bir etiket hızla yayılır ve grubu "fetheder".', 'At the start each node has its own label (all in different communities). In each sweep, nodes in random order adopt the label held by most of their neighbours. Inside a tight group one label spreads fast and "takes over" the group.'))
        : done ? (gn ? L(`Bütün edge\'ler silindi. Girvan-Newman bir <b>dendrogram</b> üretir; hangi kesimin seçileceğine modularity karar verir. Renkler, modularity\'nin en yüksek olduğu adımdaki (Q = ${fmt(best, 3)}) community\'ler.`, `All edges are gone. Girvan-Newman produces a <b>dendrogram</b>; modularity decides where to cut it. The colours are the communities at the step with the highest modularity (Q = ${fmt(best, 3)}).`) : L(`Etiketler değişmeyi bıraktı: ${nc} community bulundu. Label propagation hızlıdır ama rastgeledir: "Baştan"a birkaç kez bas, bazen iki grup birleşebilir ya da farklı sayıda community çıkabilir.`, `Labels stopped changing: ${nc} communities found. Label propagation is fast but random: press "Reset" a few times and you may see two groups merge or a different number of communities.`))
        : gn ? L('Kırmızı edge az önce silindi: o an graph\'taki en yüksek edge betweenness\'a sahipti. Gruplar arası edge\'ler bitince graph parçalara ayrılır.', 'The red edge was just deleted: it had the highest edge betweenness in the graph at that moment. Once the between-group edges are gone, the graph splits into pieces.') : L(`${steps}. tur: ${nc} etiket kaldı. Etiketler grup içinde yayılıyor; gruplar arası az edge olduğu için sınırlarda duruyor.`, `Sweep ${steps}: ${nc} labels left. Labels spread inside groups and stop at the borders, because there are few edges between groups.`);
    };
    q('st').addEventListener('click', () => { step(); draw(); });
    q('run').addEventListener('click', () => { let g = 0; while (!done && g++ < 400) step(); draw(); });
    q('rs').addEventListener('click', reset); q('nw').addEventListener('click', gen); q('al').addEventListener('change', reset);
    ['k', 'pi', 'po'].forEach(k => q(k).addEventListener('input', gen));
    new ResizeObserver(() => n && draw()).observe(el); gen();
  }
};

// ================= 16.8 Network analysis: fraud risk propagation =================
SIMS.fraudprop = {
  get title() { return L('Fraud riskini ağda yaymak: Personalized PageRank', 'Spreading fraud risk through the network: Personalized PageRank'); },
  mount(el) {
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Bir transfer ağı: her node bir hesap, edge\'ler para transferi. İçinde gizli bir dolandırıcılık halkası var ama algoritma sadece <b>bilinen</b> dolandırıcıları (siyah çerçeveli kırmızılar) biliyor. Risk, bilinen dolandırıcılardan başlayan rastgele yürüyüşlerle (Personalized PageRank) yayılıyor; renk ne kadar koyuysa risk o kadar yüksek. Bir hesaba tıklayarak onu "bilinen dolandırıcı" yap ya da listeden çıkar. "Gizli halkayı göster" ile gerçeği aç.', 'A transfer network: each node is an account, edges are money transfers. A fraud ring hides inside, but the algorithm only knows the <b>known</b> fraudsters (red with a black ring). Risk spreads by random walks that restart at the known fraudsters (Personalized PageRank); the darker the colour, the higher the risk. Click an account to mark it as a known fraudster or remove it. "Reveal the hidden ring" shows the truth.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:4px 20px"><label><span>${L('yayılma (d): rastgele yürüyüşün devam etme olasılığı', 'spread (d): probability the walk continues')}: <b data-k="dv"></b></span><input type="range" min="0.1" max="0.95" step="0.05" value="0.7" data-k="d"></label><label class="chk"><input type="checkbox" data-k="rv"> ${L('Gizli halkayı göster', 'Reveal the hidden ring')}</label></div>
<div class="btns"><button data-k="nw">${L('Yeni ağ', 'New network')}</button></div>
<svg class="ch" data-k="g" style="cursor:pointer"></svg><div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), svg = q('g');
    let n, P, E, adj, fraud, known;
    const gen = () => {
      P = []; E = []; fraud = []; const NN = 30, S = new Set(), add = (a, b) => { if (a !== b && !S.has(Math.min(a, b) + ',' + Math.max(a, b))) { S.add(Math.min(a, b) + ',' + Math.max(a, b)); E.push([a, b]); } };
      for (let i = 0; i < NN; i++) { P.push([0.04 + 0.6 * Math.random(), 0.06 + 0.88 * Math.random()]); fraud.push(false); }
      for (let i = 0; i < NN; i++) { const d = P.map((p, j) => [Math.hypot(p[0] - P[i][0], p[1] - P[i][1]), j]).sort((a, b) => a[0] - b[0]); add(i, d[1][1]); if (Math.random() < 0.7) add(i, d[2][1]); if (Math.random() < 0.15) add(i, d[3 + Math.floor(Math.random() * 5)][1]); }
      const R = 7, c0 = NN; for (let i = 0; i < R; i++) { const a = 2 * Math.PI * i / R; P.push([0.83 + 0.1 * Math.cos(a), 0.42 + 0.17 * Math.sin(a)]); fraud.push(true); }
      for (let i = 0; i < R; i++) for (let j = i + 1; j < R; j++) if (Math.random() < 0.5 || j === i + 1) add(c0 + i, c0 + j);
      const mule = P.length; P.push([0.72, 0.85]); fraud.push(true); add(mule, c0); add(mule, c0 + 3); for (let k = 0; k < 4; k++) add(mule, Math.floor(Math.random() * NN));
      for (let k = 0; k < 3; k++) add(c0 + Math.floor(Math.random() * R), Math.floor(Math.random() * NN));
      n = P.length; adj = Array.from({ length: n }, () => []); E.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); });
      known = new Set([c0, c0 + 4]); draw();
    };
    const ppr = d => { const s = new Array(n).fill(0); known.forEach(i => s[i] = 1 / known.size); let x = s.slice(); for (let it = 0; it < 100; it++) { const y = s.map(v => (1 - d) * v); for (let i = 0; i < n; i++) if (adj[i].length) adj[i].forEach(j => y[j] += d * x[i] / adj[i].length); x = y; } return x; };
    const draw = () => {
      const d = +q('d').value; q('dv').textContent = fmt(d, 2);
      const W = Math.max(300, svg.clientWidth || 600), H = 340, pad = 16, X = x => pad + x * (W - 2 * pad), Y = y => pad + y * (H - 2 * pad), rv = q('rv').checked;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px';
      const r = known.size ? ppr(d) : new Array(n).fill(0), cand = [...Array(n).keys()].filter(i => !known.has(i)), adjR = cand.map(i => [r[i], i]).sort((a, b) => b[0] - a[0]);
      const top = adjR.slice(0, 5).map(x => x[1]), mx = Math.max(1e-9, ...cand.map(i => r[i]));
      let s = E.map(([a, b]) => `<line x1="${X(P[a][0])}" y1="${Y(P[a][1])}" x2="${X(P[b][0])}" y2="${Y(P[b][1])}" stroke="var(--mute)" stroke-width="1.2" opacity=".5"/>`).join('');
      for (let i = 0; i < n; i++) { const k = known.has(i), t = k ? 1 : Math.min(1, r[i] / mx), col = `rgb(${Math.round(255 - 31 * t)},${Math.round(255 - 238 * t)},${Math.round(255 - 160 * t)})`;
        s += `<circle data-i="${i}" cx="${X(P[i][0])}" cy="${Y(P[i][1])}" r="${k ? 9 : 7.5}" fill="${k ? '#e0115f' : col}" stroke="${k ? '#000' : rv && fraud[i] ? '#e0115f' : '#868e96'}" stroke-width="${k ? 3 : rv && fraud[i] ? 3 : 1}"${rv && fraud[i] && !k ? ' stroke-dasharray="3 2"' : ''}/>`;
        if (top.includes(i)) s += `<text x="${X(P[i][0]) + 10}" y="${Y(P[i][1]) - 8}" font-size="11" font-weight="700" style="fill:var(--ink)">#${top.indexOf(i) + 1}</text>`; }
      svg.innerHTML = s;
      const hidden = cand.filter(i => fraud[i]), hit = top.filter(i => fraud[i]).length, degTop = cand.slice().sort((a, b) => adj[b].length - adj[a].length).slice(0, 5), degHit = degTop.filter(i => fraud[i]).length;
      const tile = (c, a, b) => `<div class="${c}"><b>${a}</b><span>${b}</span></div>`;
      q('kp').innerHTML = tile('x', known.size, L('bilinen dolandırıcı', 'known fraudsters')) + tile('', hidden.length, L('gizli dolandırıcı (algoritma bilmiyor)', 'hidden fraudsters (unknown to the algorithm)')) + tile('a', `${hit} / 5`, L('PPR\'ye göre en riskli 5 hesapta gerçek dolandırıcı', 'real fraudsters among PPR\'s top 5')) + tile('', `${degHit} / 5`, L('karşılaştırma: degree\'si en yüksek 5 hesapta', 'baseline: among the 5 highest-degree accounts'));
      q('t').innerHTML = !known.size ? L('Hiç bilinen dolandırıcı yok: Personalized PageRank\'in başlayacağı nokta kalmadı. Bir hesaba tıkla.', 'No known fraudsters: Personalized PageRank has nowhere to start. Click an account.')
        : d < 0.3 ? L(`d küçük: yürüyüş neredeyse her adımda bilinen dolandırıcılara geri dönüyor, risk sadece onların <b>doğrudan komşularına</b> ulaşıyor. Bu "1 adım uzaklık" kuralına eşdeğer.`, `d is small: the walk jumps back to the known fraudsters almost every step, so risk only reaches their <b>direct neighbours</b>. This is like a "one step away" rule.`)
        : d > 0.85 ? L('d büyük: risk ağın her yerine yayılıyor ve çok bağlantılı sıradan hesaplar da yüksek skor almaya başlıyor. Pratikte skor çoğu zaman degree\'ye bölünür ya da d orta seviyede tutulur.', 'd is large: risk spreads all over the network and ordinary but well-connected accounts start scoring high too. In practice the score is often divided by degree, or d is kept moderate.')
        : L(`Risk, bilinen dolandırıcılardan halkanın içine yayılıyor: halka sıkı bağlı olduğu için yürüyüş içeride dolaşıp duruyor. PPR\'nin ilk 5 hesabında ${hit} gerçek dolandırıcı var; sadece degree\'ye bakmak ${degHit} buluyor. "Gizli halkayı göster"i işaretle ve aradaki köprü hesabı (mule) bul.`, `Risk spreads from the known fraudsters into the ring: the ring is tightly knit, so the walk keeps circling inside it. PPR's top 5 contains ${hit} real fraudsters; looking at degree alone finds ${degHit}. Tick "Reveal the hidden ring" and find the bridge account (the mule).`);
    };
    svg.addEventListener('click', e => { const c = e.target.closest('[data-i]'); if (!c) return; const i = +c.dataset.i; known.has(i) ? known.delete(i) : known.add(i); draw(); });
    q('d').addEventListener('input', draw); q('rv').addEventListener('change', draw); q('nw').addEventListener('click', gen);
    new ResizeObserver(() => n && draw()).observe(el); gen();
  }
};

// ================= 16.9 Graph ML: message passing =================
SIMS.msgpass = {
  get title() { return L('Message passing: komşulardan öğrenmek, katman katman', 'Message passing: learning from neighbours, layer by layer'); },
  mount(el) {
    const C = [
      { id: 'k', label: L('katman sayısı (kaç adım öteden bilgi gelsin)', 'number of layers (how many hops of information)'), min: 0, max: 80, step: 1, val: 0, f: x => fmt(x, 0) },
      { id: 'nz', label: L('feature gürültüsü', 'feature noise'), min: 0.2, max: 3, step: 0.1, val: 1.5, f: x => fmt(x, 1) },
      { id: 'hm', label: L('homophily: edge\'lerin grup içinde kalma oranı', 'homophily: share of edges within a group'), min: 0.1, max: 0.95, step: 0.05, val: 0.85, f: x => pct(x, 0) }];
    const p = 'v' + (uid++) + '_';
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('İki grup var (ör. normal ve dolandırıcı hesaplar; gerçek grup node\'un kenar rengi). Her node\'un tek bir feature\'ı var: grup ortalaması +1 ya da −1, üstüne gürültü. Node\'un içi feature\'ın o anki değerini gösteriyor (mavi negatif, kırmızı pozitif). Tahmin basit: değer 0\'dan büyükse kırmızı grup. Her katmanda her node, kendisinin ve komşularının ortalamasını alır. Katmanları artır: gürültü komşularla ortalanınca azalır, doğruluk artar. Çok artırırsan herkes aynı değere yakınsar (oversmoothing). Homophily\'yi düşür: komşular çoğunlukla diğer gruptan olunca ortalama almak zarar verir.', 'There are two groups (say normal and fraudulent accounts; the true group is the node\'s outline). Each node has a single feature: the group mean of +1 or −1, plus noise. The fill shows the feature\'s current value (blue negative, red positive). The prediction is simple: above 0 means the red group. At each layer every node takes the average of itself and its neighbours. Add layers: averaging with neighbours cancels noise and accuracy rises. Add too many and everyone converges to the same value (oversmoothing). Lower the homophily: when most neighbours are from the other group, averaging hurts.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div class="btns"><button class="p" data-k="nw">${L('Yeni graph ve gürültü', 'New graph and noise')}</button></div>
<svg class="ch" data-k="g"></svg><div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), svg = q('g'), N = 40;
    let grp, P, z, key = '';
    const gen = (nz, hm) => {
      grp = []; P = []; z = [];
      for (let i = 0; i < N; i++) { const g = i < N / 2 ? 0 : 1; grp.push(g); P.push([(g ? .55 : .05) + .4 * Math.random(), .05 + .9 * Math.random()]); z.push(randn()); }
      const S = new Set(); this.E = [];
      for (let i = 0; i < N; i++) for (let t = 0; t < 2; t++) { const same = Math.random() < hm; let j; do { j = Math.floor(Math.random() * N); } while (j === i || (grp[j] === grp[i]) !== same); const kk = Math.min(i, j) + ',' + Math.max(i, j); if (!S.has(kk)) { S.add(kk); this.E.push([i, j]); } }
    };
    const draw = v => {
      const k2 = v.hm + '|' + (this._nw || 0); if (k2 !== key) { key = k2; gen(v.nz, v.hm); }
      const E = this.E, adj = Array.from({ length: N }, () => []); E.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); });
      let h = z.map((e, i) => (grp[i] ? 1 : -1) + v.nz * e); const h0 = h.slice();
      for (let l = 0; l < v.k; l++) h = h.map((x, i) => (x + adj[i].reduce((a, j) => a + h[j], 0)) / (1 + adj[i].length));
      const acc = a => a.filter((x, i) => (x > 0 ? 1 : 0) === grp[i]).length / N, mean = h.reduce((a, b) => a + b, 0) / N, sd = Math.sqrt(h.reduce((a, b) => a + (b - mean) ** 2, 0) / N);
      const gap = Math.abs(h.filter((_, i) => grp[i]).reduce((a, b) => a + b, 0) / (N / 2) - h.filter((_, i) => !grp[i]).reduce((a, b) => a + b, 0) / (N / 2));
      const W = Math.max(300, svg.clientWidth || 600), H = 300, pad = 16, X = x => pad + x * (W - 2 * pad), Y = y => pad + y * (H - 2 * pad);
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px';
      const col = x => { const t = Math.max(-1, Math.min(1, x / 1.5)); return t > 0 ? `rgb(${255},${Math.round(255 - 200 * t)},${Math.round(255 - 180 * t)})` : `rgb(${Math.round(255 + 220 * t)},${Math.round(255 + 120 * t)},${255})`; };
      let s = E.map(([a, b]) => `<line x1="${X(P[a][0])}" y1="${Y(P[a][1])}" x2="${X(P[b][0])}" y2="${Y(P[b][1])}" stroke="${grp[a] === grp[b] ? 'var(--mute)' : '#f08c00'}" stroke-width="1.2" opacity=".55"/>`).join('');
      for (let i = 0; i < N; i++) { const ok = (h[i] > 0 ? 1 : 0) === grp[i]; s += `<circle cx="${X(P[i][0])}" cy="${Y(P[i][1])}" r="8" fill="${col(h[i])}" stroke="${grp[i] ? '#e0115f' : '#2457c5'}" stroke-width="2.5"/>${ok ? '' : `<text x="${X(P[i][0])}" y="${Y(P[i][1]) + 4}" text-anchor="middle" font-size="11" font-weight="700" style="fill:#000">×</text>`}`; }
      s += `<line x1="${X(.5)}" x2="${X(.5)}" y1="${Y(0)}" y2="${Y(1)}" stroke="var(--line)" stroke-dasharray="4 4"/>`;
      svg.innerHTML = s;
      const tile = (c, a, b) => `<div class="${c}"><b>${a}</b><span>${b}</span></div>`;
      q('kp').innerHTML = tile('', pct(acc(h0), 0), L('doğruluk: sadece kendi feature\'ı', 'accuracy: own feature only')) + tile('a', pct(acc(h), 0), L(`doğruluk: ${v.k} katmandan sonra`, `accuracy: after ${v.k} layers`)) + tile('', fmt(gap, 2), L('iki grubun ortalama farkı', 'gap between group means')) + tile(v.k >= 15 ? 'x' : '', fmt(sd, 2), L('değerlerin yayılımı (std)', 'spread of values (std)'));
      q('t').innerHTML = v.hm < 0.4 ? L('<b>Heterophily:</b> turuncu edge\'ler gruplar arası bağlantılar ve artık çoğunlukta. Komşuların ortalaması diğer grubun bilgisini taşıyor, bu yüzden katman eklemek doğruluğu düşürüyor. Dolandırıcıların normal müşterilerle bağlantı kurarak "kamufle olması" tam olarak bu sorunu yaratır; heterophily için tasarlanmış GNN\'ler kendi feature\'ını komşulardan ayrı tutar.', '<b>Heterophily:</b> the orange edges link the two groups and they are now the majority. The neighbours\' average carries the other group\'s information, so adding layers lowers accuracy. Fraudsters "camouflaging" by linking to normal customers create exactly this problem; GNNs designed for heterophily keep a node\'s own feature separate from its neighbours\'.')
        : v.k === 0 ? L('0 katman: her node sadece kendi gürültülü feature\'ına bakıyor; × işaretliler yanlış sınıflanan node\'lar. Katman sayısını 1, 2, 3 yap ve × işaretlerinin azaldığını gör.', '0 layers: each node looks only at its own noisy feature; the nodes marked × are misclassified. Set the layers to 1, 2, 3 and watch the × marks disappear.')
        : v.k >= 15 ? L('<b>Oversmoothing:</b> çok sayıda katmandan sonra her node, graph\'ın büyük bir kısmının ortalamasını alıyor; değerler birbirine yaklaşıyor (yayılım ve grup farkı küçülüyor). Gerçek GNN\'lerin genelde sadece 2-3 katmanı olmasının sebebi bu.', '<b>Oversmoothing:</b> after many layers each node averages over a large part of the graph; values crowd together (the spread and the group gap shrink). This is why real GNNs usually have only 2-3 layers.')
        : L(`${v.k} katman: her node ${v.k} adım uzaklığa kadar komşularının bilgisini topladı. Aynı gruptaki komşuların gürültüleri birbirini götürdü, doğruluk ${pct(acc(h0), 0)}'dan ${pct(acc(h), 0)}'a çıktı. GNN\'ler bu ortalamaya öğrenilen ağırlıklar ve non-linearity ekler.`, `${v.k} layers: each node has gathered information from neighbours up to ${v.k} hops away. Noise from same-group neighbours cancelled out and accuracy rose from ${pct(acc(h0), 0)} to ${pct(acc(h), 0)}. GNNs add learned weights and non-linearities to this averaging.`);
    };
    const w = wire(el.querySelector('.ctl'), C, p, draw);
    q('nw').addEventListener('click', () => { this._nw = (this._nw || 0) + 1; draw(w.read()); });
  }
};

// ================= 3.2 Gradient descent on a contour map =================
SIMS.gdcontour = {
  get title() { return L('Gradient descent adım adım: kontur haritasında iniş', 'Gradient descent step by step: descending a contour map'); },
  mount(el) {
    const FN = {
      bowl: { n: L('Yuvarlak kase: ½(w₁² + w₂²)', 'Round bowl: ½(w₁² + w₂²)'), f: (x, y) => 0.5 * (x * x + y * y), g: (x, y) => [x, y], b: [-3, 3, -3, 3], s: [-2.5, 2.2], Lc: 1 },
      ell: { n: L('Basık kase: ½(w₁² + 10·w₂²)', 'Elongated bowl: ½(w₁² + 10·w₂²)'), f: (x, y) => 0.5 * (x * x + 10 * y * y), g: (x, y) => [x, 10 * y], b: [-3, 3, -3, 3], s: [-2.8, 1.5], Lc: 10 },
      ban: { n: L('Muz vadisi (Rosenbrock): (1 − w₁)² + 5(w₂ − w₁²)²', 'Banana valley (Rosenbrock): (1 − w₁)² + 5(w₂ − w₁²)²'), f: (x, y) => (1 - x) ** 2 + 5 * (y - x * x) ** 2, g: (x, y) => [-2 * (1 - x) - 20 * x * (y - x * x), 10 * (y - x * x)], b: [-2, 2, -1, 3], s: [-1.5, 2.5], Lc: null },
      two: { n: L('İki çukur (non-convex): (w₁² − 1)² + 0,3·w₁ + ½w₂²', 'Two pits (non-convex): (w₁² − 1)² + 0.3·w₁ + ½w₂²'), f: (x, y) => (x * x - 1) ** 2 + 0.3 * x + 0.5 * y * y, g: (x, y) => [4 * x * (x * x - 1) + 0.3, y], b: [-2, 2, -2, 2], s: [0.6, 1.6], Lc: null },
      sad: { n: L('Saddle point: ½w₁² − ½w₂² + 0,05·w₂⁴', 'Saddle point: ½w₁² − ½w₂² + 0.05·w₂⁴'), f: (x, y) => 0.5 * x * x - 0.5 * y * y + 0.05 * y ** 4, g: (x, y) => [x, -y + 0.2 * y ** 3], b: [-3, 3, -3.5, 3.5], s: [-2.8, 0.02], Lc: null } };
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Renkli bantlar loss\'un kontur çizgileri: aynı banttaki her nokta aynı loss\'a sahip, koyu renk düşük loss. Haritaya tıklayarak başlangıç noktasını seç, sonra "1 adım" ile ilerle. Her adım gradient\'in tersine, learning rate kadar uzun bir adım. Alttaki tablo son adımların sayılarını gösteriyor: konum, gradient ve loss.', 'The coloured bands are the loss contours: every point in one band has the same loss, darker means lower. Click the map to choose a starting point, then press "1 step". Each step goes against the gradient, scaled by the learning rate. The table below shows the numbers for the last steps: position, gradient and loss.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:4px 20px"><label><span>${L('fonksiyon', 'function')}</span><select data-k="fn">${Object.entries(FN).map(([k, v]) => `<option value="${k}">${v.n}</option>`).join('')}</select></label><label><span>${L('learning rate η', 'learning rate η')}: <b data-k="ev"></b></span><input type="range" min="-3" max="0.4" step="0.05" value="-1" data-k="e"></label></div>
<div class="btns"><button class="p" data-k="s1">${L('1 adım', '1 step')}</button><button data-k="s10">${L('10 adım', '10 steps')}</button><button data-k="rs">${L('Baştan', 'Reset')}</button></div>
<svg class="ch" data-k="g" style="cursor:crosshair"></svg><div class="kp" data-k="kp"></div><div data-k="tb"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), svg = q('g');
    let F, path, start;
    const reset = () => { F = FN[q('fn').value]; path = [start || F.s.slice()]; draw(); };
    const step = () => { const eta = 10 ** +q('e').value, [x, y] = path[path.length - 1], gr = F.g(x, y), nx = x - eta * gr[0], ny = y - eta * gr[1]; if (Number.isFinite(nx) && Math.abs(nx) < 1e6 && Math.abs(ny) < 1e6) path.push([nx, ny]); else path.push([NaN, NaN]); };
    const draw = () => {
      const eta = 10 ** +q('e').value; q('ev').textContent = fmt(eta, eta < 0.01 ? 4 : 3);
      const [x0, x1, y0, y1] = F.b, W = Math.max(300, svg.clientWidth || 600), H = Math.min(420, Math.round(W * 0.75)), X = x => (x - x0) / (x1 - x0) * W, Y = y => H - (y - y0) / (y1 - y0) * H;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px';
      const NX = 48, NY = 36, ck = q('fn').value + W; let bg = this._bg && this._bg[0] === ck ? this._bg[1] : null; const vals = []; let lo = Infinity, hi = -Infinity;
      if (!bg) for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const v = F.f(x0 + (i + .5) / NX * (x1 - x0), y0 + (j + .5) / NY * (y1 - y0)); vals.push(v); lo = Math.min(lo, v); hi = Math.max(hi, v); }
      const band = v => Math.floor(10 * Math.sqrt(Math.max(0, (v - lo) / (hi - lo)))), shades = ['#0b1f4b', '#15306b', '#22468e', '#3a62ad', '#5a80c4', '#7f9fd6', '#a5bde4', '#c7d6ef', '#e2eaf7', '#f3f6fc', '#fbfcfe'];
      let s = ''; const cw = W / NX + .6, ch = H / NY + .6;
      if (!bg) { bg = ''; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) bg += `<rect x="${(i * W / NX).toFixed(1)}" y="${(H - (j + 1) * H / NY).toFixed(1)}" width="${cw.toFixed(1)}" height="${ch.toFixed(1)}" fill="${shades[band(vals[j * NX + i])]}"/>`; this._bg = [ck, bg]; }
      s += bg;
      const ok = path.filter(p => Number.isFinite(p[0]));
      const cl = (v, a, b) => Math.max(a - 1, Math.min(b + 1, v));
      s += `<polyline points="${ok.map(p => X(cl(p[0], x0, x1)).toFixed(1) + ',' + Y(cl(p[1], y0, y1)).toFixed(1)).join(' ')}" fill="none" stroke="#e0115f" stroke-width="2.5"/>`;
      ok.forEach((p, i) => s += `<circle cx="${X(cl(p[0], x0, x1))}" cy="${Y(cl(p[1], y0, y1))}" r="${i === ok.length - 1 ? 6 : 3.5}" fill="${i ? '#e0115f' : '#fff'}" stroke="#e0115f" stroke-width="2"/>`);
      svg.innerHTML = s;
      const last = path[path.length - 1], div = !Number.isFinite(last[0]) || Math.abs(last[0]) > 50 || Math.abs(last[1]) > 50, gr = div ? [NaN, NaN] : F.g(...last), gn = Math.hypot(...gr), lv = div ? NaN : F.f(...last);
      const tile = (c, a, b) => `<div class="${c}"><b>${a}</b><span>${b}</span></div>`;
      q('kp').innerHTML = tile('', path.length - 1, L('adım', 'steps')) + tile('a', div ? L('patladı', 'diverged') : fmt(lv, 4), 'loss') + tile('', div ? '–' : fmt(gn, 4), L('gradient\'in boyu ‖∇L‖', 'gradient norm ‖∇L‖')) + (F.Lc ? tile(eta >= 2 / F.Lc ? 'x' : '', `${fmt(eta, 3)} / ${fmt(2 / F.Lc, 2)}`, L('η / sınır 2/L', 'η / limit 2/L')) : '');
      const rows = path.map((p, k) => [k, p]).slice(-5).map(([k, p]) => { const g = Number.isFinite(p[0]) ? F.g(...p) : [NaN, NaN]; return `<tr><td>${k}</td><td>${fmt(p[0], 3)}</td><td>${fmt(p[1], 3)}</td><td>${fmt(g[0], 3)}</td><td>${fmt(g[1], 3)}</td><td>${Number.isFinite(p[0]) ? fmt(F.f(...p), 4) : '–'}</td></tr>`; }).join('');
      q('tb').innerHTML = `<div class="tbl"><table><thead><tr><th>${L('adım', 'step')}</th><th>w₁</th><th>w₂</th><th>∂L/∂w₁</th><th>∂L/∂w₂</th><th>loss</th></tr></thead><tbody>${rows}</tbody></table></div>`;
      const fk = q('fn').value;
      q('t').innerHTML = div ? L('Adımlar her seferinde daha uzağa fırlıyor: learning rate, eğimin en dik olduğu yöne göre çok büyük. Basık kasede sınır 2/L = 0,2; η\'yi bunun altına indir.', 'Each step overshoots further: the learning rate is too big for the steepest direction. On the elongated bowl the limit is 2/L = 0.2; bring η below it.')
        : fk === 'bowl' ? L('Yuvarlak kasede gradient doğrudan merkeze bakar; yol düz bir çizgi. η = 1 tek adımda dibe indirir (burada L = 1, en iyi adım 1/L); η 2\'yi geçerse patlar.', 'In a round bowl the gradient points straight at the centre; the path is a straight line. η = 1 lands in one step (here L = 1, the best step is 1/L); above 2 it diverges.')
        : fk === 'ell' ? L('Basık kasede gradient merkeze değil, kontur çizgilerine dik bakar: dik yönde (w₂) zikzak, düz yönde (w₁) yavaş ilerleme. η\'yi 0,19 civarına getir: w₂ yönünde zikzak, w₁ yönünde sürünme. Sınır 2/L = 2/10 = 0,2.', 'In an elongated bowl the gradient points perpendicular to the contours, not at the centre: a zigzag in the steep direction (w₂), slow progress in the flat one (w₁). Set η near 0.19: zigzag along w₂, crawling along w₁. The limit is 2/L = 2/10 = 0.2.')
        : fk === 'ban' ? L('Rosenbrock\'ta minimum (1, 1)\'de, uzun ve kıvrık bir vadinin dibinde. Gradient descent vadiye hızla iner, sonra vadinin içinde çok yavaş ilerler. η büyükse vadinin duvarlarına çarpıp kaçar. Optimizer\'ları test etmek için klasik bir zorluk.', 'Rosenbrock\'s minimum is at (1, 1), at the bottom of a long, curved valley. Gradient descent drops into the valley fast, then crawls along it. With a big η it bounces off the valley walls and escapes. A classic test for optimizers.')
        : fk === 'two' ? L('İki çukur var: soldaki (w₁ ≈ −1) daha derin. Başlangıç noktası w₁ > 0 ise sağdaki sığ çukura (local minimum) düşersin; sola tıklarsan global minimum\'a. Gradient descent sadece yakındaki çukuru bulur.', 'There are two pits; the left one (w₁ ≈ −1) is deeper. Start with w₁ > 0 and you land in the shallow right pit (a local minimum); click on the left and you reach the global minimum. Gradient descent only finds the nearest pit.')
        : L('Başlangıç w₂ ≈ 0 çizgisine çok yakın. Gradient\'in w₂ bileşeni neredeyse sıfır, bu yüzden yol önce saddle point\'e (0, 0) doğru gidiyor ve orada uzun süre oyalanıyor; sonra yavaş yavaş aşağı yönlerden birine kayıp kaçıyor. Neural network\'lerde asıl yavaşlatan şey çoğu zaman local minimum değil, bu düz saddle bölgeleridir.', 'The start is very close to the w₂ ≈ 0 line. The w₂ part of the gradient is almost zero, so the path first heads for the saddle point (0, 0) and lingers there, then slowly slides off in one of the downhill directions. In neural networks the real slowdown is often not local minima but flat saddle regions like this.');
    };
    svg.addEventListener('click', e => { const r = svg.getBoundingClientRect(), [x0, x1, y0, y1] = F.b; start = [x0 + (e.clientX - r.left) / r.width * (x1 - x0), y1 - (e.clientY - r.top) / r.height * (y1 - y0)]; path = [start]; draw(); });
    q('s1').addEventListener('click', () => { step(); draw(); }); q('s10').addEventListener('click', () => { for (let i = 0; i < 10; i++) step(); draw(); });
    q('rs').addEventListener('click', () => { start = null; reset(); }); q('fn').addEventListener('change', () => { start = null; const d = { bowl: -0.3, ell: -1.2, ban: -1.7, two: -1.3, sad: -0.7 }; q('e').value = d[q('fn').value]; reset(); }); q('e').addEventListener('input', draw);
    new ResizeObserver(() => F && draw()).observe(el); q('e').value = -0.3; reset();
  }
};

// ================= 8.3 Difference-in-differences =================
SIMS.didlab = {
  get title() { return L('Difference-in-differences: parallel trends sınavı', 'Difference-in-differences: the parallel trends test'); },
  mount(el) {
    const p = 'v' + (uid++) + '_', K = 12, K0 = 7;
    const C = [
      { id: 'tau', label: L('gerçek etki', 'true effect'), min: -4, max: 6, step: 0.5, val: 3, f: x => fmt(x, 1) },
      { id: 'gap', label: L('gruplar arası seviye farkı', 'level gap between groups'), min: -10, max: 10, step: 1, val: 6, f: x => fmt(x, 0) },
      { id: 'dr', label: L('treatment grubunun ek trendi (parallel trends ihlali)', 'extra trend in the treated group (violation of parallel trends)'), min: -1, max: 1, step: 0.1, val: 0, f: x => fmt(x, 1) },
      { id: 'sd', label: L('gürültü', 'noise'), min: 0, max: 3, step: 0.25, val: 0.75, f: x => fmt(x, 2) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('İki şube grubu 12 ay boyunca izleniyor; kırmızı grup 7. aydan itibaren yeni bir uygulamaya geçiyor, mavi grup geçmiyor. Kesikli kırmızı çizgi, treatment olmasaydı kırmızı grubun izleyeceği yol: mavi grubun değişimi kırmızının başlangıç seviyesine eklenmiş hali. DiD tahmini, kırmızı noktalar ile bu kesikli çizgi arasındaki fark. Gruplar arası seviye farkı DiD\'yi bozmaz; farklı trend bozar.', 'Two groups of branches are followed for 12 months; the red group switches to a new practice from month 7, the blue one doesn\'t. The dashed red line is the path the red group would have taken without treatment: the blue group\'s change added to the red group\'s starting level. The DiD estimate is the gap between the red dots and that dashed line. A level gap between the groups doesn\'t hurt DiD; a different trend does.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div class="btns"><button class="p" data-k="nw">${L('Yeni gürültü', 'New noise')}</button></div>
<svg class="ch" data-k="g"></svg><div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`);
    const draw = v => {
      const yc = [], yt = [];
      for (let t = 1; t <= K; t++) { yc.push(20 + 0.6 * t + v.sd * randn()); yt.push(20 + v.gap + (0.6 + v.dr) * t + (t >= K0 ? v.tau : 0) + v.sd * randn()); }
      const avg = (a, i0, i1) => { let s = 0; for (let i = i0; i < i1; i++) s += a[i]; return s / (i1 - i0); };
      const pre = K0 - 1, did = (avg(yt, pre, K) - avg(yt, 0, pre)) - (avg(yc, pre, K) - avg(yc, 0, pre));
      const ba = avg(yt, pre, K) - avg(yt, 0, pre), post = avg(yt, pre, K) - avg(yc, pre, K);
      const plc = (avg(yt, 3, pre) - avg(yt, 0, 3)) - (avg(yc, 3, pre) - avg(yc, 0, 3));
      const cf = yc.map(y => y + avg(yt, 0, pre) - avg(yc, 0, pre));
      const all = [...yt, ...yc, ...cf], lo = Math.min(...all) - 2, hi = Math.max(...all) + 2;
      const g = q('g'), F = frame(g, { x0: 0.5, x1: K + 0.5, y0: lo, y1: hi, h: 260, l: 44, tf: x => Number.isInteger(x) && x >= 1 ? fmt(x, 0) : '', yf: y => fmt(y, 0), xl: L('ay', 'month'), yl: L('sonuç (ör. şube başı satış)', 'outcome (e.g. sales per branch)') });
      const pts = a => a.map((y, i) => [i + 1, y]);
      let s = F.ax + `<rect x="${F.X(K0 - 0.5)}" y="${F.Y(hi)}" width="${F.X(K + 0.5) - F.X(K0 - 0.5)}" height="${F.Y(lo) - F.Y(hi)}" fill="#e0115f" opacity=".06"/><text x="${F.X(K0 - 0.4)}" y="${F.Y(hi) + 14}" font-size="12" style="fill:#e0115f">${L('treatment başladı', 'treatment starts')}</text>`;
      s += `<path d="${path(pts(yc), F.X, F.Y)}" fill="none" stroke="#2457c5" stroke-width="2.5"/><path d="${path(pts(yt), F.X, F.Y)}" fill="none" stroke="#e0115f" stroke-width="2.5"/>`;
      s += `<path d="${path(pts(cf).slice(pre - 1), F.X, F.Y)}" fill="none" stroke="#e0115f" stroke-width="2" stroke-dasharray="6 4" opacity=".8"/>`;
      s += yc.map((y, i) => `<circle cx="${F.X(i + 1)}" cy="${F.Y(y)}" r="4" fill="#2457c5"/>`).join('') + yt.map((y, i) => `<circle cx="${F.X(i + 1)}" cy="${F.Y(y)}" r="4" fill="#e0115f"/>`).join('');
      g.innerHTML = s;
      const tile = (c, x, l) => `<div class="${c}"><b>${x}</b><span>${l}</span></div>`;
      q('kp').innerHTML = tile('x', fmt(v.tau, 1), L('gerçek etki', 'true effect')) + tile('', fmt(ba, 2), L('sadece önce / sonra (kırmızı)', 'before / after only (red)')) + tile('', fmt(post, 2), L('sadece sonrası: kırmızı − mavi', 'after only: red − blue')) + tile('a', fmt(did, 2), 'DiD') + tile(Math.abs(plc) > 1 ? 'x' : '', fmt(plc, 2), L('placebo DiD (1-3. ay vs 4-6. ay)', 'placebo DiD (months 1-3 vs 4-6)'));
      q('t').innerHTML = Math.abs(v.dr) < 0.05 ? L(`Trendler paralel: DiD (${fmt(did, 2)}) gerçek etkiye yakın. "Sadece önce / sonra" zamanla gelen genel artışı da etkiye sayıyor, "sadece sonrası" ise gruplar arasındaki seviye farkını (${fmt(v.gap, 0)}). Placebo testi 0 civarında: treatment öncesinde gruplar aynı hızda ilerlemiş.`, `The trends are parallel: DiD (${fmt(did, 2)}) is close to the true effect. "Before / after only" also counts the general growth over time as effect, and "after only" counts the level gap between the groups (${fmt(v.gap, 0)}). The placebo test is near 0: before treatment the groups moved at the same pace.`)
        : L(`Kırmızı grup zaten ayda ${fmt(v.dr, 1)} birim farklı bir trendde. DiD bu trend farkını da etkiye ekliyor: tahmin ${fmt(did, 2)}, gerçek ${fmt(v.tau, 1)}. Treatment öncesi dönemdeki <b>placebo testi</b> (${fmt(plc, 2)}) sorunu yakalıyor: treatment yokken bile "etki" çıkıyor. Grafikte treatment öncesi çizgilerin birbirinden uzaklaştığını gör.`, `The red group already trends ${fmt(v.dr, 1)} units a month differently. DiD adds that trend gap to the effect: the estimate is ${fmt(did, 2)}, the truth ${fmt(v.tau, 1)}. The <b>placebo test</b> in the pre-treatment period (${fmt(plc, 2)}) catches it: an "effect" appears even with no treatment. Look at how the lines drift apart before treatment.`);
    };
    const w = wire(el.querySelector('.ctl'), C, p, draw);
    q('nw').addEventListener('click', () => draw(w.read()));
  }
};

// ================= 8.4 Regression discontinuity =================
SIMS.rddlab = {
  get title() { return L('Regression discontinuity: skor eşiğinde zıplama', 'Regression discontinuity: the jump at a score threshold'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const C = [
      { id: 'tau', label: L('limit artışının gerçek etkisi (TL)', 'true effect of the limit increase (TL)'), min: 0, max: 600, step: 50, val: 300, f: x => fmt(x, 0) },
      { id: 'h', label: L('bandwidth: eşiğin her iki yanında kaç puan', 'bandwidth: points on each side of the threshold'), min: 10, max: 150, step: 5, val: 40, f: x => fmt(x, 0) },
      { id: 'cmp', label: L('uyum: eşiği geçenlerin limiti artırılma oranı', 'compliance: share above the threshold who get the increase'), min: 0.2, max: 1, step: 0.05, val: 1, f: x => pct(x, 0) },
      { id: 'cv', label: L('skor ile harcama ilişkisinin eğriliği', 'curvature of the score–spend relationship'), min: 0, max: 3, step: 0.25, val: 1.5, f: x => fmt(x, 2) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Bir banka, kredi skoru 700 ve üstü olan müşterilerin kart limitini artırıyor. Skor zaten harcamayla ilişkili, bu yüzden "limiti artanlar" ile "artmayanlar"ı karşılaştırmak yanıltıcı. RDD sadece eşiğin hemen iki yanındaki müşterileri karşılaştırır: 699 ile 701 puanlı iki müşteri her açıdan benzer, tek farkları limit. Her iki yanda eşiğe kadar bir doğru oturtulur; eşikteki zıplama etkidir. Uyumu 1\'in altına çekersen bazı müşterilere limit artmaz (fuzzy RDD): o zaman harcamadaki zıplama, limit oranındaki zıplamaya bölünür.', 'A bank raises the card limit of customers with a credit score of 700 or more. The score is already linked to spending, so comparing "raised" with "not raised" misleads. RDD compares only customers right around the threshold: two customers scoring 699 and 701 are alike in every way except the limit. A line is fitted up to the threshold on each side; the jump at the threshold is the effect. Pull compliance below 1 and some customers above the threshold don\'t get the increase (a fuzzy RDD): then the jump in spending is divided by the jump in the share who got it.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div class="btns"><button class="p" data-k="nw">${L('Yeni müşteriler', 'New customers')}</button></div>
<svg class="ch" data-k="g"></svg><div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), N = 900, c0 = 700;
    let X = [], E = [], U = [];
    const gen = () => { X = []; E = []; U = []; for (let i = 0; i < N; i++) { X.push(550 + 300 * Math.random()); E.push(randn()); U.push(Math.random()); } };
    const ll = (xs, ys) => { const n = xs.length; if (n < 3) return [NaN, NaN]; const mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n; let sxx = 0, sxy = 0; for (let i = 0; i < n; i++) { sxx += (xs[i] - mx) ** 2; sxy += (xs[i] - mx) * (ys[i] - my); } const b = sxy / sxx; return [my - b * mx, b]; };
    const draw = v => {
      if (!X.length) gen();
      const D = X.map((x, i) => x >= c0 && U[i] < v.cmp ? 1 : 0), Y = X.map((x, i) => 1500 + 4 * (x - c0) + v.cv * 0.02 * (x - c0) ** 2 + v.tau * D[i] + 180 * E[i]);
      const L0 = [], R0 = []; X.forEach((x, i) => { if (x < c0 && x >= c0 - v.h) L0.push(i); if (x >= c0 && x < c0 + v.h) R0.push(i); });
      const fit = (idx, arr) => ll(idx.map(i => X[i] - c0), idx.map(i => arr[i]));
      const [aL, bL] = fit(L0, Y), [aR, bR] = fit(R0, Y), [dL] = fit(L0, D), [dR] = fit(R0, D);
      const jumpY = aR - aL, jumpD = dR - dL, wald = jumpY / jumpD;
      const m1 = Y.filter((_, i) => D[i]).reduce((a, b) => a + b, 0) / Math.max(1, D.filter(Boolean).length), m0 = Y.filter((_, i) => !D[i]).reduce((a, b) => a + b, 0) / Math.max(1, D.filter(d => !d).length);
      const g = q('g'), lo = Math.min(...Y) - 100, hi = Math.max(...Y) + 100, F = frame(g, { x0: 550, x1: 850, y0: lo, y1: hi, h: 290, l: 56, tf: x => fmt(x, 0), yf: y => fmt(y, 0), xl: L('kredi skoru', 'credit score'), yl: L('aylık harcama (TL)', 'monthly spend (TL)') });
      let s = F.ax + `<rect x="${F.X(c0 - v.h)}" y="${F.Y(hi)}" width="${F.X(c0 + v.h) - F.X(c0 - v.h)}" height="${F.Y(lo) - F.Y(hi)}" fill="#f08c00" opacity=".08"/><line x1="${F.X(c0)}" x2="${F.X(c0)}" y1="${F.Y(hi)}" y2="${F.Y(lo)}" stroke="var(--ink)" stroke-dasharray="5 4"/>`;
      X.forEach((x, i) => { s += `<circle cx="${F.X(x).toFixed(1)}" cy="${F.Y(Y[i]).toFixed(1)}" r="2.2" fill="${D[i] ? '#e0115f' : '#2457c5'}" opacity="${Math.abs(x - c0) < v.h ? .55 : .18}"/>`; });
      s += `<line x1="${F.X(c0 - v.h)}" y1="${F.Y(aL - bL * v.h)}" x2="${F.X(c0)}" y2="${F.Y(aL)}" stroke="#2457c5" stroke-width="3.5"/><line x1="${F.X(c0)}" y1="${F.Y(aR)}" x2="${F.X(c0 + v.h)}" y2="${F.Y(aR + bR * v.h)}" stroke="#e0115f" stroke-width="3.5"/>`;
      s += `<line x1="${F.X(c0) + 6}" x2="${F.X(c0) + 6}" y1="${F.Y(aL)}" y2="${F.Y(aR)}" stroke="#0a9f6e" stroke-width="3"/><text x="${F.X(c0) + 12}" y="${F.Y((aL + aR) / 2) + 4}" font-size="12" font-weight="700" style="fill:#0a9f6e">${fmt(jumpY, 0)}</text>`;
      g.innerHTML = s;
      const tile = (cl, a, b) => `<div class="${cl}"><b>${a}</b><span>${b}</span></div>`, fuzzy = v.cmp < 0.999;
      q('kp').innerHTML = tile('x', fmt(v.tau, 0), L('gerçek etki', 'true effect')) + tile('', fmt(m1 - m0, 0), L('naive: limiti artanlar − artmayanlar', 'naive: raised − not raised')) + tile(fuzzy ? '' : 'a', fmt(jumpY, 0), L('harcamadaki zıplama', 'jump in spending')) + (fuzzy ? tile('', pct(jumpD, 0), L('limit artırılma oranındaki zıplama', 'jump in the share raised')) + tile('a', fmt(wald, 0), L('fuzzy RDD: zıplama / oran', 'fuzzy RDD: jump / share')) : '') + tile('', `${L0.length} + ${R0.length}`, L('bandwidth içindeki müşteri', 'customers in the bandwidth'));
      q('t').innerHTML = (Math.abs(m1 - m0 - v.tau) > 100 ? L(`Naive karşılaştırma ${fmt(m1 - m0, 0)} TL: skoru yüksek müşteriler zaten çok harcıyor, bu fark etkiyi değil skoru ölçüyor. `, `The naive comparison gives ${fmt(m1 - m0, 0)} TL: high-score customers spend more anyway, so this gap measures the score, not the effect. `) : '')
        + (v.h > 100 && v.cv > 0.5 ? L('<b>Bandwidth çok geniş:</b> eğri bir ilişkiye uzun düz çizgiler oturtunca eşikteki tahmin bozuluyor (bias). Bandwidth\'i daralt.', '<b>The bandwidth is too wide:</b> fitting long straight lines to a curved relationship distorts the estimate at the threshold (bias). Narrow the bandwidth.')
          : v.h < 20 ? L('<b>Bandwidth çok dar:</b> her yanda az müşteri kalıyor; "Yeni müşteriler"e birkaç kez bas, tahminin ne kadar oynadığını gör (variance).', '<b>The bandwidth is too narrow:</b> few customers remain on each side; press "New customers" a few times and watch the estimate jump around (variance).')
          : fuzzy ? L(`<b>Fuzzy RDD:</b> eşiği geçenlerin sadece ${pct(v.cmp, 0)}'ine limit artırıldı, bu yüzden harcamadaki zıplama (${fmt(jumpY, 0)}) gerçek etkinin sadece bir kısmı. Zıplamayı, limit alma oranındaki zıplamaya (${pct(jumpD, 0)}) bölünce ${fmt(wald, 0)} TL çıkıyor: eşik bir <b>instrument</b> gibi kullanılıyor.`, `<b>Fuzzy RDD:</b> only ${pct(v.cmp, 0)} of those above the threshold got the increase, so the jump in spending (${fmt(jumpY, 0)}) is only part of the true effect. Dividing it by the jump in the share who got it (${pct(jumpD, 0)}) gives ${fmt(wald, 0)} TL: the threshold works as an <b>instrument</b>.`)
          : L('Eşiğin iki yanına oturtulan doğrular arasındaki yeşil zıplama, limit artışının etkisini veriyor. Bandwidth bir denge: dar olursa az data (gürültü), geniş olursa eğriliği yanlış yakalama (bias).', 'The green jump between the lines fitted on each side of the threshold gives the effect of the limit increase. The bandwidth is a trade-off: too narrow means little data (noise), too wide means missing the curvature (bias).'));
    };
    const w = wire(el.querySelector('.ctl'), C, p, draw);
    q('nw').addEventListener('click', () => { gen(); draw(w.read()); });
  }
};

// ================= 8.5 Double machine learning =================
SIMS.dmllab = {
  get title() { return L('Double ML: 200 tekrarda dört tahmin', 'Double ML: four estimators over 200 repetitions'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const C = [
      { id: 'k', label: L('ML modelinin esnekliği: komşu sayısı k (küçük = esnek, overfit)', 'ML model flexibility: neighbours k (small = flexible, overfits)'), min: 2, max: 150, step: 1, val: 8, f: x => fmt(x, 0) },
      { id: 'nl', label: L('confounding\'in non-linear gücü', 'strength of the non-linear confounding'), min: 0, max: 3, step: 0.25, val: 1, f: x => fmt(x, 2) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Her tekrarda 400 müşteri: X (ör. müşteri profili) hem indirim miktarını D hem harcamayı Y non-linear şekilde etkiliyor; indirimin gerçek etkisi θ = 1. Dört yöntem aynı data üzerinde: <b>naive</b> (Y ~ D), <b>linear kontrol</b> (Y ~ D + X), <b>sadece Y residual\'ı</b> (Y\'den X\'in etkisini ML ile çıkarıp ham D\'ye regress etmek) ve <b>DML</b> (hem Y\'nin hem D\'nin residual\'ı, cross-fitting ile: her yarının residual\'ı diğer yarıda eğitilen modelden). ML modeli basit bir k-nearest-neighbors. Histogramlar 200 tekrarın tahminlerini gösteriyor; kırmızı çizgi gerçek değer.', 'In each repetition, 400 customers: X (say, the customer profile) affects both the discount D and the spending Y non-linearly; the true effect of the discount is θ = 1. Four methods on the same data: <b>naive</b> (Y ~ D), <b>linear control</b> (Y ~ D + X), <b>only Y residualized</b> (remove X\'s effect from Y with ML, then regress on raw D) and <b>DML</b> (residuals of both Y and D, with cross-fitting: each half\'s residuals come from a model trained on the other half). The ML model is a simple k-nearest-neighbours. The histograms show the 200 repetitions\' estimates; the red line is the truth.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div class="btns"><button class="p" data-k="nw">${L('200 yeni tekrar', '200 new repetitions')}</button></div>
<svg class="ch" data-k="g"></svg><div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), N = 400, R = 200;
    let seed = 0;
    const knn = (xs, ys, xq, k, self) => { // xs sorted; average of k nearest
      const n = xs.length, out = new Array(xq.length);
      for (let t = 0; t < xq.length; t++) { let lo = 0, hi = n; while (lo < hi) { const m = (lo + hi) >> 1; if (xs[m] < xq[t]) lo = m + 1; else hi = m; }
        let a = lo - 1, b = lo, s = 0, c = 0, skip = self ? 0 : -1;
        while (c < Math.min(k, n)) { if (a < 0) { s += ys[b++]; } else if (b >= n) { s += ys[a--]; } else if (xq[t] - xs[a] <= xs[b] - xq[t]) { s += ys[a--]; } else { s += ys[b++]; } c++; }
        out[t] = s / c; }
      return out; };
    const slope = (r1, r2) => { let a = 0, b = 0; for (let i = 0; i < r1.length; i++) { a += r1[i] * r2[i]; b += r1[i] * r1[i]; } return a / b; };
    const ols2 = (y, d, x) => { const n = y.length, m = a => a.reduce((s, v) => s + v, 0) / n, my = m(y), md = m(d), mx = m(x); let dd = 0, xx = 0, dx = 0, dy = 0, xy = 0; for (let i = 0; i < n; i++) { const a = d[i] - md, b = x[i] - mx, c = y[i] - my; dd += a * a; xx += b * b; dx += a * b; dy += a * c; xy += b * c; } return (xx * dy - dx * xy) / (dd * xx - dx * dx); };
    let res = null;
    const run = v => {
      res = { naive: [], lin: [], noCF: [], cf: [] }; // noCF = only Y residualized (not orthogonal)
      for (let r = 0; r < R; r++) {
        const X = [], D = [], Y = [];
        for (let i = 0; i < N; i++) { const x = -2 + 4 * Math.random(), h = x * x + Math.sin(3 * x), g = 2 * v.nl * h, m = v.nl * h; const d = m + randn(); X.push(x); D.push(d); Y.push(1 * d + g + randn()); }
        const md = D.reduce((a, b) => a + b, 0) / N, my = Y.reduce((a, b) => a + b, 0) / N;
        res.naive.push(slope(D.map(d => d - md), Y.map(y => y - my)));
        res.lin.push(ols2(Y, D, X));
        const idx = [...Array(N).keys()].sort((a, b) => X[a] - X[b]), xs = idx.map(i => X[i]), ds = idx.map(i => D[i]), ys = idx.map(i => Y[i]);
        const fA = [], fB = []; idx.forEach((i, j) => (Math.random() < 0.5 ? fA : fB).push(i));
        const fit = (tr, te) => { const t = tr.slice().sort((a, b) => X[a] - X[b]), tx = t.map(i => X[i]), qx = te.map(i => X[i]); return [knn(tx, t.map(i => D[i]), qx, v.k, false), knn(tx, t.map(i => Y[i]), qx, v.k, false)]; };
        const [mA, gA] = fit(fB, fA), [mB, gB] = fit(fA, fB), rD = [], rY = [];
        fA.forEach((i, j) => { rD.push(D[i] - mA[j]); rY.push(Y[i] - gA[j]); }); fB.forEach((i, j) => { rD.push(D[i] - mB[j]); rY.push(Y[i] - gB[j]); });
        res.cf.push(slope(rD, rY));
        const Dall = fA.concat(fB).map(i => D[i]), mdd = Dall.reduce((a, b) => a + b, 0) / N; res.noCF.push(slope(Dall.map(d => d - mdd), rY));
      }
    };
    const draw = v => {
      run(v);
      const all = [].concat(res.naive, res.lin, res.noCF, res.cf), lo = Math.min(0.4, ...all), hi = Math.max(1.6, ...all.filter(Number.isFinite));
      const g = q('g'), rows = [['naive', res.naive, '#868e96'], [L('linear kontrol', 'linear control'), res.lin, '#f08c00'], [L('sadece Y residual\'ı', 'only Y residualized'), res.noCF, '#7048e8'], [L('DML (iki residual)', 'DML (both residuals)'), res.cf, '#0a9f6e']];
      const W = Math.max(300, g.clientWidth || 600), H = 280, Lm = 150, X0 = x => Lm + (x - lo) / (hi - lo) * (W - Lm - 14), rh = (H - 30) / 4;
      g.setAttribute('viewBox', `0 0 ${W} ${H}`); g.style.height = H + 'px';
      let s = '';
      rows.forEach(([n, a, c], r) => { const B = 40, cnt = new Array(B).fill(0); a.forEach(v => { const k = Math.floor((v - lo) / (hi - lo) * B); if (k >= 0 && k < B) cnt[k]++; }); const mx = Math.max(...cnt), y0 = 10 + (r + 1) * rh; s += `<text x="${Lm - 8}" y="${y0 - rh / 2 + 4}" text-anchor="end" font-size="12" style="fill:var(--ink)">${n}</text>`; cnt.forEach((v2, k) => { const hh = v2 / mx * (rh - 6); s += `<rect x="${X0(lo + k * (hi - lo) / B)}" y="${y0 - hh}" width="${(W - Lm - 14) / B - 1}" height="${hh}" fill="${c}" opacity=".85"/>`; }); s += `<line x1="${Lm}" x2="${W - 14}" y1="${y0}" y2="${y0}" stroke="var(--line)"/>`; });
      s += `<line x1="${X0(1)}" x2="${X0(1)}" y1="8" y2="${H - 22}" stroke="#e0115f" stroke-width="2.5"/>`;
      nice(lo, hi, 6).forEach(t => s += `<text x="${X0(t)}" y="${H - 6}" text-anchor="middle" font-size="11" style="fill:var(--mute)">${fmt(t, 1)}</text>`);
      g.innerHTML = s;
      const st = a => { const m = a.reduce((x, y) => x + y, 0) / a.length, sd = Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length); return [m, sd]; };
      const tile = (c, a, b) => `<div class="${c}"><b>${a}</b><span>${b}</span></div>`;
      q('kp').innerHTML = rows.map(([n, a], i) => { const [m, sd] = st(a); return tile(i === 3 ? 'a' : Math.abs(m - 1) > 0.1 ? 'x' : '', `${fmt(m, 2)} ± ${fmt(sd, 2)}`, `${n}: ${L('ortalama ± std', 'mean ± sd')}`); }).join('');
      const [mn] = st(res.noCF), [mc] = st(res.cf), [mz] = st(res.naive);
      q('t').innerHTML = v.nl === 0 ? L('Confounding yok: bütün yöntemler gerçek değerin etrafında. Non-linear gücü artır.', 'No confounding: every method lands around the truth. Turn up the non-linear strength.')
        : v.k > 100 ? L('k çok büyük: ML modeli fazla düz, non-linear confounding\'i yakalayamıyor; residual\'larda confounding kalıyor ve DML de kayıyor. Nuisance modellerinin yeterince iyi olması gerekir.', 'k is very large: the ML model is too smooth to capture the non-linear confounding; confounding stays in the residuals and DML drifts too. The nuisance models have to be good enough.')
        : L(`Naive (${fmt(mz, 2)}) ve linear kontrol yanlı: X\'in etkisi U şeklinde (x² + sin 3x), düz bir X terimi bunu temizleyemiyor. Sadece Y\'yi residual\'lamak (${fmt(mn, 2)}) da yanlış: D\'nin X\'ten gelen kısmı regresyonda kalıyor ve tahmini bozuyor. DML iki residual\'ı karşılaştırıyor ve gerçek değere iniyor (${fmt(mc, 2)}). k\'yı 150\'ye çekersen ML modeli zayıflar ve DML de kayar.`, `Naive (${fmt(mz, 2)}) and linear control are biased: X acts in a U shape (x² + sin 3x), which a straight-line X term can\'t clean out. Residualizing only Y (${fmt(mn, 2)}) is wrong too: the part of D that comes from X stays in the regression and distorts the estimate. DML compares the two residuals and lands on the truth (${fmt(mc, 2)}). Push k to 150 and the ML model gets too weak, so DML drifts as well.`);
    };
    const w = wire(el.querySelector('.ctl'), C, p, draw);
    q('nw').addEventListener('click', () => draw(w.read()));
  }
};

SIMS.upliftlab = {
  get title() { return L('Uplift: kime kampanya göndermeli?', 'Uplift: who should get the campaign?'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const C = [
      { id: 's', label: L('sleeping dog etkisi: çok aktif müşteriler kampanyadan rahatsız oluyor', 'sleeping-dog effect: very active customers are annoyed by the campaign'), min: 0, max: 0.2, step: 0.01, val: 0.08, f: x => pct(x, 0) },
      { id: 'n', label: L('deneydeki müşteri sayısı (train)', 'customers in the experiment (train)'), min: 1000, max: 20000, step: 1000, val: 8000, f: x => fmt(x, 0) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Rastgele bir deney: müşterilerin yarısına kampanya gitti, yarısına gitmedi. Her müşterinin iki özelliği var: <b>aktivite</b> (uygulamayı ne kadar kullanıyor) ve <b>fiyat hassasiyeti</b>. Aktif müşteriler kampanyasız da çok alıyor (sure thing); fiyata hassas ve az aktif olanlar kampanyayla ikna oluyor (persuadable); çok aktif olanların bir kısmı kampanyadan rahatsız olup daha az alıyor (sleeping dog). Solda T-learner\'ın her hücre için tahmin ettiği uplift. Sağda, müşterileri üç farklı skora göre sıralayıp en üstteki kısmına kampanya gönderirsek 10.000 müşteride kaç <b>ek</b> satış elde ettiğimiz (ayrı bir test setinde).', 'A randomized experiment: half the customers got the campaign, half did not. Each customer has two features: <b>activity</b> (how much they use the app) and <b>price sensitivity</b>. Active customers buy a lot without the campaign (sure things); price-sensitive, less active ones are persuaded by it (persuadables); some very active ones are annoyed and buy less (sleeping dogs). Left: the uplift the T-learner estimates in each cell. Right: rank customers by three different scores, send the campaign to the top share, and count the <b>extra</b> purchases per 10,000 customers (on a separate test set).')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div class="btns"><button class="p" data-k="nw">${L('Yeni deney', 'New experiment')}</button></div>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:10px"><svg class="ch" data-k="m"></svg><svg class="ch" data-k="g"></svg></div>
<div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), B = 5;
    const gen = (n, s) => { const a = []; for (let i = 0; i < n; i++) { const x1 = Math.random(), x2 = Math.random(), p0 = 0.04 + 0.30 * x1, tau = 0.20 * x2 * (1 - x1) - s * x1 * x1, p1 = Math.min(1, Math.max(0, p0 + tau)), t = Math.random() < 0.5 ? 1 : 0; a.push({ x1, x2, tau, t, y: Math.random() < (t ? p1 : p0) ? 1 : 0, c: Math.min(B - 1, Math.floor(x1 * B)) * B + Math.min(B - 1, Math.floor(x2 * B)) }); } return a; };
    let tr = null, te = null, last = '';
    const draw = v => {
      const key = v.s + '_' + v.n;
      if (key !== last || !tr) { tr = gen(v.n, v.s); te = gen(10000, v.s); last = key; }
      // T-learner on a 5x5 grid
      const s1 = new Array(B * B).fill(0), n1 = s1.slice(), s0 = s1.slice(), n0 = s1.slice();
      tr.forEach(d => { if (d.t) { s1[d.c] += d.y; n1[d.c]++; } else { s0[d.c] += d.y; n0[d.c]++; } });
      const p1 = s1.map((s, i) => n1[i] ? s / n1[i] : 0), p0 = s0.map((s, i) => n0[i] ? s / n0[i] : 0), up = p1.map((a, i) => a - p0[i]);
      // map
      const m = q('m'), W = Math.max(280, m.clientWidth || 360), H = 300, Lm = 40, Bm = 36, cw = (W - Lm - 10) / B, ch = (H - Bm - 10) / B;
      m.setAttribute('viewBox', `0 0 ${W} ${H}`); m.style.height = H + 'px';
      let s = '';
      for (let a = 0; a < B; a++) for (let b = 0; b < B; b++) { const u = up[a * B + b], c = u >= 0 ? `rgba(10,159,110,${Math.min(1, Math.abs(u) / 0.15) * 0.85 + 0.05})` : `rgba(224,17,95,${Math.min(1, Math.abs(u) / 0.15) * 0.85 + 0.05})`, x = Lm + a * cw, y = 10 + (B - 1 - b) * ch;
        s += `<rect x="${x}" y="${y}" width="${cw - 2}" height="${ch - 2}" fill="${c}" rx="3"/><text x="${x + cw / 2 - 1}" y="${y + ch / 2 + 4}" text-anchor="middle" font-size="12" style="fill:var(--ink);font-weight:600">${(u >= 0 ? '+' : '') + fmt(100 * u, 0)}</text>`; }
      s += `<text x="${Lm + (W - Lm - 10) / 2}" y="${H - 8}" text-anchor="middle" font-size="12" style="fill:var(--mute)">${L('aktivite →', 'activity →')}</text><text x="14" y="${10 + (H - Bm - 10) / 2}" text-anchor="middle" font-size="12" style="fill:var(--mute)" transform="rotate(-90 14 ${10 + (H - Bm - 10) / 2})">${L('fiyat hassasiyeti →', 'price sensitivity →')}</text><text x="${Lm}" y="${H - 22}" font-size="11" style="fill:var(--mute)">${L('hücredeki sayı: tahmini uplift (puan)', 'number in cell: estimated uplift (points)')}</text>`;
      m.innerHTML = s;
      // uplift curves on test
      const curveOf = score => { const idx = te.map((d, i) => i).sort((a, b) => score(te[b]) - score(te[a])), out = [[0, 0]]; let yt = 0, nt = 0, yc = 0, nc = 0;
        idx.forEach((i, k) => { const d = te[i]; if (d.t) { yt += d.y; nt++; } else { yc += d.y; nc++; } if ((k + 1) % 200 === 0 || k === idx.length - 1) out.push([(k + 1) / idx.length, nt && nc ? (yt / nt - yc / nc) * (k + 1) : 0]); });
        return out; };
      const cR = curveOf(d => p1[d.c] + 1e-6 * d.x1), cU = curveOf(d => up[d.c] + 1e-6 * d.x2), cO = curveOf(d => d.tau);
      const all = cR.concat(cU, cO).map(z => z[1]), y0 = Math.min(0, ...all), y1 = Math.max(10, ...all) * 1.08, ate = cO.at(-1)[1];
      const g = q('g'), f = frame(g, { x0: 0, x1: 1, y0, y1, h: 300, tf: x => pct(x, 0), yf: y => fmt(y, 0), xl: L('kampanya gönderilen pay', 'share targeted'), yl: L('ek satış', 'extra purchases') });
      const col = [['#868e96', [[0, 0], [1, ate]], L('rastgele', 'random')], ['#f08c00', cR, L('response model: P(alır | kampanya)', 'response model: P(buy | campaign)')], ['#0a9f6e', cU, L('uplift (T-learner)', 'uplift (T-learner)')], ['#7048e8', cO, L('gerçek uplift (bilinemez)', 'true uplift (unknowable)')]];
      let gs = f.ax; col.forEach(([c, pts, n], i) => { gs += `<path d="${path(pts, f.X, f.Y)}" fill="none" stroke="${c}" stroke-width="${i === 2 ? 3 : 2}" ${i === 3 ? 'stroke-dasharray="5 4"' : i === 0 ? 'stroke-dasharray="2 3"' : ''}/>`; gs += `<rect x="${f.L + 8}" y="${f.T + 4 + i * 16}" width="12" height="3" fill="${c}"/><text x="${f.L + 24}" y="${f.T + 9 + i * 16}" font-size="11" style="fill:var(--ink)">${n}</text>`; });
      g.innerHTML = gs;
      const at = (c, x) => c.reduce((b, z) => Math.abs(z[0] - x) < Math.abs(b[0] - x) ? z : b)[1], best = cU.reduce((b, z) => z[1] > b[1] ? z : b);
      const tile = (c, a, b) => `<div class="${c}"><b>${a}</b><span>${b}</span></div>`;
      q('kp').innerHTML = tile('', fmt(ate, 0), L('herkese gönderince ek satış', 'extra purchases if everyone gets it')) + tile('x', fmt(at(cR, 0.3), 0), L('response model, en iyi %30', 'response model, top 30%')) + tile('a', fmt(at(cU, 0.3), 0), L('uplift model, en iyi %30', 'uplift model, top 30%')) + tile('', `${pct(best[0], 0)} → ${fmt(best[1], 0)}`, L('uplift modelinde en iyi pay', 'best share with the uplift model'));
      const r30 = at(cR, 0.3), u30 = at(cU, 0.3);
      q('t').innerHTML = (v.n <= 2000 ? L('Deney küçük: hücre başına ~80 müşteri var, uplift tahminleri gürültülü (iki oranın farkı, iki kat varyans). Uplift modelleri response modellerinden çok daha fazla veri ister. ', 'The experiment is small: about 80 customers per cell, so the uplift estimates are noisy (a difference of two rates has double the variance). Uplift models need far more data than response models. ') : '')
        + (v.s >= 0.05 ? L(`Response model en çok alacak müşterileri seçiyor: bunlar çoğunlukla aktif müşteriler, yani sure thing ve sleeping dog'lar. En iyi %30'a göndermek ${fmt(r30, 0)} ek satış getiriyor; uplift modeli aynı bütçeyle ${fmt(u30, 0)}. Herkese göndermek (${fmt(ate, 0)}) en iyi paydan (${pct(best[0], 0)}) daha kötü: sleeping dog'lara gönderilen kampanya satış kaybettiriyor.`, `The response model picks the customers most likely to buy: mostly active customers, that is sure things and sleeping dogs. Targeting its top 30% brings ${fmt(r30, 0)} extra purchases; the uplift model brings ${fmt(u30, 0)} with the same budget. Sending to everyone (${fmt(ate, 0)}) is worse than the best share (${pct(best[0], 0)}): campaigns sent to sleeping dogs lose sales.`)
        : L(`Sleeping dog yokken herkese göndermek zarar vermiyor, ama bütçe sınırlıysa yine uplift modeli kazanıyor: en iyi %30'da ${fmt(u30, 0)} ek satış, response modelde ${fmt(r30, 0)}. Sleeping dog etkisini artır.`, `With no sleeping dogs, sending to everyone does no harm, but with a limited budget the uplift model still wins: ${fmt(u30, 0)} extra purchases in its top 30% vs ${fmt(r30, 0)} for the response model. Turn up the sleeping-dog effect.`));
    };
    const w = wire(el.querySelector('.ctl'), C, p, draw);
    q('nw').addEventListener('click', () => { last = ''; draw(w.read()); });
  }
};

SIMS.fedlab = {
  get title() { return L('FedAvg: üç banka, tek model', 'FedAvg: three banks, one model'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const C = [
      { id: 'h', label: L('non-IID derecesi: bankaların verisi ne kadar farklı', 'non-IID degree: how different the banks\' data is'), min: 0, max: 1, step: 0.05, val: 0.6, f: x => fmt(x, 2) },
      { id: 'E', label: L('local epoch: her turda bankada kaç gradient adımı', 'local epochs: gradient steps per bank per round'), min: 1, max: 50, step: 1, val: 5, f: x => fmt(x, 0) },
      { id: 'mu', label: L('FedProx μ: global modelden uzaklaşma cezası', 'FedProx μ: penalty for drifting from the global model'), min: 0, max: 20, step: 0.5, val: 0, f: x => fmt(x, 1) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Model iki parametreli (w₁, w₂). Her bankanın kendi verisine göre bir loss\'u var; renkli elipsler bu loss\'un eş-değer eğrileri, renkli nokta bankanın kendi en iyi modeli. Yıldız, bütün veri tek yerde olsaydı bulunacak <b>merkezi en iyi model</b>. Her turda sunucu global modeli bankalara gönderir, her banka kendi verisinde E adım gradient descent yapar (ince renkli yollar), sunucu sonuçların veri büyüklüğüyle ağırlıklı ortalamasını alır (siyah yol). Bankaların payları: %20, %30, %50.', 'The model has two parameters (w₁, w₂). Each bank has its own loss on its own data; the coloured ellipses are its contour lines, the coloured dot is the bank\'s own best model. The star is the <b>centralized best model</b> you would get with all data in one place. Each round the server sends the global model to the banks, each bank runs E gradient-descent steps on its own data (thin coloured paths), and the server takes the data-size-weighted average of the results (black path). Bank shares: 20%, 30%, 50%.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div class="btns"><button class="p" data-k="r1">${L('1 tur', '1 round')}</button><button data-k="r10">${L('10 tur', '10 rounds')}</button><button data-k="rs">${L('Sıfırla', 'Reset')}</button></div>
<svg class="ch" data-k="g"></svg><div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), n = [0.2, 0.3, 0.5], col = ['#1c7ed6', '#f08c00', '#0a9f6e'], sc = [6, 1, 0.3];
    const base = [[-3, -2], [3, -1.5], [0.5, 3]], ang = [0.3, 2.2, 1.2];
    const prob = h => n.map((_, k) => { const c = Math.cos(ang[k]), s = Math.sin(ang[k]), z = sc[k] ** h, l1 = z, l2 = z * (1 + h); // A = R diag(l1,l2) R^T
      return { c: [base[k][0] * h, base[k][1] * h], A: [[c * c * l1 + s * s * l2, c * s * (l1 - l2)], [c * s * (l1 - l2), s * s * l1 + c * c * l2]], l: [l1, l2], R: [[c, -s], [s, c]] }; });
    const mv = (A, v) => [A[0][0] * v[0] + A[0][1] * v[1], A[1][0] * v[0] + A[1][1] * v[1]];
    const opt = P => { let S = [[0, 0], [0, 0]], b = [0, 0]; P.forEach((c, k) => { for (let i = 0; i < 2; i++) { for (let j = 0; j < 2; j++) S[i][j] += n[k] * c.A[i][j]; } const Ac = mv(c.A, c.c); b[0] += n[k] * Ac[0]; b[1] += n[k] * Ac[1]; });
      const d = S[0][0] * S[1][1] - S[0][1] * S[1][0]; return [(S[1][1] * b[0] - S[0][1] * b[1]) / d, (-S[1][0] * b[0] + S[0][0] * b[1]) / d]; };
    const round = (w, P, v) => { const eta = 0.9 / (Math.max(...P.map(c => c.l[1])) + v.mu), paths = [], ends = []; P.forEach(c => { let x = w.slice(); const pt = [x.slice()]; for (let e = 0; e < v.E; e++) { const g = mv(c.A, [x[0] - c.c[0], x[1] - c.c[1]]); x = [x[0] - eta * (g[0] + v.mu * (x[0] - w[0])), x[1] - eta * (g[1] + v.mu * (x[1] - w[1]))]; pt.push(x.slice()); } paths.push(pt); ends.push(x); });
      return { w: [ends.reduce((s, x, k) => s + n[k] * x[0], 0), ends.reduce((s, x, k) => s + n[k] * x[1], 0)], paths }; };
    const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    let traj = [[-3.5, 3.5]], last = null, key = '';
    const draw = v => {
      const k2 = v.h + '_' + v.E + '_' + v.mu; if (k2 !== key) { traj = [[-3.5, 3.5]]; last = null; key = k2; }
      const P = prob(v.h), ws = opt(P);
      // fixed point and rounds to converge
      let w = [-3.5, 3.5]; const W = [w]; for (let r = 1; r <= 400; r++) { w = round(w, P, v).w; W.push(w); } const fp = w, need = W.findIndex(z => dist(z, fp) < 0.1);
      const g = q('g'), f = frame(g, { x0: -4.5, x1: 4.5, y0: -4.5, y1: 4.5, h: 380, l: 36, tf: x => fmt(x, 0), xl: 'w₁', yl: 'w₂' });
      let s = f.ax;
      P.forEach((c, k) => { [0.4, 1.6].forEach(lv => { const pts = []; for (let i = 0; i <= 60; i++) { const t = i / 60 * 2 * Math.PI, u = [Math.sqrt(2 * lv / c.l[0]) * Math.cos(t), Math.sqrt(2 * lv / c.l[1]) * Math.sin(t)], r = mv(c.R, u); pts.push([c.c[0] + r[0], c.c[1] + r[1]]); } s += `<path d="${path(pts, f.X, f.Y)}Z" fill="${col[k]}" fill-opacity=".06" stroke="${col[k]}" stroke-opacity=".55"/>`; });
        s += `<circle cx="${f.X(c.c[0])}" cy="${f.Y(c.c[1])}" r="5" fill="${col[k]}"/><text x="${f.X(c.c[0]) + 8}" y="${f.Y(c.c[1]) - 6}" font-size="12" style="fill:${col[k]};font-weight:600">${L('Banka', 'Bank')} ${'ABC'[k]}</text>`; });
      if (last) last.paths.forEach((pt, k) => { s += `<path d="${path(pt, f.X, f.Y)}" fill="none" stroke="${col[k]}" stroke-width="1.6"/>`; const e = pt.at(-1); s += `<circle cx="${f.X(e[0])}" cy="${f.Y(e[1])}" r="3" fill="none" stroke="${col[k]}" stroke-width="1.5"/>`; });
      s += `<path d="${path(traj, f.X, f.Y)}" fill="none" stroke="var(--ink)" stroke-width="2"/>` + traj.map(z => `<circle cx="${f.X(z[0])}" cy="${f.Y(z[1])}" r="3" style="fill:var(--ink)"/>`).join('');
      const st = (x, y, r) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r / 2.4 : r; d += (i ? 'L' : 'M') + (x + rr * Math.cos(a)).toFixed(1) + ',' + (y + rr * Math.sin(a)).toFixed(1); } return d + 'Z'; };
      s += `<path d="${st(f.X(ws[0]), f.Y(ws[1]), 10)}" fill="#e0115f"/><circle cx="${f.X(fp[0])}" cy="${f.Y(fp[1])}" r="7" fill="none" stroke="#7048e8" stroke-width="2" stroke-dasharray="3 2"/>`;
      g.innerHTML = s;
      const cur = traj.at(-1), tile = (c, a, b) => `<div class="${c}"><b>${a}</b><span>${b}</span></div>`, err = dist(fp, ws);
      q('kp').innerHTML = tile('', fmt(traj.length - 1, 0), L('tur', 'rounds')) + tile('', fmt(dist(cur, ws), 2), L('global model ↔ merkezi en iyi', 'global model ↔ centralized best'))
        + tile(err > 0.1 ? 'x' : 'a', fmt(err, 2), L('400 tur sonra kalan hata (mor halka)', 'error left after 400 rounds (purple ring)')) + tile('', fmt(need, 0), L('yerine oturması için gereken tur (iletişim)', 'rounds until it settles (communication)'));
      q('t').innerHTML = v.h === 0 ? L('Bütün bankaların verisi aynı dağılımdan (IID): local adımlar herkesi aynı yere götürüyor, FedAvg merkezi modelle aynı. Non-IID derecesini artır.', 'All banks draw from the same distribution (IID): local steps take everyone to the same place and FedAvg matches the centralized model. Turn up the non-IID degree.')
        : err > 0.1 ? L(`<b>Client drift:</b> her banka E = ${v.E} adımda kendi en iyi modeline doğru fazla gidiyor. Global model ${need} turda yerine oturuyor ama merkezi en iyi modelden ${fmt(err, 2)} uzakta (mor halka yıldızda değil). A bankasının loss'u en dik olan; merkezi model ona yakın olmalı, ama ortalama alırken A'nın payı sadece %20. E'yi küçült ya da FedProx μ'yü artır: hata azalır, tur sayısı artar.`, `<b>Client drift:</b> with E = ${v.E} steps each bank goes too far toward its own best model. The global model settles in ${need} rounds but ${fmt(err, 2)} away from the centralized best (the purple ring is not on the star). Bank A has the steepest loss, so the centralized model should sit close to it, but in the average A's share is only 20%. Lower E or raise FedProx μ: the error shrinks and the number of rounds grows.`)
        : L(`FedAvg merkezi en iyi modele ulaşıyor ve ${need} turda yerine oturuyor. E'yi artırırsan tur sayısı (iletişim) azalır, ama non-IID data'da client drift başlar ve global model yıldızdan uzakta takılır.`, `FedAvg reaches the centralized best and settles in ${need} rounds. Raising E cuts the number of rounds (communication), but with non-IID data client drift starts and the global model gets stuck away from the star.`);
    };
    const w = wire(el.querySelector('.ctl'), C, p, draw);
    const step = r => { const v = w.read(), P = prob(v.h); for (let i = 0; i < r; i++) { last = round(traj.at(-1), P, v); traj.push(last.w); } draw(v); };
    q('r1').addEventListener('click', () => step(1)); q('r10').addEventListener('click', () => step(10)); q('rs').addEventListener('click', () => { traj = [[-3.5, 3.5]]; last = null; draw(w.read()); });
  }
};

SIMS.misslab = {
  get title() { return L('Eksik veri: mekanizma ve doldurma yöntemi', 'Missing data: mechanism and imputation method'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const C = [
      { id: 'mech', label: L('eksiklik mekanizması', 'missingness mechanism'), opts: [['mcar', L('MCAR: tamamen rastgele', 'MCAR: completely at random')], ['mar', L('MAR: yaşlılar geliri daha çok boş bırakıyor', 'MAR: older people skip income more')], ['mnar', L('MNAR: yüksek gelirliler geliri boş bırakıyor', 'MNAR: high earners skip income')]], val: 'mar' },
      { id: 'meth', label: L('doldurma yöntemi', 'imputation method'), opts: [['cc', L('satırı sil (complete case)', 'drop rows (complete case)')], ['mean', L('ortalama ile doldur', 'fill with the mean')], ['reg', L('regression ile doldur (yaştan)', 'fill with regression (from age)')], ['sreg', L('regression + rastgele residual', 'regression + random residual')], ['knn', L('kNN (5 en yakın yaş)', 'kNN (5 nearest ages)')]], val: 'mean' },
      { id: 'r', label: L('eksik oranı', 'missing rate'), min: 0.05, max: 0.6, step: 0.05, val: 0.3, f: x => pct(x, 0) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('300 müşteri: yaş her zaman biliniyor, aylık gelirin (bin TL) bir kısmı eksik. Gri noktalar gözlenen değerler, kırmızı halkalar eksik değerlerin <b>gerçek</b> yerleri (normalde göremeyiz), turuncu noktalar doldurulan değerler. Kutucuklar gelirin ortalamasını, standart sapmasını ve yaşla korelasyonunu gerçek değerle karşılaştırıyor.', '300 customers: age is always known, part of monthly income (thousand TL) is missing. Grey dots are observed values, red rings are the <b>true</b> positions of the missing values (normally invisible), orange dots are imputed values. The tiles compare the mean and standard deviation of income and its correlation with age to the truth.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div class="btns"><button class="p" data-k="nw">${L('Yeni veri', 'New data')}</button></div>
<svg class="ch" data-k="g"></svg><div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), N = 300;
    let A = [], Y = [], U = [], E = [];
    const gen = () => { A = []; Y = []; U = []; E = []; for (let i = 0; i < N; i++) { const a = 20 + 45 * Math.random(); A.push(a); Y.push(Math.max(8, 15 + 0.55 * (a - 20) + 6 * randn())); U.push(Math.random()); E.push(randn()); } };
    gen();
    const mean = v => v.reduce((s, x) => s + x, 0) / v.length, sd = v => { const m = mean(v); return Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / (v.length - 1)); };
    const corr = (x, y) => { const mx = mean(x), my = mean(y); let a = 0, b = 0, c = 0; for (let i = 0; i < x.length; i++) { a += (x[i] - mx) * (y[i] - my); b += (x[i] - mx) ** 2; c += (y[i] - my) ** 2; } return a / Math.sqrt(b * c); };
    const draw = v => {
      // missingness probability with average rate r
      const z = v.mech === 'mcar' ? A.map(() => 0) : (() => { const s = v.mech === 'mar' ? A : Y, m = mean(s), d = sd(s); return s.map(x => (x - m) / d); })();
      const w = z.map(x => Math.exp(1.6 * x)); let lo = 0, hi = 50; for (let it = 0; it < 40; it++) { const c = (lo + hi) / 2; if (mean(w.map(x => Math.min(0.97, c * x))) < v.r) lo = c; else hi = c; } const miss = w.map((x, i) => U[i] < Math.min(0.97, lo * x));
      const oi = [...Array(N).keys()].filter(i => !miss[i]), mi = [...Array(N).keys()].filter(i => miss[i]);
      const oa = oi.map(i => A[i]), oy = oi.map(i => Y[i]), mo = mean(oy);
      const ma = mean(oa); let sxy = 0, sxx = 0; oi.forEach(i => { sxy += (A[i] - ma) * (Y[i] - mo); sxx += (A[i] - ma) ** 2; }); const b1 = sxy / sxx, b0 = mo - b1 * ma;
      const rs = sd(oi.map(i => Y[i] - b0 - b1 * A[i]));
      const fill = i => { if (v.meth === 'mean') return mo; if (v.meth === 'reg') return b0 + b1 * A[i]; if (v.meth === 'sreg') return b0 + b1 * A[i] + rs * E[i];
        if (v.meth === 'knn') { const nn = oi.slice().sort((a, b) => Math.abs(A[a] - A[i]) - Math.abs(A[b] - A[i])).slice(0, 5); return mean(nn.map(j => Y[j])); } return null; };
      const F = mi.map(fill), XA = v.meth === 'cc' ? oa : A, XY = v.meth === 'cc' ? oy : A.map((_, i) => miss[i] ? F[mi.indexOf(i)] : Y[i]);
      const g = q('g'), f = frame(g, { x0: 20, x1: 65, y0: 0, y1: Math.max(60, ...Y) * 1.02, h: 320, tf: x => fmt(x, 0), xl: L('yaş', 'age'), yl: L('gelir (bin TL)', 'income (thousand TL)') });
      let s = f.ax;
      oi.forEach(i => s += `<circle cx="${f.X(A[i]).toFixed(1)}" cy="${f.Y(Y[i]).toFixed(1)}" r="2.6" fill="#868e96" opacity=".65"/>`);
      mi.forEach((i, k) => { s += `<circle cx="${f.X(A[i]).toFixed(1)}" cy="${f.Y(Y[i]).toFixed(1)}" r="3.4" fill="none" stroke="#e0115f" stroke-width="1.2" opacity=".8"/>`; if (F[k] !== null) s += `<circle cx="${f.X(A[i]).toFixed(1)}" cy="${f.Y(F[k]).toFixed(1)}" r="2.8" fill="#f08c00"/>`; });
      g.innerHTML = s;
      const tm = mean(Y), ts = sd(Y), tc = corr(A, Y), em = mean(XY), es = sd(XY), ec = corr(XA, XY);
      const tile = (c, a, b) => `<div class="${c}"><b>${a}</b><span>${b}</span></div>`, ok = (e, t, tol) => Math.abs(e - t) <= tol ? 'a' : 'x';
      q('kp').innerHTML = tile(ok(em, tm, 0.6), `${fmt(em, 1)} / ${fmt(tm, 1)}`, L('ortalama: tahmin / gerçek', 'mean: estimate / truth')) + tile(ok(es, ts, 0.6), `${fmt(es, 1)} / ${fmt(ts, 1)}`, L('std: tahmin / gerçek', 'sd: estimate / truth')) + tile(ok(ec, tc, 0.04), `${fmt(ec, 2)} / ${fmt(tc, 2)}`, L('yaş-gelir korelasyonu', 'age-income correlation')) + tile('', `${mi.length}`, L('eksik değer', 'missing values'));
      const T = {
        mcar: { cc: L('MCAR\'da satır silmek ortalamayı bozmaz; sadece veri kaybedersin.', 'Under MCAR dropping rows keeps the mean unbiased; you only lose data.'), mean: L('MCAR\'da ortalama doğru kalır, ama doldurulan değerlerin hepsi aynı olduğu için standart sapma ve korelasyon küçülür.', 'Under MCAR the mean stays right, but every filled value is the same, so the standard deviation and the correlation shrink.') },
        mar: { cc: L('MAR: eksik olanlar daha yaşlı, yaşlılar daha çok kazanıyor. Sadece tam satırlara bakmak ortalamayı aşağı çeker.', 'MAR: the missing ones are older, and older people earn more. Looking only at complete rows pulls the mean down.'), mean: L('MAR\'da ortalama ile doldurmak hem ortalamayı aşağı çeker (doldurulan değer gözlenen, yani genç müşterilerin ortalaması) hem standart sapmayı ve korelasyonu küçültür. Turuncu noktaların yatay bir çizgi olduğuna bak.', 'Under MAR mean imputation pulls the mean down (the fill value is the mean of the observed, younger customers) and shrinks the standard deviation and the correlation. Look at the orange dots forming a flat line.') },
        mnar: { all: L('MNAR: eksik olan, gelirin <b>kendisi</b> yüksek olanlar. Yaş, eksik geliri tam açıklayamaz; hiçbir yöntem ortalamayı tam düzeltemez. Burada eksiklik bilgidir: bir missing indicator feature\'ı ekle ve mümkünse veri toplama sürecini düzelt.', 'MNAR: the missing ones are those whose income <b>itself</b> is high. Age cannot fully explain the missing income, so no method fixes the mean completely. Here missingness is information: add a missing-indicator feature and, if possible, fix how the data is collected.') } };
      let t = v.mech === 'mnar' ? T.mnar.all : (T[v.mech][v.meth] || '');
      if (!t) t = v.meth === 'reg' ? L('Regression ile doldurma ortalamayı düzeltir (yaşı kullandığı için), ama doldurulan değerler tam olarak doğrunun üstünde: gerçek veride olan gürültüyü yok sayar ve korelasyonu olduğundan yüksek gösterir.', 'Regression imputation fixes the mean (because it uses age), but the filled values sit exactly on the line: it ignores the noise real data has and makes the correlation look higher than it is.')
        : v.meth === 'sreg' ? L('Regression + rastgele residual: doldurulan değerler gerçek veri gibi dağılıyor. Ortalama, standart sapma ve korelasyon gerçeğe yakın. Multiple imputation bu fikri birkaç kez tekrarlayıp belirsizliği de ölçer.', 'Regression + random residual: the filled values scatter like real data. Mean, standard deviation and correlation are close to the truth. Multiple imputation repeats this several times and measures the uncertainty too.')
        : L('kNN, yaşça en yakın 5 müşterinin gelir ortalamasını kullanır: ortalama düzelir, ama ortalama almak dağılımı biraz daraltır.', 'kNN uses the average income of the 5 customers closest in age: the mean is fixed, but averaging narrows the spread a little.');
      q('t').innerHTML = t;
    };
    const w = wire(el.querySelector('.ctl'), C, p, draw);
    q('nw').addEventListener('click', () => { gen(); draw(w.read()); });
  }
};

SIMS.outlierlab = {
  get title() { return L('Hangi kural hangi noktayı işaretler?', 'Which rule flags which point?'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const C = [
      { id: 'rule', label: L('kural', 'rule'), opts: [['z', 'z-score (|z| > t)'], ['iqr', L('IQR kuralı (Q1 − t·IQR, Q3 + t·IQR)', 'IQR rule (Q1 − t·IQR, Q3 + t·IQR)')], ['mad', L('robust z-score (median, MAD)', 'robust z-score (median, MAD)')], ['maha', L('Mahalanobis mesafesi', 'Mahalanobis distance')], ['rmaha', L('robust Mahalanobis (median + MAD ile)', 'robust Mahalanobis (median + MAD based)')]], val: 'z' },
      { id: 'k', label: L('veri giriş hatası sayısı (gelir 10 katı yazılmış)', 'data-entry errors (income typed 10×)'), min: 0, max: 30, step: 1, val: 4, f: x => fmt(x, 0) },
      { id: 't', label: L('eşik t (z ve MAD için; IQR için 1,5 karşılığı t/2)', 'threshold t (for z and MAD; IQR uses t/2, so 3 → 1.5)'), min: 2, max: 5, step: 0.1, val: 3, f: x => fmt(x, 1) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('200 müşteri: aylık gelir ve aylık kart harcaması (bin TL), güçlü pozitif ilişkili. İçine iki tür aykırı değer kondu: sağda gelirin yanlışlıkla 10 katı yazıldığı <b>veri giriş hataları</b>, ve ortada mor halkalı tek bir <b>çok değişkenli aykırı</b> müşteri: geliri yüksek ama neredeyse hiç harcamıyor. Ayrı ayrı bakınca iki değeri de normal aralıkta. Kırmızı işaretli noktalar seçilen kuralın aykırı dediği noktalar.', '200 customers: monthly income and monthly card spending (thousand TL), strongly positively related. Two kinds of outliers were planted: on the right, <b>data-entry errors</b> where income was typed 10× by mistake, and in the middle a single <b>multivariate outlier</b> with a purple ring: high income but almost no spending. Taken one at a time, both of its values are in the normal range. Red points are the ones the chosen rule calls outliers.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div class="btns"><button class="p" data-k="nw">${L('Yeni veri', 'New data')}</button><label style="display:inline-flex;gap:6px;align-items:center;margin-left:8px"><input type="checkbox" data-k="lg"> ${L('gelir eksenini log ölçekle göster', 'show income on a log scale')}</label></div>
<svg class="ch" data-k="g"></svg><div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), N = 200;
    let base = [], errs = [];
    const gen = () => { base = []; for (let i = 0; i < N; i++) { const a = randn(), b = 0.85 * a + Math.sqrt(1 - 0.85 ** 2) * randn(); base.push([30 + 8 * a, Math.max(1, 12 + 4 * b)]); } errs = []; for (let i = 0; i < 30; i++) { const a = randn(), b = 0.85 * a + Math.sqrt(1 - 0.85 ** 2) * randn(); errs.push([10 * (30 + 8 * a), Math.max(1, 12 + 4 * b)]); } };
    gen();
    const med = v => { const s = v.slice().sort((a, b) => a - b), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
    const qt = (v, p) => { const s = v.slice().sort((a, b) => a - b), h = (s.length - 1) * p, lo = Math.floor(h); return s[lo] + (h - lo) * ((s[Math.min(lo + 1, s.length - 1)]) - s[lo]); };
    const mean = v => v.reduce((s, x) => s + x, 0) / v.length;
    const draw = v => {
      const P = base.concat([[44, 4.5]], errs.slice(0, v.k)), type = P.map((_, i) => i < N ? 0 : i === N ? 2 : 1); // 1 error, 2 multivariate
      const X = P.map(z => z[0]), Y = P.map(z => z[1]);
      let flag;
      if (v.rule === 'z' || v.rule === 'mad' || v.rule === 'iqr') {
        const bounds = s => { if (v.rule === 'z') { const m = mean(s), d = Math.sqrt(s.reduce((a, x) => a + (x - m) ** 2, 0) / (s.length - 1)); return [m - v.t * d, m + v.t * d]; }
          if (v.rule === 'mad') { const m = med(s), d = 1.4826 * med(s.map(x => Math.abs(x - m))); return [m - v.t * d, m + v.t * d]; }
          const q1 = qt(s, 0.25), q3 = qt(s, 0.75), r = q3 - q1; return [q1 - v.t / 2 * r, q3 + v.t / 2 * r]; };
        const bx = bounds(X), by = bounds(Y); flag = P.map(z => z[0] < bx[0] || z[0] > bx[1] || z[1] < by[0] || z[1] > by[1]); var box = [bx, by];
      } else {
        let mx, my, sx, sy, r;
        if (v.rule === 'maha') { mx = mean(X); my = mean(Y); sx = Math.sqrt(mean(X.map(x => (x - mx) ** 2))); sy = Math.sqrt(mean(Y.map(y => (y - my) ** 2))); r = mean(P.map(z => (z[0] - mx) * (z[1] - my))) / (sx * sy); }
        else { mx = med(X); my = med(Y); sx = 1.4826 * med(X.map(x => Math.abs(x - mx))); sy = 1.4826 * med(Y.map(y => Math.abs(y - my))); const zx = X.map(x => (x - mx) / sx), zy = Y.map(y => (y - my) / sy), su = med(zx.map((a, i) => Math.abs(a + zy[i]))) * 1.4826, sv = med(zx.map((a, i) => Math.abs(a - zy[i]))) * 1.4826; r = (su * su - sv * sv) / (su * su + sv * sv); }
        const c2 = v.t * v.t; // threshold on squared distance in "sd" units
        flag = P.map(z => { const a = (z[0] - mx) / sx, b = (z[1] - my) / sy; return (a * a - 2 * r * a * b + b * b) / (1 - r * r) > c2; });
        var ell = { mx, my, sx, sy, r };
      }
      const lg = q('lg').checked, fx = lg ? (x => Math.log10(x)) : (x => x);
      const xs = P.map(z => fx(z[0])), x0 = Math.min(...xs), x1 = Math.max(...xs);
      const g = q('g'), f = frame(g, { x0: x0 - (x1 - x0) * 0.03, x1: x1 + (x1 - x0) * 0.03, y0: 0, y1: Math.max(...Y) * 1.08, h: 330, tf: lg ? (x => fmt(10 ** x, 0)) : (x => fmt(x, 0)), xl: L('gelir (bin TL)', 'income (thousand TL)'), yl: L('harcama (bin TL)', 'spending (thousand TL)') });
      let s = f.ax;
      if (box) { const [bx, by] = box, cx = a => f.X(fx(Math.max(a, 0.5))); s += `<rect x="${cx(bx[0])}" y="${f.Y(Math.min(by[1], f.Y ? by[1] : 0))}" width="${Math.max(0, cx(bx[1]) - cx(bx[0]))}" height="${Math.max(0, f.Y(Math.max(by[0], 0)) - f.Y(by[1]))}" fill="#0a9f6e" fill-opacity=".06" stroke="#0a9f6e" stroke-dasharray="4 3"/>`; }
      if (ell) { const pts = []; for (let i = 0; i <= 120; i++) { const t = i / 120 * 2 * Math.PI, u = Math.cos(t), w = Math.sin(t), a = v.t * (u * Math.sqrt((1 + ell.r) / 2) + w * Math.sqrt((1 - ell.r) / 2)), b = v.t * (u * Math.sqrt((1 + ell.r) / 2) - w * Math.sqrt((1 - ell.r) / 2)); const X_ = ell.mx + a * ell.sx; if (X_ > 0) pts.push([fx(X_), ell.my + b * ell.sy]); } s += `<path d="${path(pts, f.X, f.Y)}Z" fill="#0a9f6e" fill-opacity=".06" stroke="#0a9f6e" stroke-dasharray="4 3"/>`; }
      P.forEach((z, i) => { const c = flag[i] ? '#e0115f' : '#868e96'; s += `<circle cx="${f.X(fx(z[0])).toFixed(1)}" cy="${f.Y(z[1]).toFixed(1)}" r="${type[i] ? 4 : 2.8}" fill="${c}" opacity="${flag[i] ? 0.95 : 0.6}"/>`; if (type[i] === 2) s += `<circle cx="${f.X(fx(z[0]))}" cy="${f.Y(z[1])}" r="9" fill="none" stroke="#7048e8" stroke-width="2"/>`; });
      g.innerHTML = s;
      const caughtE = P.filter((_, i) => type[i] === 1 && flag[i]).length, mv = flag[N], fa = P.filter((_, i) => type[i] === 0 && flag[i]).length;
      const tile = (c, a, b) => `<div class="${c}"><b>${a}</b><span>${b}</span></div>`;
      q('kp').innerHTML = tile(v.k && caughtE < v.k ? 'x' : 'a', `${caughtE} / ${v.k}`, L('yakalanan veri giriş hatası', 'data-entry errors caught')) + tile(mv ? 'a' : 'x', mv ? L('evet', 'yes') : L('hayır', 'no'), L('çok değişkenli aykırı yakalandı mı?', 'multivariate outlier caught?')) + tile(fa > 6 ? 'x' : '', fmt(fa, 0), L('normal müşteriye yanlış alarm', 'false alarms on normal customers'));
      const T = {
        z: v.k >= 12 && caughtE < v.k ? L('<b>Masking:</b> hatalar o kadar çok ki ortalamayı ve standart sapmayı şişirdiler; z-score\'un eşiği sağa kaydı ve hataların bir kısmı artık "normal" görünüyor. Robust z-score (MAD) dene.', '<b>Masking:</b> there are so many errors that they inflated the mean and standard deviation; the z-score threshold moved right and some errors now look "normal". Try the robust z-score (MAD).') : L('z-score her değişkene ayrı bakar: kesikli kutunun dışı aykırı. Mor halkalı müşteri iki eksende de kutunun içinde, yakalanmıyor. Hata sayısını 15\'in üstüne çıkar ve masking\'i gör.', 'The z-score looks at each variable separately: outside the dashed box is an outlier. The purple-ringed customer is inside the box on both axes and is missed. Push the number of errors above 15 and watch masking happen.'),
        iqr: L('IQR kuralı çeyrekliklere dayanır, ortalamaya değil: hatalar arttıkça bile sınırlar pek kaymaz. Ama yine tek tek değişkenlere bakar; mor halkalı müşteri kaçar.', 'The IQR rule is based on quartiles, not the mean: the bounds barely move even as errors pile up. But it still looks at one variable at a time; the purple-ringed customer slips through.'),
        mad: L('Median ve MAD, aykırı değerlerden neredeyse etkilenmez: 30 hatada bile sınır yerinde. Robust ama hâlâ tek değişkenli; mor halkalı müşteri kutunun içinde.', 'The median and MAD are barely affected by outliers: the bound stays put even with 30 errors. Robust, but still univariate; the purple-ringed customer is inside the box.'),
        maha: !mv ? L('Mahalanobis, iki değişkenin ilişkisini hesaba katar, ama ortalama ve kovaryansı hatalar da etkiliyor: elips şişti ve mor halkalı müşteri kaçtı. Robust Mahalanobis dene ya da hata sayısını 0\'a çek.', 'Mahalanobis takes the relationship between the two variables into account, but the errors also distort the mean and covariance: the ellipse has swollen and the purple-ringed customer escapes. Try robust Mahalanobis, or set the number of errors to 0.') : L('Mahalanobis, ilişkinin yönünü biliyor: gelir yüksekse harcama da yüksek olmalı. Mor halkalı müşteri iki eksende normal ama bu ilişkiye uymuyor, elipsin dışında kalıyor. Hata sayısını artır: klasik kovaryans bozulur.', 'Mahalanobis knows the direction of the relationship: high income should come with high spending. The purple-ringed customer is normal on both axes but breaks this relationship and falls outside the ellipse. Add more errors: the classical covariance breaks down.'),
        rmaha: L('Robust Mahalanobis: merkez ve ölçek median ve MAD\'den, ilişki de robust olarak tahmin ediliyor. Hem veri giriş hatalarını hem ilişkiyi bozan müşteriyi yakalıyor, hata sayısı artsa da elips yerinde kalıyor (sklearn\'de MinCovDet bunun daha iyi bir versiyonu).', 'Robust Mahalanobis: centre and scale come from the median and MAD, and the relationship is estimated robustly too. It catches both the data-entry errors and the customer who breaks the relationship, and the ellipse stays put as errors grow (sklearn\'s MinCovDet is a better version of this).') };
      q('t').innerHTML = T[v.rule];
    };
    const w = wire(el.querySelector('.ctl'), C, p, draw);
    q('lg').addEventListener('change', () => draw(w.read()));
    q('nw').addEventListener('click', () => { gen(); draw(w.read()); });
  }
};

SIMS.scaleknn = {
  get title() { return L('Ölçekleme olmadan kNN: gelir her şeyi ezer', 'kNN without scaling: income drowns out everything'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const C = [
      { id: 'sc', label: L('ölçekleme', 'scaling'), opts: [['none', L('yok (ham değerler)', 'none (raw values)')], ['minmax', 'min-max'], ['std', L('standardization (z-score)', 'standardization (z-score)')], ['robust', L('robust (median, IQR)', 'robust (median, IQR)')]], val: 'none' },
      { id: 'o', label: L('çok yüksek gelirli birkaç müşteri ekle', 'add a few very high earners'), min: 0, max: 5, step: 1, val: 0, f: x => fmt(x, 0) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Bir ürünü alıp almayacağı esas olarak <b>yaşa</b> bağlı (yeşil: aldı, gri: almadı). Gelir TL cinsinden, yaş yıl cinsinden. Siyah çarpı yeni bir müşteri; halkalar, seçilen ölçeklemeyle ona <b>en yakın 7 müşteri</b>. kNN bu 7 komşunun çoğunluğuna bakarak tahmin yapar. Grafik her zaman ham değerlerle çiziliyor; sadece mesafe hesabı değişiyor.', 'Whether a customer buys a product depends mainly on <b>age</b> (green: bought, grey: did not). Income is in TL, age in years. The black cross is a new customer; the rings are its <b>7 nearest customers</b> under the chosen scaling. kNN predicts from the majority of these 7 neighbours. The chart is always drawn on raw values; only the distance calculation changes.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div class="btns"><button class="p" data-k="nw">${L('Yeni müşteri', 'New customer')}</button></div>
<svg class="ch" data-k="g"></svg><div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`);
    const mk = n => { const a = []; for (let i = 0; i < n; i++) { const age = 20 + 50 * Math.random(), inc = Math.max(8000, 30000 + 400 * (age - 45) + 12000 * randn()); a.push({ age, inc, y: age + 6 * randn() > 45 ? 1 : 0 }); } return a; };
    const tr = mk(300), te = mk(300), rich = [0, 1, 2, 3, 4].map(i => ({ age: 30 + 8 * i, inc: 600000 + 250000 * i, y: i > 1 ? 1 : 0 }));
    let qp = { age: 50, inc: 24000 };
    const med = v => { const s = v.slice().sort((a, b) => a - b), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; }, qt = (v, p) => { const s = v.slice().sort((a, b) => a - b), h = (s.length - 1) * p, lo = Math.floor(h); return s[lo] + (h - lo) * (s[Math.min(lo + 1, s.length - 1)] - s[lo]); };
    const scaler = (D, kind) => { const f = k => { const v = D.map(d => d[k]); if (kind === 'none') return [0, 1]; if (kind === 'minmax') { const lo = Math.min(...v), hi = Math.max(...v); return [lo, hi - lo]; } if (kind === 'std') { const m = v.reduce((a, b) => a + b, 0) / v.length; return [m, Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length)]; } return [med(v), qt(v, 0.75) - qt(v, 0.25)]; };
      const A = f('age'), I = f('inc'); return d => [(d.age - A[0]) / A[1], (d.inc - I[0]) / I[1]]; };
    const knn = (D, T, kind) => { const s = scaler(D, kind), Z = D.map(s); return d => { const z = s(d), ds = Z.map((w, i) => [(w[0] - z[0]) ** 2 + (w[1] - z[1]) ** 2, i]).sort((a, b) => a[0] - b[0]).slice(0, 7); return { idx: ds.map(x => x[1]), p: ds.reduce((a, x) => a + D[x[1]].y, 0) / 7 }; }; };
    const draw = v => {
      const D = tr.concat(rich.slice(0, v.o)), acc = {};
      ['none', 'minmax', 'std', 'robust'].forEach(k => { const m = knn(D, te, k); acc[k] = te.reduce((a, d) => a + ((m(d).p > 0.5 ? 1 : 0) === d.y ? 1 : 0), 0) / te.length; });
      const nb = knn(D, te, v.sc)(qp);
      const g = q('g'), f = frame(g, { x0: 18, x1: 72, y0: 0, y1: 75000, h: 320, l: 56, tf: x => fmt(x, 0), yf: y => fmt(y / 1000, 0) + 'k', xl: L('yaş', 'age'), yl: L('gelir (TL)', 'income (TL)') });
      let s = f.ax;
      D.forEach(d => { if (d.inc <= 75000) s += `<circle cx="${f.X(d.age).toFixed(1)}" cy="${f.Y(d.inc).toFixed(1)}" r="3" fill="${d.y ? '#0a9f6e' : '#adb5bd'}" opacity=".75"/>`; });
      nb.idx.forEach(i => { const d = D[i]; if (d.inc <= 75000) s += `<circle cx="${f.X(d.age)}" cy="${f.Y(d.inc)}" r="7" fill="none" stroke="#e0115f" stroke-width="2"/>`; else s += `<text x="${f.X(d.age)}" y="${f.T + 12}" text-anchor="middle" font-size="11" style="fill:#e0115f">↑ ${fmt(d.inc / 1000, 0)}k</text>`; });
      const cx = f.X(qp.age), cy = f.Y(qp.inc); s += `<path d="M${cx - 7},${cy - 7}L${cx + 7},${cy + 7}M${cx - 7},${cy + 7}L${cx + 7},${cy - 7}" stroke="var(--ink)" stroke-width="3"/>`;
      if (v.o) s += `<text x="${f.W - f.R}" y="${f.T + 12}" text-anchor="end" font-size="11" style="fill:var(--mute)">${L(`+${v.o} müşteri 600k TL üstünde (grafik dışında)`, `+${v.o} customers above 600k TL (off the chart)`)}</text>`;
      g.innerHTML = s;
      const tile = (c, a, b) => `<div class="${c}"><b>${a}</b><span>${b}</span></div>`;
      q('kp').innerHTML = [['none', L('ölçeklemesiz', 'unscaled')], ['minmax', 'min-max'], ['std', 'standard'], ['robust', 'robust']].map(([k, n]) => tile(k === v.sc ? (acc[k] > 0.8 ? 'a' : 'x') : '', pct(acc[k], 0), `${n}: ${L('test doğruluğu', 'test accuracy')}`)).join('');
      q('t').innerHTML = v.sc === 'none' ? L(`Ham değerlerle 1 yıllık yaş farkı ile 1 TL'lik gelir farkı aynı sayılıyor. Gelir binlerce TL oynadığı için mesafeyi tamamen gelir belirliyor: halkalı komşular yatay bir şerit, yaşları çok farklı. Doğruluk ${pct(acc.none, 0)}.`, `On raw values a 1-year age gap counts the same as a 1 TL income gap. Income varies by thousands of TL, so income alone decides the distance: the ringed neighbours form a horizontal band with very different ages. Accuracy ${pct(acc.none, 0)}.`)
        : v.sc === 'minmax' && v.o ? L(`Min-max, en büyük gelire göre ölçekliyor: birkaç çok zengin müşteri yüzünden diğer herkesin geliri 0 ile ${fmt(75000 / (600000 + 250000 * (v.o - 1)), 2)} arasına sıkıştı. Gelir neredeyse sıfır etkili hale geldi. Bu örnekte iş görüyor ama bilgi kaybı var; robust scaler aykırı değerlerden etkilenmez.`, `Min-max scales by the largest income: because of a few very rich customers, everyone else's income is squeezed into 0 to ${fmt(75000 / (600000 + 250000 * (v.o - 1)), 2)}. Income has almost no effect any more. It happens to work here, but information is lost; the robust scaler is not affected by outliers.`)
        : L(`Ölçeklemeden sonra yaş ve gelir benzer ağırlıkta; komşular hem yaşça hem gelirce yakın. Doğruluk ${pct(acc[v.sc], 0)}. Ölçeklemesiz hâli ${pct(acc.none, 0)}.`, `After scaling, age and income carry similar weight; the neighbours are close in both age and income. Accuracy ${pct(acc[v.sc], 0)}, versus ${pct(acc.none, 0)} unscaled.`);
    };
    const w = wire(el.querySelector('.ctl'), C, p, draw);
    q('nw').addEventListener('click', () => { qp = { age: 22 + 46 * Math.random(), inc: 15000 + 35000 * Math.random() }; draw(w.read()); });
  }
};
SIMS.skewlab = {
  get title() { return L('Çarpık bir değişkeni dönüştürmek', 'Transforming a skewed variable'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const C = [
      { id: 'tf', label: L('dönüşüm', 'transformation'), opts: [['none', L('yok', 'none')], ['log', 'log(x)'], ['log1p', 'log(1 + x)'], ['sqrt', '√x'], ['bc', 'Box-Cox'], ['yj', 'Yeo-Johnson'], ['qt', L('quantile → normal', 'quantile → normal')]], val: 'none' },
      { id: 's', label: L('çarpıklık (lognormal σ)', 'skew (lognormal σ)'), min: 0.2, max: 1.5, step: 0.05, val: 0.9, f: x => fmt(x, 2) },
      { id: 'z', label: L('sıfır değerlerin oranı', 'share of zeros'), min: 0, max: 0.3, step: 0.05, val: 0, f: x => pct(x, 0) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('2.000 müşterinin aylık harcaması: çoğu düşük, az sayıda çok yüksek (sağa çarpık). Bazı müşterilerin harcaması sıfır olabilir. Dönüşümü değiştir ve histogramın şekline, çarpıklık katsayısına bak. 0 civarı simetrik demek.', 'Monthly spending of 2,000 customers: mostly low, a few very high (right-skewed). Some customers may have zero spending. Change the transformation and watch the shape of the histogram and the skewness coefficient. Around 0 means symmetric.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:4px 20px">${controls(C, p)}</div>
<svg class="ch" data-k="g"></svg><div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), N = 2000, E = Array.from({ length: N }, () => randn()), U = Array.from({ length: N }, () => Math.random());
    const skew = v => { const n = v.length, m = v.reduce((a, b) => a + b, 0) / n, s2 = v.reduce((a, b) => a + (b - m) ** 2, 0) / n, s3 = v.reduce((a, b) => a + (b - m) ** 3, 0) / n; return s3 / Math.pow(s2, 1.5); };
    const bc = (x, l) => Math.abs(l) < 1e-6 ? Math.log(x) : (Math.pow(x, l) - 1) / l;
    const bestL = (X, f) => { let best = [-1e18, 1]; for (let l = -2; l <= 2.0001; l += 0.02) { const y = X.map(x => f(x, l)), n = y.length, m = y.reduce((a, b) => a + b, 0) / n, va = y.reduce((a, b) => a + (b - m) ** 2, 0) / n; const ll = -n / 2 * Math.log(va) + (l - 1) * X.reduce((a, x) => a + Math.log(x), 0); if (ll > best[0]) best = [ll, l]; } return best[1]; };
    const draw = v => {
      const X = E.map((e, i) => U[i] < v.z ? 0 : Math.round(5000 * Math.exp(v.s * e)) / 1000);
      let Y = null, lam = null, msg = '';
      if (v.tf === 'none') Y = X;
      else if (v.tf === 'log') { if (v.z > 0) msg = L('log(0) tanımsız: sıfır harcamalı müşteriler −∞ olur. log(1 + x) ya da Yeo-Johnson kullan.', 'log(0) is undefined: customers with zero spending become −∞. Use log(1 + x) or Yeo-Johnson.'); else Y = X.map(Math.log); }
      else if (v.tf === 'log1p') Y = X.map(x => Math.log1p(x));
      else if (v.tf === 'sqrt') Y = X.map(Math.sqrt);
      else if (v.tf === 'bc') { if (v.z > 0) msg = L('Box-Cox sadece pozitif değerlerle çalışır; sıfırlar yüzünden uygulanamıyor. Yeo-Johnson sıfır ve negatif değerleri de kabul eder.', 'Box-Cox only works on positive values; it cannot be applied because of the zeros. Yeo-Johnson accepts zeros and negative values too.'); else { lam = bestL(X, bc); Y = X.map(x => bc(x, lam)); } }
      else if (v.tf === 'yj') { const X1 = X.map(x => x + 1); lam = bestL(X1, bc); Y = X1.map(x => bc(x, lam)); }
      else { const idx = X.map((x, i) => [x, i]).sort((a, b) => a[0] - b[0]); Y = new Array(N); idx.forEach(([, i], r) => Y[i] = invPhi((r + 0.5) / N)); }
      const g = q('g');
      if (!Y) { g.setAttribute('viewBox', '0 0 600 120'); g.style.height = '120px'; g.innerHTML = `<text x="300" y="64" text-anchor="middle" font-size="14" style="fill:#e0115f">${msg}</text>`; q('kp').innerHTML = ''; q('t').innerHTML = msg; return; }
      const lo = Math.min(...Y), hi = Math.max(...Y), B = 40, cnt = new Array(B).fill(0); Y.forEach(y => cnt[Math.min(B - 1, Math.floor((y - lo) / (hi - lo + 1e-12) * B))]++);
      const f = frame(g, { x0: lo, x1: hi, y0: 0, y1: Math.max(...cnt) * 1.1, h: 260, tf: x => fmt(x, Math.abs(hi - lo) < 10 ? 1 : 0), yf: y => fmt(y, 0), xl: v.tf === 'none' ? L('harcama (bin TL)', 'spending (thousand TL)') : L('dönüştürülmüş değer', 'transformed value') });
      let s = f.ax; cnt.forEach((c, k) => { const x0 = lo + k * (hi - lo) / B; s += `<rect x="${f.X(x0)}" y="${f.Y(c)}" width="${Math.max(1, f.X(x0 + (hi - lo) / B) - f.X(x0) - 1)}" height="${f.Y(0) - f.Y(c)}" fill="#1c7ed6" opacity=".8"/>`; });
      g.innerHTML = s;
      const sk = skew(Y), sx = skew(X), tile = (c, a, b) => `<div class="${c}"><b>${a}</b><span>${b}</span></div>`;
      q('kp').innerHTML = tile('', fmt(sx, 2), L('ham verinin çarpıklığı', 'skewness of the raw data')) + tile(Math.abs(sk) < 0.3 ? 'a' : Math.abs(sk) > 1 ? 'x' : '', fmt(sk, 2), L('dönüşümden sonra çarpıklık', 'skewness after the transform')) + (lam !== null ? tile('', fmt(lam, 2), L('bulunan λ (0 = log, 0,5 = √, 1 = dönüşüm yok)', 'λ found (0 = log, 0.5 = √, 1 = no transform)')) : '');
      q('t').innerHTML = v.tf === 'none' ? L('Uzun sağ kuyruk: ortalama median\'dan büyük, birkaç müşteri ölçeği belirliyor. Lineer modeller ve mesafe tabanlı modeller bu kuyruktan çok etkilenir.', 'A long right tail: the mean is larger than the median and a few customers set the scale. Linear and distance-based models are strongly affected by this tail.')
        : v.tf === 'qt' ? L('Quantile dönüşümü sadece sıralamayı kullanır: sonuç her zaman tam bir normal dağılım. Aykırı değerler de kuyruğa yerleşir. Ama değerler arasındaki mesafeler kaybolur ve train dışındaki uç değerler sınıra yapışır.', 'The quantile transform uses only the ranks: the result is always an exact normal distribution, and outliers settle into the tail. But the distances between values are lost, and extremes outside the training range stick to the boundary.')
        : v.z > 0 && (v.tf === 'log1p' || v.tf === 'yj') ? L('Sıfırlar ayrı bir tepe olarak kalıyor: hiçbir dönüşüm bir kütleyi dağıtamaz. Sıfır olup olmamayı ayrı bir 0/1 feature olarak eklemek çoğu zaman daha iyi çalışır.', 'The zeros stay as a separate spike: no transform can spread out a point mass. Adding "is zero" as a separate 0/1 feature often works better.')
        : lam !== null ? L(`Box-Cox / Yeo-Johnson, veriyi en çok normale benzeten λ'yı maximum likelihood ile seçiyor: λ = ${fmt(lam, 2)}. Lognormal veri için λ ≈ 0, yani log bulunur.`, `Box-Cox / Yeo-Johnson pick the λ that makes the data most normal by maximum likelihood: λ = ${fmt(lam, 2)}. For lognormal data λ ≈ 0, which is the log.`)
        : v.tf === 'sqrt' ? L('Karekök log\'dan daha yumuşak: çarpıklığı azaltıyor ama tamamen gidermiyor. Sayım verisi (count) için sık kullanılır.', 'The square root is gentler than the log: it reduces the skew but doesn\'t remove it. Common for count data.')
        : L('Log, çarpımsal farkları toplamsal farka çevirir: 1.000 ile 2.000 arasındaki fark, 10.000 ile 20.000 arasındaki farkla aynı olur. Lognormal veri log ile tam simetrik hale gelir.', 'The log turns multiplicative differences into additive ones: the gap between 1,000 and 2,000 becomes the same as between 10,000 and 20,000. Lognormal data becomes exactly symmetric under the log.');
    };
    wire(el.querySelector('.ctl'), C, p, draw);
  }
};

SIMS.encodelab = {
  get title() { return L('Target encoding: smoothing ve sızıntı', 'Target encoding: smoothing and leakage'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const C = [
      { id: 'm', label: L('smoothing gücü m (kaç "sanal" işlemle global orana çekilsin)', 'smoothing strength m (how many "virtual" transactions pull toward the global rate)'), min: 0, max: 200, step: 5, val: 0, f: x => fmt(x, 0) },
      { id: 'oof', label: L('train satırları için encoding', 'encoding for training rows'), opts: [['in', L('aynı satırlardan (in-sample)', 'from the same rows (in-sample)')], ['oof', L('out-of-fold (5-fold)', 'out-of-fold (5-fold)')]], val: 'in' }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('300 üye işyeri, her birinin gerçek bir fraud oranı var (ortalama %3). İşyerlerinin çoğu küçük (birkaç işlem), birkaçı çok büyük. "İşyeri" kategorisini target encoding ile sayıya çeviriyoruz: işyerinin train setindeki fraud oranı. Sol grafik: her nokta bir işyeri, yatay eksen gerçek oran, dikey eksen encoding; nokta büyüklüğü işlem sayısı. Sağdaki kutucuklar, sadece bu encoding\'i skor olarak kullanan bir modelin train ve test AUC\'sini gösteriyor.', '300 merchants, each with a true fraud rate (3% on average). Most merchants are small (a few transactions), a few are very large. We turn the "merchant" category into a number with target encoding: the merchant\'s fraud rate in the training set. Left chart: each dot is a merchant, x is the true rate, y the encoding; dot size is the transaction count. The tiles show the train and test AUC of a model that uses only this encoding as its score.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div class="btns"><button class="p" data-k="nw">${L('Yeni veri', 'New data')}</button></div>
<svg class="ch" data-k="g"></svg><div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), J = 300;
    let M, TR, TE;
    const gen = () => { M = []; TR = []; TE = []; for (let j = 0; j < J; j++) { const n = Math.max(1, Math.round(Math.exp(1.2 + 1.5 * randn()))), pr = Math.min(0.6, Math.exp(Math.log(0.025) + 0.8 * randn())); M.push({ n: Math.min(n, 3000), p: pr }); for (let i = 0; i < Math.min(n, 3000); i++) TR.push([j, Math.random() < pr ? 1 : 0, Math.floor(Math.random() * 5)]); const nt = Math.max(1, Math.round(Math.min(n, 3000) / 2)); for (let i = 0; i < nt; i++) TE.push([j, Math.random() < pr ? 1 : 0]); } };
    gen();
    const auc = (s, y) => { const idx = s.map((v, i) => i).sort((a, b) => s[a] - s[b]); let r = 0, pos = 0, i = 0, rank = 0; while (i < idx.length) { let j = i; while (j + 1 < idx.length && s[idx[j + 1]] === s[idx[i]]) j++; const avg = (rank + 1 + rank + (j - i + 1)) / 2; for (let k = i; k <= j; k++) if (y[idx[k]]) { r += avg; pos++; } rank += j - i + 1; i = j + 1; } const neg = y.length - pos; return (r - pos * (pos + 1) / 2) / (pos * neg); };
    const draw = v => {
      const gS = TR.reduce((a, r) => a + r[1], 0), gN = TR.length, glob = gS / gN;
      const S = new Array(J).fill(0), Nn = new Array(J).fill(0); TR.forEach(r => { S[r[0]] += r[1]; Nn[r[0]]++; });
      const enc = j => (S[j] + v.m * glob) / (Nn[j] + v.m || 1);
      // out-of-fold: per fold stats
      const SF = [...Array(5)].map(() => new Array(J).fill(0)), NF = [...Array(5)].map(() => new Array(J).fill(0)); TR.forEach(r => { SF[r[2]][r[0]] += r[1]; NF[r[2]][r[0]]++; });
      const encOOF = (j, f) => { const s = S[j] - SF[f][j], n = Nn[j] - NF[f][j]; return n + v.m > 0 ? (s + v.m * glob) / (n + v.m) : glob; };
      const trS = TR.map(r => v.oof === 'oof' ? encOOF(r[0], r[2]) : enc(r[0])), trY = TR.map(r => r[1]);
      const teS = TE.map(r => enc(r[0])), teY = TE.map(r => r[1]);
      const aTr = auc(trS, trY), aTe = auc(teS, teY), aTrue = auc(TE.map(r => M[r[0]].p), teY);
      const ymax = Math.min(1, Math.max(0.2, ...M.map((_, j) => enc(j))) * 1.05), xmax = Math.max(...M.map(m => m.p)) * 1.05;
      const g = q('g'), f = frame(g, { x0: 0, x1: xmax, y0: 0, y1: ymax, h: 320, tf: x => pct(x, 0), yf: y => pct(y, 0), xl: L('gerçek fraud oranı', 'true fraud rate'), yl: L('target encoding', 'target encoding') });
      let s = f.ax + `<line x1="${f.X(0)}" y1="${f.Y(0)}" x2="${f.X(Math.min(xmax, ymax))}" y2="${f.Y(Math.min(xmax, ymax))}" stroke="#e0115f" stroke-dasharray="4 3"/><line x1="${f.X(0)}" x2="${f.X(xmax)}" y1="${f.Y(glob)}" y2="${f.Y(glob)}" stroke="#7048e8" stroke-dasharray="2 3"/>`;
      M.forEach((m, j) => { s += `<circle cx="${f.X(m.p).toFixed(1)}" cy="${f.Y(Math.min(ymax, enc(j))).toFixed(1)}" r="${(2 + 1.4 * Math.log10(1 + Nn[j]) * 2).toFixed(1)}" fill="#1c7ed6" opacity=".35"/>`; });
      s += `<text x="${f.X(xmax)}" y="${f.Y(glob) - 5}" text-anchor="end" font-size="11" style="fill:#7048e8">${L('global oran', 'global rate')} ${pct(glob, 1)}</text>`;
      g.innerHTML = s;
      let err = 0, w = 0; M.forEach((m, j) => { err += Nn[j] ? 0 : 0; }); let se = 0; M.forEach((m, j) => { se += (enc(j) - m.p) ** 2; }); const rmse = Math.sqrt(se / J);
      const tile = (c, a, b) => `<div class="${c}"><b>${a}</b><span>${b}</span></div>`;
      q('kp').innerHTML = tile('', fmt(aTr, 3), L('train AUC', 'train AUC')) + tile(aTr - aTe > 0.03 ? 'x' : 'a', fmt(aTe, 3), L('test AUC', 'test AUC')) + tile('', fmt(aTrue, 3), L('gerçek oranları bilseydik (tavan)', 'if we knew the true rates (ceiling)')) + tile('', pct(rmse, 1), L('encoding hatası (RMSE, işyeri başına)', 'encoding error (RMSE per merchant)'));
      q('t').innerHTML = v.oof === 'in' && v.m === 0 ? L(`Smoothing yok, in-sample: tek işlemli bir işyerinde o işlem fraud ise encoding %100, değilse %0. Encoding, satırın <b>kendi etiketini</b> içeriyor. Train AUC ${fmt(aTr, 3)} ama test ${fmt(aTe, 3)}: model ezberledi. Noktaların dikeyde ne kadar dağıldığına bak: küçük işyerleri 0 ya da çok yüksek.`, `No smoothing, in-sample: for a merchant with a single transaction the encoding is 100% if that transaction is fraud and 0% otherwise. The encoding contains the row's <b>own label</b>. Train AUC ${fmt(aTr, 3)} but test ${fmt(aTe, 3)}: the model memorized. Look how far the dots spread vertically: small merchants sit at 0 or very high.`)
        : v.oof === 'in' ? L(`Smoothing küçük işyerlerini global orana (mor çizgi) çekiyor, gürültü azalıyor. Ama train satırlarının encoding'i hâlâ kendi etiketlerini içeriyor: train AUC (${fmt(aTr, 3)}) testten (${fmt(aTe, 3)}) iyimser. Out-of-fold'a geç.`, `Smoothing pulls small merchants toward the global rate (purple line) and reduces the noise. But the training rows' encoding still contains their own labels: train AUC (${fmt(aTr, 3)}) is more optimistic than test (${fmt(aTe, 3)}). Switch to out-of-fold.`)
        : L(`Out-of-fold: her train satırının encoding'i, o satırı içermeyen 4 fold'dan hesaplanıyor. Train AUC (${fmt(aTr, 3)}) artık testi (${fmt(aTe, 3)}) dürüstçe yansıtıyor, ve model ezberlenmiş bir sinyale güvenmeyi öğrenmiyor. m'yi 20-50 civarında dene: encoding hatası en aza iniyor.`, `Out-of-fold: each training row's encoding comes from the 4 folds that don't contain it. Train AUC (${fmt(aTr, 3)}) now honestly reflects test (${fmt(aTe, 3)}), and the model doesn't learn to trust a memorized signal. Try m around 20-50: the encoding error is lowest there.`);
    };
    const w = wire(el.querySelector('.ctl'), C, p, draw);
    q('nw').addEventListener('click', () => { gen(); draw(w.read()); });
  }
};

SIMS.selbias = {
  get title() { return L('Feature selection CV\'nin dışında: gürültüden %90 doğruluk', 'Feature selection outside CV: 90% accuracy from noise'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const C = [
      { id: 'p', label: L('feature sayısı (hepsi saf gürültü)', 'number of features (all pure noise)'), min: 100, max: 3000, step: 100, val: 1000, f: x => fmt(x, 0) },
      { id: 'k', label: L('seçilen feature sayısı (hedefle en çok korele olanlar)', 'features selected (most correlated with the target)'), min: 1, max: 100, step: 1, val: 20, f: x => fmt(x, 0) },
      { id: 's', label: L('gerçek sinyal: ilk 5 feature\'ın hedefle ilişki gücü', 'real signal: how strongly the first 5 features relate to the target'), min: 0, max: 1.5, step: 0.1, val: 0, f: x => fmt(x, 1) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('60 müşteri, binlerce feature. Hedef (0/1) rastgele; sinyal gücü 0\'da hiçbir feature\'ın hedefle gerçek bir ilişkisi yok, yani dürüst bir doğruluk %50 civarında olmalı. İki analist aynı işi yapıyor: hedefle en korele k feature\'ı seç, basit bir sınıflandırıcıyla (nearest centroid) 5-fold CV doğruluğunu ölç. <b>Analist A</b> seçimi bütün veride yapıp sonra CV\'ye sokuyor. <b>Analist B</b> seçimi her fold\'un içinde, sadece o fold\'un train kısmında yapıyor. Her deneme 12 kez tekrarlanıyor.', '60 customers, thousands of features. The target (0/1) is random; at signal strength 0 no feature has any real relationship with the target, so an honest accuracy should be around 50%. Two analysts do the same job: pick the k features most correlated with the target, and measure 5-fold CV accuracy with a simple classifier (nearest centroid). <b>Analyst A</b> selects on all the data, then runs CV. <b>Analyst B</b> selects inside each fold, using only that fold\'s training part. Each experiment is repeated 12 times.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div class="btns"><button class="p" data-k="nw">${L('12 yeni deneme', '12 new experiments')}</button></div>
<svg class="ch" data-k="g"></svg><div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), N = 60, R = 12, K = 5;
    let seed = 0;
    const run = v => {
      const accA = [], accB = [], accT = [];
      for (let r = 0; r < R; r++) {
        const y = Array.from({ length: N }, (_, i) => i % 2), X = Array.from({ length: N }, (_, i) => { const row = new Float64Array(v.p); for (let j = 0; j < v.p; j++) row[j] = randn() + (j < 5 ? v.s * (y[i] - 0.5) : 0); return row; });
        const Xt = Array.from({ length: 100 }, (_, i) => { const row = new Float64Array(v.p); for (let j = 0; j < v.p; j++) row[j] = randn() + (j < 5 ? v.s * ((i % 2) - 0.5) : 0); return row; });
        const fold = Array.from({ length: N }, (_, i) => i % K).sort(() => Math.random() - 0.5);
        const topk = rows => { const n = rows.length, s = new Float64Array(v.p); let my = 0; rows.forEach(i => my += y[i]); my /= n; for (let j = 0; j < v.p; j++) { let mx = 0; rows.forEach(i => mx += X[i][j]); mx /= n; let c = 0, vx = 0; rows.forEach(i => { const d = X[i][j] - mx; c += d * (y[i] - my); vx += d * d; }); s[j] = Math.abs(c) / Math.sqrt(vx + 1e-12); } return [...s.keys()].sort((a, b) => s[b] - s[a]).slice(0, v.k); };
        const centroid = (rows, F) => [0, 1].map(c => F.map(j => { let a = 0, n = 0; rows.forEach(i => { if (y[i] === c) { a += X[i][j]; n++; } }); return a / n; }));
        const pred = (x, F, cen) => { let d0 = 0, d1 = 0; F.forEach((j, t) => { d0 += (x[j] - cen[0][t]) ** 2; d1 += (x[j] - cen[1][t]) ** 2; }); return d1 < d0 ? 1 : 0; };
        const all = [...Array(N).keys()], Fall = topk(all);
        let cA = 0, cB = 0;
        for (let f = 0; f < K; f++) { const tr = all.filter(i => fold[i] !== f), te = all.filter(i => fold[i] === f);
          const cenA = centroid(tr, Fall); te.forEach(i => cA += pred(X[i], Fall, cenA) === y[i] ? 1 : 0);
          const Fb = topk(tr), cenB = centroid(tr, Fb); te.forEach(i => cB += pred(X[i], Fb, cenB) === y[i] ? 1 : 0); }
        const cenT = centroid(all, Fall); let cT = 0; Xt.forEach((x, i) => cT += pred(x, Fall, cenT) === i % 2 ? 1 : 0);
        accA.push(cA / N); accB.push(cB / N); accT.push(cT / Xt.length);
      }
      return { accA, accB, accT };
    };
    let res = null, key = '', timer = null;
    const draw = v => { clearTimeout(timer); if (!res) return draw2(v); q('t').innerHTML = L('hesaplanıyor…', 'computing…'); timer = setTimeout(() => draw2(v), 150); };
    const draw2 = v => {
      const k2 = v.p + '_' + v.k + '_' + v.s + '_' + seed; if (k2 !== key) { res = run(v); key = k2; }
      const rows = [[L('A: seçim CV dışında (CV skoru)', 'A: selection outside CV (CV score)'), res.accA, '#e0115f'], [L('B: seçim CV içinde (CV skoru)', 'B: selection inside CV (CV score)'), res.accB, '#0a9f6e'], [L('A\'nın modeli yeni 100 müşteride', 'A\'s model on 100 new customers'), res.accT, '#868e96']];
      const g = q('g'), W = Math.max(300, g.clientWidth || 600), H = 220, Lm = 210, X0 = x => Lm + x * (W - Lm - 16), rh = (H - 30) / 3;
      g.setAttribute('viewBox', `0 0 ${W} ${H}`); g.style.height = H + 'px';
      let s = '';
      [0, 0.25, 0.5, 0.75, 1].forEach(t => s += `<line x1="${X0(t)}" x2="${X0(t)}" y1="6" y2="${H - 22}" stroke="var(--line)"/><text x="${X0(t)}" y="${H - 6}" text-anchor="middle" font-size="11" style="fill:var(--mute)">${pct(t, 0)}</text>`);
      s += `<line x1="${X0(0.5)}" x2="${X0(0.5)}" y1="6" y2="${H - 22}" stroke="var(--ink)" stroke-dasharray="4 3"/>`;
      rows.forEach(([n, a, c], r) => { const y0 = 10 + r * rh + rh / 2; s += `<text x="${Lm - 8}" y="${y0 + 4}" text-anchor="end" font-size="12" style="fill:var(--ink)">${n}</text>`; a.forEach(x => s += `<circle cx="${X0(x) + (Math.random() - 0.5) * 3}" cy="${y0 + (Math.random() - 0.5) * (rh - 14)}" r="3.5" fill="${c}" opacity=".7"/>`); const m = a.reduce((x, y) => x + y, 0) / a.length; s += `<line x1="${X0(m)}" x2="${X0(m)}" y1="${y0 - rh / 2 + 4}" y2="${y0 + rh / 2 - 4}" stroke="${c}" stroke-width="3"/>`; });
      g.innerHTML = s;
      const m = a => a.reduce((x, y) => x + y, 0) / a.length, tile = (c, a, b) => `<div class="${c}"><b>${a}</b><span>${b}</span></div>`;
      const mA = m(res.accA), mB = m(res.accB), mT = m(res.accT);
      q('kp').innerHTML = tile(mA - mT > 0.1 ? 'x' : '', pct(mA, 0), L('A\'nın raporladığı CV doğruluğu', 'CV accuracy reported by A')) + tile('a', pct(mB, 0), L('B\'nin raporladığı CV doğruluğu', 'CV accuracy reported by B')) + tile('', pct(mT, 0), L('gerçekte (yeni müşterilerde)', 'in reality (on new customers)'));
      q('t').innerHTML = v.s === 0 ? L(`Hiçbir feature'da sinyal yok, ama A %${fmt(100 * mA, 0)} doğruluk raporluyor. ${v.p} gürültü feature'ı arasında, bu 60 müşterinin etiketiyle şans eseri korele olan ${v.k} tanesi her zaman bulunur. Seçim bütün veride yapıldığı için CV'nin test fold'ları da seçimi etkiledi: test fold'u artık "görülmemiş" değil. B aynı işi her fold'un içinde yapıyor ve dürüst %50 civarını buluyor; A'nın modeli de yeni müşterilerde %50'ye düşüyor.`, `No feature carries any signal, yet A reports ${pct(mA, 0)} accuracy. Among ${v.p} noise features, ${v.k} that happen to correlate with these 60 customers' labels can always be found. Because the selection used all the data, the CV test folds influenced the selection too: the test fold is no longer "unseen". B does the same work inside each fold and finds the honest ~50%; A's model also falls to 50% on new customers.`)
        : L(`Şimdi ilk 5 feature gerçekten bilgi taşıyor. B'nin CV tahmini (%${fmt(100 * mB, 0)}) yeni müşterilerdeki gerçek performansa (%${fmt(100 * mT, 0)}) yakın; A ise hâlâ iyimser (%${fmt(100 * mA, 0)}). Feature sayısını azaltınca A'nın yanılgısı küçülür: aranacak gürültü azalır.`, `Now the first 5 features really carry information. B's CV estimate (${pct(mB, 0)}) is close to the real performance on new customers (${pct(mT, 0)}); A is still optimistic (${pct(mA, 0)}). Lower the number of features and A's error shrinks: there is less noise to search through.`);
    };
    const w = wire(el.querySelector('.ctl'), C, p, draw);
    q('nw').addEventListener('click', () => { seed++; draw(w.read()); });
  }
};

SIMS.imblab = {
  get title() { return L('Dengesiz veri: resampling, class weight ve threshold', 'Imbalanced data: resampling, class weights and the threshold'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const C = [
      { id: 'r', label: L('azınlık sınıfın oranı (fraud)', 'share of the minority class (fraud)'), min: 0.01, max: 0.5, step: 0.01, val: 0.03, f: x => pct(x, 0) },
      { id: 'm', label: L('yöntem', 'method'), opts: [['none', L('hiçbir şey (threshold 0,5)', 'nothing (threshold 0.5)')], ['thr', L('hiçbir şey + threshold\'u F1\'e göre seç', 'nothing + pick the threshold by F1')], ['cw', L('class weight (balanced)', 'class weight (balanced)')], ['under', L('random undersampling (1:1)', 'random undersampling (1:1)')], ['over', L('random oversampling (1:1)', 'random oversampling (1:1)')], ['smote', 'SMOTE (1:1)']], val: 'none' }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('3.000 işlem, iki feature. Kırmızılar fraud, griler normal. Lojistik regression eğitiliyor ve siyah çizgi modelin "fraud" dediği bölgenin sınırı. Kutucuklar ayrı bir 3.000 işlemlik test setinden. Son kutucuk, modelin ortalama fraud olasılığını gerçek fraud oranıyla karşılaştırıyor (kalibrasyon).', '3,000 transactions, two features. Red is fraud, grey is normal. A logistic regression is trained, and the black line is the boundary of the region the model calls "fraud". The tiles come from a separate test set of 3,000 transactions. The last tile compares the model\'s average fraud probability with the true fraud rate (calibration).')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div class="btns"><button class="p" data-k="nw">${L('Yeni veri', 'New data')}</button></div>
<svg class="ch" data-k="g"></svg><div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), N = 3000;
    let U1, U2, key = '', D = null;
    const mk = r => { const a = []; for (let i = 0; i < N; i++) { const y = Math.random() < r ? 1 : 0; a.push(y ? [1.7 + 0.8 * randn(), 1.2 + 0.8 * randn(), 1] : [randn(), randn(), 0]); } return a; };
    const fit = (P, W) => { let b = [0, 0, 0]; for (let it = 0; it < 25; it++) { const g = [0, 0, 0], H = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; P.forEach((d, i) => { const x = [1, d[0], d[1]], z = b[0] + b[1] * d[0] + b[2] * d[1], pr = 1 / (1 + Math.exp(-z)), w = W ? W[i] : 1, r = w * (d[2] - pr), s = w * pr * (1 - pr); for (let a = 0; a < 3; a++) { g[a] += r * x[a]; for (let c = 0; c < 3; c++) H[a][c] += s * x[a] * x[c]; } }); for (let a = 0; a < 3; a++) H[a][a] += 1e-6;
        // solve H d = g (3x3)
        const M = H.map((row, i) => row.concat([g[i]])); for (let i = 0; i < 3; i++) { let piv = i; for (let k = i + 1; k < 3; k++) if (Math.abs(M[k][i]) > Math.abs(M[piv][i])) piv = k; [M[i], M[piv]] = [M[piv], M[i]]; for (let k = 0; k < 3; k++) if (k !== i) { const f = M[k][i] / M[i][i]; for (let c = i; c < 4; c++) M[k][c] -= f * M[i][c]; } } const dlt = M.map((row, i) => row[3] / row[i]); b = b.map((v, i) => v + dlt[i]); if (Math.hypot(...dlt) < 1e-7) break; } return b; };
    const prob = (b, d) => 1 / (1 + Math.exp(-(b[0] + b[1] * d[0] + b[2] * d[1])));
    const smote = (min, n) => { const out = []; for (let t = 0; t < n; t++) { const a = min[Math.floor(Math.random() * min.length)], nn = min.map(m => [(m[0] - a[0]) ** 2 + (m[1] - a[1]) ** 2, m]).sort((x, y) => x[0] - y[0]).slice(1, 6); const b = nn.length ? nn[Math.floor(Math.random() * nn.length)][1] : a, u = Math.random(); out.push([a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1]), 1, 1]); } return out; };
    const draw = v => {
      if (key !== String(v.r) || !D) { D = { tr: mk(v.r), te: mk(v.r) }; key = String(v.r); }
      const tr = D.tr, te = D.te, pos = tr.filter(d => d[2]), neg = tr.filter(d => !d[2]);
      let P = tr, W = null, extra = [];
      if (v.m === 'cw') { const wp = tr.length / (2 * Math.max(1, pos.length)), wn = tr.length / (2 * neg.length); W = tr.map(d => d[2] ? wp : wn); }
      else if (v.m === 'under') P = pos.concat(neg.slice().sort(() => Math.random() - 0.5).slice(0, pos.length));
      else if (v.m === 'over') { const add = []; for (let i = 0; i < neg.length - pos.length; i++) add.push(pos[Math.floor(Math.random() * pos.length)]); P = tr.concat(add); }
      else if (v.m === 'smote') { extra = smote(pos, neg.length - pos.length); P = tr.concat(extra); }
      const b = fit(P, W);
      let thr = 0.5;
      if (v.m === 'thr') { let best = -1; for (let t = 0.02; t < 0.98; t += 0.01) { let tp = 0, fp = 0, fn = 0; tr.forEach(d => { const yh = prob(b, d) >= t; if (yh && d[2]) tp++; else if (yh) fp++; else if (d[2]) fn++; }); const f1 = tp ? 2 * tp / (2 * tp + fp + fn) : 0; if (f1 > best) { best = f1; thr = t; } } }
      let tp = 0, fp = 0, fn = 0, tn = 0, ps = 0; te.forEach(d => { const pr = prob(b, d); ps += pr; const yh = pr >= thr; if (yh && d[2]) tp++; else if (yh) fp++; else if (d[2]) fn++; else tn++; });
      const prec = tp + fp ? tp / (tp + fp) : 0, rec = tp + fn ? tp / (tp + fn) : 0, f1 = tp ? 2 * tp / (2 * tp + fp + fn) : 0, acc = (tp + tn) / te.length, rate = te.filter(d => d[2]).length / te.length, mp = ps / te.length;
      const g = q('g'), f = frame(g, { x0: -3.5, x1: 5, y0: -3.5, y1: 4.5, h: 330, l: 36, tf: x => fmt(x, 0), xl: 'x₁', yl: 'x₂' });
      let s = f.ax;
      neg.forEach(d => s += `<circle cx="${f.X(d[0]).toFixed(1)}" cy="${f.Y(d[1]).toFixed(1)}" r="2" fill="#adb5bd" opacity=".5"/>`);
      if (v.m === 'smote') extra.slice(0, 600).forEach(d => s += `<circle cx="${f.X(d[0]).toFixed(1)}" cy="${f.Y(d[1]).toFixed(1)}" r="2.2" fill="none" stroke="#f08c00" opacity=".7"/>`);
      pos.forEach(d => s += `<circle cx="${f.X(d[0]).toFixed(1)}" cy="${f.Y(d[1]).toFixed(1)}" r="3" fill="#e0115f" opacity=".85"/>`);
      const lt = Math.log(thr / (1 - thr)), yAt = x => (lt - b[0] - b[1] * x) / b[2];
      if (Math.abs(b[2]) > 1e-9) s += `<line x1="${f.X(-3.5)}" y1="${f.Y(Math.max(-30, Math.min(30, yAt(-3.5))))}" x2="${f.X(5)}" y2="${f.Y(Math.max(-30, Math.min(30, yAt(5))))}" stroke="var(--ink)" stroke-width="2.5"/>`;
      g.innerHTML = `<defs><clipPath id="${p}c"><rect x="${f.L}" y="${f.T}" width="${f.W - f.L - f.R}" height="${f.H - f.T - f.B}"/></clipPath></defs>` + s.replace(f.ax, f.ax + `<g clip-path="url(#${p}c)">`) + '</g>';
      const tile = (c, a, bb) => `<div class="${c}"><b>${a}</b><span>${bb}</span></div>`;
      q('kp').innerHTML = tile('', pct(acc, 1), 'accuracy') + tile(prec < 0.3 ? 'x' : '', pct(prec, 0), 'precision') + tile(rec < 0.3 ? 'x' : '', pct(rec, 0), 'recall') + tile('', fmt(f1, 2), 'F1') + tile(Math.abs(mp - rate) / rate > 0.5 ? 'x' : 'a', `${pct(mp, 1)} / ${pct(rate, 1)}`, L('ortalama olasılık / gerçek oran', 'mean probability / true rate'));
      const T = {
        none: L(`Accuracy %${fmt(100 * acc, 1)} ama recall %${fmt(100 * rec, 0)}: model fraud'ların çoğunu kaçırıyor. Herkese "normal" deseydi accuracy yine %${fmt(100 * (1 - rate), 1)} olurdu. Olasılıklar ise doğru kalibre: ortalama olasılık gerçek orana eşit. Sorun model değil, 0,5 threshold'u.`, `Accuracy ${pct(acc, 1)} but recall ${pct(rec, 0)}: the model misses most fraud. Saying "normal" to everyone would also give ${pct(1 - rate, 1)} accuracy. The probabilities, though, are well calibrated: the mean probability equals the true rate. The problem is not the model, it is the 0.5 threshold.`),
        thr: L(`Aynı model, sadece threshold ${fmt(thr, 2)}'ye indi: recall %${fmt(100 * rec, 0)}, precision %${fmt(100 * prec, 0)}. Hiç veri değiştirmeden ve olasılıkları bozmadan, resampling yöntemleriyle benzer bir sonuç.`, `The same model, only the threshold moved down to ${fmt(thr, 2)}: recall ${pct(rec, 0)}, precision ${pct(prec, 0)}. A result similar to the resampling methods, without touching the data and without distorting the probabilities.`),
        cw: L(`Class weight, her fraud'a ~${fmt(tr.length / (2 * Math.max(1, pos.length)), 0)} kat ağırlık veriyor. Sınır normal bölgeye doğru kaydı: recall arttı, precision düştü. Ama ortalama olasılık %${fmt(100 * mp, 1)}, gerçek oran %${fmt(100 * rate, 1)}: model fraud'u gerçekte olduğundan çok daha sık sanıyor. Olasılık gerekiyorsa düzeltme şart.`, `Class weight gives each fraud ~${fmt(tr.length / (2 * Math.max(1, pos.length)), 0)}× weight. The boundary moved into the normal region: recall up, precision down. But the mean probability is ${pct(mp, 1)} against a true rate of ${pct(rate, 1)}: the model thinks fraud is far more common than it really is. If you need probabilities, correct them.`),
        under: L(`Undersampling, normal işlemlerin çoğunu attı (eğitimde ${pos.length} + ${pos.length} işlem kaldı). Sınır class weight ile benzer yere kaydı, ama model çok daha az veriyle eğitildi: "Yeni veri"ye basınca sınırın ne kadar oynadığına bak. Olasılıklar yine şişik.`, `Undersampling threw most normal transactions away (${pos.length} + ${pos.length} left for training). The boundary moved to about the same place as with class weights, but the model trained on far less data: press "New data" and watch how much the boundary jumps. The probabilities are inflated again.`),
        over: L('Oversampling, fraud\'ları kopyalayarak çoğalttı. Lojistik regression için sonuç class weight ile neredeyse aynı (bir örneği 30 kez kopyalamak, ona 30 kat ağırlık vermekle aynı şey). Esnek modellerde (derin ağaçlar) kopyalar ezberlenir ve overfit olur.', 'Oversampling multiplied the fraud cases by copying them. For logistic regression the result is almost the same as class weights (copying an example 30 times is the same as giving it 30× weight). In flexible models (deep trees) the copies get memorized and the model overfits.'),
        smote: L('SMOTE, her fraud ile ona en yakın fraud\'lar arasındaki doğru üzerinde sentetik noktalar üretiyor (turuncu halkalar). Kopyalamaktan daha çeşitli, ama azınlık sınıfın dışbükey alanını dolduruyor: gerçek fraud\'ların gürültüsünü ve aykırılarını da çoğaltabilir. Doğrusal bir modelde sonuç yine class weight\'a yakın.', 'SMOTE generates synthetic points on the line between each fraud and its nearest fraud neighbours (orange rings). More varied than copying, but it fills in the convex region of the minority class: it can also multiply the noise and outliers among real frauds. With a linear model the result is again close to class weights.') };
      q('t').innerHTML = T[v.m];
    };
    const w = wire(el.querySelector('.ctl'), C, p, draw);
    q('nw').addEventListener('click', () => { D = null; draw(w.read()); });
  }
};

SIMS.leaklab = {
  get title() { return L('Aynı müşteri hem train\'de hem test\'te: group leakage', 'The same customer in train and test: group leakage'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const C = [
      { id: 'm', label: L('müşteri başına kayıt sayısı (aylık snapshot)', 'records per customer (monthly snapshots)'), min: 1, max: 15, step: 1, val: 10, f: x => fmt(x, 0) },
      { id: 's', label: L('feature\'ların hedefle gerçek ilişkisi', 'real relationship between the features and the target'), min: 0, max: 2, step: 0.1, val: 0.8, f: x => fmt(x, 1) },
      { id: 'k', label: L('kNN\'de komşu sayısı k', 'neighbours k in kNN'), min: 1, max: 25, step: 2, val: 5, f: x => fmt(x, 0) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('200 müşteri, her birinin birkaç aylık kaydı var. Hedef müşteri düzeyinde (örneğin "1 yıl içinde temerrüde düştü mü") ve bir müşterinin bütün kayıtlarında aynı. Kayıtlar arasında küçük farklar var, ama aynı müşterinin kayıtları feature uzayında birbirine çok yakın (limit, hesap yaşı gibi değişmeyen özellikler). Bir kNN modeli üç şekilde değerlendiriliyor: kayıtları rastgele 5 fold\'a bölen CV, müşterileri bölen <b>GroupKFold</b>, ve modelin hiç görmediği 200 yeni müşteri (canlıdaki gerçek performans).', '200 customers, each with several monthly records. The target is at customer level (say, "defaulted within a year") and is the same in all of a customer\'s records. Records differ slightly, but the same customer\'s records sit very close together in feature space (stable attributes such as limit and account age). A kNN model is evaluated three ways: CV that splits records randomly into 5 folds, <b>GroupKFold</b> that splits customers, and 200 brand-new customers the model never saw (the real performance in production).')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div class="btns"><button class="p" data-k="nw">${L('Yeni veri', 'New data')}</button></div>
<svg class="ch" data-k="g"></svg><div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), NC = 200;
    let base = null;
    const mkCust = s => { const z = randn(), y = z * s + randn() > 0 ? 1 : 0; return { z, f1: 2 * randn(), f2: 2 * randn(), y }; };
    const gen = () => { base = { a: Array.from({ length: NC }, () => [randn(), randn(), randn(), randn()]), b: Array.from({ length: NC }, () => [randn(), randn(), randn(), randn()]), e: Array.from({ length: 2 * NC * 20 }, () => [randn(), randn(), randn()]), sh: Array.from({ length: NC * 20 }, () => Math.random()) }; };
    gen();
    const draw = v => {
      const cust = (arr) => arr.map(r => ({ z: r[0], f1: 2 * r[1], f2: 2 * r[2], y: r[0] * v.s + r[3] > 0 ? 1 : 0 }));
      const A = cust(base.a), B = cust(base.b);
      const recs = (cs, off) => { const out = []; cs.forEach((c, i) => { for (let t = 0; t < v.m; t++) { const e = base.e[off + i * 20 + t]; out.push({ x: [c.z + 0.6 * e[0], c.f1 + 0.15 * e[1], c.f2 + 0.15 * e[2]], y: c.y, g: i }); } }); return out; };
      const R = recs(A, 0), T = recs(B, NC * 20);
      const knnAcc = (tr, te) => { const n = tr.length, X0_ = new Float64Array(n), X1_ = new Float64Array(n), X2_ = new Float64Array(n), Y_ = new Uint8Array(n); tr.forEach((r, i) => { X0_[i] = r.x[0]; X1_[i] = r.x[1]; X2_[i] = r.x[2]; Y_[i] = r.y; }); const K = Math.min(v.k, n), bd = new Float64Array(K), by = new Uint8Array(K); let ok = 0;
        te.forEach(d => { bd.fill(Infinity); const a0 = d.x[0], a1 = d.x[1], a2 = d.x[2]; for (let i = 0; i < n; i++) { const dd = (X0_[i] - a0) ** 2 + (X1_[i] - a1) ** 2 + (X2_[i] - a2) ** 2; if (dd < bd[K - 1]) { let j = K - 1; while (j > 0 && bd[j - 1] > dd) { bd[j] = bd[j - 1]; by[j] = by[j - 1]; j--; } bd[j] = dd; by[j] = Y_[i]; } } let s = 0; for (let j = 0; j < K; j++) s += by[j]; ok += ((s / K) > 0.5 ? 1 : 0) === d.y ? 1 : 0; }); return ok / te.length; };
      const foldR = R.map((_, i) => Math.floor(base.sh[i % base.sh.length] * 5)), foldG = R.map(r => r.g % 5);
      const cv = fold => { let s = 0, n = 0; for (let f = 0; f < 5; f++) { const tr = R.filter((_, i) => fold[i] !== f), te = R.filter((_, i) => fold[i] === f); if (!te.length) continue; s += knnAcc(tr, te) * te.length; n += te.length; } return s / n; };
      const sub = a => a.length > 600 ? a.filter((_, i) => i % Math.ceil(a.length / 600) === 0) : a;
      const accR = cv(foldR), accG = cv(foldG), accT = knnAcc(R, sub(T));
      const rows = [[L('rastgele K-fold CV (kayıtlar)', 'random K-fold CV (records)'), accR, '#e0115f'], ['GroupKFold CV', accG, '#0a9f6e'], [L('yeni müşteriler (canlı)', 'new customers (production)'), accT, '#868e96']];
      const g = q('g'), W = Math.max(300, g.clientWidth || 600), H = 170, Lm = 210, X0 = x => Lm + x * (W - Lm - 50), rh = (H - 30) / 3;
      g.setAttribute('viewBox', `0 0 ${W} ${H}`); g.style.height = H + 'px';
      let s = '';
      [0, 0.25, 0.5, 0.75, 1].forEach(t => s += `<line x1="${X0(t)}" x2="${X0(t)}" y1="4" y2="${H - 22}" stroke="var(--line)"/><text x="${X0(t)}" y="${H - 6}" text-anchor="middle" font-size="11" style="fill:var(--mute)">${pct(t, 0)}</text>`);
      rows.forEach(([n, a, c], r) => { const y0 = 8 + r * rh; s += `<text x="${Lm - 8}" y="${y0 + rh / 2 + 2}" text-anchor="end" font-size="12" style="fill:var(--ink)">${n}</text><rect x="${X0(0)}" y="${y0 + 4}" width="${X0(a) - X0(0)}" height="${rh - 12}" fill="${c}" rx="3"/><text x="${X0(a) + 6}" y="${y0 + rh / 2 + 2}" font-size="12" style="fill:var(--ink);font-weight:600">${pct(a, 0)}</text>`; });
      g.innerHTML = s;
      const tile = (c, a, b) => `<div class="${c}"><b>${a}</b><span>${b}</span></div>`;
      q('kp').innerHTML = tile(accR - accT > 0.08 ? 'x' : '', pct(accR, 0), L('rastgele CV\'nin raporladığı', 'reported by random CV')) + tile('a', pct(accG, 0), L('GroupKFold\'un raporladığı', 'reported by GroupKFold')) + tile('', pct(accT, 0), L('gerçekte', 'in reality'));
      q('t').innerHTML = v.m === 1 ? L('Müşteri başına tek kayıt var: rastgele CV ile GroupKFold aynı şey, ikisi de gerçeği doğru tahmin ediyor. Kayıt sayısını artır.', 'One record per customer: random CV and GroupKFold are the same thing, and both estimate reality correctly. Raise the number of records.')
        : L(`Rastgele CV'de bir kaydın test fold'unda, aynı müşterinin diğer ${v.m - 1} kaydı büyük ihtimalle train'de. kNN en yakın komşu olarak müşterinin kendi kayıtlarını buluyor ve etiketini kopyalıyor: %${fmt(100 * accR, 0)}. Model müşteriyi tanımayı öğrendi, temerrüdü tahmin etmeyi değil. GroupKFold aynı müşterinin bütün kayıtlarını aynı fold'a koyuyor ve gerçeğe (%${fmt(100 * accT, 0)}) yakın bir sonuç veriyor. k'yı artırmak ezberi azaltır ama sızıntıyı gidermez.`, `In random CV, when a record is in the test fold, the same customer's other ${v.m - 1} records are most likely in train. kNN finds the customer's own records as nearest neighbours and copies the label: ${pct(accR, 0)}. The model learned to recognize the customer, not to predict default. GroupKFold puts all of a customer's records in the same fold and gives a result close to reality (${pct(accT, 0)}). Raising k reduces the memorization but doesn't remove the leak.`);
    };
    let timer = null, first = true; const drawD = v => { clearTimeout(timer); if (first) { first = false; return draw(v); } timer = setTimeout(() => draw(v), 120); };
    const w = wire(el.querySelector('.ctl'), C, p, drawD);
    q('nw').addEventListener('click', () => { gen(); draw(w.read()); });
  }
};

SIMS.mlplab = {
  get title() { return L('Bir gizli katmanlı MLP\'yi canlı eğit', 'Train a one-hidden-layer MLP live'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const C = [
      { id: 'd', label: L('veri', 'data'), opts: [['xor', 'XOR'], ['circ', L('iç içe halkalar', 'nested rings')], ['moon', L('iki hilal', 'two moons')], ['spir', L('spiral', 'spiral')]], val: 'xor' },
      { id: 'h', label: L('gizli nöron sayısı (0 = gizli katman yok: lojistik regression)', 'hidden neurons (0 = no hidden layer: logistic regression)'), min: 0, max: 24, step: 1, val: 4, f: x => fmt(x, 0) },
      { id: 'a', label: L('aktivasyon', 'activation'), opts: [['relu', 'ReLU'], ['tanh', 'tanh']], val: 'tanh' }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Model: 2 girdi → h gizli nöron → 1 sigmoid çıktı. Arka plan rengi modelin her noktada verdiği olasılık (mavi: sınıf 1, turuncu: sınıf 0). İnce kesikli çizgiler <b>her gizli nöronun</b> kendi doğrusu (w·x + b = 0): her nöron düzlemi ikiye ayırıyor, çıktı katmanı bu ayrımları birleştiriyor. "Eğit" butonu 300 epoch Adam ile eğitiyor.', 'Model: 2 inputs → h hidden neurons → 1 sigmoid output. The background colour is the probability the model gives at each point (blue: class 1, orange: class 0). The thin dashed lines are <b>each hidden neuron\'s</b> own line (w·x + b = 0): each neuron splits the plane in two, and the output layer combines those splits. The "Train" button trains for 300 epochs with Adam.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div class="btns"><button class="p" data-k="tr">${L('Eğit (+300 epoch)', 'Train (+300 epochs)')}</button><button data-k="rs">${L('Ağırlıkları sıfırla', 'Reset weights')}</button><label style="display:inline-flex;gap:6px;align-items:center;margin-left:8px"><input type="checkbox" data-k="hl" checked> ${L('gizli nöron doğrularını göster', 'show hidden-neuron lines')}</label></div>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:10px"><svg class="ch" data-k="g"></svg><svg class="ch" data-k="l"></svg></div>
<div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`);
    const mk = d => { const P = []; const N = 240; for (let i = 0; i < N; i++) { let x, y, c;
        if (d === 'xor') { x = 2 * Math.random() - 1; y = 2 * Math.random() - 1; c = x * y > 0 ? 1 : 0; x += 0.05 * randn(); y += 0.05 * randn(); }
        else if (d === 'circ') { c = i % 2; const r = c ? 0.35 * Math.random() : 0.6 + 0.35 * Math.random(), t = 2 * Math.PI * Math.random(); x = r * Math.cos(t); y = r * Math.sin(t); }
        else if (d === 'moon') { c = i % 2; const t = Math.PI * Math.random(); x = c ? 0.6 * Math.cos(t) - 0.3 : 0.6 * Math.cos(t) + 0.3; y = c ? 0.6 * Math.sin(t) - 0.15 : -0.6 * Math.sin(t) + 0.15; x += 0.08 * randn(); y += 0.08 * randn(); }
        else { c = i % 2; const t = 0.3 + 3.2 * Math.random(), r = t / 3.6 * 0.95, s = c ? 0 : Math.PI; x = r * Math.cos(t * 2.6 + s) + 0.02 * randn(); y = r * Math.sin(t * 2.6 + s) + 0.02 * randn(); }
        P.push([x, y, c]); } return P; };
    let D = null, net = null, losses = [], ep = 0, key = '';
    const init = H => { const r = () => randn(); return { H, W1: Array.from({ length: H }, () => [r() * 1.2, r() * 1.2]), b1: Array.from({ length: H }, () => 0.3 * r()), W2: Array.from({ length: H }, () => r() * Math.sqrt(1 / Math.max(1, H))), b2: 0, w0: [r() * 0.3, r() * 0.3], m: null, v: null, t: 0 }; };
    const act = (z, a) => a === 'relu' ? (z > 0 ? z : 0) : Math.tanh(z), dact = (z, a) => a === 'relu' ? (z > 0 ? 1 : 0) : 1 - Math.tanh(z) ** 2;
    const fwd = (x, y, a) => { if (!net.H) { const z = net.w0[0] * x + net.w0[1] * y + net.b2; return { p: 1 / (1 + Math.exp(-z)) }; } const zs = new Array(net.H), hs = new Array(net.H); let z = net.b2; for (let j = 0; j < net.H; j++) { zs[j] = net.W1[j][0] * x + net.W1[j][1] * y + net.b1[j]; hs[j] = act(zs[j], a); z += net.W2[j] * hs[j]; } return { p: 1 / (1 + Math.exp(-z)), zs, hs }; };
    const params = () => net.H ? [...net.W1.flat(), ...net.b1, ...net.W2, net.b2] : [...net.w0, net.b2];
    const setp = P => { if (!net.H) { net.w0 = [P[0], P[1]]; net.b2 = P[2]; return; } let k = 0; for (let j = 0; j < net.H; j++) { net.W1[j][0] = P[k++]; net.W1[j][1] = P[k++]; } for (let j = 0; j < net.H; j++) net.b1[j] = P[k++]; for (let j = 0; j < net.H; j++) net.W2[j] = P[k++]; net.b2 = P[k]; };
    const train = (n, a) => { const lr = 0.03, b1 = 0.9, b2 = 0.999; let P = params(); if (!net.m) { net.m = P.map(() => 0); net.v = P.map(() => 0); }
      for (let e = 0; e < n; e++) { const G = P.map(() => 0); let L_ = 0; const H = net.H;
        D.forEach(([x, y, c]) => { const f = fwd(x, y, a), d = f.p - c; L_ += -(c * Math.log(f.p + 1e-12) + (1 - c) * Math.log(1 - f.p + 1e-12));
          if (!H) { G[0] += d * x; G[1] += d * y; G[2] += d; return; }
          for (let j = 0; j < H; j++) { const dh = d * net.W2[j] * dact(f.zs[j], a); G[2 * j] += dh * x; G[2 * j + 1] += dh * y; G[2 * H + j] += dh; G[3 * H + j] += d * f.hs[j]; } G[4 * H] += d; });
        net.t++; P = P.map((w, i) => { const g = G[i] / D.length; net.m[i] = b1 * net.m[i] + (1 - b1) * g; net.v[i] = b2 * net.v[i] + (1 - b2) * g * g; const mh = net.m[i] / (1 - b1 ** net.t), vh = net.v[i] / (1 - b2 ** net.t); return w - lr * mh / (Math.sqrt(vh) + 1e-8); }); setp(P); losses.push(L_ / D.length); ep++; } };
    const draw = v => {
      const k2 = v.d + '_' + v.h + '_' + v.a; if (k2 !== key) { if (!D || key.split('_')[0] !== v.d) D = mk(v.d); net = init(v.h); losses = []; ep = 0; key = k2; train(300, v.a); }
      const g = q('g'), f = frame(g, { x0: -1.1, x1: 1.1, y0: -1.1, y1: 1.1, h: 320, l: 30, tf: x => fmt(x, 1), yt: false });
      let s = '', G = 44, cw = (f.X(1.1) - f.X(-1.1)) / G, chh = (f.Y(-1.1) - f.Y(1.1)) / G;
      for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) { const x = -1.1 + (i + 0.5) * 2.2 / G, y = -1.1 + (j + 0.5) * 2.2 / G, pr = fwd(x, y, v.a).p; const c = pr > 0.5 ? `rgba(28,126,214,${((pr - 0.5) * 2 * 0.55).toFixed(2)})` : `rgba(240,140,0,${((0.5 - pr) * 2 * 0.55).toFixed(2)})`; s += `<rect x="${(f.X(x) - cw / 2).toFixed(1)}" y="${(f.Y(y) - chh / 2).toFixed(1)}" width="${(cw + 0.5).toFixed(1)}" height="${(chh + 0.5).toFixed(1)}" fill="${c}"/>`; }
      if (q('hl').checked && net.H) net.W1.forEach((w, j) => { const pts = []; if (Math.abs(w[1]) > Math.abs(w[0])) { [-1.1, 1.1].forEach(x => pts.push([x, -(w[0] * x + net.b1[j]) / w[1]])); } else { [-1.1, 1.1].forEach(y => pts.push([-(w[1] * y + net.b1[j]) / w[0], y])); } s += `<path d="${path(pts, f.X, f.Y)}" stroke="var(--ink)" stroke-width="1" stroke-dasharray="3 3" opacity=".45" fill="none"/>`; });
      D.forEach(([x, y, c]) => s += `<circle cx="${f.X(x).toFixed(1)}" cy="${f.Y(y).toFixed(1)}" r="3.3" fill="${c ? '#1c7ed6' : '#f08c00'}" stroke="#fff" stroke-width=".8"/>`);
      g.innerHTML = `<defs><clipPath id="${p}c"><rect x="${f.X(-1.1)}" y="${f.Y(1.1)}" width="${f.X(1.1) - f.X(-1.1)}" height="${f.Y(-1.1) - f.Y(1.1)}"/></clipPath></defs><g clip-path="url(#${p}c)">${s}</g>`;
      const lg = q('l'), lmax = Math.max(0.75, ...losses), F = frame(lg, { x0: 0, x1: Math.max(300, ep), y0: 0, y1: lmax * 1.05, h: 320, tf: x => fmt(x, 0), yf: y => fmt(y, 2), xl: 'epoch', yl: 'log loss' });
      lg.innerHTML = F.ax + `<path d="${path(losses.map((l, i) => [i + 1, l]), F.X, F.Y)}" fill="none" stroke="#7048e8" stroke-width="2"/>`;
      const acc = D.reduce((a, [x, y, c]) => a + ((fwd(x, y, v.a).p > 0.5 ? 1 : 0) === c ? 1 : 0), 0) / D.length, np_ = v.h ? 4 * v.h + 1 : 3;
      const tile = (c, a, b) => `<div class="${c}"><b>${a}</b><span>${b}</span></div>`;
      q('kp').innerHTML = tile(acc > 0.95 ? 'a' : acc < 0.7 ? 'x' : '', pct(acc, 0), L('train doğruluğu', 'training accuracy')) + tile('', fmt(losses.at(-1) || 0, 3), 'log loss') + tile('', fmt(ep, 0), 'epoch') + tile('', fmt(np_, 0), L('parametre sayısı', 'parameters'));
      q('t').innerHTML = v.h === 0 ? L('Gizli katman yok: model tek bir doğru çizebiliyor. XOR, halkalar ve spiral doğrusal olarak ayrılamaz; doğruluk %50-%60 civarında takılıyor. Gizli nöron ekle.', 'No hidden layer: the model can draw only one straight line. XOR, the rings and the spiral are not linearly separable; accuracy gets stuck around 50-60%. Add hidden neurons.')
        : v.h < 3 && v.d !== 'moon' ? L(`${v.h} gizli nöron ${v.h} doğru demek. ${v.d === 'xor' ? 'XOR için en az 2 doğru gerekir ama tanh ile 2 nöron bazen yerel bir minimumda takılır; Eğit\'e birkaç kez bas ya da sıfırla.' : 'Bu şekli birkaç doğruyla çevrelemek mümkün değil; nöron sayısını artır.'}`, `${v.h} hidden neurons means ${v.h} lines. ${v.d === 'xor' ? 'XOR needs at least 2 lines, but with tanh 2 neurons sometimes get stuck in a local minimum; press Train a few times or reset.' : 'This shape can\'t be enclosed with that few lines; add more neurons.'}`)
        : v.d === 'spir' && acc < 0.95 ? L('Spiral zor: çok sayıda nöron ve uzun eğitim gerekiyor. Eğit\'e birkaç kez daha bas ve loss eğrisinin düşmesini izle.', 'The spiral is hard: it needs many neurons and long training. Press Train a few more times and watch the loss curve fall.')
        : L('Her kesikli çizgi bir gizli nöronun "evet/hayır" sınırı. Çıktı nöronu bu sınırların ağırlıklı toplamını alıp sigmoid\'den geçiriyor; doğrusal parçalardan eğri bir karar sınırı oluşuyor. ReLU ile sınır köşeli, tanh ile yumuşak.', 'Each dashed line is one hidden neuron\'s "yes/no" boundary. The output neuron takes a weighted sum of these boundaries and passes it through a sigmoid; a curved decision boundary is built from straight pieces. With ReLU the boundary is angular, with tanh it is smooth.');
    };
    const w = wire(el.querySelector('.ctl'), C, p, draw);
    q('tr').addEventListener('click', () => { const v = w.read(); train(300, v.a); draw(v); });
    q('rs').addEventListener('click', () => { const v = w.read(); net = init(v.h); losses = []; ep = 0; draw(v); });
    q('hl').addEventListener('change', () => draw(w.read()));
  }
};

SIMS.bpgraph = {
  get title() { return L('Bir nöronun computational graph\'ı: ileri ve geri', 'A neuron\'s computational graph: forward and backward'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const C = [
      { id: 'x1', label: 'x₁', min: -2, max: 2, step: 0.1, val: 1, f: x => fmt(x, 1) },
      { id: 'x2', label: 'x₂', min: -2, max: 2, step: 0.1, val: -0.5, f: x => fmt(x, 1) },
      { id: 'y', label: L('gerçek etiket y', 'true label y'), opts: [['1', '1'], ['0', '0']], val: '1' },
      { id: 'loss', label: 'loss', opts: [['bce', L('binary cross-entropy', 'binary cross-entropy')], ['mse', L('kare hata (ŷ − y)²', 'squared error (ŷ − y)²')]], val: 'bce' },
      { id: 'lr', label: 'learning rate η', min: 0.1, max: 3, step: 0.1, val: 1, f: x => fmt(x, 1) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('ŷ = σ(w₁x₁ + w₂x₂ + b). Her kutuda üstte <b style="color:#0a9f6e">ileri geçişteki değer</b>, altta <b style="color:#e0115f">loss\'un o değere göre türevi</b> (geri geçiş). Geri geçiş sağdan sola akar: her kutu, sağından gelen türevi kendi yerel türeviyle çarpıp soluna iletir. "1 adım" butonu ağırlıkları w ← w − η·∂L/∂w ile günceller. En alttaki kutucuk, w₁ için analitik türevi sayısal türevle karşılaştırır (gradient checking).', 'ŷ = σ(w₁x₁ + w₂x₂ + b). In each box the top number is <b style="color:#0a9f6e">the value in the forward pass</b> and the bottom one is <b style="color:#e0115f">the derivative of the loss with respect to that value</b> (the backward pass). The backward pass flows right to left: each box multiplies the derivative arriving from its right by its own local derivative and passes it left. The "1 step" button updates the weights with w ← w − η·∂L/∂w. The last tile compares the analytic derivative for w₁ with the numerical one (gradient checking).')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div class="btns"><button class="p" data-k="st">${L('1 gradient descent adımı', '1 gradient descent step')}</button><button data-k="rs">${L('Ağırlıkları sıfırla', 'Reset weights')}</button></div>
<svg class="ch" data-k="g"></svg><div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`);
    let W = { w1: 0.5, w2: -1, b: 0.2 }, hist = [];
    const sig = z => 1 / (1 + Math.exp(-z));
    const comp = (v, W) => { const y = +v.y, a1 = W.w1 * v.x1, a2 = W.w2 * v.x2, s = a1 + a2 + W.b, yh = sig(s), L_ = v.loss === 'bce' ? -(y * Math.log(yh + 1e-12) + (1 - y) * Math.log(1 - yh + 1e-12)) : (yh - y) ** 2;
      const dyh = v.loss === 'bce' ? -(y / (yh + 1e-12)) + (1 - y) / (1 - yh + 1e-12) : 2 * (yh - y), ds = dyh * yh * (1 - yh), da1 = ds, da2 = ds, db = ds, dw1 = da1 * v.x1, dw2 = da2 * v.x2, dx1 = da1 * W.w1, dx2 = da2 * W.w2;
      return { y, a1, a2, s, yh, L: L_, dyh, ds, da1, da2, db, dw1, dw2, dx1, dx2 }; };
    const draw = v => {
      const r = comp(v, W), g = q('g'), Wd = Math.max(560, g.clientWidth || 700), H = 300;
      g.setAttribute('viewBox', `0 0 ${Wd} ${H}`); g.style.height = H + 'px';
      const col = [0.07, 0.3, 0.52, 0.72, 0.9].map(f => f * Wd), bw = Math.min(92, Wd / 8), bh = 46;
      const N = { x1: [col[0], 40], w1: [col[0], 100], x2: [col[0], 170], w2: [col[0], 230], b: [col[1], 270], m1: [col[1], 70], m2: [col[1], 200], s: [col[2], 140], yh: [col[3], 140], L: [col[4], 140] };
      const box = (k, name, val, grad, fill) => { const [cx, cy] = N[k]; return `<g><rect x="${cx - bw / 2}" y="${cy - bh / 2}" width="${bw}" height="${bh}" rx="8" fill="${fill}" stroke="var(--line)"/><text x="${cx}" y="${cy - bh / 2 - 4}" text-anchor="middle" font-size="11" style="fill:var(--mute)">${name}</text><text x="${cx}" y="${cy - 3}" text-anchor="middle" font-size="13" style="fill:#0a9f6e;font-weight:700">${fmt(val, 3)}</text><text x="${cx}" y="${cy + 15}" text-anchor="middle" font-size="12" style="fill:#e0115f;font-weight:600">${grad === null ? '' : fmt(grad, 3)}</text></g>`; };
      const edge = (a, b) => { const [x1, y1] = N[a], [x2, y2] = N[b]; return `<line x1="${x1 + bw / 2}" y1="${y1}" x2="${x2 - bw / 2}" y2="${y2}" stroke="var(--line)" stroke-width="1.5"/>`; };
      let s = ''; [['x1', 'm1'], ['w1', 'm1'], ['x2', 'm2'], ['w2', 'm2'], ['m1', 's'], ['m2', 's'], ['b', 's'], ['s', 'yh'], ['yh', 'L']].forEach(([a, b]) => s += edge(a, b));
      const inp = 'var(--surface-1, rgba(127,127,127,.06))', par = 'rgba(28,126,214,.10)', op = 'rgba(127,127,127,.10)';
      s += box('x1', 'x₁', v.x1, r.dx1, inp) + box('x2', 'x₂', v.x2, r.dx2, inp) + box('w1', 'w₁', W.w1, r.dw1, par) + box('w2', 'w₂', W.w2, r.dw2, par) + box('b', 'b', W.b, r.db, par)
        + box('m1', '× : a₁ = w₁x₁', r.a1, r.da1, op) + box('m2', '× : a₂ = w₂x₂', r.a2, r.da2, op) + box('s', '+ : s = a₁+a₂+b', r.s, r.ds, op) + box('yh', 'σ : ŷ = σ(s)', r.yh, r.dyh, op) + box('L', 'loss L', r.L, 1, 'rgba(224,17,95,.08)');
      g.innerHTML = s;
      const e = 1e-5, num = (comp(v, { ...W, w1: W.w1 + e }).L - comp(v, { ...W, w1: W.w1 - e }).L) / (2 * e);
      const tile = (c, a, b) => `<div class="${c}"><b>${a}</b><span>${b}</span></div>`;
      q('kp').innerHTML = tile('', fmt(r.L, 4), 'loss') + tile('', fmt(r.yh, 3), L('tahmin ŷ', 'prediction ŷ')) + tile('', hist.length ? hist.map(x => fmt(x, 3)).slice(-4).join(' → ') : '—', L('son adımlardaki loss', 'loss over the last steps')) + tile(Math.abs(num - r.dw1) < 1e-6 ? 'a' : 'x', `${fmt(r.dw1, 5)} / ${fmt(num, 5)}`, L('∂L/∂w₁: analitik / sayısal', '∂L/∂w₁: analytic / numerical'));
      q('t').innerHTML = v.loss === 'bce' ? L(`Zincir kuralı: ∂L/∂w₁ = ∂L/∂ŷ · ∂ŷ/∂s · ∂s/∂a₁ · ∂a₁/∂w₁ = ${fmt(r.dyh, 3)} · ${fmt(r.yh * (1 - r.yh), 3)} · 1 · ${fmt(v.x1, 1)} = ${fmt(r.dw1, 3)}. Cross-entropy ile sigmoid birlikte kullanılınca ∂L/∂s sadeleşip ŷ − y olur: ${fmt(r.yh, 3)} − ${r.y} = ${fmt(r.ds, 3)}. Toplama düğümü türevi değiştirmeden dağıtıyor (a₁, a₂ ve b aynı türevi alıyor); çarpma düğümü türevi "öteki girdi" ile çarpıyor (w₁'in türevi x₁ ile, x₁'inki w₁ ile).`, `Chain rule: ∂L/∂w₁ = ∂L/∂ŷ · ∂ŷ/∂s · ∂s/∂a₁ · ∂a₁/∂w₁ = ${fmt(r.dyh, 3)} · ${fmt(r.yh * (1 - r.yh), 3)} · 1 · ${fmt(v.x1, 1)} = ${fmt(r.dw1, 3)}. With cross-entropy and a sigmoid together, ∂L/∂s simplifies to ŷ − y: ${fmt(r.yh, 3)} − ${r.y} = ${fmt(r.ds, 3)}. The add node passes the derivative on unchanged (a₁, a₂ and b all get the same derivative); the multiply node multiplies it by "the other input" (w₁'s derivative by x₁, x₁'s by w₁).`)
        : L(`Kare hatada ∂L/∂s = 2(ŷ − y) · ŷ(1 − ŷ). ŷ çok yanlış ama sigmoid doymuşsa (ŷ ≈ 0 ya da 1), ŷ(1 − ŷ) ≈ 0 olur ve türev söner: model çok yanlışken bile yavaş öğrenir. y = 1 iken w'leri büyük negatif yap ve iki loss'u karşılaştır. Cross-entropy bu sorunu yaşamaz.`, `With squared error, ∂L/∂s = 2(ŷ − y) · ŷ(1 − ŷ). If ŷ is very wrong but the sigmoid is saturated (ŷ ≈ 0 or 1), ŷ(1 − ŷ) ≈ 0 and the derivative vanishes: the model learns slowly even when it is very wrong. With y = 1, make the w's large and negative and compare the two losses. Cross-entropy doesn't have this problem.`);
    };
    const w = wire(el.querySelector('.ctl'), C, p, draw);
    q('st').addEventListener('click', () => { const v = w.read(), r = comp(v, W); hist.push(r.L); W = { w1: W.w1 - v.lr * r.dw1, w2: W.w2 - v.lr * r.dw2, b: W.b - v.lr * r.db }; draw(v); });
    q('rs').addEventListener('click', () => { W = { w1: 0.5, w2: -1, b: 0.2 }; hist = []; draw(w.read()); });
  }
};

SIMS.actlab = {
  get title() { return L('Activation fonksiyonları ve türevleri', 'Activation functions and their derivatives'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const C = [
      { id: 'f', label: L('aktivasyon', 'activation'), opts: [['sigmoid', 'sigmoid'], ['tanh', 'tanh'], ['relu', 'ReLU'], ['leaky', 'Leaky ReLU (0,1)'], ['elu', 'ELU'], ['gelu', 'GELU'], ['silu', 'SiLU / Swish'], ['softplus', 'softplus']], val: 'sigmoid' },
      { id: 'n', label: L('katman sayısı (geri geçişte türevler çarpılır)', 'number of layers (derivatives multiply in the backward pass)'), min: 1, max: 30, step: 1, val: 10, f: x => fmt(x, 0) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Mavi: f(z). Kırmızı kesikli: f\'(z), yani geri geçişte gradient\'in bu nörondan geçerken çarpıldığı sayı. Sağdaki histogram: n katmanlı bir ağda, her katmanın ön-aktivasyonu z ~ N(0, 1) olsun; geri geçişte n türevin çarpımı (log₁₀ ölçekte) 2.000 deneme için. 0 civarı sağlıklı, −5 ve altı gradient\'in söndüğü anlamına gelir.', 'Blue: f(z). Red dashed: f\'(z), the number the gradient is multiplied by as it passes back through this neuron. Right-hand histogram: in an n-layer network, let each layer\'s pre-activation be z ~ N(0, 1); the product of the n derivatives in the backward pass (log₁₀ scale) over 2,000 trials. Around 0 is healthy; −5 and below means the gradient has vanished.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:10px"><svg class="ch" data-k="g"></svg><svg class="ch" data-k="h"></svg></div>
<div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), Z = Array.from({ length: 2000 * 30 }, () => randn());
    const sg = z => 1 / (1 + Math.exp(-z)), phi = z => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
    const F = { sigmoid: [sg, z => sg(z) * (1 - sg(z))], tanh: [Math.tanh, z => 1 - Math.tanh(z) ** 2], relu: [z => Math.max(0, z), z => z > 0 ? 1 : 0], leaky: [z => z > 0 ? z : 0.1 * z, z => z > 0 ? 1 : 0.1], elu: [z => z > 0 ? z : Math.exp(z) - 1, z => z > 0 ? 1 : Math.exp(z)], gelu: [z => z * Phi(z), z => Phi(z) + z * phi(z)], silu: [z => z * sg(z), z => sg(z) + z * sg(z) * (1 - sg(z))], softplus: [z => Math.log1p(Math.exp(z)), sg] };
    const draw = v => {
      const [f, d] = F[v.f], g = q('g'), fr = frame(g, { x0: -5, x1: 5, y0: -1.5, y1: 3, h: 280, tf: x => fmt(x, 0), xl: 'z' });
      g.innerHTML = fr.ax + `<line x1="${fr.X(-5)}" x2="${fr.X(5)}" y1="${fr.Y(0)}" y2="${fr.Y(0)}" stroke="var(--ink)" opacity=".4"/><line x1="${fr.X(0)}" x2="${fr.X(0)}" y1="${fr.Y(-1.5)}" y2="${fr.Y(3)}" stroke="var(--ink)" opacity=".4"/><path d="${path(curve(z => Math.max(-1.5, Math.min(3, f(z))), -5, 5, 300), fr.X, fr.Y)}" fill="none" stroke="#1c7ed6" stroke-width="2.5"/><path d="${path(curve(d, -5, 5, 300), fr.X, fr.Y)}" fill="none" stroke="#e0115f" stroke-width="2" stroke-dasharray="5 3"/><text x="${fr.W - fr.R}" y="${fr.T + 12}" text-anchor="end" font-size="12" style="fill:#1c7ed6">f(z)</text><text x="${fr.W - fr.R}" y="${fr.T + 28}" text-anchor="end" font-size="12" style="fill:#e0115f">f'(z)</text>`;
      const prods = []; for (let t = 0; t < 2000; t++) { let pr = 1; for (let k = 0; k < v.n; k++) pr *= d(Z[t * 30 + k]); prods.push(pr !== 0 ? Math.log10(Math.abs(pr)) : -40); }
      const dead = prods.filter(x => x <= -39).length / prods.length, live = prods.filter(x => x > -39), med = live.length ? live.slice().sort((a, b) => a - b)[Math.floor(live.length / 2)] : -40;
      const lo = -20, hi = 2, B = 44, cnt = new Array(B).fill(0); live.forEach(x => { const k = Math.min(B - 1, Math.max(0, Math.floor((x - lo) / (hi - lo) * B))); cnt[k]++; });
      const h = q('h'), fh = frame(h, { x0: lo, x1: hi, y0: 0, y1: Math.max(1, ...cnt) * 1.1, h: 280, tf: x => '10^' + fmt(x, 0), yt: false, xl: L('n türevin çarpımı (mutlak değer)', 'product of n derivatives (absolute value)') });
      let s = fh.ax; cnt.forEach((c, k) => { const x0 = lo + k * (hi - lo) / B; s += `<rect x="${fh.X(x0)}" y="${fh.Y(c)}" width="${Math.max(1, fh.X(x0 + (hi - lo) / B) - fh.X(x0) - 1)}" height="${fh.Y(0) - fh.Y(c)}" fill="${x0 < -5 ? '#e0115f' : '#0a9f6e'}" opacity=".8"/>`; });
      h.innerHTML = s;
      const tile = (c, a, b) => `<div class="${c}"><b>${a}</b><span>${b}</span></div>`;
      let mx = 0; for (let z = -6; z <= 6; z += 0.01) mx = Math.max(mx, d(z));
      q('kp').innerHTML = tile('', fmt(d(0), 3), "f'(0)") + tile('', fmt(mx, 3), L("en büyük f'", "largest f'")) + tile(med < -5 ? 'x' : 'a', live.length ? '10^' + fmt(med, 1) : '—', L('tipik gradient çarpanı (median)', 'typical gradient factor (median)')) + tile(dead > 0.5 ? 'x' : '', pct(dead, 0), L('gradient\'in tam sıfır olduğu denemeler', 'trials where the gradient is exactly zero'));
      const T = { sigmoid: L('Sigmoid\'in türevi en fazla 0,25 ve |z| büyüdükçe sıfıra gidiyor (doyma). Her katmanda gradient en az 4 kat küçülüyor: 10 katmanda tipik çarpan 10⁻⁷ civarı. Bu yüzden derin ağların gizli katmanlarında artık sigmoid kullanılmıyor; çıktı katmanında olasılık için kullanılıyor.', 'The sigmoid\'s derivative is at most 0.25 and goes to zero as |z| grows (saturation). The gradient shrinks at least fourfold per layer: through 10 layers the typical factor is around 10⁻⁷. That is why sigmoid is no longer used in the hidden layers of deep networks; it is used in the output layer for probabilities.'),
        tanh: L('tanh sıfır merkezli ve türevi 0\'da 1, ama |z| > 2\'de doyuyor. Sigmoid\'den çok daha iyi, yine de katman sayısı arttıkça gradient azalıyor. RNN ve LSTM\'lerde hâlâ yaygın.', 'tanh is zero-centred and its derivative is 1 at 0, but it saturates for |z| > 2. Much better than sigmoid, but the gradient still shrinks as layers pile up. Still common in RNNs and LSTMs.'),
        relu: L('ReLU\'nun türevi ya 1 ya 0: pozitif tarafta gradient hiç küçülmüyor. Bedeli: z < 0 olan her katman gradient\'i tamamen kesiyor. n katmanın hepsinde pozitif olma ihtimali 0,5ⁿ; gerçek ağlarda farklı nöronlar farklı yollar açtığı için yine de çalışıyor. Ama hep negatif kalan nöron ölüyor (dead ReLU).', 'ReLU\'s derivative is either 1 or 0: on the positive side the gradient never shrinks. The price: every layer with z < 0 cuts the gradient off completely. The chance of being positive in all n layers is 0.5ⁿ; real networks still work because different neurons open different paths. But a neuron that stays negative dies (dead ReLU).'),
        leaky: L('Leaky ReLU negatif tarafta 0,1 eğim bırakıyor: gradient hiç tam sıfır olmuyor, ölü nöron sorunu kalkıyor.', 'Leaky ReLU keeps a slope of 0.1 on the negative side: the gradient is never exactly zero, and the dead-neuron problem goes away.'),
        elu: L('ELU negatif tarafta yumuşak bir eğri: çıktıların ortalaması sıfıra yakın, gradient sıfır değil ama negatif tarafta küçülüyor.', 'ELU is a smooth curve on the negative side: outputs average near zero, and the gradient is not zero but shrinks on the negative side.'),
        gelu: L('GELU = z·Φ(z): girdiyi "pozitif olma olasılığı" ile ağırlıklandırıyor. ReLU\'nun yumuşak hâli; BERT ve GPT gibi Transformer\'larda standart. Negatif tarafta küçük bir çukur var.', 'GELU = z·Φ(z): it weights the input by "the probability of being positive". A smooth version of ReLU; standard in Transformers such as BERT and GPT. There is a small dip on the negative side.'),
        silu: L('SiLU / Swish = z·σ(z): GELU\'ye çok benzer, yumuşak ve negatif tarafta küçük bir çukur. Birçok modern CNN ve LLM\'de (SwiGLU içinde) kullanılıyor.', 'SiLU / Swish = z·σ(z): very similar to GELU, smooth, with a small dip on the negative side. Used in many modern CNNs and LLMs (inside SwiGLU).'),
        softplus: L('softplus = log(1 + eᶻ): ReLU\'nun yumuşak versiyonu, türevi tam olarak sigmoid. Her yerde pozitif çıktı istendiğinde (bir varyans ya da sayım tahmini) çıktı katmanında kullanılır.', 'softplus = log(1 + eᶻ): a smooth version of ReLU whose derivative is exactly the sigmoid. Used in output layers when the output must be positive everywhere (a variance or a count).') };
      q('t').innerHTML = T[v.f];
    };
    wire(el.querySelector('.ctl'), C, p, draw);
  }
};
SIMS.losslab = {
  get title() { return L('Loss fonksiyonları: aykırı değere ve yanlış tahmine tepki', 'Loss functions: how they react to outliers and wrong predictions'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const C = [
      { id: 'mode', label: L('görev', 'task'), opts: [['reg', L('regression', 'regression')], ['cls', L('sınıflandırma', 'classification')]], val: 'reg' },
      { id: 'o', label: L('regression: aykırı değerin büyüklüğü', 'regression: size of the outlier'), min: 14, max: 100, step: 1, val: 60, f: x => fmt(x, 0) },
      { id: 'd', label: L('Huber δ', 'Huber δ'), min: 0.5, max: 20, step: 0.5, val: 5, f: x => fmt(x, 1) },
      { id: 'g', label: L('sınıflandırma: focal loss γ', 'classification: focal loss γ'), min: 0, max: 5, step: 0.5, val: 2, f: x => fmt(x, 1) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('<b>Regression:</b> veri 10, 11, 12, 13, 14 ve bir aykırı değer. Tek bir sabit c ile tahmin yapsak, her loss en iyi c\'yi farklı yerde buluyor: MSE ortalamayı, MAE median\'ı, Huber ikisinin arasını. <b>Sınıflandırma:</b> doğru sınıfa verilen olasılık p\'ye göre loss: model emin ve yanlışken (p → 0) hangi loss ne kadar cezalandırıyor.', '<b>Regression:</b> the data are 10, 11, 12, 13, 14 and one outlier. If we predict with a single constant c, each loss puts the best c in a different place: MSE at the mean, MAE at the median, Huber in between. <b>Classification:</b> the loss as a function of the probability p given to the true class: how hard each loss punishes a model that is confident and wrong (p → 0).')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:10px"><svg class="ch" data-k="g"></svg><svg class="ch" data-k="h"></svg></div>
<div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), cols = ['#1c7ed6', '#f08c00', '#0a9f6e', '#7048e8'];
    const draw = v => {
      const g = q('g'), h = q('h'), tile = (c, a, b) => `<div class="${c}"><b>${a}</b><span>${b}</span></div>`;
      if (v.mode === 'reg') {
        const X = [10, 11, 12, 13, 14, v.o], hub = (r, d) => Math.abs(r) <= d ? 0.5 * r * r : d * (Math.abs(r) - 0.5 * d);
        const best = f => { let bc = 0, bl = Infinity; for (let c = 5; c <= 100; c += 0.01) { const l = X.reduce((a, x) => a + f(x - c), 0); if (l < bl) { bl = l; bc = c; } } return bc; };
        const cm = X.reduce((a, b) => a + b, 0) / X.length, cmed = 12.5, ch = best(r => hub(r, v.d));
        const fr = frame(g, { x0: -8, x1: 8, y0: 0, y1: 16, h: 280, tf: x => fmt(x, 0), xl: L('hata r = y − ŷ', 'error r = y − ŷ'), yl: 'loss' });
        g.innerHTML = fr.ax + [[r => r * r / 2, 'MSE/2'], [r => Math.abs(r), 'MAE'], [r => hub(r, v.d), `Huber δ=${fmt(v.d, 1)}`]].map(([f, n], i) => `<path d="${path(curve(r => Math.min(16, f(r)), -8, 8, 200), fr.X, fr.Y)}" fill="none" stroke="${cols[i]}" stroke-width="2.4"/><text x="${fr.L + 8}" y="${fr.T + 12 + 16 * i}" font-size="12" style="fill:${cols[i]}">${n}</text>`).join('');
        const fh = frame(h, { x0: 8, x1: Math.max(30, v.o + 4), y0: 0, y1: 4, h: 280, tf: x => fmt(x, 0), yt: false, xl: L('değer', 'value') });
        let s = fh.ax; X.forEach(x => s += `<circle cx="${fh.X(x)}" cy="${fh.Y(0.6)}" r="6" fill="#868e96"/>`);
        [[cm, 'MSE → ' + L('ortalama', 'mean')], [cmed, 'MAE → median'], [ch, 'Huber']].forEach(([c, n], i) => s += `<line x1="${fh.X(c)}" x2="${fh.X(c)}" y1="${fh.Y(0.2)}" y2="${fh.Y(3.6 - 0.9 * i)}" stroke="${cols[i]}" stroke-width="2.5"/><text x="${fh.X(c) + 5}" y="${fh.Y(3.6 - 0.9 * i) + 10}" font-size="12" style="fill:${cols[i]}">${n}: ${fmt(c, 1)}</text>`);
        h.innerHTML = s;
        q('kp').innerHTML = tile('x', fmt(cm, 1), L('MSE\'nin en iyi sabiti (ortalama)', 'MSE\'s best constant (mean)')) + tile('a', fmt(cmed, 1), L('MAE\'nin en iyi sabiti (median)', 'MAE\'s best constant (median)')) + tile('', fmt(ch, 1), L('Huber\'in en iyi sabiti', 'Huber\'s best constant'));
        q('t').innerHTML = L(`MSE hatanın karesini aldığı için ${v.o}'daki tek nokta, en iyi sabiti ${fmt(cm, 1)}'e çekiyor; beş noktanın hiçbiri oraya yakın değil. MAE aykırı değerin ne kadar uzakta olduğunu umursamıyor (median 12,5'te kalıyor). Huber, |r| ≤ δ içinde MSE gibi, dışında MAE gibi davranıyor: δ büyüdükçe MSE'ye, küçüldükçe MAE'ye yaklaşıyor.`, `Because MSE squares the error, the single point at ${v.o} pulls the best constant to ${fmt(cm, 1)}; none of the five points is near it. MAE doesn't care how far away the outlier is (the median stays at 12.5). Huber behaves like MSE for |r| ≤ δ and like MAE outside: as δ grows it approaches MSE, as it shrinks it approaches MAE.`);
      } else {
        const fr = frame(g, { x0: 0.001, x1: 1, y0: 0, y1: 5, h: 280, tf: x => fmt(x, 1), xl: L('doğru sınıfa verilen olasılık p', 'probability p given to the true class'), yl: 'loss' });
        const fs = [[pp => -Math.log(pp), 'cross-entropy −log p'], [pp => Math.pow(1 - pp, v.g) * -Math.log(pp), `focal γ=${fmt(v.g, 1)}`], [pp => (1 - pp) ** 2, L('kare hata (1 − p)²', 'squared error (1 − p)²')]];
        g.innerHTML = fr.ax + fs.map(([f, n], i) => `<path d="${path(curve(pp => Math.min(5, f(pp)), 0.004, 1, 300), fr.X, fr.Y)}" fill="none" stroke="${cols[i]}" stroke-width="2.4"/><text x="${fr.W - fr.R}" y="${fr.T + 12 + 16 * i}" text-anchor="end" font-size="12" style="fill:${cols[i]}">${n}</text>`).join('');
        const fh = frame(h, { x0: 0.001, x1: 1, y0: 0, y1: 1.1, h: 280, tf: x => fmt(x, 1), xl: 'p', yl: L('gradient büyüklüğü |∂L/∂z|', 'gradient size |∂L/∂z|') });
        const gr = [pp => 1 - pp, pp => { const e = 1e-4, f = q2 => Math.pow(1 - q2, v.g) * -Math.log(q2); return Math.abs((f(pp + e) - f(pp - e)) / (2 * e)) * pp * (1 - pp); }, pp => 2 * (1 - pp) * pp * (1 - pp)];
        h.innerHTML = fh.ax + gr.map((f, i) => `<path d="${path(curve(pp => Math.min(1.1, f(pp)), 0.004, 0.996, 300), fh.X, fh.Y)}" fill="none" stroke="${cols[i]}" stroke-width="2.4"/>`).join('');
        q('kp').innerHTML = tile('', fmt(-Math.log(0.01), 2), L('cross-entropy, p = 0,01', 'cross-entropy, p = 0.01')) + tile('', fmt(0.99 ** 2, 2), L('kare hata, p = 0,01', 'squared error, p = 0.01')) + tile('', fmt(Math.pow(0.1, v.g) * -Math.log(0.9), 4), L(`focal, p = 0,9 (CE: 0,105)`, `focal, p = 0.9 (CE: 0.105)`));
        q('t').innerHTML = L('Sol: cross-entropy, model emin ve yanlışken (p → 0) sonsuza gidiyor; kare hata en fazla 1. Sağ: logit z\'ye göre gradient (sigmoid sonrası). Cross-entropy\'nin gradient\'i 1 − p: model ne kadar yanlışsa o kadar güçlü düzeltme. Kare hatanın gradient\'i p → 0\'da yine sıfıra gidiyor: çok yanlış model yavaş öğreniyor. Focal loss, kolay örneklerin (p yüksek) katkısını (1 − p)^γ ile bastırıp modeli zor örneklere odaklıyor; γ = 0 cross-entropy\'dir.', 'Left: cross-entropy goes to infinity when the model is confident and wrong (p → 0); squared error is at most 1. Right: the gradient with respect to the logit z (after the sigmoid). Cross-entropy\'s gradient is 1 − p: the more wrong the model, the stronger the correction. Squared error\'s gradient goes to zero again as p → 0: a very wrong model learns slowly. Focal loss suppresses the contribution of easy examples (high p) by (1 − p)^γ and focuses the model on hard ones; γ = 0 is cross-entropy.');
      }
    };
    wire(el.querySelector('.ctl'), C, p, draw);
  }
};

SIMS.initlab = {
  get title() { return L('Derin bir ağda sinyal ve gradient: başlatma, normalization, residual', 'Signal and gradient in a deep network: initialization, normalization, residual'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const C = [
      { id: 'a', label: L('aktivasyon', 'activation'), opts: [['tanh', 'tanh'], ['relu', 'ReLU'], ['sig', 'sigmoid']], val: 'tanh' },
      { id: 'i', label: L('ağırlık başlatma', 'weight initialization'), opts: [['small', 'N(0, 0,01²)'], ['big', 'N(0, 1)'], ['xavier', 'Xavier: N(0, 1/n)'], ['he', 'He: N(0, 2/n)']], val: 'small' },
      { id: 'nm', label: 'normalization', opts: [['none', L('yok', 'none')], ['bn', 'BatchNorm'], ['ln', 'LayerNorm']], val: 'none' },
      { id: 'r', label: L('residual bağlantı', 'residual connection'), opts: [['off', L('yok', 'off')], ['on', 'x + f(x)']], val: 'off' },
      { id: 'd', label: L('katman sayısı', 'number of layers'), min: 2, max: 50, step: 1, val: 20, f: x => fmt(x, 0) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('64 nöronlu katmanlardan oluşan bir ağa 64 örneklik bir batch veriliyor. Mavi: her katmanın çıktısının standart sapması (ileri geçiş). Kırmızı: geri geçişte o katmana ulaşan gradient\'in büyüklüğü (son katmanda 1 ile başlıyor). Dikey eksen log ölçekte; yeşil bant (10⁻¹ ile 10 arası) sağlıklı bölge. Sağdaki histogram: son katmanın çıktıları.', 'A batch of 64 examples goes through a network of 64-neuron layers. Blue: the standard deviation of each layer\'s output (forward pass). Red: the size of the gradient that reaches that layer in the backward pass (it starts at 1 at the last layer). The vertical axis is log scale; the green band (10⁻¹ to 10) is the healthy zone. Right-hand histogram: the last layer\'s outputs.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div style="display:grid;grid-template-columns:2fr 1fr;gap:10px"><svg class="ch" data-k="g"></svg><svg class="ch" data-k="h"></svg></div>
<div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), B = 64, N = 64;
    let seed = 7; const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const gauss = () => { let u = 0; while (!u) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd()); };
    const X0 = Float64Array.from({ length: B * N }, gauss), Z = Float64Array.from({ length: 50 * N * N }, gauss), G0 = Float64Array.from({ length: B * N }, gauss);
    const sg = z => 1 / (1 + Math.exp(-z));
    const ACT = { tanh: [Math.tanh, (z, a) => 1 - a * a], relu: [z => z > 0 ? z : 0, z => z > 0 ? 1 : 0], sig: [sg, (z, a) => a * (1 - a)] };
    const rms = v => { let s = 0; for (let k = 0; k < v.length; k++) s += v[k] * v[k]; return Math.sqrt(s / v.length); };
    const sd = v => { let m = 0; for (let k = 0; k < v.length; k++) m += v[k]; m /= v.length; let s = 0; for (let k = 0; k < v.length; k++) s += (v[k] - m) ** 2; return Math.sqrt(s / v.length); };
    // normalize along rows (ln: each example over its features) or columns (bn: each feature over the batch)
    const norm = (h, ax) => { const xh = new Float64Array(B * N), inv = new Float64Array(ax === 'ln' ? B : N), M = ax === 'ln' ? B : N, K = ax === 'ln' ? N : B;
      const idx = (m, k) => ax === 'ln' ? m * N + k : k * N + m;
      for (let m = 0; m < M; m++) { let mu = 0; for (let k = 0; k < K; k++) mu += h[idx(m, k)]; mu /= K; let v = 0; for (let k = 0; k < K; k++) v += (h[idx(m, k)] - mu) ** 2; v /= K; const iv = 1 / Math.sqrt(v + 1e-5); inv[m] = iv; for (let k = 0; k < K; k++) xh[idx(m, k)] = (h[idx(m, k)] - mu) * iv; }
      return { xh, inv, M, K, idx }; };
    const normBack = (g, st) => { const out = new Float64Array(B * N), { xh, inv, M, K, idx } = st;
      for (let m = 0; m < M; m++) { let mg = 0, mgx = 0; for (let k = 0; k < K; k++) { mg += g[idx(m, k)]; mgx += g[idx(m, k)] * xh[idx(m, k)]; } mg /= K; mgx /= K; for (let k = 0; k < K; k++) out[idx(m, k)] = inv[m] * (g[idx(m, k)] - mg - xh[idx(m, k)] * mgx); }
      return out; };
    const draw = v => {
      const s0 = { small: () => 0.01, big: () => 1, xavier: n => Math.sqrt(1 / n), he: n => Math.sqrt(2 / n) }[v.i](N), [f, df] = ACT[v.a];
      let x = X0.slice(); const keep = [], aStd = [];
      for (let l = 0; l < v.d; l++) {
        const h = new Float64Array(B * N), W = l * N * N;
        for (let b = 0; b < B; b++) for (let k = 0; k < N; k++) { const xv = x[b * N + k]; if (!xv) continue; const ro = W + k * N; for (let j = 0; j < N; j++) h[b * N + j] += xv * Z[ro + j] * s0; }
        let st = null, z = h; if (v.nm !== 'none') { st = norm(h, v.nm); z = st.xh; }
        const a = new Float64Array(B * N); for (let k = 0; k < B * N; k++) a[k] = f(z[k]);
        const xn = v.r === 'on' ? a.map((t, k) => t + x[k]) : a;
        keep.push({ z, a, st }); x = xn; aStd.push(sd(x));
      }
      let g = G0.slice(); const gN = new Array(v.d);
      for (let l = v.d - 1; l >= 0; l--) {
        const { z, a, st } = keep[l]; let gz = new Float64Array(B * N); for (let k = 0; k < B * N; k++) gz[k] = g[k] * df(z[k], a[k]);
        if (st) gz = normBack(gz, st);
        const gx = new Float64Array(B * N), W = l * N * N;
        for (let b = 0; b < B; b++) for (let k = 0; k < N; k++) { let s = 0; const ro = W + k * N; for (let j = 0; j < N; j++) s += gz[b * N + j] * Z[ro + j]; gx[b * N + k] = s * s0; }
        if (v.r === 'on') for (let k = 0; k < B * N; k++) gx[k] += g[k];
        g = gx; gN[l] = rms(g);
      }
      const lg = t => Math.max(-12, Math.min(8, Math.log10(Math.max(t, 1e-300)))), fr = frame(q('g'), { x0: 1, x1: v.d, y0: -12, y1: 8, h: 300, tf: t => fmt(t, 0), yf: t => '10^' + fmt(t, 0), xl: L('katman', 'layer') });
      const P = (arr, c, dash) => `<path d="${path(arr.map((t, k) => [k + 1, lg(t)]), fr.X, fr.Y)}" fill="none" stroke="${c}" stroke-width="2.5"${dash ? ' stroke-dasharray="6 3"' : ''}/>`;
      q('g').innerHTML = `<rect x="${fr.L}" y="${fr.Y(1)}" width="${fr.W - fr.L - fr.R}" height="${fr.Y(-1) - fr.Y(1)}" fill="#0a9f6e" opacity=".12"/>` + fr.ax + P(aStd, '#1c7ed6') + P(gN, '#e0115f', 1) +
        `<text x="${fr.W - fr.R}" y="${fr.T + 12}" text-anchor="end" font-size="12" style="fill:#1c7ed6">${L('çıktının std\'si (ileri)', 'output std (forward)')}</text><text x="${fr.W - fr.R}" y="${fr.T + 28}" text-anchor="end" font-size="12" style="fill:#e0115f">${L('gradient (geri)', 'gradient (backward)')}</text>`;
      const last = keep[v.d - 1].a; let lo = Infinity, hi = -Infinity; for (const t of last) { lo = Math.min(lo, t); hi = Math.max(hi, t); }
      if (hi - lo < 1e-12) { lo -= 0.5; hi += 0.5; } const NB = 30, cnt = new Array(NB).fill(0); for (const t of last) cnt[Math.min(NB - 1, Math.floor((t - lo) / (hi - lo) * NB))]++;
      const fh = frame(q('h'), { x0: lo, x1: hi, y0: 0, y1: Math.max(...cnt) * 1.1, h: 300, l: 12, tf: t => Math.abs(hi - lo) < 0.01 ? t.toExponential(0) : fmt(t, Math.abs(hi - lo) < 3 ? 1 : 0), yt: false, xl: L('son katmanın aktivasyonları', 'last layer activations') });
      let s = fh.ax; cnt.forEach((c, k) => { const x0 = lo + k * (hi - lo) / NB; s += `<rect x="${fh.X(x0)}" y="${fh.Y(c)}" width="${Math.max(1, fh.X(x0 + (hi - lo) / NB) - fh.X(x0) - 1)}" height="${fh.Y(0) - fh.Y(c)}" fill="#7048e8" opacity=".75"/>`; }); q('h').innerHTML = s;
      let sat = 0; if (v.a === 'relu') { for (const t of last) if (t === 0) sat++; sat /= last.length; } else { for (const t of last) { if (v.a === 'tanh' ? Math.abs(t) > 0.99 : (t < 0.01 || t > 0.99)) sat++; } sat /= last.length; }
      const ratio = gN[0] / gN[v.d - 1], aL = aStd[v.d - 1], bad = t => t < 0.02 || t > 50;
      const tile = (c, a1, b1) => `<div class="${c}"><b>${a1}</b><span>${b1}</span></div>`, e = t => t > 1e-3 && t < 1e4 ? fmt(t, t < 1 ? 3 : 1) : '10^' + fmt(Math.log10(t), 1);
      q('kp').innerHTML = tile(bad(aL) ? 'x' : 'a', e(aL), L('son katmanda çıktının std\'si', 'output std at the last layer')) + tile(bad(ratio) ? 'x' : 'a', e(ratio), L('1. katmana ulaşan gradient / son katmandaki', 'gradient reaching layer 1 / at the last layer')) + tile(sat > (v.a === 'relu' ? 0.8 : 0.3) ? 'x' : '', pct(sat, 0), v.a === 'relu' ? L('son katmanda sıfır çıktılar (ReLU\'da yarı ya da biraz fazlası olağan)', 'zero outputs at the last layer (about half or a bit more is normal for ReLU)') : L('son katmanda doymuş çıktılar', 'saturated outputs at the last layer'));
      let t;
      if (v.r === 'on' && v.nm === 'none' && v.a === 'relu' && (v.i === 'he' || v.i === 'big')) t = L('Residual tek başına: her katman x\'in üstüne pozitif bir f(x) ekliyor, varyans katman başına yaklaşık ikiye katlanıyor ve sinyal patlıyor. ResNet ve Transformer bu yüzden residual\'ı normalization ile birlikte kullanır: BatchNorm ya da LayerNorm seç.', 'Residual alone: each layer adds a positive f(x) on top of x, the variance roughly doubles per layer and the signal explodes. That is why ResNet and the Transformer pair residuals with normalization: choose BatchNorm or LayerNorm.');
      else if (v.nm !== 'none') t = L(`${v.nm === 'bn' ? 'BatchNorm her nöronu batch boyunca' : 'LayerNorm her örneği kendi nöronları boyunca'} ortalama 0, std 1'e çekiyor: başlatma kötü olsa bile her katmanın girdisi sağlıklı ölçekte kalıyor. ${v.r === 'on' ? 'Residual ile birlikte gradient\'in ilk katmana "kısa yoldan" ulaştığına dikkat et: kırmızı çizgi neredeyse düz.' : 'Residual\'ı da aç: gradient\'in ilk katmanlara ulaşması daha da kolaylaşıyor.'}`, `${v.nm === 'bn' ? 'BatchNorm pulls each neuron, across the batch,' : 'LayerNorm pulls each example, across its own neurons,'} to mean 0 and std 1: even with a bad initialization each layer's input stays at a healthy scale. ${v.r === 'on' ? 'Note how, with the residual, the gradient reaches the first layer by a "shortcut": the red line is almost flat.' : 'Turn on the residual too: it makes it even easier for the gradient to reach the early layers.'}`);
      else if (v.i === 'small') t = L('Ağırlıklar çok küçük: her katman sinyali yaklaşık 0,01·√64 = 0,08 ile çarpıyor. Birkaç katmanda çıktılar sıfırda toplanıyor (mavi düşüyor) ve gradient de aynı hızla sönüyor (kırmızı): ilk katmanlar hiç öğrenmez. Xavier ya da He dene.', 'Weights too small: each layer multiplies the signal by about 0.01·√64 = 0.08. Within a few layers the outputs collapse to zero (blue drops) and the gradient vanishes just as fast (red): the early layers never learn. Try Xavier or He.');
      else if (v.i === 'big') t = v.a === 'relu' ? L('Ağırlıklar çok büyük: her katman sinyali yaklaşık √(64/2) ≈ 5,7 ile çarpıyor, çıktılar ve gradient katlanarak patlıyor (exploding gradient). Eğitimde loss NaN olur.', 'Weights too large: each layer multiplies the signal by about √(64/2) ≈ 5.7, so outputs and gradients grow exponentially (exploding gradients). In training the loss becomes NaN.') : (ratio > 1 ? L('Ağırlıklar çok büyük: ön-aktivasyonlar ±8 civarında, nöronların çoğu doymuş (histogramda çıktılar uçlarda yığılıyor). Doymamış az sayıda nöronda ise büyük ağırlıklar gradient\'i her katmanda katlıyor: gradient patlıyor ve ağın davranışı kaotikleşiyor. İki sorun birden: doyma ve exploding gradient.', 'Weights too large: pre-activations are around ±8 and most neurons saturate (the histogram piles up at the ends). In the few unsaturated neurons, the large weights multiply the gradient at every layer: it explodes and the network behaves chaotically. Two problems at once: saturation and exploding gradients.') : L('Ağırlıklar çok büyük: ön-aktivasyonlar ±8 civarında, nöronlar doyuyor (histogramda çıktılar uçlarda yığılıyor). Doymuş nöronun türevi ≈ 0, gradient söner.', 'Weights too large: pre-activations are around ±8, the neurons saturate (the histogram piles up at the ends). A saturated neuron\'s derivative is ≈ 0, so the gradient vanishes.'));
      else if (v.i === 'xavier' && v.a === 'relu') t = L('Xavier, ReLU için yetersiz: ReLU negatif yarıyı sıfırladığı için her katmanda varyans yarıya iniyor. Mavi yavaş yavaş düşüyor. He başlatma (2/n) bu yarıyı telafi eder.', 'Xavier is not enough for ReLU: since ReLU zeroes the negative half, the variance halves at every layer. Blue drifts down. He initialization (2/n) makes up for that half.');
      else if (v.a === 'sig') t = L('Sigmoid\'in türevi en fazla 0,25: başlatma iyi olsa da gradient her katmanda en az 4 kat küçülüyor. Normalization ya da residual açmadan derin bir sigmoid ağı eğitilemez.', 'The sigmoid\'s derivative is at most 0.25: even with a good initialization the gradient shrinks at least fourfold per layer. A deep sigmoid network can\'t be trained without normalization or residuals.');
      else t = L(`${v.i === 'he' ? 'He' : 'Xavier'} başlatma varyansı katmandan katmana korumaya çalışıyor: Var(w) = ${v.i === 'he' ? '2' : '1'}/n. ${v.a === 'tanh' && v.i === 'he' ? 'tanh için He biraz büyük: bazı nöronlar doyuyor.' : 'Sinyal ve gradient çok katman boyunca sağlıklı bantta kalıyor. Katman sayısını 50\'ye çıkar: yine de yavaş bir kayma var; bunu normalization düzeltir.'}`, `${v.i === 'he' ? 'He' : 'Xavier'} initialization tries to keep the variance from layer to layer: Var(w) = ${v.i === 'he' ? '2' : '1'}/n. ${v.a === 'tanh' && v.i === 'he' ? 'For tanh, He is a bit large: some neurons saturate.' : 'Signal and gradient stay in the healthy band across many layers. Raise the depth to 50: there is still a slow drift, which normalization fixes.'}`);
      q('t').innerHTML = t;
    };
    let tm, first = true; wire(el.querySelector('.ctl'), C, p, v => { if (first) { first = false; draw(v); return; } clearTimeout(tm); tm = setTimeout(() => draw({ ...v }), 60); });
  }
};

SIMS.reglab = {
  get title() { return L('Overfitting ve regularization: dropout, weight decay, early stopping, augmentation', 'Overfitting and regularization: dropout, weight decay, early stopping, augmentation'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const C = [
      { id: 'dp', label: L('dropout oranı (gizli katmanlar)', 'dropout rate (hidden layers)'), min: 0, max: 0.5, step: 0.05, val: 0, f: x => fmt(x, 2) },
      { id: 'wd', label: L('weight decay λ (AdamW)', 'weight decay λ (AdamW)'), opts: [['0', '0'], ['0.01', '0,01'], ['0.1', '0,1'], ['0.3', '0,3'], ['1', '1']], val: '0' },
      { id: 'es', label: 'early stopping', opts: [['0', L('kapalı', 'off')], ['50', 'patience 50'], ['150', 'patience 150']], val: '0' },
      { id: 'au', label: 'data augmentation', opts: [['0', L('yok', 'none')], ['0.08', L('x\'e küçük gürültü (σ = 0,08)', 'small noise on x (σ = 0.08)')]], val: '0' },
      { id: 'n', label: L('eğitim örneği sayısı', 'number of training examples'), min: 8, max: 80, step: 4, val: 16, f: x => fmt(x, 0) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Gerçek ilişki y = sin(3x) (kesikli çizgi), üstüne gürültü ekli. 32-32 nöronlu, tanh\'lı küçük bir MLP, az sayıda eğitim noktasıyla (mavi) Adam ile 1.500 epoch eğitiliyor. Gri noktalar modelin hiç görmediği validation verisi. Sağda: eğitim ve validation loss\'u epoch\'lara göre (log ölçek). Hiç regularization yokken eğitim loss\'u düşmeye devam ediyor ama validation loss\'u bir noktadan sonra yükseliyor: overfitting.', 'The true relationship is y = sin(3x) (dashed line) plus noise. A small MLP with 32-32 tanh neurons is trained with Adam for 1,500 epochs on a few training points (blue). Grey points are validation data the model never sees. Right: training and validation loss by epoch (log scale). With no regularization the training loss keeps falling but the validation loss starts rising at some point: overfitting.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:10px"><svg class="ch" data-k="g"></svg><svg class="ch" data-k="h"></svg></div>
<div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), H = 32, EP = 1500, lr = 0.01;
    const mk = s => { let seed = s; const r = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; return { u: r, g: () => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); } }; };
    const truth = x => Math.sin(3 * x), D = mk(11), XT = [], YT = [];
    for (let i = 0; i < 80; i++) { const x = D.u() * 2 - 1; XT.push(x); YT.push(truth(x) + 0.3 * D.g()); }
    const XV = [], YV = []; for (let i = 0; i < 120; i++) { const x = D.u() * 2 - 1; XV.push(x); YV.push(truth(x) + 0.3 * D.g()); }
    const run = v => {
      const R = mk(5), n = v.n, X = XT.slice(0, n), Y = YT.slice(0, n), dp = v.dp, wd = +v.wd, pat = +v.es, au = +v.au;
      const P = { W1: Float64Array.from({ length: H }, () => R.g() * 1.5), b1: Float64Array.from({ length: H }, () => R.g() * 0.5), W2: Float64Array.from({ length: H * H }, () => R.g() / Math.sqrt(H)), b2: new Float64Array(H), W3: Float64Array.from({ length: H }, () => R.g() / Math.sqrt(H)), b3: new Float64Array(1) };
      const keys = Object.keys(P), M = {}, V = {}; keys.forEach(k => { M[k] = new Float64Array(P[k].length); V[k] = new Float64Array(P[k].length); });
      const fwd = (x, drop, m1, m2) => { const a1 = new Float64Array(H), a2 = new Float64Array(H);
        for (let j = 0; j < H; j++) { a1[j] = Math.tanh(P.W1[j] * x + P.b1[j]); if (drop) a1[j] *= m1[j]; }
        for (let k = 0; k < H; k++) { let s = P.b2[k]; for (let j = 0; j < H; j++) s += a1[j] * P.W2[j * H + k]; a2[k] = Math.tanh(s); if (drop) a2[k] *= m2[k]; }
        let o = P.b3[0]; for (let k = 0; k < H; k++) o += a2[k] * P.W3[k]; return { a1, a2, o }; };
      const pred = x => fwd(x, false).o, mse = (xs, ys) => xs.reduce((s, x, i) => s + (pred(x) - ys[i]) ** 2, 0) / xs.length;
      const tr = [], va = []; let best = Infinity, bestE = 0, bestP = null, stop = EP;
      for (let e = 1; e <= EP; e++) {
        const G = {}; keys.forEach(k => G[k] = new Float64Array(P[k].length));
        for (let i = 0; i < n; i++) {
          const x = X[i] + (au ? au * R.g() : 0), keep = 1 - dp;
          const m1 = dp ? Float64Array.from({ length: H }, () => R.u() < keep ? 1 / keep : 0) : null, m2 = dp ? Float64Array.from({ length: H }, () => R.u() < keep ? 1 / keep : 0) : null;
          const { a1, a2, o } = fwd(x, !!dp, m1, m2), d = 2 * (o - Y[i]) / n;
          G.b3[0] += d; const g2 = new Float64Array(H);
          for (let k = 0; k < H; k++) { G.W3[k] += d * a2[k]; let t = d * P.W3[k]; if (dp) t *= m2[k]; const raw = dp ? (m2[k] ? a2[k] / m2[k] : 0) : a2[k]; g2[k] = t * (1 - raw * raw); G.b2[k] += g2[k]; }
          for (let j = 0; j < H; j++) { let s = 0; for (let k = 0; k < H; k++) { G.W2[j * H + k] += a1[j] * g2[k]; s += g2[k] * P.W2[j * H + k]; } if (dp) s *= m1[j]; const raw = dp ? (m1[j] ? a1[j] / m1[j] : 0) : a1[j]; const g1 = s * (1 - raw * raw); G.W1[j] += g1 * x; G.b1[j] += g1; }
        }
        const b1c = 1 - 0.9 ** e, b2c = 1 - 0.999 ** e;
        keys.forEach(k => { const w = P[k], g = G[k], m = M[k], s = V[k], dec = wd && k[0] === 'W' ? wd : 0; for (let t = 0; t < w.length; t++) { m[t] = 0.9 * m[t] + 0.1 * g[t]; s[t] = 0.999 * s[t] + 0.001 * g[t] * g[t]; w[t] -= lr * (m[t] / b1c / (Math.sqrt(s[t] / b2c) + 1e-8) + dec * w[t]); } });
        if (e % 5 === 0 || e === 1) { const tl = mse(X, Y), vl = mse(XV, YV); tr.push([e, tl]); va.push([e, vl]);
          if (vl < best) { best = vl; bestE = e; if (pat) bestP = keys.map(k => P[k].slice()); }
          if (pat && e - bestE >= pat) { stop = e; break; } }
      }
      if (pat && bestP) keys.forEach((k, i) => P[k] = bestP[i]);
      return { tr, va, best, bestE, stop, X, Y, pred, fin: va[va.length - 1][1], ftr: mse(X, Y), fva: mse(XV, YV) };
    };
    const draw = v => {
      const r = run(v), g = q('g'), fr = frame(g, { x0: -1, x1: 1, y0: -2, y1: 2, h: 300, tf: x => fmt(x, 1), xl: 'x', yl: 'y' });
      let s = fr.ax; XV.forEach((x, i) => s += `<circle cx="${fr.X(x)}" cy="${fr.Y(Math.max(-2, Math.min(2, YV[i])))}" r="2.5" fill="#868e96" opacity=".45"/>`);
      s += `<path d="${path(curve(truth, -1, 1, 120), fr.X, fr.Y)}" fill="none" stroke="var(--ink)" stroke-dasharray="5 4" opacity=".6"/><path d="${path(curve(x => Math.max(-2, Math.min(2, r.pred(x))), -1, 1, 240), fr.X, fr.Y)}" fill="none" stroke="#e0115f" stroke-width="2.5"/>`;
      r.X.forEach((x, i) => s += `<circle cx="${fr.X(x)}" cy="${fr.Y(Math.max(-2, Math.min(2, r.Y[i])))}" r="4.5" fill="#1c7ed6"/>`);
      g.innerHTML = s + `<text x="${fr.W - fr.R}" y="${fr.T + 12}" text-anchor="end" font-size="12" style="fill:#e0115f">${L('model', 'model')}${+v.es ? L(' (en iyi epoch\'taki ağırlıklar)', ' (weights from the best epoch)') : ''}</text>`;
      const all = r.tr.concat(r.va).map(t => Math.log10(Math.max(1e-4, t[1]))), lo = Math.floor(Math.min(...all) * 2) / 2, hi = Math.max(lo + 0.5, Math.ceil(Math.max(...all) * 2) / 2);
      const h = q('h'), fh = frame(h, { x0: 0, x1: EP, y0: lo, y1: hi, h: 300, tf: x => fmt(x, 0), yf: y => '10^' + fmt(y, 1), xl: 'epoch', yl: 'MSE' });
      const lp = (a, c) => `<path d="${path(a.map(t => [t[0], Math.log10(Math.max(1e-4, t[1]))]), fh.X, fh.Y)}" fill="none" stroke="${c}" stroke-width="2.2"/>`;
      h.innerHTML = fh.ax + `<line x1="${fh.X(r.bestE)}" x2="${fh.X(r.bestE)}" y1="${fh.Y(lo)}" y2="${fh.Y(hi)}" stroke="#0a9f6e" stroke-dasharray="4 3"/>` + (+v.es ? `<line x1="${fh.X(r.stop)}" x2="${fh.X(r.stop)}" y1="${fh.Y(lo)}" y2="${fh.Y(hi)}" stroke="#f08c00" stroke-width="2"/>` : '') + lp(r.tr, '#1c7ed6') + lp(r.va, '#868e96') +
        `<text x="${fh.W - fh.R}" y="${fh.T + 12}" text-anchor="end" font-size="12" style="fill:#1c7ed6">${L('eğitim', 'training')}</text><text x="${fh.W - fh.R}" y="${fh.T + 28}" text-anchor="end" font-size="12" style="fill:#868e96">validation</text><text x="${fh.W - fh.R}" y="${fh.T + 44}" text-anchor="end" font-size="12" style="fill:#0a9f6e">${L('en iyi validation', 'best validation')}</text>`;
      const tile = (c, a, b) => `<div class="${c}"><b>${a}</b><span>${b}</span></div>`;
      q('kp').innerHTML = tile('', fmt(r.ftr, 3), L('eğitim MSE (gösterilen model)', 'training MSE (model shown)')) + tile(r.fva > 0.17 ? 'x' : 'a', fmt(r.fva, 3), L('validation MSE (gösterilen model)', 'validation MSE (model shown)')) + tile('', fmt(r.best, 3) + ' @ ' + r.bestE, L('en iyi validation MSE @ epoch', 'best validation MSE @ epoch')) + (+v.es ? tile('', fmt(r.stop, 0), L('durdurulan epoch', 'epoch stopped at')) : '');
      const gap = r.fva - r.ftr, none = !v.dp && v.wd === '0' && v.es === '0' && v.au === '0';
      q('t').innerHTML = (none ? L(`Regularization yok: model eğitim noktalarının içinden geçmeye çalışıyor (eğitim MSE ${fmt(r.ftr, 3)}), gürültüyü ezberliyor; validation MSE ${fmt(r.fva, 3)}. Gürültünün kendi varyansı 0,09: bunun altındaki eğitim hatası ezberin işareti. Bir regularization aç ya da eğitim örneği sayısını artır.`, `No regularization: the model tries to pass through the training points (training MSE ${fmt(r.ftr, 3)}) and memorizes the noise; validation MSE ${fmt(r.fva, 3)}. The noise variance itself is 0.09: a training error below that is a sign of memorization. Turn on a regularizer or add training examples.`) :
        L(`Eğitim ve validation hatası arasındaki fark ${fmt(gap, 3)}. Gürültünün varyansı 0,09 olduğu için iyi bir modelin validation MSE'si 0,09'un biraz üstünde olur. Ayarları tek tek açıp hangisinin farkı kapattığına bak; çok güçlü regularization (λ = 0,05 ya da dropout 0,5) ise modeli fazla düzleştirip underfitting'e yol açabilir.`, `The gap between training and validation error is ${fmt(gap, 3)}. Since the noise variance is 0.09, a good model's validation MSE is a little above 0.09. Turn the settings on one at a time and see which one closes the gap; very strong regularization (λ = 0.05 or dropout 0.5) can over-smooth the model and cause underfitting.`));
    };
    let tm, first = true; wire(el.querySelector('.ctl'), C, p, v => { if (first) { first = false; draw({ ...v }); return; } clearTimeout(tm); tm = setTimeout(() => draw({ ...v }), 150); });
  }
};

SIMS.convlab = {
  get title() { return L('Convolution elle: filtre, padding, stride, pooling', 'Convolution by hand: filter, padding, stride, pooling'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const C = [
      { id: 'im', label: L('görüntü (12×12)', 'image (12×12)'), opts: [['house', L('ev', 'house')], ['seven', L('7 rakamı', 'digit 7')], ['ring', L('halka', 'ring')], ['step', L('dikey kenar', 'vertical edge')]], val: 'house' },
      { id: 'f', label: L('filtre (3×3)', 'filter (3×3)'), opts: [['v', L('dikey kenar', 'vertical edge')], ['h', L('yatay kenar', 'horizontal edge')], ['sx', 'Sobel x'], ['blur', L('bulanıklaştırma (ortalama)', 'blur (average)')], ['sharp', L('keskinleştirme', 'sharpen')], ['id', L('kimlik', 'identity')]], val: 'v' },
      { id: 'pd', label: 'padding p', opts: [['0', '0 (valid)'], ['1', '1 (same)']], val: '0' },
      { id: 's', label: 'stride s', opts: [['1', '1'], ['2', '2']], val: '1' },
      { id: 'r', label: L('aktivasyon', 'activation'), opts: [['0', L('yok', 'none')], ['1', 'ReLU']], val: '0' },
      { id: 'pl', label: 'pooling', opts: [['0', L('yok', 'none')], ['max', 'max 2×2'], ['avg', L('ortalama 2×2', 'average 2×2')]], val: '0' },
      { id: 'pos', label: L('vurgulanan pencerenin konumu', 'position of the highlighted window'), min: 0, max: 1, step: 0.01, val: 0.35, f: x => pct(x, 0) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Soldaki görüntüde her hücre bir pikselin parlaklığı (0-9). 3×3 filtre görüntünün üstünde kaydırılıyor; her konumda 9 piksel filtredeki 9 sayıyla çarpılıp toplanıyor ve sağdaki feature map\'te tek bir hücre oluyor. Kırmızı pozitif, mavi negatif. Sarı çerçeve, aşağıda hesabı açık yazılan pencere.', 'In the left image each cell is a pixel\'s brightness (0-9). The 3×3 filter slides over the image; at each position the 9 pixels are multiplied by the filter\'s 9 numbers and summed into a single cell of the feature map on the right. Red is positive, blue negative. The yellow frame is the window whose arithmetic is written out below.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div style="display:grid;grid-template-columns:5fr 2fr 5fr;gap:10px;align-items:center"><svg data-k="a" style="width:100%"></svg><svg data-k="b" style="width:100%"></svg><svg data-k="c" style="width:100%"></svg></div>
<div class="kp" data-k="kp"></div><p class="note" data-k="calc" style="font-family:monospace"></p><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), N = 12;
    const IM = {
      house: (r, c) => (r >= 6 && r <= 10 && c >= 3 && c <= 8) ? (r >= 8 && c >= 5 && c <= 6 ? 2 : 9) : (r >= 2 && r <= 5 && Math.abs(c - 5.5) <= r - 1.5 ? 6 : 0),
      seven: (r, c) => (r >= 2 && r <= 3 && c >= 3 && c <= 9) ? 9 : (r >= 4 && r <= 10 && Math.abs(c - (9 - (r - 3) * 0.6)) <= 0.8 ? 9 : 0),
      ring: (r, c) => { const d = Math.hypot(r - 5.5, c - 5.5); return d >= 2.6 && d <= 4.4 ? 9 : 0; },
      step: (r, c) => c < 6 ? 8 : 1 };
    const F = { v: [[1, 0, -1], [1, 0, -1], [1, 0, -1]], h: [[1, 1, 1], [0, 0, 0], [-1, -1, -1]], sx: [[1, 0, -1], [2, 0, -2], [1, 0, -1]], blur: [[1, 1, 1], [1, 1, 1], [1, 1, 1]].map(r => r.map(x => x / 9)), sharp: [[0, -1, 0], [-1, 5, -1], [0, -1, 0]], id: [[0, 0, 0], [0, 1, 0], [0, 0, 0]] };
    const ff = x => Number.isInteger(x) ? String(x) : fmt(x, 2);
    const grid = (svg, M, opts) => { const n = M.length, m = M[0].length, cs = opts.cs || 26, W = m * cs, H = n * cs; svg.setAttribute('viewBox', `0 0 ${W + 2} ${H + 2}`);
      let s = ''; for (let r = 0; r < n; r++) for (let c = 0; c < m; c++) { const v = M[r][c]; s += `<rect x="${c * cs + 1}" y="${r * cs + 1}" width="${cs}" height="${cs}" fill="${opts.fill(v)}" stroke="var(--ink)" stroke-opacity=".15"/>`;
        if (opts.num) s += `<text x="${c * cs + 1 + cs / 2}" y="${r * cs + 1 + cs / 2 + 4}" text-anchor="middle" font-size="${opts.fs || 10}" style="fill:${opts.tc(v)}">${opts.num(v)}</text>`; }
      if (opts.hl) { const [r0, c0, h, w] = opts.hl; s += `<rect x="${c0 * cs + 1}" y="${r0 * cs + 1}" width="${w * cs}" height="${h * cs}" fill="none" stroke="#f5b700" stroke-width="3"/>`; }
      svg.innerHTML = s; };
    const draw = v => {
      const pd = +v.pd, s = +v.s, K = F[v.f];
      const img = Array.from({ length: N }, (_, r) => Array.from({ length: N }, (_, c) => Math.round(IM[v.im](r, c))));
      const P = Array.from({ length: N + 2 * pd }, (_, r) => Array.from({ length: N + 2 * pd }, (_, c) => { const rr = r - pd, cc = c - pd; return rr >= 0 && rr < N && cc >= 0 && cc < N ? img[rr][cc] : 0; }));
      const O = Math.floor((N + 2 * pd - 3) / s) + 1, out = [];
      for (let i = 0; i < O; i++) { const row = []; for (let j = 0; j < O; j++) { let t = 0; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) t += P[i * s + a][j * s + b] * K[a][b]; t = Math.round(t * 100) / 100; row.push(+v.r && t < 0 ? 0 : t); } out.push(row); }
      let fin = out, PO = 0; if (v.pl !== '0') { PO = Math.floor(O / 2); fin = Array.from({ length: PO }, (_, i) => Array.from({ length: PO }, (_, j) => { const w = [out[2 * i][2 * j], out[2 * i][2 * j + 1], out[2 * i + 1][2 * j], out[2 * i + 1][2 * j + 1]]; return v.pl === 'max' ? Math.max(...w) : Math.round(w.reduce((x, y) => x + y, 0) / 4 * 100) / 100; })); }
      const idx = Math.min(O * O - 1, Math.floor(v.pos * O * O)), hi = Math.floor(idx / O), hj = idx % O;
      const mx = Math.max(1e-9, ...out.flat().map(Math.abs), ...fin.flat().map(Math.abs));
      const div = x => x > 0 ? `rgba(224,17,95,${0.12 + 0.88 * x / mx})` : x < 0 ? `rgba(28,126,214,${0.12 + 0.88 * -x / mx})` : 'rgba(128,128,128,.08)';
      grid(q('a'), P, { cs: 24, fill: x => `rgb(${255 - x * 25},${255 - x * 25},${255 - x * 25})`, num: x => x, tc: x => x > 4 ? '#fff' : '#333', hl: [hi * s, hj * s, 3, 3] });
      grid(q('b'), K, { cs: 34, fill: x => x > 0 ? 'rgba(224,17,95,.25)' : x < 0 ? 'rgba(28,126,214,.25)' : 'rgba(128,128,128,.08)', num: ff, tc: () => 'var(--ink)', fs: 11 });
      const show = v.pl !== '0' ? fin : out, cs = Math.max(18, Math.floor(288 / show.length));
      grid(q('c'), show, { cs, fill: div, num: show.length <= 12 ? (x => Math.abs(x) >= 100 ? fmt(x, 0) : (Number.isInteger(x) ? x : fmt(x, 1))) : null, tc: x => Math.abs(x) > mx * 0.55 ? '#fff' : 'var(--ink)', fs: cs > 26 ? 10 : 8, hl: v.pl !== '0' ? [Math.floor(hi / 2), Math.floor(hj / 2), 1, 1] : [hi, hj, 1, 1] });
      const terms = []; let sum = 0; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const x = P[hi * s + a][hj * s + b], w = K[a][b]; sum += x * w; if (w) terms.push(`${x}·${w < 0 ? '(' + ff(w) + ')' : ff(w)}`); }
      sum = Math.round(sum * 100) / 100;
      q('calc').innerHTML = L('Vurgulanan pencere', 'Highlighted window') + ` (${L('çıktı satır', 'output row')} ${hi + 1}, ${L('sütun', 'column')} ${hj + 1}): ${terms.join(' + ')} = <b>${fmt(sum, Number.isInteger(sum) ? 0 : 2)}</b>${+v.r && sum < 0 ? ' → ReLU → <b>0</b>' : ''}`;
      const tile = (c, a1, b1) => `<div class="${c}"><b>${a1}</b><span>${b1}</span></div>`;
      q('kp').innerHTML = tile('', `${N}×${N}`, L('girdi', 'input')) + tile('a', `${O}×${O}`, `⌊(${N} + 2·${pd} − 3)/${s}⌋ + 1`) + (v.pl !== '0' ? tile('', `${PO}×${PO}`, L('pooling sonrası', 'after pooling')) : '') + tile('', String(9 + 1), L('bu filtrenin parametresi (9 ağırlık + bias)', 'parameters of this filter (9 weights + bias)'));
      const T = { v: L('Dikey kenar filtresi: solu parlak, sağı koyu bir geçişte büyük pozitif, tersinde büyük negatif değer veriyor; düz bölgelerde 0. Ev ve halkanın sol ve sağ kenarları belirgin, yatay kenarları görünmüyor.', 'Vertical edge filter: a large positive value where bright turns to dark from left to right, a large negative value for the opposite, 0 on flat regions. The left and right edges of the house and the ring stand out; horizontal edges vanish.'),
        h: L('Yatay kenar filtresi: üstü parlak, altı koyu geçişlerde pozitif. Dikey kenar filtresinin 90° dönmüş hâli: çatının ve 7\'nin üst çizgisi belirginleşiyor.', 'Horizontal edge filter: positive where bright on top turns dark below. The vertical edge filter rotated by 90°: the roof and the top bar of the 7 stand out.'),
        sx: L('Sobel x: dikey kenar filtresinin orta satırı 2 ağırlıklı hâli; kenarı biraz daha güçlü ve gürültüye daha dayanıklı yakalar.', 'Sobel x: the vertical edge filter with a weight of 2 in the middle row; it catches edges a bit more strongly and is more robust to noise.'),
        blur: L('Ortalama filtresi: her piksel komşularının ortalaması olur, keskin geçişler yumuşar. Gürültü azaltmada kullanılır.', 'Averaging filter: each pixel becomes the average of its neighbours and sharp transitions soften. Used to reduce noise.'),
        sharp: L('Keskinleştirme: merkezi 5 ile çarpıp 4 komşuyu çıkarıyor; düz bölgelerde piksel değişmiyor (5 − 4 = 1), kenarlarda fark büyüyor.', 'Sharpen: multiplies the centre by 5 and subtracts the 4 neighbours; flat regions stay the same (5 − 4 = 1), and differences grow at edges.'),
        id: L('Kimlik filtresi: sadece merkez 1. Çıktı girdinin aynısı ama padding yoksa kenardan bir piksel kırpılmış. Padding\'i 1 yap: boyut 12×12 korunur.', 'Identity filter: only the centre is 1. The output equals the input, but without padding one pixel is trimmed from each edge. Set padding to 1: the 12×12 size is kept.') };
      q('t').innerHTML = T[v.f] + ' ' + L('Gerçek bir CNN\'de bu 9 sayı elle seçilmez; backpropagation ile öğrenilir ve ilk katmanlarda tam da bu tür kenar dedektörleri ortaya çıkar.', 'In a real CNN these 9 numbers are not chosen by hand; they are learned with backpropagation, and edge detectors like these appear in the first layers on their own.');
    };
    wire(el.querySelector('.ctl'), C, p, draw);
  }
};

SIMS.rnnlab = {
  get title() { return L('RNN ve LSTM: bir sinyali kaç adım hatırlayabilir?', 'RNN and LSTM: how many steps can a signal be remembered?'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const C = [
      { id: 'm', label: L('model', 'model'), opts: [['rnn', 'RNN: h = tanh(x + w·h)'], ['lstm', L('LSTM (tek hücre)', 'LSTM (single cell)')]], val: 'rnn' },
      { id: 'w', label: L('RNN: tekrarlayan ağırlık w', 'RNN: recurrent weight w'), min: 0.2, max: 1.6, step: 0.05, val: 0.8, f: x => fmt(x, 2) },
      { id: 'f', label: L('LSTM: forget gate f', 'LSTM: forget gate f'), min: 0.5, max: 1, step: 0.01, val: 0.97, f: x => fmt(x, 2) },
      { id: 'ig', label: L('LSTM: input gate', 'LSTM: input gate'), opts: [['c', L('sabit 0,5', 'constant 0.5')], ['s', L('öğrenilmiş: sinyalde 1, diğer adımlarda 0,05', 'learned: 1 at the signal, 0.05 elsewhere')]], val: 'c' },
      { id: 'sg', label: L('gürültü σ', 'noise σ'), min: 0, max: 0.5, step: 0.05, val: 0.2, f: x => fmt(x, 2) },
      { id: 'T', label: L('dizi uzunluğu T', 'sequence length T'), min: 10, max: 100, step: 5, val: 40, f: x => fmt(x, 0) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Dizinin 3. adımında bir sinyal geliyor: +1 (kırmızı) ya da −1 (mavi); diğer adımlarda girdi sadece gürültü. Görev: son adımda sinyalin işaretini hatırlamak. Sol: iki senaryoda gizli durum h<sub>t</sub>. Son adımda iki eğri ayrı duruyorsa model hatırlıyor. Sağ: geri geçişte son adımdan t. adıma ulaşan gradient çarpanı |∂h<sub>T</sub>/∂h<sub>t</sub>| (log ölçek). 10⁻⁵\'in altı, o adımdan öğrenme sinyali gelmediği anlamına gelir.', 'A signal arrives at step 3 of the sequence: +1 (red) or −1 (blue); at the other steps the input is only noise. The task: remember the sign of the signal at the last step. Left: the hidden state h<sub>t</sub> in both scenarios. If the two curves are still apart at the last step, the model remembers. Right: the gradient factor reaching step t from the last step in the backward pass, |∂h<sub>T</sub>/∂h<sub>t</sub>| (log scale). Below 10⁻⁵ means no learning signal arrives from that step.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:10px"><svg class="ch" data-k="g"></svg><svg class="ch" data-k="h"></svg></div>
<div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), Z = (() => { let s = 3; const r = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; return Array.from({ length: 100 * 121 }, () => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); }); })();
    const S0 = 3;
    const sim = (v, sign, run) => { const hs = [], grads = [], T = v.T; let h = 0, c = 0; const loc = [];
      for (let t = 1; t <= T; t++) { const x = (t === S0 ? sign : 0) + v.sg * Z[run * 100 + t - 1];
        if (v.m === 'rnn') { h = Math.tanh(x + v.w * h); loc.push(v.w * (1 - h * h)); }
        else { const i = v.ig === 's' ? (t === S0 ? 1 : 0.05) : 0.5, g = Math.tanh(x); c = v.f * c + i * g; h = Math.tanh(c); loc.push(v.f); }
        hs.push(h); }
      // gradient from T back to t: product of local factors from t+1..T (cell path for LSTM)
      let pr = 1; for (let t = T; t >= 1; t--) { grads[t - 1] = pr; pr *= loc[t - 1]; }
      return { hs, grads }; };
    const draw = v => {
      const a = sim(v, 1, 0), b = sim(v, -1, 1), T = v.T; let ok = 0; for (let r = 2; r < 121; r++) { const sg = r % 2 ? 1 : -1, hT = sim(v, sg, r).hs[T - 1]; if (Math.sign(hT) === sg) ok++; } const acc = ok / 119;
      const fr = frame(q('g'), { x0: 1, x1: T, y0: -1.1, y1: 1.1, h: 290, tf: x => fmt(x, 0), xl: 't', yl: 'h' });
      const P = (arr, c) => `<path d="${path(arr.map((y, k) => [k + 1, y]), fr.X, fr.Y)}" fill="none" stroke="${c}" stroke-width="2.3"/>`;
      q('g').innerHTML = fr.ax + `<line x1="${fr.X(S0)}" x2="${fr.X(S0)}" y1="${fr.Y(-1.1)}" y2="${fr.Y(1.1)}" stroke="#f5b700" stroke-width="2" stroke-dasharray="4 3"/><text x="${fr.X(S0) + 4}" y="${fr.T + 12}" font-size="11" style="fill:#c79400">${L('sinyal', 'signal')}</text>` + P(a.hs, '#e0115f') + P(b.hs, '#1c7ed6');
      const lg = t => Math.max(-20, Math.min(4, Math.log10(Math.max(t, 1e-300))));
      const fh = frame(q('h'), { x0: 1, x1: T, y0: -20, y1: 4, h: 290, tf: x => fmt(x, 0), yf: y => '10^' + fmt(y, 0), xl: L('adım t', 'step t') });
      q('h').innerHTML = `<rect x="${fh.L}" y="${fh.Y(4)}" width="${fh.W - fh.L - fh.R}" height="${fh.Y(-5) - fh.Y(4)}" fill="#0a9f6e" opacity=".1"/>` + fh.ax + `<path d="${path(a.grads.map((g, k) => [k + 1, lg(g)]), fh.X, fh.Y)}" fill="none" stroke="#7048e8" stroke-width="2.5"/><line x1="${fh.X(S0)}" x2="${fh.X(S0)}" y1="${fh.Y(-20)}" y2="${fh.Y(4)}" stroke="#f5b700" stroke-width="2" stroke-dasharray="4 3"/>`;
      const gS = a.grads[S0 - 1], tile = (c, x, y) => `<div class="${c}"><b>${x}</b><span>${y}</span></div>`;
      const ge = t => t > 1e-3 && t < 1e4 ? fmt(t, t < 1 ? 3 : 1) : '10^' + fmt(Math.log10(t), 1);
      q('kp').innerHTML = tile(acc > 0.8 ? 'a' : acc < 0.65 ? 'x' : '', pct(acc, 0), L('119 farklı gürültülü dizide son adımda h\'nin işaretinden sinyali doğru bilme oranı (%50 = yazı tura)', 'share of 119 noisy sequences where the sign of h at the last step recovers the signal (50% = coin flip)')) + tile(gS < 1e-5 || gS > 1e4 ? 'x' : 'a', ge(gS), L('sinyal adımına ulaşan gradient çarpanı', 'gradient factor reaching the signal step'));
      let t;
      if (v.m === 'rnn') t = v.w < 0.95 ? L(`w = ${fmt(v.w, 2)} < 1: her adımda gizli durum w·tanh′ ile çarpılıyor ve sinyalin izi katlanarak siliniyor. Gradient de aynı hızla sönüyor (vanishing): ${T - S0} adım geriye ${ge(gS)}. Model 3. adımdaki sinyalden öğrenemez. w'yi 1'in üstüne çıkar.`, `w = ${fmt(v.w, 2)} < 1: at each step the hidden state is multiplied by w·tanh′ and the trace of the signal fades exponentially. The gradient vanishes just as fast: ${ge(gS)} after ${T - S0} steps back. The model can't learn from the signal at step 3. Raise w above 1.`)
        : L(`w = ${fmt(v.w, 2)} ≥ 1: gizli durum +1 ya da −1 civarındaki iki duruma yapışabiliyor; sinyal hangisine düşeceğini belirliyor ve gürültü azsa bu hafıza korunuyor. Ama gürültü durumu öbür tarafa atlatabiliyor ve doymuş tanh'ın türevi ≈ 0 olduğu için gradient yine sönüyor: model bu davranışı öğrenemez. Basit RNN için "hem hatırla hem öğren" dengesi çok dar. LSTM'e geç.`, `w = ${fmt(v.w, 2)} ≥ 1: the hidden state can stick to one of two states near +1 or −1; the signal decides which one, and with little noise this memory survives. But noise can kick the state to the other side, and since a saturated tanh has derivative ≈ 0 the gradient still vanishes: the model can't learn this behaviour. For a plain RNN the balance between remembering and learning is very narrow. Switch to LSTM.`);
      else t = v.ig === 'c' ? L(`LSTM'in hücre durumu c<sub>t</sub> = f·c<sub>t−1</sub> + i·g<sub>t</sub> toplamayla güncelleniyor; gradient bu yoldan f<sup>${T - S0}</sup> = ${ge(gS)} ile geri gidiyor. f'yi 1'e yaklaştır: gradient korunuyor. Ama input gate sabit 0,5 olunca her adımın gürültüsü de hücreye giriyor ve sinyali boğuyor. "Öğrenilmiş" input gate'i seç.`, `The LSTM's cell state is updated by addition, c<sub>t</sub> = f·c<sub>t−1</sub> + i·g<sub>t</sub>; along this path the gradient travels back multiplied by f<sup>${T - S0}</sup> = ${ge(gS)}. Move f towards 1: the gradient survives. But with a constant input gate of 0.5, every step's noise also enters the cell and drowns the signal. Choose the "learned" input gate.`)
        : L(`Kapılar işini yapınca: input gate sinyal geldiğinde açılıyor, gürültüye kapanıyor; forget gate f ≈ 1 ile hücre sinyali ${T - S0} adım taşıyor. Gerçek bir LSTM'de bu kapı değerleri girdiye bakılarak her adımda hesaplanır ve backpropagation ile öğrenilir. f'yi 0,8'e düşür: hafıza kısalıyor.`, `When the gates do their job: the input gate opens when the signal arrives and closes to noise; with forget gate f ≈ 1 the cell carries the signal for ${T - S0} steps. In a real LSTM these gate values are computed from the input at every step and learned with backpropagation. Lower f to 0.8: the memory shortens.`);
      q('t').innerHTML = t;
    };
    wire(el.querySelector('.ctl'), C, p, draw);
  }
};

SIMS.attnlab = {
  get title() { return L('Attention: bir query hangi key\'lere bakar?', 'Attention: which keys does a query look at?'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const TK = () => en() ? ['the', 'cat', 'drank', 'milk', 'because', 'it', 'was', 'hungry'] : ['kedi', 'sütü', 'içti', 'çünkü', 'o', 'çok', 'acıkmıştı', '.'];
    const C = [
      { id: 'qi', label: L('soran kelime (query)', 'asking word (query)'), opts: TK().map((w, i) => [String(i), w]), val: en() ? '5' : '4' },
      { id: 'a', label: L('query yönü (açı)', 'query direction (angle)'), min: 0, max: 355, step: 5, val: 25, f: x => fmt(x, 0) + '°' },
      { id: 'len', label: L('query uzunluğu (keskinlik)', 'query length (sharpness)'), min: 0, max: 5, step: 0.1, val: 2.5, f: x => fmt(x, 1) },
      { id: 'm', label: L('causal mask (GPT gibi)', 'causal mask (like GPT)'), opts: [['0', L('kapalı (BERT gibi, her yöne bakar)', 'off (like BERT, looks both ways)')], ['1', L('açık (sadece önceki kelimeler)', 'on (earlier words only)')]], val: '0' }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Her kelimenin bir key vektörü var (gri oklar; gerçekte yüzlerce boyutlu, burada 2 boyuta indirdik). Soran kelimenin query vektörü kırmızı ok. Skor = query · key: query bir key\'le aynı yöne bakıyorsa skor büyük. Softmax skorları toplamı 1 olan ağırlıklara çevirir (sağdaki çubuklar). Çıktı, value vektörlerinin bu ağırlıklarla ortalaması. Query\'yi uzatmak skorların farkını büyütür: attention keskinleşir.', 'Each word has a key vector (grey arrows; really hundreds of dimensions, here reduced to 2). The asking word\'s query vector is the red arrow. Score = query · key: if the query points the same way as a key, the score is large. Softmax turns the scores into weights that sum to 1 (bars on the right). The output is the average of the value vectors with these weights. Lengthening the query widens the gaps between scores: attention gets sharper.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:10px"><svg class="ch" data-k="g"></svg><svg class="ch" data-k="h"></svg></div>
<div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`);
    const ANG = en() ? [200, 35, 120, 260, 300, 15, 160, 95] : [35, 75, 120, 260, 15, 300, 95, 200], RAD = en() ? [0.6, 1.4, 1.2, 0.7, 0.8, 1.0, 0.6, 1.1] : [1.4, 1.2, 1.2, 0.7, 1.0, 0.6, 1.1, 0.5];
    const KEYS = ANG.map((a, i) => [RAD[i] * Math.cos(a * Math.PI / 180), RAD[i] * Math.sin(a * Math.PI / 180)]);
    const cols = ['#1c7ed6', '#e0115f', '#0a9f6e', '#f08c00', '#7048e8', '#0b7285', '#c2255c', '#868e96'];
    const draw = v => {
      const toks = TK(), qi = +v.qi, qv = [v.len * Math.cos(v.a * Math.PI / 180), v.len * Math.sin(v.a * Math.PI / 180)];
      const vis = toks.map((_, j) => !(+v.m) || j <= qi), sc = KEYS.map(k => k[0] * qv[0] + k[1] * qv[1]);
      const mx = Math.max(...sc.filter((_, j) => vis[j])), ex = sc.map((s, j) => vis[j] ? Math.exp(s - mx) : 0), Z = ex.reduce((a, b) => a + b, 0), w = ex.map(e => e / Z);
      const fr = frame(q('g'), { x0: -2.2, x1: 2.2, y0: -2.2, y1: 2.2, h: 320, tf: x => fmt(x, 0), yt: false });
      const arrow = (x, y, c, wdt, dash) => `<line x1="${fr.X(0)}" y1="${fr.Y(0)}" x2="${fr.X(x)}" y2="${fr.Y(y)}" stroke="${c}" stroke-width="${wdt}"${dash ? ' stroke-dasharray="4 3"' : ''}/><circle cx="${fr.X(x)}" cy="${fr.Y(y)}" r="${wdt + 1.5}" fill="${c}"/>`;
      let s = fr.ax + `<line x1="${fr.X(0)}" x2="${fr.X(0)}" y1="${fr.Y(-2.2)}" y2="${fr.Y(2.2)}" stroke="var(--ink)" opacity=".25"/><line x1="${fr.X(-2.2)}" x2="${fr.X(2.2)}" y1="${fr.Y(0)}" y2="${fr.Y(0)}" stroke="var(--ink)" opacity=".25"/>`;
      KEYS.forEach((k, j) => { s += `<g opacity="${vis[j] ? 1 : 0.25}">` + arrow(k[0], k[1], cols[j], 1.5 + 5 * w[j]) + `<text x="${fr.X(k[0] * 1.13)}" y="${fr.Y(k[1] * 1.13) + 4}" text-anchor="middle" font-size="12" style="fill:${cols[j]}">${toks[j]}</text></g>`; });
      const ql = Math.min(2.1, v.len), qd = [ql * Math.cos(v.a * Math.PI / 180), ql * Math.sin(v.a * Math.PI / 180)];
      s += arrow(qd[0], qd[1], 'var(--ink)', 2.5, true) + `<text x="${fr.X(qd[0]) + 6}" y="${fr.Y(qd[1]) - 6}" font-size="12" font-weight="bold" style="fill:var(--ink)">q(${toks[qi]})</text>`;
      q('g').innerHTML = s;
      const h = q('h'), W = Math.max(280, h.clientWidth || 600), H = 320, bh = (H - 30) / toks.length; h.setAttribute('viewBox', `0 0 ${W} ${H}`); h.style.height = H + 'px';
      let b = `<text x="4" y="14" font-size="12" style="fill:var(--ink)">${L('kelime · skor → ağırlık', 'word · score → weight')}</text>`;
      toks.forEach((t, j) => { const y = 24 + j * bh, bw = (W - 190) * w[j];
        b += `<text x="4" y="${y + bh / 2 + 4}" font-size="12" style="fill:${cols[j]}" opacity="${vis[j] ? 1 : 0.4}">${t}${j === qi ? ' ←' : ''}</text><text x="${W - 100}" y="${y + bh / 2 + 4}" font-size="11" style="fill:var(--ink)" opacity=".7">${vis[j] ? fmt(sc[j], 2) : L('maskeli', 'masked')}</text>`;
        b += `<rect x="90" y="${y + 3}" width="${Math.max(1, bw)}" height="${bh - 6}" fill="${cols[j]}" opacity=".8"/><text x="${94 + bw}" y="${y + bh / 2 + 4}" font-size="11" style="fill:var(--ink)">${vis[j] ? pct(w[j], 0) : ''}</text>`; });
      h.innerHTML = b;
      const ent = Math.max(0, -w.reduce((a, x) => a + (x > 0 ? x * Math.log2(x) : 0), 0)), top = w.indexOf(Math.max(...w)), nv = vis.filter(Boolean).length;
      const tile = (c, a1, b1) => `<div class="${c}"><b>${a1}</b><span>${b1}</span></div>`;
      q('kp').innerHTML = tile('a', toks[top] + ' ' + pct(w[top], 0), L('en çok bakılan kelime', 'most attended word')) + tile('', fmt(ent, 2) + ' / ' + fmt(Math.log2(nv), 2) + ' bit', L('attention entropisi / en fazla', 'attention entropy / maximum'));
      q('t').innerHTML = v.len < 0.3 ? L('Query neredeyse sıfır: bütün skorlar ≈ 0, softmax her kelimeye eşit ağırlık veriyor (entropi en fazla). Bu kelime hiçbir şeye "odaklanmıyor".', 'The query is almost zero: all scores ≈ 0 and softmax gives every word equal weight (maximum entropy). This word isn\'t "focusing" on anything.') :
        (+v.m ? L(`Causal mask açık: "${toks[qi]}" sadece kendisine ve önceki kelimelere bakabiliyor; gelecek kelimelerin skoru −∞ yapılıyor, softmax sonrası ağırlıkları 0. GPT gibi metin üreten modeller böyle çalışır: bir sonraki kelimeyi tahmin ederken geleceği göremez.`, `Causal mask on: "${toks[qi]}" can look only at itself and earlier words; future words get a score of −∞ and weight 0 after softmax. Text-generating models such as GPT work this way: predicting the next word, they can't see the future.`) :
        L(`Query'yi "${toks[top]}" key'inin yönüne çevirmek o kelimenin ağırlığını artırıyor. Uzunluğu 5'e çıkar: ağırlığın neredeyse tamamı tek kelimeye gidiyor (sert seçim); 1'e indir: dağılıyor. Gerçek modelde skorlar √d<sub>k</sub>'ya bölünür, çünkü yüksek boyutta nokta çarpımları kendiliğinden büyür ve softmax'ı gereksiz yere sertleştirir. Bir zamir için iyi bir attention head, query'sini ilgili isme çevirmeyi öğrenir: "${toks[qi]}" → "${en() ? 'cat' : 'kedi'}".`, `Turning the query towards the "${toks[top]}" key increases that word's weight. Raise the length to 5: almost all the weight goes to one word (a hard choice); lower it to 1: it spreads out. In a real model the scores are divided by √d<sub>k</sub>, because dot products grow by themselves in high dimensions and would make the softmax needlessly hard. For a pronoun, a good attention head learns to point its query at the right noun: "${toks[qi]}" → "${en() ? 'cat' : 'kedi'}".`));
    };
    wire(el.querySelector('.ctl'), C, p, draw);
  }
};

SIMS.aelab = {
  get title() { return L('Autoencoder: 2 boyutlu veriyi 1 sayıya sıkıştırıp geri açmak', 'Autoencoder: squeezing 2-D data into 1 number and back'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const C = [
      { id: 'd', label: L('veri', 'data'), opts: [['line', L('doğru', 'line')], ['arc', L('yay', 'arc')], ['sine', L('dalga', 'wave')]], val: 'arc' },
      { id: 'm', label: L('model', 'model'), opts: [['lin', L('doğrusal 2 → 1 → 2 (= PCA)', 'linear 2 → 1 → 2 (= PCA)')], ['nl', L('doğrusal olmayan 2 → 16 → 1 → 16 → 2 (tanh)', 'nonlinear 2 → 16 → 1 → 16 → 2 (tanh)')]], val: 'nl' },
      { id: 'dn', label: L('denoising: eğitimde girdiye gürültü σ', 'denoising: input noise σ during training'), min: 0, max: 0.3, step: 0.05, val: 0, f: x => fmt(x, 2) },
      { id: 'an', label: L('test edilen anomali sayısı', 'number of anomalies tested'), min: 0, max: 12, step: 1, val: 8, f: x => fmt(x, 0) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('Mavi noktalar normal veri: 2 boyutlu ama aslında tek bir eğri üzerinde. Autoencoder her noktayı tek bir sayıya (z, darboğaz) sıkıştırıp tekrar 2 boyuta açmayı öğreniyor; gri çizgiler noktadan yeniden kurulmuş hâline gidiyor, mor eğri decoder\'ın z\'nin bütün değerleri için ürettiği "öğrenilmiş manifold". Kırmızı noktalar eğitimde hiç görülmemiş anomaliler. Sağda yeniden kurma hatalarının histogramı ve normal verinin %99\'unu kapsayan eşik.', 'Blue points are normal data: 2-D, but really lying on a single curve. The autoencoder learns to squeeze each point into one number (z, the bottleneck) and expand it back to 2-D; grey lines join each point to its reconstruction, and the purple curve is the "learned manifold" the decoder produces for every value of z. Red points are anomalies never seen in training. Right: a histogram of reconstruction errors and the threshold covering 99% of the normal data.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:4px 20px">${controls(C, p)}</div>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:10px"><svg class="ch" data-k="g"></svg><svg class="ch" data-k="h"></svg></div>
<div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), H = 16, EP = 700, lr = 0.02;
    const mk = s => { let seed = s; const r = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; return { u: r, g: () => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); } }; };
    const gen = d => { const R = mk(21), P = []; for (let i = 0; i < 140; i++) { const t = R.u(); let x, y;
      if (d === 'line') { x = -1 + 2 * t; y = 0.5 * x; } else if (d === 'arc') { const a = Math.PI * t; x = Math.cos(a); y = Math.sin(a) - 0.3; } else { x = -1 + 2 * t; y = 0.6 * Math.sin(3.2 * x); }
      P.push([x + 0.04 * R.g(), y + 0.04 * R.g()]); } return P; };
    const ANOM = [[0, -0.35], [0.1, 0.1], [-0.6, -1], [0.8, 0.95], [-0.9, 0.9], [0.5, -0.8], [0, 1.15], [-0.2, -0.05], [1.1, -0.6], [-1.1, -0.5], [0.4, 0.3], [-0.45, 0.25]];
    const train = (X, v) => { const R = mk(9), nl = v.m === 'nl', sh = nl ? { A: [H, 2], a: [H], B: [1, H], b: [1], Cw: [H, 1], c: [H], D: [2, H], dd: [2] } : { B: [1, 2], b: [1], D: [2, 1], dd: [2] };
      const P = {}, M = {}, V = {}; for (const k in sh) { const n = sh[k].reduce((x, y) => x * y, 1), fan = sh[k].length > 1 ? sh[k][1] : 1; P[k] = Float64Array.from({ length: n }, () => sh[k].length > 1 ? R.g() / Math.sqrt(fan) : 0); M[k] = new Float64Array(n); V[k] = new Float64Array(n); }
      const enc = x => { if (!nl) { const z = P.B[0] * x[0] + P.B[1] * x[1] + P.b[0]; return { z }; } const h = new Float64Array(H); for (let j = 0; j < H; j++) h[j] = Math.tanh(P.A[j * 2] * x[0] + P.A[j * 2 + 1] * x[1] + P.a[j]); let z = P.b[0]; for (let j = 0; j < H; j++) z += P.B[j] * h[j]; return { h, z }; };
      const dec = z => { if (!nl) return { o: [P.D[0] * z + P.dd[0], P.D[1] * z + P.dd[1]] }; const g = new Float64Array(H); for (let j = 0; j < H; j++) g[j] = Math.tanh(P.Cw[j] * z + P.c[j]); const o = [P.dd[0], P.dd[1]]; for (let j = 0; j < H; j++) { o[0] += P.D[j] * g[j]; o[1] += P.D[H + j] * g[j]; } return { g, o }; };
      const n = X.length;
      for (let e = 1; e <= EP; e++) { const G = {}; for (const k in P) G[k] = new Float64Array(P[k].length);
        for (const xc of X) { const xi = v.dn ? [xc[0] + v.dn * R.g(), xc[1] + v.dn * R.g()] : xc, E = enc(xi), Dd = dec(E.z), r = [2 * (Dd.o[0] - xc[0]) / n, 2 * (Dd.o[1] - xc[1]) / n];
          let gz = 0;
          if (!nl) { G.D[0] += r[0] * E.z; G.D[1] += r[1] * E.z; G.dd[0] += r[0]; G.dd[1] += r[1]; gz = r[0] * P.D[0] + r[1] * P.D[1]; G.B[0] += gz * xi[0]; G.B[1] += gz * xi[1]; G.b[0] += gz; }
          else { G.dd[0] += r[0]; G.dd[1] += r[1]; for (let j = 0; j < H; j++) { G.D[j] += r[0] * Dd.g[j]; G.D[H + j] += r[1] * Dd.g[j]; const gg = (r[0] * P.D[j] + r[1] * P.D[H + j]) * (1 - Dd.g[j] ** 2); G.Cw[j] += gg * E.z; G.c[j] += gg; gz += gg * P.Cw[j]; }
            G.b[0] += gz; for (let j = 0; j < H; j++) { G.B[j] += gz * E.h[j]; const gh = gz * P.B[j] * (1 - E.h[j] ** 2); G.A[j * 2] += gh * xi[0]; G.A[j * 2 + 1] += gh * xi[1]; G.a[j] += gh; } } }
        const b1 = 1 - 0.9 ** e, b2 = 1 - 0.999 ** e; for (const k in P) { const w = P[k], g = G[k], m = M[k], s = V[k]; for (let t = 0; t < w.length; t++) { m[t] = 0.9 * m[t] + 0.1 * g[t]; s[t] = 0.999 * s[t] + 0.001 * g[t] * g[t]; w[t] -= lr * m[t] / b1 / (Math.sqrt(s[t] / b2) + 1e-8); } } }
      return { rec: x => dec(enc(x).z).o, code: x => enc(x).z, dec: z => dec(z).o }; };
    const draw = v => {
      const X = gen(v.d), A = ANOM.slice(0, v.an), net = train(X, v), err = x => { const o = net.rec(x); return (o[0] - x[0]) ** 2 + (o[1] - x[1]) ** 2; };
      const eN = X.map(err), eA = A.map(err), srt = eN.slice().sort((a, b) => a - b), thr = srt[Math.floor(0.99 * (srt.length - 1))], caught = eA.filter(e => e > thr).length, mse = eN.reduce((a, b) => a + b, 0) / eN.length;
      const fr = frame(q('g'), { x0: -1.4, x1: 1.4, y0: -1.3, y1: 1.3, h: 320, tf: x => fmt(x, 1) });
      let s = fr.ax; const pl = (pts, c, r, op) => pts.map(pt => `<circle cx="${fr.X(pt[0])}" cy="${fr.Y(pt[1])}" r="${r}" fill="${c}" opacity="${op}"/>`).join('');
      X.concat(A).forEach(pt => { const o = net.rec(pt); s += `<line x1="${fr.X(pt[0])}" y1="${fr.Y(pt[1])}" x2="${fr.X(Math.max(-1.4, Math.min(1.4, o[0])))}" y2="${fr.Y(Math.max(-1.3, Math.min(1.3, o[1])))}" stroke="#868e96" opacity=".6"/>`; });
      const zs = X.map(net.code), z0 = Math.min(...zs), z1 = Math.max(...zs), zr = z1 - z0 || 1, man = [];
      for (let i = 0; i <= 120; i++) { const o = net.dec(z0 - 0.1 * zr + 1.2 * zr * i / 120); man.push([Math.max(-1.4, Math.min(1.4, o[0])), Math.max(-1.3, Math.min(1.3, o[1]))]); }
      s += `<path d="${path(man, fr.X, fr.Y)}" fill="none" stroke="#7048e8" stroke-width="3" opacity=".85"/>` + pl(X, '#1c7ed6', 3.2, 0.8) + A.map((pt, i) => `<circle cx="${fr.X(pt[0])}" cy="${fr.Y(pt[1])}" r="5.5" fill="${eA[i] > thr ? '#e0115f' : 'none'}" stroke="#e0115f" stroke-width="2"/>`).join('');
      q('g').innerHTML = s;
      const lg = e => Math.log10(Math.max(1e-5, e)), all = eN.concat(eA).map(lg), lo = Math.floor(Math.min(...all)), hi = Math.max(lo + 1, Math.ceil(Math.max(...all))), NB = 30, cn = new Array(NB).fill(0), ca = new Array(NB).fill(0);
      const bin = e => Math.min(NB - 1, Math.max(0, Math.floor((lg(e) - lo) / (hi - lo) * NB))); eN.forEach(e => cn[bin(e)]++); eA.forEach(e => ca[bin(e)]++);
      const fh = frame(q('h'), { x0: lo, x1: hi, y0: 0, y1: Math.max(...cn, ...ca, 1) * 1.15, h: 320, tf: x => '10^' + fmt(x, 0), yt: false, xl: L('yeniden kurma hatası (log)', 'reconstruction error (log)') });
      let b = fh.ax; for (let k = 0; k < NB; k++) { const x0 = lo + k * (hi - lo) / NB, w = fh.X(x0 + (hi - lo) / NB) - fh.X(x0) - 1;
        if (cn[k]) b += `<rect x="${fh.X(x0)}" y="${fh.Y(cn[k])}" width="${Math.max(1, w)}" height="${fh.Y(0) - fh.Y(cn[k])}" fill="#1c7ed6" opacity=".7"/>`;
        if (ca[k]) b += `<rect x="${fh.X(x0)}" y="${fh.Y(ca[k])}" width="${Math.max(1, w)}" height="${fh.Y(0) - fh.Y(ca[k])}" fill="#e0115f" opacity=".8"/>`; }
      b += `<line x1="${fh.X(lg(thr))}" x2="${fh.X(lg(thr))}" y1="${fh.Y(0)}" y2="${fh.T}" stroke="#f08c00" stroke-width="2.5" stroke-dasharray="5 3"/><text x="${fh.X(lg(thr)) + 4}" y="${fh.T + 12}" font-size="11" style="fill:#f08c00">${L('eşik (normalin %99\'u)', 'threshold (99% of normal)')}</text>`;
      q('h').innerHTML = b;
      const tile = (c, a1, b1) => `<div class="${c}"><b>${a1}</b><span>${b1}</span></div>`;
      q('kp').innerHTML = tile(mse < 0.01 ? 'a' : mse > 0.03 ? 'x' : '', fmt(mse, 4), L('normal verinin ortalama yeniden kurma hatası', 'mean reconstruction error of normal data')) + tile('', fmt(thr, 4), L('anomali eşiği', 'anomaly threshold')) + (v.an ? tile(caught / v.an > 0.7 ? 'a' : 'x', `${caught} / ${v.an}`, L('yakalanan anomali', 'anomalies caught')) : '');
      q('t').innerHTML = v.m === 'lin' ? (v.d === 'line' ? L('Veri bir doğru üzerinde ve doğrusal autoencoder tam olarak PCA\'nın birinci bileşenini buluyor: hata gürültü seviyesinde. Doğrudan uzak anomaliler büyük hata veriyor.', 'The data lie on a line and the linear autoencoder finds exactly PCA\'s first component: the error is at the noise level. Anomalies far from the line give large errors.') : L('Doğrusal autoencoder sadece bir doğruya izdüşüm yapabiliyor (PCA). Veri eğri olduğu için normal noktaların hatası da büyük; eşik yükseliyor ve anomaliler normalden ayırt edilemiyor. Modeli doğrusal olmayana çevir.', 'A linear autoencoder can only project onto a line (PCA). Because the data are curved, normal points also have large errors; the threshold rises and anomalies can\'t be told apart from normal data. Switch to the nonlinear model.'))
        : L(`Doğrusal olmayan autoencoder eğriyi takip eden bir 1 boyutlu manifold öğreniyor (mor): normal noktalar ona yakın, hata küçük. Manifolddan uzak anomaliler büyük hatayla eşiği aşıyor. Manifoldun yakınına düşen bir anomali (ör. eğrinin hemen yanında) yakalanamaz: autoencoder "bu nokta tipik bir yerde mi?" sorusunu değil, "bu nokta öğrendiğim yapıya uyuyor mu?" sorusunu cevaplar. ${v.dn ? 'Denoising açık: model gürültülü girdiyi temiz hâline götürmeyi öğreniyor; manifold daha pürüzsüz.' : 'Denoising\'i aç: manifold pürüzsüzleşir.'}`, `The nonlinear autoencoder learns a 1-D manifold that follows the curve (purple): normal points lie close to it with small errors. Anomalies far from the manifold exceed the threshold with large errors. An anomaly that falls near the manifold (right next to the curve, say) can't be caught: an autoencoder answers "does this point fit the structure I learned?", not "is this point in a typical place?". ${v.dn ? 'Denoising is on: the model learns to map noisy inputs back to clean ones; the manifold is smoother.' : 'Turn on denoising: the manifold gets smoother.'}`);
    };
    let tm, first = true; wire(el.querySelector('.ctl'), C, p, v => { if (first) { first = false; draw({ ...v }); return; } clearTimeout(tm); tm = setTimeout(() => draw({ ...v }), 120); });
  }
};

SIMS.multitest = {
  get title() { return L('Çoklu test: Bonferroni, Holm ve Benjamini-Hochberg', 'Multiple testing: Bonferroni, Holm and Benjamini-Hochberg'); },
  mount(el) {
    const p = 'v' + (uid++) + '_';
    const C = [
      { id: 'm', label: L('test sayısı m', 'number of tests m'), opts: [['10', '10'], ['20', '20'], ['100', '100'], ['1000', '1.000']], val: '100' },
      { id: 'pi', label: L('gerçek etkisi olan testlerin payı', 'share of tests with a real effect'), min: 0, max: 0.5, step: 0.05, val: 0.1, f: x => pct(x, 0) },
      { id: 'd', label: L('gerçek etkinin büyüklüğü (z birimi)', 'size of the real effect (z units)'), min: 1, max: 5, step: 0.25, val: 3, f: x => fmt(x, 2) },
      { id: 'mt', label: L('yöntem', 'method'), opts: [['none', L('düzeltme yok (her p < 0,05)', 'no correction (each p < 0.05)')], ['bonf', 'Bonferroni'], ['holm', 'Holm'], ['bh', 'Benjamini-Hochberg (FDR)']], val: 'none' },
      { id: 'seed', label: L('yeni veri (tohum)', 'new data (seed)'), min: 1, max: 20, step: 1, val: 1, f: x => fmt(x, 0) }];
    el.innerHTML = `<span class="tag">Simulation</span><h3>${this.title}</h3>
<p class="lead">${L('m tane test yapılıyor; bazılarında gerçek bir etki var (kırmızı), geri kalanında yok (gri, H₀ doğru). Noktalar p-value\'lar, küçükten büyüğe sıralı (dikey eksen log ölçek). Kesikli çizgiler: düzeltmesiz eşik 0,05 (turuncu), Bonferroni 0,05/m (mor), Benjamini-Hochberg doğrusu (k/m)·0,05 (yeşil). Seçili yöntemin reddettiği testler içi dolu. Alttaki iki kutu aynı ayarla 300 kez tekrarlanan deneyden.', 'm tests are run; some have a real effect (red), the rest don\'t (grey, H₀ true). The points are the p-values sorted from smallest to largest (vertical axis on a log scale). Dashed lines: the uncorrected threshold 0.05 (orange), Bonferroni 0.05/m (purple), the Benjamini-Hochberg line (k/m)·0.05 (green). Tests rejected by the selected method are filled. The last two tiles come from repeating the experiment 300 times with the same settings.')}</p>
<div class="ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:4px 20px">${controls(C, p)}</div>
<svg class="ch" data-k="g"></svg><div class="kp" data-k="kp"></div><p class="note" data-k="t"></p>`;
    const q = k => el.querySelector(`[data-k=${k}]`), A = 0.05;
    const mk = s => { let seed = s; const r = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; return () => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); }; };
    const pv = z => Math.max(1e-16, 2 * (1 - Phi(Math.abs(z))));
    const run = (m, n1, d, g) => { const T = []; for (let i = 0; i < m; i++) { const t = i < n1; T.push({ t, p: pv((t ? d : 0) + g()) }); } return T.sort((a, b) => a.p - b.p); };
    const reject = (T, mt) => { const m = T.length; let k = 0;
      if (mt === 'none') k = T.filter(x => x.p < A).length;
      else if (mt === 'bonf') k = T.filter(x => x.p <= A / m).length;
      else if (mt === 'holm') { while (k < m && T[k].p <= A / (m - k)) k++; }
      else { for (let i = m - 1; i >= 0; i--) if (T[i].p <= (i + 1) / m * A) { k = i + 1; break; } }
      return k; };
    const draw = v => {
      const m = +v.m, n1 = Math.round(v.pi * m), T = run(m, n1, v.d, mk(v.seed * 7919)), k = reject(T, v.mt);
      const V = T.slice(0, k).filter(x => !x.t).length, S = k - V;
      const show = Math.min(m, Math.max(30, Math.min(100, 3 * Math.max(k, n1)))), lo = -8;
      const fr = frame(q('g'), { x0: 0, x1: show + 1, y0: lo, y1: 0, h: 320, tf: x => fmt(x, 0), yf: y => '10^' + fmt(y, 0), xl: L(`sıra k (ilk ${show} test)`, `rank k (first ${show} tests)`), yl: 'p' });
      const ly = x => Math.max(lo, Math.log10(x)), ln = (f, c) => `<path d="${path(curve(x => ly(f(x)), 0.5, show + 0.5, 200), fr.X, fr.Y)}" fill="none" stroke="${c}" stroke-width="2" stroke-dasharray="6 4"/>`;
      let s = fr.ax + ln(() => A, '#f08c00') + ln(() => A / m, '#7048e8') + ln(x => x / m * A, '#0a9f6e');
      T.slice(0, show).forEach((x, i) => { const c = x.t ? '#e0115f' : '#868e96'; s += `<circle cx="${fr.X(i + 1)}" cy="${fr.Y(ly(x.p))}" r="4" fill="${i < k ? c : 'none'}" stroke="${c}" stroke-width="1.6"/>`; });
      q('g').innerHTML = s;
      let fw = 0, fdr = 0, pw = 0; const g2 = mk(v.seed * 104729 + 1);
      for (let r = 0; r < 300; r++) { const T2 = run(m, n1, v.d, g2), k2 = reject(T2, v.mt), V2 = T2.slice(0, k2).filter(x => !x.t).length; if (V2 > 0) fw++; fdr += k2 ? V2 / k2 : 0; pw += n1 ? (k2 - V2) / n1 : 0; }
      fw /= 300; fdr /= 300; pw /= 300;
      const tile = (c, a1, b1) => `<div class="${c}"><b>${a1}</b><span>${b1}</span></div>`;
      q('kp').innerHTML = tile('', `${k}`, L('keşif (reddedilen H₀)', 'discoveries (H₀ rejected)')) + tile(V ? 'x' : 'a', `${V}`, L('bunlardan sahte olan', 'of which false')) + tile('', n1 ? `${S} / ${n1}` : '—', L('bulunan gerçek etkiler', 'real effects found')) + tile(fw > 0.06 ? 'x' : 'a', pct(fw, 0), L('FWER: en az bir sahte keşif olasılığı (300 deney)', 'FWER: chance of at least one false discovery (300 runs)')) + tile(fdr > 0.06 ? 'x' : 'a', pct(fdr, 1), L('FDR: keşiflerin ortalama sahte payı (300 deney)', 'FDR: average false share of discoveries (300 runs)')) + (n1 ? tile('', pct(pw, 0), L('power: gerçek etkilerin bulunma oranı (300 deney)', 'power: share of real effects found (300 runs)')) : '');
      const T0 = { none: L(`Düzeltme yok: her test %5 hata payıyla. ${m - n1} gerçekten boş testin yaklaşık %5'i, yani ${fmt((m - n1) * 0.05, 1)} tanesi, tesadüfen "anlamlı" çıkar. En az bir sahte keşif olasılığı ${pct(fw, 0)}.`, `No correction: each test with a 5% error rate. About 5% of the ${m - n1} truly empty tests, i.e. ${fmt((m - n1) * 0.05, 1)} of them, come out "significant" by chance. The chance of at least one false discovery is ${pct(fw, 0)}.`),
        bonf: L(`Bonferroni her p'yi 0,05/${m} = ${fmt(A / m, A / m < 0.001 ? 5 : 4)} ile karşılaştırıyor: en az bir sahte keşif olasılığı %5'in altında kalıyor, ama gerçek etkilerin de çoğunu kaçırabiliyor (power ${pct(pw, 0)}). m büyüdükçe bu bedel artıyor.`, `Bonferroni compares each p with 0.05/${m} = ${fmt(A / m, A / m < 0.001 ? 5 : 4)}: the chance of at least one false discovery stays under 5%, but it may miss many real effects too (power ${pct(pw, 0)}). The cost grows with m.`),
        holm: L('Holm sıralı p\'leri 0,05/m, 0,05/(m−1), ... ile karşılaştırıp ilk başarısızlıkta duruyor. Aynı FWER garantisini veriyor ve her zaman Bonferroni kadar ya da ondan fazla keşif yapıyor; Bonferroni yerine kullanmamak için bir sebep yok.', 'Holm compares the sorted p-values with 0.05/m, 0.05/(m−1), ... and stops at the first failure. It gives the same FWER guarantee and always makes at least as many discoveries as Bonferroni; there is no reason to use Bonferroni instead.'),
        bh: L(`Benjamini-Hochberg yeşil doğrunun altında kalan en büyük sıralı p'yi buluyor ve ondan küçük her şeyi reddediyor. Garanti farklı: "hiç hata yapma" değil, "keşiflerimin ortalama en fazla %5'i sahte olsun". Çok sayıda testte Bonferroni'den çok daha fazla gerçek etki buluyor (power ${pct(pw, 0)}). Gerçek etki payını 0'a çek: o zaman BH de FWER'i korur.`, `Benjamini-Hochberg finds the largest sorted p-value below the green line and rejects everything smaller. The guarantee is different: not "make no errors" but "on average at most 5% of my discoveries are false". With many tests it finds far more real effects than Bonferroni (power ${pct(pw, 0)}). Set the share of real effects to 0: then BH controls the FWER too.`) };
      q('t').innerHTML = T0[v.mt];
    };
    let tm, first = true; wire(el.querySelector('.ctl'), C, p, v => { if (first) { first = false; draw({ ...v }); return; } clearTimeout(tm); tm = setTimeout(() => draw({ ...v }), 100); });
  }
};

window.SIMS = SIMS;
window.FIGS = FIGS;
window.SimKit = { erf, Phi, pdf, invPhi, randn, fmt, pct, nice, frame, path, area, curve, controls, wire };
}
