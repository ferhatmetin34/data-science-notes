## Why does this topic matter?

Most of the jobs so far have been **batch** jobs: run once a night, process yesterday's data, have the report ready in the morning. That's enough for many jobs. But some questions can't wait:

- A credit card was used in three different countries within 2 minutes. **Is it fraud?** The answer is needed not in the morning, but within a few hundred milliseconds, before the payment is approved.
- Has an item on an e-commerce site run out of stock **right now**?
- Has a factory machine's temperature risen dangerously in the last 30 seconds?

**Stream processing** means processing data as it arrives, event by event or in very small groups. The data isn't a "table" but a never-ending **stream of events**: clicks, payments, sensor readings, locations.

| | batch | stream |
|---|---|---|
| data | bounded: yesterday's file | unbounded: events keep coming |
| latency | minutes to hours | milliseconds to seconds |
| question | "what happened yesterday?" | "what's happening right now?" |
| example | daily sales report | real-time fraud detection |

This page covers the core ideas of stream processing. For the systems that carry events, see [Kafka](#kafka); for the engines that process them, see [Stream processing engines](#stream-engine).

> **In real life:** Think of a toll booth on a bridge. Batch processing is collecting all the receipts at the end of the day and counting "how many cars crossed today?". Stream processing is bumping a counter as each car passes and deciding on the spot: "if more than 300 cars crossed in the last 5 minutes, open another booth."

## 1. Event time and processing time

There are two different clocks in stream processing:

- **Event time:** when the event **happened**. The payment was made at 23:58.
- **Processing time:** when the event **reached** the system or was processed. The payment record arrived at 00:03.

The gap between them is usually small (milliseconds), but sometimes it gets very large:

- A mobile gamer is playing offline on a plane; events pile up on the phone and are all sent at once when the plane lands. The gap: **hours**.
- A network problem delays a server's logs by 10 minutes.
- Events can arrive out of order: the event from 10:01 can arrive before the one from 10:00.

**Worked example:** a 500 TL payment made at 23:58 reached the system at 00:03. If you compute daily revenue by **processing time**, this 500 TL lands on the wrong day, the next one. If yesterday's revenue was 120,000 TL, the report shows 119,500 TL. That's why most business questions should be answered by **event time**: "how much did we sell yesterday?" is about when the sales happened, not when they arrived.

The price of using event time is that the system can never be sure whether "all of yesterday's events have arrived". A later event can always show up. The way to manage this is the **watermark**.

## 2. Windows

In an unbounded stream there's no such thing as a "total"; the stream never ends. So calculations are done over **windows**: "clicks per minute", "average temperature over the last 5 minutes".

| window | how it works | example use |
|---|---|---|
| **tumbling** | fixed-size, non-overlapping pieces | orders per hour |
| **sliding / hopping** | fixed-size windows that move at set intervals and overlap | "average of the last 10 minutes", updated every minute |
| **session** | variable-size windows that close after a set period of silence between events | how many pages a user viewed in one visit |

**By hand:** events at minutes 0.3, 0.7, 1.2, 1.5, 3.4, 3.7, 4.1, 5.6 and 5.9.

- **2-minute tumbling:** [0, 2) → 4 events, [2, 4) → 2 events, [4, 6) → 3 events. Total 9; each event is counted exactly once.
- **2-minute sliding, moving every 1 minute:** [0, 2) → 4, [1, 3) → 2, [2, 4) → 2, [3, 5) → 3, [4, 6) → 3. Total 14, because the windows overlap and most events are counted in two windows.
- **Session closing after a 1-minute gap:** 0.3–1.5 (4 events, all gaps shorter than 1 minute); there's 1.9 minutes of silence between 1.5 and 3.4, so a new session: 3.4–4.1 (3 events); then 1.5 minutes of silence, a new session: 5.6–5.9 (2 events).

<!-- fig:windowtypes -->

## 3. Watermarks: saying "this window is done"

When should we write the result for the 10:00–10:01 window? At 10:01? But late events may still be coming. We can't wait forever either: the result would never come out, and every window would have to stay in memory.

A **watermark** is the system's estimate that "I've seen (nearly) all events with an event time before this point". Its most common definition is:

> watermark = largest event time seen so far − allowed delay

When the watermark passes a window's end, the window closes: the result is written and the window's state is removed from memory. An event for that window arriving afterwards is a **late event**: it's dropped or written somewhere else.

**By hand:** the allowed delay is 30 seconds. The largest event time the system has seen so far is 10:01:40. Watermark = 10:01:40 − 0:30 = **10:01:10**. That's past the end of the [10:00, 10:01) window at 10:01:00, so that window closes. If an event with event time 10:00:45 arrives now, its window is already closed and it's dropped.

**The trade-off:**

- **Short delay:** results come out fast and use little memory, but more late events are lost.
- **Long delay:** fewer events are lost, but results come out later and more windows wait in memory.

The simulation below has 21 events (the ones after minute 6 are grey). With a delay of 0, 3 events are dropped and results come out on average 0.3 minutes after the window ends. With a delay of 2.5 minutes, no events are lost, but every result is delayed by 2.9 minutes on average.

<!-- sim:windowlab -->

Some engines offer a third way: close the window at the watermark and write an **early result**, then **update** it if a late event arrives. This needs the reader of the result to handle updates (for example, a table written with `MERGE`).

## 4. State: the stream's memory

A calculation like "each user's clicks in the last hour" needs the system to keep a counter for each user. This is called **state**. Stateful processing is both the most powerful and the hardest part of stream processing:

- State can grow: 10 million users × 1 KB per user = **10 GB** of state.
- State mustn't be lost when a machine crashes. So engines regularly write state somewhere durable: this is called a **checkpoint**. After a crash, processing resumes from the latest checkpoint.
- Watermarks and windows stop state from growing without limit: a closed window's state is deleted.

## 5. Delivery semantics

When something breaks (a machine crashes, the network drops), how many times is an event processed? There are three levels:

| guarantee | meaning | how it happens | result |
|---|---|---|---|
| **at-most-once** | at most once | the event is marked "processed" first, then processed; a crash loses it | loss possible, no duplicates |
| **at-least-once** | at least once | processed first, then marked; a crash means it's processed again | no loss, duplicates possible |
| **exactly-once** | exactly once (in effect) | at-least-once + idempotent or transactional writes | no loss, no duplicates |

**Worked example:** a consumer is processing 1,000 payment events and records "processed up to here" every 100 events (an offset commit; see [Kafka](#kafka)). It crashes after processing event 650. The last record was at 600.

- **At-least-once:** when the consumer restarts, it resumes from 601. Events 601–650, **50 events, are processed twice**. A counter of payments shows **1,050** instead of 1,000.
- **At-most-once:** if "processed" had been recorded before the events were processed, the record would have been at 700 while only 650 were processed: **50 events are never processed**, and the counter shows **950**.
- **Exactly-once:** each payment is written with its unique `payment_id` (a second arrival with the same id overwrites rather than adds), or the result and the offset are saved in the same transaction. The counter shows **1,000**.

In practice "exactly-once" is usually achieved as **at-least-once delivery + idempotent processing**. That's why it's sometimes called "effectively once". For the idea of idempotency, see [ETL vs ELT](#etl-elt).

## 6. Backpressure and other ideas

- **Backpressure:** what happens when events arrive faster than they can be processed? A good system slows the source down or buffers events in a safe queue (in Kafka, for example); a bad system fills its memory and crashes.
- **Out-of-order events:** systems that work by event time don't rely on the order events arrive in.
- **Lambda and kappa architectures:** for how batch and stream are used together, see [Data architectures](#veri-mimarileri).

## Where does this show up in ML and data engineering?

| topic | where it is used |
|---|---|
| sliding window | real-time features: "the card's number of transactions in the last 10 minutes" |
| event time | computing a feature with the same time definition in training data and in the live system |
| watermark | features computed incompletely because of late labels or events |
| state | rolling per-user statistics, session features |
| exactly-once | keeping counter-type features (total spend) from inflating through duplicates |
| session window | session-based recommendation and churn features |

> **In real life:** A fraud model was trained with the feature "the card's number of transactions in the last hour". In training, this feature was computed in batch, by event time and on complete data. In the live system, it was computed by processing time and without the late events. The two values differed, and the model performed worse live than expected. This is a classic case of **training-serving skew**.

## Problems: how to detect them and how to fix them

**1. Late events silently disappearing.**
- *Detect:* streaming results are consistently lower than the batch results for the same day.
- *Fix:* count and monitor dropped late events; choose the watermark delay from the real delay distribution (for example, the time within which 99.9% of events arrive); write late events to a separate table and correct with batch.
- *Example:* 2% of mobile events were more than 5 minutes late, but the watermark was 1 minute. Raising the delay to 10 minutes cut the loss to 0.05%.

**2. State growing without limit.**
- *Detect:* the job's memory use and checkpoint size grow every day until the job crashes.
- *Fix:* use a watermark in every stateful operation; give state a time-to-live (TTL); limit the number of keys.
- *Example:* a `groupBy(user_id)` without a watermark kept every user's state for months; after adding a watermark and a 2-hour window, the state stayed flat.

**3. Duplicate events.**
- *Detect:* counters and totals are higher than reality; the same `event_id` appears more than once.
- *Fix:* give every event a unique id; remove duplicates by that id on the consumer side (deduplication); write idempotently to the target.
- *Example:* in the crash example above the counter showed 1,050; with a `MERGE` on `payment_id` it went back to 1,000.

**4. Wrong device clocks (clock skew).**
- *Detect:* some events have an event time in the future or years in the past.
- *Fix:* keep both the device time and the server's receive time on each event; fix or quarantine impossible times (see [Data quality](#data-quality)).
- *Example:* a single phone with its clock set to 2030 pushed the largest event time forward, which pushed the watermark forward too, and every normal event that arrived after that was counted as "late" and dropped.

**5. Using streaming when it isn't needed.**
- *Detect:* a real-time pipeline was built, but the results are looked at once a day.
- *Fix:* ask the business what latency it really needs; if minutes are enough, a frequently run batch (micro-batch) is much simpler and cheaper.
- *Example:* a 24/7 streaming job built for a morning report was replaced with an hourly batch job; the cost fell by 80%.

## In Python

**Imitating a tumbling window and a watermark in plain Python:**

```python
from collections import defaultdict

# (event_time, arrival_time), in minutes
events = [(0.2, 0.3), (0.5, 0.8), (1.4, 3.6), (1.6, 1.8), (2.2, 2.3), (3.3, 3.7)]
WINDOW, DELAY = 1.0, 0.0                # with DELAY = 1.0 the event at minute 1.4 is counted too

counts, closed, largest = defaultdict(int), set(), float("-inf")
for et, at in sorted(events, key=lambda x: x[1]):      # in arrival order
    w = int(et // WINDOW)
    if w in closed:
        print(f"late event dropped: event_time={et}, arrived={at}")
    else:
        counts[w] += 1
    largest = max(largest, et)
    watermark = largest - DELAY
    for k in list(counts):
        if (k + 1) * WINDOW <= watermark and k not in closed:
            closed.add(k)
            print(f"window [{k}, {k+1}) closed: {counts[k]} events (at: {at})")
```

**The same idea in PySpark Structured Streaming:**

```python
from pyspark.sql import functions as F

events = (spark.readStream.format("kafka")
          .option("kafka.bootstrap.servers", "broker:9092")
          .option("subscribe", "clicks").load()
          .select(F.from_json(F.col("value").cast("string"),
                              "user_id STRING, event_time TIMESTAMP").alias("e"))
          .select("e.*"))

counts = (events
          .withWatermark("event_time", "10 minutes")            # tolerate up to 10 minutes of lateness
          .groupBy(F.window("event_time", "5 minutes", "1 minute"), "user_id")   # sliding window
          .count())

(counts.writeStream.outputMode("append")
       .option("checkpointLocation", "s3://lake/checkpoints/clicks")   # to recover from crashes
       .format("delta").start("s3://lake/click_counts"))
```

## Common mistakes

- **Answering a business question by processing time.** "How much did we sell yesterday?" is an event-time question.
- **Stateful processing without a watermark.** The state grows forever.
- **Thinking exactly-once is free.** The source, the engine and the target all have to support it; the easiest way is idempotent writes.
- **Not counting late events.** If dropped events aren't monitored, the data loss goes unnoticed.
- **Wanting everything in real time.** Real-time systems are more expensive and harder to run; first ask how fast the results really need to be.

## Test yourself

<details><summary><b>1. The allowed delay is 2 minutes. The largest event time seen so far is 14:07:30. Has the [14:04, 14:05) window closed? What happens if an event with event time 14:05:20 arrives now?</b></summary>

Watermark = 14:07:30 − 2:00 = **14:05:30**. The [14:04, 14:05) window ends at 14:05:00, and the watermark has passed it: **the window is closed**. The event at 14:05:20 belongs to the [14:05, 14:06) window; that window ends at 14:06:00 and the watermark hasn't reached it yet, so the event **is still counted**.
</details>

<details><summary><b>2. A 10-minute sliding window moves every 2 minutes. In how many windows is one event counted?</b></summary>

10 / 2 = **5 windows**. A new window starts every 2 minutes and each stays open for 10 minutes, so 5 windows are open at any moment.
</details>

<details><summary><b>3. A consumer commits its offset every 50 events and runs at-least-once. It crashes after processing event 1,230. How many events are processed twice? What should be done so this doesn't corrupt the result?</b></summary>

The last commit was at 1,200. On restart it resumes from 1,201: events 1,201–1,230, **30 events**, are processed twice. To keep the result correct, processing must be **idempotent**: write each event with its unique id (never add the same id twice), or save the result and the offset in the same transaction.
</details>
