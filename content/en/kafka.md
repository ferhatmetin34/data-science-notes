## Why does this topic matter?

On an e-commerce site, five separate systems need to know every time an order is placed: stock, payments, email, shipping and the data warehouse. The simplest way is for the order service to call these five systems one by one. But:

- What happens if the email service is down for 10 minutes? The order service either fails or waits. Customers can't place orders.
- Adding a sixth system (say a recommendation model) means changing the order service's code.
- On a sale day, when orders come in 10 times faster, the slowest system slows everyone down.

As the number of systems grows, these connections turn into a spider's web: with 5 producers and 5 consumers you need 5 × 5 = **25 separate connections**.

A **message queue** or **event streaming platform** solves this: the order service writes the event **once**, to a shared place ("order 42 was placed"). Every system that cares reads from there at its own pace. Producers and consumers don't know about each other. For 5 producers and 5 consumers, 5 + 5 = **10 connections** are enough. The most common tool here is **Apache Kafka**.

> **In real life:** Think of the mailboxes at the entrance of an apartment building. The postman (producer) drops off the letters and leaves; nobody has to be home. Each flat (consumer) picks up its post whenever it likes. Kafka is a slightly different version of this: letters aren't removed when they're picked up; they're written into a ledger in order, and everyone keeps reading the ledger from the page where they left off. A week's worth of entries stays in the ledger; someone who just moved in can read the past week too if they want.

## 1. Queue or log?

| | classic queue (RabbitMQ, SQS) | log-based (Kafka, Kinesis) |
|---|---|---|
| when a message is read | it's removed from the queue | it isn't removed; it stays for the retention period |
| several consumers | each message usually goes to one consumer | every consumer group reads all messages for itself |
| re-reading the past | not possible | possible: move the offset back and read again |
| order | often approximate | strict within a partition |
| typical use | handing out tasks (send an email, resize an image) | event streams, data pipelines, CDC |

## 2. Kafka's core ideas

- **Broker:** a Kafka server. A Kafka cluster is made of several brokers.
- **Topic:** the channel where events of the same kind are written: `orders`, `clicks`, `payments`.
- **Partition:** a topic is split into several pieces. Each partition is an ordered, **append-only** log. Parallelism comes from partitions.
- **Offset:** a message's position within its partition: 0, 1, 2, …
- **Producer:** an application that writes messages to a topic.
- **Consumer:** an application that reads messages from a topic.
- **Consumer group:** consumers sharing the same job. Each partition in a group is read by **at most one** consumer. Different groups are independent, and each one reads all the messages.
- **Retention:** how long messages are kept, for example 7 days or 500 GB.

<!-- fig:kafkalog -->

## 3. Keys, partitions and order

A producer can give a message a **key**. Kafka writes the message to a partition using `hash(key) mod number_of_partitions`. The result: **all messages with the same key go to the same partition** and are read in the order they were written within that partition.

**Worked example:** there are three events for order 42: `created`, `paid`, `shipped`. The topic has 6 partitions.

- If `order_id` is used as the key: hash("42") mod 6 = say 4. All three events go to partition 4, and the consumer reads them in the right order.
- Without a key, the events can be spread over different partitions. A consumer might see `shipped` before `paid` and raise a false alarm: "an unpaid order was shipped".

**Kafka guarantees order only within a partition, not across the whole topic.** Pick the right key for anything where order matters.

Choosing a key has a cost too: a very frequent key (say a big customer producing 30% of all events) overloads a single partition. This is called a **hot partition**, and it's the same problem as [skew in Spark](#spark).

## 4. Consumer groups, parallelism and lag

A consumer group can't usefully have more consumers than there are partitions; any extra ones sit idle. So a topic's **number of partitions is the maximum parallelism of a group reading it.**

**Lag** is the difference between the last offset written to a partition and the last offset the consumer has read. If lag keeps growing, the consumers can't keep up.

**By hand:** 1,200 messages per second are written, there are 6 partitions, and one consumer can process 300 messages per second.

- 3 consumers: 3 × 300 = 900 messages/s are read. 300 messages pile up every second; after 1 hour the lag is 300 × 3,600 = **1,080,000** messages.
- 4 consumers: 4 × 300 = 1,200 messages/s, exactly enough. But 6 partitions don't split evenly over 4: two consumers get 2 partitions each, two get 1 each. A consumer with 2 partitions can give each one 150 messages/s, while 200 messages/s arrive at each partition. The lag still grows on those partitions.
- 6 consumers: each gets one partition; 200 messages/s arrive and there's capacity for 300. The lag stays at zero.
- 8 consumers: 2 sit idle; no faster than 6 consumers.

**Rebalance:** when a consumer crashes or a new one joins, the group redistributes the partitions. Reading can pause briefly while this happens.

<!-- sim:kafkalab -->

### Choosing the number of partitions

