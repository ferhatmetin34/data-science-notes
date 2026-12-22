## Why does this matter?

Data lives in three states:

| State | Example | How is it protected? |
|---|---|---|
| **At rest** | A patient table sitting on disk | Disk encryption |
| **In transit** | A file sent over the internet | HTTPS / TLS |
| **In use** | Data sitting open in memory while a model trains | **The tools in this topic** |

The first two have been solved for years. But to compute anything, data is almost always decrypted: it sits in memory as plain text. If you work in the cloud, that means the cloud company, or anyone who breaks into the server, could see it.

The three tools in this topic try to close that gap:

1. **Confidential computing (TEE):** compute inside a locked hardware room that even the server's owner cannot look into.
2. **Homomorphic encryption (HE):** compute on encrypted data without ever decrypting it.
3. **Secure multi-party computation (SMPC):** several parties compute a joint result without anyone revealing their own data.

Differential privacy asks "what can be learned about people from the result?" These three tools ask "who can see the data while it is being computed on?" The two complement each other.

## 1. Confidential computing: a locked room (TEE)

**Intuition.** You rent a flat in a building. The landlord has a key to every room. Now imagine a room with steel walls whose only key is yours; even the landlord cannot open the door. On top of that, a sign on the door guarantees exactly which work is being done inside.

A **Trusted Execution Environment (TEE)** is such a room inside the processor (also called an enclave):

- Data inside stays encrypted in memory; it is only decrypted inside the processor, at the moment of computing.
- The server's operating system, the cloud company and system administrators cannot read this memory.
- **Attestation:** the room gives the outside world hardware-signed proof that "exactly this code is running inside me". The data owner sends data only after checking this proof.

**Step-by-step example.** Two banks want to train a joint fraud model but don't want to show each other their customer data.

1. A TEE is started in the cloud, and the training code is loaded into it.
2. Through attestation, the TEE says "this is the code inside me". Both banks check that it is the code they approved.
3. Each bank encrypts its data with a key that only this TEE can open, and sends it.
4. The model is trained inside the TEE. Only the model weights come out.
5. Neither the cloud company nor the other bank ever sees the raw data.

> **In real life:** Large cloud providers rent such machines under the name "confidential VM". Some AI companies run their language models on this kind of hardware so that users' messages cannot be read by anyone, even on the server.

**The price:** the speed loss is usually small (a few percent to about twenty percent for most workloads). But you have to trust the hardware maker, and "side-channel" attacks on these rooms have been shown in the past.

## 2. Homomorphic encryption: a glovebox

**Intuition.** You give gold to a jeweller but don't want the staff to touch it. You put the gold in a locked, opaque box. The box has gloves built in: a worker can reach in and shape the gold but can't see what they're doing and can't take the gold out. Only you can open the box at the end.

**Homomorphic encryption** lets you compute on encrypted numbers:

$$\text{Dec}\big(\text{Enc}(a) \otimes \text{Enc}(b)\big) = a + b$$

In plain words: do a certain operation on two encrypted numbers, and when the result is decrypted you get the sum of the real numbers. The party doing the computation never sees a, b or the result.

**Worked example (toy Paillier).** Real keys have hundreds of digits. Here we use a tiny key: $n = 35$, $n^2 = 1225$.

- You encrypt two salaries: **a = 12** and **b = 9** (in thousands).
- Encryption also uses a random number each time. Result: $\text{Enc}(12) = 228$, $\text{Enc}(9) = 712$.
- Only 228 and 712 go to the cloud. They look nothing like 12 and 9.
- The cloud multiplies the two encrypted numbers: $228 \times 712 = 162{,}336$. It takes the remainder after dividing by 1225: **636**.
- You decrypt 636 with your secret key and get **21**. That is $12 + 9$.

The cloud did the addition but never saw either salary.

**Why does it work?** In this scheme, encrypting is like putting the number in an exponent: $\text{Enc}(a) \approx g^a$. Multiplying powers adds the exponents: $g^a \cdot g^b = g^{a+b}$. "Multiplication" in the encrypted world corresponds to "addition" in the real world.

<!-- fig:paillier -->

**Types of HE:**

| Type | What can it do? | Example use |
|---|---|---|
| **Partially homomorphic** | Only addition or only multiplication (unlimited times) | Encrypted vote counting, encrypted salary totals |
| **Somewhat homomorphic** | Both, but a limited number of times | Short computations |
| **Fully homomorphic (FHE)** | Addition and multiplication as often as needed, so any computation | Model predictions on encrypted data |

