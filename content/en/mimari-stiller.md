## Why does this matter?

As a software system grows, one of the most important questions is: **how should the code and responsibilities be split into pieces?** The answer decides the system's speed, its reliability, how easily it can be changed, and how many teams can work on it at once.

For data engineers and data scientists this matters in two ways:

- **Where does the data come from?** The company's architecture decides where, and in what form, data is produced. A single monolith means a single database. Thirty microservices mean thirty separate databases and lots of events.
- **Where will your model go?** An ML model lives inside the architecture as a service or as an event consumer.

On this page we look at three basic architecture styles, how services talk to each other, and the API gateway. We'll stay with the same example throughout: an online coffee shop.

> **In real life:** Think of a restaurant. A **monolith** is a kitchen where one cook does everything: quick to start, no coordination needed, but as the restaurant grows, that cook becomes the bottleneck. **Microservices** are a big kitchen where each cook owns a station: salad, grill, desserts. Each station works at its own pace, but they need good communication. **Event-driven** is the kitchen's order-ticket system: the waiter hangs the ticket and leaves; each station sees its part on the ticket and does it. The waiter doesn't wait for the grill cook to finish.

## 1. Monolith

The whole application is one code base, deployed as one piece, usually with one database. In the coffee shop, products, cart, payment, stock, email and reports are all inside the same application.

**Pluses:**
- Easy to start and understand. All the code is in one place.
- One function calls another directly: no network delay, no network errors.
- Transactions are easy in one database: "take payment **and** reduce stock" either both happen or neither does.
- Testing, debugging and deploying are simple.

**Minuses (as it grows):**
- Even a small change means redeploying the whole application.
- A bug in one part (say a memory leak) can crash the whole application.
- If only one part is busy, you still have to copy the whole application.
- When 50 developers work in the same code base, they start breaking each other's work.

## 2. Microservices

The application is split into small services, each responsible for one business area: product service, cart service, payment service, stock service, notification service. Each service:

- is deployed separately,
- **has its own database** (no other service touches it directly),
- talks to other services over the network, through APIs or events,
- usually belongs to one team.

**Hand-worked example: scaling.** During a campaign, product search traffic goes up 10 times. The load on other parts doesn't change.

- *Monolith:* one copy of the application uses 8 GB of memory. 10 times the search load needs 10 copies: 10 × 8 = **80 GB**.
- *Microservices:* one copy of the search service uses 1 GB, the other services 7 GB in total. Only search is scaled to 10 copies: 10 × 1 + 7 = **17 GB**.

**But the price is high.** Microservices bring these problems:

- **The network makes everything harder.** A function call is now a network request: it can be slow, time out or fail.
- **Availability multiplies.** If a request passes synchronously through 5 services each up 99.9% of the time, overall availability is $0.999^5 \approx 0.995$. Over a 30-day month, a single service is down about **43 minutes**, while the 5-service chain is down about **3.6 hours**.
- **No transactions.** "Take payment and reduce stock" lives in two databases of two services. What if one succeeds and the other fails? (We'll look at sagas below.)
- **Monitoring gets harder.** If an order passes through 6 services, finding where it failed needs **distributed tracing**.

<!-- fig:chainavail -->

**Which one when?** For most projects a good start is a **modular monolith**: one application, but with clearly separated modules inside (product, order, payment). Modules don't touch each other's tables directly. When there's a real need (a module must scale very differently, or moves to a separate team), that module is split out as a service.

> **In real life:** A system's structure tends to mirror the structure of the organization that builds it (an observation called **Conway's law**). A 4-person team running 20 microservices is usually a bad idea: each person gets the deploys, monitoring and on-call for 5 services. Microservices were invented so that many independent teams can move fast at the same time.

## 3. Event-driven architecture

Instead of calling each other directly, services publish **events**. An event is a record of something that happened, named in the past tense: `OrderPlaced`, `PaymentReceived`, `OutOfStock`.

