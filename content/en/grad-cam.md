## Why this topic?

When an image classifier calls an X-ray "pneumonia" or a photo "cat", a correct prediction alone is not enough; we also want to know **which region of the image** the decision was based on. **Grad-CAM (Gradient-weighted Class Activation Mapping)** is an explanation method that projects the score a [CNN](#cnn) gives to a particular class back onto the image as a heat map. The hot (red) regions of the map are the regions that increase that class score the most.

It has three practical uses. The first is **debugging**: if the model finds the right class but looks at the wrong place, the data set contains a shortcut. A published study showed that a model predicting pneumonia from X-rays partly relied on marks that hospitals print on the film and on device differences, and therefore lost accuracy on other hospitals' data (Zech et al., 2018). The second is **trust**: an expert can compare where the model looks with their own knowledge. The third is **weakly supervised localization**: getting a rough box for where an object is from a model trained only with "what is in the image" labels.

The [Interpretability](#yorumlanabilirlik) and [SHAP and LIME](#shap-lime) pages cover explanation methods for tabular data. Grad-CAM instead uses the CNN's own internal structure, the spatial maps of the last convolution layer; that is why it is fast (one forward and one backward pass) and model-specific.

Throughout this page we use a fictional example: 16×16 noisy images contain one of three shapes placed at a random position: a square **ring**, a **plus** or a **cross**. The model learns to recognize the shape, and we test whether Grad-CAM finds where the shape is, when it fails and whether it can catch a shortcut.

## Intuition first: what does the last conv layer know?

The convolution layers of a CNN turn the image into a series of **activation maps (feature maps)**. Each filter slides over the image and produces a high value wherever it sees the pattern it looks for (an edge, a corner, a texture, deeper in the network an eye or a wheel). So there is one map per filter, and these maps **keep location information**: the top left of the map corresponds to the top left of the image.

By the last layers two things have happened. The maps have shrunk (for example 7×7 for a 224×224 image), but each cell "sees" a large region of the image. The filters have also become sensitive to meaningful parts. The fully connected layers that follow turn these maps into class scores, and the location information is lost there.

The idea of Grad-CAM is this: the maps of the last conv layer carry "what is where"; the sensitivity of the class score to these maps carries "which filter matters for this class". Combining the two answers "where is the thing that matters for this class".

**In short:** the last conv layer is the last place that knows both location and meaning. Grad-CAM weights the filter maps by their importance for the class and adds them up.

## CAM: the ancestor of Grad-CAM

Before Grad-CAM, Zhou et al. (2016) proposed **CAM (Class Activation Mapping)**. CAM needs a specific architecture: the last conv layer is followed by **global average pooling (GAP)**, which reduces each filter map to a single number, its mean; then a single linear layer produces the class score:

$$y^c = \sum_k w_k^c \cdot \frac{1}{Z}\sum_{i,j} A^k_{ij}$$

Swapping the order of the sums writes the score as the sum of each location's contribution:

$$y^c = \frac{1}{Z}\sum_{i,j} \underbrace{\sum_k w_k^c A^k_{ij}}_{M^c_{ij}}, \qquad M^c_{ij} = \sum_k w_k^c A^k_{ij}$$

**Terms:**
- $y^c$: the score of class $c$ (the value before softmax, i.e. the logit).
- $A^k_{ij}$: the activation at location $(i, j)$ in the map of the $k$-th filter of the last conv layer.
- $Z$: the number of cells in the map (width × height); GAP averages over them.
- $w_k^c$: the weight from the $k$-th filter to class $c$ in the linear layer. If positive, this filter lighting up is in favour of class $c$.
- $M^c_{ij}$: the CAM map; the contribution of location $(i,j)$ to the score of class $c$.

So in a model with GAP the class score is the average of the cells' contributions, and $M^c$ shows these contributions directly. The problem is that CAM works only for this architecture: a model that uses flattening and several fully connected layers instead of GAP has no single weight $w_k^c$.

## Grad-CAM: taking the weights from gradients

Selvaraju et al. (2017) replaced $w_k^c$ in CAM with an importance weight computed from gradients, which makes the method applicable to any CNN:

$$\alpha_k^c = \frac{1}{Z}\sum_{i,j} \frac{\partial y^c}{\partial A^k_{ij}}$$

$$L^c_{\text{Grad-CAM}} = \text{ReLU}\Big(\sum_k \alpha_k^c A^k\Big)$$

**Terms:**
- $\dfrac{\partial y^c}{\partial A^k_{ij}}$: how much the score of class $c$ would change if the activation at $(i,j)$ increased slightly. Computed in one pass with backpropagation.
- $\alpha_k^c$: the **importance weight** of the $k$-th filter for class $c$; the mean of the gradients over the map. If positive, this filter lighting up generally increases the score; if negative, it decreases it.
- $\sum_k \alpha_k^c A^k$: the importance-weighted sum of the filter maps; a map with the same size as the last conv layer (e.g. 7×7).
- $\text{ReLU}(x) = \max(0, x)$: sets negative values to zero. Grad-CAM only wants to show regions **in favour** of the class; negative regions most likely belong to objects of other classes.
- $L^c_{\text{Grad-CAM}}$: the resulting map. Its resolution is coarse; it is upsampled to the image size (bilinear interpolation) and laid semi-transparently over the image.

Why the last conv layer? Earlier layers have finer resolution, but their filters look at patterns such as edges and textures that are not class-specific, so the map does not discriminate between classes. The last layer is class-specific but coarse. Grad-CAM picks the last layer in this trade-off. The choice of layer is a hyperparameter and changes the result.

### In a model with GAP, Grad-CAM equals CAM

In a model with GAP, $y^c = \sum_k w_k^c \frac{1}{Z}\sum_{i,j} A^k_{ij}$, so every cell has the same gradient: $\partial y^c / \partial A^k_{ij} = w_k^c / Z$. Its mean is also $\alpha_k^c = w_k^c / Z$. Substituting:

$$\sum_k \alpha_k^c A^k = \frac{1}{Z}\sum_k w_k^c A^k = \frac{1}{Z} M^c$$

So Grad-CAM is CAM divided by a constant; since maps are scaled to 0–1 for display, the two look the same. In the experiment below, with a 16×16 map ($Z = 256$), the ratio comes out exactly $1/256 = 0.0039$ and the largest relative difference between the two maps is $8 \times 10^{-15}$, i.e. at the level of numerical rounding.

**In short:** Grad-CAM generalizes CAM to every CNN by replacing the class weights with the mean gradient; in a model with GAP both give the same map.

## A worked example

Let the last conv layer have three filters with 3×3 maps. The first filter responds to the shape in the middle, the second to a mark in the top-left corner, the third equally everywhere to the background:

| Cells | $A^1$ (shape) | $A^2$ (corner) | $A^3$ (background) |
|---|---|---|---|
| Top row | 0 1 0 | 2 0 0 | 1 1 1 |
| Middle row | 1 2 1 | 0 0 0 | 1 1 1 |
| Bottom row | 0 1 0 | 0 0 0 | 1 1 1 |

**Step 1: Gradients.** Backpropagation gives a 3×3 gradient map for each filter. Let the gradients of the first filter vary with location and those of the other two be constant:

| Filter | $\partial y^c / \partial A^k$ (row by row) | Mean $= \alpha_k$ |
|---|---|---|
| 1 (shape) | 0.2 0.6 0.4 / 0.6 0.8 0.6 / 0.2 0.4 0.7 | $4.5 / 9 = 0.5$ |
| 2 (corner) | 0.1 in every cell | 0.1 |
| 3 (background) | −0.2 in every cell | −0.2 |

A negative $\alpha_3$ means that the more the background filter lights up, the lower the class score.

**Step 2: Weighted sum** $0.5\,A^1 + 0.1\,A^2 - 0.2\,A^3$, cell by cell:

| Cell | $0.5 A^1$ | $0.1 A^2$ | $-0.2 A^3$ | Sum | ReLU |
|---|---|---|---|---|---|
| Top left | 0 | 0.2 | −0.2 | 0.0 | 0.0 |
| Top middle | 0.5 | 0 | −0.2 | 0.3 | 0.3 |
| Top right | 0 | 0 | −0.2 | −0.2 | 0 |
| Middle left | 0.5 | 0 | −0.2 | 0.3 | 0.3 |
| **Centre** | **1.0** | 0 | −0.2 | **0.8** | **0.8** |
| Middle right | 0.5 | 0 | −0.2 | 0.3 | 0.3 |
| Bottom left | 0 | 0 | −0.2 | −0.2 | 0 |
| Bottom middle | 0.5 | 0 | −0.2 | 0.3 | 0.3 |
| Bottom right | 0 | 0 | −0.2 | −0.2 | 0 |

**Step 3: Reading.** The resulting map has the shape of a plus and the hottest cell is the centre (0.8). The corner mark got a small positive weight, so in the top left it could only cancel the negative contribution of the background (0.0); had its weight been 0.5 instead of 0.1, the top-left cell would be 0.8 and the map would tell us "the model also looks at the corner". The −0.2 values in the corners were removed by ReLU.

The example shows two things. First, the map is weighted **at the filter level**: the first filter's gradient was 0.8 in the centre and 0.2 in a corner, but Grad-CAM erases this difference by averaging and applies the same $\alpha_1 = 0.5$ to the whole map. Variants such as Grad-CAM++ try to reduce this loss. Second, the map gives a relative answer to "what is the model looking at": the difference between 0.8 and 0.3 is meaningful, the absolute value is not.

## Experiment: is the map really on the shape?

Two small CNNs were trained on 3,000 fictional images. Both have a single conv layer with twelve 5×5 filters; they differ in the classification head:

- **GAP model:** conv → ReLU → global average pooling → linear layer. The architecture CAM requires.
- **Location-keeping model:** conv → ReLU → 2×2 average pooling → flatten → linear layer. The linear layer can learn a separate weight for each location.

We measured whether the map finds the shape with the **pointing game**: it counts as a hit if the hottest pixel of the map falls in the 7×7 box around the shape. A randomly chosen point would hit about $49/256 \approx 19\%$ of the time.

| Model | Test accuracy | Pointing game hit rate |
|---|---|---|
| GAP | 0.897 | 0.108 |
| Location-keeping | 0.985 | 0.991 |

![One test image from each of the three classes, the Grad-CAM map of the location-keeping model and the map of the GAP model](gorseller/gcam_ornek_en.png)

In the location-keeping model the map is on the shape in almost every image (99%). In the GAP model the map is scattered and the hit rate is even below that of a random point. The reason is not Grad-CAM but the model. After a single small conv layer, GAP averages over all locations; the model's "plus" decision most likely comes less from recognizing the shape than from weak clues spread over the whole image (for example the ring and cross filters not lighting up strongly anywhere). Grad-CAM honestly shows this scattered basis. The model's lower accuracy (0.897) is consistent with this.

The lesson: **Grad-CAM shows not where the object is, but what the model bases its decision on.** The map of a weak model, or of one that has learned a shortcut, may not be on the object; that is not a flaw of the method but a sign that something is wrong with the model.

## Is the map faithful to the model? Sanity check

An explanation method should reflect what the model has learned; when the model changes, the map should change. Adebayo et al. (2018) proposed this as a **sanity check**: randomize the model's weights and look at the map. If the map stays the same, the method shows the image itself (edges, bright regions), not the model. Some methods (for example guided backpropagation) failed this test, while Grad-CAM passed.

In the experiment we replaced the conv layer of the location-keeping model with random weights and compared the maps with those of the trained model using Spearman rank correlation. As a reference, we also measured how much the map changes in the same model when slight noise is added to the image:

| Comparison | Median rank correlation |
|---|---|
| Same model, slight noise on the image | 0.973 |
| Conv layer randomized | 0.024 |

The map is stable against noise (0.97), while with randomized weights the relationship disappears completely (0.02). So the map depends on what the model has learned.

## Shortcut test: does Grad-CAM catch everything?

Now let us put a shortcut into the data. In the training data, a bright mark was added to the top-left corner of 95% of the plus images and only 5% of the other classes. The model can say "plus" by looking at the mark instead of learning the shape. Two models with the same architecture were compared: one trained on clean data, one on marked data. Then two tests were run: one from the same distribution as training, and one where the mark is swapped (rings have the mark, pluses do not).

| Model | Accuracy, same distribution | Accuracy, mark swapped | Grad-CAM share in the corner (median) |
|---|---|---|---|
| Trained on clean data | 0.987 | 0.980 | 0.073 |
| Trained on marked data | 0.987 | 0.884 | 0.043 |

![Top: sanity check, maps of the trained model and of the model with a randomized conv layer. Bottom: shortcut test, a marked plus, its map and the accuracies of the two models](gorseller/gcam_test_en.png)

The table says two different things. In terms of accuracy the shortcut is clear: the model trained on marked data loses 10 points when the mark is swapped, while the clean model loses almost nothing. But looking at the Grad-CAM maps on average, this does not show: the corner's share of the map is even lower in the marked model than in the clean one. In some individual images (like the example in the figure) the corner lights up, but this is not a regular signal.

A possible reason: with the mark present the model still looks at the shape too, and the mark only gives the score an extra push; Grad-CAM weights the filter maps by the **mean gradient**, so it can make a small but effective region of a few pixels look small next to a large shape. Therefore a map that says "it is not looking at the corner" does not prove that the model does not use the corner.

**In short:** Grad-CAM sometimes shows a shortcut, but not showing one does not mean there is none. What actually confirms a suspected shortcut is a **counterfactual test** that changes the suspicious feature and checks whether the prediction changes.

## Variants

| Method | Idea | When to prefer it? |
|---|---|---|
| **CAM** (Zhou et al., 2016) | Add up the filter maps with the class weights | If the model already ends with GAP + a linear layer |
| **Grad-CAM** (Selvaraju et al., 2017) | Weight = spatial mean of the gradient | The default choice; works with any CNN |
| **Guided Grad-CAM** | Multiply Grad-CAM by pixel-level guided backpropagation | When you want fine detail (texture, edges); careful, since guided backprop fails the sanity check |
| **Grad-CAM++** (Chattopadhay et al., 2018) | Average the gradients weighted towards positive regions | If the image has several objects of the same class; covers the whole object better |
| **Score-CAM** (Wang et al., 2020) | No gradients; mask the image with each filter map and use the change in score as the weight | If gradients are noisy or saturated; slower |
| **Layer-CAM, Eigen-CAM** | Per-location gradient weight / first principal component of the maps | Finer resolution, or a fast class-independent map |

Vision transformer models have no conv maps; the same idea is applied to token maps, or methods such as attention rollout are used.

## How to interpret a map

When reading a Grad-CAM map it helps to ask these questions in order:

1. **Which class is the map for?** A map is always relative to a class. Usually the predicted class is used, but for a misclassified example looking at the maps of both the predicted and the true class shows what the model confuses with what.
2. **Is the hot region on the object?** If so, that is a good sign but not proof. If it is on the background, an edge, some text or a mark, a shortcut is suspected.
3. **How spread out is the map?** A map spread over the whole image may mean the model does not rely on a distinct region, or that the target layer was chosen badly.
4. **One example or a pattern?** Do not decide from one or two images. Look at dozens of examples from different classes, correct and wrong predictions; when a suspicious pattern appears, measure it numerically (for example with the map's share in a given region).
5. **Was it confirmed?** Does the prediction change when the suspicious region is removed, blurred or moved to another image? If so, the model really uses that region.

Because the colour scale is scaled to 0–1 separately for each map, comparing the "redness" of maps of two images is meaningless; a map only says which region is more important within the same image.

## Benefits, harms and use cases

**Benefits:**
- Fast: one forward and one backward pass; much cheaper than methods that run the model hundreds of times, such as LIME or occlusion.
- No change to the architecture; applies to any trained CNN (classification, captioning, visual question answering).
- Class-specific: shows different regions for "cat" and "dog" in the same image.
- Passes the sanity check; the map depends on what the model has learned.

**Harms and risks:**
- Coarse resolution (the last layer is usually 7×7 or 14×14); small objects and fine detail get lost.
- Shows only positive contributions; regions that lower the score are removed by ReLU.
- The mean gradient can make small but effective regions look small; as in the shortcut example in the experiment, it can miss a shortcut.
- Not causal: "the model looked here" does not mean "without this region the decision would change".
- Looks persuasive; people can use a nice heat map to trust a model too much.

**Use cases:**
- In medical imaging, checking whether the model looks at the lesion or at device text, a ruler or a mark.
- In quality control (defect detection on a production line), confirming that the model looks at the defect itself and roughly marking where it is.
- In autonomous driving and satellite imagery, examining the regions the model relies on.
- Data set audits: finding label leakage, watermarks and background bias (for example the "wolf" class always coming with a snowy background).
- Weakly supervised localization: thresholding the map to get a rough box for the object.

## Common problems and how to fix them

| Problem | Symptom | How to fix it? |
|---|---|---|
| Map too coarse, small object not visible | A blurry blob covering the whole object | Try an earlier layer or use Layer-CAM; produce a multi-scale map (average of different layers); for detail look at Guided Grad-CAM but remember its sanity-check result |
| Map empty or the same everywhere | Zero after ReLU, or a flat colour | Check that you are looking at the right class and layer; use the logit instead of the post-softmax probability (gradients approach zero when softmax saturates) |
| Several objects of the same class, only one lights up | Map focused on a single object | Try Grad-CAM++ or Score-CAM |
| Map is not on the object | Background, text or edges light up | Suspect the model first: run a counterfactual test (remove or move the region), clean the shortcut from the data set, randomize the mark with data augmentation |
| Map on the object, but the model still fails elsewhere | Maps look fine, accuracy drops at another hospital or factory | Do not rely on Grad-CAM; test on external data and run counterfactual tests for suspicious features (the shortcut in the experiment shows this) |
| Maps feel too persuasive to people | The map is reported as "the explanation" | Do not show only a few examples; add numerical measures (pointing game, deletion test, sanity check) |

**Deletion test:** remove the hottest pixels of the map one after another and see how fast the class probability drops (Petsiuk et al., 2018). If the map is faithful to the model, the probability should drop faster than when deleting in random order. This test also needs care: what replaces the deleted pixels (zero, the mean, a blurred version) changes the result, and the deleted image comes from a distribution the model never saw in training.

## Simulation

<!-- sim -->

Change the importance weights of the three filters with the sliders. Push the background filter's weight positive and watch the map spread everywhere; increase the corner filter's weight and watch the map move to the corner. Make all weights negative: the map becomes completely empty.

## In Python

The code trains a small CNN written in numpy (5×5 conv, 12 filters) with two different heads, applies Grad-CAM by computing the gradients by hand and tests four things: that Grad-CAM and CAM are proportional in the model with GAP, the pointing game hit rate of the two models, the shortcut test and the sanity check. In real projects you would use the `pytorch-grad-cam` library or `LayerGradCam` from Captum for PyTorch; they apply the same formula.

```python
import numpy as np, pandas as pd
from scipy.stats import spearmanr
pd.set_option("display.width", 130)
rng = np.random.default_rng(0)
H = 16; P = 5; K = 12                      # image size, filter size, number of filters

# 1) Fictional 16x16 images: square ring, plus or cross; the shape's position is random in every image
PLUS = np.zeros((5, 5)); PLUS[2, :] = PLUS[:, 2] = 1
RING = np.ones((5, 5)); RING[1:4, 1:4] = 0
CROSS = np.eye(5) + np.fliplr(np.eye(5)); CROSS[2, 2] = 1
SHAPES = [RING, PLUS, CROSS]; C = 3                       # class 0 = ring, 1 = plus, 2 = cross
def make_images(n, rng, mark_prob=(0.0, 0.0)):
    X = rng.normal(0, 0.3, (n, H, H)); y = rng.integers(0, C, n); box = np.zeros((n, 2), int)
    for i in range(n):
        r, c = rng.integers(3, H - 5, 2); X[i, r:r + 5, c:c + 5] += SHAPES[y[i]]; box[i] = r, c
        if rng.random() < mark_prob[min(y[i], 1)]: X[i, 0:2, 0:2] += 1.5     # a bright mark in the top-left corner
    return X, y, box

def patches(X):                             # im2col: the 5x5 patch around every pixel
    Xp = np.pad(X, ((0, 0), (2, 2), (2, 2)))
    return np.stack([Xp[:, i:i + H, j:j + H] for i in range(P) for j in range(P)], -1).reshape(len(X), H * H, P * P)

class CNN:
    """conv 5x5 (K filters) -> ReLU -> [GAP | 2x2 average pooling + flatten] -> linear layer (3 classes)"""
    def __init__(self, head, rng):
        self.head = head; self.Wc = rng.normal(0, 0.3, (P * P, K)); self.bc = np.zeros(K)
        d = K if head == "gap" else (H // 2) ** 2 * K
        self.Wd = rng.normal(0, 0.1, (d, C)); self.bd = np.zeros(C)
    def forward(self, X):
        self.pt = patches(X); self.Z = self.pt @ self.Wc + self.bc; self.A = np.maximum(self.Z, 0)   # (N, 256, K)
        if self.head == "gap": self.g = self.A.mean(1)
        else: self.g = self.A.reshape(-1, H // 2, 2, H // 2, 2, K).mean((2, 4)).reshape(len(X), -1)
        return self.g @ self.Wd + self.bd
    def dA(self, dlog):                     # carry the logit gradient back to the feature map: d(logit)/dA
        dg = dlog @ self.Wd.T
        if self.head == "gap": return np.repeat(dg[:, None, :] / (H * H), H * H, 1)
        d = dg.reshape(-1, H // 2, 1, H // 2, 1, K) / 4
        return np.broadcast_to(d, (len(dg), H // 2, 2, H // 2, 2, K)).reshape(len(dg), H * H, K)
    def fit(self, X, y, epochs=30, lr=0.3, rng=rng):
        for _ in range(epochs):
            for b in np.array_split(rng.permutation(len(X)), len(X) // 64):
                lo = self.forward(X[b]); p = np.exp(lo - lo.max(1, keepdims=True)); p /= p.sum(1, keepdims=True)
                dlog = p.copy(); dlog[np.arange(len(b)), y[b]] -= 1; dlog /= len(b)
                dZ = self.dA(dlog) * (self.Z > 0)
                self.Wd -= lr * self.g.T @ dlog; self.bd -= lr * dlog.sum(0)
                self.Wc -= lr * self.pt.reshape(-1, P * P).T @ dZ.reshape(-1, K); self.bc -= lr * dZ.sum((0, 1))
        return self
    def proba(self, X):
        lo = self.forward(X); p = np.exp(lo - lo.max(1, keepdims=True)); return p / p.sum(1, keepdims=True)

def grad_cam(m, X, c):
    m.forward(X); dlog = np.zeros((len(X), C)); dlog[:, c] = 1
    G = m.dA(dlog)                                   # d y^c / d A^k_ij
    alpha = G.mean(1)                                 # (N, K): importance of each filter = spatial mean of the gradients
    cmap = np.maximum((alpha[:, None, :] * m.A).sum(-1), 0)
    return cmap.reshape(-1, H, H), alpha

Xtr, ytr, _ = make_images(3_000, rng); Xte, yte, kte = make_images(1_000, np.random.default_rng(1))
results = []; models = {}
for head in ["gap", "flatten"]:
    m = CNN(head, np.random.default_rng(2)).fit(Xtr, ytr)
    models[head] = m
    acc = (m.proba(Xte).argmax(1) == yte).mean()
    hc, _ = grad_cam(m, Xte, 1)
    hit = [kte[i, 0] - 1 <= np.unravel_index(hc[i].argmax(), (H, H))[0] <= kte[i, 0] + 5 and kte[i, 1] - 1 <= np.unravel_index(hc[i].argmax(), (H, H))[1] <= kte[i, 1] + 5 for i in range(len(Xte)) if yte[i] == 1]
    results.append(dict(architecture=head, test_accuracy=acc, pointing_game=np.mean(hit)))
    if head == "gap":
        cam = np.maximum((m.A * m.Wd[:, 1]).sum(-1), 0).reshape(-1, H, H)       # classic CAM: sum with the class weights
        print("Grad-CAM / CAM ratio in the GAP model (should be constant, 1/256 = 0.0039):", np.round(np.nanmedian(hc[cam > 1e-6] / cam[cam > 1e-6]), 5),
              "| largest relative difference:", f"{np.max(np.abs(hc * 256 - cam)) / cam.max():.2e}")
print(pd.DataFrame(results).round(3).to_string(index=False))
fm = models["flatten"]                     # experiments below: the location-keeping model

# 2) Shortcut test: in training, 95% of pluses carry a bright mark in the top-left corner, 5% of the other classes
Xb, yb, _ = make_images(3_000, np.random.default_rng(3), (0.05, 0.95))
mb = CNN("flatten", np.random.default_rng(2)).fit(Xb, yb)
Xt2, yt2, _ = make_images(1_000, np.random.default_rng(4), (0.05, 0.95))
Xt3 = Xte.copy(); Xt3[yte == 0, 0:2, 0:2] += 1.5                             # test: put the mark on rings, not on pluses
for name, mm in [("trained on clean data", fm), ("trained on marked data", mb)]:
    hk, _ = grad_cam(mm, Xt2, 1)
    corner = hk[:, 0:3, 0:3].sum((1, 2)) / (hk.sum((1, 2)) + 1e-12)
    print(f"{name:23s}: accuracy on marked test {(mm.proba(Xt2).argmax(1) == yt2).mean():.3f} | "
          f"on mark-swapped test {(mm.proba(Xt3).argmax(1) == yte).mean():.3f} | "
          f"share of Grad-CAM mass in the corner {np.median(corner):.3f}")

# 3) Sanity check: randomizing the weights must change the map
h_before, _ = grad_cam(fm, Xte[:200], 1)
rnd = CNN("flatten", np.random.default_rng(9)); rnd.Wd = fm.Wd.copy(); rnd.bd = fm.bd.copy()   # conv layer random
h_rnd, _ = grad_cam(rnd, Xte[:200], 1)
rho = [spearmanr(a.ravel(), b.ravel())[0] for a, b in zip(h_before, h_rnd)]
rho_same = [spearmanr(a.ravel(), b.ravel())[0] for a, b in zip(h_before[:100], grad_cam(fm, Xte[:100] + rng.normal(0, 0.05, Xte[:100].shape), 1)[0])]
print(f"\nRank correlation: same model, light noise {np.nanmedian(rho_same):.3f} | conv layer randomized {np.nanmedian(rho):.3f}")

np.savez("/tmp/gcam_en.npz", X=Xte[:12], y=yte[:12], h=np.stack([grad_cam(fm, Xte[:12], c)[0] for c in range(C)]),
         hr=h_rnd[:12], ho=h_before[:12], Xr=Xte[:12], Xb=Xt2[:12], yb=yt2[:12], hb=grad_cam(mb, Xt2[:12], 1)[0], hgap=grad_cam(models["gap"], Xte[:12], 1)[0])
```

```text
Grad-CAM / CAM ratio in the GAP model (should be constant, 1/256 = 0.0039): 0.00391 | largest relative difference: 8.04e-15
architecture  test_accuracy  pointing_game
         gap          0.897          0.108
     flatten          0.985          0.991
trained on clean data  : accuracy on marked test 0.987 | on mark-swapped test 0.980 | share of Grad-CAM mass in the corner 0.073
trained on marked data : accuracy on marked test 0.987 | on mark-swapped test 0.884 | share of Grad-CAM mass in the corner 0.043

Rank correlation: same model, light noise 0.973 | conv layer randomized 0.024
```

The first line of the output confirms the theory: in the model with GAP, Grad-CAM is exactly $1/256$ of CAM. The table shows that the maps of the accurate, location-keeping model are almost always on the shape, while the maps of the GAP model do not find the shape. In the shortcut lines the marked model's accuracy drops from 0.987 to 0.884 when the mark is swapped, but the map's share in the corner does not reflect it. In the last line the map is stable against noise, and with randomized weights it no longer relates to the trained model's map.

## Test yourself

<details><summary>1. What is the weight α in Grad-CAM and why can it be negative?</summary>

$\alpha_k^c$ is the spatial mean of the gradients of the class score with respect to the $k$-th filter's map; it shows how much that filter lighting up generally increases the class score. If the filter responds to patterns of another class (for example a dog's ear for the class "cat"), lighting it up lowers the score and α is negative.
</details>

<details><summary>2. Why is ReLU applied to the resulting map?</summary>

Grad-CAM wants to show regions in favour of the class. Where the weighted sum is negative, the region lowers the score and most likely belongs to another class. Without ReLU these regions would mix into the map and spoil the localization. The price is that regions lowering the score are not shown at all.
</details>

<details><summary>3. A model ends with GAP and a single linear layer. What is the difference between Grad-CAM and CAM?</summary>

As far as the maps are concerned, none. In a model with GAP every cell's gradient is $w_k^c / Z$ and so is its mean; the Grad-CAM map is $1/Z$ times the CAM map and looks the same after scaling to 0–1. In the experiment the ratio came out exactly 1/256.
</details>

<details><summary>4. The Grad-CAM map of an X-ray model is on the lungs in most images. Can you say the model has not learned a shortcut?</summary>

No. A map can make a shortcut look small; in the experiment the marked model lost 10 points of accuracy when the mark was swapped, but the map's share in the corner was even lower than for the clean model. You need counterfactual tests for suspicious features (hospital marks, device text) and to test the model on another hospital's data.
</details>

<details><summary>5. The Grad-CAM map is 7×7 and does not cover a small object. What do you do?</summary>

Target an earlier layer with finer resolution, or try a variant with per-location weights such as Layer-CAM; combine the maps of different layers. Guided Grad-CAM can be used for pixel-level detail, but since guided backpropagation fails the sanity check, remember that the detail may belong to the image rather than the model.
</details>

<details><summary>6. In the sanity check, the map does not change at all when the weights are randomized. What do you conclude?</summary>

The method shows the image's own structure (edges, bright regions), not what the model has learned; the map cannot be used to explain the model. Grad-CAM passes this test: in the experiment the rank correlation dropped from 0.97 to 0.02.
</details>

## References

- Zhou, B., Khosla, A., Lapedriza, A., Oliva, A., Torralba, A. (2016). *Learning Deep Features for Discriminative Localization.* CVPR.
- Selvaraju, R. R. et al. (2017). *Grad-CAM: Visual Explanations from Deep Networks via Gradient-based Localization.* ICCV.
- Chattopadhay, A. et al. (2018). *Grad-CAM++: Generalized Gradient-Based Visual Explanations for Deep Convolutional Networks.* WACV.
- Wang, H. et al. (2020). *Score-CAM: Score-Weighted Visual Explanations for Convolutional Neural Networks.* CVPR Workshops.
- Adebayo, J. et al. (2018). *Sanity Checks for Saliency Maps.* NeurIPS.
- Petsiuk, V., Das, A., Saenko, K. (2018). *RISE: Randomized Input Sampling for Explanation of Black-box Models.* BMVC.
- Zech, J. R. et al. (2018). *Variable generalization performance of a deep learning model to detect pneumonia in chest radiographs.* PLOS Medicine.
- Geirhos, R. et al. (2020). *Shortcut learning in deep neural networks.* Nature Machine Intelligence.
- Molnar, C. *Interpretable Machine Learning*, chapter "Pixel Attribution (Saliency Maps)".