Schemes like **CKKS**, which work with decimal numbers, suit machine learning well: they give slightly approximate results, but that is fine for a model prediction.

> **In real life:** Some phone makers let the phone ask a server whether a photo shows a famous landmark, but they send the question encrypted. The server searches using the encrypted question and doesn't know which photo was asked about.

**The price:** very slow. A computation with FHE can be thousands or even millions of times slower than without encryption. Also, each operation adds a little "noise" to the ciphertext; too many multiplications and the result breaks. That's why simple models (linear models, small networks) are usually run encrypted rather than deep ones.

## 3. Secure multi-party computation: a secret split into pieces

**Intuition.** Three friends want to know their average salary, but nobody wants to say their own. The fix: each person splits their number into random pieces and gives one piece to each friend. A single piece says nothing. But the sum of all pieces equals the sum of all salaries.

This method is called **additive secret sharing**. Calculations are done on a "clock": for example one that wraps around at 1000 (mod 1000).

**Worked example.** Three hospitals want the total number of diabetic patients: A has 120, B has 85, C has 64.

Each hospital splits its number into three pieces. The first two are chosen completely at random; the third is computed so the total comes out right:

| | True count | To Server 1 | To Server 2 | To Server 3 | Check (mod 1000) |
|---|---|---|---|---|---|
| A | 120 | 517 | 303 | 300 | 517 + 303 + 300 = 1120 → **120** |
| B | 85 | 902 | 411 | 772 | 902 + 411 + 772 = 2085 → **85** |
| C | 64 | 150 | 679 | 235 | 150 + 679 + 235 = 1064 → **64** |

For A, for instance: $120 - 517 - 303 = -700$. On the clock, $-700$ is the same as $300$ (because $-700 + 1000 = 300$).

Each server adds only its own column:

- Server 1: 517 + 902 + 150 = 1569 → **569**
- Server 2: 303 + 411 + 679 = 1393 → **393**
- Server 3: 300 + 772 + 235 = 1307 → **307**

The servers share only these three totals: 569 + 393 + 307 = 1269 → **269**. Indeed, 120 + 85 + 64 = 269.

The numbers Server 1 sees, 517, 902 and 150, are completely random. It is impossible to deduce from them that A has 120 patients.

<!-- sim:sharelab -->

Addition is that easy. Multiplication and comparison ("which is bigger?") are possible too, but need more messages between the parties.

> **In real life:** In some cities, companies combined their salary data this way to measure the pay gap between women and men. No company showed its salary table to anyone, yet the city-wide pay gap was computed. Federated learning on phones also uses an SMPC method called **secure aggregation**, so the server never sees individual phones' updates.

## Which one when?

| | TEE | HE | SMPC | Federated learning | Differential privacy |
|---|---|---|---|---|---|
| **Protects what?** | Data during computation, from the server's owner | Data during computation, from whoever computes | Each party's data from the other parties | Keeps raw data on the device | Against inferring things about people from the result |
| **Who must be trusted?** | The hardware maker | Nobody (only the math) | That not all parties cheat together | The server (sees the updates) | Nobody (up to ε) |
| **Speed** | Almost normal | Very slow | Medium; lots of messaging | Normal, but with communication load | Normal |
| **Typical use** | Private model training and inference in the cloud | Encrypted prediction, encrypted statistics | Joint statistics across organizations | Training models on phones | Publishing statistics, training models |

Real systems combine them. Example: phones train the model on their own data (federated learning), updates are combined with secure aggregation (SMPC), and noise is added to the combined update (differential privacy).

## Where you meet it in ML

| Where | Which tool? |
|---|---|
| **Training on sensitive data in the cloud** | TEE (confidential VM, confidential GPU) |
| **Private inference** | HE: the customer sends data encrypted and gets an encrypted answer |
| **Joint fraud detection across banks** | SMPC or TEE |
| **Federated learning** | Secure aggregation (SMPC) |
| **Private set intersection** | SMPC: two companies find their shared customers without showing the others |
| **Language model services** | TEE so user messages can't be read even on the server |

## Problems and fixes

**1. The result alone can reveal the secret.**
- *Detect:* very few parties take part, or the result can be narrowed down to a single person.
- *Fix:* have at least three (preferably many more) parties; add differential privacy noise to the result; refuse very small groups.
- *Example:* if only hospitals A and B computed the total, the result would be 205. A subtracts its own 120 and finds that B has 85. SMPC protects data during the computation, not what the result itself says.

