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
  el.innerHTML = `<div class="mult">${items.map((_, i) => `<div><svg class="ch" data-i="${i}" role="img"></svg><p class="cap" data-c="${i}"></p></div>`).join('')}</div>${cap ? `<p class="cap">${cap}</p>` : ''}`;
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

window.SIMS = SIMS;
window.FIGS = FIGS;
window.SimKit = { erf, Phi, pdf, invPhi, randn, fmt, pct, nice, frame, path, area, curve, controls, wire };
}
