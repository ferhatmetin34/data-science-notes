## Why this topic exists

Imagine a road being built between two neighbourhoods. On one side there are red houses, on the other blue ones, and the road has to separate the two neighbourhoods. Many possible roads could be drawn between the houses; some pass almost brushing against a house, others run like a wide avenue at an equal distance from both sides. Which would you choose? Most people intuitively choose the widest avenue, because when a new house is later built near the border between the two neighbourhoods, it's there that its side is least likely to be disputed.

A **Support Vector Machine** (SVM) turns this intuition into a classification method: among the boundaries separating two classes, it chooses the one that is **furthest** from both classes, the one leaving the widest "street". This simple idea brings two powerful properties. First, the boundary is determined only by the few points closest to the street (the support vectors); all the other points have no effect as long as they stay on the right side. Second, thanks to a trick called the **kernel**, SVM can draw curved boundaries on data that can't be separated by a straight line. In the early 2000s, before deep learning spread, SVM was one of the strongest methods in text classification, image recognition and bioinformatics; today it's still a strong option on medium-sized data with many features.

> **In real life:** a laboratory wants to separate two subtypes of a disease using data on the expression levels of thousands of genes from a few hundred patients. There are few observations and very many features. While many models fall into memorisation in such a setting, a linear SVM looking for a wide margin generalises well; on top of that, which genes most affect the boundary can be read from its coefficients.

**In short:** SVM looks for the boundary that separates two classes with the widest street; with the kernel trick it can draw curved boundaries too.

## The margin: finding the widest street

With two features, the boundary is a line, written as $w_1 x_1 + w_2 x_2 + b = 0$, or briefly $w \cdot x + b = 0$. We tell which side a point is on from the sign of $f(x) = w \cdot x + b$: positive means red (+1), negative means blue (−1). SVM scales $w$ so that $|f(x)| = 1$ at the points closest to the boundary. That way the two edges of the street are the lines $f(x) = +1$ and $f(x) = -1$, and the street's width is computed with this formula:

$$\text{margin} = \frac{2}{\lVert w \rVert}, \qquad \text{constraint: } y_i\,(w \cdot x_i + b) \ge 1 \ \text{ for every } i$$

**Terms:**
- $w$: the weight vector that sets the boundary's direction; it's perpendicular to the boundary.
- $b$: the constant (bias) that shifts the boundary.
- $x_i$: the $i$-th training point; $y_i$: its label, +1 or −1.
- $y_i\,(w \cdot x_i + b) \ge 1$: the condition "every point is on its own side and outside the street". If the label and $f(x_i)$ have the same sign, the product is positive; being at least 1 says the point stands beyond the street's edge.
- $\lVert w \rVert$: the length of $w$, $\sqrt{w_1^2 + w_2^2}$. The street's width is inversely proportional to it: a wide street needs a small $\lVert w \rVert$.

SVM's job is to find, among all $w$ and $b$ satisfying this condition, the one that makes $\lVert w \rVert$ smallest, that is, the margin largest.

**Worked example.** The blue points are (1, 1) and (1, 3), the red points (3, 1), (3, 3) and (4, 2). Looking at them, it's clear the widest street will lie around the vertical line $x_1 = 2$. Let's write it with $w = (1, 0)$ and $b = -2$, that is, $f(x) = x_1 - 2$. Let's check the condition: for (1, 1), $y \cdot f = -1 \cdot (1 - 2) = 1$; for (3, 1), $+1 \cdot (3 - 2) = 1$; for (4, 2), $+1 \cdot (4 - 2) = 2$. Every point satisfies the condition. Four points give exactly 1, meaning they stand on the edge of the street: these are the **support vectors**. The point (4, 2) gives 2, meaning it's outside the street and plays no part in setting the boundary; if you deleted it or moved it a little, the boundary wouldn't change. The margin is $2 / \lVert w \rVert = 2 / 1 = 2$, which is exactly the distance between the lines $x_1 = 1$ and $x_1 = 3$. Any tilted boundary would have to pass closer to one of these four points and so would leave a narrower street.