**2. The parties cheat together (collusion).**
- *Detect:* all servers belong to the same company or the same people.
- *Fix:* have the servers run by independent organizations.
- *Example:* in the table above, if the three servers combine their pieces, A's 517 + 303 + 300 = 120 patients come out at once.

**3. HE is too slow or the result is broken.**
- *Detect:* a prediction takes minutes instead of seconds; with many layers the result becomes meaningless.
- *Fix:* simplify the model (fewer layers, simple functions like x² instead of ReLU), run only the needed part encrypted, or switch to a TEE.
- *Example:* a linear credit score model (10 features, 10 multiplications plus additions) runs comfortably encrypted; a 50-layer image model does not.

**4. Side-channel attack on a TEE.**
- *Detect:* even without seeing inside the room, an attacker can measure how long the processor works or which memory regions it touches.
- *Fix:* follow hardware and software updates; write "constant-time" code whose run time doesn't depend on secret data; don't use a TEE as the only defense.
- *Example:* if a password check stops at the first wrong letter, an attacker can find the letters one by one by timing it.

**5. Attestation is not checked.**
- *Detect:* data is sent without checking which code the TEE runs.
- *Fix:* release the data key only after the attestation report is verified.
- *Example:* without the check, an attacker can pass off fake code that copies the data out as the "secure room".

## In Python

```python
import random

# Additive secret sharing (mod M)
M = 1000
def share(x, k=3):
    parts = [random.randrange(M) for _ in range(k - 1)]
    parts.append((x - sum(parts)) % M)
    return parts

counts = {"A": 120, "B": 85, "C": 64}
shares = {h: share(v) for h, v in counts.items()}
server_totals = [sum(shares[h][j] for h in shares) % M for j in range(3)]
print(sum(server_totals) % M)        # 269

# Paillier (additive HE): pip install phe
from phe import paillier
pub, priv = paillier.generate_paillier_keypair()
ea, eb = pub.encrypt(12_000), pub.encrypt(9_000)
print(priv.decrypt(ea + eb))         # 21000 (the cloud only computed ea + eb)
print(priv.decrypt(ea * 3))          # 36000: multiplying a ciphertext by a plain number also works

# Encrypted linear model with CKKS: pip install tenseal
import tenseal as ts
ctx = ts.context(ts.SCHEME_TYPE.CKKS, poly_modulus_degree=8192, coeff_mod_bit_sizes=[60, 40, 40, 60])
ctx.global_scale = 2**40; ctx.generate_galois_keys()
x_enc = ts.ckks_vector(ctx, [0.5, 1.2, -0.3])   # customer data, encrypted
w, b = [0.8, -0.1, 2.0], 0.4                     # model on the server
score_enc = x_enc.dot(w) + b                     # server computes an encrypted score
print(score_enc.decrypt())                       # ≈ [0.08], only the customer can decrypt
```

## Common mistakes

- **Thinking "encrypted" solves everything.** Disk encryption doesn't protect data during computation.
- **Using these tools instead of differential privacy.** Even if the computation is private, the result can leak information about people. The two solve different problems.
- **Trying to apply HE to every problem.** A TEE or SMPC is often more practical.
- **Writing your own cryptography.** The toy examples here are for understanding; real use needs tested libraries (Microsoft SEAL, OpenFHE, TenSEAL, phe, MP-SPDZ).

## Test yourself

<details><summary><b>1. We work mod 1000. The secret is 42; the first two pieces are 700 and 500. What is the third piece?</b></summary>

$42 - 700 - 500 = -1158$. Add multiples of 1000 to bring it between 0 and 999: $-1158 + 2000 = 842$. Check: $700 + 500 + 842 = 2042$ → mod 1000 = **42**.
</details>

<details><summary><b>2. A hospital wants to process patient data in the cloud but doesn't trust the cloud company. Speed matters too. Which tool fits best?</b></summary>

**A TEE (confidential computing).** The cloud company can't read the memory and the speed loss is small. HE would also protect the data but would be very slow.
</details>

<details><summary><b>3. Two companies used SMPC to compute their total number of employees: 500. Why is this not safe?</b></summary>

There are only two parties. Each company subtracts its own number from the total and finds the other's. SMPC protects data during the computation, not what the result says. More parties, or differential privacy noise on the result, are needed.
</details>
