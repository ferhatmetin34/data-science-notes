## Why does this topic exist?

Think of the childhood game "twenty questions". Someone thinks of an animal, and you try to find it using only questions that get a yes or no answer. Good players don't open with "Is it a cat?"; they ask things like "Can it fly?" or "Is it kept as a pet?", questions that roughly split the possibilities in half. The more each answer reduces the remaining uncertainty, the fewer questions it takes to reach the target.

A **decision tree** applies this game to data. We have past observations and the known outcome (class) of each one. The tree asks a series of questions, each built on a single feature, such as "is the contract monthly?" or "is the age under 30?", and each question splits the data into two groups. The questions continue until the groups are as "pure" as possible, meaning almost all the observations in a group belong to the same class. When a new observation arrives, we pass it from the top down through these questions; the majority class in the box it ends up in is our prediction.

The biggest appeal of a decision tree is that what it learns can be read by a person: the result is not a formula but a flowchart, and you can tell a manager directly that "customers on monthly contracts and under 30 are the riskiest group". It also needs no feature scaling, can use numeric and categorical variables together, and captures interactions between variables on its own. [Random forest](#bagging) and [gradient boosting](#boosting), among today's strongest models for tabular data, are themselves combinations of hundreds of decision trees, so understanding a single tree well also opens the door to those methods.

> **In real life:** in a hospital emergency department, a triage nurse classifies a patient with a few questions: "Is the patient conscious? Breathing? Is there chest pain?" Each answer sends the patient down a different branch, and at the end a priority colour is reached. That is a hand-designed decision tree. A decision tree in machine learning learns the same kind of chart by itself from past cases.

**In short:** a decision tree is a model that splits the data step by step into pure groups using yes/no questions and gives its result as a readable flowchart.

## How to read a tree

The first question at the very top of the tree is called the **root**. Every question forms a **node** and splits into two **branches**: if the question is true we go left, if false we go right. The end boxes where no more questions are asked are called **leaves**. Every path from the root down to a leaf is a rule in which several conditions are joined by "and". The **depth** of the tree is the number of questions asked from the root to the farthest leaf; a tree with a single question and two leaves is called a **decision stump**.

Let's make it concrete. A subscription company wants to predict which customers will cancel their subscription (churn). It has a small history of 10 customers:

| Customer | Contract | Age group | Churn |
|---|---|---|---|
| 1 | monthly | < 30 | Yes |
| 2 | monthly | < 30 | Yes |
| 3 | monthly | < 30 | Yes |
| 4 | monthly | ≥ 30 | Yes |
| 5 | monthly | ≥ 30 | No |
| 6 | monthly | ≥ 30 | No |
| 7 | yearly | < 30 | No |
| 8 | yearly | < 30 | No |
| 9 | yearly | ≥ 30 | No |
| 10 | yearly | ≥ 30 | No |

As a result of the calculations we'll see below, the tree takes this shape: at the root it asks "is the contract monthly?". None of the 4 customers on yearly contracts left, so the right branch immediately becomes a leaf and predicts "No". Among the 6 monthly customers, however, 4 left and 2 stayed, so the tree asks one more question here: "is the age under 30?". All 3 young monthly customers left, while only one of the 3 monthly customers aged 30 or more left.

```mermaid
graph TD
  A["Monthly contract?<br/>10 customers: 4 Yes, 6 No"] -->|yes| B["Age < 30?<br/>6 customers: 4 Yes, 2 No"]
  A -->|no| C["Leaf: No<br/>4 customers: 0 Yes"]
  B -->|yes| D["Leaf: Yes<br/>3 customers: 3 Yes"]
  B -->|no| E["Leaf: No<br/>3 customers: 1 Yes, 2 No"]
```

If a new customer arrives, say 25 years old with a monthly contract, they take the "yes" branch at the root and again the "yes" branch at the second question, reaching the "Yes, will leave" leaf. In fact the tree gives not only a class but also a **probability**: it looks at what proportion of the training examples in that leaf belong to each class. Let's write this in the usual notation:

$$\hat p_{m,k} = \frac{n_{m,k}}{n_m}, \qquad \text{prediction} = \arg\max_k \hat p_{m,k}$$

**Terms:**
- $m$: a node or leaf in the tree; think of it as a box number here.
- $n_m$: the number of observations that fell into box $m$ during training. In the example, for the leaf of monthly customers aged 30 or more, $n_m = 3$.
- $n_{m,k}$: how many of the observations in that box belong to class $k$. In the same leaf, for the "Yes" class, $n_{m,\text{Yes}} = 1$.
- $\hat p_{m,k}$: the proportion of class $k$ in the box, a number between 0 and 1. The hat ($\hat{\ }$) reminds us that this is not the true probability but an estimate made from data. In the example $\hat p_{m,\text{Yes}} = 1/3 \approx 0.33$.
- $\arg\max_k$: means "for which $k$ is this largest"; so the leaf's prediction is its most common class. In the example leaf, "No" (2/3) wins.

These probabilities become unreliable as leaves get smaller. A leaf holding a single customer gives a 100% churn probability if that customer left, yet this is an overconfident estimate resting on a single observation. We'll come back to this when discussing stopping rules below.

**In short:** the tree moves from root to leaf through questions; each leaf gives the class proportions of the training examples that fell into it as probabilities, and its most common class as the prediction.

## Measuring purity: entropy and Gini

For the tree to pick "the best question" at each step, we first need to express how mixed a group is as a number. Here is an everyday comparison: if a drawer holds only black socks, you know exactly what you'll pull out; the drawer is "pure". If half are black and half white, the colour of the sock you pull is completely uncertain; the drawer is at its most mixed. **Impurity** measures turn exactly this uncertainty into a number: they give 0 for a pure group and take their largest value for the most mixed group. The two most common measures are entropy and Gini.

$$H(m) = -\sum_k \hat p_{m,k}\,\log_2 \hat p_{m,k} \qquad G(m) = 1-\sum_k \hat p_{m,k}^{\,2}$$

**Terms:**
- $H(m)$: the **entropy** of node $m$. It comes from information theory and can be thought of as the answer to "on average, how many yes/no questions does it take to learn the class of an example drawn at random from this group?". In a two-class problem it takes values between 0 and 1; with $k$ classes, between 0 and $\log_2 k$.
- $\log_2$: the base-2 logarithm; $\log_2 \hat p$ is negative because $\hat p$ is less than 1, and the minus sign in front makes the result positive. Some texts and libraries use the natural logarithm ($\ln$); that multiplies every value by the same constant and doesn't change which question gets chosen.
- $G(m)$: the **Gini impurity** of node $m$. Its meaning: if we drew an example at random from the group and stuck a random label on it, again following the proportions in the group, what is the probability of labelling it wrongly? With two classes it ranges from 0 to 0.5.
- $\hat p_{m,k}$: as in the previous section, the proportion of class $k$ in node $m$.

Let's feel it with a few numbers. Suppose 5 of 10 customers left and 5 stayed: $\hat p = (0.5,\ 0.5)$. The entropy is $-(0.5\log_2 0.5 + 0.5\log_2 0.5) = 1$ and the Gini is $1 - (0.25 + 0.25) = 0.5$; both are at their maximum, meaning the group is as mixed as it gets. Now suppose 9 of 10 stayed and 1 left: entropy drops to $0.469$ and Gini to $0.18$. If all stayed, both become 0. In our full churn example there were 4 who left and 6 who stayed; for this root node the entropy comes out at $0.971$ and the Gini at $0.48$, so the data starts out quite mixed.

![Entropy and Gini](gorseller/11_entropi_gini.png)

As the chart shows, the two curves have the same shape: when the share of one class is 0 or 1 (everyone in the same class) both are 0, and when the share is 0.5 (classes evenly split) both reach their peak. In practice they almost always choose the same question. Gini is slightly faster because it needs no logarithm, which is why scikit-learn uses it by default.

**In short:** entropy and Gini measure how mixed a group is; they are 0 for a pure group and largest when the classes are evenly split.

## Choosing the best question: information gain

Now that we can measure how mixed a group is, we can also measure how good a question is. The idea is simple: compare the impurity before the question with the average impurity of the two groups formed after it. The difference is the purity the question "gains". When averaging, we weight each group by its size, because creating a pure group of 2 is not as valuable as creating a pure group of 8.

$$\Delta I = I(m) - \left(\frac{n_L}{n_m}\,I(L) + \frac{n_R}{n_m}\,I(R)\right)$$

**Terms:**
- $I$: the chosen impurity measure; $H$ if we use entropy, $G$ if we use Gini.
- $I(m)$: the impurity of the parent node before splitting.
- $L$ and $R$: the left (condition true) and right (condition false) child nodes formed after the question.
- $n_L / n_m$ and $n_R / n_m$: what share of the parent's examples each child receives; the two add up to 1.
- $\Delta I$: the decrease in impurity. When computed with entropy it is called **information gain**. The larger it is, the better the question; at each node the tree picks the question with the largest $\Delta I$ among all possible questions.

The general notation says the same thing: $Gain = H(D) - \sum_i \frac{|D_i|}{|D|} H(D_i)$; here $D$ is the parent data and $D_i$ are the pieces after the question, and this form also allows questions that split into more than two pieces.

**Let's choose the root in the churn example.** The tree has two candidate questions. First, try "is the contract monthly?". The monthly group has 6 customers, 4 of whom left; this group's entropy is $0.918$. The yearly group has 4 customers and none left; since it's pure, its entropy is 0. The weighted average is $\frac{6}{10}\cdot 0.918 + \frac{4}{10}\cdot 0 = 0.551$. The starting entropy was 0.971, so this question's gain is $0.971 - 0.551 = 0.420$.

Now try "is the age under 30?". In the young group 3 of 5 customers left, in the older group 1 of 5 left. The young group's entropy is $0.971$ and the older group's is $0.722$; since both are the same size, the weighted average is $0.846$, and the gain is only $0.971 - 0.846 = 0.125$. The age question has separated the groups a little, but it hasn't made any group pure. The contract question is much more valuable because it makes one group completely pure; the tree picks contract at the root.

Had we made the same comparison with Gini, the result would not change. The contract question lowers Gini from 0.48 to $\frac{6}{10}\cdot 0.444 = 0.267$ ($\Delta G = 0.213$), whereas the age question only lowers it to $\frac{0.48 + 0.32}{2} = 0.40$ ($\Delta G = 0.08$).

**The second level.** The tree leaves the yearly branch alone because it's already pure. It repeats the same process for the 6 customers in the monthly branch, and this time tries the age question looking only at these 6 people. All 3 young monthly customers left (Gini 0), and one of the 3 older monthly customers left (Gini 0.444). The weighted Gini drops to $\frac{3}{6}\cdot 0 + \frac{3}{6}\cdot 0.444 = 0.222$, a decrease of 0.222. The age question, which looked weak at the root, has become very useful once the contract is known. This is how trees capture **interactions** (when one variable's effect depends on another) without being told to.

