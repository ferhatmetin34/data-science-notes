## Why does this topic matter?

In the previous topics we saw data copied to and split across several machines. That makes a system strong, but it raises a new question: **what happens when the machines can't talk to each other?** Networks break, machines slow down, messages get lost or arrive twice. In a distributed system these are not "if" questions but "when" questions.

This page answers three questions:

- **CAP and PACELC:** what choices are we forced to make when the network breaks, and when it doesn't?
- **Consistency models:** what exactly does "consistent data" mean? Which level is enough, and when?
- **Fault tolerance:** what techniques keep a system working despite failures? (timeouts, retries, backoff, idempotency, circuit breakers, consensus)

These are part of a data engineer's daily work. A pipeline writing the same data twice, a Kafka message processed twice, an API call timing out and being retried all belong to this topic.

> **In real life:** Think of a bank with two branches. The phone line between them goes down. A customer wants to withdraw money at one branch. The bank can either say "the line is down, we can't do this right now" (choosing consistency), or say "fine, go ahead" and try to reconcile the accounts once the line is back (choosing availability). In the second case, the customer might have withdrawn the same money at both branches. The CAP theorem says this choice can't be avoided.

## 1. The CAP theorem

CAP stands for three properties:

- **C, Consistency:** every read sees the most recently written value. All the copies behave like a single copy.
- **A, Availability:** every working machine answers every request (with a result, not an error).
- **P, Partition tolerance:** the system keeps working when the network between machines breaks.

The theorem says: **when the network splits (a partition), you can have only one of C and A.**

A common misreading is "pick two of three". But in a distributed system you can't prevent the network from breaking; P isn't a choice, it's a fact of life. The real choice is: **what will you do at the moment the network splits?**

- **CP:** keep consistency. The side that can't reach a majority rejects or holds the request. Users may see errors, but never wrong data.
- **AP:** keep availability. Every side accepts requests. Users always get an answer, but the sides may see different data for a while. Once the network is back, the differences have to be merged.

**Worked example.** A stock system has 3 copies: 2 in Istanbul, 1 in Frankfurt. Stock is 5. The network splits, and each city wants to sell one item.

- **In a CP system:** the Istanbul side has 2 of the 3 copies, so the majority is there. The sale is accepted and stock becomes 4. Frankfurt alone is not a majority, so it **rejects** the sale. Result: the stock is right (4), but the customer in Frankfurt saw an error.
- **In an AP system:** both sides accept the sale. Istanbul says "stock 4", and Frankfurt also says "stock 4". In reality 2 items were sold, so the true stock is **3**. If the network comes back and "last write wins" is used, the result is 4 and one sale is lost. A correct merge needs to store "how many were removed", not "what the stock became".

Try both scenarios yourself in the figure below.

<!-- fig:cpap -->

**Which one to choose?** It depends on the data:

| data | choice | why |
|---|---|---|
| bank balance, payments | CP | a wrong balance costs far more than an error |
| last item in stock, airline seat | CP | the same seat must not be sold twice |
| social media like count | AP | nobody minds seeing 1,201 instead of 1,203 |
| shopping basket | AP | not being able to add to the basket is worse than it briefly looking stale |
| product reviews, recommendation lists | AP | a few seconds' delay doesn't matter |

## 2. PACELC: there's a choice even when the network is fine

CAP only describes the moment the network splits. But most of the time the system is healthy. **PACELC** adds:

> If there is a **P**artition, choose between **A** and **C**; **E**lse, choose between **L**atency and **C**onsistency.

Why? Because consistency means copies waiting for each other, and waiting takes time.

**By hand.** A database in Istanbul keeps a copy in Frankfurt. The round trip between the cities is 40 ms. A local write takes 2 ms.

- **Synchronous replication (choose C):** every write waits for Frankfurt to say "got it": 2 + 40 = **42 ms**.
- **Asynchronous replication (choose L):** the write is confirmed at once: **2 ms**. But if the Istanbul machine fails at that moment, the latest writes can be lost.

40 ms per write may look small. But if one user request makes 10 writes, the difference is 400 ms.

| system | during a partition | normally |
|---|---|---|
| PostgreSQL (with synchronous replication) | C | C (accepts the latency) |
| Cassandra, DynamoDB (default settings) | A | L (low latency) |
| MongoDB (default settings) | C | close to C |
| Spanner, CockroachDB | C | C (accepts the latency) |

## 3. Consistency models

"Consistent" means different things in different systems. The most important ones, from strongest to weakest:

**Strong consistency (linearizability):** the system behaves as if there were a single copy. Once a write finishes, anyone who reads sees the new value.
- *Example:* Ayşe withdrew 100 TL and got the "done" message. A second later, when Mehmet checks the balance, he must see 100 TL less.
- *Cost:* latency, and unavailability during a partition.

**Causal consistency:** operations linked by cause and effect are seen in the same order by everyone.
- *Example:* Ayşe asked "Is there dinner tonight?" and Mehmet replied "Yes". Nobody should see "Yes" before the question. Two unrelated messages, though, may be seen in different orders.

**Read-your-writes:** a user always sees their own writes. They may see other people's writes a little late.
- *Example:* Ayşe changed her profile photo. When she refreshes, she must see the new photo. Mehmet may see the old one for a few seconds.

**Monotonic reads:** a user never goes back in time. Once they've seen a new value, they won't later see an older one.
- *Example:* you saw a comment had 5 likes. After a refresh you should not see 3.

**Eventual consistency:** if no new writes arrive, all copies **eventually** reach the same value. There's no guarantee of when.
- *Example:* a video's view count may differ between countries for a few seconds, but eventually they all match.
- *Cost:* the application must be ready for short-lived inconsistencies.

> **In real life:** Strong consistency is a class where everyone looks at the same whiteboard: the moment the teacher writes something, everyone sees it. Eventual consistency is the teacher posting the note in the class chat group: everyone gets it, but some right away and some only when they get online. Read-your-writes means at least the sender sees their own message immediately.

## 4. Fault tolerance: living with failures

Failures you can expect in a distributed system:

- **Crash:** the machine stops. This is the easiest kind, because at least it's clear no answer is coming.
- **Network faults:** messages get lost, delayed, delivered twice or reordered.
- **Slowness (gray failure):** the machine works but is 100 times slower. It answers the health check with "OK" but can't answer requests in time. This is the sneakiest kind.
- **Clock differences:** clocks on different machines can differ by milliseconds or even seconds. That's why "last write wins" is dangerous.

One key fact: **when a request gets no answer, you can't know what happened on the other side.** The request may never have arrived; it may have arrived and been processed but the answer was lost; or the other side may still be working on it. All the techniques below exist to cope with this uncertainty.

### Timeouts

Every call gets a time limit so that nobody waits forever.

- *How to choose?* Look at the service's normal response times. If 99% of responses arrive in under 200 ms (p99 = 200 ms), a timeout of a few times that, say 1 second, is reasonable. A timeout that's too short fails healthy requests too. One that's too long locks up your own service while it waits for a crashed one.

### Retries and exponential backoff

For temporary failures (a brief network drop, a server restarting), trying again makes sense. But **how** you retry matters a lot.

- **Exponential backoff:** the wait doubles after each failed try. Starting from 1 second: 1, 2, 4, 8 seconds. Over 5 tries the total wait is 1 + 2 + 4 + 8 = **15 seconds**. This gives the service time to recover.
- **Jitter:** add randomness to the wait. For example, instead of "4 seconds", "a random time between 0 and 4 seconds". Otherwise thousands of clients that failed together retry together and knock the service over again.
- **A cap on tries:** don't retry forever. After a set number of tries, pass the error on to the user.

**By hand: retry amplification.** A request passes through 3 layers: web → order service → stock service. Each layer retries 3 times on failure. If the stock service is down, the user's **single** request reaches it as 3 × 3 × 3 = **27** requests. That's why retries are usually done in **only one layer** (often the outermost).

Compare four retry strategies in the simulation below.

<!-- sim:retrylab -->

### Idempotency

An operation is **idempotent** if doing it once or five times gives the same result. Retries are only safe if the operation is idempotent.

- `stock = 4` **is** idempotent: however many times it runs, the stock is 4.
- `stock = stock - 1` is **not** idempotent: run it twice and the stock drops by two.

**Worked example: double payment.** A customer confirms a 250 TL order. The order service sends the payment service "charge 250 TL". The payment service charges the card, but the answer is lost on the network. The order service times out and retries. The payment service charges the card **again**. 500 TL leaves the customer's card.

**Fix: an idempotency key.** The order service adds a unique key to each payment request: `idempotency-key: order-8812`. The payment service stores the key. If a second request arrives with the same key, it doesn't charge again; it returns the result of the first one. Most payment APIs work this way.

The same idea applies in data engineering: if a pipeline step fails halfway and is rerun, it must not insert the same data a second time. That's why `MERGE`/`UPSERT` is used instead of `INSERT`, or the day's partition is deleted and rewritten from scratch.

