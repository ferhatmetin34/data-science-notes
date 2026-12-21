## Why does this topic exist?

"Is Ahmet tall?" In classical logic the answer is either yes or no: if we put the line at 180 cm, someone of 181 cm is tall and someone of 179 cm isn't. But a 2 cm difference doesn't turn a person from "tall" into "not tall"; in everyday language we say "a bit tall" or "quite tall". In 1965 Lotfi Zadeh carried this intuition into mathematics: in a **fuzzy set**, an element belongs to a set to a **degree** between 0 and 1. 179 cm might belong to "tall" with degree 0.45 and 181 cm with 0.55.

**Fuzzy logic** lets us build rules on these sets written in human language, like "IF the room is warm AND humidity is high THEN run the air conditioner hard", and get a numeric decision out of them. It is a way to transfer an expert's experience directly into a controller as rules, without first turning it into a mathematical model.

> **In real life:** the trains of the Sendai subway, opened in Japan in 1987, accelerated and braked with fuzzy logic; thanks to rules drawn from drivers' experience, stops became smoother and energy use fell. In the 1990s fuzzy washing machines adjusted water and time to the amount and dirtiness of the laundry. Today fuzzy logic is still used in air conditioners, camera autofocus, ABS braking systems and some expert systems for credit assessment.

**In short:** fuzzy logic expresses concepts without sharp boundaries, like "warm", "tall" or "risky", with membership degrees between 0 and 1, and produces numeric decisions from rules written in human language.

## Crisp and fuzzy sets

In a classical (crisp) set, the membership function takes only the values 0 or 1. In a fuzzy set, the **membership function** $\mu_A(x)$ gives the degree to which $x$ belongs to set $A$ as a number between 0 and 1.

The most common shapes:

$$\text{triangle}(x; a, b, c) = \max\left(0,\ \min\left(\frac{x - a}{b - a},\ \frac{c - x}{c - b}\right)\right)$$

$$\text{trapezoid}(x; a, b, c, d) = \max\left(0,\ \min\left(\frac{x - a}{b - a},\ 1,\ \frac{d - x}{d - c}\right)\right)$$

**Terms:**
- $a$ and $c$ (triangle) or $a$ and $d$ (trapezoid): the ends of the range where membership is above zero.
- $b$ (triangle): the peak where membership is exactly 1; between $b$ and $c$ (trapezoid): the flat region where membership is 1.
- The fractions: the slopes along which membership rises and falls linearly at the edges.

A Gaussian membership function $e^{-(x - m)^2 / (2\sigma^2)}$ is also common; it is smoother but never exactly zero.

*With numbers:* the "mild" set in the simulation is $\text{triangle}(x; 18, 23, 28)$. For 27 °C, $\min((27 - 18)/5,\ (28 - 27)/5) = \min(1.8, 0.2) = 0.2$. So 27 °C is mild only a little. The same temperature belongs to the "warm" set with degree $(27 - 24)/5 = 0.6$. A value can belong to several sets at once; this is the key difference in fuzzy logic.

**Linguistic variable.** The values of the variable "temperature" are words like "cold, mild, warm, hot" rather than numbers; each word is defined by a fuzzy set. That way a rule an expert states in their own language becomes something we can compute.

**In short:** in a fuzzy set membership is a degree between 0 and 1; triangular, trapezoidal and Gaussian functions define this degree, and a value can belong to several sets at once.

## Fuzzy AND, OR, NOT

The fuzzy counterparts of classical logic operations are defined on membership degrees. The most common choice, proposed by Zadeh:

$$\mu_{A \wedge B}(x) = \min(\mu_A, \mu_B), \qquad \mu_{A \vee B}(x) = \max(\mu_A, \mu_B), \qquad \mu_{\neg A}(x) = 1 - \mu_A$$