**By hand:** 50 MB of data per second will arrive at the topic; one consumer can process 5 MB per second. You need at least 50 / 5 = **10 partitions**. To leave room for growth, 12–20 is a common choice. You can add partitions later, but that changes the key → partition mapping: older messages for a key stay in one partition and newer ones land in another, which can break the ordering guarantee. So it's safer to start with a few more than you need.

## 5. Durability: replication and acks

Several copies of each partition are kept on different brokers (the **replication factor**, usually **3**). One copy is the **leader**: all reads and writes go to it. The others are **followers** that keep up with the leader. If the leader's broker crashes, an up-to-date follower becomes the leader.

The producer chooses when a write counts as "successful" with the `acks` setting:

- `acks=0`: doesn't wait at all. The fastest, but messages can be lost.
- `acks=1`: counts it as successful once the leader has written it. If the leader crashes before the followers copy it, the message is lost.
- `acks=all`: counts it as successful once all up-to-date copies have written it. The safest.

**By hand:** with a replication factor of 3, `min.insync.replicas=2` and `acks=all`, a write doesn't count as successful until it reaches at least 2 copies. If 1 broker crashes, writes carry on (2 copies remain). If 2 brokers crash, writes stop but no data is lost: in that situation Kafka chooses to return an error rather than lose data.

Also:

- **Idempotent producer** (`enable.idempotence=true`): stops a message resent after a network error from being written twice.
- **Log compaction:** a topic can be set to keep only the **latest** message for each key. For example, in a `customer_profile` topic only each customer's latest state remains; the topic behaves like a constantly updated table.
- For offset commits and delivery guarantees, see [Stream processing concepts](#streaming-temel).

## 6. Schema registry

To Kafka, messages are just bytes; Kafka doesn't know what's inside. If a producer renames the `amount` field to `price` one day, every consumer breaks. A **schema registry** prevents this:

- The message schema (Avro, Protobuf or JSON Schema) is stored in a central registry and gets a number.
- Only that schema number is added to the start of each message (in the Confluent format, a 1-byte "magic byte" + a 4-byte schema id). The full schema isn't carried in every message.
- When a new schema version is registered, a **compatibility rule** is checked. For example, under **backward** compatibility a consumer reading with the new schema must still be able to read old messages: adding a new field with a default value is fine; deleting a required field or changing its type is rejected.

This is how the [data contract](#data-quality) idea is applied in Kafka.

## 7. The Kafka ecosystem and alternatives

- **Kafka Connect:** ready-made connectors that move data from databases, S3 and other systems into Kafka, and from Kafka into them, without writing code. For streaming database changes (CDC) into Kafka with **Debezium**, see [Data ingestion](#ingestion).
- **Kafka Streams and ksqlDB:** stream processing on top of Kafka (see [Stream processing engines](#stream-engine)).

| tool | model | note |
|---|---|---|
| Apache Kafka (Confluent, AWS MSK) | partitioned log | the most common; run your own cluster or use a managed service |
| AWS Kinesis Data Streams | log with **shards** | each shard gives 1 MB or 1,000 records per second of writes and 2 MB/s of reads |
| Google Pub/Sub | serverless publish/subscribe | no partitions to manage; each **subscription** receives and acknowledges (acks) messages separately |
| Azure Event Hubs | partitioned log | also speaks the Kafka protocol |
| Redpanda, Apache Pulsar | Kafka-like | Redpanda is compatible with the Kafka API; Pulsar keeps storage in a separate layer |
| RabbitMQ, AWS SQS | classic queue | for handing out tasks; no re-reading of history |

**By hand (Kinesis):** 3,500 records per second at 0.5 KB each on average, so 1.75 MB/s to write. By the record limit: 3,500 / 1,000 = 3.5 → **4 shards**; by the size limit: 1.75 / 1 = 1.75 → 2 shards. Take the larger: **4 shards**.

## Where does this show up in ML and data engineering?

| topic | where it is used |
|---|---|
| topics and consumer groups | feeding the same click stream both to a real-time model and to the data lake |
| ordering by key | processing a user's events in the right order to build session features |
| retention and replay | recomputing a new model's features from the last 7 days of events |
| log compaction | keeping a feature store's "latest value" table in Kafka |
| schema registry | stopping the fields of events that feed a model from changing silently |
| lag monitoring | seeing whether real-time scoring is falling behind |
| prediction events | writing every model prediction to a topic and keeping it for monitoring and retraining |

## Problems: how to detect them and how to fix them

**1. Ever-growing lag.**
- *Detect:* the consumer lag metric has been rising for hours; the real-time dashboard is minutes behind.
- *Fix:* add consumers up to the number of partitions; add partitions if needed; speed up the consumer (batch processing, fewer external calls).
- *Example:* a consumer writing each message to a database one by one handled 300 messages per second. Switching to writes in batches of 500 raised that to 4,000.

**2. A hot partition.**
- *Detect:* one partition's lag and size are far above the others'.
- *Fix:* choose a more balanced key; if order isn't needed, add a suffix to the key (salting); move big customers to a separate topic.
- *Example:* with `country` as the key, 60% of events landed in the `TR` partition. Switching to `user_id` balanced the load while keeping order per user.

**3. A poison message.**
- *Detect:* the consumer keeps failing and restarting at the same offset; the lag on that partition is frozen.
- *Fix:* after a set number of attempts, write the message to a **dead-letter queue** (DLQ) topic and move on; monitor the DLQ.
- *Example:* a single message with broken JSON blocked a partition for 6 hours. After adding a DLQ, such messages went to a separate topic and the stream kept flowing.

**4. A rebalance storm.**
- *Detect:* the group keeps rebalancing; "partitions revoked/assigned" shows up often in the logs; reading keeps pausing.
- *Fix:* shorten the time it takes to process a batch of messages or raise `max.poll.interval.ms`; use cooperative (incremental) rebalancing; give consumers fixed identities (static membership).
- *Example:* a consumer that took 500 messages per poll and made a 2-second API call for each stayed busy for 1,000 seconds; it exceeded the default 5-minute limit and was kicked out of the group. Cutting the batch to 50 messages per poll ended the problem.

**5. Messages that are too large.**
- *Detect:* the producer returns a "message too large" error.
- *Fix:* write big content (images, model input files) to object storage and send only its path through Kafka.
- *Example:* 5 MB images hit Kafka's default limit of about 1 MB. The images were written to S3, and the message kept only the `s3://...` path.

## In Python

**A safe producer with keys:**

```python
import json
from confluent_kafka import Producer

p = Producer({"bootstrap.servers": "broker:9092",
              "acks": "all",                     # successful once all up-to-date copies have it
              "enable.idempotence": True})       # no duplicate writes on resend

def delivered(err, msg):
    if err:
        print("write failed:", err)
    else:
        print(f"partition={msg.partition()} offset={msg.offset()}")

for event in [{"order_id": 42, "status": "created"},
              {"order_id": 42, "status": "paid"},
              {"order_id": 42, "status": "shipped"}]:
    p.produce("orders", key=str(event["order_id"]), value=json.dumps(event), callback=delivered)
p.flush()    # all three events go to the same partition, in the right order
```

**A consumer that commits offsets by hand and uses a DLQ:**

```python
from confluent_kafka import Consumer, Producer

c = Consumer({"bootstrap.servers": "broker:9092", "group.id": "shipping-service",
              "enable.auto.commit": False, "auto.offset.reset": "earliest"})
dlq = Producer({"bootstrap.servers": "broker:9092"})
c.subscribe(["orders"])

while True:
    msg = c.poll(1.0)
    if msg is None or msg.error():
        continue
    try:
        process(json.loads(msg.value()))         # must be idempotent: the same message can arrive twice
    except Exception as e:
        dlq.produce("orders.dlq", key=msg.key(), value=msg.value(),
                    headers={"error": str(e)})   # set the poison message aside, don't stop the stream
    c.commit(message=msg, asynchronous=False)    # commit AFTER processing: at-least-once
```

## Common mistakes

- **Expecting order without a key.** Order is only guaranteed within the same partition.
- **Choosing too few partitions.** Beyond a point, adding consumers doesn't help.
- **Not making the consumer idempotent.** With at-least-once delivery, the same message can arrive again.
- **Using Kafka as a database.** Kafka can't quickly look things up by key; move the data into a database or lakehouse for querying.
- **Not monitoring lag.** Lag is the most important health signal of a streaming system.
- **Sending JSON without schema checks.** When a field's name or type changes, every consumer breaks.

## Test yourself

<details><summary><b>1. A topic has 8 partitions. If you run 12 consumers in the same group, how many get work? Counting 2 consumers in a separate group as well, how many consumers are reading in total?</b></summary>

In the first group, at most 8 consumers get work and **4 sit idle**. The second group is independent: its 2 consumers share the 8 partitions (4 each). In total **8 + 2 = 10** consumers are reading.
</details>

<details><summary><b>2. 2,000 messages arrive per second, and one consumer processes 250 per second. What's the minimum number of partitions? With 5 consumers, what is the lag after 1 hour?</b></summary>

2,000 / 250 = **8 partitions** and 8 consumers are needed. With 5 consumers the capacity is 5 × 250 = 1,250 messages/s; 750 messages pile up every second. After 1 hour: 750 × 3,600 = **2,700,000** messages of lag.
</details>

<details><summary><b>3. Replication factor 3, `min.insync.replicas=2`, `acks=all`. How many brokers have to crash at once for writes to stop? Is data lost in that case?</b></summary>

When 1 broker crashes, 2 up-to-date copies remain and writes carry on. When **2 brokers** crash, only one copy is left, `min.insync.replicas=2` can't be met and writes **fail**. But every acknowledged write had already reached at least 2 copies, so **no data is lost**; Kafka rejects the write rather than lose data.
</details>