This process is called **greedy** and **recursive** splitting. It is greedy because at each step it picks only the best question for that moment and does not consider another question that might lead to a better tree later on. It is recursive because the same process is repeated from scratch in every child node. Finding the best of all possible trees is impossibly expensive computationally, so this shortcut is used, and in practice it usually works well.

**In short:** at each node the tree picks the question that maximises the difference between the impurity before the split and the weighted impurity of the children, then repeats the process in each child.

## Choosing a threshold for numeric variables

For a categorical variable like contract type, the possible questions are limited. But for a numeric variable like the monthly fee, where does the tree find the 175 in "is the fee below 175?". The answer is surprisingly mechanical: it sorts the values, tries the exact midpoint between each pair of consecutive values as a candidate threshold, and picks the best.

Suppose six customers pay monthly fees of 100, 150, 200, 250, 300 and 350 TL, with churn labels in the same order 0, 0, 1, 0, 1, 1 (1 means they left). The Gini at the root is 0.5, because three left and three stayed. The candidate thresholds are 125, 175, 225, 275 and 325. Splitting at 125 makes the left group a single customer who stayed (pure), while 3 of the 5 customers on the right left; the weighted Gini is 0.40. Splitting at 175 puts two customers who stayed on the left (pure) and four customers on the right, three of whom left; the weighted Gini drops to 0.25. At 225 we get 0.444, at 275 again 0.25, and at 325 0.40. The two best thresholds, 175 and 275, are tied; in a tie like this, libraries pick the first one they find. The example also shows that a numeric variable is split into only two pieces at each step, but the same variable can be used again further down the tree with a different threshold.

