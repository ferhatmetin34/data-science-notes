## Why does this topic exist?

So far we have looked at time series in the **time domain**: how today's value depends on yesterday's, how a shock dies out. The same series can be seen from another angle: it can be written as a sum of waves oscillating at different speeds. This view is called the **frequency domain**. If a series has an 11-year cycle, a weekly pattern, or a particular speed in a machine's vibration, these appear clearly as separate peaks in the frequency domain; in the time domain they blend together.

This page explains two tools. The **Fourier transform** breaks a series into sines and cosines and, through the **periodogram**, shows which frequencies are strong. Fourier methods assume the pattern stays the same throughout the series. If the pattern changes over time (a jump, a short burst of vibration), the **wavelet** transform is used: a wavelet answers both "which frequency" and "when" together. The Fourier seasonality on the [Prophet](#prophet) page and the autocorrelation on the [ACF](#acf-pacf) page are directly connected to the concepts on this page.

**In short:** the frequency domain sees a series as a sum of waves at different speeds; the Fourier transform finds these waves, and the wavelet transform also shows when they appear.

## Discrete Fourier transform (DFT)

For a series of $n$ observations $x_0, \dots, x_{n-1}$, the **discrete Fourier transform** (DFT) values are defined as:

$$X_k = \sum_{t=0}^{n-1} x_t\, e^{-2\pi i\,kt/n} = \sum_{t=0}^{n-1} x_t\cos\!\left(\frac{2\pi kt}{n}\right) - i\sum_{t=0}^{n-1} x_t\sin\!\left(\frac{2\pi kt}{n}\right), \qquad k = 0, \dots, n-1$$

**Terms:**
- $X_k$: the coefficient at the $k$-th **Fourier frequency**; a complex number.
- $f_k = k/n$: the frequency in "cycles per sample". Its period is $1/f_k = n/k$ samples.
- The real part measures how much the series overlaps with the cosine at that frequency; the imaginary part (with a minus sign) with the sine.
- $|X_k|$: proportional to the size of the wave at that frequency; the angle of $X_k$ gives the wave's phase (where its peak is).

The DFT is in fact a regression: it regresses the series on the columns $\cos(2\pi kt/n)$ and $\sin(2\pi kt/n)$. At the Fourier frequencies these columns are **orthogonal**, so each coefficient is computed separately with a single sum. The transform is lossless: the **inverse DFT** $x_t = \frac1n\sum_k X_k e^{2\pi i kt/n}$ returns the series exactly. **Parseval's identity** says that the total "energy" of the series is distributed over the frequencies: $\sum_t x_t^2 = \frac1n\sum_k |X_k|^2$.

For a real series $X_{n-k}$ is the complex conjugate of $X_k$; so only the frequencies $k = 0, \dots, \lfloor n/2 \rfloor$ carry new information. $X_0 = \sum_t x_t$, i.e. $n$ times the mean.

**Worked example.** We counted the vehicles passing a junction in four time slots (hundreds of vehicles): $x = (2, 4, 2, 0)$. Let us compute the $n = 4$-point DFT step by step; each cell is $x_t \cos(2\pi kt/4)$ or $-x_t \sin(2\pi kt/4)$.

| $k$ | $t = 0$ ($x = 2$) | $t = 1$ ($x = 4$) | $t = 2$ ($x = 2$) | $t = 3$ ($x = 0$) | $\operatorname{Re} X_k$ | $\operatorname{Im} X_k$ | $\lvert X_k\rvert$ |
|---|---|---|---|---|---|---|---|
| 0 | $2 \cdot 1$ | $4 \cdot 1$ | $2 \cdot 1$ | $0$ | 8 | 0 | 8 |
| 1 | cos: $2$; sin: $0$ | cos: $0$; sin: $-4$ | cos: $-2$; sin: $0$ | cos: $0$; sin: $0$ | 0 | $-4$ | 4 |
| 2 | cos: $2$ | cos: $-4$ | cos: $2$ | cos: $0$ | 0 | 0 | 0 |
| 3 | conjugate | | | | 0 | 4 | 4 |

<svg viewBox="0 0 420 170" width="100%" style="max-width:520px" role="img" aria-label="Four observations and the curve 2 + 2 sin(2πt/4) passing exactly through them">
<line x1="40" y1="140" x2="400" y2="140" stroke="currentColor" stroke-opacity=".4"/>
<path d="M40 100 C 70 60, 100 20, 130 20 S 190 60, 220 100 S 280 180, 310 140 S 370 60, 400 100" fill="none" stroke="#7048e8" stroke-width="2"/>
<circle cx="40" cy="100" r="5" fill="#1c7ed6"/><circle cx="130" cy="20" r="5" fill="#1c7ed6"/><circle cx="220" cy="100" r="5" fill="#1c7ed6"/><circle cx="310" cy="140" r="5" fill="#1c7ed6"/>
<text x="40" y="160" font-size="12" fill="currentColor" text-anchor="middle">t=0</text><text x="130" y="160" font-size="12" fill="currentColor" text-anchor="middle">t=1</text><text x="220" y="160" font-size="12" fill="currentColor" text-anchor="middle">t=2</text><text x="310" y="160" font-size="12" fill="currentColor" text-anchor="middle">t=3</text>
<text x="240" y="30" font-size="12" fill="currentColor">2 + 2 sin(2πt/4)</text>
</svg>

What the results mean: $X_0 = 8$ says the mean is $8/4 = 2$. $|X_1| = 4$ shows there is a wave with a period of 4 slots and an amplitude of $2|X_1|/n = 2$; because $X_1 = -4i$ is purely imaginary, the wave is a sine. $X_2 = 0$: there is no oscillation with a period of 2 slots. So the series is exactly $x_t = 2 + 2\sin(2\pi t/4)$ (figure). Parseval holds too: $\sum x_t^2 = 4 + 16 + 4 + 0 = 24$ and $(64 + 16 + 0 + 16)/4 = 24$.

**In short:** the DFT is a lossless transform that breaks a series into sines and cosines at the Fourier frequencies; each coefficient gives the size and phase of the wave at that frequency.

## The periodogram and spectral density

To see which frequencies are strong, the **periodogram** is used:

$$I(f_k) = \frac{1}{n}\,|X_k|^2$$

**Terms:**
- $I(f_k)$: the power at frequency $f_k$; proportional to the share of the series' variance at that frequency.
- A peak in the periodogram shows a regular cycle at that frequency; the inverse of the peak's frequency is the cycle's period.

The periodogram is the sample estimate of the **spectral density** $S(f)$. The spectral density of a stationary process is the Fourier transform of its autocovariance function (the **Wiener-Khinchin theorem**):

$$S(f) = \sum_{h=-\infty}^{\infty}\gamma(h)\,e^{-2\pi i f h}, \qquad -\tfrac12 \le f \le \tfrac12$$

**Terms:**
- $\gamma(h)$: the autocovariance at lag $h$; the numerator of $\rho(h) = \gamma(h)/\gamma(0)$ on the [ACF](#acf-pacf) page.
- $S(f)$: the distribution of the variance over frequencies; $\int S(f)\,df = \gamma(0)$.

This theorem says the ACF and the periodogram carry the same information in two different languages: lagged relationships in the time domain appear as a power distribution in the frequency domain. For example, for an AR(1) process

$$S(f) = \frac{\sigma^2}{\lvert 1 - \phi\,e^{-2\pi i f}\rvert^2} = \frac{\sigma^2}{1 - 2\phi\cos(2\pi f) + \phi^2}$$

**Terms:**
- $\phi$: the AR coefficient; if $\phi > 0$ the power gathers at low frequencies (a "red" spectrum), if $\phi < 0$ at high frequencies (a "blue" spectrum).
- $\sigma^2$: the shock variance; for white noise ($\phi = 0$) the spectrum is flat.

For $\phi = 0.7$ the power at low frequency is $((1 + \phi)/(1 - \phi))^2 = 32.1$ times the power at the highest frequency; the series fluctuates slowly.

The periodogram has an important weakness: **it is not a consistent estimator**. As $n$ grows the frequency resolution increases, but the variance of the estimate at each frequency does not shrink; the standard deviation of the estimate stays close to its mean. The fix is to average neighbouring frequencies or pieces of the series. **Welch's method** splits the series into overlapping segments, takes the periodogram of each and averages them; the variance falls as the number of segments grows, but the frequency resolution is limited by the segment length. This is a **bias-variance** trade-off.

**In short:** the periodogram shows the power at each frequency and estimates the spectral density, which is the Fourier transform of the autocovariance. The periodogram stays noisy even as n grows; averaging methods such as Welch reduce the variance.

## Aliasing, the Nyquist limit and leakage

When a series is sampled once per time unit, the fastest oscillation we can see is one cycle every two samples: $f = 0.5$. This limit is called the **Nyquist frequency**. A faster oscillation looks like a slower one in the samples; this is called **aliasing**. A cosine with frequency $f$ gives the same values at integer $t$ as a cosine with frequency $1 - f$: $\cos(2\pi f t) = \cos(2\pi(1 - f)t)$. In the Python experiment the largest difference between two waves at 0.9 and 0.1 over 200 samples is of order $10^{-13}$. A 12-hour cycle therefore cannot be seen in a series measured daily; it is also why, on the [Prophet](#prophet) page, weekly seasonality on daily data can carry at most 3 harmonics.

The second problem is **spectral leakage**. If a wave's frequency does not fall exactly on one of the Fourier frequencies ($k/n$), its power does not gather at a single frequency but spreads to neighbouring ones. The reason is that taking a finite piece means multiplying the series by a rectangular window; the window's sharp edges produce side lobes in the frequency domain. The fix is to multiply the series by a **window** that falls smoothly to zero at the edges (for example Hann); the side lobes shrink and the peak widens slightly.

**In short:** oscillations above the Nyquist frequency (0.5) look slower (aliasing) and can only be fixed by sampling more often; the power of waves that do not fall on a Fourier frequency spreads (leakage), and windowing reduces it.

## The wavelet transform

The basis functions of the Fourier transform (sines and cosines) stretch over the whole series. So Fourier cannot tell **where** in the series a frequency appears. In a series with a jump at day 400, the effect of the jump spreads over all frequencies. One solution is to split the series into short windows and take the Fourier transform of each (the **short-time Fourier transform**, STFT). But the window length is fixed: a short window resolves time well and frequency badly; a long window does the opposite. This is a form of the uncertainty principle.

The **wavelet** transform makes this trade-off adaptive. A single short wavelet function $\psi(t)$ is stretched and squeezed at different scales and shifted along the series:

$$W(a, b) = \frac{1}{\sqrt a}\sum_t x_t\,\psi\!\left(\frac{t - b}{a}\right)$$

**Terms:**
- $\psi$: the **mother wavelet**; a short wave with zero mean (for example Haar, Daubechies).
- $a$: the **scale**; large $a$ captures long, slow patterns (low frequency), small $a$ short, fast patterns (high frequency).
- $b$: the **shift**; where along the series the wavelet is placed.
- $1/\sqrt a$: normalization so that the energy is the same at every scale.

In practice the **discrete wavelet transform** (DWT) is used most often: at each step the series is split into two parts. The **approximation** coefficients carry the slow (low-frequency) component, the **detail** coefficients carry the fast changes at that scale; the approximation is split again. This structure is called **multiresolution analysis**.

**Worked example: the Haar wavelet.** The simplest wavelet is Haar: it divides the sum and the difference of two neighbouring values by $\sqrt 2$. Let a sensor's four measurements be $x = (4, 6, 10, 12)$.

| Step | Operation | Approximation | Detail |
|---|---|---|---|
| Level 1 | $(x_1 + x_2)/\sqrt2$, $(x_1 - x_2)/\sqrt2$ over pairs | $(10/\sqrt2,\ 22/\sqrt2) = (7.07,\ 15.56)$ | $(-2/\sqrt2,\ -2/\sqrt2) = (-1.41,\ -1.41)$ |
| Level 2 | The same operation on level 1's approximation | $(7.07 + 15.56)/\sqrt2 = 16$ | $(7.07 - 15.56)/\sqrt2 = -6$ |

<svg viewBox="0 0 420 130" width="100%" style="max-width:520px" role="img" aria-label="Tree diagram of the Haar decomposition">
<g font-size="12" fill="currentColor" text-anchor="middle">
<rect x="130" y="8" width="160" height="26" rx="4" fill="#4dabf7" fill-opacity=".25" stroke="#1c7ed6"/><text x="210" y="26">x = 4, 6, 10, 12</text>
<rect x="30" y="54" width="150" height="26" rx="4" fill="#4dabf7" fill-opacity=".25" stroke="#1c7ed6"/><text x="105" y="72">A1 = 7.07  15.56</text>
<rect x="240" y="54" width="150" height="26" rx="4" fill="#fd7e14" fill-opacity=".25" stroke="#e8590c"/><text x="315" y="72">D1 = −1.41  −1.41</text>
<rect x="10" y="98" width="90" height="26" rx="4" fill="#4dabf7" fill-opacity=".25" stroke="#1c7ed6"/><text x="55" y="116">A2 = 16</text>
<rect x="110" y="98" width="90" height="26" rx="4" fill="#fd7e14" fill-opacity=".25" stroke="#e8590c"/><text x="155" y="116">D2 = −6</text>
</g>
<g stroke="currentColor" stroke-opacity=".5"><line x1="190" y1="34" x2="105" y2="54"/><line x1="230" y1="34" x2="315" y2="54"/><line x1="90" y1="80" x2="55" y2="98"/><line x1="120" y1="80" x2="155" y2="98"/></g>
</svg>

The intuitive reading is this: $A_2 = 16$ is 2 times the mean of the four values ($8$), i.e. it carries the level. $D_2 = -6$ says the mean of the first half (5) is lower than that of the second half (11), i.e. there is a large-scale rise in the series. The small and equal $D_1$ values show that each pair contains the same small rise. The transform is orthogonal; the four values are rebuilt exactly from the four coefficients and the energy is preserved: $16 + 36 + 100 + 144 = 296 = 256 + 36 + 2 + 2$.

**Wavelet denoising.** The energy of a smooth signal gathers in a few large coefficients, while that of white noise spreads evenly over all coefficients. So setting small detail coefficients to zero and rebuilding the signal removes the noise but keeps the jumps. Donoho and Johnstone's **universal threshold** is $\lambda = \hat\sigma\sqrt{2\ln n}$:

**Terms:**
- $\hat\sigma$: the standard deviation of the noise; estimated robustly as the median of the absolute values of the finest-scale detail coefficients divided by 0.6745 (MAD).
- $\sqrt{2\ln n}$: the approximate size of the largest of $n$ independent normal noise values; coefficients below this threshold are very likely only noise.
- **Hard thresholding** sets coefficients below the threshold to zero and leaves those above it unchanged; **soft thresholding** shrinks all of them towards zero by the threshold.

A moving average reduces noise but also spreads the jumps; a wavelet keeps the jump in a few large coefficients. In the Python experiment, on a step signal, the Haar wavelet with hard thresholding reduces the error around the jump from the 11-point moving average's 4.75 to 0.17. It matters that the chosen wavelet matches the shape of the signal: on a step signal Haar is clearly better than the smoother db4 wavelet.

**In short:** the wavelet transform resolves both frequency and time with a short wavelet stretched and shifted at different scales; thresholding the small coefficients gives a denoising that preserves jumps.

## Limitations and how to fix them

- **The stationarity assumption.** The periodogram and the spectral density assume the pattern stays the same over the series; in a trending series the power gathers at frequency zero and hides other peaks. *How to fix it:* remove the trend first or [difference](#duraganlik); if the pattern changes over time, use STFT or wavelets.
- **The high variance of the periodogram.** *How to fix it:* Welch, smoothing over neighbouring frequencies, or multitaper methods; for significance, test the peak against a white noise or AR(1) "red noise" spectrum.
- **Aliasing.** *How to fix it:* filter out high frequencies before sampling (an anti-aliasing filter), or sample at least twice as often as the cycle of interest.
- **Leakage and limited resolution.** Two frequencies closer than $1/n$ cannot be told apart. *How to fix it:* windowing (Hann), a longer series; zero padding smooths the plot but does not increase the real resolution.
- **Wavelet choice and edge effects.** The result depends on the wavelet type, the decomposition level and how the ends of the series are extended. *How to fix it:* choose the wavelet to match the shape of the signal (Haar for steps, Daubechies or Symlet for smooth signals), and compare results across several options.

## Where do the sources differ?

| Topic | Classical time series books | Spectral analysis books | Wavelet literature | Engineering (signal processing) tradition |
|---|---|---|---|---|
| Frequency unit | Cycles per sample, $0 \le f \le 0.5$ | Same; defines the spectral density from the autocovariance | Scale and shift | Hertz and angular frequency ($\omega = 2\pi f$) |
| Periodogram | Derives it as a cosine regression, shows its inconsistency and recommends smoothing | Covers smoothed and multitaper estimates in detail | Not covered | Mostly Welch and windowing |
| Patterns that change over time | Mentions briefly | Sliding windows for non-stationary spectra | Theory of wavelets and multiresolution analysis; denoising by thresholding | STFT and the spectrogram |
| Significance | Tests the peak against the white noise distribution | With confidence intervals | Statistical justification of the threshold | Usually visual inspection |

## Simulation: the periodogram

<!-- sim -->

A few things worth trying:

- With the default settings ($f_1 = 0.125$, $n = 128$) the first wave falls exactly on a Fourier frequency ($16/128$) and 89.7% of its power gathers in the nearest three frequencies; the strongest frequency is 0.125, i.e. a period of 8 samples.
- Pull $f_1$ to 0.121: the frequency falls between two Fourier frequencies and the gathered share drops to 78.9% (leakage). Choosing the Hann window brings the share back up to 86.9%.
- Raise $f_1$ to 0.875: the wave exceeds the Nyquist limit and appears in the periodogram at frequency $1 - 0.875 = 0.125$, exactly where the default wave was. The samples cannot tell these two waves apart.
- Increase $n$: the frequency resolution $1/n$ gets finer, but the fluctuation of the bars in the noise floor does not decrease; the periodogram is not a consistent estimator.

## In Python

We ran six experiments: verifying the DFT table and Parseval's identity for the traffic example; finding the hidden cycle in sunspot data with the periodogram and Welch; a numerical demonstration of aliasing; comparing the consistency of periodogram and Welch estimates on white noise; verifying the theoretical spectrum of an AR(1) process; and comparing a moving average with wavelet denoising on a step signal.

```python
import warnings
import numpy as np, pandas as pd, pywt
import statsmodels.api as sm
from scipy import signal
warnings.filterwarnings("ignore")
pd.set_option("display.width", 120)

# 1) Hand-worked DFT: a traffic count over 4 time slots (hundreds of vehicles)
x = np.array([2, 4, 2, 0.]); n = len(x); t = np.arange(n)
rows = [[k, round(float(np.sum(x * np.cos(2 * np.pi * k * t / n))), 3), round(float(-np.sum(x * np.sin(2 * np.pi * k * t / n))), 3)] for k in range(n)]
dft = pd.DataFrame(rows, columns=["k", "Re X_k = Σ x_t cos(2πkt/n)", "Im X_k = −Σ x_t sin(2πkt/n)"])
dft["|X_k|"] = np.abs(np.fft.fft(x)).round(3); dft["periodogram |X_k|²/n"] = (np.abs(np.fft.fft(x)) ** 2 / n).round(3)
print("1) DFT table (same as np.fft.fft):"); print(dft.to_string(index=False))
print("   Parseval: Σ x_t² =", float(np.sum(x ** 2)), " Σ |X_k|²/n =", float(np.sum(np.abs(np.fft.fft(x)) ** 2) / n))

# 2) Sunspot numbers (1700-2008, yearly): finding the hidden cycle
ss = sm.datasets.sunspots.load_pandas().data.SUNACTIVITY.values
f, P = signal.periodogram(ss - ss.mean()); k = P[1:].argmax() + 1
fw, Pw = signal.welch(ss - ss.mean(), nperseg=128); kw = Pw[1:].argmax() + 1
print("\n2) Sunspots, n =", len(ss), ": periodogram peak f =", round(f[k], 4), "→ period", round(1 / f[k], 2), "years;  Welch peak →", round(1 / fw[kw], 2), "years")

# 3) Aliasing: a wave at 0.9 cycles/sample gives the same samples as a wave at 0.1
tt = np.arange(200)
print("\n3) Largest difference between cos(2π·0.9·t) and cos(2π·0.1·t):", f"{np.abs(np.cos(2 * np.pi * 0.9 * tt) - np.cos(2 * np.pi * 0.1 * tt)).max():.1e}")

# 4) The periodogram is not consistent: on white noise the relative error does not shrink with n; Welch shrinks it
rng = np.random.default_rng(10); ratio = []
for n_ in (128, 1024, 8192):
    p_ = signal.periodogram(rng.normal(size=n_))[1][1:]; w_ = signal.welch(rng.normal(size=n_), nperseg=64)[1][1:]
    ratio.append([n_, round(p_.std() / p_.mean(), 3), round(w_.std() / w_.mean(), 3)])
print("\n4) Standard deviation / mean of the estimate on white noise (true spectrum constant)")
print(pd.DataFrame(ratio, columns=["n", "periodogram", "Welch (segments of 64)"]).to_string(index=False))

# 5) Theoretical spectrum of an AR(1) process vs the Welch estimate, φ = 0.7
phi = 0.7; e = rng.normal(size=8192); y = np.zeros(8192)
for i in range(1, 8192): y[i] = phi * y[i - 1] + e[i]
fw, Pw = signal.welch(y, nperseg=256); th = 2 / np.abs(1 - phi * np.exp(-2j * np.pi * fw)) ** 2   # one-sided density
print("\n5) AR(1): mean Welch / theory ratio", round(float(np.mean(Pw[1:-1] / th[1:-1])), 3), "  theoretical S(0)/S(0.5) =", round(th[0] / th[-1], 1), " = ((1+φ)/(1−φ))² =", round(((1 + phi) / (1 - phi)) ** 2, 1))

# 6) Wavelet denoising: a step signal (operating levels of a sensor), σ = 3
n = 1024; clean = np.zeros(n)
for s_, v in [(0, 10), (150, 22), (230, 8), (400, 30), (470, 14), (620, 25), (700, 5), (860, 18)]: clean[s_:] = v
noisy = clean + rng.normal(0, 3, n)
rm = lambda z, sl=slice(None): round(float(np.sqrt(np.mean((z[sl] - clean[sl]) ** 2))), 3)
res = [["noisy signal", rm(noisy), rm(noisy, slice(390, 410))]]
for k_ in (11, 21):
    ma = pd.Series(noisy).rolling(k_, center=True, min_periods=1).mean().values; res.append([f"{k_}-point moving average", rm(ma), rm(ma, slice(390, 410))])
for w, mode in [("haar", "hard"), ("haar", "soft"), ("db4", "hard")]:
    c = pywt.wavedec(noisy, w, level=6); sig = np.median(np.abs(c[-1])) / 0.6745; thr = sig * np.sqrt(2 * np.log(n))
    cs = [c[0]] + [pywt.threshold(ci, thr, mode) for ci in c[1:]]
    res.append([f"{w} wavelet, {mode} threshold", rm(pywt.waverec(cs, w)[:n]), rm(pywt.waverec(cs, w)[:n], slice(390, 410))])
print("\n6) σ estimate (MAD/0.6745):", round(sig, 3), "  universal threshold σ√(2 ln n):", round(thr, 2))
print(pd.DataFrame(res, columns=["method", "RMSE", "RMSE around the jump at day 400"]).to_string(index=False))
print("   Hand example with Haar [4, 6, 10, 12]:", [np.round(a, 4).tolist() for a in pywt.wavedec([4, 6, 10, 12], "haar", level=2)])
```

Output:

```
1) DFT table (same as np.fft.fft):
 k  Re X_k = Σ x_t cos(2πkt/n)  Im X_k = −Σ x_t sin(2πkt/n)  |X_k|  periodogram |X_k|²/n
 0                         8.0                         -0.0    8.0                  16.0
 1                         0.0                         -4.0    4.0                   4.0
 2                         0.0                         -0.0    0.0                   0.0
 3                        -0.0                          4.0    4.0                   4.0
   Parseval: Σ x_t² = 24.0  Σ |X_k|²/n = 24.0

2) Sunspots, n = 309 : periodogram peak f = 0.0906 → period 11.04 years;  Welch peak → 10.67 years

3) Largest difference between cos(2π·0.9·t) and cos(2π·0.1·t): 8.9e-14

4) Standard deviation / mean of the estimate on white noise (true spectrum constant)
   n  periodogram  Welch (segments of 64)
 128        1.071                   0.603
1024        1.038                   0.220
8192        0.997                   0.106

5) AR(1): mean Welch / theory ratio 1.007   theoretical S(0)/S(0.5) = 32.1  = ((1+φ)/(1−φ))² = 32.1

6) σ estimate (MAD/0.6745): 3.166   universal threshold σ√(2 ln n): 11.79
                      method  RMSE  RMSE around the jump at day 400
                noisy signal 3.072                            3.571
     11-point moving average 1.520                            4.753
     21-point moving average 1.860                            6.312
haar wavelet, hard threshold 0.765                            0.167
haar wavelet, soft threshold 2.016                            2.776
 db4 wavelet, hard threshold 1.682                            3.513
   Hand example with Haar [4, 6, 10, 12]: [[16.0], [-6.0], [-1.4142, -1.4142]]
```

What the results show:

- **The hand calculations are confirmed.** The DFT table matches `np.fft.fft`: $X_0 = 8$, $X_1 = -4i$, $X_2 = 0$, $X_3 = 4i$. Parseval's identity gives 24 on both sides. The coefficients of the Haar example are also 16, $-6$, $-1.41$, $-1.41$.
- **The sunspot cycle is clearly visible in the periodogram.** In the 309-year series the peak is at $f = 0.0906$, i.e. a period of 11.04 years. The Welch estimate gives 10.67 years; because the segments are 128 years long, its frequency resolution is coarser.
- **Aliasing is an exact equality.** The difference between the samples of waves at 0.9 and 0.1 is of order $10^{-13}$.
- **The periodogram stays noisy as n grows.** On white noise the relative standard deviation is 1.07, 1.04 and 1.00 for $n = 128$, 1024 and 8192; with Welch it is 0.60, 0.22 and 0.11.
- **The AR(1) spectrum matches theory.** The mean ratio of the Welch estimate to the theoretical density is 1.007; the power at frequency zero is 32.1 times that at frequency 0.5.
- **On a signal with jumps, wavelets are clearly better.** Haar with hard thresholding reduces the total RMSE from 3.07 to 0.77 and, around the jump, from 3.57 to 0.17. The 11-point moving average gives 1.52 overall, but because it spreads the jump, its error in that region rises to 4.75. Soft thresholding and the db4 wavelet are worse on this signal; the wavelet and the thresholding type should be chosen to suit the signal.

## Common problems and how to fix them

**The periodogram's peak is at frequency zero and no other peak is visible.** The series has a trend or a level shift, and most of the power has gathered at low frequency. *How to fix it:* remove the mean and the trend or difference the series; then recompute the periodogram.

**There are many small peaks next to the expected cycle.** These can be side lobes from leakage or the periodogram's own noise. *How to fix it:* apply a Hann window, average with Welch, and test the peak's significance against a red noise spectrum.

**The period found does not match the real cycle.** If the cycle's frequency exceeds the Nyquist limit, it appears at another frequency. *How to fix it:* check the sampling frequency; collect data at least twice as often as the cycle of interest.

**A short event does not show up in the periodogram.** The Fourier transform spreads the energy of an event lasting a few days over all frequencies and the whole series. *How to fix it:* do time-frequency analysis with the STFT (spectrogram) or the wavelet transform.

**Steps or ripples appear in the signal cleaned with wavelets.** The wavelet type does not suit the signal or the threshold is too high. *How to fix it:* try Daubechies or Symlet wavelets for smooth signals and Haar for step signals; choose the threshold and decomposition level by cross-validation.

## Test yourself

<details><summary>1. In an hourly series, what is the frequency of the daily cycle and where does it appear in the periodogram?</summary>

The daily cycle's period is 24 samples; its frequency is $f = 1/24 \approx 0.0417$ cycles per sample. In an $n$-hour series this corresponds to Fourier frequency number $k = n/24$; if $n$ is a multiple of 24, the power gathers at a single frequency, otherwise it spreads to neighbouring frequencies.
</details>

<details><summary>2. Why is the periodogram not a consistent estimator, and how does Welch's method fix this?</summary>

As $n$ grows, the number of Fourier frequencies also grows; the value at each frequency still rests on only two degrees of freedom (one cosine and one sine coefficient), and its variance does not shrink. Welch splits the series into segments and averages the periodogram of each; as the number of averaged segments grows the variance falls, at the cost of frequency resolution limited by the segment length.
</details>

<details><summary>3. A sensor measured once a day has a vibration at 0.8 cycles per day. What do we see in the periodogram?</summary>

0.8 exceeds the Nyquist frequency (0.5); the samples cannot distinguish this vibration from a wave at $1 - 0.8 = 0.2$ cycles per day, i.e. a 5-day wave. The peak appears at 0.2 in the periodogram. To see the real vibration you need to measure at least twice a day, in practice more often.
</details>

<details><summary>4. What is the relationship between the ACF and the spectral density?</summary>

By the Wiener-Khinchin theorem, the spectral density is the Fourier transform of the autocovariance function, and the autocovariance is the inverse transform of the spectral density. The two carry the same information: a positive, slowly decaying ACF corresponds to a spectrum whose power gathers at low frequencies.
</details>

<details><summary>5. We want to keep the jumps in a signal. Why is wavelet denoising more suitable than a moving average?</summary>

A moving average averages each point with its neighbours and spreads the jump over the window width. In the wavelet transform a jump is represented by a few large detail coefficients near the jump, while noise spreads over all coefficients as small values. Thresholding sets the small coefficients to zero while keeping the large ones, so the jump stays sharp.
</details>
