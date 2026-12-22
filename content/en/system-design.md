## Why this topic exists

In its early days a system runs comfortably on a single server. As users grow the questions change: why does the page sometimes take 3 seconds, why did everything slow down when the server hit 90% utilization, what does adding one more server buy, can we promise "at most 9 hours of downtime a year", how many servers and how much disk does a new feature need? **System design** is the work of answering these questions with measurable concepts.

This page covers four core concepts: **latency** (how long a request takes), **throughput** (how many requests are handled per unit of time), **scalability** (how the system grows as load rises) and **availability** (how much of the time the system is up). It also shows SLA/SLO/SLI and pencil-and-paper capacity estimates (back-of-the-envelope estimates) with examples. Architecture options are on the [Architecture styles](#mimari-stiller) page, caching and load distribution on [Load balancing, caching](#cache-lb), splitting data across servers on [Replication, sharding](#replication-sharding), and the consistency trade-off on [CAP theorem](#cap).

## Latency and throughput

**Latency** is the time from the start to the end of a single request: from the user pressing the button until the answer arrives. **Throughput** is the amount of work the system completes per unit of time: requests per second (QPS, RPS) or megabytes per second. The two are different things: on a motorway, latency is one car's journey time and throughput the number of cars passing per hour. Adding a lane raises throughput but does not make a single car faster.

### Percentiles, not the average

Latency is not a single number but a distribution. The average misleads, because a few very slow requests pull it up, or many fast requests hide the slow ones. That is why **percentiles** are used:

- **p50 (median):** Half of requests are faster than this; the typical user's experience.
- **p95, p99:** 95%, 99% of requests are faster than this. The remaining 1% slice is called **tail latency**.
- **p99.9:** In very large systems, even one slow request in a thousand means millions of users a day.

Tail latency matters because the users who produce the most data and send the most requests are usually the most valuable users, and most slow requests land on them.

### Why tail latency grows: fan-out

A modern page does not call a single server but many services at once (profile, recommendations, cart, ads). The page waits until the slowest answer arrives. Even if each service is slow on only 1% of requests, the chance of at least one slow answer when calling N services at once is:

$$P(\text{at least one slow}) = 1 - (1 - p)^N$$

**Terms:**
- $p$: the chance that a single service answers slowly (here above its p99, so 0.01).
- $N$: the number of services the page calls at once.
- $(1-p)^N$: the chance that all N services answer fast; subtracting from 1 leaves the chance that at least one is slow.

| N (services) | 1 | 5 | 10 | 50 | 100 |
|---|---|---|---|---|---|
| At least one slow answer | 1.0% | 4.9% | 9.6% | 39.5% | 63.4% |

On a page touching 100 services, 63% of requests experience at least one service's p99 latency; each service's "rare" bad day becomes the page's ordinary day. That is why large systems monitor individual services' p99 and even p99.9, and use techniques such as sending the same request to a backup as well (**hedged requests**) or setting timeouts against slow answers.

### Orders of magnitude of latency

To evaluate a design in your head you need the rough durations of basic operations. Exact values depend on hardware; what matters is the order of magnitude:

| Operation | Approximate time | Scaled so 1 ns = 1 second* |
|---|---|---|
| Read from processor cache (L1) | ~1 ns | 1 second |
| Read from main memory | ~100 ns | ~2 minutes |
| Random read from SSD | ~100 µs | ~1 day |
| Network round trip within a data centre | ~0.5 ms | ~6 days |
| Seek on a spinning disk (HDD) | ~5–10 ms | ~2–4 months |
| Intercontinental round trip (İstanbul–US east coast) | ~100–150 ms | ~3–5 years |

\* How long the others take if 1 ns were 1 second.

The lessons of this table are simple: memory is many times faster than disk, and the same data centre many times faster than another continent. Making 50 sequential database calls for one page costs 50 times one call; that is why caching and batching requests matter. Servers close to users (CDNs, regional data centres) are the only way past the limit set by the speed of light.

**In short:** Latency is a request's duration, throughput the work per unit of time. Look at p95/p99, not the average; on pages touching many services, individual services' rare slowness becomes ordinary.

## Utilization and latency: the queueing effect

If a server can handle 100 requests per second on average (10 ms per request), sending it 90 requests per second seems like "90% full, still room". But because requests arrive at random rather than evenly, at some moments they come back to back and wait in a queue. In the simplest queueing model assuming random arrivals and random service times (**M/M/1**), the average time a request spends in the system is:

$$W = \frac{1}{\mu - \lambda} = \frac{1/\mu}{1 - \rho}, \qquad \rho = \frac{\lambda}{\mu}$$

**Terms:**
- $\lambda$ (lambda): the arrival rate of requests, requests per second.
- $\mu$ (mu): the server's service capacity, requests per second; $1/\mu$ is a single request's average service time.
- $\rho$ (rho): utilization, the ratio of incoming load to capacity; as it approaches 1 the server is never idle.
- $W$: the average total time a request spends in the system (waiting in the queue + service).

The $1 - \rho$ in the denominator explains everything: when utilization goes from 50% to 90%, the denominator falls from 0.5 to 0.1 and latency multiplies by five. With a 10 ms service time (formula and a 1.5-million-request simulation, in the Python section):

| Utilization | Mean (formula) | Mean (simulation) | p50 (formula) | p99 (formula) | p99 (simulation) |
|---|---|---|---|---|---|
| 50% | 20 ms | 20.1 ms | 13.9 ms | 92 ms | 92.5 ms |
| 80% | 50 ms | 49.8 ms | 34.7 ms | 230 ms | 231 ms |
| 90% | 100 ms | 101.8 ms | 69.3 ms | 461 ms | 473 ms |
| 95% | 200 ms | 211.5 ms | 138.6 ms | 921 ms | 1,100 ms |
| 99% | 1,000 ms | 923 ms | 693 ms | 4,605 ms | 4,099 ms |

**How to read the table:** Although the service time is the same (10 ms) on every row, the time the user sees grows rapidly with utilization; at 99% utilization the mean reaches 1 second and p99 4.6 seconds. The simulation hits the formula very well at low utilization; above 95% the results are unstable even over millions of requests, because the queue builds up and drains over long stretches. That itself shows the system becomes unpredictable at high utilization. The rule of thumb in practice comes from here: servers are kept at 60–70% utilization on average, so that load spikes do not push latency past the "knee".

A close relative of this model is **Little's law**: the average number of jobs in a system is $L = \lambda W$. At 80% utilization, $\lambda = 80$ requests/s and $W = 0.05$ s, so on average 4 requests are in the server. Little's law needs no distribution assumption; it holds for every queue, from the number of customers in a shop to the number of open connections in a database. For example, a database receiving 500 queries per second at 20 ms each runs 10 queries at once on average; its connection pool should be at least that large.

**In short:** Latency does not grow linearly with utilization but with $1/(1-\rho)$. Running servers close to 100% is not using capacity efficiently; it is making users wait.

## Scalability: what happens when load grows?

**Scalability** is the ability to keep performance by adding resources as load grows. There are two ways:

| | Vertical scaling (scale up) | Horizontal scaling (scale out) |
|---|---|---|
| What is done? | Make the server bigger: more CPUs, memory, faster disk | Add more servers and spread the load among them |
| Advantage | The application does not change, consistency is easy, running one machine is simple | Nearly unlimited, the system keeps running if a server fails, commodity hardware |
| Disadvantage | Has a ceiling, large machines are disproportionately expensive, a single point of failure | The application must be designed for it (stateless), distributed systems complexity (network, consistency) |
| Typical use | Databases (especially at first), single-server services | Web and app servers, big data processing, NoSQL |

The precondition for horizontal scaling is **stateless** services: it must not matter which server a request goes to. State such as a user session is kept not in the server's memory but in a shared place (Redis, a database); the load balancer can then send requests to any server. Scaling stateful components such as databases horizontally is much harder and needs the techniques on the [Replication, sharding](#replication-sharding) page.

Scaling is also limited by the part of the work that cannot be done in parallel. By **Amdahl's law**, if a share $s$ of the work is sequential, even unlimited servers give at most $1/s$ speed-up: if 5% of the work is sequential, the speed-up cannot pass 20 times. In real systems the coordination cost between servers (locks, network traffic) grows with the number of servers, and past some point adding servers can slow the system down; Neil Gunther's **Universal Scalability Law** measures this effect. Parallelism and Amdahl's law are also covered with numbers on the [Trino/Presto](#trino-mpp) page.

**In short:** Scale vertically first (simple), and horizontally when you reach the ceiling. For horizontal scale make services stateless; stateful layers (the database) are the hardest part to scale.

## Availability: how much of the time is the system up?

**Availability** is the share of total time the system is working, usually expressed by its number of "nines":

| Availability | Downtime per year | Downtime per month |
|---|---|---|
| 99% ("two nines") | 87.6 hours (~3.65 days) | 438 minutes (~7.3 hours) |
| 99.9% ("three nines") | 8.76 hours | 43.8 minutes |
| 99.99% ("four nines") | 52.6 minutes | 4.4 minutes |
| 99.999% ("five nines") | 5.3 minutes | 26 seconds |

Each extra nine cuts the allowed downtime tenfold and usually multiplies cost by more than ten. Five nines means 5 minutes a year; not even enough for a person to notice the problem and step in, which is why it requires automatic failover.

Availability can also be expressed with two numbers:

$$A = \frac{\text{MTBF}}{\text{MTBF} + \text{MTTR}}$$

**Terms:**
- **MTBF** (mean time between failures): the average time between two failures.
- **MTTR** (mean time to repair): the average time to fix a failure.

A system with one failure a month, each fixed in 30 minutes, has 99.931% availability. If repair time drops to 5 minutes, it rises to 99.988%. This shows that one of the most effective ways to raise availability is not to reduce failures but to **notice fast and fix fast**: good monitoring and alerts, automatic restarts, releases that can be rolled back in one step.

### System availability from components

If a request passes through several components, the system works only when all of them work. For **serial** components availabilities multiply; for **parallel** (redundant) components all copies must fail at once:

$$A_{\text{serial}} = A_1 \times A_2 \times \dots \times A_n, \qquad A_{\text{parallel}} = 1 - (1 - A)^k$$

**Terms:**
- $A_i$: the availability of the i-th component.
- $k$: how many redundant copies of a component there are.
- $(1-A)^k$: the chance that all $k$ copies are down at the same time (copies are assumed to fail independently).

Let a web application consist of a load balancer (99.99%), app servers (99.9% each) and a database (99.95%):

| Design | Total availability | Downtime per year |
|---|---|---|
| 1 app server, 1 database | 99.840% | 841 minutes (~14 hours) |
| 2 app servers, 1 database | 99.940% | 316 minutes (~5.3 hours) |
| 3 app servers, 1 database | 99.940% | 315 minutes |
| 2 app servers, 2 database copies | 99.990% | ~53 minutes |

**How to read the table:** The second app server cuts downtime from 841 to 316 minutes. The third buys almost nothing, because the weak link is now the single database: almost all the downtime comes from there. Adding a database copy cuts downtime sixfold again. The lesson: to raise availability, find the weakest link first and remove single points of failure. The calculation carries a caveat: copies are assumed to fail independently. Two servers in the same data centre go down together in the same power cut or the same software bug; the real gain shrinks by those shared causes. That is why copies are spread across availability zones or regions.

**In short:** Serial components lower availability, redundant components raise it. Remove single points of failure first, then shorten repair time (MTTR).

## SLA, SLO and SLI

Availability and latency targets are discussed in a three-layer language:

- **SLI (service level indicator):** The measured indicator. "Share of requests answered successfully in the last 30 days", "p99 latency of requests".
- **SLO (service level objective):** The target the team sets itself. "The share of successful requests will be above 99.9%", "p99 latency will be under 300 ms".
- **SLA (service level agreement):** A promise to customers with consequences. "If monthly availability falls below 99.5%, 10% of the fee is refunded". An SLA is usually looser than the SLO, so the team notices problems before the promise is broken.

An SLO also has an **error budget**: a monthly 99.9% SLO means a right to 43.8 minutes of downtime a month. If the budget is not spent, the team can release new features quickly; once it is used up, new releases stop and the focus turns to reliability. This approach comes from Google's Site Reliability Engineering (SRE) practice and ties the conflict between speed and reliability to a numerical rule. 100% is not a target: it is both impossible and pointless, since users' own internet connections are not 100% either.

## Back-of-the-envelope estimates

The first step to knowing whether a design is feasible is a rough capacity estimate. The aim is not an exact number but the order of magnitude: 1 server, 10, or 1,000; gigabytes or petabytes? A hypothetical example: a service recording a city's public transit card taps.

| Step | Assumption or calculation | Result |
|---|---|---|
| Daily taps | assumption | 8,000,000 |
| Average rate | 8,000,000 / 86,400 s | ~93 taps/s |
| Peak rate | 15% of daily taps in the busiest hour: 1,200,000 / 3,600 | ~333 taps/s (3.6 times the average) |
| Record size | assumption | 200 bytes |
| Yearly raw data | 8,000,000 × 200 bytes × 365 | ~584 GB |
| With 3 copies | × 3 | ~1.75 TB |
| Peak write bandwidth | 333 × 200 bytes | ~0.07 MB/s |
| Servers needed | peak / (2,000 requests/s × 60% target utilization) | 1 (2 for redundancy) |

**How to read the table:** The estimate says several important things. The peak, not the average, drives the design; morning and evening hours are several times the average. Write load and bandwidth are small, so the job fits on one good server and an ordinary database; building a distributed NoSQL cluster here would be needless complexity. What really grows is the data accumulating over time: it reaches terabytes in a few years, which suggests moving old data to compressed Parquet files and cheap storage (see [Data formats](#veri-formatlari)). This kind of estimate is also used to see how a wrong assumption changes the result: even with 10 times as many daily taps, peak writes are 3,333 taps per second and still fit on a few servers.

Some handy roundings: a day has about 100,000 seconds (86,400); 1 million requests a day ≈ 12 requests per second; a year ≈ 3 × 10⁷ seconds.

**In short:** Before designing, estimate roughly: average and peak request rate, data size and growth rate, bandwidth. It often shows the system is smaller than assumed and prevents needless complexity.

## How the concepts connect

These four concepts are not independent. Running servers at higher utilization to raise throughput increases latency. Redundancy added for availability raises cost, but also lowers latency by spreading load. Horizontal scale helps availability (losing one server does not stop the system) but brings the consistency problems of distributed systems; that trade-off is the topic of the [CAP theorem](#cap) page. A good design states each decision's effect on these four dimensions explicitly.

## Pros and cons

| Decision | Pros | Cons |
|---|---|---|
| **Vertical scaling** | Simple, the application does not change, consistency is easy | A ceiling, expensive, a single point of failure |
| **Horizontal scaling** | Near-unlimited growth, fault tolerance | Requires stateless design, distributed systems complexity |
| **Redundancy** | Raises availability multiplicatively | Cost, consistency between copies, shared failure causes |
| **High utilization** | Hardware used efficiently | Latency and unpredictability rise fast, no room for spikes |
| **Tight SLO** | User trust, a clear target | Cost, slower feature delivery |

## Where do sources differ?

| Topic | One view | The other view | On this page |
|---|---|---|---|
| What utilization is safe? | Some capacity guides target 70–80% | Queueing theory and SRE sources recommend 50–60% for latency-sensitive services | 60–70%; choose by latency sensitivity |
| Average or percentile? | Older monitoring practice tracks average latency | Dean and Barroso ("The Tail at Scale") and the SRE book stress p99 and above | Percentiles taken as the basis |
| Validity of the M/M/1 model | Textbooks use M/M/1 as the basic model | Practitioners note real traffic is burstier and the real curve can bend earlier | The model used for direction; verify with real measurements |
| Latency tables | The classic "numbers every programmer should know" list reflects 2010s hardware | On current hardware SSDs and networks are much faster; the orders of magnitude still hold | Approximate orders of magnitude given |
| Availability calculation | Formulas assume independent failures | Most real outages come from shared causes (software releases, configuration, region outages) | Formula and this limitation described together |

<!-- sim -->

## With Python

The code below produces the page's numbers: mean and p99 latency by utilization in an M/M/1 queue (formula and a 1.5-million-request simulation), Little's law, tail latency probability under fan-out, the downtime equivalent of the nines, the availability of serial and redundant components, MTBF/MTTR, and the capacity estimate of the transit example. Simulation results may vary slightly because of randomness, especially at high utilization.

```python
import numpy as np
import pandas as pd
pd.set_option("display.width", 200)
rng = np.random.default_rng(5)

# 1) Queue: a server handles on average mu = 100 requests per second (10 ms each).
#    Requests arrive at random (Poisson). How does waiting grow as utilization rho = lambda / mu rises?
#    In the M/M/1 model the total time (waiting + service) is exponential with mean 1 / (mu - lambda).
mu, n = 100.0, 1_500_000
rows = []
for rho in [0.5, 0.8, 0.9, 0.95, 0.99]:
    lam = rho * mu
    arrival = rng.exponential(1 / lam, n); service = rng.exponential(1 / mu, n)
    wait = np.zeros(n)                                     # Lindley: W_{k+1} = max(0, W_k + S_k - A_{k+1})
    for k in range(n - 1):
        wait[k + 1] = max(0.0, wait[k] + service[k] - arrival[k + 1])
    t = (wait + service)[n // 10:] * 1000                  # ms, warm-up period dropped
    rows.append({"utilization": rho, "mean (formula)": round(1000 / (mu - lam), 1), "mean (sim)": round(t.mean(), 1),
                 "p50 (formula)": round(1000 * np.log(2) / (mu - lam), 1), "p99 (formula)": round(1000 * np.log(100) / (mu - lam), 1),
                 "p99 (sim)": round(np.percentile(t, 99), 1)})
print(pd.DataFrame(rows).to_string(index=False))

# Little's law: average number of requests in the system L = lambda x W
lam, W = 80.0, 1 / (mu - 80.0)
print("Little's law, utilization 0.8: L =", round(lam * W, 2), "requests (M/M/1 formula rho/(1-rho) =", round(0.8 / 0.2, 2), ")")

# 2) Tail latency amplification: a page calls N services at once, each slow with probability 1% (above its p99)
for N in [1, 5, 10, 50, 100]:
    formula = 1 - 0.99 ** N
    sim = (rng.random((100_000, N)) < 0.01).any(axis=1).mean()
    print(f"N = {N:>3}: chance of at least one slow reply: formula {formula:.3f}, simulation {sim:.3f}")

# 3) Availability: how much downtime per year?
for a in [0.99, 0.999, 0.9999, 0.99999]:
    mins = (1 - a) * 365 * 24 * 60
    print(f"{a * 100:g}%: {mins / 60:.2f} hours per year ({mins:.1f} minutes), {mins / 12:.1f} minutes per month")

# Serial and parallel components: load balancer -> app servers -> database
lb, app, db = 0.9999, 0.999, 0.9995
def parallel(a, k): return 1 - (1 - a) ** k
for k in [1, 2, 3]:
    total = lb * parallel(app, k) * db
    print(f"{k} app servers: total availability {total:.5f}, {(1 - total) * 525600:.0f} minutes of downtime per year")
print("With 2 database copies as well (and 2 app servers):", round(lb * parallel(app, 2) * parallel(db, 2), 5))
# MTBF and MTTR: one failure a month, each fixed in 30 minutes
mtbf, mttr = 30 * 24 * 60, 30
print("MTBF/(MTBF+MTTR) =", round(mtbf / (mtbf + mttr), 5), "| if MTTR drops to 5 minutes:", round(mtbf / (mtbf + 5), 5))

# 4) Back-of-the-envelope estimate (hypothetical): a city's transit card taps
daily = 8_000_000           # taps per day (assumption)
record_bytes = 200          # one tap record
peak_share = 0.15           # share of daily taps in the busiest hour
avg_qps = daily / 86400
peak_qps = daily * peak_share / 3600
yearly_gb = daily * record_bytes * 365 / 1e9
print(f"average {avg_qps:.0f} taps/s | busiest hour {peak_qps:.0f} taps/s ({peak_qps / avg_qps:.1f} times)")
print(f"yearly raw data {yearly_gb:.0f} GB, {3 * yearly_gb:.0f} GB with 3 copies | peak write bandwidth {peak_qps * record_bytes / 1e6:.2f} MB/s")
server_capacity = 2_000     # requests/s one server handles safely (assumption), target utilization 60%
print("servers needed (peak, 60% utilization):", int(np.ceil(peak_qps / (server_capacity * 0.6))))
```

Output:

```
 utilization  mean (formula)  mean (sim)  p50 (formula)  p99 (formula)  p99 (sim)
        0.50            20.0        20.1           13.9           92.1       92.5
        0.80            50.0        49.8           34.7          230.3      231.2
        0.90           100.0       101.8           69.3          460.5      473.3
        0.95           200.0       211.5          138.6          921.0     1099.5
        0.99          1000.0       923.0          693.1         4605.2     4098.8
Little's law, utilization 0.8: L = 4.0 requests (M/M/1 formula rho/(1-rho) = 4.0 )
N =   1: chance of at least one slow reply: formula 0.010, simulation 0.011
N =   5: chance of at least one slow reply: formula 0.049, simulation 0.050
N =  10: chance of at least one slow reply: formula 0.096, simulation 0.097
N =  50: chance of at least one slow reply: formula 0.395, simulation 0.397
N = 100: chance of at least one slow reply: formula 0.634, simulation 0.632
99%: 87.60 hours per year (5256.0 minutes), 438.0 minutes per month
99.9%: 8.76 hours per year (525.6 minutes), 43.8 minutes per month
99.99%: 0.88 hours per year (52.6 minutes), 4.4 minutes per month
99.999%: 0.09 hours per year (5.3 minutes), 0.4 minutes per month
1 app servers: total availability 0.99840, 841 minutes of downtime per year
2 app servers: total availability 0.99940, 316 minutes of downtime per year
3 app servers: total availability 0.99940, 315 minutes of downtime per year
With 2 database copies as well (and 2 app servers): 0.9999
MTBF/(MTBF+MTTR) = 0.99931 | if MTTR drops to 5 minutes: 0.99988
average 93 taps/s | busiest hour 333 taps/s (3.6 times)
yearly raw data 584 GB, 1752 GB with 3 copies | peak write bandwidth 0.07 MB/s
servers needed (peak, 60% utilization): 1
```

How to read the output: the first table is the source of the table in the queueing section; formula and simulation are almost identical at low utilization, while the simulation fluctuates at 95% and above. The Little's law line agrees with M/M/1's own formula (4 requests). In the fan-out lines formula and simulation match to the third decimal. The availability lines show the equivalent of the nines and why the third app server buys nothing. The last lines are the results of the back-of-the-envelope estimate.

## Common problems and how to fix them

| Problem | Symptom | How to fix it |
|---|---|---|
| Watching average latency | The average looks fine while users complain | Track p50, p95, p99; use percentile charts on dashboards |
| High utilization | Latency suddenly explodes at busy hours | Keep target utilization at 60–70%, set up autoscaling, plan capacity for the peak |
| Single point of failure | Everything stops when the single database or load balancer goes down | At least two copies in every layer; spread copies across availability zones |
| Session state kept on the server | Users get logged out under horizontal scaling | Move state to a shared place (Redis, database), make services stateless |
| Sequential calls to many services | Page time grows with the number of services | Make calls in parallel, use batch queries, add caching |
| Tail latency | A few slow services slow down the whole page | Timeouts, hedged requests, fallback answers for slow dependencies (graceful degradation) |
| Long repair times | Failures are rare but each takes hours | Monitoring and alerts, automatic restarts, fast rollback |
| Over-sized design | A complex distributed system for a small job | Do a back-of-the-envelope estimate first; use one server where one server is enough |
| Unrealistic SLO | The target is constantly missed or costs explode | Derive the SLO from user needs and manage it with an error budget |

## Test yourself

<details><summary>1. A service's average latency is 80 ms and its p99 is 2 seconds. What does this tell you, and why does it matter?</summary>

Most requests are fast, but one in every 100 takes longer than 2 seconds. A page calling this service at the same time as others, or the many requests in one user session, often hits this slow slice; on a page touching 10 services, about 10% of requests experience at least one slow answer. The average hides this problem completely.
</details>

<details><summary>2. A server can handle 200 requests per second. 180 requests per second arrive. By the M/M/1 model, what is the average latency? What happens if one more server is added?</summary>

Utilization is 180/200 = 0.9; average latency is 1/(200 − 180) = 50 ms (although the service time is only 5 ms). Spread evenly over two servers, each gets 90 requests, utilization becomes 0.45 and latency drops to 1/(200 − 90) ≈ 9.1 ms: doubling capacity cuts latency to under a fifth.
</details>

<details><summary>3. A system has a load balancer at 99.99%, an app layer at 99.9% and a database at 99.9% availability. What is the total availability, roughly, and which improvement is most effective?</summary>

Serial components multiply: 0.9999 × 0.999 × 0.999 ≈ 0.9979, about 18 hours of downtime a year. The two weakest links are the app layer and the database; adding a copy to both (each 1 − 0.001² ≈ 0.999999) brings the total up to the load balancer's level, about 99.99%.
</details>

<details><summary>4. A database receives 1,200 queries per second and each takes 25 ms on average. How large should the connection pool be at least?</summary>

By Little's law, L = λW = 1,200 × 0.025 = 30. On average 30 queries run at once; the pool should be kept a little above this for spikes. If the pool is below 30, requests wait in a queue for a connection and latency rises.
</details>

<details><summary>5. What is the error budget of a monthly 99.95% SLO? If a 20-minute outage happened in the first week of the month, what should the team do?</summary>

In a 30-day month, (1 − 0.9995) × 43,200 minutes ≈ 21.6 minutes. The 20-minute outage has used almost the whole budget; risky releases should be postponed until the end of the month, the root cause fixed, and reliability work prioritized.
</details>

<details><summary>6. A photo sharing app expects 2 million photo uploads a day, 2 MB per photo on average. What are the yearly storage and the average upload bandwidth, roughly?</summary>

2 × 10⁶ × 2 MB = 4 TB a day; about 1.46 PB a year, around 4.4 PB with three copies. The average upload rate is 4 TB / 86,400 s ≈ 46 MB/s, several times that at peak hours. This scale calls for keeping photos not in a database but in object storage (such as S3) and serving frequently accessed ones through a CDN.
</details>

## Sources

- M. Kleppmann, *Designing Data-Intensive Applications*, Chapter 1 (reliability, scalability, maintainability; percentiles and tail latency).
- B. Beyer et al. (Google), *Site Reliability Engineering*, chapters on SLI/SLO/SLA and error budgets.
- J. Dean, L. A. Barroso, "The Tail at Scale", Communications of the ACM, 2013.
- M. Harchol-Balter, *Performance Modeling and Design of Computer Systems* (the M/M/1 queue, Little's law).
- A. Xu, *System Design Interview*, chapters on capacity estimation and scaling.
- N. J. Gunther, *Guerrilla Capacity Planning* (Universal Scalability Law).