Because these questions are always built on a single variable (in the form $x_j \le c$), every split on a two-dimensional map is either a vertical or a horizontal line. That's why trees divide the feature space into rectangles parallel to the axes (axis-aligned). If the true boundary is a diagonal line, the tree can only imitate it with a staircase of small steps; you'll see this clearly in the simulation below.

$$x_j \le c$$

**Terms:**
- $x_j$: the $j$-th feature (in the example, the monthly fee).
- $c$: the threshold value; it is tried as the midpoint of consecutive sorted values (175 in the example).
- If the question is true, the observation goes to the left child; if false, to the right child.

**In short:** for a numeric variable the tree tries the midpoints between sorted values one by one and picks the threshold that reduces impurity the most; that's why its boundaries always consist of lines parallel to the axes.

## The many-levels trap: gain ratio

Information gain has a sneaky weakness. Suppose we add a "customer ID" column to the churn table. If we split on it, every customer lands in their own leaf; each leaf holds one person, so impurity is zero, and the gain reaches 0.971, the whole starting entropy. It beats the contract question's gain of 0.420 by a mile. Yet the customer ID says nothing about a new customer; this split is pure memorisation. The problem is that variables with many distinct values can easily "buy" purity by chopping the data into small pieces.

The C4.5 algorithm fixes this by dividing the gain by a **split info** value. Split info measures how many pieces a question splits the data into and how evenly; the formula is the same as entropy, but computed from the shares of the pieces instead of class proportions.

