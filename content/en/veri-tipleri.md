## Let's look at a survey table

The coffee chain ran a short survey of its customers. The results sit in a table:

| customer_id | city | size | age | satisfaction | monthly spend | comment |
|---|---|---|---|---|---|---|
| 1042 | İzmir | M | 34 | ★★★★☆ | 820 TL | "Great latte but long queue" |
| 1043 | Ankara | L | 27 | ★★☆☆☆ | 150 TL | "Wifi is very slow" |
| 1044 | İzmir | S | 45 | ★★★★★ | 1,240 TL | – |

It is all "data", but what you can do with each column differs. Averaging two ages makes sense; averaging two cities is nonsense. `customer_id` looks like a number, but adding 1042 and 1043 means nothing. Recognising the **data type** decides which chart you draw, which statistic you compute and how you feed the data to a model.

## Structured and unstructured data

- **Structured data:** tables of rows and columns. Each row is one observation (a customer), each column a **feature**. Most classic ML works on this.
- **Unstructured data:** text, images, audio, video. The `comment` column above is an example. It has to be turned into numbers before a model can use it (we will see **embeddings** later).
- **Semi-structured data:** data with some structure that does not fit a fixed table, like JSON or log files.

## Categorical and numerical

The first split is simple: is the value a **category** or a **measurement**?

- **Categorical (qualitative):** city, size, blood type. Values are groups.
- **Numerical (quantitative):** age, spend, temperature. Values are amounts.
  - **Discrete:** countable values. The number of items in a basket is 3 or 4, never 3.7.
  - **Continuous:** can take infinitely many values between two values. Height can be 172.4 cm or 172.41 cm; only the measuring tool limits it.

## Measurement scales: a four-step ladder

This classification, proposed by psychologist Stanley Stevens in 1946, tells you which operations make sense for a variable. Each step can do everything the one before it can, plus one more operation:

<!-- fig:ladder -->

- **Nominal:** only equal or different? (İzmir ≠ Ankara)
- **Ordinal:** can be ordered but the gaps are not equal. L > M for sure, but "is the step from M to L the same as from S to M?" has no answer.
- **Interval:** equal gaps but an arbitrary zero. Going from 10°C to 20°C is the same rise as 20°C to 30°C. But 0°C does not mean "no temperature", so 20°C is **not** twice as hot as 10°C.
- **Ratio:** there is a true zero. 0 TL really means "no money", so 1,240 TL is twice 620 TL.

Your turn:

<!-- sim -->

## Why does it matter?

The scale decides which summary statistic and which model preparation to use:

| Scale | To summarise the centre | Suitable chart | When feeding a model |
|---|---|---|---|
| Nominal | Mode (most frequent value) | Bar chart | One-hot encoding |
| Ordinal | Median, mode | Ordered bar chart | Ordinal encoding (keep the order) |
| Interval | Mean, median | Histogram, boxplot | As is, scale if needed |
| Ratio | Mean, median, geometric mean | Histogram, boxplot | As is, log transform if needed |

A classic mistake: turning a nominal variable into numbers (cities as 1, 2, 3) and feeding it to a model. The model reads it as "Ankara (2) is twice İzmir (1)" and invents an order that does not exist.

```python
import pandas as pd

df = pd.DataFrame({
    "city": ["İzmir", "Ankara", "İzmir"],
    "size": ["M", "L", "S"],
    "age": [34, 27, 45],
})
df["city"] = df["city"].astype("category")                          # nominal
df["size"] = pd.Categorical(df["size"], categories=["S", "M", "L"],
                            ordered=True)                           # ordinal
print(df.dtypes)
print(df["size"].max())   # 'L': the order is kept
```

## Test yourself

<details><summary><b>1. Which scale is a credit score (300-900)?</b></summary>

In practice it is treated as interval: the gaps mean something, but there is no score of 0, and 800 is not "twice as trustworthy" as 400.
</details>

<details><summary><b>2. What type is the length of a comment (number of characters)?</b></summary>

Numerical, discrete and ratio. The text itself is unstructured, but the character count derived from it is a clean numerical feature.
</details>

<details><summary><b>3. Is it wrong to average satisfaction stars?</b></summary>

Since they are technically ordinal it is debatable, but it is done all the time. The safe route is to show the median together with the distribution (how many gave 1, how many gave 5).
</details>