**In short:** among the boundaries that keep every point on its own side, SVM picks the one that makes the street's width $2/\lVert w \rVert$ largest; only the support vectors on the street's edge determine the boundary.

## Soft margin: allowing a few violations, and C

In real data, two classes are almost never separated perfectly; a few red points mix in among the blue. With the strict condition above, no solution can be found. Even if one could, a single outlier would narrow the street a lot and bend the boundary towards it. **Soft-margin** SVM solves this by allowing some points to enter the street, or even cross to the wrong side, but making each violation pay a penalty:

$$\min_{w,\,b}\ \frac{1}{2}\lVert w \rVert^2 + C \sum_{i=1}^{n} \xi_i, \qquad y_i\,(w \cdot x_i + b) \ge 1 - \xi_i,\ \ \xi_i \ge 0$$

**Terms:**
- $\frac{1}{2}\lVert w \rVert^2$: the wish to keep the street wide (small $\lVert w \rVert$ = wide margin).
- $\xi_i$ (xi): the amount of violation of point $i$ (slack). 0 if it's outside the street on the right side; between 0 and 1 if it's inside the street; greater than 1 if it's on the wrong side.
- $C$: the setting that decides how expensive violations are. A large $C$ means "I don't want violations; let the street narrow if necessary"; a small $C$ means "I want a wide street and will tolerate a few violations".

This formula can also be rewritten in a structure that's very familiar in machine learning. The amount of violation is exactly the **hinge loss**: $\xi_i = \max(0,\ 1 - y_i f(x_i))$. For example, for three points whose true label is +1: if $f = 2$, the loss is 0 (comfortably on the right side); if $f = 0.5$, the loss is 0.5 (on the right side but inside the street); if $f = -1$, the loss is 2 (on the wrong side). So soft-margin SVM means "hinge loss + a penalty on $\lVert w \rVert^2$". [Logistic regression](#lojistik) builds the same structure with log-loss. The difference between the two is that log-loss always assigns a small loss even to points standing on the right side, while hinge loss ignores the points outside the street completely. That's where SVM's looking only at support vectors comes from.