$$\text{GainRatio} = \frac{Gain}{\text{SplitInfo}}, \qquad \text{SplitInfo} = -\sum_i \frac{|D_i|}{|D|}\log_2\frac{|D_i|}{|D|}$$

**Terms:**
- $Gain$: the information gain from above.
- $|D_i| / |D|$: the share of the data that the $i$-th piece receives.
- $\text{SplitInfo}$: the split's own "spread"; it grows for questions that chop the data into many small pieces. Splitting 10 people into 10 single-person pieces gives $\log_2 10 = 3.32$.
- $\text{GainRatio}$: the gain penalised for the number of pieces.

For the customer ID, the gain ratio falls to $0.971 / 3.32 = 0.29$. The contract question splits the data 6 to 4, so its split info is $0.971$ and its gain ratio is $0.420 / 0.971 = 0.43$. Contract moves back into the lead. CART solves the problem a different way: it only ever splits into two, so a many-levelled variable can't shatter the data in one go.

**Worked example: predicting clothing size.** In a classic example, the size of 15 people (8 medium, 4 small, 3 large) is predicted from sex, weight group and height group. Here the logarithm is base 10; as we said above, changing the base changes all values by the same factor and doesn't disturb the ranking.

$$H(D) = \tfrac{4}{15}\log\tfrac{15}{4}+\tfrac{8}{15}\log\tfrac{15}{8}+\tfrac{3}{15}\log\tfrac{15}{3} = 0.4385$$

