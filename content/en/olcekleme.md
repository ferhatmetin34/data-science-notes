## Why this topic exists

In a customer table, age runs from 18 to 80, monthly income from 5,000 to 500,000 TL, and the number of products held from 0 to 8. When a model puts these three numbers side by side, their sizes can affect the result **regardless of what they mean**: a 1,000 TL income gap looks "bigger" than a 30-year age gap. Scaling puts these numbers on a common scale.

The second problem is **shape**: variables such as income, transaction amount and duration are usually right-skewed. Most customers cluster at low values and a few sit very far out. Linear models, mean-based statistics and distance-based models are strongly affected by this long tail. **Transformations** (log, Box-Cox, Yeo-Johnson) change the shape of the distribution.

> **In real life:** In economics, income and prices are almost always modelled on a log scale. The reason is not only skewness: people perceive income differences **proportionally**. A 5,000 TL raise is large for someone earning 20,000 TL and negligible for someone earning 500,000 TL. The log turns these proportional differences into equal distances: going from 20,000 to 40,000 and from 250,000 to 500,000 are the same length on a log scale.

## Worked example: distance without scaling

Three customers:

| | Age | Income (TL) |
|---|---|---|
| A | 30 | 20,000 |
| B | 60 | 20,500 |
| C | 31 | 25,000 |

Intuition says C is very similar to A (one year apart, a bit more income), while B is 30 years older. But with Euclidean distance:

- A-B: $\sqrt{30^2 + 500^2} = \sqrt{900 + 250{,}000} = $ **500.9**
- A-C: $\sqrt{1^2 + 5{,}000^2} = $ **5,000.0**

On raw values B is **10 times closer** to A. The age gap barely counts, because income's unit (TL) is tiny compared with age's (years) and its numbers are huge.

With **standardization** (say age has a standard deviation of 12 years in the data and income 8,000 TL), divide each gap by its own standard deviation:

- A-B: age gap $30/12 = 2.5$, income gap $500/8{,}000 = 0.06$ → $\sqrt{2.5^2 + 0.06^2} = $ **2.50**
- A-C: age gap $1/12 = 0.08$, income gap $5{,}000/8{,}000 = 0.63$ → $\sqrt{0.08^2 + 0.63^2} = $ **0.63**

Now C is the nearest neighbour. Scaling replaces "a difference of one unit" with "**how big a difference compared with a typical one**".

## Scaling methods

$$x_{\text{minmax}} = \frac{x-x_{\min}}{x_{\max}-x_{\min}} \qquad x_{\text{std}} = \frac{x-\mu}{\sigma} \qquad x_{\text{robust}} = \frac{x - \text{median}}{Q_3 - Q_1}$$

- $x$: the value to scale; $x_{\min}$, $x_{\max}$: the smallest and largest value in the column.
- $\mu$: the column mean; $\sigma$: its standard deviation.
- $\text{median}$: the middle value; $Q_1$, $Q_3$: the first and third quartiles (25% and 75% of the data lie below them). $Q_3 - Q_1$ = IQR.

On the same 5 values: $10,\ 20,\ 30,\ 40,\ 1{,}000$ (the last one an outlier).

| Method | Parameters | 10 | 20 | 30 | 40 | 1,000 |
|---|---|---|---|---|---|---|
| **Min-max** | min = 10, range = 990 | 0 | 0.010 | 0.020 | 0.030 | 1 |
| **Standardization** | $\mu = 220$, $\sigma = 390.1$ | −0.54 | −0.51 | −0.49 | −0.46 | 2.00 |
| **Robust** | median = 30, IQR = 20 | −1.0 | −0.5 | 0 | 0.5 | 48.5 |

Reading it:
- **Min-max** put the outlier at 1 and **squeezed** the other four values into 0-0.03: the differences between them almost vanished.
- In **standardization** the mean and standard deviation were also distorted by the outlier; the first four values are glued together between −0.54 and −0.46.
- The **robust scaler** uses the median and IQR, so the first four values spread meaningfully between −1 and 0.5, and the outlier stands clearly apart at 48.5.

