# Time complexity and Big-O

If code runs in 1 second on 1,000 rows, how long does it take on 1 million rows? 1,000 seconds, or 11 days? The answer depends not on the machine's speed but on **the structure of the algorithm**. **Time complexity** describes how much slower an algorithm gets as the data grows. **Big-O** notation is the short way of writing it down.

> **In real life:** You want to find a student's name in a class. If the register isn't alphabetical, you look from top to bottom: 30 steps for 30 people, 3,000 steps for 3,000 (O(n)). If it is alphabetical, you open it in the middle and discard half: even with 3,000 people, about 12 steps (O(log n)). Everyone shaking hands with everyone takes 435 handshakes for 30 people and about 4.5 million for 3,000 (O(n²)).

## 1. What Big-O tells you, and what it doesn't

Big-O tells you how the number of operations grows **as n grows**. It has two simple rules:

1. **Constants are dropped:** an algorithm doing 3n + 5 operations is O(n). Once n is a million, the 3 and the 5 no longer matter.
2. **The fastest-growing term stays:** n² + 100n operations is O(n²). At n = 1,000,000, n² = 10¹² and 100n = 10⁸; the second is less than a thousandth of the first.

Big-O does **not** give the real running time: for small n, an O(n²) algorithm can be faster than an O(n log n) algorithm with a big constant. But as the data grows, the class always wins.

Order from fastest to slowest:

$$O(1) < O(\log n) < O(n) < O(n \log n) < O(n^2) < O(n^3) < O(2^n)$$

- $n$: the size of the input (e.g. the number of items in a list); $O(\cdot)$: how fast the running time grows as $n$ grows. $O(n^2)$ means that doubling $n$ roughly quadruples the time.

<!-- sim:bigolab -->

## 2. Counting by hand

**Example 1: Is there a duplicate?**

```python
def has_duplicate_slow(xs):            # O(n²)
    for i in range(len(xs)):
        for j in range(i + 1, len(xs)):
            if xs[i] == xs[j]:
                return True
    return False

def has_duplicate_fast(xs):            # O(n)
    seen = set()
    for x in xs:
        if x in seen:                  # set lookup is O(1) on average
            return True
        seen.add(x)
    return False
```

The first function compares every pair: n(n − 1) / 2 pairs. For n = 100,000 that is 100,000 × 99,999 / 2 ≈ **5 billion** comparisons; at 10⁸ operations a second, about **50 seconds**. The second looks at each element once: 100,000 operations, about **1 millisecond**. The same question, a 50,000-fold difference.

**Example 2: Binary search.** In a sorted list of 1,000,000 elements, each step halves the search: 1,000,000 → 500,000 → 250,000 → … → 1. How many steps? log₂(1,000,000) ≈ **20 steps**. Even for a list bigger than a billion, 30 steps are enough.

**Example 3: A nested loop that isn't O(n²).**

```python
for i in range(n):         # n times
    for j in range(5):     # 5 times, independent of n
        ...
```

The inner loop always runs 5 times: 5n operations in total, so **O(n)**. A nested loop doesn't always mean O(n²); check whether the inner loop depends on n.

## 3. Sorting algorithms

| algorithm | best | average | worst | extra memory |
|---|---|---|---|---|
| quick sort | n log n | n log n | n² | log n |
| merge sort | n log n | n log n | n log n | n |
| bubble sort | n | n² | n² | 1 |
| insertion sort | n | n² | n² | 1 |
| selection sort | n² | n² | n² | 1 |

Python's `sorted()` uses Timsort (a mix of merge sort and insertion sort): O(n log n) in the worst case, close to O(n) on nearly sorted data.

**Worked example:** sorting 1 million numbers. Bubble sort: n² = 10¹² operations, about 3 hours. Merge sort: n log₂ n ≈ 10⁶ × 20 = 2 × 10⁷ operations, about 0.2 seconds.

## 4. Space complexity

