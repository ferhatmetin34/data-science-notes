Most models so far looked at an input and gave an answer: is this email spam, will this customer leave? These are **discriminative models**; they learn $p(y \mid x)$. A **generative model** learns how the data themselves come about, the distribution $p(x)$, and can **produce new samples** from it: a photo of a face that never existed, customer transactions that look real but belong to no one, an image generated from a sentence. This page explains how the three big families work, why they work and where each is used: the **variational autoencoder** (VAE), the **generative adversarial network** (GAN) and the **diffusion model**.

They share one idea: start from a simple distribution that is easy to sample (usually standard normal noise), and have a neural network learn to turn that noise into something that looks like real data. They differ in how they learn that transformation. A VAE maximizes a lower bound on probability (the ELBO), a GAN pits two networks against each other, and a diffusion model learns, step by step, to undo the addition of noise.

**In short:** a generative model learns the distribution of the data and produces new samples; VAE, GAN and diffusion learn to turn noise into data in three different ways.

## Discriminative and generative: two views of the same data

| | Discriminative | Generative |
|---|---|---|
| What does it learn? | $p(y \mid x)$: the label given the input | $p(x)$ or $p(x, y)$: the data itself |
| What can it do? | Classification, prediction | Generating new samples, filling in missing data, density estimation, anomaly detection |
| Examples | Logistic regression, random forest | Naive Bayes, Gaussian mixture, VAE, GAN, diffusion, LLMs |
| Difficulty | Relatively easy | Learning a high-dimensional distribution is very hard |