| Method | When |
|---|---|
| **StandardScaler** | The default choice: linear models, logistic regression, SVM, PCA, neural networks |
| **MinMaxScaler** | When a bounded range is needed: image pixels (0-255 → 0-1), some neural network inputs. If there are no outliers |
| **RobustScaler** | There are outliers and they will not be removed |
| **MaxAbsScaler** | Sparse data (like TF-IDF): $x / \max\lvert x\rvert$ without breaking the zeros |
| **Normalizer** | **Row**-wise: turns each example into a vector of length 1. For cosine similarity on text vectors. Unlike the others it works on rows, not columns |

### Which models need scaling?

| Model group | Needed? | Why |
|---|---|---|
| Those trained with gradient descent (linear regression, logistic regression, neural networks) | Yes | With very different scales the loss surface is a very elongated valley; gradient descent zigzags and converges slowly |
| Distance-based (kNN, K-Means, SVM, DBSCAN) | Yes | The large-scale variable dominates the distance (the example above) |
| Models with an L1/L2 penalty (Ridge, Lasso) | Yes | The penalty looks at the size of the coefficient, and that size depends on the feature's unit |
| PCA | Yes | It finds the directions of largest variance; the variable with the large scale dominates the variance |
| Tree-based (decision tree, random forest, gradient boosting) | No | A split only looks at the order: "income < 30,000" and "income_std < −0.2" separate the same customers |