**Terms:**
- $\wedge$ (AND): how much both conditions hold together; a chain is as strong as its weakest link.
- $\vee$ (OR): how much at least one of the conditions holds.
- $\neg$ (NOT): the degree of not belonging to the set.

*With numbers:* if the temperature belongs to "warm" with degree 0.6 and humidity to "humid" with 0.33, then "warm AND humid" is $\min(0.6, 0.33) = 0.33$ and "warm OR humid" is $\max(0.6, 0.33) = 0.6$.

Minimum isn't the only choice for AND. The **product** ($\mu_A \cdot \mu_B = 0.2$) is also common and lowers the result more when both conditions hold only partly. This family of AND operations is called **t-norms**, and the OR operations **t-conorms**.

A surprising consequence of fuzzy logic: the classical rule "something is either A or not A" doesn't hold. If $\mu_A = 0.6$, then "A AND NOT A" is $\min(0.6, 0.4) = 0.4$, not zero. A 27 °C room is warm to some degree and not warm to some degree.

**In short:** fuzzy AND is usually the minimum (or product), OR the maximum and NOT subtraction from 1; some rules of classical logic don't hold under these operations.

## Fuzzy inference: four steps

A fuzzy controller (Mamdani type) goes from numeric inputs to a numeric output in four steps. Let's compute the compressor power of the air conditioner in a room at 27 °C and 65% humidity:

**1. Fuzzification.** Each input's membership in each set is computed.
- Temperature 27 °C: cold 0, mild 0.2, warm 0.6, hot 0.
- Humidity 65%: dry 0, normal 0.5, humid 0.33.

**2. Rule evaluation.** The "firing strength" of each of the ten rules is found by combining its conditions with AND. The ones above zero:
- IF mild AND normal → low: $\min(0.2, 0.5) = 0.2$
- IF mild AND humid → medium: $\min(0.2, 0.33) = 0.2$
- IF warm AND normal → medium: $\min(0.6, 0.5) = 0.5$
- IF warm AND humid → high: $\min(0.6, 0.33) = 0.33$

**3. Aggregation.** Each rule's output set is "cut" at its firing strength, and rules leading to the same output are combined with OR (maximum). "Low" is cut at 0.2, "medium" at $\max(0.2, 0.5) = 0.5$ and "high" at 0.33; the union of these three cut shapes forms a single fuzzy output.

**4. Defuzzification.** The fuzzy output is reduced to a single number. The most common method is the **centroid**:

$$y^* = \frac{\int y\ \mu_{\text{out}}(y)\,dy}{\int \mu_{\text{out}}(y)\,dy}$$

**Terms:**
- $\mu_{\text{out}}(y)$: the height of the aggregated fuzzy output at point $y$.
- $y^*$: the balance point of the output shape; the point where you could balance this shape, cut out of cardboard, on your fingertip.

In this example the centroid comes out at **58.2%**; in the Python section we confirmed the same result both with code written from scratch and with the scikit-fuzzy library.

In **Sugeno-type** inference, a rule's output is a constant (or a linear function of the inputs) rather than a set. If the outputs get the values off 0, low 30, medium 55, high 80, the result is the average weighted by firing strengths:

$$y^* = \frac{0.2 \times 30 + 0.2 \times 55 + 0.5 \times 55 + 0.33 \times 80}{0.2 + 0.2 + 0.5 + 0.33} = \frac{71.2}{1.23} \approx 57.7$$

The two methods give nearly the same result for this input.

**In short:** fuzzy inference fuzzifies the inputs, evaluates the rules with AND, aggregates the outputs and reduces the result to a single number with the centroid or a weighted average.

## Simulation: an air conditioning controller

<!-- sim -->