Choosing $C$ is a balancing act and is done with [cross-validation](#capraz-dogrulama). A very large $C$ produces a boundary bent around a few noisy points, prone to memorisation. A very small $C$ leaves the boundary too crude.

**In short:** the soft margin allows violations and pays a penalty equal to the hinge loss for each; $C$ sets the balance between a wide street and few violations.

## The kernel trick: separating what a straight line can't

What if the data can't be separated by any straight line? For example, what if one class sits inside a small circle in the middle and the other in a ring around it? SVM's answer is clever: move the data into a **higher-dimensional space** where it becomes separable.

**Let's start with a one-dimensional example.** There are four points on the number line: −2 (red), −1 (blue), 1 (blue), 2 (red). The reds are at the two ends and the blues in the middle; separating them with a single threshold (like "red to the right of a point, blue to the left") is impossible. Now let's add a second feature to each point: the square of the number. The points become (−2, 4), (−1, 1), (1, 1), (2, 4). Now the reds' second coordinate is 4 and the blues' is 1; they're separated perfectly by a straight line saying "red if $x^2 > 2.5$". This boundary, straight in the new space, turns into a two-part boundary like $|x| > 1.58$ when we go back to the original number line. The same thing happens in the ring example: if you add each point's squared distance from the centre ($x_1^2 + x_2^2$) as a third dimension, the inner circle stays low and the ring high, and a flat plane passes between them.

**Where's the trick?** Adding new features can be expensive: generating all pairwise products of 100 features means more than 5,000 new columns. But SVM's mathematics never needs the features themselves; only the points' **dot products** with each other ($x \cdot z$) are used. A **kernel** function is a shortcut that computes the dot product of two points in the new space directly from the original coordinates, without ever going to that space.

$$K_{\text{poly}}(x, z) = (x \cdot z + 1)^d \qquad K_{\text{RBF}}(x, z) = e^{-\gamma\,\lVert x - z \rVert^2}$$

**Terms:**
- $K(x, z)$: the "similarity" between two points; the shortcut for the dot product in the new space.
- $x \cdot z$: the dot product in the original space.
- $d$: the degree of the polynomial kernel; $d = 2$ corresponds to a space covering all pairwise products and squares.
- $\lVert x - z \rVert^2$: the squared Euclidean distance between the two points.
- $\gamma$ (gamma): sets the RBF kernel's range of influence. A large $\gamma$ means similarity fades very quickly with distance: each point "knows" only its very close neighbours. A small $\gamma$ means the influence spreads far.

**Checking by hand: the polynomial kernel.** Take $x = (1, 2)$ and $z = (3, 1)$. With the shortcut: $x \cdot z = 3 + 2 = 5$, $K = (5 + 1)^2 = 36$. The long way: the $d = 2$ kernel moves each point into a six-feature space: $(1,\ \sqrt2\,x_1,\ \sqrt2\,x_2,\ x_1^2,\ x_2^2,\ \sqrt2\,x_1 x_2)$. For $x$ this is $(1,\ 1.41,\ 2.83,\ 1,\ 4,\ 2.83)$, for $z$ $(1,\ 4.24,\ 1.41,\ 9,\ 1,\ 4.24)$. The dot product is $1 + 6 + 4 + 9 + 4 + 12 = 36$. The same result, but the shortcut never built the six-dimensional vectors. For the RBF kernel the corresponding space is infinite-dimensional, so the long way isn't possible at all; the shortcut is still a single exponential.

**Checking by hand: RBF.** For the same two points, $\lVert x - z \rVert^2 = (1 - 3)^2 + (2 - 1)^2 = 5$. With $\gamma = 0.1$, $K = e^{-0.5} = 0.61$ (fairly similar); with $\gamma = 0.5$, $K = e^{-2.5} = 0.08$ (almost unrelated). The same distance counts as "near" or "far" depending on $\gamma$.

A kernel SVM's decision for a new point is written as $f(x) = \sum_i \alpha_i\, y_i\, K(x_i, x) + b$. Here the coefficients $\alpha_i$ are non-zero only for the support vectors. So the decision is a weighted sum of how similar the new point is to the support vectors; with the RBF kernel, this is like building a "hill" or "valley" around each support vector and adding them up.

<!-- sim -->

**In short:** a kernel computes how similar two points are in a higher-dimensional space without going there; that's how SVM draws a boundary that's straight there and curved here. With RBF, $\gamma$ sets the range of influence.

## SVM in practice

**Scaling is essential.** Because SVM works through distances and dot products, a feature measured in large numbers drowns out the others ([Scaling](#olcekleme)). The scaler should always be learned inside a pipeline, from the training data only.

**C and γ are searched together.** With the RBF kernel the two settings affect each other and are searched together with cross-validation on a logarithmic grid (for example $C \in \{0.1,\ 1,\ 10,\ 100\}$, $\gamma \in \{0.01,\ 0.1,\ 1,\ 10\}$). A large $\gamma$ together with a large $C$ is the most memorising combination.

**It doesn't give probabilities.** SVM's output $f(x)$ is a distance score, not a probability. If probabilities are needed, the score is calibrated separately (Platt scaling: fitting a logistic curve on top of the score; in scikit-learn `probability=True` or `CalibratedClassifierCV`, see [Calibration](#kalibrasyon)).

**It slows down on large data.** A kernel SVM's training time grows roughly quadratically or faster with the number of observations; it becomes impractical at hundreds of thousands of rows. In that case a linear SVM (`LinearSVC`, or `SGDClassifier` with hinge loss) or a different model family is preferred. On the other hand, many features (tens of thousands of words, for example) aren't a problem for SVM; in text classification, linear SVM is still a very strong benchmark.

**Other uses.** The same idea applies to regression: **SVR** (support vector regression) draws a "tube" that leaves deviations of up to $\varepsilon$ from the prediction unpenalised. **One-class SVM** learns a boundary that encloses the data of a single class and flags points outside it as anomalies ([Linear anomaly methods](#anomali-dogrusal)).

**In short:** scale, choose $C$ and $\gamma$ together with cross-validation, calibrate if you need probabilities, and switch to a linear SVM on very large data.

## Python

```python
from sklearn.svm import SVC, LinearSVC, SVR, OneClassSVM
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.model_selection import GridSearchCV

pipe = make_pipeline(StandardScaler(), SVC(kernel="rbf"))
grid = GridSearchCV(pipe, {
    "svc__C": [0.1, 1, 10, 100],
    "svc__gamma": [0.01, 0.1, 1, 10],
}, cv=5).fit(X_train, y_train)

best = grid.best_estimator_
svc = best.named_steps["svc"]
svc.support_vectors_.shape        # how many support vectors there are
best.decision_function(X_test)    # f(x): signed distance from the boundary (not a probability)

# Linear SVM: fast for large data and text; the coefficients are interpretable
lin = make_pipeline(StandardScaler(), LinearSVC(C=1.0)).fit(X_train, y_train)

# Calibration if probabilities are needed
from sklearn.calibration import CalibratedClassifierCV
cal = CalibratedClassifierCV(lin, method="sigmoid", cv=5).fit(X_train, y_train)
```

## Common mistakes

- **Using SVM without scaling.** As with every distance-based method, the feature with large units decides on its own.
- **Tuning C and γ separately.** They affect each other and should be searched together on a grid.
- **Reading the decision_function output as a probability.** $f(x) = 2$ doesn't mean "200% sure" or "88% sure"; probabilities need calibration.
- **Applying a kernel SVM to very large data.** At hundreds of thousands of rows, training can take hours; consider a linear SVM, gradient boosting or subsampling the data.
- **Overlooking imbalanced classes.** Because the rare class's violations make up a small part of the total penalty, the boundary shifts in favour of the majority class. Make the rare class's violations more expensive with `class_weight="balanced"` ([Imbalanced data](#dengesiz-veri)).

## Test yourself

<details><summary><b>1. An SVM returned w = (3, 4). How wide is the street?</b></summary>

$\lVert w \rVert = \sqrt{9 + 16} = 5$; the margin is $2/5 = $ **0.4**.
</details>

<details><summary><b>2. For a point with label −1, f(x) = 0.3. What is the hinge loss, and where is the point?</b></summary>

$\max(0,\ 1 - (-1)(0.3)) = $ **1.3**. Because the loss is greater than 1, the point is on the **wrong side** of the boundary.
</details>

<details><summary><b>3. For x = (2, 0) and z = (1, 1), what are the values of the degree-2 polynomial kernel and the RBF kernel with γ = 1?</b></summary>

$x \cdot z = 2$, polynomial $(2 + 1)^2 = $ **9**. $\lVert x - z \rVert^2 = 1 + 1 = 2$, RBF $e^{-2} = $ **0.135**.
</details>

<details><summary><b>4. An RBF SVM has 100% training accuracy and 71% test accuracy, and nearly all the training points are support vectors. Which setting do you change?</b></summary>

This is memorisation; most likely $\gamma$ is too large (each point influences only its own surroundings, and nearly every point becomes a support vector). **Lower γ**, and if needed lower $C$ too; search the two together with cross-validation.
</details>

<details><summary><b>5. In linearly separable data, if you delete a point that's outside the street, does the boundary change?</b></summary>

**No.** Only the support vectors determine the boundary; the points outside the street have an $\alpha$ coefficient of zero and don't contribute to the decision.
</details>
