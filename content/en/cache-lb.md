## Why does this topic matter?

As a website or API grows, four problems show up quickly:

- **One server is not enough.** Requests have to be spread over several servers: this is **load balancing**.
- **The database is slow and expensive.** Frequently requested results should be kept somewhere fast: this is **caching**.
- **Users are all over the world.** Static files (images, video, JavaScript) should be served from servers close to the user: a **CDN** does this.
- **Some clients send far too many requests.** One user or one buggy script must not wear out the whole system: this is **rate limiting**.

These topics are part of daily work for data engineers and data scientists. When you serve a model as an API, a load balancer sits in front of it. Feature stores are often a cache such as Redis. When you pull data from an outside API, you run into its rate limit.

We will use the same example throughout this page: an online coffee shop.

> **In real life:** Think of a big supermarket. The **load balancer** is the attendant at the checkouts who sends each customer to a free till. A **cache** is keeping the best-selling items on the shelf next to the till instead of in the warehouse. A **CDN** is the chain having a small branch in every neighbourhood, so nobody has to travel to the central warehouse. **Rate limiting** is the rule "at most 5 of the discounted item per customer".

## 1. Load balancing

A load balancer sits between the clients and the servers. The client sends its request to a single address; the load balancer forwards it to one of the servers behind it.

A load balancer has three jobs:

- **Spread the load** so that no server is overloaded.
- **Take broken servers out of rotation.** Every few seconds it sends each server a **health check** request. A server that does not answer gets no new requests.
- **Make scaling easy.** At busy hours a new server is added and the load balancer puts it on its list. The client changes nothing.

### Load balancing algorithms

**Round robin:** hands out requests in turn. Request 1 goes to A, request 2 to B, request 3 to C, request 4 to A again.
- *Example:* 9 requests to 3 servers means exactly 3 requests each.
- *Weakness:* it ignores how long requests take. If the requests that land on A are long report queries, A gets clogged while B and C sit idle.

**Weighted round robin:** gives a stronger server more requests.
- *Example:* A has 8 cores, B and C have 4 each. The weights are 2 : 1 : 1. Of 100 requests, **50** go to A and **25** each to B and C.

**Least connections:** sends the request to the server with the fewest open connections right now.
- *Example:* A has 12, B has 3 and C has 7 open connections. The new request goes to **B**. When request durations vary a lot, this is fairer than round robin.

**IP hash / sticky sessions:** always sends the same user to the same server.
- *Example:* if a user's basket is kept in the server's memory, the user sees an empty basket after landing on another server. Sticky sessions prevent this. The better fix is to keep the basket in a shared place (such as Redis), not on the server.

### Worked example: what happens when a server is added? (consistent hashing)

Sometimes each key must always go to the same server: for example, with several cache servers we want to know which one holds "product 7". The simplest rule is **key mod number of servers**.

Take 3 cache servers and 12 products numbered 0 to 11. Product $k$ goes to server $k \bmod 3$. Now add a 4th server; the rule becomes $k \bmod 4$:

| product | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| mod 3 | 0 | 1 | 2 | 0 | 1 | 2 | 0 | 1 | 2 | 0 | 1 | 2 |
| mod 4 | 0 | 1 | 2 | 3 | 0 | 1 | 2 | 3 | 0 | 1 | 2 | 3 |
| moved? | no | no | no | yes | yes | yes | yes | yes | yes | yes | yes | yes |

**9 of 12** products moved, that is **75%**. Suddenly most cached data sits on the wrong server and every request piles onto the database.

**Consistent hashing** solves this. Servers and keys are placed on a circle. Each key goes to the first server it meets moving clockwise around the circle. When a new server is added, only the keys in the arc it takes over move. With 4 servers that is about **1/4** of the keys: **25%** instead of 75%.

> **In real life:** Imagine assigning students to classrooms. With the rule "student number mod number of classrooms", opening one new classroom would move almost everyone. With consistent hashing, the new classroom just takes a few students from its neighbours; everyone else stays put.

## 2. Caching

A cache is an in-between layer that keeps frequently requested data somewhere fast (usually in memory). Reading a product from the database might take 50 ms; reading it from memory takes less than 1 ms.

### Cache-aside: the most common pattern

The application checks the cache first:

1. If the data is in the cache (**cache hit**), return it.
2. If not (**cache miss**), read it from the database, write it to the cache, then return it.

Later requests get the same data from the cache.

### Worked example: hit ratio and average time

The **hit ratio** is the share of requests served from the cache. Say the coffee shop gets 10,000 product page requests per second. The cache answers in 1 ms, the database in 50 ms, and the hit ratio is 90%.

