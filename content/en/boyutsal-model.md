## Why this topic exists

A cinema chain's transactional database keeps tickets, showtimes, screens, customers and payments by the rules of the [relational modeling](#iliskisel-model) page: in 3NF, split into dozens of tables. That design is perfect while selling tickets: every fact is in one place and two people cannot buy the same seat. But when management asks "which genre earned more in which city last year, and how did that change at weekends?", the same design becomes a maze for an analyst: the question needs joining ten tables, knowing which date column to use, and scanning millions of rows. What is more, when a customer moves to another city, the transactional system deletes the old city; last year's city report quietly changes.

**Dimensional modeling** is the method of organizing data in analytical data warehouses so that asking questions is easy. This approach, popularized by Ralph Kimball in the 1990s, splits data into two kinds of table: **fact** tables that hold events and their measures, and **dimension** tables that describe the context of those events (what, where, when, who). This page covers fact and dimension tables, the most important decision, the **grain**, star and snowflake schemas, how to keep information that changes over time (**slowly changing dimensions**) and modern alternatives (Data Vault, One Big Table). The difference between analytical and transactional workloads is on the [OLTP vs OLAP](#oltp-olap) page and the architecture of a data warehouse on the [Data warehouse](#dwh) page.

## The core idea: facts and dimensions

Every business process produces events: a ticket is sold, an order is placed, a card payment is made. Dimensional modeling splits each event into two parts.

- **Fact:** The event itself and its measurable numbers. For a ticket sale, quantity and amount; for an order, number of items, discount, shipping fee. A fact table is very long (one row per event) but narrow (a few keys and a few numbers).
- **Dimension:** The event's context; the descriptive information used to group and filter in a report. What (film, genre, running time), where (cinema, city, region), when (date, month, weekend or not, holiday or not), who (customer, membership level). Dimension tables are short (a few hundred or a few million rows) but wide (dozens of descriptive columns).

There is a simple way to read a report question: in the pattern "**Y** by **X**", Y is a fact measure and X a dimension attribute. In "revenue by city and genre", revenue comes from the fact table, city from the cinema dimension, genre from the film dimension.

**In short:** Facts hold events and their numbers, dimensions hold their context. Analysts filter and group with dimensions and calculate with facts.

## Grain: first declare what one row means

The **grain** is exactly what a single row of the fact table represents: "one ticket sold", "one order", "one cinema's total for one day". Kimball's four-step design process puts grain second, ahead of dimensions and measures:

1. **Choose the business process:** Ticket sales, stock movements, membership renewals.
2. **Declare the grain:** What does one row describe? The finest (atomic) grain possible is usually best: a daily total can always be computed from ticket rows, but not the other way round.
3. **Identify the dimensions:** The contexts that describe each row with a single value at this grain. A ticket has one film, one showtime, one cinema.
4. **Identify the facts (measures):** The numbers that naturally exist at this grain. The ticket price exists at ticket grain; a service fee charged per order does not naturally exist at ticket grain and, as we will see below, causes trouble.

If the grain decision is wrong, the report quietly miscounts. That is why the grain should be written as one sentence and put in the table's documentation.

## Star schema

A **star schema** consists of a fact table in the middle surrounded by dimension tables, each linked directly to the fact table. Drawn out, it looks like a star.

```mermaid
erDiagram
    DIM_DATE ||--o{ FACT_TICKET : "when"
    DIM_FILM ||--o{ FACT_TICKET : "what"
    DIM_CINEMA ||--o{ FACT_TICKET : "where"
    DIM_CUSTOMER ||--o{ FACT_TICKET : "who"
    FACT_TICKET {
        int date_sk FK
        int film_sk FK
        int cinema_sk FK
        int customer_sk FK
        string ticket_no "degenerate"
        int qty
        int amount
    }
    DIM_DATE {
        int date_sk PK
        string month
        bool weekend
        bool holiday
    }
    DIM_FILM {
        int film_sk PK
        string film
        string genre
        int runtime_min
    }
    DIM_CINEMA {
        int cinema_sk PK
        string cinema
        string city
        string region
    }
    DIM_CUSTOMER {
        int customer_sk PK
        string customer_id
        string city
        string membership
    }
```

**How to read the chart:** Every row of `FACT_TICKET` in the middle is one ticket sold; most of its columns are foreign keys to the dimension tables (the columns ending in `_sk`), the rest are measures (qty, amount). Each dimension table links to the fact table in a single step; to go from one dimension to another you always pass through the fact table. `ticket_no` is a **degenerate dimension**: an identifier without its own table, sitting on the fact row.

A small example: a ticket fact of 8 rows, with 3 films, 3 cinemas and 4 dates. The question of revenue by city and genre is answered like this: fact rows are joined with the film and cinema dimensions, grouped by city and genre, and amounts summed (numbers computed with the code in the Python section):

| City | animation | drama | thriller | total |
|---|---|---|---|---|
| Ankara | 0 | 750 | 160 | 910 |
| İstanbul | 1,080 | 0 | 320 | 1,400 |
| İzmir | 240 | 0 | 160 | 400 |
| **total** | **1,320** | **750** | **640** | **2,710** |

Every question follows the same pattern: filter on dimensions, join to the fact, group, sum. This predictability is the star schema's biggest advantage; analysts and BI tools (Power BI, Tableau, Looker) alike recognize the pattern. Columnar data warehouses are also optimized for it: small dimension tables are copied to every server (broadcast join) and the large fact table is read only for the columns needed.

Compared with the relational model, dimension tables are **denormalized** on purpose: in the cinema dimension, city and region repeat on every cinema row. In a transactional system this repetition would cause anomalies, but in a data warehouse tables are updated by bulk load jobs, so the risk is small and the gain large: queries need fewer joins.

**In short:** A star schema is a fact table with denormalized dimension tables linked directly to it. Every analytical question comes down to the pattern "filter, join, group, sum".

## Kinds of fact tables

| Kind | What one row describes | Cinema example | When? |
|---|---|---|---|
| **Transaction** | A single event, at the moment it happened | One ticket sold | The most common kind; the finest detail |
| **Periodic snapshot** | A picture of the state at a point in time, at regular intervals | Active members per cinema at the end of each day, snack bar stock | Tracking how a state changes over time; when computing it from events is hard or expensive |
| **Accumulating snapshot** | A whole process with a clear start and end; updated as the process moves on | A group booking: request, quote, approval, payment and screening dates on the same row | Measuring the time between steps (how many days from quote to approval?) |
| **Factless** | A row with no measure, recording only that something happened (or could happen) | Which film is showing on which screen on which day | Questions about what did not happen, such as "films showing that sold no tickets" |

## Kinds of measures: can it be summed?

Summing a measure across every dimension is not always meaningful.

- **Additive:** Can be summed across every dimension. Ticket quantity and amount: summing across cities, films and days is correct.
- **Semi-additive:** Can be summed across some dimensions but not across time. State measures in periodic snapshots are of this kind: active members, stock, account balance.
- **Non-additive:** Cannot be summed across any dimension. Ratios and percentages: screen occupancy rate, average ticket price.

Let a week's daily active member counts be 1,200, 1,210, 1,225, 1,218, 1,240, 1,290 and 1,305. Summing them gives 8,688, but there were not 8,688 active members in the week; that number has no meaning. The right summary is the average (1,241.1) or the end-of-period value (1,305), depending on the question. Ratios hide a similar trap: averaging two screens' occupancy rates weighs the large and the small screen equally. The right way is to sum the additive parts (seats sold and total seats) separately and compute the ratio at the end. That is why fact tables store not ratios but the additive numbers that make them up.

**In short:** Keep additive measures in fact tables wherever possible; do not sum state measures across time, and compute ratios at the end from their additive parts.

## The tools of dimension design

- **Surrogate key:** Dimension tables use as primary key not the source system's key but a meaningless integer produced by the warehouse (`customer_sk`). There are three reasons: keys from different source systems can collide, the source key can change, and SCD Type 2, which we will see below, needs several rows for the same customer. The source system's key (`customer_id`) stays in the dimension as an ordinary column.
- **Date dimension:** Date is in almost every fact table and deserves its own rich dimension: day, week, month, quarter, weekend or not, public holiday or not, school holiday or not, fiscal year. The question "sales in holiday weeks" is then answered with one filter.
- **Conformed dimension:** A dimension shared by several fact tables, carrying the same meaning and the same keys. If ticket sales and snack sales use the same `DIM_CINEMA` and `DIM_DATE`, the two processes can sit side by side in one report. The table showing which processes share which dimensions is called the **bus matrix**; it is the plan for an enterprise-wide, consistent data warehouse.
- **Role-playing dimension:** The same dimension used in different roles in one fact. A ticket's purchase date and screening date point to the same `DIM_DATE` table through two separate keys.
- **Degenerate dimension:** An identifier without its own table, sitting on the fact row (ticket number, order number). Used to group the rows of the same order.
- **Junk dimension:** Gathering many small flags with few values (discounted or not, online or not, 3D or not) into one small dimension; it frees the fact table from dozens of flag columns.
- **Hierarchy:** The natural levels inside a dimension (cinema → city → region, day → month → year). BI tools let users drill down across these levels.

## Snowflake schema

A **snowflake schema** is a star schema whose dimension tables are normalized internally. The city and region information in the cinema dimension moves to separate tables: `DIM_CINEMA → DIM_CITY → DIM_REGION`.

```mermaid
flowchart LR
    F["FACT_TICKET"] --> S["DIM_CINEMA"] --> SH["DIM_CITY"] --> B["DIM_REGION"]
    F --> FI["DIM_FILM"] --> T["DIM_GENRE"]
    F --> D["DIM_DATE"]
```

A snowflake takes less space and keeps a fact like the city in one place. But every question needs more joins, the schema is harder for business users to understand, and in columnar data warehouses the storage gain is very small, because repeated values are compressed anyway. Kimball recommends the star schema; a snowflake is usually preferred for very large, frequently changing dimensions, or when the source system's structure is to be kept as is.

## Slowly changing dimensions (SCD)

Dimension information changes over time: a customer moves, a membership level rises, a film is reclassified, a cinema is attached to another region. These changes are called **slowly changing dimensions**, and each one calls for a decision: should past reports show the old value or the new one?

| Type | What it does | History | When? |
|---|---|---|---|
| **Type 0** | Never changes the value | The original value stays | Attributes that must not change, such as date of birth or first sign-up channel |
| **Type 1** | Overwrites the old value | Lost; all history appears with the new value | Typo fixes, attributes whose history does not matter |
| **Type 2** | Opens a new row on change (new surrogate key, validity dates) | Fully kept; each fact points to the row of its own period | Analytically important attributes such as city, segment, membership level |
| **Type 3** | Keeps the previous value in a separate column | Only the previous value | Comparing a single change, such as "region before the reorganization" |
| **Type 4** | Moves frequently changing attributes to a separate "mini-dimension" or history table | In a separate table | So that very frequently changing attributes (age band, score band) do not bloat the main dimension |
| **Type 6** | Combines Types 1, 2 and 3: Type 2 rows plus a current-value column on every row | Both period and current | When one report needs both the "as it was" and the "as it is now" view |

### A worked example

Three customers buy tickets every month of the year: Elif 300, Mert 450, Zeynep 150 TL. Mert lives in İstanbul and Zeynep in Ankara. Elif moves from Ankara to İzmir in June 2026. With Type 2 the customer dimension looks like this:

| customer_sk | customer_id | city | valid from | valid to | current |
|---|---|---|---|---|---|
| 1 | Elif | Ankara | 2025-01 | 2026-05 | no |
| 2 | Mert | İstanbul | 2025-01 | 9999-12 | yes |
| 3 | Zeynep | Ankara | 2025-01 | 9999-12 | yes |
| 4 | Elif | İzmir | 2026-06 | 9999-12 | yes |

Elif's January–May sales in the fact table point to `customer_sk = 1` and her June–December sales to `customer_sk = 4`. This matching is done when the data is loaded: the load job finds, for each sale, the dimension row valid on that date. Yearly revenue by city:

| City | True (city at time of sale) | Type 1 | Type 2 |
|---|---|---|---|
| Ankara | 3,300 | 1,800 | 3,300 |
| İstanbul | 5,400 | 5,400 | 5,400 |
| İzmir | 2,100 | 3,600 | 2,100 |

**How to read the table:** Type 1 also writes Elif's 1,500 TL of spending before the move to İzmir; Ankara's revenue looks lower than it was and İzmir's higher. What is more, this report was different yesterday: Type 1 quietly changes past reports. Type 2 matches each sale with the city at the time of the sale and gives the truth. Type 2 has one more advantage: if a report "by customers' current city" is wanted, joining the current row's city through the customer id also gives the Type 1 view (Ankara 1,800, İstanbul 5,400, İzmir 3,600). So Type 2 can answer both questions, Type 1 only one.

The price of Type 2 is a growing dimension table and a more complex load job: each change must be detected, the old row closed, a new row opened, and fact rows linked to the right version. Modern tools automate this; dbt's **snapshot** feature, for example, compares a source table at regular intervals and produces the Type 2 history itself (see [dbt](#dbt)).

**In short:** Type 1 erases history, Type 2 keeps it by opening a new row on each change, Type 3 keeps only the previous value. For analytically important attributes the default choice is Type 2.

## Grain mistakes and fan-out

The most common and most insidious mistake in a dimensional model is summing numbers of different grains in the same table or the same query. The cinema charges a 15 TL service fee per online order; four orders have 1, 3, 2 and 4 tickets respectively.

| Method | Calculation | Reported total |
|---|---|---|
| True | 4 orders × 15 TL | 60 TL |
| Fee copied onto every ticket row | 10 ticket rows × 15 TL | 150 TL |
| Fee split by number of tickets (allocation) | 15 / tickets on each ticket | 60 TL |
| Separate fact table at order grain | 4 rows × 15 TL | 60 TL |

The same mistake appears when a fact table at order grain is joined with a fact table at ticket grain and summed: each order row is multiplied by its number of tickets (**fan-out**). The fix is to summarize each fact table at its own grain and only then bring them side by side through shared dimensions (Kimball calls this **drill-across**). The simulation's second mode shows how this error grows with the number of tickets.

## Kimball, Inmon and Data Vault

There are three main traditions in data warehouse design.

**Kimball (bottom-up):** Star schemas are built for each business process and tied together through conformed dimensions. It produces value quickly and is a structure business users understand.

**Inmon (top-down):** First the whole organization's data is gathered in a normalized (3NF) central data warehouse; departmental star schemas (data marts) are built on top for analysis. It is consistent but takes long to produce first value.

**Data Vault:** A modeling method developed by Dan Linstedt, focused on change and auditability. Data is split into three kinds of table:

```mermaid
flowchart LR
    HM["HUB_CUSTOMER<br/>business key: customer_id"] --- L["LINK_SALE<br/>customer, film, cinema link"]
    HF["HUB_FILM<br/>business key: film_code"] --- L
    HS["HUB_CINEMA<br/>business key: cinema_code"] --- L
    HM --- SM["SAT_CUSTOMER<br/>city, membership, load time"]
    L --- SL["SAT_SALE<br/>qty, amount"]
```

**How to read the chart:** **Hubs** are lists of business keys (customer number, film code) and hardly ever change. **Links** hold the relationships between hubs, and **satellites** hold the descriptive information and its history over time. Every satellite row is added with its load time and source, and nothing is overwritten. Adding a new source system means adding new satellites without changing existing tables. The price is how hard it is to query: an analytical question needs many joins. That is why Data Vault is usually used in the "raw" layer, with star schemas built on top for business users.

## One Big Table

Another approach, common in columnar cloud data warehouses (BigQuery, Snowflake, Redshift), is to pre-join facts and dimensions and store them as one wide table (**One Big Table, OBT**). Every ticket row carries the film name, genre, cinema name and city directly.

A rough calculation for 10 million ticket rows, 400 films and 120 cinemas (uncompressed; film information 60 bytes, cinema information 50 bytes, key 4 bytes): in a star schema 80 MB is enough for the film and cinema information (the keys in the fact plus the small dimension tables), while in One Big Table the same information repeats on every row and takes 1,100 MB, 13.7 times as much. However, columnar stores compress repeated values very well with dictionary and run-length encoding, so the real difference is much smaller than this rough figure (see [OLTP vs OLAP](#oltp-olap)).

OBT's advantage is simplicity: there are no joins, queries are fast, and feeding a BI tool or a machine learning model is easy. Its drawbacks are the need to rebuild the table when a dimension changes, the same dimension information repeated across many OBTs, and the risk of inconsistency. The most common arrangement in practice combines the two: the star schema is kept as the main model, and OBTs for frequently used reports are produced from it.

## Which approach when?

| Situation | Fitting approach |
|---|---|
| Business users building their own reports with BI tools | Star schema |
| Many source systems, frequently changing sources, auditing and full preservation of history | Data Vault raw layer + star schema on top |
| A single dashboard or ML feature table, columnar data warehouse | One Big Table produced from the star schema |
| Very large dimensions with their own internal hierarchy | Snowflake (for that dimension only) |
| Enterprise-wide consistent definitions, a long-term program | Kimball or Inmon with conformed dimensions and a bus matrix |

## Pros and cons

| | Pros | Cons |
|---|---|---|
| **Star schema** | Understandable, predictable queries, natural fit with BI tools, few joins | Repetition in dimensions, design needs business knowledge, a new process needs a new fact table |
| **Snowflake** | Less repetition, clear hierarchies | More joins, more complex for users, small gain in columnar stores |
| **SCD Type 2** | Full and correct history, both period and current reports possible | The dimension grows, loading gets complex, fact rows must link to the right version |
| **Data Vault** | Resilient to change, auditable, easy to add sources | Hard to query, many tables, needs an extra presentation layer |
| **One Big Table** | Simplest queries, no joins, fast | Repetition, rebuild cost, consistency risk when dimensions change |

## Where do sources differ?

| Topic | One view | The other view | On this page |
|---|---|---|---|
| The basic structure of a data warehouse | Kimball: process-based star schemas joined through conformed dimensions | Inmon: first a 3NF enterprise warehouse, with star schemas on top as data marts | Both described; most modern teams work closer to Kimball |
| Star or snowflake? | Kimball clearly recommends the star schema | Some sources and tools argue for snowflake for storage and consistency | Star as the default, snowflake for special cases |
| One Big Table | Writers from the cloud warehouse community argue OBT removes the join cost and is fast enough | The Kimball tradition sees OBT not as a replacement for the star schema but as a presentation table built on it | OBT recommended as a layer produced from the star schema |
| Where Data Vault fits | Its advocates present it as the main model of the enterprise warehouse | Critics find it too complex for small and medium teams | As a raw layer in multi-source environments that need auditing |
| Numbering of SCD types | Kimball Group defines types from 0 to 7 | Many textbooks and tools only cover Types 1, 2 and 3; Types 4 and 6 may be defined differently in different sources | The six most common types, with short definitions |

<!-- sim -->

## With Python

The code below verifies the page's examples: revenue by city and genre in the small star schema, the effect of SCD Type 1 and Type 2 on the city report, the inflated service fee from the grain mistake, the wrong sum of a semi-additive measure, and the rough storage comparison of One Big Table and the star schema.

```python
import pandas as pd
pd.set_option("display.width", 200)

# 1) A small star schema: a cinema chain's ticket sales (grain: one ticket sold)
dim_date = pd.DataFrame({"date_sk": [20260110, 20260214, 20260320, 20260705],
                         "month": ["2026-01", "2026-02", "2026-03", "2026-07"], "weekend": [True, True, False, False]})
dim_film = pd.DataFrame({"film_sk": [1, 2, 3], "film": ["Northern Light", "Last Stop", "Lost Island"],
                         "genre": ["drama", "thriller", "animation"]})
dim_cinema = pd.DataFrame({"cinema_sk": [10, 11, 12], "cinema": ["Kızılay", "Alsancak", "Kadıköy"],
                           "city": ["Ankara", "İzmir", "İstanbul"]})
fact_ticket = pd.DataFrame({
    "date_sk":   [20260110, 20260110, 20260214, 20260214, 20260320, 20260705, 20260705, 20260705],
    "film_sk":   [1, 3, 2, 2, 1, 3, 3, 2],
    "cinema_sk": [10, 12, 11, 12, 10, 12, 11, 10],
    "qty":       [2, 4, 1, 2, 3, 5, 2, 1],
    "amount":    [300, 480, 160, 320, 450, 600, 240, 160],
})
star = (fact_ticket.merge(dim_date, on="date_sk").merge(dim_film, on="film_sk").merge(dim_cinema, on="cinema_sk"))
print("Revenue by city and genre:")
print(star.pivot_table(index="city", columns="genre", values="amount", aggfunc="sum", fill_value=0, margins=True, margins_name="total"))

# 2) Slowly changing dimension: Elif moves from Ankara to İzmir in June
months = pd.period_range("2026-01", "2026-12", freq="M")
sales = pd.DataFrame([(m.strftime("%Y-%m"), c, t) for m in months for c, t in [("Elif", 300), ("Mert", 450), ("Zeynep", 150)]],
                     columns=["month", "customer", "amount"])
true_city = lambda m, c: {"Mert": "İstanbul", "Zeynep": "Ankara"}.get(c, "Ankara" if m < "2026-06" else "İzmir")
sales["city_at_sale"] = [true_city(m, c) for m, c in zip(sales["month"], sales["customer"])]

# Type 1: the city in the dimension is overwritten, all history goes to the new city
type1 = sales.assign(city=sales["customer"].map({"Elif": "İzmir", "Mert": "İstanbul", "Zeynep": "Ankara"}))
# Type 2: each change opens a new dimension row (new surrogate key); the fact row points to the version valid at the sale
dim_customer_t2 = pd.DataFrame({
    "customer_sk": [1, 2, 3, 4], "customer_id": ["Elif", "Mert", "Zeynep", "Elif"],
    "city": ["Ankara", "İstanbul", "Ankara", "İzmir"],
    "valid_from": ["2025-01", "2025-01", "2025-01", "2026-06"],
    "valid_to": ["2026-05", "9999-12", "9999-12", "9999-12"],
    "is_current": [False, True, True, True]})
def find_sk(month, cid):
    r = dim_customer_t2[(dim_customer_t2.customer_id == cid) & (dim_customer_t2.valid_from <= month) & (dim_customer_t2.valid_to >= month)]
    return int(r.customer_sk.iloc[0])
sales["customer_sk"] = [find_sk(m, c) for m, c in zip(sales["month"], sales["customer"])]
type2 = sales.merge(dim_customer_t2[["customer_sk", "city"]], on="customer_sk")
print(dim_customer_t2.to_string(index=False))
report = pd.DataFrame({"true (city at time of sale)": sales.groupby("city_at_sale")["amount"].sum(),
                       "Type 1": type1.groupby("city")["amount"].sum(),
                       "Type 2": type2.groupby("city")["amount"].sum()}).fillna(0).astype(int)
print("Yearly revenue by city:")
print(report)
# Type 2 can also report "by today's city": join the current row's city through the customer id
current = dim_customer_t2[dim_customer_t2.is_current].set_index("customer_id")["city"]
print("Type 2, by today's city:", sales.assign(s=sales.customer.map(current)).groupby("s")["amount"].sum().to_dict())

# 3) Grain mistake: a 15 TL per-order service fee written on every ticket row
orders = pd.DataFrame({"order_no": [1, 2, 3, 4], "tickets": [1, 3, 2, 4], "service_fee": [15, 15, 15, 15]})
ticket_rows = orders.loc[orders.index.repeat(orders.tickets)]
print("True service fee:", orders.service_fee.sum(),
      "| total when written on every ticket row:", ticket_rows.service_fee.sum(),
      "| total when split across tickets:", round((ticket_rows.service_fee / ticket_rows.tickets).sum(), 2))

# 4) Semi-additive measure: daily active members (periodic snapshot)
members = pd.Series([1200, 1210, 1225, 1218, 1240, 1290, 1305],
                    index=["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"])
print("Weekly sum (meaningless):", members.sum(), "| mean:", round(members.mean(), 1), "| end-of-week value:", members.iloc[-1])

# 5) One Big Table vs star schema: how many bytes repeat over 10 million ticket rows? (uncompressed, rough)
n_ticket, n_film, n_cinema = 10_000_000, 400, 120
film_bytes, cinema_bytes, key_bytes = 60, 50, 4       # film name+genre, cinema name+city, integer key
star_bytes = n_ticket * 2 * key_bytes + n_film * (film_bytes + key_bytes) + n_cinema * (cinema_bytes + key_bytes)
obt_bytes = n_ticket * (film_bytes + cinema_bytes)
print(f"Star schema film+cinema info: {star_bytes / 1e6:.1f} MB | One Big Table: {obt_bytes / 1e6:.1f} MB | ratio {obt_bytes / star_bytes:.1f}x")
```

Output:

```
Revenue by city and genre:
genre     animation  drama  thriller  total
city                                       
Ankara            0    750       160    910
İstanbul       1080      0       320   1400
İzmir           240      0       160    400
total          1320    750       640   2710
 customer_sk customer_id     city valid_from valid_to  is_current
           1        Elif   Ankara    2025-01  2026-05       False
           2        Mert İstanbul    2025-01  9999-12        True
           3      Zeynep   Ankara    2025-01  9999-12        True
           4        Elif    İzmir    2026-06  9999-12        True
Yearly revenue by city:
          true (city at time of sale)  Type 1  Type 2
Ankara                           3300    1800    3300
İstanbul                         5400    5400    5400
İzmir                            2100    3600    2100
Type 2, by today's city: {'Ankara': 1800, 'İstanbul': 5400, 'İzmir': 3600}
True service fee: 60 | total when written on every ticket row: 150 | total when split across tickets: 60.0
Weekly sum (meaningless): 8688 | mean: 1241.1 | end-of-week value: 1305
Star schema film+cinema info: 80.0 MB | One Big Table: 1100.0 MB | ratio 13.7x
```

How to read the output: the first table is the same as the pivot in the star schema section; total revenue is 2,710 TL. The customer dimension has two rows for Elif, and in the city report the Type 2 column matches the true column exactly, while Type 1 shifts 1,500 TL from Ankara to İzmir. The "by today's city" line shows that Type 2 can also produce the Type 1 view. In the grain line the same 60 TL fee appears as 150 TL when copied onto ticket rows. The last two lines give the meaningless sum of the semi-additive measure and the uncompressed size of the OBT.

## Common problems and how to fix them

| Problem | Symptom | How to fix it |
|---|---|---|
| Grain not declared | Ticket and order rows in the same table, totals do not add up | Write each fact table's grain as one sentence; separate different grains into different fact tables |
| Fan-out (double counting) | Amounts multiply when two facts are joined | Summarize each fact at its own grain, then bring them side by side through shared dimensions (drill-across) |
| Past reports change | Last year's city report comes out different today | Use SCD Type 2 for analytically important attributes |
| Linking to the wrong version in a Type 2 dimension | Sales before the move appear in the new city | Match the fact date against the validity range during loading; apply the same logic to late-arriving records |
| Summing a semi-additive measure over time | Weekly stock or member counts unrealistically large | Define an average or end-of-period aggregation for this measure in the BI tool |
| Averaging ratios | Regional occupancy rate is wrong | Store numerator and denominator as separate additive measures, compute the ratio at the end |
| Every team with its own customer table | The same customer count differs between two reports | Conformed dimensions and a bus matrix; manage definitions in one place |
| Descriptive text in the fact table | The fact table is wide and slow | Move text to dimensions; keep only keys and numbers in the fact |
| Many small flag columns | The fact table is full of dozens of yes/no columns | Gather them in a junk dimension |
| Using the source system key as primary key | Two systems' customer numbers collide, Type 2 is impossible | Use surrogate keys in dimensions and keep the source key in a separate column |

## Test yourself

<details><summary>1. An e-commerce company has a fact table at "order line" grain. Shipping is charged per order. Where would you put this fee?</summary>

There are two options. Split the shipping fee across the order lines by a rule (equally or in proportion to amount) and write each line's share on its row; the total stays right and profitability per product can be computed. Or build a separate fact table at order grain and keep the fee there. Copying the fee onto every line multiplies the total by the number of lines.
</details>

<details><summary>2. At a bank a customer's segment (retail, premium) can change several times a year, and management wants a "yearly revenue by segment" report. Which SCD type would you choose?</summary>

Type 2. Revenue should be attributed to the segment at the time of the transaction; Type 1 would show all of a customer's past revenue in the premium segment once they move to premium, and would change past reports. Type 2 can also produce a "by customers' current segment" report through the current row. If the segment changes very often, Type 4 (a mini-dimension) can be considered.
</details>

<details><summary>3. Why is summing a month of balances from a daily account balance snapshot wrong? What should be used?</summary>

The balance is a state measure (semi-additive): it can be summed across customers and branches, but summing across time counts the same money again every day. Depending on the question, use the month-end balance or the average monthly balance.
</details>

<details><summary>4. What is the difference between a star schema and a snowflake schema, and why is star usually preferred in a columnar data warehouse?</summary>

In a snowflake the dimension tables are normalized (cinema, city, region as separate tables); in a star they are kept in one denormalized table. Columnar stores already compress repeated values well with dictionary and run-length encoding, so the snowflake's storage gain stays small, while every query gets extra joins and the schema becomes harder for users.
</details>

<details><summary>5. Why can the question "find films that were showing but sold no tickets" not be answered with the ticket fact table? What is needed?</summary>

The ticket fact table only contains sales that happened; a screening that sold nothing has no row there. A factless fact table recording which film is showing on which screen on which day is needed; removing the screenings with sales from that list leaves the screenings without sales.
</details>

<details><summary>6. A team runs all its reports off one One Big Table. What happens when a film's genre changes, and how is that managed?</summary>

Because genre is copied onto every ticket row, the affected OBT rows must be rebuilt; until then the report shows the old genre, and other OBTs carrying the same information may be inconsistent with each other. The most robust route is to keep the main model as a star schema and produce the OBTs from it automatically and regularly.
</details>

## Sources

- R. Kimball, M. Ross, *The Data Warehouse Toolkit*, 3rd edition (grain, fact types, SCD, bus matrix).
- W. H. Inmon, *Building the Data Warehouse*.
- D. Linstedt, M. Olschimke, *Building a Scalable Data Warehouse with Data Vault 2.0*.
- J. Reis, M. Housley, *Fundamentals of Data Engineering*, data modeling chapter (Kimball, Inmon, Data Vault and wide tables compared).
- Kimball Group, "Dimensional Modeling Techniques" (definitions of SCD Types 0–7).
- dbt documentation, "Snapshots" (automatic generation of Type 2 history).