Each term in the formula corresponds to one class: for example, $\frac{4}{15}\log\frac{15}{4}$ is the contribution to entropy of 4 out of 15 people being size small. ($-p\log p$ and $p\log\frac{1}{p}$ are the same thing.)

| Variable | Gain (ID3) | Split info | Gain ratio (C4.5) | Split Gini |
|---|---|---|---|---|
| Sex | 0.0264 | 0.3001 | 0.088 | 0.5595 |
| Weight | 0.1252 | 0.6470 | 0.194 | 0.4822 |
| **Height** | **0.2648** | 0.6490 | **0.408** | **0.2667** |

All three criteria pick **height** at the root: height gives the largest gain and gain ratio, and the smallest Gini after splitting. (Split Gini is the weighted Gini of the children; smaller is better.) Here the three criteria agreed, but as the customer-ID example shows, they don't always.

Historically several tree algorithms were developed, and they differ mainly in the criterion they use and how they scale:

| Algorithm | Criterion | Feature |
|---|---|---|
| ID3 | Information gain | Favours many-levelled variables |
| C4.5 / C5.0 | Gain ratio | Handles missing data, prunes |
| CART | Gini / variance | Always binary splits, also does regression |
| SLIQ | Gini | Pre-sorting, breadth-first |
| SPRINT | Gini | A separate list per variable, large data |

Another criterion proposed for CART looks at how different the class distributions of the two children are:

$$\Psi(s \mid t) = 2P_LP_R\sum_j\left|P(C_j \mid t_L)-P(C_j \mid t_R)\right|$$

**Terms:**
- $s$: the split (question) being tried; $t$: the node being split; $t_L$, $t_R$: the left and right children.
- $P_L$, $P_R$: the shares of examples going left and right. The product $2P_LP_R$ is largest (0.5) when the two children are the same size, so it rewards balanced splits.
- $P(C_j \mid t_L)$: the proportion of class $j$ in the left child. The sum adds up, for each class, the difference in proportions between the two children; the more different the children are, the more discriminating the question.

On the size data this criterion's highest value appears for the "height ≥ 4" split (0.587); height wins again.

**In short:** variables with many distinct values artificially inflate information gain; gain ratio penalises the gain for the number of pieces, while CART avoids the trap by always splitting in two.

## Simulation: grow the tree, watch it memorise

<!-- sim -->

The simulation has red and blue points on two features (x₁ and x₂), and 10% of the labels are deliberately flipped, so the data contains noise. First, on the "diagonal boundary" data, start the depth at 1 and raise it slowly. Around depth 3, test accuracy climbs to about 83%; when you take the depth to 10, training accuracy passes 98% while test accuracy falls back to 77%. The tree has started drawing tiny single-point rectangles for the noisy points, that is, it has started memorising. Then set "minimum samples per leaf" to 20: however deep the tree goes, it can't form small leaves, and training and test accuracy move closer together.

The "four regions (XOR)" data shows the weakness of greedy splitting. In this pattern no single question gains anything, because wherever you split on x₁ or x₂, red and blue stay half and half on both sides. A problem that two right questions could solve on paper is solved by the tree only at depth 4 or 5, because it can't look ahead.

## Regression trees: numbers in the leaves

Trees can predict not only classes but also a numeric target, such as a house price or a demand quantity. The structure is exactly the same; two things change. First, a leaf no longer stores class proportions but the **average** of the target values of the training examples that fell into it, and that average is the prediction. Second, instead of impurity we use the **sum of squared errors** (or the variance): a good question is one that separates groups whose target values are close to each other.

$$\hat y_m = \frac{1}{n_m}\sum_{i \in m} y_i, \qquad \text{SSE}(m) = \sum_{i \in m}\left(y_i - \hat y_m\right)^2$$