- The **producer** publishes the event and doesn't know who listens.
- The **broker** (Kafka, RabbitMQ, cloud queues) stores and distributes events.
- **Consumers** listen for the events they care about and do their own work.

Example: an `OrderPlaced` event is published. The stock service reduces stock, the notification service sends an email, the loyalty service adds points, the data platform writes the event to the lake. If a new "recommendation service" is added tomorrow, it starts listening to the same event without changing a single line in the order service.

## Synchronous and asynchronous communication

| | Synchronous (request-response) | Asynchronous (messages, events) |
|---|---|---|
| How? | A calls B and waits for the answer (REST, gRPC) | A leaves a message and moves on |
| Analogy | A phone call | An email or a letter |
| Dependency | If B is down, A can't work either | If B is down, messages wait in the queue |
| Delay | The sum of every step in the chain | Only the step that truly must be awaited |
| When? | When the answer is needed now ("was the payment approved?") | When the result isn't needed now ("send a confirmation email") |
| Difficulty | Simple, but fragile | Resilient, but harder to monitor and debug |

**Hand-worked example.** To complete an order, the payment (200 ms), stock (50 ms), email (300 ms) and loyalty (80 ms) services must work. The order service's own work takes 10 ms.

- *All synchronous:* the customer waits 10 + 200 + 50 + 300 + 80 = **640 ms**. If the email service fails 10% of the time, about 10% of orders fail just because of an email.
- *Payment synchronous, the rest via events:* the customer waits about 10 + 200 + 15 to publish the event = **225 ms**. Even if the email service crashes, the order completes. Emails wait in the queue and are sent once the service recovers.

Why is payment still synchronous? Because before telling the customer "your order was received", you need to know the payment really went through. Rule: **only wait for what you truly need the answer to.**

<!-- sim:archlab -->

## Transactions in distributed systems: sagas

In microservices, "take payment and reduce stock" can't be one database transaction. The solution is a **saga**: the operation is split into steps, and each step has a defined **compensation** (undo) step.

| Step | Undo if something later fails |
|---|---|
| 1. Create the order as "pending" | Cancel the order |
| 2. Take payment | Refund the payment |
| 3. Reduce stock | Add the stock back |
| 4. Mark the order "confirmed" | — |

**Example:** payment was taken (step 2) but the item is out of stock (step 3 fails). The saga runs step 2's undo (refund) and step 1's undo (cancel the order). The customer gets their money back and sees an "out of stock" message.

Sagas are managed in two ways:

- **Choreography:** no centre; each service reacts to an event and publishes a new one. Good for simple flows, but hard to follow as the flow grows.
- **Orchestration:** an orchestrator service calls each step in turn and starts the undo steps on failure. The flow is visible in one place.

**The dual-write problem and the outbox.** If a service both writes to its own database and publishes an event, one of the two can fail. For example, the order was written to the database but the event couldn't be published; stock was never reduced. The fix is the **outbox pattern**: the event is written to an `outbox` table in the database **in the same transaction** as the order. A separate process reads that table and sends the events to the broker. In data engineering this idea is very close to CDC (change data capture).

## API gateway

You don't want a mobile app to know the addresses of 15 different services. An **API gateway** is the single door through which all outside requests enter:

| Job | Example |
|---|---|
| **Routing** | `/products/*` → product service, `/orders/*` → order service |
| **Authentication** | The token is checked once at the door; each service doesn't do it separately |
| **Rate limiting** | At most 100 requests per minute per user |
| **Aggregation** | Fetching data from 3 services for the home page and returning one answer |
| **Shared work** | Logs, metrics, TLS termination, caching |

Watch out: because every request goes through the gateway, it must not become a bottleneck or a single point of failure. It usually runs as several copies behind a load balancer.

## Other styles in brief

