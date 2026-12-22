## Why this topic?

Real decisions are always made within a limit. The budget is limited, the factory's capacity is limited, a model's weights must not exceed a certain size, a portfolio's weights must add up to 1. In the optimization topics so far we could walk freely in any direction; here there is a **constraint** and we can only move along it.

The hero of this topic is the **Lagrange multiplier** method. It gives a general way to solve constrained problems, and as a bonus it produces a number: **what would we gain if the constraint were loosened a little?** In economics that number is the shadow price, in ML it is the idea behind regularization, and in SVMs it is the heart of the model.

## A footpath on a hill

You are walking on a marked footpath on a hillside. You cannot leave the path. The question: where is the highest point on the path?

At the path's highest point, the path **touches** one of the hill's contour lines. If it did not touch, the path would be crossing a contour, so moving one way off that line would take you higher; you would not be at the highest point.

"Touching" means the two curves' **gradients lie on the same line** at that point:

$$\nabla f = \lambda \, \nabla g$$

$f$ is the height (what we want to maximize), $g(x, y) = c$ is the path (the constraint), and $\lambda$ is the ratio between the two gradients: the **Lagrange multiplier**.

<!-- sim:lagcircle -->

## The recipe: the Lagrangian

Write the problem as "maximize f subject to $g(x, y) = c$". Define a new function:

$$\mathcal{L}(x, y, \lambda) = f(x, y) - \lambda \, \big(g(x, y) - c\big)$$

- $\mathcal{L}$: the Lagrangian, the new function with the constraint built in.
- $f(x, y)$: what we want to maximize; $g(x, y) = c$: the constraint; $\lambda$: the Lagrange multiplier, a number measuring how tightly the constraint binds.

Set all partial derivatives to zero:

$$\frac{\partial \mathcal{L}}{\partial x} = 0, \quad \frac{\partial \mathcal{L}}{\partial y} = 0, \quad \frac{\partial \mathcal{L}}{\partial \lambda} = 0$$

The first two are the condition $\nabla f = \lambda \nabla g$; the third is the constraint itself. We have turned a constrained problem into finding the flat points of an unconstrained one.

**Example:** Two positive numbers add up to 10. What is the largest their product can be? $f = xy$, $g = x + y = 10$.

$$\mathcal{L} = xy - \lambda (x + y - 10)$$

$$y - \lambda = 0, \qquad x - \lambda = 0, \qquad x + y = 10 \;\Rightarrow\; x = y = 5, \; \lambda = 5, \; f = 25$$

> **In real life:** You will fence a rectangular garden with 40 metres of fencing and want the largest area. The sides are $x$ and $y$, the constraint is $2x + 2y = 40$. Same calculation: $x = y = 10$, area 100 m². The square is the rectangle with the largest area for a given perimeter. "Most volume for the same material" problems in packaging design are solved with Lagrange too.

### A three-variable example: the closest point on a plane

Which point on the plane $x + 2y + 3z = 14$ is closest to the origin? Minimize the squared distance: $f = x^2 + y^2 + z^2$.

$$\mathcal{L} = x^2 + y^2 + z^2 - \lambda (x + 2y + 3z - 14)$$

- $\partial_x$: $2x = \lambda$ → $x = \lambda / 2$
- $\partial_y$: $2y = 2\lambda$ → $y = \lambda$
- $\partial_z$: $2z = 3\lambda$ → $z = 3\lambda / 2$
- Plug into the constraint: $\lambda/2 + 2\lambda + 9\lambda/2 = 7\lambda = 14$ → $\lambda = 2$.

Solution: $(1, 2, 3)$, $f = 1 + 4 + 9 = 14$, distance $\sqrt{14} \approx 3.74$. Note that $(1, 2, 3)$ points the same way as the plane's normal vector $(1, 2, 3)$: the closest point is the foot of the line dropped from the origin **perpendicular** to the plane. Lagrange rediscovers the projection idea from linear algebra.

## What does λ tell us? The shadow price

$\lambda$ is not just a helper variable; it is one of the most valuable outputs:

$$\lambda = \frac{d f^*}{d c}$$

If you raise the constant $c$ in the constraint by 1 unit, the best value $f^*$ rises by about $\lambda$. In the example above, if the sum were 11 instead of 10, the largest product would be $5.5^2 = 30.25$; an increase of 5.25, very close to $\lambda = 5$.

**Checking the shadow price:** in the plane example, with $c$ instead of 14 on the right-hand side the solution would be $(c/14)(1, 2, 3)$ and $f^* = c^2 / 14$. Derivative: $df^*/dc = 2c/14 = 2$ (at $c = 14$). Exactly $\lambda = 2$.

### A finance example: the minimum-risk portfolio