**Terms:**
- $y_i$: the true target value of the $i$-th training example (for instance a price in millions of TL).
- $\hat y_m$: the average of the examples that fell into leaf $m$; this is the prediction for every new observation that lands in that leaf.
- $\text{SSE}(m)$: the sum of squared deviations of the leaf's values from their average; the more spread out the values, the larger it is. Dividing it by $n_m$ gives the variance in the leaf.
- Splitting criterion: the tree picks the question that makes $\text{SSE}(L) + \text{SSE}(R)$ smallest, that is, the one that reduces the error relative to the parent the most.

**Example.** Six flats are 60, 75, 90, 110, 130 and 150 m², with prices of 2.0, 2.4, 2.6, 4.0, 4.4 and 5.0 million TL respectively. With no split at all, we would predict the average, 3.4 million, for every flat; the variance of the prices is 1.253. If we ask "is the size under 100 m²?", the average of the small flats is 2.33 and of the large flats 4.47 million. The variances of the two groups drop to 0.062 and 0.169, with a weighted average of 0.116. A single question has explained 91% of the spread in prices.

The resulting model is a **step function**: it predicts 2.33 million for every flat under 100 m² and 4.47 million for every flat above it. This has an important consequence: the tree can't go beyond the values it saw in training. For a 300 m² flat it still predicts at most 4.47 million (or, in a deeper tree, the average of the largest leaf). A linear regression would extend the trend and predict a much higher price. That's why trees can't **extrapolate** (predict outside the observed range); keep this in mind when forecasting a trend that grows over time.

**In short:** a regression tree predicts the target's average in each leaf, chooses splits that reduce the sum of squared errors the most, and ends up with a step function that can't go beyond the training range.

## When should the tree stop?

A tree that is never stopped keeps splitting until every leaf is pure. On noisy data this means creating separate leaves for individual mislabelled points, that is, memorising the data. Training accuracy approaches 100% but performance on new data falls; it's a textbook case of variance exploding in the [bias-variance](#bias-varyans) balance. A single deep tree is also very **unstable**: changing just a few observations in the training data can change the question at the root and with it the shape of the whole tree.

Several hyperparameters are used to stop the tree early. They all rest on the same idea: preventing groups so small that they are statistically meaningless.

- **max_depth**: how many questions deep the tree may go. It's the most direct limit; values between 3 and 10 are common.
- **min_samples_split**: the minimum number of examples a node must hold to be split.
- **min_samples_leaf**: the minimum number of examples that must remain in each leaf after a split. Its default is 1, which lets single-example leaves give overconfident probabilities like 0% or 100%. A value like 20 or 50 both reduces memorisation and makes leaf probabilities more reliable.
- **max_leaf_nodes**: an upper limit on the total number of leaves.
- **min_impurity_decrease**: how much a split must reduce impurity at least in order to be made.

