## Why does this topic exist?

An optimization problem looks for the option, among the allowed ones, that makes an objective as small (or as large) as possible. Its general form is:

$$\min_{x}\; f_0(x) \quad \text{subject to} \quad f_i(x) \le 0,\; i = 1,\dots,m, \qquad h_j(x) = 0,\; j = 1,\dots,p$$

**Terms:**
- $x \in \mathbb{R}^n$: the decision variables, the numbers we choose (production quantities, model weights, portfolio shares).
- $f_0(x)$: the objective; a quantity such as cost, loss or risk that we want to make as small as possible.
- $f_i(x) \le 0$: inequality constraints; limits such as "stay within budget" or "do not exceed capacity" are always brought into this form.
- $h_j(x) = 0$: equality constraints, such as "production equals demand".

This general problem is often very hard: the objective may have many valleys, and an algorithm cannot tell whether the valley it found is the deepest one. But if the problem has a particular structure, namely if the objective and the constraints are **convex**, the picture changes completely. **Convex optimization** is the theory and practice of minimizing a convex function over a convex set. In this class every local optimum is also a global optimum, there are exact conditions that characterize the optimum (the KKT conditions), and every problem has a twin problem (the dual) that gives both a lower bound proving the quality of a solution and a price for every constraint. This is why convex optimization is seen as "almost a technology": once a problem is in this form, solving it is reliable and fast.