The difficulty comes from dimension. A 64×64 colour image is 12,288 numbers; the combinations that make up "a real face" occupy a tiny, curved region of that space (a manifold). A generative model has to find that region and sample from it. The latent space idea from the [autoencoder](#autoencoder) page is the basic building block here.

**In short:** a discriminative model learns the decision boundary, a generative model learns the whole data; in high dimensions that is a far harder task.

## Variational autoencoder (VAE)

**What is it?** A VAE is an autoencoder that compresses data into a low-dimensional latent space with an **encoder**, rebuilds the data from there with a **decoder**, and forces the latent space to look like a standard normal distribution. Because of this last condition, drawing a random point from the latent space and passing it to the decoder produces a meaningful new sample.

```mermaid
flowchart LR
  X["Input x<br/>(for example an image)"] --> E["Encoder<br/>μ(x), σ(x)"]
  E --> Z["z = μ + σ·ε<br/>ε ~ N(0, 1)"]
  Z --> D["Decoder<br/>p(x | z)"]
  D --> XH["Reconstruction x̂"]
  N["Generation: z ~ N(0, 1)"] -.-> D
```

**Why does it work?** In the model, the latent variable $z$ is first drawn from the prior, $z \sim \mathcal{N}(0, I)$, then the data come from the decoder, $x \sim p_\theta(x \mid z)$. The probability of the data, $p_\theta(x) = \int p_\theta(x \mid z)\, p(z)\, dz$, cannot be computed. The variational inference from the [Bayesian ML](#bayesian-ml) page applies directly: the encoder gives an approximate posterior $q_\phi(z \mid x)$, and training maximizes this lower bound:

$$
\log p_\theta(x) \;\ge\; \text{ELBO} = \underbrace{\mathbb{E}_{q_\phi(z \mid x)}\big[\log p_\theta(x \mid z)\big]}_{\text{reconstruction}} - \underbrace{\mathrm{KL}\big(q_\phi(z \mid x) \,\|\, \mathcal{N}(0, I)\big)}_{\text{regularization}}
$$

**Terms:**
- $x$: a data sample; $z$: its latent representation (usually between 2 and a few hundred dimensions).
- $q_\phi(z \mid x) = \mathcal{N}(\mu_\phi(x), \sigma^2_\phi(x))$: the encoder; it gives a distribution, not a point, for each input.
- $p_\theta(x \mid z)$: the decoder; the probability of $x$ given $z$.
- The reconstruction term: how well the decoder rebuilds the input. With a Gaussian decoder this corresponds to minus the squared error.
- The KL term: how far each input's latent distribution is from the standard normal. It keeps the latent space regular and free of gaps.

The KL between two Gaussians has a closed form: $\mathrm{KL}(\mathcal{N}(\mu, \sigma^2) \,\|\, \mathcal{N}(0, 1)) = -\log\sigma + \frac{\sigma^2 + \mu^2}{2} - \frac12$. For the gradient to pass through the sampling of $z$, the **reparameterization trick** is used: $z = \mu + \sigma \epsilon$, $\epsilon \sim \mathcal{N}(0, 1)$.

**Worked example: the ELBO of one observation.** The observation is $x = 1.5$. The encoder gives $q(z \mid x) = \mathcal{N}(0.8,\; 0.5^2)$ and the decoder is $p(x \mid z) = \mathcal{N}(2z,\; 1)$.

| Step | Calculation | Result |
|---|---|---|
| 1 | KL: $-\log 0.5 + (0.25 + 0.64)/2 - 0.5$ | $0.693 + 0.445 - 0.5 = 0.638$ |
| 2 | Distribution of $2z$: if $z \sim \mathcal{N}(0.8,\, 0.25)$ then $2z \sim \mathcal{N}(1.6,\, 1)$ | mean 1.6, variance 1 |
| 3 | $\mathbb{E}[(x - 2z)^2] = (1.5 - 1.6)^2 + 1$ | 1.01 |
| 4 | Reconstruction: $-\frac12 \log(2\pi) - \frac12 \times 1.01$ | $-0.919 - 0.505 = -1.424$ |
| 5 | ELBO $= -1.424 - 0.638$ | $-2.062$ |

If the encoder shrinks $\sigma$, the reconstruction improves but the KL grows; if it pulls $\mu$ towards zero, the KL shrinks but the reconstruction gets worse. Training balances these two wishes.

**Interpretation, pros and cons.** A VAE's latent space is smooth and meaningful: walking between two points changes the output smoothly (interpolation), and similar samples sit close together. Training is stable, and since it gives a probability lower bound, models can be compared. Its weak point is that samples are blurry: a Gaussian decoder minimizes squared error and, when unsure, produces the average of the possible outputs. A strong decoder can also ignore the latent variable altogether (**posterior collapse**).

**In short:** a VAE maximizes the ELBO; the reconstruction term drives quality and the KL term a regular latent space; samples are somewhat blurry, but the latent space is very useful.

## Generative adversarial network (GAN)

**What is it?** A GAN has two networks. The **generator** $G$ produces fake samples from noise; the **discriminator** $D$ guesses whether a sample is real or fake. They play against each other: the generator tries to fool the discriminator, the discriminator tries not to be fooled. It resembles a race between counterfeiters and the police; both sides improve, until fake notes cannot be told from real ones.

```mermaid
flowchart LR
  Z["Noise z ~ N(0, I)"] --> G["Generator G"]
  G --> F["Fake sample G(z)"]
  R["Real data x"] --> D["Discriminator D"]
  F --> D
  D --> O["Probability of being real"]
  O -.->|"G: fool D"| G
  O -.->|"D: tell them apart"| D
```

**Why does it work?** The value function of the game is:

$$
\min_G \max_D \; V(D, G) = \mathbb{E}_{x \sim p_{\text{data}}}\big[\log D(x)\big] + \mathbb{E}_{z \sim p(z)}\big[\log(1 - D(G(z)))\big]
$$

**Terms:**
- $D(x) \in (0, 1)$: the probability the discriminator gives that $x$ is real.
- $G(z)$: the sample the generator makes from noise $z$; the distribution of its samples is called $p_g$.
- The first term grows as the discriminator gives real data high probability.
- The second term grows as the discriminator gives fake samples low probability; the generator tries to shrink it.

For a fixed generator, the best discriminator is found by differentiating pointwise and setting the derivative to zero: $D^*(x) = \frac{p_{\text{data}}(x)}{p_{\text{data}}(x) + p_g(x)}$. Substituting it back gives

$$
V(D^*, G) = -\log 4 + 2\, \mathrm{JSD}\big(p_{\text{data}} \,\|\, p_g\big)
$$

- $V(D^*, G)$: the value of the game when the discriminator is at its best; $p_{\text{data}}$: the distribution of the real data; $p_g$: the distribution the generator produces.
- $\mathrm{JSD}$: the Jensen-Shannon divergence, how different the two distributions are (0 if identical).

(Goodfellow et al., 2014). So training the generator minimizes the **Jensen-Shannon divergence** between its distribution and the real one; at the optimum $p_g = p_{\text{data}}$ and $D^* = 1/2$.

**Worked example: a shifting distribution.** Let the real data be $\mathcal{N}(0, 1)$ and the generator's distribution $\mathcal{N}(\text{shift}, 1)$:

| Shift | $V(D^*, G)$ | JSD | Upper bound $\log 2$ | Wasserstein-1 |
|---|---|---|---|---|
| 0.5 | −1.326 | 0.030 | 0.693 | 0.5 |
| 2 | −0.713 | 0.337 | 0.693 | 2 |
| 5 | −0.034 | 0.676 | 0.693 | 5 |
| 10 | 0.000 | 0.693 | 0.693 | 10 |

The table shows the best-known problem of GAN training: as the two distributions move apart, the JSD saturates at $\log 2$. Between shifts of 5 and 10 the JSD barely changes, so the generator has no gradient left telling it to "come closer" (**vanishing gradient**). The Wasserstein distance, by contrast, grows linearly with the shift and always points the way. That is why **WGAN** (Arjovsky et al., 2017) uses the Wasserstein distance instead of the JSD.

**Interpretation, pros and cons.** GANs produce sharp, realistic samples; StyleGAN's faces are an example. Generation is a single forward pass, so it is very fast. Their weak points are unstable training, sensitivity to hyperparameters and **mode collapse**: the generator latches onto a few kinds of samples that fool the discriminator and loses the variety of the data. A GAN also gives no explicit probability, so comparing models relies on indirect measures such as FID.

**In short:** a GAN minimizes the JSD by making two networks compete; its samples are sharp and generation is fast, but training is unstable and mode collapse is a risk.

## Diffusion models

**What is it?** A diffusion model defines a **forward process** that adds noise to the data step by step until it becomes pure noise, and teaches a neural network to **reverse** that process, removing a little noise at each step. Generation means starting from pure noise and applying the learned denoising steps hundreds of times. Most of today's image generation models (Stable Diffusion, DALL·E 3, Imagen) belong to this family.

```mermaid
flowchart LR
  X0["x₀<br/>real data"] -->|"add noise"| X1["x₁"] -->|"add noise"| X2["..."] -->|"add noise"| XT["x_T<br/>pure noise"]
  XT -.->|"network: remove noise"| Y2["..."] -.->|"network: remove noise"| Y1["x₁"] -.->|"network: remove noise"| Y0["x₀<br/>new sample"]
```

**Why does it work?** The forward process adds a small amount of Gaussian noise at each step and can be written in closed form:

$$
x_t = \sqrt{\bar\alpha_t}\, x_0 + \sqrt{1 - \bar\alpha_t}\, \epsilon, \qquad \epsilon \sim \mathcal{N}(0, I), \qquad \bar\alpha_t = \prod_{s=1}^{t} (1 - \beta_s)
$$

**Terms:**
- $x_0$: the real data; $x_t$: the data after $t$ noising steps.
- $\beta_s$: the variance of the noise added at step $s$ (the noise schedule); small numbers that grow step by step.
- $\bar\alpha_t$: the share of signal that remains. It goes to zero as $t$ grows, and $x_t$ becomes standard normal noise.
- $\epsilon$: the added noise; this is what the network learns to predict.

The network $\epsilon_\theta(x_t, t)$ looks at a noisy sample and learns to predict which noise was added to it. Ho et al. (2020) showed that the ELBO reduces to a very simple loss:

$$
L = \mathbb{E}_{x_0, \epsilon, t}\Big[\big\| \epsilon - \epsilon_\theta\big(\sqrt{\bar\alpha_t} x_0 + \sqrt{1 - \bar\alpha_t}\, \epsilon,\; t\big) \big\|^2\Big]
$$

This is a regression problem: pick a random sample, a random step and a random noise, and the network predicts the noise. There is no game as in a GAN, and training is stable. Noise prediction is directly linked to the **score**: $\nabla_x \log p_t(x) = -\epsilon_\theta(x, t)/\sqrt{1 - \bar\alpha_t}$. The score points in the direction where density rises fastest; the reverse process takes a small step in that direction at each step and adds a little randomness (Song et al. formulate this as a score-based generative model).

Following the forward process by hand, for two-peaked 1D data (a left peak at −2 with 70% weight, a right peak at +2 with 30%):

| Step $t$ | $\bar\alpha_t$ | Mean of $x_t$ | sd of $x_t$ | What is happening? |
|---|---|---|---|---|
| 0 | 1.000 | −0.80 | 1.86 | real data: two separate peaks |
| 50 | 0.594 | −0.62 | 1.57 | peaks shrink and move towards the centre |
| 100 | 0.127 | −0.28 | 1.15 | peaks have largely merged |
| 199 | 0.000 | −0.01 | 1.00 | pure standard normal noise |

**Interpretation, pros and cons.** Diffusion models produce samples that are both high-quality and varied; they do not have the GAN's mode collapse problem, and training is stable. They are easy to steer with conditions such as text (classifier-free guidance). Their weak point is slow generation: it takes hundreds of network passes. Samplers such as DDIM and working in a latent space (latent diffusion, as Stable Diffusion does) cut this cost substantially.

**In short:** diffusion learns to reverse the turning of data into noise; training is a simple noise-prediction regression, samples are high-quality and varied, but generation takes many steps.

<!-- sim -->

**How to read the chart:** the pink curve is the true distribution at that step, and the blue histogram shows the samples. In the forward process, as $t$ grows the two peaks first move to the centre and then turn into a single bell. In the reverse process, samples generated with 200 steps match the pink curve, and the share in the right peak comes out close to the target 0.30. Dropping the number of steps to 10 and then 3 blurs the peaks: the bigger the steps, the worse the approximation at each step.

## Comparing the three methods

| | VAE | GAN | Diffusion |
|---|---|---|---|
| Idea | Compress and rebuild, regularize the latent space | Two networks competing | Reverse the addition of noise |
| Training objective | ELBO | Min-max game (JSD or Wasserstein) | Noise prediction (a simplified ELBO) |
| Sample quality | Can be blurry | Sharp | Sharp and varied |
| Variety | Good | Risk of mode collapse | Very good |
| Training stability | Stable | Unstable | Stable |
| Generation speed | Fast (1 pass) | Fast (1 pass) | Slow (tens to hundreds of passes) |
| Gives a probability? | Lower bound (ELBO) | No | Lower bound |
| Typical use | Latent space analysis, anomaly detection, compression, molecule design | Face and style generation, super-resolution, image translation | Text-to-image, audio, video, image editing |

The choice depends on the question. If you need a meaningful latent space and an anomaly score, a VAE; if you need real-time generation of one kind of image, a GAN; if you need the highest quality and text guidance, diffusion. For tabular data (for example generating synthetic customer data), adaptations such as CTGAN and TVAE are used, and the privacy and distributional fit of the generated data must be checked separately.

**In short:** VAEs stand out for latent spaces, GANs for speed and sharpness, diffusion for quality and variety.

## Evaluating generated samples

Evaluating a generative model is harder than evaluating a classifier, because there is no "right answer". Common measures: **FID** (Fréchet Inception Distance) compares the feature distributions of real and generated images in a network as two Gaussians; lower is better. **Precision and recall** (Kynkäänniemi et al.) measure quality (are generated samples inside the region of real data?) and variety (is all of the real data covered?) separately; mode collapse shows up as low recall. For VAEs and diffusion, the **log-likelihood** or ELBO can also be reported. For synthetic tabular data, a practical measure is how well a model trained on the generated data performs on real data (train on synthetic, test on real).

## Where do sources differ?

| Topic | One view | Another view |
|---|---|---|
| GAN or diffusion? | Dhariwal and Nichol (2021) show that diffusion beats GANs on image quality. | Kang et al. (GigaGAN) argue that scaled-up GANs can reach similar quality with much faster generation. |
| VAE blurriness | Blurriness comes from the Gaussian decoder and squared error; stronger decoders (VQ-VAE, NVAE) fix it. | Some authors argue the problem is the KL term over-compressing the latent space, which should be balanced with weightings such as the β-VAE. |
| The theoretical frame of diffusion | Ho et al. derive it as a discrete-time latent variable model (ELBO). | Song et al. see it as a continuous-time stochastic differential equation with score matching; the two views are equivalent but lead to different samplers. |
| Trust in FID | FID is used as the standard comparison measure. | Kynkäänniemi et al. show that FID mixes quality and variety into one number and can mislead. |

## In Python

The code has three steps. The first checks the hand-computed ELBO by Monte Carlo with the reparameterization trick. The second computes the optimal discriminator and the GAN value function numerically for two Gaussians, and compares the saturation of the JSD at $\log 2$ with the Wasserstein distance. The third turns two-peaked 1D data into noise with the forward process, then generates new samples from pure noise using the true score. In a real diffusion model this score is learned by a neural network; here the distribution is known, so it is computed in closed form, which checks the algorithm itself.

```python
import numpy as np, pandas as pd
from scipy.stats import norm
pd.set_option("display.width", 200, "display.max_columns", None)

# 1) VAE: the ELBO of a single observation, Monte Carlo with reparameterization and closed-form KL
x, mu_q, sd_q, sd_dec = 1.5, 0.8, 0.5, 1.0        # encoder q(z|x) = N(0.8, 0.5²), decoder p(x|z) = N(2z, 1)
kl = np.log(1 / sd_q) + (sd_q ** 2 + mu_q ** 2) / 2 - 0.5     # KL(N(μ,σ²) || N(0,1))
eps = np.random.default_rng(0).normal(size=200_000)
z = mu_q + sd_q * eps                                          # reparameterization trick
rec = norm.logpdf(x, 2 * z, sd_dec).mean()                     # E_q[log p(x|z)]
print(f"KL = {kl:.4f} | reconstruction term = {rec:.4f} | ELBO = {rec - kl:.4f}")

# 2) GAN: the optimal discriminator and Jensen-Shannon divergence; compared with Wasserstein
g = np.linspace(-15, 25, 400_001); dx = g[1] - g[0]
p = norm.pdf(g, 0, 1)                                          # real data
rows = []
for shift in [0.5, 2, 5, 10]:
    q = norm.pdf(g, shift, 1)                                  # the generator's distribution
    D = p / (p + q + 1e-300)                                   # D*(x) = p / (p + q)
    V = np.sum(p * np.log(D + 1e-300) + q * np.log(1 - D + 1e-300)) * dx
    jsd = (V + np.log(4)) / 2                                  # V = -log 4 + 2 JSD
    rows.append({"shift": shift, "V(D*, G)": V, "JSD": jsd, "log 2": np.log(2), "Wasserstein-1": shift})
print(pd.DataFrame(rows).round(4))

# 3) Diffusion: two-peaked 1D data, forward noising and reverse sampling with the true score (DDPM)
w, m, s = np.array([0.7, 0.3]), np.array([-2.0, 2.0]), 0.3     # data: 0.7 N(-2, 0.3²) + 0.3 N(2, 0.3²)
T = 200; beta_t = np.linspace(1e-4, 0.08, T); ab = np.cumprod(1 - beta_t)
def score(xt, t):                                              # ∇ log p_t(x); p_t is a mixture in closed form
    mt, vt = np.sqrt(ab[t]) * m, ab[t] * s ** 2 + 1 - ab[t]
    comp = w * norm.pdf(xt[:, None], mt, np.sqrt(vt))
    r = comp / comp.sum(1, keepdims=True)
    return (r * (mt - xt[:, None]) / vt).sum(1)
rng = np.random.default_rng(1)
x0 = np.where(rng.random(20000) < 0.7, -2, 2) + s * rng.normal(size=20000)
print(pd.DataFrame({"step t": [0, 50, 100, 199],
                    "ᾱ_t": [1.0, ab[50], ab[100], ab[199]],
                    "x_t mean": [x0.mean()] + [(np.sqrt(ab[t]) * x0 + np.sqrt(1 - ab[t]) * rng.normal(size=20000)).mean() for t in [50, 100, 199]],
                    "x_t sd": [x0.std()] + [(np.sqrt(ab[t]) * x0 + np.sqrt(1 - ab[t]) * rng.normal(size=20000)).std() for t in [50, 100, 199]]}).round(3))
xt = rng.normal(size=20000)                                    # start from pure noise
for t in range(T - 1, -1, -1):
    xt = (xt + beta_t[t] * score(xt, t)) / np.sqrt(1 - beta_t[t])    # reverse step (mean)
    if t > 0: xt += np.sqrt(beta_t[t]) * rng.normal(size=xt.size)
right = xt > 0
print(f"generated samples: share in the right peak = {right.mean():.3f} (target 0.3) | "
      f"left peak mean {xt[~right].mean():.2f}, sd {xt[~right].std():.2f} (target -2, 0.3)")
```

Output:

```
KL = 0.6381 | reconstruction term = -1.4252 | ELBO = -2.0633
   shift  V(D*, G)     JSD   log 2  Wasserstein-1
0    0.5   -1.3257  0.0303  0.6931            0.5
1    2.0   -0.7126  0.3368  0.6931            2.0
2    5.0   -0.0344  0.6759  0.6931            5.0
3   10.0   -0.0000  0.6931  0.6931           10.0
   step t    ᾱ_t  x_t mean  x_t sd
0       0  1.000    -0.799   1.860
1      50  0.594    -0.621   1.571
2     100  0.127    -0.278   1.147
3     199  0.000    -0.014   1.005
generated samples: share in the right peak = 0.302 (target 0.3) | left peak mean -2.00, sd 0.30 (target -2, 0.3)
```

The Monte Carlo reconstruction term (−1.425) matches the −1.424 found by hand. The GAN table shows exactly what theory predicts: as the distributions move apart the JSD saturates at 0.693 ($\log 2$), while the Wasserstein distance keeps growing. In diffusion, the 200-step reverse process starts from pure noise, puts 30.2% of the samples in the right peak (target 30%), and places the left peak exactly right (mean −2.00, sd 0.30).

## Common problems and how to fix them

| Problem | Symptom | How to fix it |
|---|---|---|
| Blurry VAE samples | Details are lost, outputs look averaged | Use a stronger decoder (VQ-VAE, NVAE), a perceptual loss, or combine with diffusion (latent diffusion). |
| Posterior collapse (VAE) | The KL term drops to zero, the latent variable is unused | KL annealing (raise the KL weight slowly), free bits, weaken the decoder. |
| Mode collapse (GAN) | Generated samples all look alike | WGAN-GP, mini-batch discrimination, spectral normalization; measure variety with recall. |
| Unstable GAN training | Losses oscillate, quality goes up and down | Balance the learning rates (TTUR), spectral normalization, gradient penalty; pick the best checkpoint by FID. |
| Slow diffusion generation | One image takes seconds to minutes | Few-step sampling with DDIM or DPM-Solver, latent diffusion, distillation (consistency models). |
| Generated data copy the training data | Synthetic samples are very close to real records | Memorization tests (nearest-neighbour distance), differential privacy, deduplicate the training data. |
| Misleading evaluation | FID looks good but samples are uniform | Report precision and recall separately; add human evaluation and task-based measures. |

## Test yourself

1. What is the difference between a discriminative and a generative model? Give a banking use case for each.
2. Without the KL term in a VAE, why would a random point drawn from the latent space give a meaningless output?
3. In the worked example, if the encoder shrank $\sigma$ from 0.5 to 0.1, how would the KL and reconstruction terms change?
4. Why is the best discriminator $p_{\text{data}}/(p_{\text{data}} + p_g)$? What is $D^*$ when the generator is perfect?
5. Why does the saturation of the JSD at $\log 2$ make GAN training hard? How does WGAN fix it?
6. Why does a diffusion network predict the added noise rather than the image itself?
7. You want to generate synthetic customer data. Which model would you choose, and what would you check for privacy?