- Average time = 0.90 × 1 + 0.10 × 50 = 0.9 + 5 = **5.9 ms**. Without a cache it would be 50 ms: about **8.5 times** faster.
- Requests reaching the database: 10,000 × 0.10 = **1,000** per second. Without a cache it would be 10,000: the database load drops to **one tenth**.

Even small changes in hit ratio matter a lot. If the hit ratio rises from 90% to 99%, the average time is 0.99 × 1 + 0.01 × 50 = **1.49 ms**, and database requests fall to **100** per second.

### Why does a cache work so well?

Because requests are not spread evenly. A few products are requested a lot; most are requested rarely. If the coffee shop has 1,000 products, the 50 most popular ones make up a large share of the requests. So even a small cache that keeps only the popular products serves most requests. You can see this in the simulation below.

<!-- sim:cachelab -->

### What leaves when the cache is full? (eviction)

A cache has limited room. When new data must go in, something has to come out.

- **LRU (Least Recently Used):** removes the item unused for the longest time. The most common choice.
- **LFU (Least Frequently Used):** removes the item used the fewest times.
- **FIFO:** removes the item that came in first. Simple, but it can throw out popular data.

**LRU by hand.** The cache holds 3 products. Requests arrive in this order: A, B, A, C, A, D, B, A. We write the list as "least recently used on the left, most recent on the right".

| request | result | cache (old → new) | note |
|---|---|---|---|
| A | miss | A | |
| B | miss | A, B | |
| A | **hit** | B, A | A moves to the newest spot |
| C | miss | B, A, C | cache is full |
| A | **hit** | B, C, A | |
| D | miss | C, A, D | B is oldest, removed |
| B | miss | A, D, B | C removed |
| A | **hit** | D, B, A | |

3 of 8 requests hit: hit ratio **3/8 = 37.5%**. A was used often, so it was never removed. That is the idea behind LRU: data used recently will probably be used again soon.

### TTL: when does data go stale?

Data in the cache is a copy of the data in the database. If a price changes in the database, the old price in the cache is now wrong. This is called **stale data**.

**TTL (time to live)** is an expiry time for each cached item. If the TTL for product prices is 60 seconds, the old price can show for at most 60 seconds after a change. Then the item is removed from the cache and the next request reads the fresh value from the database.

Choosing a TTL is a trade-off:

- **Short TTL:** fresher data, but a lower hit ratio and more database load.
- **Long TTL:** high hit ratio, but stale data shows for longer.

Another approach is to delete the cached copy as soon as the data changes (**invalidation**): "update the price, then delete that product from the cache". This is fresher, but every place that updates data must remember to do it.

### Other cache write strategies

- **Write-through:** the application writes to the cache and the database at the same time. The cache is always fresh, but each write is a little slower.
- **Write-back (write-behind):** the application writes only to the cache; the cache later copies data to the database in batches. Writes are very fast, but if the cache crashes, data not yet copied can be lost.

> **In real life:** A waiter remembering "today's soup is lentil" is a cache. They don't ask the kitchen every time. But if the cook changes the soup, the waiter's information is stale. If the waiter asks the kitchen again every hour, that is a TTL. If the cook tells the waiter as soon as the soup changes, that is invalidation.

### Where do caches live?

| layer | what it holds | example |
|---|---|---|
| browser | images, CSS, JavaScript | a page loading faster the second time |
| CDN | static files, sometimes API responses | product photos |
| in-process | small, frequently used data | list of countries, settings |
| shared cache (Redis, Memcached) | data shared by many servers | product pages, session data, feature values |
| database | its own query and page cache | frequently read tables |

## 3. CDN (Content Delivery Network)

A CDN is a network of servers (**edge** servers) in many cities around the world. The site's static files are copied to these servers. When a user requests a file, the closest edge server answers.

### Worked example: far server vs near server

Say the coffee shop's main server (the **origin**) is in the USA. A round trip (**RTT**) between a user in Istanbul and the origin takes 120 ms. A round trip to a CDN edge server in Istanbul takes 10 ms.

The product page is made of 20 files, and the browser downloads them in 5 rounds (one round trip each).

- From the origin: 5 × 120 = **600 ms**
- From the CDN: 5 × 10 = **50 ms**

The page opens **12 times** faster. And since these requests never reach the origin, its load drops too.

If the edge server doesn't have the file (a cache miss), it fetches it from the origin once and keeps it. Later requests from that city are served straight from the edge.

**Updating files on a CDN:** when a file changes, old copies on the edges can stay until their TTL runs out. The usual fix is to put a version in the file name: `app.v42.js` instead of `app.js`. A new version is a new name, so it never gets stuck behind the old cache. This site uses the same trick (`?v=...`).