**How to read the chart:** the two top charts are the membership functions for temperature and humidity; the dashed vertical line is the current input, and the coloured dots with their numbers are the input's membership degree in each set. The table shows each of the ten rules and its firing strength (bar); rules that don't fire at all are faded. In the bottom chart the dashed lines are the five output sets; the purple area is the cut and combined fuzzy output and the red line the defuzzified result. If Sugeno is selected, vertical bars showing the weight of each output constant are drawn instead of the purple area. The heat map at the very bottom is the **control surface**: the power the controller gives for each temperature and humidity (purple 0%, yellow 100%).

Three things stand out in the simulation:

- **Smoothness.** The control surface is continuous. A sharp rule like "switch on above 26 °C, off below" makes the unit switch on and off all the time (oscillation); the fuzzy controller changes the power gradually.
- **The centroid can't reach the ends.** At 20 °C and 30% humidity the only output firing is "off", yet the result is 7.7%, not 0%; in the hottest, most humid corner it is 95.1%, not 100%. That's because the centroid of a triangle can't be at its edge. The fix: define the end sets as shoulders (trapezoids) reaching beyond the range, or use Sugeno constants at the ends (with Sugeno the result at 20 °C and 30% humidity is exactly 0%).
- **The mean of maxima is stepped.** Because this method looks only at the highest region, the output can jump along with the input; steps appear on the surface. For control, the centroid or Sugeno is a better fit.

**In short:** a fuzzy controller produces a smooth control surface; details like the centroid not reaching the ends are fixed by how the sets are designed.

## Mamdani or Sugeno?

| | Mamdani | Sugeno (Takagi-Sugeno-Kang) |
|---|---|---|
| Rule output | A fuzzy set ("power medium") | A constant or a linear function of the inputs |
| Defuzzification | Centroid etc. (numeric integral) | Weighted average (one line) |
| Interpretability | Very high; rules entirely in human language | A little lower; outputs are numbers |
| Speed | Slower | Very fast |
| Learning from data | Hard | Easy; coefficients are optimized with methods like ANFIS |

Mamdani is preferred when passing on and explaining expert knowledge as it is matters, Sugeno when speed or tuning from data matters.

**ANFIS** (adaptive neuro-fuzzy inference system, Jang 1993) writes a Sugeno-type fuzzy system as the layers of a neural network and learns the membership function parameters and rule outputs from data with gradient descent. The result is a model that learns from data while its rules stay readable.

**In short:** Mamdani suits readability, Sugeno speed and learning from data; ANFIS trains the parameters of Sugeno systems like a neural network.

## Are fuzziness and probability the same thing?

Both use numbers between 0 and 1, so they are often confused, but they answer different questions:

- **Probability measures uncertainty:** "Will it rain tomorrow?" The event will either happen or not; we give a probability because we don't know. When tomorrow comes, the uncertainty disappears.
- **Fuzziness measures vagueness:** "Is this room warm?" Even if we know the room's temperature exactly (27 °C), the concept "warm" isn't sharp. The vagueness doesn't go away as information grows.

An example: if the water in a bottle belongs to the set "drinkable" with degree 0.9, the water is almost entirely of drinkable quality. If the probability that it is drinkable is 0.9, then one bottle in ten could really be poisonous. The two statements lead to very different decisions.