### Circuit breakers

If a service is down, continuing to send it requests wastes time and makes its recovery harder. A circuit breaker works like the fuse box at home:

- **Closed:** everything is normal and requests go through. Failures are counted.
- **Open:** if more than 50% of the last 20 requests failed, the fuse trips. For 30 seconds, requests fail immediately without being sent to the service (or a fallback answer is given: if the recommendation service is down, show "most popular products").
- **Half-open:** after 30 seconds, a few trial requests go through. If they succeed, the circuit closes; if not, it opens again.

### Consensus and Raft

Several machines often need to **agree** on something (for example "who is the leader?" or "what is entry 57 in the log?"). Doing this correctly while networks split and machines crash is hard. **Raft** is a widely used algorithm for this, designed to be easy to understand. etcd (and so Kubernetes), Consul and newer versions of Kafka (KRaft) use Raft.

Raft in a nutshell:

1. **Leader election.** Each machine waits a while to hear from the leader. The wait is random on each machine (say, between 150 and 300 ms), so usually one acts before the others. A machine whose wait runs out declares itself a candidate, increases the **term** number by one and asks for votes. Whoever gets a **majority** of votes becomes leader.
2. **Log replication.** All writes go to the leader. The leader appends the write to its log and sends it to the followers. A write is final (committed) once a **majority** has stored it.
3. **Safety.** There can be at most one leader per term. A leader left over from an old term steps down when it sees a newer term.

**Why always a majority?** Any two majorities share at least one machine. So even if the network splits in two, two separate leaders can't both accept writes (no split brain).

**By hand: how many failures can a cluster survive?** In a cluster of $n$ machines, a majority is $\lfloor n/2 \rfloor + 1$. The cluster survives at most $\lfloor (n-1)/2 \rfloor$ crashed machines.

| machines | majority | crashes it survives |
|---|---|---|
| 3 | 2 | 1 |
| 4 | 3 | 1 |
| 5 | 3 | 2 |
| 7 | 4 | 3 |

4 machines survive no more failures than 3, but cost one machine more. That's why consensus clusters always have an **odd number** of machines (3, 5, 7).

### Talking about availability in numbers

| availability | downtime per year | downtime per month |
|---|---|---|
| 99% | 3.65 days | 7.2 hours |
| 99.9% | 8.8 hours | 43 minutes |
| 99.99% | 53 minutes | 4.3 minutes |
| 99.999% | 5.3 minutes | 26 seconds |

Each extra "9" raises cost and complexity a lot. For a reporting dashboard 99.9% is usually enough; for a payment system 99.99% or more is expected.

## Where does this show up in ML and data engineering?

| topic | where it is used |
|---|---|
| CAP / PACELC | choosing a feature store: low latency for online features (AP/L), consistency for financial data (C) |
| eventual consistency | files written to a data lake becoming visible only after a while; reports fed from a read replica |
| idempotency | rerunnable pipelines (running the same day twice must not double the data); exactly-once and idempotent producers in Kafka |
| retry + backoff | pulling data from outside APIs; writing to cloud storage; `retries` and `retry_exponential_backoff` in Airflow |
| circuit breaker | falling back to a simple rule-based prediction when the model service is down |
| Raft / consensus | Kafka (KRaft), etcd and Kubernetes, ZooKeeper (Zab) |
| timeouts | a long Spark job or SQL query timing out |

## Problems: how to detect them and how to fix them

**1. Double processing (the same thing done twice).**
- *Detect:* the same order is recorded twice; a customer is charged twice; daily totals are double what they should be.
- *Fix:* make operations idempotent: idempotency keys, `MERGE`/`UPSERT`, deleting and rewriting the partition.
- *Example:* an Airflow task failed halfway and ran again. `INSERT INTO sales SELECT ...` ran a second time, so that day's sales were added twice. `DELETE WHERE date = '2026-12-21'` followed by `INSERT` made the task idempotent.

**2. Retry storm.**
- *Detect:* a crashed service goes down again the moment it restarts; traffic is many times normal.
- *Fix:* exponential backoff + jitter, a cap on tries, retrying in only one layer, circuit breakers.
- *Example:* each of 3 layers retried 3 times; the stock service got 27 times its normal traffic.

**3. Split brain.**
- *Detect:* two machines both think they are the leader at the same time; data conflicts.
- *Fix:* use a consensus algorithm that elects the leader by majority vote; build clusters with an odd number of machines; block an old leader's writes using the term number (fencing).
- *Example:* in a 2-machine cluster the network split; each side thought the other was dead and became leader. With 3 machines, the one left alone could not have formed a majority and would not have become leader.