## 4. Rate limiting

Rate limiting caps how many requests a client can send in a given time. A request over the limit gets an **HTTP 429 (Too Many Requests)** response.

Why is it needed?

- A buggy script can get stuck in a loop and send thousands of requests per second.
- One customer's heavy use should not slow down the others.
- It slows down malicious attempts (for example, password guessing).
- Paid APIs use it to enforce plan limits ("60 requests per minute on the free plan").

### Algorithms

**Fixed window:** keep a counter for each minute and reset it at the start of the minute.
- *Example:* the limit is 100 per minute. A user sends 100 requests at 00:59 and another 100 at 01:00. The two windows are separate, so all pass: **200 requests in 2 seconds**. That is the weakness of fixed windows.

**Sliding window:** looks at the last 60 seconds; the window moves.
- *Example:* in the same case, when the 01:00 requests arrive there are already 100 requests in the last 60 seconds, so they are all rejected. Fairer, but needs a bit more computation.

**Token bucket:** the most common method. Picture a bucket that holds at most **capacity** tokens. **Refill rate** tokens are added every second. Each request spends one token. If the bucket is empty, the request is rejected.
- *By hand:* capacity 10, refill rate 2 per second. The bucket starts full (10 tokens). The user sends 15 requests at second 0: **10 pass**, **5 are rejected**, and the bucket is empty. At second 1, 2 tokens are added. If the user sends 3 requests, **2 pass** and 1 is rejected. In the long run the user can get only 2 requests per second through.
- The nice part of a token bucket: capacity allows **short bursts** (a page sending 10 requests at once while loading is normal), while the refill rate caps the **average speed**.

<!-- fig:tokenbucket -->

**Leaky bucket:** requests enter a queue and leave it at a fixed rate. The output rate is always the same. It smooths out bursts, but makes requests wait.

> **In real life:** A token bucket is like a transit card that gets 2 rides loaded every day and can store at most 10. If you don't ride for a few days, 10 rides build up and you can ride 10 times in one day (a burst). But over time you can't average more than 2 rides a day.

### Client side: what to do when you hit the limit

A data engineer pulling data from an API is usually on the **other side** of the limit. When you get a 429:

- Look at the `Retry-After` header in the response and wait that long.
- If there is no header, use **exponential backoff**: wait 1 second, 2 seconds, 4 seconds, 8 seconds. Add some randomness (**jitter**) to each wait so all clients don't retry at the same moment.
- Limit your own speed too: if the limit is 60 per minute, don't send more than 1 request per second.

## Where does this show up in ML and data engineering?

| topic | where it is used |
|---|---|
| load balancing | running a model API on several servers (or pods); spreading requests over GPU servers |
| health check | not sending requests to a server that hasn't finished loading the model |
| cache | not recomputing a model prediction for the same input; online feature stores (Redis); results of frequently run dashboard queries |
| TTL | deciding how fresh features must be (for example, "transactions in the last hour" refreshed every 5 minutes) |
| consistent hashing | distributed caches, Kafka partitions, database sharding |
| CDN | making model files or datasets fast to download anywhere in the world |
| rate limiting | respecting limits when pulling from outside APIs; protecting your own model API from overuse; token limits on LLM APIs |

## Problems: how to detect them and how to fix them

**1. Cache stampede (thundering herd).**
- *Detect:* database load spikes at the exact moment a popular item's TTL expires.
- *Fix:* let only one request per key go to the database while the others wait for it (a **lock** or **single flight**). Add randomness to TTLs so they don't all expire together. Serve the old value and refresh in the background (**stale-while-revalidate**).
- *Example:* the home page is requested 1,000 times per second and takes 50 ms to read from the database. When the TTL expires, about **50 requests** arrive during those 50 ms and all hit the database. With a lock, that becomes **1**.

**2. Stale data.**
- *Detect:* a user updated a price but the site still shows the old one.
- *Fix:* delete the cache entry when important data changes (invalidation); choose TTLs by how much freshness matters.
- *Example:* a 1-hour TTL is fine for a product description; for a stock count 1 hour is far too long, because a sold-out item could still be sold.

**3. Hot key.**
- *Detect:* one cache server is at 100% CPU while the others are idle, all from requests for one key.
- *Fix:* keep several copies of that key on different servers (`product:7#1`, `product:7#2`), or also keep it briefly in the application's own memory.
- *Example:* a product was advertised on TV and requests for it went up 100 times within a minute. They all landed on the same cache server.

**4. Cache penetration (queries for missing data).**
- *Detect:* requests for keys that don't exist in the database are never found in the cache, so every one of them goes to the database.
- *Fix:* also cache the answer "this doesn't exist" with a short TTL, or check for existing keys with a **Bloom filter**.
- *Example:* a bot tries random product ids in turn: `product:999999`, `product:999998`... Each one is a cache miss that hits the database.