Sources don't fully agree on this. Fuzzy logic advocates like Zadeh and Kosko argue that fuzziness is a kind of uncertainty probability can't express. Bayesian statisticians like Lindley have argued that every kind of uncertainty can only be expressed coherently with probability, and that fuzzy logic can give incoherent results in some cases. In practice the two tools serve different jobs: fuzzy logic for rule-based control and modelling concepts in human language, probability for measuring uncertainty from data and making predictions ([probability basics](#olasilik-temel)).

**In short:** probability measures lack of knowledge about whether an event will happen, fuzziness measures how vague a concept's boundary is; how the two relate is still debated in the literature.

## Fuzzy clustering: fuzzy c-means

The fuzzy set idea is also used in clustering. [K-means](#kmeans) assigns each point to exactly one cluster. **Fuzzy c-means** (Bezdek 1981) gives each point a membership degree in each cluster:

$$u_{ik} = \left( \sum_{j=1}^{c} \left( \frac{\lVert x_i - v_k \rVert}{\lVert x_i - v_j \rVert} \right)^{\frac{2}{m-1}} \right)^{-1}$$

**Terms:**
- $u_{ik}$: the membership of point $i$ in cluster $k$; a point's memberships add up to 1.
- $v_k$: the centre of cluster $k$; updated as the membership-weighted average.
- $m$: the fuzziness coefficient (usually 2); as it grows, memberships get closer to each other, and as it approaches 1 the method turns into k-means.
- $c$: the number of clusters.

In the Python section we split a coffee chain's customers into three groups by weekly visits and average basket. A typical small-basket customer got memberships (0.82, 0.15, 0.02); a customer standing between two groups got (0.19, 0.64, 0.17). K-means would put this customer firmly in the middle group. Fuzzy c-means says how much "in between" they are; in marketing, for example, this can be used to offer borderline customers the campaigns of both groups. [GMM](#gmm) makes similar soft assignments, but those are probabilities coming from a distribution model.

**In short:** fuzzy c-means gives each point a membership degree in each cluster; it represents borderline points more honestly than k-means.

## In Python

```python
import numpy as np, pandas as pd
import skfuzzy as fuzz
from skfuzzy import control as ctrl

# membership functions: trapezoid (a, b, c, d) and triangle (a, b, c) = trapezoid (a, b, b, c)
def trap(x, a, b, c, d):
    x = np.asarray(x, float)
    up = np.ones_like(x) if b == a else (x - a) / (b - a)        # rising edge
    down = np.ones_like(x) if d == c else (d - x) / (d - c)      # falling edge
    return np.clip(np.minimum(up, down), 0, 1) * ((x >= a) & (x <= d))
def tri(x, a, b, c): return trap(x, a, b, b, c)

TEMP = {'cold': (trap, 15, 15, 18, 22), 'mild': (tri, 18, 23, 28), 'warm': (tri, 24, 29, 34), 'hot': (trap, 30, 35, 40, 40)}
HUM = {'dry': (trap, 20, 20, 35, 50), 'normal': (tri, 35, 55, 75), 'humid': (trap, 60, 75, 90, 90)}
POWER = {'off': (tri, 0, 0, 20), 'low': (tri, 10, 30, 50), 'medium': (tri, 35, 55, 75), 'high': (tri, 60, 80, 100), 'max': (tri, 85, 100, 100)}
RULES = [('cold', None, 'off'), ('mild', 'dry', 'off'), ('mild', 'normal', 'low'), ('mild', 'humid', 'medium'),
         ('warm', 'dry', 'low'), ('warm', 'normal', 'medium'), ('warm', 'humid', 'high'),
         ('hot', 'dry', 'high'), ('hot', 'normal', 'high'), ('hot', 'humid', 'max')]
mu = lambda spec, x: float(spec[0](x, *spec[1:])) if np.ndim(x) == 0 else spec[0](x, *spec[1:])
y = np.linspace(0, 100, 1001)

def mamdani(t, h, verbose=False):
    agg = np.zeros_like(y); fired = []
    for tt, hh, out in RULES:
        w = mu(TEMP[tt], t) if hh is None else min(mu(TEMP[tt], t), mu(HUM[hh], h))   # AND = min
        if w > 0: fired.append((tt, hh, out, round(float(w), 3)))
        agg = np.maximum(agg, np.minimum(w, mu(POWER[out], y)))                       # cut and combine (max)
    if verbose: print('rules that fire:', fired)
    return (agg * y).sum() / agg.sum()                                                 # centroid

# 1) hand example: 27 °C, 65% humidity
print('temperature memberships:', {k: round(float(mu(s, 27)), 3) for k, s in TEMP.items()})
print('humidity memberships:', {k: round(float(mu(s, 65)), 3) for k, s in HUM.items()})
print(f'Mamdani (centroid) compressor power: {mamdani(27, 65, verbose=True):.1f}%')
CONST = {'off': 0, 'low': 30, 'medium': 55, 'high': 80, 'max': 100}                    # Sugeno: each output is a constant
w = [(mu(TEMP[a], 27) if b is None else min(mu(TEMP[a], 27), mu(HUM[b], 65)), CONST[o]) for a, b, o in RULES]
print(f'Sugeno (weighted average) power: {sum(a * c for a, c in w) / sum(a for a, c in w):.1f}%')

# 2) the same system with scikit-fuzzy (cross-check)
temp = ctrl.Antecedent(np.arange(15, 40.01, 0.1), 'temp'); hum = ctrl.Antecedent(np.arange(20, 90.01, 0.1), 'hum')
power = ctrl.Consequent(y, 'power')
for var, sets in ((temp, TEMP), (hum, HUM), (power, POWER)):
    for name, (f, *p) in sets.items(): var[name] = (fuzz.trimf if f is tri else fuzz.trapmf)(var.universe, p)
rules = [ctrl.Rule(temp[a] if b is None else temp[a] & hum[b], power[o]) for a, b, o in RULES]
sim = ctrl.ControlSystemSimulation(ctrl.ControlSystem(rules)); sim.input['temp'] = 27; sim.input['hum'] = 65; sim.compute()
print(f'scikit-fuzzy: {sim.output["power"]:.1f}%')

# 3) control surface: when the inputs change slowly, so does the output
grid = pd.DataFrame([[round(mamdani(t, h)) for t in (20, 24, 27, 30, 33, 36)] for h in (30, 50, 65, 80)],
                    index=['30% hum', '50% hum', '65% hum', '80% hum'], columns=['20°C', '24°C', '27°C', '30°C', '33°C', '36°C'])
print(grid)

# 4) fuzzy c-means: a coffee chain's customers (weekly visits, average basket in TL)
rng = np.random.default_rng(3)
X = np.vstack([rng.normal(c, s, (60, 2)) for c, s in [((1, 60), (0.4, 12)), ((4, 90), (0.6, 15)), ((6, 220), (0.8, 25))]])
X = np.vstack([X, [[3.2, 150]]])                                     # a customer between two groups
Z = (X - X.mean(0)) / X.std(0)
cntr, U, *_ = fuzz.cluster.cmeans(Z.T, c=3, m=2, error=1e-6, maxiter=500, seed=0)
order = np.argsort(cntr[:, 1]); U = U[order]                         # order the clusters by basket size
print('memberships of the in-between customer (small, medium, large basket):', U[:, -1].round(2))
print('memberships of a typical small-basket customer:', U[:, 0].round(2))
```

Output:

```
temperature memberships: {'cold': 0.0, 'mild': 0.2, 'warm': 0.6, 'hot': 0.0}
humidity memberships: {'dry': 0.0, 'normal': 0.5, 'humid': 0.333}
rules that fire: [('mild', 'normal', 'low', 0.2), ('mild', 'humid', 'medium', 0.2), ('warm', 'normal', 'medium', 0.5), ('warm', 'humid', 'high', 0.333)]
Mamdani (centroid) compressor power: 58.2%
Sugeno (weighted average) power: 57.7%
scikit-fuzzy: 58.2%
         20°C  24°C  27°C  30°C  33°C  36°C
30% hum     8     7    27    30    65    80
50% hum    22    30    48    55    73    80
65% hum    33    40    58    65    74    81
80% hum    38    55    73    80    86    95
memberships of the in-between customer (small, medium, large basket): [0.19 0.64 0.17]
memberships of a typical small-basket customer: [0.82 0.15 0.02]
```

The key points of the code: every number of the hand example (memberships, firing rules, 58.2% and 57.7%) is checked by the code, and scikit-fuzzy computes the same system with the same result. Two details show up in the control surface table. First, even at 20 °C the power isn't 0%, because the centroid can't reach the ends. Second, at 30% humidity, going from 20 °C to 24 °C the power drops very slightly, from 8% to 7%. This is a small wobble of the centroid in the region where two rules hand over to each other. In a real controller you should always plot the surface and check such details.

## Common problems and how to fix them

**The number of rules explodes.** If each of 3 inputs is split into 5 sets, $5^3 = 125$ rules are needed; with 6 inputs, 15,625. *Fix:* fewer inputs, hierarchical fuzzy systems (feeding the output of small systems into another system), extracting rules from data (ANFIS, fuzzy decision trees).

**The controller can't reach the ends.** The centroid stays in the middle of the outermost sets. *Fix:* define the end sets with shoulders reaching beyond the range, or use singleton outputs or Sugeno constants at the ends.

**The output is stepped or jittery.** Methods like the mean of maxima produce sudden jumps. *Fix:* the centroid or Sugeno; make sure the sets overlap enough (neighbouring sets usually cross around 0.5).

**Who decides the membership functions?** Asking an expert can be subjective and inconsistent. *Fix:* take the expert's view as a starting point, then tune from data (ANFIS, parameter optimization with a genetic algorithm); compare the views of different experts.

**There are gaps between the rules.** For some input combinations no rule fires and the output is undefined. *Fix:* overlapping sets that fully cover the input space; plot the control surface and look for empty regions; add a default rule.

**Trying to model uncertainty with fuzzy logic.** If you need a prediction or risk model learned from data, fuzzy rules don't replace a statistical model. *Fix:* probability and statistical models for uncertainty, fuzzy logic for encoding expert rules explicitly; methods that combine the two (feeding features derived from fuzzy rules into a model).

**In short:** the problems of fuzzy systems are rule explosion, not reaching the ends, stepped outputs, subjective membership functions and uncovered regions; the remedies are well-designed sets, Sugeno, tuning from data and inspecting the control surface.

## Test yourself

<details><summary>1. The set "high price" is trapezoid(x; 100, 150, 300, 300). What is the membership of a product costing 120 TL? And 200 TL?</summary>

120 TL: $(120 - 100)/(150 - 100) = 0.4$. 200 TL: in the flat region, membership 1.
</details>

<details><summary>2. μ_A = 0.7 and μ_B = 0.4. What are A AND B (with minimum and with product), A OR B and NOT A?</summary>

Minimum: 0.4; product: 0.28. OR (maximum): 0.7. NOT A: 0.3.
</details>

<details><summary>3. Two rules fired: the one with strength 0.6 says the output is 40, the one with strength 0.2 says 90 (Sugeno). What is the result?</summary>

$(0.6 \times 40 + 0.2 \times 90)/(0.6 + 0.2) = (24 + 18)/0.8 = 52.5$.
</details>

<details><summary>4. A patient's membership in the set "feverish" is 0.8. Does that mean the probability that the patient has a fever is 80%?</summary>

No. Membership 0.8 says the patient's measured temperature (say 37.8 °C) largely fits the concept "feverish"; the temperature is known, so there is no uncertainty, the concept is vague. Probability measures uncertainty about something unknown.
</details>

<details><summary>5. In a fuzzy system with 4 inputs, each split into 5 sets, how many rules does a complete rule base have? How would you ease this problem?</summary>

$5^4 = 625$ rules. Fewer inputs, hierarchical systems, writing rules only for the important combinations, or learning the rules from data (ANFIS) ease the problem.
</details>

<details><summary>6. What happens if the fuzziness coefficient m in fuzzy c-means is chosen very large?</summary>

The memberships get very close to each other; as $m \to \infty$ every point's membership in every cluster goes to $1/c$ and the clusters become indistinguishable. As $m \to 1$, memberships approach 0 and 1 and the method behaves like k-means.
</details>
