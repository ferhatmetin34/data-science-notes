## Why this topic?

In supervised learning the correct answer is given for every example: this e-mail is spam, this customer will churn. In many problems there is no such label; all we know is how good the outcome was **at the end** of a sequence of decisions. A chess program does not learn "this was the right move" after each move; it wins or loses at the end of the game. A warehouse robot, a pricing system or a campaign engine deciding the order of offers shown to a customer has the same structure: today's decision changes tomorrow's situation, and the reward arrives late. **Reinforcement learning** (RL) is an **agent** learning, by trial and error while interacting with an **environment**, the behaviour that maximises total reward in the long run. This page covers the mathematical framework of RL (the Markov decision process), the Bellman equations, the algorithms that come from them (value iteration, Q-learning, SARSA, policy gradient), and when RL works and when it does not.

**In short:** In problems where the right answer is not given, decisions affect later situations and reward arrives late, RL learns by trial and error a decision rule (a policy) that maximises long-run total reward.

## Agent, environment and reward

Interaction in RL is a loop. At each time $t$ the agent sees the environment's **state** $s_t$ and chooses an **action** $a_t$; the environment responds with a **reward** $r_{t+1}$ and a new state $s_{t+1}$.

<svg viewBox="0 0 440 170" width="100%" style="max-width:520px" role="img" aria-label="The agent-environment loop: the agent chooses an action, the environment returns a reward and a new state">
<rect x="30" y="55" width="120" height="60" rx="10" fill="#1c7ed6" fill-opacity=".15" stroke="#1c7ed6"/><text x="90" y="82" font-size="14" text-anchor="middle" fill="currentColor">Agent</text><text x="90" y="100" font-size="11" text-anchor="middle" fill="currentColor">policy π(a | s)</text>
<rect x="290" y="55" width="120" height="60" rx="10" fill="#2f9e44" fill-opacity=".15" stroke="#2f9e44"/><text x="350" y="82" font-size="14" text-anchor="middle" fill="currentColor">Environment</text><text x="350" y="100" font-size="11" text-anchor="middle" fill="currentColor">P(s′ | s, a), R</text>
<path d="M150 70 Q220 20 290 70" fill="none" stroke="currentColor" stroke-width="1.5" marker-end="url(#rlen)"/><text x="220" y="36" font-size="12" text-anchor="middle" fill="currentColor">action aₜ</text>
<path d="M290 100 Q220 150 150 100" fill="none" stroke="currentColor" stroke-width="1.5" marker-end="url(#rlen)"/><text x="220" y="148" font-size="12" text-anchor="middle" fill="currentColor">reward rₜ₊₁ and new state sₜ₊₁</text>
<defs><marker id="rlen" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 z" fill="currentColor"/></marker></defs>
</svg>

The agent's goal is not a single reward but the sum of future rewards. This sum is called the **return**:

$$G_t = r_{t+1} + \gamma\, r_{t+2} + \gamma^2 r_{t+3} + \dots = \sum_{k=0}^{\infty} \gamma^k\, r_{t+k+1}$$

**Terms:**
- $G_t$: the discounted total reward collected after time $t$ (the return).
- $r_{t+k+1}$: the reward received $k$ steps later.
- $\gamma \in [0, 1)$: the **discount factor**. It sets today's value of a future reward: with $\gamma = 0$ the agent cares only about the next reward; as $\gamma$ approaches 1 the distant future matters as much as today. It is the same idea as the discount rate in finance, and $\gamma < 1$ also keeps the infinite sum finite.

The agent's behaviour is defined by a **policy** $\pi(a \mid s)$: the probability of choosing action $a$ in state $s$. A deterministic policy assigns a single action to each state. The goal of RL is to find the policy that maximises the expected return.

**In short:** The agent sees states, chooses actions and receives rewards; its goal is to learn the policy that maximises the return, the discounted total reward, and $\gamma$ sets how far ahead it cares.

## Markov decision processes and value functions