Two investments: A's annual return has a standard deviation of 20% (variance 0.04), B's 30% (variance 0.09), with no correlation between them. All the money is split between them: $w_A + w_B = 1$. Portfolio variance is $f = 0.04\, w_A^2 + 0.09\, w_B^2$.

- $\partial_{w_A}$: $0.08\, w_A = \lambda$, $\partial_{w_B}$: $0.18\, w_B = \lambda$ → $w_A / w_B = 0.18 / 0.08 = 2.25$.
- With the constraint: $w_A = 0.692$, $w_B = 0.308$.
- Portfolio variance $0.04 \times 0.479 + 0.09 \times 0.095 = 0.0277$, standard deviation **16.6%**.

**Lower** than either investment alone (20% and 30%): the benefit of diversification. The riskier one gets less weight, but not zero. This calculation is the core of Markowitz portfolio theory.

<!-- sim:lagrange -->

> **In real life:** A factory manager asks "if I rent one more machine hour, how much will my profit rise?" The answer is the Lagrange multiplier of the machine-hour constraint: its shadow price. If an hour's rent is below the shadow price, renting makes sense. If a constraint does not bind at all (the machines are sitting idle anyway), its shadow price is zero: more of that resource gains nothing.

## Inequality constraints: a first look at the KKT conditions

Real constraints are usually inequalities, not equalities: "do not exceed the budget" ($g \le c$), "do not exceed capacity". There are two cases:

- **The constraint is not active:** the best point lies inside the boundary (you do not need to spend the whole budget). Then you solve as if there were no constraint, and $\lambda = 0$.
- **The constraint is active:** the best point lies exactly on the boundary. Then it behaves like an equality and $\lambda > 0$.

The rule that joins these two cases in one condition is **complementary slackness**: $\lambda \cdot (g - c) = 0$. Either the constraint is tight ($g = c$) or the multiplier is zero. Together with the equality conditions and $\lambda \ge 0$, these are called the **KKT (Karush-Kuhn-Tucker) conditions**. We will look at them in detail in the convex optimization topic.

> **In real life:** Someone on a diet wants the most protein with "at most 2,000 calories a day". If the protein sources are calorie-heavy, the constraint is active: they eat up to 2,000, and permission for 100 more calories means more protein ($\lambda > 0$). But if they already cover all their protein needs at 1,500 calories, the constraint is not active; loosening it changes nothing ($\lambda = 0$).

### KKT with numbers: the same problem, two different limits

Minimize $(x - 3)^2$. The unconstrained minimum is at $x = 3$.

**Case 1: $x \le 2$.** The unconstrained minimum (3) is outside the limit, so the best point sits on the boundary: $x = 2$, the constraint is **active**. $\mathcal{L} = (x-3)^2 + \lambda (x - 2)$; $\partial_x$: $2(x - 3) + \lambda = 0$, so at $x = 2$, $\lambda = 2 > 0$. Meaning: relax the limit a little, say to $x \le 2.1$, and the loss falls from 1 to $(2.1 - 3)^2 = 0.81$: by about $\lambda \times 0.1 = 0.2$.

**Case 2: $x \le 5$.** The unconstrained minimum (3) is already inside: the constraint is **inactive**, $x = 3$, $\lambda = 0$. Moving the limit a little changes nothing.

Complementary slackness covers both: in case 1 $x - 2 = 0$, in case 2 $\lambda = 0$. The product is zero either way.

### Constraint or penalty? Ridge's two faces, with numbers

A one-parameter "model": minimize $(w - 4)^2$ (unconstrained solution $w = 4$).

- **Constrained form:** $w^2 \le 4$ (that is $|w| \le 2$). The best point is on the boundary: $w = 2$. KKT: $2(w - 4) + 2\lambda w = 0$ → $-4 + 4\lambda = 0$ → $\lambda = 1$.
- **Penalized form:** minimize $(w - 4)^2 + 1 \cdot w^2$ (the penalty weight is exactly that $\lambda$). Derivative: $2(w - 4) + 2w = 0$ → $w = 2$. **The same solution.**

For each constraint limit $t$ there is a penalty weight $\lambda$ that hits it, and vice versa. You can write Ridge as "the sum of squared coefficients must not exceed $t$" or as "loss + $\lambda \sum w^2$"; scikit-learn uses the second (`alpha` = $\lambda$).

### Projected gradient descent: enforce the constraint after every step

For problems where Lagrange gives no closed form, a simple route: take an ordinary gradient step, then **push back** into the allowed region (a projection). Example: $(w - 4)^2$ with $w \le 2$, $\eta = 0.25$, from $w = 0$:
- Gradient step: $0 - 0.25 \times 2(0 - 4) = 2$. Inside the region, it stays.
- Next step: $2 - 0.25 \times 2(2 - 4) = 3$. Outside → projection: $\min(3, 2) = 2$.
- From then on it stays at 2: the constrained solution.

