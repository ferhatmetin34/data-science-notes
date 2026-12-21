## Why does this topic exist?

**Linear programming (LP)** is the modelling and solution of optimization problems whose objective and constraints are all linear functions of the decision variables. "Programming" here does not mean writing computer programs; it keeps its older meaning of "planning". Leonid Kantorovich described such problems in 1939 while planning plywood production; George Dantzig developed the **simplex method** in 1947 for the logistics planning of the US Air Force. Today linear programs with millions of variables are solved every day, from airline crew scheduling and refinery blending to supply-chain networks and advertising budgets.

Linear programs are the simplest and best understood class of [convex optimization](#convex-opt). The feasible region is a polyhedron, the objective is flat, and this plain structure yields very strong results: the optimum is always at a corner, there are finitely many corners, and the simplex method reaches the best one by walking from corner to corner. Every linear program has a dual program whose variables give the economic value of the resources, their shadow prices. This page goes from setting up a problem as a linear program through the graphical solution, standard form, the simplex method by hand, duality and sensitivity analysis, and verifies the examples with the GLOP solver in Google's OR-Tools. The [integer programming](#integer-programming) and [network optimization](#network-opt) pages build on this foundation.

**In short:** linear programming finds the plan that optimizes a linear objective under linear constraints; the optimum sits at a corner, the simplex method finds it by visiting corners, and the dual program tells the value of each resource.

## Setting up a problem as a linear program

A linear model has three parts. **Decision variables** are the quantities we choose. The **objective** is a linear combination of these variables, to be maximized or minimized. The **constraints** are lower or upper limits and equalities on linear combinations of the variables. Four assumptions are needed for the model to be linear:

- **Proportionality:** the contribution of an activity to profit and resource use is proportional to its level; the second kilogram costs the same as the first, with no fixed set-up cost or volume discount.
- **Additivity:** total profit and total resource use are sums of the contributions of the activities; there are no interaction terms between products.
- **Divisibility:** variables may take fractional values (4.5 kg of coffee). If a value must be an integer, [integer programming](#integer-programming) is needed.
- **Certainty:** all coefficients are taken as known. With uncertainty, sensitivity analysis, robust optimization or [stochastic methods](#stochastic-or) are used.

Our running example is a small coffee roaster making two blends, Classic and Espresso. Each kg of Classic needs 2 kg of Brazil beans, 1 kg of Ethiopia beans and 1 roaster hour and earns 30 TL. Each kg of Espresso needs 1 kg of Brazil, 2 kg of Ethiopia and 1 hour and earns 40 TL. This week there are 16 kg of Brazil and 14 kg of Ethiopia beans in stock, and the roaster can run for 9 hours. The decision variables are $x_1$ (Classic, kg) and $x_2$ (Espresso, kg):

$$
\begin{aligned}
\max\;\; & z = 30x_1 + 40x_2 \\
\text{subject to}\;\; & 2x_1 + x_2 \le 16 \quad \text{(Brazil)} \\
& x_1 + 2x_2 \le 14 \quad \text{(Ethiopia)} \\
& x_1 + x_2 \le 9 \quad \text{(roaster hours)} \\
& x_1, x_2 \ge 0
\end{aligned}
$$

**Terms:**
- $z$: total weekly profit (TL).
- $x_1, x_2$: amount of Classic and Espresso to produce (kg).
- Each constraint row: the use of a resource (left side) against the amount available (right side).
- $x_1, x_2 \ge 0$: sign constraints saying production cannot be negative.

Real problems do not always look linear at first, but many "non-linear" looks can be rewritten into linear form. The three most common tricks are:

- **Absolute value:** instead of $\min |y - a^\top x|$, introduce a new variable $e \ge 0$ with two constraints $e \ge y - a^\top x$ and $e \ge a^\top x - y$; when $e$ is minimized one of the two sits at its limit and $e$ equals the absolute value exactly. This trick turns the outlier-robust **least absolute deviations** regression (LAD, L1 regression) into a linear program.
- **Making the worst case best (minimax):** instead of $\min \max_k (a_k^\top x)$, introduce a variable $t$ with $t \ge a_k^\top x$ for every $k$ and minimize $t$. Reducing the load of the busiest warehouse, for example, has this form.
- **Free variable:** if $x$ may also be negative, write $x = x^+ - x^-$ with $x^+, x^- \ge 0$.

**In short:** a linear model consists of decision variables, a linear objective and linear constraints; it requires proportionality, additivity, divisibility and certainty, and structures such as absolute values and minimax become linear with auxiliary variables.

## Graphical solution with two variables

A problem with two variables can be drawn in the plane. Each constraint keeps one side of a line as the allowed region; the intersection of all constraints is the **feasible region**, which in our example is a polygon with five corners. A fixed value of the objective, for example $30x_1 + 40x_2 = 200$, is a line called an **iso-profit line**. As profit grows the line slides parallel to itself towards the upper right. The best plan is the last point where the line still touches the feasible region.

Let us list the corners and their profit. Each corner is the intersection of two boundary lines:

| Corner | Which limits meet? | $(x_1, x_2)$ | Profit $z$ |
|---|---|---|---|
| A | $x_1 = 0$, $x_2 = 0$ | (0, 0) | 0 |
| B | $x_2 = 0$, Brazil | (8, 0) | 240 |
| C | Brazil, roasting | (7, 2) | 290 |
| D | Ethiopia, roasting | (4, 5) | 320 |
| E | $x_1 = 0$, Ethiopia | (0, 7) | 280 |

The best plan is corner D: 4 kg of Classic and 5 kg of Espresso, 320 TL of profit. At this point the Ethiopia beans and the roaster hours are fully used; $2 \cdot 4 + 5 = 13$ kg of Brazil beans are used and 3 kg remain.

Why the optimum sits at a corner can be shown briefly. Every point of the feasible region can be written as a convex combination of the corners: $x = \sum_k \theta_k v_k$ with $\theta_k \ge 0$ and $\sum_k \theta_k = 1$. Because the objective is linear, $c^\top x = \sum_k \theta_k\, c^\top v_k$: the profit of a point is a weighted average of the corner profits. A weighted average cannot exceed the largest corner value, so the best value is always reached at a corner. This result is called the **fundamental theorem of linear programming** (Luenberger and Ye state it as "if there is a feasible solution there is a basic feasible solution, and if there is an optimal solution there is an optimal basic feasible solution").

The graphical solution also shows the four outcomes a linear program can have:

- **Unique optimum:** the iso-profit line touches the polygon at a single corner (our example).
- **Multiple optima:** the iso-profit line is parallel to an edge. If Classic earned 20 TL, the objective $20x_1 + 40x_2$ would be parallel to the Ethiopia constraint ($x_1 + 2x_2 = 14$) and every point between D and E would give 280 TL.
- **Unbounded:** the feasible region is open in some direction and profit grows forever along it; this usually means a constraint was forgotten.
- **Infeasible:** the constraints contradict each other and the feasible region is empty.

**In short:** the feasible region is a polygon, the iso-profit line last touches it at a corner, and since a linear objective is a weighted average of corner values the optimum is always at a corner.

## Standard form, basic solutions and corners

The simplex method has to recognise corners algebraically. For this the problem is brought to **standard form**: all constraints become equalities and all variables are non-negative. A non-negative **slack variable** is added to every $\le$ constraint; a **surplus variable** is subtracted from every $\ge$ constraint. In our example the slacks $s_1, s_2, s_3$ are the amounts of each resource left unused:

$$
\begin{aligned}
2x_1 + x_2 + s_1 &= 16 \\
x_1 + 2x_2 + s_2 &= 14 \\
x_1 + x_2 + s_3 &= 9
\end{aligned}
\qquad\Longleftrightarrow\qquad
A\mathbf{x} = \mathbf{b},\; \mathbf{x} \ge 0
$$

**Terms:**
- $\mathbf{x} = (x_1, x_2, s_1, s_2, s_3)$: the variable vector extended with slacks ($n = 5$ variables).
- $A$: the $3 \times 5$ coefficient matrix ($m = 3$ constraints); its last three columns form the identity.
- $\mathbf{b} = (16, 14, 9)$: the right-hand side, the amounts of the resources.

With $m$ equations and $n$ variables, setting $n - m$ variables to zero and solving the equations for the remaining $m$ gives a **basic solution**. The variables set to zero are **nonbasic**, the ones solved for are **basic**. If $B$ is the $m \times m$ matrix of the basic columns, then $\mathbf{x}_B = B^{-1}\mathbf{b}$. If all values are non-negative the solution is a **basic feasible solution**. The algebraic version of the fundamental theorem is that basic feasible solutions are exactly the corners of the feasible region. In our example there are $\binom{5}{3} = 10$ ways to choose 3 of the 5 variables; all 10 matrices are invertible, so there are 10 basic solutions, and 5 of them are feasible. These 5 are corners A to E of the table. At corner D, for instance, $x_1 = 4$, $x_2 = 5$ and the Brazil slack $s_1 = 3$ are basic; the slacks of the two fully used resources, $s_2 = s_3 = 0$, are nonbasic.

The number of corners is bounded by $\binom{n}{m}$, but this number grows fast: even a small problem with 50 constraints and 100 variables has $\binom{150}{50} \approx 2 \times 10^{40}$ possible bases. Trying every corner is out of the question; the value of the simplex method lies in visiting a tiny fraction of them by always moving in a good direction.

**In short:** in standard form every constraint becomes an equality through slack variables; choosing m basic variables and zeroing the rest gives a basic solution, and the non-negative basic solutions are the corners of the feasible region.

## The simplex method step by step

The idea of the simplex method resembles a climber's: start at a corner, look at neighbouring corners for one that increases profit, move to it; stop when no neighbour is better. For a linear objective over a convex region a local optimum is global, so the corner where we stop is the best one.

Each step asks three questions. First, which nonbasic variable increases profit if raised from zero? The answer is its **reduced profit** (reduced cost in minimization problems):

$$\bar{c}_j = c_j - \mathbf{c}_B^\top B^{-1} A_j$$

**Terms:**
- $c_j$: the direct profit of one unit of variable $j$.
- $B^{-1} A_j$: how much the basic variables must change to keep the constraints satisfied when variable $j$ rises by one unit.
- $\mathbf{c}_B^\top B^{-1} A_j$: the profit lost through these changes in the basic variables; in other words, the value of the resources used by variable $j$ at the current prices.
- $\bar{c}_j > 0$ (in maximization): raising $j$ increases profit. If no variable has a positive reduced profit, the current corner is optimal.

Second, how far can the entering variable rise? As it rises some basic variables fall; the first one to hit zero marks the farthest point we can go without losing feasibility. This is the **minimum ratio test**: for each row, divide the right-hand side by the positive coefficient in the entering column and take the smallest ratio. Third, the variable that hits zero leaves the basis and the entering variable takes its place; the tableau is updated by a **pivot** (Gauss-Jordan elimination).

In the coffee example the starting corner is the origin: no production, all resources idle ($s_1 = 16$, $s_2 = 14$, $s_3 = 9$ basic). The last row of the tableau holds the equation $z - 30x_1 - 40x_2 = 0$; negative coefficients mark variables that increase profit.

| Basis | $x_1$ | $x_2$ | $s_1$ | $s_2$ | $s_3$ | RHS |
|---|---|---|---|---|---|---|
| $s_1$ | 2 | 1 | 1 | 0 | 0 | 16 |
| $s_2$ | 1 | 2 | 0 | 1 | 0 | 14 |
| $s_3$ | 1 | 1 | 0 | 0 | 1 | 9 |
| $z$ | −30 | −40 | 0 | 0 | 0 | 0 |

**Step 1.** Dantzig's rule picks the most negative coefficient: $x_2$ enters (40 TL per kg). The ratios are $16/1 = 16$, $14/2 = 7$ and $9/1 = 9$; the smallest is 7, so the Ethiopia row, $s_2$, leaves. In words: as Espresso grows, the first resource to run out is Ethiopia beans, at 7 kg. The pivot element is 2; the second row is divided by 2 and the $x_2$ column is cleared in the other rows:

| Basis | $x_1$ | $x_2$ | $s_1$ | $s_2$ | $s_3$ | RHS |
|---|---|---|---|---|---|---|
| $s_1$ | 1.5 | 0 | 1 | −0.5 | 0 | 9 |
| $x_2$ | 0.5 | 1 | 0 | 0.5 | 0 | 7 |
| $s_3$ | 0.5 | 0 | 0 | −0.5 | 1 | 2 |
| $z$ | −10 | 0 | 0 | 20 | 0 | 280 |

We are now at corner E: $(0, 7)$, profit 280. The coefficient of $x_1$ in the last row is still negative (−10): increasing Classic raises profit by 10 TL per kg. Why 10 and not 30? Because the Ethiopia beans are now used up; to free the 1 kg of Ethiopia needed for one kg of Classic we must give up half a kg of Espresso, a loss of 20 TL: $30 - 20 = 10$. The coefficient 20 of $s_2$ is the current value of Ethiopia beans.

**Step 2.** $x_1$ enters. The ratios are $9/1.5 = 6$, $7/0.5 = 14$ and $2/0.5 = 4$; the smallest is 4, so $s_3$ leaves: the roaster hours run out.

| Basis | $x_1$ | $x_2$ | $s_1$ | $s_2$ | $s_3$ | RHS |
|---|---|---|---|---|---|---|
| $s_1$ | 0 | 0 | 1 | 1 | −3 | 3 |
| $x_2$ | 0 | 1 | 0 | 1 | −1 | 5 |
| $x_1$ | 1 | 0 | 0 | −1 | 2 | 4 |
| $z$ | 0 | 0 | 0 | 10 | 20 | 320 |

No negative coefficient remains in the last row: we are at corner D, and it is optimal. The plan is $x_1 = 4$, $x_2 = 5$ with profit 320 TL; 3 kg of Brazil beans remain. The slack columns of the last row carry very valuable information too: the coefficients of $s_1$, $s_2$, $s_3$ are 0, 10 and 20. These are the **shadow prices** of the three resources, and they will reappear through duality below.

### Matrix form, degeneracy and the starting corner

Large problems do not keep the whole tableau. The **revised simplex method** keeps only $B^{-1}$ (or its LU factorization); at each step it first computes the dual prices $\mathbf{y}^\top = \mathbf{c}_B^\top B^{-1}$ and then the reduced profits $\bar{c}_j = c_j - \mathbf{y}^\top A_j$. For sparse $A$ this is much faster than the tableau, and solvers such as GLOP use this form.

A basic variable can have value zero; the corner is then **degenerate**, with more constraints passing through it than necessary. At a degenerate corner the ratio test can return zero: the basis changes but the point stays put and profit does not rise. The extreme form of this bad luck is **cycling**: the method repeats a sequence of bases at the same corner forever. **Bland's rule** (always pick the candidate with the smallest index, for both the entering and the leaving variable) prevents cycling for sure; practical solvers use small numerical perturbations or lexicographic ratio tests instead.

The origin is not always feasible; a constraint such as $x_1 + x_2 \ge 3$ leaves it outside. A starting corner must then be found first. In phase one of the **two-phase method**, an **artificial variable** is added to every troublesome constraint and the sum of the artificial variables is minimized. If the sum reaches zero a feasible corner has been found and phase two continues with the real objective; if not, the problem is infeasible. The **big-M method** does the same in a single phase by giving the artificial variables a huge penalty in the objective, but it is numerically more fragile.

### How fast is simplex?

In practice the simplex method usually finishes in a small multiple of the number of constraints in pivots. The worst case, however, is exponential: in 1972 Klee and Minty built a slightly distorted $n$-dimensional cube on which Dantzig's rule visits all $2^n$ corners and makes $2^n - 1$ pivots (the code below counts 63 pivots for $n = 6$). Two developments closed this gap. Khachiyan's ellipsoid method (1979) and Karmarkar's interior-point method (1984) showed that linear programming can be solved in polynomial time, and Spielman and Teng's "smoothed analysis" proved that under small random perturbations the expected number of simplex pivots is polynomial. Today's solvers include both simplex (especially dual simplex) and interior-point methods and choose between them per problem.

**In short:** simplex brings a variable with positive reduced profit into the basis, chooses the leaving variable with the minimum ratio test and moves from corner to corner by pivots; Bland's rule prevents cycling under degeneracy, the two-phase method finds a start when the origin is infeasible, and although the worst case is exponential, simplex is fast in practice.

## Duality: putting a price on resources

Imagine a competitor who wants to rent all of the roaster's resources for this week. It offers $y_1$ TL per kg of Brazil beans, $y_2$ per kg of Ethiopia and $y_3$ per roaster hour. The roaster accepts only if the rent for the resources used by one kg of Classic is no less than the profit of a kg of Classic, and likewise for Espresso. The competitor wants to minimize the total rent. This is the **dual program**:

$$
\begin{aligned}
\min\;\; & w = 16y_1 + 14y_2 + 9y_3 \\
\text{subject to}\;\; & 2y_1 + y_2 + y_3 \ge 30 \quad \text{(Classic)} \\
& y_1 + 2y_2 + y_3 \ge 40 \quad \text{(Espresso)} \\
& y_1, y_2, y_3 \ge 0
\end{aligned}
$$

**Terms:**
- $y_i$: the unit price of resource $i$; the dual variable of the $i$-th primal constraint.
- $w$: the total rent for all resources.
- Each dual constraint: the value of the resources a product uses cannot be less than its profit.

Building the dual follows a symmetric template: if the primal maximizes, the dual minimizes; every primal constraint becomes a dual variable and every primal variable a dual constraint; objective coefficients and right-hand sides swap places; the coefficient matrix is transposed. Dual variables of $\le$ constraints are non-negative, those of equality constraints are free in sign. This template is the Lagrange dual of the [convex optimization page](#convex-opt) applied to linear programs: the Lagrangian $c^\top x + y^\top(b - Ax)$ stays bounded over $x \ge 0$ only when $A^\top y \ge c$, and then its value is $b^\top y$.

**Weak duality** is a one-line computation here. Let $x$ be primal feasible and $y$ dual feasible. Since $Ax \le b$ and $y \ge 0$, $y^\top A x \le y^\top b$; since $A^\top y \ge c$ and $x \ge 0$, $c^\top x \le y^\top A x$. Together, $c^\top x \le b^\top y$: the profit of every feasible production plan is below the total of every feasible price offer. The **strong duality theorem** says that if either problem has a finite optimum, so does the other, and the two values are equal. Linear programs need no extra condition such as Slater's.

In our example the dual solution is $y = (0,\, 10,\, 20)$ with $w = 16 \cdot 0 + 14 \cdot 10 + 9 \cdot 20 = 320$, exactly the maximum profit. These numbers were already in the slack columns of the last simplex tableau: the optimal tableau gives the primal and the dual solution together.

**Complementary slackness** says how the two solutions lock together: if a resource is left over (positive slack), its price is zero; if a product is made ($x_j > 0$), its dual constraint holds with equality, meaning the value of its resources equals its profit. Check: 3 kg of Brazil remain, so $y_1 = 0$; both products are made, so $0 + 10 + 20 = 30$ and $0 + 20 + 20 = 40$ hold with equality. These conditions are also used to verify optimality: if a candidate plan and a candidate price vector are both feasible and satisfy complementary slackness, both are optimal.

**In short:** the dual program tries to price the resources as cheaply as possible; every feasible price offer exceeds the profit of every feasible plan (weak duality), the optimal values are equal (strong duality), and complementary slackness says that a leftover resource has zero price and a product that is made has resource value equal to its profit.

## Sensitivity analysis and shadow prices

The coefficients of a linear program are mostly estimates; questions such as "does the plan change if the profit is 35 instead of 30?" or "what is one more roaster hour worth?" matter as much as the solution itself. **Sensitivity analysis** studies under which changes the optimal basis (that is, which constraints are active) stays the same.

**Right-hand-side changes and shadow prices.** Let the roaster hours be $9 + \Delta$. While the basis stays the same, the basic variables are $\mathbf{x}_B = B^{-1}(\mathbf{b} + \Delta \mathbf{e}_3)$; $B^{-1}\mathbf{e}_3$ is the $s_3$ column of the final tableau, $(-3, -1, 2)$. So $s_1 = 3 - 3\Delta$, $x_2 = 5 - \Delta$ and $x_1 = 4 + 2\Delta$. For all of them to stay non-negative we need $-2 \le \Delta \le 1$: the basis is valid between 7 and 10 hours. In this range every hour adds exactly 20 TL of profit; at 10 hours the plan is $(6,\, 4)$ with profit 340 TL. Beyond 10 hours the Brazil beans run out as well, the roaster hours stop being binding and their price falls to zero. The same calculation for Ethiopia beans ($s_2$ column $(1, 1, -1)$) gives a price of 10 TL/kg between 11 and 18 kg.

The end points of the range are special. At 7 hours the plan reaches corner $(0,\, 7)$, through which three constraints pass ($x_1 = 0$, Ethiopia and roasting): the corner is degenerate. Below 7 hours only Espresso can be made, and every hour lost costs 40 TL; above 7 every extra hour earns 20 TL. The shadow price at this point is not a single number but the interval $[20, 40]$, and the solver reports one of its ends (GLOP reports 40 in the code below).

**Changes in objective coefficients.** If the profit $c_1$ of Classic changes, the feasible region stays the same and only the slope of the iso-profit line changes. Corner D stays optimal as long as the slope of the iso-profit line lies between the slopes of the two active constraints (Ethiopia, slope $-1/2$; roasting, slope $-1$): $1/2 \le c_1/40 \le 1$, that is $20 \le c_1 \le 40$. By the same logic the plan does not change while Espresso's profit stays between 30 and 60 TL. Outside the range the best corner jumps to a neighbour: $(7,\, 2)$ at $c_1 = 45$, $(8,\, 0)$ at $c_1 = 85$.

**Reduced cost.** The (negative) reduced profit of a product that is not made tells how many lira its profit must rise before it enters production. For example, if a third blend needed 2 kg of Brazil, 2 kg of Ethiopia and 1 hour, its resources would be worth $0 \cdot 2 + 10 \cdot 2 + 20 \cdot 1 = 40$ TL; unless its profit exceeds 40 TL, producing it does not pay.

**In short:** a shadow price says how much one more unit of a resource adds to profit within the range where the basis does not change; the range comes from the slack column of the final tableau, at degenerate end points the price becomes an interval, and the ranges of objective coefficients are read from the slopes of the active constraints.

## Where do sources disagree?

| Topic | Difference | What to do |
|---|---|---|
| The name "standard form" | Luenberger and Ye and Bertsimas and Tsitsiklis define standard form as $\min c^\top x$, $Ax = b$, $x \ge 0$; Hillier and Lieberman and many introductory books call $\max c^\top x$, $Ax \le b$, $x \ge 0$ standard (or canonical) | Before using a formula from a book, check which form it calls standard; min ↔ max means multiplying the objective by −1 |
| The last row of the tableau | Some sources keep the row $z - c^\top x = 0$ and treat negative coefficients as entering candidates; others keep a $c_j - z_j$ row and look at positive coefficients | The sign convention changes but the decision does not: the variable that increases profit enters |
| Entering-variable rule | Textbooks mostly teach Dantzig's rule; practical solvers use steepest-edge or Devex pricing | Use Dantzig by hand and the solver default on large problems; the rule changes the number of pivots, not the result |
| Sign of the shadow price | Books write shadow prices of maximization problems as positive; solvers sign dual values according to the objective sense and constraint type (SciPy's `marginals` are negative because it works in minimization form) | Change the right-hand side slightly, re-solve and compare with the change in the objective |
| Shadow price at a degenerate point | Introductory texts define the shadow price as a single number; Bertsimas and Tsitsiklis stress that the dual solution is not unique under degeneracy and the price splits into left and right derivatives | Treat the price reported by the solver as only one end of the interval; check with small changes in both directions |
| Complexity of simplex | Some sources describe simplex as "linear in practice"; complexity theory stresses that its worst case is exponential (Klee-Minty) and that the polynomial guarantee comes from interior-point methods | Both are right: simplex is fast on typical problems; on very large or specially structured problems try an interior-point solver too |

**In short:** sources differ on the definition of standard form, the sign convention of the tableau, the pivoting rule and the sign of shadow prices; remember that prices are not unique at degenerate points and that the worst case of simplex is exponential.

## Simulation: graphical solution and the simplex path

The simulation runs the coffee roaster's problem. You can change the profits of the two blends, the stocks of the two beans and the roaster hours, and choose Dantzig's or Bland's rule for the entering variable. The orange arrows show the path of the simplex method from the origin to the best corner.

<!-- sim -->

Things worth trying:

- **Default setting:** Dantzig's rule follows (0, 0) → (0, 7) → (4, 5) in two pivots and stops at 320 TL. The shadow prices are Brazil 0, Ethiopia 10 and roasting 20 TL, the same as the last row of our hand-made tableau.
- **Switch to Bland's rule:** the method brings in $x_1$ first and follows (8, 0) → (7, 2) → (4, 5), reaching the same corner in three pivots. The rule changes the path, not the result.
- **Raise the roaster hours to 10:** the plan becomes (6, 4) with profit 340 TL, 20 TL more than with 9 hours, exactly the shadow price. At this point all three resources run out and the corner is degenerate; at 12 hours profit does not rise, because now the Brazil beans are not enough.
- **Lower the roaster hours to 7:** the plan moves to (0, 7). The second pivot is degenerate: $x_1$ enters the basis at value zero and the point does not move (no arrow is drawn); the pivot count is still 2.
- **Raise Classic's profit to 20, then 45, then 85:** at 20 the iso-profit line is parallel to the Ethiopia limit and (0, 7) and (4, 5) earn the same (the solver picks one); at 45 the best corner jumps to (7, 2), and at 85 to (8, 0). You see the corner change once you leave the [20, 40] range from the sensitivity analysis.
- **Lower the Brazil stock to 12:** this resource now binds, the plan moves to (3.33, 5.33) and the shadow prices become 6.67 / 16.67 / 0. The fractional plan is a consequence of the divisibility assumption.

**In short:** the best corner depends on the slope of the profits and the shape given by the stocks; the pivoting rule changes the path but not the corner reached, and at degenerate corners the method makes pivots that stay in place.

## In Python

The code has five steps. The first solves the coffee problem with a short function that runs the simplex method in tableau form, and uses the same function to count pivots on Klee-Minty cubes. The second solves the same problem with OR-Tools GLOP, reads the dual values, resource use and reduced costs, and checks the validity range of the shadow price by varying the roaster hours. The third is a multi-period production and inventory plan, the fourth solves least absolute deviations regression as a linear program, and the fifth shows how solvers report infeasible and unbounded problems.

```python
import numpy as np, pandas as pd
from ortools.linear_solver import pywraplp

# 1) A short function that runs the simplex method by hand (tableau form): max c'x, Ax <= b, x >= 0, b >= 0
def simplex(A, b, c, verbose=True):
    m, n = A.shape
    T = np.zeros((m + 1, n + m + 1)); T[:m, :n] = A; T[:m, n:n+m] = np.eye(m); T[:m, -1] = b; T[m, :n] = -c
    basis = list(range(n, n + m)); step = 0
    while (T[m, :-1] < -1e-9).any():
        e = int(np.argmin(T[m, :-1]))                                   # Dantzig rule: most negative
        ratio = [T[i, -1] / T[i, e] if T[i, e] > 1e-9 else np.inf for i in range(m)]
        r = int(np.argmin(ratio)); step += 1
        T[r] /= T[r, e]
        for i in range(m + 1):
            if i != r: T[i] -= T[i, e] * T[r]
        basis[r] = e
        x = np.zeros(n + m); x[basis] = T[:m, -1]
        if verbose: print(f"step {step}: x{e+1} enters, row {r+1} leaves, corner {x[:n].round(3)}, z = {T[m, -1]:.1f}")
    return T[m, n:n+m], step                                            # shadow prices, number of pivots

A = np.array([[2, 1], [1, 2], [1, 1]], float); b = np.array([16, 14, 9.]); c = np.array([30, 40.])
print("shadow prices (last row of the tableau):", simplex(A, b, c)[0])

# Klee-Minty cube: the Dantzig rule visits all 2^n - 1 corners
for n in [3, 4, 5, 6]:
    K = np.array([[2.0**(i - j + 1) if j < i else (1.0 if j == i else 0.0) for j in range(n)] for i in range(n)])
    steps = simplex(K, 5.0**np.arange(1, n + 1), 2.0**np.arange(n - 1, -1, -1), verbose=False)[1]
    print(f"Klee-Minty n={n}: {steps} pivots (2^n - 1 = {2**n - 1})")

# 2) The same coffee problem with OR-Tools GLOP: dual values, reduced costs, slacks
def coffee(hours=9.0):
    s = pywraplp.Solver.CreateSolver("GLOP")
    x1, x2 = s.NumVar(0, s.infinity(), "classic"), s.NumVar(0, s.infinity(), "espresso")
    k = [s.Add(2*x1 + x2 <= 16, "Brazil"), s.Add(x1 + 2*x2 <= 14, "Ethiopia"), s.Add(x1 + x2 <= hours, "roasting")]
    s.Maximize(30*x1 + 40*x2); s.Solve()
    return s, (x1, x2), k
s, (x1, x2), k = coffee()
print(pd.DataFrame({"dual (shadow price)": [q.dual_value() for q in k],
                    "used": [2*x1.solution_value() + x2.solution_value(), x1.solution_value() + 2*x2.solution_value(),
                             x1.solution_value() + x2.solution_value()], "right-hand side": [16, 14, 9]},
                   index=[q.name() for q in k]))
print("plan:", round(x1.solution_value(), 6), round(x2.solution_value(), 6), "profit:", s.Objective().Value(),
      "reduced costs:", round(x1.reduced_cost(), 6), round(x2.reduced_cost(), 6))
for hours in [7, 8, 9, 10, 11]:
    s, (x1, x2), k = coffee(hours)
    print(f"roaster hours {hours:2d}: plan ({x1.solution_value():.0f}, {x2.solution_value():.0f})  profit {s.Objective().Value():.0f}  shadow price of an hour {k[2].dual_value():.2f}")

# 3) Multi-period production plan: an ice-cream maker, regular time + overtime + inventory
demand = [300, 500, 900, 600]; cap_regular, cap_over = 500, 200
s = pywraplp.Solver.CreateSolver("GLOP"); T = range(4)
R = [s.NumVar(0, cap_regular, f"R{t}") for t in T]      # regular-time production
O = [s.NumVar(0, cap_over, f"O{t}") for t in T]         # overtime production
I = [s.NumVar(0, s.infinity(), f"I{t}") for t in T]     # end-of-period inventory
for t in T:
    prev = I[t-1] if t > 0 else 0
    s.Add(prev + R[t] + O[t] - demand[t] == I[t])        # inventory balance
s.Minimize(sum(10*R[t] + 15*O[t] + 2*I[t] for t in T))
s.Solve()
print(pd.DataFrame({"demand": demand, "regular": [v.solution_value() for v in R],
                    "overtime": [v.solution_value() for v in O], "inventory": [v.solution_value() for v in I]},
                   index=["Jun", "Jul", "Aug", "Sep"]))
print("total cost:", s.Objective().Value())

# 4) Least absolute deviations (LAD) regression is a linear program: robust to outliers
xv = np.array([1, 2, 3, 4, 5, 6, 7, 8.]); yv = np.array([2.1, 3.9, 6.2, 7.8, 10.1, 12.0, 13.8, 40.0])  # last point is an outlier
s = pywraplp.Solver.CreateSolver("GLOP")
b0, b1 = s.NumVar(-100, 100, "b0"), s.NumVar(-100, 100, "b1")
e = [s.NumVar(0, s.infinity(), f"e{i}") for i in range(len(xv))]
for i in range(len(xv)):
    s.Add(e[i] >= yv[i] - (b0 + b1*xv[i])); s.Add(e[i] >= (b0 + b1*xv[i]) - yv[i])
s.Minimize(sum(e)); s.Solve()
ols = np.polyfit(xv, yv, 1)
print(f"LAD (GLOP): slope {b1.solution_value():.3f}, intercept {b0.solution_value():.3f}   least squares: slope {ols[0]:.3f}, intercept {ols[1]:.3f}")

# 5) How does a solver report infeasible and unbounded problems?
name = {0: "OPTIMAL", 2: "INFEASIBLE", 3: "UNBOUNDED"}
def attempt(solver_name, kind, presolve=True):
    s = pywraplp.Solver.CreateSolver(solver_name)
    if not presolve: s.SetSolverSpecificParametersAsString("use_preprocessing: false")
    x, y = s.NumVar(0, s.infinity(), "x"), s.NumVar(0, s.infinity(), "y")
    s.Add(x - y <= 2)
    if kind == "infeasible": s.Add(x + y <= 3); s.Add(x + y >= 5)
    s.Maximize(x + y)
    return name.get(s.Solve(), "other")
print("infeasible problem, GLOP:", attempt("GLOP", "infeasible"))
print("unbounded problem, GLOP:", attempt("GLOP", "unbounded"), "| GLOP without presolve:",
      attempt("GLOP", "unbounded", False), "| CLP:", attempt("CLP", "unbounded"))
```

Output:

```
step 1: x2 enters, row 2 leaves, corner [0. 7.], z = 280.0
step 2: x1 enters, row 3 leaves, corner [4. 5.], z = 320.0
shadow prices (last row of the tableau): [ 0. 10. 20.]
Klee-Minty n=3: 7 pivots (2^n - 1 = 7)
Klee-Minty n=4: 15 pivots (2^n - 1 = 15)
Klee-Minty n=5: 31 pivots (2^n - 1 = 31)
Klee-Minty n=6: 63 pivots (2^n - 1 = 63)
          dual (shadow price)  used  right-hand side
Brazil                   -0.0  13.0               16
Ethiopia                 10.0  14.0               14
roasting                 20.0   9.0                9
plan: 4.0 5.0 profit: 320.0 reduced costs: 0.0 0.0
roaster hours  7: plan (0, 7)  profit 280  shadow price of an hour 40.00
roaster hours  8: plan (2, 6)  profit 300  shadow price of an hour 20.00
roaster hours  9: plan (4, 5)  profit 320  shadow price of an hour 20.00
roaster hours 10: plan (6, 4)  profit 340  shadow price of an hour 20.00
roaster hours 11: plan (6, 4)  profit 340  shadow price of an hour -0.00
     demand  regular  overtime  inventory
Jun     300    500.0       0.0      200.0
Jul     500    500.0       0.0      200.0
Aug     900    500.0     200.0        0.0
Sep     600    500.0     100.0        0.0
total cost: 25300.0
LAD (GLOP): slope 1.980, intercept 0.120   least squares: slope 3.982, intercept -5.932
infeasible problem, GLOP: INFEASIBLE
unbounded problem, GLOP: INFEASIBLE | GLOP without presolve: UNBOUNDED | CLP: UNBOUNDED
```

Reading the results: the hand-written simplex function follows the two steps of the tableau exactly and reads the shadow prices 0, 10 and 20 from its last row. On Klee-Minty cubes the pivot count doubles with every dimension: 7, 15, 31, 63. This small experiment shows why the worst case of simplex is called exponential.

GLOP gives the same plan and the same dual values; 13 kg of Brazil beans are used and their price is zero. The table where we vary the roaster hours confirms the 7 to 10 hour range of the sensitivity analysis: at 8, 9 and 10 hours each hour adds 20 TL, and at 11 hours the price drops to zero. At 7 hours GLOP reports a shadow price of 40; this is the left end of the price interval ([20, 40]) at the degenerate corner. At 10 hours the corner is also degenerate, and this time GLOP picked 20.

The ice-cream plan shows how linear programming models time. In June demand is only 300, yet regular time is used to the full (500) and the surplus goes into stock. A kilogram made in June and held until August costs $10 + 2 + 2 = 14$ TL; making it with overtime in August costs 15 TL, so storing is cheaper. The total cost is $10 \cdot 2000 + 15 \cdot 300 + 2 \cdot 400 = 25{,}300$ TL. Such a plan is hard to find by hand because each month's decision affects the following months; the linear program balances all months at once.

In the least absolute deviations regression the last observation (8, 40) is an obvious outlier. Least squares pulls the slope to 3.98; LAD keeps it at 1.98 and preserves the real trend of the other points (least squares without the outlier gives a slope of 1.97). The LAD solution passes exactly through points 1 and 6: in a two-parameter model the optimum is at a corner, and at a corner two residuals are zero. This is the fundamental theorem showing up in regression.

The last line shows a practical trap. On an unbounded problem GLOP with presolve says "INFEASIBLE"; with presolve turned off, or with the CLP solver, the correct status "UNBOUNDED" appears. The presolve step, while shrinking the problem, may not be able to tell "primal infeasible" from "dual infeasible". If a solver unexpectedly reports infeasibility, putting large but finite bounds on the variables and re-solving shows the cause immediately.

**In short:** the code shows that hand-made simplex agrees with GLOP, that a shadow price holds only within a range, that a linear program balances multi-period decisions together, that L1 regression is a linear program, and that solver status codes must be read with care.

## Common problems and how to fix them

**The solution is fractional but fractional production makes no sense.** The divisibility assumption fails. If the values are large (thousands of units), rounding is usually enough; if they are small, or the variables are yes/no decisions, use [integer programming](#integer-programming). Always check that the rounded solution is still feasible.

**The solver says "infeasible" but the problem should be feasible.** Usually there is a unit error, an inequality written the wrong way, or an equality that need not be one. Add a non-negative slack variable to every constraint and minimize the total slack; the constraints that get loosened reveal the conflict. Remember that GLOP may return this status for unbounded problems too; separate the two cases by giving the variables finite bounds.

**The solution is "unbounded".** Unlimited profit does not exist in the real world; a capacity, demand or budget constraint was forgotten. Inspect the unbounded direction reported by the solver (which variables go to infinity) and add the missing constraint.

**The model is right but the result is an extreme corner and unrealistic.** A linear model loves to pile every resource into the most profitable activity (leaving no room for another product, for example). This is not a bug but the nature of a linear objective. Add the constraints that really exist (minimum production, market share, variety) or model diminishing returns with a piecewise linear objective.

**The prediction made with a shadow price is wrong.** The change has left the range where the basis is valid, or the corner is degenerate. Use the range information the solver provides (if OR-Tools does not provide it, find it by scanning the right-hand side over a few values) and re-solve for large changes.

**A large model is slow or gives numerical warnings.** The coefficients may be on very different scales (millions and thousandths). Rescale the units, avoid needlessly large "big M" constants, try the interior-point method, and keep the model sparse (only the variables that really matter in each constraint).

**In short:** switch to an integer model when fractions are meaningless, find the cause of infeasibility or unboundedness with slack variables and finite bounds, add missing business rules when solutions are extreme, use shadow prices only within their range, and watch the scaling.

## Test yourself

<details><summary>1. A bakery makes two products: simit (1 oven hour, 2 kg flour per kg, profit 20 TL) and poğaça (2 oven hours, 1 kg flour, profit 30 TL). There are 10 oven hours and 14 kg of flour per day. Set up the model and solve it by comparing corners.</summary>

$\max 20x_1 + 30x_2$; $x_1 + 2x_2 \le 10$, $2x_1 + x_2 \le 14$, $x \ge 0$. The corners are (0, 0), (7, 0), (6, 2) and (0, 5), with profits 0, 140, 180 and 150. The best plan is 6 kg of simit and 2 kg of poğaça, 180 TL. (6, 2) is the intersection of two constraints: $x_1 + 2x_2 = 10$ and $2x_1 + x_2 = 14$ give $x_1 = 6$, $x_2 = 2$.
</details>

<details><summary>2. Write the dual of the bakery problem and find the shadow prices. Check that the total price is 180 TL.</summary>

$\min 10y_1 + 14y_2$; $y_1 + 2y_2 \ge 20$, $2y_1 + y_2 \ge 30$, $y \ge 0$. Both products are made, so both dual constraints hold with equality: $y_1 + 2y_2 = 20$ and $2y_1 + y_2 = 30$ give $y_1 = 40/3 \approx 13.33$ (oven hour) and $y_2 = 10/3 \approx 3.33$ (flour). $10 \cdot 13.33 + 14 \cdot 3.33 = 133.3 + 46.7 = 180$.
</details>

<details><summary>3. What happens if the entering column of a simplex tableau has no positive coefficient?</summary>

The ratio test cannot be applied, because no basic variable decreases as the entering variable grows; the variable can be raised forever and profit grows without limit. The problem is unbounded, and the column of the tableau gives the direction along which profit goes to infinity.
</details>

<details><summary>4. Why is the shadow price of Brazil beans zero in the coffee example? Does it stay zero if the stock drops from 16 to 10?</summary>

In the best plan 13 kg of Brazil beans are used and 3 kg remain; by complementary slackness a leftover resource has zero price. If the stock drops below 13 the constraint becomes binding, the basis changes and the price becomes positive (in the simulation Brazil's price is 6.67 at a stock of 12).
</details>

<details><summary>5. What is a degenerate corner and what does it do to the simplex method?</summary>

At a degenerate corner one or more basic variables are zero; in the plane this means more constraint lines pass through the corner than necessary. Simplex may find a zero in the ratio test there, and the basis changes while the point stays put. In a bad case it can cycle among the same bases; Bland's rule prevents this. The shadow price is also not unique at a degenerate corner.
</details>

<details><summary>6. When writing LAD regression as a linear program, why does each observation need two constraints? Which of the two is active at the optimum?</summary>

The condition $e_i \ge |y_i - \hat{y}_i|$ cannot be written as one linear constraint; together, $e_i \ge y_i - \hat{y}_i$ and $e_i \ge \hat{y}_i - y_i$ are equivalent to it. When the sum of the $e_i$ is minimized, the constraint matching the sign of the residual is active at each observation and $e_i$ equals the absolute residual exactly.
</details>

<details><summary>7. If simplex is known to take exponentially many steps in the worst case, why is it still so widely used?</summary>

The worst cases (like Klee-Minty) are specially constructed problems; on real problems the number of pivots is usually a small multiple of the number of constraints. Spielman and Teng's smoothed analysis shows that the expected number of steps under small random perturbations is polynomial. Simplex also provides corner solutions, exact dual values and fast warm starts (continuing from the previous basis after a constraint is added); these properties are indispensable in integer programming.
</details>