The mathematical model of this interaction is the **Markov decision process** (MDP), made of five parts: the set of states $\mathcal S$, the set of actions $\mathcal A$, the transition probabilities $P(s' \mid s, a)$, the reward function $R(s, a, s')$ and $\gamma$. "Markov" says the future depends only on the current state and action, and the past carries no information beyond that; this is the assumption of the [Markov chains](#markov) page with actions added.

We measure how good a policy is with two **value functions**:

$$V^\pi(s) = \mathbb E_\pi\big[G_t \mid s_t = s\big], \qquad Q^\pi(s, a) = \mathbb E_\pi\big[G_t \mid s_t = s,\; a_t = a\big]$$

**Terms:**
- $V^\pi(s)$: the **state value**; the expected return if we start from state $s$ and follow policy $\pi$.
- $Q^\pi(s, a)$: the **action value**; the expected return if in state $s$ we first take action $a$ and then follow $\pi$.
- $\mathbb E_\pi$: the expectation over the randomness of both the policy and the environment.

The $Q$ function is more useful in practice: with $Q$ in hand we can decide without knowing the environment's model, by picking the action with the largest $Q$ in each state.

The return has a recursive structure: $G_t = r_{t+1} + \gamma G_{t+1}$. Taking expectations gives the **Bellman equations**. For the values of the best policy:

$$V^*(s) = \max_{a} \sum_{s'} P(s' \mid s, a)\big[R(s, a, s') + \gamma\, V^*(s')\big], \qquad Q^*(s, a) = \sum_{s'} P(s' \mid s, a)\big[R(s, a, s') + \gamma \max_{a'} Q^*(s', a')\big]$$

**Terms:**
- $V^*$, $Q^*$: the value functions of the best (optimal) policy.
- $\max_a$: choosing the best action; the equation says "the best value today is the immediate reward of the best action plus the discounted best value of the state reached".
- $\sum_{s'} P(s' \mid s, a)[\dots]$: the average over possible next states if the environment is random.

The Bellman equation splits a large problem into a one-step decision and "the value of the rest"; this is the core principle of [dynamic programming](#optimizasyon) (Bellman's principle of optimality). The best policy can be read off directly: $\pi^*(s) = \arg\max_a Q^*(s, a)$.

**In short:** An MDP consists of states, actions, transition probabilities, rewards and $\gamma$. Value functions are the long-run value of a state or an action, and the Bellman equation writes that value as "immediate reward plus the discounted value of the next state".

## When the model is known: value iteration

If the transition probabilities and rewards are known, the Bellman equation can be solved directly. **Value iteration** starts from any initial values and applies the Bellman equation repeatedly as an update rule: $V_{k+1}(s) \leftarrow \max_a \sum_{s'} P(s' \mid s, a)[R + \gamma V_k(s')]$. With $\gamma < 1$ this update is a **contraction**: the largest difference between two value estimates shrinks by at least a factor $\gamma$ at every step. So, whatever the start, it converges to a single fixed point, $V^*$. **Policy iteration** alternates two steps: it computes the value of the current policy (policy evaluation), then improves the policy by choosing the best action in each state under those values (policy improvement); it stops when the policy no longer changes.

**Worked example.** Take a corridor of three rooms with an exit to the right of room 3. In each room you can move left or right; each move gives reward $-1$, moving from room 3 to the exit gives $+10$ and ends the game. Moving left in room 1 hits the wall and stays put. $\gamma = 0.9$ and all values start at 0.

<svg viewBox="0 0 440 120" width="100%" style="max-width:520px" role="img" aria-label="A three-room corridor, the exit and the converged state values">
<rect x="20" y="30" width="90" height="50" fill="none" stroke="currentColor"/><rect x="110" y="30" width="90" height="50" fill="none" stroke="currentColor"/><rect x="200" y="30" width="90" height="50" fill="none" stroke="currentColor"/>
<rect x="310" y="30" width="90" height="50" rx="8" fill="#2f9e44" fill-opacity=".2" stroke="#2f9e44"/>
<text x="65" y="22" font-size="12" text-anchor="middle" fill="currentColor">room 1</text><text x="155" y="22" font-size="12" text-anchor="middle" fill="currentColor">room 2</text><text x="245" y="22" font-size="12" text-anchor="middle" fill="currentColor">room 3</text><text x="355" y="22" font-size="12" text-anchor="middle" fill="currentColor">exit</text>
<text x="65" y="60" font-size="14" text-anchor="middle" fill="#1c7ed6">V = 6.2</text><text x="155" y="60" font-size="14" text-anchor="middle" fill="#1c7ed6">V = 8</text><text x="245" y="60" font-size="14" text-anchor="middle" fill="#1c7ed6">V = 10</text><text x="355" y="60" font-size="14" text-anchor="middle" fill="#2f9e44">+10</text>
<text x="65" y="100" font-size="18" text-anchor="middle" fill="currentColor">→</text><text x="155" y="100" font-size="18" text-anchor="middle" fill="currentColor">→</text><text x="245" y="100" font-size="18" text-anchor="middle" fill="currentColor">→</text>
<text x="300" y="112" font-size="11" text-anchor="middle" fill="currentColor">each move −1</text>
</svg>

In each iteration the value of both actions is computed for each room and the larger is chosen. For example, in iteration 2 for room 2: moving right gives $-1 + 0.9 \times V_1(\text{room } 3) = -1 + 0.9 \times 10 = 8$; moving left gives $-1 + 0.9 \times V_1(\text{room } 1) = -1 + 0.9 \times (-1) = -1.9$. The larger is 8.

| iteration | V(room 1) | V(room 2) | V(room 3) | what happened? |
|---|---|---|---|---|
| 0 | 0 | 0 | 0 | start |
| 1 | $-1$ | $-1$ | **10** | only room 3 "sees" the exit reward |
| 2 | $-1.9$ | **8** | 10 | room 2 learns room 3's value: $-1 + 0.9 \times 10$ |
| 3 | **6.2** | 8 | 10 | room 1 learns room 2's value: $-1 + 0.9 \times 8$ |
| 4 | 6.2 | 8 | 10 | no change: converged |

The table shows how value iteration works: the exit's reward spreads back one room per iteration. This spreading is called a **backup**. The best policy is "move right" in every room, and room 1's value is $-1 - 0.9 + 0.81 \times 10 = 6.2$: the cost of two moves plus the discounted exit reward.

**In short:** When the model is known, value iteration applies the Bellman equation repeatedly, spreading reward back across states, and converges to the best value function because $\gamma < 1$.

## What does $\gamma$ change?

$\gamma$ is not just a technical parameter but a preference that defines the agent's patience. Take a corridor with $+1$ two steps to the left of the start and $+10$ six steps to the right; moves are free. The value of going left is $\gamma \cdot 1$, of going right $\gamma^5 \cdot 10$, and they are equal when $\gamma^4 = 0.1$, that is $\gamma \approx 0.562$.

| $\gamma$ | value of going left | value of going right | agent's choice |
|---|---|---|---|
| 0.3 | 0.300 | 0.027 | left, the nearby $+1$ |
| 0.5 | 0.500 | 0.312 | left |
| 0.55 | 0.550 | 0.503 | left |
| 0.6 | 0.600 | 0.778 | right, the distant $+10$ |
| 0.9 | 4.783 | 5.905 | right |

With a low $\gamma$ the agent is impatient and takes the small nearby reward; with a high $\gamma$ it finds waiting worthwhile. (At $\gamma = 0.9$ the value of going left exceeds 1, because an agent that steps left can still act optimally from there and turn back to the $+10$ on the right.) In practice $\gamma$ is usually chosen between 0.9 and 0.999; a very high $\gamma$ slows learning and increases the variance of value estimates.

**In short:** $\gamma$ is the agent's patience: a small $\gamma$ prefers the near, small reward, a large $\gamma$ the distant, large one.

## When the model is unknown: TD learning, Q-learning and SARSA

In most real problems $P$ and $R$ are unknown; the agent can only collect experience. **Model-free** methods replace the expectation in the Bellman equation by samples from real experience. **Monte Carlo** methods wait until an episode ends and use the actual return; they are unbiased but have high variance. **Temporal difference** (TD) methods update after a single step and use the **estimated** value of the next state (bootstrapping): slightly biased but with much lower variance, and they learn before the episode ends.

The best-known TD method is **Q-learning** (Watkins, 1989). After each transition $(s, a, r, s')$:

$$Q(s, a) \leftarrow Q(s, a) + \alpha\,\Big[\underbrace{r + \gamma \max_{a'} Q(s', a')}_{\text{TD target}} - Q(s, a)\Big]$$

**Terms:**
- $Q(s, a)$: the current estimate of the action value.
- $r$: the reward received in the transition; $s'$: the state reached.
- $r + \gamma \max_{a'} Q(s', a')$: the **TD target**; a one-sample estimate of the Bellman optimality equation.
- The bracket: the **TD error** $\delta$; how surprised the estimate is by the new information.
- $\alpha \in (0, 1]$: the **learning rate**; how far the estimate moves towards the target.

**SARSA** makes the same update with one difference: in the target, instead of $\max_{a'} Q(s', a')$ it uses the value $Q(s', a')$ of the action the agent **actually chose** in $s'$. The name comes from the five items used in the update: $(s, a, r, s', a')$.

This small difference answers two different questions. To explore, the agent sometimes chooses a random action (**ε-greedy**: random with probability $\varepsilon$, the best known action with probability $1 - \varepsilon$; the exploration-exploitation balance of the [multi-armed bandits](#bandit) page). Q-learning, using the max in its target, learns the value of the best policy without exploration; this is called **off-policy**. SARSA learns the value of the policy it actually follows, exploration included; this is called **on-policy**.

**Worked example.** In a transition let $Q(s, a) = 2$, the reward $r = -1$, $\gamma = 0.9$, $\alpha = 0.5$. In the next state the best action's value is 5, but the agent picked a random action through ε-greedy whose value is $-20$ (for example a step towards a cliff).

| step | Q-learning | SARSA |
|---|---|---|
| value used for the next state | $\max_{a'} Q(s', a') = 5$ | value of the chosen action $Q(s', a') = -20$ |
| TD target $r + \gamma \cdot$ value | $-1 + 0.9 \times 5 = 3.5$ | $-1 + 0.9 \times (-20) = -19$ |
| TD error $\delta$ = target $- Q(s, a)$ | $3.5 - 2 = 1.5$ | $-19 - 2 = -21$ |
| new $Q(s, a) = 2 + 0.5\,\delta$ | **2.75** | **$-8.5$** |

Q-learning stays optimistic, "I will do my best in the next state", and raises $Q$. SARSA takes into account "in the next state I sometimes choose a bad action" and lowers $Q$. Near a dangerous region this difference decides the behaviour.

**Cliff walking.** In Sutton and Barto's classic example the agent goes from the bottom left to the bottom right of a 4 × 12 grid; falling off the cliff in the bottom row gives $-100$ and sends it back to the start.

<svg viewBox="0 0 492 196" width="100%" style="max-width:600px" role="img" aria-label="The cliff walking grid: Q-learning goes along the cliff edge, SARSA along the top row">
<g stroke="currentColor" stroke-opacity=".3" fill="none">
<rect x="6" y="6" width="480" height="160"/>
<line x1="6" y1="46" x2="486" y2="46"/><line x1="6" y1="86" x2="486" y2="86"/><line x1="6" y1="126" x2="486" y2="126"/>
<line x1="46" y1="6" x2="46" y2="166"/><line x1="86" y1="6" x2="86" y2="166"/><line x1="126" y1="6" x2="126" y2="166"/><line x1="166" y1="6" x2="166" y2="166"/><line x1="206" y1="6" x2="206" y2="166"/><line x1="246" y1="6" x2="246" y2="166"/><line x1="286" y1="6" x2="286" y2="166"/><line x1="326" y1="6" x2="326" y2="166"/><line x1="366" y1="6" x2="366" y2="166"/><line x1="406" y1="6" x2="406" y2="166"/><line x1="446" y1="6" x2="446" y2="166"/>
</g>
<rect x="46" y="126" width="400" height="40" fill="#ffa8a8"/><text x="246" y="151" font-size="13" text-anchor="middle" fill="#c92a2a">cliff: −100</text>
<text x="26" y="152" font-size="15" text-anchor="middle" fill="currentColor">S</text><text x="466" y="152" font-size="15" text-anchor="middle" fill="currentColor">G</text>
<polyline points="26,146 26,106 466,106 466,146" fill="none" stroke="#e03131" stroke-width="4" stroke-linejoin="round"/>
<polyline points="26,146 26,26 466,26 466,146" fill="none" stroke="#1c7ed6" stroke-width="4" stroke-linejoin="round" stroke-dasharray="8 4"/>
<text x="140" y="186" font-size="12" fill="#e03131">Q-learning: 13 steps, reward −13</text><text x="320" y="186" font-size="12" fill="#1c7ed6">SARSA: 17 steps, reward −17</text>
</svg>

In the 30-repetition experiment in the Python section ($\varepsilon = 0.1$, $\alpha = 0.2$, 500 episodes), Q-learning's greedy path always runs right along the cliff edge and finds the shortest path (reward $-13$). SARSA's path goes along the top row in 73% of runs (median reward $-17$). But during training, while exploration continues, the picture reverses: Q-learning's average reward over the last 100 episodes is $-48.6$, SARSA's $-23.4$. Walking along the cliff edge, Q-learning's random steps taken with probability ε often send it over. Which one is "better" depends on the question: if exploration will be switched off after training, Q-learning; if mistakes made while learning are a real cost (a robot falling, a bad offer to a customer), SARSA.

**In short:** Q-learning and SARSA are TD methods that estimate the Bellman equation from individual experiences. Q-learning learns the value of the best policy without exploration (off-policy), SARSA learns the value of the policy being followed (on-policy) and therefore avoids the risks of exploration.

## Large problems: function approximation, DQN and policy gradient

The methods above keep a table cell for every state-action pair. In chess, or with a video game's screen image, the number of states is astronomical and a table is impossible. The fix is to represent $Q(s, a)$ approximately with a parameterised function, for example a neural network, as $Q(s, a; \theta)$ (**function approximation**). This allows generalisation across similar states.

**DQN** (deep Q-network; Mnih et al., 2015) made this approach famous by learning Atari games from screen pixels. Combining Q-learning directly with a neural network is unstable, because consecutive experiences are very similar and the target itself depends on the network being learned. DQN introduced two fixes: **experience replay** (transitions are stored in a memory and learned from in random order) and a **target network** (the TD target is computed with a separate, slowly updated copy of the network). Sutton and Barto show that when function approximation, bootstrapping and off-policy learning come together, the convergence guarantee is lost, and they call this the **deadly triad**.

Another route is to parameterise the policy directly instead of a value function. **Policy gradient** methods increase the expected return $J(\theta)$ of the policy $\pi_\theta(a \mid s)$ by gradient ascent. The **policy gradient theorem** gives this gradient in a form that can be computed without a model of the environment:

$$\nabla_\theta J(\theta) = \mathbb E_{\pi_\theta}\big[\nabla_\theta \log \pi_\theta(a_t \mid s_t)\; \big(G_t - b(s_t)\big)\big]$$

**Terms:**
- $J(\theta)$: the expected return of the policy; the objective to maximise.
- $\nabla_\theta \log \pi_\theta(a_t \mid s_t)$: the direction that increases the probability of the chosen action.
- $G_t$: the return actually collected after that action.
- $b(s_t)$: the **baseline**, usually the state's estimated value $V(s_t)$; it does not change the gradient's expectation but reduces its variance.
- $G_t - b(s_t)$: the **advantage**; positive if the action did better than expected, negative if worse.

It reads intuitively: increase the probability of actions that turned out better than expected and decrease that of actions that turned out worse. In its simplest form this is the **REINFORCE** algorithm. Methods that learn the baseline with a separate network are called **actor-critic**: the actor learns the policy, the critic the value function. **PPO** (proximal policy optimization), with a clipping that prevents the policy from changing too much in one update, is the most widely used member of this family today; it is also used to train large language models with human feedback (RLHF; see the [adapting LLMs](#llm-uyarlama) page). Policy gradient methods work naturally with continuous action spaces (robot joint angles) and stochastic policies; in exchange their variance is high and they need many samples.

| family | what is learned? | strength | weakness | example |
|---|---|---|---|---|
| Value-based | $Q(s, a)$; the policy is read off with $\arg\max$ | Sample-efficient, can learn from off-policy data | Hard with continuous actions, can be unstable with function approximation | Q-learning, DQN |
| Policy-based | $\pi_\theta(a \mid s)$ directly | Continuous actions, stochastic policies | High variance, needs many samples | REINFORCE |
| Actor-critic | Both policy and value | Lowers the variance of policy gradient | Two networks must be tuned together | A2C, PPO, SAC |
| Model-based | A model of the environment, $P$ and $R$; plans with it | Learns with far fewer interactions | Model errors accumulate | Dyna, AlphaZero (with known rules) |

**In short:** In large state spaces $Q$ or the policy is represented by a neural network. DQN stabilises Q-learning with replay and a target network; policy gradient methods learn the policy directly by reinforcing actions that do better than expected.

## When to use RL, and when not to

The areas where RL shines share a structure: decisions are sequential, today's decision changes the future state, and trial is cheap or a good simulator exists. Games (AlphaGo for Go, Atari), robot control trained in a simulator, data centre cooling and energy management, ad bidding, inventory and dynamic pricing, and aligning language models with human preferences are examples. In recommender systems and CRM, situations where what a customer is shown today changes their interest tomorrow, that is, where long-term customer value matters, can also be modelled with RL.

On the other hand, if decisions do not affect each other, that is, if each decision can be judged on its own, RL is needless complexity: supervised learning is enough for predicting from past data, and [multi-armed bandits](#bandit) for finding the best option by trying. A bandit problem is in fact a single-state MDP. If trial and error is expensive or dangerous in the real world (medical treatment, credit decisions), an agent exploring in the live environment is unacceptable; then **offline RL**, which learns only from past data, is needed, and it is hard because of the problem of estimating the value of actions the past policy never tried.

**In short:** RL is strong in problems with sequential, mutually dependent decisions where trial is cheap or can be simulated; for independent decisions, supervised learning or bandit methods are simpler and more reliable.

## Limitations and how to address them

- **Sample inefficiency.** Model-free methods may need millions of interactions. *How to address:* Train in a simulator, use model-based methods, experience replay, start from human demonstrations (imitation learning).
- **Reward design.** The agent can maximise the designed reward in unexpected ways (**reward hacking**); for example, circling around an object that gives points in a racing game instead of completing laps. *How to address:* Define the reward close to the real goal, add intermediate rewards (reward shaping) in a potential-based way, inspect the behaviour by eye.
- **Exploration.** In sparse-reward environments random exploration may never reach the reward. *How to address:* Optimistic initial values, exploration bonuses (curiosity, count-based), goal-conditioned learning.
- **Instability.** Function approximation, bootstrapping and off-policy learning together can diverge. *How to address:* Target networks, experience replay, methods such as PPO that limit the size of updates.
- **Safety in the real world.** Mistakes made during exploration are a real cost. *How to address:* On-policy and cautious methods (as in the SARSA example), constrained MDPs, evaluating first in a simulator and on offline data.
- **The Markov assumption.** If the agent cannot see the whole state (partially observable), the past matters too. *How to address:* Add the last few observations to the state, use policies with memory such as RNNs, the POMDP framework.

## Where do the sources differ?

| Topic | Sutton and Barto (Reinforcement Learning: An Introduction) | Bertsekas (dynamic programming and optimal control) | Mnih et al. (DQN), Schulman et al. (PPO) | Russell and Norvig (AIMA) |
|---|---|---|---|---|
| Viewpoint | Learning; TD learning at the centre | Control theory and optimisation | Scalable deep RL engineering | The agent concept in AI |
| Reward and cost | Reward is maximised | Cost is minimised; the same apart from the sign | Reward, often clipped | Utility |
| Convergence | Guaranteed for tabular methods; deadly triad warning | Contraction and fixed-point theory in detail | Empirical; stability tricks more than theory | Briefly |
| Featured methods | Monte Carlo, TD, SARSA, Q-learning, policy gradient | Value and policy iteration, rollout, approximate DP | DQN, replay, target network, PPO | Value iteration, Q-learning, policy search |

## Simulation: cliff walking

<!-- sim -->

A few things worth trying:

- With the defaults (Q-learning, $\varepsilon = 0.1$, $\alpha = 0.2$, 500 episodes) the greedy path runs along the cliff edge and finds the shortest path (reward $-13$), but the average reward of the last 100 training episodes is $-47.8$.
- Switch to SARSA: the path goes along the top row (reward $-17$) and the average training reward rises to $-28.2$. Change the new run value to look at other repetitions; SARSA sometimes uses the second row too (reward $-15$).
- Raise $\varepsilon$ to 0.25: Q-learning's average training reward drops to $-129$, SARSA stays at $-36.6$ and its path is still along the top row. The more exploration there is, the more it is worth accounting for it.
- Lower $\varepsilon$ to 0.01: the two algorithms' training rewards come close ($-19.5$ and $-17.3$).
- Raise $\alpha$ to 0.5 with SARSA: the Q values stay noisy, and in this run the greedy path enters a loop and does not reach the goal.
- Lower the number of episodes to 30: the agent has not yet learned a path to the goal.

## In Python

We ran four experiments: checking the value iteration table of the corridor example; comparing the Q-learning and SARSA updates for the same transition; the choice between a near, small reward and a distant, large one as a function of $\gamma$; and a 30-repetition comparison of Q-learning and SARSA on cliff walking.

```python
import numpy as np, pandas as pd
pd.set_option("display.width", 120)

# 1) Hand-worked example: a 3-room corridor, exit on the right gives +10, each move −1, γ = 0.9; value iteration
g = 0.9; V = np.zeros(4); rows = []
for k in range(1, 6):
    Y = V.copy()
    for s in range(3):
        right = (10 if s == 2 else -1 + g * V[s + 1])       # moving right from room 3 reaches the exit
        left = -1 + g * V[max(s - 1, 0)]                  # moving left in room 1 means staying put
        Y[s] = max(right, left)
    V = Y; rows.append([k] + list(np.round(V[:3], 2)))
print(pd.DataFrame(rows, columns=["iteration", "V(room 1)", "V(room 2)", "V(room 3)"]).to_string(index=False))

# 2) One TD update: Q-learning and SARSA targets for the same transition
Q_sa, r, alpha, maxQ, Q_chosen = 2.0, -1.0, 0.5, 5.0, -20.0
for name, nxt in [("Q-learning", maxQ), ("SARSA", Q_chosen)]:
    target = r + g * nxt; d = target - Q_sa
    print(f"{name:10s} target = {target:6.2f}  TD error = {d:6.2f}  new Q = {Q_sa + alpha * d:6.2f}")

# 3) What γ means: a corridor with +1 two steps to the left of the start and +10 six steps to the right
def prefer(g, n=9, start=2):
    V = np.zeros(n)
    for _ in range(200):
        Y = V.copy()
        for s in range(1, n - 1):
            q = []
            for s2 in (s - 1, s + 1):
                q.append(1 if s2 == 0 else 10 if s2 == n - 1 else g * V[s2])
            Y[s] = max(q)
        V = Y
    left = 1 if start - 1 == 0 else g * V[start - 1]; right = g * V[start + 1]
    return round(left, 3), round(right, 3), "left (+1)" if left > right else "right (+10)"
print(pd.DataFrame([[gg, *prefer(gg)] for gg in (0.3, 0.5, 0.55, 0.6, 0.9, 0.99)],
                   columns=["γ", "value of going left", "value of going right", "choice"]).to_string(index=False))
print("theoretical crossover: γ^4 = 0.1 → γ =", round(0.1 ** 0.25, 3))

# 4) Cliff walking (4 × 12): Q-learning and SARSA, ε = 0.1, α = 0.2, 500 episodes, 30 repetitions
H, W, start, goal = 4, 12, (3, 0), (3, 11); A = [(-1, 0), (1, 0), (0, -1), (0, 1)]
def move(s, a):
    r_, c_ = min(max(s[0] + A[a][0], 0), H - 1), min(max(s[1] + A[a][1], 0), W - 1)
    if r_ == 3 and 1 <= c_ <= 10: return start, -100, False
    return (r_, c_), -1, (r_, c_) == goal
def train(alg, seed, eps=0.1, alpha=0.2, n=500):
    rng = np.random.default_rng(seed); Q = np.zeros((H, W, 4)); returns = []
    def choose(s):
        if rng.random() < eps: return int(rng.integers(4))
        return int(rng.choice(np.flatnonzero(Q[s] == Q[s].max())))
    for _ in range(n):
        s = start; a = choose(s); G = 0
        for _ in range(1000):
            s2, r, done = move(s, a); G += r; a2 = choose(s2)
            t = r if done else r + (Q[s2].max() if alg == "Q-learning" else Q[s2][a2])
            Q[s][a] += alpha * (t - Q[s][a]); s, a = s2, a2
            if done: break
        returns.append(G)
    s, G, route = start, 0, [start]
    for _ in range(60):                                   # greedy (ε = 0) path after training
        s, r, done = move(s, int(np.argmax(Q[s]))); G += r; route.append(s)
        if done: break
    return np.mean(returns[-100:]), (G if done else np.nan), min(p[0] for p in route)
table = []
for alg in ("Q-learning", "SARSA"):
    res = np.array([train(alg, sd) for sd in range(30)])
    table.append([alg, round(res[:, 0].mean(), 1), np.nanmedian(res[:, 1]), round(np.mean(~np.isnan(res[:, 1])), 2),
                  round(np.mean(res[:, 2] == 2), 2), round(np.mean(res[:, 2] == 0), 2)])
print(pd.DataFrame(table, columns=["algorithm", "training reward (last 100)", "greedy path reward (median)", "share reaching goal",
                                   "share along cliff edge", "share via top row"]).to_string(index=False))
```

```text
 iteration  V(room 1)  V(room 2)  V(room 3)
         1       -1.0       -1.0       10.0
         2       -1.9        8.0       10.0
         3        6.2        8.0       10.0
         4        6.2        8.0       10.0
         5        6.2        8.0       10.0
Q-learning target =   3.50  TD error =   1.50  new Q =   2.75
SARSA      target = -19.00  TD error = -21.00  new Q =  -8.50
   γ  value of going left  value of going right      choice
0.30                0.300                 0.027   left (+1)
0.50                0.500                 0.312   left (+1)
0.55                0.550                 0.503   left (+1)
0.60                0.600                 0.778 right (+10)
0.90                4.783                 5.905 right (+10)
0.99                9.321                 9.510 right (+10)
theoretical crossover: γ^4 = 0.1 → γ = 0.562
 algorithm  training reward (last 100)  greedy path reward (median)  share reaching goal  share along cliff edge  share via top row
Q-learning                       -48.6                        -13.0                 1.00                     1.0               0.00
     SARSA                       -23.4                        -17.0                 0.97                     0.0               0.73
```

What the results show:

- **The hand calculations check out.** The corridor values reach 6.2, 8 and 10 at iteration 3 and stay there. In the TD example Q-learning raises $Q$ to 2.75 and SARSA lowers it to $-8.5$.
- **$\gamma$ sets patience.** With $\gamma \le 0.55$ the agent goes to the nearby $+1$, with $\gamma \ge 0.6$ to the distant $+10$; the theoretical crossover is 0.562.
- **Q-learning learns the shortest path, SARSA the safe one.** Q-learning's greedy path runs along the cliff edge in all 30 runs (reward $-13$); SARSA's path goes along the top row in 73% of runs (median reward $-17$) and uses the cliff edge in none.
- **While learning, the picture reverses.** Over the last 100 training episodes the average reward is $-48.6$ for Q-learning and $-23.4$ for SARSA. SARSA's greedy path enters a loop and misses the goal in 3% of runs; with a constant $\alpha$ the Q values do not fully converge.

## Common problems and how to fix them

**The agent learns nothing; the reward is always the same.** The reward is too sparse and random exploration does not reach it. *Fix:* Add intermediate rewards, optimistic initial values, an exploration bonus, or start with shorter episodes.

**The agent maximises the reward in an unexpected way.** The reward function does not fully reflect the real goal (reward hacking). *Fix:* Watch the agent's behaviour, tie the reward to the real goal and add penalties for unwanted behaviour.

**The training curve is jumpy and performance suddenly collapses.** The learning rate is high or updates are too large; in deep RL this is the deadly triad at work. *Fix:* Lower $\alpha$, use a target network and replay, move to clipped updates such as PPO, and average results over several seeds.

**A policy that is good in the simulator fails in the real environment.** The simulator does not fully reflect reality (the sim-to-real gap). *Fix:* Train while randomly varying simulator parameters (domain randomization), fine-tune with real data.

**Training is over but the agent still behaves randomly.** ε-greedy is being used at evaluation too. *Fix:* Use the greedy policy at evaluation and decrease $\varepsilon$ during training.

## Test yourself

<details><summary>1. What three features set RL apart from supervised learning?</summary>

The correct action is not given, only a reward; the reward can arrive late, so the value of a decision appears only in later steps; and the agent's decisions change the data it will see in the future, so exploration and exploitation must be balanced.
</details>

<details><summary>2. What does the Bellman equation say, and why does value iteration converge?</summary>

It says the best value of a state is the immediate reward of the best action plus the discounted best value of the state reached. Value iteration applies this equation repeatedly as an update; with $\gamma < 1$ the update is a contraction, shrinking the largest difference between two estimates by at least a factor $\gamma$ at each step, and it converges to a single fixed point, $V^*$.
</details>

<details><summary>3. What is the only difference between Q-learning and SARSA, and why do they learn different paths in cliff walking?</summary>

In the TD target Q-learning uses the largest $Q$ value in the next state, SARSA the $Q$ value of the action actually chosen. Q-learning learns the value of the best policy without exploration, so it picks the shortest path along the cliff edge. SARSA accounts for ε-greedy exploration possibly sending it over the cliff and picks a longer but safe path.
</details>

<details><summary>4. An agent can take a reward of 1 at the next step or a reward of 10 at step 5. Which does it choose with $\gamma = 0.5$, and with $\gamma = 0.6$?</summary>

The reward at the next step comes undiscounted: its value is 1. The reward at step 5 is discounted 4 times: for $\gamma = 0.5$, $0.5^4 \times 10 = 0.625$, so the agent picks the nearby 1. For $\gamma = 0.6$ it is $0.6^4 \times 10 = 1.296$, and the agent chooses to wait for the 10.
</details>

<details><summary>5. In a problem, one offer is shown to each customer, and the offer is assumed not to affect later behaviour. Is RL needed?</summary>

No. If decisions do not affect each other there are no state transitions, and the problem reduces to a single-state MDP, a bandit problem. Supervised learning is enough for predicting from past data, and multi-armed bandit methods for finding the best offer by trying. RL becomes meaningful if the offer changes the customer's future interest.
</details>
