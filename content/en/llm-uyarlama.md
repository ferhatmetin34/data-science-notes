## Why this topic exists

There are three ways to fit a ready-made language model to our own work. [Prompt engineering](#prompt) selects the model's behaviour with instructions and examples without touching its weights. [RAG](#rag) supplies knowledge the model lacks by handing it relevant documents at question time. **Fine-tuning** changes the weights of a pre-trained model by continuing its training on examples from our own task. The first two use the model as it is; fine-tuning changes the model itself. That makes it the most powerful route but also the most expensive and the hardest to undo.

Fine-tuning comes in several kinds. **Supervised fine-tuning (SFT)** trains the model on pairs of inputs and desired outputs; it is used to teach an instruction model a tone, an output format or a specific task. **Preference tuning** shows the model a good and a bad answer to the same question and teaches it to prefer the good one (RLHF, DPO). **Continued pretraining** keeps training the model on raw domain text (for example legal or medical text) with the pre-training objective. This page first discusses which route to choose when, then derives the memory cost of full fine-tuning, explains the mathematics of LoRA and why it works, touches on QLoRA and other parameter-efficient methods, and covers how to prepare training data and how to evaluate the results.

**In short:** fine-tuning changes a pre-trained model's weights by continuing its training on our own examples; it is a more powerful but more expensive and harder-to-undo route than prompting and RAG.

## Prompting, RAG or fine-tuning: which one when?

The key to choosing the right route is to tell apart the source of the problem. If the model lacks the necessary **knowledge** (the company's current product list, internal documents, a rule that changed yesterday), the problem is missing knowledge and the job of RAG; burying knowledge in the weights makes updates hard and does not reduce the model's tendency to make things up (hallucination). If the model has the knowledge but does not show the desired **behaviour** (a particular tone, a strict output format, a company-specific classification, a very long instruction repeated in every request), the problem is behaviour and the job of fine-tuning. If the only problem is an ambiguous instruction, a prompt is enough.

| Route | What it changes | Benefit | Cost or risk | Typical use |
|---|---|---|---|---|
| Prompt engineering | The conditioning text | Cheap, fast, reversible | A long prompt costs tokens on every request; limited control | The starting point for most tasks |
| RAG | The knowledge given to the model | Current, sourced knowledge; weights untouched | Search infrastructure; poor search means poor answers | Q&A over documents, support assistants |
| Fine-tuning (SFT, LoRA) | The weights | Consistent format and tone, short prompts, a small model doing a large model's job | Data preparation effort, training cost, forgetting, retraining at every base model change | Classification, information extraction, tone, low-latency systems |
| Preference tuning (DPO) | The weights, towards preferences | Brings answer quality and safety closer to human preference | Preference data is expensive; reward hacking | Aligning chat assistants |

The order of decisions can be summed up in this flow:

```mermaid
flowchart TD
    S["The model does not give the desired result"] --> Q1{"Is the instruction clear and measured?"}
    Q1 -- No --> P["Improve the prompt, measure on a test set"]
    Q1 -- Yes --> Q2{"Is knowledge missing?"}
    Q2 -- Yes --> R["RAG: give documents at question time"]
    Q2 -- No --> Q3{"Is behaviour, format or tone missing?"}
    Q3 -- Yes --> F["Fine-tuning: SFT, LoRA"]
    Q3 -- "Choosing the better of two answers" --> D["Preference tuning: DPO"]
```

These routes do not exclude each other. A common architecture combines a small fine-tuned model that has learned the answer format with RAG. The practical order is again to start with the cheapest: first the prompt, then RAG, fine-tuning last, measuring with the same test set at every step.

**In short:** if knowledge is missing choose RAG, if behaviour is missing choose fine-tuning, if the instruction is ambiguous choose the prompt; the routes can be combined and you start with the cheapest.

## Why is full fine-tuning expensive?

In full fine-tuning all of the model's parameters are updated. We can compute the memory need in bytes per parameter. In common mixed-precision training with the Adam optimizer, the following is kept for every parameter:

| Value kept | Format | Bytes per parameter |
|---|---|---|
| Weight | bf16 | 2 |
| Gradient | bf16 | 2 |
| Adam's first and second moment estimates ($m$, $v$) | fp32 | 8 |
| fp32 master copy of the weights | fp32 | 4 |
| Total | | 16 |

For a model with $\Phi$ parameters, full fine-tuning needs about $16\,\Phi$ bytes of memory, excluding activations. A 7-billion-parameter model needs 112 GB and a 70-billion-parameter model 1,120 GB; this is far beyond a single GPU's memory. On top of that, a full copy of the model has to be stored for every task trained.

**In short:** in mixed-precision training with Adam each parameter needs about 16 bytes of memory; this is why full fine-tuning of large models needs several GPUs and a full copy of the model per task.

## LoRA: a low-rank update

**LoRA (Low-Rank Adaptation)**, proposed by Hu et al. (2021), freezes the model's weights and adds a learnable low-rank correction to each weight matrix. Let a layer's weight matrix be $W_0 \in \mathbb{R}^{d \times k}$. Full fine-tuning turns this matrix into $W_0 + \Delta W$ and learns all $d \cdot k$ entries of $\Delta W$. LoRA instead writes $\Delta W$ as the product of two thin matrices:

$$
h = W_0 x + \Delta W x = W_0 x + \frac{\alpha}{r} B A x, \qquad B \in \mathbb{R}^{d \times r},\; A \in \mathbb{R}^{r \times k},\; r \ll \min(d, k)
$$

Terms:
- $x$: the vector entering the layer; $h$: the layer's output.
- $W_0$: the pre-trained weight matrix, frozen throughout training.
- $\Delta W = \frac{\alpha}{r} B A$: the learned correction; its rank is at most $r$.
- $B$, $A$: the two learned matrices; $A$ reduces the input to $r$ dimensions, $B$ brings it back to $d$.
- $r$: the LoRA rank; it sets how many independent directions the correction can change in.
- $\alpha$: a scaling factor; multiplying by $\alpha/r$ largely removes the need to retune the learning rate when $r$ changes.

The diagram below shows how LoRA works in one layer: the input takes two paths, the frozen weight path and the learned narrow path, and the outputs are added.

```mermaid
flowchart LR
    X["input x (k dimensions)"] --> W0["W0: frozen, d × k"]
    X --> A["A: learned, r × k (reduces to r dimensions)"]
    A --> B["B: learned, d × r (raises to d dimensions), starts at zero"]
    W0 --> P(("+"))
    B -- "× α/r" --> P
    P --> H["output h (d dimensions)"]
```

The number of learned parameters becomes $r(d + k)$ instead of $d \cdot k$. For a $4096 \times 4096$ attention matrix in a transformer layer:

| Rank, $r$ | LoRA parameters, $r(d+k)$ | Full matrix, $d k$ | Share |
|---|---|---|---|
| 1 | 8,192 | 16,777,216 | 0.049% |
| 8 | 65,536 | 16,777,216 | 0.391% |
| 64 | 524,288 | 16,777,216 | 3.125% |

At the start of training $B$ is set to zero and $A$ to small random values. Then $\Delta W = 0$ and at the first step the model is exactly the base model; training starts from the base model's behaviour and changes it gradually. By the chain rule gradients are computed only for $B$ and $A$: with $g = \partial L / \partial h$, $\partial L / \partial B = \frac{\alpha}{r}\, g\, (A x)^{\top}$ and $\partial L / \partial A = \frac{\alpha}{r}\, B^{\top} g\, x^{\top}$. Since no gradient is kept for $W_0$, Adam's moments are also stored only for the small matrices; the 16-byte cost falls only on the learned parameters, while frozen weights take 2 bytes (bf16).

After training, $W = W_0 + \frac{\alpha}{r} B A$ can be computed and merged into a single matrix. Then inference has no extra computation or latency at all. Kept unmerged, a single base model can carry different adapters of a few megabytes for different tasks, switched per request.

**In short:** LoRA freezes the weights and adds to each matrix a correction $BA$ of rank at most $r$; learned parameters drop from $dk$ to $r(d+k)$, the $B = 0$ start begins training from the base model, and at the end the correction is merged into the weights for use without extra latency.

### Why is a low rank enough?

LoRA rests on the assumption that the change needed in the weights during fine-tuning is low-rank. There are two reasons for this. Aghajanyan et al. (2021) showed that the **intrinsic dimension** a pre-trained model needs to learn a task is very small compared with its parameter count: training a model with millions of parameters in a random subspace of a few hundred dimensions can reach most of the performance of full training. Second, pre-training has already taught the model general representations; learning a task means reweighting these representations in a few directions, not building new ones.

The **Eckart–Young theorem** tells us how much is lost by a low-rank approximation: the best approximation of a matrix with rank at most $r$ is obtained by keeping the $r$ largest singular values of its singular value decomposition (SVD) and zeroing the others, and its error is set by the dropped singular values:

$$
\min_{\operatorname{rank}(M) \le r} \lVert \Delta W - M \rVert_F^2 = \sum_{i > r} \sigma_i^2
$$

Terms:
- $\Delta W$: the matrix being approximated, here the desired weight change.
- $M$: any matrix with rank at most $r$; LoRA's product $BA$ belongs to this set.
- $\lVert \cdot \rVert_F$: the Frobenius norm, the square root of the sum of squares of all entries.
- $\sigma_i$: the singular values of $\Delta W$ sorted from largest to smallest; $\sigma_i^2$ is the "energy" in that direction.

So the best LoRA can reach depends on how fast the singular values of the needed change decrease. If they decrease fast, a small $r$ captures almost all of the change.

**Worked example.** With code we generated a $64 \times 64$ matrix $\Delta W$: a matrix of true rank 4 with a little noise added. Then we did two things: computed the Eckart–Young bound for each $r$ with SVD, and measured how close LoRA actually gets by training only $B$ and $A$ with gradient descent on a frozen $W_0$.

| Rank, $r$ | Energy captured by SVD | Eckart–Young relative error | Relative error of trained LoRA |
|---|---|---|---|
| 1 | 0.4678 | 0.7295 | 0.7300 |
| 2 | 0.6802 | 0.5655 | 0.5638 |
| 4 | 0.9995 | 0.0226 | 0.0225 |
| 8 | 0.9996 | 0.0199 | 0.0198 |

The trained LoRA reached the theoretical bound at every rank. While the rank is below the true change's rank (4), the error is large; when it reaches 4, the error drops to the noise level, and going to 8 gains almost nothing. Real models show a similar picture: for many tasks $r$ between 8 and 16 is enough, but if the task needs new knowledge or skills the base model lacks, the needed change is not low-rank and LoRA falls behind full fine-tuning.

**In short:** in pre-trained models the weight change a task needs is usually low-rank; by the Eckart–Young theorem the loss of a rank-$r$ correction is the energy of the dropped singular values, and LoRA can reach that bound.

### Decisions when applying LoRA

**Which matrices?** Hu et al. reported that adding it only to attention's query and value matrices is enough; later work (QLoRA included) showed that adding it to all linear layers (attention and MLP) works better. Adding it to all layers increases the parameter count but still stays below one percent of the model.

**Rank and $\alpha$.** $r$ is chosen between 8 and 64, and $\alpha$ usually one or two times $r$. A larger rank adds expressive power but also raises the risk of overfitting on small datasets. The **learning rate** for LoRA is usually chosen about 10 times higher than for full fine-tuning, because only small matrices are trained and the $B = 0$ start keeps updates small.

**In short:** LoRA is usually applied to all linear layers, with a rank between 8 and 64 and a higher learning rate than full fine-tuning.

## QLoRA and other parameter-efficient methods

**QLoRA** (Dettmers et al., 2023) compresses the frozen base model to 4 bits (quantization) and trains LoRA adapters on top of it. The base weights are stored in a format called NF4 (4-bit NormalFloat), designed for normally distributed weights, and are unpacked to bf16 on the fly in the forward and backward passes. Gradients pass through the frozen 4-bit weights and reach only the LoRA matrices. Let us compare the memory need in bytes per parameter; here we assume the learned LoRA parameters are 0.5% of the model and we leave out activations:

| Model | Full fine-tuning, $16\Phi$ | LoRA, $2\Phi + 16 \cdot 0.005\,\Phi$ | QLoRA, $0.5\Phi + 16 \cdot 0.005\,\Phi$ |
|---|---|---|---|
| 1 billion | 16 GB | 2.1 GB | 0.6 GB |
| 7 billion | 112 GB | 14.6 GB | 4.1 GB |
| 70 billion | 1,120 GB | 145.6 GB | 40.6 GB |

QLoRA lets a 7-billion-parameter model be fine-tuned on a single consumer GPU and a 70-billion model on a single 48 or 80 GB GPU. The price is a slowdown from unpacking the weights at every step and a small accuracy loss from 4-bit compression.

Besides LoRA there are other parameter-efficient methods (PEFT, parameter-efficient fine-tuning). **Adapters** insert small learnable networks between layers; unlike LoRA they cannot be merged and add latency at inference. **Prefix tuning** and **prompt tuning** add learnable virtual token vectors to the start of each layer or of the input; they learn very few parameters but fall behind LoRA on large models and complex tasks. **DoRA** splits the weight update into magnitude and direction and learns the direction with LoRA, beating LoRA on some tasks.

**In short:** QLoRA compresses the base model to 4 bits and trains LoRA on top, cutting memory several-fold again; adapters, prefix tuning and DoRA are other parameter-efficient options.

## Preparing the training data

Data quality decides the success of fine-tuning more than anything else. The LIMA study by Zhou et al. (2023) showed that a model trained on only 1,000 carefully chosen examples could compete with models trained on much larger datasets; this supports the view that SFT teaches the model not new knowledge but the form in which to present what it already knows. These steps matter when preparing data:

1. **Format.** Examples should be prepared in the same chat template the model will see at inference; the system message, user message and expected answer sit in separate roles. Every difference between training and usage format lowers performance.
2. **Loss masking.** The loss is computed only over the answer tokens the model must produce; prompt tokens are masked. Otherwise the model also learns to imitate the user's question.
3. **Quality and diversity.** Wrong, contradictory or duplicated examples should be weeded out; the model learns mistakes too. Examples should cover the distribution of real use and hard cases.
4. **Train, validation and test split.** The validation set is kept for monitoring overfitting and the test set for final evaluation; the same or very similar examples must not land in both.
5. **Amount and epochs.** For narrow tasks such as classification or information extraction, a few hundred to a few thousand examples are often enough; training usually runs for 1 to 3 epochs, and more leads to memorisation.

**Catastrophic forgetting** is a model losing skills it had before while being trained on a new task. A model trained for long on narrow data can lose its general chat, coding or reasoning ability. Biderman et al. (2024) showed that LoRA both learns less and forgets less than full fine-tuning; this follows from LoRA's small, low-rank update. To monitor forgetting, a small set measuring the model's general abilities is added next to the test set; if needed, general-purpose examples are mixed into the training data.

**In short:** fine-tuning data is prepared in the same chat template as in use, with prompt tokens masked, using few but clean and diverse examples; training is limited to a few epochs and forgetting is monitored with a separate set measuring general abilities.

## Preference tuning: DPO

SFT teaches the model to imitate a single correct answer. In many tasks, though, there is no single correct answer, but it is easy to say which of two answers is better. Classic **RLHF** trains a reward model from these preferences and updates the model with reinforcement learning (PPO) to increase that reward; it is powerful but complex and unstable. **DPO (Direct Preference Optimization)** (Rafailov et al., 2023) trains directly on preference pairs with a classification loss, without building a reward model:

$$
\mathcal{L}_{\text{DPO}} = -\log \sigma\!\left( \beta \log \frac{\pi_\theta(y_w \mid x)}{\pi_{\text{ref}}(y_w \mid x)} - \beta \log \frac{\pi_\theta(y_l \mid x)}{\pi_{\text{ref}}(y_l \mid x)} \right)
$$

Terms:
- $x$: the prompt; $y_w$: the preferred answer; $y_l$: the dispreferred answer.
- $\pi_\theta$: the model being trained; $\pi_{\text{ref}}$: the frozen starting model (usually after SFT).
- $\log \frac{\pi_\theta}{\pi_{\text{ref}}}$: how much more probability the trained model gives an answer than the starting model.
- $\beta$: a coefficient that sets how far the model may move from the starting model; a small $\beta$ allows bigger changes.
- $\sigma$: the logistic function.

The loss shrinks as the preferred answer's probability rises relative to the starting model and the dispreferred answer's falls. This form is derived from the closed-form solution of RLHF's objective "maximise the reward but do not move too far from the starting model". DPO can also be applied together with LoRA.

**In short:** preference tuning teaches which of two answers is better rather than a single correct answer; DPO does this without a reward model, with a classification loss that raises the relative probability of the preferred answer.

## Evaluating and interpreting the result

Whether fine-tuning worked cannot be judged from the training loss alone. A falling training loss shows the model imitating the training examples; if the validation loss starts rising at some point, the model has started memorising and training should stop there. The real measure is the task metric on the held-out test set, compared with the base model and with the base model using a good prompt. A fine-tuned model justifies its training cost only if it reaches a result a good prompt cannot reach, or reaches the same result with a smaller model, a shorter prompt or lower cost. Since the comparison is made on the same questions, paired tests are used; details are on the [LLMOps](#llmops) page.

**In short:** measure the task metric and general abilities on the held-out test set, not the training loss; if the fine-tuned model is not better or cheaper than a good prompt, it is not worth the training cost.

## Where do sources disagree?

| Topic | Difference | What to do |
|---|---|---|
| Is LoRA as good as full fine-tuning? | Hu et al. (2021) and Dettmers et al. (2023) report LoRA matching full fine-tuning; Biderman et al. (2024) show LoRA falling behind in areas needing new skills such as code and maths, while forgetting less. | LoRA is enough for format and tone; with new skills or lots of data, also try full fine-tuning. |
| Does fine-tuning teach knowledge? | The LIMA study and many practitioners argue SFT teaches format, not new knowledge; Gekhman et al. (2024) find new knowledge is learned slowly through fine-tuning and can increase hallucination. Other studies show domain knowledge can be added with continued pretraining. | Prefer RAG for current or internal knowledge; consider continued pretraining separately for teaching domain language. |
| Which layers for LoRA? | The original paper suggests query and value matrices; QLoRA and later work suggest all linear layers. | Start with all linear layers; limit to query and value if memory is tight. |
| Choosing the rank | Some sources say $r = 8$ is almost always enough, others that large datasets need 64 or more. | Try a few ranks on the validation set; raise the rank as data grows. |
| RLHF and DPO | DPO spread because it is simpler and more stable; some studies (Xu et al., 2024) show well-tuned PPO can still do better. | Start with DPO in most applications; at very large scale RLHF can also be considered. |

**In short:** sources disagree on whether LoRA matches full fine-tuning, whether fine-tuning teaches knowledge, which layers and rank to use for LoRA, and the difference between DPO and RLHF.

Sources: Hu et al., "LoRA: Low-Rank Adaptation of Large Language Models" (ICLR 2022); Aghajanyan et al., "Intrinsic Dimensionality Explains the Effectiveness of Language Model Fine-Tuning" (ACL 2021); Dettmers et al., "QLoRA" (NeurIPS 2023); Zhou et al., "LIMA: Less Is More for Alignment" (2023); Biderman et al., "LoRA Learns Less and Forgets Less" (TMLR 2024); Rafailov et al., "Direct Preference Optimization" (NeurIPS 2023); Gekhman et al., "Does Fine-Tuning LLMs on New Knowledge Encourage Hallucinations?" (2024); Liu et al., "DoRA" (ICML 2024); Eckart and Young (1936); Hugging Face PEFT documentation.

## Simulation: how large should the rank be?

In the simulation you can change how low-rank the weight change needed by fine-tuning is (the decay rate of its singular values), the LoRA rank, the hidden size and the model size, and see the captured energy, the remaining error, the number of learned parameters and the memory need of the three methods.

<!-- sim -->

A few things worth trying:

- With the default settings (7 billion parameters, $d = 4096$, fast-decaying singular values) rank 8 captures 97.7% of the change's energy and learns 65,536 parameters per matrix, 0.391% of the full matrix. At rank 2 the captured energy drops to 62.6%; at rank 16 it rises to 99.7% and at rank 32 to 99.8%. Raising the rank beyond 16 gains almost nothing.
- Raising the decay rate to 40 (the task needs a many-directional, new change), rank 8 captures only 32.7% of the energy; even rank 64 stays at 95.6%. This is why LoRA falls behind full fine-tuning on tasks needing new skills.
- The memory readout for the 7-billion model is 112 GB for full fine-tuning, 14.4 GB for rank-8 LoRA and 3.9 GB for QLoRA. Most of the memory is the frozen base weights; raising the rank to 64 moves LoRA only to 17.5 GB. For the 70-billion model the figures are 1,120, 148.8 and 43.8 GB.

The memory values in the simulation differ slightly from the 0.5% share assumed in the table above, because the simulation computes the learned parameter share from the rank and hidden size ($2r/d$).

**In short:** if the needed change is low-rank, a small rank captures nearly all of it and a bigger rank gains nothing; if the change is many-directional, even large ranks are not enough. The base weights carry most of the memory load, and QLoRA shrinks it.

## With Python

The code below only verifies the numbers on the page and uses no real language model. It computes the memory table and LoRA parameter counts, finds the Eckart–Young bound with SVD, and shows that LoRA reaches this bound by training only the matrices $B$ and $A$ with gradient descent on a frozen linear layer.

```python
import numpy as np, pandas as pd

rng = np.random.default_rng(0)

# 1) Memory needed for full fine-tuning (mixed precision + Adam): bytes per parameter
bytes_ = {"weight_bf16": 2, "grad_bf16": 2, "adam_m_v_fp32": 8, "master_copy_fp32": 4}
print("bytes per parameter:", sum(bytes_.values()))
print(pd.DataFrame([{"model": f"{n}B", "full_ft_GB": n * 16, "lora_GB": round(n * 2 + n * 0.005 * 16, 1),
                     "qlora_GB": round(n * 0.5 + n * 0.005 * 16, 1)} for n in [1, 7, 70]]).to_string(index=False))

# 2) LoRA parameter count: B (d x r) and A (r x k) instead of W (d x k)
d = k = 4096
print(pd.DataFrame([{"r": r, "lora_param": r * (d + k), "full_param": d * k,
                     "share_%": round(100 * r * (d + k) / (d * k), 3)} for r in [1, 8, 64]]).to_string(index=False))

# 3) Eckart-Young: the error of the best rank-r approximation is the sum of the squares of the dropped singular values
n, true_rank = 64, 4
dW = rng.normal(size=(n, true_rank)) @ rng.normal(size=(true_rank, n)) + 0.05 * rng.normal(size=(n, n))
U, s, Vt = np.linalg.svd(dW)
total = (s**2).sum()
print(pd.DataFrame([{"r": r, "captured_energy": round((s[:r]**2).sum() / total, 4),
                     "relative_error_fro": round(np.sqrt((s[r:]**2).sum() / total), 4)} for r in [1, 2, 4, 8]]).to_string(index=False))

# 4) A small LoRA training run: W0 is frozen, only B and A are learned by gradient descent
X = rng.normal(size=(2000, n))
W0 = rng.normal(size=(n, n)) / np.sqrt(n)
Y = X @ (W0 + dW).T
def train_lora(r, steps=3000, lr=0.01):
    A = rng.normal(size=(r, n)) * 0.1; B = np.zeros((n, r))       # B = 0: at the start the model equals the base model
    for _ in range(steps):
        H = X @ A.T                                                 # (N, r)
        E = X @ W0.T + H @ B.T - Y                                  # error
        gB = E.T @ H / len(X); gA = (E @ B).T @ X / len(X)
        B -= lr * gB; A -= lr * gA
    E = X @ (W0 + B @ A).T - Y
    return np.sqrt((E**2).mean() / (Y - X @ W0.T).var())
print(pd.DataFrame([{"r": r, "relative_error_after_training": round(train_lora(r), 4)} for r in [1, 2, 4, 8]]).to_string(index=False))
```

Output:

```
bytes per parameter: 16
model  full_ft_GB  lora_GB  qlora_GB
   1B          16      2.1       0.6
   7B         112     14.6       4.1
  70B        1120    145.6      40.6
 r  lora_param  full_param  share_%
 1        8192    16777216    0.049
 8       65536    16777216    0.391
64      524288    16777216    3.125
 r  captured_energy  relative_error_fro
 1           0.4678              0.7295
 2           0.6802              0.5655
 4           0.9995              0.0226
 8           0.9996              0.0199
 r  relative_error_after_training
 1                         0.7300
 2                         0.5638
 4                         0.0225
 8                         0.0198
```

The most important lines of the output are the last two tables: the theoretical best error computed with SVD (0.7295, 0.5655, 0.0226, 0.0199) and the error of the trained LoRA (0.7300, 0.5638, 0.0225, 0.0198) are almost identical at every rank. Gradient descent, starting from $B = 0$, finds the best low-rank solution. The trained model's error at rank 2 coming out slightly below the SVD bound is because the bound uses the Frobenius norm, which counts all input directions equally, while training is measured on a finite sample.

**In short:** the code verifies that LoRA trained on a frozen layer reaches the best low-rank approximation given by the Eckart–Young theorem, and that once the rank reaches the true change's rank the error drops to the noise level.

## Common problems and how to fix them

- **Training loss falls but test results get worse.** The model is memorising the training examples. Reduce the number of epochs, stop when the validation loss starts rising, lower the rank or the learning rate, and diversify the data.
- **The fine-tuned model answers general questions worse than before.** Catastrophic forgetting is happening. Mix general-purpose examples into the training data, train for fewer epochs, use LoRA instead of full fine-tuning and monitor general abilities on a separate set.
- **The model does not learn new facts, or makes them up.** Fine-tuning teaches new knowledge slowly and unreliably. Provide current and internal knowledge with RAG; use fine-tuning for format and behaviour.
- **A model that is great in training gives odd answers in use.** The training and usage formats do not match. Prepare examples with the model's chat template, use the same system message and mask prompt tokens from the loss.
- **GPU memory is not enough.** Move from full fine-tuning to LoRA and from LoRA to QLoRA; shrink the batch size and use gradient accumulation, reduce activation memory with gradient checkpointing and shorten the sequence length.
- **LoRA results fall behind full fine-tuning.** The rank is too small or LoRA is on only a few layers. Add it to all linear layers, raise the rank, retune the learning rate; if the task truly needs new skills, try full fine-tuning.
- **The base model was updated and the adapter no longer works.** Adapters are tied to the base model they were trained on. Retrain with the new base model; for this, keep data preparation and training steps as a repeatable pipeline.

**In short:** early stopping, data diversity, monitoring forgetting with LoRA and general-purpose examples, RAG for knowledge, matching training and usage formats, QLoRA and gradient checkpointing, enough rank and a repeatable training pipeline fix the common problems in fine-tuning.

## Test yourself

<details><summary>1. A customer support assistant does not know the company's weekly-changing campaigns. Do you choose fine-tuning or RAG? Why?</summary>

RAG. What is missing is knowledge, and it changes every week; fine-tuning would need retraining at every change, does not teach new knowledge reliably and does not reduce hallucination. RAG gives the current document at question time and can show its source.
</details>

<details><summary>2. About how much memory does full mixed-precision fine-tuning with Adam need for a 13-billion-parameter model, excluding activations?</summary>

$16 \cdot 13 \cdot 10^9$ bytes, about 208 GB. Per parameter, 2 bytes of weight, 2 bytes of gradient, 8 bytes of Adam moments and 4 bytes of fp32 master copy are kept.
</details>

<details><summary>3. A rank-16 LoRA is added to a 5120 × 5120 matrix. How many parameters are learned and what share of the full matrix is that?</summary>

$16 \cdot (5120 + 5120) = 163{,}840$ parameters. The full matrix has $5120^2 = 26{,}214{,}400$ parameters; the share is about 0.625%.
</details>

<details><summary>4. Why is the B matrix initialised to zero in LoRA?</summary>

With $B = 0$, $\Delta W = BA = 0$ and at the first training step the model is identical to the base model. Training starts from the base model's behaviour and changes it gradually; a random start would damage the model at the first step. $A$ is initialised randomly, because if both were zero the gradients would also be zero and learning would never start.
</details>

<details><summary>5. The singular values of the needed change are 10, 6, 1, 0.5 and the rest are zero. What is the best relative Frobenius error of a rank-2 LoRA?</summary>

The total energy is $100 + 36 + 1 + 0.25 = 137.25$ and the dropped energy is $1.25$. The relative error is $\sqrt{1.25/137.25} \approx 0.095$, and the captured energy about 99.1%.
</details>

<details><summary>6. What happens if β is lowered in the DPO loss?</summary>

β sets how far the trained model may move from the starting model. A small β means large changes in the probability ratios affect the loss less; the model can move further from the starting model to fit the preferences. This can fit preferences more strongly but raises the risk of damaging general abilities and exploiting quirks in the preference data.
</details>