The same idea applies to memory. `has_duplicate_fast` above is fast but keeps a `set`, so it uses **O(n) extra memory**; the slow version works with O(1) extra memory. There is often a trade-off between speed and memory. With big data, memory is a limit too: a solution that loads 1 billion rows into memory won't run on one machine, however fast it is (see [Spark](#spark)).

## 5. Complexity in ML algorithms

n: number of rows, d: number of features, k: number of clusters or neighbours, i: iterations, L: sequence length.

| algorithm | training | prediction (one example) | note |
|---|---|---|---|
| linear regression (normal equation) | O(nd² + d³) | O(d) | with large d, gradient descent is preferred |
| logistic regression (gradient descent) | O(i · nd) | O(d) | |
| KNN | O(1) (only stores) | **O(nd)** | prediction is expensive; ANN indexes ([RAG](#rag)) |
| decision tree | O(d · n log n) | O(depth) | |
| random forest | O(trees · d · n log n) | O(trees · depth) | trees train in parallel |
| k-means | O(i · nkd) | O(kd) | |
| SVM (kernel) | O(n²) – O(n³) | O(support vectors · d) | struggles with large n |
| transformer attention | O(L² · d) | | L² explodes on long texts |

**Worked example (KNN):** 1,000,000 customers, 50 features. For one prediction, the distance to every customer is computed: 10⁶ × 50 = 5 × 10⁷ operations, about 0.5 seconds. For 10,000 new customers, 5,000 seconds, about **1.4 hours**. That is why approximate neighbour indexes (HNSW, IVF) replace KNN on big data; they bring a prediction down to a few milliseconds.

**Worked example (attention):** in a 1,000-token text, attention computes 1,000² = 1 million token pairs. At 100,000 tokens, 10¹⁰ pairs: 10,000 times more. This is why long-context models are expensive (see [Transformer](#transformer)).

## 6. What it means in pandas and SQL

| slow | fast | why |
|---|---|---|
| row by row with `df.iterrows()` in a `for` loop | a vectorized operation `df["a"] * df["b"]` | same O(n), but a C loop instead of a Python loop (a constant factor of hundreds) |
| `x in some_list` | `x in some_set` | O(1) instead of O(n) |
| a separate filter per row (`df[df.id == i]` in a loop) | one `merge` / `groupby` | O(n log n) or O(n) instead of O(n²) |
| SQL `WHERE` without an index | an indexed column | B-tree O(log n) instead of a full scan O(n) ([SQL](#sql)) |

## 7. Common mistakes

- **Testing on small data and being surprised on big data.** O(n²) code that takes 0.1 seconds on 1,000 rows takes a day on 1 million rows.
- **Forgetting constants completely.** Big-O drops constants, but the 100-fold constant gap between a Python loop and vectorized NumPy matters a lot in practice.
- **Assuming every nested loop is O(n²).** Check whether the inner loop's count depends on n.
- **Forgetting memory.** A fast solution that uses O(n²) memory (e.g. a distance matrix of all pairs) needs 80 GB for 100,000 rows.
- **Mixing up average and worst case.** Quick sort is fast on average but can fall to O(n²) with bad pivot choices.

## Test yourself

<details><summary>1. What is the Big-O of an algorithm doing 3n² + 200n + 50 operations?</summary>

O(n²). The constants (3, 200, 50) are dropped and the fastest-growing term (n²) stays.
</details>

<details><summary>2. How many operations does computing the similarity between every pair of 50,000 people take? How long at 10⁸ operations a second?</summary>

The number of pairs is 50,000 × 49,999 / 2 ≈ 1.25 billion. Counting each pair as one operation, about 12.5 seconds. But if 100 features are compared for each pair, 100 times that, about 21 minutes. If the number of people grows 10-fold, the time grows 100-fold.
</details>

<details><summary>3. At most how many steps does binary search take in a sorted list of 1 billion?</summary>

log₂(10⁹) ≈ 29.9, so at most 30 steps.
</details>
