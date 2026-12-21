## Why this topic?

Linear regression, polynomials or [GLMs and splines](#glm) fix the shape of the relationship in advance: a line, a parabola, or a spline with chosen knots. If the shape is right, you get a strong model with few parameters; if it is wrong, the error does not go away however much data you add. **Nonparametric regression** assumes only that $E[Y \mid X = x] = f(x)$ is a smooth function and learns $f$ from the data. The core idea is simple: to estimate the value at a point $x_0$, take a weighted average of the $y$ values of observations near $x_0$. This page covers the three main forms of that idea (kernel smoothing, LOESS, smoothing splines), the choice of **bandwidth** that defines "near", and the bias-variance trade-off behind that choice. The same idea appears in [k-NN regression](#knn) and in [GAMs](#glm).

**In short:** Nonparametric regression estimates the mean response at each point from nearby observations without assuming the shape of the relationship; the bandwidth sets how far to look, and choosing it is the central question of every method.

## Linear smoothers: a common framework

All the methods on this page share one structure: each estimate is a weighted sum of the observed $y$ values. Written for all points together,

$$\hat{\mathbf y} = S\,\mathbf y, \qquad \hat f(x_i) = \sum_{j=1}^{n} S_{ij}\, y_j$$

**Terms:**
- $\mathbf y$: the response vector of the $n$ observations.
- $\hat{\mathbf y}$: the estimates at the observation points (fitted values).
- $S$: the $n \times n$ **smoother matrix**; row $i$ holds the weight each observation gets in the estimate at $x_i$. $S$ depends only on the $x$ values and the bandwidth, not on $y$.
- $S_{ij}$: the weight of observation $j$ in estimate $i$.

Such methods are called **linear smoothers**, because the estimate is a linear function of $y$ (the curve is not linear in $x$). In linear regression $S$ is the hat matrix $H = X(X^\top X)^{-1}X^\top$, and its trace equals the number of parameters. This analogy gives the definition of **effective degrees of freedom**: $\text{df} = \operatorname{tr}(S)$. As the bandwidth shrinks, each point gives more weight to its own observation, $S_{ii}$ grows and df rises; as the bandwidth grows, df falls. df is the common language for comparing smoothers "at the same flexibility".

**In short:** Kernel smoothing, local regression and smoothing splines are linear smoothers that give $\hat{\mathbf y} = S\mathbf y$; $\operatorname{tr}(S)$ shows how many parameters' worth of flexibility the model has.

## Nadaraya-Watson kernel regression

The simplest method takes a **kernel**-weighted average of the responses at $x_0$:

$$\hat f_{\text{NW}}(x_0) = \frac{\sum_{i=1}^{n} K\!\left(\frac{x_i - x_0}{h}\right) y_i}{\sum_{i=1}^{n} K\!\left(\frac{x_i - x_0}{h}\right)}$$

**Terms:**
- $x_0$: the point where the estimate is made.
- $K$: the **kernel**, a symmetric weight function that peaks at zero and usually integrates to 1. This page uses the Gaussian kernel $K(u) = e^{-u^2/2}$; Epanechnikov $K(u) = \tfrac34(1 - u^2)$ ($|u| \le 1$) and tricube are also common.
- $h$: the **bandwidth**, the width of the neighbourhood. If $x_i$ is $h$ away from $x_0$ its Gaussian weight is $e^{-1/2} \approx 0.61$; at $2h$ it is $0.14$.
- $y_i$: the observed responses.

This formula is the solution of an optimisation: assume the function is a **constant** near $x_0$ and look for the constant that minimises the weighted sum of squares, $\hat a = \arg\min_a \sum_i K\!\left(\frac{x_i - x_0}{h}\right)(y_i - a)^2$. Setting the derivative to zero gives the weighted mean. That is why Nadaraya-Watson is also called **local constant** regression. If the kernel is "1 inside $h$, 0 outside" and $h$ is chosen at each point to cover the $k$ nearest neighbours, the method is exactly $k$-NN regression.

**Worked example.** Air temperature ($x$, °C) and cold drink sales ($y$, units) at a café on five days: $(10, 20)$, $(15, 26)$, $(20, 35)$, $(25, 41)$, $(30, 52)$. Bandwidth $h = 5$ °C. We estimate first at the interior point $x_0 = 20$, then at the boundary point $x_0 = 30$. Each weight is $w_i = e^{-\frac12\left((x_i - x_0)/5\right)^2}$.

| $x_i$ | $y_i$ | $x_0 = 20$: $w_i$ | $w_i y_i$ | $x_0 = 30$: $w_i$ | $w_i y_i$ |
|---|---|---|---|---|---|
| 10 | 20 | 0.1353 | 2.71 | 0.0003 | 0.01 |
| 15 | 26 | 0.6065 | 15.77 | 0.0111 | 0.29 |
| 20 | 35 | 1 | 35 | 0.1353 | 4.74 |
| 25 | 41 | 0.6065 | 24.87 | 0.6065 | 24.87 |
| 30 | 52 | 0.1353 | 7.04 | 1 | 52 |
| **total** | | 2.4837 | 85.38 | 1.7533 | 81.90 |
| **estimate** | | | $85.38 / 2.4837 = 34.38$ | | $81.90 / 1.7533 = 46.71$ |

At $x_0 = 20$ the weights are symmetric and the estimate 34.38 is close to the observed 35. At $x_0 = 30$, however, all neighbours lie to the left; the weighted average is pulled down to 46.71 because it is averaged with days of lower sales, while 52 drinks were actually sold that day. This is known as **boundary bias**: at the right end of a rising curve the Nadaraya-Watson estimate is always pulled down, and at the left end up.

<svg viewBox="0 0 440 230" width="100%" style="max-width:540px" role="img" aria-label="Five observations, kernel weights for x0 = 30, the Nadaraya-Watson estimate and the local linear line">
<line x1="40" y1="175" x2="410" y2="175" stroke="currentColor" stroke-opacity=".4"/>
<circle cx="50" cy="151.25" r="5" fill="#1c7ed6"/><circle cx="135" cy="128.75" r="5" fill="#1c7ed6"/><circle cx="220" cy="95" r="5" fill="#1c7ed6"/><circle cx="305" cy="72.5" r="5" fill="#1c7ed6"/><circle cx="390" cy="31.25" r="5" fill="#1c7ed6"/>
<line x1="220" y1="103.5" x2="390" y2="32.65" stroke="#2f9e44" stroke-width="2"/>
<circle cx="345.8" cy="51.1" r="4" fill="none" stroke="#e03131" stroke-width="2"/>
<line x1="345.8" y1="51.1" x2="390" y2="51.1" stroke="#e03131" stroke-width="2" stroke-dasharray="4 3"/>
<circle cx="390" cy="51.1" r="5" fill="#e03131"/>
<text x="250" y="62" font-size="11" fill="#e03131">centre of weights (27.4, 46.71)</text>
<text x="300" y="20" font-size="11" fill="#2f9e44">local linear: 51.63</text>
<text x="398" y="55" font-size="11" fill="#e03131">NW</text>
<rect x="45" y="214.99" width="10" height="0.01" fill="#868e96"/><rect x="130" y="214.67" width="10" height="0.33" fill="#868e96"/><rect x="215" y="210.94" width="10" height="4.06" fill="#868e96"/><rect x="300" y="196.8" width="10" height="18.2" fill="#868e96"/><rect x="385" y="185" width="10" height="30" fill="#868e96"/>
<text x="60" y="200" font-size="11" fill="currentColor">kernel weights for x₀ = 30</text>
<text x="50" y="190" font-size="11" fill="currentColor" text-anchor="middle">10</text><text x="220" y="190" font-size="11" fill="currentColor" text-anchor="middle">20</text><text x="390" y="190" font-size="11" fill="currentColor" text-anchor="middle">30 °C</text>
</svg>

**In short:** Nadaraya-Watson averages nearby observations with kernel weights, that is, it fits a local constant at each point. It works well at interior points; at the boundary the neighbours lie on one side and the estimate is pulled inward.

## Local linear regression and boundary bias

The fix for the boundary problem is to fit a local **line** instead of a constant:

$$(\hat a, \hat b) = \arg\min_{a,\,b} \sum_{i=1}^{n} K\!\left(\frac{x_i - x_0}{h}\right)\big(y_i - a - b\,(x_i - x_0)\big)^2, \qquad \hat f_{\text{LL}}(x_0) = \hat a$$

**Terms:**
- $a$: the value of the local line at $x_0$; this is the estimate.
- $b$: the slope of the local line; an estimate of $f'(x_0)$.
- $x_i - x_0$: the distance of the observation from the estimation point; because the line is centred at $x_0$, the intercept gives the estimate directly.
- $K(\cdot)$, $h$: the same kernel and bandwidth as in Nadaraya-Watson.

This is a **weighted least squares** problem, and its solution can be written with weighted means. With $\bar x_w = \sum w_i x_i / \sum w_i$ and $\bar y_w = \sum w_i y_i / \sum w_i$ the weighted means and $\hat b$ the weighted slope:

$$\hat f_{\text{LL}}(x_0) = \bar y_w + \hat b\,(x_0 - \bar x_w), \qquad \hat b = \frac{\sum_i w_i (x_i - \bar x_w)(y_i - \bar y_w)}{\sum_i w_i (x_i - \bar x_w)^2}$$

**Terms:**
- $w_i = K((x_i - x_0)/h)$: the kernel weights.
- $\bar y_w$: exactly the Nadaraya-Watson estimate.
- $\bar x_w$: the "centre" of the weights; the Nadaraya-Watson estimate actually belongs to this point, not to $x_0$.
- $\hat b\,(x_0 - \bar x_w)$: the correction term; move along the slope from the centre of weights to $x_0$.

This formula shows the cause of boundary bias and its fix together. At interior points the weights are symmetric, $\bar x_w \approx x_0$, and the two methods agree. At the boundary $\bar x_w$ shifts inward; Nadaraya-Watson reports the mean at that point as if it belonged to $x_0$, while local linear uses the slope to carry it back to $x_0$.

**Worked example (continued).** In the café data, for $x_0 = 30$:

| step | calculation | value |
|---|---|---|
| sum of weights | $\sum w_i$ | 1.7533 |
| weighted mean temperature | $\bar x_w = \sum w_i x_i / \sum w_i = 48.04 / 1.7533$ | 27.40 |
| weighted mean sales (Nadaraya-Watson) | $\bar y_w = 81.90 / 1.7533$ | 46.71 |
| weighted slope | $\hat b = 36.80 / 19.47$ | 1.890 |
| local linear estimate | $46.71 + 1.890 \times (30 - 27.40)$ | **51.63** |

The centre of the weights is 27.4 °C, not 30; Nadaraya-Watson's 46.71 is really the estimate for a 27.4 °C day. Local linear moves 2.6 degrees forward using 1.89 extra drinks per degree and reaches 51.63; the observed value is 52. At $x_0 = 20$, $\bar x_w = 20$, so both methods give the same 34.38.

Theoretically (Fan, 1992), the local linear estimate has $O(h^2)$ bias at the boundary just as in the interior, while Nadaraya-Watson has $O(h)$ bias at the boundary. In the interior, too, Nadaraya-Watson's bias has an extra term from the slope of the density of the $x$ values (design bias); local linear does not have it. The price is slightly higher variance at the boundary. Raising the degree of the local polynomial to 2 or 3 reduces bias further at peaks and troughs.

**In short:** Local linear regression fits a kernel-weighted line at each point; since the Nadaraya-Watson estimate belongs to the centre of the weights, it shifts at the boundary, and local linear corrects this shift with the slope.

## Bandwidth and the bias-variance trade-off

If the bandwidth is small, the estimate relies on only a few neighbours: the curve follows the noise, bias is small and variance is large. If the bandwidth is large, many distant observations enter the average: the curve flattens, narrow peaks and troughs are erased, variance is small and bias is large. For the local linear estimate at an interior point the approximate values of the two terms are known:

$$\operatorname{Bias}\big[\hat f(x)\big] \approx \frac{h^2}{2}\,\mu_2(K)\, f''(x), \qquad \operatorname{Var}\big[\hat f(x)\big] \approx \frac{\sigma^2\, R(K)}{n\,h\,p(x)}$$

**Terms:**
- $f''(x)$: the curvature of the true function; the more it bends at $x$, the more bias averaging produces.
- $\mu_2(K) = \int u^2 K(u)\,du$: the width of the kernel; 1 for the Gaussian kernel.
- $R(K) = \int K(u)^2\,du$: how concentrated the kernel's weights are; $1/(2\sqrt\pi) \approx 0.28$ for the Gaussian.
- $\sigma^2$: the noise variance.
- $p(x)$: the density of the $x$ values in that region; sparse data means larger variance.
- $n\,h\,p(x)$: roughly, the number of observations in the neighbourhood.

Bias grows with $h^2$, variance shrinks with $1/(nh)$. The mean squared error $\text{MSE} = \text{Bias}^2 + \text{Var}$ behaves like a sum of $h^4$ and $1/(nh)$, and setting its derivative to zero gives the best bandwidth:

$$h^* = \left(\frac{\sigma^2 R(K)}{\mu_2(K)^2\, f''(x)^2\, p(x)\; n}\right)^{1/5} \propto n^{-1/5}, \qquad \text{MSE}(h^*) \propto n^{-4/5}$$

**Terms:**
- $h^*$: the bandwidth that minimises the MSE.
- $n^{-1/5}$: when the data grows 32-fold, the best bandwidth halves; the bandwidth narrows very slowly with data.
- $n^{-4/5}$: the convergence rate of the nonparametric estimate. A correctly specified parametric model reaches $n^{-1}$; the nonparametric method pays for dropping the shape assumption with this slower rate.

The formula has a practical consequence too: $h^*$ depends on the unknown $f''$ and $\sigma^2$. So the bandwidth is chosen either by **plug-in** methods that estimate these, or by the cross validation of the next section.

In the Monte Carlo experiment in the Python section (a wave plus a narrow peak, $n = 100$, $\sigma = 0.4$), bias² rises from 0.0003 at $h = 0.01$ to 0.1615 at $h = 0.3$, while variance falls from 0.0502 to 0.0037. The smallest MSE (0.0276) is at $h = 0.025$, with df about 17. When $n$ rises to 1600 the best bandwidth drops to 0.0125; the ratio is 0.504, which agrees with the theoretical $16^{-1/5} = 0.574$ within the resolution of the grid.

**In short:** As the bandwidth shrinks, bias falls and variance rises; the best bandwidth narrows at rate $n^{-1/5}$ and the nonparametric estimate improves at rate $n^{-4/5}$, slower than a parametric model.

## LOESS (LOWESS)

**LOESS** (locally estimated scatterplot smoothing; Cleveland, 1979) is the most widely used form of local regression in practice and is defined by three choices. First, the bandwidth is not a fixed distance but a **nearest neighbour** neighbourhood that covers a fixed fraction of the data at each point (the **span** or frac, for example 30%); so the window widens by itself where data is sparse and narrows where it is dense. Second, the kernel is the **tricube**: $K(u) = (1 - |u|^3)^3$, $|u| \le 1$; observations outside the neighbourhood get exactly zero weight. Third, optional **robust** iterations: after the first fit, observations with large residuals get small weights through the bisquare function and the fit is repeated, so outliers cannot pull the curve towards themselves.

In LOESS the local polynomial is usually of degree 1 or 2. statsmodels' `lowess` uses degree 1, takes the span as `frac` and the number of robust iterations as `it`. LOESS is also the building block of the STL method in [time series decomposition](#ts-bilesenler).

**In short:** LOESS is local linear (or quadratic) regression with an adaptive bandwidth set by a nearest-neighbour fraction, a tricube kernel and robust weights against outliers.

## Smoothing splines

You can reach the same place by another road. Instead of defining local weights, we can look among all functions for one that is both close to the data and bends little:

$$\hat g = \arg\min_{g} \;\sum_{i=1}^{n} \big(y_i - g(x_i)\big)^2 + \lambda \int g''(t)^2\, dt$$

**Terms:**
- $g$: the function sought; any twice-differentiable function is a candidate.
- $\sum (y_i - g(x_i))^2$: the fit-to-data term.
- $\int g''(t)^2\,dt$: the **roughness penalty**, the total amount of bending; zero for a linear function.
- $\lambda \ge 0$: the **smoothing parameter**. With $\lambda = 0$, $g$ passes through every point (interpolation); as $\lambda \to \infty$, $g$ approaches the least squares line.

Although the problem is posed in an infinite-dimensional space, its solution is finite. By **Reinsch's theorem**, the solution is a **natural cubic spline** with knots exactly at the observed $x_i$: cubic polynomials between them and linear beyond the two ends. So the smoothing spline removes the knot selection problem; in the regression spline on the [GLM and spline](#glm) page the location and number of knots are chosen, here every observation is a knot and flexibility is tuned by $\lambda$ alone.

Written with spline basis functions, the solution becomes a **ridge regression**, and the estimate is again a linear smoother: $\hat{\mathbf y} = S_\lambda \mathbf y$, $S_\lambda = (I + \lambda K)^{-1}$, where $K$ is the penalty matrix. The effective degrees of freedom $\operatorname{tr}(S_\lambda)$ fall from $n$ at $\lambda = 0$ to 2 as $\lambda \to \infty$. Silverman (1984) showed that a smoothing spline is approximately a kernel smoother with a variable bandwidth: the equivalent bandwidth is proportional to $\lambda^{1/4}$ and to the local data density to the power $-1/4$. So the two approaches are two ways of writing the same idea.

**In short:** A smoothing spline is a linear smoother that balances fit against a bending penalty through $\lambda$, and its solution is a natural cubic spline with a knot at every observation; it can also be read as an equivalent kernel smoother.

## Choosing the bandwidth from data: LOOCV and GCV

We cannot choose the bandwidth (or $\lambda$) by training error, because training error goes to zero as $h \to 0$. The right measure is to leave each observation out and predict it from the others: **leave-one-out cross validation** (LOOCV). For linear smoothers this does not need $n$ separate fits. In Nadaraya-Watson, when observation $i$ is removed the remaining weights are renormalised, and the result is

$$\hat f^{(-i)}(x_i) = \frac{\hat f(x_i) - S_{ii}\, y_i}{1 - S_{ii}} \quad\Longrightarrow\quad \text{CV}(h) = \frac1n\sum_{i=1}^{n}\left(\frac{y_i - \hat f(x_i)}{1 - S_{ii}}\right)^2$$

**Terms:**
- $\hat f^{(-i)}(x_i)$: the estimate at $x_i$ made with observation $i$ left out.
- $S_{ii}$: the diagonal element of the smoother matrix, the weight an observation gives to its own estimate (leverage).
- $y_i - \hat f(x_i)$: the ordinary residual; dividing by $1 - S_{ii}$ turns it into the residual of an estimate made "without seeing itself".
- $\text{CV}(h)$: the LOOCV error; the $h$ where it is smallest is chosen.

The same shortcut holds for local linear regression and smoothing splines. **Generalized cross validation** (GCV) replaces each $S_{ii}$ by their mean $\operatorname{tr}(S)/n$: $\text{GCV}(h) = \frac1n\sum (y_i - \hat f(x_i))^2 / (1 - \operatorname{tr}(S)/n)^2$. It is cheaper to compute and is the default for smoothing splines (scipy's `make_smoothing_spline` chooses $\lambda$ by GCV).

In the experiment, over 100 repetitions, the bandwidth chosen by LOOCV averages 0.028 for Nadaraya-Watson and 0.030 for local linear; both are close to the best bandwidth found with knowledge of the true curve (0.025). Local linear chosen by LOOCV gives MSE 0.0275; the "oracle" choice that knows the true curve gives 0.0236.

**In short:** For linear smoothers the LOOCV error comes from a single fit, by dividing the residuals by $1 - S_{ii}$; GCV is a cheaper version that uses the mean leverage.

## The curse of dimensionality

Everything on this page was described for a single $x$ variable. With $d$ variables the neighbourhood is a $d$-dimensional box; a box with side $h$ covers only $h^d$ of the data. Widening the bandwidth to collect enough neighbours increases bias. As a result the best MSE rate falls to $n^{-4/(4+d)}$: $n^{-0.8}$ for $d = 1$, $n^{-0.29}$ for $d = 10$. The data needed for the same accuracy grows exponentially with dimension. This is the regression counterpart of the curse of dimensionality on the [k-NN](#knn) page.

The practical fix is to assume a structure for the function. A **GAM** (generalized additive model) assumes $f(x_1, \dots, x_d) = \beta_0 + \sum_j f_j(x_j)$, uses a separate one-dimensional smoother for each variable and turns the $d$-dimensional problem into $d$ one-dimensional problems; it is covered on the [GLM and spline](#glm) page. If interactions are needed, two-variable smoothers or tree-based models are used.

**In short:** As the number of variables grows, neighbourhoods empty out and nonparametric estimates deteriorate quickly; additive structures such as GAMs get around this with one-dimensional smoothers.

## Limitations and how to address them

- **Boundary bias.** Nadaraya-Watson is pulled inward at the ends of the data. *How to address:* Use local linear or local quadratic regression; LOESS does this by default.
- **One bandwidth does not fit everywhere.** For a function with both flat regions and narrow peaks, a fixed bandwidth either erases the peak or follows the noise in the flat region. *How to address:* LOESS's nearest-neighbour bandwidth, locally chosen (adaptive) bandwidths, or [wavelet](#sinyal) methods for signals with jumps.
- **Slow convergence and the curse of dimensionality.** *How to address:* Reduce the number of variables, use additive structures such as GAMs, or first test whether a parametric model is enough.
- **No extrapolation.** Outside the data range the estimate is just the extension of the local line at the end. *How to address:* Do not forecast outside the range, or combine with a theory-based parametric model.
- **Sensitivity to outliers.** The sum of squares carries a single large error into the curve. *How to address:* LOESS's robust iterations, or robust losses such as Huber.
- **Computational cost.** The direct computation is $O(n^2)$. *How to address:* Kernels with bounded support (Epanechnikov, tricube), binning, FFT-based computation, or the $O(n)$ banded-matrix algorithms of smoothing splines.

## Where do the sources differ?

| Topic | Hastie, Tibshirani and Friedman (ESL) | Wasserman (All of Nonparametric Statistics) | Wand and Jones (Kernel Smoothing); Fan and Gijbels | Cleveland; ISLR |
|---|---|---|---|---|
| Starting point | Smoothing splines and the ridge analogy, then kernel methods | The linear smoother framework and risk estimation | Theory of kernels and local polynomials, asymptotic bias and variance | LOESS as a graphical exploration tool |
| Bandwidth selection | Cross validation and GCV, comparison by df | LOOCV shortcut and GCV, confidence bands | Favour plug-in methods, criticise the high variance of cross validation | Choose the span by eye or by CV |
| Boundary behaviour | Shows that local linear fixes the boundary | Briefly | In detail: $O(h)$ bias for Nadaraya-Watson, $O(h^2)$ for local linear | Focus on robust iterations |
| Several dimensions | GAMs and the curse of dimensionality | Minimax rates | Multivariate kernels | Move on to GAMs |

## Simulation: kernel smoothing

<!-- sim -->

A few things worth trying:

- With the defaults (Nadaraya-Watson, $h = 0.1$) the boundary MSE is 0.0685, the total MSE 0.0787 and df 4.3. Switch to local linear: the boundary MSE drops to 0.0196. On other data sets (new data 2 and 3) the boundary drop goes from 0.0665 to 0.0120 and from 0.0602 to 0.0037.
- Lower $h$ to 0.025: the narrow peak now shows, df rises to about 15-17 and the total MSE falls to 0.040. This is close to the bandwidth chosen by LOOCV (0.028 to 0.039).
- Lower $h$ to 0.01: the curve follows the noise in the observations, df exceeds 36 and MSE rises again to 0.069.
- Raise $h$ to 0.25: the peak disappears completely. With such a wide bandwidth local linear also turns almost into a single line and the boundary MSE becomes 0.158; local linear removes boundary bias but cannot fix a wrong bandwidth.

## In Python

We ran five experiments: checking the Nadaraya-Watson and local linear calculations of the café example; a table of bias², variance and df by bandwidth and how the best bandwidth changes with $n$; comparing the bias and variance of the two methods in the boundary region; comparing kernel smoothers chosen by LOOCV with a smoothing spline, LOWESS and polynomials; and the relationship between income and food expenditure in Engel's 1857 household budget data.

```python
import warnings
import numpy as np, pandas as pd, statsmodels.api as sm
from scipy.interpolate import make_smoothing_spline
warnings.filterwarnings("ignore")
pd.set_option("display.width", 120)
K = lambda u: np.exp(-0.5 * u ** 2)          # Gaussian kernel

def smoother(x, h, kind):
    """Smoother matrix S: fitted values are S @ y. kind = 'nw' (Nadaraya-Watson) or 'll' (local linear)."""
    n = len(x); S = np.zeros((n, n))
    for i in range(n):
        w = K((x - x[i]) / h)
        if kind == "nw": S[i] = w / w.sum()
        else:
            X = np.c_[np.ones(n), x - x[i]]
            S[i] = np.linalg.solve(X.T @ (w[:, None] * X), (X * w[:, None]).T)[0]
    return S

# 1) Hand-worked example: air temperature (°C) and a café's cold drink sales (units), h = 5
x = np.array([10, 15, 20, 25, 30.]); y = np.array([20, 26, 35, 41, 52.])
rows = []
for x0 in (20, 30):
    w = K((x - x0) / 5); X = np.c_[np.ones(5), x - x0]
    ll = np.linalg.solve(X.T @ (w[:, None] * X), X.T @ (w * y))[0]
    rows.append([x0] + list(np.round(w, 4)) + [round(float(w @ y / w.sum()), 3), round(float(ll), 3)])
print(pd.DataFrame(rows, columns=["x0", "w(10)", "w(15)", "w(20)", "w(25)", "w(30)", "Nadaraya-Watson", "local linear"]).to_string(index=False))

# 2) Bias-variance in the bandwidth: f(x) = sin(2πx) + 1.5·exp(-((x-0.75)/0.04)²), σ = 0.4
f = lambda x: np.sin(2 * np.pi * x) + 1.5 * np.exp(-((x - 0.75) / 0.04) ** 2)
rng = np.random.default_rng(3)
def bias_var(n, hs, R, kind="ll"):
    x = np.sort(rng.uniform(0, 1, n)); out = []
    for h in hs:
        S = smoother(x, h, kind); fit = np.array([S @ (f(x) + rng.normal(0, 0.4, n)) for _ in range(R)])
        b2 = np.mean((fit.mean(0) - f(x)) ** 2); v = np.mean(fit.var(0))
        out.append([h, b2, v, b2 + v, np.trace(S)])
    return pd.DataFrame(out, columns=["h", "bias²", "variance", "MSE", "df = tr(S)"])
hs = np.round(np.geomspace(0.01, 0.3, 16), 4)
d100 = bias_var(100, hs, 300); print(d100.round(4).to_string(index=False))
d1600 = bias_var(1600, hs, 60)
h1, h2 = d100.h[d100.MSE.idxmin()], d1600.h[d1600.MSE.idxmin()]
print(pd.DataFrame({"n": [100, 1600], "best h": [h1, h2]}).to_string(index=False), "| ratio", round(h2 / h1, 3), "| theory 16^(-1/5) =", round(16 ** -0.2, 3))

# 3) Boundary region: Nadaraya-Watson and local linear at h = 0.1 (x < 0.1 or x > 0.9)
x = np.sort(rng.uniform(0, 1, 100)); edge = (x < 0.1) | (x > 0.9); table = []
for kind in ("nw", "ll"):
    S = smoother(x, 0.1, kind); fit = np.array([S @ (f(x) + rng.normal(0, 0.4, 100)) for _ in range(300)])
    b2 = (fit.mean(0) - f(x)) ** 2; v = fit.var(0)
    table.append([kind, b2[edge].mean(), v[edge].mean(), b2[~edge].mean(), v[~edge].mean()])
print(pd.DataFrame(table, columns=["method", "boundary bias²", "boundary variance", "interior bias²", "interior variance"]).round(4).to_string(index=False))

# 4) Choosing the bandwidth from data: LOOCV shortcut, 100 repetitions; smoothing spline (GCV), LOWESS and polynomials
hs = np.geomspace(0.01, 0.3, 40); log = []
for r in range(100):
    x = np.sort(rng.uniform(0, 1, 100)); y = f(x) + rng.normal(0, 0.4, 100); row = {}
    for kind in ("nw", "ll"):
        best = None
        for h in hs:
            S = smoother(x, h, kind); yh = S @ y; cv = np.mean(((y - yh) / (1 - np.diag(S))) ** 2)
            if best is None or cv < best[0]: best = (cv, h, np.mean((yh - f(x)) ** 2))
        row[kind + " h"], row[kind] = best[1], best[2]
    row["oracle ll"] = min(np.mean((smoother(x, h, "ll") @ y - f(x)) ** 2) for h in hs)
    row["spline (GCV)"] = np.mean((make_smoothing_spline(x, y)(x) - f(x)) ** 2)
    row["LOWESS (frac 0.2)"] = np.mean((sm.nonparametric.lowess(y, x, frac=0.2, return_sorted=False) - f(x)) ** 2)
    for p in (3, 7): row[f"poly {p}"] = np.mean((np.polyval(np.polyfit(x, y, p), x) - f(x)) ** 2)
    log.append(row)
k = pd.DataFrame(log).mean()
print(pd.DataFrame({"method": ["Nadaraya-Watson (LOOCV)", "local linear (LOOCV)", "local linear (best h, oracle)", "smoothing spline (GCV)", "LOWESS (frac 0.2)", "polynomial, degree 3", "polynomial, degree 7"],
                    "MSE": [k["nw"], k["ll"], k["oracle ll"], k["spline (GCV)"], k["LOWESS (frac 0.2)"], k["poly 3"], k["poly 7"]]}).round(4).to_string(index=False))
print("mean h chosen by LOOCV: NW", round(k["nw h"], 4), "| local linear", round(k["ll h"], 4))

# 5) Real data: Engel (1857), income and food expenditure of 235 Belgian households
e = sm.datasets.engel.load_pandas().data.groupby("income", as_index=False).foodexp.mean()
x, y = e.income.values, e.foodexp.values
lo = sm.nonparametric.lowess(y, x, frac=0.3, return_sorted=False); sp = make_smoothing_spline(x, y)
slope = lambda a, b: round(float(np.polyfit(x[(x > a) & (x < b)], lo[(x > a) & (x < b)], 1)[0]), 3)
print(pd.DataFrame({"income range": ["400-600", "600-1000", "1500-2500", "all (OLS line)"],
                    "LOWESS slope (extra share to food)": [slope(400, 600), slope(600, 1000), slope(1500, 2500), round(float(np.polyfit(x, y, 1)[0]), 3)]}).to_string(index=False))
print(pd.DataFrame({"income": [500, 1000, 2000], "LOWESS food spending": [round(float(np.interp(g, x, lo)), 1) for g in (500, 1000, 2000)],
                    "spline food spending": [round(float(sp(g)), 1) for g in (500, 1000, 2000)],
                    "food share": [round(float(np.interp(g, x, lo)) / g, 3) for g in (500, 1000, 2000)]}).to_string(index=False))
```

```text
 x0  w(10)  w(15)  w(20)  w(25)  w(30)  Nadaraya-Watson  local linear
 20 0.1353 0.6065 1.0000 0.6065 0.1353           34.376        34.376
 30 0.0003 0.0111 0.1353 0.6065 1.0000           46.712        51.626
     h  bias²  variance    MSE  df = tr(S)
0.0100 0.0003    0.0502 0.0505     39.3079
0.0125 0.0008    0.0408 0.0416     32.4187
0.0157 0.0017    0.0330 0.0346     26.5566
0.0197 0.0033    0.0249 0.0282     21.4095
0.0248 0.0066    0.0210 0.0276     17.0900
0.0311 0.0130    0.0170 0.0299     13.8558
0.0390 0.0214    0.0134 0.0348     11.3839
0.0489 0.0340    0.0111 0.0450      9.4319
0.0613 0.0478    0.0098 0.0577      7.8537
0.0770 0.0627    0.0079 0.0705      6.5521
0.0965 0.0765    0.0074 0.0839      5.5089
0.1211 0.0922    0.0063 0.0985      4.6691
0.1519 0.1084    0.0055 0.1139      3.9984
0.1906 0.1260    0.0048 0.1308      3.4535
0.2391 0.1441    0.0041 0.1483      3.0110
0.3000 0.1615    0.0037 0.1651      2.6679
   n  best h
 100  0.0248
1600  0.0125 | ratio 0.504 | theory 16^(-1/5) = 0.574
method  boundary bias²  boundary variance  interior bias²  interior variance
    nw          0.0439             0.0105          0.0261             0.0043
    ll          0.0050             0.0173          0.0230             0.0048
                       method    MSE
      Nadaraya-Watson (LOOCV) 0.0264
         local linear (LOOCV) 0.0275
local linear (best h, oracle) 0.0236
       smoothing spline (GCV) 0.0282
            LOWESS (frac 0.2) 0.0332
         polynomial, degree 3 0.0838
         polynomial, degree 7 0.0577
mean h chosen by LOOCV: NW 0.0277 | local linear 0.03
  income range  LOWESS slope (extra share to food)
       400-600                               0.682
      600-1000                               0.634
     1500-2500                               0.551
all (OLS line)                               0.484
 income  LOWESS food spending  spline food spending  food share
    500                 350.5                 346.0       0.701
   1000                 656.2                 622.5       0.656
   2000                1137.0                1302.3       0.568
```

What the results show:

- **The hand calculations check out.** At $x_0 = 20$ both methods give 34.376; at $x_0 = 30$ Nadaraya-Watson gives 46.712 and local linear 51.626.
- **The bias-variance trade-off is plain.** As $h$ grows, bias² rises from 0.0003 to 0.1615 and variance falls from 0.0502 to 0.0037. The smallest MSE is 0.0276 at $h = 0.025$. At $n = 1600$ the best bandwidth is 0.0125; the ratio is 0.504 against a theoretical 0.574.
- **Local linear almost removes boundary bias.** At $h = 0.1$ boundary bias² is 0.0439 for Nadaraya-Watson and 0.0050 for local linear. Local linear's boundary variance is somewhat higher (0.0173 vs 0.0105). In the interior the two methods are close.
- **When the shape assumption is wrong, nonparametric methods win.** Nadaraya-Watson chosen by LOOCV gives MSE 0.0264, local linear 0.0275, the smoothing spline (GCV) 0.0282 and LOWESS 0.0332; the degree-3 polynomial gives 0.0838 and degree 7 gives 0.0577. The narrow peak cannot be captured by a low-degree polynomial. Since the chosen bandwidth is small in this data, Nadaraya-Watson's boundary problem does not noticeably affect the total error.
- **Engel's law shows up in the slope.** According to LOWESS, at low income (400-600) 0.682 of extra income goes to food, at high income (1500-2500) 0.551. The share of income spent on food falls from 0.701 at 500 to 0.568 at 2000. A single OLS line has slope 0.484, because a few very high-income households pull the line. At high income the data is sparse, so LOWESS (1137) and the smoothing spline (1302) clearly disagree at income 2000; the estimate there is uncertain.

## Common problems and how to fix them

**The curve passes through every point and is very wiggly.** The bandwidth is too small or $\lambda$ is near zero. *Fix:* Choose it with LOOCV or GCV and look at the df; a curve with 30-40 df is usually too much for 100 observations.

**An important peak or trough disappears.** The bandwidth is too large. *Fix:* Shrink the bandwidth, reduce the span in LOESS, or raise the degree of the local polynomial to 2.

**At the ends of the data the curve bends the wrong way.** This is Nadaraya-Watson's boundary bias, or there is little data at the ends. *Fix:* Use local linear or LOESS, and interpret estimates at the ends together with a confidence band.

**A few outliers pull the curve towards themselves.** *Fix:* Turn on LOESS's robust iterations (`it=3` in statsmodels).

**Different methods give very different results in a sparse region.** There are few neighbours there and variance is large. *Fix:* Draw a bootstrap confidence band, avoid interpreting the sparse region, or collect more data.

**The smoothing spline raises an error or is very slow.** There are several observations at the same $x$, or $n$ is very large. *Fix:* Average observations with the same $x$ and use their counts as weights; for large $n$ use a penalized regression spline with a limited number of knots.

## Test yourself

<details><summary>1. Which optimisation problem does the Nadaraya-Watson estimate solve, and how is it related to k-NN regression?</summary>

It is the $a$ that minimises the kernel-weighted sum of squares $\sum_i K((x_i - x_0)/h)(y_i - a)^2$, treating the function as a constant near $x_0$; the solution is the weighted mean. If the kernel is "1 for the $k$ nearest neighbours, 0 otherwise", the method becomes k-NN regression.
</details>

<details><summary>2. Why does Nadaraya-Watson underestimate at the right end of a rising relationship, and how does local linear fix it?</summary>

At the right end all neighbours lie to the left; the weighted mean is the value at a point whose centre of weights is $\bar x_w < x_0$, and on a rising curve that value is low. Local linear carries it from the centre of weights to $x_0$ using the weighted slope, $\hat f(x_0) = \bar y_w + \hat b(x_0 - \bar x_w)$.
</details>

<details><summary>3. If the data grows 32-fold, how do the best bandwidth and the MSE change?</summary>

The best bandwidth is proportional to $n^{-1/5}$, so $32^{-1/5} = 1/2$: it halves. The MSE is proportional to $n^{-4/5}$, so it falls to $32^{-4/5} = 1/16$. For a correctly specified parametric model it would fall to $1/32$.
</details>

<details><summary>4. What happens to a smoothing spline at $\lambda = 0$ and as $\lambda \to \infty$, and how does df change?</summary>

At $\lambda = 0$ there is no penalty and the solution is the interpolating natural cubic spline through every point; df $= n$. As $\lambda \to \infty$, $\int g''^2 = 0$ is forced, so $g$ is linear and the solution is the least squares line; df $= 2$.
</details>

<details><summary>5. Why do we not need $n$ separate fits to compute the LOOCV error?</summary>

For linear smoothers the estimate with observation $i$ removed is $\hat f^{(-i)}(x_i) = (\hat f(x_i) - S_{ii} y_i)/(1 - S_{ii})$. So the leave-one-out residual is the ordinary residual divided by $1 - S_{ii}$, and a single fit is enough.
</details>