**5. The load balancer sends requests to a broken server.**
- *Detect:* about 1/3 of requests fail, and the failures all come from the same server.
- *Fix:* write a realistic health check. Don't just ask "is the server up?", also ask "is the model loaded, can it reach the database?".
- *Example:* the server was running and answered "OK" to the health check, but its database connection had dropped. It returned an error for every request.

**6. A data pull job stops halfway because of the rate limit.**
- *Detect:* the nightly pipeline's logs show many 429 errors; some days are missing data.
- *Fix:* retry with exponential backoff, respect the `Retry-After` header, keep your request rate below the limit, spread big jobs over hours.
- *Example:* the limit was 60 requests per minute. The pipeline tried to fetch 10,000 pages in parallel; after the first second every request was rejected.

## In Python

**A simple LRU cache:** built into Python.

```python
from functools import lru_cache
import time

@lru_cache(maxsize=100)          # keeps at most 100 different results
def get_product(product_id):
    time.sleep(0.05)             # pretend to read from the database (50 ms)
    return {"id": product_id, "price": 42}

get_product(7)                   # first call: 50 ms (miss)
get_product(7)                   # second call: returns at once (hit)
print(get_product.cache_info())  # CacheInfo(hits=1, misses=1, maxsize=100, currsize=1)
```

**Cache-aside with a TTL (Redis):**

```python
import json, redis
r = redis.Redis()

def product_page(product_id):
    key = f"product:{product_id}"
    data = r.get(key)
    if data is not None:                 # cache hit
        return json.loads(data)
    product = read_from_db(product_id)   # cache miss
    r.setex(key, 60, json.dumps(product))    # 60 second TTL
    return product
```

**Token bucket:**

```python
import time

class TokenBucket:
    def __init__(self, capacity, refill_rate):
        self.capacity = capacity
        self.refill_rate = refill_rate   # tokens added per second
        self.tokens = capacity
        self.last = time.monotonic()

    def allow(self):
        now = time.monotonic()
        self.tokens = min(self.capacity, self.tokens + (now - self.last) * self.refill_rate)
        self.last = now
        if self.tokens >= 1:
            self.tokens -= 1
            return True
        return False                     # 429 Too Many Requests

bucket = TokenBucket(capacity=10, refill_rate=2)
results = [bucket.allow() for _ in range(15)]
print(sum(results))                      # 10: the first 10 requests of the burst pass
```

**Pulling from an API with exponential backoff:**

```python
import random, time, requests

def fetch(url, tries=5):
    for i in range(tries):
        resp = requests.get(url)
        if resp.status_code != 429:
            return resp
        wait = float(resp.headers.get("Retry-After", 2 ** i))
        time.sleep(wait + random.uniform(0, 0.5))   # jitter
    raise RuntimeError("could not get past the rate limit")
```

## Common mistakes

- **Caching everything.** Caching data that is rarely read, or changes every second, adds complexity without benefit.
- **Treating the cache as the source of truth.** A cache can be wiped at any moment; the real data always lives in the database.
- **No TTL.** Without a TTL, stale data can stay in the cache forever.
- **Putting user-specific data in a public cache.** If one user's account page gets cached on a CDN, another user may see it. This is a serious security bug.
- **Retrying immediately after a 429.** This pushes the limit even harder. Wait first.
- **Load balancing that ignores connections.** When request durations vary a lot, round robin clogs some servers.

## Test yourself

<details><summary><b>1. 5,000 requests arrive per second. The cache answers in 2 ms, the database in 80 ms. The hit ratio is 95%. What are the average time and the number of database requests?</b></summary>

Average time = 0.95 × 2 + 0.05 × 80 = 1.9 + 4 = **5.9 ms**. Requests to the database = 5,000 × 0.05 = **250** per second.
</details>

<details><summary><b>2. A cache holds 2 products and uses LRU. Requests arrive as A, B, A, C, B. How many hits?</b></summary>

A miss [A]; B miss [A, B]; A **hit** [B, A]; C miss, oldest B removed [A, C]; B miss, oldest A removed [C, B]. **1 hit** in total, hit ratio 1/5 = 20%.
</details>

<details><summary><b>3. A token bucket has capacity 5 and refill rate 1 per second. It starts full. The user sends 8 requests at second 0 and 4 requests at second 3. How many pass?</b></summary>

At second 0, 5 pass, 3 are rejected, and the bucket is empty. By second 3, 3 tokens have been added. **3** of the 4 requests pass. In total **8** of 12 requests pass.
</details>