Convex problems are everywhere in data science. Linear and [logistic regression](#lojistik), [ridge and lasso](#regularization), [support vector machines](#svm), portfolio selection and the production and distribution plans solved with [linear programming](#linear-programming) all belong to this class. Training deep networks does not, so it also matters to know where the guarantees of convex theory stop. This page builds on the Lagrange multiplier idea from the [constrained optimization](#kisitli-opt) page and turns it into a full theory: convex sets and functions, why local and global optima coincide, the Lagrange dual, weak and strong duality, the KKT conditions, shadow prices, and the interior-point methods that grow out of this theory.

**In short:** convex optimization studies problems whose objective and constraints are convex; in this class a local optimum is global, there are conditions that certify optimality and a dual problem, which makes it a core tool of both machine learning and operations research.

## Convex sets

A set is called a **convex set** if it contains the whole line segment between any two of its points. Formally, a set $C$ is convex if and only if

$$x, y \in C,\; \theta \in [0, 1] \;\Rightarrow\; \theta x + (1 - \theta) y \in C$$

**Terms:**
- $x, y$: any two points of the set.
- $\theta$: the mixing weight; $\theta = 1$ gives $x$ itself, $\theta = 0$ gives $y$, and values in between trace the segment between them.
- $\theta x + (1-\theta) y$: the **convex combination** of the two points (a weighted average with non-negative weights summing to 1).

The intuition is simple: someone standing inside the set who looks at another point of the set never has to look outside it. A disc, a square, a triangle and a half-plane are convex; a crescent, a ring or two separate pieces are not.

Take an example. The area a courier may reach, at most 2 km from the hub, is the disc $\{(x, y) : x^2 + y^2 \le 4\}$, and it is convex. Now add that the courier may not enter a 1 km pedestrian zone in the centre: the area becomes the ring $\{1 \le x^2 + y^2 \le 4\}$. The points $(1.5,\, 0)$ and $(-1.5,\, 0)$ lie in the ring but their midpoint $(0,\, 0)$ does not. A single counterexample is enough to show that the ring is not convex.

The convex sets used most in optimization are the **half-space** $\{x : a^\top x \le b\}$ (one linear inequality), the **polyhedron** $\{x : Ax \le b\}$ (the intersection of many linear inequalities; the feasible region of a linear program), the **norm ball** $\{x : \lVert x - c \rVert \le r\}$ and the **cone of positive semidefinite matrices**. The most important operation that preserves convexity is **intersection**: an intersection of convex sets is always convex. That is why we can stack as many convex constraints as we like. Union destroys convexity; the trouble with the ring was exactly "inside the big disc and outside the small one", and "outside" is not convex.

**In short:** a convex set contains the segment between any two of its points; linear inequalities, norm balls and their intersections are convex, regions with holes or several pieces are not.

## Convex functions

A function is a **convex function** if the chord joining any two points on its graph never dips below the graph. For $f$ with a convex domain:

$$f\big(\theta x + (1 - \theta) y\big) \le \theta f(x) + (1 - \theta) f(y), \qquad \theta \in [0, 1]$$

**Terms:**
- Left side: the value of the function at a mixture of the two points.
- Right side: the same mixture of the two function values, that is, the height of the chord.
- The inequality is also known as **Jensen's inequality**; in the language of probability it reads $f(\mathbb{E}[X]) \le \mathbb{E}[f(X)]$.

If the inequality goes the other way the function is **concave**; $f$ is concave exactly when $-f$ is convex. Let us try numbers: for $f(x) = x^2$, $x = 2$, $y = 6$ and $\theta = 0.5$ the left side is $f(4) = 16$ and the right side is $(4 + 36)/2 = 20$; since $16 \le 20$ the chord lies above the graph.

Checking the definition for every pair of points is impractical; for differentiable functions there are two equivalent tests. The **first-order condition** says that the tangent plane stays below the function everywhere:

$$f(y) \ge f(x) + \nabla f(x)^\top (y - x) \quad \text{for all } x, y$$

**Terms:**
- $\nabla f(x)$: the gradient at $x$, the vector of partial derivatives.
- $f(x) + \nabla f(x)^\top (y - x)$: the height at $y$ of the tangent drawn at $x$ (the first-order Taylor approximation).

This condition may be the most important sentence in convex optimization: local information at a single point (the gradient) gives a **global** lower bound on the function. If $\nabla f(x^*) = 0$ the right side equals $f(x^*)$ for every $y$, so $f(y) \ge f(x^*)$: a point with zero gradient is a global minimum.

The **second-order condition** says that, for twice differentiable functions, the Hessian is positive semidefinite everywhere: $\nabla^2 f(x) \succeq 0$. The function never curves downward in any direction; all eigenvalues of the Hessian are zero or positive. Let us check two functions:

- For $f(x, y) = x^2 + xy + y^2$ the Hessian is $\begin{pmatrix} 2 & 1 \\ 1 & 2 \end{pmatrix}$ with eigenvalues 1 and 3. Both are positive, so the function is convex (in fact strictly convex).
- For $g(x, y) = x^2 + 3xy + y^2$ the Hessian is $\begin{pmatrix} 2 & 3 \\ 3 & 2 \end{pmatrix}$ with eigenvalues $-1$ and 5. The negative eigenvalue belongs to the direction $(1, -1)$; indeed $g(t, -t) = t^2 - 3t^2 + t^2 = -t^2$ is a downward parabola along that line. The function is a saddle, not convex.

In practice, instead of checking convexity case by case, large functions are built from small ones with operations that preserve convexity. Non-negative weighted sums, composition with an affine map ($f(Ax + b)$) and the pointwise maximum of convex functions ($\max\{f_1, f_2\}$) all preserve it. These rules immediately show that the following are convex: every norm $\lVert x \rVert$, the quadratic form $x^\top Q x$ (when $Q \succeq 0$), $\log\!\big(\sum_k e^{x_k}\big)$ (log-sum-exp, the function behind softmax), the hinge loss $\max(0, 1 - y\, w^\top x)$ and the logistic loss $\log(1 + e^{-y\, w^\top x})$. The **disciplined convex programming (DCP)** rules of libraries such as cvxpy are exactly an automated version of these composition rules.

**In short:** the chords of a convex function lie above its graph and its tangents below; for a differentiable function the tangent condition or a positive semidefinite Hessian proves convexity, and large convex functions are built from small pieces with convexity-preserving operations.

## Why is a local optimum global?

The result that makes convex optimization special is this: in a convex problem every local minimum is also a global minimum. The proof is short and shows clearly why convexity is so powerful.

Let $x$ be a local minimum: within a small enough neighbourhood of $x$ there is no better feasible point. Suppose there is a feasible point $y$ far away with $f(y) < f(x)$. Since the feasible set is convex, the points $z = \theta y + (1 - \theta) x$ between $x$ and $y$ are also feasible, and by choosing $\theta$ very small we can bring $z$ as close to $x$ as we like. Since the function is convex,

$$f(z) \le \theta f(y) + (1 - \theta) f(x) < \theta f(x) + (1 - \theta) f(x) = f(x)$$

so we have found a better point right next to $x$. This contradicts $x$ being a local minimum, so no such $y$ exists.

Both legs of the proof are needed. If the feasible set is not convex, $z$ may fall outside it (like the segment through the centre of the ring). If the function is not convex, the chord inequality fails and there can be a hill between two valleys. That is why [gradient descent](#turev-gradyan) with a suitable step always reaches the global optimum of a convex loss, while in deep networks it only guarantees a local optimum or a saddle point.

The geometric condition for optimality in a constrained problem follows from the same idea: $x^*$ is optimal if and only if $\nabla f_0(x^*)^\top (y - x^*) \ge 0$ for every feasible $y$. In words: from the optimum, no direction that points into the feasible set makes the objective start to decrease. Without constraints this reduces to $\nabla f_0(x^*) = 0$.

**In short:** in a convex set the path between two points stays inside the set and a convex function stays below the chord along that path; together these give "if nothing nearby is better, nothing anywhere is better".

## Classes of convex problems

A **convex optimization problem** in standard form has convex $f_0$ and $f_1, \dots, f_m$, and linear equality constraints ($h_j(x) = a_j^\top x - b_j$). The equalities must be linear, because the solution set of a non-linear equality (a circle, for example) is not convex.

Inside this broad class there are nested subclasses, each containing the previous one and each with fast dedicated solvers:

| Class | Form | Typical example |
|---|---|---|
| Linear programming (LP) | linear objective, linear constraints | production planning, transportation, diet problem |
| Quadratic programming (QP) | convex quadratic objective, linear constraints | Markowitz portfolio, SVM, lasso, least squares |
| Second-order cone programming (SOCP) | $\lVert A_i x + b_i \rVert \le c_i^\top x + d_i$ | robust LP with uncertain coefficients, quantile estimation |
| Semidefinite programming (SDP) | matrix variable $X \succeq 0$ | max-cut relaxation, covariance estimation |

In operations research we usually try to fit a real problem into one of these classes. An absolute-value objective with a $\max$ inside, for example, becomes a linear program with auxiliary variables; such reformulations are covered in detail on the [linear programming](#linear-programming) page. If the variables must be integers the feasible set is not convex (the set {0, 1, 2} does not contain 1.5, which lies between 0 and 2), and [integer programming](#integer-programming) takes over; even there, convex relaxations sit at the heart of the solution method.

**In short:** in a convex problem the objective and inequality constraints are convex and the equalities are linear; LP, QP, SOCP and SDP are nested subclasses that solve quickly.

## The Lagrange dual: putting a price on constraints

The intuition behind duality is easiest to grasp with a market analogy. What if a firm did not have to obey its constraints, but instead paid a fine for every unit of violation and earned the same price for every unit of slack it left? If the price is low, the firm happily breaks the constraints; if it is high enough, it obeys them of its own accord. The Lagrange dual looks for the "right" value of this price.

The **Lagrangian** of the problem adds each constraint, multiplied by its price, to the objective:

$$\mathcal{L}(x, \lambda, \nu) = f_0(x) + \sum_{i=1}^{m} \lambda_i f_i(x) + \sum_{j=1}^{p} \nu_j h_j(x)$$

**Terms:**
- $\lambda_i \ge 0$: the **Lagrange multiplier**, or price, of the $i$-th inequality. It must be non-negative; otherwise violating the constraint would be rewarded.
- $\nu_j$: the multiplier of an equality; its sign is free, because an equality can be broken in either direction.
- $\lambda_i f_i(x)$: a fine paid when the constraint is violated ($f_i > 0$), a premium earned when it is slack ($f_i < 0$).

For every choice of prices we minimize the Lagrangian over $x$ (without constraints) and obtain the **dual function**:

$$g(\lambda, \nu) = \inf_{x}\; \mathcal{L}(x, \lambda, \nu)$$

**Terms:**
- $\inf_x$: the greatest lower bound over all values of $x$ (the minimum itself when it exists).
- $g(\lambda, \nu)$: the lowest cost a decision maker could reach at these prices if they did not have to obey the constraints but paid for every violation.

The dual function has two basic properties, and both hold whether or not the problem is convex.

**First, $g$ is always concave.** For a fixed $x$, $\mathcal{L}$ is a linear function of $(\lambda, \nu)$. $g$ is the pointwise minimum of these linear functions, and a minimum of linear functions is always concave. So however complicated the original problem is, the dual problem $\max g$ is a convex problem.

**Second, $g$ is always a lower bound (weak duality).** Let $\tilde{x}$ be any feasible point and $\lambda \ge 0$. At a feasible point $f_i(\tilde{x}) \le 0$ and $h_j(\tilde{x}) = 0$, so

$$g(\lambda, \nu) \le \mathcal{L}(\tilde{x}, \lambda, \nu) = f_0(\tilde{x}) + \underbrace{\sum_i \lambda_i f_i(\tilde{x})}_{\le\, 0} + \underbrace{\sum_j \nu_j h_j(\tilde{x})}_{=\, 0} \le f_0(\tilde{x})$$

This holds for every feasible point, so it holds for the best one: $g(\lambda, \nu) \le p^*$. The **dual problem** looks for the best of these lower bounds: $d^* = \max_{\lambda \ge 0, \nu}\, g(\lambda, \nu)$. Always $d^* \le p^*$, and the difference $p^* - d^*$ is called the **duality gap**.

Let us follow every step on a tiny one-variable example: $\min x^2$ subject to $x \ge 1$, that is $f_1(x) = 1 - x \le 0$. Clearly $p^* = 1$ (at $x = 1$). The Lagrangian is $\mathcal{L} = x^2 + \lambda(1 - x)$. Setting its derivative in $x$ to zero gives $2x - \lambda = 0$, so the minimum is at $x = \lambda / 2$. Substituting,

$$g(\lambda) = \frac{\lambda^2}{4} + \lambda - \frac{\lambda^2}{2} = \lambda - \frac{\lambda^2}{4}$$

which is a downward parabola (concave). For example $g(1) = 0.75 \le 1$; weak duality holds. Its derivative $1 - \lambda/2 = 0$ puts the maximum at $\lambda^* = 2$ with $g(2) = 2 - 1 = 1$. So $d^* = p^* = 1$; the gap is zero. Moreover, at $\lambda^* = 2$ the $x$ that minimizes the Lagrangian is $x = \lambda^*/2 = 1$, exactly the original solution: the right price leads the unconstrained decision maker to the right decision on its own.

**In short:** the dual function prices the constraints and takes the unconstrained minimum; it is always concave and always below the optimal cost (weak duality), and the dual problem looks for the best of these bounds, that is, the right price of the constraints.

## Strong duality and Slater's condition

When $d^* = p^*$ we have **strong duality**. It usually fails for non-convex problems; for convex problems it usually holds, but not automatically. The most common condition that guarantees it is **Slater's condition**: if the problem is convex and there is at least one feasible point that satisfies every non-linear inequality strictly ($f_i(x) < 0$), then strong duality holds and the dual optimum is actually attained at some $\lambda^*$. For problems with linear constraints only (LP and QP), the existence of a feasible point is enough.

The reason convexity is needed can be seen geometrically. For every $x$, mark the pair "constraint value, cost" $(f_1(x), f_0(x))$ as a point in the plane. Computing the dual function at price $\lambda$ means resting a line of slope $-\lambda$ against this cloud from below and reading where it crosses the vertical axis. That height can never exceed the lowest cost among feasible points (points with $f_1 \le 0$); this is weak duality. If the cloud is convex, the supporting line can touch the lowest point of its feasible part exactly: strong duality. If the cloud has a dent (if it is not convex), the line cannot reach into the dent and a gap remains. We will see this gap in numbers in the power-plant example below.

**In short:** strong duality means the best dual value equals the optimal value of the original problem; it holds for a convex problem with a strictly feasible point (Slater), while non-convex problems generally leave a gap.

## The KKT conditions

When strong duality holds there is a tight link between the optimal $x^*$ and the optimal $(\lambda^*, \nu^*)$. Both inequalities in the weak duality chain must become equalities, and these two equalities give the **Karush-Kuhn-Tucker (KKT) conditions**:

$$
\begin{aligned}
&\text{1. Primal feasibility:} && f_i(x^*) \le 0,\quad h_j(x^*) = 0 \\
&\text{2. Dual feasibility:} && \lambda_i^* \ge 0 \\
&\text{3. Complementary slackness:} && \lambda_i^*\, f_i(x^*) = 0 \\
&\text{4. Stationarity:} && \nabla f_0(x^*) + \sum_i \lambda_i^* \nabla f_i(x^*) + \sum_j \nu_j^* \nabla h_j(x^*) = 0
\end{aligned}
$$

**Terms:**
- Primal feasibility: the solution obeys all constraints.
- Dual feasibility: the prices of the inequalities are non-negative.
- Complementary slackness: for each constraint, either the price is zero or the constraint is exactly at its limit (active). A slack constraint is a free resource and has price zero; a constraint with a positive price is used to the full.
- Stationarity: $x^*$ is an unconstrained minimum of the Lagrangian built with the optimal prices. Geometrically, minus the gradient of the objective is a non-negative combination of the gradients of the active constraints; every direction that would lower the objective runs into the wall of some constraint.

Let us see where they come from. In the chain $g(\lambda^*, \nu^*) = \inf_x \mathcal{L}(x, \lambda^*, \nu^*) \le \mathcal{L}(x^*, \lambda^*, \nu^*) \le f_0(x^*)$ strong duality makes the two ends equal, so both inequalities in the middle must be equalities. The first equality says that $x^*$ minimizes the Lagrangian; in the differentiable case this is stationarity. The second equality says $\sum_i \lambda_i^* f_i(x^*) = 0$; since every term of the sum is at most zero, each term must be zero on its own, which is complementary slackness.

In a convex problem the KKT conditions are **sufficient**: any point that satisfies them is a global optimum. If Slater's condition also holds they are **necessary**: for every optimum there exist multipliers satisfying them. In non-convex problems KKT is only a necessary condition (under a constraint qualification) and also picks up saddle points and local optima.

### Worked example: two power plants and a capacity limit

On an electricity grid two plants must meet a demand of 6 MWh. Plant 1 costs $x^2$ and the older plant 2 costs $2y^2$ (in thousands of lira). The costs are quadratic because a plant becomes less efficient as it approaches full load. First, without a capacity limit:

$$\min\; x^2 + 2y^2 \quad \text{subject to} \quad 6 - x - y \le 0,\; x \ge 0,\; y \ge 0$$

Let $\lambda$ be the multiplier of the demand constraint; since we expect $x, y > 0$, their own multipliers are zero by complementary slackness. Stationarity gives two equations: $2x - \lambda = 0$ and $4y - \lambda = 0$. This is the economists' "equal marginal cost" rule: each plant produces until the cost of one more unit ($2x$ and $4y$) equals the market price $\lambda$. With $x = \lambda/2$, $y = \lambda/4$ and the demand constraint active ($x + y = 6$), we get $3\lambda/4 = 6$, so $\lambda = 8$, $x = 4$, $y = 2$. The cost is $16 + 8 = 24$. All conditions hold: feasible, $\lambda = 8 \ge 0$, demand active, stationarity satisfied. Since the problem is convex, this point is the global optimum.

We can also compute the dual function by hand. $\mathcal{L} = x^2 + 2y^2 + \lambda(6 - x - y)$ can be minimized in $x$ and $y$ separately: $\min_x (x^2 - \lambda x) = -\lambda^2/4$ and $\min_y (2y^2 - \lambda y) = -\lambda^2/8$. Hence

$$g(\lambda) = -\frac{\lambda^2}{4} - \frac{\lambda^2}{8} + 6\lambda = -\frac{3\lambda^2}{8} + 6\lambda$$

Setting $-3\lambda/4 + 6 = 0$ gives $\lambda^* = 8$ and $g(8) = -24 + 48 = 24$: $d^* = p^* = 24$. This separation also shows the greatest practical strength of duality: once the price is given, each plant solves its own problem without knowing about the other. In large systems, **dual decomposition** uses this idea to coordinate thousands of units with a single central price signal.

Now limit plant 1 to 3 MWh: $x - 3 \le 0$, with multiplier $\mu$. The previous solution ($x = 4$) is no longer feasible; guess that the capacity constraint is active: $x = 3$, hence $y = 3$. Stationarity gives $2x - \lambda + \mu = 0$ and $4y - \lambda = 0$. The second gives $\lambda = 12$ and the first $\mu = 12 - 6 = 6$. Since $\mu = 6 \ge 0$, the guess is right (had it come out negative, we would have treated the capacity as slack and tried again). The cost is $9 + 18 = 27$. Interpretation: the price of electricity rose from 8 to 12 because the last unit is now produced by the expensive plant; the marginal cost of plant 1 ($2 \cdot 3 = 6$) stays below the price, and the gap of 6 is the **shadow price** of its capacity.

**In short:** the KKT conditions are feasibility, non-negative prices, the rule "a constraint with a positive price is active" and stationarity of the Lagrangian; in a convex problem a point satisfying them is a global optimum and the multipliers read economically as prices.

## Why are multipliers prices? Sensitivity analysis

Let us see how the optimal cost changes when we loosen a constraint a little. Write the problem as $f_i(x) \le u_i$ and denote its optimal value by $p^*(u)$. Under strong duality:

$$\frac{\partial p^*(u)}{\partial u_i}\bigg|_{u = 0} = -\lambda_i^*$$

**Terms:**
- $u_i$: how much the $i$-th constraint is loosened; positive $u_i$ loosens it, negative $u_i$ tightens it.
- $p^*(u)$: the optimal value of the perturbed problem.
- $\lambda_i^*$: how much one unit of loosening lowers the cost; the **shadow price** of the constraint.

The core of the derivation is short: weak duality also holds for the perturbed problem, so for every $u$ we have $p^*(u) \ge g(\lambda^*) - \lambda^{*\top} u = p^*(0) - \lambda^{*\top} u$. So $p^*(u)$ stays above a line of slope $-\lambda^*$ through $u = 0$ and touches it there; if it is differentiable its slope is exactly $-\lambda^*$. This lower bound is global, not just local: however much you loosen the constraint, the cost cannot fall faster than the linear estimate.

In the power-plant example, if demand rises from 6 to 7 (the constraint $6 - x - y \le 0$ tightens by one unit), we expect the cost to rise by about $\lambda = 8$. The exact calculation: the general solution is $x = 2D/3$, $y = D/3$ with cost $2D^2/3$; at $D = 7$ this is 32.67, an increase of 8.67. The linear estimate (24 + 8 = 32) falls below the true value because $p^*(D)$ is convex, its slope grows with $D$. The derivative $4D/3$ is exactly 8 at $D = 6$.

This reading is extremely valuable in operations research. The solver of a linear program (OR-Tools' GLOP, for example) also returns the dual value of every constraint, and a manager can read off "what is one more hour of machine time worth?" or "is it worth expanding the warehouse?" without solving the problem again. In machine learning, the dual variables of an [SVM](#svm) tell us which observations are support vectors: those whose multiplier is positive are the active constraints that define the boundary.

**In short:** the optimal Lagrange multiplier tells how much a small change in the right-hand side of a constraint will change the optimal cost; that is why multipliers are the shadow prices of resources.

## The duality gap of a non-convex problem

Suppose that starting plant 2 has a fixed cost: if it does not run its cost is 0, if it runs its cost is $2y^2 + s$. This on/off structure makes the problem non-convex, because the cost jumps by $s$ at $y = 0$ and the chord between two points goes below the graph.

Take $s = 10$. The original problem has two candidates: with plant 2 off, $x = 6$ and the cost is 36; with it on, the previous solution $x = 4$, $y = 2$ costs $24 + 10 = 34$. So $p^* = 34$. In the dual function the minimization over $y$ now becomes $\min\{0,\; s - \lambda^2/8\}$ (either produce nothing or produce the best amount and pay $s$):

$$g(\lambda) = -\frac{\lambda^2}{4} + \min\Big\{0,\; 10 - \frac{\lambda^2}{8}\Big\} + 6\lambda$$

For $\lambda \le \sqrt{80} \approx 8.94$ the second term is zero and $g$ is increasing; for $\lambda \ge \sqrt{80}$ we get $g = -3\lambda^2/8 + 6\lambda + 10$, which is decreasing. The maximum sits at the kink: $d^* = 6\sqrt{80} - 20 \approx 33.67$. The gap is $34 - 33.67 = 0.33$. No price can steer the market to exactly the right decision: just below 8.94 plant 2 prefers to stay off, just above it prefers to start, and in neither case does total output equal demand. This situation is studied under the name "Lagrangian relaxation": in non-convex problems the dual solves the **convex envelope** of the problem and only gives a lower bound. That bound is still valuable; in [integer programming](#integer-programming) the branch-and-bound algorithm prunes its search tree with bounds of exactly this kind.

**In short:** on/off decisions such as fixed costs make a problem non-convex; the dual still gives a valid lower bound but cannot reach the true optimum, and the gap shows that a price signal alone cannot produce the right decision.

## Algorithms: from gradients to interior-point methods

The methods used for convex problems are chosen according to the structure of the problem. For smooth unconstrained problems, [gradient descent](#turev-gradyan) and [Newton's method](#second-order) are enough; for large data sets, [stochastic gradient](#sgd) is used. With simple constraints (a box, a ball, a simplex), **projected gradient**, which projects back onto the feasible set after every step, works well. For functions without a derivative everywhere, such as the hinge loss or the L1 norm, subgradient and **proximal** methods are used (coordinate descent and ISTA for lasso, for example). Most general-purpose solvers (ECOS, Clarabel and OSQP behind cvxpy, as well as commercial solvers), however, are based on **interior-point methods**.

The idea of an interior-point method is to replace the inequality constraints with a "wall" added to the objective. The **logarithmic barrier** $-\sum_i \log(-f_i(x))$ goes to infinity as a constraint boundary is approached and keeps the point inside the feasible set. With a parameter $t > 0$ we solve the unconstrained problem

$$\min_x\; t\, f_0(x) - \sum_{i=1}^{m} \log\big(-f_i(x)\big)$$

**Terms:**
- $t$: the weight of the objective relative to the barrier; as it grows, the solution approaches the true optimum.
- $-\log(-f_i(x))$: a penalty that goes to infinity as $f_i(x)$ approaches zero (as the constraint boundary is reached).
- Solution $x^*(t)$: as $t$ varies it traces the **central path**, which runs through the interior of the feasible set to the optimum.

The beauty of this method is that it tells you how close you are. Write the first-order condition at $x^*(t)$: $t \nabla f_0 + \sum_i \frac{1}{-f_i} \nabla f_i = 0$. Dividing by $t$ and defining $\lambda_i(t) = -1/(t f_i(x^*(t)))$, this is exactly the stationarity condition of the Lagrangian with prices $\lambda(t)$. Since $\lambda_i(t) > 0$ these prices are dual feasible, and the dual function value is

$$g(\lambda(t)) = f_0(x^*(t)) + \sum_i \lambda_i(t) f_i(x^*(t)) = f_0(x^*(t)) - \frac{m}{t}$$

Since $g \le p^*$ by weak duality, $f_0(x^*(t)) - p^* \le m/t$: in a problem with $m$ constraints, a point on the central path is at most $m/t$ worse than the optimum. In the one-variable example $\min x$ subject to $x \ge 1$, the barrier problem is $\min\, t x - \log(x - 1)$; its derivative gives $x^*(t) = 1 + 1/t$ and a gap of exactly $1/t$ (2 at $t = 1$, 1.1 at $t = 10$, 1.01 at $t = 100$). Practical interior-point methods multiply $t$ by 10 to 50 at each outer step and take a few Newton iterations each time; this way they reach the solution in roughly 20 to 80 Newton steps, almost independently of problem size.

**In short:** gradient, projection and proximal methods suit large problems with simple structure, interior-point methods power general-purpose solvers; in the barrier method every point on the central path also produces a dual feasible price, so the remaining error is bounded by m/t.

## Links to machine learning

The language of convex optimization shows that many machine-learning methods are instances of the same template. Least-squares regression is a convex quadratic problem and the normal equations are its stationarity condition. The negative log-likelihood of logistic regression is convex: its Hessian has the form $X^\top W X$, and because the diagonal entries $p(1-p)$ of $W$ are positive it is positive semidefinite; that is why Newton's method (IRLS) goes to a single global solution. The penalized problems of [ridge and lasso](#regularization) are, by Lagrange duality, the same as constrained problems of the form "the norm of the coefficients is at most $t$"; the penalty weight $\alpha$ is the multiplier of that constraint. Lasso setting some coefficients exactly to zero is explained by the corners of the L1 ball and by the subgradient in the KKT conditions. The dual problem of an [SVM](#svm) involves only inner products between observations, which is what makes the kernel trick possible. The support vectors are the observations whose multipliers are positive, by complementary slackness.

Where convexity ends is instructive too. The loss of a neural network with hidden layers is not convex in its weights: swapping two hidden neurons gives the same loss, and the average of those two points is usually worse. The k-means objective in clustering is not convex either, and the result depends on the starting point. In these problems convex theory is still used to solve subproblems (each step of k-means is a convex subproblem) and to produce bounds.

**In short:** least squares, logistic regression, ridge, lasso and SVMs are convex problems and enjoy all the guarantees of the theory; neural networks and k-means are not, and there convex tools are used for subproblems and bounds.

## Where do sources disagree?

| Topic | Difference | What to do |
|---|---|---|
| Sign of the Lagrangian | Most convex optimization books write constraints as $f_i(x) \le 0$ and add $+\lambda_i f_i$; numerical optimization books write $c_i(x) \ge 0$ and subtract $\lambda_i c_i$ | Both give the same price; before interpreting a solver's dual value, check which direction that source or library writes the constraint in |
| Terminology | "Convex", "concave up" (school calculus) and, in some texts, "concave" for both shapes are used for the same idea | Check the definition with the chord inequality; on this page convex means the chord lies above, concave means it lies below |
| Form of Slater's condition | Some lecture notes require every constraint to hold strictly; convex optimization books need only feasibility for linear constraints | For linear-constraint problems (LP, QP) a feasible point is enough for strong duality |
| Role of KKT | Many machine-learning texts present KKT as always necessary and sufficient; optimization books stress that necessity needs a constraint qualification (Slater, LICQ) and sufficiency needs convexity | In a non-convex problem, finding a KKT point is not finding the optimum; use second-order conditions or several starting points |
| How the LP dual is built | Classical LP books give the LP dual with a symmetric template (min ↔ max, constraint ↔ variable); convex optimization books derive every dual from the Lagrangian | The template is fast but error-prone with signs; if unsure, derive it from the Lagrangian |
| Sign of dual values in solvers | cvxpy reports dual values as non-negative multipliers relative to how the constraint was written; in OR-Tools GLOP the sign depends on the objective sense (min/max) and the constraint type | Loosen the constraint slightly, re-solve, and compare the change in cost with the dual value |

**In short:** sources tell the same theory with different sign conventions and different levels of assumptions; before reading a multiplier or a KKT result, check the direction the constraint was written in and whether the problem is really convex.

## Simulation: two plants, the dual function and the duality gap

The simulation runs the electricity dispatch problem above. You can change the demand, the cost coefficients of the two plants, the capacity of plant 1 and the start-up cost of plant 2. The upper chart shows the original problem, the lower chart the dual function built on the price $\lambda$ of the demand constraint.

<!-- sim -->

Things worth trying:

- **Default setting (D = 6, a = 1, b = 2):** the best plan is $x = 4$, $y = 2$ at cost 24. The top of the dual curve touches exactly 24 at $\lambda = 8$; the gap is zero. The red arrow is perpendicular to the green demand line.
- **Lower the capacity of plant 1 to 3:** the plan moves to $(3,\, 3)$, the cost rises to 27, the price $\lambda$ to 12, and the shadow price of capacity becomes $\mu = 6$. This is the KKT solution we did by hand.
- **Reset the capacity to unlimited and set demand to 7:** the cost rises to 32.67 and the price to 9.33. With demand at 6 the price was 8, so the linear estimate was 32; the true increase is a little larger because the optimal cost is convex in demand.
- **Set the start-up cost to 10:** plant 2 still runs and the cost is 34, but the top of the dual curve stays at 33.67 and a pink gap of 0.33 opens. At $s = 12$ both options cost the same (36) and the gap grows to 1.21. At $s = 15$ plant 2 shuts down, the cost is 36 and the gap shrinks to 0.27; at $s = 20$ the gap closes, because the best decision now sits at a corner of the convex envelope.
- **With $s = 15$, lower the capacity of plant 1 to 5:** plant 2 is now forced to run, the cost rises to 39 and the gap grows to 3.05. When a non-convex structure meets a binding constraint, the price signal drifts far from the right decision.

**In short:** in the convex case the top of the dual curve touches the optimal cost exactly and the λ at the top is the price of electricity; adding an on/off cost opens a gap whose size depends on the other constraints.

## In Python

The code has five steps. The first solves a three-plant dispatch problem with cvxpy, checks the KKT conditions with the multipliers and verifies the shadow price by raising demand slightly. The second computes the duality gap opened by the start-up cost. The third solves the linear-cost version of the same problem with OR-Tools' GLOP solver and reads the dual values. The fourth compares the error of the barrier method on the central path with its bound, and the fifth checks the convexity of the logistic loss through its Hessian.

```python
import numpy as np, pandas as pd, cvxpy as cp
from scipy.optimize import minimize
from ortools.linear_solver import pywraplp

# 1) Economic dispatch: three plants, quadratic cost, capacity and demand constraints
a = np.array([1.0, 2.0, 0.5])      # cost = a*x^2 + c*x
c = np.array([2.0, 1.0, 6.0])
cap = np.array([5.0, 6.0, 3.0])
demand = 10.0
x = cp.Variable(3)
demand_con = cp.sum(x) >= demand
cap_con = x <= cap
prob = cp.Problem(cp.Minimize(a @ cp.square(x) + c @ x), [demand_con, cap_con, x >= 0])
prob.solve()
lam = demand_con.dual_value
table = pd.DataFrame({"output": x.value.round(3), "marginal cost 2ax+c": (2*a*x.value + c).round(3),
                      "capacity shadow price mu": cap_con.dual_value.round(3)}, index=["P1", "P2", "P3"])
print(table)
print(f"minimum cost p* = {prob.value:.3f}, price of demand lambda = {lam:.3f}")
# KKT stationarity: 2ax + c + mu - lambda = 0 (for plants with positive output)
print("stationarity residual:", np.round(2*a*x.value + c + cap_con.dual_value - lam, 4))
# Sensitivity: how much does the cost rise when demand grows by 0.1?
demand_con2 = cp.sum(x) >= demand + 0.1
p2 = cp.Problem(cp.Minimize(a @ cp.square(x) + c @ x), [demand_con2, x <= cap, x >= 0]).solve()
print(f"(p*(10.1) - p*(10)) / 0.1 = {(p2 - prob.value)/0.1:.3f}  (compare with lambda)")

# 2) Non-convex problem: a start-up cost opens a duality gap
def primal(s, D=6):
    xs = np.linspace(0, D, 600001); y = D - xs
    return np.min(xs**2 + np.where(y > 1e-12, 2*y**2 + s, 0.0))
def dual(lmb, s, D=6):
    return -lmb**2/4 + np.minimum(0, s - lmb**2/8) + lmb*D
L = np.linspace(0, 20, 200001)
for s in [0, 10, 12, 15]:
    g = dual(L, s)
    print(f"s={s:2d}: p* = {primal(s):6.3f}  d* = {g.max():6.3f}  gap = {primal(s) - g.max():.3f}  (lambda = {L[g.argmax()]:.3f})")

# 3) Linear-cost version with OR-Tools GLOP: dual value = price
solver = pywraplp.Solver.CreateSolver("GLOP")
xs = [solver.NumVar(0, cap[i], f"x{i}") for i in range(3)]
k = solver.Add(sum(xs) >= demand)
solver.Minimize(sum(c[i]*xs[i] for i in range(3)))
solver.Solve()
print("GLOP output:", [v.solution_value() for v in xs], "cost:", solver.Objective().Value(),
      "dual value of demand:", k.dual_value(),
      "reduced costs:", [round(v.reduced_cost(), 3) for v in xs])

# 4) Barrier method: on the central path the gap falls to m/t
D, A2 = 6.0, np.array([1.0, 2.0])
f = lambda z: A2 @ z**2
def barrier(z, t):
    s = [z[0] + z[1] - D, z[0], z[1]]
    return np.inf if min(s) <= 0 else t*f(z) - np.sum(np.log(s))
z = np.array([5.0, 5.0])
for t in [1, 10, 100, 1000]:
    z = minimize(barrier, z, args=(t,), method="Nelder-Mead", options={"xatol": 1e-10, "fatol": 1e-12, "maxiter": 20000}).x
    print(f"t={t:5d}: x={z.round(4)}  f={f(z):.4f}  f-p*={f(z)-24:.4f}  bound m/t={3/t:.4f}")

# 5) The logistic loss is convex: the smallest Hessian eigenvalue is never negative
rng = np.random.default_rng(0)
X = rng.normal(size=(200, 4)); w = rng.normal(size=4)
p = 1/(1 + np.exp(-X @ w)); H = X.T @ (X * (p*(1-p))[:, None]) / len(X)
print("logistic Hessian eigenvalues:", np.linalg.eigvalsh(H).round(4))
```

Output:

```
    output  marginal cost 2ax+c  capacity shadow price mu
P1     4.5                 11.0                       0.0
P2     2.5                 11.0                       0.0
P3     3.0                  9.0                       2.0
minimum cost p* = 66.750, price of demand lambda = 11.000
stationarity residual: [-0. -0. -0.]
(p*(10.1) - p*(10)) / 0.1 = 11.067  (compare with lambda)
s= 0: p* = 24.000  d* = 24.000  gap = 0.000  (lambda = 8.000)
s=10: p* = 34.000  d* = 33.666  gap = 0.334  (lambda = 8.944)
s=12: p* = 36.000  d* = 34.788  gap = 1.212  (lambda = 9.798)
s=15: p* = 36.000  d* = 35.727  gap = 0.273  (lambda = 10.954)
GLOP output: [4.0, 6.0, 0.0] cost: 14.0 dual value of demand: 2.0 reduced costs: [0.0, -1.0, 4.0]
t=    1: x=[4.0461 2.0814]  f=25.0351  f-p*=1.0351  bound m/t=3.0000
t=   10: x=[4.0042 2.0083]  f=24.1004  f-p*=0.1004  bound m/t=0.3000
t=  100: x=[4.0004 2.0008]  f=24.0100  f-p*=0.0100  bound m/t=0.0300
t= 1000: x=[4.     2.0001]  f=24.0010  f-p*=0.0010  bound m/t=0.0030
logistic Hessian eigenvalues: [0.1391 0.1865 0.2085 0.2325]
```

Reading the results: in the three-plant problem the marginal costs of P1 and P2 equal the price ($\lambda = 11$); P3 is cheap and runs at its capacity (3), its marginal cost stays at 9, and the difference of 2 is the shadow price of its capacity. The stationarity residuals are zero, so the multipliers returned by the solver satisfy the KKT conditions. Raising demand by 0.1 increased the cost by 11.07 per unit, which agrees with $\lambda = 11$ to first order; the small difference comes from the cost being convex in demand.

The duality-gap table matches the hand calculation exactly: at $s = 10$, $d^* = 6\sqrt{80} - 20 = 33.666$. In the linear-cost version, GLOP first runs the cheapest plant P2 (unit cost 1) up to its capacity and then P1 (unit cost 2) for the remaining demand. The dual value of the demand constraint is 2: P1 produces the last unit, so its unit cost sets the price. P2's reduced cost is $-1$; one more unit of its capacity would cut the cost by 1 (a unit from P2 at 1 instead of a unit from P1 at 2). P3's reduced cost is 4; the price is 4 below its cost, so it does not run at all. This reading of dual values in linear programs is developed together with the simplex method on the [linear programming page](#linear-programming).

In the barrier method the true error shrinks by roughly a factor of 10 at each step and always stays below the theoretical bound $m/t$. The bound is $3/t$ while the error is about $1/t$, because only the demand constraint of the three is active at the optimum; the multipliers of the inactive constraints go to zero. Finally, all eigenvalues of the logistic regression Hessian are positive: the loss is strictly convex for this data.

**In short:** the code shows that the multipliers returned by the solvers satisfy the KKT conditions, that a multiplier predicts the change in cost correctly as a shadow price, that an on/off cost opens a duality gap, and that the error of the barrier method stays below the m/t bound.

## Common problems and how to fix them

**cvxpy raises "Problem does not follow DCP rules".** The expression may be convex but cvxpy cannot prove it; writing `x*y` or `sqrt(x)**2`, for example. The fix is to rewrite it with the building blocks the library recognises: `cp.square`, `cp.norm`, `cp.quad_over_lin`, `cp.log_sum_exp`, `cp.quad_form(x, Q)` and so on. If the expression is genuinely non-convex (a product of two variables), you need a change of variables (taking logarithms of positive variables gives a geometric program, `prob.solve(gp=True)`) or a different model.

**We thought the problem was convex, but the solution depends on the starting point.** There is a hidden non-convexity: a negative Hessian eigenvalue, a non-linear equality or an integrality condition. Compute the Hessian numerically at a few points and look at its eigenvalues, write equalities linearly or relax them into inequalities; if convexity cannot be achieved, use multi-start local search, [heuristic methods](#heuristik-temel) or global solvers.

**The solver says "infeasible".** The constraints cannot hold together. First check the data (unit or sign errors); then add non-negative slack variables to the constraints and minimize the total slack. The constraints that get loosened show which ones conflict. The infeasibility certificate (a dual ray) returned by solvers carries the same information.

**The solver says "unbounded".** The objective can be improved forever; usually a lower or upper bound on some variable was forgotten. Put realistic bounds on the variables and check the direction of the objective (min or max).

**The signs of the dual values are the opposite of what you expected.** The constraint was written with $\ge$ instead of $\le$, or the objective was set up as a max. Change a right-hand side slightly, re-solve and compare the change in cost with the dual value; the sign convention becomes clear immediately.

**Numerical trouble: an "inaccurate" warning or inconsistent results.** The variables have very different scales (one in millions, another in thousandths). Rescale variables and constraints to similar magnitudes, change units (thousands of lira instead of lira), avoid needlessly large constants and try another solver if necessary.

**The multipliers are not unique and change from run to run.** The problem is degenerate: more constraints than necessary are active at the optimum (two constraints passing through the same corner, for example). The shadow price is then an interval rather than a single number. Change the right-hand side by small amounts in both directions and compute the left and right derivatives separately.

**In short:** for a DCP error rewrite the expression with building blocks, look for hidden non-convexity with the Hessian, add slack variables when infeasible, add variable bounds when unbounded, and when in doubt about signs or degeneracy re-solve with a small change to check.

## Test yourself

<details><summary>1. A company's delivery area is defined as "at most 10 km from the hub and south of the northern border". Is it convex? What if it were "at most 10 km from the hub but at least 2 km from the airport"?</summary>

The first is the intersection of a disc and a half-plane; both are convex, so their intersection is convex. The second cuts a hole out of the disc; the segment joining points on opposite sides of the hole passes through the airport zone, so the set is not convex.
</details>

<details><summary>2. Is $f(x, y) = 3x^2 + 2xy + y^2$ convex? Show it with the Hessian.</summary>

The Hessian is $\begin{pmatrix} 6 & 2 \\ 2 & 2 \end{pmatrix}$. Its trace is 8 and its determinant $12 - 4 = 8$; since the sum and the product of the two eigenvalues are positive, both are positive (about 6.83 and 1.17). The Hessian is positive definite, so the function is strictly convex.
</details>

<details><summary>3. Solve $\min (x - 5)^2$ subject to $x \le 2$ with the KKT conditions and interpret the multiplier.</summary>

The Lagrangian is $(x-5)^2 + \lambda(x - 2)$. If the constraint were slack, $\lambda = 0$ and $x = 5$, which is infeasible. Treat it as active: $x = 2$, and stationarity gives $2(2 - 5) + \lambda = 0$, so $\lambda = 6 \ge 0$. All conditions hold. Interpretation: loosening the limit from 2 to 2.1 lowers the objective by about $6 \times 0.1 = 0.6$ (exactly $9 - 8.41 = 0.59$).
</details>

<details><summary>4. Why is the dual function always concave, even when the original problem is not convex?</summary>

For each fixed $x$ the Lagrangian is a linear function of the multipliers. The dual function is the pointwise minimum of these linear functions over $x$, and a minimum of linear functions is always concave. This structure does not depend on the form of the original problem.
</details>

<details><summary>5. The optimal multiplier of a constraint is zero. What can you say about the constraint, and is it worth expanding its capacity?</summary>

A zero multiplier means a small loosening of the right-hand side does not change the optimal cost to first order; usually the constraint is slack (the resource is not fully used). Expanding the capacity brings no gain then. In a degenerate case the constraint may be active and still have a zero multiplier; then check with small changes in both directions.
</details>

<details><summary>6. In the barrier method, how far from the optimum is the point found at $t = 10^4$ guaranteed to be for a problem with 50 constraints? What $t$ is needed for an error below $10^{-6}$?</summary>

The error on the central path is at most $m/t = 50/10^4 = 0.005$. For $50/t \le 10^{-6}$ we need $t \ge 5 \times 10^7$. If $t$ is multiplied by, say, 20 at each outer step, this value is reached from $10^4$ in about 3 outer steps.
</details>

<details><summary>7. In the power-plant example with start-up cost $s = 10$, why can no price lead the market to the right decision?</summary>

Below the price $\sqrt{80} \approx 8.94$ plant 2 prefers not to run at all; above it, it prefers to produce $\lambda/4 \ge 2.24$ units; it cannot choose anything in between. Below 8.94 plant 1 produces $\lambda/2 < 4.47$, so total output falls short of demand; above it the total is $3\lambda/4 > 6.7$ and exceeds demand. The right plan $(4, 2)$ never appears on its own at any price; the dual value stays at 33.67, and the gap of 0.33 is the cost of this mismatch.
</details>