For non-negative weights (NMF), probability vectors (the simplex) and box constraints (each weight in [0, 1]), the projection is very cheap, which is why this is common in practice.

## Where does this show up in ML?

- **Ridge and Lasso regularization:** "Minimize the loss subject to the size of the weights $\le t$." With Lagrange this becomes "loss + $\lambda \cdot$ weight penalty". The $\lambda$ of regularization is exactly a Lagrange multiplier.
- **SVMs:** look for the boundary with the widest margin subject to "every point stays on the right side". In the solution, the points whose $\lambda$ is non-zero are the **support vectors**; the other points do not affect the model at all.
- **PCA:** "Maximize the variance subject to the direction vector having length 1." The Lagrange condition gives $\Sigma w = \lambda w$: an eigenvalue problem! The eigenvectors of an earlier topic come from here.
- **Maximum entropy, portfolio optimization, probabilities that must sum to 1** and many more.

## Python

```python
import numpy as np
import sympy as sp
from scipy.optimize import minimize

# 1) Symbolic solution: f = x*y, x + y = 10
x, y, lam = sp.symbols('x y lam', real=True)
Lg = x*y - lam*(x + y - 10)
sp.solve([sp.diff(Lg, v) for v in (x, y, lam)], (x, y, lam), dict=True)
# [{x: 5, y: 5, lam: 5}]

# 2) f = x^2 - y^2 on the circle (max 1, min -1)
Lg = x**2 - y**2 - lam*(x**2 + y**2 - 1)
sp.solve([sp.diff(Lg, v) for v in (x, y, lam)], (x, y, lam), dict=True)

# 3) Numerical solution: utility under a budget (scipy minimizes, hence -U)
a, px, py, B = 0.5, 50, 200, 1000
U = lambda z: -(z[0]**a * z[1]**(1 - a))
cons = [{'type': 'ineq', 'fun': lambda z: B - px*z[0] - py*z[1]}]   # stay within budget
res = minimize(U, x0=[1, 1], constraints=cons, bounds=[(1e-6, None)] * 2, method='SLSQP')
res.x            # ~[10, 2.5]: half the budget on coffee, half on books
```

## Common mistakes

- **Finding the unconstrained minimum and checking the constraint afterwards.** If the unconstrained solution breaks the constraint, the best constrained point usually lies on the boundary and must be computed separately.
- **Taking every point that satisfies the Lagrange condition as the solution.** The condition gives maxima, minima and saddles alike. Evaluate $f$ at all candidate points and compare (or check second-order conditions).
- **Forgetting how $\mathcal{L}$ was written when reading λ's sign.** Writing $f - \lambda g$ or $f + \lambda g$ flips λ's sign, not its meaning.
- **Not checking whether an inequality constraint is active.** If it is not active, λ must be 0; otherwise you are looking at the wrong branch.
- **Getting the constraint direction wrong in scipy.** `'ineq'` constraints mean `fun(z) >= 0`. For "do not exceed the budget" write `B - spending`, not the reverse.

## Test yourself

<details><summary><b>1. Among rectangles with a perimeter of 24 cm, which has the largest area, and what is it?</b></summary>

Maximize $xy$ subject to $2x + 2y = 24$: $x = y = 6$, area 36 cm².
</details>

<details><summary><b>2. In a problem, the λ of the budget constraint is 3. If the budget rises by 10 units, roughly how much does the best value change?</b></summary>

It rises by about $3 \cdot 10 = 30$ units. λ is the marginal effect on the best value of a 1-unit increase in the constraint's constant.
</details>

<details><summary><b>3. What is the largest value of f = x + y on the circle x² + y² = 1, and where?</b></summary>

$\nabla f = [1, 1] = \lambda [2x, 2y]$ ⇒ $x = y$. On the circle $x = y = 1/\sqrt{2}$ and the largest value is $\sqrt{2} \approx 1.414$. In the simulation, θ = 45°.
</details>

<details><summary><b>4. Minimize (x − 1)² + (y − 2)² subject to x + y ≤ 2. Is the constraint active, and what are the solution and λ?</b></summary>

The unconstrained minimum is (1, 2), and $1 + 2 = 3 > 2$: it breaks the constraint, so the constraint is active. $2(x - 1) + \lambda = 0$, $2(y - 2) + \lambda = 0$ → $x - 1 = y - 2$ → $y = x + 1$. With $x + y = 2$: $x = 0.5$, $y = 1.5$, $\lambda = 1$. The minimum value is $0.25 + 0.25 = 0.5$. $\lambda > 0$: relaxing the limit would lower the loss.
</details>