| Style | Idea | Example |
|---|---|---|
| **Layered** | Presentation, business logic and data layers stacked | A classic web application |
| **Serverless** | Code as small functions; the cloud provider manages servers | "Run when a file lands in the bucket" |
| **Service-oriented (SOA)** | A forerunner of microservices; often a shared message bus (ESB) | Large enterprise systems |
| **CQRS** | Separate models for writing and reading | Write side normalized, read side report-ready |

## Where you meet it in data engineering and ML

| Situation | Architecture concept |
|---|---|
| Each microservice has its own database, but they must be combined for analysis | Gathering data into a lake or warehouse with CDC and events |
| Real-time fraud detection | A model service listening to the `PaymentReceived` event |
| Putting a model into production | The model as a separate service behind the API gateway |
| A live dashboard instead of a nightly report | Processing events with streaming |
| An event's schema changed and the pipeline broke | Schema registry and data contracts |

## Problems and fixes

**1. The distributed monolith.**
- *Detect:* the services are separate, but every new feature needs 4 services changed and deployed together; services read each other's databases.
- *Fix:* redraw service boundaries around business areas; limit communication to APIs and events; merge some services if needed.
- *Example:* the order service reads the payment service's table directly. When the payment team renamed a column, the order service crashed.

**2. A synchronous chain makes the system fragile.**
- *Detect:* when one side service (email, recommendations) slows down, the whole order flow slows down or fails.
- *Fix:* make work whose answer isn't needed asynchronous; add timeouts, retries and a **circuit breaker** to synchronous calls (stop calling a service that keeps failing for a while).
- *Example:* in the simulation above, when the email service fails 30% of the time, about 30% of orders are lost in the synchronous design; none in the async design.

**3. Events get lost or processed twice.**
- *Detect:* stock counts don't match orders; the same email is sent twice.
- *Fix:* publish events safely with the outbox pattern; make consumers **idempotent** (store each event's id and skip ids already seen).
- *Example:* a consumer processed an event but crashed before recording "done". On restart it processed the same event again and the customer got points twice.

**4. Nobody can find where a failure is.**
- *Detect:* there's a "the order is slow" complaint, but each service's own logs look normal.
- *Fix:* give each request a **trace id** and log it in every service; use distributed tracing tools.
- *Example:* the trace showed the delay actually came from an old database query called by the loyalty service.

**5. Microservices too early.**
- *Detect:* a small team runs dozens of services before the product is clear; most time goes to infrastructure.
- *Fix:* start with a modular monolith; wait for a concrete reason to split a module into a service (different scaling needs, a separate team, a different technology).
- *Example:* a 3-person startup began with 12 services; each new feature needed changes in 3 services and deploys took weeks.

## Common mistakes

- **Thinking microservices are always better.** Microservices are an organizational and scaling solution; for small teams they usually add burden.
- **Services sharing a database.** This secretly ties services together.
- **Making everything async.** Where the user expects an immediate answer (payment confirmation), an async flow is confusing.
- **Not documenting event schemas.** Events are the contract between services; changes must be controlled.

## Test yourself

<details><summary><b>1. A request passes synchronously through 8 services, each with 99.9% availability. What is the overall availability, roughly?</b></summary>

$0.999^8 \approx$ **99.2%**. Over a 30-day month that is about 0.8% × 43,200 minutes ≈ 345 minutes, about **5.7 hours** of downtime.
</details>

<details><summary><b>2. When a user presses "place order", payment, stock and a "thank you" email must happen. Which should be synchronous and which async? Why?</b></summary>

**Payment should be synchronous**, because before telling the user "your order was received" you need to know the money was really taken. **The email can be async**, because a few seconds' delay doesn't matter and email service failures shouldn't break the order. Stock is usually reserved along with payment (synchronously or inside a saga), because an out-of-stock item must not be sold.
</details>

<details><summary><b>3. A saga has 3 steps: create the order, take payment, schedule shipping. Scheduling shipping failed. Which undo steps run, in what order?</b></summary>

In reverse: first **refund the payment** (undo of step 2), then **cancel the order** (undo of step 1).
</details>