These settings can stand in for one another, and the best values are chosen with [cross-validation](#capraz-dogrulama).

**In short:** a tree that grows without limits memorises the noise; limits on depth and leaf size make it more general and more reliable.

## Pruning: grow first, cut later

Early stopping has a drawback: sometimes a question that looks useless on its own becomes valuable only together with the question that follows it (remember the XOR example). Early stopping halts before ever asking such a question. **Pruning** does the opposite: it first grows the tree all the way, then inspects the leaves from the bottom up and cuts a subtree whenever turning it into a single leaf doesn't increase the error noticeably. It's like a gardener letting a plant grow freely and then trimming the excess branches.

The **cost-complexity pruning** used by CART captures the balance between "error" and "complexity" in a single formula:

$$R_\alpha(T) = R(T) + \alpha\,|T|$$

**Terms:**
- $T$: the tree being evaluated (or a pruned version of it).
- $R(T)$: the tree's error on the training data, for example the misclassification rate.
- $|T|$: the number of leaves in the tree; it measures complexity.
- $\alpha$: the penalty paid for each extra leaf. In scikit-learn it's called `ccp_alpha`. With $\alpha = 0$ there's no penalty and the largest tree is chosen; as $\alpha$ grows, smaller trees are preferred.
- $R_\alpha(T)$: the penalised total cost; the tree with the smallest value is chosen.

**Example.** Suppose the fully grown tree has 8 leaves and a 10% training error, and its pruned version has 3 leaves and a 14% training error. With $\alpha = 0.01$, the full tree costs $0.10 + 0.01 \cdot 8 = 0.18$ and the pruned tree $0.14 + 0.01 \cdot 3 = 0.17$; the pruned tree wins. With $\alpha = 0.005$ the costs are $0.14$ and $0.155$, and this time the full tree wins. So $\alpha$ answers the question "how much should one extra leaf lower the training error, at minimum?". The right $\alpha$ is also chosen with cross-validation.

**In short:** pruning grows the tree all the way first, then cuts the subtrees that don't raise the error much; in cost-complexity pruning each leaf costs a penalty of $\alpha$.

### C4.5's pruning and missing data

C4.5 first grows the tree fully and then prunes it with two operations:

- **Subtree replacement:** a subtree is replaced by a single leaf that predicts the majority class. Example: the three-leaf subtree under the "Income" node gets 6 of its 40 examples wrong. A single "approve" leaf in its place would get 5 wrong. Since it is simpler and makes fewer errors, the subtree is cut.
- **Subtree raising:** a node's busiest branch is moved up to take the node's own place. Example: of the 100 examples reaching the "Age" node, 90 go to the "Age < 40" branch. That branch's subtree is raised one level, and the 10 examples of the other branch are redistributed into the new subtree. A rarely used branch disappears this way.

C4.5 makes these decisions with a pessimistic error estimate computed from the training data instead of a separate validation set. If a separate validation set exists, the same decisions can be made with it.

**How does C4.5 handle missing data?** In two places:

- **When choosing a question:** information gain is computed only on the rows where the variable is known, then multiplied by the known share. If 20% of the variable's rows are missing and the gain on the known rows is 0.30, the value used is $0.30 \times 0.8 = 0.24$. A variable with many missing values is penalised this way.
- **When sending a row down a branch:** a row with a missing value is **split**. If 70% of the rows go left and 30% right, this row goes left with weight 0.7 and right with weight 0.3. At prediction time the class probabilities of the two leaves are combined with these weights.

## Strengths and weaknesses

The strengths of decision trees make them popular both in teaching and in business. The rules can be read directly and shared with business teams. Features don't need [scaling](#olcekleme), because a threshold question isn't affected by scale: whether the fee is in TL or dollars, the same customers fall on the same side. Outliers barely affect split points. Interactions between variables and nonlinear relationships are captured without being specified. Adding up how much impurity each variable removes in total also gives a variable importance ranking (we discuss the limits of this ranking on the [permutation importance](#feature-importance) page).

The weaknesses are just as clear. A single tree usually can't reach the accuracy of a good logistic regression or an ensemble model. It is very unstable to small changes in the training data. It can only imitate diagonal boundaries with a staircase. In regression it can't go beyond the training range. Greedy splitting can take the wrong first step on patterns like XOR. Most of these weaknesses are fixed by methods that combine many trees: [bagging and random forest](#bagging) reduce instability by averaging many trees, and [boosting](#boosting) builds trees one after another so that each corrects the previous one's mistakes. That's why a single tree is used today mostly where interpretability comes first, and as the building block of ensemble methods.

**In short:** trees are readable models that need no scaling and capture interactions; but on their own they are unstable and of limited accuracy, so they are usually used as part of ensemble methods.

## In Python

The code below builds the churn table, trains a tree and prints the rules it learned as text. It then searches for the best `ccp_alpha` for cost-complexity pruning with cross-validation on a realistic dataset.

```python
import numpy as np
import pandas as pd
from sklearn.tree import DecisionTreeClassifier, export_text
from sklearn.model_selection import cross_val_score
from sklearn.datasets import load_breast_cancer

# 1) The 10-customer churn example from this page
df = pd.DataFrame({
    "monthly": [1, 1, 1, 1, 1, 1, 0, 0, 0, 0],
    "young":   [1, 1, 1, 0, 0, 0, 1, 1, 0, 0],
    "churn":   [1, 1, 1, 1, 0, 0, 0, 0, 0, 0],
})
tree = DecisionTreeClassifier(criterion="entropy", random_state=0)
tree.fit(df[["monthly", "young"]], df["churn"])
print(export_text(tree, feature_names=["monthly", "young"]))
# New customers: leaf probabilities
new = pd.DataFrame({"monthly": [1, 1], "young": [1, 0]})
print(pd.DataFrame(tree.predict_proba(new),
                   columns=["stays", "leaves"], index=["monthly-young", "monthly-older"]))

# 2) Pruning: choose ccp_alpha with cross-validation
X, y = load_breast_cancer(return_X_y=True)
path = DecisionTreeClassifier(random_state=0).cost_complexity_pruning_path(X, y)
rows = []
for a in path.ccp_alphas[::3]:
    m = DecisionTreeClassifier(random_state=0, ccp_alpha=a)
    score = cross_val_score(m, X, y, cv=5).mean()
    leaves = m.fit(X, y).get_n_leaves()
    rows.append({"ccp_alpha": round(a, 4), "leaves": leaves, "cv_accuracy": round(score, 3)})
print(pd.DataFrame(rows))
```

In the first output you'll see the tree choose `monthly` at the root, and in the second table that the churn probability for a monthly customer aged 30 or more is about 0.33. In the pruning table you can watch the number of leaves fall quickly as $\alpha$ grows, while cross-validation accuracy first rises and then falls.

## Test yourself

<details><summary>1. A node holds 8 customers and all of them kept their subscription. What are its entropy and Gini, and does the tree keep splitting it?</summary>

Both are 0, because the group is completely pure: there is no uncertainty about the class of a randomly chosen customer. Splitting a pure node can't reduce impurity any further, so the tree leaves it as a leaf.
</details>

<details><summary>2. In the churn example the age question gained only 0.125 at the root, but in the monthly branch it lowered Gini from 0.444 to 0.222. What does this show?</summary>

The effect of age depends on the contract type: among yearly customers age makes no difference, while among monthly customers all the young ones left. That's an interaction, and the tree captures it on its own by asking the age question only in the monthly branch.
</details>

<details><summary>3. A "transaction ID" column that is different for every row was added to a dataset, and ID3 chose it at the root. Why, and how is it fixed?</summary>

A column whose every value is different splits the data into pure single-row leaves, so information gain takes its largest value, but that's pure memorisation. Gain ratio penalises this column by dividing the gain by the split info (as large as $\log_2 n$ here); the best fix is not to give such ID columns to the model at all.
</details>

<details><summary>4. A regression tree was trained on monthly sales from 2020 to 2024. What problem appears when forecasting 2026?</summary>

The tree's predictions are leaf averages and can't exceed the largest value seen in training. If sales follow a rising trend, the 2026 forecast stays flat at around the 2024 level. You need to model the trend separately (for example by making the difference or the growth rate the target) or use a model that can extend the trend.
</details>

<details><summary>5. Why does a tree trained with min_samples_leaf = 1 often show exactly 0 and 1 in its predict_proba output?</summary>

Leaves can shrink down to a single training example, so many leaves are pure and $\hat p_{m,k}$ comes out as either 0 or 1. These probabilities rest on single observations and are overconfident. Raising min_samples_leaf or pruning the tree makes the probabilities more realistic; if needed, [calibration](#kalibrasyon) is applied on top.
</details>

<details><summary>6. In cost-complexity pruning with α = 0.02, is the 8-leaf tree with 10% error or the 3-leaf tree with 14% error chosen?</summary>

The full tree costs $0.10 + 0.02 \cdot 8 = 0.26$ and the pruned tree $0.14 + 0.02 \cdot 3 = 0.20$. The pruned tree has the lower cost and is chosen. As $\alpha$ grows, small trees gain the advantage.
</details>