**Gradient descent example:** a linear regression with age (mean ~40) and income in TL (mean ~30,000). The curvature of the loss in each direction is proportional to the square of the feature: ~$40^2 = 1{,}600$ along age, ~$30{,}000^2 = 9 \times 10^8$ along income. The ratio (condition number) is over half a million. The learning rate has to be tiny so as not to blow up along the steepest direction, and then the age coefficient hardly moves. After standardization both curvatures are ~1 and the same learning rate works for both (see [Optimization](#optimizasyon), condition number).

**Regularization example:** Ridge penalizes $\lambda \sum \beta_j^2$. With income in TL its coefficient may be 0.002; in thousands of TL, 2. Same information, but in the first case the penalty is $0.002^2 = 0.000004$, in the second $4$: a millionfold difference. Without scaling, Ridge decides how much to shrink each feature by its units.

## Transformations: changing the shape of the distribution

Scaling changes **location and spread**, not shape: a standardized skewed distribution is still skewed. Changing the shape takes a non-linear transformation.

### Log

$$x' = \log(x) \quad \text{or, with zeros,} \quad x' = \log(1 + x)$$

- $x$: the raw value; $x'$: the transformed value. $\log(1 + x)$ is used because the log of 0 is undefined: $x = 0$ gives 0.

**Example:** 1, 10, 100, 1,000 → $\log_{10}$: 0, 1, 2, 3. In the raw data the last value is 9 times the sum of the first three; on a log scale the values are equally spaced. The log turns **multiplicative** differences into **additive** ones.

**Interpretation bonus:** in a log-log regression the coefficient is an **elasticity**. If $\log(\text{sales}) = a + b \log(\text{price})$ and $b = -1.5$: a 1% price rise lowers sales by about 1.5%. If only the target is logged ($\log y = a + b x$), a one-unit increase in $x$ changes $y$ by about $100 \cdot b$ percent.

### Box-Cox and Yeo-Johnson

The log is a special case of a family of transformations. **Box-Cox**:

$$x^{(\lambda)} = \begin{cases} \dfrac{x^\lambda - 1}{\lambda} & \lambda \neq 0 \\[4pt] \log x & \lambda = 0 \end{cases}$$

- $x$: a positive value; $x^{(\lambda)}$: the transformed value.
- $\lambda$: the parameter that sets the strength of the transform. It is picked from the data so that the result looks as close to a normal distribution as possible.

| $\lambda$ | Transformation |
|---|---|
| 1 | None (only a shift) |
| 0.5 | Square root |
| 0 | Log |
| −1 | $1/x$ |

$\lambda$ is chosen by maximum likelihood to make the data **look as normal as possible**. Box-Cox only works on **positive** values. **Yeo-Johnson** extends the same idea to zero and negative values (for positive values it behaves like Box-Cox on $x + 1$).

### Quantile transformer

Turns each value into its rank and maps it to the value of the normal (or uniform) distribution at that rank. The result is always an exact normal distribution and is unaffected by outliers. The price: **distance information between values is lost** (only the order remains), and new values outside the training range stick to the boundary.

### Transforming the target, and the back-transformation trap

For a right-skewed target such as house price or spending amount, the model is usually built on $\log y$. Back-transforming with $e^{\widehat{\log y}}$ estimates the **median, not the mean**, and systematically underestimates the mean.

**Example:** let the standard deviation of the residuals on the log scale be $\sigma = 0.8$. The correction factor is $e^{\sigma^2/2} = e^{0.32} = $ **1.38**. Without the correction, a total spending forecast (say, the sum over all customers for budget planning) comes out about 28% short ($1 - 1/1.38$). When totals matter, use the correction factor (or Duan's smearing estimator). In sklearn, `TransformedTargetRegressor` handles the transform and the back-transform automatically (you add the correction factor yourself).

## Simulations

**1. Scaling and kNN:** with unscaled distances income decides everything and the nearest neighbours form a horizontal band. Change the scaling and the neighbours become the ones close in both age and income. Add a few very high earners and compare min-max with the robust scaler.

<!-- sim -->

**2. Transformations:** transform a skewed spending variable with log, square root, Box-Cox, Yeo-Johnson and quantile. Add some zero values and see which transformations stop working.

<!-- sim:skewlab -->

## The golden rule: scaling parameters come from train only

Mean, standard deviation, min, max, median, IQR, Box-Cox's $\lambda$: all of them are learned **from the training set** and applied **unchanged** to the test set and production data. Standardizing the test set with its own mean uses test information (see [Data leakage](#leakage)). In practice, putting the scaler inside a `Pipeline` guarantees that in cross-validation each fold also learns from its own training part.

## Problems and fixes

| Problem | Symptom | Fix |
|---|---|---|
| kNN / K-Means without scaling | Clusters or neighbours form along a single variable | StandardScaler or RobustScaler |
| Min-max + outliers | Most values squeezed near 0 | RobustScaler, or winsorize first |
| Scaling the test set with its own statistics | CV score better than production | Pipeline, fit on train only |
| log(0) | `-inf` values, model errors | log1p, Yeo-Johnson, or make "is zero" a separate 0/1 feature |
| Totals too low after back-transforming a log target | Total forecasts systematically short | $e^{\sigma^2/2}$ correction or smearing |
| Scaling one-hot columns | Sparse matrix becomes dense, harder to interpret | Scale only the numeric columns (ColumnTransformer) |
| Needless transforms for a tree model | No difference, but a more complex pipeline | Tree models don't need scaling |

## Where it shows up in ML

- **Every linear model and neural network:** standardization is almost always the first step.
- **Clustering:** in customer segmentation with K-Means and DBSCAN, scaling changes the segments completely.
- **Financial features:** log or log1p is standard for income, balance and transaction amount.
- **Images:** pixel values go from 0-255 to 0-1 (min-max) or are standardized per channel.
- **Text:** TF-IDF vectors are normalized row-wise (L2 normalizer) for cosine similarity.

## Python

```python
import numpy as np
import pandas as pd
from sklearn.preprocessing import (StandardScaler, MinMaxScaler, RobustScaler,
                                   PowerTransformer, QuantileTransformer, FunctionTransformer)
from sklearn.compose import ColumnTransformer, TransformedTargetRegressor
from sklearn.pipeline import Pipeline
from sklearn.neighbors import KNeighborsClassifier
from sklearn.linear_model import Ridge

x = np.array([[10], [20], [30], [40], [1000]])
MinMaxScaler().fit_transform(x).ravel()      # [0, .01, .02, .03, 1]
StandardScaler().fit_transform(x).ravel()    # [-.54, -.51, -.49, -.46, 2.0]
RobustScaler().fit_transform(x).ravel()      # [-1, -.5, 0, .5, 48.5]

# Different treatment per column: log1p + standard for skewed ones, standard for the rest
skewed = ["income", "balance", "amount"]; normal = ["age", "n_products"]
pre = ColumnTransformer([
    ("skew", Pipeline([("log", FunctionTransformer(np.log1p)), ("sc", StandardScaler())]), skewed),
    ("num", StandardScaler(), normal),
], remainder="passthrough")
model = Pipeline([("pre", pre), ("knn", KNeighborsClassifier(n_neighbors=7))])
model.fit(X_train, y_train)                 # every parameter learned from train only

# Box-Cox (positive) and Yeo-Johnson (any value); lambdas from train
pt = PowerTransformer(method="yeo-johnson")  # standardize=True by default
pt.fit(X_train[skewed]); pt.lambdas_

QuantileTransformer(output_distribution="normal", n_quantiles=1000).fit_transform(X_train[skewed])

# Log target: predictions are back-transformed automatically (a median forecast!)
reg = TransformedTargetRegressor(regressor=Ridge(), func=np.log1p, inverse_func=np.expm1)
reg.fit(X_train, y_train)
# If you need means/totals: resid = np.log1p(y_val) - np.log1p(reg.predict(X_val))
# pred_mean = reg.predict(X_new) * np.exp(resid.var() / 2)
```

## Common mistakes

- **Thinking scaling is mandatory before tree models:** it does no harm, but it isn't needed.
- **Scaling on all the data before the split:** leakage.
- **Min-max on data with outliers:** most values collapse onto one point.
- **log(0):** on data with zeros, use log1p or Yeo-Johnson instead of log.
- **Back-transforming a log target's forecast without correction:** you forecast the median, not the mean.
- **Thinking scaling changes the shape:** standardized skewed data is still skewed.

## Test yourself

<details><summary><b>1. Ages: 20, 30, 40, 50, 60. What is the scaled value of 30 under min-max and under standardization (population standard deviation, $\sigma = 14.14$)?</b></summary>

Min-max: $(30 - 20)/(60 - 20) = $ **0.25**. Standardization: mean 40, $(30 - 40)/14.14 = $ **−0.71**.
</details>

<details><summary><b>2. A K-Means model clustered customers on "age" and "annual income (TL)". All the clusters are split by income bands, and age seems to have no effect. Why?</b></summary>

K-Means uses Euclidean distance. Income varies by tens of thousands of TL and age by tens of years, so income determines the distance almost entirely. Standardize both variables (RobustScaler, or a log first, if income has outliers), then cluster again.
</details>

<details><summary><b>3. Box-Cox found $\lambda = 0.02$ for a variable. What does that mean? What do you do in practice?</b></summary>

$\lambda \approx 0$ means the transformation is almost exactly the **log**: the variable is roughly lognormal. In practice using the log directly (or log1p if there are zeros) makes interpretation easier and gives almost the same result.
</details>

<details><summary><b>4. A house price model was trained on log price; the residuals' standard deviation on the log scale is 0.5. The model predicts a log price of 15 for a house. What are the median and mean price forecasts?</b></summary>

Median forecast: $e^{15} \approx 3.27$ million. Mean forecast: $e^{15} \times e^{0.5^2/2} = 3.27 \times e^{0.125} = 3.27 \times 1.133 \approx $ **3.71 million**. For a single house the median is usually the better "typical" forecast; but if you need the total value of a portfolio, use the mean (the corrected forecast).
</details>

<details><summary><b>5. A team standardizes the test set with its own mean and standard deviation: "That way the test set also has mean 0 and standard deviation 1." What do you say?</b></summary>

That is wrong. The model learned on the training scale: "standardized income of 1" means "one standard deviation above the **training** mean". Test and production data must be transformed with the training mean and standard deviation. Scaling with their own statistics is leakage (it uses test information), and it is impossible in production for customers who arrive one at a time (a single customer has no standard deviation). It would also hide any shift in the test distribution.
</details>