**4. Wrong timeouts.**
- *Detect:* too short: even healthy requests fail on timeout and retry traffic grows. Too long: when one service slows down, the threads of every service calling it fill up and lock.
- *Fix:* choose timeouts from real response times (p99); each layer's timeout should be larger than the timeout of the layer it calls.
- *Example:* the web layer's timeout was 2 seconds and the backend's was 5. After the web layer gave up, the backend kept working for 3 more seconds for nothing.

**5. Ignoring eventual consistency.**
- *Detect:* a step can't find data that was just written and fails; tests always pass but production fails now and then.
- *Fix:* use the strong-consistency option for critical reads (read from the leader, read with `QUORUM`); or add "if the data isn't there yet, wait a bit and retry" logic.
- *Example:* a pipeline listed files right after writing one; the listing was a few seconds stale, so the new file was skipped.

**6. Updates lost to "last write wins".**
- *Detect:* one of two simultaneous changes by different users disappears without a trace.
- *Fix:* check a version number (optimistic locking: "update only if the version is still 7"); store counters as "increase by this much" instead of "set to this value".
- *Example:* in an AP system two cities both reduced stock from 5 to 4 at the same time; after merging the result was 4, but it should have been 3.

## In Python

**Retry with exponential backoff + jitter:**

```python
import random, time

def retry(op, tries=5, base=1.0, cap=30.0):
    for i in range(tries):
        try:
            return op()
        except ConnectionError:
            if i == tries - 1:
                raise                                   # last try: pass the error on
            wait = random.uniform(0, min(cap, base * 2 ** i))   # full jitter
            time.sleep(wait)
```

**Preventing double payment with an idempotency key:**

```python
processed = {}   # in reality a database table

def take_payment(idempotency_key, amount):
    if idempotency_key in processed:           # this request came before
        return processed[idempotency_key]      # don't charge again
    result = charge_card(amount)
    processed[idempotency_key] = result
    return result

take_payment("order-8812", 250)
take_payment("order-8812", 250)   # retry: the card isn't charged twice
```

**A simple circuit breaker:**

```python
import time

class CircuitBreaker:
    def __init__(self, threshold=5, cooldown=30):
        self.failures, self.threshold, self.cooldown = 0, threshold, cooldown
        self.opened = None

    def call(self, op, fallback):
        if self.opened and time.time() - self.opened < self.cooldown:
            return fallback()                  # open: don't call the service at all
        try:
            result = op()
            self.failures, self.opened = 0, None   # success: closed
            return result
        except Exception:
            self.failures += 1
            if self.failures >= self.threshold:
                self.opened = time.time()      # the fuse trips
            return fallback()
```

## Common mistakes

- **Reading CAP as "pick two of three".** Network partitions aren't optional; the only choice is between C and A at the moment of a partition.
- **Waving eventual consistency away as "it'll sort itself out".** You have to think about how long "eventually" is and what users see in the meantime.
- **Blindly retrying non-idempotent operations.**
- **Retrying without jitter.** Thousands of clients retry at the same moment.
- **Retrying in every layer.** Failures multiply.
- **Consensus clusters with an even number of machines.** 4 machines survive no more failures than 3.
- **Trusting clocks.** Clocks on different machines can't reliably answer "which happened first?".

## Test yourself

<details><summary><b>1. In a 5-machine Raft cluster, 2 machines crash. Can the cluster accept writes? What if 3 crash?</b></summary>

A majority is ⌊5/2⌋ + 1 = 3. With 2 crashed, 3 machines remain: there is a majority and the cluster **keeps working**. With 3 crashed, 2 remain: no majority, so the cluster **can't accept new writes** (but consistency is preserved).
</details>

<details><summary><b>2. A retry policy starts at 1 second, doubles each time and makes at most 6 tries. What is the most total waiting between the first and last try (without jitter)?</b></summary>

6 tries have 5 waits between them: 1 + 2 + 4 + 8 + 16 = **31 seconds**.
</details>

<details><summary><b>3. Which of these are idempotent? (a) `UPDATE users SET email = 'a@b.com' WHERE id = 7` (b) `UPDATE accounts SET balance = balance + 100 WHERE id = 7` (c) `DELETE FROM basket WHERE id = 7`</b></summary>

**(a)** is idempotent: however many times it runs, the email is the same. **(b)** is **not** idempotent: each run adds 100 to the balance. **(c)** is idempotent: the first run deletes the row, later runs have nothing to delete, and the result is the same.
</details>
